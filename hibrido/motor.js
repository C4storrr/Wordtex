// Híbrido · un solo video filmado con varios motores. Cada escena dice con cuál se filma (maqueta, bloques, retro3d o taller);
// la voz es el reloj de todas, y el híbrido pone los cortes entre motores, la pantalla partida, el recuadro, los subtítulos y la mezcla del sonido.
// Cada motor sigue haciendo lo suyo: el híbrido le pasa su parte del guion y le pide sus cuadros con pintar(ctx, comp, t, w, h).
(function () {
  'use strict';
  const { min, max, abs, round, ceil, sqrt, log } = Math;
  const MOTORES = { maqueta: 'Maqueta', bloques: 'Bloques', retro3d: 'Retro3D', taller: 'Taller' };
  const DURA = { maqueta: 'dur', retro3d: 'dur', bloques: 'dura', taller: 'dura' };   // con qué clave fija cada motor lo que dura una escena
  const FORMATOS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
  const ALIAS = { vertical: '9:16', horizontal: '16:9', cuadrado: '1:1' }, NOMBRES = { '9:16': 'vertical', '16:9': 'horizontal', '1:1': 'cuadrado' };
  const CORTES = { seco: 0, fundido: 0.4, negro: 0.6, blanco: 0.5, barrido: 0.45, papel: 0.6, pixel: 0.6, tele: 0.6, zoom: 0.45 };
  const LUGARES = ['abajo', 'arriba', 'izquierda', 'derecha', 'recuadro'], ESQUINAS = ['arriba-derecha', 'arriba-izquierda', 'abajo-derecha', 'abajo-izquierda'];
  const CLAVES = { guion: ['titulo', 'formato', 'motor', 'motores', 'escenas', 'srt', 'subtitulos', 'corte', 'cola', 'sonido', 'voz', 'reparto', 'narrador', 'nota'], con: ['motor', 'lugar', 'parte', 'esquina'] };
  const RITMO = 24;
  const obj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const clamp = (v, a, b) => min(b, max(a, v)), lerp = (a, b, u) => a + (b - a) * u, suave = (u) => u * u * (3 - 2 * u), r3 = (v) => round(v * 1000) / 1000;
  const VOZ = () => window.MaquetaVoz;

  // ── Rectángulos: el motor principal y la capa (pantalla partida o recuadro), en píxeles del video ──
  function rects(W, H, lugar, parte, esquina) {
    if (!lugar) return [[0, 0, W, H], null];
    if (lugar === 'recuadro') { const s = round(min(W, H) * clamp(parte ?? 0.42, 0.2, 0.6)), mx = round(W * 0.045), my = round(H > W ? H * 0.085 : H * 0.06), [v, h] = (esquina || 'arriba-derecha').split('-'); return [[0, 0, W, H], [h === 'izquierda' ? mx : W - mx - s, v === 'abajo' ? H - my - s - round(H * (H > W ? 0.12 : 0.05)) : my, s, s]]; }
    const p = clamp(parte ?? 0.5, 0.25, 0.75);
    if (lugar === 'abajo') { const a = round(H * (1 - p)); return [[0, 0, W, a], [0, a, W, H - a]]; }
    if (lugar === 'arriba') { const a = round(H * p); return [[0, a, W, H - a], [0, 0, W, a]]; }
    if (lugar === 'derecha') { const a = round(W * (1 - p)); return [[0, 0, a, H], [a, 0, W - a, H]]; }
    const a = round(W * p); return [[a, 0, W - a, H], [0, 0, a, H]];
  }
  const cerca = (r) => Object.keys(FORMATOS).reduce((m, k) => (abs(log(FORMATOS[k][0] / FORMATOS[k][1]) - log(r)) < abs(log(FORMATOS[m][0] / FORMATOS[m][1]) - log(r)) ? k : m), '9:16');

  function compilar(G, opc = {}) {
    const avisos = [], avisa = (donde, texto, grave) => { if (avisos.length < 80 && !avisos.some((a) => a.donde === donde && a.texto === texto)) avisos.push({ donde, texto, grave: !!grave }); };
    if (!obj(G) || !Array.isArray(G.escenas) || !G.escenas.length) throw new Error('el guion necesita "escenas": una lista con al menos una escena.');
    for (const k of Object.keys(G)) if (!CLAVES.guion.includes(k)) avisa('Guion', `no conozco "${k}". Lo que vale para todo un motor va en "motores": { "maqueta": { … } }.`);
    const fk = ALIAS[G.formato] || (FORMATOS[G.formato] ? G.formato : null); if (G.formato != null && !fk) avisa('Guion', `"formato" es "9:16", "16:9" o "1:1" (también vertical, horizontal o cuadrado). Uso 9:16.`);
    const F = fk || '9:16', [W, H] = FORMATOS[F], M = obj(G.motores) ? G.motores : {};
    for (const m of Object.keys(M)) if (!MOTORES[m]) avisa('Motores', `no conozco el motor «${m}»: ${Object.keys(MOTORES).join(', ')}.`);
    if (!VOZ()) throw new Error('no se cargaron los archivos de la maqueta (voz.js): el híbrido los usa para la voz.');

    // 1. Escenas: con qué motor, qué se dice y qué va al lado
    const E = []; let ant = MOTORES[G.motor] ? G.motor : null, conAnt = null;
    G.escenas.forEach((e0, i) => {
      const dn = `Escena ${i + 1}${obj(e0) && typeof e0.nombre === 'string' && e0.nombre ? ` (${e0.nombre})` : ''}`;
      if (!obj(e0)) { avisa(dn, 'cada escena es un objeto { … }.', true); return; }
      const m = e0.motor == null ? ant : e0.motor;
      if (!MOTORES[m]) { avisa(dn, e0.motor == null ? 'falta "motor": maqueta, bloques, retro3d o taller.' : `no conozco el motor «${e0.motor}»: maqueta, bloques, retro3d o taller.`, true); return; }
      if (!window[MOTORES[m]]) { avisa(dn, `no se cargaron los archivos del motor «${m}». Recarga la página.`, true); return; }
      ant = m; const src = { ...e0 }; delete src.motor; delete src.con;
      const d = e0.dice, enPasos = m === 'taller' && Array.isArray(e0.pasos) ? e0.pasos.flatMap((p) => (obj(p) ? Object.entries(p).flatMap(([k, v]) => (k === 'dice' && typeof v === 'string' ? [v] : (Array.isArray(v) ? v : [v]).filter((x) => obj(x) && typeof x.di === 'string').map((x) => x.di))) : [])) : [];   // en el taller los diálogos van dentro de los pasos
      const texto = [typeof d === 'string' ? d : Array.isArray(d) ? d.map((x) => (obj(x) && typeof x.di === 'string' ? x.di : '')).join(' ') : '', ...enPasos].filter(Boolean).join(' ');
      if ((m === 'maqueta' || m === 'retro3d') && Array.isArray(d)) src.dice = texto;   // estos dos motores narran: una sola frase
      const otra = DURA[m] === 'dur' ? 'dura' : 'dur'; if (otra in src) { if (!(DURA[m] in src)) src[DURA[m]] = src[otra]; delete src[otra]; }
      let con = null;
      if (e0.con === 'sigue') { if (conAnt) con = { ...conAnt, sigue: true }; else avisa(dn, '"con": "sigue" necesita que la escena anterior tenga "con".'); }
      else if (obj(e0.con)) {
        const c = e0.con, cm = c.motor;
        if (!MOTORES[cm] || !window[MOTORES[cm]]) avisa(dn, `"con" necesita "motor": maqueta, bloques, retro3d o taller.`, true);
        else {
          const lugar = c.lugar == null ? 'abajo' : c.lugar; if (!LUGARES.includes(lugar)) avisa(dn, `"con.lugar" es ${LUGARES.join(', ')}. Uso abajo.`);
          if (c.esquina != null && !ESQUINAS.includes(c.esquina)) avisa(dn, `"con.esquina" es ${ESQUINAS.join(', ')}.`);
          const s = { ...c }; for (const k of CLAVES.con) delete s[k]; if ('dice' in s) { avisa(dn, '"con" no lleva "dice": la voz es de la escena principal.'); delete s.dice; }
          const o2 = DURA[cm] === 'dur' ? 'dura' : 'dur'; if (o2 in s) { if (!(DURA[cm] in s)) s[DURA[cm]] = s[o2]; delete s[o2]; }
          con = { m: cm, lugar: LUGARES.includes(lugar) ? lugar : 'abajo', parte: num(c.parte), esquina: ESQUINAS.includes(c.esquina) ? c.esquina : null, src: s, sigue: false };
        }
      } else if (e0.con != null) avisa(dn, '"con" es { "motor": …, "lugar": "abajo", … } o "sigue".');
      conAnt = con; E.push({ i, dn, nombre: typeof e0.nombre === 'string' ? e0.nombre : `Escena ${i + 1}`, m, src, texto, d0: d, con, dura: num(e0.dura ?? e0.dur) });
    });
    if (!E.length) throw new Error((avisos.find((a) => a.grave) || { texto: 'ninguna escena se puede filmar.' }).texto);

    // 2. La voz es el reloj: cuándo empieza y acaba cada escena y cada palabra (de un .srt, de la voz o estimado)
    const V = VOZ(), dichos = E.map((e) => V.trozos(e.texto)), hablado = dichos.some((d) => d.length), vz = opc.voz || null;
    let R = null, modo = 'estimada';
    if (hablado && G.srt) { const S = typeof G.srt === 'string' ? V.leerSRT(G.srt) : Array.isArray(G.srt) ? G.srt.filter((x) => obj(x) && num(x.desde) != null && num(x.hasta) != null && typeof x.texto === 'string') : []; R = S.length ? V.porSRT(dichos, S, vz ? vz.dur : 0) : null; if (R) modo = 'srt'; else avisa('Voz', 'el "srt" no coincide con lo que dicen las escenas: uso un ritmo estimado.'); }
    if (!R && hablado && vz && vz.hay) { R = V.porPausas(dichos, vz); if (R) modo = 'voz'; }
    let t = 0;
    E.forEach((e, k) => {
      if (R) { const r = R[k]; if (r) { e.ini = r.A; e.fin = r.B; e.pal = r.pal.map((q) => ({ ...q, a: q.a + r.A, b: q.b + r.A })); } else { e.ini = e.fin = t; e.pal = []; if (e.texto.trim() === '') avisa(e.dn, 'no tiene "dice": con voz no le queda tiempo. Escribe lo que se dice o júntala con la de al lado.'); } t = e.fin; return; }
      e.ini = t; const d = dichos[k];
      if (d.length) { const P = V.estima(d, 0.25); e.pal = P.map((q) => ({ ...q, a: q.a + t, b: q.b + t })); e.fin = t + max(P[P.length - 1].b + 0.35, e.dura || 0); } else { e.pal = []; e.fin = t + (e.dura || 2.5); }
      t = e.fin;
    });
    const ult = E[E.length - 1], ultPal = E.flatMap((e) => e.pal).pop(), cola = num(G.cola) ?? 0.6;
    ult.fin = max(ult.fin, ultPal ? ultPal.b + cola : 0, vz && vz.dur ? vz.dur + 0.15 : 0); const dur = ult.fin;
    const vivas = E.filter((e) => e.fin - e.ini > 0.04); vivas.forEach((e, k) => { e.k = k; });

    // 3. Tramos: escenas seguidas con el mismo motor y la misma forma de pantalla
    const forma = (e) => (e.con && e.con.lugar !== 'recuadro' ? `${e.con.lugar}:${e.con.parte ?? ''}` : 'entera'), T = [];
    for (const e of vivas) { const k = e.m + '|' + forma(e), u = T[T.length - 1]; if (u && u.k === k) u.E.push(e); else T.push({ k, m: e.m, E: [e], lugar: e.con && e.con.lugar !== 'recuadro' ? e.con.lugar : null, parte: e.con ? e.con.parte : null }); }
    T.forEach((q, n) => { q.n = n; q.ini = n ? q.E[0].ini : 0; q.fin = n < T.length - 1 ? T[n + 1].E[0].ini : dur; q.rect = rects(W, H, q.lugar, q.parte)[0]; q.fk = cerca(q.rect[2] / q.rect[3]); });
    T.forEach((q, n) => {
      if (!n) { q.corte = { tipo: 'seco', d: 0 }; return; }
      const c = q.E[0].src.corte ?? G.corte ?? 'fundido', tipo = typeof c === 'string' ? c : obj(c) ? c.tipo : null; delete q.E[0].src.corte;   // el corte entre motores lo hace el híbrido
      const ok = Object.prototype.hasOwnProperty.call(CORTES, tipo); if (!ok) avisa(q.E[0].dn, `corte «${tipo}» entre motores: ${Object.keys(CORTES).join(', ')}. Uso fundido.`);
      const d0 = obj(c) && num(c.dura) != null ? c.dura : CORTES[ok ? tipo : 'fundido']; q.corte = { tipo: ok ? tipo : 'fundido', d: clamp(d0, 0, 0.8 * min(q.fin - q.ini, T[n - 1].fin - T[n - 1].ini)) };
    });

    // 4. La parte del guion de cada motor: sus escenas, su formato y su trozo de voz (en segundos de su tramo)
    const subM = obj(G.subtitulos) || G.subtitulos == null || G.subtitulos === 'hibrido' ? 'hibrido' : G.subtitulos === 'motor' ? 'motor' : 'nada';
    if (!['hibrido', 'motor', 'nada'].includes(G.subtitulos ?? 'hibrido') && !obj(G.subtitulos)) avisa('Guion', '"subtitulos" es "hibrido" (unos para todo el video), "motor" (los de cada motor), "nada" o { "alto": 0.64 }.');
    const quitados = new Set();
    function arma(m, filas, fk, ini, conVoz, donde) {
      const base = obj(M[m]) ? { ...M[m] } : {}; for (const k of ['escenas', 'formato', 'srt', 'titulo']) if (k in base) { if (!quitados.has(m + k)) avisa('motores.' + m, `"${k}" lo pone el híbrido: lo quito.`); quitados.add(m + k); delete base[k]; }
      const g = { ...base, titulo: String(G.titulo || 'Video'), formato: m === 'bloques' || m === 'taller' ? NOMBRES[fk] : fk, escenas: filas.map((x) => x.s) };
      const P = conVoz ? filas.flatMap((x) => x.e.pal) : []; if (P.length) g.srt = P.map((q) => ({ desde: r3(max(0, q.a - ini)), hasta: r3(max(0.02, q.b - ini)), texto: q.w }));
      if (G.sonido === false) g.sonido = false;
      let comp; try { comp = window[MOTORES[m]].compilar(g, {}); } catch (x) { avisa(donde, `${m}: ${x.message}`, true); return null; }
      for (const a of comp.avisos || []) avisa(String(a.donde || '').replace(/^(?:\d+\.\s*)?Escena (\d+)/, (z, k) => (filas[k - 1] ? filas[k - 1].e.dn.replace(/ \(.*/, '') : z)) + ` · ${m}${conVoz ? '' : ' (al lado)'}`, a.texto, a.grave);
      if (!conVoz || subM !== 'motor') comp.subs = [];
      return comp;
    }
    for (const q of T) {
      const filas = q.E.map((e, j) => { const s = { ...e.src }, last = j === q.E.length - 1, P = e.pal;
        if (!P.length) s[DURA[q.m]] = r3((last ? q.fin : e.fin) - (j ? e.ini : q.ini));
        else if (last) { const sobra = q.fin - P[P.length - 1].b; if (DURA[q.m] === 'dur') s.cola = r3(max(num(s.cola) || 0, sobra)); else s.dura = r3(max(num(s.dura) || 0, q.fin - (j ? e.ini : q.ini))); }
        return { e, s }; });
      q.comp = arma(q.m, filas, q.fk, q.ini, true, q.E[0].dn);
    }

    // 5. Capas: lo que va al lado (pantalla partida) o en un recuadro, filmado por otro motor sin voz
    const L = [];
    for (const e of vivas) { if (!e.con) continue; const u = L[L.length - 1], pe = u && u.E[u.E.length - 1]; if (u && pe && pe.k === e.k - 1 && u.m === e.con.m && u.lugar === e.con.lugar && (e.con.sigue || u.parte === e.con.parte)) u.E.push(e); else L.push({ m: e.con.m, lugar: e.con.lugar, parte: e.con.parte, esquina: e.con.esquina, E: [e] }); }
    L.forEach((c, n) => {
      c.n = n; c.ini = c.E[0].k ? c.E[0].ini : 0; c.fin = c.E[c.E.length - 1].fin; c.rect = rects(W, H, c.lugar, c.parte, c.esquina)[1]; c.fk = cerca(c.rect[2] / c.rect[3]);
      const filas = []; c.E.forEach((e) => { const d = e.fin - (e.k ? e.ini : 0); if (e.con.sigue && filas.length) filas[filas.length - 1].s[DURA[c.m]] = r3(filas[filas.length - 1].s[DURA[c.m]] + d); else filas.push({ e, s: { ...e.con.src, [DURA[c.m]]: r3(d) } }); });
      c.comp = arma(c.m, filas, c.fk, c.ini, false, c.E[0].dn); c.tramos = T.filter((q) => q.ini < c.fin - 1e-3 && q.fin > c.ini + 1e-3).map((q) => q.n);
    });

    // 6. Subtítulos del híbrido: de dos a cuatro palabras, la que suena resaltada; en pantalla partida van en la costura
    const alto = H > W, base = obj(G.subtitulos) && num(G.subtitulos.alto) != null ? clamp(G.subtitulos.alto, 0.08, 0.94) : alto ? 0.64 : F === '1:1' ? 0.8 : 0.86;
    const limpio = (w) => w.replace(/[.,;:]+(["»”')]*)$/u, '$1'), subs = []; let cur = null; const maxP = alto ? 3 : 5;
    for (const e of vivas) e.pal.forEach((q) => { const u = cur && cur.pal[cur.pal.length - 1]; if (!cur || cur.e !== e.k || cur.pal.length >= maxP || u.p >= 1 || q.a - u.b > 0.45) { cur = { e: e.k, pal: [] }; subs.push(cur); } cur.pal.push({ w: limpio(q.w), a: q.a, b: q.b }); });
    subs.forEach((s, i) => { s.a = s.pal[0].a; const fin = s.pal[s.pal.length - 1].b + 0.3; s.b = i < subs.length - 1 ? min(subs[i + 1].pal[0].a, fin) : min(dur, fin); const q = T.find((x) => s.a >= x.ini && s.a < x.fin) || T[0]; s.y = q.lugar === 'abajo' ? q.rect[3] / H - 0.022 : q.lugar === 'arriba' ? q.rect[1] / H + 0.022 : base; });   // en la costura, un poco hacia la parte del que habla

    // 7. Lo que la página necesita: escenas con sus planos, avisos y el texto para la voz
    const escenas = vivas.map((e) => { const q = T.find((x) => x.E.includes(e)), j = q.E.indexOf(e), sc = q.comp && Array.isArray(q.comp.escenas) ? q.comp.escenas[j] : null, d = e.fin - (e.k ? e.ini : 0);
      const planos = sc && Array.isArray(sc.planos) && sc.planos.length && sc.planos.every((p) => num(p.ini) != null && num(p.fin) != null) ? sc.planos.map((p) => ({ ini: clamp(p.ini, 0, d), fin: clamp(p.fin, 0, d) })).filter((p) => p.fin - p.ini > 0.05) : [];
      return { i: e.i, nombre: `${e.nombre} · ${e.m}${e.con ? ' + ' + e.con.m : ''}`, ini: e.k ? e.ini : 0, dur: d, planos: planos.length ? planos : [{ ini: 0, fin: d }], corte: q.E[0] === e && q.n ? { tipo: q.corte.tipo } : null, pal: e.pal.map((p) => ({ ...p, a: p.a - (e.k ? e.ini : 0), b: p.b - (e.k ? e.ini : 0) })) }; });
    const paraVoz = E.flatMap((e) => (Array.isArray(e.d0) ? e.d0.filter(obj).map((x) => ({ quien: typeof x.quien === 'string' ? x.quien : '', di: x.di })) : [{ quien: '', di: e.texto }]));
    if (T.some((q) => !q.comp)) avisa('Video', 'algún motor no pudo filmar su parte: mira los avisos de arriba.', true);
    const usados = [...new Set([...T.map((q) => q.m), ...L.map((c) => c.m)])]; if (usados.length < 2) avisa('Guion', 'solo usas un motor: para eso es mejor abrir ese motor. El híbrido sirve para mezclarlos.');
    return { titulo: String(G.titulo || 'Video'), dur, ritmo: RITMO, fmt: { W, H, alto, nombre: F }, escenas, tramos: T, capas: L, subs: subM === 'hibrido' ? subs : [], subTam: obj(G.subtitulos) && num(G.subtitulos.tam) != null ? clamp(G.subtitulos.tam, 0.6, 1.6) : 1, avisos, hablado, modoVoz: modo, paraVoz, sonido: G.sonido !== false, palabras: vivas.flatMap((e) => e.pal), motores: usados };
  }

  // ── Dibujo: cada motor pinta su parte; el híbrido recorta, junta, corta y subtitula ──
  function subtitulo(g, C, t, w, h) {
    const s = C.subs.find((x) => t >= x.a && t < x.b); if (!s) return;
    const fs = round(C.subTam * (C.fmt.alto ? 72 : 60) * min(w, h) / 1080), sp = fs * 0.28; g.save(); g.font = `700 ${fs}px Poppins, system-ui, sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const A = s.pal.map((q) => g.measureText(q.w).width), filas = [[]]; let x = 0; s.pal.forEach((q, i) => { if (x && x + sp + A[i] > w * 0.86) { filas.push([]); x = 0; } x += (x ? sp : 0) + A[i]; filas[filas.length - 1].push(i); });
    const ap = suave(clamp((t - s.a) / 0.1, 0, 1)), y0 = s.y * h - (filas.length - 1) * fs * 0.6;
    filas.forEach((F, r) => { const ancho = F.reduce((z, i) => z + A[i], 0) + sp * (F.length - 1); let cx = (w - ancho) / 2; const cy = y0 + r * fs * 1.2;
      for (const i of F) { const q = s.pal[i], sig = s.pal[i + 1], ya = t >= q.a, hoy = ya && t < (sig ? sig.a : s.b), pop = hoy ? 1 + 0.12 * clamp(1 - (t - q.a) / 0.14, 0, 1) : 1, k = (0.86 + 0.14 * ap) * pop;
        g.save(); g.translate(cx + A[i] / 2, cy); g.scale(k, k); g.lineWidth = fs * 0.22; g.strokeStyle = '#15121c'; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = fs * 0.18; g.shadowOffsetY = fs * 0.05; g.strokeText(q.w, -A[i] / 2, 0); g.shadowColor = 'transparent'; g.fillStyle = hoy ? '#ffd84a' : '#ffffff'; g.fillText(q.w, -A[i] / 2, 0); g.restore(); cx += A[i] + sp; } });
    g.restore();
  }
  const dientes = Array.from({ length: 23 }, (_, i) => ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1);
  function cruza(g, a, b, u, tipo, w, h, mo) {   // el corte de un motor a otro: a es lo que sale, b lo que entra
    const e = suave(u), k = min(w, h) / 1080;
    if (tipo === 'fundido') { g.drawImage(a, 0, 0); g.globalAlpha = e; g.drawImage(b, 0, 0); g.globalAlpha = 1; return; }
    if (tipo === 'negro' || tipo === 'blanco') { g.drawImage(u < 0.5 ? a : b, 0, 0); g.fillStyle = tipo === 'negro' ? '#000' : '#fff'; g.globalAlpha = 1 - abs(u * 2 - 1); g.fillRect(0, 0, w, h); g.globalAlpha = 1; return; }
    if (tipo === 'barrido') { g.drawImage(a, -round(e * w), 0); g.drawImage(b, round(w - e * w), 0); return; }
    if (tipo === 'zoom') { const z = (s, c) => { g.save(); g.translate(w / 2, h / 2); g.scale(s, s); g.drawImage(c, -w / 2, -h / 2); g.restore(); }; z(1 + 0.3 * e, a); g.globalAlpha = e; z(1.25 - 0.25 * e, b); g.globalAlpha = 1; return; }
    if (tipo === 'pixel') { const n = max(1, round(lerp(1, 54 * k, 1 - abs(u * 2 - 1)))), c = mo.lienzo('px', max(1, ceil(w / n)), max(1, ceil(h / n))), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(u < 0.5 ? a : b, 0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, c.height, 0, 0, c.width * n, c.height * n); g.imageSmoothingEnabled = true; return; }
    if (tipo === 'tele') { const v = u < 0.5 ? u * 2 : (1 - u) * 2, sy = max(0.006, 1 - suave(min(1, v / 0.75))), sx = v > 0.75 ? max(0.012, 1 - (v - 0.75) / 0.25) : 1; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.scale(sx, sy); g.drawImage(u < 0.5 ? a : b, -w / 2, -h / 2); g.fillStyle = `rgba(255,255,255,${(min(1, v * 1.1) * 0.85).toFixed(3)})`; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); return; }
    if (tipo === 'papel') {   // papel rasgado que barre la pantalla
      const x0 = lerp(-0.12 * w, 1.12 * w, e), P = dientes.map((r, i) => [x0 + (r - 0.5) * 0.06 * w, (i / (dientes.length - 1)) * h]); g.drawImage(a, 0, 0);
      g.save(); g.beginPath(); g.moveTo(0, 0); P.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(0, h); g.closePath(); g.clip(); g.drawImage(b, 0, 0); g.restore();
      g.save(); g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = 16 * k; g.shadowOffsetX = 5 * k; g.strokeStyle = '#f6f0e2'; g.lineWidth = 11 * k; g.lineJoin = 'round'; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore(); return;
    }
    g.drawImage(u < 0.5 ? a : b, 0, 0);   // seco
  }

  class Motor {
    constructor() { this.M = new Map(); this.L = new Map(); }
    de(m) { let x = this.M.get(m); if (!x) { x = new window[MOTORES[m]].Motor(); this.M.set(m, x); } return x; }
    lienzo(k, w, h) { let c = this.L.get(k); if (!c) { c = document.createElement('canvas'); this.L.set(k, c); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; }
    panel(g, q, t, r, k) {   // pinta un motor llenando el rectángulo r (recorta lo que sobra, nunca deforma)
      const [x, y, rw, rh] = r, C = q.comp; if (!C || rw < 2 || rh < 2) { g.fillStyle = '#16161c'; g.fillRect(x, y, rw, rh); return; }
      const s = max(rw / C.fmt.W, rh / C.fmt.H), cw = max(2, round(C.fmt.W * s)), ch = max(2, round(C.fmt.H * s)), c = this.lienzo(k, cw, ch);
      this.de(q.m).pintar(c.getContext('2d'), C, clamp(t - q.ini, 0, max(0, C.dur - 0.02)), cw, ch); g.drawImage(c, round((cw - rw) / 2), round((ch - rh) / 2), rw, rh, x, y, rw, rh);
    }
    estado(g, C, q, t, w, h, k) {   // un tramo con sus capas, tal como se vería sin corte
      const sx = w / C.fmt.W, sy = h / C.fmt.H, R = (r) => { const x = round(r[0] * sx), y = round(r[1] * sy); return [x, y, round((r[0] + r[2]) * sx) - x, round((r[1] + r[3]) * sy) - y]; }, u = min(w, h) / 1080;
      this.panel(g, q, t, R(q.rect), 'p' + k);
      for (const c of C.capas) {
        if (!c.tramos.includes(q.n)) continue; const r = R(c.rect);
        if (c.lugar !== 'recuadro') { this.panel(g, c, t, r, 'c' + k + c.n); g.fillStyle = '#101016'; const g2 = round(7 * u); if (c.lugar === 'abajo') g.fillRect(0, r[1] - g2 / 2, w, g2); else if (c.lugar === 'arriba') g.fillRect(0, r[1] + r[3] - g2 / 2, w, g2); else if (c.lugar === 'derecha') g.fillRect(r[0] - g2 / 2, 0, g2, h); else g.fillRect(r[0] + r[2] - g2 / 2, 0, g2, h); continue; }
        if (t < c.ini || t >= c.fin) continue;   // el recuadro entra y sale con un salto
        const v = min(clamp((t - c.ini) / 0.28, 0, 1), clamp((c.fin - t) / 0.22, 0, 1)), es = v >= 1 ? 1 : suave(v) * (1 + 0.12 * Math.sin(v * Math.PI)), rad = r[2] * 0.08; if (es < 0.02) continue;
        g.save(); g.translate(r[0] + r[2] / 2, r[1] + r[3] / 2); g.scale(es, es); g.translate(-r[2] / 2, -r[3] / 2);
        g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26 * u; g.shadowOffsetY = 8 * u; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-6 * u, -6 * u, r[2] + 12 * u, r[3] + 12 * u, rad + 6 * u); g.fill(); g.shadowColor = 'transparent';
        g.beginPath(); g.roundRect(0, 0, r[2], r[3], rad); g.clip(); this.panel(g, c, t, [0, 0, r[2], r[3]], 'c' + k + c.n); g.restore();
      }
    }
    pintar(ctx, C, t, w, h) {
      const T = C.tramos; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); if (!T.length) return;
      let n = T.findIndex((q) => t < q.fin); if (n < 0) n = T.length - 1; const q = T[n], sig = T[n + 1], ant = n ? T[n - 1] : null; let A = null, B = null, u = 0, tipo = '';
      if (sig && sig.corte.d > 0 && t >= sig.ini - sig.corte.d / 2) { A = q; B = sig; u = (t - sig.ini + sig.corte.d / 2) / sig.corte.d; tipo = sig.corte.tipo; }
      else if (ant && q.corte.d > 0 && t < q.ini + q.corte.d / 2) { A = ant; B = q; u = (t - q.ini + q.corte.d / 2) / q.corte.d; tipo = q.corte.tipo; }
      if (!A) this.estado(ctx, C, q, t, w, h, 'a');
      else { const a = this.lienzo('ea', w, h), b = this.lienzo('eb', w, h); this.estado(a.getContext('2d'), C, A, t, w, h, 'a'); this.estado(b.getContext('2d'), C, B, t, w, h, 'b'); cruza(ctx, a, b, clamp(u, 0, 1), tipo, w, h, this); }
      if (C.subs.length) subtitulo(ctx, C, t, w, h);
    }
  }

  // ── Sonido: la voz, los efectos que trae cada motor en su turno y la música, que baja cuando se habla ──
  async function mezclar(C, { voz = null, musica = null } = {}) {
    const fx = []; if (C.sonido) for (const q of [...C.tramos, ...C.capas]) { const T = window[MOTORES[q.m]]; if (!q.comp || !T || !T.mezclar) continue; try { const b = await T.mezclar(q.comp, {}); if (b) fx.push([q, b]); } catch (e) { /* ese motor no trae efectos */ } }
    if (!voz && !musica && !fx.length) return null;
    const sr = 48000, N = max(1, ceil(C.dur * sr)), off = new OfflineAudioContext(2, N, sr), pico = (b) => { let p = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 3) p = max(p, abs(d[i])); } return p; };
    const fuente = (buf, loop) => { const s = off.createBufferSource(), g = off.createGain(); s.buffer = buf; s.loop = !!loop; s.connect(g).connect(off.destination); return [s, g.gain]; };
    if (voz) { const [s, g] = fuente(voz), p = pico(voz); g.value = p > 0.01 && p < 0.6 ? min(3, 0.85 / p) : 1; s.start(0); }
    for (const [q, b] of fx) { const [s, g] = fuente(b), largo = min(b.duration, q.fin - q.ini + 0.4), f = voz ? 0.6 : 0.95; g.setValueAtTime(f, q.ini); g.setValueAtTime(f, q.ini + max(0, largo - 0.25)); g.linearRampToValueAtTime(0, q.ini + largo); s.start(q.ini, 0, largo); }
    if (musica) {
      let e = 0, n = 0; for (let c = 0; c < musica.numberOfChannels; c++) { const d = musica.getChannelData(c); for (let i = 0; i < d.length; i += 11) { e += d[i] * d[i]; n++; } }
      const [s, g] = fuente(musica, musica.duration < C.dur), alto = min(0.6, 0.09 / max(1e-4, sqrt(e / max(1, n)))), bajo = alto * 0.32, H = [];
      for (const p of C.palabras) { const u = H[H.length - 1]; if (u && p.a - 0.25 < u[1] + 0.55) u[1] = max(u[1], p.b); else H.push([p.a, p.b]); }
      g.setValueAtTime(voz && H.length && H[0][0] < 0.3 ? bajo : alto, 0); if (voz) for (const [a, b] of H) { if (a > 0.3) { g.setValueAtTime(alto, a - 0.25); g.linearRampToValueAtTime(bajo, a); } g.setValueAtTime(bajo, b + 0.1); g.linearRampToValueAtTime(alto, b + 0.5); }
      const fin = max(0.5, C.dur - 1.2); g.setValueAtTime(alto, fin); g.linearRampToValueAtTime(0, C.dur); s.start(0);
    }
    const R = await off.startRendering(), p = pico(R); if (p > 0.95) for (let c = 0; c < R.numberOfChannels; c++) { const d = R.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= 0.95 / p; }
    return R;
  }

  window.Hibrido = { compilar, Motor, RITMO, mezclar, leerSRT: (s) => window.MaquetaVoz.leerSRT(s), analizarVoz: (b) => window.MaquetaVoz.analizarVoz(b),
    exportarMP4: (m, c, o = {}) => window.BloquesMP4.exportarMP4(m, c, { fps: RITMO, calidad: 0.12, ...o }),
    opciones: { motores: Object.keys(MOTORES), cortes: Object.keys(CORTES), lugares: LUGARES, esquinas: ESQUINAS, formatos: Object.keys(FORMATOS) } };
})();
