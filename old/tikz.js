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
// Librerías emuladas (no hace falta \usetikzlibrary): arrows.meta (Stealth, Latex, Triangle… con
// length/width/scale/open), patterns y patterns.meta (tramas reales), shadings (top/bottom/left/right,
// radial, ball color), decorations (coil, zigzag, snake, bumps, saw, random steps, brace, markings con
// \arrow y \node), shapes.geometric (regular polygon, isosceles triangle, trapezium, star, semicircle),
// angles y quotes («pic {angle = A--B--C}», «"$\alpha$"»), 3D (coordenadas (x,y,z), x/y/z como vectores,
// \tdplotsetmaincoords), \clip real, double, shorten, line cap, sin/cos/parabola, marcas de plot
// (mark=*, o, x, square*…), nodos girados (rotate, sloped) y un pgfplots básico (\begin{axis} con
// \addplot de funciones, coordinates y table, ejes box/left/middle, rejilla, títulos y leyenda).

import { parsearInline } from './latex-parse.js?v=2026.11.07-p';
import { quitarComentarios } from './tikz-libs.js?v=2026.11.07-p';
import { mateHtml } from './mathjax.js?v=2026.11.07-p';

export const PT_CM = 28.4527559;
const UNIDAD = { pt: 1, cm: PT_CM, mm: PT_CM / 10, in: 72.27, bp: 72.27 / 72, em: 10, ex: 4.3, sp: 1 / 65536 };

// ── Colores ────────────────────────────────────────────────────────────

export const COLORES = {
  red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], cyan: [0, 255, 255], magenta: [255, 0, 255], yellow: [255, 255, 0],
  black: [0, 0, 0], white: [255, 255, 255], gray: [128, 128, 128], darkgray: [64, 64, 64], lightgray: [191, 191, 191],
  brown: [191, 128, 64], lime: [191, 255, 0], olive: [128, 128, 0], orange: [255, 128, 0], pink: [255, 191, 191],
  purple: [191, 0, 64], teal: [0, 128, 128], violet: [128, 0, 128],
};

function colorRGB(txt, propios) {
  const t = String(txt || '').trim();
  if (!t) return null;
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
const FUNCIONES = {
  sin: (x) => Math.sin(x * RAD), cos: (x) => Math.cos(x * RAD), tan: (x) => Math.tan(x * RAD),
  asin: (x) => Math.asin(x) / RAD, acos: (x) => Math.acos(x) / RAD, atan: (x) => Math.atan(x) / RAD, atan2: (y, x) => Math.atan2(y, x) / RAD,
  sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log10: Math.log10, log2: Math.log2, pow: Math.pow,
  min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil, round: Math.round, int: Math.trunc, mod: (a, b) => a % b,
  deg: (x) => x / RAD, rad: (x) => x * RAD, veclen: (x, y) => Math.hypot(x, y), sign: Math.sign, frac: (x) => x - Math.floor(x),
};

/** Evalúa una expresión. Devuelve { v, dim }: si dim es true, v está en pt. */
export function evaluar(expr) {
  const s = String(expr).replace(/\\pi\b/g, 'pi').replace(/[{}]/g, ' ');
  let i = 0;
  const esp = () => { while (i < s.length && /\s/.test(s[i])) i++; };
  const fallo = () => { throw new Error(`No se puede calcular «${expr}»`); };
  function primario() {
    esp();
    const c = s[i];
    if (c === '(') { i++; const r = suma(); esp(); if (s[i] !== ')') fallo(); i++; return r; }
    const mn = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(s.slice(i));
    if (mn) {
      i += mn[0].length; esp();
      const mu = /^(cm|mm|pt|in|bp|em|ex|sp)(?![a-zA-Z])/.exec(s.slice(i));
      if (mu) { i += mu[0].length; return { v: parseFloat(mn[0]) * UNIDAD[mu[1]], dim: true }; }
      return { v: parseFloat(mn[0]), dim: false };
    }
    const mi = /^[a-zA-Z]\w*/.exec(s.slice(i));
    if (mi) {
      i += mi[0].length;
      const n = mi[0];
      if (n === 'pi') return { v: Math.PI, dim: false };
      if (n === 'e') return { v: Math.E, dim: false };
      if (n === 'true') return { v: 1, dim: false };
      if (n === 'false') return { v: 0, dim: false };
      const f = FUNCIONES[n];
      if (!f) fallo();
      esp(); if (s[i] !== '(') fallo(); i++;
      const args = [];
      esp();
      if (s[i] !== ')') { for (;;) { args.push(suma().v); esp(); if (s[i] === ',') { i++; continue; } break; } }
      esp(); if (s[i] !== ')') fallo(); i++;
      return { v: f(...args), dim: false };
    }
    fallo();
  }
  function postfijo() {
    const r = primario();
    esp();
    if (s[i] === 'r' && !/[a-zA-Z]/.test(s[i + 1] || '')) { i++; return { v: r.v / RAD, dim: r.dim }; } // 2r = radianes
    return r;
  }
  function potencia() {
    const b = postfijo(); esp();
    if (s[i] === '^') { i++; const e = unario(); return { v: Math.pow(b.v, e.v), dim: b.dim }; }
    return b;
  }
  function unario() { esp(); if (s[i] === '-') { i++; const r = unario(); return { v: -r.v, dim: r.dim }; } if (s[i] === '+') { i++; return unario(); } return potencia(); }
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
  const r = suma(); esp();
  if (i < s.length || !Number.isFinite(r.v)) fallo();
  return r;
}
/** Longitud en pt (sin unidad: `def` es la unidad por defecto, en pt). */
function longitud(expr, def = PT_CM) { const r = evaluar(expr); return r.dim ? r.v : r.v * def; }
const numero = (expr) => evaluar(expr).v;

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
  solid: null, dashed: [3, 3], 'densely dashed': [3, 2], 'loosely dashed': [3, 6], dotted: [0, 2], 'densely dotted': [0, 1], 'loosely dotted': [0, 4],
  'dash dot': [3, 2, 0, 2], 'dash dot dot': [3, 2, 0, 2, 0, 2], 'densely dash dot': [3, 1, 0, 1], 'loosely dash dot': [3, 4, 0, 4],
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
const SILENCIO = /^(smooth|sharp corners|sloped|auto|swap|'|on grid|line cap|line join|miter limit|>|baseline|remember picture|overlay|every |transform shape|execute at|trim|use as bounding box|name|outer sep|outer xsep|outer ysep|anchor|samples|domain|variable|mark|mark size|only marks|tension|looseness|level|edge from parent|growth parent anchor|parent anchor|child anchor|inner xsep|inner ysep|text depth|text height|node distance|label distance|pin distance|thin|semithick|thick|text centered|text ragged|text badly centered|align|tight|bend|in|out|relative|nodes|minimum|on layer|draw opacity|fill opacity|text opacity|opacity|font|level distance|sibling distance|grow|x|y|z|xstep|ystep|step|radius|x radius|y radius|start angle|end angle|delta angle|help lines|>=)/;

function nuevoEstilo() {
  return {
    color: [0, 0, 0], dibujar: null, rellenar: null, texto: null, lw: 0.4, dash: null, flechaI: null, flechaF: null, tipoFlecha: 'to',
    opac: 1, opacDib: 1, opacRel: 1, opacTxt: 1, redondeo: 0, forma: 'rectangle', dibujaNodo: false, rellenaNodo: null, innerSep: 3.333,
    minW: 0, minH: 0, anchoTexto: 0, fuente: 10, negrita: false, cursiva: false, mono: false, sans: false, alinear: 'center',
    ancla: null, desplazar: null, de: null, distancia: PT_CM, pos: null, etiquetas: [], nodeDistance: [PT_CM, PT_CM], deDeprecado: null,
    paso: [PT_CM, PT_CM], dominio: [-5, 5], muestras: 25, variable: '\\x', liso: false, outA: null, inA: null, curvar: 0, holgura: 1,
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

/**
 * Interpreta una punta de flecha: «>», «stealth», «{Latex[length=3mm]}», «Triangle[open]», «|»…
 * Devuelve { t, largo, ancho, esc, abierta } o null.
 */
function tipoPunta(t, porDefecto) {
  const crudo = t.replace(/^\{|\}$/g, '').trim();
  if (!crudo) return null;
  const mo = /\[([^\]]*)\]/.exec(crudo);
  const s = crudo.replace(/\[[^\]]*\]/, '').replace(/[{}]/g, '').trim();
  const base = (tipo) => ({ ...(typeof porDefecto === 'object' && porDefecto ? porDefecto : {}), t: tipo });
  let r;
  if (!s || s === '>' || s === '>>' || s === '<' || s === '<<') r = base(typeof porDefecto === 'object' && porDefecto ? porDefecto.t : (porDefecto || 'to'));
  else if (s === '|') r = { t: 'barra' };
  else if (/^(stealth|Stealth|Straight Barb)/.test(s)) r = { t: 'stealth' };
  else if (/^Kite/.test(s)) r = { t: 'kite' };
  else if (/^(Triangle|triangle)/.test(s)) r = { t: 'triangulo' };
  else if (/^(latex|Latex)/.test(s)) r = { t: 'latex' };
  else if (/^(to|To|Classical TikZ Rightarrow|Computer Modern Rightarrow|cm to|Arc Barb|Hooks|Implies|Rays)/.test(s)) r = { t: 'to' };
  else if (/^(Circle|o|\*)$/.test(s)) r = { t: 'circulo' };
  else if (/^(Square)$/.test(s)) r = { t: 'cuadrado' };
  else if (/^(Bar|Bracket|\]|\[)$/.test(s)) r = { t: 'barra' };
  else r = base(typeof porDefecto === 'object' && porDefecto ? porDefecto.t : 'to');
  if (s.startsWith('<') && r) r.invertida = true;
  if (mo) {
    for (const o of mo[1].split(',').map((x) => x.trim()).filter(Boolean)) {
      const kv = /^([^=]+?)\s*=\s*(.+)$/.exec(o);
      try {
        if (!kv) { if (o === 'open') r.abierta = true; else if (o === 'round') r.redonda = true; continue; }
        const k = kv[1].trim(), v = kv[2].trim();
        if (k === 'length') r.largo = longitud(v.split(/\s+/)[0], 1);
        else if (k === 'width') r.ancho = longitud(v.split(/\s+/)[0], 1);
        else if (k === 'scale') r.esc = numero(v);
        else if (k === 'fill' && v === 'none') r.abierta = true;
      } catch { /* opción de punta no entendida: se ignora */ }
    }
  }
  return r;
}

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

const DECORACIONES = ['coil', 'zigzag', 'snake', 'bumps', 'saw', 'random steps', 'brace', 'markings', 'border', 'waves', 'straight zigzag', 'lineto', 'curveto', 'expanding waves', 'ticks'];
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
    const k = o.slice(0, ig).trim(), val = o.slice(ig + 1).trim().replace(/^\{([\s\S]*)\}$/, '$1');
    try {
      if (k === 'amplitude') d.a = longitud(val, 1);
      else if (k === 'segment length') d.seg = longitud(val, 1);
      else if (k === 'aspect') d.aspecto = numero(val);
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
function aplanar(segs) {
  const out = [];
  let act = null;
  for (const s of segs) {
    if (s[0] === 'M') { act = { pts: [s[1]], cerrado: false }; out.push(act); continue; }
    if (!act) { act = { pts: [{ x: 0, y: 0 }], cerrado: false }; out.push(act); }
    const p0 = act.pts[act.pts.length - 1];
    if (s[0] === 'L') act.pts.push(s[1]);
    else if (s[0] === 'C') {
      for (let k = 1; k <= 16; k++) {
        const t = k / 16, u = 1 - t;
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
      const n = Math.max(1, Math.round(Lc / seg)), sg = Lc / n, asp = d.aspecto ?? 0.5;
      const pasos = n * 28;
      for (let k = 1; k <= pasos; k++) {
        const f = k / pasos * n * 2 * Math.PI;
        out.push(P(s0 + sg * f / (2 * Math.PI) + asp * a * (1 - Math.cos(f)), a * Math.sin(f)));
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
        const muestras = n * 16;
        for (let k = 1; k < muestras; k++) {
          const t = k / muestras * n;
          const off = nombre === 'bumps' ? a * Math.abs(Math.sin(Math.PI * t)) : a * Math.sin(2 * Math.PI * t);
          out.push(P(s0 + sg * t, off));
        }
      }
    }
  }
  out.push(P(s1, 0));
  if (post > 0) out.push(P(L, 0));
  return out;
}
/** Llave «brace» entre el principio y el final del camino. */
function llave(p0, p1, d) {
  const L = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  if (L < 1e-6) return [];
  const ux = (p1.x - p0.x) / L, uy = (p1.y - p0.y) / L;
  const sig = d.espejo ? -1 : 1, nx = -uy * sig, ny = ux * sig;
  const el = d.elevar || 0;
  const Q = (u, v) => ({ x: p0.x + ux * u + nx * (v + el), y: p0.y + uy * u + ny * (v + el) });
  const r = Math.min((d.a ?? 2.5) / 2, L / 4), k = 0.5523 * r, m = L / 2;
  return [['M', Q(0, 0)], ['C', Q(0, k), Q(r - k, r), Q(r, r)], ['L', Q(m - r, r)], ['C', Q(m - r + k, r), Q(m, 2 * r - k), Q(m, 2 * r)],
    ['C', Q(m, 2 * r - k), Q(m + r - k, r), Q(m + r, r)], ['L', Q(L - r, r)], ['C', Q(L - r + k, r), Q(L, k), Q(L, 0)]];
}
/** Recorta el principio y el final de un camino (shorten < / shorten >). */
function acortar(segs, ini, fin) {
  const out = segs.map((s) => s.slice());
  const mover = (p, hacia, d) => { const L = Math.hypot(hacia.x - p.x, hacia.y - p.y); if (L < 1e-9) return p; const t = Math.min(d / L, 0.95); return { x: p.x + (hacia.x - p.x) * t, y: p.y + (hacia.y - p.y) * t }; };
  if (ini > 0) {
    const k = out.findIndex((s) => s[0] !== 'M');
    if (k > 0 && out[k][0] !== 'Z') {
      const p0 = out[k - 1][1], sig = out[k][0] === 'C' ? out[k][1] : out[k][1];
      const np = mover(p0, sig, ini);
      out[k - 1] = ['M', np];
      if (out[k][0] === 'C') { const dx = np.x - p0.x, dy = np.y - p0.y; out[k][1] = { x: out[k][1].x + dx, y: out[k][1].y + dy }; }
    }
  }
  if (fin > 0) {
    const u = out[out.length - 1];
    if (u && u[0] !== 'Z' && u[0] !== 'M') {
      const pf = u[u.length - 1];
      let antes;
      if (u[0] === 'C') antes = u[2]; else { const prev = out[out.length - 2]; antes = prev ? prev[prev.length - 1] : null; }
      if (antes) {
        const np = mover(pf, antes, fin);
        u[u.length - 1] = np;
        if (u[0] === 'C') { const dx = np.x - pf.x, dy = np.y - pf.y; u[2] = { x: u[2].x + dx, y: u[2].y + dy }; }
      }
    }
  }
  return out;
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

const FORMAS_POLI = new Set(['regular polygon', 'isosceles triangle', 'trapezium', 'star', 'semicircle']);
/** Contorno (relativo al centro) de las formas poligonales, con sus anclas propias. */
function geometriaForma(est, tw, th) {
  const s = est.innerSep, w0 = tw + 2 * s, h0 = th + 2 * s;
  const rot = (est.girarBorde || 0) * RAD;
  const R = (p) => ({ x: p.x * Math.cos(rot) - p.y * Math.sin(rot), y: p.x * Math.sin(rot) + p.y * Math.cos(rot) });
  const polar = (a, r) => ({ x: r * Math.cos(a * RAD), y: r * Math.sin(a * RAD) });
  let poly = [];
  const anclas = {};
  const minimo = Math.max(est.minW || 0, est.minH || 0);
  if (est.forma === 'regular polygon') {
    const n = est.lados || 5;
    let Rr = (Math.hypot(tw, th) / 2 + s) / Math.cos(Math.PI / n);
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
    let ri = Math.hypot(tw, th) / 2 + s, re = ri * (est.razonEstrella || 1.5);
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
 * @param {object} op      { opc: opciones de la tikzpicture, medir: (html, fuentePt, {negrita, ancho}) → {w,h} en pt }
 * @returns {{ elementos: object[], caja: {x0,y0,x1,y1}|null, avisos: string[] }}
 */
export function interpretarTikz(src, { opc = '', medir = null } = {}) {
  const avisos = new Set();
  const aviso = (t) => { if (avisos.size < 30) avisos.add(t); };
  const elementos = [];
  const nodos = new Map();
  const estilos = new Map();
  const propios = {};
  const macros = new Map();
  let pasos = 0;
  const medirTxt = medir || estimar;

  // ── opciones ──
  function aplicarOpciones(est, txt, ctx = 'camino', prof = 0) {
    if (!txt || prof > 8) return est;
    for (const o of dividirComas(txt)) {
      // librería quotes: "texto" opciones
      const q = /^"((?:[^"\\]|\\.)*)"\s*('?)\s*([\s\S]*)$/.exec(o);
      if (q) { est.citas = [...(est.citas || []), { texto: q[1], swap: !!q[2], opc: q[3].replace(/^\{([\s\S]*)\}$/, '$1').trim() }]; continue; }
      // el «=» que separa clave y valor es el primero fuera de llaves y corchetes («-{Stealth[length=3mm]}» no tiene)
      let tapado = o;
      for (let r = 0; r < 4; r++) tapado = tapado.replace(/\{[^{}]*\}|\[[^[\]]*\]/g, (x) => '_'.repeat(x.length));
      const ig = tapado.indexOf('=');
      const m = ig > 0 ? [o, o.slice(0, ig), o.slice(ig + 1)] : null;
      const k = (m ? m[1] : o).trim(), v = m ? m[2].trim().replace(/^\{([\s\S]*)\}$/, '$1') : null;
      try { opcion(est, k, v, o, ctx, prof); } catch (e) { aviso(`Opción no entendida: «${o}»`); }
    }
    return est;
  }
  function opcion(est, k, v, crudo, ctx, prof) {
    if (/\/\.(style|append style)$/.test(k)) {
      const nombre = k.replace(/\/\.(style|append style)$/, '').trim();
      if (/^level \d+$/.test(nombre)) { est.niveles = { ...est.niveles, [nombre.slice(6)]: v || '' }; return; }
      estilos.set(nombre, (/append/.test(k) && estilos.get(nombre) ? estilos.get(nombre) + ',' : '') + (v || ''));
      return;
    }
    if (v == null && estilos.has(k)) { aplicarOpciones(est, estilos.get(k), ctx, prof + 1); return; }
    if (v == null && /-/.test(k) && !/=/.test(k.replace(/\{[^{}]*\}|\[[^[\]]*\]/g, '')) && /[<>|{}\]\[]|stealth|latex|to\b|triangle|kite|circle|square|bar\b|bracket|hooks|rays|implies/i.test(k) && !/ /.test(k.replace(/\{[^}]*\}/g, ''))) {
      // especificación de flechas: «->», «<->», «-{Stealth}», «|-|»…
      const idx = k.replace(/\{[^}]*\}/g, (x) => '_'.repeat(x.length)).indexOf('-');
      const a = k.slice(0, idx), b = k.slice(idx + 1);
      est.flechaI = tipoPunta(a, est.tipoFlecha); est.flechaF = tipoPunta(b, est.tipoFlecha);
      return;
    }
    if (k === '>' && v) { est.tipoFlecha = tipoPunta(v, 'to') || 'to'; return; }
    if (v == null && GROSORES[k] != null) { est.lw = GROSORES[k]; return; }
    if (v == null && k in DISCONTINUA) { est.dash = DISCONTINUA[k]; return; }
    if (v == null && OPUESTA[k]) { est.ancla = OPUESTA[k]; est.desplazar = null; est.de = null; return; }
    if (OPUESTA[k] && v != null) {
      const mo = /^(?:([^]*?)\s+)?of\s+(.+)$/.exec(v);
      if (mo) { est.de = { dir: k, nodo: mo[2].trim(), dist: mo[1] ? mo[1].split(/\s+and\s+/).map((x) => longitud(x)) : null }; est.ancla = OPUESTA[k]; }
      else { est.ancla = OPUESTA[k]; est.desplazar = { dir: k, d: longitud(v) }; }
      return;
    }
    const deprec = /^(above|below|left|right)( (left|right))? of$/.exec(k);
    if (deprec && v) { est.deDeprecado = { dir: deprec[1] + (deprec[2] || ''), nodo: v }; return; }
    if (v == null) {
      const c = colorRGB(k, propios);
      if (c) { est.color = c; return; }
    }
    switch (k) {
      case 'draw': if (v == null) est.dibujar = est.dibujar || 'actual'; else if (v === 'none') est.dibujar = 'ninguno'; else est.dibujar = colorRGB(v, propios) || aviso(`Color desconocido: ${v}`) || 'actual'; est.dibujaNodo = v !== 'none'; return;
      case 'fill': if (v == null) est.rellenar = 'actual'; else if (v === 'none') est.rellenar = null; else est.rellenar = colorRGB(v, propios) || (aviso(`Color desconocido: ${v}`), 'actual'); est.rellenaNodo = est.rellenar; est.rellenoExplicito = v != null && v !== 'none'; return;
      case 'color': { const c = colorRGB(v, propios); if (c) est.color = c; else aviso(`Color desconocido: ${v}`); return; }
      case 'text': { const c = colorRGB(v, propios); if (c) est.texto = c; return; }
      case 'line width': est.lw = longitud(v, 1); return;
      case 'dash pattern': { const n = [...v.matchAll(/(on|off)\s+([\d.]+\s*\w*)/g)].map((x) => longitud(x[2], 1)); est.dash = n.length ? n : null; return; }
      case 'opacity': est.opac = numero(v); return;
      case 'draw opacity': est.opacDib = numero(v); return;
      case 'fill opacity': est.opacRel = numero(v); return;
      case 'text opacity': est.opacTxt = numero(v); return;
      case 'rounded corners': est.redondeo = v == null ? 4 : longitud(v, 1); return;
      case 'sharp corners': est.redondeo = 0; return;
      case 'circle': case 'rectangle': case 'ellipse': case 'diamond': case 'coordinate': est.forma = k; return;
      case 'shape': est.forma = v; return;
      case 'inner sep': est.innerSep = longitud(v, 1); return;
      case 'aspect': est.aspecto = numero(v); return;
      case 'minimum size': est.minW = est.minH = longitud(v, 1); return;
      case 'minimum width': est.minW = longitud(v, 1); return;
      case 'minimum height': est.minH = longitud(v, 1); return;
      case 'text width': est.anchoTexto = longitud(v, 1); return;
      case 'align': est.alinear = v; return;
      case 'font': {
        for (const [cmd, tam] of Object.entries(FUENTES)) if (v.includes(cmd)) est.fuente = tam;
        if (/\\bfseries|\\bf\b/.test(v)) est.negrita = true;
        if (/\\itshape|\\it\b/.test(v)) est.cursiva = true;
        if (/\\ttfamily/.test(v)) est.mono = true;
        if (/\\sffamily/.test(v)) est.sans = true;
        return;
      }
      case 'anchor': est.ancla = v; return;
      case 'xshift': transformarLienzo(est, [1, 0, 0, 1, longitud(v), 0]); return;
      case 'yshift': transformarLienzo(est, [1, 0, 0, 1, 0, longitud(v)]); return;
      case 'shift': {
        const p0 = coord(v.replace(/^\{|\}$/g, '').replace(/^\(|\)$/g, ''), { usarMatriz: false });
        const p = aplicarV([est.ex.x, est.ex.y, est.ey.x, est.ey.y, 0, 0], p0);
        transformarLienzo(est, [1, 0, 0, 1, p.x, p.y]); return;
      }
      case 'scale': { const f = numero(v); transformarLienzo(est, [f, 0, 0, f, 0, 0]); return; }
      case 'xscale': transformarLienzo(est, [numero(v), 0, 0, 1, 0, 0]); return;
      case 'yscale': transformarLienzo(est, [1, 0, 0, numero(v), 0, 0]); return;
      case 'rotate': {
        const g = numero(v);
        if (ctx === 'nodo') { est.giro = (est.giro || 0) + g; return; }
        const a = g * RAD; transformarLienzo(est, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); return;
      }
      case 'x': case 'y': case 'z': {
        // x=2cm  o  x={(1cm,0.5cm)}: vector del eje (en pt)
        let vec;
        if (/^\(/.test(v)) vec = coord(v.replace(/^\(|\)$/g, ''), { usarMatriz: false, sinEjes: true });
        else { const L = longitud(v); vec = k === 'x' ? { x: L, y: 0 } : k === 'y' ? { x: 0, y: L } : { x: -0.385 * L, y: -0.385 * L }; }
        if (k === 'z') { est.ez = vec; return; }
        est[k === 'x' ? 'ex' : 'ey'] = { x: vec.x / PT_CM, y: vec.y / PT_CM };
        rehacerMatriz(est); return;
      }
      case 'sloped': est.inclinado = true; return;
      case 'double': est.doble = v == null ? COLORES.white : (colorRGB(v, propios) || COLORES.white); return;
      case 'double distance': est.dobleDist = longitud(v, 1); if (!est.doble) est.doble = COLORES.white; return;
      case 'shorten >': est.acortarF = longitud(v, 1); return;
      case 'shorten <': est.acortarI = longitud(v, 1); return;
      case 'line cap': est.cap = v === 'rect' ? 'square' : v; return;
      case 'line join': est.join = v; return;
      case 'even odd rule': est.reglaPar = true; return;
      case 'nonzero rule': est.reglaPar = false; return;
      case 'pattern': est.patron = leerPatron(v); return;
      case 'pattern color': est.patronColor = colorRGB(v, propios); if (!est.patronColor) aviso(`Color desconocido: ${v}`); return;
      case 'top color': case 'bottom color': case 'middle color': case 'left color': case 'right color': {
        const c = colorRGB(v, propios); if (!c) { aviso(`Color desconocido: ${v}`); return; }
        const horiz = k === 'left color' || k === 'right color';
        const s = est.sombreado && est.sombreado.tipo === 'axis' && est.sombreado.horiz === horiz ? { ...est.sombreado }
          : { tipo: 'axis', horiz, a: COLORES.gray, b: COLORES.white, medio: null, ang: est.sombreado ? est.sombreado.ang || 0 : 0 };
        if (k === 'top color' || k === 'left color') s.a = c; else if (k === 'middle color') s.medio = c; else s.b = c;
        est.sombreado = s; return;
      }
      case 'inner color': case 'outer color': {
        const c = colorRGB(v, propios); if (!c) { aviso(`Color desconocido: ${v}`); return; }
        const s = est.sombreado && est.sombreado.tipo === 'radial' ? { ...est.sombreado } : { tipo: 'radial', a: COLORES.gray, b: COLORES.white };
        if (k === 'inner color') s.a = c; else s.b = c;
        est.sombreado = s; return;
      }
      case 'ball color': { const c = colorRGB(v, propios); if (!c) { aviso(`Color desconocido: ${v}`); return; } est.sombreado = { tipo: 'ball', a: c }; return; }
      case 'shading': {
        if (v === 'ball') est.sombreado = { tipo: 'ball', a: est.sombreado?.a || COLORES.blue };
        else if (v === 'radial') est.sombreado = { tipo: 'radial', a: est.sombreado?.a || COLORES.gray, b: est.sombreado?.b || COLORES.white };
        else est.sombreado = { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ...(est.sombreado?.tipo === 'axis' ? est.sombreado : {}) };
        return;
      }
      case 'shading angle': est.sombreado = { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ...(est.sombreado || {}), ang: numero(v) }; return;
      case 'decorate': est.decorar = v == null || v === 'true'; return;
      case 'decoration': est.decor = leerDecoracion(v, est.decor); return;
      case 'postaction': {
        if (!/\bdecorate\b/.test(v)) { if (!/^\s*$/.test(v)) aviso(`«postaction» solo se muestra con «decorate»`); return; }
        const t = aplicarOpciones({ ...est, decorar: false, dibujar: null, citas: [] }, v, ctx, prof + 1);
        est.post = { decor: t.decor && t.decor !== est.decor ? t.decor : null, color: t.dibujar && t.dibujar !== 'actual' && t.dibujar !== 'ninguno' ? t.dibujar : null, lw: t.lw, flechaF: t.flechaF, flechaI: t.flechaI };
        return;
      }
      case 'mark': est.marca = v === 'none' ? null : v; return;
      case 'mark size': est.marcaTam = longitud(v, 1); return;
      case 'only marks': est.soloMarcas = true; if (!est.marca) est.marca = '*'; return;
      case 'no marks': case 'no markers': est.marca = null; return;
      case 'regular polygon': case 'isosceles triangle': case 'trapezium': case 'star': case 'semicircle': est.forma = k; return;
      case 'regular polygon sides': est.lados = Math.max(3, Math.min(40, Math.round(numero(v)))); return;
      case 'isosceles triangle apex angle': est.apice = numero(v); return;
      case 'trapezium left angle': est.trapIzq = numero(v); return;
      case 'trapezium right angle': est.trapDer = numero(v); return;
      case 'trapezium angle': est.trapIzq = est.trapDer = numero(v); return;
      case 'star points': est.puntasEstrella = Math.max(3, Math.min(40, Math.round(numero(v)))); return;
      case 'star point ratio': est.razonEstrella = numero(v); return;
      case 'star point height': est.alturaEstrella = longitud(v, 1); return;
      case 'shape border rotate': est.girarBorde = numero(v); return;
      case 'angle radius': est.angRadio = longitud(v, 1); return;
      case 'angle eccentricity': est.angExc = numero(v); return;
      case 'pic text': est.citas = [...(est.citas || []), { texto: v, opc: '' }]; return;
      case 'tdplot_main_coords': return;
      case 'pos': est.pos = numero(v); return;
      case 'midway': est.pos = 0.5; return;
      case 'near start': est.pos = 0.25; return;
      case 'near end': est.pos = 0.75; return;
      case 'at start': est.pos = 0; return;
      case 'at end': est.pos = 1; return;
      case 'very near start': est.pos = 0.125; return;
      case 'very near end': est.pos = 0.875; return;
      case 'node distance': est.nodeDistance = v.split(/\s+and\s+/).map((x) => longitud(x)); if (est.nodeDistance.length === 1) est.nodeDistance.push(est.nodeDistance[0]); return;
      case 'label': est.etiquetas = [...est.etiquetas, v]; return;
      case 'step': { const p = /^\(?([^,]+),([^)]+)\)?$/.exec(v); est.paso = p ? [longitud(p[1]), longitud(p[2])] : [longitud(v), longitud(v)]; return; }
      case 'xstep': est.paso = [longitud(v), est.paso[1]]; return;
      case 'ystep': est.paso = [est.paso[0], longitud(v)]; return;
      case 'help lines': est.color = COLORES.gray; est.lw = 0.2; return;
      case 'domain': { const [a, b] = v.split(':'); est.dominio = [numero(a), numero(b)]; return; }
      case 'samples': est.muestras = Math.max(2, Math.min(400, Math.round(numero(v)))); return;
      case 'variable': est.variable = v; return;
      case 'smooth': est.liso = true; return;
      case 'out': est.outA = numero(v); return;
      case 'in': est.inA = numero(v); return;
      case 'bend left': est.curvar = v == null ? 30 : numero(v); return;
      case 'bend right': est.curvar = -(v == null ? 30 : numero(v)); return;
      case 'looseness': est.holgura = numero(v); return;
      case 'level distance': est.nivel = longitud(v); return;
      case 'sibling distance': est.hermanos = longitud(v); return;
      case 'grow': est.crecer = v; return;
      case 'radius': est.radio = longitud(v); return;
      case 'x radius': est.radioX = longitud(v); return;
      case 'y radius': est.radioY = longitud(v); return;
      case 'start angle': est.anguloIni = numero(v); return;
      case 'end angle': est.anguloFin = numero(v); return;
      case 'delta angle': est.anguloDelta = numero(v); return;
      case 'cylinder': est.forma = 'rectangle'; aviso('La forma «cylinder» se muestra como rectángulo'); return;
      case 'preaction': case 'drop shadow': case 'circular drop shadow': case 'copy shadow': case 'double copy shadow':
        aviso(`«${k}» no se muestra en la vista previa (sí al compilar)`); return;
      default:
        if (SILENCIO.test(k)) return;
        aviso(`Opción no reconocida: «${crudo}» (se ignora en la vista previa)`);
    }
  }
  const estiloDe = (base, txt, ctx) => aplicarOpciones({ ...base, etiquetas: [], citas: [] }, txt, ctx);
  const colorFinal = (c, est) => (c === 'actual' || c == null ? est.color : c);

  // ── coordenadas ──
  const ctxDe = (e) => ({ matriz: e.matriz, mLienzo: e.mLienzo || ID, ez: e.ez || { x: -0.385 * PT_CM, y: -0.385 * PT_CM } });
  let ctxCoord = ctxDe({ matriz: ID });
  function coord(txt, { usarMatriz = true, sinEjes = false } = {}) {
    const m = usarMatriz ? ctxCoord.matriz : ID;
    let t = txt.trim().replace(/^(?:canvas|xyz)\s+cs:\s*/, '').replace(/^axis cs:\s*/, '');
    if (/^canvas polar cs:|^polar cs:/.test(t)) {
      const ang = /angle\s*=\s*([^,]+)/.exec(t), rad = /radius\s*=\s*([^,]+)/.exec(t);
      t = `${ang ? ang[1] : 0}:${rad ? rad[1] : 0}`;
    }
    if (/^\$[\s\S]*\$$/.test(t)) return calc(t.slice(1, -1).trim());
    const partes = dividirComas(t);
    if (partes.length === 2) {
      const x = evaluar(partes[0]), y = evaluar(partes[1]);
      if (sinEjes) return { x: x.dim ? x.v : x.v * PT_CM, y: y.dim ? y.v : y.v * PT_CM };
      return aplicar(m, { x: x.dim ? x.v : x.v * PT_CM, y: y.dim ? y.v : y.v * PT_CM });
    }
    if (partes.length === 3) {
      // 3D: x·ex + y·ey (en la matriz) + z·ez (vector del eje z, en el lienzo)
      const x = evaluar(partes[0]), y = evaluar(partes[1]), z = evaluar(partes[2]);
      const p = aplicar(m, { x: x.dim ? x.v : x.v * PT_CM, y: y.dim ? y.v : y.v * PT_CM });
      const zf = z.dim ? z.v / PT_CM : z.v;
      const vz = aplicarV(usarMatriz ? ctxCoord.mLienzo : ID, ctxCoord.ez);
      return { x: p.x + vz.x * zf, y: p.y + vz.y * zf };
    }
    // polar: ángulo:radio
    const pol = /^([^:]+):([\s\S]+)$/.exec(t);
    if (pol && !nodos.has(t)) {
      const a = numero(pol[1]) * RAD;
      const r2 = pol[2].split(/\s+and\s+/);
      const rx = longitud(r2[0]), ry = r2[1] ? longitud(r2[1]) : rx;
      return aplicar(m, { x: rx * Math.cos(a), y: ry * Math.sin(a) });
    }
    return puntoDeNodo(t);
  }
  function puntoDeNodo(t, hacia = null) {
    const mm = /^(.+?)(?:\.(.+))?$/.exec(t.trim());
    let n = nodos.get(t.trim()), ancla = null;
    if (!n && mm && nodos.has(mm[1].trim())) { n = nodos.get(mm[1].trim()); ancla = mm[2].trim(); }
    if (!n) throw new Error(`No existe el nodo o coordenada «${t}»`);
    if (!ancla) return { x: n.x, y: n.y, nodo: n };
    return anclaje(n, ancla);
  }
  function anclaje(n, ancla) {
    if (/^-?[\d.]+$/.test(ancla)) return borde(n, Number(ancla));
    const ex = anclaExtra(n, ancla); if (ex) return ex;
    const d = ANCLAS[ancla];
    if (!d) throw new Error(`Ancla desconocida: ${ancla}`);
    if (!d[0] && !d[1]) return { x: n.x, y: n.y };
    if (n.forma === 'rectangle' || n.forma === 'coordinate') return { x: n.x + d[0] * n.w / 2, y: n.y + d[1] * n.h / 2 };
    return borde(n, Math.atan2(d[1], d[0]) / RAD);
  }
  function anclaExtra(n, ancla) {
    const e = n.anclas && n.anclas[ancla];
    return e ? { x: n.x + e.x, y: n.y + e.y } : null;
  }
  /** Punto del borde de un nodo en la dirección `ang` (grados). */
  function borde(n, ang) {
    const a = ang * RAD, cx = Math.cos(a), sy = Math.sin(a);
    const w = n.w / 2, h = n.h / 2;
    if (n.forma === 'coordinate' || (!w && !h)) return { x: n.x, y: n.y };
    if (n.poly) {
      // primer corte del rayo desde el centro con el contorno
      let t = Infinity;
      for (let k = 0; k < n.poly.length; k++) {
        const a = n.poly[k], b = n.poly[(k + 1) % n.poly.length];
        const ex = b.x - a.x, ey = b.y - a.y, den = cx * ey - sy * ex;
        if (Math.abs(den) < 1e-12) continue;
        const tt = (a.x * ey - a.y * ex) / den, u = (a.x * sy - a.y * cx) / den;
        if (tt > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) t = Math.min(t, tt);
      }
      if (Number.isFinite(t)) return { x: n.x + t * cx, y: n.y + t * sy };
    }
    let t;
    if (n.forma === 'circle') t = Math.max(w, h);
    else if (n.forma === 'ellipse') t = 1 / Math.sqrt((cx / w) ** 2 + (sy / h) ** 2);
    else if (n.forma === 'diamond') t = 1 / (Math.abs(cx) / w + Math.abs(sy) / h);
    else t = Math.min(Math.abs(cx) > 1e-9 ? w / Math.abs(cx) : Infinity, Math.abs(sy) > 1e-9 ? h / Math.abs(sy) : Infinity);
    return { x: n.x + t * cx, y: n.y + t * sy };
  }
  const bordeHacia = (n, p) => borde(n, Math.atan2(p.y - n.y, p.x - n.x) / RAD);
  function calc(expr) {
    // ($(a)!0.5!(b)$), ($(a)+(1,0)$), ($(a)!1cm!(b)$), ($2*(a)-(b)$)
    const part = /^\(([^()]*(?:\([^()]*\))?[^()]*)\)\s*!\s*([^!]+)\s*!\s*\(([^()]*)\)$/.exec(expr);
    if (part) {
      const a = coord(part[1]), b = coord(part[3]);
      const tt = evaluar(part[2]);
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const t = tt.dim ? tt.v / d : tt.v;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    let x = 0, y = 0, i = 0;
    const s = expr;
    let signo = 1;
    while (i < s.length) {
      i = saltar(s, i);
      if (s[i] === '+') { signo = 1; i++; continue; }
      if (s[i] === '-') { signo = -1; i++; continue; }
      let f = 1;
      const mf = /^([\d.]+)\s*\*?\s*(?=\()/.exec(s.slice(i));
      if (mf) { f = parseFloat(mf[1]); i += mf[0].length; }
      const p = parEn(s, i);
      if (!p) throw new Error(`Cálculo de coordenadas no soportado: ${expr}`);
      const c = coord(p.txt);
      x += signo * f * c.x; y += signo * f * c.y; i = p.fin; signo = 1;
    }
    return { x, y };
  }

  // ── nodos ──
  function crearNodo(estBase, opcTxt, nombre, texto, en) {
    const est = estiloDe({ ...estBase, sombreado: null, patron: null, patronColor: null, doble: null, decorar: false, post: null }, (estilos.get('every node') || '') + ',' + (opcTxt || ''), 'nodo');
    const html = htmlDeTexto(texto);
    let w, h, geo = null;
    if (est.forma === 'coordinate') { w = 0; h = 0; }
    else {
      const t = medirTxt(html, est.fuente, { negrita: est.negrita, ancho: est.anchoTexto || 0, mono: est.mono });
      const tw = est.anchoTexto || t.w, th = Math.max(t.h, html ? 0 : 0);
      w = tw + 2 * est.innerSep; h = th + 2 * est.innerSep;
      if (est.forma === 'circle') { const d = Math.hypot(w, h); w = h = Math.max(d, est.minW, est.minH); }
      else if (est.forma === 'ellipse') { w *= Math.SQRT2; h *= Math.SQRT2; }
      else if (est.forma === 'diamond') { const a = est.aspecto || 1; const H = tw / (2 * a) + th / 2 + est.innerSep; w = 2 * a * H; h = 2 * H; }
      if (FORMAS_POLI.has(est.forma)) { geo = geometriaForma(est, tw, th); w = geo.w; h = geo.h; }
      else { w = Math.max(w, est.minW); h = Math.max(h, est.minH); }
    }
    let p = en || { x: 0, y: 0 };
    let ancla = est.ancla || 'center';
    if (est.de) {
      const ref = nodos.get(est.de.nodo.replace(/\..*$/, '').trim());
      if (!ref) throw new Error(`No existe el nodo «${est.de.nodo}»`);
      const dir = DIRECCION[est.de.dir];
      const dist = est.de.dist || est.nodeDistance;
      const dx = dist[0], dy = dist.length > 1 ? dist[1] : dist[0];
      const desde = anclaje(ref, ref.forma === 'coordinate' ? 'center' : (OPUESTA[est.de.dir] ? oposicion(OPUESTA[est.de.dir]) : 'center'));
      p = { x: desde.x + dir[0] * (dir[1] ? dx : dx), y: desde.y + dir[1] * (dir[0] ? dy : dy) };
      if (!dir[0]) p.x = desde.x; if (!dir[1]) p.y = desde.y;
    } else if (est.deDeprecado) {
      const ref = nodos.get(est.deDeprecado.nodo.trim());
      if (ref) { const dir = DIRECCION[est.deDeprecado.dir]; p = { x: ref.x + dir[0] * est.nodeDistance[0], y: ref.y + dir[1] * est.nodeDistance[1] }; }
    }
    const girar = (v) => { if (!est.giro) return v; const a = est.giro * RAD; return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) }; };
    if (est.desplazar) { const d = DIRECCION[est.desplazar.dir]; const n = Math.hypot(d[0], d[1]); const v = girar({ x: d[0] / n * est.desplazar.d, y: d[1] / n * est.desplazar.d }); p = { x: p.x + v.x, y: p.y + v.y }; }
    // xshift/yshift propios del nodo (la posición ya trae las transformaciones del camino o del scope)
    p = { x: p.x + est.matriz[4] - estBase.matriz[4], y: p.y + est.matriz[5] - estBase.matriz[5] };
    // el ancla elegida queda en p: el centro se desplaza
    const temporal = { x: 0, y: 0, w, h, forma: est.forma === 'coordinate' ? 'coordinate' : est.forma, poly: geo ? geo.poly : null, anclas: geo ? geo.anclas : null };
    const off = girar(ANCLAS[ancla] || /^-?[\d.]+$/.test(ancla) || (temporal.anclas && temporal.anclas[ancla]) ? anclaje(temporal, ancla) : { x: 0, y: 0 });
    const n = { x: p.x - off.x, y: p.y - off.y, w, h, forma: temporal.forma, est, html, poly: temporal.poly, anclas: temporal.anclas, giro: est.giro || 0 };
    if (nombre) nodos.set(nombre, n);
    if (est.forma !== 'coordinate') elementos.push({ k: 'nodo', ...n, est: resumenEst(est) });
    for (const lab of est.etiquetas) etiqueta(n, lab, estBase);
    for (const c of est.citas || []) {
      // librería quotes en un nodo: equivale a label
      let pos = 'above', resto = c.opc || '';
      const mp = /(?:^|,)\s*((?:above|below)(?: (?:left|right))?|left|right)\s*(?=,|$)/.exec(resto);
      if (mp) { pos = mp[1]; resto = resto.replace(mp[0], ''); }
      etiqueta(n, `[${resto.replace(/^,|,$/g, '')}]${pos}:{${c.texto}}`, estBase);
    }
    return n;
  }
  const oposicion = (a) => ({ south: 'north', north: 'south', east: 'west', west: 'east', 'south east': 'north west', 'south west': 'north east', 'north east': 'south west', 'north west': 'south east' }[a] || 'center');
  function etiqueta(n, lab, estBase) {
    let txt = lab.trim(), opc = '';
    const o = opcEn(txt, 0); if (o) { opc = o.txt; txt = txt.slice(o.fin); }
    const m = /^([a-z ]+|-?[\d.]+):([\s\S]*)$/.exec(txt);
    const pos = m ? m[1].trim() : 'above', texto = (m ? m[2] : txt).replace(/^\{([\s\S]*)\}$/, '$1');
    let ang = { above: 90, below: 270, left: 180, right: 0, 'above left': 135, 'above right': 45, 'below left': 225, 'below right': 315 }[pos];
    if (ang == null) ang = Number(pos) || 90;
    const b = n.forma === 'coordinate' ? { x: n.x, y: n.y } : borde(n, ang);
    const dirs = [[0, 'west'], [45, 'south west'], [90, 'south'], [135, 'south east'], [180, 'east'], [225, 'north east'], [270, 'north'], [315, 'north west'], [360, 'west']];
    const a2 = ((ang % 360) + 360) % 360;
    const anc = dirs.reduce((x, y) => (Math.abs(y[0] - a2) < Math.abs(x[0] - a2) ? y : x))[1];
    crearNodo({ ...estBase, ancla: null, de: null, desplazar: null, etiquetas: [], citas: [], giro: 0, matriz: ID, mLienzo: ID, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 } }, `anchor=${anc},${opc}`, null, texto, b);
  }
  const resumenEst = (e) => ({
    dibujar: e.dibujaNodo ? colorFinal(e.dibujar, e) : null, rellenar: e.rellenaNodo ? colorFinal(e.rellenaNodo, e) : (e.sombreado ? COLORES.lightgray : null),
    texto: e.texto || e.color, lw: e.lw, dash: e.dash, opacDib: e.opac * e.opacDib, opacRel: e.opac * e.opacRel, opacTxt: e.opac * e.opacTxt,
    redondeo: e.redondeo, fuente: e.fuente, negrita: e.negrita, cursiva: e.cursiva, mono: e.mono, sans: e.sans, alinear: e.alinear, anchoTexto: e.anchoTexto,
    sombreado: e.sombreado, patron: e.patron, patronColor: e.patronColor || null, clips: e.clips || [], doble: e.doble, dobleDist: e.dobleDist,
  });

  /** Ancla que deja un nodo del lado `ang` (grados) de un punto. */
  function anclaHacia(ang) {
    const dirs = [[0, 'west'], [45, 'south west'], [90, 'south'], [135, 'south east'], [180, 'east'], [225, 'north east'], [270, 'north'], [315, 'north west'], [360, 'west']];
    const a2 = ((ang % 360) + 360) % 360;
    return dirs.reduce((x, y) => (Math.abs(y[0] - a2) < Math.abs(x[0] - a2) ? y : x))[1];
  }
  let contClip = 0, ultimoClip = null;
  /** Estilo tdplot_main_coords de tikz-3dplot (ángulos θ y φ en grados). */
  function definirTdplot(thG, phG) {
    const th = thG * RAD, ph = phG * RAD;
    const f = (v) => +v.toFixed(6);
    estilos.set('tdplot_main_coords', `x={(${f(Math.cos(ph))}cm,${f(-Math.cos(th) * Math.sin(ph))}cm)},y={(${f(Math.sin(ph))}cm,${f(Math.cos(th) * Math.cos(ph))}cm)},z={(0cm,${f(Math.sin(th))}cm)}`);
  }

  // ── decorations ──
  function decorarSegs(segs, d) {
    const tramos = aplanar(segs);
    if (!tramos.length) return segs;
    if (d.nombre === 'brace') {
      const p0 = tramos[0].pts[0], ult = tramos[tramos.length - 1].pts;
      return llave(p0, ult[ult.length - 1], d);
    }
    if (!['coil', 'zigzag', 'snake', 'bumps', 'saw', 'random steps', 'waves'].includes(d.nombre)) {
      if (!['lineto', 'curveto'].includes(d.nombre)) aviso(`La decoración «${d.nombre}» no se muestra en la vista previa`);
      return segs;
    }
    const out = [];
    for (const t of tramos) {
      const pts = decorarPolilinea(t.pts, d);
      out.push(['M', pts[0]], ...pts.slice(1).map((p) => ['L', p]));
    }
    return out;
  }
  function elementosMarcas(segs, d, est) {
    const pts = aplanar(segs).flatMap((t) => t.pts);
    if (pts.length < 2) return [];
    const { L, en } = recorrido(pts);
    const out = [];
    for (const mk of d.marcas || []) {
      for (const pos of mk.posiciones) {
        let sPos = pos.dim ? (pos.v < 0 ? L + pos.v : pos.v) : (pos.v < 0 ? L * (1 + pos.v) : pos.v * L);
        sPos = Math.max(0, Math.min(L, sPos));
        const q = en(sPos);
        for (const m of mk.cont.matchAll(/\\arrow(reversed)?\s*(?:\[([^\]]*)\])?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
          const e2 = m[2] ? estiloDe(est, m[2]) : est;
          const spec = tipoPunta(m[3], est.tipoFlecha) || { t: 'to' };
          const sg = m[1] ? -1 : 1;
          const a = { x: q.x - q.ux * 0.02 * sg, y: q.y - q.uy * 0.02 * sg };
          const color = e2.dibujar && e2.dibujar !== 'actual' && e2.dibujar !== 'ninguno' ? e2.dibujar : e2.color;
          out.push({ k: 'camino', segs: [['M', a], ['L', { x: q.x, y: q.y }]], est: { ...resumenCamino({ ...e2, dibujar: color, flechaI: null, flechaF: spec, dash: null, doble: null, patron: null, sombreado: null }, 'draw'), sinTrazo: true }, flechas: true });
        }
        for (const m of mk.cont.matchAll(/\\node\s*((?:\[[^\]]*\])?)\s*(?:\(([^)]*)\))?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
          crearNodo({ ...est, citas: [] }, (m[1] || '').replace(/^\[|\]$/g, ''), m[2] ? m[2].trim() : null, m[3], { x: q.x, y: q.y });
        }
        if (/\\(draw|fill|filldraw|path)\b/.test(mk.cont)) aviso('Dentro de «markings» solo se muestran \\arrow y \\node');
      }
    }
    return out;
  }

  // ── angles y quotes: pic {angle = A--B--C} · pic {right angle = A--B--C} ──
  function dibujarPic(estBase, opc, cuerpo) {
    const m = /^\s*(right angle|angle)\s*=\s*([\s\S]+?)\s*--\s*([\s\S]+?)\s*--\s*([\s\S]+?)\s*$/.exec(cuerpo);
    if (!m) throw new Error(`\\pic «${cuerpo.trim().slice(0, 30)}» no se muestra en la vista previa`);
    const sinPar = (t) => t.trim().replace(/^\(|\)$/g, '');
    const est = estiloDe(estBase, opc, 'camino');
    const prev = ctxCoord;
    ctxCoord = ctxDe(est);
    let A, B, C;
    try { A = coord(sinPar(m[2])); B = coord(sinPar(m[3])); C = coord(sinPar(m[4])); } finally { ctxCoord = prev; }
    const r = est.angRadio;
    let a1 = Math.atan2(A.y - B.y, A.x - B.x) / RAD, a2 = Math.atan2(C.y - B.y, C.x - B.x) / RAD;
    while (a2 < a1) a2 += 360;
    while (a2 - a1 > 360) a2 -= 360;
    const P = (ang, rr) => ({ x: B.x + rr * Math.cos(ang * RAD), y: B.y + rr * Math.sin(ang * RAD) });
    const dibuja = est.dibujar && est.dibujar !== 'ninguno';
    let segs;
    if (m[1] === 'right angle') {
      const u = P(a1, r), w = P(a2, r);
      const esq = { x: u.x + w.x - B.x, y: u.y + w.y - B.y };
      segs = [['M', u], ['L', esq], ['L', w]];
      if (est.rellenar) elementos.push({ k: 'camino', segs: [['M', B], ['L', u], ['L', esq], ['L', w], ['Z']], est: resumenCamino({ ...est, dibujar: 'ninguno' }, 'fill'), flechas: false });
    } else {
      const arcSegs = arco(B, r, r, a1, a2, ID);
      segs = [['M', P(a1, r)], ...arcSegs];
      if (est.rellenar) elementos.push({ k: 'camino', segs: [['M', B], ['L', P(a1, r)], ...arcSegs, ['Z']], est: resumenCamino({ ...est, dibujar: 'ninguno' }, 'fill'), flechas: false });
    }
    if (dibuja) elementos.push({ k: 'camino', segs, est: resumenCamino(est, 'draw'), flechas: true });
    const medio = (a1 + a2) / 2;
    for (const c of est.citas || []) {
      const pos = P(medio, r * (m[1] === 'right angle' ? Math.SQRT2 : 1) * est.angExc);
      crearNodo({ ...estBase, citas: [], etiquetas: [] }, `anchor=center,${c.opc}`, null, c.texto, pos);
    }
  }

  // ── caminos ──
  function camino(cmd, resto, estBase) {
    let i = 0;
    const s = resto;
    let est = { ...estBase };
    const o0 = opcEn(s, saltar(s, 0));
    if (o0) { est = estiloDe(estBase, o0.txt, 'camino'); i = o0.fin; }
    const prevCtx = ctxCoord;
    const inicioCamino = elementos.length; // el camino se dibuja debajo de los nodos que crea
    ctxCoord = ctxDe(est);
    const segs = []; // comandos: ['M',p] ['L',p] ['C',c1,c2,p] ['Z']
    let cur = null, ref = null, curNodo = null, ini = null, ultimo = null;
    const pendientes = []; // nodos del camino: se colocan al final del segmento
    const mover = (p) => { segs.push(['M', p]); ini = p; };
    const inicioDesde = (hacia) => {
      // si el punto actual es un nodo con tamaño, el trazo empieza en su borde (una coordenada no tiene borde)
      if (curNodo && (curNodo.w || curNodo.h)) { const b = bordeHacia(curNodo, hacia); mover(b); return b; }
      if (!segs.length) mover(cur);
      return cur;
    };
    const destino = (txt, desde) => {
      let rel = 0, t = txt;
      if (t.startsWith('++')) { rel = 2; t = t.slice(2); } else if (t.startsWith('+')) { rel = 1; t = t.slice(1); }
      const pp = parEn(t, saltar(t, 0));
      const interior = pp ? pp.txt : t;
      if (rel) {
        const v = coordRel(interior);
        const p = { x: (ref || cur || { x: 0, y: 0 }).x + v.x, y: (ref || cur || { x: 0, y: 0 }).y + v.y };
        return { p, rel };
      }
      const p = coord(interior);
      return { p: { x: p.x, y: p.y }, nodo: p.nodo && !/\./.test(interior) ? p.nodo : null, rel };
    };
    const coordRel = (t) => {
      const p0 = aplicar(ctxCoord.matriz, { x: 0, y: 0 });
      const p = coord(t);
      if (p.nodo) throw new Error('Una coordenada relativa no puede ser un nodo');
      return { x: p.x - p0.x, y: p.y - p0.y };
    };
    const fijar = (d, p) => { cur = p; curNodo = d.nodo || null; if (d.rel !== 1) ref = p; };
    const leerCoord = () => {
      i = saltar(s, i);
      let pre = '';
      if (s.startsWith('++', i)) { pre = '++'; i += 2; } else if (s[i] === '+') { pre = '+'; i++; }
      i = saltar(s, i);
      const p = parEn(s, i);
      if (!p) throw new Error('Se esperaba una coordenada');
      i = p.fin;
      return pre + '(' + p.txt + ')';
    };
    let segAnt = null; // para «node[midway]»: [p0, …puntos]
    const marcasCamino = []; // marcas de plot (mark=*)

    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length || s[i] === ';') break;
      if (++pasos > 200000) throw new Error('El dibujo es demasiado grande para la vista previa');
      const r = s.slice(i);
      if (r[0] === '(' || r[0] === '+') {
        const d = destino(leerCoord(), cur);
        fijar(d, d.p);
        if (!d.nodo || !(d.nodo.w || d.nodo.h)) mover(d.p);
        segAnt = null;
        continue;
      }
      if (r.startsWith('--') || r.startsWith('-|') || r.startsWith('|-')) {
        const op = r.slice(0, 2); i += 2;
        i = saltar(s, i);
        // «-- node {texto} (b)»: el nodo va en medio del segmento
        const enMedio = [];
        while (s.startsWith('node', i)) { const nn = leerNodoEnCamino(s, i); enMedio.push(nn); i = saltar(s, nn.fin); }
        if (s.startsWith('cycle', i)) {
          i += 5;
          if (ini) { segAnt = [cur, ini]; segs.push(['Z']); for (const nn of enMedio) colocarNodoEnSegmento({ ...nn, estPos: nn.estPos ?? 0.5 }, segAnt, est); cur = ini; curNodo = null; }
          continue;
        }
        const d = destino(leerCoord(), cur);
        let objetivo = d.p;
        if (op === '--') {
          const a = inicioDesde(objetivo);
          if (d.nodo) objetivo = bordeHacia(d.nodo, a);
          if (!segs.length) mover(a);
          segs.push(['L', objetivo]); segAnt = [a, objetivo];
        } else {
          const esquina = op === '-|' ? { x: d.p.x, y: cur.y } : { x: cur.x, y: d.p.y };
          const a = inicioDesde(esquina);
          // si la esquina cae en el centro del nodo destino, se llega desde el punto de partida
          if (d.nodo) objetivo = bordeHacia(d.nodo, dist(esquina, d.p) > 1e-6 ? esquina : a);
          if (!segs.length) mover(a);
          segs.push(['L', esquina], ['L', objetivo]); segAnt = [a, esquina, objetivo];
        }
        for (const nn of enMedio) colocarNodoEnSegmento({ ...nn, estPos: nn.estPos ?? 0.5 }, segAnt, est);
        fijar(d, d.p);
        continue;
      }
      if (r.startsWith('..')) {
        const m = /^\.\.\s*controls\s*/.exec(r);
        if (!m) throw new Error('«..» sin «controls»');
        i += m[0].length;
        const c1 = destino(leerCoord(), cur).p;
        i = saltar(s, i);
        let c2 = c1;
        if (s.startsWith('and', i)) { i += 3; c2 = destino(leerCoord(), cur).p; }
        i = saltar(s, i);
        if (!s.startsWith('..', i)) throw new Error('Falta «..» al final de «controls»');
        i += 2;
        const d = destino(leerCoord(), cur);
        const a = inicioDesde(c1);
        const fin = d.nodo ? bordeHacia(d.nodo, c2) : d.p;
        if (!segs.length) mover(a);
        segs.push(['C', c1, c2, fin]); segAnt = [a, c1, c2, fin];
        fijar(d, d.p);
        continue;
      }
      const pal = /^[a-z]+/.exec(r);
      const palabra = pal ? pal[0] : '';
      if (palabra === 'rectangle') {
        i += 9;
        const d = destino(leerCoord(), cur);
        const a = cur, b = d.p;
        const c2 = { x: b.x, y: a.y }, c4 = { x: a.x, y: b.y };
        if (!(segs.length && segs[segs.length - 1][0] === 'M')) mover(a);
        if (est.redondeo) {
          const xs = [a.x, b.x].sort((u, v) => u - v), ys = [a.y, b.y].sort((u, v) => u - v);
          segs.pop(); redondeado(segs, xs[0], ys[0], xs[1], ys[1], est.redondeo);
        } else segs.push(['L', c2], ['L', b], ['L', c4], ['Z']);
        fijar(d, b); ini = null; segAnt = [a, b];
        continue;
      }
      if (palabra === 'circle' || palabra === 'ellipse') {
        i += palabra.length;
        i = saltar(s, i);
        let rx = est.radioX ?? est.radio, ry = est.radioY ?? est.radio;
        const o = opcEn(s, i);
        if (o) { const e2 = estiloDe(est, o.txt); rx = e2.radioX ?? e2.radio; ry = e2.radioY ?? e2.radio; i = o.fin; i = saltar(s, i); }
        const p = parEn(s, i);
        if (p) {
          i = p.fin;
          const partes = p.txt.split(/\s+and\s+/);
          rx = longitud(partes[0]); ry = partes[1] ? longitud(partes[1]) : rx;
        }
        if (rx == null) throw new Error('Falta el radio del círculo');
        if (ry == null) ry = rx;
        const c = curNodo ? { x: curNodo.x, y: curNodo.y } : cur;
        if (segs.length && segs[segs.length - 1][0] === 'M') segs.pop();
        elipse(segs, c, rx, ry, est.matriz);
        segAnt = null;
        continue;
      }
      if (palabra === 'arc') {
        i += 3; i = saltar(s, i);
        let a0, a1, rx, ry;
        const o = opcEn(s, i), p = !o && parEn(s, i);
        if (o) {
          const e2 = estiloDe(est, o.txt); i = o.fin;
          a0 = e2.anguloIni; a1 = e2.anguloFin ?? (e2.anguloDelta != null ? a0 + e2.anguloDelta : null);
          rx = e2.radioX ?? e2.radio; ry = e2.radioY ?? e2.radio ?? rx;
        } else if (p) {
          i = p.fin;
          const q = p.txt.split(':');
          a0 = numero(q[0]); a1 = numero(q[1]);
          const rr = q.slice(2).join(':').split(/\s+and\s+/);
          rx = longitud(rr[0]); ry = rr[1] ? longitud(rr[1]) : rx;
        }
        if (a0 == null || a1 == null || rx == null) throw new Error('Arco incompleto');
        const ang = (t) => ({ x: rx * Math.cos(t * RAD), y: ry * Math.sin(t * RAD) });
        // el centro queda en el sistema de coordenadas sin transformar
        const L = ctxCoord.matriz;
        const v0 = aplicarV(L, ang(a0));
        const c = { x: cur.x - v0.x, y: cur.y - v0.y };
        if (!segs.length) mover(cur);
        const pts = arco(c, rx, ry, a0, a1, L);
        segs.push(...pts);
        const finP = pts[pts.length - 1][3];
        segAnt = [cur, finP];
        cur = finP; curNodo = null; ref = finP;
        continue;
      }
      if (palabra === 'grid') {
        i += 4; i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i); if (o) { e2 = estiloDe(est, o.txt); i = o.fin; }
        const d = destino(leerCoord(), cur);
        // la rejilla se calcula sin transformar y luego se transforma
        const inv = invertir(ctxCoord.matriz);
        const a = aplicar(inv, cur), b = aplicar(inv, d.p);
        const [x0, x1] = [a.x, b.x].sort((u, v) => u - v), [y0, y1] = [a.y, b.y].sort((u, v) => u - v);
        const [sx, sy] = e2.paso;
        if ((x1 - x0) / sx > 400 || (y1 - y0) / sy > 400) throw new Error('Rejilla demasiado fina');
        for (let x = Math.ceil(x0 / sx - 1e-9) * sx; x <= x1 + 1e-9; x += sx) segs.push(['M', aplicar(ctxCoord.matriz, { x, y: y0 })], ['L', aplicar(ctxCoord.matriz, { x, y: y1 })]);
        for (let y = Math.ceil(y0 / sy - 1e-9) * sy; y <= y1 + 1e-9; y += sy) segs.push(['M', aplicar(ctxCoord.matriz, { x: x0, y })], ['L', aplicar(ctxCoord.matriz, { x: x1, y })]);
        fijar(d, d.p); segAnt = null;
        continue;
      }
      if (palabra === 'to' || palabra === 'edge') {
        i += palabra.length; i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i); if (o) { e2 = estiloDe(est, o.txt); i = o.fin; i = saltar(s, i); }
        const nodosTo = [];
        while (s.startsWith('node', i)) { const nn = leerNodoEnCamino(s, i); nodosTo.push(nn); i = saltar(s, nn.fin); }
        const d = destino(leerCoord(), cur);
        const desde = curNodo ? { x: curNodo.x, y: curNodo.y } : cur;
        const curva = curvaTo(desde, d.p, e2, curNodo, d.nodo);
        for (const c of e2.citas || []) {
          // librería quotes: "texto" en medio de la curva, a la izquierda (o a la derecha con ')
          const pm = puntoEn(curva, 0.5), a1 = puntoEn(curva, 0.49), b1 = puntoEn(curva, 0.51);
          let ang = Math.atan2(b1.y - a1.y, b1.x - a1.x) / RAD + (c.swap ? -90 : 90);
          crearNodo({ ...e2, citas: [] }, `anchor=${anclaHacia(ang)},${c.opc}`, null, c.texto, pm);
        }
        if (palabra === 'edge') {
          elementos.push({ k: 'camino', segs: [['M', curva[0]], ['C', curva[1], curva[2], curva[3]]], est: resumenCamino(e2, 'draw'), flechas: true });
          for (const nn of nodosTo) colocarNodoEnSegmento({ ...nn, estPos: nn.estPos ?? 0.5 }, curva, e2);
        } else {
          if (curNodo || !segs.length) mover(curva[0]);
          segs.push(['C', curva[1], curva[2], curva[3]]); segAnt = curva;
          // los nodos de «to» van en medio de la curva, como en TikZ
          for (const nn of nodosTo) colocarNodoEnSegmento({ ...nn, estPos: nn.estPos ?? 0.5 }, curva, est);
          fijar(d, d.p);
        }
        continue;
      }
      if (palabra === 'node') {
        const nn = leerNodoEnCamino(s, i);
        i = nn.fin;
        if (nn.at) { pendientes.push({ nn, en: coord(nn.at) }); continue; }
        if (segAnt && (nn.estPos != null)) colocarNodoEnSegmento(nn, segAnt, est);
        else {
          const nodo = crearNodo(est, nn.opc, nn.nombre, nn.texto, cur || { x: 0, y: 0 });
          i = saltar(s, i);
          if (s.startsWith('child', i)) { i = arbol(s, i, nodo, est, 1); }
        }
        continue;
      }
      if (palabra === 'coordinate') {
        i += 10; i = saltar(s, i);
        const o = opcEn(s, i); let op = ''; if (o) { op = o.txt; i = saltar(s, o.fin); }
        const p = parEn(s, i); if (!p) throw new Error('«coordinate» sin nombre');
        i = p.fin;
        crearNodo(est, 'coordinate,' + op, p.txt.trim(), '', cur || { x: 0, y: 0 });
        continue;
      }
      if (palabra === 'plot') {
        i += 4; i = saltar(s, i);
        let e2 = est;
        const o = opcEn(s, i); if (o) { e2 = estiloDe(est, o.txt); i = saltar(s, o.fin); }
        let pts = [];
        if (s.startsWith('coordinates', i)) {
          i = saltar(s, i + 11);
          const g = grupoEn(s, i); if (!g) throw new Error('plot coordinates sin lista');
          i = g.fin;
          for (const m of g.txt.matchAll(/\(([^()]*)\)/g)) pts.push(coord(m[1]));
        } else if (s.startsWith('function', i)) { throw new Error('«plot function» usa gnuplot: no se muestra en la vista previa'); }
        else {
          const p = parEn(s, i); if (!p) throw new Error('plot sin expresión');
          i = p.fin;
          const [a, b] = e2.dominio;
          const n = e2.muestras;
          const v = e2.variable.replace(/^\\/, '');
          const re = new RegExp(`\\\\${v}(?![a-zA-Z])`, 'g');
          for (let k = 0; k < n; k++) {
            const x = a + (b - a) * k / (n - 1);
            const t = p.txt.replace(re, `(${x})`);
            try { pts.push(coord(t)); } catch { /* punto fuera del dominio */ }
          }
        }
        if (!pts.length) continue;
        if (e2.marca) for (const p of pts) marcasCamino.push({ p, est: e2 });
        if (!e2.soloMarcas) {
          const enlazar = segs.length && cur;
          if (enlazar) segs.push(['L', pts[0]]); else mover(pts[0]);
          if (e2.liso && pts.length > 2) suave(segs, pts); else for (const p of pts.slice(1)) segs.push(['L', p]);
        }
        cur = pts[pts.length - 1]; ref = cur; curNodo = null; segAnt = null;
        continue;
      }
      if (palabra === 'cycle') { i += 5; if (ini) segs.push(['Z']); continue; }
      if (palabra === 'foreach') throw new Error('«foreach» dentro de un camino no se muestra en la vista previa');
      if (palabra === 'sin' || palabra === 'cos') {
        i += 3;
        const d = destino(leerCoord(), cur);
        const a = cur || { x: 0, y: 0 }, b = d.p;
        if (!segs.length) mover(a);
        const pts = [];
        for (let k = 1; k <= 12; k++) {
          const t = k / 12;
          const f = palabra === 'sin' ? Math.sin(Math.PI / 2 * t) : 1 - Math.cos(Math.PI / 2 * t);
          pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * f });
        }
        suave(segs, [a, ...pts]);
        segAnt = [a, b]; fijar(d, b);
        continue;
      }
      if (palabra === 'parabola') {
        i += 8; i = saltar(s, i);
        let alFinal = false;
        const o = opcEn(s, i); if (o) { alFinal = /bend at end/.test(o.txt); i = saltar(s, o.fin); }
        let curva = null;
        if (s.startsWith('bend', i)) { i += 4; curva = destino(leerCoord(), cur).p; i = saltar(s, i); }
        const d = destino(leerCoord(), cur);
        const a = cur || { x: 0, y: 0 }, c = d.p;
        if (!segs.length) mover(a);
        const tramo = (p, q, vertEnQ) => {
          // parábola con vértice en p (o en q): y - yv = k (x - xv)^2
          const pts = [];
          for (let k = 1; k <= 12; k++) {
            const t = k / 12;
            const f = vertEnQ ? 1 - (1 - t) * (1 - t) : t * t;
            pts.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * f });
          }
          return pts;
        };
        let pts;
        if (curva) pts = [...tramo(a, curva, true), ...tramo(curva, c, false)];
        else pts = tramo(a, c, alFinal);
        suave(segs, [a, ...pts]);
        segAnt = [a, c]; fijar(d, c);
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
        dibujarPic(est, op, g.txt);
        continue;
      }
      if (palabra === 'let' || palabra === 'svg' || palabra === 'decorate') {
        throw new Error(`«${palabra}» no se muestra en la vista previa`);
      }
      if (r[0] === '[') { const o = opcEn(s, i); est = estiloDe(est, o.txt); i = o.fin; continue; }
      if (r[0] === '{') { const g = grupoEn(s, i); i = g ? g.fin : s.length; aviso('Grupos «{…}» dentro de un camino: se omiten'); continue; }
      throw new Error(`No se entiende «${r.slice(0, 24)}»`);
    }
    for (const { nn, en } of pendientes) crearNodo(est, nn.opc, nn.nombre, nn.texto, en);
    const tipo = cmd === 'path' ? (est.dibujar && est.dibujar !== 'ninguno' ? 'draw' : null) : cmd;
    const conTrazo = segs.some((x) => x[0] !== 'M');
    if (cmd === 'clip') {
      if (conTrazo) { const id = ++contClip; elementos.push({ k: 'clip', id, segs }); ultimoClip = id; }
    } else if (conTrazo && (tipo || est.rellenar || est.patron || est.post)) {
      let segsF = segs;
      if (est.acortarI || est.acortarF) segsF = acortar(segsF, est.acortarI, est.acortarF);
      const nuevos = [];
      const dec = est.decorar && est.decor && est.decor.nombre ? est.decor : null;
      if (tipo || est.rellenar || est.patron) {
        if (dec && dec.nombre === 'markings') nuevos.push(...elementosMarcas(segsF, dec, est));
        else nuevos.push({ k: 'camino', segs: dec ? decorarSegs(segsF, dec) : segsF, est: resumenCamino(est, tipo), flechas: true });
      }
      const d2 = est.post ? est.post.decor || est.decor : null;
      if (d2 && d2.nombre) {
        const e3 = { ...est, rellenar: null, rellenaNodo: null, patron: null, sombreado: null, doble: null, dibujar: est.post.color || (est.dibujar && est.dibujar !== 'ninguno' ? est.dibujar : 'actual'), lw: est.post.lw ?? est.lw, flechaI: est.post.flechaI || null, flechaF: est.post.flechaF || null, dash: null };
        if (d2.nombre === 'markings') nuevos.push(...elementosMarcas(segsF, d2, e3));
        else nuevos.push({ k: 'camino', segs: decorarSegs(segsF, d2), est: resumenCamino(e3, 'draw'), flechas: true });
      }
      elementos.splice(inicioCamino, 0, ...nuevos);
    }
    for (const { p, est: em } of marcasCamino) {
      const { segs: ms, relleno } = marcaSegs(em.marca, p, em.marcaTam || 2);
      const color = em.dibujar && em.dibujar !== 'actual' && em.dibujar !== 'ninguno' ? em.dibujar : em.color;
      const eM = { ...em, dash: null, flechaI: null, flechaF: null, patron: null, sombreado: null, doble: null, dibujar: color, rellenar: relleno ? color : null };
      elementos.push({ k: 'camino', segs: ms, est: resumenCamino(eM, relleno ? 'filldraw' : 'draw'), flechas: false });
    }
    ctxCoord = prevCtx;
    return i;

    function leerNodoEnCamino(s2, j) {
      j += 4; j = saltar(s2, j);
      let op = '', nombre = null, at = null;
      for (;;) {
        j = saltar(s2, j);
        const o = opcEn(s2, j); if (o) { op += (op ? ',' : '') + o.txt; j = o.fin; continue; }
        if (s2[j] === '(') { const p = parEn(s2, j); nombre = p.txt.trim(); j = p.fin; continue; }
        if (s2.startsWith('at', j) && /[\s(]/.test(s2[j + 2])) { j = saltar(s2, j + 2); const p = parEn(s2, j); at = p.txt; j = p.fin; continue; }
        break;
      }
      const g = grupoEn(s2, j);
      if (!g) throw new Error('Nodo sin texto «{…}»');
      const e2 = estiloDe(est, op);
      return { opc: op, nombre, at, texto: g.txt, fin: g.fin, estPos: e2.pos };
    }
    function colocarNodoEnSegmento(nn, seg, e) {
      const t = nn.estPos == null ? 1 : nn.estPos;
      const p = puntoEn(seg, t);
      let opc = nn.opc;
      if (/(^|,)\s*sloped\s*(,|$)/.test(opc || '') || e.inclinado) {
        // «sloped»: el texto sigue la dirección del tramo, sin quedar boca abajo
        const a = puntoEn(seg, Math.max(0, t - 0.01)), b = puntoEn(seg, Math.min(1, t + 0.01));
        let ang = Math.atan2(b.y - a.y, b.x - a.x) / RAD;
        if (ang > 90.01) ang -= 180; else if (ang < -90.01) ang += 180;
        opc = `rotate=${ang.toFixed(3)},${opc || ''}`;
      }
      crearNodo({ ...e, inclinado: false }, opc, nn.nombre, nn.texto, p);
    }
  }

  function curvaTo(a, b, e, na, nb) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x) / RAD;
    let out = e.outA, inn = e.inA;
    if (e.curvar) { out = ang + e.curvar; inn = ang + 180 - e.curvar; }
    if (out == null || inn == null) {
      const p0 = na ? bordeHacia(na, b) : a, p3 = nb ? bordeHacia(nb, a) : b;
      return [p0, lerp(p0, p3, 1 / 3), lerp(p0, p3, 2 / 3), p3];
    }
    const p0 = na ? borde(na, out) : a, p3 = nb ? borde(nb, inn) : b;
    const k = 0.3915 * e.holgura * Math.hypot(p3.x - p0.x, p3.y - p0.y || 0) || 0.3915 * d;
    return [p0, { x: p0.x + k * Math.cos(out * RAD), y: p0.y + k * Math.sin(out * RAD) }, { x: p3.x + k * Math.cos(inn * RAD), y: p3.y + k * Math.sin(inn * RAD) }, p3];
  }
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  function puntoEn(seg, t) {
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
      if (!s.startsWith('child', i)) break;
      i += 5; i = saltar(s, i);
      let op = '';
      const o = opcEn(s, i); if (o) { op = o.txt; i = saltar(s, o.fin); }
      const g = grupoEn(s, i);
      if (!g) throw new Error('«child» sin «{…}»');
      hijos.push({ op, cuerpo: g.txt }); i = g.fin;
    }
    const eNivel = estiloDe(est, est.niveles[nivel] || '');
    const n = hijos.length;
    hijos.forEach((h, k) => {
      if (/\bmissing\b/.test(h.op)) return;
      const off = (k - (n - 1) / 2) * eNivel.hermanos;
      const dir = { down: [off, -eNivel.nivel], up: [off, eNivel.nivel], right: [eNivel.nivel, -off], left: [-eNivel.nivel, -off] }[eNivel.crecer] || [off, -eNivel.nivel];
      if (!(eNivel.crecer in { down: 1, up: 1, right: 1, left: 1 })) aviso(`grow=${eNivel.crecer} se muestra hacia abajo`);
      const en = { x: padre.x + dir[0], y: padre.y + dir[1] };
      const eh = estiloDe(eNivel, h.op);
      let cuerpo = h.cuerpo.trim();
      let hijo;
      if (cuerpo.startsWith('node')) {
        let j = 4, op = '', nombre = null;
        for (;;) {
          j = saltar(cuerpo, j);
          const o = opcEn(cuerpo, j); if (o) { op += (op ? ',' : '') + o.txt; j = o.fin; continue; }
          if (cuerpo[j] === '(') { const p = parEn(cuerpo, j); nombre = p.txt.trim(); j = p.fin; continue; }
          break;
        }
        const g = grupoEn(cuerpo, j);
        if (!g) throw new Error('Nodo hijo sin texto');
        hijo = crearNodo({ ...eh, ancla: null, de: null, desplazar: null }, op, nombre, g.txt, en);
        cuerpo = cuerpo.slice(g.fin);
      } else if (cuerpo.startsWith('coordinate')) {
        hijo = crearNodo(eh, 'coordinate', null, '', en);
        cuerpo = cuerpo.slice(10).replace(/^\s*\([^)]*\)/, '');
      } else hijo = { x: en.x, y: en.y, w: 0, h: 0, forma: 'coordinate' };
      const a = bordeHacia(padre, hijo), b = bordeHacia(hijo, padre);
      elementos.push({ k: 'camino', segs: [['M', a], ['L', b]], est: resumenCamino(eh, 'draw'), flechas: false });
      const resto = cuerpo.trim();
      if (resto.startsWith('child')) arbol(resto, 0, hijo, eh, nivel + 1);
      else if (resto && !/^edge from parent/.test(resto)) aviso(`Dentro de «child» no se entiende «${resto.slice(0, 20)}»`);
    });
    return i;
  }
  const resumenCamino = (e, tipo) => ({
    dibujar: tipo === 'draw' || tipo === 'filldraw' || (tipo === 'fill' && false) ? (e.dibujar === 'ninguno' ? null : colorFinal(e.dibujar, e)) : (e.dibujar && e.dibujar !== 'ninguno' && tipo !== 'fill' ? colorFinal(e.dibujar, e) : null),
    // con «pattern», \fill solo pone la trama (salvo que se dé fill=color)
    rellenar: e.patron && !e.rellenoExplicito && !e.sombreado ? null : (tipo === 'fill' || tipo === 'filldraw' ? colorFinal(e.rellenar, e) : (e.rellenar ? colorFinal(e.rellenar, e) : null)) || (e.sombreado ? COLORES.lightgray : null),
    lw: e.lw, dash: e.dash, flechaI: e.flechaI, flechaF: e.flechaF, opacDib: e.opac * e.opacDib, opacRel: e.opac * e.opacRel, redondeo: e.redondeo,
    sombreado: e.sombreado,
    patron: e.patron, patronColor: e.patronColor || null, doble: e.doble, dobleDist: e.dobleDist, cap: e.cap, join: e.join, reglaPar: e.reglaPar, clips: e.clips || [],
  });

  // ── sentencias ──
  const sustituir = (txt) => {
    if (!macros.size) return txt;
    let t = txt;
    for (const [k, v] of [...macros].sort((a, b) => b[0].length - a[0].length)) t = t.replace(new RegExp(`\\\\${k}(?![a-zA-Z])`, 'g'), v);
    return t;
  };
  function ejecutar(codigo, estBase, prof = 0) {
    if (prof > 12) throw new Error('Demasiados niveles anidados');
    const s = codigo;
    let i = 0;
    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length) break;
      if (++pasos > 200000) { aviso('El dibujo es demasiado grande: la vista previa se corta'); return; }
      const ini = i;
      try {
        if (s[i] === ';') { i++; continue; }
        if (s[i] === '{') { const g = grupoEn(s, i); ejecutar(g ? g.txt : '', { ...estBase }, prof + 1); i = g ? g.fin : s.length; continue; }
        if (s.startsWith('\\begin{scope}', i)) {
          let j = i + 13;
          const o = opcEn(s, saltar(s, j)); let op = '';
          if (o) { op = o.txt; j = o.fin; }
          const f = buscarFinScope(s, j);
          ejecutar(s.slice(j, f.cuerpo), estiloDe(estBase, op, 'scope'), prof + 1);
          i = f.fin; continue;
        }
        const mEje = /^\\begin\{(axis|semilogyaxis|semilogxaxis|loglogaxis|polaraxis)\}/.exec(s.slice(i));
        if (mEje) {
          let j = i + mEje[0].length;
          const o = opcEn(s, saltar(s, j)); let op = '';
          if (o) { op = o.txt; j = o.fin; }
          const fin = s.indexOf(`\\end{${mEje[1]}}`, j);
          if (fin < 0) throw new Error(`Falta \\end{${mEje[1]}}`);
          if (mEje[1] === 'polaraxis') aviso('polaraxis se muestra como ejes cartesianos');
          ejecutarEje(mEje[1], op, s.slice(j, fin), estBase, prof);
          i = fin + mEje[1].length + 6; continue;
        }
        const m = /^\\([a-zA-Z]+)\*?/.exec(s.slice(i));
        if (!m) { const f = finSentencia(s, i); aviso(`No se entiende «${s.slice(i, Math.min(f, i + 30)).trim()}»`); i = f; continue; }
        const cmd = m[1];
        let j = i + m[0].length;
        if (cmd === 'foreach') { i = foreach(s, j, estBase, prof); continue; }
        // \tikzset cambia los ajustes del resto del scope (y define estilos)
        if (cmd === 'tikzset') { const g = grupoEn(s, saltar(s, j)); if (g) { aplicarOpciones(estBase, g.txt, 'set'); i = g.fin; } else i = finSentencia(s, i); continue; }
        if (cmd === 'tikzstyle') {
          const g = grupoEn(s, saltar(s, j));
          const f = finSentencia(s, i);
          if (g) { const resto = s.slice(g.fin, f); const o = /=\s*\[([\s\S]*)\]/.exec(resto); if (o) estilos.set(g.txt.trim(), o[1]); }
          i = f; continue;
        }
        if (cmd === 'pgfmathsetmacro' || cmd === 'pgfmathtruncatemacro') {
          j = saltar(s, j);
          const n = /^\\([a-zA-Z]+)|^\{\\([a-zA-Z]+)\}/.exec(s.slice(j));
          if (!n) throw new Error('pgfmathsetmacro sin nombre');
          j = saltar(s, j + n[0].length);
          const g = grupoEn(s, j);
          let v = numero(sustituir(g.txt));
          if (cmd === 'pgfmathtruncatemacro') v = Math.trunc(v);
          macros.set(n[1] || n[2], String(+v.toFixed(6)));
          i = g.fin; continue;
        }
        if (cmd === 'def' || cmd === 'newcommand' || cmd === 'renewcommand') {
          const mm = /^\s*\{?\\([a-zA-Z]+)\}?\s*\{([^{}]*)\}/.exec(s.slice(j));
          if (!mm) throw new Error(`\\${cmd} complejo`);
          macros.set(mm[1], mm[2]); i = j + mm[0].length; continue;
        }
        if (cmd === 'definecolor') {
          const a = grupoEn(s, saltar(s, j)), b = a && grupoEn(s, saltar(s, a.fin)), c = b && grupoEn(s, saltar(s, b.fin));
          if (!c) throw new Error('\\definecolor incompleto');
          const vals = c.txt.split(',').map(Number);
          const modelo = b.txt.trim();
          if (modelo === 'RGB') propios[a.txt.trim()] = vals;
          else if (modelo === 'rgb') propios[a.txt.trim()] = vals.map((x) => x * 255);
          else if (modelo === 'HTML') { const h = c.txt.trim(); propios[a.txt.trim()] = [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16)); }
          else if (modelo === 'gray') propios[a.txt.trim()] = [vals[0] * 255, vals[0] * 255, vals[0] * 255];
          else aviso(`Modelo de color «${modelo}» no soportado`);
          i = c.fin; continue;
        }
        if (cmd === 'colorlet') {
          const a = grupoEn(s, saltar(s, j)), b = a && grupoEn(s, saltar(s, a.fin));
          if (b) { const col = colorRGB(b.txt, propios); if (col) propios[a.txt.trim()] = col; i = b.fin; } else i = finSentencia(s, i);
          continue;
        }
        // órdenes de preámbulo con argumentos entre llaves y sin «;»
        const ARGS = { tdplotsetmaincoords: 2, tdplotsetrotatedcoords: 3, usetikzlibrary: 1, usepgfplotslibrary: 1, pgfplotsset: 1, usepackage: 1 };
        if (ARGS[cmd]) {
          let k = saltar(s, j);
          const o = opcEn(s, k); if (o) k = saltar(s, o.fin);
          const grupos = [];
          for (let n = 0; n < ARGS[cmd]; n++) { const g = grupoEn(s, k); if (!g) break; grupos.push(g.txt); k = saltar(s, g.fin); }
          if (s[k] === ';') k++;
          if (cmd === 'tdplotsetmaincoords' && grupos.length === 2) definirTdplot(numero(sustituir(grupos[0])), numero(sustituir(grupos[1])));
          else if (cmd === 'tdplotsetrotatedcoords') aviso('\\tdplotsetrotatedcoords no se muestra en la vista previa');
          i = k; continue;
        }
        const f = finSentencia(s, i);
        const sent = sustituir(s.slice(j, f).replace(/;$/, ''));
        switch (cmd) {
          case 'draw': case 'fill': case 'filldraw': case 'path': case 'shade': case 'shadedraw': case 'clip': case 'pattern': {
            let tipo = cmd;
            if (cmd === 'shade' || cmd === 'shadedraw') tipo = cmd === 'shade' ? 'fill' : 'filldraw';
            if (cmd === 'pattern') tipo = 'path';
            let eb = { ...estBase };
            if (tipo === 'fill' || tipo === 'filldraw') eb = { ...eb, rellenar: eb.rellenar || 'actual' };
            if (tipo === 'filldraw' || tipo === 'draw') eb = { ...eb, dibujar: eb.dibujar === 'ninguno' ? 'ninguno' : eb.dibujar || 'actual' };
            if (cmd === 'shade' || cmd === 'shadedraw') { eb.rellenar = COLORES.lightgray; eb.sombreado = eb.sombreado || { tipo: 'axis', horiz: false, a: COLORES.gray, b: COLORES.white, ang: 0 }; }
            if (cmd === 'pattern') eb.patron = eb.patron || { nombre: 'north east lines' };
            ultimoClip = null;
            camino(tipo, sent, eb);
            if (cmd === 'clip' && ultimoClip) { estBase.clips = [...(estBase.clips || []), ultimoClip]; ultimoClip = null; }
            break;
          }
          case 'node': {
            // \node[opc] (nombre) at (x,y) {texto};  — y también el orden (nombre) [opc]
            let k = 0, op = '', nombre = null, at = null;
            for (;;) {
              k = saltar(sent, k);
              const o = opcEn(sent, k); if (o) { op += (op ? ',' : '') + o.txt; k = o.fin; continue; }
              if (sent[k] === '(') { const p = parEn(sent, k); nombre = p.txt.trim(); k = p.fin; continue; }
              if (sent.startsWith('at', k)) { k = saltar(sent, k + 2); const p = parEn(sent, k); if (!p) throw new Error('«at» sin coordenada'); at = p.txt; k = p.fin; continue; }
              break;
            }
            const g = grupoEn(sent, k);
            if (!g) throw new Error('\\node sin texto «{…}»');
            ctxCoord = ctxDe(estBase);
            const en = at ? coord(at) : aplicar(estBase.matriz, { x: 0, y: 0 });
            const nodo = crearNodo({ ...estBase }, op, nombre, g.txt, en);
            const resto = sent.slice(g.fin).trim();
            if (resto.startsWith('child')) arbol(resto, 0, nodo, estiloDe(estBase, op), 1);
            else if (resto) camino('path', `(${nombre || '0,0'}) ${resto}`, estBase);
            break;
          }
          case 'coordinate': {
            let k = 0, op = '', nombre = null, at = null;
            for (;;) {
              k = saltar(sent, k);
              const o = opcEn(sent, k); if (o) { op += o.txt; k = o.fin; continue; }
              if (sent[k] === '(') { const p = parEn(sent, k); nombre = p.txt.trim(); k = p.fin; continue; }
              if (sent.startsWith('at', k)) { k = saltar(sent, k + 2); const p = parEn(sent, k); at = p.txt; k = p.fin; continue; }
              break;
            }
            ctxCoord = ctxDe(estBase);
            crearNodo(estBase, 'coordinate,' + op, nombre, '', at ? coord(at) : { x: 0, y: 0 });
            break;
          }
          case 'matrix': aviso('\\matrix no se muestra en la vista previa'); break;
          case 'pic': {
            let k = 0, op = '';
            for (;;) {
              k = saltar(sent, k);
              const o = opcEn(sent, k); if (o) { op += (op ? ',' : '') + o.txt; k = o.fin; continue; }
              if (sent[k] === '(') { const p = parEn(sent, k); k = p.fin; continue; }
              if (sent.startsWith('at', k)) { k = saltar(sent, k + 2); const p = parEn(sent, k); k = p ? p.fin : k + 1; continue; }
              break;
            }
            const g = grupoEn(sent, k);
            if (!g) throw new Error('\\pic sin «{…}»');
            dibujarPic(estBase, op, g.txt);
            break;
          }
          case 'pgfplotstableread': aviso('\\pgfplotstableread no se muestra en la vista previa'); break;
          default: aviso(`\\${cmd} no se muestra en la vista previa`);
        }
        i = f;
      } catch (e) {
        aviso(e.message || String(e));
        ctxCoord = ctxDe(estBase);
        const f = finSentencia(s, ini);
        i = Math.max(f, ini + 1);
      }
    }
  }
  function buscarFinScope(s, j) {
    let d = 1, k = j;
    const re = /\\(begin|end)\{scope\}/g; re.lastIndex = j;
    let m;
    while ((m = re.exec(s))) { if (m[1] === 'begin') d++; else if (--d === 0) return { cuerpo: m.index, fin: m.index + m[0].length }; k = re.lastIndex; }
    throw new Error('Falta \\end{scope}');
  }
  function foreach(s, j, estBase, prof) {
    // \foreach \x [count=\i] in {…} {…}   ·   \foreach \x/\y in {…} \draw …;
    const mv = /^\s*((?:\\[a-zA-Z]+\s*\/?\s*)+)/.exec(s.slice(j));
    if (!mv) throw new Error('\\foreach sin variable');
    const vars = mv[1].split('/').map((x) => x.trim().replace(/^\\/, ''));
    j += mv[0].length;
    j = saltar(s, j);
    let contar = null;
    const o = opcEn(s, j);
    if (o) {
      const c = /count\s*=\s*\\([a-zA-Z]+)(?:\s+from\s+(-?\d+))?/.exec(o.txt);
      if (c) contar = { v: c[1], desde: c[2] ? +c[2] : 1 };
      if (/evaluate|remember|parse/.test(o.txt)) aviso('Opciones avanzadas de \\foreach: se ignoran en la vista previa');
      j = saltar(s, o.fin);
    }
    if (!s.startsWith('in', j)) throw new Error('\\foreach sin «in»');
    j = saltar(s, j + 2);
    let listaTxt;
    const g = grupoEn(s, j);
    if (g) { listaTxt = g.txt; j = g.fin; }
    else { const m = /^\\([a-zA-Z]+)/.exec(s.slice(j)); if (!m || !macros.has(m[1])) throw new Error('Lista de \\foreach no reconocida'); listaTxt = macros.get(m[1]); j += m[0].length; }
    j = saltar(s, j);
    let cuerpo, fin;
    if (s[j] === '{') { const b = grupoEn(s, j); cuerpo = b.txt; fin = b.fin; }
    else if (s.startsWith('\\foreach', j)) { fin = finForeach(s, j); cuerpo = s.slice(j, fin); }
    else { fin = finSentencia(s, j); cuerpo = s.slice(j, fin); }
    const valores = expandirLista(sustituir(listaTxt));
    if (valores.length > 2000) throw new Error('\\foreach con demasiados valores');
    valores.forEach((val, k) => {
      const partes = vars.length > 1 ? dividirBarra(val) : [val];
      let c = cuerpo;
      const reemplazos = vars.map((v, n) => [v, partes[n] ?? partes[partes.length - 1]]);
      if (contar) reemplazos.push([contar.v, String(contar.desde + k)]);
      for (const [v, x] of reemplazos.sort((a, b) => b[0].length - a[0].length)) c = c.replace(new RegExp(`\\\\${v}(?![a-zA-Z])`, 'g'), () => x);
      ejecutar(c, { ...estBase }, prof + 1);
    });
    return fin;
  }
  const dividirBarra = (v) => { const out = []; let d = 0, ini = 0; for (let i = 0; i < v.length; i++) { const c = v[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === '/' && d === 0) { out.push(v.slice(ini, i)); ini = i + 1; } } out.push(v.slice(ini)); return out.map((x) => x.trim().replace(/^\{([\s\S]*)\}$/, '$1')); };
  function expandirLista(txt) {
    const items = dividirComas(txt);
    const out = [];
    for (let k = 0; k < items.length; k++) {
      if (items[k] !== '...') { out.push(items[k]); continue; }
      const fin = items[k + 1];
      const a = out[out.length - 1], b = out.length > 1 ? out[out.length - 2] : null;
      if (a == null || fin == null) throw new Error('«...» mal usado en \\foreach');
      if (/^[a-zA-Z]$/.test(a) && /^[a-zA-Z]$/.test(fin)) {
        for (let c = a.charCodeAt(0) + 1; c <= fin.charCodeAt(0); c++) out.push(String.fromCharCode(c));
      } else {
        const va = numero(a), vf = numero(fin);
        const paso = b != null && !Number.isNaN(Number(b)) ? va - numero(b) : (vf >= va ? 1 : -1);
        if (!paso) throw new Error('Paso cero en \\foreach');
        const n = Math.floor((vf - va) / paso + 1e-9);
        if (n > 2000) throw new Error('\\foreach con demasiados valores');
        for (let q = 1; q <= n; q++) out.push(String(+(va + paso * q).toFixed(10)));
      }
      k++;
    }
    return out;
  }

  // ── pgfplots básico: \begin{axis}[…] \addplot … \end{axis} ──
  function ejecutarEje(entorno, opcTxt, cuerpo, estBase, prof) {
    const op = {};
    for (const o of dividirComas(opcTxt || '')) {
      let tap = o;
      for (let r = 0; r < 4; r++) tap = tap.replace(/\{[^{}]*\}|\[[^[\]]*\]/g, (x) => '_'.repeat(x.length));
      const ig = tap.indexOf('=');
      if (ig < 0) op[o.trim()] = true;
      else op[o.slice(0, ig).trim().replace(/\*$/, '')] = o.slice(ig + 1).trim().replace(/^\{([\s\S]*)\}$/, '$1');
    }
    const logX = entorno === 'semilogxaxis' || entorno === 'loglogaxis' || op.xmode === 'log';
    const logY = entorno === 'semilogyaxis' || entorno === 'loglogaxis' || op.ymode === 'log';
    const dominio = op.domain ? op.domain.split(':').map((x) => numero(x)) : [-5, 5];
    const muestras = op.samples ? Math.max(2, Math.min(400, Math.round(numero(op.samples)))) : 25;
    const QUITAR = /^(domain|samples|samples at|y domain|forget plot|unbounded coords|restrict [xy] to domain|mark options|every mark|legend image post style|variable|[xy] filter|error bars|point meta|nodes near coords|const plot|ycomb|xcomb|sharp plot|jump mark left|jump mark right|table|x index|y index|x|y|trig format plots|scatter|scatter src|mesh|surf|shader|bar width|ybar|xbar)$/;
    const limpiar = (t) => dividirComas(t || '').filter((o) => !QUITAR.test(o.replace(/\s*=[\s\S]*$/, '').trim())).join(',');
    const evalCon = (expr, x) => numero(expr.replace(/\\x(?![a-zA-Z])/g, `(${x})`).replace(/(?<![a-zA-Z\\])x(?![a-zA-Z])/g, `(${x})`));

    // 1) recorrer el cuerpo
    const planos = [], leyendas = [], extras = [];
    let leyendaLista = op['legend entries'] ? dividirComas(op['legend entries']).map((x) => x.replace(/^\{([\s\S]*)\}$/, '$1')) : null;
    let ciclo = 0, i = 0;
    const s = cuerpo;
    while (i < s.length) {
      i = saltar(s, i);
      if (i >= s.length) break;
      if (s[i] === ';') { i++; continue; }
      const m = /^\\([a-zA-Z]+)(\+?)/.exec(s.slice(i));
      if (!m) { const f = finSentencia(s, i); aviso(`No se entiende «${s.slice(i, Math.min(f, i + 30)).trim()}»`); i = f; continue; }
      const cmd = m[1];
      if (cmd === 'addplot' || cmd === 'addplot3') {
        const f = finSentencia(s, i);
        const sent = s.slice(i + m[0].length, f).replace(/;\s*$/, '').trim();
        i = f;
        if (cmd === 'addplot3') { aviso('\\addplot3 (3D) no se muestra en la vista previa'); continue; }
        let k = 0, opc = '', conOpc = false;
        const o = opcEn(sent, saltar(sent, 0)); if (o) { opc = o.txt; k = o.fin; conOpc = true; }
        let resto = sent.slice(k).trim();
        const cerrado = /\\closedcycle/.test(resto);
        resto = resto.replace(/\\closedcycle/g, '').trim();
        const local = {};
        for (const x of dividirComas(opc)) { const kv = /^([^=]+?)\s*=\s*([\s\S]*)$/.exec(x); if (kv) local[kv[1].trim()] = kv[2].trim().replace(/^\{([\s\S]*)\}$/, '$1'); }
        const dom = local.domain ? local.domain.split(':').map((x) => numero(x)) : dominio;
        const n = local.samples ? Math.max(2, Math.min(400, Math.round(numero(local.samples)))) : muestras;
        const pts = [];
        try {
          if (resto.startsWith('coordinates')) {
            const g = grupoEn(resto, saltar(resto, 11));
            if (!g) throw new Error('coordinates sin lista');
            for (const c of g.txt.matchAll(/\(([^()]*)\)/g)) { const [x, y] = dividirComas(c[1]); pts.push({ x: numero(x), y: numero(y) }); }
          } else if (resto.startsWith('table')) {
            let r = saltar(resto, 5);
            const oo = opcEn(resto, r); const topt = {};
            if (oo) { for (const x of dividirComas(oo.txt)) { const kv = /^([^=]+?)\s*=\s*(.+)$/.exec(x); if (kv) topt[kv[1].trim()] = kv[2].trim(); } r = saltar(resto, oo.fin); }
            const g = grupoEn(resto, r);
            if (!g) throw new Error('\\addplot table: solo se muestran tablas escritas entre llaves');
            const filas = g.txt.split(/\\\\|\n/).map((x) => x.trim()).filter(Boolean).map((x) => x.split(/[\s,]+/));
            let cab = null;
            if (filas.length && filas[0].some((c) => Number.isNaN(Number(c)))) cab = filas.shift();
            const col = (nombre, idx, def) => { if (nombre && cab) { const j = cab.indexOf(nombre); if (j >= 0) return j; } return idx != null ? Number(idx) : def; };
            const cx = col(topt.x || local.x, topt['x index'], 0), cy = col(topt.y || local.y, topt['y index'], 1);
            for (const f2 of filas) pts.push({ x: Number(f2[cx]), y: Number(f2[cy]) });
          } else {
            const ex = resto.replace(/^expression\s*/, '').trim();
            const g = ex[0] === '{' ? grupoEn(ex, 0) : null;
            const par = !g && ex[0] === '(' ? parEn(ex, 0) : null;
            if (!g && !par) throw new Error(`\\addplot no entendido: «${resto.slice(0, 30)}»`);
            const [ea, eb2] = par ? dividirComas(par.txt).map((x) => x.replace(/^\{([\s\S]*)\}$/, '$1')) : [null, g.txt];
            for (let q = 0; q < n; q++) {
              const x = dom[0] + (dom[1] - dom[0]) * q / (n - 1);
              try { pts.push({ x: ea ? evalCon(ea, x) : x, y: evalCon(eb2, x) }); } catch { pts.push({ x: NaN, y: NaN }); }
            }
          }
        } catch (e) { aviso(e.message || String(e)); continue; }
        planos.push({ pts, opc, ciclo: !conOpc || m[2] === '+' ? ciclo++ : null, cerrado });
        continue;
      }
      if (cmd === 'addlegendentry') {
        const g = grupoEn(s, saltar(s, i + m[0].length));
        if (g) { leyendas[planos.length - 1] = g.txt; i = g.fin; } else i = finSentencia(s, i);
        continue;
      }
      if (cmd === 'legend') {
        const g = grupoEn(s, saltar(s, i + m[0].length));
        if (g) { leyendaLista = dividirComas(g.txt).map((x) => x.replace(/^\{([\s\S]*)\}$/, '$1')); i = g.fin; } else i = finSentencia(s, i);
        continue;
      }
      const f = cmd === 'foreach' ? finForeach(s, i) : finSentencia(s, i);
      extras.push(s.slice(i, f));
      i = f;
    }

    // 2) límites y escala
    const fx = (x) => (logX ? Math.log10(x) : x), fy = (y) => (logY ? Math.log10(y) : y);
    const datos = planos.flatMap((p) => p.pts).filter((p) => Number.isFinite(fx(p.x)) && Number.isFinite(fy(p.y)));
    const lim = (k, vals, def) => (op[k] != null ? numero(op[k]) : vals.length ? (k.endsWith('min') ? Math.min(...vals) : Math.max(...vals)) : def);
    let xmin = lim('xmin', datos.map((p) => p.x), dominio[0]), xmax = lim('xmax', datos.map((p) => p.x), dominio[1]);
    let ymin = lim('ymin', datos.map((p) => p.y), 0), ymax = lim('ymax', datos.map((p) => p.y), 1);
    let X0 = fx(xmin), X1 = fx(xmax), Y0 = fy(ymin), Y1 = fy(ymax);
    if (!(X1 - X0 > 1e-12)) { X0 -= 1; X1 += 1; }
    if (!(Y1 - Y0 > 1e-12)) { Y0 -= 1; Y1 += 1; }
    const ampliarLim = op.enlargelimits === true || op.enlargelimits === 'true' ? 0.1 : (op.enlargelimits && !Number.isNaN(Number(op.enlargelimits)) ? Number(op.enlargelimits) : 0);
    if (ampliarLim) {
      const dx = (X1 - X0) * ampliarLim, dy = (Y1 - Y0) * ampliarLim;
      if (op.xmin == null) X0 -= dx; if (op.xmax == null) X1 += dx; if (op.ymin == null) Y0 -= dy; if (op.ymax == null) Y1 += dy;
    }
    const soloEje = op['scale only axis'] === true;
    let W = op.width ? longitud(op.width, 1) - (soloEje ? 0 : 45) : 195;
    let H = op.height ? longitud(op.height, 1) - (soloEje ? 0 : 45) : 162;
    W = Math.max(30, W); H = Math.max(30, H);
    if (op['axis equal'] || op['axis equal image']) H = W * (Y1 - Y0) / (X1 - X0);
    const CX = (x) => (fx(x) - X0) / (X1 - X0) * W, CY = (y) => (fy(y) - Y0) / (Y1 - Y0) * H;
    const pt = (v) => `${+v.toFixed(3)}pt`;
    const P = (x, y) => `(${pt(x)},${pt(y)})`;

    // marcas de los ejes
    const formato = (v) => {
      if (Math.abs(v) < 1e-12) return '0';
      const a = Math.abs(v);
      if (a >= 1e5 || a < 1e-3) { const e = Math.floor(Math.log10(a)); const mnt = +(v / 10 ** e).toPrecision(3); return (mnt === 1 ? '' : mnt === -1 ? '-' : `${mnt}\\cdot `) + `10^{${e}}`; }
      return String(+v.toPrecision(6));
    };
    const marcas = (clave, A, B, log) => {
      const v = op[clave];
      if (v === '\\empty' || v === '' || v === '{}') return [];
      if (v === 'data') return [...new Set(datos.map((p) => (clave === 'xtick' ? p.x : p.y)))];
      if (typeof v === 'string') { try { return expandirLista(v).map((x) => numero(x)); } catch { /* se calculan */ } }
      if (log) { const out = []; for (let e = Math.ceil(A - 1e-9); e <= B + 1e-9; e++) out.push(10 ** e); return out; }
      const bruto = (B - A) / 5, base = 10 ** Math.floor(Math.log10(bruto));
      let paso = base;
      for (const f of [1, 2, 2.5, 5, 10]) { if (bruto <= f * base * 1.0001) { paso = f * base; break; } }
      const out = [];
      for (let t = Math.ceil(A / paso - 1e-9) * paso; t <= B + paso * 1e-9; t += paso) out.push(+t.toPrecision(12));
      return out;
    };
    const xt = marcas('xtick', X0, X1, logX).filter((x) => Number.isFinite(CX(x)) && CX(x) >= -0.01 && CX(x) <= W + 0.01);
    const yt = marcas('ytick', Y0, Y1, logY).filter((y) => Number.isFinite(CY(y)) && CY(y) >= -0.01 && CY(y) <= H + 0.01);
    const etiquetasX = op.xticklabels ? dividirComas(op.xticklabels).map((x) => x.replace(/^\{([\s\S]*)\}$/, '$1')) : null;
    const etiquetasY = op.yticklabels ? dividirComas(op.yticklabels).map((x) => x.replace(/^\{([\s\S]*)\}$/, '$1')) : null;
    const txtX = (v, k) => (etiquetasX ? etiquetasX[k] ?? '' : `$${logX ? `10^{${Math.round(Math.log10(v))}}` : formato(v)}$`);
    const txtY = (v, k) => (etiquetasY ? etiquetasY[k] ?? '' : `$${logY ? `10^{${Math.round(Math.log10(v))}}` : formato(v)}$`);

    const tipoEjes = String(op['axis lines'] || op['axis x line'] || 'box').replace(/\*$/, '');
    const G = [];
    const rejilla = op.grid === true || op.grid === 'major' || op.grid === 'both' || op.xmajorgrids === true || op.ymajorgrids === true;
    if (rejilla) {
      for (const x of xt) G.push(`\\draw[gray!25, very thin] ${P(CX(x), 0)} -- ${P(CX(x), H)};`);
      for (const y of yt) G.push(`\\draw[gray!25, very thin] ${P(0, CY(y))} -- ${P(W, CY(y))};`);
    }
    ejecutar(G.join('\n'), { ...estBase }, prof + 1);

    // 3) curvas, recortadas al área del eje
    const clipId = ++contClip;
    elementos.push({ k: 'clip', id: clipId, segs: [['M', aplicar(estBase.matriz, { x: 0, y: 0 })], ['L', aplicar(estBase.matriz, { x: W, y: 0 })], ['L', aplicar(estBase.matriz, { x: W, y: H })], ['L', aplicar(estBase.matriz, { x: 0, y: H })], ['Z']], sinCaja: true });
    const CICLO = ['blue,mark=*', 'red,mark=square*', 'brown!60!black,mark=otimes*', 'black,mark=star', 'blue,mark=diamond*', 'red,densely dashed,mark=*', 'brown!60!black,densely dashed,mark=square*'];
    const estilosPlano = [];
    planos.forEach((pl) => {
      const estilo = [pl.ciclo != null ? CICLO[pl.ciclo % CICLO.length] : '', limpiar(pl.opc)].filter(Boolean).join(',');
      estilosPlano.push(estilo);
      const tramos = [[]];
      for (const p of pl.pts) {
        const X = CX(p.x), Y = CY(p.y);
        if (Number.isFinite(X) && Number.isFinite(Y) && Math.abs(Y) < 1e5 && Math.abs(X) < 1e5) tramos[tramos.length - 1].push({ X, Y });
        else if (tramos[tramos.length - 1].length) tramos.push([]);
      }
      const L = [];
      for (const t of tramos) {
        if (!t.length) continue;
        const lista = t.map((q) => P(q.X, q.Y)).join(' ');
        if (pl.cerrado) {
          const y0 = Math.max(0, Math.min(H, CY(logY ? 10 ** Y0 : 0)));
          L.push(`\\draw[${estilo}] plot coordinates {${lista}} -- ${P(t[t.length - 1].X, y0)} -- ${P(t[0].X, y0)} -- cycle;`);
        } else L.push(`\\draw[${estilo}] plot coordinates {${lista}};`);
      }
      ejecutar(L.join('\n'), { ...estBase, clips: [...(estBase.clips || []), clipId] }, prof + 1);
    });

    // 4) otras órdenes del cuerpo (\draw, \node…) en coordenadas de los datos
    if (extras.length) {
      const eD = { ...estBase };
      eD.mLienzo = mult(estBase.mLienzo || ID, [1, 0, 0, 1, -X0 / (X1 - X0) * W, -Y0 / (Y1 - Y0) * H]);
      eD.ex = { x: W / ((X1 - X0) * PT_CM), y: 0 }; eD.ey = { x: 0, y: H / ((Y1 - Y0) * PT_CM) };
      rehacerMatriz(eD);
      let txt = extras.join('\n');
      txt = txt.replace(/rel axis cs:\s*([^,()]+?)\s*,\s*([^()]+?)\s*\)/g, (_, a, b) => `${X0 + numero(a) * (X1 - X0)},${Y0 + numero(b) * (Y1 - Y0)})`);
      if (logX || logY) aviso('En ejes logarítmicos, \\draw y \\node dentro del eje pueden quedar desplazados');
      ejecutar(txt, eD, prof + 1);
    }

    // 5) ejes, marcas y rótulos
    const A = [];
    const ancho = (t) => medirTxt(htmlDeTexto(t), 9, {}).w;
    let margenY = 0;
    const flecha = '-{Stealth[length=4pt]}';
    if (tipoEjes === 'box') {
      A.push(`\\draw ${P(0, 0)} rectangle ${P(W, H)};`);
      xt.forEach((x, k) => { const X = CX(x); A.push(`\\draw ${P(X, 0)} -- ${P(X, 3)}; \\draw ${P(X, H)} -- ${P(X, H - 3)};`); A.push(`\\node[below, font=\\small] at ${P(X, 0)} {${txtX(x, k)}};`); });
      yt.forEach((y, k) => { const Y = CY(y); A.push(`\\draw ${P(0, Y)} -- ${P(3, Y)}; \\draw ${P(W, Y)} -- ${P(W - 3, Y)};`); A.push(`\\node[left, font=\\small] at ${P(0, Y)} {${txtY(y, k)}};`); margenY = Math.max(margenY, ancho(txtY(y, k))); });
    } else if (tipoEjes === 'left') {
      A.push(`\\draw[${flecha}] ${P(0, 0)} -- ${P(W + 8, 0)};`, `\\draw[${flecha}] ${P(0, 0)} -- ${P(0, H + 8)};`);
      xt.forEach((x, k) => { const X = CX(x); A.push(`\\draw ${P(X, 0)} -- ${P(X, 3)};`, `\\node[below, font=\\small] at ${P(X, 0)} {${txtX(x, k)}};`); });
      yt.forEach((y, k) => { const Y = CY(y); A.push(`\\draw ${P(0, Y)} -- ${P(3, Y)};`, `\\node[left, font=\\small] at ${P(0, Y)} {${txtY(y, k)}};`); margenY = Math.max(margenY, ancho(txtY(y, k))); });
    } else if (tipoEjes === 'middle' || tipoEjes === 'center') {
      const Yc = Math.max(0, Math.min(H, CY(logY ? 1 : 0))), Xc = Math.max(0, Math.min(W, CX(logX ? 1 : 0)));
      A.push(`\\draw[${flecha}] ${P(0, Yc)} -- ${P(W + 8, Yc)};`, `\\draw[${flecha}] ${P(Xc, 0)} -- ${P(Xc, H + 8)};`);
      xt.forEach((x, k) => { const X = CX(x); if (Math.abs(X - Xc) < 0.5 && yt.length) return; A.push(`\\draw ${P(X, Yc - 2)} -- ${P(X, Yc + 2)};`, `\\node[below, font=\\small] at ${P(X, Yc - 1)} {${txtX(x, k)}};`); });
      yt.forEach((y, k) => { const Y = CY(y); if (Math.abs(Y - Yc) < 0.5 && xt.length) return; A.push(`\\draw ${P(Xc - 2, Y)} -- ${P(Xc + 2, Y)};`, `\\node[left, font=\\small] at ${P(Xc - 1, Y)} {${txtY(y, k)}};`); });
      if (op.xlabel) A.push(`\\node[anchor=west] at ${P(W + 9, Yc)} {${op.xlabel}};`);
      if (op.ylabel) A.push(`\\node[anchor=south] at ${P(Xc, H + 9)} {${op.ylabel}};`);
    }
    if (tipoEjes !== 'middle' && tipoEjes !== 'center') {
      if (op.xlabel) A.push(`\\node[below] at ${P(W / 2, xt.length && tipoEjes !== 'none' ? -14 : -2)} {${op.xlabel}};`);
      if (op.ylabel) A.push(`\\node[rotate=90, anchor=south] at ${P(-(margenY + (yt.length && tipoEjes !== 'none' ? 7 : 2)), H / 2)} {${op.ylabel}};`);
    }
    if (op.title) A.push(`\\node[above] at ${P(W / 2, H + (tipoEjes === 'middle' || tipoEjes === 'center' ? 12 : 2))} {${op.title}};`);

    // leyenda
    const entradas = planos.map((_, k) => (leyendaLista ? leyendaLista[k] : leyendas[k])).map((t, k) => ({ t, k })).filter((e) => e.t != null && e.t !== '');
    if (entradas.length) {
      const fila = 12, anchoT = Math.max(...entradas.map((e) => ancho(e.t))), bw = anchoT + 32, bh = entradas.length * fila + 6;
      const pos = String(op['legend pos'] || 'north east');
      const x0 = /west/.test(pos) ? 4 : /outer/.test(pos) ? W + 10 : W - bw - 4;
      const yTop = /south/.test(pos) ? bh + 4 : H - 4;
      A.push(`\\draw[fill=white] ${P(x0, yTop - bh)} rectangle ${P(x0 + bw, yTop)};`);
      entradas.forEach((e, n) => {
        const yy = yTop - 3 - fila / 2 - n * fila, est = estilosPlano[e.k];
        if (!/only marks/.test(est)) A.push(`\\draw[${est}, mark=none] ${P(x0 + 4, yy)} -- ${P(x0 + 22, yy)};`);
        if (/mark\s*=\s*(?!none)/.test(est) || /only marks/.test(est)) A.push(`\\draw[${est}, only marks] plot coordinates {${P(x0 + 13, yy)}};`);
        A.push(`\\node[anchor=west, font=\\small] at ${P(x0 + 25, yy)} {${e.t}};`);
      });
    }
    ejecutar(A.join('\n'), { ...estBase }, prof + 1);
  }

  // ── ejecución ──
  // \tdplotsetmaincoords suele ir antes del tikzpicture: el estilo debe existir al leer sus opciones
  const mTd = /\\tdplotsetmaincoords\s*\{([^{}]*)\}\s*\{([^{}]*)\}/.exec(src);
  if (mTd) { try { definirTdplot(numero(mTd[1]), numero(mTd[2])); } catch { /* se avisa al ejecutarlo */ } }
  const base = aplicarOpciones(nuevoEstilo(), opc, 'picture');
  ctxCoord = ctxDe(base);
  try { ejecutar(quitarComentarios(src), base); } catch (e) { aviso(e.message || String(e)); }

  // flechas y caja
  let caja = null;
  const ampliar = (x, y, m = 0) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!caja) caja = { x0: x - m, y0: y - m, x1: x + m, y1: y + m };
    else { caja.x0 = Math.min(caja.x0, x - m); caja.y0 = Math.min(caja.y0, y - m); caja.x1 = Math.max(caja.x1, x + m); caja.y1 = Math.max(caja.y1, y + m); }
  };
  // cajas de los recortes (\clip): lo recortado no amplía el dibujo
  const cajaClip = new Map();
  for (const el of elementos) {
    if (el.k !== 'clip') continue;
    const pts = el.segs.flatMap((sg) => sg.slice(1)).filter(Boolean);
    if (!pts.length) continue;
    cajaClip.set(el.id, { x0: Math.min(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), x1: Math.max(...pts.map((p) => p.x)), y1: Math.max(...pts.map((p) => p.y)) });
  }
  for (const el of elementos) {
    if (el.k === 'clip') {
      if (!el.sinCaja) for (const sg of el.segs) for (const p of sg.slice(1)) if (p) ampliar(p.x, p.y);
      continue;
    }
    let c = null;
    const meter = (x, y, m = 0) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (!c) c = { x0: x - m, y0: y - m, x1: x + m, y1: y + m };
      else { c.x0 = Math.min(c.x0, x - m); c.y0 = Math.min(c.y0, y - m); c.x1 = Math.max(c.x1, x + m); c.y1 = Math.max(c.y1, y + m); }
    };
    if (el.k === 'nodo') {
      const g = (el.giro || 0) * RAD, cs = Math.cos(g), sn = Math.sin(g);
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = dx * el.w / 2, y = dy * el.h / 2;
        meter(el.x + x * cs - y * sn, el.y + x * sn + y * cs);
      }
    } else {
      const m = (el.est.lw || 0.4) / 2 + (el.est.doble ? (el.est.dobleDist || 0.6) / 2 + (el.est.lw || 0.4) / 2 : 0);
      if (!el.est.sinTrazo) for (const sg of el.segs) for (const p of sg.slice(1)) if (p) meter(p.x, p.y, m);
      if (el.flechas && el.est.dibujar) el.puntas = puntas(el);
      for (const pu of el.puntas || []) for (const p of pu.pts) meter(p.x, p.y, pu.r || m);
    }
    if (!c) continue;
    for (const id of el.est.clips || []) {
      const k = cajaClip.get(id); if (!k) continue;
      c = { x0: Math.max(c.x0, k.x0), y0: Math.max(c.y0, k.y0), x1: Math.min(c.x1, k.x1), y1: Math.min(c.y1, k.y1) };
    }
    if (c.x1 < c.x0 || c.y1 < c.y0) continue;
    ampliar(c.x0, c.y0); ampliar(c.x1, c.y1);
  }
  return { elementos, caja, avisos: [...avisos] };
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
function redondeado(segs, x0, y0, x1, y1, r) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  const k = 0.5522847498 * r;
  segs.push(['M', { x: x0 + r, y: y0 }], ['L', { x: x1 - r, y: y0 }], ['C', { x: x1 - r + k, y: y0 }, { x: x1, y: y0 + r - k }, { x: x1, y: y0 + r }],
    ['L', { x: x1, y: y1 - r }], ['C', { x: x1, y: y1 - r + k }, { x: x1 - r + k, y: y1 }, { x: x1 - r, y: y1 }],
    ['L', { x: x0 + r, y: y1 }], ['C', { x: x0 + r - k, y: y1 }, { x: x0, y: y1 - r + k }, { x: x0, y: y1 - r }],
    ['L', { x: x0, y: y0 + r }], ['C', { x: x0, y: y0 + r - k }, { x: x0 + r - k, y: y0 }, { x: x0 + r, y: y0 }], ['Z']);
}
/** Curva suave (Catmull-Rom) por los puntos, para «plot[smooth]». */
function suave(segs, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    segs.push(['C', { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }, p2]);
  }
}

/** Puntas de flecha al principio y al final de un camino abierto. */
function puntas(el) {
  const out = [];
  const segs = el.segs;
  if (!segs.length || segs[segs.length - 1][0] === 'Z') return out;
  const e = el.est;
  const hacer = (spec, p, dir) => {
    if (!spec) return;
    const sp = typeof spec === 'string' ? { t: spec } : spec;
    const tipo = sp.t;
    const n = Math.hypot(dir.x, dir.y);
    if (!n) return;
    const ux = dir.x / n, uy = dir.y / n, px = -uy, py = ux;
    const esc = sp.esc || 1;
    const L = (sp.largo || (2.6 + 2.6 * e.lw) * (tipo === 'triangulo' || tipo === 'kite' ? 1.15 : 1)) * esc;
    const W = sp.ancho ? sp.ancho * esc / 2 : L * (tipo === 'to' ? 0.75 : tipo === 'triangulo' ? 0.5 : tipo === 'kite' ? 0.45 : 0.62);
    const P = (a, b) => ({ x: p.x - ux * a + px * b, y: p.y - uy * a + py * b });
    const ab = !!sp.abierta;
    if (tipo === 'barra') out.push({ tipo: 'linea', pts: [P(0, W), P(0, -W)] });
    else if (tipo === 'circulo') out.push({ tipo: 'circulo', pts: [P(L / 3, 0)], r: L / 3, abierta: ab });
    else if (tipo === 'cuadrado') out.push({ tipo: 'relleno', pts: [P(0, W * 0.8), P(0, -W * 0.8), P(L * 0.8, -W * 0.8), P(L * 0.8, W * 0.8)], abierta: ab });
    else if (tipo === 'to') out.push({ tipo: 'linea', pts: [P(L * 0.8, W), P(0, 0), P(L * 0.8, -W)] });
    else if (tipo === 'triangulo') out.push({ tipo: 'relleno', pts: [P(L, W), P(0, 0), P(L, -W)], abierta: ab });
    else if (tipo === 'kite') out.push({ tipo: 'relleno', pts: [P(L * 0.75, W), P(0, 0), P(L * 0.75, -W), P(L, 0)], abierta: ab });
    else out.push({ tipo: 'relleno', pts: tipo === 'latex' ? [P(L, W), P(0, 0), P(L, -W)] : [P(L, W), P(0, 0), P(L, -W), P(L * 0.7, 0)], abierta: ab });
  };
  // final
  const ult = segs[segs.length - 1];
  const finP = ult[ult.length - 1];
  const antes = ult[0] === 'C' ? (dist(ult[2], finP) > 1e-6 ? ult[2] : ult[1]) : (segs[segs.length - 2] ? segs[segs.length - 2][segs[segs.length - 2].length - 1] : null);
  if (antes) hacer(e.flechaF, finP, { x: finP.x - antes.x, y: finP.y - antes.y });
  // principio
  const k = segs.findIndex((s) => s[0] !== 'M');
  if (k > 0) {
    const p0 = segs[k - 1][1], s1 = segs[k];
    const sig = s1[0] === 'C' ? (dist(s1[1], p0) > 1e-6 ? s1[1] : s1[2]) : s1[1];
    hacer(e.flechaI, p0, { x: p0.x - sig.x, y: p0.y - sig.y });
  }
  return out;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ── SVG ────────────────────────────────────────────────────────────────

const n2 = (v) => +v.toFixed(2);
const pathD = (segs) => segs.map((s) => {
  if (s[0] === 'Z') return 'Z';
  return s[0] + ' ' + s.slice(1).map((p) => `${n2(p.x)} ${n2(-p.y)}`).join(' ');
}).join(' ');
const col = (c) => (Array.isArray(c) ? hex(c) : '#000');

/**
 * Resultado de interpretarTikz → texto SVG.
 * @param {object} res
 * @param {object} op  { ancho: % del ancho disponible (0 = tamaño natural), vista: {x0,y0,x1,y1} fija (para la herramienta de dibujo) }
 */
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
    case 'north east lines': return lineas(2.4, 45, 0.4);
    case 'north west lines': return lineas(2.4, -45, 0.4);
    case 'grid': return lineas(3, 0, 0.4, true);
    case 'crosshatch': return lineas(2.4, 45, 0.4, true);
    case 'dots': case 'fivepointed stars': case 'sixpointed stars': return puntos(3, 0, 0.5);
    case 'crosshatch dots': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="3" height="3"><circle cx="0.75" cy="0.75" r="0.5" fill="${C}"/><circle cx="2.25" cy="2.25" r="0.5" fill="${C}"/></pattern>`;
    case 'checkerboard': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="3" height="3" fill="${C}"/><rect x="3" y="3" width="3" height="3" fill="${C}"/></pattern>`;
    case 'bricks': return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="12" height="6"><path d="M 0 0 H 12 M 0 3 H 12 M 0 0 V 3 M 6 3 V 6" stroke="${C}" stroke-width="0.4" fill="none"/></pattern>`;
    default: return lineas(2.4, 45, 0.4);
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
  for (const el of res.elementos) if (el.k === 'clip') { const id = pref + 'c' + el.id; idClip.set(el.id, id); defs.push(`<clipPath id="${id}"><path d="${pathD(el.segs)}"/></clipPath>`); }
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
  let o = '';
  for (const el of res.elementos) {
    if (el.k === 'camino') {
      const e = el.est;
      let t = '';
      const d = pathD(el.segs);
      const lw = e.doble ? 2 * e.lw + (e.dobleDist || 0.6) : e.lw;
      const stroke = e.dibujar ? `stroke="${col(e.dibujar)}" stroke-width="${n2(lw)}"${e.opacDib < 1 ? ` stroke-opacity="${e.opacDib}"` : ''}` : 'stroke="none"';
      const dash = e.dash && e.dibujar ? ` stroke-dasharray="${e.dash.map((x) => n2(x || 0.01)).join(' ')}"${e.dash.includes(0) && !e.cap ? ' stroke-linecap="round"' : ''}` : '';
      const extra = `${e.cap ? ` stroke-linecap="${e.cap}"` : ''} stroke-linejoin="${e.join || 'round'}"${e.reglaPar ? ' fill-rule="evenodd"' : ''}`;
      if (!e.sinTrazo) {
        const pat = patronDe(e);
        if (pat) {
          if (e.rellenar) t += `<path d="${d}" ${rellenoDe(e)} stroke="none"${extra}/>`;
          t += `<path d="${d}" ${pat} stroke="none"${extra}/>`;
          if (e.dibujar) t += `<path d="${d}" fill="none" ${stroke}${dash}${extra}/>`;
        } else t += `<path d="${d}" ${rellenoDe(e)} ${stroke}${dash}${extra}/>`;
        if (e.doble && e.dibujar) t += `<path d="${d}" fill="none" stroke="${col(e.doble)}" stroke-width="${n2(e.dobleDist || 0.6)}"${extra}/>`;
      }
      for (const p of el.puntas || []) {
        const color = col(e.dibujar);
        if (p.tipo === 'relleno') t += `<path d="M ${p.pts.map((q) => `${n2(q.x)} ${n2(-q.y)}`).join(' L ')} Z" fill="${p.abierta ? 'none' : color}" stroke="${color}" stroke-width="${n2(p.abierta ? e.lw : e.lw / 2)}" stroke-linejoin="round"/>`;
        else if (p.tipo === 'circulo') t += `<circle cx="${n2(p.pts[0].x)}" cy="${n2(-p.pts[0].y)}" r="${n2(p.r)}" fill="${p.abierta ? 'none' : color}"${p.abierta ? ` stroke="${color}" stroke-width="${n2(e.lw)}"` : ''}/>`;
        else t += `<path d="M ${p.pts.map((q) => `${n2(q.x)} ${n2(-q.y)}`).join(' L ')}" fill="none" stroke="${color}" stroke-width="${n2(e.lw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      o += envolver(e, t);
    } else if (el.k === 'nodo') {
      const e = el.est;
      const cx = el.x, cy = -el.y;
      let t = '';
      if (e.dibujar || e.rellenar || e.patron) {
        const attrs = `${rellenoDe(e)} ${e.dibujar ? `stroke="${col(e.dibujar)}" stroke-width="${n2(e.lw)}"${e.opacDib < 1 ? ` stroke-opacity="${e.opacDib}"` : ''}` : 'stroke="none"'}${e.dash && e.dibujar ? ` stroke-dasharray="${e.dash.map((x) => n2(x || 0.01)).join(' ')}"` : ''}`;
        let forma;
        if (el.poly) forma = (a) => `<path d="M ${el.poly.map((q) => `${n2(cx + q.x)} ${n2(cy - q.y)}`).join(' L ')} Z" ${a} stroke-linejoin="round"/>`;
        else if (el.forma === 'circle') forma = (a) => `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(el.w / 2)}" ${a}/>`;
        else if (el.forma === 'ellipse') forma = (a) => `<ellipse cx="${n2(cx)}" cy="${n2(cy)}" rx="${n2(el.w / 2)}" ry="${n2(el.h / 2)}" ${a}/>`;
        else if (el.forma === 'diamond') forma = (a) => `<path d="M ${n2(cx)} ${n2(cy - el.h / 2)} L ${n2(cx + el.w / 2)} ${n2(cy)} L ${n2(cx)} ${n2(cy + el.h / 2)} L ${n2(cx - el.w / 2)} ${n2(cy)} Z" ${a}/>`;
        else forma = (a) => `<rect x="${n2(cx - el.w / 2)}" y="${n2(cy - el.h / 2)}" width="${n2(el.w)}" height="${n2(el.h)}"${e.redondeo ? ` rx="${n2(e.redondeo)}"` : ''} ${a}/>`;
        t += forma(attrs);
        const pat = patronDe(e);
        if (pat) t += forma(`${pat} stroke="none"`);
        if (e.doble && e.dibujar) t += forma(`fill="none" stroke="${col(e.doble)}" stroke-width="${n2(e.dobleDist || 0.6)}"`);
      }
      if (el.html) {
        const tw = Math.max(el.w, 4) + 40, th = Math.max(el.h, e.fuente * 1.3) + 4;
        const fam = e.mono ? "'LMmono',monospace" : e.sans ? 'system-ui,sans-serif' : "'LM','Latin Modern Roman',serif";
        const est = `width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:${/left/.test(e.alinear) ? 'left' : /right/.test(e.alinear) ? 'right' : 'center'};font:${e.cursiva ? 'italic ' : ''}${e.negrita ? 700 : 400} ${n2(e.fuente)}px/1.2 ${fam};color:${col(e.texto)};${e.opacTxt < 1 ? `opacity:${e.opacTxt};` : ''}${e.anchoTexto ? '' : 'white-space:nowrap;'}`;
        t += `<foreignObject x="${n2(cx - tw / 2)}" y="${n2(cy - th / 2)}" width="${n2(tw)}" height="${n2(th)}"><div xmlns="http://www.w3.org/1999/xhtml" style="${est}"><div${e.anchoTexto ? ` style="width:${n2(e.anchoTexto)}px"` : ''}>${el.html}</div></div></foreignObject>`;
      }
      if (el.giro) t = `<g transform="rotate(${n2(-el.giro)} ${n2(cx)} ${n2(cy)})">${t}</g>`;
      o += envolver(e, t);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${clase}" viewBox="${n2(x0)} ${n2(y0)} ${n2(w)} ${n2(h)}" ${tam} style="max-width:100%;height:auto;overflow:visible">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${o}</svg>`;
}

/** Atajo: código → { svg, avisos, caja }. */
export function tikzSvg(src, { opc = '', medir = null, ancho = 0 } = {}) {
  const r = interpretarTikz(src, { opc, medir });
  return { svg: tikzASvg(r, { ancho }), avisos: r.avisos, caja: r.caja, res: r };
}

// Detección de librerías: vive en tikz-libs.js (sin dependencias) para que latex-gen.js pueda usarla.
export { libreriasNecesarias } from './tikz-libs.js?v=2026.11.07-p';
