// Taller de recortes: convierte un GUION (datos, sin código) en fotogramas HTML de papel recortado.
//
//   Taller.compilar(guion)  → { dibujos, avisos, segundos }
//   Taller.exportar(guion)  → [ archivo «presentaciones-v1», … ]  (listo para «Importar JSON»)
//
// Reglas del motor:
//  · Cada pieza se dibuja UNA vez, con su punto de giro en (0, 0). El motor la coloca, gira y sombrea.
//  · El tiempo se cuenta en DIBUJOS: 12 por segundo. Una pose suele durar 1 o 2; lo que no actúa se queda quieto.
//  · El guion solo tiene números, colores hexadecimales y textos: nunca HTML. Todo se valida aquí.
(function (global) {
  'use strict';

  const W = 1280, H = 720, FPS = 12, EXP = 1, POR_SEG = FPS / EXP, MAX_DIAP = 290;
  const FUENTE = "'Poppins','Comic Sans MS',sans-serif";

  // ── Utilidades ──────────────────────────────────────────────────────────
  const n1 = (v) => String(Math.round(v * 10) / 10);
  const rad = (d) => (d * Math.PI) / 180;
  const tope = (v, a, b) => Math.max(a, Math.min(b, v));
  const oscuro = (c, k) => { let h = c.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); return '#' + [0, 2, 4].map((i) => Math.round(parseInt(h.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join(''); };
  const suave = (t) => t * t * (3 - 2 * t);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nombreGrupo = (t) => String(t).replace(/[^\w-]/g, '').slice(0, 32) || 'pieza';
  const color = (c, alt = '#999999') => (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c || '') ? c : alt);
  function azar(semilla, k) {            // siempre da lo mismo para la misma pieza: el recorte no «hierve»
    let h = 2166136261 ^ k;
    for (const c of String(semilla)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function parecido(mal, validos) {
    const d = (a, b) => {
      let f = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const g = [i];
        for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        f = g;
      }
      return f[b.length];
    };
    const m = validos.map((v) => [d(String(mal).toLowerCase(), v.toLowerCase()), v]).sort((a, b) => a[0] - b[0])[0];
    return m && m[0] <= 3 ? ` ¿Querías decir «${m[1]}»?` : ` Opciones: ${validos.join(', ')}.`;
  }

  // ── Dibujar: figuras → SVG con borde de tijera ──────────────────────────
  //  ["elipse", cx, cy, rx, ry, color]      ["caja", x, y, ancho, alto, color, radio?]
  //  ["poli", [x,y, x,y, …], color]         ["curva", [x,y, …], color]  (contorno redondeado)
  //  ["linea", [x,y, …], color, grosor]
  const FIGURAS = ['elipse', 'caja', 'poli', 'curva', 'linea'];
  const pares = (l) => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push([+l[i] || 0, +l[i + 1] || 0]); return o; };

  function figura(f, semilla, caja) {
    const ver = (x, y, m = 0) => { caja[0] = Math.min(caja[0], x - m); caja[1] = Math.min(caja[1], y - m); caja[2] = Math.max(caja[2], x + m); caja[3] = Math.max(caja[3], y + m); };
    const tij = (k, a) => (azar(semilla, k) * 2 - 1) * a;
    const [t] = f;
    if (t === 'elipse') {
      const [, cx, cy, rx, ry, c] = f;
      ver(cx - rx, cy - ry); ver(cx + rx, cy + ry);
      if (Math.max(rx, ry) < 9) return `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${color(c)}"/>`;
      const N = tope(Math.round(Math.sqrt(Math.max(rx, ry)) * 3), 14, 40), a = azar(semilla, 99) * 0.4;
      const p = Array.from({ length: N }, (_, i) => {
        const th = a + (i / N) * Math.PI * 2, r = 1 + tij(i, Math.min(0.014, 1.1 / Math.max(rx, ry)));
        return [cx + Math.cos(th) * rx * r, cy + Math.sin(th) * ry * r];
      });
      // curvas entre puntos medios: irregular como un recorte, pero sin esquinas cuando la cámara se acerca
      const n2 = (v) => String(Math.round(v * 100) / 100), med = (i) => `${n2((p[i][0] + p[(i + 1) % N][0]) / 2)} ${n2((p[i][1] + p[(i + 1) % N][1]) / 2)}`;
      return `<path d="M${med(N - 1)}${p.map((q, i) => `Q${n2(q[0])} ${n2(q[1])} ${med(i)}`).join('')}Z" fill="${color(c)}"/>`;
    }
    if (t === 'caja') {
      const [, x, y, w, h, c, r0 = 0] = f, r = Math.min(r0, w / 2, h / 2), q = Math.min(1, w / 30, h / 30);
      ver(x, y, 1); ver(x + w, y + h, 1);
      const e = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b], i) => [a + tij(i, q), b + tij(i + 9, q)]);
      let d = '';
      e.forEach((p, i) => {
        const a = e[(i + 3) % 4], b = e[(i + 1) % 4];
        const hacia = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]) || 1; return [p[0] + ((o[0] - p[0]) / l) * r, p[1] + ((o[1] - p[1]) / l) * r]; };
        const u = hacia(a), v = hacia(b);
        d += `${i ? 'L' : 'M'}${n1(u[0])} ${n1(u[1])}Q${n1(p[0])} ${n1(p[1])} ${n1(v[0])} ${n1(v[1])}`;
      });
      return `<path d="${d}Z" fill="${color(c)}"/>`;
    }
    const pts = pares(f[1] || []);
    if (pts.length < 2) return '';
    if (t === 'linea') {
      const g = tope(+f[3] || 3, 0.5, 60);
      pts.forEach(([x, y]) => ver(x, y, g));
      let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
      for (let i = 1; i < pts.length - 1; i++) d += `Q${n1(pts[i][0])} ${n1(pts[i][1])} ${n1((pts[i][0] + pts[i + 1][0]) / 2)} ${n1((pts[i][1] + pts[i + 1][1]) / 2)}`;
      const z = pts[pts.length - 1];
      return `<path d="${d}L${n1(z[0])} ${n1(z[1])}" fill="none" stroke="${color(f[2])}" stroke-width="${n1(g)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    pts.forEach(([x, y]) => ver(x, y, 1));
    if (t === 'poli') return `<path d="M${pts.map(([x, y], i) => `${n1(x + tij(i, 0.7))} ${n1(y + tij(i + 50, 0.7))}`).join('L')}Z" fill="${color(f[2])}"/>`;
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], N = pts.length, ini = m(pts[N - 1], pts[0]);
    let d = `M${n1(ini[0])} ${n1(ini[1])}`;
    pts.forEach((p, i) => { const s = m(p, pts[(i + 1) % N]); d += `Q${n1(p[0])} ${n1(p[1])} ${n1(s[0])} ${n1(s[1])}`; });
    return `<path d="${d}Z" fill="${color(f[2])}"/>`;
  }

  const cache = new Map();
  function pieza(dibujo, semilla) {
    const k = semilla + JSON.stringify(dibujo);
    if (cache.has(k)) return cache.get(k);
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    const svg = dibujo.map((f, i) => figura(f, semilla + i, b)).join('');
    const r = svg ? { svg, x: b[0] - 1, y: b[1] - 1, w: b[2] - b[0] + 2, h: b[3] - b[1] + 2 } : null;
    if (cache.size > 4000) cache.clear();
    cache.set(k, r);
    return r;
  }

  // ── Colocar: marco = { x, y, rot, s, m }  (m = −1 → espejo) ─────────────
  function hijo(M, x, y, rot = 0) {
    const c = Math.cos(rad(M.rot)), s = Math.sin(rad(M.rot)), a = x * M.m * M.s, b = y * M.s;
    return { x: M.x + a * c - b * s, y: M.y + a * s + b * c, rot: M.rot + M.m * rot, s: M.s, m: M.m };
  }
  function poner(dibujo, M, semilla, { grupo, sombra = 1, boca } = {}) {
    const p = dibujo && dibujo.length ? pieza(dibujo, semilla) : null;
    if (!p) return '';
    let css = `position:absolute;left:${n1(M.x + p.x * M.s)}px;top:${n1(M.y + p.y * M.s)}px;width:${n1(p.w * M.s)}px;height:${n1(p.h * M.s)}px`;
    if (Math.abs(M.rot) > 0.05 || M.m < 0) {
      css += `;transform-origin:${n1(-p.x * M.s)}px ${n1(-p.y * M.s)}px;transform:rotate(${n1(M.rot)}deg)${M.m < 0 ? ' scaleX(-1)' : ''}`;
    }
    if (sombra) {     // la luz viene siempre de arriba a la derecha, aunque la pieza esté girada o en espejo
      const c = Math.cos(rad(M.rot)), s = Math.sin(rad(M.rot)), luz = (x, y) => `${n1((x * c + y * s) * M.m)}px ${n1(-x * s + y * c)}px`;
      css += `;filter:drop-shadow(${luz(0.9, -0.9)} 0 rgba(255,255,255,.28)) drop-shadow(${luz(-2.2 * sombra, 3 * sombra)} ${n1(1.6 * sombra)}px rgba(50,28,10,.34))`;
    }
    return `<div data-t="forma"${grupo ? ` data-grupo="${nombreGrupo(grupo)}"` : ''}${boca != null ? ` data-boca="${boca}"` : ''} style="${css}">` +
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(p.x)} ${n1(p.y)} ${n1(p.w)} ${n1(p.h)}" width="100%" height="100%">${p.svg}</svg></div>`;
  }
  const bloque = (x, y, w, h, css, grupo) =>
    `<div data-t="forma"${grupo ? ` data-grupo="${nombreGrupo(grupo)}"` : ''} style="position:absolute;left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;height:${n1(h)}px;${css}"></div>`;

  // ── Personajes (medidas en unidades: pies en y = 0, ≈ 185 de alto) ───────
  const CABEZAS = {
    redonda: (c) => [['elipse', 0, -46, 50, 48, c]],
    huevo: (c) => [['curva', [-40, 2, 40, 2, 58, -34, 40, -98, -40, -98, -58, -34], c]],
    caja: (c) => [['caja', -45, -92, 90, 90, c, 20]],
    pera: (c) => [['curva', [-56, 4, 56, 4, 60, -34, 24, -104, -24, -104, -60, -34], c]],
  };
  const CUERPOS = {
    campana: (c) => [['curva', [-24, -62, 24, -62, 36, -40, 48, 6, 30, 8, -30, 8, -48, 6, -36, -40], c], ['poli', [-25, -58, 25, -58, 39, 5, -39, 5], c]],
    caja: (c) => [['caja', -34, -62, 68, 68, c, 10]],
    pera: (c) => [['curva', [-22, -66, 22, -66, 50, -24, 46, 10, -46, 10, -50, -24], c]],
  };
  const PELOS = {   // [detrás de la cabeza, delante]
    ninguno: () => [[], []],
    flequillo: (c) => [[], [['curva', [-54, -44, -56, -100, 0, -112, 56, -100, 54, -54, 34, -70, 16, -62, -8, -76, -30, -60], c]]],
    corto: (c) => [[], [['curva', [-52, -58, -50, -104, 0, -110, 50, -104, 52, -58, 30, -82, -30, -82], c]]],
    colas: (c) => [[['elipse', -60, -40, 17, 26, c], ['elipse', 60, -40, 17, 26, c]], [['curva', [-54, -50, -54, -102, 0, -110, 54, -102, 54, -50, 22, -80, 0, -70, -22, -80], c]]],
    rizos: (c) => [[['elipse', -42, -68, 24, 24, c], ['elipse', 42, -68, 24, 24, c], ['elipse', -22, -92, 24, 22, c], ['elipse', 22, -92, 24, 22, c]], [['elipse', 0, -92, 30, 17, c], ['elipse', -27, -82, 17, 14, c], ['elipse', 27, -82, 17, 14, c]]],
    largo: (c) => [[['caja', -58, -86, 116, 104, c, 30]], [['curva', [-54, -42, -56, -104, 0, -112, 56, -104, 54, -42, 40, -78, -10, -84], c]]],
    puntas: (c) => [[], [['poli', [-50, -62, -58, -92, -38, -88, -34, -112, -14, -96, 2, -120, 14, -97, 34, -112, 36, -88, 56, -92, 50, -62, 26, -78, -26, -78], c]]],
  };
  const BOCA = '#2b0d0b', DIENTE = '#f8f4ea', LENGUA = '#c8443a';
  const BOCAS = {
    sonrisa: [['linea', [-12, -23, 0, -14, 12, -23], '#2a1712', 3]],
    recta: [['linea', [-10, -19, 10, -19], '#2a1712', 3]],
    triste: [['linea', [-11, -14, 0, -23, 11, -14], '#2a1712', 3]],
    chueca: [['linea', [-10, -17, 2, -17, 11, -23], '#2a1712', 3]],
    o: [['elipse', 0, -18, 6, 7, BOCA]],
    media: [['elipse', 0, -18, 9, 5, BOCA]],
    abierta: [['curva', [-18, -28, 18, -28, 16, -6, -16, -6], BOCA], ['caja', -11, -25.5, 22, 4.5, DIENTE, 1], ['elipse', 0, -11.5, 7, 3, LENGUA]],
    grito: [['elipse', 0, -17, 14, 15, BOCA], ['caja', -7, -30, 14, 4.5, DIENTE, 1], ['elipse', 0, -7.5, 8, 4.5, LENGUA]],
    dientes: [['caja', -15, -26, 30, 13, BOCA, 5], ['caja', -12.5, -23.8, 25, 8.6, DIENTE, 2], ['linea', [-12, -19.5, 12, -19.5], BOCA, 1.4]],
    temblor: [['linea', [-13, -18, -8, -22, -3, -17, 3, -22, 8, -17, 13, -20], '#2a1712', 2.6]],
    // bocas del habla (una por grupo de sonidos)
    va: [['curva', [-15, -27, 15, -27, 13, -6, -13, -6], BOCA], ['caja', -9, -24.5, 18, 4.5, DIENTE, 1], ['elipse', 1, -11, 6, 3, LENGUA]],
    ve: [['poli', [-14, -25, 14, -23, 10, -11, -9, -10], BOCA], ['caja', -10, -23, 20, 4.5, DIENTE, 1], ['elipse', 3, -13, 4.5, 2, LENGUA]],
    vi: [['caja', -14, -23.5, 28, 10, BOCA, 4], ['caja', -12, -21.8, 24, 6.6, DIENTE, 2], ['linea', [-11, -18.5, 11, -18.5], BOCA, 1.2]],
    vo: [['elipse', 0, -18, 7, 10, BOCA], ['elipse', 0, -11.5, 4, 2.4, LENGUA]],
    vu: [['elipse', 0, -18, 4.5, 5, BOCA]],
    vm: [['linea', [-8, -18.5, 8, -19.5], '#2a1712', 2.8]],
    vf: [['caja', -9, -21, 18, 5, DIENTE, 1], ['linea', [-11, -15.5, 11, -16.5], '#2a1712', 2.8]],
    vl: [['poli', [-12, -23, 12, -24, 11, -13, -8, -12], BOCA], ['elipse', 1, -17, 5, 3.4, LENGUA]],
  };
  // ── Hablar: el texto decide la boca de cada dibujo ──
  const SONIDO = { a: ['va', 2], e: ['ve', 2], i: ['vi', 1.8], y: ['vi', 1.2], o: ['vo', 2], u: ['vu', 1.8], m: ['vm', 1.1], b: ['vm', 1], p: ['vm', 1], v: ['vm', 1], f: ['vf', 1.1],
    l: ['vl', 0.8], n: ['vl', 0.7], t: ['vl', 0.7], d: ['vl', 0.7], r: ['vl', 0.7], s: ['vi', 0.7], z: ['vi', 0.7], c: ['vi', 0.5], ',': ['', 3], ';': ['', 3], ':': ['', 3], '.': ['', 2], '…': ['', 5], '?': ['', 3], '!': ['', 3] };
  function visemas(texto, N) {     // una boca por dibujo; '' = la boca de la cara que tenga puesta
    const l = [...String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g')].map((c) => SONIDO[c]).filter(Boolean);
    while (l.length && !l[l.length - 1][0]) l.pop();
    if (!l.length) return Array.from({ length: N }, (_, k) => ['va', 'vm', 've', 'vl'][k % 4]);
    const total = l.reduce((a, [, w]) => a + w, 0), M = Math.max(1, N - 1), out = [];
    for (let k = 0; k < M; k++) {
      const a = (k / M) * total, b = ((k + 1) / M) * total; let ac = 0, mejor = '', peso = 0;
      for (const [v, w] of l) { const s = (Math.min(b, ac + w) - Math.max(a, ac)) * ('va ve vi vo vu'.includes(v || '-') ? 1.5 : 1); if (s > peso) { peso = s; mejor = v; } ac += w; }
      out.push(mejor);
    }
    return N > 1 ? [...out, ''] : out;
  }
  const CARAS = {
    neutra: { ojos: 'abiertos', cejas: 0, boca: 'recta' }, feliz: { ojos: 'abiertos', cejas: 0, boca: 'sonrisa' },
    triste: { ojos: 'abiertos', cejas: -16, boca: 'triste' }, enojo: { ojos: 'entre', cejas: 20, boca: 'recta' },
    sorpresa: { ojos: 'grandes', cejas: -8, boca: 'o' }, sospecha: { ojos: 'entre', cejas: 6, boca: 'chueca' },
    susto: { ojos: 'grandes', cejas: -18, boca: 'grito' }, dormido: { ojos: 'cerrados', cejas: 0, boca: 'recta' },
    llanto: { ojos: 'abiertos', cejas: -22, boca: 'temblor' },
  };
  const OJOS = ['abiertos', 'cerrados', 'entre', 'grandes'], VISTAS = ['frente', 'lado', 'espalda'], PLANOS = ['general', 'grupo', 'medio', 'cara'];

  const POSE = {
    x: 640, y: 620, escala: 1.5, mira: 1, rot: 0, inclina: 0, salto: 0, agacha: 0, cabeza: 0, cabezaX: 0, cabezaY: 0,
    brazo: 14, brazoAtras: 14, pie: 0, pieAtras: 0, pupilaX: 2, pupilaY: 0, cejas: 0,
    ojos: 'abiertos', boca: 'sonrisa', habla: false, voz: null, vista: 'frente', tiene: null, tieneAtras: null, tieneRot: 0, visible: true, capa: 0, di: null,
  };
  const CAMARA = { x: 640, y: 360, zoom: 1 };

  function dibujarPersonaje(id, r, p, cam, props, info) {
    const z = cam.zoom, pant = (x, y) => [640 + (x - cam.x) * z, 360 + (y - cam.y) * z];
    const g = { grupo: id }, s = p.escala * z, piel = color(r.piel, '#e9b48a'), ropa = color(r.ropa, '#c8553d');
    const [px, suelo] = pant(p.x, p.y), M = { x: px, y: suelo - p.salto * z, rot: p.inclina + p.rot, s, m: p.mira < 0 ? -1 : 1 };
    const out = [], ag = p.agacha;
    const f = tope(1 - p.salto / 260, 0.35, 1);
    out.push(bloque(px - 52 * s * f, suelo - 7 * s, 104 * s * f, 15 * s, `background:radial-gradient(ellipse at 50% 50%,rgba(45,25,8,${n1(f * 4) / 10}),rgba(45,25,8,0) 70%)`));
    const [peloA, peloD] = (PELOS[(r.pelo || {}).estilo] || PELOS.ninguno)(color((r.pelo || {}).color, '#3b2417'));
    const cab = hijo(M, p.cabezaX, -84 + ag + p.cabezaY, p.cabeza);
    const extra = (donde, marco) => (r.piezas || []).filter((q) => q.en === donde).forEach((q, i) => out.push(poner(q.dibujo, marco, id + donde + i, g)));
    const cuerpo = hijo(M, 0, -26 + ag), lado3 = p.vista === 'lado', detras = p.vista === 'espalda', tinta = '#2a1712';
    const brazo = (lado, ang, cosa) => {
      const h = lado3 ? hijo(M, lado * 9, -76 + ag, -ang) : hijo(M, 27 * lado, -76 + ag, -lado * ang), mano = hijo(h, 0, 46);
      if (cosa && props[cosa]) out.push(poner(props[cosa].dibujo, { x: mano.x, y: mano.y, rot: p.tieneRot * M.m + p.rot, s: s * (props[cosa].escala || 1), m: M.m }, cosa, g));
      out.push(poner([['elipse', 0, 46, 10, 10, color(r.manos, piel)], ['caja', -9.5, -6, 19, 46, color(r.mangas, ropa), 8]], h, id + 'brazo' + lado, g));
      return mano;
    };
    out.push(poner(peloA, cab, id + 'pa', g));
    if (!detras) extra('espalda', cuerpo);
    brazo(-1, p.brazoAtras, p.tieneAtras);
    for (const [lado, a] of [[-1, p.pieAtras], [1, p.pie]]) {
      out.push(poner([['caja', -11, -6, 22, 30 - ag * 0.6, color(r.pantalon, '#33415c'), 3], ['curva', [-12, 18 - ag * 0.6, 8, 16 - ag * 0.6, 20, 26 - ag * 0.6, 20, 31 - ag * 0.6, -14, 31 - ag * 0.6], color(r.zapatos, '#2b2320')]],
        hijo(M, 16 * lado, -30 + ag * 0.6, -a), id + 'pie' + lado, g));
    }
    out.push(poner((CUERPOS[r.cuerpo] || CUERPOS.campana)(ropa), cuerpo, id + 'cuerpo', g));
    if (detras) extra('espalda', cuerpo); else extra('cuerpo', cuerpo);
    out.push(poner((CABEZAS[r.cabeza] || CABEZAS.redonda)(piel), cab, id + 'cab', g));
    out.push(poner(peloD, hijo(cab, lado3 ? 3 : 0, 0), id + 'pd', g));
    if (detras && PELOS[(r.pelo || {}).estilo] && r.pelo.estilo !== 'ninguno') out.push(poner((CABEZAS[r.cabeza] || CABEZAS.redonda)(color(r.pelo.color, '#3b2417')), hijo(cab, 0, -9), id + 'nuca', { ...g, sombra: 0 }));
    // cara: sin sombra, para que los ojos no parezcan tener ojeras. De lado, el ojo lejano se estrecha contra el borde.
    const cara = [];
    for (const l of detras ? [] : [-1, 1]) {
      const gr = p.ojos === 'grandes' ? 1.15 : 1, rx = (lado3 && l > 0 ? 9 : 12.8) * gr, ry = 15.5 * gr, ex = lado3 ? (l < 0 ? 12 : 33) : l * 12.6 * gr + 2;
      if (p.ojos === 'cerrados') {
        cara.push(['elipse', ex, -48, rx, ry, oscuro(piel, 0.72)], ['elipse', ex, -48, rx - 1.5, ry - 1.5, piel], ['linea', [ex - rx + 2, -47, ex, -43.5, ex + rx - 2, -47], oscuro(piel, 0.5), 2]);
      } else {
        const px1 = tope(p.pupilaX + (lado3 ? 2 : 0), -rx + 4.5, rx - 4.5), py1 = tope(p.pupilaY, -10, 10);
        cara.push(['elipse', ex, -48, rx, ry, '#fdfbf5'], ['elipse', ex + px1, -47 + py1, 2.7, 3.1, '#1c1512']);
        if (p.ojos === 'entre') cara.push(['caja', ex - rx - 0.5, -65, 2 * rx + 1, 12, piel, 0], ['linea', [ex - rx + 1, -53, ex + rx - 1, -53], oscuro(piel, 0.5), 2]);
      }
      if (p.cejas) {   // positivo = enojo (baja la punta de adentro); negativo = tristeza
        const d = Math.tan(rad(p.cejas)) * 11 * l;
        cara.push(['linea', [ex - 11, -68 + d, ex + 11, -68 - d], tinta, 3.4]);
      }
    }
    out.push(poner(cara, cab, id + 'cara', { ...g, sombra: 0 }));
    const bm = hijo(cab, lado3 ? 21 : 2, 0);
    if (detras) { /* de espaldas no hay boca */ } else if (p.habla) [['sonrisa', 'triste', 'chueca'].includes(p.boca) ? p.boca : 'recta', 've', 'va'].forEach((b, i) => out.push(poner(BOCAS[b], bm, 'boca' + b, { ...g, sombra: 0, boca: i })));
    else out.push(poner(BOCAS[p.boca] || BOCAS.sonrisa, bm, 'boca' + p.boca, { ...g, sombra: 0 }));
    if (!detras) extra('cabeza', cab); else (r.piezas || []).filter((q) => q.en === 'cabeza' && q.siempre).forEach((q, i) => out.push(poner(q.dibujo, cab, id + 'cabezas' + i, g)));
    brazo(1, p.brazo, p.tiene);
    const c = hijo(cab, 0, -48);
    info.caras.push({ id, x: c.x, y: c.y, r: 50 * s });
    return { els: out, cabeza: c, s };
  }

  // ── Fondos: capas con profundidad (0 = lejos, 1 = plano de los personajes) ──
  const pino = (x, y, h, c) => ['poli', [x, y - h, x + h * 0.17, y - h * 0.62, x + h * 0.1, y - h * 0.62, x + h * 0.25, y - h * 0.3, x + h * 0.14, y - h * 0.3, x + h * 0.32, y, x - h * 0.32, y, x - h * 0.14, y - h * 0.3, x - h * 0.25, y - h * 0.3, x - h * 0.1, y - h * 0.62, x - h * 0.17, y - h * 0.62], c];
  const nube = (x, y, k, c = '#fffdf6') => ['curva', [x - 80 * k, y + 16 * k, x - 74 * k, y - 18 * k, x - 34 * k, y - 22 * k, x - 14 * k, y - 46 * k, x + 34 * k, y - 38 * k, x + 46 * k, y - 14 * k, x + 84 * k, y - 10 * k, x + 80 * k, y + 18 * k], c];
  const FONDOS = {
    parque: { cielo: '#8fc7dc', capas: [
      { prof: 0.1, dibujo: [['elipse', 1090, 120, 52, 52, '#f7c948'], nube(250, 130, 1.1), nube(770, 90, 0.8)] },
      { prof: 0.3, dibujo: [['curva', [-300, 900, -300, 420, 60, 300, 420, 430, 760, 330, 1100, 300, 1600, 440, 1600, 900], '#3f7f6a']] },
      { prof: 0.55, dibujo: [pino(90, 560, 270, '#1d5744'), pino(235, 575, 190, '#286b52'), pino(1180, 565, 290, '#1d5744'), pino(1040, 575, 180, '#286b52')] },
      { prof: 1, dibujo: [['curva', [-400, 1100, -400, 540, 200, 560, 640, 530, 1100, 560, 1700, 535, 1700, 1100], '#b4cd74'], ['curva', [-400, 690, -100, 655, 400, 668, 900, 650, 1700, 672, 1700, 1100, -400, 1100], '#d9b77e']] }] },
    otono: { cielo: '#f0b26b', capas: [
      { prof: 0.15, dibujo: [['elipse', 250, 250, 62, 62, '#fbe3a4'], nube(900, 130, 1.1, '#f9d9a8')] },
      { prof: 0.35, dibujo: [['curva', [-300, 900, -300, 380, 100, 300, 520, 400, 900, 290, 1600, 400, 1600, 900], '#7a4a4f']] },
      { prof: 0.6, dibujo: [...[[90, 150, '#a8452f'], [250, 110, '#c4662f'], [1060, 120, '#c4662f'], [1200, 165, '#a8452f']].flatMap(([x, k, c]) => [['caja', x - 9, 400, 18, 170, '#4a2f2a', 2], ['curva', [x - k * 0.62, 440, x - k * 0.7, 360, x - k * 0.2, 290, x + k * 0.45, 310, x + k * 0.72, 390, x + k * 0.4, 455], c]])] },
      { prof: 1, dibujo: [['curva', [-400, 1100, -400, 545, 300, 560, 900, 540, 1700, 560, 1700, 1100], '#5d6b3c'], ['curva', [-400, 1100, -400, 690, 400, 668, 1000, 655, 1700, 675, 1700, 1100], '#8a7a55']] }] },
    cuarto: { cielo: '#f2d9b8', capas: [
      { prof: 0.8, dibujo: [['caja', 820, 130, 250, 220, '#fff6e2', 4], ['caja', 838, 148, 102, 184, '#9fd0e0', 2], ['caja', 950, 148, 102, 184, '#9fd0e0', 2], ['caja', 180, 170, 190, 140, '#c8553d', 3], ['caja', 196, 186, 158, 108, '#f7e3b5', 2]] },
      { prof: 1, dibujo: [['caja', -400, 560, 2100, 500, '#a9724a', 0], ['caja', -400, 548, 2100, 18, '#7c4f32', 0]] }] },
    noche: { cielo: '#27355c', capas: [
      { prof: 0.1, dibujo: [['elipse', 1060, 130, 48, 48, '#f6edc3'], ...[[120, 90], [300, 180], [480, 70], [690, 150], [860, 60], [1200, 230]].map(([x, y]) => ['elipse', x, y, 4, 4, '#f6edc3'])] },
      { prof: 0.4, dibujo: [['curva', [-300, 900, -300, 400, 120, 320, 560, 440, 980, 320, 1600, 430, 1600, 900], '#1e4a52']] },
      { prof: 1, dibujo: [['curva', [-400, 1100, -400, 540, 300, 565, 800, 535, 1700, 560, 1700, 1100], '#3d6b52']] }] },
  };
  const FIBRA = 'url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJmIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC41NSAwLjkiIG51bU9jdGF2ZXM9IjIiIHNlZWQ9IjciLz48ZmVDb2xvck1hdHJpeCB2YWx1ZXM9IjAgMCAwIDAgMC4zNSAwIDAgMCAwIDAuMjUgMCAwIDAgMCAwLjEyIDAgMCAwIDAuNTUgLTAuMjQiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsdGVyPSJ1cmwoI2YpIi8+PC9zdmc+)';
  const LUZ = bloque(0, 0, W, H, `background:${FIBRA},radial-gradient(ellipse 75% 70% at 88% 8%,rgba(255,236,190,.2),rgba(255,236,190,0) 70%),radial-gradient(ellipse 85% 85% at 55% 45%,rgba(40,20,5,0) 60%,rgba(40,20,5,.2) 100%);background-size:300px 300px,100% 100%,100% 100%;pointer-events:none`);

  // ── Texto: se mide de verdad (en el navegador) para que nunca se salga ──
  let ctx = null;
  function ancho(t, tam, peso = 700) {
    if (!ctx && typeof document !== 'undefined') ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return t.length * tam * 0.6;
    ctx.font = `${peso} ${tam}px ${FUENTE}`;
    return ctx.measureText(t).width;
  }
  function lineas(t, tam, max, peso) {
    const out = [];
    for (const parte of String(t).split('\n')) {
      let l = '';
      for (const p of parte.split(/\s+/)) { const c = l ? `${l} ${p}` : p; if (l && ancho(c, tam, peso) > max) { out.push(l); l = p; } else l = c; }
      out.push(l);
    }
    return out;
  }
  const letras = (x, y, w, ls, tam, c, rot, grupo, peso = 700) => `<div data-t="texto" data-grupo="${nombreGrupo(grupo)}" style="position:absolute;left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;font-size:${tam}px;font-weight:${peso};color:${color(c)};text-align:center;line-height:1.2;white-space:nowrap;font-family:${FUENTE}${rot ? `;transform:rotate(${n1(rot)}deg)` : ''}">${ls.map(esc).join('<br>')}</div>`;

  function globo(id, texto, c, s, info) {
    const tam = 27, ls = lineas(texto, tam, 340), w = Math.max(...ls.map((l) => ancho(l, tam))) + 46, h = ls.length * tam * 1.2 + 30;
    const x = tope(c.x - w / 2, 22, W - 22 - w), y = tope(c.y - 72 * s - h - 26, 18, H - h - 60);
    const bx = tope(c.x, x + 34, x + w - 34), punta = Math.max(y + h + 16, c.y - 64 * s);
    const g = 'globo-' + id;
    info.globos.push({ id, x, y, w, h, texto });
    return [poner([['poli', [bx - x - 14, h - 8, bx - x + 14, h - 8, tope(c.x - x, 10, w - 10), Math.min(punta - y, h + 46)], '#fffdf6'], ['caja', 0, 0, w, h, '#fffdf6', 22]], { x, y, rot: 0, s: 1, m: 1 }, g, { grupo: g, sombra: 1.4 }),
      letras(x, y + 15, w, ls, tam, '#2a1712', 0, g)];
  }
  function cartel(q, k) {
    const tam = tope(+q.tam || 54, 16, 140), ls = lineas(q.texto, tam, 980, 800), w = Math.max(...ls.map((l) => ancho(l, tam, 800))) + 70, h = ls.length * tam * 1.2 + 36;
    const cae = [-190, -110, -40, 12, 5, 0][Math.min(k, 5)], x = (q.x ?? 640) - w / 2, y = (q.y ?? 110) - h / 2 + cae, rot = q.rot ?? -2;
    const papel = poner([['caja', -w / 2, -h / 2, w, h, color(q.fondo, '#f7e3b5'), 6]], { x: x + w / 2, y: y + h / 2, rot, s: 1, m: 1 }, 'cartel' + q.texto, { grupo: 'cartel', sombra: 2 });
    return [papel, letras(x, y + 18, w, ls, tam, color(q.color, '#7a2e1d'), rot, 'cartel', 700)];
  }

  // ── Acciones: cada una devuelve sus dibujos (cambios sobre la pose) y cómo queda al final ──
  const rep = (N, f) => Array.from({ length: N }, (_, k) => f(k));
  const ACCIONES = {
    espera: { def: 12, f: (p, a, N) => [rep(N, () => ({}))] },
    camina: {      // balanceo de papel: se ladea a un lado 2 dibujos y al otro 2, casi sin mover las piernas
      largo: (p, a) => Math.max(2, Math.round(Math.abs(a.a - p.x) / (a.paso || 16))),
      f: (p, a, N, fuerza = 1) => {
        const m = a.a === p.x ? p.mira : a.a > p.x ? 1 : -1;
        return [rep(N, (k) => { const l = (k >> 1) % 2 ? 1 : -1; return { x: p.x + ((a.a - p.x) * (k + 1)) / N, mira: m, vista: a.vista || (k === 0 && m !== p.mira ? 'frente' : 'lado'), inclina: l * 5.5 * fuerza, salto: p.salto + (k % 2 ? 6 : 0) * fuerza, pie: l * 13 * fuerza, pieAtras: -l * 13 * fuerza, brazoAtras: 10 - l * 12, ...(p.tiene ? {} : { brazo: 10 + l * 12 }) }; }), { x: a.a, mira: m }];
      },
    },
    corre: { largo: (p, a) => Math.max(2, Math.round(Math.abs(a.a - p.x) / (a.paso || 38))), f: (p, a, N) => ACCIONES.camina.f(p, a, N, 2.1) },
    salta: {
      def: 13, f: (p, a, N) => {
        const alto = a.alto ?? 110, x1 = a.a ?? p.x, v = Math.max(1, N - 6);
        return [rep(N, (k) => {
          if (k < 3) return { agacha: 6 + k * 4, brazo: p.tiene ? p.brazo : -10, brazoAtras: -10 };
          if (k >= N - 3) return { x: x1, agacha: [12, 7, 2][k - N + 3] };
          const u = (k - 2) / (v + 1);
          return { x: p.x + (x1 - p.x) * u, salto: p.salto + alto * 4 * u * (1 - u), brazo: p.tiene ? p.brazo : 130, brazoAtras: 130, pie: 14, pieAtras: 14 };
        }), { x: x1 }];
      },
    },
    habla: {       // el cuerpo NO se mueve: cambia la boca con cada sonido y la cabeza da saltitos de 1 a 3 unidades
      largo: (p, a) => { const t = String(a.di || ''); return Math.max(10, Math.round((t.split(/\s+/).length / 2.6 + (t.slice(0, -1).match(/[,.;:?!…]+/g) || []).length * 0.22) * POR_SEG)); },
      f: (p, a, N) => {
        const v = visemas(a.di, N); let n = 0, pausas = 0;
        return [rep(N, (k) => {
          if (k && v[k] !== v[k - 1]) { if ('va ve vi vo vu'.includes(v[k] || '-')) n++; if (!v[k]) pausas++; }
          const q = n % 5, d = { voz: a.di || null, di: a.globo === false ? null : a.di, cabezaX: p.cabezaX + [0, 1.4, -1, 0.8, -1.4][q], cabezaY: p.cabezaY + [0, -2.6, 0.6, -1.5, 1][q] };
          if (a.audio) d.habla = true; else if (v[k]) d.boca = v[k];
          if (a.gesto != null) d.brazo = k === 0 ? (p.brazo + a.gesto) / 2 : a.gesto - (pausas % 2) * 16;
          return d;
        })];
      },
    },
    saluda: { def: 16, f: (p, a, N) => [rep(N, (k) => ({ brazo: k === 0 ? 80 : 145 + ((k >> 1) % 2 ? 15 : -15), cabeza: p.cabeza + 4 }))] },
    asiente: { def: 10, f: (p, a, N) => [rep(N, (k) => ({ cabezaY: (k >> 1) % 2 ? 5 : 0, cabeza: p.cabeza + ((k >> 1) % 2 ? 4 : 0) }))] },
    niega: { def: 12, f: (p, a, N) => [rep(N, (k) => ({ cabezaX: [4, 0, -4, 0][(k >> 1) % 4], pupilaX: [6, 0, -6, 0][(k >> 1) % 4] }))] },
    tiembla: { def: 12, f: (p, a, N) => [rep(N, (k) => ({ x: p.x + (k % 2 ? 3 : -3), cabezaX: k % 2 ? -1.5 : 1.5 }))] },
    sobresalta: {
      def: 12, f: (p, a, N) => [rep(N, (k) => ({ ...CARAS.susto, ...(k < 2 ? { agacha: 10 } : k < 6 ? { salto: p.salto + [34, 40, 26, 10][k - 2], brazo: 110, brazoAtras: 110, cabezaY: -7 } : { brazo: 60, brazoAtras: 60 }) })), { ...CARAS.sorpresa }],
    },
    celebra: { def: 18, f: (p, a, N) => [rep(N, (k) => ({ salto: p.salto + [0, 16, 28, 34, 26, 12][k % 6], brazo: p.tiene ? p.brazo : 150 + ((k >> 1) % 2) * 14, brazoAtras: 150 - ((k >> 1) % 2) * 14, boca: 'abierta' }))] },
    flota: { def: 30, f: (p, a, N) => { const s1 = a.alto ?? 200, x1 = a.a ?? p.x; return [rep(N, (k) => { const u = suave((k + 1) / N), j = k >> 1; return { x: p.x + (x1 - p.x) * u, salto: p.salto + (s1 - p.salto) * u, inclina: [0, 3, 5, 3, 0, -3, -5, -3][j % 8], pie: j % 2 ? 22 : -6, pieAtras: j % 2 ? -6 : 22 }; }), { x: x1, salto: s1 }]; } },   // sube con «salto»: la sombra se queda en el suelo
    cae: {         // de pie → en el suelo en 3 dibujos; rebota una vez y se queda tumbado
      def: 8, f: (p, a, N) => { const g = -88 * p.mira, h = 34 * p.escala; return [rep(N, (k) => ({ rot: k === 0 ? g * 0.15 : k === 1 ? g * 0.6 : g, salto: k < 2 ? h * 0.4 * k : h + (k === 3 ? 12 : 0), brazo: 120, brazoAtras: 120, pie: k < 3 ? 20 : 0 })), { rot: g, salto: h, brazo: 80, brazoAtras: 80 }]; },
    },
    levanta: { def: 6, f: (p, a, N) => [rep(N, (k) => { const u = k < 2 ? 1 : k === 2 ? 0.45 : 0; return { rot: p.rot * u, salto: p.salto * u, agacha: k > 2 ? 10 : 0, brazo: 14, brazoAtras: 14 }; }), { rot: 0, salto: 0, brazo: 14, brazoAtras: 14 }] },
    vuela: {       // sale despedido: acelera, gira y puede crecer hacia la cámara
      def: 9, f: (p, a, N) => {
        const x1 = a.a ?? p.x, y1 = a.y1 ?? p.y, e1 = a.crece ? p.escala * a.crece : p.escala, giro = 360 * (a.vueltas ?? 1) * (x1 < p.x ? -1 : 1);
        return [rep(N, (k) => { const u = Math.pow((k + 1) / N, 1.5); return { x: p.x + (x1 - p.x) * u, y: p.y + (y1 - p.y) * u, escala: p.escala + (e1 - p.escala) * u, rot: p.rot + giro * u, capa: a.crece ? 9 : p.capa }; }), { x: x1, y: y1, escala: e1, rot: p.rot + giro, capa: a.crece ? 9 : p.capa }];
      },
    },
  };

  // ── Cámara: encuadra a quien se le diga, o corta sola siguiendo el diálogo ──
  function encuadre(it, k, pistas, donde, av) {
    if (!PLANOS.includes(it.plano)) { av(donde, `plano «${it.plano}» no existe.${parecido(it.plano, PLANOS)}`, 1); return it; }
    if (it.plano === 'general') return { x: 640, y: 360, zoom: 1, ...it };
    const ids = [].concat(it.de || Object.keys(pistas)).filter((id) => { if (pistas[id]) return true; av(donde, `«${id}» no tiene pista en esta escena.${parecido(id, Object.keys(pistas))}`, 1); return false; });
    if (!ids.length) return { x: 640, y: 360, zoom: 1, ...it };
    const cj = ids.map((id) => { const p = pistas[id].out[k] || pistas[id].fin, e = p.escala; return [p.x - 62 * e, p.y - p.salto - 192 * e, p.x + 62 * e, p.y - p.salto - { grupo: -8, medio: 30, cara: 76 }[it.plano] * e]; });
    const x0 = Math.min(...cj.map((c) => c[0])), y0 = Math.min(...cj.map((c) => c[1])), x1 = Math.max(...cj.map((c) => c[2])), y1 = Math.max(...cj.map((c) => c[3]));
    const z = tope(Math.min((W * 0.84) / (x1 - x0), (H * (it.plano === 'grupo' ? 0.66 : 0.72)) / (y1 - y0)), 1, 3.2);
    return { x: (x0 + x1) / 2, y: y0 + (H * (it.plano === 'cara' ? 0.22 : 0.26) * -1 + 360) / z, zoom: z, ...it };
  }
  function camaraSola(pistas) {      // abre en general, corta a quien habla y vuelve; nunca dos cortes en menos de 1,5 s
    const ev = Object.entries(pistas).flatMap(([id, p]) => p.marcas.filter((m) => m.haz === 'habla').map((m) => ({ ...m, id }))).sort((a, b) => a.k - b.k);
    const items = [{ plano: 'general' }], MIN = 1.5 * POR_SEG; let ult = 0, foco = null;
    ev.forEach((e, i) => {
      if (e.k - ult >= MIN) { items.push(e.id === foco ? { t: e.k / POR_SEG, plano: 'general' } : { t: e.k / POR_SEG, plano: 'medio', de: e.id }); foco = e.id === foco ? null : e.id; ult = e.k; }
      const v = e.fin + 6, s = ev[i + 1];
      if (foco && v - ult >= MIN && (!s || s.k - v >= MIN)) { items.push({ t: v / POR_SEG, plano: 'general' }); foco = null; ult = v; }
    });
    return items;
  }

  // ── Compilar ────────────────────────────────────────────────────────────
  const NUMERICAS = Object.keys(POSE).filter((k) => typeof POSE[k] === 'number');
  const DE_PASO = ['t', 'en', 'llega', 'haz', 'di', 'gesto', 'globo', 'alto', 'a', 'paso', 'cara', 'nota', 'audio', 'y1', 'crece', 'vueltas', 'plano', 'de'];

  function leerPose(it, base, donde, av, props) {
    const c = {};
    if (it.cara != null) { if (CARAS[it.cara]) Object.assign(c, CARAS[it.cara]); else av(donde, `cara «${it.cara}» no existe.${parecido(it.cara, Object.keys(CARAS))}`, 1); }
    for (const [k, v] of Object.entries(it)) {
      if (DE_PASO.includes(k)) continue;
      if (!(k in base)) { av(donde, `propiedad «${k}» no existe.${parecido(k, Object.keys(base))}`, 1); continue; }
      if (typeof base[k] === 'number' && !Number.isFinite(v)) { av(donde, `«${k}» debe ser un número.`, 1); continue; }
      if (k === 'boca' && !BOCAS[v]) { av(donde, `boca «${v}» no existe.${parecido(v, Object.keys(BOCAS))}`, 1); continue; }
      if (k === 'vista' && !VISTAS.includes(v)) { av(donde, `vista «${v}» no existe.${parecido(v, VISTAS)}`, 1); continue; }
      if (k === 'ojos' && !OJOS.includes(v)) { av(donde, `ojos «${v}» no existe.${parecido(v, OJOS)}`, 1); continue; }
      if ((k === 'tiene' || k === 'tieneAtras') && v && !props[v]) { av(donde, `«${v}» no está en «objetos».${Object.keys(props).length ? parecido(v, Object.keys(props)) : ''}`, 1); continue; }
      c[k] = v;
    }
    return c;
  }

  function pista(items, base, donde, av, props, encuadrar) {
    const out = [], marcas = [];
    let p = { ...base };
    (items || []).forEach((it, i) => {
      const aqui = `${donde}[${i}]`;
      if (it.t != null) {
        const d = Math.round(it.t * POR_SEG);
        if (d < out.length) av(aqui, `debía empezar en ${it.t} s, pero lo anterior termina en ${(out.length / POR_SEG).toFixed(1)} s. Acorta lo anterior o retrásalo.`, 1);
        while (out.length < d) out.push({ ...p });
      }
      if (it.plano != null) { if (encuadrar) it = encuadrar(it, out.length, aqui); else av(aqui, '«plano» solo va en la cámara.', 1); }
      const cambio = leerPose(it, base, aqui, av, props);
      if (it.haz) {
        const A = ACCIONES[it.haz];
        if (!A) { av(aqui, `acción «${it.haz}» no existe.${parecido(it.haz, Object.keys(ACCIONES))}`, 1); return; }
        if ((it.haz === 'camina' || it.haz === 'corre') && !Number.isFinite(it.a)) { av(aqui, '«' + it.haz + '» necesita "a": la x de destino.', 1); return; }
        p = { ...p, ...cambio };
        const N = tope(Math.round(it.en || (A.largo ? A.largo(p, it) : A.def)), 1, 600);
        const [ds, fin] = A.f(p, it, N);
        marcas.push({ haz: it.haz, k: out.length, fin: out.length + ds.length });
        ds.forEach((d) => out.push({ ...p, ...d }));
        p = { ...p, ...(fin || {}) };
        return;
      }
      // pose: en = cuántos dibujos dura; llega = en cuántos de ellos se mueve hasta la pose nueva (1 = corte)
      const N = tope(Math.round(it.en ?? 1), 1, 600), L = tope(Math.round(it.llega ?? 1), 1, N), p0 = p;
      p = { ...p, ...cambio };
      for (let k = 1; k <= N; k++) {
        const q = { ...p };
        if (k < L) for (const c of Object.keys(cambio)) if (typeof base[c] === 'number' && c !== 'mira' && c !== 'capa') q[c] = p0[c] + (p[c] - p0[c]) * suave(k / L);
        if (k === 1 && N > 1 && out.length && 'vista' in base) {   // girar pasa por la vista intermedia durante un dibujo
          if ((p0.vista === 'espalda') !== (p.vista === 'espalda') && p0.vista !== 'lado' && p.vista !== 'lado') q.vista = 'lado';
          else if (p0.mira !== p.mira && p0.vista === 'lado' && p.vista === 'lado') q.vista = 'frente';
        }
        out.push(q);
      }
    });
    return { out, fin: p, marcas };
  }

  function compilar(guion) {
    const avisos = [], vistos = new Set();
    const av = (donde, texto, grave = 0) => { const k = donde + texto.replace(/[\d.]+/g, ''); /* el mismo problema en varios dibujos se avisa una vez */ if (!vistos.has(k)) { vistos.add(k); avisos.push({ donde, texto, grave: !!grave }); } };
    const reparto = guion.reparto || {}, objetos = guion.objetos || {}, dibujos = [];
    const revisarDibujo = (d, donde) => (Array.isArray(d) ? d : []).forEach((f, i) => { if (!Array.isArray(f) || !FIGURAS.includes(f[0])) av(`${donde}[${i}]`, `figura «${f && f[0]}» no existe.${parecido(f && f[0], FIGURAS)}`, 1); });
    for (const [id, r] of Object.entries(reparto)) {
      for (const [k, tabla] of [['cabeza', CABEZAS], ['cuerpo', CUERPOS]]) if (r[k] && !tabla[r[k]]) av(`reparto.${id}`, `${k} «${r[k]}» no existe.${parecido(r[k], Object.keys(tabla))}`, 1);
      if (r.pelo && !PELOS[r.pelo.estilo]) av(`reparto.${id}`, `pelo «${r.pelo.estilo}» no existe.${parecido(r.pelo.estilo, Object.keys(PELOS))}`, 1);
      (r.piezas || []).forEach((q, i) => revisarDibujo(q.dibujo, `reparto.${id}.piezas[${i}]`));
    }
    for (const [id, o] of Object.entries(objetos)) revisarDibujo(o.dibujo, `objetos.${id}`);

    (guion.escenas || []).forEach((e, ne) => {
      const nom = e.nombre || `escena ${ne + 1}`;
      const fondo = typeof e.fondo === 'object' && e.fondo ? e.fondo : FONDOS[e.fondo || 'parque'];
      if (!fondo) av(nom, `fondo «${e.fondo}» no existe.${parecido(e.fondo, Object.keys(FONDOS))}`, 1);
      const F = fondo || FONDOS.parque, pistas = {};
      for (const [id, items] of Object.entries(e.pistas || {})) {
        if (!reparto[id] && !objetos[id]) { av(nom, `«${id}» no está en «reparto» ni en «objetos».${parecido(id, [...Object.keys(reparto), ...Object.keys(objetos)])}`, 1); continue; }
        const base = { ...POSE, ...(objetos[id] ? { escala: 1 } : {}) };
        pistas[id] = pista(items, { ...base, ...((reparto[id] || {}).pose || {}) }, `${nom} › ${id}`, av, objetos);
      }
      const cam = pista(e.camara === 'auto' ? camaraSola(pistas) : e.camara, CAMARA, `${nom} › camara`, av, {}, (it, k, d) => encuadre(it, it.t != null ? Math.max(k, Math.round(it.t * POR_SEG)) : k, pistas, d, av));
      const T = Math.max(1, Math.round((e.dura || 0) * POR_SEG), cam.out.length, ...Object.values(pistas).map((p) => p.out.length), ...(e.carteles || []).map((c) => Math.round(((c.t || 0) + (c.dura || 2)) * POR_SEG)));
      let firmaEsc = '', quieta = 0, firmaCam = '', plano = 0;
      for (let k = 0; k < T; k++) {
        const c = cam.out[k] || cam.fin, info = { caras: [], globos: [] }, els = [], globos = [];
        F.capas.forEach((q, i) => {
          const pr = q.prof ?? 1, z = 1 + (c.zoom - 1) * pr, cx = 640 + (c.x - 640) * pr, cy = 360 + (c.y - 360) * pr;
          els.push(poner(q.dibujo, { x: 640 - cx * z, y: 360 - cy * z, rot: 0, s: z, m: 1 }, `fondo${i}`, { sombra: 1.8 }));
        });
        const orden = Object.keys(pistas).map((id) => [id, pistas[id].out[k] || pistas[id].fin]).filter(([, p]) => p.visible).sort((a, b) => a[1].capa - b[1].capa);
        for (const [id, p0] of orden) {
          const p = { ...p0 };
          if (objetos[id]) {
            els.push(poner(objetos[id].dibujo, { x: 640 + (p.x - c.x) * c.zoom, y: 360 + (p.y - p.salto - c.y) * c.zoom, rot: p.rot + p.inclina, s: p.escala * (objetos[id].escala || 1) * c.zoom, m: p.mira < 0 ? -1 : 1 }, id, { grupo: id }));
            continue;
          }
          if (p.ojos === 'abiertos' && !p.voz && (k + Math.round(azar(id, 3) * 40)) % 43 === 42) p.ojos = 'cerrados';   // parpadeo
          const r = dibujarPersonaje(id, reparto[id], p, c, objetos, info);
          els.push(...r.els);
          if (p.di) globos.push(...globo(id, p.di, r.cabeza, r.s, info));
          // revisión automática de este dibujo
          const t = (k / POR_SEG).toFixed(1), antes = k ? pistas[id].out[k - 1] || pistas[id].fin : null, cara = info.caras[info.caras.length - 1];
          if (antes && antes.visible && Math.abs(antes.x - p.x) > 130) av(`${nom} › ${id}`, `salta ${Math.round(Math.abs(antes.x - p.x))} px de golpe en ${t} s. Usa «camina» o «llega».`);
          const fuera = cara.x < -cara.r || cara.x > W + cara.r || cara.y < -cara.r || cara.y > H + cara.r;
          if (p.di && fuera) av(`${nom} › ${id}`, `habla fuera de cuadro en ${t} s.`);
        }
        const t = (k / POR_SEG).toFixed(1), fe = JSON.stringify(orden), fc = JSON.stringify(c);
        quieta = fe === firmaEsc ? quieta + 1 : 0; firmaEsc = fe; plano = fc === firmaCam ? plano + 1 : 0; firmaCam = fc;
        if (quieta === 2 * POR_SEG && k < T - 1) av(nom, `nadie se mueve durante 2 s (hacia ${t} s). Que alguien mire, cambie la cara o reaccione, o acorta la pausa.`);
        if (plano === 12 * POR_SEG) av(nom, `la cámara lleva 12 s en el mismo plano (hasta ${t} s). Corta a una cara o usa "camara": "auto".`);
        for (const g of info.globos) {
          for (const r of info.caras) {
            const dx = tope(r.x, g.x, g.x + g.w) - r.x, dy = tope(r.y, g.y, g.y + g.h) - r.y;
            if (Math.hypot(dx, dy) < r.r * 0.75) av(nom, `el globo de «${g.id}» tapa la cara de «${r.id}» en ${t} s.`);
          }
          for (const o of info.globos) if (o !== g && g.id < o.id && g.x < o.x + o.w && o.x < g.x + g.w && g.y < o.y + o.h && o.y < g.y + g.h) av(nom, `los globos de «${g.id}» y «${o.id}» se enciman en ${t} s.`);
        }
        info.caras.forEach((a, i) => info.caras.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.55) av(nom, `las caras de «${a.id}» y «${b.id}» se enciman en ${t} s.`); }));
        els.push(...globos);
        for (const q of e.carteles || []) { const k0 = Math.round((q.t || 0) * POR_SEG); if (k >= k0 && k < k0 + Math.round((q.dura || 2) * POR_SEG)) els.push(...cartel(q, k - k0)); }
        els.push(LUZ);
        dibujos.push({ bg: color(F.cielo, '#a9d8e6'), els: els.filter(Boolean), escena: nom, primero: k === 0, voz: orden.filter(([, p]) => p.voz).map(([id, p]) => `${id}: ${p.voz}`).join(' / ') });
      }
      // ¿da tiempo de leer cada frase?
      for (const [id, items] of Object.entries(e.pistas || {})) (items || []).forEach((it) => {
        if (it.haz === 'habla' && it.di && it.en && it.en / POR_SEG < String(it.di).split(/\s+/).length / 3.6) av(`${nom} › ${id}`, `«${it.di}» dura ${(it.en / POR_SEG).toFixed(1)} s: es muy poco para leerla. Quita "en" y se calcula sola.`);
      });
    });
    if (!dibujos.length) av('guion', 'no tiene escenas.', 1);
    return { dibujos, avisos, segundos: dibujos.length / POR_SEG };
  }

  /** Une dibujos iguales seguidos (duran más) y reparte en archivos de ≤ 290 fotogramas, cortando entre escenas. */
  function exportar(guion, c = compilar(guion)) {
    const fr = [];
    for (const d of c.dibujos) {
      const firma = d.els.join(''), u = fr[fr.length - 1];
      if (u && u.firma === firma && u.escena === d.escena && u.exp + EXP <= 600) u.exp += EXP; else fr.push({ ...d, firma, exp: EXP });
    }
    const partes = [];
    let act = [];
    for (let i = 0; i < fr.length; i++) {
      if (fr[i].primero && act.length) { let j = i + 1; while (j < fr.length && !fr[j].primero) j++; if (act.length + j - i > MAX_DIAP) { partes.push(act); act = []; } }
      if (act.length >= MAX_DIAP) { partes.push(act); act = []; }
      act.push(fr[i]);
    }
    if (act.length) partes.push(act);
    return partes.map((l, k) => ({
      formato: 'presentaciones-v1', titulo: `${guion.titulo || 'Animación'}${partes.length > 1 ? ` · Parte ${k + 1} de ${partes.length}` : ''}`.slice(0, 120), tema: 'claro',
      anim: { fps: FPS, exp: EXP, bucle: false, vib: 0 },
      diapositivas: l.map((d, i) => ({ bg: d.bg, notas: `Fotograma ${i + 1}. ${d.escena}${d.voz ? ` — ${d.voz}` : ''}`, exp: d.exp, el: Object.fromEntries(d.els.map((h, z) => [`e${String(z + 1).padStart(5, '0')}`, { z: z + 1, h }])) })),
    }));
  }

  global.Taller = { compilar, exportar, visemas, FPS, EXP, POR_SEG, opciones: { acciones: Object.keys(ACCIONES), caras: Object.keys(CARAS), bocas: Object.keys(BOCAS), ojos: OJOS, vistas: VISTAS, planos: PLANOS, cabezas: Object.keys(CABEZAS), cuerpos: Object.keys(CUERPOS), pelos: Object.keys(PELOS), fondos: Object.keys(FONDOS), figuras: FIGURAS, pose: NUMERICAS } };
})(typeof window !== 'undefined' ? window : globalThis);
