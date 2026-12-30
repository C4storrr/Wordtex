// Dos librerías de dibujo técnico emuladas sobre el intérprete:
//  · stanli (estructuras 2D): \point \beam \support \hinge \load \lineload \dimensioning \internalforces
//    \influenceline \temperature \addon \notation, con los mismos argumentos que el paquete. Cada orden genera TikZ.
//  · circuitikz elemental: to[R=$R$], L, C, V, I, battery1, sV, D, lamp, switch… con l=, v=, i= y puntos *-*.

// ── stanli ─────────────────────────────────────────────────────────────

const O = undefined; // argumento obligatorio
const orden = (args, def, f) => Object.assign(f, { args, def });
const vale = (x, d) => (x === '0' || x === '' || x == null ? d : x);
const BARRA = 'line width=2pt', MEDIA = 'line width=1.5pt', NORMAL = 'line width=1pt', FINA = 'line width=0.7pt', FUERZA = `>=latex,${NORMAL}`;
/** Suelo rayado de ancho 12 mm bajo y=y0 (en mm, en el sistema del apoyo). */
function suelo(y0, x0 = -6, x1 = 6, alto = 3.5, paso = 1.5) {
  let t = '';
  for (let x = x0 + paso / 2; x < x1 + alto; x += paso) {
    // recta a 45°: de (x, y0) hacia abajo y a la izquierda, recortada al rectángulo
    const a = Math.max(0, x - x1), b = Math.min(alto, x - x0);
    if (b > a) t += `(${(x - a).toFixed(3)}mm,${(y0 - a).toFixed(3)}mm) -- (${(x - b).toFixed(3)}mm,${(y0 - b).toFixed(3)}mm) `;
  }
  return `\\draw[line width=0.3pt] ${t};`;
}
const enApoyo = (p, rot, t) => `\\begin{scope}[shift={(${p})}, rotate=${rot || 0}]${t}\\end{scope}`;
const base = (y) => `\\draw[${NORMAL}] (-6mm,${y}mm) -- (6mm,${y}mm);`;
const TRIANGULO = `\\draw[${NORMAL}] (0,0) -- (4mm,-5mm) -- (-4mm,-5mm) -- cycle;`;

function cargaLineal(tipo, a, b, f1, f2, x6, x7) {
  // extremos inferiores (A1, B1) y superiores (A2, B2) de la carga
  let A1, B1, A2, B2, paso = x6, guias = '';
  if (tipo === '1') { A1 = `($(${a})!3mm!90:(${b})$)`; B1 = `($(${b})!3mm!-90:(${a})$)`; A2 = `($(${a})!{3mm+${f1}cm}!90:(${b})$)`; B2 = `($(${b})!{3mm+${f2}cm}!-90:(${a})$)`; }
  else if (tipo === '2') { A1 = `($(${a})+(0,3mm)$)`; B1 = `($(${b})+(0,3mm)$)`; A2 = `($(${a})+(0,{3mm+${f1}cm})$)`; B2 = `($(${b})+(0,{3mm+${f2}cm})$)`; }
  else {
    const h = x6 === '0.2' ? '0' : x6; paso = x7;
    A1 = `($(${a})+(0,{3mm+${h}cm})$)`; B1 = `($(${b} |- ${a})+(0,{3mm+${h}cm})$)`; A2 = `($(${a})+(0,{3mm+${h}cm+${f1}cm})$)`; B2 = `($(${b} |- ${a})+(0,{3mm+${h}cm+${f2}cm})$)`;
    guias = `\\draw[line width=0.3pt, loosely dotted] (stA1) -- ($(${a})+(0,1.5mm)$) (stB1) -- ($(${b})+(0,1.5mm)$);`;
  }
  const n = Math.max(1, Math.round(1 / Math.max(0.02, Number(paso) || 0.2)));
  let t = `\\coordinate (stA1) at ${A1};\\coordinate (stB1) at ${B1};\\coordinate (stA2) at ${A2};\\coordinate (stB2) at ${B2};${guias}\\draw[${FINA}] (stA1) -- (stB1);\\draw[${NORMAL}, line cap=round] (stA2) -- (stB2);`;
  for (let k = 0; k <= n; k++) {
    const q = k / n; if (Math.abs(Number(f1) + (Number(f2) - Number(f1)) * q) < 0.06) continue;
    t += `\\draw[${FUERZA},->] ($(stA2)!${q.toFixed(4)}!(stB2)$) -- ($(stA1)!${q.toFixed(4)}!(stB1)$);`;
  }
  return t;
}

export const ESTRUCTURAS = {
  scaling: orden(1, [O], () => ''),
  point: orden(3, [O, O, O], (n, x, y) => `\\coordinate (${n}) at ({${x}},{${y}});`),
  beam: orden(5, [O, O, O, '0', '0'], (tipo, a, b, r1, r2) => {
    const est = tipo === '2' ? MEDIA : tipo === '3' ? `${NORMAL},dashed` : BARRA, r = tipo === '2' ? '0.75pt' : '1pt';
    return `\\draw[${est}] (${a}) -- (${b});`
      + (tipo === '1' ? `\\draw[${FINA},dashed] ($(${a})!1.5mm!-45:(${b})$) -- ($(${b})!1.5mm!45:(${a})$);` : '')
      + (r1 !== '0' ? `\\fill (${a}) circle (${r});` : '') + (r2 !== '0' ? `\\fill (${b}) circle (${r});` : '');
  }),
  support: orden(3, [O, O, '0'], (tipo, p, rot) => enApoyo(p, rot, {
    1: TRIANGULO + base(-5) + suelo(-5),
    2: TRIANGULO + base(-5) + base(-6) + suelo(-6),
    3: base(0) + suelo(0),
    4: base(0) + base(-1) + suelo(-1),
    5: `\\draw[${NORMAL}, decorate, decoration={zigzag, pre length=7pt, post length=3pt, segment length=5pt, amplitude=2.5mm}] (0,0) -- (0,-10mm);` + base(-10) + suelo(-10),
    6: `\\draw[${NORMAL}, domain=0:18.85, samples=60, smooth, variable=\\t] plot ({-0.035*\\t*cos(\\t r)},{-0.035*\\t*sin(\\t r)});` + `\\draw[${NORMAL}] (-8.4mm,0) -- (-4.8mm,0);` + suelo(0, -8.2, -4.8, 1.75, 0.75),
  }[tipo] || '')),
  hinge: orden(5, [O, O, '0', '0', '0'], (tipo, p, a, b, c) => {
    if (tipo === '2' || tipo === '5') {
      if (tipo === '5') return `\\fill (${p}) -- ($(${p})!3mm!(${a})$) -- ($(${p})!3mm!(${b})$) -- cycle;`;
      return `\\begin{scope}\\clip (${p}) -- (${a}) -- ($(${a})!6mm!${c === '1' ? 90 : -90}:(${p})$) -- ($(${b})!6mm!${c === '1' ? -90 : 90}:(${p})$) -- (${b}) -- cycle;\\filldraw[fill=white,${NORMAL}] (${p}) circle (1.5mm);\\end{scope}\\draw[${BARRA}] ($(${p})!1.5mm!(${a})$) -- (${p}) -- ($(${p})!1.5mm!(${b})$);`;
    }
    return enApoyo(p, a, {
      1: `\\filldraw[fill=white,${NORMAL}] (0,0) circle (1.5mm);`,
      3: `\\fill[white] (-0.5mm,-2mm) rectangle (0.5mm,2mm);\\draw[${NORMAL}] (0.5mm,6mm) -- (0.5mm,-6mm) (-0.5mm,6mm) -- (-0.5mm,-6mm);`,
      4: `\\fill[white] (-1.67mm,1.5mm) rectangle (0,-1.5mm);\\draw[${NORMAL}] (3.33mm,1.5mm) -- (-1.67mm,1.5mm) -- (-1.67mm,-1.5mm) -- (3.33mm,-1.5mm);`,
    }[tipo] || '');
  }),
  load: orden(5, [O, O, '0', '0', '0'], (tipo, p, rot, largo, d) => {
    const ang = Number(vale(rot, '0')), L = vale(largo, tipo === '1' ? '10mm' : '270');
    if (tipo === '1') return `\\draw[${FUERZA},<-] ($(${p})+(${ang}:${vale(d, '1.5mm')})$) -- ++(${ang}:${L});`;
    return enApoyo(p, ang, `\\draw[>=latex,${tipo === '2' ? '<-' : '->'},${NORMAL}] (${vale(d, '4mm')},0) arc (0:${L}:${vale(d, '4mm')});`);
  }),
  lineload: orden(7, [O, O, O, '1', '1', '0.2', '0.2'], (tipo, a, b, f1, f2, x6, x7) => {
    if (tipo !== '4') return cargaLineal(tipo, a, b, f1, f2, x6, x7);
    const paso = f1 === '1' ? 0.2 : Number(f1), largo = f2 === '1' ? 0.15 : Number(f2); let t = '';
    for (let q = 0; q < 1 - paso / 2; q += paso) t += `\\draw[${FUERZA},->] ($($(${a})+(0,3mm)$)!${q.toFixed(3)}!($(${b})+(0,3mm)$)$) -- ($($(${a})+(0,3mm)$)!${(q + largo).toFixed(3)}!($(${b})+(0,3mm)$)$);`;
    return t;
  }),
  dimensioning: orden(5, [O, O, O, O, ''], (tipo, a, b, d, txt) => {
    const barra = (n, dx, dy) => `(${n}) ++(${dx}mm,${dy}mm) -- ++(${-2 * dx}mm,${-2 * dy}mm) (${n}) ++(1mm,1mm) -- ++(-2mm,-2mm)`;
    if (tipo === '3') return `\\coordinate (stD1) at ($(${a})!{${d}cm}!90:(${b})$);\\coordinate (stD2) at ($(${b})!{${d}cm}!-90:(${a})$);\\draw[${FINA}] ($(stD1)!1.33mm!90:(stD2)$) -- ($(stD1)!-1.33mm!90:(stD2)$);\\draw[${FINA},->] (stD1) -- (stD2) node[midway,sloped,above]{${txt}};`;
    const [p1, p2] = tipo === '2' ? [`(0,0) (${d},0 |- ${a})`, ''] : ['', '']; void p1; void p2;
    const c = (n) => (tipo === '2' ? `(${d},0 |- ${n})` : `(${n} |- 0,${d})`);
    return `\\coordinate (stD1) at ${c(a)};\\coordinate (stD2) at ${c(b)};\\draw[${FINA}] ${barra('stD1', tipo === '2' ? 2 : 0, tipo === '2' ? 0 : 2)} ${barra('stD2', tipo === '2' ? 2 : 0, tipo === '2' ? 0 : 2)};\\draw[${FINA}] (stD1) -- (stD2) node[sloped,midway,above]{${txt}};`;
  }),
  influenceline: orden(4, [O, O, O, '0.5'], (a, b, d, q) => `\\coordinate (stI1) at ($(${a})+(0,{3mm+${d}cm})$);\\coordinate (stI2) at ($(${b} |- ${a})+(0,{3mm+${d}cm})$);\\draw[${FINA}] ($(stI1)+(0,2mm)$) -- ($(stI1)-(0,2mm)$) ($(stI2)+(0,2mm)$) -- ($(stI2)-(0,2mm)$);\\draw[${FINA},<->] (stI1) -- (stI2);\\draw[${FINA}] ($(stI1)!${q}!(stI2)$) circle (1.5mm);\\draw[${FUERZA},->] ($($(stI1)!${q}!(stI2)$)+(0,5mm)$) -- ++(0,-10mm);`),
  internalforces: orden(7, [O, O, O, O, '0', 'red', '.6667'], (a, b, v1, v2, h, col, bend) => {
    const P = `\\coordinate (stN1) at ($(${a})!{${v1}cm}!-90:(${b})$);\\coordinate (stN2) at ($(${b})!{${v2}cm}!90:(${a})$);`;
    if (Number(h) === 0) return `${P}\\draw[${MEDIA},color=${col},line join=round] (${a}) -- (stN1) -- (stN2) -- (${b});`;
    return `${P}\\coordinate (stN3) at ($($(stN1)!.5!(stN2)$)+(0,{2*(${h})})$);\\draw[${MEDIA},color=${col},line join=round] (${a}) -- (stN1) .. controls ($(stN1)!${bend}!(stN3)$) and ($(stN2)!${bend}!(stN3)$) .. (stN2) -- (${b});`;
  }),
  temperature: orden(9, [O, O, O, O, '.5', '', '', 'below', 'above'], (a, b, t1, t2, q, n1, n2, o1, o2) => `\\coordinate (stT) at ($(${a})!${q}!(${b})$);\\coordinate (stT1) at ($(stT)!3mm!90:(${b})$);\\coordinate (stT2) at ($(stT)!-3mm!90:(${b})$);\\coordinate (stT3) at ($(stT2)!-${t1}!90:(stT1)$);\\coordinate (stT4) at ($(stT1)!${t2}!90:(stT2)$);\\filldraw[fill=gray!20,${FINA}] (stT1) -- (stT4) -- (stT3) -- (stT2) -- cycle;\\node[${o1}] at (stT3) {${n1}};\\node[${o2}] at (stT4) {${n2}};`),
  addon: orden(5, [O, O, O, O, '1'], (tipo, p, a, b, s) => {
    if (tipo === '1') return `\\coordinate (stE) at ($(${p})!${b}!(${a})$);\\draw[${FINA}] ($(stE)!2mm!45:(${a})$) -- ($(stE)!2mm!225:(${a})$) ($($(stE)!2mm!45:(${a})$)+(1mm,0)$) -- ($($(stE)!2mm!225:(${a})$)+(1mm,0)$);`;
    if (tipo === '2') return `\\draw[${FINA}] ($(${p})!4mm!(${a})$) -- ($($(${p})!4mm!(${a})$)+($(${p})!4mm!(${b})$)-(${p})$) -- ($(${p})!4mm!(${b})$);\\fill ($(${p})!2.8mm!${s === '1' ? 45 : -45}:(${a})$) circle (0.7pt);`;
    return `\\begin{scope}\\clip (${p}) -- (${a}) -- (${b}) -- cycle;\\draw[${FINA}] (${p}) circle (4mm) circle (3.3mm);\\end{scope}`;
  }),
  notation: orden(7, [O, O, O, 'above right', '.5', 'above', 'sloped'], (tipo, p, txt, o4, q, o6, o7) => {
    const recta = o7 === '1' ? '' : 'sloped';
    switch (tipo) {
      case '1': return `\\node[${o4}] at (${p}) {${txt}};`;
      case '2': return `\\node[${o4}] at (${p}) {${txt}};\\draw[${MEDIA}] ($(${p})+(0,2mm)$) -- ($(${p})-(0,2mm)$);`;
      case '3': return `\\coordinate (stO) at ($(${p})!${q}!(${txt})$);\\draw[${MEDIA}] ($(stO)!2mm!90:(${txt})$) -- ($(stO)!2mm!-90:(${txt})$);\\node[${o6}] at (stO) {${o4}};`;
      case '4': return `\\path (${p}) -- (${txt}) node[inner sep=0mm,fill=white,draw,${FINA},minimum size=3.75mm,${o6},${recta},pos=${q}]{${o4}};`;
      case '5': return `\\path (${p}) -- (${txt}) node[${o6},${recta},pos=${q}]{${o4}};`;
      case '6': return `\\node[inner sep=0mm,circle,${FINA},fill=white,draw,minimum size=3.75mm] at (${p}) {${txt}};`;
      default: return '';
    }
  }),
};

// ── circuitikz ─────────────────────────────────────────────────────────

const ALIAS = {
  R: 'R', resistor: 'R', 'american resistor': 'R', 'european resistor': 'caja', generic: 'caja', vR: 'Rvar', pR: 'Rvar', 'variable resistor': 'Rvar', L: 'L', inductor: 'L', 'american inductor': 'L', 'cute inductor': 'L',
  C: 'C', capacitor: 'C', eC: 'C', 'polar capacitor': 'C', V: 'V', 'american voltage source': 'V', 'voltage source': 'V', vsource: 'V', 'american controlled voltage source': 'V', battery: 'bat', battery1: 'bat1', battery2: 'bat',
  sV: 'sV', vsourcesin: 'sV', 'sinusoidal voltage source': 'sV', I: 'I', isource: 'I', 'american current source': 'I', 'current source': 'I', D: 'D', diode: 'D', 'full diode': 'D', 'empty diode': 'D', Do: 'D', 'D*': 'D', leD: 'D', short: 'corto', open: 'abierto', lamp: 'lamp', bulb: 'lamp',
  switch: 'sw', nos: 'sw', 'closing switch': 'sw', 'opening switch': 'sw', 'normal open switch': 'sw', ncs: 'swc', ammeter: 'A', voltmeter: 'Vm', ohmmeter: 'Om', rmeter: 'med', fuse: 'caja',
};
/** Opción de «to[…]» propia de circuitikz → fragmento de componente, o null. */
export function bipolo(k, v) {
  if (ALIAS[k]) return { tipo: ALIAS[k], ...(v ? { l: v } : {}) };
  const m = /^(l|a|v|i|f)([_^<>]*)$/.exec(k);
  if (m && v != null) return { [m[1]]: v, [m[1] + 'Mod']: m[2] };
  if (/^(bipoles|american|european|invert|mirror)/.test(k)) return {};
  return null;
}
// medio largo del componente (pt) y su dibujo con el origen en su centro
const PIEZAS = {
  R: [16, '\\draw (-16pt,0) -- (-13.3pt,6pt) -- (-8pt,-6pt) -- (-2.7pt,6pt) -- (2.7pt,-6pt) -- (8pt,6pt) -- (13.3pt,-6pt) -- (16pt,0);'],
  caja: [16, '\\draw (-16pt,-5pt) rectangle (16pt,5pt);'],
  L: [16, '\\draw (-16pt,0) arc (180:0:4pt) arc (180:0:4pt) arc (180:0:4pt) arc (180:0:4pt);'],
  C: [3, '\\draw[line width=0.8pt] (-3pt,-9pt) -- (-3pt,9pt) (3pt,-9pt) -- (3pt,9pt);'],
  V: [12, '\\draw (0,0) circle (12pt); \\draw (-9pt,0) -- (-4pt,0) (-6.5pt,-2.5pt) -- (-6.5pt,2.5pt) (6.5pt,-2.5pt) -- (6.5pt,2.5pt);'],
  sV: [12, '\\draw (0,0) circle (12pt); \\draw (-6pt,0) sin (-3pt,4pt) cos (0,0) sin (3pt,-4pt) cos (6pt,0);'],
  I: [12, '\\draw (0,0) circle (12pt); \\draw[-latex] (-8pt,0) -- (8pt,0);'],
  bat1: [2.5, '\\draw (-2.5pt,-9pt) -- (-2.5pt,9pt); \\draw[line width=1.2pt] (2.5pt,-4.5pt) -- (2.5pt,4.5pt);'],
  bat: [7.5, '\\draw (-7.5pt,-9pt) -- (-7.5pt,9pt) (2.5pt,-9pt) -- (2.5pt,9pt); \\draw[line width=1.2pt] (-2.5pt,-4.5pt) -- (-2.5pt,4.5pt) (7.5pt,-4.5pt) -- (7.5pt,4.5pt);'],
  D: [6, '\\draw (-6pt,-6pt) -- (-6pt,6pt) -- (6pt,0) -- cycle (6pt,-6pt) -- (6pt,6pt);'],
  lamp: [9, '\\draw (0,0) circle (9pt) (45:9pt) -- (225:9pt) (135:9pt) -- (-45:9pt);'],
  sw: [10, '\\draw (-10pt,0) -- (8pt,9pt); \\fill (-10pt,0) circle (1.2pt) (10pt,0) circle (1.2pt);'],
  swc: [10, '\\draw (-10pt,0) -- (11pt,2pt); \\fill (-10pt,0) circle (1.2pt) (10pt,0) circle (1.2pt);'],
  corto: [0, ''], abierto: [0, ''],
};
PIEZAS.Rvar = [16, PIEZAS.R[1] + '\\draw[-latex] (-10pt,-10pt) -- (10pt,10pt);'];
for (const [k, t] of [['A', 'A'], ['Vm', 'V'], ['Om', '\\Omega'], ['med', '']]) PIEZAS[k] = [10, `\\draw (0,0) circle (10pt);@${t}`];

export function dibujarBipolo(ctx, est, a, b, prof) {
  const d = est.bip, L = Math.hypot(b.x - a.x, b.y - a.y) || 1e-6, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
  const [medio, dib] = PIEZAS[d.tipo || 'corto'] || PIEZAS.corto;
  const [codigo, letra] = dib.split('@');
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const limpio = { ...est, bip: null, etiquetas: [], citas: [], pines: [], acciones: null, decorar: false, rellenar: null, flechaI: null, flechaF: null, ancla: null, mapa: null, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 } };
  const marco = { ...limpio, mLienzo: [ux, uy, -uy, ux, c.x, c.y] }; marco.matriz = marco.mLienzo;
  const h = L / 2;
  const cables = d.tipo === 'abierto' ? '' : medio ? `\\draw (${-h}pt,0) -- (${-medio}pt,0) (${medio}pt,0) -- (${h}pt,0);` : `\\draw (${-h}pt,0) -- (${h}pt,0);`;
  let t = cables + codigo;
  for (const [f, x] of [[est.flechaI, -h], [est.flechaF, h]]) if (f && f.t === 'circulo') t += f.abierta ? `\\draw[fill=white] (${x}pt,0) circle (1.8pt);` : `\\fill (${x}pt,0) circle (1.8pt);`;
  const alto = { C: 9, V: 12, sV: 12, I: 12, bat: 9, bat1: 9, lamp: 9, A: 10, Vm: 10, Om: 10, med: 10, corto: 1, abierto: 1, L: 4, D: 6, sw: 9 }[d.tipo] ?? 6;
  if (d.i) { const x = medio ? (h + medio) / 2 : 0; t += `\\draw[-latex] (${/</.test(d.iMod) ? x + 3 : x - 3}pt,0) -- (${/</.test(d.iMod) ? x - 4 : x + 4}pt,0);`; }
  if (d.v && !['V', 'sV', 'bat', 'bat1'].includes(d.tipo)) { const s = /\^/.test(d.vMod) ? 1 : -1, y = s * (alto + 5), inv = /</.test(d.vMod); t += `\\draw (${inv ? '' : '-'}${medio + 4}pt,${y}pt) ++(-2pt,0) -- ++(4pt,0) ++(-2pt,-2pt) -- ++(0,4pt) (${inv ? '-' : ''}${medio + 4}pt,${y}pt) ++(${Math.abs(uy) > 0.7 ? 0 : -2}pt,${Math.abs(uy) > 0.7 ? -2 : 0}pt) -- ++(${Math.abs(uy) > 0.7 ? 0 : 4}pt,${Math.abs(uy) > 0.7 ? 4 : 0}pt);`; }
  ctx.ejecutar(t, marco, prof + 1);
  if (letra) ctx.crearNodo(limpio, 'font=\\small', null, `$${letra}$`, c);
  const rot = (txt, lado, x, sep) => {
    const nx = -uy * lado, ny = ux * lado, ang = Math.atan2(ny, nx) * 180 / Math.PI;
    const p = { x: c.x + ux * x + nx * sep, y: c.y + uy * x + ny * sep };
    const anc = Math.abs(ang) < 23 ? 'west' : Math.abs(ang) > 157 ? 'east' : ang > 0 ? (ang < 67 ? 'south west' : ang > 113 ? 'south east' : 'south') : (ang > -67 ? 'north west' : ang < -113 ? 'north east' : 'north');
    ctx.crearNodo(limpio, `anchor=${anc}, inner sep=2.5pt`, null, txt, p);
  };
  if (d.l) rot(d.l, /_/.test(d.lMod || '') ? -1 : 1, 0, alto);
  if (d.a) rot(d.a, /\^/.test(d.aMod || '') ? 1 : -1, 0, alto);
  if (d.v) { if (['V', 'sV', 'bat', 'bat1'].includes(d.tipo)) rot(d.v, /\^/.test(d.vMod) ? 1 : -1, 0, alto); else rot(d.v, /\^/.test(d.vMod) ? 1 : -1, 0, alto + 1); }
  if (d.i) rot(d.i, /_/.test(d.iMod) ? -1 : 1, medio ? (h + medio) / 2 : 0, 2);
}
