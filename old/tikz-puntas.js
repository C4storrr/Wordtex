// Puntas de flecha de TikZ: lectura de la especificación y geometría.
// Las proporciones son las de pgfcorearrows y pgflibraryarrows.meta (length = a + b·lw, width' = k·length…).

const NOMBRES = [
  // [expresión, tipo, opciones por defecto]
  [/^Stealth/, 'Stealth'], [/^stealth/, 'stealth'], [/^(Latex|LaTeX)/, 'Latex'], [/^latex/, 'latex'],
  [/^(Triangle|triangle \d+|open triangle \d+)/, 'triangulo'], [/^Turned Square/, 'kite', { largo0: [3, 4], prop: 1, inset: 0.5 }],
  [/^(Diamond|diamond|open diamond)/, 'kite', { inset: 0.5 }], [/^Kite/, 'kite'],
  [/^(Straight Barb|angle \d+)/, 'barba'], [/^(To|to|Classical TikZ Rightarrow|Computer Modern Rightarrow|cm to|Implies|implies|Arc Barb|Hooks|Rays|Parenthesis|left to|right to)/, 'to'],
  [/^(Circle|Ellipse|\*|o)/, 'circulo'], [/^(Square|Rectangle|square|open square)/, 'cuadrado'],
  [/^(Bar|Tee Barb|Butt Cap|\|)/, 'barra'], [/^(Bracket|square bracket|\[|\])/, 'corchete'], [/^(\(|\))/, 'to'],
];

/** Lee una punta suelta: «Stealth[length=3mm]», «>», «|», «latex»… */
function unaPunta(txt, porDefecto, longitud, numero, color) {
  const crudo = txt.trim();
  if (!crudo) return null;
  const mo = /\[([\s\S]*)\]\s*$/.exec(crudo);
  const s = (mo ? crudo.slice(0, mo.index) : crudo).replace(/[{}]/g, '').trim();
  let r;
  if (!s || s === '>' || s === '<') r = { t: 'to', def: {} }; // la punta por defecto (>=…) se conoce al dibujar
  else {
    const n = NOMBRES.find(([re]) => re.test(s));
    r = n ? { t: n[1], ...(n[2] || {}) } : { ...(porDefecto || { t: 'to' }) };
    if (/^open |^o$/.test(s)) r.abierta = true;
    if (/reversed$/.test(s)) r.invertida = true;
    if (/^Rectangle/.test(s)) r.prop = 0.5;
  }
  if (mo) {
    for (const o of mo[1].split(/,(?![^{(]*[})])/).map((x) => x.trim()).filter(Boolean)) {
      const kv = /^([^=]+?)\s*=\s*([\s\S]+)$/.exec(o);
      try {
        if (!kv) {
          if (o === 'open') r.abierta = true; else if (o === 'round') r.redonda = true; else if (o === 'reversed') r.invertida = !r.invertida;
          else if (o === 'left' || o === 'right' || o === 'harpoon') r.media = o === 'right' ? -1 : 1;
          else { const c = color && color(o); if (c) r.color = c; }
          continue;
        }
        const k = kv[1].trim(), v = kv[2].trim().replace(/^\{([\s\S]*)\}$/, '$1').replace(/^\+/, '');
        const p = v.split(/\s+/);
        if (k === 'length') { r.largo = longitud(p[0]); if (p[1]) r.largoLw = numero(p[1]); }
        else if (k === 'width') { r.ancho = longitud(p[0]); if (p[1]) r.anchoLw = numero(p[1]); }
        else if (k === "width'") r.prop = numero(p[1] || p[0]);
        else if (k === 'inset') r.insetAbs = longitud(p[0]);
        else if (k === "inset'") r.inset = numero(p[1] || p[0]);
        else if (k === 'angle') { const a = parseFloat(v); if (a) r.prop = 2 * Math.tan(a * Math.PI / 360); }
        else if (k === 'scale') r.esc = numero(v);
        else if (k === 'scale length') r.escL = numero(v); else if (k === 'scale width') r.escA = numero(v);
        else if (k === 'sep') r.sep = longitud(p[0]);
        else if (k === 'line width') r.lw = longitud(p[0]);
        else if (k === 'fill') { if (v === 'none' || v === 'white') r.abierta = true; else { const c = color && color(v); if (c) r.relleno = c; } }
        else if (k === 'color' || k === 'draw') { const c = color && color(v); if (c) r.color = c; }
      } catch { /* opción de punta no entendida: se ignora */ }
    }
  }
  if (r.def) { const { t, def, invertida, ...extra } = r; r.def = { extra }; void t; void def; void invertida; }
  return r;
}

/**
 * Especificación de un extremo («>», «|<», «{Latex[length=3mm]}», «Stealth[]Stealth[]»…) → lista enlazada de puntas,
 * de la más cercana al extremo del camino hacia dentro ({ …, sig }). `inicio`: es el extremo izquierdo de «a-b».
 */
export function leerPuntas(txt, porDefecto, { inicio = false, longitud, numero, color }) {
  let t = String(txt || '').trim();
  while (/^\{[\s\S]*\}$/.test(t) && equilibrado(t.slice(1, -1))) t = t.slice(1, -1).trim();
  if (!t) return null;
  const trozos = [];
  let i = 0;
  while (i < t.length) {
    if (/[\s.]/.test(t[i])) { i++; continue; }
    let j = i;
    if (/[<>|*[\]()]/.test(t[i])) j++;
    else if (t[i] === '{') { let d = 0; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && --d === 0) { j++; break; } } }
    else while (j < t.length && !/[[<>|{]/.test(t[j])) j++;
    if (t[j] === '[' && !/^[[\]]$/.test(t.slice(i, j))) { let d = 0; for (; j < t.length; j++) { if (t[j] === '[' || t[j] === '{') d++; else if ((t[j] === ']' || t[j] === '}') && --d === 0) { j++; break; } } }
    if (j === i) j++;
    trozos.push(t.slice(i, j)); i = j;
  }
  const lista = trozos.map((x) => {
    const p = unaPunta(x.replace(/^\{([\s\S]*)\}$/, '$1'), porDefecto, longitud, numero, color);
    if (p && ((x[0] === '>' && inicio) || (x[0] === '<' && !inicio))) p.invertida = !p.invertida;
    return p;
  }).filter(Boolean);
  if (!inicio) lista.reverse();
  for (let k = lista.length - 2; k >= 0; k--) lista[k] = { ...lista[k], sig: lista[k + 1] };
  return lista[0] || null;
}
function equilibrado(s) { let d = 0; for (const c of s) { if (c === '{') d++; else if (c === '}' && --d < 0) return false; } return d === 0; }

/**
 * Geometría de una punta en su sistema propio (+x hacia fuera).
 * → { segs, relleno, trazo (grosor o 0), frente, atras, linea }: el camino termina en x=linea y la punta ocupa [atras, frente].
 */
function geometria(p, lw, interior = 0) {
  const e = (p.esc || 1), eL = e * (p.escL || 1), eA = e * (p.escA || 1);
  const L0 = (a, b) => (p.largo != null ? p.largo + (p.largoLw || 0) * lw : (p.largo0 ? p.largo0[0] + p.largo0[1] * lw : a + b * lw + 0.8 * interior)) * eL;
  const A0 = (L, k) => (p.ancho != null ? (p.ancho + (p.anchoLw || 0) * lw) * eA : L * (p.prop ?? k) * eA / eL);
  const M = (...pts) => pts.map((q, k) => [k ? 'L' : 'M', { x: q[0], y: q[1] }]);
  const media = p.media;
  const cierra = (s) => [...s, ['Z']];
  const poli = (pts) => cierra(M(...(media ? pts.filter((q) => q[1] * media >= 0) : pts)));
  let g;
  if (p.t === 'Stealth' || p.t === 'triangulo') {
    const tri = p.t === 'triangulo';
    const L = L0(tri ? 2.338 : 3, tri ? 3.118 : 4.5), W = A0(L, tri ? 1.1547 : 0.75) / 2;
    const I = p.insetAbs != null ? p.insetAbs * eL : L * (p.inset ?? (tri ? 0 : 0.325));
    g = { segs: poli([[L, 0], [0, W], [I, 0], [0, -W]]), rel: true, frente: L, atras: 0, linea: I + (tri ? 0 : 0.3 * lw) };
  } else if (p.t === 'Latex') {
    const L = L0(3, 4.5), W = A0(L, 0.75) / 2;
    const segs = [['M', { x: L, y: 0 }], ['C', { x: 0.877 * L, y: 0.078 * W }, { x: 0.337 * L, y: 0.519 * W }, { x: 0, y: W }], ['L', { x: 0, y: -W }], ['C', { x: 0.337 * L, y: -0.519 * W }, { x: 0.877 * L, y: -0.078 * W }, { x: L, y: 0 }], ['Z']];
    g = { segs, rel: true, frente: L, atras: 0, linea: Math.min(0.5 * lw, L / 3) };
  } else if (p.t === 'stealth' || p.t === 'latex') {
    // puntas clásicas: d = 0.28pt + 0.3·lw
    let d = (0.28 + 0.3 * (interior ? 0.6 * (2 * lw + interior) - 0.4 * interior : lw)) * e;
    const total = p.t === 'latex' ? 10 : 8;
    if (p.largo != null) d = L0(0, 0) / total;
    const W = p.ancho != null ? A0(0, 1) / 2 : (p.t === 'latex' ? 3.75 : 4) * d;
    if (p.t === 'stealth') g = { segs: poli([[5 * d, 0], [-3 * d, W], [0, 0], [-3 * d, -W]]), rel: true, frente: 5 * d, atras: -3 * d, linea: 0 };
    else g = { segs: [['M', { x: 9 * d, y: 0 }], ['C', { x: 6.333 * d, y: 0.133 * W }, { x: 2 * d, y: 0.533 * W }, { x: -d, y: W }], ['L', { x: -d, y: -W }], ['C', { x: 2 * d, y: -0.533 * W }, { x: 6.333 * d, y: -0.133 * W }, { x: 9 * d, y: 0 }], ['Z']], rel: true, frente: 9 * d, atras: -d, linea: 0 };
  } else if (p.t === 'kite') {
    const L = L0(3.6, 5.4), W = A0(L, 0.5) / 2, I = p.insetAbs != null ? p.insetAbs * eL : L * (p.inset ?? 0.25);
    g = { segs: poli([[L, 0], [I, W], [0, 0], [I, -W]]), rel: true, frente: L, atras: 0, linea: 0.5 * lw };
  } else if (p.t === 'circulo') {
    const L = L0(2.394, 3.1915), W = A0(L, 1) / 2, r = L / 2, k = 0.5523;
    g = { segs: [['M', { x: L, y: 0 }], ['C', { x: L, y: k * W }, { x: r + k * r, y: W }, { x: r, y: W }], ['C', { x: r - k * r, y: W }, { x: 0, y: k * W }, { x: 0, y: 0 }], ['C', { x: 0, y: -k * W }, { x: r - k * r, y: -W }, { x: r, y: -W }], ['C', { x: r + k * r, y: -W }, { x: L, y: -k * W }, { x: L, y: 0 }], ['Z']], rel: true, frente: L, atras: 0, linea: 0.3 * lw };
  } else if (p.t === 'cuadrado') {
    const L = L0(2.121, 2.8284), W = A0(L, 1) / 2;
    g = { segs: poli([[L, W], [0, W], [0, -W], [L, -W]]), rel: true, frente: L, atras: 0, linea: 0.3 * lw };
  } else if (p.t === 'barra') {
    const W = (p.ancho != null ? (p.ancho + (p.anchoLw || 0) * lw) * eA : (4 + 3 * lw) * eA) / 2 + 0.5 * lw;
    g = { segs: M([0.25 * lw, -W], [0.25 * lw, W]), rel: false, tr: lw, frente: 0.75 * lw, atras: -0.25 * lw, linea: 0.25 * lw };
  } else if (p.t === 'corchete') {
    const L = L0(0.75, 1), W = (p.ancho != null ? p.ancho * eA : (3 + 4 * lw) * eA) / 2;
    g = { segs: M([-L, W], [0, W], [0, -W], [-L, -W]), rel: false, tr: lw, frente: 0.5 * lw, atras: -L, linea: 0 };
  } else if (p.t === 'barba') {
    const L = L0(1.5, 2), W = A0(L, 2) / 2;
    g = { segs: M([-L, W], [0, 0], [-L, -W]), rel: false, tr: p.lw ?? lw, frente: 0.7 * lw, atras: -L, linea: -0.2 * lw };
  } else {
    // «to»: la punta por defecto (Computer Modern Rightarrow)
    const L = L0(1.6, 2.2), W = A0(L, 2.0968), a = L - lw, b = W - lw;
    g = { segs: [['M', { x: -a, y: b / 2 }], ['C', { x: -0.8173 * a, y: 0.2 * b }, { x: -0.4102 * a, y: 0.0583 * b }, { x: 0, y: 0 }], ['C', { x: -0.4102 * a, y: -0.0583 * b }, { x: -0.8173 * a, y: -0.2 * b }, { x: -a, y: -b / 2 }]], rel: false, tr: lw, redondo: true, frente: 0.5 * lw, atras: -a - 0.5 * lw, linea: -0.2 * lw };
  }
  if (p.invertida) {
    const s = g.frente + g.atras, inv = (q) => ({ x: s - q.x, y: q.y });
    g = { ...g, segs: g.segs.map((c) => [c[0], ...c.slice(1).map(inv)]), linea: g.rel ? g.atras + 0.4 * (g.frente - g.atras) : g.atras + 0.3 * lw };
  }
  return g;
}

/**
 * Coloca una lista de puntas en el extremo `fin` con dirección (ux, uy) hacia fuera.
 * → { puntas: [{ segs, rel, tr, abierta, color, relleno }], recorte: cuánto se acorta el camino }
 */
export function colocarPuntas(spec, fin, ux, uy, lw, interior = 0) {
  const out = [];
  let s = 0, recorte = 0;
  for (let p = spec; p; p = p.sig) {
    const g = geometria(p, lw, interior);
    const x0 = -s - g.frente; // origen de la punta, medido desde el extremo hacia fuera
    const T = (q) => ({ x: fin.x + ux * (q.x + x0) - uy * q.y, y: fin.y + uy * (q.x + x0) + ux * q.y });
    out.push({ segs: g.segs.map((c) => [c[0], ...c.slice(1).map(T)]), rel: g.rel, tr: g.tr || 0, abierta: !!p.abierta && g.rel, redondo: !!g.redondo, color: p.color || null, relleno: p.relleno || null });
    recorte = p.abierta && g.rel ? s + g.frente - g.atras : s + g.frente - g.linea;
    s += g.frente - g.atras + (p.sep || 0);
  }
  return { puntas: out, recorte: Math.max(0, recorte) };
}
