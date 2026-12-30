// Intérprete de un subconjunto de TikZ que produce SVG para la vista previa.
//
// No compila LaTeX: entiende los comandos de dibujo más habituales y avisa de lo demás sin romper nada.
// Funciona sin navegador (las pruebas lo usan en Node); en el navegador se le pasa una función `medir`
// para conocer el tamaño real del texto de los nodos.
//
// Soporta: \draw \fill \filldraw \path \node \coordinate \foreach (también con varias variables, «...»
// y count=), \begin{scope}, \tikzset/\tikzstyle, \pgfmathsetmacro, \def, \definecolor; caminos con
// -- -| |- rectangle circle ellipse arc grid «.. controls ..» to[out,in,bend] edge plot node coordinate
// cycle y árboles con child; coordenadas cartesianas, polares, relativas (+ y ++), de nodos con anclas
// y ($(a)!t!(b)$) / ($(a)+(b)$); colores de xcolor con mezclas (red!30!blue); grosores, discontinuas,
// flechas, opacidad, esquinas redondeadas, scale/xscale/yscale/shift/rotate, posiciones «above=of a».
//
// Librerías emuladas (no hace falta \usetikzlibrary): arrows.meta, patterns(.meta), shadings, decorations, shapes,
// angles, quotes, calc, positioning, fit, matrix, intersections, backgrounds, shadows, 3d y tikz-3dplot; un pgfplots
// básico (tikz-ejes.js), stanli para estructuras y circuitikz elemental (tikz-extras.js). También \newcommand con
// argumentos, \ifthenelse, \ifnum, let…in, \foreach con evaluate/remember y dentro de caminos.
//
// Texto: por defecto se compone como SVG puro con las medidas de Latin Modern (tikz-texto.js) y las fórmulas las dibuja
// la función `mate`. Si se pasa `medir` (editor antiguo), se usa HTML dentro de <foreignObject>, como antes.

import { parsearInline } from './latex-parse.js?v=2026.11.07-p';
import { quitarComentarios } from './tikz-libs.js?v=2026.11.07-p';
import { mateHtml } from './mathjax.js?v=2026.11.07-p';
import { componer } from './tikz-texto.js?v=2026.12.30-motor2';
import { leerPuntas, colocarPuntas } from './tikz-puntas.js?v=2026.12.30-motor2';
import { dibujarEje } from './tikz-ejes.js?v=2026.12.30-motor2';
import { ESTRUCTURAS, bipolo, dibujarBipolo } from './tikz-extras.js?v=2026.12.30-motor2';

export const PT_CM = 28.4527559;
const UNIDAD = { pt: 1, cm: PT_CM, mm: PT_CM / 10, in: 72.27, bp: 72.27 / 72, em: 10, ex: 4.3, sp: 1 / 65536, pc: 12, dd: 1.07, mu: 0.5556 };

// ── Colores ────────────────────────────────────────────────────────────

export const COLORES = {
  red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], cyan: [0, 255, 255], magenta: [255, 0, 255], yellow: [255, 255, 0],
  black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], darkgray: [64, 64, 64], lightgray: [191, 191, 191],
  brown: [191, 128, 64], lime: [191, 255, 0], olive: [128, 128, 0], orange: [255, 128, 0], pink: [255, 191, 191],
  purple: [191, 0, 64], teal: [0, 128, 128], violet: [128, 0, 128],
};
// dvipsnames / svgnames más usados: se aceptan sin cargar la opción de xcolor
const COLORES_EXTRA = {
  Red: 'ed1b23', Blue: '2d2f92', Green: '00a64f', Black: '221e1f', Gray: '949698', Orange: 'f58137', Yellow: 'fff200', Purple: '99479b', Brown: '792500', Cyan: '00aeef', Magenta: 'ec008c',
  ForestGreen: '009b55', NavyBlue: '006eb8', RoyalBlue: '0071bc', MidnightBlue: '006795', SkyBlue: '46c5dd', CornflowerBlue: '41b0e4', Cerulean: '00a2e3', TealBlue: '00aeb3', Turquoise: '00b4ce',
  OliveGreen: '3c8031', LimeGreen: '8dc73e', SeaGreen: '3fbc9d', PineGreen: '008b72', Emerald: '00a99d', JungleGreen: '00a99a', BrickRed: 'b6321c', Maroon: 'af3235', Mahogany: 'a9341f', OrangeRed: 'ed135a', RedOrange: 'f26035',
  BurntOrange: 'f7921d', Dandelion: 'fdbc42', Goldenrod: 'ffdf42', Violet: '58429b', Plum: '92268f', Orchid: 'af72b0', Salmon: 'f69289', Peach: 'f7965a', Sepia: '671800', RawSienna: '974006', Tan: 'da9d76', Periwinkle: '7977b8', WildStrawberry: 'ee2967',
  navy: '000080', maroon: '800000', silver: 'c0c0c0', gold: 'ffd700', steelblue: '4682b4', darkgreen: '006400', darkblue: '00008b', darkred: '8b0000', skyblue: '87ceeb', lightblue: 'add8e6', lightgreen: '90ee90', tomato: 'ff6347', crimson: 'dc143c', chocolate: 'd2691e', indigo: '4b0082', khaki: 'f0e68c', beige: 'f5f5dc', coral: 'ff7f50', turquoise: '40e0d0', salmon: 'fa8072', tan: 'd2b48c', sienna: 'a0522d',
};
for (const [k, h] of Object.entries(COLORES_EXTRA)) COLORES[k] ??= [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));

function colorRGB(txt, propios) {
  const t = String(txt || '').trim();
  if (!t) return null;
  const mr = /^\{?\s*rgb\s*(?:,\s*(\d+))?\s*:\s*red\s*,\s*([\d.]+)\s*;\s*green\s*,\s*([\d.]+)\s*;\s*blue\s*,\s*([\d.]+)\s*\}?$/i.exec(t);
  if (mr) return [mr[2], mr[3], mr[4]].map((v) => Math.min(255, v / (mr[1] || 1) * 255));
  const partes = t.split('!').map((x) => x.trim());
  const base = (n) => propios[n] || COLORES[n] || null;
  let c = base(partes[0]);
  if (!c) return null;
  for (let i = 1; i < partes.length; i += 2) {
    const p = Math.max(0, Math.min(100, parseFloat(partes[i]))) / 100;
    if (!Number.isFinite(p)) return null;
    const otro = i + 1 < partes.length ? base(partes[i + 1]) : COLORES.white;
    if (!otro) return null;
    c = c.map((v, k) => v * p + otro[k] * (1 - p));
  }
  return c;
}
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** Color de xcolor («red!30!blue», «teal»…) → color CSS, o null si no se conoce. */
export function colorCss(nombre) { const c = colorRGB(nombre, {}); return c ? hex(c) : null; }

// ── Expresiones (pgfmath simplificado) ─────────────────────────────────

const RAD = Math.PI / 180;
let semillaAzar = 20261230;
const azar = () => { semillaAzar = (semillaAzar * 16807) % 2147483647; return semillaAzar / 2147483647; };
const factorial = (n) => { let r = 1; for (let k = 2; k <= Math.min(170, n); k++) r *= k; return r; };
const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a));
const FUNCIONES = {
  sin: (x) => Math.sin(x * RAD), cos: (x) => Math.cos(x * RAD), tan: (x) => Math.tan(x * RAD), cot: (x) => 1 / Math.tan(x * RAD), sec: (x) => 1 / Math.cos(x * RAD), cosec: (x) => 1 / Math.sin(x * RAD),
  asin: (x) => Math.asin(x) / RAD, acos: (x) => Math.acos(x) / RAD, atan: (x) => Math.atan(x) / RAD, atan2: (y, x) => Math.atan2(y, x) / RAD,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sinr: Math.sin, cosr: Math.cos, tanr: Math.tan,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log10: Math.log10, log2: Math.log2, log: Math.log, pow: Math.pow,
  min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, int: Math.trunc, mod: (a, b) => a % b, Mod: (a, b) => ((a % b) + b) % b, div: (a, b) => Math.trunc(a / b),
  deg: (x) => x / RAD, rad: (x) => x * RAD, veclen: (x, y) => Math.hypot(x, y), sign: Math.sign, frac: (x) => x - Math.trunc(x), real: (x) => x, neg: (x) => -x,
  add: (a, b) => a + b, subtract: (a, b) => a - b, multiply: (a, b) => a * b, divide: (a, b) => a / b, factorial, gcd: mcd,
  ifthenelse: (c, a, b) => (c ? a : b), equal: (a, b) => +(Math.abs(a - b) < 1e-9), greater: (a, b) => +(a > b), less: (a, b) => +(a < b), notequal: (a, b) => +(Math.abs(a - b) >= 1e-9), notgreater: (a, b) => +(a <= b), notless: (a, b) => +(a >= b),
  and: (a, b) => +(!!a && !!b), or: (a, b) => +(!!a || !!b), not: (a) => +!a, isodd: (a) => +(Math.abs(Math.trunc(a) % 2) === 1), iseven: (a) => +(Math.trunc(a) % 2 === 0), isprime: (n) => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return 0; return +(n > 1); },
  rnd: () => azar(), rand: () => 2 * azar() - 1, random: (a, b) => (a == null ? azar() : b == null ? 1 + Math.floor(azar() * a) : a + Math.floor(azar() * (b - a + 1))),
};
const CONSTANTES = { pi: Math.PI, e: Math.E, true: 1, false: 0, rnd: null, rand: null, inf: 1e9 };
// funciones cuyo resultado conserva la unidad de sus argumentos
const CON_UNIDAD = new Set(['min', 'max', 'abs', 'veclen', 'round', 'ceil', 'floor', 'neg', 'add', 'subtract', 'multiply', 'divide', 'ifthenelse', 'Mod', 'mod', 'scalar']);

/** Evalúa una expresión. Devuelve { v, dim }: si dim es true, v está en pt. */
export function evaluar(expr) {
  const s = String(expr).replace(/\\pi\b/g, 'pi').replace(/(\d)\s*\\(?:text|line|column|paper)width/g, '$1*345pt').replace(/\\(?:text|line|column|paper)width/g, '345pt').replace(/\\(?:text|paper)height/g, '550pt').replace(/\\pgflinewidth/g, '0.4pt').replace(/\\(?:cdot|times)/g, '*').replace(/[{}$]/g, ' ');
  let i = 0;
  const esp = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const fallo = () => { throw new Error(`No se puede calcular «${expr}»`); };
  function primario() {
    esp();
    const c = s[i];
    if (c === '(') { i++; const r = cond(); esp(); if (s[i] !== ')') fallo(); i++; return r; }
    const mn = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(s.slice(i));
    if (mn) {
      i += mn[0].length; const j = i; esp();
      const mu = /^(cm|mm|pt|in|bp|em|ex|sp|pc)(?![a-zA-Z])/.exec(s.slice(i));
      if (mu) { i += mu[0].length; return { v: parseFloat(mn[0]) * UNIDAD[mu[1]], dim: true }; }
      i = j;
      return { v: parseFloat(mn[0]), dim: false };
    }
    const mi = /^[a-zA-Z][a-zA-Z0-9]*/.exec(s.slice(i));
    if (mi) {
      i += mi[0].length;
      const n = mi[0];
      esp();
      if (s[i] !== '(') {
        if (n === 'rnd' || n === 'rand') return { v: FUNCIONES[n](), dim: false };
        if (n in CONSTANTES) return { v: CONSTANTES[n], dim: false };
        if (n === 'scalar') fallo();
        // «sin 30», «sqrt 2»: función con un argumento sin paréntesis
        const f1 = FUNCIONES[n]; if (!f1 || i >= s.length) fallo();
        const a = unario(); return { v: f1(a.v), dim: CON_UNIDAD.has(n) && a.dim };
      }
      const f = n === 'scalar' ? (x) => x : FUNCIONES[n];
      if (!f) fallo();
      i++;
      const args = []; let dim = false;
      esp();
      if (s[i] !== ')') { for (;;) { const a = cond(); args.push(a.v); dim ||= a.dim; esp(); if (s[i] === ',') { i++; continue; } break; } }
      esp(); if (s[i] !== ')') fallo(); i++;
      return { v: f(...args), dim: dim && n !== 'scalar' && CON_UNIDAD.has(n) };
    }
    fallo();
  }
  function postfijo() {
    let r = primario();
    for (;;) {
      esp();
      if (s[i] === 'r' && !/[a-zA-Z]/.test(s[i + 1] || '')) { i++; r = { v: r.v / RAD, dim: r.dim }; continue; } // 2r = radianes
      if (s[i] === '!' && s[i + 1] !== '=') { i++; r = { v: factorial(r.v), dim: false }; continue; }
      return r;
    }
  }
  function potencia() {
    const b = postfijo(); esp();
    if (s[i] === '^') { i++; const e = unario(); return { v: Math.pow(b.v, e.v), dim: b.dim }; }
    return b;
  }
  function unario() { esp(); if (s[i] === '-') { i++; const r = unario(); return { v: -r.v, dim: r.dim }; } if (s[i] === '+') { i++; return unario(); } if (s[i] === '!') { i++; const r = unario(); return { v: +!r.v, dim: false }; } return potencia(); }
  function producto() {
    let a = unario();
    for (;;) {
      esp();
      if (s[i] === '*') { i++; const b = unario(); a = { v: a.v * b.v, dim: a.dim || b.dim }; }
      else if (s[i] === '/') { i++; const b = unario(); a = { v: a.v / b.v, dim: a.dim && !b.dim }; }
      else return a;
    }
  }
  function suma() {
    let a = producto();
    for (;;) {
      esp();
      if (s[i] === '+' || s[i] === '-') {
        const op = s[i++]; const b = producto();
        // 1cm + 2 → el número sin unidad se toma en pt, como hace TikZ
        const v = op === '+' ? a.v + b.v : a.v - b.v;
        a = { v, dim: a.dim || b.dim };
      } else return a;
    }
  }
  function comparacion() {
    let a = suma();
    for (;;) {
      esp();
      const m = /^(==|!=|<=|>=|<|>)/.exec(s.slice(i));
      if (!m) return a;
      i += m[0].length; const b = suma();
      const r = { '==': Math.abs(a.v - b.v) < 1e-9, '!=': Math.abs(a.v - b.v) >= 1e-9, '<': a.v < b.v, '>': a.v > b.v, '<=': a.v <= b.v + 1e-12, '>=': a.v >= b.v - 1e-12 }[m[1]];
      a = { v: +r, dim: false };
    }
  }
  function logica() {
    let a = comparacion();
    for (;;) {
      esp();
      if (s.startsWith('&&', i)) { i += 2; const b = comparacion(); a = { v: +(!!a.v && !!b.v), dim: false }; }
      else if (s.startsWith('||', i)) { i += 2; const b = comparacion(); a = { v: +(!!a.v || !!b.v), dim: false }; }
      else return a;
    }
  }
  function cond() {
    const c = logica(); esp();
    if (s[i] !== '?') return c;
    i++; const a = cond(); esp(); if (s[i] !== ':') fallo(); i++; const b = cond();
    return c.v ? a : b;
  }
  const r = cond(); esp();
  if (i < s.length || !Number.isFinite(r.v)) fallo();
  return r;
}
/** Longitud en pt (sin unidad: `def` es la unidad por defecto, en pt). */
function longitud(expr, def = PT_CM) { const r = evaluar(expr); return r.dim ? r.v : r.v * def; }
const numero = (expr) => evaluar(expr).v;
const cifra = (v) => String(+(+v).toFixed(5));

// ── Lectura de texto ───────────────────────────────────────────────────

function cerrarCon(s, i, abre, cierra) {
  let d = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '\\') { j++; continue; }
    if (c === '{' && abre !== '{') { const k = cerrarCon(s, j, '{', '}'); if (k < 0) return -1; j = k - 1; continue; }
    if (c === abre) d++;
    else if (c === cierra) { d--; if (d === 0) return j + 1; }
  }
  return -1;
}
const grupoEn = (s, i) => { if (s[i] !== '{') return null; const f = cerrarCon(s, i, '{', '}'); return f < 0 ? null : { txt: s.slice(i + 1, f - 1), fin: f }; };
const opcEn = (s, i) => { if (s[i] !== '[') return null; const f = cerrarCon(s, i, '[', ']'); return f < 0 ? null : { txt: s.slice(i + 1, f - 1), fin: f }; };
const parEn = (s, i) => { if (s[i] !== '(') return null; const f = cerrarCon(s, i, '(', ')'); return f < 0 ? null : { txt: s.slice(i + 1, f - 1), fin: f }; };
/** Quita las llaves exteriores solo si envuelven todo el texto: «{a}» sí, «{a},{b}» no. */
const sinLlaves = (t) => { if (t[0] !== '{') return t; const g = grupoEn(t, 0); return g && g.fin === t.length ? g.txt : t; };
const saltar = (s, i) => { while (i < s.length && /\s/.test(s[i])) i++; return i; };

/** Divide por comas de nivel superior (fuera de llaves, corchetes y paréntesis). */
export function dividirComas(s) {
  const out = []; let d = 0, ini = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') { i++; continue; }
    if ('{[('.includes(c)) d++;
    else if ('}])'.includes(c)) d--;
    else if (c === ',' && d === 0) { out.push(s.slice(ini, i)); ini = i + 1; }
  }
  out.push(s.slice(ini));
  return out.map((x) => x.trim()).filter((x) => x !== '');
}

export { quitarComentarios };

/** Fin de una sentencia (el «;» de nivel superior) a partir de i. */
function finSentencia(s, i) {
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '\\') { j++; continue; }
    if (c === '{') { const f = cerrarCon(s, j, '{', '}'); if (f < 0) return s.length; j = f - 1; continue; }
    if (c === '[') { const f = cerrarCon(s, j, '[', ']'); if (f > 0) { j = f - 1; continue; } }
    if (c === '(') { const f = cerrarCon(s, j, '(', ')'); if (f > 0) { j = f - 1; continue; } }
    if (c === ';') return j + 1;
  }
  return s.length;
}

/**
 * Parte el código en sentencias de nivel superior conservando el texto exacto (espacios y comentarios
 * incluidos). La herramienta de dibujo lo usa para reescribir solo lo que entiende.
 */
export function dividirSentencias(src) {
  const s = String(src);
  const out = [];
  let i = 0;
  while (i < s.length) {
    let j = i;
    while (j < s.length && /\s/.test(s[j])) j++;
    if (j >= s.length) { out.push(s.slice(i)); break; }
    let fin;
    if (s[j] === '%') { fin = s.indexOf('\n', j); fin = fin < 0 ? s.length : fin + 1; }
    else if (s.startsWith('\\foreach', j)) fin = finForeach(s, j);
    else if (s.startsWith('\\begin{scope}', j)) { const k = s.indexOf('\\end{scope}', j); fin = k < 0 ? s.length : k + 11; }
    else fin = finSentencia(s, j);
    // el resto de la línea (espacios y un comentario) va con la sentencia
    const m = /^[ \t]*(%[^\n]*)?\n?/.exec(s.slice(fin));
    fin += m ? m[0].length : 0;
    out.push(s.slice(i, fin));
    i = fin;
  }
  return out;
}

function finForeach(s, j) {
  let k = j + 8;
  const enIn = s.indexOf(' in', k);
  if (enIn < 0) return finSentencia(s, j);
  k = saltar(s, enIn + 3);
  const lista = grupoEn(s, k);
  if (!lista) return finSentencia(s, j);
  k = saltar(s, lista.fin);
  if (s[k] === '{') { const g = grupoEn(s, k); return g ? g.fin : s.length; }
  if (s.startsWith('\\foreach', k)) return finForeach(s, k);
  return finSentencia(s, k);
}

// ── Transformaciones afines [a b c d e f]: x' = a x + c y + e, y' = b x + d y + f ──

const ID = [1, 0, 0, 1, 0, 0];
const mult = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const aplicar = (m, p) => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });
const aplicarV = (m, p) => ({ x: m[0] * p.x + m[2] * p.y, y: m[1] * p.x + m[3] * p.y });

// ── Estilos ────────────────────────────────────────────────────────────

const GROSORES = { 'ultra thin': 0.1, 'very thin': 0.2, thin: 0.4, semithick: 0.6, thick: 0.8, 'very thick': 1.2, 'ultra thick': 1.6 };
const DISCONTINUA = {
  // 0 = un punto del grosor de la línea
  solid: null, dashed: [3, 3], 'densely dashed': [3, 2], 'loosely dashed': [3, 6], dotted: [0, 2], 'densely dotted': [0, 1], 'loosely dotted': [0, 4],
  'dash dot': [3, 2, 0, 2], 'dash dot dot': [3, 2, 0, 2, 0, 2], 'densely dash dot': [3, 1, 0, 1], 'loosely dash dot': [3, 4, 0, 4], 'densely dash dot dot': [3, 1, 0, 1, 0, 1], 'loosely dash dot dot': [3, 4, 0, 4, 0, 4],
  dashdotted: [3, 2, 0, 2], 'densely dashdotted': [3, 1, 0, 1], 'loosely dashdotted': [3, 4, 0, 4], dashdotdotted: [3, 2, 0, 2, 0, 2],
};
const FUENTES = { '\\tiny': 5, '\\scriptsize': 7, '\\footnotesize': 8, '\\small': 9, '\\normalsize': 10, '\\large': 12, '\\Large': 14.4, '\\LARGE': 17.28, '\\huge': 20.74, '\\Huge': 24.88 };
const ANCLAS = {
  center: [0, 0], north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0],
  'north east': [1, 1], 'north west': [-1, 1], 'south east': [1, -1], 'south west': [-1, -1],
  'mid': [0, 0], 'base': [0, 0], 'text': [0, 0], 'mid east': [1, 0], 'mid west': [-1, 0], 'base east': [1, 0], 'base west': [-1, 0],
};
const OPUESTA = { above: 'south', below: 'north', left: 'east', right: 'west', 'above left': 'south east', 'above right': 'south west', 'below left': 'north east', 'below right': 'north west' };
const DIRECCION = { above: [0, 1], below: [0, -1], left: [-1, 0], right: [1, 0], 'above left': [-1, 1], 'above right': [1, 1], 'below left': [-1, -1], 'below right': [1, -1] };
// Opciones que no cambian la vista previa de forma apreciable: se aceptan en silencio.
const SILENCIO = /^(auto|baseline|remember picture|overlay|every |execute at|trim|text ragged|text badly centered|text justified|tight|relative|on layer|mark options|mark repeat|mark phase|edge from parent|growth parent anchor|parent anchor|child anchor|label distance|pin distance|line join|miter limit|name|alias|samples at|bend angle|shape aspect|shape border uses incircle|cylinder uses custom fill|cylinder end fill|cylinder body fill|transparency group|blend mode|rounded rectangle|cells|ampersand replacement|matrix|sort by|circuit|american|european|start chain|on chain|join|chain default|show background|background|inner frame|tdplot|bipoles|voltage|execute|local bounding box|pics|scale around|cap|text centered|rectangle split|font=|line width|line cap|arrows|tips|to path|every|append|>|<|current|midpoint|distance|out |in |nodes near|mark color|preaction|save path|use path|draw path|pgf|x radius|legend|visible on|only|alt|invisible|visible)/;

function nuevoEstilo() {
  return {
    color: [0, 0, 0], dibujar: null, rellenar: null, texto: null, lw: 0.4, dash: null, flechaI: null, flechaF: null, tipoFlecha: { t: 'to' },
    opac: 1, opacDib: 1, opacRel: 1, opacTxt: null, redondeo: 0, forma: 'rectangle', dibujaNodo: false, rellenaNodo: null, innerSep: 3.333, innerY: 3.333, outerSep: null, escala: 1, girarCon: false, auto: null, voltear: false, nombre: null, en: null, fit: null, sombra: null, enRejilla: false,
    altoTxt: null, profTxt: null, cruza: null, bucle: null, codo: null, nombreCamino: null, anclaPos: null, pines: [], matrizNodos: null, sepFila: 0, sepCol: 0, estNodos: '', delimI: null, delimD: null, mapa: null, relCs: null, contenido: null, tension: 0.55, cerradaPlot: false, puntosEn: null, plotTipo: null, fondo: false,
    minW: 0, minH: 0, anchoTexto: 0, fuente: 10, negrita: false, cursiva: false, mono: false, sans: false, alinear: null,
    ancla: null, desplazar: null, de: null, distancia: PT_CM, pos: null, etiquetas: [], nodeDistance: [PT_CM, PT_CM], deDeprecado: null,
    paso: [{ v: 1, dim: false }, { v: 1, dim: false }], dominio: [-5, 5], muestras: 25, variable: '\\x', liso: false, outA: null, inA: null, curvar: 0, holgura: 1,
    nivel: PT_CM * 1.5 / 1, hermanos: PT_CM * 1.5, crecer: 'down', niveles: {}, radio: null, radioX: null, radioY: null,
    anguloIni: null, anguloFin: null, anguloDelta: null, matriz: ID,
    // transformaciones: mLienzo (scale, rotate, shift) ∘ vectores de los ejes x, y; z va aparte
    mLienzo: ID, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 }, ez: { x: -0.385 * PT_CM, y: -0.385 * PT_CM },
    patron: null, patronColor: null, sombreado: null, doble: null, dobleDist: 0.6, acortarI: 0, acortarF: 0,
    cap: null, join: null, reglaPar: false, decor: null, decorar: false, post: null, citas: [], clips: [],
    marca: null, marcaTam: 2, soloMarcas: false, giro: 0, inclinado: false,
    lados: 5, apice: 30, trapIzq: 60, trapDer: 60, puntasEstrella: 5, razonEstrella: 1.5, girarBorde: 0,
    angRadio: 5 * PT_CM / 10, angExc: 0.6,
  };
}
/** Recalcula la matriz completa: lienzo ∘ [ex ey]. */
function rehacerMatriz(est) {
  est.matriz = mult(est.mLienzo, [est.ex.x, est.ex.y, est.ey.x, est.ey.y, 0, 0]);
}
function transformarLienzo(est, t) { est.mLienzo = mult(est.mLienzo, t); rehacerMatriz(est); }

// ── patterns / patterns.meta ──────────────────────────────────────────

const PATRONES = ['horizontal lines', 'vertical lines', 'north east lines', 'north west lines', 'grid', 'crosshatch', 'dots', 'crosshatch dots', 'checkerboard', 'bricks', 'fivepointed stars', 'sixpointed stars'];
/** «north east lines» · «Lines[angle=45, distance=4pt, line width=0.6pt]» · «Dots[…]» · «Hatch[…]» → descripción. */
function leerPatron(v) {
  const t = String(v || '').replace(/^\{|\}$/g, '').trim();
  const m = /^(Lines|Hatch|Dots|Stars)\s*(?:\[([^\]]*)\])?$/.exec(t);
  if (m) {
    const p = { nombre: m[1], ang: 0, dist: 3, lw: 0.4, radio: 0.5 };
    for (const o of (m[2] || '').split(',').map((x) => x.trim()).filter(Boolean)) {
      const kv = /^([^=]+?)\s*=\s*(.+)$/.exec(o); if (!kv) continue;
      const k = kv[1].trim(), val = kv[2].trim();
      if (k === 'angle') p.ang = numero(val); else if (k === 'distance') p.dist = longitud(val, 1);
      else if (k === 'line width') p.lw = longitud(val, 1); else if (k === 'radius') p.radio = longitud(val, 1);
    }
    return p;
  }
  return { nombre: PATRONES.includes(t) ? t : 'north east lines' };
}

// ── decorations ───────────────────────────────────────────────────────

const DECORACIONES = ['coil', 'zigzag', 'snake', 'bumps', 'saw', 'random steps', 'brace', 'markings', 'border', 'waves', 'straight zigzag', 'lineto', 'curveto', 'expanding waves', 'ticks', 'crosses', 'triangles', 'shape backgrounds', 'text along path', 'moveto'];
const DECOR_PATH = new Set(['coil', 'zigzag', 'snake', 'bumps', 'saw', 'random steps', 'waves', 'border', 'ticks', 'crosses', 'expanding waves']);
/** «coil, amplitude=4pt, segment length=6pt» → { nombre, a, seg, aspecto, pre, post, espejo, elevar, marcas } */
function leerDecoracion(v, previa) {
  const d = previa ? { ...previa, marcas: [...(previa.marcas || [])] } : { nombre: null, marcas: [] };
  for (const o of dividirComas(String(v || ''))) {
    if (DECORACIONES.includes(o)) { d.nombre = o === 'straight zigzag' ? 'zigzag' : o; continue; }
    if (o === 'mirror') { d.espejo = !d.espejo; continue; }
    let tapado = o;
    for (let r = 0; r < 4; r++) tapado = tapado.replace(/\{[^{}]*\}|\[[^[\]]*\]/g, (x) => '_'.repeat(x.length));
    const ig = tapado.indexOf('=');
    if (ig < 0) continue;
    const k = o.slice(0, ig).trim(), val = sinLlaves(o.slice(ig + 1).trim());
    try {
      if (k === 'amplitude') d.a = longitud(val, 1);
      else if (k === 'segment length') d.seg = longitud(val, 1);
      else if (k === 'aspect') d.aspecto = numero(val);
      else if (k === 'angle') d.angulo = numero(val);
      else if (k === 'text') d.texto = val;
      else if (k === 'name') { if (DECORACIONES.includes(val)) d.nombre = val; }
      else if (k === 'pre length') d.pre = longitud(val, 1);
      else if (k === 'post length') d.post = longitud(val, 1);
      else if (k === 'raise') d.elevar = longitud(val, 1);
      else if (k === 'mark') { const mk = leerMarca(val); if (mk) d.marcas.push(mk); }
    } catch { /* valor no entendido: se ignora */ }
  }
  return d;
}
/** «at position 0.5 with {\arrow{>}}» · «between positions 0 and 1 step 0.25 with {…}» */
function leerMarca(v) {
  let m = /^at position\s+([\s\S]+?)\s+with\s*\{([\s\S]*)\}\s*$/.exec(v);
  if (m) return { posiciones: [evaluar(m[1])], cont: m[2] };
  m = /^between positions\s+([\s\S]+?)\s+and\s+([\s\S]+?)\s+step\s+([\s\S]+?)\s+with\s*\{([\s\S]*)\}\s*$/.exec(v);
  if (m) {
    const a = evaluar(m[1]), b = evaluar(m[2]), st = evaluar(m[3]);
    const out = [];
    if (st.v > 0) for (let x = a.v, n = 0; x <= b.v + 1e-9 && n < 200; x += st.v, n++) out.push({ v: x, dim: a.dim || st.dim });
    return { posiciones: out, cont: m[4] };
  }
  return null;
}

/** Aplana caminos (M L C Z) en polilíneas: [{ pts, cerrado }]. */
function aplanar(segs, N = 16) {
  const out = [];
  let act = null;
  for (const s of segs) {
    if (s[0] === 'M') { act = { pts: [s[1]], cerrado: false }; out.push(act); continue; }
    if (!act) { act = { pts: [{ x: 0, y: 0 }], cerrado: false }; out.push(act); }
    const p0 = act.pts[act.pts.length - 1];
    if (s[0] === 'L') act.pts.push(s[1]);
    else if (s[0] === 'C') {
      for (let k = 1; k <= N; k++) {
        const t = k / N, u = 1 - t;
        act.pts.push({ x: u ** 3 * p0.x + 3 * u * u * t * s[1].x + 3 * u * t * t * s[2].x + t ** 3 * s[3].x, y: u ** 3 * p0.y + 3 * u * u * t * s[1].y + 3 * u * t * t * s[2].y + t ** 3 * s[3].y });
      }
    } else if (s[0] === 'Z') { act.pts.push(act.pts[0]); act.cerrado = true; act = null; }
  }
  return out.filter((x) => x.pts.length > 1);
}
/** Recorrido por longitud de arco de una polilínea. */
function recorrido(pts) {
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const L = acum[acum.length - 1];
  const en = (s) => {
    // fuera del camino se prolonga en línea recta
    let i = 1;
    if (s <= 0) i = 1; else if (s >= L) i = pts.length - 1; else while (i < pts.length - 1 && acum[i] < s) i++;
    let j = i;
    while (j > 1 && acum[j] - acum[j - 1] < 1e-9) j--;
    const a = pts[j - 1], b = pts[j];
    const lg = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / lg, uy = (b.y - a.y) / lg;
    const t = s - acum[j - 1];
    return { x: a.x + ux * t, y: a.y + uy * t, ux, uy };
  };
  return { L, en };
}
/** Polilínea decorada (resorte, zigzag, onda…). */
function decorarPolilinea(pts, d) {
  const { L, en } = recorrido(pts);
  const a = d.a ?? 2.5, seg = Math.max(0.5, d.seg ?? 10);
  const pre = Math.min(d.pre ?? 0, L), post = Math.min(d.post ?? 0, L - pre);
  const s0 = pre, s1 = L - post, Lc = s1 - s0;
  const sig = d.espejo ? -1 : 1;
  const P = (s, off) => { const q = en(s); return { x: q.x - q.uy * off * sig, y: q.y + q.ux * off * sig }; };
  const out = [];
  if (pre > 0) out.push(P(0, 0));
  out.push(P(s0, 0));
  if (Lc > 1e-6) {
    const nombre = d.nombre;
    if (nombre === 'coil') {
      // misma construcción que pgf: vueltas de Bézier y media vuelta final
      const asp = d.aspecto ?? 0.5, media = 2 * asp * a;
      const n = Math.max(1, Math.round((Lc - media) / seg - 0.5)), sg = Math.max(0.1, (Lc - media) / (n + 0.5));
      const O = (u, v, k, base) => P(base + u * asp * a + k / 12 * sg, v * a);
      const C = [[0, 0.555, 1], [0.445, 1, 2], [1, 1, 3], [1.555, 1, 4], [2, 0.555, 5], [2, 0, 6], [2, -0.555, 7], [1.555, -1, 8], [1, -1, 9], [0.445, -1, 10], [0, -0.555, 11], [0, 0, 12]];
      let p0 = P(s0, 0);
      for (let k = 0; k <= n; k++) {
        const base = s0 + k * sg;
        for (let q = 0; q < (k === n ? 6 : 12); q += 3) {
          const [c1, c2, p1] = [0, 1, 2].map((z) => O(...C[q + z], base));
          for (let t = 1; t <= 8; t++) { const w = t / 8, u = 1 - w; out.push({ x: u ** 3 * p0.x + 3 * u * u * w * c1.x + 3 * u * w * w * c2.x + w ** 3 * p1.x, y: u ** 3 * p0.y + 3 * u * u * w * c1.y + 3 * u * w * w * c2.y + w ** 3 * p1.y }); }
          p0 = p1;
        }
      }
    } else if (nombre === 'zigzag' || nombre === 'saw' || nombre === 'random steps' || nombre === 'bumps' || nombre === 'snake' || nombre === 'waves') {
      const n = Math.max(1, Math.round(Lc / seg)), sg = Lc / n;
      if (nombre === 'zigzag') {
        for (let k = 0; k < n; k++) { out.push(P(s0 + sg * (k + 0.25), a)); out.push(P(s0 + sg * (k + 0.75), -a)); }
      } else if (nombre === 'saw') {
        for (let k = 0; k < n; k++) { out.push(P(s0 + sg * (k + 1), a)); out.push(P(s0 + sg * (k + 1), 0)); }
      } else if (nombre === 'random steps') {
        let semilla = 12345;
        const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 * 2 - 1; };
        for (let k = 1; k < n; k++) out.push(P(s0 + sg * k + azar() * a, azar() * a));
      } else {
        const nb = nombre === 'bumps' ? Math.max(1, Math.round(Lc / (seg / 2))) : n, sb = Lc / nb; // «bumps»: dos por segmento
        const muestras = nb * 16;
        for (let k = 1; k < muestras; k++) {
          if (nombre === 'bumps') { const z = k % 16, f = Math.PI * z / 16; out.push(P(s0 + sb * (Math.floor(k / 16) + (1 - Math.cos(f)) / 2), a * Math.sin(f))); continue; }
          const t = k / muestras * nb;
          out.push(P(s0 + sb * t, a * Math.sin(2 * Math.PI * t)));
        }
      }
    }
  }
  out.push(P(s1, 0));
  if (post > 0) out.push(P(L, 0));
  return out;
}
/** Llave «brace» entre el principio y el final del camino (misma curva que pgf). */
function llave(p0, p1, d) {
  const L = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  if (L < 1e-6) return [];
  const ux = (p1.x - p0.x) / L, uy = (p1.y - p0.y) / L;
  const sig = d.espejo ? -1 : 1, nx = -uy * sig, ny = ux * sig;
  const el = d.elevar || 0;
  const Q = (u, v) => ({ x: p0.x + ux * u + nx * (v + el), y: p0.y + uy * u + ny * (v + el) });
  const a = d.a ?? 2.5, m = (d.aspecto ?? 0.5) * L;
  const y = 2 * a > m ? 0.5 * m : a, x = 2 * a > L - m ? 0.5 * (L - m) : a;
  return [['M', Q(0, 0)], ['C', Q(0.15 * y, 0.3 * a), Q(0.5 * y, 0.5 * a), Q(y, 0.5 * a)], ['L', Q(m - y, 0.5 * a)], ['C', Q(m - 0.5 * y, 0.5 * a), Q(m - 0.15 * y, 0.7 * a), Q(m, a)],
    ['C', Q(m + 0.15 * x, 0.7 * a), Q(m + 0.5 * x, 0.5 * a), Q(m + x, 0.5 * a)], ['L', Q(L - x, 0.5 * a)], ['C', Q(L - 0.5 * x, 0.5 * a), Q(L - 0.15 * x, 0.3 * a), Q(L, 0)]];
}
/** Trazos sueltos a lo largo del camino: border (rayado de apoyos), ticks, crosses. */
function trazosSueltos(pts, d) {
  const { L, en } = recorrido(pts);
  const a = d.a ?? 2.5, seg = Math.max(0.5, d.seg ?? 10), sig = d.espejo ? -1 : 1, out = [];
  const Q = (s, u, v) => { const q = en(s); return { x: q.x + q.ux * u - q.uy * v * sig, y: q.y + q.uy * u + q.ux * v * sig }; };
  for (let s = d.pre ?? 0, n = 0; s <= L - (d.post ?? 0) + 1e-6 && n < 2000; s += seg, n++) {
    if (d.nombre === 'border') { const g = (d.angulo ?? 45) * RAD; out.push(['M', Q(s, 0, 0)], ['L', Q(s, a * Math.cos(g), a * Math.sin(g))]); }
    else if (d.nombre === 'ticks') out.push(['M', Q(s, 0, -a)], ['L', Q(s, 0, a)]);
    else if (d.nombre === 'crosses') out.push(['M', Q(s, -a, -a)], ['L', Q(s, a, a)], ['M', Q(s, -a, a)], ['L', Q(s, a, -a)]);
    else if (d.nombre === 'expanding waves') { const g = (d.angulo ?? 45) * RAD, r = s; if (r > 0) { for (let k = 0; k <= 8; k++) { const f = -g + 2 * g * k / 8; out.push([k ? 'L' : 'M', Q(0, r * Math.cos(f), r * Math.sin(f))]); } } }
  }
  return out;
}
/** Redondea las esquinas entre tramos rectos (rounded corners). */
function redondearEsquinas(segs, r) {
  const out = [];
  let ini = 0;
  const sub = (a) => {
    const Z = a[a.length - 1][0] === 'Z';
    const pts = a.filter((x) => x[0] !== 'Z').map((x) => ({ s: x, p: x[x.length - 1] }));
    if (Z && pts.length > 2 && dist(pts[0].p, pts[pts.length - 1].p) < 1e-6 && pts[pts.length - 1].s[0] === 'L') pts.pop();
    const n = pts.length;
    if (n < 3) { out.push(...a); return; }
    const corte = (k) => { // esquina en el punto k: entre el tramo que llega y el que sale
      const A = pts[(k - 1 + n) % n], B = pts[k], C = pts[(k + 1) % n];
      if ((!Z && (k === 0 || k === n - 1)) || (k !== 0 && B.s[0] !== 'L') || (k === n - 1 ? false : C.s[0] !== 'L')) return null;
      const d1 = dist(A.p, B.p), d2 = dist(B.p, C.p);
      if (d1 < 1e-6 || d2 < 1e-6) return null;
      const q = Math.min(r, d1 / 2, d2 / 2);
      const e = lerp(B.p, A.p, q / d1), f = lerp(B.p, C.p, q / d2);
      return { e, f, c1: lerp(e, B.p, 0.5523), c2: lerp(f, B.p, 0.5523) };
    };
    const c0 = Z ? corte(0) : null;
    out.push(['M', c0 ? c0.f : pts[0].p]);
    for (let k = 1; k < n; k++) {
      const c = corte(k);
      if (!c) { out.push(pts[k].s); continue; }
      out.push(['L', c.e], ['C', c.c1, c.c2, c.f]);
    }
    if (Z) { if (c0) out.push(['L', c0.e], ['C', c0.c1, c0.c2, c0.f]); out.push(['Z']); }
  };
  for (let k = 1; k <= segs.length; k++) if (k === segs.length || segs[k][0] === 'M') { sub(segs.slice(ini, k)); ini = k; }
  return out;
}
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Cortes entre dos caminos, ordenados por su posición en el primero. */
function cortes(sa, sb) {
  const A = aplanar(sa, 64), B = aplanar(sb, 64), out = [];
  let base = 0;
  for (const u of A) for (let i = 1; i < u.pts.length; i++, base++) {
    const p = u.pts[i - 1], q = u.pts[i], rx = q.x - p.x, ry = q.y - p.y;
    const loc = [];
    for (const v of B) for (let j = 1; j < v.pts.length; j++) {
      const a = v.pts[j - 1], b = v.pts[j], sx = b.x - a.x, sy = b.y - a.y, den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-12) continue;
      const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / den, w = ((a.x - p.x) * ry - (a.y - p.y) * rx) / den;
      if (t >= -1e-7 && t <= 1 + 1e-7 && w >= -1e-7 && w <= 1 + 1e-7) loc.push({ t, x: p.x + rx * t, y: p.y + ry * t });
    }
    for (const c of loc.sort((x, y) => x.t - y.t)) if (!out.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < 0.05)) out.push({ x: c.x, y: c.y });
  }
  return out;
}
/** Recorta el principio y el final de un camino (shorten < / shorten >, y hueco de las puntas de flecha). */
function acortar(segs, ini, fin) {
  let out = segs.map((s) => s.slice());
  if (ini > 0) out = recortarFin(invertirCamino(out), ini, true);
  return fin > 0 ? recortarFin(out, fin) : out;
}
function invertirCamino(segs) { // solo el primer tramo abierto; el resto queda igual
  let n = segs.findIndex((s, i) => i > 0 && s[0] === 'M'); if (n < 0) n = segs.length;
  const a = segs.slice(0, n); if (a.length < 2 || a[a.length - 1][0] === 'Z') return Object.assign(segs, { resto: null });
  const out = [['M', a[n - 1][a[n - 1].length - 1]]];
  for (let k = n - 1; k > 0; k--) { const p0 = a[k - 1][a[k - 1].length - 1]; out.push(a[k][0] === 'C' ? ['C', a[k][2], a[k][1], p0] : ['L', p0]); }
  out.resto = segs.slice(n); return out;
}
function recortarFin(segs, d, volver = false) {
  const cerrado = volver && segs.resto === null, resto = segs.resto || [];
  const out = segs.map((s) => s.slice());
  // un arco se guarda por tramos: si el último es más corto que el recorte, se quita y se sigue en el anterior
  const extremo = out.length > 1 && out[out.length - 1][0] === 'C' ? out[out.length - 1][3] : null;
  while (!cerrado && extremo && out.length > 2 && out[out.length - 2][0] === 'C' && dist(out[out.length - 2][3], extremo) < d) out.pop();
  const u = out[out.length - 1];
  if (!cerrado && u && u[0] !== 'Z' && u[0] !== 'M' && out.length > 1) {
    const prev = out[out.length - 2], p0 = prev[prev.length - 1], p = extremo || u[u.length - 1];
    if (u[0] === 'L') { const L = dist(p0, p); if (L > 1e-9) u[1] = lerp(p, p0, Math.min(d / L, 0.95)); }
    else {
      // se busca el parámetro donde la distancia al extremo es d y se parte la curva ahí (De Casteljau)
      const B = (t) => { const v = 1 - t; return { x: v ** 3 * p0.x + 3 * v * v * t * u[1].x + 3 * v * t * t * u[2].x + t ** 3 * u[3].x, y: v ** 3 * p0.y + 3 * v * v * t * u[1].y + 3 * v * t * t * u[2].y + t ** 3 * u[3].y }; };
      let a = 1; while (a > 0.05 && dist(B(a), p) < d) a -= 0.02;
      let b = Math.min(1, a + 0.02); for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (dist(B(m), p) < d) b = m; else a = m; }
      const q1 = lerp(p0, u[1], a), m = lerp(u[1], u[2], a), q2 = lerp(q1, m, a);
      u[1] = q1; u[2] = q2; u[3] = B(a);
    }
  }
  if (!volver || cerrado) return out;
  const v = invertirCamino(Object.assign(out, {})); return [...v, ...resto];
}
/** Segmentos de una marca de plot (mark=*, o, x, +, square, triangle, diamond…). */
function marcaSegs(tipo, p, r) {
  const P = (dx, dy) => ({ x: p.x + dx, y: p.y + dy });
  const k = 0.5523 * r;
  const circ = [['M', P(r, 0)], ['C', P(r, k), P(k, r), P(0, r)], ['C', P(-k, r), P(-r, k), P(-r, 0)], ['C', P(-r, -k), P(-k, -r), P(0, -r)], ['C', P(k, -r), P(r, -k), P(r, 0)], ['Z']];
  const t = String(tipo).trim();
  const relleno = /\*$/.test(t) || t === 'otimes*';
  const base = t.replace(/\*$/, '');
  let segs;
  if (base === '' || base === 'o' || base === 'otimes' || base === 'oplus' || base === 'ball') segs = circ;
  else if (base === 'x') segs = [['M', P(-r, -r)], ['L', P(r, r)], ['M', P(-r, r)], ['L', P(r, -r)]];
  else if (base === '+') segs = [['M', P(-r, 0)], ['L', P(r, 0)], ['M', P(0, -r)], ['L', P(0, r)]];
  else if (base === '|') segs = [['M', P(0, -r)], ['L', P(0, r)]];
  else if (base === '-') segs = [['M', P(-r, 0)], ['L', P(r, 0)]];
  else if (base === 'square') segs = [['M', P(-r, -r)], ['L', P(r, -r)], ['L', P(r, r)], ['L', P(-r, r)], ['Z']];
  else if (base === 'triangle') segs = [['M', P(0, r)], ['L', P(-r * 0.87, -r / 2)], ['L', P(r * 0.87, -r / 2)], ['Z']];
  else if (base === 'diamond') segs = [['M', P(0, r)], ['L', P(r, 0)], ['L', P(0, -r)], ['L', P(-r, 0)], ['Z']];
  else if (base === 'star' || base === 'asterisk') segs = [0, 60, 120].flatMap((g) => [['M', P(r * Math.cos(g * RAD), r * Math.sin(g * RAD))], ['L', P(-r * Math.cos(g * RAD), -r * Math.sin(g * RAD))]]);
  else segs = circ;
  return { segs, relleno: relleno || (base === '' && t === '*') };
}

// ── shapes.geometric ──────────────────────────────────────────────────

const FORMAS_POLI = new Set(['regular polygon', 'isosceles triangle', 'trapezium', 'star', 'semicircle', 'kite', 'dart', 'signal', 'single arrow', 'double arrow', 'cloud', 'rounded rectangle', 'chamfered rectangle', 'parallelogram']);
/** Contorno (relativo al centro) de las formas poligonales, con sus anclas propias. */
function geometriaForma(est, tw, th) {
  const s = est.innerSep, w0 = tw + 2 * s, h0 = th + 2 * est.innerY;
  const rot = (est.girarBorde || 0) * RAD;
  const R = (p) => ({ x: p.x * Math.cos(rot) - p.y * Math.sin(rot), y: p.x * Math.sin(rot) + p.y * Math.cos(rot) });
  const polar = (a, r) => ({ x: r * Math.cos(a * RAD), y: r * Math.sin(a * RAD) });
  let poly = [];
  const anclas = {};
  const minimo = Math.max(est.minW || 0, est.minH || 0);
  if (est.forma === 'regular polygon') {
    const n = est.lados || 5;
    let Rr = Math.hypot(w0, h0) / 2 / Math.cos(Math.PI / n);
    Rr = Math.max(Rr, minimo / 2);
    const ini = (n % 2 ? 90 : 90 - 180 / n);
    for (let k = 0; k < n; k++) poly.push(polar(ini + 360 * k / n, Rr));
    poly.forEach((p, k) => { anclas[`corner ${k + 1}`] = p; const q = poly[(k + 1) % n]; anclas[`side ${k + 1}`] = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; });
  } else if (est.forma === 'isosceles triangle') {
    const t = Math.tan(Math.max(5, Math.min(170, est.apice || 30)) / 2 * RAD);
    let H = w0 + h0 / (2 * t), B = 2 * H * t;
    const f = Math.max(1, (est.minW || 0) / H, (est.minH || 0) / B);
    H *= f; B *= f;
    const x0 = -w0 / 2 * f;
    poly = [{ x: x0 + H, y: 0 }, { x: x0, y: B / 2 }, { x: x0, y: -B / 2 }];
    anclas.apex = poly[0]; anclas['left corner'] = poly[1]; anclas['right corner'] = poly[2];
    anclas['left side'] = { x: (poly[0].x + poly[1].x) / 2, y: (poly[0].y + poly[1].y) / 2 };
    anclas['right side'] = { x: (poly[0].x + poly[2].x) / 2, y: (poly[0].y + poly[2].y) / 2 };
    anclas['lower side'] = { x: x0, y: 0 };
  } else if (est.forma === 'trapezium') {
    let ww = Math.max(w0, est.minW ? est.minW - h0 / Math.tan((est.trapIzq || 60) * RAD) - h0 / Math.tan((est.trapDer || 60) * RAD) : 0), hh = Math.max(h0, est.minH || 0);
    const dl = hh / Math.tan((est.trapIzq || 60) * RAD), dr = hh / Math.tan((est.trapDer || 60) * RAD);
    poly = [{ x: -ww / 2 - dl, y: -hh / 2 }, { x: ww / 2 + dr, y: -hh / 2 }, { x: ww / 2, y: hh / 2 }, { x: -ww / 2, y: hh / 2 }];
    anclas['bottom left corner'] = poly[0]; anclas['bottom right corner'] = poly[1]; anclas['top right corner'] = poly[2]; anclas['top left corner'] = poly[3];
  } else if (est.forma === 'star') {
    const n = est.puntasEstrella || 5;
    let ri = Math.hypot(w0, h0) / 2, re = ri * (est.razonEstrella || 1.5);
    if (est.alturaEstrella) re = ri + est.alturaEstrella;
    if (minimo / 2 > re) { const f = minimo / 2 / re; re *= f; ri *= f; }
    for (let k = 0; k < n; k++) {
      const a = 90 + 360 * k / n;
      poly.push(polar(a, re)); poly.push(polar(a + 180 / n, ri));
      anclas[`outer point ${k + 1}`] = poly[poly.length - 2]; anclas[`inner point ${k + 1}`] = poly[poly.length - 1];
    }
  } else if (est.forma === 'semicircle') {
    const Rr = Math.max(Math.hypot(w0 / 2, h0), minimo / 2);
    const c = { x: 0, y: -h0 / 2 };
    for (let k = 0; k <= 24; k++) poly.push({ x: c.x + Rr * Math.cos(Math.PI * k / 24), y: c.y + Rr * Math.sin(Math.PI * k / 24) });
    anclas.apex = { x: c.x, y: c.y + Rr }; anclas['arc start'] = poly[0]; anclas['arc end'] = poly[24]; anclas['chord center'] = c;
  }
  else if (est.forma === 'kite') { const a = w0 / 2 + h0 / 2, b = h0 / 2 + w0 / 2; poly = [{ x: 0, y: b }, { x: a, y: 0 }, { x: 0, y: -b * 1.6 }, { x: -a, y: 0 }]; }
  else if (est.forma === 'dart') { const a = Math.max(w0, h0); poly = [{ x: a, y: 0 }, { x: -a, y: a * 0.7 }, { x: -a * 0.5, y: 0 }, { x: -a, y: -a * 0.7 }]; }
  else if (/arrow|signal/.test(est.forma)) {
    const hh = Math.max(h0, (est.minH || 0) / (est.forma === 'signal' ? 1 : 1.8)) / 2, ww = Math.max(w0, (est.minW || 0) - (est.forma === 'signal' ? hh : 2 * hh)) / 2, pt = est.forma === 'signal' ? 1 : 1.8;
    const der = [{ x: ww, y: -hh }, { x: ww, y: -hh * pt }, { x: ww + hh * pt, y: 0 }, { x: ww, y: hh * pt }, { x: ww, y: hh }];
    poly = est.forma === 'double arrow' ? [...der, ...der.map((p) => ({ x: -p.x, y: -p.y }))] : [{ x: -ww, y: -hh }, ...der, { x: -ww, y: hh }];
    anclas.tip = { x: ww + hh * pt, y: 0 }; anclas.tail = { x: -ww, y: 0 };
  } else if (est.forma === 'cloud') {
    const n = est.nubes || 10, a = Math.max(w0 * 0.72, (est.minW || 0) / 2), b = Math.max(h0 * 0.8, (est.minH || 0) / 2);
    for (let k = 0; k < n * 10; k++) { const f = 2 * Math.PI * k / (n * 10), z = 1 + 0.12 * Math.abs(Math.sin(n * f / 2)); poly.push({ x: a * z * Math.cos(f), y: b * z * Math.sin(f) }); }
  } else if (est.forma === 'rounded rectangle') {
    const b = Math.max(h0, est.minH || 0) / 2, a = Math.max(w0 / 2, (est.minW || 0) / 2 - b * 0.6);
    for (let k = 0; k <= 16; k++) poly.push({ x: a + b * 0.6 * Math.cos(Math.PI * (k / 16 - 0.5)), y: b * Math.sin(Math.PI * (k / 16 - 0.5)) });
    for (let k = 0; k <= 16; k++) poly.push({ x: -a + b * 0.6 * Math.cos(Math.PI * (k / 16 + 0.5)), y: b * Math.sin(Math.PI * (k / 16 + 0.5)) });
  } else if (est.forma === 'chamfered rectangle') { const a = Math.max(w0, est.minW || 0) / 2, b = Math.max(h0, est.minH || 0) / 2, c = Math.min(a, b) * 0.35; poly = [{ x: a - c, y: b }, { x: a, y: b - c }, { x: a, y: c - b }, { x: a - c, y: -b }, { x: c - a, y: -b }, { x: -a, y: c - b }, { x: -a, y: b - c }, { x: c - a, y: b }]; }
  poly = poly.map(R);
  for (const k of Object.keys(anclas)) anclas[k] = R(anclas[k]);
  const w = 2 * Math.max(...poly.map((p) => Math.abs(p.x))), h = 2 * Math.max(...poly.map((p) => Math.abs(p.y)));
  return { w, h, poly, anclas };
}

// ── Intérprete ─────────────────────────────────────────────────────────

const estimar = (html, fuente, op = {}) => {
  const lineas = String(html).split(/<br\s*\/?>/i);
  const texto = (x) => x.replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, 'x');
  const largo = Math.max(1, ...lineas.map((l) => texto(l).length));
  let w = largo * fuente * (op.negrita ? 0.56 : 0.5);
  let n = lineas.length;
  if (op.ancho && w > op.ancho) { n = Math.ceil(w / op.ancho) + lineas.length - 1; w = op.ancho; }
  return { w: lineas.join('').trim() ? w : 0, h: n * fuente * 1.2 };
};

const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Texto de un nodo (LaTeX) → HTML: negrita, cursiva, fórmulas con MathJax si está listo (síncrono: tex2chtml), saltos «\\». */
export function htmlDeTexto(tex) {
  const nodos = parsearInline(String(tex));
  const un = (n) => {
    if (n.br) return '<br>';
    if (n.mate != null) {
      const html = mateHtml(n.mate, false);
      if (html) return html;
      return `<i>${escHtml(n.mate)}</i>`;
    }
    if (n.s != null) {
      let t = escHtml(n.s);
      if (n.b) t = `<b>${t}</b>`; if (n.i) t = `<i>${t}</i>`; if (n.u) t = `<u>${t}</u>`; if (n.c) t = `<code>${t}</code>`;
      if (n.sub) t = `<sub>${t}</sub>`; if (n.sup) t = `<sup>${t}</sup>`; if (n.st) t = `<s>${t}</s>`;
      return t;
    }
    if (n.raw != null) {
      const m = /^\\(textcolor|color)\{([^}]*)\}/.exec(n.raw);
      if (m) return '';
      return /^\\[a-zA-Z]+$/.test(n.raw) ? '' : escHtml(n.raw.replace(/\\[a-zA-Z]+\*?|[{}]/g, ''));
    }
    if (n.url != null) return (n.c || []).map(un).join('');
    return '';
  };
  return nodos.map(un).join('');
}

/**
 * @param {string} src     contenido de la tikzpicture (sin \begin…\end)
 * @param {object} op      { opc: opciones de la tikzpicture,
 *                           mate: (tex, display) → {w, alto, prof, svg} en em (fórmulas como SVG),
 *                           medir: (html, fuentePt, {negrita, ancho}) → {w,h} en pt: modo HTML del editor antiguo }
 * @returns {{ elementos: object[], caja: {x0,y0,x1,y1}|null, avisos: string[] }}
 */
export function interpretarTikz(src, { opc = '', medir = null, mate = null } = {}) {
  const avisos = new Set();
  const aviso = (t) => { if (avisos.size < 30) avisos.add(t); };
  const elementos = [];
  const nodos = new Map();
  let estilos = new Map([['help lines', 'color=gray, line width=0.2pt'], ['every pin edge', 'help lines']]);
  const propios = {};
  const macros = new Map(Object.entries(ESTRUCTURAS));
  const pics = new Map();
  const caminosNombrados = new Map();
  const defectoEje = {};
  let pasos = 0, usaMacros = false;

  /** Texto de un nodo → { w, alto, prof, svg } (o { html, w, alto } en el modo HTML). */
  function componerTexto(tex, est) {
    const t = est.matNodo ? `$${tex}$` : tex;
    if (medir) {
      const html = htmlDeTexto(t);
      const m = medir(html, est.fuente, { negrita: est.negrita, ancho: est.anchoTexto || 0, mono: est.mono });
      return { html, w: est.anchoTexto || m.w, alto: m.h, prof: 0, vacio: !html };
    }
    return componer(t, { fuente: est.fuente, negrita: est.negrita, cursiva: est.cursiva, mono: est.mono, sans: est.sans, alinear: est.alinear || (est.anchoTexto ? 'left' : 'center'), ancho: est.anchoTexto || 0, mate, color: (n) => { const c = colorRGB(n, propios); return c ? hex(c) : null; } });
  }

  // ── macros: \def, \newcommand (con argumentos) y las de tikz-extras.js ──
  const sustituir = (txt) => {
    if (!txt.includes('\\')) return txt;
    let t = txt, pas = 0;
    for (let i = 0; i < t.length;) {
      if (t[i] !== '\\') { i++; continue; }
      const m = /^\\([a-zA-Z]+)/.exec(t.slice(i, i + 60));
      if (!m) { i += 2; continue; }
      const k = m[1];
      if (k === 'pgfmathprintnumber') {
        let j = saltar(t, i + m[0].length); const o = opcEn(t, j); if (o) j = o.fin;
        const g = grupoEn(t, j); if (!g) { i += m[0].length; continue; }
        const pr = o && /precision\s*=\s*(\d+)/.exec(o.txt);
        let r = g.txt; try { r = String(+numero(sustituir(g.txt)).toFixed(pr ? +pr[1] : 2)); } catch { /* se deja el texto */ }
        t = t.slice(0, i) + r + t.slice(g.fin); i += r.length; continue;
      }
      const mac = macros.get(k);
      if (mac == null || typeof mac === 'function') { i += m[0].length; continue; }
      if (++pas > 20000 || t.length > 2e6) throw new Error(`La orden \\${k} se llama a sí misma`);
      const e = expandirMacro(t, i + m[0].length, mac);
      t = t.slice(0, i) + e.txt + t.slice(e.fin);
    }
    return t;
  };
  /** Lee los argumentos de una macro a partir de j y devuelve su cuerpo ya sustituido. */
  function leerArgs(t, j, n, defs) {
    const args = [];
    for (let a = 0; a < n; a++) {
      const j0 = j; j = saltar(t, j);
      if (defs && defs[a] !== undefined) { const o = opcEn(t, j); if (o) { args.push(o.txt); j = o.fin; } else { args.push(defs[a]); j = j0; } continue; }
      const g = grupoEn(t, j);
      if (g) { args.push(g.txt); j = g.fin; } else { const x = /^(\\[a-zA-Z]+|[\s\S])/.exec(t.slice(j)); if (!x) break; args.push(x[0]); j += x[0].length; }
    }
    return { args, fin: j };
  }
  function expandirMacro(t, j, mac) {
    if (typeof mac === 'string') return { txt: mac, fin: j };
    const { args, fin } = leerArgs(t, j, mac.n, mac.def == null ? null : [mac.def]);
    return { txt: mac.cuerpo.replace(/#(\d)/g, (_, d) => args[d - 1] ?? ''), fin };
  }

  // ── opciones ──
  function aplicarOpciones(est, txt, ctx = 'camino', prof = 0) {
    if (!txt || prof > 12) return est;
    if (txt.includes('\\')) txt = sustituir(txt);
    for (const o of dividirComas(txt)) {
      // librería quotes: "texto" opciones
      const q = /^"((?:[^"\\]|\\.|\\[a-zA-Z])*)"\s*('?)\s*([\s\S]*)$/.exec(o);
      if (q) { est.citas = [...(est.citas || []), { texto: sinLlaves(q[1]), swap: !!q[2], opc: sinLlaves(q[3]).trim() }]; continue; }
      // el «=» que separa clave y valor es el primero fuera de llaves y corchetes («-{Stealth[length=3mm]}» no tiene)
      const ig = igualEn(o);
      const m = ig > 0 ? [o, o.slice(0, ig), o.slice(ig + 1)] : null;
      let k = (m ? m[1] : o).trim(), v = m ? m[2].trim() : null;
      if (v != null && v[0] === '{') { const g = grupoEn(v, 0); if (g && g.fin === v.length) v = g.txt.trim(); }
      k = k.replace(/^\/tikz\//, '').replace(/\s+/g, ' ');
      try { opcion(est, k, v, o, ctx, prof); } catch (e) { aviso(`Opción no entendida: «${o}»`); }
    }
    return est;
  }
  function igualEn(o) {
    let d = 0;
    for (let i = 0; i < o.length; i++) { const c = o[i]; if (c === '\\') { i++; continue; } if ('{[('.includes(c)) d++; else if ('}])'.includes(c)) d--; else if (c === '=' && d === 0) return i; }
    return -1;
  }
  const colorDe = (v) => colorRGB(v, propios);
  const medida = (v) => { const r = evaluar(v); return { v: r.v, dim: r.dim }; };
  const puntaDe = (t, tipo, inicio) => leerPuntas(t, tipo, { inicio, longitud: (x) => longitud(x, 1), numero, color: colorDe });
  function opcion(est, k, v, crudo, ctx, prof) {
    const ms = /^(.*?)\/\.(style|append style|prefix style|style args|style 2 args|style n args|default|initial|code|pic|estore in|store in|cd|unknown)$/.exec(k);
    if (ms) {
      const nombre = ms[1].trim(), tipo = ms[2];
      if (tipo === 'pic') { pics.set(nombre, v || ''); return; }
      if (/^level \d+$/.test(nombre)) { est.niveles = { ...est.niveles, [nombre.slice(6)]: (tipo === 'append style' ? (est.niveles[nombre.slice(6)] || '') + ',' : '') + (v || '') }; return; }
      const previo = estilos.get(nombre);
      if (tipo === 'default') { estilos.set(nombre, { ...(typeof previo === 'object' ? previo : { cuerpo: previo || '' }), def: v }); return; }
      if (tipo === 'code') { aviso(`«${nombre}/.code» no se interpreta`); estilos.set(nombre, ''); return; }
      if (!/style/.test(tipo)) return;
      const texto = typeof previo === 'object' ? previo.cuerpo : previo;
      let cuerpo = v || '', n = 1;
      if (tipo === 'style n args') { const g = grupoEn(cuerpo[0] === '{' ? cuerpo : `{${cuerpo}`, 0); if (g) { n = parseInt(g.txt, 10) || 1; const g2 = grupoEn(cuerpo, saltar(cuerpo, g.fin)); cuerpo = g2 ? g2.txt : cuerpo.slice(g.fin); } }
      if (tipo === 'style 2 args') n = 2;
      if (tipo === 'append style' && texto) cuerpo = texto + ',' + cuerpo;
      if (tipo === 'prefix style' && texto) cuerpo = cuerpo + ',' + texto;
      estilos.set(nombre, /#\d/.test(cuerpo) ? { cuerpo, n, def: previo && previo.def } : cuerpo);
      return;
    }
    if (estilos.has(k) && !/^every /.test(k)) {
      const e = estilos.get(k);
      if (typeof e === 'string') { aplicarOpciones(est, e, ctx, prof + 1); return; }
      const val = v ?? e.def ?? '';
      let args = [val];
      if (e.n > 1) { args = []; let i = 0; const t = crudo.slice(igualEn(crudo) + 1).trim(); while (args.length < e.n && i < t.length) { i = saltar(t, i); const g = grupoEn(t, i); if (!g) break; args.push(g.txt); i = g.fin; } }
      aplicarOpciones(est, e.cuerpo.replace(/#(\d)/g, (_, d) => args[d - 1] ?? ''), ctx, prof + 1); return;
    }
    if (v == null && /-/.test(k) && !GROSORES[k] && !(k in DISCONTINUA)) {
      // especificación de flechas: «->», «<->», «-{Stealth}», «|-|»…
      let d = 0, idx = -1;
      for (let i = 0; i < k.length; i++) { if ('{['.includes(k[i])) d++; else if ('}]'.includes(k[i])) d--; else if (k[i] === '-' && d === 0) { idx = i; break; } }
      const a = k.slice(0, idx).trim(), b = k.slice(idx + 1).trim();
      const RE = /^$|^[<>|*[\]().\s{]|^(stealth|latex|to|triangle|kite|circle|square|bar|bracket|hooks|rays|implies|straight barb|arc barb|tee barb|diamond|turned|rectangle|ellipse|open|angle|butt cap|round cap|o|left|right|computer)\b/i;
      if (idx >= 0 && RE.test(a) && RE.test(b)) { est.flechaI = puntaDe(a, est.tipoFlecha, true); est.flechaF = puntaDe(b, est.tipoFlecha, false); return; }
    }
    if (k === '>' && v) { est.tipoFlecha = punta(puntaDe(v, { t: 'to' }, false), { tipoFlecha: { t: 'to' } }) || { t: 'to' }; return; }
    if (k === 'arrows' && v) { opcion(est, v, null, v, ctx, prof); return; }
    if (v == null && GROSORES[k] != null) { est.lw = GROSORES[k]; return; }
    if (v == null && k in DISCONTINUA) { est.dash = DISCONTINUA[k]; return; }
    if (v == null && OPUESTA[k]) { est.ancla = OPUESTA[k]; est.desplazar = null; est.de = null; return; }
    if (v == null && k === 'centered') { est.ancla = 'center'; return; }
    if (OPUESTA[k] && v != null) {
      const mo = /^(?:([^]*?)\s+)?of\s+(.+)$/.exec(v);
      if (mo) { est.de = { dir: k, nodo: mo[2].trim().replace(/^\((.*)\)$/, '$1'), dist: mo[1] ? mo[1].split(/\s+and\s+/).map((x) => longitud(x)) : null }; est.ancla = OPUESTA[k]; }
      else {
        // sin unidad: PGF cuenta en pt; un número pequeño casi siempre quiere decir cm (librería positioning)
        const r = evaluar(v.split(/\s+and\s+/)[0]);
        est.ancla = OPUESTA[k]; est.desplazar = { dir: k, d: r.dim ? r.v : Math.abs(r.v) >= 3 ? r.v : r.v * PT_CM };
      }
      return;
    }
    const deprec = /^(above|below|left|right)( (left|right))? of$/.exec(k);
    if (deprec && v) { est.deDeprecado = { dir: deprec[1] + (deprec[2] || ''), nodo: v }; return; }
    if (v == null) {
      const c = colorDe(k);
      if (c) { est.color = c; est.colorPuesto = true; if (Array.isArray(est.dibujar) && ctx !== 'nodo') est.dibujar = 'actual'; return; }
    }
    switch (k) {
      case 'draw': if (v == null) est.dibujar = est.dibujar && est.dibujar !== 'ninguno' ? est.dibujar : 'actual'; else if (v === 'none') est.dibujar = 'ninguno'; else est.dibujar = colorDe(v) || aviso(`Color desconocido: ${v}`) || 'actual'; est.dibujaNodo = v !== 'none'; return;
      case 'fill': if (v == null) est.rellenar = 'actual'; else if (v === 'none') est.rellenar = null; else est.rellenar = colorDe(v) || (aviso(`Color desconocido: ${v}`), 'actual'); est.rellenaNodo = est.rellenar; est.rellenoExplicito = v != null && v !== 'none'; est.sombreado = null; return;
      case 'color': { if (v === 'none') return; const c = colorDe(v); if (c) { est.color = c; est.colorPuesto = true; if (Array.isArray(est.dibujar) && ctx !== 'nodo') est.dibujar = 'actual'; } else aviso(`Color desconocido: ${v}`); return; }
      case 'text': { const c = colorDe(v); if (c) est.texto = c; return; }
      case 'line width': est.lw = Math.max(0, longitud(v, 1)); return;
      case 'dash pattern': { const n = [...v.matchAll(/(on|off)\s+([\d.]+\s*[a-z]*)/g)].map((x) => longitud(x[2], 1)); est.dash = n.length ? n : null; return; }
      case 'dash': est.dash = [...v.matchAll(/(on|off)\s+([\d.]+\s*[a-z]*)/g)].map((x) => longitud(x[2], 1)); return;
      case 'opacity': est.opac = numero(v); return;
      case 'transparent': est.opac = 0; return; case 'semitransparent': est.opac = 0.5; return; case 'nearly transparent': est.opac = 0.25; return; case 'very nearly transparent': est.opac = 0.1; return; case 'nearly opaque': est.opac = 0.75; return; case 'opaque': est.opac = 1; return;
      case 'draw opacity': est.opacDib = numero(v); return;
      case 'fill opacity': est.opacRel = numero(v); return;
      case 'text opacity': est.opacTxt = numero(v); return;
      case 'rounded corners': est.redondeo = v == null ? 4 : longitud(v, 1); return;
      case 'sharp corners': est.redondeo = 0; return;
      case 'circle': case 'rectangle': case 'ellipse': case 'diamond': case 'coordinate': case 'cylinder': case 'regular polygon': case 'isosceles triangle': case 'trapezium': case 'star': case 'semicircle': case 'kite': case 'dart': case 'signal': case 'single arrow': case 'double arrow': case 'cloud': case 'rounded rectangle': case 'chamfered rectangle': case 'cross out': case 'strike out': case 'ground':
        if (v != null && k !== 'rounded rectangle') return; est.forma = k; return;
      case 'circle split': case 'circular sector': case 'ellipse split': est.forma = k.split(' ')[0].replace('circular', 'circle'); aviso(`La forma «${k}» se simplifica`); return;
      case 'rectangle split': est.forma = 'rectangle'; aviso('La forma «rectangle split» se simplifica'); return;
      case 'shape': if (/^(rectangle|circle|ellipse|diamond|coordinate|cylinder)$/.test(v) || FORMAS_POLI.has(v) || /out$/.test(v)) est.forma = v; else opcion(est, v, null, v, ctx, prof); return;
      case 'shape aspect': case 'aspect': est.aspecto = numero(v); return;
      case 'inner sep': est.innerSep = est.innerY = longitud(v, 1); est.sepPuesta = true; return;
      case 'inner xsep': est.innerSep = longitud(v, 1); return;
      case 'inner ysep': est.innerY = longitud(v, 1); return;
      case 'outer sep': case 'outer xsep': case 'outer ysep': est.outerSep = v === 'auto' ? null : longitud(v, 1); return;
      case 'minimum size': est.minW = est.minH = longitud(v, 1); return;
      case 'minimum width': est.minW = longitud(v, 1); return;
      case 'minimum height': est.minH = longitud(v, 1); return;
      case 'text width': est.anchoTexto = longitud(v, 1); return;
      case 'text height': est.altoTxt = longitud(v, 1); return;
      case 'text depth': est.profTxt = longitud(v, 1); return;
      case 'align': case 'text justified': est.alinear = v || 'left'; return;
      case 'text centered': est.alinear = 'center'; return; case 'text ragged': est.alinear = 'left'; return;
      case 'font': case 'node font': fuenteDe(est, v); return;
      case 'anchor': est.ancla = v; est.anclaPuesta = true; return;
      case 'at': est.en = v.replace(/^\(([\s\S]*)\)$/, '$1'); return;
      case 'name': est.nombre = v; return; case 'alias': est.alias = v; return;
      case 'node contents': est.contenido = v; return;
      case 'xshift': transformarLienzo(est, [1, 0, 0, 1, longitud(v, 1), 0]); return;
      case 'yshift': transformarLienzo(est, [1, 0, 0, 1, 0, longitud(v, 1)]); return;
      case 'shift': case 'shift only': { if (v == null) return; const p = puntoLocal(est, v.replace(/^\(([\s\S]*)\)$/, '$1')); transformarLienzo(est, [1, 0, 0, 1, p.x, p.y]); return; }
      case 'scale': case 'xscale': case 'yscale': {
        const f = numero(v);
        if (ctx === 'nodo') { if (k === 'scale') est.escala *= Math.abs(f); return; }
        transformarLienzo(est, [k === 'yscale' ? 1 : f, 0, 0, k === 'xscale' ? 1 : f, 0, 0]); return;
      }
      case 'xslant': transformarLienzo(est, [1, 0, numero(v), 1, 0, 0]); return;
      case 'yslant': transformarLienzo(est, [1, numero(v), 0, 1, 0, 0]); return;
      case 'cm': { const q = dividirComas(v); const p = q[4] ? puntoLocal(est, q[4].replace(/^\(|\)$/g, '')) : { x: 0, y: 0 }; transformarLienzo(est, [...q.slice(0, 4).map(numero), p.x, p.y]); return; }
      case 'rotate': {
        const g = numero(v);
        if (ctx === 'nodo') { est.giro = (est.giro || 0) + g; return; }
        transformarLienzo(est, girarM(g)); return;
      }
      case 'rotate around': {
        const m = /^([\s\S]+?):\s*\(([\s\S]*)\)$/.exec(v); if (!m) throw new Error('rotate around');
        const p = puntoLocal(est, m[2]);
        transformarLienzo(est, [1, 0, 0, 1, p.x, p.y]); transformarLienzo(est, girarM(numero(m[1]))); transformarLienzo(est, [1, 0, 0, 1, -p.x, -p.y]); return;
      }
      case 'scale around': { const m = /^([\s\S]+?):\s*\(([\s\S]*)\)$/.exec(v); const p = puntoLocal(est, m[2]), f = numero(m[1]); transformarLienzo(est, [f, 0, 0, f, p.x * (1 - f), p.y * (1 - f)]); return; }
      case 'rotate around x': case 'rotate around y': case 'rotate around z': {
        const c = Math.cos(numero(v) * RAD), n = Math.sin(numero(v) * RAD);
        const X = est.ex, Y = est.ey, Z = { x: est.ez.x / PT_CM, y: est.ez.y / PT_CM };
        const comb = (a, p, b, q) => ({ x: a * p.x + b * q.x, y: a * p.y + b * q.y });
        let nx = X, ny = Y, nz = Z;
        if (k.endsWith('x')) { ny = comb(c, Y, n, Z); nz = comb(-n, Y, c, Z); } else if (k.endsWith('y')) { nx = comb(c, X, -n, Z); nz = comb(n, X, c, Z); } else { nx = comb(c, X, n, Y); ny = comb(-n, X, c, Y); }
        est.ex = nx; est.ey = ny; est.ez = { x: nz.x * PT_CM, y: nz.y * PT_CM }; rehacerMatriz(est); return;
      }
      case 'x': case 'y': case 'z': {
        // x=2cm  o  x={(1cm,0.5cm)}: vector del eje (en pt)
        let vec;
        if (/^\(/.test(v)) { const p = v.replace(/^\(([\s\S]*)\)$/, '$1'); const q = dividirComas(p); vec = q.length === 2 ? { x: longitud(q[0]), y: longitud(q[1]) } : puntoLocal({ ...nuevoEstilo(), mLienzo: ID }, p); }
        else { const L = longitud(v); vec = k === 'x' ? { x: L, y: 0 } : k === 'y' ? { x: 0, y: L } : { x: -0.385 * L, y: -0.385 * L }; }
        if (k === 'z') { est.ez = vec; return; }
        est[k === 'x' ? 'ex' : 'ey'] = { x: vec.x / PT_CM, y: vec.y / PT_CM };
        rehacerMatriz(est); return;
      }
      case 'transform shape': est.girarCon = v !== 'false'; return;
      case 'sloped': est.inclinado = true; return;
      case 'auto': est.auto = v === 'right' ? 'right' : v === 'false' ? null : 'left'; return;
      case 'swap': case "'": est.voltear = !est.voltear; return;
      case 'double': case 'double equal sign distance': est.doble = v == null ? COLORES.white : (colorDe(v) || COLORES.white); if (k !== 'double') est.dobleDist = 1.6; return;
      case 'double distance': est.dobleDist = longitud(v, 1); if (!est.doble) est.doble = COLORES.white; return;
      case 'double distance between line centers': est.dobleDist = Math.max(0.1, longitud(v, 1) - est.lw); if (!est.doble) est.doble = COLORES.white; return;
      case 'shorten >': est.acortarF = longitud(v, 1); return;
      case 'shorten <': est.acortarI = longitud(v, 1); return;
      case 'line cap': case 'cap': est.cap = v === 'rect' ? 'square' : v; return;
      case 'line join': case 'join': est.join = v; return;
      case 'even odd rule': est.reglaPar = true; return;
      case 'nonzero rule': est.reglaPar = false; return;
      case 'pattern': est.patron = v === 'none' ? null : leerPatron(v); return;
      case 'pattern color': est.patronColor = colorDe(v); if (!est.patronColor) aviso(`Color desconocido: ${v}`); return;
      case 'top color': case 'bottom color': case 'middle color': case 'left color': case 'right color': {
        const c = colorDe(v); if (!c) { aviso(`Color desconocido: ${v}`); return; }
        const eje = est.sombreado && est.sombreado.tipo === 'axis' ? est.sombreado : null;
        const horiz = k === 'middle color' ? !!(eje && eje.horiz) : k === 'left color' || k === 'right color';
        const s = eje && eje.horiz === horiz ? { ...eje } : { tipo: 'axis', horiz, a: COLORES.white, b: COLORES.white, medio: eje ? eje.medio : null, ang: est.sombreado ? est.sombreado.ang || 0 : 0 };
        if (k === 'top color' || k === 'left color') { s.a = c; s.medio = null; } else if (k === 'middle color') s.medio = c; else { s.b = c; s.medio = null; }
        est.sombreado = s; return;
      }
      case 'inner color': case 'outer color': {
        const c = colorDe(v); if (!c) { aviso(`Color desconocido: ${v}`); return; }
        const s = est.sombreado && est.sombreado.tipo === 'radial' ? { ...est.sombreado } : { tipo: 'radial', a: COLORES.gray, b: COLORES.white };
        if (k === 'inner color') s.a = c; else s.b = c;
        est.sombreado = s; return;
      }
      case 'ball color': { const c = colorDe(v); if (!c) { aviso(`Color desconocido: ${v}`); return; } est.sombreado = { tipo: 'ball', a: c }; return; }
      case 'shade': est.sombreado = est.sombreado || { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ang: 0 }; est.sombraRelleno = true; return;
      case 'shading': {
        if (v === 'ball') est.sombreado = { tipo: 'ball', a: est.sombreado?.a || COLORES.blue };
        else if (v === 'radial') est.sombreado = { tipo: 'radial', a: est.sombreado?.a || COLORES.gray, b: est.sombreado?.b || COLORES.white };
        else est.sombreado = { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ...(est.sombreado?.tipo === 'axis' ? est.sombreado : {}) };
        return;
      }
      case 'shading angle': est.sombreado = { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ...(est.sombreado || {}), ang: numero(v) }; return;
      case 'drop shadow': case 'circular drop shadow': case 'copy shadow': case 'double copy shadow': case 'blur shadow': {
        const x = v && /shadow xshift\s*=\s*([^,]+)/.exec(v), y = v && /shadow yshift\s*=\s*([^,]+)/.exec(v), o = v && /opacity\s*=\s*([^,]+)/.exec(v);
        est.sombra = { dx: x ? longitud(x[1], 1) : 2.15, dy: y ? longitud(y[1], 1) : -2.15, op: o ? numero(o[1]) : 0.5, copia: /copy/.test(k) }; return;
      }
      case 'no shadows': est.sombra = null; return;
      case 'decorate': est.decorar = v == null || v === 'true'; return;
      case 'decoration': est.decor = leerDecoracion(v, est.decor); return;
      case 'preaction': case 'postaction': {
        const t = aplicarOpciones({ ...est, decorar: false, dibujar: null, rellenar: null, rellenoExplicito: false, patron: null, sombreado: null, decor: est.decor, citas: [] }, v, ctx, prof + 1);
        est.acciones = [...(est.acciones || []), { pre: k === 'preaction', est: t, decor: t.decorar ? (t.decor !== est.decor ? t.decor : null) : false }]; return;
      }
      case 'mark': est.marca = v === 'none' ? null : v; return;
      case 'mark size': est.marcaTam = longitud(v, 1); return;
      case 'mark options': { const c = /(?:^|,)\s*(?:fill|color|draw)\s*=\s*([^,]+)/.exec(v || ''); if (c && colorDe(c[1])) est.marcaColor = colorDe(c[1]); const sc = /scale\s*=\s*([\d.]+)/.exec(v || ''); if (sc) est.marcaTam *= +sc[1]; return; }
      case 'only marks': est.soloMarcas = true; if (!est.marca) est.marca = '*'; return;
      case 'no marks': case 'no markers': case 'mark none': est.marca = null; return;
      case 'regular polygon sides': est.lados = Math.max(3, Math.min(40, Math.round(numero(v)))); return;
      case 'isosceles triangle apex angle': est.apice = numero(v); return;
      case 'trapezium left angle': est.trapIzq = numero(v); return;
      case 'trapezium right angle': est.trapDer = numero(v); return;
      case 'trapezium angle': est.trapIzq = est.trapDer = numero(v); return;
      case 'trapezium stretches': case 'trapezium stretches body': case 'isosceles triangle stretches': return;
      case 'star points': est.puntasEstrella = Math.max(3, Math.min(40, Math.round(numero(v)))); return;
      case 'star point ratio': est.razonEstrella = numero(v); return;
      case 'star point height': est.alturaEstrella = longitud(v, 1); return;
      case 'cloud puffs': est.nubes = Math.max(4, Math.min(30, Math.round(numero(v)))); return;
      case 'shape border rotate': est.girarBorde = numero(v); return;
      case 'angle radius': est.angRadio = longitud(v, 1); return;
      case 'angle eccentricity': est.angExc = numero(v); return;
      case 'pic text': est.citas = [...(est.citas || []), { texto: v, opc: '' }]; return;
      case 'pic text options': est.opcPic = v; return;
      case 'pic actions': return;
      case 'tdplot_main_coords': case 'tdplot_rotated_coords': return;
      case 'pos': est.pos = numero(v); return;
      case 'midway': est.pos = 0.5; return;
      case 'near start': est.pos = 0.25; return;
      case 'near end': est.pos = 0.75; return;
      case 'at start': est.pos = 0; return;
      case 'at end': est.pos = 1; return;
      case 'very near start': est.pos = 0.125; return;
      case 'very near end': est.pos = 0.875; return;
      case 'on grid': est.enRejilla = v !== 'false'; return;
      case 'node distance': est.nodeDistance = v.split(/\s+and\s+/).map((x) => longitud(x)); return;
      case 'label': est.etiquetas = [...est.etiquetas, v]; return;
      case 'pin': est.pines = [...est.pines, v]; return;
      case 'fit': est.fit = v; est.forma = est.forma || 'rectangle'; return;
      case 'step': { const p = /^\(?([^,]+),([^)]+)\)?$/.exec(v); est.paso = p ? [medida(p[1]), medida(p[2])] : [medida(v), medida(v)]; return; }
      case 'xstep': est.paso = [medida(v), est.paso[1]]; return;
      case 'ystep': est.paso = [est.paso[0], medida(v)]; return;
      case 'domain': { const [a, b] = v.split(':'); est.dominio = [numero(a), numero(b)]; return; }
      case 'samples': est.muestras = Math.max(2, Math.min(600, Math.round(numero(v)))); return;
      case 'samples at': est.puntosEn = expandirLista(v).map(numero); return;
      case 'variable': est.variable = v; return;
      case 'smooth': est.liso = true; est.cerradaPlot = false; return;
      case 'smooth cycle': case 'closed hobby': est.liso = true; est.cerradaPlot = true; return;
      case 'sharp plot': est.liso = false; return; case 'sharp cycle': est.cerradaPlot = true; return;
      case 'const plot': case 'const plot mark left': case 'ycomb': case 'xcomb': case 'ybar': case 'xbar': est.plotTipo = k.replace(' mark left', ''); return;
      case 'tension': est.tension = numero(v); return;
      case 'out': est.outA = numero(v); return;
      case 'in': est.inA = numero(v); return;
      case 'bend left': est.curvar = v == null ? 30 : numero(v); return;
      case 'bend right': est.curvar = -(v == null ? 30 : numero(v)); return;
      case 'loop': case 'loop above': case 'loop below': case 'loop left': case 'loop right': est.bucle = k.slice(5) || 'above'; return;
      case 'min distance': est.minDist = longitud(v, 1); return;
      case 'looseness': est.holgura = numero(v); return;
      case 'level distance': est.nivel = longitud(v); return;
      case 'sibling distance': est.hermanos = longitud(v); return;
      case 'grow': case "grow'": est.crecer = v; return;
      case 'radius': est.radio = medida(v); return;
      case 'x radius': est.radioX = medida(v); return;
      case 'y radius': est.radioY = medida(v); return;
      case 'start angle': est.anguloIni = numero(v); return;
      case 'end angle': est.anguloFin = numero(v); return;
      case 'delta angle': est.anguloDelta = numero(v); return;
      case 'name path': case 'name path global': est.nombreCamino = v; return;
      case 'name path local': est.nombreCamino = v; return;
      case 'name intersections': intersecciones(est, v); return;
      case 'on background layer': est.fondo = true; return;
      case 'matrix of nodes': est.matrizNodos = 'texto'; return;
      case 'matrix of math nodes': est.matrizNodos = 'mate'; return;
      case 'row sep': case 'column sep': { const d = dividirComas(v).reduce((a, x) => { try { return a + longitud(x, 1); } catch { return a; } }, 0); est[k === 'row sep' ? 'sepFila' : 'sepCol'] = d; return; }
      case 'nodes': est.estNodos = (est.estNodos ? est.estNodos + ',' : '') + v; return;
      case 'left delimiter': est.delimI = v.replace(/^\\/, ''); return;
      case 'right delimiter': est.delimD = v.replace(/^\\/, ''); return;
      case 'thin': case 'execute at begin node': case 'execute at end node': case 'every node': return;
      case 'canvas is xy plane at z': case 'canvas is yx plane at z': case 'canvas is xz plane at y': case 'canvas is zx plane at y': case 'canvas is yz plane at x': case 'canvas is zy plane at x': {
        const V = { x: est.ex, y: est.ey, z: { x: est.ez.x / PT_CM, y: est.ez.y / PT_CM } }, a = V[k[10]], b = V[k[11]], c = V[k[k.length - 1]], t = numero(v) * PT_CM;
        transformarLienzo(est, [a.x, a.y, b.x, b.y, c.x * t, c.y * t]); est.ex = { x: 1, y: 0 }; est.ey = { x: 0, y: 1 }; rehacerMatriz(est); return;
      }
      default: {
        if (/^canvas is/.test(k)) return;
        const b = bipolo(k, v, est); if (b) { est.bip = { ...(est.bip || {}), ...b }; return; }
        if (SILENCIO.test(k)) return;
        aviso(`Opción no reconocida: «${crudo}» (se ignora en el dibujo)`);
      }
    }
  }
  function fuenteDe(est, v) {
    for (const m of v.matchAll(/\\([a-zA-Z]+)/g)) {
      const c = m[1];
      if (FUENTES['\\' + c]) est.fuente = FUENTES['\\' + c];
      else if (c === 'bfseries' || c === 'bf') est.negrita = true; else if (c === 'itshape' || c === 'it' || c === 'em') est.cursiva = true;
      else if (c === 'ttfamily' || c === 'tt') { est.mono = true; est.sans = false; } else if (c === 'sffamily' || c === 'sf') { est.sans = true; est.mono = false; }
      else if (c === 'normalfont' || c === 'rmfamily') { est.sans = est.mono = false; if (c === 'normalfont') est.negrita = est.cursiva = false; }
      else if (c === 'color') { const g = /\\color\{([^}]*)\}/.exec(v); const cc = g && colorDe(g[1]); if (cc) est.texto = cc; }
    }
    const fs = /\\fontsize\{?([\d.]+)/.exec(v); if (fs) est.fuente = +fs[1];
  }
  const girarM = (g) => { const a = g * RAD; return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]; };
  const estiloDe = (base, txt, ctx) => aplicarOpciones({ ...base, etiquetas: [], pines: [], citas: [], acciones: null, nombre: null, alias: null, en: null, bip: null, nombreCamino: null, fit: null, contenido: null }, txt, ctx);
  const colorFinal = (c, est) => (c === 'actual' || c == null ? est.color : c);
  const cada = (n) => { const e = estilos.get(n); return e ? (typeof e === 'string' ? e : e.cuerpo) + ',' : ''; };

  // ── coordenadas ──
  const ctxDe = (e) => ({ mLienzo: e.mLienzo || ID, matriz: e.matriz || ID, ex: e.ex || { x: 1, y: 0 }, ey: e.ey || { x: 0, y: 1 }, ez: e.ez || { x: -0.385 * PT_CM, y: -0.385 * PT_CM }, mapa: e.mapa || null, relCs: e.relCs || null, est: e });
  let ctxCoord = ctxDe({});
  /** Punto del lienzo a partir de coordenadas evaluadas: las que llevan unidad no pasan por los vectores x, y, z. */
  function punto(x, y, z = null, c = ctxCoord) {
    if (c.mapa) { if (!x.dim) x = { v: c.mapa.x(x.v), dim: false }; if (!y.dim) y = { v: c.mapa.y(y.v), dim: false }; }
    const X = x.dim ? { x: x.v, y: 0 } : { x: c.ex.x * x.v * PT_CM, y: c.ex.y * x.v * PT_CM };
    const Y = y.dim ? { x: 0, y: y.v } : { x: c.ey.x * y.v * PT_CM, y: c.ey.y * y.v * PT_CM };
    const zf = z ? (z.dim ? z.v / PT_CM : z.v) : 0;
    return aplicar(c.mLienzo, { x: X.x + Y.x + c.ez.x * zf, y: X.y + Y.y + c.ez.y * zf });
  }
  /** Coordenada escrita dentro de una opción (shift, rotate around): en el sistema del lienzo de `est`. */
  function puntoLocal(est, t) {
    const prev = ctxCoord;
    ctxCoord = ctxDe(est);
    try { const p = coord(t); return aplicar(invertir(est.mLienzo), p); } finally { ctxCoord = prev; }
  }
  const DIR = { up: 90, down: -90, left: 180, right: 0, north: 90, south: -90, east: 0, west: 180, 'north east': 45, 'north west': 135, 'south east': -45, 'south west': -135 };
  function coord(txt) {
    let t = sinLlaves(txt.trim()).trim();
    if (t[0] === '[') { // ([xshift=2mm]a.north) · ([shift={(1,0)}]a)
      const o = opcEn(t, 0), resto = t.slice(o.fin), prev = ctxCoord;
      if (/scale|rotate/.test(o.txt) && !nodos.has(resto.trim())) { const e = estiloDe(ctxCoord.est, o.txt, 'camino'); ctxCoord = ctxDe(e); try { return coord(resto); } finally { ctxCoord = prev; } }
      const e = estiloDe({ ...ctxCoord.est, mLienzo: [...ctxCoord.mLienzo.slice(0, 4), 0, 0] }, o.txt, 'camino');
      const p = coord(resto); return { x: p.x + e.mLienzo[4], y: p.y + e.mLienzo[5] };
    }
    if (/^\$[\s\S]*\$$/.test(t)) return calc(t.slice(1, -1).trim());
    const cs = /^([a-z ]+?)\s*cs\s*:\s*([\s\S]*)$/.exec(t);
    if (cs) {
      const val = (k, d = '0') => { const m = new RegExp(`(?:^|,)\\s*${k}\\s*=\\s*(\\{[^}]*\\}|[^,]+)`).exec(cs[2]); return m ? m[1].replace(/^\{|\}$/g, '') : d; };
      switch (cs[1].trim()) {
        case 'canvas polar': case 'xy polar': case 'polar': t = `${val('angle')}:${val('radius', val('x radius'))}`; break;
        case 'canvas': case 'xyz': t = /=/.test(cs[2]) ? [val('x'), val('y'), val('z', '')].filter((x) => x !== '').join(',') : cs[2]; break;
        case 'node': { const a = val('anchor', val('angle', '')); t = val('name') + (a ? '.' + a : ''); break; }
        case 'axis': case 'axis direction': t = cs[2]; break;
        case 'rel axis': case 'axis description': { const [x, y] = dividirComas(cs[2]).map(numero); if (ctxCoord.relCs) return ctxCoord.relCs(x, y); t = cs[2]; break; }
        case 'barycentric': { let w = 0, x = 0, y = 0; for (const q of dividirComas(cs[2])) { const [n, v] = q.split('='); const p = coord(n), f = numero(v); w += f; x += p.x * f; y += p.y * f; } return { x: x / w, y: y / w }; }
        case 'intersection': { const f = val('first line', '').split('--').map((x) => coord(x.replace(/^\s*\(|\)\s*$/g, ''))), g = val('second line', '').split('--').map((x) => coord(x.replace(/^\s*\(|\)\s*$/g, ''))); return cruceRectas(f, g); }
        case 'perpendicular': { const h = coord(val('horizontal line through').replace(/^\(|\)$/g, '')), v2 = coord(val('vertical line through').replace(/^\(|\)$/g, '')); return { x: v2.x, y: h.y }; }
        default: throw new Error(`Sistema de coordenadas «${cs[1]} cs» no soportado`);
      }
    }
    // (a |- b), (a -| b)
    const perp = separarNivel(t, /^(\|-|-\|)/);
    if (perp) {
      const inv = invertir(ctxCoord.mLienzo), quita = (x) => x.trim().replace(/^\(([\s\S]*)\)$/, '$1');
      const a = aplicar(inv, coord(quita(perp[0]))), b = aplicar(inv, coord(quita(perp[2])));
      return aplicar(ctxCoord.mLienzo, perp[1] === '|-' ? { x: a.x, y: b.y } : { x: b.x, y: a.y });
    }
    const mi = /^intersection(?:\s+\d+)?\s+of\s+([\s\S]+?)\s*--\s*([\s\S]+?)\s+and\s+([\s\S]+?)\s*--\s*([\s\S]+)$/.exec(t);
    if (mi) { const q = mi.slice(1).map((x) => coord(x.trim().replace(/^\(([\s\S]*)\)$/, '$1'))); return cruceRectas([q[0], q[1]], [q[2], q[3]]); }
    if (nodos.has(t)) return puntoDeNodo(t);
    const partes = dividirComas(t);
    if (partes.length === 2) return punto(evaluar(partes[0]), evaluar(partes[1]));
    if (partes.length === 3) return punto(evaluar(partes[0]), evaluar(partes[1]), evaluar(partes[2]));
    // polar: ángulo:radio
    const pol = separarNivel(t, /^:/);
    if (pol) {
      const d = pol[0].trim(), a = (d in DIR ? DIR[d] : numero(d)) * RAD;
      const r2 = pol[2].split(/\s+and\s+/), rx = evaluar(r2[0]), ry = r2[1] ? evaluar(r2[1]) : rx;
      return punto({ v: rx.v * Math.cos(a), dim: rx.dim }, { v: ry.v * Math.sin(a), dim: ry.dim });
    }
    return puntoDeNodo(t);
  }
  /** Parte `t` por el primer separador de nivel superior: [izq, sep, der] o null. */
  function separarNivel(t, re) {
    let d = 0;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '\\') { i++; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (d === 0) { const m = re.exec(t.slice(i, i + 2)); if (m && i > 0) return [t.slice(0, i), m[0], t.slice(i + m[0].length)]; } }
    return null;
  }
  function cruceRectas([a, b], [c, d]) {
    const den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
    if (Math.abs(den) < 1e-9) throw new Error('Las rectas no se cortan');
    const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den;
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  }
  function puntoDeNodo(t) {
    t = t.trim();
    let n = nodos.get(t), ancla = null;
    if (!n) { const k = t.lastIndexOf('.'); if (k > 0 && nodos.has(t.slice(0, k).trim())) { n = nodos.get(t.slice(0, k).trim()); ancla = t.slice(k + 1).trim(); } }
    if (!n && /^current (bounding box|page)(\.|$)/.test(t)) {
      const c = cajaDe(elementos) || { x0: 0, y0: 0, x1: 0, y1: 0 };
      n = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, w: c.x1 - c.x0, h: c.y1 - c.y0, os: 0, forma: 'rectangle' };
      const k = t.lastIndexOf('.'); ancla = k > 0 ? t.slice(k + 1).trim() : null;
    }
    if (!n) throw new Error(`No existe el nodo o coordenada «${t}»`);
    if (!ancla) return { x: n.x, y: n.y, nodo: n };
    return anclaje(n, ancla);
  }
  const rota = (v, g) => { if (!g) return v; const a = g * RAD; return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }; };
  /** Desplazamiento de un ancla respecto al centro, sin girar. */
  function anclaRel(n, ancla) {
    const os = n.os || 0;
    if (/^-?[\d.]+$/.test(ancla)) return bordeRel(n, Number(ancla));
    const e = n.anclas && n.anclas[ancla];
    if (e) return e;
    const mb = /^(base|mid|text)(?: (east|west))?$/.exec(ancla);
    if (mb && n.forma !== 'coordinate') {
      const y = (n.base ?? 0) + (mb[1] === 'mid' ? 0.215 * (n.fuente || 10) : 0);
      return { x: mb[2] === 'east' ? n.w / 2 + os : mb[2] === 'west' ? -n.w / 2 - os : mb[1] === 'text' ? -(n.tw || 0) / 2 : 0, y };
    }
    const d = ANCLAS[ancla];
    if (!d) throw new Error(`Ancla desconocida: ${ancla}`);
    if (!d[0] && !d[1]) return { x: 0, y: 0 };
    if (n.forma === 'coordinate') return { x: 0, y: 0 };
    if (n.forma === 'rectangle' || n.forma === 'cylinder' || /out$/.test(n.forma)) return { x: d[0] * (n.w / 2 + os), y: d[1] * (n.h / 2 + os) };
    return bordeRel(n, Math.atan2(d[1], d[0]) / RAD);
  }
  function anclaje(n, ancla) { const v = rota(anclaRel(n, ancla), n.giro); return { x: n.x + v.x, y: n.y + v.y }; }
  /** Punto del borde en la dirección `ang` (grados), respecto al centro y sin girar. */
  function bordeRel(n, ang) {
    const a = ang * RAD, cx = Math.cos(a), sy = Math.sin(a), os = n.os || 0;
    if (n.forma === 'coordinate' || (!n.w && !n.h)) return { x: 0, y: 0 };
    const w = n.w / 2 + os, h = n.h / 2 + os;
    if (n.poly) {
      // primer corte del rayo desde el centro con el contorno
      let t = Infinity;
      for (let k = 0; k < n.poly.length; k++) {
        const p = n.poly[k], b = n.poly[(k + 1) % n.poly.length];
        const ex = b.x - p.x, ey = b.y - p.y, den = cx * ey - sy * ex;
        if (Math.abs(den) < 1e-12) continue;
        const tt = (p.x * ey - p.y * ex) / den, u = (p.x * sy - p.y * cx) / den;
        if (tt > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) t = Math.min(t, tt);
      }
      if (Number.isFinite(t)) return { x: (t + os) * cx, y: (t + os) * sy };
    }
    let t;
    if (n.forma === 'circle') t = Math.max(w, h);
    else if (n.forma === 'ellipse') t = 1 / Math.sqrt((cx / w) ** 2 + (sy / h) ** 2);
    else if (n.forma === 'diamond') t = 1 / (Math.abs(cx) / w + Math.abs(sy) / h);
    else t = Math.min(Math.abs(cx) > 1e-9 ? w / Math.abs(cx) : Infinity, Math.abs(sy) > 1e-9 ? h / Math.abs(sy) : Infinity);
    return { x: t * cx, y: t * sy };
  }
  function borde(n, ang) { const v = rota(bordeRel(n, ang - (n.giro || 0)), n.giro); return { x: n.x + v.x, y: n.y + v.y }; }
  const bordeHacia = (n, p) => borde(n, Math.atan2(p.y - n.y, p.x - n.x) / RAD);
  /** Librería calc: ($(a)!0.5!(b)$), ($(a)!1cm!90:(b)$), ($(a)!(p)!(b)$), ($2*(a)-(b)+(1,0)$)… con modificadores encadenados. */
  function calc(expr) {
    const s = expr;
    let i = 0, x = 0, y = 0, primero = true;
    const o0 = aplicar(ctxCoord.mLienzo, { x: 0, y: 0 });
    const leer = () => { i = saltar(s, i); const p = parEn(s, i); if (!p) throw new Error(`Cálculo de coordenadas no soportado: ${expr}`); i = p.fin; return coord(p.txt); };
    let suelta = 0; // suma de factores: la parte de traslación se descuenta para que sumar vectores funcione con shift
    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length) break;
      let signo = 1;
      if (s[i] === '+') { i++; i = saltar(s, i); } else if (s[i] === '-') { signo = -1; i++; i = saltar(s, i); } else if (!primero) throw new Error(`Cálculo de coordenadas no soportado: ${expr}`);
      primero = false;
      let f = 1;
      if (s[i] === '(') { const g = parEn(s, i), k = g ? saltar(s, g.fin) : 0; if (g && s[k] === '*') { f = numero(g.txt); i = k + 1; } }
      else {
        // factor: «2*», «{sqrt(2)}*», «sin(30)*», «0.5»; acaba en el primer paréntesis que no es de una función
        let j = i;
        while (j < s.length && s[j] !== '(') { if (s[j] === '{') { const g = grupoEn(s, j); j = g ? g.fin : s.length; continue; } if (/[a-zA-Z]/.test(s[j]) && /^[a-zA-Z0-9]+\(/.test(s.slice(j))) { j = s.indexOf('(', j); const g = parEn(s, j); j = g ? g.fin : s.length; continue; } j++; }
        f = numero(s.slice(i, j).trim().replace(/\*$/, '')); i = j;
      }
      let c = leer();
      // modificadores: !número!ángulo:(b) · !medida!(b) · !(proyección)!(b)
      for (;;) {
        i = saltar(s, i);
        if (s[i] !== '!') break;
        i = saltar(s, i + 1);
        const pr = s[i] === '(' ? parEn(s, i) : null;
        if (pr && s[saltar(s, pr.fin)] === '!' && !/^[-+*/\d.() ]*$/.test(pr.txt)) {
          const p = coord(pr.txt); i = saltar(s, pr.fin) + 1;
          const { b } = destinoMod();
          const dx = b.x - c.x, dy = b.y - c.y, L2 = dx * dx + dy * dy || 1, t = ((p.x - c.x) * dx + (p.y - c.y) * dy) / L2;
          c = { x: c.x + dx * t, y: c.y + dy * t }; continue;
        }
        let j = i, d = 0; while (j < s.length && !(s[j] === '!' && d === 0 && s[j + 1] !== '=')) { if ('({'.includes(s[j])) d++; else if (')}'.includes(s[j])) d--; j++; }
        const m = evaluar(s.slice(i, j)); i = j + 1;
        const { b, ang } = destinoMod();
        const v = rota({ x: b.x - c.x, y: b.y - c.y }, ang), L = Math.hypot(v.x, v.y) || 1;
        const esc = m.dim ? m.v * escalaDe(ctxCoord.mLienzo) / L : m.v;
        c = { x: c.x + v.x * esc, y: c.y + v.y * esc };
      }
      x += signo * f * c.x; y += signo * f * c.y; suelta += signo * f;
    }
    return { x: x - (suelta - 1) * o0.x, y: y - (suelta - 1) * o0.y };
    function destinoMod() {
      i = saltar(s, i);
      let ang = 0;
      if (s[i] !== '(' ) { let j = i, d = 0; while (j < s.length && !(s[j] === ':' && d === 0)) { if (s[j] === '(') d++; else if (s[j] === ')') d--; j++; } ang = numero(s.slice(i, j)); i = j + 1; }
      return { b: leer(), ang };
    }
  }
  const escalaDe = (m) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
  function intersecciones(est, v) {
    const o = {};
    for (const x of dividirComas(v)) { const k = igualEn(x); if (k > 0) o[x.slice(0, k).trim()] = sinLlaves(x.slice(k + 1).trim()); }
    const m = /^([\s\S]+?)\s+and\s+([\s\S]+)$/.exec(o.of || '');
    if (!m) throw new Error('name intersections sin «of=a and b»');
    const [a, b] = [m[1].trim(), m[2].trim()].map((n) => { const c = caminosNombrados.get(n); if (!c) aviso(`No existe el camino «${n}» (name path)`); return c; });
    if (!a || !b) return;
    let pts = cortes(a, b);
    if (o['sort by'] && o['sort by'].trim() === m[2].trim()) pts = cortes(b, a);
    const pre = o.name || 'intersection';
    pts.forEach((p, k) => nodos.set(`${pre}-${k + 1}`, { x: p.x, y: p.y, w: 0, h: 0, forma: 'coordinate' }));
    if (o.by) dividirComas(o.by).forEach((n, k) => { const nom = n.replace(/^\[[^\]]*\]/, '').trim(); if (pts[k]) nodos.set(nom, { x: pts[k].x, y: pts[k].y, w: 0, h: 0, forma: 'coordinate' }); });
    if (o.total) macros.set(o.total.replace(/^\\/, ''), String(pts.length));
    if (!pts.length) aviso(`Los caminos «${m[1].trim()}» y «${m[2].trim()}» no se cortan`);
  }

  // ── nodos ──
  /** Reposo del estilo de un nodo: hereda color, letra y grosor del camino, pero no sus rellenos ni decoraciones. */
  const baseNodo = (e) => ({ ...e, sombreado: null, patron: null, patronColor: null, doble: null, decorar: false, acciones: null, dash: e.dash, forma: e.formaNodo || 'rectangle', dibujaNodo: false, rellenaNodo: null, rellenar: null, rellenoExplicito: false, redondeo: e.redondeoNodo || 0, giro: 0, escala: e.escala || 1, flechaI: null, flechaF: null, sombra: null, sombraRelleno: false, matNodo: false });
  function crearNodo(estBase, opcTxt, nombre, texto, en, extra = {}) {
    const previa = cada('every node');
    const est = estiloDe(baseNodo(estBase), previa + (opcTxt || ''), 'nodo');
    if (/^(circle|rectangle|ellipse|diamond)$/.test(est.forma) && estilos.has(`every ${est.forma} node`)) aplicarOpciones(est, cada(`every ${est.forma} node`), 'nodo');
    Object.assign(est, extra);
    nombre = nombre || est.nombre;
    if (est.contenido != null && !texto) texto = est.contenido;
    if (est.en != null) { const prev = ctxCoord; ctxCoord = ctxDe(estBase); try { en = coord(est.en); } finally { ctxCoord = prev; } }
    let esc = est.escala;
    if (est.girarCon) { const m = est.mLienzo; esc *= escalaDe(m); est.giro += Math.atan2(m[1], m[0]) / RAD; }
    if (esc !== 1) for (const k of ['fuente', 'innerSep', 'innerY', 'minW', 'minH', 'anchoTexto']) est[k] *= esc;
    if (est.matrizNodos) return matriz(est, estBase, nombre, texto, en);
    let w = 0, h = 0, geo = null, tw = 0, th = 0, t = null, dyT = 0, dxT = 0, cil = null;
    const isx = est.innerSep, isy = est.innerY;
    if (est.fit != null) {
      let c = null;
      const prev = ctxCoord; ctxCoord = ctxDe(estBase);
      try {
        for (let i = 0; i < est.fit.length;) {
          i = saltar(est.fit, i); const p = parEn(est.fit, i); if (!p) { i++; continue; } i = p.fin;
          const q = coord(p.txt), n = q.nodo, hw = n ? n.w / 2 : 0, hh = n ? n.h / 2 : 0;
          c = c ? { x0: Math.min(c.x0, q.x - hw), y0: Math.min(c.y0, q.y - hh), x1: Math.max(c.x1, q.x + hw), y1: Math.max(c.y1, q.y + hh) } : { x0: q.x - hw, y0: q.y - hh, x1: q.x + hw, y1: q.y + hh };
        }
      } finally { ctxCoord = prev; }
      if (c) { en = { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 }; tw = c.x1 - c.x0; th = c.y1 - c.y0; est.ancla = 'center'; est.de = null; est.desplazar = null; }
    }
    if (est.forma !== 'coordinate') {
      t = componerTexto(String(texto ?? '').trim(), est);
      if (est.altoTxt != null) t = { ...t, alto: est.altoTxt * esc };
      if (est.profTxt != null) t = { ...t, prof: est.profTxt * esc };
      if (est.fit == null) { tw = t.w; th = t.alto + t.prof; }
      w = tw + 2 * isx; h = th + 2 * isy;
      if (est.forma === 'circle') { const d = Math.hypot(w, h); w = h = Math.max(d, est.minW, est.minH); }
      else if (est.forma === 'ellipse') { w *= Math.SQRT2; h *= Math.SQRT2; }
      else if (est.forma === 'diamond') { const a = est.aspecto || 1; const H = tw / (2 * a) + th / 2 + Math.max(isx / a, isy); w = 2 * a * H; h = 2 * H; if (est.minW > w) { h *= est.minW / w; w = est.minW; } if (est.minH > h) { w *= est.minH / h; h = est.minH; } }
      else if (est.forma === 'cylinder') {
        // tapa elíptica: con «shape border rotate=90» (lo normal en depósitos) queda de pie
        const pie = Math.round((est.girarBorde || 0) / 90) % 2 !== 0, asp = est.aspecto || 1;
        const ancho = Math.max(pie ? w : h, est.minW), ry = Math.min(asp * (pie ? w : h) / 2, ancho / 2);
        const largo = Math.max((pie ? h : w) + 3 * ry, est.minH); // «minimum height» es siempre el largo del cilindro
        cil = { pie, ry, inv: ((est.girarBorde || 0) % 360 + 360) % 360 >= 180 };
        w = pie ? ancho : largo; h = pie ? largo : ancho; if (pie) dyT = -ry / 2; else dxT = -ry / 2;
      }
      if (FORMAS_POLI.has(est.forma)) { geo = geometriaForma(est, tw, th); w = geo.w; h = geo.h; if (est.forma === 'isosceles triangle') { const c = geo.anclas; dxT = 0; void c; } }
      else if (est.forma !== 'cylinder') { w = Math.max(w, est.minW); h = Math.max(h, est.minH); }
    }
    let p = en || { x: 0, y: 0 };
    let ancla = est.ancla || 'center';
    const F = Math.SQRT1_2;
    if (est.de) {
      const q = coordRef(est.de.nodo), dir = DIRECCION[est.de.dir];
      const dist = est.de.dist || est.nodeDistance;
      const diag = dir[0] && dir[1], unica = dist.length === 1;
      const dy = dist[0] * (diag && unica && !est.enRejilla ? F : 1), dx = (unica ? dist[0] : dist[1]) * (diag && unica && !est.enRejilla ? F : 1);
      const ref = q.nodo;
      const desde = !ref || est.enRejilla ? q : anclaje(ref, ref.forma === 'coordinate' ? 'center' : oposicion(OPUESTA[est.de.dir]));
      p = { x: dir[0] ? desde.x + dir[0] * dx : desde.x, y: dir[1] ? desde.y + dir[1] * dy : desde.y };
      if (est.enRejilla) ancla = 'center';
    } else if (est.deDeprecado) {
      const q = coordRef(est.deDeprecado.nodo), dir = DIRECCION[est.deDeprecado.dir], nd = est.nodeDistance, f = dir[0] && dir[1] ? F : 1;
      p = { x: q.x + dir[0] * (nd[1] ?? nd[0]) * f, y: q.y + dir[1] * nd[0] * f };
    }
    if (est.desplazar) { const d = DIRECCION[est.desplazar.dir], n = Math.hypot(d[0], d[1]); const v = rota({ x: d[0] / n * est.desplazar.d, y: d[1] / n * est.desplazar.d }, est.giro); p = { x: p.x + v.x, y: p.y + v.y }; }
    // xshift/yshift propios del nodo (la posición ya trae las transformaciones del camino o del scope)
    p = { x: p.x + est.mLienzo[4] - estBase.mLienzo[4], y: p.y + est.mLienzo[5] - estBase.mLienzo[5] };
    const os = est.forma === 'coordinate' ? 0 : est.outerSep != null ? est.outerSep : est.lw / 2;
    const n = { x: p.x, y: p.y, w, h, os, forma: est.forma, poly: geo ? geo.poly : null, anclas: geo ? geo.anclas : null, giro: est.giro || 0, tw, fuente: est.fuente, base: t ? (th / 2 - t.alto) * (est.fit == null ? 1 : 0) + dyT : 0 };
    // el ancla elegida queda en p: el centro se desplaza
    let off;
    try { off = rota(anclaRel(n, ancla), n.giro); } catch (e) { aviso(e.message); off = { x: 0, y: 0 }; }
    n.x -= off.x; n.y -= off.y;
    if (nombre) nodos.set(nombre, n);
    if (est.alias) nodos.set(est.alias, n);
    if (est.forma !== 'coordinate') {
      if (est.forma === 'ground') { const q = p; for (const [k, l] of [[0, 8], [3, 5], [6, 2]]) trazo([['M', { x: q.x - l, y: q.y - 10 - k }], ['L', { x: q.x + l, y: q.y - 10 - k }]], est); trazo([['M', q], ['L', { x: q.x, y: q.y - 10 }]], est); }
      const el = { k: 'nodo', ...n, cil, tdx: dxT, tdy: dyT, html: t.html ?? null, texto: t.vacio ? null : t, th, est: resumenEst(est) };
      if (est.fondo) elementos.splice(0, 0, el); else elementos.push(el);
    }
    for (const lab of est.etiquetas) etiqueta(n, lab, estBase);
    for (const lab of est.pines) etiqueta(n, lab, estBase, true);
    for (const c of est.citas || []) {
      // librería quotes en un nodo: equivale a label
      let pos = 'above', resto = c.opc || '';
      const mp = /(?:^|,)\s*((?:above|below)(?: (?:left|right))?|left|right|center)\s*(?=,|$)/.exec(resto);
      if (mp) { pos = mp[1]; resto = resto.replace(mp[0], ''); }
      etiqueta(n, `[${resto.replace(/^,|,$/g, '')}]${pos}:{${c.texto}}`, estBase);
    }
    return n;
  }
  function coordRef(t) { const q = nodos.get(t) || null; if (q) return { x: q.x, y: q.y, nodo: q }; const prev = ctxCoord; try { return coord(t); } finally { ctxCoord = prev; } }
  const trazo = (segs, est) => elementos.push({ k: 'camino', segs, est: resumenCamino({ ...est, rellenar: null, patron: null, sombreado: null, dibujar: Array.isArray(est.dibujar) ? est.dibujar : 'actual', flechaI: null, flechaF: null }, 'draw'), flechas: false });
  const oposicion = (a) => ({ south: 'north', north: 'south', east: 'west', west: 'east', 'south east': 'north west', 'south west': 'north east', 'north east': 'south west', 'north west': 'south east' }[a] || 'center');
  function etiqueta(n, lab, estBase, pin = false) {
    let txt = lab.trim(), opc = '';
    const o = opcEn(txt, 0); if (o) { opc = o.txt; txt = txt.slice(o.fin).trim(); }
    const m = /^(\{?[a-z ]+\}?|\{?-?[\d.]+\}?)\s*:([\s\S]*)$/.exec(txt);
    const pos = m ? m[1].replace(/[{}]/g, '').trim() : 'above', texto = sinLlaves((m ? m[2] : txt).trim());
    let ang = { above: 90, below: 270, left: 180, right: 0, 'above left': 135, 'above right': 45, 'below left': 225, 'below right': 315, north: 90, south: 270, east: 0, west: 180, 'north east': 45, 'north west': 135, 'south east': 315, 'south west': 225 }[pos];
    if (ang == null) ang = pos === 'center' ? null : (Number.isFinite(Number(pos)) ? Number(pos) : 90);
    const b = ang == null || n.forma === 'coordinate' ? { x: n.x, y: n.y } : borde(n, ang);
    const base = { ...estBase, ancla: null, de: null, desplazar: null, deDeprecado: null, etiquetas: [], pines: [], citas: [], giro: 0, mLienzo: ID, matriz: ID, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 }, mapa: null };
    let q = b;
    const dm = /(?:label|pin) distance\s*=\s*([^,]+)/.exec(opc), d = dm ? longitud(dm[1], 1) : pin ? 12.9 : 0;
    if (ang != null && d) q = { x: b.x + d * Math.cos(ang * RAD), y: b.y + d * Math.sin(ang * RAD) };
    if (pin) { const ep = estiloDe({ ...base, dibujar: 'actual' }, cada('every pin edge') + (/pin edge\s*=\s*\{([^}]*)\}/.exec(opc) || [])[1], 'camino'); elementos.push({ k: 'camino', segs: [['M', b], ['L', q]], est: resumenCamino({ ...ep, rellenar: null, patron: null }, 'draw'), flechas: true }); opc = opc.replace(/pin edge\s*=\s*\{[^}]*\}/, ''); }
    crearNodo(base, `anchor=${ang == null ? 'center' : anclaHacia(ang)},${cada(pin ? 'every pin' : 'every label')}${opc}`, null, texto, q);
  }
  const resumenEst = (e) => ({
    dibujar: e.dibujaNodo && e.dibujar !== 'ninguno' ? colorFinal(e.dibujar, e) : null, rellenar: e.rellenaNodo ? colorFinal(e.rellenaNodo, e) : (e.sombreado ? COLORES.lightgray : null),
    texto: e.texto || e.color, lw: e.lw, dash: e.dash, opacDib: e.opac * e.opacDib, opacRel: e.opac * e.opacRel, opacTxt: e.opac * (e.opacTxt ?? e.opacRel),
    redondeo: e.redondeo, fuente: e.fuente, negrita: e.negrita, cursiva: e.cursiva, mono: e.mono, sans: e.sans, alinear: e.alinear, anchoTexto: e.anchoTexto,
    sombreado: e.sombreado, patron: e.patron, patronColor: e.patronColor || null, clips: e.clips || [], doble: e.doble, dobleDist: e.dobleDist, sombra: e.sombra, cap: e.cap, join: e.join,
  });
  /** Ancla que deja un nodo del lado `ang` (grados) de un punto. */
  function anclaHacia(ang) {
    const dirs = [[0, 'west'], [45, 'south west'], [90, 'south'], [135, 'south east'], [180, 'east'], [225, 'north east'], [270, 'north'], [315, 'north west'], [360, 'west']];
    const a2 = ((ang % 360) + 360) % 360;
    return dirs.reduce((x, y) => (Math.abs(y[0] - a2) < Math.abs(x[0] - a2) ? y : x))[1];
  }

  // ── matrices (\matrix, matrix of nodes) ──
  const moverSegs = (segs, v) => segs.map((sg) => [sg[0], ...sg.slice(1).map((p) => ({ x: p.x + v.x, y: p.y + v.y }))]);
  function moverElementos(lista, v) {
    for (const el of lista) { if (el.k === 'nodo') { el.x += v.x; el.y += v.y; } else if (el.segs) el.segs = moverSegs(el.segs, v); if (el.puntasFijas) el.puntasFijas = el.puntasFijas.map((p) => ({ ...p, segs: moverSegs(p.segs, v) })); }
  }
  function partirNivel(t, sep) { // por «\\» o «&» de nivel superior
    const out = []; let d = 0, ini = 0;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\\') { if (sep === '\\' && t[i + 1] === '\\' && d === 0) { out.push(t.slice(ini, i)); i++; ini = i + 1; const o = opcEn(t, ini); if (o) { ini = o.fin; i = ini - 1; } continue; } i++; continue; }
      if ('{['.includes(c)) d++; else if ('}]'.includes(c)) d--; else if (sep === '&' && c === '&' && d === 0) { out.push(t.slice(ini, i)); ini = i + 1; }
    }
    out.push(t.slice(ini));
    return out;
  }
  function matriz(est, estBase, nombre, texto, en) {
    const filas = partirNivel(texto, '\\').map((f) => partirNivel(f, '&')).filter((f, k, a) => k < a.length - 1 || f.some((c) => c.trim()));
    const libre = est.matrizNodos === 'libre';
    const nodosDe = (n) => { const t = cada(n); return t ? estiloDe({ ...est, estNodos: '' }, t, 'nodo').estNodos || t : ''; }; // «row 1/.style={nodes={…}}»
    const limpio = { ...estBase, mLienzo: ID, matriz: ID, ancla: null, de: null, desplazar: null, deDeprecado: null, etiquetas: [], pines: [], citas: [], fuente: est.fuente, color: est.color, texto: est.texto, dibujar: null, ex: est.ex, ey: est.ey };
    const celdas = [], anchoI = [], anchoD = [], alto = [], prof = [];
    const base0 = elementos.length;
    filas.forEach((f, r) => f.forEach((c, k) => {
      const ini = elementos.length, antes = new Set(nodos.keys());
      let t = c.trim(), op = '';
      const mo = /^\|\s*(?:\[([\s\S]*?)\])?\s*(?:\(([^)]*)\))?\s*\|/.exec(t); let nom = null;
      if (mo) { op = mo[1] || ''; nom = mo[2] || null; t = t.slice(mo[0].length).trim(); }
      if (libre || /^\\(node|draw|fill|path|filldraw|coordinate)\b/.test(t)) ejecutar(t, { ...limpio }, 1);
      else if (t !== '' || mo) {
        const n = crearNodo(limpio, `anchor=base,${est.estNodos},${nodosDe(`row ${r + 1}`)},${nodosDe(`column ${k + 1}`)},${op}`, `${nombre || 'm'}-${r + 1}-${k + 1}`, t, { x: 0, y: 0 }, est.matrizNodos === 'mate' ? { matNodo: true } : {});
        if (nom) nodos.set(nom, n);
      }
      const nuevos = elementos.slice(ini), cj = cajaDe(nuevos) || { x0: 0, y0: 0, x1: 0, y1: 0 };
      const centro = libre ? 0 : (cj.x0 + cj.x1) / 2;
      celdas.push({ r, k, nuevos, propios: [...nodos.keys()].filter((q) => !antes.has(q) || nuevos.some((e) => e === nodos.get(q))), centro });
      anchoI[k] = Math.max(anchoI[k] || 0, centro - cj.x0); anchoD[k] = Math.max(anchoD[k] || 0, cj.x1 - centro);
      alto[r] = Math.max(alto[r] || 0, cj.y1); prof[r] = Math.max(prof[r] || 0, -cj.y0);
    }));
    const X = [], Y = []; let x = 0, y = 0;
    anchoI.forEach((a, k) => { x += k ? est.sepCol + a : a; X[k] = x; x += anchoD[k]; });
    alto.forEach((a, r) => { y -= r ? est.sepFila + a : a; Y[r] = y; y -= prof[r]; });
    const tw = x, th = -y, w = Math.max(tw + 2 * est.innerSep, est.minW), h = Math.max(th + 2 * est.innerY, est.minH);
    const n = { x: 0, y: 0, w, h, os: est.lw / 2, forma: 'rectangle', giro: 0, tw, fuente: est.fuente, base: 0 };
    let p = en || { x: 0, y: 0 };
    if (est.de) { const q = coordRef(est.de.nodo), dir = DIRECCION[est.de.dir], ds = est.de.dist || est.nodeDistance, desde = q.nodo ? anclaje(q.nodo, oposicion(OPUESTA[est.de.dir])) : q; p = { x: desde.x + dir[0] * (ds[1] ?? ds[0]), y: desde.y + dir[1] * ds[0] }; }
    const off = anclaRel(n, est.ancla || 'center');
    n.x = p.x - off.x; n.y = p.y - off.y;
    const hechos = new Set();
    for (const c of celdas) {
      const v = { x: n.x - tw / 2 + X[c.k] - c.centro, y: n.y + th / 2 + Y[c.r] };
      moverElementos(c.nuevos, v);
      for (const q of c.propios) { const nn = nodos.get(q); if (nn && !hechos.has(nn)) { hechos.add(nn); if (!c.nuevos.includes(nn)) { nn.x += v.x; nn.y += v.y; } } }
    }
    if (nombre) nodos.set(nombre, n);
    elementos.splice(base0, 0, { k: 'nodo', ...n, tdx: 0, tdy: 0, html: null, texto: null, th, est: resumenEst(est) });
    const X0 = n.x - w / 2, X1 = n.x + w / 2, T = n.y + h / 2, B = n.y - h / 2;
    for (const [d, xx, s] of [[est.delimI, X0, -1], [est.delimD, X1, 1]]) {
      if (!d || d === '.') continue;
      const q = 4, P = (a, b) => ({ x: xx + s * a, y: b });
      let segs;
      if (/^[[\]]$/.test(d)) segs = [['M', P(-1, T)], ['L', P(2, T)], ['L', P(2, B)], ['L', P(-1, B)]];
      else if (d === '|' || d === 'vert') segs = [['M', P(1, T)], ['L', P(1, B)]];
      else if (/^(\{|\}|lbrace|rbrace)$/.test(d)) { const [a, b] = s < 0 ? [P(0, B), P(0, T)] : [P(0, T), P(0, B)]; segs = llave(a, b, { a: 5 }); }
      else segs = [['M', P(0, T)], ['C', P(q + 1, T - h * 0.25), P(q + 1, B + h * 0.25), P(0, B)]];
      trazo(segs, { ...est, dibujar: 'actual', lw: 0.6 });
    }
    return n;
  }

  let contClip = 0, ultimoClip = null;
  /** Estilo tdplot_main_coords de tikz-3dplot (ángulos θ y φ en grados). */
  let tdBase = null;
  function definirTdplot(thG, phG) {
    const th = thG * RAD, ph = phG * RAD;
    tdBase = [[Math.cos(ph), -Math.cos(th) * Math.sin(ph)], [Math.sin(ph), Math.cos(th) * Math.cos(ph)], [0, Math.sin(th)]];
    estiloEjes('tdplot_main_coords', tdBase); estiloEjes('tdplot_rotated_coords', tdBase);
  }
  function estiloEjes(nombre, M) { const f = (v) => +v.toFixed(6); estilos.set(nombre, ['x', 'y', 'z'].map((e, k) => `${e}={(${f(M[k][0])}cm,${f(M[k][1])}cm)}`).join(',')); }

  // ── decorations ──
  function decorarSegs(segs, d) {
    const tramos = aplanar(segs);
    if (!tramos.length) return segs;
    if (d.nombre === 'brace') {
      const p0 = tramos[0].pts[0], ult = tramos[tramos.length - 1].pts;
      return llave(p0, ult[ult.length - 1], d);
    }
    if (!DECOR_PATH.has(d.nombre)) {
      if (!['lineto', 'curveto', 'moveto'].includes(d.nombre)) aviso(`La decoración «${d.nombre}» no se dibuja`);
      return d.nombre === 'moveto' ? [] : segs;
    }
    const out = [];
    for (const t of tramos) {
      if (['border', 'ticks', 'crosses', 'expanding waves'].includes(d.nombre)) { out.push(...trazosSueltos(t.pts, d)); continue; }
      let pts = decorarPolilinea(t.pts, d);
      if (d.elevar) { const { en } = recorrido(t.pts), q = en(0), s = d.espejo ? -1 : 1; pts = pts.map((p) => ({ x: p.x - q.uy * d.elevar * s, y: p.y + q.ux * d.elevar * s })); }
      out.push(['M', pts[0]], ...pts.slice(1).map((p) => ['L', p]));
    }
    return out;
  }
  /** Marcas sobre el camino (markings): dibuja \arrow y ejecuta cualquier otro código en el sistema local de la marca. */
  function dibujarMarcas(segs, d, est, prof) {
    const pts = aplanar(segs, 32).flatMap((t) => t.pts);
    if (pts.length < 2) return;
    const { L, en } = recorrido(pts);
    for (const mk of d.marcas || []) {
      for (const pos of mk.posiciones) {
        let sPos = pos.dim ? (pos.v < 0 ? L + pos.v : pos.v) : (pos.v < 0 ? L * (1 + pos.v) : pos.v * L);
        sPos = Math.max(0, Math.min(L, sPos));
        const q = en(sPos);
        const resto = mk.cont.replace(/\\arrow(reversed)?\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*;?/g, (_, rev, op, cuerpo) => {
          const mo = /^\s*\[([\s\S]*?)\]\s*([\s\S]+)$/.exec(cuerpo); // \arrow{[red]>}
          if (mo && !op) { op = mo[1]; cuerpo = mo[2]; }
          const e2 = op ? estiloDe(est, op) : est;
          const spec = { ...(punta(puntaDe(cuerpo, est.tipoFlecha, false), est) || est.tipoFlecha) };
          const sg = rev ? -1 : 1, { puntas: pu } = colocarPuntas(spec, q, q.ux * sg, q.uy * sg, e2.lw);
          const color = Array.isArray(e2.dibujar) ? e2.dibujar : e2.color;
          elementos.push({ k: 'camino', segs: [['M', { x: q.x, y: q.y }]], est: { ...resumenCamino({ ...e2, dibujar: color, flechaI: null, flechaF: spec, dash: null, doble: null, patron: null, sombreado: null, rellenar: null }, 'draw'), sinTrazo: true }, flechas: false, puntasFijas: pu });
          return '';
        }).trim();
        if (resto && /\\[a-zA-Z]/.test(resto)) {
          ejecutar(resto, { ...est, mLienzo: [q.ux, q.uy, -q.uy, q.ux, q.x, q.y], matriz: [q.ux, q.uy, -q.uy, q.ux, q.x, q.y], ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 }, decorar: false, acciones: null, flechaI: null, flechaF: null, rellenar: null, citas: [], mapa: null }, prof + 1);
        }
      }
    }
  }

  // ── \pic: angle, right angle y los propios (nombre/.pic={…}) ──
  function dibujarPic(estBase, opc, cuerpo, en = null) {
    const m = /^\s*(right angle|angle)\s*(?:=\s*([\s\S]+?)\s*--\s*([\s\S]+?)\s*--\s*([\s\S]+?))?\s*$/.exec(cuerpo);
    if (!m) {
      const mp = /^\s*([^={]+?)\s*(?:=\s*([\s\S]*))?$/.exec(cuerpo), nom = mp && mp[1];
      if (!nom || !pics.has(nom)) throw new Error(`\\pic «${cuerpo.trim().slice(0, 30)}» no está definido`);
      const est = estiloDe(estBase, opc, 'camino'), p = en || aplicar(estBase.mLienzo, { x: 0, y: 0 }), z = est.mLienzo;
      const g = girarM(0); void g;
      const e2 = { ...est, mLienzo: [z[0], z[1], z[2], z[3], p.x + z[4] - estBase.mLienzo[4], p.y + z[5] - estBase.mLienzo[5]] }; rehacerMatriz(e2);
      ejecutar(pics.get(nom).replace(/#1/g, mp[2] || '').replace(/\\tikzpictext/g, (est.citas[0] || {}).texto || ''), e2, 2); return;
    }
    if (!m[2]) { m[2] = 'A'; m[3] = 'B'; m[4] = 'C'; }
    const sinPar = (t) => t.trim().replace(/^\(|\)$/g, '');
    const est = estiloDe(estBase, opc, 'camino');
    const prev = ctxCoord;
    ctxCoord = ctxDe(est);
    let A, B, C;
    try { A = coord(sinPar(m[2])); B = coord(sinPar(m[3])); C = coord(sinPar(m[4])); } finally { ctxCoord = prev; }
    const r = est.angRadio;
    const a1 = Math.atan2(A.y - B.y, A.x - B.x) / RAD; let a2 = Math.atan2(C.y - B.y, C.x - B.x) / RAD;
    while (a2 < a1) a2 += 360;
    while (a2 - a1 > 360) a2 -= 360;
    const P = (ang, rr) => ({ x: B.x + rr * Math.cos(ang * RAD), y: B.y + rr * Math.sin(ang * RAD) });
    const dibuja = est.dibujar && est.dibujar !== 'ninguno';
    const recto = m[1] === 'right angle', r0 = r;
    let segs, sector;
    if (recto) {
      const lado = r0 * Math.SQRT1_2, u = P(a1, lado), w = P(a2, lado), esq = { x: u.x + w.x - B.x, y: u.y + w.y - B.y };
      segs = [['M', u], ['L', esq], ['L', w]]; sector = [['M', B], ['L', u], ['L', esq], ['L', w], ['Z']];
    } else { const arcSegs = arco(B, r, r, a1, a2, ID); segs = [['M', P(a1, r)], ...arcSegs]; sector = [['M', B], ['L', P(a1, r)], ...arcSegs, ['Z']]; }
    if (est.rellenar || est.sombreado) elementos.push({ k: 'camino', segs: sector, est: resumenCamino({ ...est, dibujar: 'ninguno' }, 'fill'), flechas: false });
    if (dibuja) elementos.push({ k: 'camino', segs, est: resumenCamino(est, 'draw'), flechas: true });
    for (const c of est.citas || []) crearNodo({ ...estBase, citas: [], etiquetas: [], color: est.color }, `anchor=center,${est.opcPic || ''},${c.opc}`, null, c.texto, P((a1 + a2) / 2, r * est.angExc));
    if (recto && !(est.citas || []).length) { /* sin punto: como TikZ */ }
  }

  // ── caminos ──
  function camino(cmd, resto, estBase, prof = 0) {
    let i = 0;
    let s = resto;
    let est = { ...estBase };
    const ep = cada('every path');
    if (ep) est = estiloDe(est, ep, 'camino');
    const o0 = opcEn(s, saltar(s, 0));
    if (o0) { ctxCoord = ctxDe(est); est = estiloDe(est, o0.txt, 'camino'); i = o0.fin; }
    const prevCtx = ctxCoord;
    const inicioCamino = elementos.length; // el camino se dibuja debajo de los nodos que crea
    ctxCoord = ctxDe(est);
    const segs = []; // comandos: ['M',p] ['L',p] ['C',c1,c2,p] ['Z']
    let cur = null, ref = null, curNodo = null, ini = null, relAcum = null;
    const bordes = [];
    const mover = (p) => { if (segs.length && segs[segs.length - 1][0] === 'M') segs.pop(); segs.push(['M', p]); ini = p; };
    const aLocal = (p) => aplicar(invertir(est.mLienzo), p), aLienzo = (p) => aplicar(est.mLienzo, p);
    const cuerpoDe = (n) => n && (n.w || n.h);
    const inicioDesde = (hacia) => {
      // si el punto actual es un nodo con tamaño, el trazo empieza en su borde (una coordenada no tiene borde)
      if (cuerpoDe(curNodo)) { const b = bordeHacia(curNodo, hacia); mover(b); return b; }
      if (!segs.length || segs[segs.length - 1][0] === 'Z') mover(cur || aLienzo({ x: 0, y: 0 }));
      return cur || aLienzo({ x: 0, y: 0 });
    };
    const destino = (txt) => {
      let rel = 0, t = txt;
      if (t.startsWith('++')) { rel = 2; t = t.slice(2); } else if (t.startsWith('+')) { rel = 1; t = t.slice(1); }
      const pp = parEn(t, saltar(t, 0));
      const interior = pp ? pp.txt : t;
      if (rel) {
        const p0 = aLienzo({ x: 0, y: 0 }), o = ref || cur || p0, prevC = ctxCoord, mp = ctxCoord.mapa;
        if (mp) ctxCoord = { ...ctxCoord, mapa: { x: (v) => mp.x(v) - mp.x(0), y: (v) => mp.y(v) - mp.y(0) } };
        let q; try { q = coord(interior); } finally { ctxCoord = prevC; }
        // una coordenada con nombre no es un vector: su posición relativa al origen
        return { p: { x: o.x + q.x - p0.x, y: o.y + q.y - p0.y }, rel };
      }
      const p = coord(interior);
      return { p: { x: p.x, y: p.y }, nodo: p.nodo || null, rel };
    };
    const fijar = (d, p) => { cur = p; curNodo = d.nodo || null; if (d.rel !== 1) ref = p; };
    const leerCoord = () => {
      i = saltar(s, i);
      let pre = '';
      if (s.startsWith('++', i)) { pre = '++'; i += 2; } else if (s[i] === '+') { pre = '+'; i++; }
      i = saltar(s, i);
      const o = opcEn(s, i); if (o) { est = estiloDe(est, o.txt, 'camino'); ctxCoord = ctxDe(est); i = saltar(s, o.fin); }
      const p = parEn(s, i);
      if (!p) throw new Error(`Se esperaba una coordenada en «${s.slice(i, i + 20).trim() || 'el final del camino'}»`);
      i = p.fin;
      return pre + '(' + p.txt + ')';
    };
    /** Radio: con unidad se mide en el lienzo; sin ella, sobre los vectores x e y. */
    const radios = (rx, ry) => {
      if (rx.dim || ry.dim) return { m: est.mLienzo, rx: rx.dim ? rx.v : rx.v * PT_CM * Math.hypot(est.ex.x, est.ex.y), ry: ry.dim ? ry.v : ry.v * PT_CM * Math.hypot(est.ey.x, est.ey.y) };
      if (est.mapa) return { m: est.mLienzo, rx: rx.v * est.mapa.ux, ry: ry.v * est.mapa.uy };
      return { m: est.matriz, rx: rx.v * PT_CM, ry: ry.v * PT_CM };
    };
    let segAnt = null; // para «node[midway]»: [p0, …puntos]
    const marcasCamino = []; // marcas de plot (mark=*)
    /** Nodos y coordenadas escritos entre el operador y el destino: «-- node {…} (b)», «to coordinate[pos=.3] (m) (b)». */
    const leerEnMedio = () => {
      const l = [];
      for (;;) {
        i = saltar(s, i);
        if (s.startsWith('node', i)) { const nn = leerNodoEnCamino(s, i); l.push(nn); i = nn.fin; continue; }
        if (/^coordinate\b/.test(s.slice(i, i + 11))) { const nn = leerCoordenadaEnCamino(s, i); l.push(nn); i = nn.fin; continue; }
        if (/^edge node\b/.test(s.slice(i, i + 10))) { i += 5; continue; }
        break;
      }
      return l;
    };
    const cerrar = () => { segs.push(['Z']); cur = ini; curNodo = null; ref = ini; };
    const ponerMedio = (l, seg, e) => { for (const nn of l) colocarNodoEnSegmento({ ...nn, estPos: nn.estPos ?? 0.5 }, seg, e); };

    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length || s[i] === ';') break;
      if (++pasos > 300000) throw new Error('El dibujo es demasiado grande');
      const r = s.slice(i, i + 400);
      if (r[0] === '(' || r[0] === '+') {
        const d = destino(leerCoord());
        fijar(d, d.p);
        if (!cuerpoDe(d.nodo)) mover(d.p); else ini = d.p;
        segAnt = null;
        continue;
      }
      if (r.startsWith('--') || r.startsWith('-|') || r.startsWith('|-')) {
        const op = r.slice(0, 2); i += 2;
        const enMedio = leerEnMedio();
        const ciclo = s.startsWith('cycle', i);
        if (s.startsWith('plot', i)) { segs.enlazar = true; continue; }
        if (/^\\foreach|^\{|^\[/.test(s.slice(i, i + 8)) && !/^\[[^\]]*\]\s*\(/.test(s.slice(i, i + 200))) { segs.pendiente = op; if (s[i] === '[') continue; expandirAqui(); if (/^\s*--/.test(s.slice(i))) continue; i = saltar(s, i); }
        let d;
        if (ciclo) { i += 5; if (!ini) continue; d = { p: ini, nodo: null, rel: 0 }; } else d = destino(leerCoord());
        let objetivo = d.p;
        if (op === '--') {
          const a = inicioDesde(objetivo);
          if (cuerpoDe(d.nodo)) objetivo = bordeHacia(d.nodo, a);
          segAnt = [a, objetivo];
          if (!ciclo) segs.push(['L', objetivo]);
        } else {
          const lc = aLocal(cur || aLienzo({ x: 0, y: 0 })), ld = aLocal(d.p);
          const esquina = aLienzo(op === '-|' ? { x: ld.x, y: lc.y } : { x: lc.x, y: ld.y });
          const a = inicioDesde(esquina);
          // si la esquina cae en el centro del nodo destino, se llega desde el punto de partida
          if (cuerpoDe(d.nodo)) objetivo = bordeHacia(d.nodo, dist(esquina, d.p) > 1e-6 ? esquina : a);
          segs.push(['L', esquina]); if (!ciclo) segs.push(['L', objetivo]);
          segAnt = [a, esquina, objetivo];
        }
        if (ciclo) cerrar(); else fijar(d, d.p);
        ponerMedio(enMedio, segAnt, est);
        continue;
      }
      if (r.startsWith('..')) {
        const m = /^\.\.\s*controls\s*/.exec(r);
        if (!m) throw new Error('«..» sin «controls»');
        i += m[0].length;
        const c1 = destino(leerCoord()).p;
        i = saltar(s, i);
        let c2 = c1;
        if (s.startsWith('and', i)) {
          i = saltar(s, i + 3);
          // el segundo control relativo se mide desde el punto final
          const rel = s[i] === '+', t2 = leerCoord();
          if (rel) { const j = i; i = saltar(s, i); if (s.startsWith('..', i)) { i += 2; leerEnMedio(); if (!s.startsWith('cycle', i)) { const k = i, fin2 = destino(leerCoord()).p; i = k; const p0 = aLienzo({ x: 0, y: 0 }), q = coord(parEn(t2.replace(/^\++/, ''), 0).txt); c2 = { x: fin2.x + q.x - p0.x, y: fin2.y + q.y - p0.y }; } } i = j; } else c2 = destino(t2).p;
        }
        i = saltar(s, i);
        if (!s.startsWith('..', i)) throw new Error('Falta «..» al final de «controls»');
        i += 2;
        const enMedio = leerEnMedio();
        const ciclo = s.startsWith('cycle', i);
        let d;
        if (ciclo) { i += 5; d = { p: ini || cur, nodo: null, rel: 0 }; } else d = destino(leerCoord());
        const a = inicioDesde(c1);
        const fin = cuerpoDe(d.nodo) ? bordeHacia(d.nodo, c2) : d.p;
        segs.push(['C', c1, c2, fin]); segAnt = [a, c1, c2, fin];
        if (ciclo) cerrar(); else fijar(d, d.p);
        ponerMedio(enMedio, segAnt, est);
        continue;
      }
      if (r[0] === '[') { const o = opcEn(s, i); if (!o) throw new Error('Falta «]»'); est = estiloDe(est, o.txt); ctxCoord = ctxDe(est); i = o.fin; continue; }
      if (r[0] === '{' || r.startsWith('\\foreach')) { expandirAqui(); continue; }
      if (r[0] === '\\') { const m = /^\\([a-zA-Z]+)\s*/.exec(r); if (m && /^(pgfextra|relax|par|noindent)$/.test(m[1])) { i += m[0].length; if (m[1] === 'pgfextra') { const g = grupoEn(s, i); if (g) i = g.fin; } continue; } }
      const pal = /^[a-z]+/.exec(r);
      const palabra = pal ? pal[0] : '';
      if (palabra === 'rectangle') {
        i += 9;
        const enMedio = leerEnMedio();
        const d = destino(leerCoord());
        const a = cur || aLienzo({ x: 0, y: 0 }), b = d.p, la = aLocal(a), lb = aLocal(b);
        mover(a);
        segs.push(['L', aLienzo({ x: lb.x, y: la.y })], ['L', b], ['L', aLienzo({ x: la.x, y: lb.y })], ['Z']);
        fijar(d, b); segAnt = [a, b]; ini = b;
        ponerMedio(enMedio, segAnt, est);
        continue;
      }
      if (palabra === 'circle' || palabra === 'ellipse') {
        i += palabra.length;
        i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i);
        if (o) { e2 = estiloDe({ ...est, radio: null, radioX: null, radioY: null }, o.txt); i = o.fin; if (!e2.radio && !e2.radioX) { e2.radio = est.radio; e2.radioX = est.radioX; e2.radioY = est.radioY; } }
        let rx = e2.radioX ?? e2.radio, ry = e2.radioY ?? e2.radio;
        const j = saltar(s, i), p = !o && parEn(s, j);
        if (p) {
          i = p.fin;
          const partes = p.txt.split(/\s+and\s+/);
          rx = evaluar(partes[0]); ry = partes[1] ? evaluar(partes[1]) : rx;
        }
        if (rx == null) throw new Error('Falta el radio del círculo');
        const R = radios(rx, ry ?? rx);
        const c = cur || aLienzo({ x: 0, y: 0 });
        if (segs.length && segs[segs.length - 1][0] === 'M') segs.pop();
        elipse(segs, c, R.rx, R.ry, o && /rotate/.test(o.txt) ? mult(R.m, girarM(numero((/(?:^|,)\s*rotate\s*=\s*([^,]+)/.exec(o.txt) || [0, '0'])[1]))) : R.m);
        segAnt = null; ini = cur;
        continue;
      }
      if (palabra === 'arc') {
        i += 3; i = saltar(s, i);
        let a0, a1, rx, ry;
        const o = opcEn(s, i), p = !o && parEn(s, i);
        if (o) {
          const e2 = estiloDe({ ...est, anguloIni: null, anguloFin: null, anguloDelta: null }, o.txt); i = o.fin;
          a0 = e2.anguloIni ?? (e2.anguloFin != null && e2.anguloDelta != null ? e2.anguloFin - e2.anguloDelta : 0); a1 = e2.anguloFin ?? (e2.anguloDelta != null ? a0 + e2.anguloDelta : null);
          rx = e2.radioX ?? e2.radio; ry = e2.radioY ?? e2.radio ?? rx;
        } else if (p) {
          i = p.fin;
          const q = p.txt.split(':');
          a0 = numero(q[0]); a1 = numero(q[1]);
          const rr = q.slice(2).join(':').split(/\s+and\s+/);
          rx = evaluar(rr[0]); ry = rr[1] ? evaluar(rr[1]) : rx;
        }
        if (a0 == null || a1 == null || rx == null) throw new Error('Arco incompleto');
        const R = radios(rx, ry), a = cur || aLienzo({ x: 0, y: 0 });
        const v0 = aplicarV(R.m, { x: R.rx * Math.cos(a0 * RAD), y: R.ry * Math.sin(a0 * RAD) });
        const c = { x: a.x - v0.x, y: a.y - v0.y };
        if (!segs.length || segs[segs.length - 1][0] === 'Z' || cuerpoDe(curNodo)) mover(a);
        const pts = arco(c, R.rx, R.ry, a0, a1, R.m);
        segs.push(...pts);
        const finP = pts[pts.length - 1][3];
        segAnt = { punto: (t) => { const f = (a0 + (a1 - a0) * t) * RAD, v = aplicarV(R.m, { x: R.rx * Math.cos(f), y: R.ry * Math.sin(f) }); return { x: c.x + v.x, y: c.y + v.y }; } };
        cur = finP; curNodo = null; ref = finP;
        continue;
      }
      if (palabra === 'grid') {
        i += 4; i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i); if (o) { e2 = estiloDe(est, o.txt); i = o.fin; est = { ...est, color: e2.color, lw: e2.lw, dash: e2.dash }; }
        const d = destino(leerCoord());
        const [px, py] = e2.paso, conDim = px.dim || py.dim;
        const M = conDim ? est.mLienzo : est.matriz;
        const inv = invertir(M);
        const a = aplicar(inv, cur || aLienzo({ x: 0, y: 0 })), b = aplicar(inv, d.p);
        const [x0, x1] = [a.x, b.x].sort((u, v) => u - v), [y0, y1] = [a.y, b.y].sort((u, v) => u - v);
        const sx = px.dim ? px.v : px.v * PT_CM * (conDim ? est.ex.x : 1), sy = py.dim ? py.v : py.v * PT_CM * (conDim ? est.ey.y : 1);
        if (!(sx > 0) || !(sy > 0)) throw new Error('Paso de rejilla no válido');
        if ((x1 - x0) / sx > 400 || (y1 - y0) / sy > 400) throw new Error('Rejilla demasiado fina');
        if (segs.length && segs[segs.length - 1][0] === 'M') segs.pop();
        for (let x = Math.ceil(x0 / sx - 1e-6) * sx; x <= x1 + 1e-6; x += sx) segs.push(['M', aplicar(M, { x, y: y0 })], ['L', aplicar(M, { x, y: y1 })]);
        for (let y = Math.ceil(y0 / sy - 1e-6) * sy; y <= y1 + 1e-6; y += sy) segs.push(['M', aplicar(M, { x: x0, y })], ['L', aplicar(M, { x: x1, y })]);
        fijar(d, d.p); segAnt = null; mover(d.p);
        continue;
      }
      if (palabra === 'to' || palabra === 'edge') {
        i += palabra.length; i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i);
        if (o) { e2 = estiloDe({ ...est, outA: null, inA: null, curvar: 0, bucle: null, ...(palabra === 'edge' ? {} : {}) }, (palabra === 'edge' ? cada('every edge') : '') + o.txt); i = o.fin; }
        const nodosTo = leerEnMedio();
        const ciclo = s.startsWith('cycle', i);
        let d;
        if (ciclo) { i += 5; d = { p: ini, nodo: null, rel: 0 }; }
        else if (s[i] === '(' || s[i] === '+') d = destino(leerCoord());
        else if (e2.bucle || e2.bip) d = { p: cur, nodo: curNodo, rel: 0 };
        else throw new Error(`Falta el destino de «${palabra}»`);
        const desde = cur || aLienzo({ x: 0, y: 0 });
        if (e2.bip) {
          // circuitikz: el componente va centrado en el tramo
          dibujarBipolo(ctxExtra, e2, desde, d.p, prof);
          fijar(d, d.p); mover(d.p); segAnt = [desde, d.p]; ponerMedio(nodosTo, segAnt, e2);
          continue;
        }
        const curva = curvaTo(desde, d.p, e2, cuerpoDe(curNodo) ? curNodo : null, cuerpoDe(d.nodo) ? d.nodo : null);
        const recta = curva.recta;
        const paso = recta ? ['L', curva[3]] : ['C', curva[1], curva[2], curva[3]];
        const seg = recta ? [curva[0], curva[3]] : curva;
        if (palabra === 'edge') {
          const eE = { ...e2, dibujar: e2.dibujar || 'actual', rellenar: null };
          let sg = [['M', curva[0]], paso];
          if (eE.acortarI || eE.acortarF) sg = acortar(sg, eE.acortarI, eE.acortarF);
          if (eE.decorar && eE.decor && eE.decor.nombre && eE.decor.nombre !== 'markings') sg = decorarSegs(sg, eE.decor);
          elementos.push({ k: 'camino', segs: sg, est: resumenCamino(eE, 'draw'), flechas: true });
          for (const ac of eE.acciones || []) if (ac.decor !== false) { const dd = ac.decor || eE.decor; if (dd && dd.nombre === 'markings') dibujarMarcas(sg, dd, { ...eE, dibujar: 'actual' }, prof); }
        } else {
          if (cuerpoDe(curNodo) || !segs.length || segs[segs.length - 1][0] === 'Z') mover(curva[0]);
          segs.push(paso); segAnt = seg;
          if (ciclo) cerrar(); else fijar(d, d.p);
          if (o && e2.flechaF !== est.flechaF) est = { ...est, flechaI: e2.flechaI, flechaF: e2.flechaF };
        }
        const eN = palabra === 'edge' ? e2 : est;
        for (const c of e2.citas || []) {
          // librería quotes: "texto" en medio de la curva, a la izquierda (o a la derecha con ')
          const pc = /(?:^|,)\s*(?:pos\s*=\s*([\d.]+)|(near start)|(near end)|(at start)|(at end))/.exec(c.opc || ''), tp = pc ? (pc[1] ? +pc[1] : pc[2] ? 0.25 : pc[3] ? 0.75 : pc[4] ? 0 : 1) : 0.5;
          const sl = /\bsloped\b/.test(c.opc || ''), av = /(?:^|,)\s*(above|below|left|right|anchor|centered)\b/.test(c.opc || '');
          colocarNodoEnSegmento({ opc: (av ? '' : '') + (c.opc || ''), nombre: null, texto: c.texto, estPos: tp }, seg, { ...eN, citas: [], auto: av ? null : (e2.auto || 'left'), voltear: c.swap || e2.voltear, inclinado: sl });
        }
        ponerMedio(nodosTo, seg, { ...eN, auto: e2.auto ?? eN.auto, voltear: e2.voltear });
        continue;
      }
      if (palabra === 'node') {
        const nn = leerNodoEnCamino(s, i);
        i = nn.fin;
        if (nn.at) { const q = coord(nn.at); nodoConHijos(nn, q); continue; }
        if (segAnt && nn.estPos != null) colocarNodoEnSegmento(nn, segAnt, est);
        else if (segAnt && (est.auto || est.inclinado || /\bsloped\b|\bauto\b/.test(nn.opc))) colocarNodoEnSegmento({ ...nn, estPos: 1 }, segAnt, est);
        else nodoConHijos(nn, cur || aLienzo({ x: 0, y: 0 }));
        continue;
      }
      if (palabra === 'coordinate') {
        const nn = leerCoordenadaEnCamino(s, i); i = nn.fin;
        if (nn.at) crearNodo(est, 'coordinate,' + nn.opc, nn.nombre, '', coord(nn.at));
        else if (segAnt && nn.estPos != null) colocarNodoEnSegmento(nn, segAnt, est);
        else crearNodo({ ...est, mLienzo: est.mLienzo }, 'coordinate,' + nn.opc, nn.nombre, '', cur || aLienzo({ x: 0, y: 0 }));
        continue;
      }
      if (palabra === 'plot') { plot(); continue; }
      if (palabra === 'cycle') { i += 5; if (ini && segs.length) cerrar(); continue; }
      if (palabra === 'let') {
        const f = finLet(s, i + 3);
        const def = s.slice(i + 3, f.ini);
        let cola = s.slice(f.fin);
        const inv = invertir(ctxCoord.mLienzo), regs = [];
        for (const x of dividirComas(def)) {
          const m = /^\\([pn])\s*(?:\{([^}]*)\}|(\w))\s*=\s*([\s\S]+)$/.exec(x);
          if (!m) throw new Error(`«let» no entendido: ${x}`);
          const nom = m[2] ?? m[3];
          const pon = (t) => { for (const [k, n, v] of regs) t = t.replace(new RegExp(`\\\\${k}\\s*(?:\\{${n}\\}|${n}(?![0-9a-zA-Z]))`, 'g'), v); return t; };
          const val = pon(m[4].trim());
          if (m[1] === 'p') { const pp = parEn(val, 0), q = aplicar(inv, coord(pp ? pp.txt : val)); regs.push(['p', nom, `${q.x.toFixed(4)}pt,${q.y.toFixed(4)}pt`], ['x', nom, `${q.x.toFixed(4)}pt`], ['y', nom, `${q.y.toFixed(4)}pt`]); }
          else { const v = evaluar(sinLlaves(val)); regs.push(['n', nom, `${+v.v.toFixed(4)}${v.dim ? 'pt' : ''}`]); }
        }
        for (const [k, n, v] of regs) cola = cola.replace(new RegExp(`\\\\${k}\\s*(?:\\{${n}\\}|${n}(?![0-9a-zA-Z]))`, 'g'), v);
        s = cola; i = 0;
        continue;
      }
      if (palabra === 'sin' || palabra === 'cos') {
        i += 3;
        const d = destino(leerCoord());
        const a = aLocal(inicioDesde(d.p)), b = aLocal(d.p), dx = b.x - a.x, dy = b.y - a.y;
        // las mismas Bézier que usa pgf para un cuarto de onda
        const c = palabra === 'sin' ? [{ x: a.x + 0.3260 * dx, y: a.y + 0.5122 * dy }, { x: a.x + 0.6380 * dx, y: b.y }] : [{ x: a.x + 0.3620 * dx, y: a.y }, { x: a.x + 0.6740 * dx, y: a.y + 0.4878 * dy }];
        const [c1, c2] = c.map(aLienzo), A = aLienzo(a);
        segs.push(['C', c1, c2, d.p]); segAnt = [A, c1, c2, d.p]; fijar(d, d.p);
        continue;
      }
      if (palabra === 'parabola') {
        i += 8; i = saltar(s, i);
        let alFinal = false, altura = null, pb = 0;
        const o = opcEn(s, i); if (o) { alFinal = /bend at end/.test(o.txt); const h = /parabola height\s*=\s*([^,]+)/.exec(o.txt); if (h) { altura = longitud(h[1], 1); pb = 0.5; } const q = /bend pos\s*=\s*([^,]+)/.exec(o.txt); if (q) pb = numero(q[1]); i = saltar(s, o.fin); }
        let vert = null;
        if (s.startsWith('bend', i)) { i += 4; vert = destino(leerCoord()).p; i = saltar(s, i); }
        const d = destino(leerCoord());
        const a = aLocal(inicioDesde(d.p)), c = aLocal(d.p);
        let v = vert ? aLocal(vert) : alFinal ? c : a;
        if (altura != null && !vert) v = { x: a.x + (c.x - a.x) * pb, y: a.y + (c.y - a.y) * pb + altura };
        // tramo con vértice en v: Bézier exacta de la parábola
        const tramo = (p, q, enQ) => { const u = enQ ? { x: (p.x + q.x) / 2, y: q.y } : { x: (p.x + q.x) / 2, y: p.y }; return ['C', { x: p.x + 2 / 3 * (u.x - p.x), y: p.y + 2 / 3 * (u.y - p.y) }, { x: q.x + 2 / 3 * (u.x - q.x), y: q.y + 2 / 3 * (u.y - q.y) }, q]; };
        const L = [];
        if (dist(a, v) > 1e-6) L.push(tramo(a, v, true));
        if (dist(v, c) > 1e-6) L.push(tramo(v, c, false));
        for (const q of L) segs.push([q[0], ...q.slice(1).map(aLienzo)]);
        segAnt = L.length === 1 ? [aLienzo(a), ...L[0].slice(1).map(aLienzo)] : [aLienzo(a), aLienzo(c)]; fijar(d, d.p);
        continue;
      }
      if (palabra === 'pic') {
        i += 3; i = saltar(s, i);
        let op = '';
        for (;;) {
          const o = opcEn(s, i); if (o) { op += (op ? ',' : '') + o.txt; i = saltar(s, o.fin); continue; }
          if (s[i] === '(') { const p = parEn(s, i); i = saltar(s, p.fin); continue; }
          break;
        }
        const g = grupoEn(s, i);
        if (!g) throw new Error('«pic» sin «{…}»');
        i = g.fin;
        dibujarPic(est, op, g.txt, cur);
        continue;
      }
      if (palabra === 'decorate') { // «decorate[decoration=…] { camino }»: se dibuja el camino sin decorar
        i += 8; i = saltar(s, i); const o = opcEn(s, i); if (o) i = o.fin; aviso('«decorate {…}» dentro de un camino se dibuja sin la decoración'); continue;
      }
      if (palabra === 'svg') throw new Error('«svg» no se admite en un camino');
      if (palabra === 'child') { const n = curNodo || { x: (cur || { x: 0 }).x, y: (cur || { y: 0 }).y, w: 0, h: 0, forma: 'coordinate' }; i = arbol(s, i, n, est, 1); continue; }
      if (palabra === 'foreach') { s = s.slice(0, i) + '\\' + s.slice(i); continue; }
      throw new Error(`No se entiende «${r.slice(0, 24)}»`);
    }
    terminar();
    ctxCoord = prevCtx;
    return i;

    /** \foreach o {…} dentro del camino: se sustituye por su contenido y se sigue leyendo. */
    function expandirAqui() {
      if (s[i] === '{') { const g = grupoEn(s, i); if (!g) throw new Error('Falta «}»'); s = s.slice(0, i) + ' ' + g.txt + ' ' + s.slice(g.fin); return; }
      const f = leerForeach(s, i + 8, true);
      s = s.slice(0, i) + ' ' + f.cuerpos.map((c) => sinLlaves(sustituir(c))).join(' ') + ' ' + s.slice(f.fin);
    }
    function nodoConHijos(nn, q) {
      const nodo = crearNodo(est, nn.opc, nn.nombre, nn.texto, q);
      i = saltar(s, i);
      if (/^child\b/.test(s.slice(i, i + 6))) i = arbol(s, i, nodo, est, 1);
    }
    function plot() {
      i += 4; i = saltar(s, i);
      let e2 = est;
      const o = opcEn(s, i); if (o) { e2 = estiloDe(est, o.txt); i = saltar(s, o.fin); }
      const pts = [];
      if (s.startsWith('coordinates', i)) {
        i = saltar(s, i + 11);
        const g = grupoEn(s, i); if (!g) throw new Error('plot coordinates sin lista');
        i = g.fin;
        for (let j = 0; j < g.txt.length;) { j = saltar(g.txt, j); const p = parEn(g.txt, j); if (!p) { j++; continue; } pts.push(coord(p.txt)); j = p.fin; }
      } else if (/^(function|file)/.test(s.slice(i, i + 8))) throw new Error('«plot function» y «plot file» necesitan archivos externos: escribe la expresión o las coordenadas');
      else {
        const p = parEn(s, i); if (!p) throw new Error('plot sin expresión');
        i = p.fin;
        const [a, b] = e2.dominio;
        const n = e2.muestras;
        const v = e2.variable.replace(/^\\/, '').replace(/[{}]/g, '');
        const re = new RegExp(`\\\\${v}(?![a-zA-Z])`, 'g');
        const xs = e2.puntosEn || Array.from({ length: n }, (_, k) => a + (b - a) * k / (n - 1));
        let fallos = 0, ult = null;
        for (const x of xs) { try { const q = coord(p.txt.replace(re, `(${x})`)); if (Number.isFinite(q.x) && Number.isFinite(q.y)) pts.push(q); } catch (e) { fallos++; ult = e; } }
        if (!pts.length && fallos) throw ult;
      }
      if (!pts.length) return;
      if (e2.marca) for (const p of pts) marcasCamino.push({ p, est: e2 });
      const enlazar = segs.enlazar; segs.enlazar = false;
      if (!e2.soloMarcas) {
        const O = aLienzo({ x: 0, y: 0 });
        if (e2.plotTipo && /comb|bar/.test(e2.plotTipo)) for (const p of pts) segs.push(['M', e2.plotTipo[0] === 'y' ? { x: p.x, y: O.y } : { x: O.x, y: p.y }], ['L', p]);
        else {
          if (enlazar && cur) { inicioDesde(pts[0]); segs.push(['L', pts[0]]); } else mover(pts[0]);
          if (e2.plotTipo === 'const plot') for (let k = 1; k < pts.length; k++) segs.push(['L', { x: pts[k].x, y: pts[k - 1].y }], ['L', pts[k]]);
          else if (e2.liso && pts.length > 2) suave(segs, pts, e2.tension, e2.cerradaPlot);
          else for (const p of pts.slice(1)) segs.push(['L', p]);
          if (e2.cerradaPlot) segs.push(['Z']);
        }
      }
      if (e2 !== est && (e2.lw !== est.lw || e2.color !== est.color || e2.dash !== est.dash || e2.dibujar !== est.dibujar)) est = { ...est, lw: e2.lw, color: e2.color, dash: e2.dash, dibujar: e2.dibujar, opac: e2.opac };
      cur = pts[pts.length - 1]; ref = cur; curNodo = null;
      const R = pts.length > 1 ? recorrido(pts) : null;
      segAnt = R ? { punto: (t) => R.en(R.L * t) } : null;
    }
    function terminar() {
      while (segs.length && segs[segs.length - 1][0] === 'M') segs.pop();
      const tipo = cmd === 'path' ? (est.dibujar && est.dibujar !== 'ninguno' ? 'draw' : null) : cmd;
      const conTrazo = segs.some((x) => x[0] !== 'M');
      let segsF = segs.filter(() => true);
      if (est.redondeo && conTrazo) segsF = redondearEsquinas(segsF, est.redondeo);
      if (est.nombreCamino && conTrazo) caminosNombrados.set(est.nombreCamino, segsF);
      if (cmd === 'clip') {
        if (conTrazo) { const id = ++contClip; elementos.push({ k: 'clip', id, segs: segsF, par: est.reglaPar }); ultimoClip = id; }
      } else if (conTrazo && (tipo || est.rellenar || est.patron || est.sombreado || est.acciones)) {
        if (est.acortarI || est.acortarF) segsF = acortar(segsF, est.acortarI, est.acortarF);
        const nodosDelCamino = elementos.splice(inicioCamino);
        const accion = (ac) => {
          const e3 = { ...ac.est, clips: est.clips, acciones: null, flechaI: ac.est.flechaI === est.flechaI ? null : ac.est.flechaI, flechaF: ac.est.flechaF === est.flechaF ? null : ac.est.flechaF };
          const dd = ac.decor === false ? null : ac.decor || est.decor;
          if (dd && dd.nombre === 'markings') { dibujarMarcas(segsF, dd, { ...e3, dibujar: e3.dibujar && e3.dibujar !== 'ninguno' ? e3.dibujar : (est.dibujar || 'actual') }, prof); return; }
          if (dd && !e3.dibujar && !e3.rellenar) e3.dibujar = est.dibujar && est.dibujar !== 'ninguno' ? est.dibujar : 'actual';
          if (!e3.dibujar && !e3.rellenar && !e3.patron && !e3.sombreado) return;
          elementos.push({ k: 'camino', segs: dd && dd.nombre ? decorarSegs(segsF, dd) : segsF, est: resumenCamino(e3, e3.dibujar && e3.dibujar !== 'ninguno' ? 'draw' : null), flechas: true });
        };
        for (const ac of est.acciones || []) if (ac.pre) accion(ac);
        const dec = est.decorar && est.decor && est.decor.nombre ? est.decor : null;
        if (tipo || est.rellenar || est.patron || est.sombreado) {
          if (dec && dec.nombre === 'markings') dibujarMarcas(segsF, dec, est, prof);
          else elementos.push({ k: 'camino', segs: dec ? decorarSegs(segsF, dec) : segsF, est: resumenCamino(est, tipo), flechas: true });
        }
        for (const ac of est.acciones || []) if (!ac.pre) accion(ac);
        elementos.push(...nodosDelCamino);
      }
      for (const { p, est: em } of marcasCamino) ponerMarca(p, em);
      if (est.fondo) { const nuevos = elementos.splice(inicioCamino); elementos.unshift(...nuevos); }
    }
    function leerCab(s2, j) {
      let op = '', nombre = null, at = null;
      for (;;) {
        j = saltar(s2, j);
        const o = opcEn(s2, j); if (o) { op += (op ? ',' : '') + o.txt; j = o.fin; continue; }
        if (s2[j] === '(') { const p = parEn(s2, j); nombre = p.txt.trim(); j = p.fin; continue; }
        if (s2.startsWith('at', j) && /[\s($]/.test(s2[j + 2] || '')) { j = saltar(s2, j + 2); const p = parEn(s2, j); if (!p) throw new Error('«at» sin coordenada'); at = p.txt; j = p.fin; continue; }
        break;
      }
      return { op, nombre, at, j };
    }
    function leerNodoEnCamino(s2, j) {
      const c = leerCab(s2, j + 4);
      const g = grupoEn(s2, c.j);
      if (!g && !/node contents/.test(c.op)) throw new Error('Nodo sin texto «{…}»');
      return { opc: c.op, nombre: c.nombre, at: c.at, texto: g ? g.txt : '', fin: g ? g.fin : c.j, estPos: estiloDe({ ...est, pos: null }, c.op).pos };
    }
    function leerCoordenadaEnCamino(s2, j) {
      const c = leerCab(s2, j + 10);
      if (!c.nombre) throw new Error('«coordinate» sin nombre');
      return { opc: c.op, nombre: c.nombre, at: c.at, texto: '', fin: c.j, estPos: estiloDe({ ...est, pos: null }, c.op).pos, coordenada: true };
    }
    function colocarNodoEnSegmento(nn, seg, e) {
      const t = nn.estPos == null ? 1 : nn.estPos;
      const p = puntoEn(seg, t);
      let opc = nn.opc || '';
      if (nn.coordenada) { crearNodo(e, 'coordinate,' + opc, nn.nombre, '', p); return; }
      const e1 = estiloDe({ ...e, ancla: null, desplazar: null }, opc, 'nodo');
      const a = puntoEn(seg, Math.max(0, t - 0.01)), b = puntoEn(seg, Math.min(1, t + 0.01));
      let ang = Math.atan2(b.y - a.y, b.x - a.x) / RAD;
      if (e1.auto && !e1.ancla) opc = `anchor=${anclaHacia((e1.inclinado ? 0 : ang) + ((e1.auto === 'left') !== e1.voltear ? 90 : -90) * (e1.inclinado && (ang > 90.01 || ang < -90.01) ? -1 : 1))},${opc}`;
      if (e1.inclinado) {
        // «sloped»: el texto sigue la dirección del tramo, sin quedar boca abajo
        if (ang > 90.01) ang -= 180; else if (ang < -90.01) ang += 180;
        opc = `rotate=${ang.toFixed(3)},${opc}`;
      }
      crearNodo({ ...e, inclinado: false, auto: null }, opc, nn.nombre, nn.texto, p);
    }
  }
  function finLet(s, i) {
    let d = 0;
    for (let j = i; j < s.length; j++) { const c = s[j]; if (c === '\\') { continue; } if ('({['.includes(c)) d++; else if (')}]'.includes(c)) d--; else if (d === 0 && /^\sin[\s(]/.test(s.slice(j, j + 4))) return { ini: j, fin: j + 3 }; }
    throw new Error('«let» sin «in»');
  }
  function ponerMarca(p, em) {
    const { segs: ms, relleno } = marcaSegs(em.marca, p, em.marcaTam || 2);
    const color = Array.isArray(em.dibujar) ? em.dibujar : em.color, cr = em.marcaColor || color;
    const eM = { ...em, dash: null, flechaI: null, flechaF: null, patron: null, sombreado: null, doble: null, dibujar: color, rellenar: relleno ? cr : null, rellenoExplicito: relleno };
    elementos.push({ k: 'camino', segs: ms, est: resumenCamino(eM, relleno ? 'filldraw' : 'draw'), flechas: false });
  }

  function curvaTo(a, b, e, na, nb) {
    const g0 = Math.atan2(e.mLienzo[1], e.mLienzo[0]) / RAD; // out= e in= giran con el scope
    let out = e.outA == null ? null : e.outA + g0, inn = e.inA == null ? null : e.inA + g0;
    if (e.bucle) {
      const c = { above: 90, below: 270, left: 180, right: 0 }[e.bucle] ?? 90, n = na || nb;
      const abre = 15, p0 = n ? borde(n, c + abre) : a, p3 = n ? borde(n, c - abre) : b, k = Math.max(3.13 * dist(p0, p3), e.minDist || 14.2);
      const P = (q, g) => ({ x: q.x + k * Math.cos(g * RAD), y: q.y + k * Math.sin(g * RAD) });
      return [p0, P(p0, c + abre), P(p3, c - abre), p3];
    }
    const ang = Math.atan2(b.y - a.y, b.x - a.x) / RAD;
    if (e.curvar) { out = ang + e.curvar; inn = ang + 180 - e.curvar; }
    if (out == null && inn == null) {
      const p0 = na ? bordeHacia(na, b) : a, p3 = nb ? bordeHacia(nb, a) : b;
      const r = [p0, lerp(p0, p3, 1 / 3), lerp(p0, p3, 2 / 3), p3]; r.recta = true; return r;
    }
    if (out == null) out = 45; if (inn == null) inn = 135;
    const p0 = na ? borde(na, out) : a, p3 = nb ? borde(nb, inn) : b;
    const k = Math.max(0.3915 * e.holgura * dist(p0, p3), e.minDist || 0);
    return [p0, { x: p0.x + k * Math.cos(out * RAD), y: p0.y + k * Math.sin(out * RAD) }, { x: p3.x + k * Math.cos(inn * RAD), y: p3.y + k * Math.sin(inn * RAD) }, p3];
  }
  function puntoEn(seg, t) {
    if (seg.punto) return seg.punto(t);
    if (seg.length === 4 && seg[1] && seg[2]) {
      const [p0, p1, p2, p3] = seg; const u = 1 - t;
      return { x: u ** 3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t ** 3 * p3.x, y: u ** 3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t ** 3 * p3.y };
    }
    if (seg.length === 3) return t <= 0.5 ? lerp(seg[0], seg[1], t * 2) : lerp(seg[1], seg[2], (t - 0.5) * 2);
    return lerp(seg[0], seg[seg.length - 1], t);
  }
  function arbol(s, i, padre, est, nivel) {
    const hijos = [];
    for (;;) {
      i = saltar(s, i);
      if (!/^child\b/.test(s.slice(i, i + 6))) break;
      i += 5; i = saltar(s, i);
      let op = '';
      const o = opcEn(s, i); if (o) { op = o.txt; i = saltar(s, o.fin); }
      if (s.startsWith('foreach', i) || s.startsWith('\\foreach', i)) { const f = leerForeach(s, i + (s[i] === '\\' ? 8 : 7), true); for (const c of f.cuerpos) hijos.push({ op, cuerpo: c.replace(/^\s*\{([\s\S]*)\}\s*$/, '$1') }); i = f.fin; continue; }
      const g = grupoEn(s, i);
      hijos.push({ op, cuerpo: g ? g.txt : '' }); if (g) i = g.fin;
    }
    const eNivel = estiloDe(est, est.niveles[nivel] || '');
    const n = hijos.length;
    hijos.forEach((h, k) => {
      if (/\bmissing\b/.test(h.op)) return;
      const off = (k - (n - 1) / 2) * eNivel.hermanos;
      const ang = { down: -90, up: 90, right: 0, left: 180, south: -90, north: 90, east: 0, west: 180 }[eNivel.crecer] ?? (Number.isFinite(+eNivel.crecer) ? +eNivel.crecer : -90);
      const c = Math.cos(ang * RAD), sn = Math.sin(ang * RAD);
      // los hermanos van en sentido antihorario respecto a la dirección de crecimiento
      const v = aplicarV(est.mLienzo, { x: c * eNivel.nivel - sn * off, y: sn * eNivel.nivel + c * off });
      const en = { x: padre.x + v.x, y: padre.y + v.y };
      const eh = estiloDe(eNivel, h.op);
      let cuerpo = h.cuerpo.trim();
      let hijo;
      const cab = /^(node|coordinate)\b/.exec(cuerpo);
      if (cab) {
        let j = cab[0].length, op = '', nombre = null;
        for (;;) {
          j = saltar(cuerpo, j);
          const o = opcEn(cuerpo, j); if (o) { op += (op ? ',' : '') + o.txt; j = o.fin; continue; }
          if (cuerpo[j] === '(') { const p = parEn(cuerpo, j); nombre = p.txt.trim(); j = p.fin; continue; }
          break;
        }
        const g = cab[1] === 'node' ? grupoEn(cuerpo, j) : null;
        if (cab[1] === 'node' && !g) throw new Error('Nodo hijo sin texto');
        hijo = crearNodo({ ...eh, ancla: null, de: null, desplazar: null }, (cab[1] === 'coordinate' ? 'coordinate,' : '') + op, nombre, g ? g.txt : '', en);
        cuerpo = cuerpo.slice(g ? g.fin : j).trim();
      } else hijo = { x: en.x, y: en.y, w: 0, h: 0, forma: 'coordinate' };
      if (/^child\b/.test(cuerpo)) { const f = arbol(cuerpo, 0, hijo, eh, nivel + 1); cuerpo = cuerpo.slice(f).trim(); }
      let eA = eh; const rotulos = [];
      const me = /^edge from parent\s*(?:path)?/.exec(cuerpo);
      if (me) {
        let j = saltar(cuerpo, me[0].length); const o = opcEn(cuerpo, j); if (o) { eA = estiloDe(eh, o.txt); j = saltar(cuerpo, o.fin); }
        while (/^node\b/.test(cuerpo.slice(j))) { j = saltar(cuerpo, j + 4); let op = ''; const q = opcEn(cuerpo, j); if (q) { op = q.txt; j = saltar(cuerpo, q.fin); } const g = grupoEn(cuerpo, j); if (!g) break; rotulos.push([op, g.txt]); j = saltar(cuerpo, g.fin); }
      } else if (cuerpo) aviso(`Dentro de «child» no se entiende «${cuerpo.slice(0, 20)}»`);
      const ea = estilos.get('edge from parent'); if (ea && typeof ea === 'string') eA = estiloDe(eA, ea);
      const a = bordeHacia(padre, hijo), b = bordeHacia(hijo, padre);
      elementos.push({ k: 'camino', segs: [['M', a], ['L', b]], est: resumenCamino({ ...eA, rellenar: null, patron: null, dibujar: Array.isArray(eA.dibujar) ? eA.dibujar : 'actual' }, 'draw'), flechas: true });
      for (const [op, t] of rotulos) { const q = estiloDe({ ...eA, pos: null }, op).pos ?? 0.5; crearNodo({ ...eA, ancla: null }, op, null, t, lerp(a, b, q)); }
    });
    return i;
  }
  const punta = (f, e) => { if (!f) return f; const { def, ...r } = f; const p = def ? { ...e.tipoFlecha, ...(def.extra || {}), invertida: !!e.tipoFlecha.invertida !== !!f.invertida } : r; return { ...p, sig: punta(f.sig, e) }; };
  const resumenCamino = (e, tipo) => ({
    dibujar: tipo === 'draw' || tipo === 'filldraw' ? (e.dibujar === 'ninguno' ? null : colorFinal(e.dibujar, e)) : (e.dibujar && e.dibujar !== 'ninguno' ? colorFinal(e.dibujar, e) : null),
    // con «pattern», \fill solo pone la trama (salvo que se dé fill=color)
    rellenar: e.patron && !e.rellenoExplicito && !e.sombreado ? null : (tipo === 'fill' || tipo === 'filldraw' ? colorFinal(e.rellenar, e) : (e.rellenar ? colorFinal(e.rellenar, e) : null)) || (e.sombreado ? COLORES.lightgray : null),
    lw: e.lw, dash: e.dash, flechaI: punta(e.flechaI, e), flechaF: punta(e.flechaF, e), opacDib: e.opac * e.opacDib, opacRel: e.opac * e.opacRel, redondeo: e.redondeo,
    sombreado: e.sombreado, sombra: e.sombra,
    patron: e.patron, patronColor: e.patronColor || null, doble: e.doble, dobleDist: e.dobleDist, cap: e.cap, join: e.join, reglaPar: e.reglaPar, clips: e.clips || [],
  });

  // ── sentencias ──
  const fuentesSueltas = /^(tiny|scriptsize|footnotesize|small|normalsize|large|Large|LARGE|huge|Huge|bfseries|itshape|sffamily|ttfamily)$/;
  /** \ifthenelse{\equal{a}{b}}, {a < b}, \NOT, \AND, \OR · \ifnum a<b, \ifdim, \ifodd */
  function condicion(t) {
    t = sustituir(t).trim();
    const o = /^([\s\S]+?)\\(or|OR|and|AND)\b([\s\S]+)$/.exec(t);
    if (o) return /or/i.test(o[2]) ? condicion(o[1]) || condicion(o[3]) : condicion(o[1]) && condicion(o[3]);
    if (/^\\(not|NOT)\b/.test(t)) return !condicion(t.slice(4));
    if (t.startsWith('\\(')) return condicion(t.replace(/^\\\(|\\\)$/g, ''));
    const e = /^\\equal\s*/.exec(t);
    if (e) { const a = grupoEn(t, e[0].length), b = grupoEn(t, saltar(t, a.fin)); return a.txt.trim() === b.txt.trim(); }
    const d = /^\\(lengthtest|isodd)\s*/.exec(t); if (d) { const g = grupoEn(t, d[0].length), x = g ? g.txt : t.slice(d[0].length); return d[1] === 'isodd' ? Math.abs(numero(x) % 2) === 1 : condicion(x); }
    return !!numero(t.replace(/(?<![<>=!])=(?!=)/g, '=='));
  }
  /** Lee \if… … \else … \fi desde i; devuelve { si, no, fin }. */
  function leerIf(s, i) {
    let d = 0, corte = -1;
    const re = /\\(if(?!thenelse)[a-z]*|else|fi)(?![a-zA-Z])/g; re.lastIndex = i;
    let m;
    while ((m = re.exec(s))) {
      if (m[1] === 'fi') { if (d === 0) return { si: s.slice(i, corte < 0 ? m.index : corte), no: corte < 0 ? '' : s.slice(corte + 5, m.index), fin: m.index + 3 }; d--; }
      else if (m[1] === 'else') { if (d === 0) corte = m.index; } else d++;
    }
    throw new Error('Falta \\fi');
  }
  function definirMacro(s, j, cmd) {
    if (cmd === 'def' || cmd === 'edef' || cmd === 'gdef' || cmd === 'xdef') {
      const m = /^\s*\\([a-zA-Z]+)\s*((?:#\d)*)\s*/.exec(s.slice(j)); if (!m) throw new Error(`\\${cmd} no entendido`);
      const g = grupoEn(s, j + m[0].length); if (!g) throw new Error(`\\${cmd} no entendido`);
      const n = m[2].length / 2;
      macros.set(m[1], n ? { n, cuerpo: g.txt } : cmd === 'def' && new RegExp(`\\\\${m[1]}(?![a-zA-Z])`).test(g.txt) ? sustituir(g.txt) : cmd[0] === 'd' ? g.txt : sustituir(g.txt)); return g.fin;
    }
    const m = /^\*?\s*(?:\{\s*\\([a-zA-Z]+)\s*\}|\\([a-zA-Z]+))\s*(?:\[(\d)\])?\s*/.exec(s.slice(j)); if (!m) throw new Error(`\\${cmd} no entendido`);
    let k = j + m[0].length, def = null;
    const o = m[3] ? opcEn(s, k) : null; if (o) { def = o.txt; k = saltar(s, o.fin); }
    const g = grupoEn(s, k); if (!g) throw new Error(`\\${cmd} no entendido`);
    const nom = m[1] || m[2];
    if (cmd === 'providecommand' && macros.has(nom)) return g.fin;
    macros.set(nom, m[3] ? { n: +m[3], def, cuerpo: g.txt } : g.txt); return g.fin;
  }
  const ARGS = { tdplotsetmaincoords: 2, tdplotsetrotatedcoords: 3, tdplotsetcoord: 4, usetikzlibrary: 1, usepgfplotslibrary: 1, usepackage: 1, pgfplotsset: 1, pgfdeclarelayer: 1, pgfsetlayers: 1, RequirePackage: 1, ctikzset: 1, sisetup: 1, pgfmathsetseed: 1, pgfkeys: 1, tikzexternalize: 0, caption: 1, label: 1, vspace: 1, hspace: 1, pgfplotscolormap: 1, setlength: 2, newlength: 1, pagestyle: 1, geometry: 1 };
  const NADA = new Set(['centering', 'noindent', 'par', 'relax', 'smallskip', 'medskip', 'bigskip', 'makeatletter', 'makeatother', 'hfill', 'quad', 'qquad', 'newpage', 'clearpage', 'leavevmode', 'resetcm', 'breakforeach', 'pgfplotsset']);
  function ejecutar(codigo, estBase, prof = 0) {
    const previo = ctxCoord; // quien llama a mitad de un camino sigue con sus coordenadas
    try { ejecutarBloque(codigo, estBase, prof); } finally { ctxCoord = previo; }
  }
  function ejecutarBloque(codigo, estBase, prof) {
    if (prof > 40) throw new Error('Demasiados niveles anidados');
    let s = codigo;
    let i = 0;
    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length) break;
      if (++pasos > 300000) { aviso('El dibujo es demasiado grande: se corta'); return; }
      const ini = i;
      try {
        if (s[i] === ';' || s[i] === '}') { i++; continue; }
        if (s[i] === '{') { const g = grupoEn(s, i); const m0 = new Map(macros); ejecutar(g ? g.txt : '', { ...estBase }, prof + 1); void m0; i = g ? g.fin : s.length; continue; }
        const mEnv = /^\\begin\s*\{([a-zA-Z]+\*?)\}/.exec(s.slice(i, i + 60));
        if (mEnv) {
          const env = mEnv[1];
          let j = i + mEnv[0].length;
          const esEje = /^(axis|semilogyaxis|semilogxaxis|loglogaxis|polaraxis)$/.test(env);
          const o = opcEn(s, saltar(s, j)); let op = '';
          if (o) { op = o.txt; j = o.fin; }
          let capa = null;
          if (env === 'pgfonlayer') { const g = grupoEn(s, saltar(s, j)); if (g) { capa = g.txt; j = g.fin; } }
          const f = finEntorno(s, j, env);
          const cuerpo = s.slice(j, f.cuerpo);
          i = f.fin;
          if (esEje) { ctxCoord = ctxDe(estBase); dibujarEje(ctxExtra, env, sustituir(op), cuerpo, estBase, prof, defectoEje); continue; }
          if (env === 'groupplot') { aviso('groupplot se dibuja como un solo eje'); dibujarEje(ctxExtra, 'axis', sustituir(op), cuerpo.replace(/\\nextgroupplot/g, ''), estBase, prof, defectoEje); continue; }
          if (!/^(scope|tikzpicture|circuitikz|pgfonlayer|center|figure|document|minipage|adjustbox|scaletikzpicturetowidth)$/.test(env)) { aviso(`El entorno «${env}» no se dibuja`); continue; }
          // estilos y macros definidos dentro del scope no salen de él
          const guardaE = new Map(estilos), guardaM = new Map(macros), ini2 = elementos.length;
          const eS = env === 'figure' || env === 'minipage' || env === 'center' ? { ...estBase } : estiloDe(estBase, cada('every scope') + op, 'scope');
          ejecutar(cuerpo, eS, prof + 1);
          estilos = guardaE; macros.clear(); for (const [a, b] of guardaM) macros.set(a, b);
          if (eS.fondo || (capa && /background|fondo|back|below/.test(capa))) elementos.unshift(...elementos.splice(ini2));
          continue;
        }
        const m = /^\\([a-zA-Z@]+)\*?/.exec(s.slice(i, i + 80));
        if (!m) { const f = finSentencia(s, i); aviso(`No se entiende «${s.slice(i, Math.min(f, i + 30)).trim()}»`); i = f; continue; }
        const cmd = m[1];
        let j = i + m[0].length;
        if (cmd === 'end') { const g = grupoEn(s, saltar(s, j)); i = g ? g.fin : j; continue; }
        if (cmd === 'foreach') {
          const f = leerForeach(s, j);
          for (const c of f.cuerpos) ejecutar(c, { ...estBase }, prof + 1);
          i = f.fin; continue;
        }
        // \tikzset cambia los ajustes del resto del scope (y define estilos)
        if (cmd === 'tikzset') { const g = grupoEn(s, saltar(s, j)); if (g) { aplicarOpciones(estBase, g.txt, 'set'); i = g.fin; } else i = finSentencia(s, i); continue; }
        if (cmd === 'tikzstyle') {
          const g = grupoEn(s, saltar(s, j));
          if (!g) { i = finSentencia(s, i); continue; }
          let k = saltar(s, g.fin); const mas = s[k] === '+'; if (mas) k++; if (s[k] === '=') k = saltar(s, k + 1);
          const o = opcEn(s, k); const nom = g.txt.trim();
          if (o) { const pr = estilos.get(nom); estilos.set(nom, (mas && typeof pr === 'string' ? pr + ',' : '') + o.txt); i = o.fin; } else i = finSentencia(s, i);
          continue;
        }
        if (/^pgfmath(set|truncate|set\w*)macro$/.test(cmd) || cmd === 'pgfmathsetlengthmacro' || cmd === 'pgfmathsetlength') {
          j = saltar(s, j);
          const n = /^\\([a-zA-Z]+)|^\{\s*\\([a-zA-Z]+)\s*\}/.exec(s.slice(j));
          if (!n) throw new Error('pgfmathsetmacro sin nombre');
          j = saltar(s, j + n[0].length);
          const g = grupoEn(s, j); if (!g) throw new Error('pgfmathsetmacro sin valor');
          const r = evaluar(sustituir(g.txt));
          macros.set(n[1] || n[2], /truncate/.test(cmd) ? String(Math.trunc(r.v + (Math.abs(r.v - Math.round(r.v)) < 1e-9 ? Math.sign(r.v) * 1e-9 : 0))) : cifra(r.v) + (/length/.test(cmd) ? 'pt' : ''));
          i = g.fin; continue;
        }
        if (cmd === 'pgfmathparse' || cmd === 'pgfmathresult') { const g = grupoEn(s, saltar(s, j)); if (g) { macros.set('pgfmathresult', cifra(numero(sustituir(g.txt)))); i = g.fin; } else i = j; continue; }
        if (cmd === 'let' || cmd === 'global') { const l = /^\s*\\([a-zA-Z]+)\s*=?\s*\\([a-zA-Z]+)/.exec(s.slice(j)); if (cmd === 'global') { i = j; continue; } if (!l) throw new Error('\\let no entendido'); if (macros.has(l[2])) macros.set(l[1], macros.get(l[2])); else macros.set(l[1], '\\' + l[2]); i = j + l[0].length; continue; }
        if (/^([egx]?def|(re)?newcommand|providecommand|DeclareMathOperator)$/.test(cmd)) { i = cmd === 'DeclareMathOperator' ? finSentencia(s, i) : definirMacro(s, j, cmd); continue; }
        if (cmd === 'tikzmath') {
          const g = grupoEn(s, saltar(s, j)); if (!g) throw new Error('\\tikzmath sin «{…}»');
          for (const x of g.txt.split(';')) { const q = /^\s*(?:(?:int|real|integer|let)\s+)?\\([a-zA-Z]+)\s*=\s*([\s\S]+)$/.exec(x); if (q) macros.set(q[1], cifra(numero(sustituir(q[2])))); else if (x.trim() && !/^\s*(int|real|coordinate)\b/.test(x)) aviso(`\\tikzmath: no se entiende «${x.trim().slice(0, 30)}»`); }
          i = saltar(s, g.fin); if (s[i] === ';') i++; continue;
        }
        if (cmd === 'ifthenelse') {
          const a = grupoEn(s, saltar(s, j)), b = a && grupoEn(s, saltar(s, a.fin)), c = b && grupoEn(s, saltar(s, b.fin)); if (!c) throw new Error('\\ifthenelse incompleto');
          s = s.slice(0, i) + ' ' + (condicion(a.txt) ? b.txt : c.txt) + ' ' + s.slice(c.fin); continue;
        }
        if (/^if(num|dim|odd|x|case)$/.test(cmd)) {
          let c, k;
          if (cmd === 'ifodd') { const q = /^\s*(\\[a-zA-Z]+|-?\d+)\s*(?:\\relax)?/.exec(s.slice(j)); c = Math.abs(numero(sustituir(q[1])) % 2) === 1; k = j + q[0].length; }
          else { const q = /^\s*((?:\\[a-zA-Z]+|-?[\d.]+(?:\s*pt|\s*cm)?|\{[^}]*\})\s*(?:pt|cm)?)\s*([<>=]?)\s*((?:\\[a-zA-Z]+|-?[\d.]+)\s*(?:pt|cm)?)\s*(?:\\relax)?/.exec(s.slice(j)); if (!q) throw new Error(`\\${cmd} no entendido`); const a = numero(sustituir(q[1])), b = numero(sustituir(q[3])); c = q[2] === '<' ? a < b : q[2] === '>' ? a > b : Math.abs(a - b) < 1e-9; k = j + q[0].length; }
          const f = leerIf(s, k); s = s.slice(0, i) + ' ' + (c ? f.si : f.no) + ' ' + s.slice(f.fin); continue;
        }
        if (cmd === 'definecolor') {
          const a = grupoEn(s, saltar(s, j)), b = a && grupoEn(s, saltar(s, a.fin)), c = b && grupoEn(s, saltar(s, b.fin));
          if (!c) throw new Error('\\definecolor incompleto');
          const vals = c.txt.split(',').map(Number);
          const modelo = b.txt.trim(), nom = a.txt.trim();
          if (modelo === 'RGB') propios[nom] = vals;
          else if (modelo === 'rgb') propios[nom] = vals.map((x) => x * 255);
          else if (modelo === 'HTML') { const h = c.txt.trim(); propios[nom] = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); }
          else if (modelo === 'gray') propios[nom] = [vals[0] * 255, vals[0] * 255, vals[0] * 255];
          else if (modelo === 'cmyk') propios[nom] = [0, 1, 2].map((k) => 255 * (1 - vals[k]) * (1 - vals[3]));
          else if (modelo === 'hsb') { const [h, q, v] = vals; propios[nom] = [5, 3, 1].map((n) => { const k = (n + h * 6) % 6; return 255 * (v - v * q * Math.max(0, Math.min(k, 4 - k, 1))); }); }
          else aviso(`Modelo de color «${modelo}» no soportado`);
          i = c.fin; continue;
        }
        if (cmd === 'colorlet') {
          const a = grupoEn(s, saltar(s, j)), b = a && grupoEn(s, saltar(s, a.fin));
          if (b) { const col = colorDe(b.txt); if (col) propios[a.txt.trim()] = col; i = b.fin; } else i = finSentencia(s, i);
          continue;
        }
        if (cmd === 'color') { const g = grupoEn(s, saltar(s, j)); if (g) { const c = colorDe(g.txt); if (c) estBase.color = c; i = g.fin; } else i = j; continue; }
        // órdenes de preámbulo con argumentos entre llaves y sin «;»
        if (cmd in ARGS) {
          let k = saltar(s, j);
          const o = opcEn(s, k); if (o) k = saltar(s, o.fin);
          const grupos = [];
          for (let n = 0; n < ARGS[cmd]; n++) { const g = grupoEn(s, k); if (!g) break; grupos.push(g.txt); k = saltar(s, g.fin); }
          if (s[k] === ';') k++;
          if (cmd === 'tdplotsetmaincoords' && grupos.length === 2) definirTdplot(numero(sustituir(grupos[0])), numero(sustituir(grupos[1])));
          else if (cmd === 'tdplotsetrotatedcoords' && grupos.length === 3 && tdBase) {
            // ejes girados: Rz(α)·Ry(β)·Rz(γ)
            const [a, b, c] = grupos.map((g) => numero(sustituir(g)) * RAD), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
            const R = [[ca * cb * cc - sa * sc, sa * cb * cc + ca * sc, -sb * cc], [-ca * cb * sc - sa * cc, -sa * cb * sc + ca * cc, sb * sc], [ca * sb, sa * sb, cb]];
            estiloEjes('tdplot_rotated_coords', R.map((f) => [0, 1].map((q) => f.reduce((t, v, e) => t + v * tdBase[e][q], 0))));
          } else if (cmd === 'tdplotsetcoord') {
            // \tdplotsetcoord{P}{r}{θ}{φ}: aquí el nombre va entre paréntesis en TikZ: (P)
            const n = /^\s*\{?\(?([^(){}]+)\)?\}?\s*\{([^{}]*)\}\s*\{([^{}]*)\}\s*\{([^{}]*)\}/.exec(s.slice(j)); if (n) { tdCoord(n[1].trim(), ...n.slice(2).map((x) => numero(sustituir(x))), estBase); k = j + n[0].length; }
          } else if (cmd === 'pgfplotsset' && grupos[0]) for (const x of dividirComas(sustituir(grupos[0]))) { const q = igualEn(x); defectoEje[(q < 0 ? x : x.slice(0, q)).trim()] = q < 0 ? true : sinLlaves(x.slice(q + 1).trim()); }
          else if (cmd === 'pgfmathsetseed') { /* las figuras son siempre reproducibles */ }
          i = k; continue;
        }
        if (NADA.has(cmd)) { i = j; continue; }
        if (fuentesSueltas.test(cmd)) { fuenteDe(estBase, '\\' + cmd); i = j; continue; }
        if (cmd === 'resizebox' || cmd === 'scalebox' || cmd === 'adjustbox') { let k = j; const n = cmd === 'resizebox' ? 3 : 2; let g = null; for (let q = 0; q < n; q++) { g = grupoEn(s, saltar(s, k)); if (!g) break; k = g.fin; } if (g) { s = s.slice(0, i) + g.txt + s.slice(g.fin); } else i = j; continue; }
        const mac = macros.get(cmd);
        if (mac != null) {
          if (typeof mac === 'function') { // macros de tikz-extras.js: generan TikZ
            const { args, fin } = leerArgs(s, j, mac.args, mac.def); const txt = mac(...args.map(sustituir), ctxExtra);
            let k = saltar(s, fin); if (s[k] === ';') k++;
            if (txt) { const g2 = new Map(estilos); ejecutar(txt, { ...estBase }, prof + 1); estilos = g2; }
            i = k; continue;
          }
          const e = expandirMacro(s, j, mac); s = s.slice(0, i) + ' ' + e.txt + ' ' + s.slice(e.fin); continue;
        }
        const f = finSentencia(s, i);
        const sent = sustituir(s.slice(j, f).replace(/;$/, ''));
        ctxCoord = ctxDe(estBase);
        switch (cmd) {
          case 'draw': case 'fill': case 'filldraw': case 'path': case 'shade': case 'shadedraw': case 'clip': case 'pattern': case 'useasboundingbox': case 'graph': {
            if (cmd === 'graph') { aviso('\\graph no se dibuja: usa \\node y \\draw'); break; }
            let tipo = cmd;
            if (cmd === 'shade' || cmd === 'shadedraw') tipo = cmd === 'shade' ? 'fill' : 'filldraw';
            if (cmd === 'pattern') tipo = 'path';
            if (cmd === 'useasboundingbox') { const n0 = elementos.length; camino('path', '[draw] ' + sent, estBase, prof); for (const el of elementos.slice(n0)) if (el.k === 'camino') { el.est.dibujar = null; el.soloCaja = true; } break; }
            let eb = { ...estBase };
            if (tipo === 'fill' || tipo === 'filldraw') eb = { ...eb, rellenar: eb.rellenar || 'actual' };
            if (tipo === 'filldraw' || tipo === 'draw') eb = { ...eb, dibujar: eb.dibujar === 'ninguno' ? 'ninguno' : eb.dibujar || 'actual' };
            if (cmd === 'shade' || cmd === 'shadedraw') { eb.rellenar = COLORES.lightgray; eb.sombreado = eb.sombreado || { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ang: 0 }; }
            if (cmd === 'pattern') eb.patron = eb.patron || { nombre: 'north east lines' };
            ultimoClip = null;
            camino(tipo, sent, eb, prof);
            if (cmd === 'clip' && ultimoClip) { estBase.clips = [...(estBase.clips || []), ultimoClip]; ultimoClip = null; }
            break;
          }
          case 'node': case 'matrix': case 'coordinate': {
            // \node[opc] (nombre) at (x,y) {texto};  — y también el orden (nombre) [opc]
            let k = 0, op = '', nombre = null, at = null;
            for (;;) {
              k = saltar(sent, k);
              const o = opcEn(sent, k); if (o) { op += (op ? ',' : '') + o.txt; k = o.fin; continue; }
              if (sent[k] === '(') { const p = parEn(sent, k); nombre = p.txt.trim(); k = p.fin; continue; }
              if (sent.startsWith('at', k)) { k = saltar(sent, k + 2); const p = parEn(sent, k); if (!p) throw new Error('«at» sin coordenada'); at = p.txt; k = p.fin; continue; }
              break;
            }
            const en = at != null ? coord(at) : aplicar(estBase.mLienzo, { x: 0, y: 0 });
            if (cmd === 'coordinate') { crearNodo(estBase, 'coordinate,' + op, nombre, '', en); break; }
            const g = grupoEn(sent, k);
            if (!g && !/node contents/.test(op)) throw new Error(`\\${cmd} sin texto «{…}»`);
            const e0 = { ...estBase };
            const nodo = crearNodo(e0, op, nombre, g ? g.txt : '', en, cmd === 'matrix' ? { matrizNodos: /matrix of math nodes/.test(op) ? 'mate' : /matrix of nodes/.test(op) ? 'texto' : 'libre' } : {});
            const resto = g ? sent.slice(g.fin).trim() : '';
            if (/^child\b/.test(resto)) arbol(resto, 0, nodo, estiloDe(estBase, op), 1);
            else if (resto) { const tmp = nombre || '§n'; nodos.set(tmp, nodo); camino('path', `(${tmp}) ${resto}`, estBase, prof); }
            break;
          }
          case 'pic': {
            let k = 0, op = '', at = null;
            for (;;) {
              k = saltar(sent, k);
              const o = opcEn(sent, k); if (o) { op += (op ? ',' : '') + o.txt; k = o.fin; continue; }
              if (sent[k] === '(') { const p = parEn(sent, k); k = p.fin; continue; }
              if (sent.startsWith('at', k)) { k = saltar(sent, k + 2); const p = parEn(sent, k); if (p) { at = coord(p.txt); k = p.fin; } else k++; continue; }
              break;
            }
            const g = grupoEn(sent, k);
            if (!g) throw new Error('\\pic sin «{…}»');
            dibujarPic(estBase, op, g.txt, at);
            break;
          }
          case 'tikzfillbetween': aviso('\\tikzfillbetween: usa \\addplot fill between[of=A and B]'); break;
          default: aviso(`\\${cmd} no se reconoce y se omite`);
            // una orden suelta sin «;» no se lleva por delante la sentencia siguiente
            if (/\\(draw|node|fill|path|begin|foreach|coordinate)\b/.test(s.slice(j, f))) { i = j + s.slice(j, f).search(/\\(draw|node|fill|filldraw|path|begin|foreach|coordinate)\b/); continue; }
        }
        i = f;
      } catch (e) {
        aviso(e.message || String(e));
        ctxCoord = ctxDe(estBase);
        const f = s.startsWith('\\foreach', ini) ? finForeach(s, ini) : finSentencia(s, ini);
        i = Math.max(f, ini + 1, i > ini && /^\\begin/.test(s.slice(ini, ini + 6)) ? i : 0);
      }
    }
  }
  function tdCoord(nombre, r, th, ph, est) {
    const n = nombre.replace(/[()]/g, ''), [st, ct, sp, cp] = [Math.sin(th * RAD), Math.cos(th * RAD), Math.sin(ph * RAD), Math.cos(ph * RAD)];
    const x = r * st * cp, y = r * st * sp, z = r * ct, c = ctxDe(est), P = (a, b, d) => { const q = punto({ v: a }, { v: b }, { v: d }, c); return { ...q, w: 0, h: 0, forma: 'coordinate' }; };
    for (const [suf, a, b, d] of [['', x, y, z], ['x', x, 0, 0], ['y', 0, y, 0], ['z', 0, 0, z], ['xy', x, y, 0], ['xz', x, 0, z], ['yz', 0, y, z]]) nodos.set(n + suf, P(a, b, d));
  }
  function finEntorno(s, j, env) {
    let d = 1, m;
    const re = new RegExp(`\\\\(begin|end)\\s*\\{${env.replace('*', '\\*')}\\}`, 'g'); re.lastIndex = j;
    while ((m = re.exec(s))) { if (m[1] === 'begin') d++; else if (--d === 0) return { cuerpo: m.index, fin: m.index + m[0].length }; }
    aviso(`Falta \\end{${env}}`);
    return { cuerpo: s.length, fin: s.length };
  }
  /** Lee un \foreach desde después de la palabra: { cuerpos: textos ya sustituidos, fin }. `enCamino`: el cuerpo es un trozo de camino. */
  function leerForeach(s, j, enCamino = false) {
    // \foreach \x [count=\i] in {…} {…}   ·   \foreach \x/\y in {…} \draw …;
    const mv = /^\s*((?:\\[a-zA-Z]+\s*\/?\s*)+)/.exec(s.slice(j));
    if (!mv) throw new Error('\\foreach sin variable');
    const vars = mv[1].split('/').map((x) => x.trim().replace(/^\\/, ''));
    j += mv[0].length;
    j = saltar(s, j);
    let contar = null, op = [];
    const o = opcEn(s, j);
    if (o) { op = dividirComas(o.txt); j = saltar(s, o.fin); }
    const evals = [], recuerda = [];
    for (const x of op) {
      let m;
      if ((m = /^count\s*=\s*\\([a-zA-Z]+)(?:\s+from\s+(-?\d+))?$/.exec(x))) contar = { v: m[1], desde: m[2] ? +m[2] : 1 };
      else if ((m = /^evaluate\s*=\s*\{?\s*\\([a-zA-Z]+)\s*(?:as\s*\\([a-zA-Z]+)\s*(?:\(([^)]*)\))?\s*(?:using\s*([\s\S]+?))?)?\s*\}?$/.exec(x))) evals.push({ de: m[1], a: m[2] || m[1], expr: m[4] || `\\${m[1]}`, int: false });
      else if ((m = /^remember\s*=\s*\\([a-zA-Z]+)\s+as\s+\\([a-zA-Z]+)\s*(?:\(\s*initially\s+([\s\S]*?)\s*\))?$/.exec(x))) recuerda.push({ de: m[1], a: m[2], ini: m[3] ?? null });
      else if (/^(parse|expand list|var)/.test(x)) continue;
      else aviso(`Opción de \\foreach no reconocida: «${x}»`);
    }
    if (!s.startsWith('in', j)) throw new Error('\\foreach sin «in»');
    j = saltar(s, j + 2);
    let listaTxt;
    const g = grupoEn(s, j);
    if (g) { listaTxt = g.txt; j = g.fin; }
    else { const m = /^\\([a-zA-Z]+)/.exec(s.slice(j)); if (!m || !macros.has(m[1])) throw new Error('Lista de \\foreach no reconocida'); listaTxt = macros.get(m[1]); j += m[0].length; }
    j = saltar(s, j);
    let cuerpo, fin;
    if (s[j] === '{') { const b = grupoEn(s, j); if (!b) throw new Error('\\foreach sin cerrar'); cuerpo = b.txt; fin = b.fin; }
    else if (s.startsWith('\\foreach', j)) { fin = enCamino ? leerForeach(s, j + 8, true).fin : finForeach(s, j); cuerpo = s.slice(j, fin); }
    else if (enCamino) throw new Error('El \\foreach de un camino necesita su contenido entre llaves');
    else { fin = finSentencia(s, j); cuerpo = s.slice(j, fin); }
    const valores = expandirLista(sustituir(listaTxt));
    if (valores.length > 3000) throw new Error('\\foreach con demasiados valores');
    const memo = {};
    const cuerpos = valores.map((val, k) => {
      const partes = vars.length > 1 ? dividirBarra(val) : [sinLlaves(val)];
      const amb = new Map(vars.map((v, n) => [v, partes[n] ?? partes[partes.length - 1]]));
      if (contar) amb.set(contar.v, String(contar.desde + k));
      for (const r of recuerda) amb.set(r.a, r.a in memo ? memo[r.a] : r.ini ?? '');
      const pon = (t) => { for (const [v, x] of [...amb].sort((a, b) => b[0].length - a[0].length)) t = t.replace(new RegExp(`\\\\${v}(?![a-zA-Z])`, 'g'), () => x); return t; };
      for (const e of evals) { const r = evaluar(sustituir(pon(e.expr))); amb.set(e.a, cifra(r.v)); }
      for (const r of recuerda) memo[r.a] = amb.get(r.de) ?? sustituir('\\' + r.de);
      return pon(cuerpo);
    });
    return { cuerpos, fin };
  }
  const dividirBarra = (v) => { const out = []; let d = 0, ini = 0; for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === '\\') { i++; continue; } if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === '/' && d === 0) { out.push(v.slice(ini, i)); ini = i + 1; } } out.push(v.slice(ini)); return out.map((x) => sinLlaves(x.trim())); };
  function expandirLista(txt) {
    const items = dividirComas(txt);
    const out = [];
    const esNum = (t) => { try { return Number.isFinite(numero(t)); } catch { return false; } };
    for (let k = 0; k < items.length; k++) {
      if (items[k] !== '...' && items[k] !== '\\ldots' && items[k] !== '\\dots' && items[k] !== '…') { out.push(items[k]); continue; }
      const fin = items[k + 1];
      const a = out[out.length - 1], b = out.length > 1 ? out[out.length - 2] : null;
      if (a == null || fin == null) throw new Error('«...» mal usado en \\foreach');
      if (/^[a-zA-Z]$/.test(a) && /^[a-zA-Z]$/.test(fin)) {
        for (let c = a.charCodeAt(0) + 1; c <= fin.charCodeAt(0); c++) out.push(String.fromCharCode(c));
      } else {
        const va = numero(a), vf = numero(fin);
        const paso = b != null && esNum(b) ? va - numero(b) : (vf >= va ? 1 : -1);
        if (!paso) throw new Error('Paso cero en \\foreach');
        const n = Math.floor((vf - va) / paso + 1e-6);
        if (n > 3000) throw new Error('\\foreach con demasiados valores');
        for (let q = 1; q <= n; q++) out.push(String(+(va + paso * q).toFixed(8)));
      }
      k++;
    }
    return out;
  }

  /** Lo que usan tikz-ejes.js y tikz-extras.js. */
  const ctxExtra = {
    aviso, elementos, nodos, macros, estilos: () => estilos, caminosNombrados, ID, PT_CM,
    evaluar, numero, longitud, dividirComas, grupoEn, opcEn, parEn, saltar, finSentencia, finForeach, igualEn, expandirLista, sustituir, ejecutar, estiloDe, aplicarOpciones, nuevoEstilo, rehacerMatriz, resumenCamino,
    aplicar, invertir, mult, crearNodo, colorDe, ponerMarca, recorrido, aplanar, suave, cortes, dibujarMarcas, decorarSegs, coord: (t, est) => { const p = ctxCoord; ctxCoord = ctxDe(est); try { return coord(t); } finally { ctxCoord = p; } },
    componerTexto, nuevoClip: () => ++contClip, cajaDe: (l) => cajaDe(l), leerForeach, cada,
    camino: (cmd, txt, est, prof) => camino(cmd, txt, est, prof),
  };

  // ── ejecución ──
  const base = nuevoEstilo();
  // \tdplotsetmaincoords suele ir antes del tikzpicture: el estilo debe existir al leer sus opciones
  const limpio = quitarComentarios(src);
  const mTd = /\\tdplotsetmaincoords\s*\{([^{}]*)\}\s*\{([^{}]*)\}/.exec(limpio);
  if (mTd) { try { definirTdplot(numero(mTd[1]), numero(mTd[2])); } catch { /* se avisa al ejecutarlo */ } }
  try {
    // las opciones pueden usar estilos o macros del preámbulo: \tikzset, \def… van delante del dibujo
    if (opc) for (const m of limpio.matchAll(/\\tikzset\s*(?=\{)/g)) { const g = grupoEn(limpio, m.index + m[0].length); if (g) aplicarOpciones(nuevoEstilo(), g.txt, 'set'); }
    if (opc && opc.includes('\\')) for (const m of limpio.matchAll(/\\(def|newcommand|renewcommand)(?![a-zA-Z])/g)) { try { definirMacro(limpio, m.index + m[0].length, m[1]); } catch { /* se avisa después */ } }
  } catch { /* se avisa al ejecutarlo */ }
  aplicarOpciones(base, cada('every picture') + opc, 'picture');
  ctxCoord = ctxDe(base);
  try { ejecutar(limpio, base); } catch (e) { aviso(e.message || String(e)); }

  // un punto imposible (p. ej. x = 0 en un eje logarítmico) no puede estropear el resto del dibujo
  const finito = (el) => (el.k === 'nodo' ? Number.isFinite(el.x + el.y + el.w + el.h) : !el.segs.some((sg) => sg.slice(1).some((p) => !Number.isFinite(p.x + p.y))));
  if (!elementos.every(finito)) { const buenos = elementos.filter(finito); elementos.length = 0; elementos.push(...buenos); aviso('Se omitió un trazo con coordenadas imposibles (¿logaritmo de cero o división por cero?)'); }

  // ── puntas de flecha y caja ──
  function cajaDe(lista) {
    let caja = null;
    const cajaClip = new Map();
    const unir = (c, x, y, m = 0) => { if (!Number.isFinite(x) || !Number.isFinite(y)) return c; if (!c) return { x0: x - m, y0: y - m, x1: x + m, y1: y + m }; c.x0 = Math.min(c.x0, x - m); c.y0 = Math.min(c.y0, y - m); c.x1 = Math.max(c.x1, x + m); c.y1 = Math.max(c.y1, y + m); return c; };
    for (const el of elementos) if (el.k === 'clip' && !cajaClip.has(el.id)) { let c = null; c = cajaSegs(el.segs, c, 0, unir); if (c) cajaClip.set(el.id, c); }
    for (const el of lista) {
      if (el.k === 'clip') { continue; }
      let c = null;
      if (el.k === 'nodo') {
        const g = (el.giro || 0) * RAD, cs = Math.cos(g), sn = Math.sin(g), v = el.est.dibujar || el.est.rellenar || el.est.patron, m = el.est.dibujar ? el.est.lw / 2 : 0;
        if (!v && !el.texto && !el.html) { if (lista === elementos) continue; }
        for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = dx * el.w / 2, y = dy * el.h / 2; c = unir(c, el.x + x * cs - y * sn, el.y + x * sn + y * cs, m); }
        if (el.est.sombra) c = unir(unir(c, c.x1 + el.est.sombra.dx, c.y1 + el.est.sombra.dy), c.x0 + el.est.sombra.dx, c.y0 + el.est.sombra.dy);
      } else {
        const visible = el.est.dibujar || el.est.rellenar || el.est.patron || el.soloCaja;
        const m = el.est.dibujar ? (el.est.lw || 0) / 2 + (el.est.doble ? (el.est.dobleDist || 0.6) / 2 + (el.est.lw || 0.4) / 2 : 0) : 0;
        prepararPuntas(el);
        if (!el.est.sinTrazo && visible) c = cajaSegs(el.segs, c, m, unir);
        for (const pu of el.puntas || []) c = cajaSegs(pu.segs, c, pu.tr / 2 || 0, unir);
      }
      if (!c) continue;
      for (const id of el.est.clips || []) {
        const k = cajaClip.get(id); if (!k) continue;
        c = { x0: Math.max(c.x0, k.x0), y0: Math.max(c.y0, k.y0), x1: Math.min(c.x1, k.x1), y1: Math.min(c.y1, k.y1) };
      }
      if (c.x1 < c.x0 || c.y1 < c.y0) continue;
      caja = unir(unir(caja, c.x0, c.y0), c.x1, c.y1);
    }
    return caja;
  }
  const caja = cajaDe(elementos);
  return { elementos, caja, avisos: [...avisos] };
}
/** Caja ajustada de un camino (extremos reales de las Bézier, no sus puntos de control). */
function cajaSegs(segs, c, m, unir) {
  let p0 = null;
  for (const sg of segs) {
    if (sg[0] === 'Z') continue;
    const p = sg[sg.length - 1];
    c = unir(c, p.x, p.y, m);
    if (sg[0] === 'C' && p0) for (const e of ['x', 'y']) {
      const [a, b, d, f] = [p0[e], sg[1][e], sg[2][e], p[e]];
      const A = -a + 3 * b - 3 * d + f, B = 2 * (a - 2 * b + d), C = b - a;
      const ts = Math.abs(A) < 1e-9 ? (Math.abs(B) < 1e-9 ? [] : [-C / B]) : (() => { const D = B * B - 4 * A * C; return D < 0 ? [] : [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)]; })();
      for (const t of ts) if (t > 0 && t < 1) { const u = 1 - t; c = unir(c, u ** 3 * p0.x + 3 * u * u * t * sg[1].x + 3 * u * t * t * sg[2].x + t ** 3 * p.x, u ** 3 * p0.y + 3 * u * u * t * sg[1].y + 3 * u * t * t * sg[2].y + t ** 3 * p.y, m); }
    }
    p0 = p;
  }
  return c;
}
/** Calcula las puntas de un camino abierto y acorta el trazo hasta donde empiezan. Solo el último tramo lleva puntas, como en TikZ. */
function prepararPuntas(el) {
  if (el.puntas) return;
  el.puntas = el.puntasFijas || [];
  const e = el.est;
  if (!el.flechas || !e.dibujar || (!e.flechaI && !e.flechaF) || !el.segs.length) return;
  let k0 = el.segs.length - 1; while (k0 > 0 && el.segs[k0][0] !== 'M') k0--;
  const sub = el.segs.slice(k0);
  if (sub.length < 2 || sub[sub.length - 1][0] === 'Z') return;
  const interior = e.doble ? e.dobleDist || 0.6 : 0;
  const ult = sub[sub.length - 1], fin = ult[ult.length - 1], ini = sub[0][1];
  const antes = ult[0] === 'C' ? [ult[2], ult[1], sub[sub.length - 2][sub[sub.length - 2].length - 1]].find((p) => dist(p, fin) > 1e-6) : sub.slice(0, -1).reverse().map((x) => x[x.length - 1]).find((p) => p && dist(p, fin) > 1e-6);
  const sig = sub[1][0] === 'C' ? sub[1].slice(1).find((p) => dist(p, ini) > 1e-6) : sub.slice(1).map((x) => x[x.length - 1]).find((p) => p && dist(p, ini) > 1e-6);
  const out = []; let r0 = 0, r1 = 0;
  // En una curva la punta se orienta según la cuerda entre su base y su extremo: así el trazo entra centrado en ella
  // aunque el arco sea pequeño.
  const poner = (spec, ext, desde, camino) => {
    const con = (o) => { const d = dist(o, ext); return colocarPuntas(spec, ext, (ext.x - o.x) / d, (ext.y - o.y) / d, e.lw, interior); };
    let q = con(desde);
    if (q.recorte > 0.5 && camino[camino.length - 1][0] === 'C') { const c = recortarFin(camino, q.recorte), u = c[c.length - 1], b = u[u.length - 1]; if (dist(b, ext) > q.recorte / 2) q = con(b); }
    out.push(...q.puntas); return q.recorte;
  };
  if (e.flechaF && antes) r1 = poner(e.flechaF, fin, antes, sub);
  if (e.flechaI && sig) r0 = poner(e.flechaI, ini, sig, invertirCamino(sub.map((x) => x.slice())));
  el.puntas = out;
  el.segsTrazo = [...el.segs.slice(0, k0), ...acortar(sub, r0, r1)];
}

function invertir(m) {
  const det = m[0] * m[3] - m[1] * m[2] || 1;
  const a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}

/** Elipse (o círculo) como cuatro curvas de Bézier, transformada. */
function elipse(segs, c, rx, ry, m) {
  const k = 0.5522847498;
  const L = (x, y) => { const v = aplicarV(m, { x, y }); return { x: c.x + v.x, y: c.y + v.y }; };
  segs.push(['M', L(rx, 0)],
    ['C', L(rx, k * ry), L(k * rx, ry), L(0, ry)], ['C', L(-k * rx, ry), L(-rx, k * ry), L(-rx, 0)],
    ['C', L(-rx, -k * ry), L(-k * rx, -ry), L(0, -ry)], ['C', L(k * rx, -ry), L(rx, -k * ry), L(rx, 0)], ['Z']);
}
/** Arco de a0 a a1 grados como curvas de Bézier (como mucho 90° cada una). */
function arco(c, rx, ry, a0, a1, m) {
  const out = [];
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90));
  const paso = (a1 - a0) / n;
  const P = (t) => { const v = aplicarV(m, { x: rx * Math.cos(t * RAD), y: ry * Math.sin(t * RAD) }); return { x: c.x + v.x, y: c.y + v.y }; };
  const D = (t) => aplicarV(m, { x: -rx * Math.sin(t * RAD), y: ry * Math.cos(t * RAD) });
  for (let k = 0; k < n; k++) {
    const t0 = a0 + paso * k, t1 = t0 + paso;
    const h = 4 / 3 * Math.tan((paso * RAD) / 4);
    const p0 = P(t0), p3 = P(t1), d0 = D(t0), d1 = D(t1);
    out.push(['C', { x: p0.x + h * d0.x, y: p0.y + h * d0.y }, { x: p3.x - h * d1.x, y: p3.y - h * d1.y }, p3]);
  }
  return out;
}
/** Curva suave por los puntos («plot[smooth]»): misma regla de tensión que pgf. */
function suave(segs, pts, tension = 0.55, cerrada = false) {
  const k = 0.2775 * tension, n = pts.length;
  const T = (i) => { const a = cerrada ? pts[(i - 1 + n) % n] : pts[i - 1], b = cerrada ? pts[(i + 1) % n] : pts[i + 1]; return a && b ? { x: (b.x - a.x) * k, y: (b.y - a.y) * k } : { x: 0, y: 0 }; };
  for (let i = 0; i < (cerrada ? n : n - 1); i++) {
    const p = pts[i], q = pts[(i + 1) % n], t0 = T(i), t1 = T((i + 1) % n);
    segs.push(['C', { x: p.x + t0.x, y: p.y + t0.y }, { x: q.x - t1.x, y: q.y - t1.y }, q]);
  }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ── SVG ────────────────────────────────────────────────────────────────

const n2 = (v) => +(+v).toFixed(2);
const pathD = (segs) => segs.map((s) => {
  if (s[0] === 'Z') return 'Z';
  return s[0] + ' ' + s.slice(1).map((p) => `${n2(p.x)} ${n2(-p.y)}`).join(' ');
}).join(' ');
const col = (c) => (Array.isArray(c) ? hex(c) : '#000');

let serieSvg = 0;

/** <pattern> de SVG para una trama de TikZ. Las coordenadas del SVG tienen la y hacia abajo. */
function defPatron(id, p, color) {
  const C = col(color || [0, 0, 0]);
  const lineas = (d, ang, lw, cruz = false) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n2(d)}" height="${n2(d)}" patternTransform="rotate(${n2(-ang)})"><path d="M -1 ${n2(d / 2)} H ${n2(d + 1)}${cruz ? ` M ${n2(d / 2)} -1 V ${n2(d + 1)}` : ''}" stroke="${C}" stroke-width="${n2(lw)}" fill="none"/></pattern>`;
  const puntos = (d, ang, r) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n2(d)}" height="${n2(d)}" patternTransform="rotate(${n2(-ang)})"><circle cx="${n2(d / 2)}" cy="${n2(d / 2)}" r="${n2(r)}" fill="${C}"/></pattern>`;
  switch (p.nombre) {
    case 'Lines': return lineas(p.dist, p.ang, p.lw);
    case 'Hatch': return lineas(p.dist, p.ang, p.lw, true);
    case 'Dots': case 'Stars': return puntos(p.dist, p.ang, p.radio);
    case 'horizontal lines': return lineas(3, 0, 0.4);
    case 'vertical lines': return lineas(3, 90, 0.4);
    case 'north east lines': return lineas(2.1213, 45, 0.4);
    case 'north west lines': return lineas(2.1213, -45, 0.4);
    case 'grid': return lineas(3, 0, 0.4, true);
    case 'crosshatch': return lineas(2.1213, 45, 0.4, true);
    case 'dots': case 'fivepointed stars': case 'sixpointed stars': return puntos(3, 0, 0.5);
    case 'crosshatch dots': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="3" height="3"><circle cx="0.75" cy="0.75" r="0.5" fill="${C}"/><circle cx="2.25" cy="2.25" r="0.5" fill="${C}"/></pattern>`;
    case 'checkerboard': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="3" height="3" fill="${C}"/><rect x="3" y="3" width="3" height="3" fill="${C}"/></pattern>`;
    case 'bricks': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="12" height="6"><path d="M 0 0 H 12 M 0 3 H 12 M 0 0 V 3 M 6 3 V 6" stroke="${C}" stroke-width="0.4" fill="none"/></pattern>`;
    default: return lineas(2.1213, 45, 0.4);
  }
}
/** Degradado de SVG para shading (axis, radial, ball). */
function defSombreado(id, sm) {
  const stop = (o, c) => `<stop offset="${o}" stop-color="${col(c)}"/>`;
  const mezcla = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
  if (sm.tipo === 'ball') {
    const c = sm.a || [0, 0, 255];
    return `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5" fx="0.35" fy="0.3">${stop(0, mezcla(c, [255, 255, 255], 0.85))}${stop(0.45, c)}${stop(1, mezcla(c, [0, 0, 0], 0.55))}</radialGradient>`;
  }
  if (sm.tipo === 'radial') return `<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5">${stop(0, sm.a)}${stop(1, sm.b)}</radialGradient>`;
  const medio = sm.medio || mezcla(sm.a, sm.b, 0.5);
  const dir = sm.horiz ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  return `<linearGradient id="${id}" ${dir}${sm.ang ? ` gradientTransform="rotate(${n2(-sm.ang)} 0.5 0.5)"` : ''}>${stop(0, sm.a)}${stop(0.5, medio)}${stop(1, sm.b)}</linearGradient>`;
}

/**
 * Resultado de interpretarTikz → texto SVG.
 * @param {object} res
 * @param {object} op  { ancho: % del ancho disponible (0 = tamaño natural), vista: {x0,y0,x1,y1} fija (para la herramienta de dibujo) }
 */
export function tikzASvg(res, { ancho = 0, vista = null, clase = 'tikz-svg' } = {}) {
  const c = vista || res.caja;
  if (!c) return `<svg xmlns="http://www.w3.org/2000/svg" class="${clase} vacio" viewBox="0 0 120 30" width="160" height="40"><text x="60" y="19" text-anchor="middle" font-size="9" fill="#999" font-family="system-ui,sans-serif">Dibujo vacío</text></svg>`;
  const m = vista ? 0 : 3;
  const x0 = c.x0 - m, y0 = -c.y1 - m, w = Math.max(1, c.x1 - c.x0 + 2 * m), h = Math.max(1, c.y1 - c.y0 + 2 * m);
  const tam = ancho ? `width="${ancho}%"` : `width="${n2(w * 4 / 3)}" height="${n2(h * 4 / 3)}"`;
  const pref = `tz${++serieSvg}-`;
  let nDef = 0;
  const defs = [];
  const cache = new Map();
  const usar = (clave, crear) => { if (cache.has(clave)) return cache.get(clave); const id = pref + (++nDef); defs.push(crear(id)); cache.set(clave, id); return id; };
  const idClip = new Map();
  for (const el of res.elementos) if (el.k === 'clip') { const id = pref + 'c' + el.id; idClip.set(el.id, id); defs.push(`<clipPath id="${id}"><path d="${pathD(el.segs)}"${el.par ? ' clip-rule="evenodd"' : ''}/></clipPath>`); }
  const rellenoDe = (e) => {
    if (e.sombreado && e.rellenar) return `fill="url(#${usar('s' + JSON.stringify(e.sombreado), (id) => defSombreado(id, e.sombreado))})"${e.opacRel < 1 ? ` fill-opacity="${e.opacRel}"` : ''}`;
    return e.rellenar ? `fill="${col(e.rellenar)}"${e.opacRel < 1 ? ` fill-opacity="${e.opacRel}"` : ''}` : 'fill="none"';
  };
  const patronDe = (e) => (e.patron ? `fill="url(#${usar('p' + JSON.stringify([e.patron, e.patronColor]), (id) => defPatron(id, e.patron, e.patronColor))})"` : null);
  const envolver = (e, cuerpo) => {
    let t = cuerpo;
    for (const id of [...(e.clips || [])].reverse()) { const cid = idClip.get(id); if (cid) t = `<g clip-path="url(#${cid})">${t}</g>`; }
    return t;
  };
  // los puntos («dotted») son cuadraditos del grosor de la línea, como en TikZ
  const guiones = (e) => (e.dash && e.dibujar ? ` stroke-dasharray="${e.dash.map((x) => n2(x || Math.max(e.lw, 0.3))).join(' ')}"` : '');
  const remate = (e) => `${e.cap ? ` stroke-linecap="${e.cap}"` : ''}${e.join ? ` stroke-linejoin="${e.join}"` : ''}`;
  let o = '';
  for (const el of res.elementos) {
    if (el.k === 'camino') {
      const e = el.est;
      let t = '';
      const d = pathD(el.segs);
      const lw = e.doble ? 2 * e.lw + (e.dobleDist || 0.6) : e.lw;
      const stroke = e.dibujar ? `stroke="${col(e.dibujar)}" stroke-width="${n2(lw)}"${e.opacDib < 1 ? ` stroke-opacity="${e.opacDib}"` : ''}` : 'stroke="none"';
      const dash = guiones(e), extra = remate(e), regla = e.reglaPar ? ' fill-rule="evenodd"' : '';
      if (!e.sinTrazo && !el.soloCaja) {
        const pat = patronDe(e);
        if (e.sombra) t += `<path d="${d}" transform="translate(${n2(e.sombra.dx)} ${n2(-e.sombra.dy)})" fill="#808080" fill-opacity="${e.sombra.op}" stroke="none"/>`;
        const dt = el.segsTrazo ? pathD(el.segsTrazo) : d; // trazo acortado donde empiezan las puntas
        const partido = pat || (el.segsTrazo && e.rellenar);
        if (partido) {
          if (e.rellenar) t += `<path d="${d}" ${rellenoDe(e)} stroke="none"${regla}/>`;
          if (pat) t += `<path d="${d}" ${pat} stroke="none"${regla}/>`;
          if (e.dibujar) t += `<path d="${dt}" fill="none" ${stroke}${dash}${extra}/>`;
        } else if (e.rellenar || e.dibujar) t += `<path d="${dt}" ${rellenoDe(e)} ${stroke}${dash}${extra}${regla}/>`;
        if (e.doble && e.dibujar) t += `<path d="${dt}" fill="none" stroke="${col(e.doble)}" stroke-width="${n2(e.dobleDist || 0.6)}"${extra}/>`;
      }
      const op = e.opacDib < 1 ? ` opacity="${e.opacDib}"` : '';
      for (const p of el.puntas || []) {
        const color = col(p.color || e.dibujar), dp = pathD(p.segs);
        if (p.rel && !p.abierta) t += `<path d="${dp}" fill="${p.relleno ? col(p.relleno) : color}" stroke="none"${op}/>`;
        else t += `<path d="${dp}" fill="none" stroke="${color}" stroke-width="${n2(p.tr || e.lw)}"${p.redondo ? ' stroke-linecap="round" stroke-linejoin="round"' : ''}${op}/>`;
      }
      o += envolver(e, t);
    } else if (el.k === 'nodo') {
      const e = el.est;
      const cx = el.x, cy = -el.y;
      let t = '';
      if (e.dibujar || e.rellenar || e.patron) {
        const trazo = (lw2) => `${e.dibujar ? `stroke="${col(e.dibujar)}" stroke-width="${n2(lw2)}"${e.opacDib < 1 ? ` stroke-opacity="${e.opacDib}"` : ''}` : 'stroke="none"'}${guiones(e)}${remate(e)}`;
        const w = el.w / 2, h = el.h / 2;
        let forma, detalle = '';
        if (el.poly) forma = (a) => `<path d="${pathD(e.redondeo && el.forma !== 'cloud' ? redondearEsquinas(el.poly.map((q, k) => [k ? 'L' : 'M', { x: cx + q.x, y: -cy + q.y }]).concat([['Z']]), e.redondeo) : el.poly.map((q, k) => [k ? 'L' : 'M', { x: cx + q.x, y: -cy + q.y }]).concat([['Z']]))}" ${a}/>`;
        else if (el.forma === 'circle') forma = (a) => `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(w)}" ${a}/>`;
        else if (el.forma === 'ellipse') forma = (a) => `<ellipse cx="${n2(cx)}" cy="${n2(cy)}" rx="${n2(w)}" ry="${n2(h)}" ${a}/>`;
        else if (el.forma === 'diamond') forma = (a) => `<path d="M ${n2(cx)} ${n2(cy - h)} L ${n2(cx + w)} ${n2(cy)} L ${n2(cx)} ${n2(cy + h)} L ${n2(cx - w)} ${n2(cy)} Z" ${a}/>`;
        else if (el.forma === 'cylinder' && el.cil) {
          const r = el.cil.ry;
          if (el.cil.pie) { forma = (a) => `<path d="M ${n2(cx - w)} ${n2(cy - h + r)} A ${n2(w)} ${n2(r)} 0 0 1 ${n2(cx + w)} ${n2(cy - h + r)} V ${n2(cy + h - r)} A ${n2(w)} ${n2(r)} 0 0 1 ${n2(cx - w)} ${n2(cy + h - r)} Z" ${a}/>`; detalle = `M ${n2(cx - w)} ${n2(cy - h + r)} A ${n2(w)} ${n2(r)} 0 0 0 ${n2(cx + w)} ${n2(cy - h + r)}`; }
          else { forma = (a) => `<path d="M ${n2(cx + w - r)} ${n2(cy - h)} A ${n2(r)} ${n2(h)} 0 0 1 ${n2(cx + w - r)} ${n2(cy + h)} H ${n2(cx - w + r)} A ${n2(r)} ${n2(h)} 0 0 1 ${n2(cx - w + r)} ${n2(cy - h)} Z" ${a}/>`; detalle = `M ${n2(cx + w - r)} ${n2(cy - h)} A ${n2(r)} ${n2(h)} 0 0 0 ${n2(cx + w - r)} ${n2(cy + h)}`; }
        } else if (/out$/.test(el.forma)) forma = (a) => `<path d="M ${n2(cx - w)} ${n2(cy + h)} L ${n2(cx + w)} ${n2(cy - h)}${el.forma === 'cross out' ? ` M ${n2(cx - w)} ${n2(cy - h)} L ${n2(cx + w)} ${n2(cy + h)}` : ''}" ${a}/>`;
        else forma = (a) => `<rect x="${n2(cx - w)}" y="${n2(cy - h)}" width="${n2(el.w)}" height="${n2(el.h)}"${e.redondeo ? ` rx="${n2(Math.min(e.redondeo, w, h))}"` : ''} ${a}/>`;
        if (el.forma !== 'ground') {
          if (e.sombra) t += forma(`fill="#808080" fill-opacity="${e.sombra.op}" stroke="none" transform="translate(${n2(e.sombra.dx)} ${n2(-e.sombra.dy)})"`);
          t += forma(`${rellenoDe(e)} ${trazo(e.doble ? 2 * e.lw + e.dobleDist : e.lw)}`);
          const pat = patronDe(e);
          if (pat) t += forma(`${pat} stroke="none"`);
          if (e.doble && e.dibujar) t += forma(`fill="none" stroke="${col(e.doble)}" stroke-width="${n2(e.dobleDist || 0.6)}"`);
          if (detalle) t += `<path d="${detalle}" fill="none" ${trazo(e.lw)}/>`;
        }
      }
      if (el.texto && el.texto.svg) {
        const svg = el.texto.svg(col(e.texto));
        t += `<g transform="translate(${n2(cx + (el.tdx || 0) - el.texto.w / 2)} ${n2(cy - (el.tdy || 0) - (el.texto.alto + el.texto.prof) / 2 + el.texto.alto)})"${e.opacTxt < 1 ? ` opacity="${e.opacTxt}"` : ''}>${svg}</g>`;
      } else if (el.html) {
        const tw = Math.max(el.w, 4) + 40, th = Math.max(el.h, e.fuente * 1.3) + 4;
        const fam = e.mono ? "'LMmono',monospace" : e.sans ? 'system-ui,sans-serif' : "'LM','Latin Modern Roman',serif";
        const est = `width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:${/left/.test(e.alinear) ? 'left' : /right/.test(e.alinear) ? 'right' : 'center'};font:${e.cursiva ? 'italic ' : ''}${e.negrita ? 700 : 400} ${n2(e.fuente)}px/1.2 ${fam};color:${col(e.texto)};${e.opacTxt < 1 ? `opacity:${e.opacTxt};` : ''}${e.anchoTexto ? '' : 'white-space:nowrap;'}`;
        t += `<foreignObject x="${n2(cx - tw / 2)}" y="${n2(cy - th / 2)}" width="${n2(tw)}" height="${n2(th)}"><div xmlns="http://www.w3.org/1999/xhtml" style="${est}"><div${e.anchoTexto ? ` style="width:${n2(e.anchoTexto)}px"` : ''}>${el.html}</div></div></foreignObject>`;
      }
      if (el.giro) t = `<g transform="rotate(${n2(-el.giro)} ${n2(cx)} ${n2(cy)})">${t}</g>`;
      o += envolver(e, t);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${clase}" viewBox="${n2(x0)} ${n2(y0)} ${n2(w)} ${n2(h)}" ${tam} stroke-miterlimit="10" style="max-width:100%;height:auto;overflow:visible">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${o}</svg>`;
}

/** Atajo: código → { svg, avisos, caja }. */
export function tikzSvg(src, { opc = '', medir = null, mate = null, ancho = 0 } = {}) {
  const r = interpretarTikz(src, { opc, medir, mate });
  return { svg: tikzASvg(r, { ancho }), avisos: r.avisos, caja: r.caja, res: r };
}

// Detección de librerías: vive en tikz-libs.js (sin dependencias) para que latex-gen.js pueda usarla.
export { libreriasNecesarias } from './tikz-libs.js?v=2026.11.07-p';
