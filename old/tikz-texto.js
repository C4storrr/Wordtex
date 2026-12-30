// Composición del texto de los nodos TikZ como SVG puro (sin foreignObject ni DOM).
//
// Las medidas salen de una tabla de Latin Modern (tikz-metricas.js), así que cada nodo tiene la misma caja que en
// LaTeX: ancho, altura sobre la línea base y profundidad. Las fórmulas las dibuja una función `mate(tex, display)`
// que devuelve { w, alto, prof, svg } en em (en la página, MathJax con salida SVG: ver js/mate-svg.js). Sin ella se
// usa una composición sencilla propia (griegas, subíndices, fracciones en línea), suficiente para no perder el dibujo.

import { METRICAS } from './tikz-metricas.js';

export const TAMANOS = { tiny: 5, scriptsize: 7, footnotesize: 8, small: 9, normalsize: 10, large: 12, Large: 14.4, LARGE: 17.28, huge: 20.74, Huge: 24.88 };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n2 = (v) => +v.toFixed(2);

const claveFuente = (e) => (e.mono ? 'm' : e.sans ? 's' : (e.negrita ? 'b' : '') + (e.cursiva ? 'i' : '') || 'r');
/** Caja de una cadena en em: [ancho, alto, profundidad]. */
function medirCadena(s, e) {
  const t = METRICAS[claveFuente(e)] || METRICAS.r;
  let w = 0, h = 0, d = 0;
  for (const c of s) {
    const m = t.get(c) || METRICAS.r.get(c) || [/[\u0300-\u036f\u20d7]/.test(c) ? 0 : 0.6, 0.7, 0];
    w += m[0]; if (m[1] > h) h = m[1]; if (m[2] > d) d = m[2];
  }
  return [w, h, d];
}

function grupo(s, i) {
  if (s[i] !== '{') return null;
  let d = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) return { txt: s.slice(i + 1, j), fin: j + 1 };
  }
  return null;
}
/** Argumento de una orden: {…} o el siguiente carácter/orden. */
function argumento(s, i) {
  while (s[i] === ' ' || s[i] === '\n') i++;
  const g = grupo(s, i); if (g) return g;
  if (i >= s.length) return { txt: '', fin: i };
  const m = /^\\(?:[a-zA-Z]+|.)/.exec(s.slice(i));
  return m ? { txt: m[0], fin: i + m[0].length } : { txt: s[i], fin: i + 1 };
}
function opcional(s, i) {
  if (s[i] !== '[') return null;
  const f = s.indexOf(']', i);
  return f < 0 ? null : { txt: s.slice(i + 1, f), fin: f + 1 };
}

const ACENTOS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030c', r: '\u030a', u: '\u0306', H: '\u030b' };
const SIMBOLOS = {
  '%': '%', $: '$', '&': '&', '#': '#', _: '_', '{': '{', '}': '}', ' ': ' ', textbackslash: '\\', textdegree: '°', degree: '°', ldots: '…', dots: '…', textellipsis: '…',
  textbullet: '•', textminus: '−', textendash: '–', textemdash: '—', texteuro: '€', euro: '€', pounds: '£', S: '§', P: '¶', copyright: '©', textregistered: '®',
  textonehalf: '½', textohm: 'Ω', textmu: 'µ', textpm: '±', texttimes: '×', textasciitilde: '~', textasciicircum: '^', textless: '<', textgreater: '>', textbar: '|',
  textquestiondown: '¿', textexclamdown: '¡', guillemotleft: '«', guillemotright: '»', i: 'ı', j: 'ȷ', ss: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', o: 'ø', O: 'Ø', aa: 'å', AA: 'Å', l: 'ł', L: 'Ł',
  textdiameter: 'ø', diameter: 'ø', slash: '/', textquotesingle: "'", textasteriskcentered: '*', textperiodcentered: '·', textrightarrow: '→', textleftarrow: '←', textuparrow: '↑', textdownarrow: '↓',
};
const ESPACIOS = { ',': 0.1667, ':': 0.2222, '>': 0.2222, ';': 0.2778, '!': -0.1667, quad: 1, qquad: 2, enspace: 0.5, thinspace: 0.1667, hfill: 0.5 };
const IGNORADAS = new Set(['centering', 'raggedright', 'raggedleft', 'noindent', 'strut', 'protect', 'relax', 'displaystyle', 'textstyle', 'selectfont', 'par', 'null', 'hline', 'toprule', 'midrule', 'bottomrule', 'boldmath', 'unboldmath', 'nonumber', 'leavevmode', 'scshape', 'mdseries', 'phantom', 'smallskip', 'medskip', 'bigskip']);

// ── siunitx ────────────────────────────────────────────────────────────
const UNIDADES = { metre: 'm', meter: 'm', gram: 'g', kilogram: 'kg', second: 's', ampere: 'A', kelvin: 'K', mole: 'mol', candela: 'cd', newton: 'N', pascal: 'Pa', joule: 'J', watt: 'W', volt: 'V', ohm: '\\Omega', hertz: 'Hz', coulomb: 'C', farad: 'F', henry: 'H', tesla: 'T', weber: 'Wb', litre: 'L', liter: 'L', hour: 'h', minute: 'min', day: 'd', degree: '{}^{\\circ}', celsius: '{}^{\\circ}\\mathrm{C}', degreeCelsius: '{}^{\\circ}\\mathrm{C}', radian: 'rad', percent: '\\%', bar: 'bar', tonne: 't', hectare: 'ha', electronvolt: 'eV', angstrom: '\\text{Å}', revolution: 'rev',
  N: 'N', kN: 'kN', MN: 'MN', Pa: 'Pa', kPa: 'kPa', MPa: 'MPa', GPa: 'GPa', m: 'm', cm: 'cm', mm: 'mm', km: 'km', kg: 'kg', g: 'g', s: 's', ms: 'ms', J: 'J', kJ: 'kJ', W: 'W', kW: 'kW', V: 'V', A: 'A', mA: 'mA', Hz: 'Hz', kHz: 'kHz', K: 'K', h: 'h' };
const PREFIJOS = { giga: 'G', mega: 'M', kilo: 'k', hecto: 'h', deca: 'da', deci: 'd', centi: 'c', milli: 'm', micro: '\\mu ', nano: 'n', pico: 'p' };
function unidadTex(u) {
  if (!/\\/.test(u)) { // «kN/m^2», «kN.m»
    return u.trim().split(/([./·*])/).map((p) => (p === '.' || p === '·' || p === '*' ? '{\\cdot}' : p === '/' ? '/' : p.replace(/^([^\^_]+)/, (x) => `\\mathrm{${x}}`))).join('');
  }
  let out = '', pref = '', por = false, pot = '';
  for (const m of u.matchAll(/\\([a-zA-Z]+)(?:\{([^}]*)\})?/g)) {
    const c = m[1];
    if (c === 'per') { por = true; continue; }
    if (c === 'square') { pot = '2'; continue; } if (c === 'cubic') { pot = '3'; continue; }
    if (c === 'squared') { out += '^{2}'; continue; } if (c === 'cubed') { out += '^{3}'; continue; }
    if (c === 'tothe') { out += `^{${m[2] || ''}}`; continue; }
    if (PREFIJOS[c]) { pref = PREFIJOS[c]; continue; }
    const un = UNIDADES[c] || c;
    out += (out ? (por ? '/' : '{\\cdot}') : por ? '1/' : '') + (/\\|\{/.test(un) ? pref + un : `\\mathrm{${pref}${un}}`) + (pot ? `^{${pot}}` : '');
    pref = ''; por = false; pot = '';
  }
  return out;
}
const numeroTex = (n) => String(n).trim().replace(/\+-|\\pm/g, '\\pm ').replace(/^([^e]*)e([-+]?\d+)$/i, (m, a, b) => `${a ? a + '\\times ' : ''}10^{${+b}}`).replace(/(\d),(\d)/g, '$1{,}$2');

/** Sustituye órdenes de siunitx dentro de una fórmula. */
export function normalizarMate(tex) {
  if (!/\\(SI|si|num|qty|unit|ang|SIrange|qtyrange)\b/.test(tex)) return tex;
  let out = '', i = 0;
  while (i < tex.length) {
    const m = /^\\(SI|si|num|qty|unit|ang)(?![a-zA-Z])/.exec(tex.slice(i));
    if (!m) { out += tex[i++]; continue; }
    i += m[0].length;
    const o = opcional(tex, i); if (o) i = o.fin;
    const a = argumento(tex, i); i = a.fin;
    if (m[1] === 'num') out += numeroTex(a.txt);
    else if (m[1] === 'ang') out += `${numeroTex(a.txt)}^{\\circ}`;
    else if (m[1] === 'si' || m[1] === 'unit') out += unidadTex(a.txt);
    else { const b = argumento(tex, i); i = b.fin; out += `${numeroTex(a.txt)}${/^\\(degree|percent)$/.test(b.txt.trim()) ? '' : '\\,'}${unidadTex(b.txt)}`; }
  }
  return out;
}

// ── LaTeX de un nodo → piezas ──────────────────────────────────────────

const DELIM = /^\\begin\{(equation\*?|align\*?|aligned|gather\*?|displaymath|math|cases|[pbvB]?matrix)\}/;
const MATE_SUELTA = /^(alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega|vec|hat|bar|dot|ddot|frac|dfrac|tfrac|sqrt|infty|times|cdot|circ|pm|leq|geq|le|ge|neq|approx|rightarrow|to|leftarrow|Rightarrow|partial|nabla|sum|int|mathrm|mathbf|overline|angle|perp|parallel)$/;

function analizar(tex, est0) {
  const piezas = [];
  const txt = (s, e) => {
    if (!s) return;
    const u = piezas[piezas.length - 1];
    if (u && u.t === 'txt' && u.e === e) u.s += s; else piezas.push({ t: 'txt', s, e });
  };
  function leer(s, e0) {
    let e = e0, i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '$') {
        const doble = s[i + 1] === '$'; const ini = i + (doble ? 2 : 1);
        let f = ini; while (f < s.length && s[f] !== '$') { if (s[f] === '\\') f++; f++; }
        piezas.push({ t: 'mate', tex: s.slice(ini, f), display: doble, e }); i = f + (doble ? 2 : 1); continue;
      }
      if (c === '{') { const g = grupo(s, i); if (!g) { i++; continue; } leer(g.txt, { ...e }); i = g.fin; continue; }
      if (c === '}') { i++; continue; }
      if (c === '~') { txt('\u00a0', e); i++; continue; }
      if (/\s/.test(c)) { while (i < s.length && /\s/.test(s[i])) i++; txt(' ', e); continue; }
      if (c === '-' && s[i + 1] === '-') { const l = s[i + 2] === '-' ? 3 : 2; txt(l === 3 ? '—' : '–', e); i += l; continue; }
      if (c === '`') { const l = s[i + 1] === '`' ? 2 : 1; txt(l === 2 ? '“' : '‘', e); i += l; continue; }
      if (c === "'") { const l = s[i + 1] === "'" ? 2 : 1; txt(l === 2 ? '”' : '’', e); i += l; continue; }
      if (c === '&') { piezas.push({ t: 'esp', w: 1, e }); i++; continue; }
      if (c !== '\\') { const ch = String.fromCodePoint(s.codePointAt(i)); txt(ch, e); i += ch.length; continue; }
      // órdenes
      const r = s.slice(i);
      if (r.startsWith('\\\\')) { i += 2; const o = opcional(s, i); if (o) i = o.fin; piezas.push({ t: 'br', e }); while (/\s/.test(s[i] || '')) i++; continue; }
      if (r.startsWith('\\(') || r.startsWith('\\[')) {
        const f = s.indexOf(r[1] === '(' ? '\\)' : '\\]', i + 2), fin = f < 0 ? s.length : f;
        piezas.push({ t: 'mate', tex: s.slice(i + 2, fin), display: r[1] === '[', e }); i = fin + 2; continue;
      }
      const mb = DELIM.exec(r);
      if (mb) { const f = s.indexOf(`\\end{${mb[1]}}`, i), fin = f < 0 ? s.length : f + mb[1].length + 6; const amb = /cases|matrix|aligned/.test(mb[1]); piezas.push({ t: 'mate', tex: amb ? s.slice(i, fin) : `\\begin{aligned}${s.slice(i + mb[0].length, f < 0 ? s.length : f)}\\end{aligned}`, display: true, e }); i = fin; continue; }
      const mt = /^\\(?:begin|end)\{([a-zA-Z*]+)\}/.exec(r);
      if (mt) { i += mt[0].length; if (r.startsWith('\\begin') && /^(tabular|array|minipage)/.test(mt[1])) { const o = opcional(s, i); if (o) i = o.fin; const g = grupo(s, i); if (g) i = g.fin; } continue; }
      const m = /^\\([a-zA-Z]+)\*?\s*/.exec(r) || /^\\([\s\S])/.exec(r);
      if (!m) { i++; continue; }
      const k = m[1]; i += m[0].length;
      const letra = /^[a-zA-Z]/.test(k);
      if (letra && k in TAMANOS) { e = { ...e, tam: TAMANOS[k] * (e.base || 10) / 10 }; continue; }
      if (k === 'bfseries' || k === 'bf') { e = { ...e, negrita: true }; continue; }
      if (k === 'itshape' || k === 'it' || k === 'em' || k === 'slshape') { e = { ...e, cursiva: true }; continue; }
      if (k === 'sffamily' || k === 'sf') { e = { ...e, sans: true, mono: false }; continue; }
      if (k === 'ttfamily' || k === 'tt') { e = { ...e, mono: true, sans: false }; continue; }
      if (k === 'rmfamily' || k === 'normalfont' || k === 'upshape' || k === 'rm') { e = { ...e, cursiva: false, mono: false, sans: false, ...(k === 'normalfont' ? { negrita: false } : {}) }; continue; }
      if (k === 'color') { const o = opcional(s, i); if (o) i = o.fin; const a = argumento(s, i); i = a.fin; e = { ...e, color: a.txt }; continue; }
      if (k === 'textcolor') { const o = opcional(s, i); if (o) i = o.fin; const a = argumento(s, i), b = argumento(s, a.fin); i = b.fin; leer(b.txt, { ...e, color: a.txt }); continue; }
      const ESTILO = { textbf: { negrita: true }, textit: { cursiva: true }, emph: { cursiva: !e.cursiva }, textsl: { cursiva: true }, textsf: { sans: true, mono: false }, texttt: { mono: true, sans: false }, textrm: { cursiva: false, sans: false, mono: false }, textup: { cursiva: false }, textnormal: { negrita: false, cursiva: false, sans: false, mono: false }, text: {}, mbox: {}, hbox: {}, textmd: { negrita: false }, textsc: {}, underline: { sub: true }, fbox: {}, ensuremath: null, shortstack: {}, textsuperscript: { sube: 1 }, textsubscript: { sube: -1 } };
      if (k in ESTILO) {
        const o = opcional(s, i); if (o) i = o.fin;
        const a = argumento(s, i); i = a.fin;
        if (k === 'ensuremath') piezas.push({ t: 'mate', tex: a.txt, display: false, e });
        else { const ex = ESTILO[k]; leer(a.txt, { ...e, ...ex, ...(ex.sube ? { tam: (e.tam || e.base) * 0.7 } : {}) }); }
        continue;
      }
      if (k === 'parbox' || k === 'makebox' || k === 'raisebox' || k === 'resizebox' || k === 'scalebox') { let a = argumento(s, i); const n = k === 'resizebox' ? 2 : 1; for (let q = 0; q < n; q++) { i = a.fin; const o = opcional(s, i); if (o) i = o.fin; a = argumento(s, i); } i = a.fin; leer(a.txt, { ...e }); continue; }
      if (/^(SI|si|num|qty|unit|ang)$/.test(k)) {
        i -= m[0].length; let j = i + m[0].length; const o = opcional(s, j); if (o) j = o.fin;
        const a = argumento(s, j); j = a.fin; if (k === 'SI' || k === 'qty') j = argumento(s, j).fin;
        piezas.push({ t: 'mate', tex: normalizarMate(s.slice(i, j)), display: false, e }); i = j; continue;
      }
      if (k === 'vspace' || k === 'hspace' || k === 'rule' || k === 'label' || k === 'vskip') { const a = argumento(s, i); i = a.fin; if (k === 'rule') i = argumento(s, i).fin; if (k === 'hspace') piezas.push({ t: 'esp', w: 0.5, e }); continue; }
      if (k in ESPACIOS) { piezas.push({ t: 'esp', w: ESPACIOS[k], e }); continue; }
      if (ACENTOS[k] && (!letra || /^[cvruH]$/.test(k))) { const a = argumento(s, i); i = a.fin; const b = a.txt.replace(/^\\([ij])$/, '$1'); txt((b[0] || '') .concat(ACENTOS[k]).normalize('NFC') + b.slice(1), e); continue; }
      if (k in SIMBOLOS) { txt(SIMBOLOS[k], e); continue; }
      if (MATE_SUELTA.test(k)) { // orden matemática fuera de $…$: se compone igualmente
        let j = i; while (s[j] === '{' || s[j] === '_' || s[j] === '^') { const a = argumento(s, s[j] === '{' ? j : j + 1); j = a.fin; }
        piezas.push({ t: 'mate', tex: '\\' + k + ' ' + s.slice(i, j), display: false, e }); i = j; continue;
      }
      if (IGNORADAS.has(k)) continue;
      // orden desconocida: se omite y su texto sigue
    }
  }
  leer(tex, est0);
  return piezas;
}

// ── Fórmulas sin MathJax ───────────────────────────────────────────────

const GRIEGAS = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', varrho: 'ϱ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω' };
const OPERADORES = { times: '×', cdot: '·', pm: '±', mp: '∓', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', equiv: '≡', sim: '∼', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', infty: '∞', partial: '∂', nabla: '∇', sum: '∑', int: '∫', circ: '∘', perp: '⊥', parallel: '∥', angle: '∠', degree: '°', prime: '′', ldots: '…', cdots: '⋯', dots: '…', in: '∈', cup: '∪', cap: '∩', div: '÷', propto: '∝', ell: 'ℓ', forall: '∀', exists: '∃', lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', vert: '|', mid: '|', Vert: '‖' };
const DIACRITICOS = { hat: '\u0302', bar: '\u0304', dot: '\u0307', ddot: '\u0308', tilde: '\u0303', overline: '\u0305', widehat: '\u0302', widetilde: '\u0303' };

/** Composición mínima de una fórmula: { w, alto, prof, trozos } en em. */
function mateSimple(tex) {
  const trozos = []; let x = 0, alto = 0, prof = 0;
  const poner = (s, cursiva, esc0, y, negrita = false) => {
    const [w, h, d] = medirCadena(s, { cursiva, negrita });
    trozos.push({ x, y, s, cursiva, negrita, esc: esc0 });
    x += w * esc0; alto = Math.max(alto, y + h * esc0); prof = Math.max(prof, d * esc0 - y);
  };
  const rec = (s, esc0, y, modo) => {
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { if (modo === 'texto') poner(' ', false, esc0, y); i++; continue; }
      if (c === '{') { const g = grupo(s, i); if (!g) { i++; continue; } rec(g.txt, esc0, y, modo); i = g.fin; continue; }
      if (c === '^' || c === '_') { const a = argumento(s, i + 1), x0 = x; rec(a.txt, esc0 * 0.7, y + (c === '^' ? 0.38 : -0.18) * esc0, modo); i = a.fin; if (/[\^_]/.test(s[i] || '') && s[i] !== c) { const x1 = x; x = x0; const b = argumento(s, i + 1); rec(b.txt, esc0 * 0.7, y + (s[i] === '^' ? 0.38 : -0.18) * esc0, modo); x = Math.max(x, x1); i = b.fin; } continue; }
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+)\s*/.exec(s.slice(i)) || /^\\([\s\S])/.exec(s.slice(i));
        if (!m) { i++; continue; }
        const k = m[1]; i += m[0].length;
        if (GRIEGAS[k]) { poner(GRIEGAS[k], /[a-z]/.test(k[0]), esc0, y); continue; }
        if (OPERADORES[k]) { const op = /^(times|cdot|pm|leq?|geq?|neq?|approx|equiv|to|rightarrow|Rightarrow)$/.test(k); if (op) x += 0.2 * esc0; poner(OPERADORES[k], false, esc0, y); if (op) x += 0.2 * esc0; continue; }
        if (k === 'vec' || k === 'overrightarrow') { // la flecha se pone aparte: pocas fuentes traen el acento combinado
          const a = argumento(s, i), x0 = x, h0 = alto; i = a.fin; alto = 0; rec(a.txt, esc0, y, modo);
          trozos.push({ x: (x0 + x) / 2 - 0.2 * esc0, y: alto - 0.02 * esc0, s: '→', cursiva: false, negrita: false, esc: 0.45 * esc0 }); alto = Math.max(h0, alto + 0.24 * esc0); continue;
        }
        if (DIACRITICOS[k]) { const a = argumento(s, i); i = a.fin; rec(a.txt.replace(/^(\\[a-zA-Z]+|.)/, '$1'), esc0, y, modo); const u = trozos[trozos.length - 1]; if (u) u.s += DIACRITICOS[k]; continue; }
        if (/^[dt]?frac$/.test(k)) { const a = argumento(s, i), b = argumento(s, a.fin); i = b.fin; const par = (t) => (/[-+\s=]/.test(t.trim()) ? `(${t})` : t); rec(par(a.txt), esc0, y, modo); poner('/', false, esc0, y); rec(par(b.txt), esc0, y, modo); continue; }
        if (k === 'sqrt') { const o = opcional(s, i); if (o) i = o.fin; const a = argumento(s, i); i = a.fin; poner('√', false, esc0, y); rec(/^.$/.test(a.txt) ? a.txt : `(${a.txt})`, esc0, y, modo); continue; }
        if (/^(text|mathrm|textrm|mbox|operatorname|mathsf|mathtt|rm)$/.test(k)) { const a = argumento(s, i); i = a.fin; rec(a.txt, esc0, y, 'texto'); continue; }
        if (/^(mathbf|textbf|boldsymbol|bm)$/.test(k)) { const a = argumento(s, i); i = a.fin; rec(a.txt, esc0, y, 'negrita'); continue; }
        if (/^(sin|cos|tan|cot|sec|csc|log|ln|exp|max|min|lim|det|arctan|arcsin|arccos|sen|sinh|cosh|tanh)$/.test(k)) { poner(k, false, esc0, y); x += 0.15 * esc0; continue; }
        if (k in ESPACIOS) { x += ESPACIOS[k] * esc0; continue; }
        if (/^(left|right|big|Big|bigg|Bigg|bigl|bigr|displaystyle|textstyle|limits|nolimits|mathstrut|\\)$/.test(k)) { if (s[i] === '.') i++; continue; }
        if (/^(begin|end)$/.test(k)) { i = argumento(s, i).fin; continue; }
        if (k in SIMBOLOS) { poner(SIMBOLOS[k], false, esc0, y); continue; }
        poner(k, false, esc0, y); continue;
      }
      if (modo !== 'texto' && /[=<>+\-]/.test(c)) { const uni = trozos.length === 0 || /[=(+,−-]$/.test(trozos[trozos.length - 1].s); if (!uni || /[=<>]/.test(c)) x += 0.22 * esc0; poner(c === '-' ? '−' : c, false, esc0, y); if (!uni || /[=<>]/.test(c)) x += 0.22 * esc0; i++; continue; }
      const ch = String.fromCodePoint(s.codePointAt(i)); i += ch.length;
      if (ch === '&' || ch === '}') continue;
      poner(ch === "'" ? '′' : ch, modo !== 'texto' && modo !== 'negrita' && /[a-zA-Z]/.test(ch), esc0, y, modo === 'negrita');
    }
  };
  rec(tex, 1, 0, 'mate');
  return { w: Math.max(0, x), alto, prof, trozos };
}

const FAMILIAS = { r: "'TikZ LM','Latin Modern Roman','LM',serif", s: "'TikZ LM Sans','Latin Modern Sans',system-ui,sans-serif", m: "'TikZ LM Mono','Latin Modern Mono',monospace" };
function elementoTexto(x, y, s, e, tam, relleno, w) {
  const fam = FAMILIAS[e.mono ? 'm' : e.sans ? 's' : 'r'];
  return `<text xml:space="preserve" x="${n2(x)}" y="${n2(y)}" font-family="${fam}" font-size="${n2(tam)}"${e.negrita ? ' font-weight="700"' : ''}${e.cursiva ? ' font-style="italic"' : ''} fill="${relleno}"${w && s.length > 1 ? ` textLength="${n2(w)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(s)}</text>`;
}

/**
 * Compone el texto de un nodo.
 * @param {string} tex
 * @param {{fuente:number, negrita?:boolean, cursiva?:boolean, mono?:boolean, sans?:boolean, alinear?:string, ancho?:number, mate?:Function, color?:(n:string)=>string|null}} op  medidas en pt
 * @returns {{ w:number, alto:number, prof:number, svg:(relleno:string)=>string }}  svg: origen en el borde izquierdo de la primera línea base, y hacia abajo
 */
export function componer(tex, op) {
  const base = { base: op.fuente, tam: op.fuente, negrita: !!op.negrita, cursiva: !!op.cursiva, mono: !!op.mono, sans: !!op.sans };
  const piezas = analizar(String(tex ?? '').trim(), base);
  // piezas → átomos con medidas; el texto se parte en palabras solo si hay ancho fijo
  const lineas = [[]];
  let anchoAct = 0;
  const quitarEspacio = (L) => { while (L.length && L[L.length - 1].blando) L.pop(); };
  const nueva = () => { quitarEspacio(lineas[lineas.length - 1]); lineas.push([]); anchoAct = 0; };
  const meter = (a) => {
    const L = lineas[lineas.length - 1];
    if (a.blando && !L.length) return;
    if (op.ancho && !a.blando && L.length && anchoAct + a.w > op.ancho + 0.01 && L[L.length - 1].blando) { nueva(); return meter(a); }
    L.push(a); anchoAct += a.w;
  };
  for (const p of piezas) {
    const tam = p.e.tam || op.fuente;
    if (p.t === 'br') { nueva(); continue; }
    if (p.t === 'esp') { meter({ k: 'esp', w: p.w * tam, h: 0, d: 0 }); continue; }
    if (p.t === 'mate') {
      const t = normalizarMate(p.tex);
      const m = op.mate ? op.mate(t, p.display) : null;
      if (m) meter({ k: 'mate', w: m.w * tam, h: m.alto * tam, d: m.prof * tam, m, tam, e: p.e });
      else { const q = mateSimple(t); meter({ k: 'simple', w: q.w * tam, h: q.alto * tam, d: q.prof * tam, q, tam, e: p.e }); }
      continue;
    }
    for (const trozo of p.s.split(/( )/)) {
      if (!trozo) continue;
      const [w, h, d] = medirCadena(trozo, p.e), sube = p.e.sube ? (p.e.sube > 0 ? 0.36 : -0.15) * op.fuente : 0;
      meter({ k: 'txt', s: trozo, w: w * tam, h: h * tam + sube, d: Math.max(0, d * tam - sube), tam, e: p.e, blando: trozo === ' ', sube });
    }
  }
  quitarEspacio(lineas[lineas.length - 1]);
  while (lineas.length > 1 && !lineas[lineas.length - 1].length) lineas.pop();
  const caja = lineas.map((L) => ({ w: L.reduce((s, a) => s + a.w, 0), h: Math.max(0, ...L.map((a) => a.h)), d: Math.max(0, ...L.map((a) => a.d)) }));
  const salto = op.fuente * 1.2;
  const ys = [0];
  for (let k = 1; k < lineas.length; k++) ys.push(ys[k - 1] + Math.max(salto, caja[k - 1].d + caja[k].h + 1));
  const w = op.ancho || Math.max(0, ...caja.map((c) => c.w));
  const alto = caja[0].h, prof = ys[ys.length - 1] + caja[caja.length - 1].d;
  const vacio = !lineas.some((L) => L.length);
  const alinear = /right|flush right/.test(op.alinear || '') ? 1 : /center/.test(op.alinear || '') ? 0.5 : 0;
  const svg = (relleno) => {
    let o = '';
    lineas.forEach((L, k) => {
      let x = (w - caja[k].w) * alinear;
      const y = ys[k];
      // une palabras contiguas con el mismo estilo en un solo <text>
      for (let i = 0; i < L.length; i++) {
        const a = L[i];
        const color = (a.e && a.e.color && op.color && op.color(a.e.color)) || relleno;
        if (a.k === 'txt') {
          let s = a.s, ww = a.w, j = i;
          while (L[j + 1] && L[j + 1].k === 'txt' && L[j + 1].e === a.e) { j++; s += L[j].s; ww += L[j].w; }
          o += elementoTexto(x, y - a.sube, s, a.e, a.tam, color, ww);
          if (a.e.sub) o += `<path d="M ${n2(x)} ${n2(y + 1.5)} H ${n2(x + ww)}" stroke="${color}" stroke-width="0.4" fill="none"/>`;
          x += ww; i = j; continue;
        }
        if (a.k === 'mate') o += `<g transform="translate(${n2(x)} ${n2(y)}) scale(${+(a.tam / 1000).toFixed(5)})" color="${color}" fill="${color}">${a.m.svg}</g>`;
        else if (a.k === 'simple') for (const t of a.q.trozos) o += elementoTexto(x + t.x * a.tam, y - t.y * a.tam, t.s, { cursiva: t.cursiva, negrita: t.negrita }, a.tam * t.esc, color, 0);
        x += a.w;
      }
    });
    return o;
  };
  return { w: vacio && !op.ancho ? 0 : w, alto: vacio ? 0 : alto, prof: vacio ? 0 : prof, svg, vacio };
}
