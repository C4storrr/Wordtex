#!/usr/bin/env node
// Revisa un JSON de problemas para el Banco de problemas (Wordtex) y dibuja sus figuras con el mismo motor de la página.
//
//   node validar.mjs archivo.json [--salida carpeta] [--sin-figuras]
//
// Escribe en la carpeta: una imagen PNG por figura, laminas/ (varias figuras juntas para mirarlas de una vez) y
// revision.html (todo el contenido como se leerá). Sale con código 1 si hay errores.
//
// La primera vez instala mathjax y @resvg/resvg-js con npm en ~/.cache/temas-de-estudio. Sin red sigue funcionando:
// las fórmulas de las figuras salen simplificadas y, si falta resvg, se entregan SVG en lugar de PNG.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const archivo = args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--salida') + 1]) || args[0];
if (!archivo || archivo.startsWith('--')) { console.error('Uso: node validar.mjs archivo.json [--salida carpeta] [--sin-figuras]'); process.exit(2); }
const salida = resolve(args.includes('--salida') ? args[args.indexOf('--salida') + 1] : join(dirname(resolve(archivo)), 'revision'));
const conFiguras = !args.includes('--sin-figuras');

const motor = [join(AQUI, 'motor', 'tikz.js'), join(AQUI, '..', '..', '..', 'old', 'tikz.js')].find(existsSync);
const { tikzSvg } = await import(pathToFileURL(motor).href);

// ── dependencias opcionales ──
function cargar() {
  const dir = join(homedir(), '.cache', 'temas-de-estudio');
  const req = () => createRequire(join(dir, 'x.js'));
  const hay = (m) => { try { req().resolve(m); return true; } catch { return false; } };
  if (!hay('mathjax') || !hay('@resvg/resvg-js')) {
    try {
      mkdirSync(dir, { recursive: true });
      if (!existsSync(join(dir, 'package.json'))) writeFileSync(join(dir, 'package.json'), '{"private":true}');
      execFileSync('npm', ['install', '--silent', '--no-audit', '--no-fund', 'mathjax@3.2.2', '@resvg/resvg-js@2.6.2'], { cwd: dir, stdio: 'ignore', timeout: 180000 });
    } catch { console.log('· Sin npm o sin red: se revisa sin MathJax/PNG.'); }
  }
  return { req: req(), mathjax: hay('mathjax'), resvg: hay('@resvg/resvg-js') };
}
const dep = cargar();
let MJ = null;
// Lo mismo que carga la página (tex-chtml con autoload), sin «noundefined»: así un comando inexistente cuenta como error.
const EXT = ['ams', 'newcommand', 'action', 'amscd', 'bbox', 'boldsymbol', 'braket', 'bussproofs', 'cancel', 'color', 'enclose', 'extpfeil', 'mhchem', 'unicode', 'verb'];
if (dep.mathjax) {
  try { MJ = await dep.req('mathjax').init({ loader: { load: ['input/tex-base', ...EXT.map((e) => '[tex]/' + e), 'output/svg'] }, tex: { packages: ['base', ...EXT] }, svg: { fontCache: 'none' }, startup: { typeset: false } }); } catch { MJ = null; }
}
const cache = new Map();
function componerMate(tex, display) {
  const k = display + tex; if (cache.has(k)) return cache.get(k);
  let r;
  try {
    const h = MJ.startup.adaptor.outerHTML(MJ.tex2svg(tex, { display }));
    const e = /data-mjx-error="([^"]*)"/.exec(h);
    if (e) r = { error: e[1].replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"') };
    else { const vb = /viewBox="([^"]+)"/.exec(h)[1].split(/\s+/).map(Number); r = { w: vb[2] / 1000, alto: -vb[1] / 1000, prof: (vb[1] + vb[3]) / 1000, svg: h.slice(h.indexOf('>', h.indexOf('<svg')) + 1, h.lastIndexOf('</svg>')).replace(/\s(?:data-[a-z-]+|aria-[a-z]+|class|focusable|role)="[^"]*"/g, ''), entero: h }; }
  } catch (e) { r = { error: e.message }; }
  cache.set(k, r); return r;
}
const mate = MJ ? (t, d) => { const r = componerMate(t, d); return r.error ? null : r; } : null;

// ── lectura ──
const errores = [], avisos = [];
let datos;
const crudo = readFileSync(archivo, 'utf8');
try { datos = JSON.parse(crudo); } catch (e) {
  console.log('✗ JSON no válido: ' + e.message);
  if (/escaped|escape/i.test(e.message)) console.log('  Hay una barra invertida sin duplicar. Genera el archivo con json.dump o JSON.stringify en vez de escribirlo a mano.');
  process.exit(1);
}
let tipo, asignaturas;
if (datos && datos.formato === 'banco-respaldo-v1') { tipo = 'respaldo'; asignaturas = datos.asignaturas || []; if (!asignaturas.length) errores.push('El respaldo no tiene asignaturas.'); }
else { const l = Array.isArray(datos) ? datos : datos && Array.isArray(datos.problemas) ? datos.problemas : datos && datos.enunciado ? [datos] : []; tipo = 'lista'; asignaturas = [{ nombre: (datos && datos.asignatura) || '', problemas: l }]; if (!l.length) errores.push('No hay problemas en el archivo.'); }

const CAMPOS = new Set(['tema', 'dificultad', 'enunciado', 'diagrama', 'respuesta', 'diagrama_respuesta', 'etiquetas', 'fuente']);
const MAX = { tema: 120, enunciado: 20000, respuesta: 20000, diagrama: 20000, diagrama_respuesta: 20000, fuente: 300 };

/** Fórmulas de un texto: [{ tex, display }]; avisa de delimitadores sin cerrar. */
function formulas(t, donde) {
  const out = []; let resto = '', i = 0;
  while (i < t.length) {
    const d = [['\\(', '\\)', false], ['\\[', '\\]', true], ['$$', '$$', true], ['$', '$', false]].find(([a]) => t.startsWith(a, i));
    if (t.startsWith('\\$', i)) { i += 2; continue; }
    if (!d) { resto += t[i++]; continue; }
    const f = t.indexOf(d[1], i + d[0].length);
    if (f < 0) { errores.push(`${donde}: fórmula sin cerrar («${t.slice(i, i + 30)}…»).`); break; }
    out.push({ tex: t.slice(i + d[0].length, f), display: d[2] }); resto += ' '; i = f + d[1].length;
  }
  const suelta = /\\[a-zA-Z]{2,}|[a-zA-Z0-9]_\{|\^\{/.exec(resto);
  if (suelta) avisos.push(`${donde}: hay LaTeX fuera de \\( … \\) («${resto.slice(Math.max(0, suelta.index - 10), suelta.index + 25).trim()}»): se verá como texto.`);
  return out;
}

/** Etiquetas que se pisan entre sí o que un trazo atraviesa. */
function choques(res) {
  const el = res.elementos, textos = el.filter((e) => e.k === 'nodo' && e.texto && e.texto.w > 0).map((e) => {
    const g = (e.giro || 0) * Math.PI / 180, w = e.texto.w / 2, h = (e.texto.alto + e.texto.prof) / 2, W = Math.abs(w * Math.cos(g)) + Math.abs(h * Math.sin(g)), H = Math.abs(w * Math.sin(g)) + Math.abs(h * Math.cos(g)), y = e.y + (e.tdy || 0);
    return { e, x0: e.x - W, x1: e.x + W, y0: y - H, y1: y + H, recto: Math.abs(Math.sin(2 * g)) < 0.1, z: el.indexOf(e) };
  });
  const out = [];
  for (let a = 0; a < textos.length; a++) for (let b = a + 1; b < textos.length; b++) {
    const p = textos[a], q = textos[b], w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
    if (w > 0.8 && h > 0.8 && w * h > 0.12 * Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0))) out.push(['dos etiquetas se pisan', (p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2]);
  }
  for (const t of textos) {
    if (!t.recto) continue;
    const mx = (t.x1 - t.x0) * 0.12, my = (t.y1 - t.y0) * 0.2, R = { x0: t.x0 + mx, x1: t.x1 - mx, y0: t.y0 + my, y1: t.y1 - my };
    const dentro = (p) => p.x > R.x0 && p.x < R.x1 && p.y > R.y0 && p.y < R.y1;
    const cruza = el.some((c, z) => {
      if (c.k !== 'camino' || !c.est.dibujar || c.est.lw < 0.25 || c.est.sinTrazo) return false;
      if (t.e.est.rellenar && z < t.z) return false; // el nodo tiene fondo y tapa la línea
      if (Array.isArray(c.est.dibujar) && Math.min(...c.est.dibujar) > 110 && Math.max(...c.est.dibujar) - Math.min(...c.est.dibujar) < 20) return false; // rejilla gris
      let p0 = null;
      for (const s of c.segs) {
        const p = s[s.length - 1]; if (s[0] === 'Z') continue;
        if (s[0] !== 'M' && p0) for (let k = 1; k < 24; k++) { const u = k / 24, v = 1 - u; const q = s[0] === 'C' ? { x: v ** 3 * p0.x + 3 * v * v * u * s[1].x + 3 * v * u * u * s[2].x + u ** 3 * p.x, y: v ** 3 * p0.y + 3 * v * v * u * s[1].y + 3 * v * u * u * s[2].y + u ** 3 * p.y } : { x: p0.x + (p.x - p0.x) * u, y: p0.y + (p.y - p0.y) * u }; if (dentro(q)) return true; }
        p0 = p;
      }
      return false;
    });
    if (cruza) out.push(['una línea atraviesa una etiqueta', (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2]);
  }
  return out.map(([m, x, y]) => `${m} cerca de (${(x / 28.45).toFixed(1)}, ${(y / 28.45).toFixed(1)}) cm`);
}
/** Igual que la página: acepta el interior, un bloque completo o varios. */
function bloques(codigo) {
  const t = codigo.trim().replace(/\\(?:usetikzlibrary|usepgfplotslibrary|usepackage)\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '');
  const l = [...t.matchAll(/\\begin\s*\{tikzpicture\}\s*([\s\S]*?)\\end\s*\{tikzpicture\}/g)];
  if (!l.length) return [{ src: t, opc: '' }];
  const pre = t.slice(0, l[0].index);
  return l.map((m) => {
    let c = m[1], opc = '';
    if (c[0] === '[') { let d = 0, k = 0; for (; k < c.length; k++) { if (c[k] === '\\') { k++; continue; } if ('[{'.includes(c[k])) d++; else if (']}'.includes(c[k]) && --d === 0) break; } opc = c.slice(1, k); c = c.slice(k + 1); }
    return { src: pre + '\n' + c, opc };
  });
}

if (conFiguras) { rmSync(salida, { recursive: true, force: true }); mkdirSync(join(salida, 'laminas'), { recursive: true }); }
const figuras = [], fichas = [], vistos = new Map(), porTema = new Map();
let n = 0;
for (const a of asignaturas) {
  if (tipo === 'respaldo') {
    if (!a.nombre) errores.push('Hay una asignatura sin nombre.');
    if (!Array.isArray(a.temas) || !a.temas.length) avisos.push(`«${a.nombre}»: falta la lista "temas" (fija el orden en que se muestran).`);
  }
  for (const p of a.problemas || []) {
    n++;
    const id = `#${n} ${String(p.tema || 'sin tema')}`;
    if (!p.enunciado || !String(p.enunciado).trim()) { errores.push(`${id}: falta el enunciado.`); continue; }
    if (!p.respuesta || !String(p.respuesta).trim()) errores.push(`${id}: falta la respuesta.`);
    if (!p.tema) (tipo === 'respaldo' ? errores : avisos).push(`${id}: falta "tema".`); else if (Array.isArray(a.temas) && !a.temas.includes(p.tema)) errores.push(`${id}: el tema no está, escrito igual, en la lista "temas" de la asignatura.`);
    if (!['baja', 'media', 'alta'].includes(p.dificultad)) errores.push(`${id}: dificultad «${p.dificultad}»; usa baja, media o alta.`);
    for (const k of Object.keys(p)) if (!CAMPOS.has(k)) avisos.push(`${id}: el campo «${k}» no existe en la página y se perderá.`);
    for (const [k, m] of Object.entries(MAX)) if (p[k] && String(p[k]).length > m) errores.push(`${id}: ${k} supera ${m} caracteres y se cortaría.`);
    if (p.etiquetas != null && (!Array.isArray(p.etiquetas) || p.etiquetas.length > 20 || p.etiquetas.some((e) => String(e).length > 40))) errores.push(`${id}: "etiquetas" debe ser una lista de hasta 20 textos de hasta 40 caracteres.`);
    const clave = String(p.enunciado).toLowerCase().replace(/\s+/g, ' ').trim();
    if (vistos.has(clave)) errores.push(`${id}: enunciado repetido (igual que ${vistos.get(clave)}).`); else vistos.set(clave, id);
    for (const k of ['enunciado', 'respuesta', 'diagrama', 'diagrama_respuesta', 'tema']) {
      const t = String(p[k] || '');
      // \theta, \frac, \rho, \beta, \nu… con una sola barra se convierten en tabulador, salto de página, etc.
      const c = /[\t\f\b\v\r]/.exec(t); if (c) errores.push(`${id}: «${k}» tiene un carácter de control cerca de «${t.slice(c.index + 1, c.index + 12)}»: una barra invertida se escribió sin duplicar (\\theta, \\frac, \\rho…).`);
      const nl = /\n(u|e|abla|eq|ode|ewline)\b(?![a-záéíóú ])/.exec(t); if (nl) avisos.push(`${id}: «${k}» puede tener \\n${nl[1]} convertido en salto de línea.`);
    }
    for (const k of ['enunciado', 'respuesta']) for (const f of formulas(String(p[k] || ''), `${id} (${k})`)) {
      if (!MJ) continue; const r = componerMate(f.tex, f.display); if (r.error) errores.push(`${id} (${k}): MathJax no entiende «${f.tex.slice(0, 50)}»: ${r.error}`); else if (r.w > 16.2) avisos.push(`${id} (${k}): la fórmula «${f.tex.trim().slice(0, 32)}…» no cabe en un celular (${r.w.toFixed(0)} em; hasta 16): pártela en dos líneas.`);
    }
    const st = porTema.get(p.tema) || { baja: 0, media: 0, alta: 0, teoria: 0, fig: 0 }; porTema.set(p.tema, st);
    if ((p.etiquetas || []).includes('teoría')) st.teoria++; else if (p.dificultad in st) st[p.dificultad]++;
    const ficha = { id, p, figs: {} }; fichas.push(ficha);
    for (const k of ['diagrama', 'diagrama_respuesta']) {
      if (!p[k]) continue;
      st.fig++;
      const hechos = bloques(String(p[k])).map((b) => tikzSvg(b.src, { opc: b.opc, mate }));
      hechos.forEach((h, q) => {
        const nom = `${String(n).padStart(3, '0')}-${k === 'diagrama' ? 'enunciado' : 'respuesta'}${hechos.length > 1 ? '-' + (q + 1) : ''}`;
        for (const x of h.avisos) errores.push(`${id} (${k}): ${x}`);
        if (!h.caja) { errores.push(`${id} (${k}): la figura sale vacía.`); return; }
        const cm = [(h.caja.x1 - h.caja.x0) / 28.45, (h.caja.y1 - h.caja.y0) / 28.45];
        if (cm[0] > 17) avisos.push(`${id} (${k}): mide ${cm[0].toFixed(0)} cm de ancho; en pantalla se encogerá y el texto quedará pequeño (ideal: 6 a 12 cm).`);
        if (Math.max(...cm) < 1.5) avisos.push(`${id} (${k}): la figura mide ${cm.map((v) => v.toFixed(1)).join(' × ')} cm; ¿falta escala?`);
        for (const c of choques(h.res)) avisos.push(`${id} (${k}): ${c}.`);
        (ficha.figs[k] ||= []).push(h.svg); figuras.push({ nom, id, svg: h.svg, cm });
      });
    }
  }
}

// ── imágenes ──
if (conFiguras && figuras.length) {
  const fam = (s) => s.replace(/'TikZ LM'/g, "'LM Roman 10'").replace(/'TikZ LM Sans'/g, "'LM Sans 10'").replace(/'TikZ LM Mono'/g, "'LM Mono 10'");
  let Resvg = null; if (dep.resvg) { try { ({ Resvg } = dep.req('@resvg/resvg-js')); } catch { /* sin binario para este sistema */ } }
  const DF = join(AQUI, '..', 'assets', 'fuentes'), font = { fontFiles: readdirSync(DF).filter((f) => f.endsWith('.otf')).map((f) => join(DF, f)), loadSystemFonts: true, defaultFontFamily: 'LM Roman 10' };
  const png = (svg, zoom) => new Resvg(svg, { font, background: '#ffffff', fitTo: { mode: 'zoom', value: zoom } }).render().asPng();
  for (const f of figuras) { if (Resvg) writeFileSync(join(salida, f.nom + '.png'), png(fam(f.svg), 1.8)); else writeFileSync(join(salida, f.nom + '.svg'), f.svg); }
  if (Resvg) { // láminas de 6 figuras
    for (let k = 0; k < figuras.length; k += 6) {
      const W = 560, H = 400; let o = '';
      figuras.slice(k, k + 6).forEach((f, q) => {
        const x = (q % 3) * W, y = Math.floor(q / 3) * H, w = f.cm[0] * 28.45 * 4 / 3 + 8, h = f.cm[1] * 28.45 * 4 / 3 + 8, e = Math.min(1.35, (W - 30) / w, (H - 50) / h);
        o += `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#fff" stroke="#bbb"/><text x="${x + 10}" y="${y + 20}" font-family="LM Sans 10" font-size="15" fill="#a00">${f.nom} · ${f.id.replace(/[<&]/g, '')}</text>` + fam(f.svg).replace(/<svg [^>]*viewBox="([^"]+)"[^>]*>/, (_, v) => `<svg x="${x + (W - w * e) / 2}" y="${y + 32 + (H - 42 - h * e) / 2}" width="${w * e}" height="${h * e}" viewBox="${v}" stroke-miterlimit="10">`);
      });
      const N = Math.min(6, figuras.length - k);
      writeFileSync(join(salida, 'laminas', `lamina-${String(k / 6 + 1).padStart(2, '0')}.png`), png(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * Math.min(3, N)}" height="${H * Math.ceil(N / 3)}">${o}</svg>`, 1));
    }
  }
}
if (conFiguras) {
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const texto = (t) => { let o = '', i = 0; const re = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\$([^$]*?)\$/g; let m; while ((m = re.exec(t))) { const d = m[2] ?? m[3], x = d ?? m[1] ?? m[4]; o += esc(t.slice(i, m.index)); const r = MJ ? componerMate(x, d != null) : { error: 1 }; o += r.error ? `<code>${esc(x)}</code>` : r.entero; i = m.index + m[0].length; } return (o + esc(t.slice(i))).replace(/\n/g, '<br>'); };
  writeFileSync(join(salida, 'revision.html'), `<!doctype html><meta charset="utf-8"><title>Revisión</title><style>body{font:16px/1.5 system-ui;max-width:860px;margin:2rem auto;padding:0 1rem;color:#111;background:#fff}article{border-top:1px solid #ccc;padding:1rem 0}h2{font-size:1rem}.r{background:#f5f5f2;padding:.6rem 1rem;margin-top:.8rem}mjx-container{display:inline-block}mjx-container[display=true]{display:block;text-align:center;margin:.5rem 0}svg{max-width:100%}</style>` + fichas.map((f) => `<article><h2>${esc(f.id)} · ${esc(f.p.dificultad || '')} ${(f.p.etiquetas || []).map((e) => '#' + esc(e)).join(' ')}</h2><div>${texto(String(f.p.enunciado))}</div>${(f.figs.diagrama || []).join('')}<div class="r">${texto(String(f.p.respuesta || ''))}${(f.figs.diagrama_respuesta || []).join('')}</div><small>${esc(f.p.fuente || '')}</small></article>`).join(''));
}

// ── informe ──
console.log(`${basename(archivo)}: ${tipo === 'respaldo' ? `respaldo con ${asignaturas.length} asignatura(s)` : 'lista de un tema'} · ${n} tarjetas · ${figuras.length} figuras${MJ ? '' : ' · fórmulas sin comprobar (falta MathJax)'}`);
for (const [t, s] of porTema) console.log(`  ${t}: ${s.teoria} de teoría, ${s.baja} baja, ${s.media} media, ${s.alta} alta, ${s.fig} figura(s)`);
if (errores.length) console.log(`\n✗ ${errores.length} error(es):\n` + errores.map((e) => '  - ' + e).join('\n'));
if (avisos.length) console.log(`\n! ${avisos.length} aviso(s) para revisar:\n` + avisos.map((e) => '  - ' + e).join('\n'));
if (conFiguras) console.log(`\nImágenes en ${salida}${figuras.length ? ' (mira laminas/*.png)' : ''}; lectura completa en revision.html`);
if (!errores.length) console.log('✓ Listo para subir a la página.');
process.exit(errores.length ? 1 : 0);
