// Figuras de problemas reales (vigas, cerchas, Mohr, suelos, circuitos, gráficas…): el motor debe entenderlas enteras.
// Todas compilan también con pdflatex; sirven de referencia al cambiar el intérprete.
// node --test old/tests/*.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { interpretarTikz, tikzSvg, tikzASvg, evaluar } from '../tikz.js';
import { componer } from '../tikz-texto.js';

const DIR = new URL('./figuras/', import.meta.url);
const cerca = (a, b, tol = 0.05, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b}`);
const CM = 28.4527559;
const nodo = (r, k = 0) => r.elementos.filter((e) => e.k === 'nodo')[k];
const camino = (r, k = 0) => r.elementos.filter((e) => e.k === 'camino')[k];

for (const f of readdirSync(DIR).filter((x) => x.endsWith('.tikz'))) {
  test(`figura ${f}`, () => {
    const { svg, avisos } = tikzSvg(readFileSync(new URL(f, DIR), 'utf8'));
    assert.deepEqual(avisos, []);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|foreignObject/);
    assert.ok(svg.length > 500);
  });
}

test('texto: la caja mide lo mismo que en LaTeX (Latin Modern)', () => {
  const a = componer('Datos de entrada', { fuente: 10 });
  cerca(a.w, 75.6, 1); cerca(a.alto, 6.94, 0.1); assert.equal(a.prof, 0);
  assert.equal(componer('g', { fuente: 10 }).prof > 1.9, true);
  assert.equal(componer('', { fuente: 10 }).w, 0);
  // un nodo circular sin texto solo mide sus márgenes
  cerca(nodo(interpretarTikz('\\node[circle, fill, inner sep=1.2pt] {};')).w, 2 * 1.2 * Math.SQRT2, 0.01);
});

test('texto: sin MathJax las fórmulas se componen con letras', () => {
  const { svg } = tikzSvg('\\node {$\\sigma_{1} = \\dfrac{P}{A}$};');
  assert.match(svg, />σ</); assert.match(svg, />P</); assert.doesNotMatch(svg, /\\/);
  const conMate = tikzSvg('\\node[draw] {$x$};', { mate: () => ({ w: 2, alto: 1, prof: 0.5, svg: '<path d="M0 0"/>' }) });
  cerca(nodo(conMate.res).w, 20 + 6.67, 0.05); cerca(nodo(conMate.res).h, 15 + 6.67, 0.05);
  assert.match(tikzSvg('\\node {<b onclick="x">};').svg, /&lt;b onclick=&quot;x&quot;&gt;/);
});

test('coordenadas: perpendiculares, proyección, giro, let e intersecciones', () => {
  const p = (src) => { const n = nodo(interpretarTikz(src + ' \\node at (P) {x};')); return [n.x / CM, n.y / CM]; };
  const ab = '\\coordinate (A) at (0,0); \\coordinate (B) at (4,0); \\coordinate (C) at (1,3);';
  const es = (r, x, y) => { cerca(r[0], x, 0.01); cerca(r[1], y, 0.01); };
  es(p(`${ab} \\coordinate (P) at (A |- C);`), 0, 3);
  es(p(`${ab} \\coordinate (P) at ($(A)!(C)!(B)$);`), 1, 0);
  es(p(`${ab} \\coordinate (P) at ($(A)!0.5!90:(B)$);`), 0, 2);
  es(p(`${ab} \\coordinate (P) at ($(A)!1cm!(B)$);`), 1, 0);
  es(p(`${ab} \\path let \\p1=(B), \\p2=(C) in coordinate (P) at (\\x1,\\y2);`), 4, 3);
  es(p(`${ab} \\path[name path=a] (0,1) -- (4,1); \\path[name path=b] (2,0) -- (2,3); \\path[name intersections={of=a and b, by=P}];`), 2, 1);
  es(p('\\begin{scope}[rotate around={90:(1,0)}] \\coordinate (P) at (2,0); \\end{scope}'), 1, 1);
});

test('unidades: las medidas con unidad no se deforman con x= e y=', () => {
  const r = interpretarTikz('\\draw (0,0) circle (2pt);', { opc: 'x=2cm, y=0.1cm' });
  const xs = camino(r).segs.flatMap((s) => s.slice(1)).map((p) => p.x), ys = camino(r).segs.flatMap((s) => s.slice(1)).map((p) => p.y);
  cerca(Math.max(...xs), 2, 0.01); cerca(Math.max(...ys), 2, 0.01);
});

test('un rectángulo girado sigue siendo un rectángulo girado', () => {
  const s = camino(interpretarTikz('\\draw[rotate=30] (0,0) rectangle (2,1);')).segs;
  cerca(s[1][1].x / CM, 2 * Math.cos(Math.PI / 6), 0.001); cerca(s[1][1].y / CM, 1, 0.001);
});

test('puntas de flecha: el trazo termina donde empieza la punta y «>» se resuelve al dibujar', () => {
  const r = interpretarTikz('\\draw[->, >=Stealth] (0,0) -- (1,0);'), c = camino(r);
  assert.equal(c.est.flechaF.t, 'Stealth');
  const largo = 3 + 4.5 * 0.4; // pgflibraryarrows.meta
  cerca(Math.max(...c.puntas[0].segs.flatMap((s) => s.slice(1)).map((p) => p.x)), CM, 0.01);
  cerca(Math.min(...c.puntas[0].segs.flatMap((s) => s.slice(1)).map((p) => p.x)), CM - largo, 0.01);
  assert.ok(c.segsTrazo[1][1].x < CM - 1);
  assert.equal(camino(interpretarTikz('\\draw[|<->|] (0,0) -- (3,0);')).puntas.length, 4);
});

test('macros, condicionales y bucles', () => {
  const n = (s) => interpretarTikz(s).elementos.length;
  assert.equal(n('\\newcommand{\\ap}[2][red]{\\draw[#1] (#2,0) circle (1pt);} \\ap{1} \\ap[blue]{2}'), 2);
  assert.equal(n('\\def\\p#1{\\fill (#1) circle (1pt);} \\p{1,1}'), 1);
  assert.equal(n('\\foreach \\i in {1,...,4} { \\ifnum\\i>2 \\fill (\\i,0) circle (1pt); \\fi }'), 2);
  assert.equal(n('\\foreach \\i in {1,...,4} { \\ifthenelse{\\equal{\\i}{3}}{\\fill (\\i,0) circle (1pt);}{} }'), 1);
  assert.equal(camino(interpretarTikz('\\draw (0,0) \\foreach \\i in {1,...,5} { -- (\\i,1) };')).segs.length, 6);
  assert.match(interpretarTikz('\\def\\a{\\a\\a} \\node {\\a};').avisos.join(), /sí misma/);
});

test('expresiones: comparaciones, condicional y funciones', () => {
  assert.equal(evaluar('ifthenelse(2<3, 5, 7)').v, 5);
  assert.equal(evaluar('3 >= 3 && !(1==2) ? 10 : 20').v, 10);
  assert.deepEqual(evaluar('veclen(3cm,4cm)'), { v: 5 * CM, dim: true });
  cerca(evaluar('0.5\\textwidth').v, 172.5);
  assert.throws(() => evaluar('2+'));
});

test('ejes: marcas de pgfplots, profundidad invertida y logaritmo de cero', () => {
  const marcas = (s) => (tikzSvg(s).svg.match(/>(−?[\d.]+)<\/text>/g) || []).map((x) => x.replace(/[><\/a-z]/g, ''));
  assert.deepEqual(marcas('\\begin{axis}[xmin=0,xmax=6,ymin=0,ymax=3,xticklabels={}]\\addplot {x};\\end{axis}'), ['0', '1', '2', '3']);
  const inv = interpretarTikz('\\begin{axis}[y dir=reverse, hide axis, ymin=0, ymax=10, xmin=0, xmax=1]\\addplot coordinates {(0,0) (1,10)};\\end{axis}');
  const l = inv.elementos.find((e) => e.k === 'camino' && e.segs.length === 2).segs; assert.ok(l[0][1].y > l[1][1].y);
  const log = tikzSvg('\\begin{semilogxaxis}\\addplot coordinates {(1,1) (100,2)}; \\draw (axis cs:0,1) -- (axis cs:1,1);\\end{semilogxaxis}');
  assert.equal(log.avisos.length, 1); assert.doesNotMatch(log.svg, /NaN|Infinity/);
});

test('un error en una sentencia no se lleva por delante las demás', () => {
  const r = interpretarTikz('\\draw (0,0) -- (noexiste);\n\\fill (1,1) circle (2pt);\n\\ordenrara{1}\n\\node at (2,2) {ok};');
  assert.equal(r.avisos.length, 2); assert.equal(r.elementos.length, 2);
  assert.match(tikzASvg(r), /ok/);
});

// Las recetas de la skill de temas de estudio prometen dibujarse sin avisos.
const guia = readFileSync(new URL('../../skill/temas-de-estudio/references/tikz.md', import.meta.url), 'utf8');
for (const [, titulo, codigo] of guia.matchAll(/### ([^\n]+)\n(?:(?!### )[\s\S])*?```tikz\n([\s\S]*?)```/g)) {
  test(`receta de la skill: ${titulo}`, () => {
    const h = tikzSvg(codigo);
    assert.deepEqual(h.avisos, []);
    assert.ok(h.caja);
  });
}
