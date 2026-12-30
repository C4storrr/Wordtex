// pgfplots básico para el intérprete de TikZ: \begin{axis} (también semilog, loglog y polaraxis aproximado) con
// \addplot de funciones, paramétricas, coordenadas y tablas; barras, escalones, relleno entre curvas, \addplot3
// (surf, mesh y curvas), ejes box/left/middle/right/top, ejes invertidos, coordenadas simbólicas y leyenda.
// Las reglas (marcas cada ~35 pt, márgenes de 45 pt, límites ampliados al 10 %…) son las de pgfplots.

/** Quita las llaves exteriores si envuelven todo el texto. */
const quita = (v) => { const t = String(v).trim(); if (t[0] !== '{') return t; let d = 0; for (let i = 0; i < t.length; i++) { if (t[i] === '\\') { i++; continue; } if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) return i === t.length - 1 ? t.slice(1, -1) : t; } return t; };
const MAPAS = {
  hot: [[0, 0, 255], [255, 255, 0], [255, 128, 0], [255, 0, 0]], 'hot2': [[0, 0, 0], [255, 0, 0], [255, 255, 0], [255, 255, 255]],
  viridis: [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]], jet: [[0, 0, 128], [0, 0, 255], [0, 255, 255], [255, 255, 0], [255, 0, 0], [128, 0, 0]],
  cool: [[255, 255, 255], [0, 128, 255], [0, 0, 255], [255, 0, 255]], blackwhite: [[0, 0, 0], [255, 255, 255]], bluered: [[0, 0, 180], [0, 255, 255], [100, 255, 0], [255, 255, 0], [255, 0, 0], [128, 0, 0]], greenyellow: [[0, 128, 0], [255, 255, 0]], violet: [[25, 25, 122], [255, 255, 255], [238, 140, 238]], redyellow: [[255, 0, 0], [255, 255, 0]],
};
const CICLO = ['blue,mark=*', 'red,mark=square*', 'brown!60!black,mark=otimes*', 'black,mark=star', 'blue,mark=diamond*', 'red,densely dashed,mark=*', 'brown!60!black,densely dashed,mark=square*', 'black,densely dashed,mark=otimes*'];
// opciones propias de pgfplots que no deben llegar al estilo del trazo
const PROPIAS = /^(domain|samples|samples at|samples y|y domain|forget plot|unbounded coords|restrict .*|every mark|legend .*|variable|[xy] filter.*|filter .*|error bars.*|point meta.*|nodes near coords.*|every node near coord.*|table|x index|y index|x|y|z|x expr|y expr|trig format.*|scatter.*|mesh.*|surf|shader|faceted color|bar width|bar shift|ybar.*|xbar.*|ybar interval|ycomb|xcomb|const plot.*|jump mark .*|area .*|stack plots|area legend|colormap.*|opacity surf|contour.*|quiver.*|expression|parametric|on layer|axis .*|visualization .*|line legend|patch.*|col sep|header|clip|update limits)$/;

export function dibujarEje(ctx, entorno, opcTxt, cuerpo, estBase, prof, defecto) {
  const { aviso, numero, longitud, dividirComas, grupoEn, opcEn, parEn, saltar, finSentencia, finForeach, igualEn, aplicar } = ctx;
  const opciones = (t, a = {}) => { for (const o of dividirComas(t || '')) { const k = igualEn(o); if (k < 0) a[o.trim()] = true; else { const n = o.slice(0, k).trim().replace(/\s+/g, ' '); const estrella = /^axis (x |y )?lines?\*$/.test(n); if (estrella) a['ejes sin flecha'] = true; a[estrella ? n.slice(0, -1) : n] = quita(o.slice(k + 1)); } } return a; };
  const op = opciones(opcTxt, { ...defecto });
  for (const k of Object.keys(op)) { const e = op[k] === true && ctx.estilos().get(k); if (typeof e === 'string') { delete op[k]; opciones(e, op); } }
  const est = (k) => [op[k], op[k + '/.style'], op[k + '/.append style']].filter((x) => typeof x === 'string').join(',');
  const si = (v) => v === true || v === 'true';
  if (entorno === 'polaraxis') return ejePolar();

  const logX = entorno === 'semilogxaxis' || entorno === 'loglogaxis' || op.xmode === 'log';
  const logY = entorno === 'semilogyaxis' || entorno === 'loglogaxis' || op.ymode === 'log';
  const rad = [op['trig format plots'], op['trig format']].includes('rad');
  const simb = {}; for (const e of ['x', 'y']) if (op[`symbolic ${e} coords`]) simb[e] = dividirComas(op[`symbolic ${e} coords`]).map(quita);
  const valor = (t, e) => { t = quita(t); if (simb[e]) { const k = simb[e].indexOf(t.trim()); if (k >= 0) return k; } return numero(t); };
  const rango = (t, d) => (t ? t.split(':').map((x) => numero(x)) : d);
  const dominio = rango(op.domain, [-5, 5]);
  const muestras = (v, d) => (v ? Math.max(2, Math.min(600, Math.round(numero(v)))) : d);

  function evaluador(expr, vars) {
    let t = quita(expr);
    if (rad) t = t.replace(/\b(sin|cos|tan)\s*(?=\()/g, '$1r');
    const res = vars.map((v) => [new RegExp(`\\\\${v}(?![a-zA-Z])|(?<![a-zA-Z\\\\.])${v}(?![a-zA-Z(])`, 'g')]);
    return (...vals) => { let u = t; vals.forEach((x, k) => { if (res[k]) u = u.replace(res[k][0], () => `(${x})`); }); return numero(ctx.sustituir(u)); };
  }
  const listaPuntos = (t) => { const out = []; for (let i = 0; i < t.length;) { i = saltar(t, i); const p = parEn(t, i); if (!p) { i++; continue; } out.push(dividirComas(p.txt)); i = saltar(t, p.fin); if (t[i] === '[') { const o = opcEn(t, i); if (o) { out[out.length - 1].meta = o.txt; i = o.fin; } } if (t.startsWith('+-', i)) { const j = t.indexOf('(', i + 2), q = parEn(t, j); i = q ? q.fin : t.length; } } return out; };
  function leerTabla(resto, local) {
    let r = saltar(resto, 5);
    const oo = opcEn(resto, r), topt = oo ? opciones(oo.txt) : {}; if (oo) r = saltar(resto, oo.fin);
    const g = grupoEn(resto, r);
    if (!g || (!/\\\\|\n/.test(g.txt) && !/\d\s*[\s,;]\s*-?\d/.test(g.txt))) throw new Error('\\addplot table: escribe los datos entre llaves (no se leen archivos)');
    const sep = topt['col sep'] === 'comma' ? /\s*,\s*/ : topt['col sep'] === 'semicolon' ? /\s*;\s*/ : topt['col sep'] === '&' ? /\s*&\s*/ : /[\s,]+/;
    const filas = g.txt.split(/\\\\|\n/).map((x) => x.trim()).filter((x) => x && !/^[%#]/.test(x)).map((x) => x.split(sep));
    let cab = null;
    if (filas.length && topt.header !== 'false' && filas[0].every((c) => Number.isNaN(Number(c)))) cab = filas.shift();
    const col = (e, d) => { const nom = topt[e] ?? local[e], idx = topt[`${e} index`]; if (nom && cab) { const j = cab.indexOf(nom); if (j >= 0) return j; } return idx != null ? Number(idx) : d; };
    const cx = col('x', 0), cy = col('y', 1);
    const ex = topt['y expr'] && topt['y expr'].replace(/\\thisrow(no)?\{([^}]*)\}/g, (_, n, c) => `@${n ? c : cab ? cab.indexOf(c) : 0}@`);
    return filas.map((f) => ({ x: valor(f[cx], 'x'), y: ex ? numero(ex.replace(/@(\d+)@/g, (_, k) => `(${f[k]})`)) : valor(f[cy], 'y') }));
  }

  // 1) se lee el cuerpo en orden: curvas y otras órdenes
  const pasos = [];
  const planos = [], leyendas = [];
  let leyendaLista = op['legend entries'] ? dividirComas(op['legend entries']).map(quita) : null;
  let ciclo = 0, i = 0, s = cuerpo;
  while (i < s.length) {
    i = saltar(s, i);
    if (i >= s.length) break;
    if (s[i] === ';' || s[i] === '}') { i++; continue; }
    const m = /^\\(addplot3|[a-zA-Z]+)(\+?)/.exec(s.slice(i, i + 60));
    if (!m) { const f = finSentencia(s, i); aviso(`No se entiende «${s.slice(i, Math.min(f, i + 30)).trim()}»`); i = f; continue; }
    const cmd = m[1];
    if ((cmd === 'foreach' || cmd === 'pgfplotsinvokeforeach') && /\\addplot/.test(s.slice(i, cmd === 'foreach' ? finForeach(s, i) : s.length))) {
      if (cmd === 'foreach') { const f = ctx.leerForeach(s, i + 8); s = s.slice(0, i) + f.cuerpos.join('\n') + s.slice(f.fin); continue; }
      const a = grupoEn(s, saltar(s, i + m[0].length)), b = a && grupoEn(s, saltar(s, a.fin));
      if (b) { s = s.slice(0, i) + ctx.expandirLista(ctx.sustituir(a.txt)).map((v) => b.txt.replace(/#1/g, v)).join('\n') + s.slice(b.fin); continue; }
    }
    if (cmd === 'addplot' || cmd === 'addplot3') {
      const f = finSentencia(s, i);
      let sent = ctx.sustituir(s.slice(i + m[0].length, f).replace(/;\s*$/, '').trim());
      let mas = m[2] === '+'; if (sent[0] === '+') { mas = true; sent = sent.slice(1).trim(); }
      i = f;
      const pl = leerPlano(sent, cmd === 'addplot3', mas);
      if (pl) { planos.push(pl); pasos.push({ pl }); }
      continue;
    }
    const conGrupo = { addlegendentry: 1, legend: 1, addlegendimage: 1 }[cmd];
    if (conGrupo) {
      let j = saltar(s, i + m[0].length); const o = opcEn(s, j); if (o) j = saltar(s, o.fin);
      const g = grupoEn(s, j);
      if (!g) { i = finSentencia(s, i); continue; }
      if (cmd === 'addlegendentry') { const visibles = planos.filter((p) => !p.olvida); leyendas[visibles.length - 1] = ctx.sustituir(g.txt); } else if (cmd === 'legend') leyendaLista = dividirComas(ctx.sustituir(g.txt)).map(quita);
      else { const p = { pts: [], opc: g.txt, soloLeyenda: true, local: {} }; planos.push(p); }
      i = g.fin; continue;
    }
    if (/^(def|newcommand|renewcommand|pgfmathsetmacro|pgfmathtruncatemacro|tikzset|definecolor|colorlet)$/.test(cmd)) { // definiciones: se ejecutan ya
      let j = i + m[0].length; const n = { definecolor: 3, colorlet: 2, tikzset: 1 }[cmd] || 1;
      let g = null; for (let q = 0; q < n + 2; q++) { const k = saltar(s, j); if (s[k] === '{') { g = grupoEn(s, k); j = g.fin; if (q >= n - 1 && !/^\s*[{[]/.test(s.slice(j, j + 3))) break; } else { const x = /^(\\[a-zA-Z]+|\[[^\]]*\]|(?:#\d)+)/.exec(s.slice(k)); if (!x) break; j = k + x[0].length; } }
      ctx.ejecutar(s.slice(i, j), estBase, prof + 1); i = j; continue;
    }
    if (cmd === 'begin') { const e = /^\\begin\{([a-zA-Z*]+)\}/.exec(s.slice(i)); const k = e ? s.indexOf(`\\end{${e[1]}}`, i) : -1; const f = k < 0 ? s.length : k + e[1].length + 6; pasos.push({ txt: s.slice(i, f) }); i = f; continue; }
    const f = cmd === 'foreach' ? finForeach(s, i) : finSentencia(s, i);
    pasos.push({ txt: s.slice(i, f) });
    i = f;
  }
  function leerPlano(sent, tres, mas) {
    let k = 0, opc = '', conOpc = false;
    const o = opcEn(sent, saltar(sent, 0)); if (o) { opc = o.txt; k = o.fin; conOpc = true; }
    let resto = sent.slice(k).trim();
    const cerrado = /\\closedcycle/.test(resto);
    resto = resto.replace(/\\closedcycle/g, '').trim();
    const local = opciones(opc);
    for (const q of Object.keys(local)) { const e = local[q] === true && ctx.estilos().get(q); if (typeof e === 'string') opciones(e, local); }
    const dom = rango(local.domain, dominio), n = muestras(local.samples ?? op.samples, 25);
    const xs = local['samples at'] ? ctx.expandirLista(local['samples at']).map(numero) : Array.from({ length: n }, (_, q) => (logX && dom[0] > 0 ? dom[0] * (dom[1] / dom[0]) ** (q / (n - 1)) : dom[0] + (dom[1] - dom[0]) * q / (n - 1)));
    const v = String(local.variable || op.variable || 'x').replace(/^\\/, '');
    const pl = { opc, local, cerrado, tres, ciclo: !conOpc || mas ? ciclo : null, olvida: si(local['forget plot']) || local['forget plot'] === true, nodos: '', pts: [] };
    if (pl.ciclo != null && !pl.olvida) ciclo++;
    try {
      const mf = /^fill between\s*/.exec(resto);
      if (mf) { const q = opcEn(resto, mf[0].length); pl.entre = opciones(q ? q.txt : ''); pl.nodos = q ? resto.slice(q.fin) : ''; pl.olvida ||= !!pl.olvida; return pl; }
      if (resto.startsWith('coordinates')) {
        const g = grupoEn(resto, saltar(resto, 11));
        if (!g) throw new Error('coordinates sin lista');
        for (const c of listaPuntos(g.txt)) { try { pl.pts.push(tres ? { x: numero(c[0]), y: numero(c[1]), z: numero(c[2]) } : { x: valor(c[0], 'x'), y: valor(c[1], 'y'), meta: c.meta }); } catch { pl.pts.push({ x: NaN, y: NaN }); } }
        pl.nodos = resto.slice(g.fin);
      } else if (resto.startsWith('table')) { pl.pts = leerTabla(resto, local); const g = grupoEn(resto, resto.indexOf('{')); pl.nodos = g ? resto.slice(g.fin) : ''; }
      else {
        const ex = resto.replace(/^expression\s*/, '').trim();
        const g = ex[0] === '{' ? grupoEn(ex, 0) : null, par = !g && ex[0] === '(' ? parEn(ex, 0) : null;
        if (!g && !par) throw new Error(/^(gnuplot|function|graphics|file|shell)/.test(ex) ? `\\addplot ${ex.split(/\s|\[|\{/)[0]} necesita programas externos y no se dibuja` : `\\addplot no entendido: «${resto.slice(0, 30)}»`);
        pl.nodos = ex.slice((g || par).fin);
        const trozos = par ? dividirComas(par.txt) : null;
        if (tres) {
          const ydom = rango(local['y domain'] ?? op['y domain'], dom), linea = (trozos && (local['samples y'] === '0' || local['samples y'] === '1')) || (trozos && !/(?<![a-zA-Z\\])y(?![a-zA-Z])/.test(par.txt));
          if (linea) { const F = trozos.map((t) => evaluador(t, [v])); pl.pts = xs.map((x) => { try { const [a, b, c] = F.map((f) => f(x)); return { x: a, y: b, z: c }; } catch { return { x: NaN }; } }); }
          else {
            const nn = Math.min(local.samples || op.samples ? n : 25, 60), ny = Math.min(60, muestras(local['samples y'] ?? op['samples y'], nn));
            const F = trozos ? trozos.map((t) => evaluador(t, ['x', 'y'])) : [(x) => x, (_, y) => y, evaluador(g.txt, ['x', 'y'])];
            pl.malla = Array.from({ length: ny }, (_, b) => Array.from({ length: nn }, (_2, a) => { const x = dom[0] + (dom[1] - dom[0]) * a / (nn - 1), y = ydom[0] + (ydom[1] - ydom[0]) * b / (ny - 1); try { return { x: F[0](x, y), y: F[1](x, y), z: F[2](x, y) }; } catch { return { x, y, z: NaN }; } }));
            pl.pts = pl.malla.flat();
          }
        } else {
          const F = trozos ? trozos.map((t) => evaluador(t, [v])) : [(x) => x, evaluador(g.txt, [v])];
          let err = null;
          for (const x of xs) { try { pl.pts.push({ x: F[0](x), y: F[1](x) }); } catch (e) { err = e; pl.pts.push({ x: NaN, y: NaN }); } }
          if (err && pl.pts.every((p) => Number.isNaN(p.x))) throw err;
        }
      }
    } catch (e) { aviso(e.message || String(e)); return null; }
    for (const e of ['x', 'y']) { const t = local[`restrict ${e} to domain`] ?? local[`restrict ${e} to domain*`] ?? op[`restrict ${e} to domain`]; if (t) { const [a, b] = rango(t); for (const p of pl.pts) if (p[e] < a || p[e] > b) p.y = NaN; } }
    return pl;
  }
  if (planos.some((p) => p.tres)) return eje3d();

  // 2) límites y escala
  const barras = (p) => (p.local.ybar != null || op.ybar != null || p.local['ybar interval'] != null ? 'y' : p.local.xbar != null || op.xbar != null ? 'x' : null);
  const fx = (x) => (logX ? Math.log10(x) : x), fy = (y) => (logY ? Math.log10(y) : y);
  const dentro = (p) => (op.xmin == null || p.x >= numero(op.xmin)) && (op.xmax == null || p.x <= numero(op.xmax));
  const datos = planos.flatMap((p) => p.pts).filter((p) => Number.isFinite(fx(p.x)) && Number.isFinite(fy(p.y)));
  const visibles = datos.filter(dentro);
  const hayB = planos.map(barras).find(Boolean);
  const lim = (k, vals, def) => { if (op[k] != null) { try { return valor(op[k], k[0]); } catch { /* se calcula */ } } return vals.length ? (k.endsWith('min') ? vals.reduce((a, b) => Math.min(a, b)) : vals.reduce((a, b) => Math.max(a, b))) : def; };
  let X0 = fx(lim('xmin', datos.map((p) => p.x), dominio[0])), X1 = fx(lim('xmax', datos.map((p) => p.x), dominio[1]));
  let Y0 = fy(lim('ymin', visibles.map((p) => p.y).concat(hayB === 'y' ? [0] : []), 0)), Y1 = fy(lim('ymax', visibles.map((p) => p.y).concat(hayB === 'y' ? [0] : []), 1));
  if (hayB === 'x' && op.xmin == null) X0 = Math.min(0, X0);
  if (!(X1 - X0 > 1e-12)) { X0 -= 1; X1 += 1; }
  if (!(Y1 - Y0 > 1e-12)) { Y0 -= 1; Y1 += 1; }
  const linea = (e) => { const v = op[`axis ${e} line`] ?? op['axis lines'] ?? 'box'; const w = String(v); if (si(op['hide axis']) || si(op[`hide ${e} axis`]) || op['hide axis'] === true) return 'none'; if (w === 'center') return 'middle'; if (e === 'x') return w === 'left' ? 'bottom' : w === 'right' ? 'top' : w; return w === 'bottom' ? 'left' : w === 'top' ? 'right' : w; };
  const LX = linea('x'), LY = linea('y');
  const ampliar = (e, a, b) => {
    const cajas = e === 'x' ? LX === 'box' : LY === 'box';
    const v = op[`enlarge ${e} limits`] ?? op.enlargelimits ?? (hayB && e !== hayB ? 0.12 : undefined);
    const d = b - a, fijo = [op[`${e}min`] != null, op[`${e}max`] != null];
    if (v === 'false') return [a, b];
    let f = null, abs = 0;
    if (v === undefined || v === 'auto') { if (!cajas) return [a, b]; f = 0.1; return [fijo[0] ? a : (hayB === e && a === 0 ? a : a - f * d), fijo[1] ? b : b + f * d]; }
    if (si(v)) f = 0.1; else { const m = /(?:abs|value)\s*=\s*([^,]+)/.exec(v); if (/abs/.test(v) && m) abs = numero(m[1]); else f = numero(m ? m[1] : v); if (/upper/.test(v)) return [a, b + (f != null ? f * d : abs)]; if (/lower/.test(v)) return [a - (f != null ? f * d : abs), b]; }
    const q = f != null ? f * d : abs; return [a - q, b + q];
  };
  [X0, X1] = ampliar('x', X0, X1); [Y0, Y1] = ampliar('y', Y0, Y1);
  const soloEje = si(op['scale only axis']) || op['scale only axis'] === true, resta = soloEje ? 0 : 45;
  const base = op.tiny === true ? 130 : op.footnotesize === true ? 160 : op.small === true ? 185 : 240;
  const med = (v) => longitud(v, 1);
  let W = op.width ? med(op.width) : op.height ? med(op.height) * 240 / 207 : base, H = op.height ? med(op.height) : W * 207 / 240;
  W = Math.max(30, W - resta); H = Math.max(30, H - resta);
  if (typeof op.x === 'string') W = (X1 - X0) * longitud(op.x); if (typeof op.y === 'string') H = (Y1 - Y0) * longitud(op.y);
  if (op.scale) { const f = numero(op.scale); W *= f; H *= f; }
  if (op['axis equal image'] != null || op['unit vector ratio'] != null) H = W * (Y1 - Y0) / (X1 - X0);
  else if (op['axis equal'] != null && op['axis equal'] !== 'false') { const u = Math.min(W / (X1 - X0), H / (Y1 - Y0)), cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2; X0 = cx - W / u / 2; X1 = cx + W / u / 2; Y0 = cy - H / u / 2; Y1 = cy + H / u / 2; }
  const revX = op['x dir'] === 'reverse', revY = op['y dir'] === 'reverse';
  const CX = (x) => { const t = (fx(x) - X0) / (X1 - X0); return (revX ? 1 - t : t) * W; }, CY = (y) => { const t = (fy(y) - Y0) / (Y1 - Y0); return (revY ? 1 - t : t) * H; };
  const pt = (v) => `${+v.toFixed(3)}pt`, P = (x, y) => `(${pt(x)},${pt(y)})`;
  const T = (x, y) => aplicar(estBase.mLienzo, { x, y });

  // marcas de los ejes
  const formato = (v) => {
    if (Math.abs(v) < 1e-12) return '0';
    const a = Math.abs(v);
    if (a >= 1e7 || a < 1e-4) { const e = Math.floor(Math.log10(a) + 1e-9), mnt = +(v / 10 ** e).toPrecision(3); return (mnt === 1 ? '' : mnt === -1 ? '-' : `${mnt}\\cdot `) + `10^{${e}}`; }
    const t = String(+v.toPrecision(5)); return a >= 1e4 ? t.replace(/\B(?=(\d{3})+(?!\d))/g, '{,}') : t;
  };
  const LARGO = op['major tick length'] ? med(op['major tick length']) : op.tickwidth ? med(op.tickwidth) : 4.27;
  function marcas(e, A, B, log, L) {
    const v = op[`${e}tick`];
    if (op.ticks === 'none' || op[`${e}majorticks`] === 'false') return [];
    if (op.ticks && op.ticks !== 'both' && op.ticks !== 'major' && op.ticks !== `${e}major`) return [];
    if (v === '\\empty' || v === '' || v === 'none') return [];
    if (v === 'data') return [...new Set((planos[0]?.pts || []).map((p) => p[e]))].filter(Number.isFinite);
    if (typeof v === 'string') { try { return simb[e] ? dividirComas(v).map((x) => valor(x, e)) : ctx.expandirLista(ctx.sustituir(v)).map((x) => numero(x)); } catch { /* se calculan */ } }
    if (simb[e]) return simb[e].map((_, k) => k);
    const dist = op[`${e}tick distance`] ?? op['tick distance'];
    if (log) { const out = [], n0 = Math.ceil(A - 1e-9), n1 = Math.floor(B + 1e-9), p = Math.max(1, Math.ceil((n1 - n0) / Math.max(3, L / 30))); for (let q = n0; q <= n1; q += p) out.push(10 ** q); return out; }
    let paso;
    if (dist) paso = numero(dist);
    else {
      // regla de pgfplots: al menos 4 marcas y no más de 35 pt entre ellas; paso 1, 2 o 5 × 10^n
      const n = Math.max(4, Math.trunc(L / numero(op['max space between ticks'] || '35')) + 1), bruto = (B - A) / (n - 1), b = 10 ** Math.floor(Math.log10(bruto) + 1e-9), q = bruto / b;
      paso = (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * b;
    }
    const out = [];
    for (let t = Math.ceil(A / paso - 0.01) * paso, q = 0; t <= B + paso * 0.01 && q < 200; t += paso, q++) out.push(+t.toPrecision(12));
    return out;
  }
  const enX = (x) => Number.isFinite(CX(x)) && CX(x) >= -0.6 && CX(x) <= W + 0.6, enY = (y) => Number.isFinite(CY(y)) && CY(y) >= -0.6 && CY(y) <= H + 0.6;
  const xt0 = marcas('x', X0, X1, logX, W), yt0 = marcas('y', Y0, Y1, logY, H);
  const rotulo = (e, log, todos) => {
    const l = op[`${e}ticklabels`];
    if (l === '\\empty' || l === '' || op[`${e}ticklabel`] === '\\empty' || op[`${e}ticklabel`] === '') return () => '';
    const lista = typeof l === 'string' ? ctx.expandirLista(ctx.sustituir(l)).map(quita) : simb[e] && !op[`${e}ticklabels`] ? null : null;
    const pat = typeof op[`${e}ticklabel`] === 'string' ? op[`${e}ticklabel`] : null;
    return (v) => {
      const k = todos.indexOf(v);
      if (lista) return lista[k] ?? '';
      if (simb[e]) return simb[e][Math.round(v)] ?? '';
      const n = log && 'log ticks with fixed point' in op ? String(+v.toPrecision(4)) : log ? `10^{${+Math.log10(v).toFixed(2)}}` : formato(v / escala[e]);
      return pat ? pat.replace(/\\pgfmathprintnumber(?:\[[^\]]*\])?\{\\tick\}|\\pgfmathprintnumber\\tick|\\tick/g, n) : `$${n}$`;
    };
  };
  const escala = { x: 1, y: 1 };
  for (const [e, l, lg] of [['x', xt0, logX], ['y', yt0, logY]]) { const m = Math.max(0, ...l.map(Math.abs)); if (!lg && !simb[e] && m > 0 && (m >= 1e5 || m < 1e-2) && !op[`${e}ticklabels`] && op['scaled ticks'] !== 'false' && op[`scaled ${e} ticks`] !== 'false') escala[e] = 10 ** Math.floor(Math.log10(m) + 1e-9); }
  const txtX = rotulo('x', logX, xt0), txtY = rotulo('y', logY, yt0);
  const xt = xt0.filter(enX), yt = yt0.filter(enY);

  const run = (t) => ctx.ejecutar(t, { ...estBase, mapa: null, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 }, matriz: estBase.mLienzo }, prof + 1);
  // rejilla
  const gx = [true, 'major', 'both', 'true'].includes(op.grid) || si(op.xmajorgrids) || op.xmajorgrids === true, gy = [true, 'major', 'both', 'true'].includes(op.grid) || si(op.ymajorgrids) || op.ymajorgrids === true;
  const gs = `gray!50, line width=0.4pt, ${est('grid style')},${est('major grid style')}`;
  const G = [];
  const menores = (l, n) => { const o = []; if (l.length > 1 && n > 0) { const h = (l[1] - l[0]) / (n + 1); for (let t = l[0] - (l[1] - l[0]); t <= l[l.length - 1] + (l[1] - l[0]); t += h) o.push(+t.toPrecision(10)); } return o; };
  const minX = logX ? xt0.concat(xt0.length ? [xt0[0] / 10] : []).flatMap((d) => [2, 3, 4, 5, 6, 7, 8, 9].map((q) => q * d)) : menores(xt0, +(op['minor x tick num'] ?? op['minor tick num'] ?? 0)), minY = logY ? yt0.concat(yt0.length ? [yt0[0] / 10] : []).flatMap((d) => [2, 3, 4, 5, 6, 7, 8, 9].map((q) => q * d)) : menores(yt0, +(op['minor y tick num'] ?? op['minor tick num'] ?? 0));
  if (op.grid === 'both' || op.grid === 'minor') { for (const x of minX.filter(enX)) G.push(`\\draw[gray!25, very thin,${est('minor grid style')}] ${P(CX(x), 0)} -- ${P(CX(x), H)};`); for (const y of minY.filter(enY)) G.push(`\\draw[gray!25, very thin,${est('minor grid style')}] ${P(0, CY(y))} -- ${P(W, CY(y))};`); }
  if (gx) for (const x of xt) G.push(`\\draw[${gs}] ${P(CX(x), 0)} -- ${P(CX(x), H)};`);
  if (gy) for (const y of yt) G.push(`\\draw[${gs}] ${P(0, CY(y))} -- ${P(W, CY(y))};`);
  const clipId = ctx.nuevoClip();
  ctx.elementos.push({ k: 'clip', id: clipId, segs: [['M', T(0, 0)], ['L', T(W, 0)], ['L', T(W, H)], ['L', T(0, H)], ['Z']] });
  if (op['axis background/.style']) run(`\\path[${op['axis background/.style']}] ${P(0, 0)} rectangle ${P(W, H)};`);
  run(G.join('\n'));

  // 3) ejes y marcas (debajo de las curvas, salvo «axis on top»)
  const Yc = LX === 'middle' ? Math.max(0, Math.min(H, CY(logY ? 10 ** Y0 : 0))) : LX === 'top' ? (revY ? CY(10 ** 0 && (logY ? 10 ** Y0 : Y0)) : H) : (revY && LX === 'box' ? 0 : 0);
  const Xc = LY === 'middle' ? Math.max(0, Math.min(W, CX(logX ? 10 ** X0 : 0))) : LY === 'right' ? W : 0;
  const yEjeX = LX === 'top' ? H : Yc;
  const als = `${est('axis line style')}`;
  const ejes = () => {
    const A = [], sinFlecha = op['ejes sin flecha'] || /(^|,)\s*-\s*(,|$)/.test(als), fl = sinFlecha ? '' : '-stealth', ts = `gray, line width=0.3pt,${est('tick style')},${est('every tick')},${est('major tick style')}`;
    if (LX === 'box' && LY === 'box') A.push(`\\draw[${als}] ${P(0, 0)} rectangle ${P(W, H)};`);
    else {
      if (LX === 'box') A.push(`\\draw[${als}] ${P(0, 0)} -- ${P(W, 0)} ${P(0, H)} -- ${P(W, H)};`); else if (LX !== 'none') A.push(`\\draw[${fl},${als},${est('x axis line style')}] ${revX ? P(W, yEjeX) : P(0, yEjeX)} -- ${revX ? P(0, yEjeX) : P(W, yEjeX)};`);
      if (LY === 'box') A.push(`\\draw[${als}] ${P(0, 0)} -- ${P(0, H)} ${P(W, 0)} -- ${P(W, H)};`); else if (LY !== 'none') A.push(`\\draw[${fl},${als},${est('y axis line style')}] ${revY ? P(Xc, H) : P(Xc, 0)} -- ${revY ? P(Xc, 0) : P(Xc, H)};`);
    }
    const tk = (l, e, z) => { for (const v of l) {
      const x = e === 'x' ? CX(v) : CY(v), L = LARGO * z, caja = e === 'x' ? LX === 'box' : LY === 'box', q = e === 'x' ? yEjeX : Xc, M = e === 'x' ? H : W;
      const F = (a) => (e === 'x' ? P(x, a) : P(a, x));
      if (caja) A.push(`\\draw[${ts}] ${F(0)} -- ${F(L)} ${F(M)} -- ${F(M - L)};`); else if ((e === 'x' ? LX : LY) !== 'none') A.push(`\\draw[${ts}] ${F(q - L / 2)} -- ${F(q + L / 2)};`);
    } };
    tk(xt, 'x', 1); tk(yt, 'y', 1);
    if (+(op['minor tick num'] ?? op['minor x tick num'] ?? 0) || logX) tk(minX.filter(enX), 'x', 0.6); if (+(op['minor tick num'] ?? op['minor y tick num'] ?? 0) || logY) tk(minY.filter(enY), 'y', 0.6);
    run(A.join('\n'));
  };
  const encima = op['axis on top'] != null && op['axis on top'] !== 'false';
  if (!encima) ejes();

  // 4) curvas y órdenes sueltas, en su orden
  ctx.nodos.set('current axis', { x: T(W / 2, H / 2).x, y: T(W / 2, H / 2).y, w: W, h: H, os: 0, forma: 'rectangle', anclas: { origin: { x: CX(0) - W / 2, y: CY(0) - H / 2 }, 'right of origin': { x: W / 2, y: CY(0) - H / 2 }, 'left of origin': { x: -W / 2, y: CY(0) - H / 2 }, 'above origin': { x: CX(0) - W / 2, y: H / 2 }, 'below origin': { x: CX(0) - W / 2, y: -H / 2 }, 'outer north': { x: 0, y: H / 2 + 12 }, 'outer south': { x: 0, y: -H / 2 - 28 } } });
  const clips = op.clip === 'false' ? estBase.clips || [] : [...(estBase.clips || []), clipId];
  const eD = { ...estBase, ex: { x: 1, y: 0 }, ey: { x: 0, y: 1 }, matriz: estBase.mLienzo, clips,
    mapa: { x: (v) => CX(logX ? v : v) / ctx.PT_CM, y: (v) => CY(v) / ctx.PT_CM, ux: Math.abs(CX(logX ? 10 : 1) - CX(logX ? 1 : 0)), uy: Math.abs(CY(logY ? 10 : 1) - CY(logY ? 1 : 0)) }, relCs: (a, b) => T(a * W, b * H) };
  const limpiar = (t) => dividirComas(t || '').filter((o) => { const k = igualEn(o); return !PROPIAS.test((k < 0 ? o : o.slice(0, k)).trim()); }).join(',');
  const estilos = new Map();
  const nBar = planos.filter((p) => barras(p)).length; let iBar = 0;
  const sinRecorte = (desde) => { for (const el of ctx.elementos.slice(desde)) if (el.k === 'nodo') el.est.clips = estBase.clips || []; };
  const capaFondo = ctx.elementos.length;
  let nFondo = 0;
  for (const paso of pasos) {
    const n0 = ctx.elementos.length;
    if (paso.txt) { ctx.ejecutar(paso.txt.replace(/axis description cs:|rel axis cs:/g, 'rel axis cs:'), eD, prof + 1); sinRecorte(n0); continue; }
    const pl = paso.pl;
    const estilo = [est('every axis plot'), pl.ciclo != null ? CICLO[pl.ciclo % CICLO.length] : '', limpiar(pl.opc)].filter(Boolean).join(',');
    estilos.set(pl, estilo);
    if (pl.entre) { const el = entreCurvas(pl, estilo); if (el) { ctx.elementos.splice(capaFondo + nFondo, 0, el); nFondo++; } continue; }
    const e = ctx.estiloDe({ ...eD, mapa: null }, estilo, 'camino');
    const pb = barras(pl);
    if (pb) { dibujarBarras(pl, e, pb); sinRecorte(n0); continue; }
    const tramos = [[]];
    for (const p of pl.pts) {
      const X = CX(p.x), Y = CY(p.y);
      if (Number.isFinite(X) && Number.isFinite(Y)) tramos[tramos.length - 1].push(T(Math.max(-9e3, Math.min(9e3, X)), Math.max(-9e3, Math.min(9e3, Y))));
      else if (tramos[tramos.length - 1].length) tramos.push([]);
    }
    const segs = [], tipo = Object.keys(pl.local).find((k) => /^(const plot|ycomb|xcomb)/.test(k));
    const y0 = Math.max(0, Math.min(H, CY(logY ? 10 ** Y0 : 0)));
    for (const t of tramos) {
      if (!t.length) continue;
      if (tipo === 'ycomb') { for (const p of t) segs.push(['M', { x: p.x, y: T(0, y0).y }], ['L', p]); continue; }
      segs.push(['M', t[0]]);
      if (/^const plot/.test(tipo || '')) t.slice(1).forEach((p, k) => { segs.push(...(/right/.test(tipo) ? [['L', { x: t[k].x, y: p.y }]] : /mid/.test(tipo) ? [['L', { x: (t[k].x + p.x) / 2, y: t[k].y }], ['L', { x: (t[k].x + p.x) / 2, y: p.y }]] : [['L', { x: p.x, y: t[k].y }]]), ['L', p]); });
      else if (e.liso && t.length > 2) ctx.suave(segs, t, e.tension); else for (const p of t.slice(1)) segs.push(['L', p]);
      if (pl.cerrado) { const b = T(0, y0).y; segs.push(['L', { x: t[t.length - 1].x, y: b }], ['L', { x: t[0].x, y: b }], ['Z']); }
    }
    if (e.nombreCamino) ctx.caminosNombrados.set(e.nombreCamino, segs);
    const dib = e.dibujar === 'ninguno' ? null : 'draw';
    if (segs.length && !e.soloMarcas && (dib || e.rellenar || e.patron)) {
      if (e.decorar && e.decor && e.decor.nombre && e.decor.nombre !== 'markings') ctx.elementos.push({ k: 'camino', segs: ctx.decorarSegs(segs, e.decor), est: ctx.resumenCamino({ ...e, clips }, dib), flechas: true });
      else ctx.elementos.push({ k: 'camino', segs, est: ctx.resumenCamino({ ...e, clips, dibujar: dib ? e.dibujar || 'actual' : 'ninguno' }, dib), flechas: true });
      for (const ac of e.acciones || []) if (ac.decor !== false) { const d = ac.decor || e.decor; if (d && d.nombre === 'markings') ctx.dibujarMarcas(segs, d, { ...e, clips }, prof); }
    }
    if (e.marca) for (const t of tramos) t.forEach((p, k) => { const cada = numero(pl.local['mark repeat'] || '1'); if (k % cada === 0 && enCaja(p)) ctx.ponerMarca(p, { ...e, clips: estBase.clips || [] }); });
    if (pl.local['nodes near coords'] != null || op['nodes near coords'] != null) for (const p of pl.pts) if (enX(p.x) && enY(p.y)) ctx.crearNodo({ ...estBase, color: e.color }, `above, ${pl.local['every node near coord/.append style'] || op['every node near coord/.append style'] || ''}`, null, p.meta || `$${formato(+p.y.toPrecision(4))}$`, T(CX(p.x), CY(p.y) + (e.marca ? 1 : 0)));
    nodosDe(pl, tramos.flat(), e);
  }
  function enCaja(p) { const a = T(0, 0), b = T(W, H); return p.x >= Math.min(a.x, b.x) - 0.1 && p.x <= Math.max(a.x, b.x) + 0.1 && p.y >= Math.min(a.y, b.y) - 0.1 && p.y <= Math.max(a.y, b.y) + 0.1; }
  /** «node[pos=0.8, above] {…}» detrás de un \addplot. */
  function nodosDe(pl, pts, e) {
    let t = (pl.nodos || '').trim(), j = 0;
    if (!t || pts.length < 1) return;
    const R = pts.length > 1 ? ctx.recorrido(pts) : { L: 0, en: () => ({ ...pts[0], ux: 1, uy: 0 }) };
    while (j < t.length) {
      j = saltar(t, j);
      const c = /^(node|coordinate)\b/.exec(t.slice(j)); if (!c) break;
      j += c[0].length; let o = '', nom = null;
      for (;;) { j = saltar(t, j); const q = opcEn(t, j); if (q) { o += (o ? ',' : '') + q.txt; j = q.fin; continue; } if (t[j] === '(') { const p = parEn(t, j); nom = p.txt.trim(); j = p.fin; continue; } break; }
      const g = c[1] === 'node' ? grupoEn(t, j) : null; if (g) j = g.fin;
      const e1 = ctx.estiloDe({ ...e, pos: null }, o, 'nodo');
      const q = R.en(R.L * (e1.pos ?? 1));
      let a = Math.atan2(q.uy, q.ux) * 180 / Math.PI; if (a > 90) a -= 180; else if (a < -90) a += 180;
      ctx.crearNodo({ ...e, clips: estBase.clips || [], decorar: false, acciones: null, marca: null, inclinado: false }, (c[1] === 'coordinate' ? 'coordinate,' : '') + (e1.inclinado ? `rotate=${a.toFixed(2)},` : '') + o, nom, g ? g.txt : '', { x: q.x, y: q.y });
    }
  }
  function dibujarBarras(pl, e, eje) {
    const av = pl.local['bar width'] ?? op['bar width'], uni = eje === 'y' ? W / (X1 - X0) : H / (Y1 - Y0);
    const bw = av ? (/[a-z]/.test(av) ? med(av) : numero(av) * uni) : Math.min(10, uni * 0.8 / Math.max(1, nBar)), sep = typeof op[`${eje}bar`] === 'string' ? med(op[`${eje}bar`]) : 2;
    const des = nBar > 1 && !(op['ybar stacked'] != null) ? (iBar - (nBar - 1) / 2) * (bw + sep) : 0; iBar++;
    const z = eje === 'y' ? Math.max(0, Math.min(H, CY(0))) : Math.max(0, Math.min(W, CX(0)));
    const eB = { ...e, clips: [...(estBase.clips || []), clipId], marca: null };
    if (pl.ciclo != null && !eB.rellenar) { eB.rellenar = eB.color.map((v) => v * 0.3 + 255 * 0.7); eB.rellenoExplicito = true; }
    for (const p of pl.pts) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const [a, b] = eje === 'y' ? [[CX(p.x) + des - bw / 2, z], [CX(p.x) + des + bw / 2, CY(p.y)]] : [[z, CY(p.y) + des - bw / 2], [CX(p.x), CY(p.y) + des + bw / 2]];
      ctx.elementos.push({ k: 'camino', segs: [['M', T(...a)], ['L', T(b[0], a[1])], ['L', T(...b)], ['L', T(a[0], b[1])], ['Z']], est: ctx.resumenCamino(eB, 'draw'), flechas: false });
      if (pl.local['nodes near coords'] != null || op['nodes near coords'] != null) ctx.crearNodo({ ...estBase, color: e.color }, `${eje === 'y' ? (p.y < 0 ? 'below' : 'above') : 'right'}, inner sep=2pt, font=\\small, ${op['every node near coord/.append style'] || ''}`, null, p.meta || `$${formato(+(eje === 'y' ? p.y : p.x).toPrecision(4))}$`, eje === 'y' ? T(CX(p.x) + des, CY(p.y)) : T(CX(p.x), CY(p.y) + des));
    }
  }
  function entreCurvas(pl, estilo) {
    const m = /^([\s\S]+?)\s+and\s+([\s\S]+)$/.exec(pl.entre.of || ''); if (!m) { aviso('fill between sin «of=A and B»'); return null; }
    const [A, B] = [m[1], m[2]].map((n) => { const c = ctx.caminosNombrados.get(n.trim()); if (!c) aviso(`No existe el camino «${n.trim()}» (name path)`); return c && ctx.aplanar(c, 24).flatMap((t) => t.pts); });
    if (!A || !B) return null;
    const sc = pl.entre['soft clip'], d = sc && /domain\s*=\s*([^,}]+)/.exec(sc), [a, b] = d ? rango(d[1]).map((v) => T(CX(v), 0).x) : [-Infinity, Infinity];
    const orden = (p) => (p[0].x <= p[p.length - 1].x ? p : p.slice().reverse());
    const corta = (p) => { const o = []; for (let k = 0; k < p.length; k++) { const q = p[k], r = p[k - 1]; if (r) for (const L of [a, b]) if ((r.x - L) * (q.x - L) < 0) o.push({ x: L, y: r.y + (q.y - r.y) * (L - r.x) / (q.x - r.x) }); if (q.x >= a - 1e-6 && q.x <= b + 1e-6) o.push(q); } return o; };
    const p1 = corta(orden(A)), p2 = corta(orden(B)).reverse(), pts = [...p1, ...p2];
    if (pts.length < 3) return null;
    const e = ctx.estiloDe({ ...eD, mapa: null }, estilo, 'camino');
    if (!e.rellenar && !e.patron) { e.rellenar = e.color; e.rellenoExplicito = true; }
    return { k: 'camino', segs: [['M', pts[0]], ...pts.slice(1).map((q) => ['L', q]), ['Z']], est: ctx.resumenCamino({ ...e, clips, dibujar: Array.isArray(e.dibujar) ? e.dibujar : 'ninguno' }, 'fill'), flechas: false };
  }
  if (encima) ejes();

  // 5) rótulos
  const fuenteMarca = `${est('ticklabel style')},${est('tick label style')},${est('every tick label')}`;
  const A = [];
  const caja = (t, o) => { const c = ctx.componerTexto(t, ctx.estiloDe({ ...estBase, ancla: null }, o, 'nodo')); return { w: c.w, h: c.alto + c.prof }; };
  let margenX = 0, margenY = 0;
  const dx0 = LX === 'middle' ? LARGO / 2 : 0, dy0 = LY === 'middle' ? LARGO / 2 : 0, arriba = LX === 'top';
  if (LX !== 'none') for (const x of xt) { const t = txtX(x); if (!t) continue; if (LX === 'middle' && LY === 'middle' && Math.abs(CX(x) - Xc) < 0.5 && yt.length) continue; const o = `${fuenteMarca},${est('xticklabel style')},${est('x tick label style')}`; const rot = /rotate\s*=\s*(-?[\d.]+)/.exec(o); const c = caja(t, o); margenX = Math.max(margenX, rot ? Math.abs(Math.sin(rot[1] * Math.PI / 180)) * c.w + c.h : c.h); A.push(`\\node[${arriba ? 'above' : 'below'},${o}] at ${P(CX(x), yEjeX + (arriba ? 1 : -1) * dx0)} {${t}};`); }
  if (LY !== 'none') for (const y of yt) { const t = txtY(y); if (!t) continue; if (LX === 'middle' && LY === 'middle' && Math.abs(CY(y) - Yc) < 0.5 && xt.length) continue; const o = `${fuenteMarca},${est('yticklabel style')},${est('y tick label style')}`; margenY = Math.max(margenY, caja(t, o).w); A.push(`\\node[${LY === 'right' ? 'right' : 'left'},${o}] at ${P(Xc + (LY === 'right' ? 1 : -1) * dy0, CY(y))} {${t}};`); }
  if (escala.x !== 1) A.push(`\\node[anchor=north east, inner sep=0pt] at ${P(W, -(margenX + 9))} {$\\cdot 10^{${Math.round(Math.log10(escala.x))}}$};`);
  if (escala.y !== 1) A.push(`\\node[anchor=south west, inner sep=1pt] at ${P(LY === 'right' ? W - 20 : Xc, H + 2)} {$\\cdot 10^{${Math.round(Math.log10(escala.y))}}$};`);
  const colocar = (e, texto, x, y, ancla, extra) => {
    let o = `${est('label style')},${est(`${e}label style`)},${est(`${e} label style`)},${est(`every axis ${e} label`)}`;
    const m = /(?:^|,)\s*at\s*=\s*\{\s*\(([^)]*)\)\s*\}/.exec(o);
    if (m) {
      o = o.replace(m[0], '');
      const tl = /ticklabel\*?\s*cs:\s*([\d.]+)/.exec(m[1]), oj = /current axis\.(right of|above) origin/.exec(m[1]), rl = /(?:axis description cs:|rel axis cs:)?\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/.exec(m[1]);
      if (tl) { const f = +tl[1]; if (e === 'x') { x = f * W; if (f > 0.9) y = yEjeX; } else { y = f * H; if (f > 0.9) x = Xc; } } else if (oj) { if (e === 'x') { x = W; y = yEjeX; } else { x = Xc; y = H; } } else if (rl) { x = +rl[1] * W; y = +rl[2] * H; }
      if (!/anchor|above|below|left|right/.test(o) && (tl || oj)) ancla = e === 'x' ? 'west' : 'south';
      if (e === 'y' && !/rotate/.test(o) && (oj || (tl && +tl[1] > 0.9))) extra = '';
    } else if (/(?:^|,)\s*(right|above|left|below)\s*(,|$)/.test(o) && (e === 'x' ? LX : LY) !== 'box') { if (e === 'x') { x = W; y = yEjeX; } else { x = Xc; y = H; extra = ''; } }
    const ls = op[`${e}label shift`]; if (ls) { if (e === 'x') y -= med(ls); else x -= med(ls); }
    A.push(`\\node[anchor=${ancla},${extra},${o}] at ${P(x, y)} {${texto}};`);
  };
  if (op.xlabel) { if (LX === 'middle') colocar('x', op.xlabel, W, Yc + 1, 'south east', ''); else colocar('x', op.xlabel, W / 2, arriba ? H + (margenX ? margenX + 6 + dx0 : 0) : -(margenX ? margenX + 6 + dx0 : 0), arriba ? 'south' : 'north', ''); }
  if (op.ylabel) { if (LY === 'middle') colocar('y', op.ylabel, Xc + 1, H, 'north west', ''); else colocar('y', op.ylabel, LY === 'right' ? W + (margenY ? margenY + 6 + dy0 : 0) : -(margenY ? margenY + 6 + dy0 : 0), H / 2, LY === 'right' ? 'north' : 'south', 'rotate=90'); }
  if (op.title) A.push(`\\node[above, yshift=${escala.y !== 1 ? 14 : arriba ? 12 : 4}pt,${est('title style')}] at ${P(W / 2, H)} {${op.title}};`);
  run(A.join('\n'));
  leyenda(planos, (p) => estilos.get(p) ?? p.opc);

  function leyenda(lista, estiloDePlano) {
    const L = lista.filter((p) => !p.olvida), txt = L.map((p, k) => ({ p, t: leyendaLista ? leyendaLista[k] : leyendas[k] })).filter((e) => e.t != null && e.t !== '');
    if (!txt.length) return;
    const ls = est('legend style') + ',' + est('every axis legend'), lo = opciones(ls), B = [];
    const nodo = `inner sep=0pt, ${lo.font ? `font=${lo.font}` : ''}`;
    const med2 = txt.map((e) => caja(e.t, nodo));
    const cols = lo['legend columns'] ?? op['legend columns'], nc = cols ? (+cols < 0 ? txt.length : Math.max(1, +cols)) : 1, nf = Math.ceil(txt.length / nc);
    const alto = Math.max(12.3, Math.max(...med2.map((m) => m.h)) + 2.5), ancho = Math.max(...med2.map((m) => m.w)) + 26, bw = ancho * nc + 6, bh = alto * nf + 3;
    let pos = String(op['legend pos'] || 'north east'), x, yT;
    const at = lo.at && /\(([^)]*)\)/.exec(lo.at);
    if (at) {
      const q = dividirComas(at[1].replace(/^.*cs:/, '')).map((v) => { try { return numero(v); } catch { return 0.5; } }), an = lo.anchor || 'north east';
      x = q[0] * W - (/east/.test(an) ? bw : /west/.test(an) ? 0 : bw / 2); yT = q[1] * H + (/north/.test(an) ? 0 : /south/.test(an) ? bh : bh / 2);
    } else if (/outer/.test(pos)) { x = 1.03 * W; yT = H; } else { x = /west/.test(pos) ? 0.02 * W : W * 0.98 - bw; yT = /south/.test(pos) ? 0.02 * H + bh : 0.98 * H; }
    const caj = dividirComas(ls).filter((o) => !/^(at|anchor|legend|cells|font|nodes|row sep|column sep|\/tikz|inner)/.test(o)).join(',');
    B.push(`\\draw[fill=white,${caj}] ${P(x, yT - bh)} rectangle ${P(x + bw, yT)};`);
    txt.forEach((e, n) => {
      const cx = x + 4 + (n % nc) * ancho, y = yT - 1.5 - alto * (Math.floor(n / nc) + 0.5), o = ctx.igualEn ? limpiar(estiloDePlano(e.p)) : '', bar = barras(e.p);
      if (bar || e.p.entre || e.p.local['area legend'] != null) B.push(`\\path[${o},mark=none${bar && e.p.ciclo != null && !/fill/.test(o) ? `,draw,fill=${/^[^,]+/.exec(o)[0]}!30` : bar ? ',draw' : e.p.entre && !/fill|pattern/.test(o) ? ',fill' : ''}] ${P(cx, y - 3)} rectangle ${P(cx + 17, y + 3)};`);
      else {
        if (!/only marks/.test(o) && !/draw\s*=\s*none/.test(o)) B.push(`\\draw[${o.replace(/smooth|name path[^,]*/g, '')},mark=none] ${P(cx, y)} -- ${P(cx + 17, y)};`); else if (/fill\s*=/.test(o) && !/only marks/.test(o)) B.push(`\\path[${o},mark=none] ${P(cx, y - 3)} rectangle ${P(cx + 17, y + 3)};`);
        if (/mark\s*=\s*(?!none)/.test(o) || /only marks/.test(o)) B.push(`\\draw[${o.replace(/smooth|name path[^,]*/g, '')}, only marks] plot coordinates {${P(cx + 8.5, y)}};`);
      }
      B.push(`\\node[anchor=west, ${nodo}] at ${P(cx + 20.5, y)} {${e.t}};`);
    });
    run(B.join('\n'));
  }

  // ── polaraxis ──
  function ejePolar() {
    const W2 = op.width ? longitud(op.width, 1) - 45 : 195, R = W2 / 2, B = [];
    const pls = [];
    for (const m of cuerpo.matchAll(/\\addplot\+?\s*(\[(?:[^\][]|\[[^\]]*\])*\])?\s*(coordinates\s*)?(\{[^;]*\})\s*;/g)) {
      const l = opciones((m[1] || '').slice(1, -1)), d = rango(l.domain ?? op.domain, [0, 360]), n = muestras(l.samples ?? op.samples, 73);
      try {
        const pts = m[2] ? listaPuntos(m[3]).map((c) => [numero(c[0]), numero(c[1])]) : (() => { const f = evaluador(m[3], ['x']); return Array.from({ length: n }, (_, k) => { const x = d[0] + (d[1] - d[0]) * k / (n - 1); return [x, f(x)]; }); })();
        pls.push({ pts, o: dividirComas((m[1] || '').slice(1, -1)).filter((x) => !PROPIAS.test(x.split('=')[0].trim())).join(',') || 'blue' });
      } catch (e) { aviso(e.message); }
    }
    const mx = op.ymax ? numero(op.ymax) : Math.max(1e-9, ...pls.flatMap((p) => p.pts.map((q) => Math.abs(q[1])))) * 1.0001, b = 10 ** Math.floor(Math.log10(mx / 3)), q = mx / 3 / b, paso = (q >= 5 ? 5 : q >= 2 ? 2 : 1) * b;
    for (let a = 0; a < 360; a += 30) B.push(`\\draw[gray!50, thin] (0,0) -- (${a}:${R}pt); \\node[font=\\small, inner sep=0pt] at (${a}:${R + 11}pt) {$${a}^\\circ$};`);
    for (let r = paso; r <= mx * 1.001; r += paso) B.push(`\\draw[gray!50, thin] (0,0) circle (${r / mx * R}pt); \\node[font=\\footnotesize, anchor=north] at (${r / mx * R}pt,0) {$${+r.toPrecision(4)}$};`);
    B.push(`\\draw (0,0) circle (${R}pt);`);
    for (const p of pls) B.push(`\\draw[${p.o}] plot coordinates {${p.pts.map(([a, r]) => `(${(a + (r < 0 ? 180 : 0)).toFixed(3)}:${(Math.abs(r) / mx * R).toFixed(3)}pt)`).join(' ')}};`);
    if (op.title) B.push(`\\node[above] at (0,${R + 18}pt) {${op.title}};`);
    ctx.ejecutar(B.join('\n'), { ...estBase }, prof + 1);
  }

  // ── \addplot3 ──
  function eje3d() {
    const v = /^\s*\{?\s*(-?[\d.]+)\s*\}?\s*\{?\s*(-?[\d.]+)\s*\}?/.exec(String(op.view || '{25}{30}').replace(/\}\s*\{/, ' ')) || [0, 25, 30];
    const az = +v[1] * Math.PI / 180, el = +v[2] * Math.PI / 180;
    const D = planos.filter((p) => p.tres).flatMap((p) => p.pts).filter((p) => Number.isFinite(p.z)), L = {};
    for (const e of ['x', 'y', 'z']) { const q = D.map((p) => p[e]); let a = op[`${e}min`] != null ? numero(op[`${e}min`]) : q.reduce((x, y) => Math.min(x, y), Infinity), b = op[`${e}max`] != null ? numero(op[`${e}max`]) : q.reduce((x, y) => Math.max(x, y), -Infinity); if (!(b - a > 1e-9)) { a -= 1; b += 1; } else if (e === 'z') { const d = (b - a) * 0.1; if (op.zmin == null) a -= d; if (op.zmax == null) b += d; } L[e] = [a, b]; }
    const centro = /middle|center/.test(op['axis lines'] || '');
    if (centro) for (const e of ['x', 'y', 'z']) { L[e][0] = Math.min(0, L[e][0]); L[e][1] = Math.max(0, L[e][1]); }
    const N = (p) => ['x', 'y', 'z'].map((e) => (p[e] - L[e][0]) / (L[e][1] - L[e][0]) - 0.5);
    const cruda = ([x, y, z]) => ({ x: x * Math.cos(az) + y * Math.sin(az), y: z * Math.cos(el) + (-x * Math.sin(az) + y * Math.cos(az)) * Math.sin(el), d: (-x * Math.sin(az) + y * Math.cos(az)) * Math.cos(el) - z * Math.sin(el) });
    const esq = []; for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) esq.push(cruda([x, y, z]));
    const ex = [Math.min(...esq.map((p) => p.x)), Math.max(...esq.map((p) => p.x))], ey = [Math.min(...esq.map((p) => p.y)), Math.max(...esq.map((p) => p.y))];
    const W3 = (op.width ? longitud(op.width, 1) : 240) - 45, H3 = (op.height ? longitud(op.height, 1) : op.width ? longitud(op.width, 1) * 207 / 240 : 207) - 45;
    const Q = (n) => { const c = cruda(n); return { x: (c.x - ex[0]) / (ex[1] - ex[0]) * W3, y: (c.y - ey[0]) / (ey[1] - ey[0]) * H3, d: c.d }; };
    const C = (p) => { const q = Q(N(p)); return { ...aplicar(estBase.mLienzo, q), d: q.d }; }, S = (n) => { const q = Q(n); return `(${q.x.toFixed(2)}pt,${q.y.toFixed(2)}pt)`; };
    const B = [], sx = Math.sin(az) >= 0 ? 0.5 : -0.5, sy = Math.cos(az) >= 0 ? -0.5 : 0.5; // esquina más cercana: x=sx, y=sy
    const tic = (e) => { const t = op[`${e}tick`]; if (t === '\\empty' || t === '' || op.ticks === 'none') return []; if (typeof t === 'string') return ctx.expandirLista(t).map(numero); const [a, b] = L[e], h = (b - a) / 3 * 0.98, q = 10 ** Math.floor(Math.log10(h)), r = h / q, p = (r >= 5 ? 5 : r >= 2 ? 2 : 1) * q, o = []; for (let k = Math.ceil(a / p - 1e-6) * p; k <= b + 1e-9; k += p) o.push(+k.toPrecision(8)); return o; };
    const oculta = si(op['hide axis']) || op['hide axis'] === true;
    if (!oculta && !centro) {
      B.push(`\\draw[thin] ${S([-sx, sy, -0.5])} -- ${S([-sx, -sy, -0.5])} -- ${S([sx, -sy, -0.5])} ${S([-sx, -sy, -0.5])} -- ${S([-sx, -sy, 0.5])} ${S([-sx, sy, 0.5])} -- ${S([-sx, -sy, 0.5])} -- ${S([sx, -sy, 0.5])};`);
      if (op.grid && op.grid !== 'none') for (const e of ['x', 'y', 'z']) for (const t of tic(e)) { const n = (t - L[e][0]) / (L[e][1] - L[e][0]) - 0.5; const g = e === 'x' ? [[n, sy, -0.5], [n, -sy, -0.5], [n, -sy, 0.5]] : e === 'y' ? [[sx, n, -0.5], [-sx, n, -0.5], [-sx, n, 0.5]] : [[sx, -sy, n], [-sx, -sy, n], [-sx, sy, n]]; B.push(`\\draw[gray!50, very thin] ${g.map(S).join(' -- ')};`); }
    }
    if (centro && !oculta) { const O = N({ x: 0, y: 0, z: 0 }); ['x', 'y', 'z'].forEach((e, k) => { const a = [...O], b = [...O]; a[k] = -0.5; b[k] = 0.56; B.push(`\\draw[-stealth] ${S(a)} -- ${S(b)} node[${e === 'z' ? 'above' : e === 'x' ? 'below' : 'right'}] {${op[`${e}label`] || ''}};`); }); }
    ctx.ejecutar(B.join('\n'), { ...estBase }, prof + 1);
    const quads = [], zd = [D.reduce((t, p) => Math.min(t, p.z), Infinity), D.reduce((t, p) => Math.max(t, p.z), -Infinity)];
    const mapa = Object.keys(op).concat(Object.values(op).filter((x) => typeof x === 'string')).map((k) => (/^colormap\/(.+)$/.exec(k) || [])[1]).find((k) => MAPAS[k]) || (typeof op.colormap === 'string' && MAPAS[op['colormap name']] ? op['colormap name'] : 'hot');
    const tono = (t) => { const M = MAPAS[mapa], x = Math.max(0, Math.min(0.99999, t)) * (M.length - 1), k = Math.floor(x), f = x - k; return M[k].map((c, q) => c * (1 - f) + M[k + 1][q] * f); };
    for (const pl of planos) {
      const e = ctx.estiloDe({ ...estBase, clips: estBase.clips || [] }, [pl.ciclo != null && !pl.malla ? CICLO[pl.ciclo % 8] : '', limpiar(pl.opc)].join(','), 'camino');
      if (pl.malla) {
        const surf = pl.local.surf != null || op.surf != null, M = pl.malla, plano = pl.local.shader === 'interp' || pl.local.shader === 'flat' || op.shader === 'interp';
        for (let b = 0; b + 1 < M.length; b++) for (let a = 0; a + 1 < M[b].length; a++) {
          const q = [M[b][a], M[b][a + 1], M[b + 1][a + 1], M[b + 1][a]]; if (q.some((p) => !Number.isFinite(p.z))) continue;
          const zc = Math.max(L.z[0], Math.min(L.z[1], (q[0].z + q[1].z + q[2].z + q[3].z) / 4)), c = e.colorPuesto && !surf ? e.color : tono((zc - zd[0]) / (zd[1] - zd[0] || 1));
          const s2 = q.map((p) => C({ ...p, z: Math.max(L.z[0], Math.min(L.z[1], p.z)) }));
          const oc = c.map((x) => x * 0.8), eq = { ...e, lw: e.lw === 0.4 ? 0.2 : e.lw, dibujar: surf ? (plano ? c : pl.local['faceted color'] ? ctx.colorDe(pl.local['faceted color']) || oc : oc) : c, rellenar: surf ? (Array.isArray(e.rellenar) ? e.rellenar : c) : [255, 255, 255], rellenoExplicito: true, join: 'round' };
          quads.push({ d: s2.reduce((t, p) => t + p.d, 0) / 4, el: { k: 'camino', segs: [['M', s2[0]], ['L', s2[1]], ['L', s2[2]], ['L', s2[3]], ['Z']], est: ctx.resumenCamino(eq, 'filldraw'), flechas: false } });
        }
      } else if (pl.tres) {
        const pts = pl.pts.filter((p) => Number.isFinite(p.z)).map(C); if (!pts.length) continue;
        const segs = [['M', pts[0]]]; if (e.liso && pts.length > 2) ctx.suave(segs, pts, e.tension); else pts.slice(1).forEach((p) => segs.push(['L', p]));
        quads.push({ d: -99, el: { k: 'camino', segs, est: ctx.resumenCamino(e, 'draw'), flechas: true }, marcas: e.marca ? [pts, e] : null, solo: e.soloMarcas });
      }
    }
    quads.sort((a, b) => b.d - a.d).forEach((q) => { if (!q.solo) ctx.elementos.push(q.el); if (q.marcas) for (const p of q.marcas[0]) ctx.ponerMarca(p, q.marcas[1]); });
    const mapa3 = (x, y, z) => C({ x, y, z });
    for (const p of pasos) if (p.txt) { // \draw y \node con coordenadas (axis cs:x,y,z)
      const t = p.txt.replace(/\((?:axis cs:)?\s*([^(),:]+),([^(),:]+),([^(),:]+)\)/g, (_, a, b, c) => { try { const q = ctx.aplicar(ctx.invertir(estBase.mLienzo), mapa3(numero(a), numero(b), numero(c))); return `(${q.x.toFixed(2)}pt,${q.y.toFixed(2)}pt)`; } catch { return _; } });
      ctx.ejecutar(t, { ...estBase }, prof + 1);
    }
    const F = [];
    if (!oculta && !centro) {
      F.push(`\\draw[thin] ${S([-sx, sy, 0.5])} -- ${S([-sx, sy, -0.5])} -- ${S([sx, sy, -0.5])} -- ${S([sx, -sy, -0.5])} -- ${S([sx, -sy, 0.5])};`);
      const a = 0.045, R = (e, n) => (e === 'x' ? [n, sy * (1 + a * 2), -0.5] : e === 'y' ? [sx * (1 + a * 2), n, -0.5] : [-sx, sy, n]);
      for (const e of ['x', 'y', 'z']) {
        const lab = typeof op[`${e}ticklabels`] === 'string' ? ctx.expandirLista(op[`${e}ticklabels`]) : null; let w = 0;
        const izq = Q(R('x', 0)).x < Q([sx, sy, -0.5]).x;
        tic(e).forEach((t, k) => { const n = (t - L[e][0]) / (L[e][1] - L[e][0]) - 0.5; if (n < -0.501 || n > 0.501) return; const x = lab ? lab[k] ?? '' : `$${+t.toPrecision(5)}$`; w = Math.max(w, x.length); F.push(`\\node[anchor=${e === 'z' ? 'east' : (e === 'x') === izq ? 'north east' : 'north west'}, inner sep=1.5pt, font=\\small${e === 'z' ? ', xshift=-2pt' : ''}] at ${S(R(e, n))} {${x}};`); });
        if (op[`${e}label`]) F.push(`\\node[${e === 'z' ? `rotate=90, anchor=south, xshift=-${4 + 3.5 * Math.min(w - 2, 6)}pt` : `anchor=${(e === 'x') === izq ? 'north east' : 'north west'}, yshift=-9pt, xshift=${(e === 'x') === izq ? -8 : 8}pt`}] at ${S(R(e, 0))} {${op[`${e}label`]}};`);
      }
    }
    if (op.title) F.push(`\\node[above, yshift=4pt] at (${W3 / 2}pt,${H3}pt) {${op.title}};`);
    ctx.ejecutar(F.join('\n'), { ...estBase }, prof + 1);
    function limpiar(t) { return dividirComas(t || '').filter((o) => { const k = igualEn(o); return !PROPIAS.test((k < 0 ? o : o.slice(0, k)).trim()); }).join(','); }
  }
}
