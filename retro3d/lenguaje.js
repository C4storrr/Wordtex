// Retro 3D · lenguaje de cine: tomas con nombre (plano de dos, sobre el hombro, contraplano, primer plano, subjetivo…),
// el eje de acción y la regla de los 180°, paneo y tilt de verdad, movimientos de cámara, estilos de cámara
// y cortes que caen en una frase. Convierte todo eso en las cámaras de siempre (ojo, mira, mm, «a») antes de compilar.
(function () {
  'use strict';
  const { hypot, cos, sin, PI, max, min, abs } = Math, RAD = PI / 180;
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v), num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const suave = (t) => t * t * (3 - 2 * t), r3 = (v) => v.map((x) => Math.round(x * 1000) / 1000);
  const TOMAS = { establecimiento: 24, dos: 35, hombro: 45, contraplano: 45, primer_plano: 70, reaccion: 55, perfil: 50, subjetivo: 28, pov: 28, nuca: 40 };
  const ESTILOS = { tripode: 0, steadicam: 0.18, dron: 0.25, mano: 0.6, hombro: 0.45, nervioso: 1.4 };
  const MUEVE = ['empuje', 'retroceso', 'travelling', 'grua', 'grua_baja', 'arco', 'sube', 'baja'];
  const S = { eje: null, ult: null };

  // dónde está cada actor al empezar la escena, y a qué altura tiene los ojos
  function posiciones(E, reparto) {
    const P = {};
    for (const o of Array.isArray(E.actores) ? E.actores : []) {
      if (!obj(o) || typeof o.id !== 'string') continue;
      let x = o.x, y = o.y; const ru = Array.isArray(o.ruta) && o.ruta[0];
      if (typeof x !== 'number' && ru) { if (Array.isArray(ru)) { x = ru[0]; y = ru[1]; } else if (obj(ru)) { x = ru.x; y = ru.y; } }
      if (typeof x !== 'number' || typeof y !== 'number') continue;
      const r = obj(reparto && reparto[o.id]) ? reparto[o.id] : {}, k = num(o.escala, num(r.escala, 1)), ac = String(o.accion || '');
      const z = (/sienta|sentad|conduce|maneja/.test(ac) ? 1.13 : /tumbad|duerme|cae/.test(ac) ? 0.35 : 1.58) * k;
      const g = num(o.giro, 90) * RAD;
      P[o.id] = { x, y, z, f: [cos(g), sin(g)] };
    }
    return P;
  }
  const uni = (v) => { const l = hypot(...v) || 1; return v.map((a) => a / l); };
  const ladoDe = (v) => (v === 'derecha' ? 1 : v === 'izquierda' ? -1 : 0);   // el mundo va con x a la derecha e y hacia el público: los giros se ven espejados
  const normal = (A, B, lado) => { const d = uni([B.x - A.x, B.y - A.y]); return { d, n: [-d[1] * lado, d[0] * lado] }; };
  function ladoPorDefecto(A, B) { const d = uni([B.x - A.x, B.y - A.y]), n = [-d[1], d[0]]; return n[1] > 1e-6 || (abs(n[1]) <= 1e-6 && n[0] > 0) ? 1 : -1; }   // la cámara del lado del espectador

  function ponEje(a, b, lado, P, dc, avisa) {
    if (!P[a] || !P[b]) { avisa(dc, `el eje necesita a «${a}» y a «${b}» en la escena, con "x" e "y" (o una "ruta").`); return; }
    S.eje = { a, b, lado: lado || ladoPorDefecto(P[a], P[b]) };
  }

  // una toma con nombre → ojo y mira
  function toma(t0, K, P, dc, avisa) {
    const o = typeof t0 === 'string' ? { tipo: t0 } : obj(t0) ? t0 : null;
    if (!o || !TOMAS[o.tipo]) { avisa(dc, `"toma" puede ser: ${Object.keys(TOMAS).join(', ')}.`); return null; }
    let tipo = o.tipo, de = o.de, hacia = o.hacia;
    if (tipo === 'contraplano' && !de) { if (!S.ult) { avisa(dc, '"contraplano" responde a una toma "hombro" anterior: pon antes una, o di "de" y "hacia".'); return null; } de = S.ult.hacia; hacia = S.ult.de; }
    if (tipo === 'contraplano') tipo = 'hombro';
    const E0 = S.eje;
    if (!de && E0) de = E0.a;
    if (!hacia && E0 && de) hacia = de === E0.a ? E0.b : de === E0.b ? E0.a : null;
    const A = P[de], B = hacia ? P[hacia] : null;
    if (!A) { avisa(dc, de ? `no sé dónde está «${de}»: dale "x" e "y" en "actores".` : 'la toma necesita "de": el actor que se filma.'); return null; }
    if (['hombro', 'dos', 'establecimiento', 'subjetivo', 'pov', 'nuca'].includes(tipo) && !B) { avisa(dc, `la toma «${tipo}» necesita dos actores: "de" y "hacia" (o un "eje").`); return null; }
    // el eje: lo fija la escena o la primera toma de dos personas; la cámara se queda siempre del mismo lado
    const lo = ladoDe(o.lado);
    if (B && (!S.eje || ![S.eje.a, S.eje.b].includes(de) || ![S.eje.a, S.eje.b].includes(hacia))) ponEje(de, hacia, lo, P, dc, avisa);
    else if (lo && S.eje && lo !== S.eje.lado) { if (K.cruza) S.eje.lado = lo; else avisa(dc, 'esta toma salta al otro lado del eje (regla de los 180°): el público siente que los personajes cambian de sitio. Pon "cruza": true si es a propósito.'); }
    const ej = S.eje && P[S.eje.a] && P[S.eje.b] ? normal(P[S.eje.a], P[S.eje.b], S.eje.lado) : { d: A.f, n: [-A.f[1], A.f[0]] }, n = ej.n;
    const dist = num(o.distancia, 1), u = B ? uni([B.x - A.x, B.y - A.y]) : A.f;
    let ojo, mira;
    if (tipo === 'hombro') { ojo = [A.x - u[0] * 1.0 * dist + n[0] * 0.5, A.y - u[1] * 1.0 * dist + n[1] * 0.5, A.z + 0.1]; mira = [B.x, B.y, B.z - 0.04]; }
    else if (tipo === 'nuca') { ojo = [A.x - u[0] * 1.1 * dist, A.y - u[1] * 1.1 * dist, A.z + 0.05]; mira = [B.x, B.y, B.z - 0.1]; }
    else if (tipo === 'dos' || tipo === 'establecimiento') {
      const M = [(A.x + B.x) / 2, (A.y + B.y) / 2], L = hypot(B.x - A.x, B.y - A.y), h = (A.z + B.z) / 2, lejos = tipo === 'dos' ? (L * 0.95 + 1.6) * dist : (L * 2.2 + 6) * dist;
      ojo = [M[0] + n[0] * lejos, M[1] + n[1] * lejos, tipo === 'dos' ? h - 0.05 : 3.2]; mira = [M[0], M[1], tipo === 'dos' ? h - 0.15 : 1.0];
    } else if (tipo === 'subjetivo' || tipo === 'pov') { ojo = [A.x + u[0] * 0.26, A.y + u[1] * 0.26, A.z + 0.02]; mira = [B.x, B.y, B.z - 0.05]; }
    else if (tipo === 'perfil') { const f = B ? u : A.f, s = n[0] * -f[1] + n[1] * f[0] >= 0 ? 1 : -1, q = [-f[1] * s, f[0] * s]; ojo = [A.x + q[0] * 1.6 * dist, A.y + q[1] * 1.6 * dist, A.z]; mira = [A.x + f[0] * 0.3, A.y + f[1] * 0.3, A.z - 0.02]; }
    else { const f = B ? u : A.f, v = uni([f[0] * 0.75 + n[0] * 0.65, f[1] * 0.75 + n[1] * 0.65]), l = (tipo === 'reaccion' ? 1.6 : 1.3) * dist; ojo = [A.x + v[0] * l, A.y + v[1] * l, A.z]; mira = [A.x, A.y, A.z - 0.02]; }
    if (tipo === 'hombro') S.ult = { de, hacia };
    return { ojo: r3(ojo), mira: r3(mira), mm: TOMAS[o.tipo] };
  }

  const punto = (v, P) => (Array.isArray(v) && v.length >= 3 && v.every((n) => typeof n === 'number') ? v : typeof v === 'string' && P[v] ? [P[v].x, P[v].y, P[v].z - 0.03] : null);
  const gira = (v, a) => [v[0] * cos(a) - v[1] * sin(a), v[0] * sin(a) + v[1] * cos(a), v[2]];

  // movimiento (empuje, travelling, grúa, arco…), paneo y tilt de verdad: la cámara gira sobre sí misma, con arranque y frenada suaves
  function mueve(K, P, dc, avisa) {
    const m = typeof K.mueve === 'string' ? { tipo: K.mueve } : obj(K.mueve) ? K.mueve : null, pa = num(K.paneo, 0), ti = num(K.tilt, 0);
    if (K.mueve != null && (!m || !MUEVE.includes(m.tipo))) { avisa(dc, `"mueve" puede ser: ${MUEVE.join(', ')}.`); return; }
    if (!m && !pa && !ti) return;
    if (K.a != null) { avisa(dc, '"mueve", "paneo" y "tilt" arman ellos mismos el final de la toma: quita "a" o quítalos a ellos.'); return; }
    const o = punto(K.ojo, P), q = punto(K.mira, P);
    if (!o || !q) { avisa(dc, '"mueve", "paneo" y "tilt" necesitan una cámara con "ojo" y "mira" (o una "toma").'); return; }
    const F = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], L = hypot(...F), h = hypot(F[0], F[1]) || 1, r = [-F[1] / h, F[0] / h], n = num(m && m.cuanto, 1), tipo = m && m.tipo;
    const en = (s) => {
      let a = [...o], b = [...q];
      if (tipo === 'empuje' || tipo === 'retroceso') { const k = (tipo === 'empuje' ? 0.28 : -0.32) * n * s; a = a.map((v, i) => v + F[i] * k); }
      if (tipo === 'travelling') { const k = 0.9 * n * s; a = [a[0] + r[0] * k, a[1] + r[1] * k, a[2]]; b = [b[0] + r[0] * k, b[1] + r[1] * k, b[2]]; }
      if (tipo === 'grua' || tipo === 'grua_baja' || tipo === 'sube' || tipo === 'baja') a[2] += (tipo === 'grua' ? 1.8 : tipo === 'sube' ? 0.6 : tipo === 'baja' ? -0.5 : -1.2) * n * s;
      if (tipo === 'arco') { const d = gira([a[0] - b[0], a[1] - b[1], 0], -28 * n * s * RAD); a = [b[0] + d[0], b[1] + d[1], a[2]]; }
      if (pa || ti) { const v = gira([b[0] - a[0], b[1] - a[1], 0], pa * s * RAD), hh = hypot(v[0], v[1]), e = Math.atan2(F[2], h) + ti * s * RAD, k = L / (hh || 1); b = [a[0] + v[0] * k * cos(e), a[1] + v[1] * k * cos(e), a[2] + L * sin(e)]; }
      return { ojo: r3(a), mira: r3(b) };
    };
    if (!pa && !ti && tipo !== 'arco') { K.a = { ...en(1), curva: m.curva || 'suave' }; return; }
    const N = 7; K.a = Array.from({ length: N }, (_, j) => ({ ...en(suave((j + 1) / N)), curva: 'igual' }));
  }

  function tomas(Ks, c) {
    const { E, i, lineas, reparto, dc, avisa } = c;
    if (i === 0) { S.eje = null; S.ult = null; }
    const P = posiciones(E, reparto);
    if (E.eje === false) S.eje = null;
    else if (E.eje != null) { const v = Array.isArray(E.eje) ? { entre: E.eje } : obj(E.eje) ? E.eje : null; if (v && Array.isArray(v.entre) && v.entre.length === 2) ponEje(v.entre[0], v.entre[1], ladoDe(v.lado), P, dc, avisa); else avisa(dc, '"eje" va así: ["ana", "luis"] o { "entre": ["ana", "luis"], "lado": "izquierda" }.'); }
    return Ks.map((K0, k) => {
      const K = { ...K0 };
      if (K.estilo != null) { if (ESTILOS[K.estilo] == null) avisa(dc, `"estilo" puede ser: ${Object.keys(ESTILOS).join(', ')}.`); else if (K.mano == null) K.mano = ESTILOS[K.estilo]; }
      if (K.en != null) {
        const L = lineas[Math.round(num(K.en, 0)) - 1];
        if (!L) avisa(dc, `"en": ${JSON.stringify(K.en)} no es una frase de esta escena: cuenta desde 1 las frases de "dice" (hay ${lineas.length}).`);
        else if (!k) avisa(dc, 'la primera toma de la escena siempre empieza al principio: "en" sirve desde la segunda.');
        else K.desde = max(0.2, L.ini - 0.12);
      }
      const propia = K.ojo != null;
      if (K.toma != null && !propia) { const t = toma(K.toma, K, P, dc, avisa); if (t) { K.ojo = t.ojo; K.mira = K.mira != null ? K.mira : t.mira; if (K.mm == null && K.lente == null) K.mm = t.mm; } }
      if (propia && S.eje && !K.cruza && Array.isArray(K.ojo) && P[S.eje.a] && P[S.eje.b]) {
        const A = P[S.eje.a], B = P[S.eje.b], d = [B.x - A.x, B.y - A.y], w = [K.ojo[0] - A.x, K.ojo[1] - A.y], lado = Math.sign(d[0] * w[1] - d[1] * w[0]);
        if (lado && lado !== S.eje.lado) avisa(dc, `la cámara está al otro lado del eje entre «${S.eje.a}» y «${S.eje.b}» (regla de los 180°). Si es a propósito, pon "cruza": true.`);
      }
      mueve(K, P, dc, avisa);
      if (typeof K.mira === 'string' && P[K.mira] && Array.isArray(K.ojo)) K.mira = punto(K.mira, P);
      for (const x of ['toma', 'mueve', 'paneo', 'tilt', 'estilo', 'en', 'cruza']) delete K[x];
      return K;
    });
  }

  // plano y contraplano automáticos: un plano de dos para situar y luego sobre el hombro de quien escucha, frase a frase
  function cobertura(lineas, c) {
    const q = lineas.filter((L) => L.quien), par = [...new Set(q.map((L) => L.quien))].slice(0, 2);
    if (par.length < 2) { c.avisa(c.dc, '"cobertura" necesita que hablen dos personajes en "dice".'); return [{}]; }
    const K = [{ toma: { tipo: 'dos', de: par[0], hacia: par[1] }, mueve: { tipo: 'empuje', cuanto: 0.4 } }]; let ult = 0;
    q.forEach((L, k) => {
      if (!k) return; const s = L.quien, o = s === par[0] ? par[1] : par[0], d = max(0.2, L.ini - 0.12);
      if (d - ult < 0.8 || !par.includes(s)) return; ult = d;
      K.push(k % 4 === 3 ? { en: lineas.indexOf(L) + 1, toma: { tipo: 'primer_plano', de: s, hacia: o } } : { en: lineas.indexOf(L) + 1, toma: { tipo: 'hombro', de: o, hacia: s }, mueve: { tipo: 'empuje', cuanto: 0.25 } });
    });
    return K.slice(0, 14);
  }

  window.RetroCine = { tomas, cobertura, TOMAS: Object.keys(TOMAS), ESTILOS: Object.keys(ESTILOS), MUEVE, CLAVES: ['toma', 'mueve', 'paneo', 'tilt', 'estilo', 'en', 'cruza'] };
})();
