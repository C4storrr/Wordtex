// Más piezas para la maqueta: ciudad grande, campo, interiores, objetos y formas sueltas. Necesita piezas.js.
(function () {
  'use strict';
  const { MAT, CATALOGO: C, caras, disco, redondo, ventana, puerta, bola, faros, rasgado, mancha, oscuro, claro, mezcla, clamp } = window.MaquetaPiezas;
  const { cos, sin, PI, max, min, round, floor, hypot } = Math, TODAS = ['y', 'x', '-y', '-x'], VIDRIO = '#9fd0dc', TRONCO = '#7c5a40', HIERRO = '#2e3d42';

  // sólido de revolución: perfil [[radio, z], …] de abajo hacia arriba
  function torno(m, P, col, o = {}) {
    const n = o.n || 14, x0 = o.x || 0, y0 = o.y || 0, en = (i, r, z) => { const a = i / n * 2 * PI; return [x0 + cos(a) * r, y0 + sin(a) * r, z]; };
    for (let k = 0; k + 1 < P.length; k++) { const [r0, z0] = P[k], [r1, z1] = P[k + 1], l = hypot(z1 - z0, r0 - r1) || 1, nh = (z1 - z0) / l, nz = (r0 - r1) / l, c = Array.isArray(col) ? col[k % col.length] : col; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; m.cara([en(i, r0, z0), en(i + 1, r0, z0), en(i + 1, r1, z1), en(i, r1, z1)], [cos(a) * nh, sin(a) * nh, nz], c, o.mat || 0); } }
    const [r, z] = P[P.length - 1]; if (r > 0.001) m.plancha(disco(x0, y0, r, r, n), z - 0.001, z, o.tapa || (Array.isArray(col) ? col[0] : col), { mat: o.mat || 0 }); return m;
  }
  const tabla = (m, x, y, z, w, d, h, col) => m.caja(x - w / 2, y - d / 2, z, w, d, h, col);
  const patas = (m, w, d, h, col, g = 0.06) => { for (const a of [-1, 1]) for (const b of [-1, 1]) tabla(m, a * (w / 2 - g), b * (d / 2 - g), 0, g, g, h, col); };

  // ── Ciudad ──
  function rascacielos(m, o, R) {
    const { w, d, h } = o, c = o.color, n = max(2, o.pisos || round(h / 0.62)), ph = (h - 0.5) / n, K = caras(0, 0, w, d), vid = o.vidrio || '#86b9c9';
    m.caja(0, 0, 0, w, d, h, c); m.caja(-0.05, -0.05, 0, w + 0.1, d + 0.1, 0.46, oscuro(c, 0.25));
    for (const k of TODAS) { const F = K[k], a = max(2, round(F.L / 0.5)), u = (F.L - 0.2) / a; for (let p = 0; p < n; p++) for (let i = 0; i < a; i++) m.hoja(F, 0.1 + i * u + 0.03, 0.5 + p * ph + ph * 0.12, u - 0.06, ph * 0.72, 0.012, vid, MAT.ventana); }
    puerta(m, K[o.frente || 'y'], K[o.frente || 'y'].L / 2 - 0.25, 0.02, 0.5, 0.42, oscuro(c, 0.45));
    if (o.letrero) { const F = K[o.frente || 'y'], lw = min(F.L * 0.9, 0.24 * String(o.letrero).length + 0.4); m.bloque(F, (F.L - lw) / 2 - 0.04, h - 0.56, lw + 0.08, 0.5, 0, 0.08, oscuro(c, 0.3)); m.letrero(F, (F.L - lw) / 2, h - 0.52, lw, 0.42, 0.09, o.letrero, o.acento || '#fbf4e6', o.tinta || '#3a2c28'); }
    azotea(m, o, R, h); m.caja(w * 0.3, d * 0.3, h, w * 0.4, d * 0.4, 0.4, claro(c, 0.15)); if (h > 6) { m.caja(w / 2 - 0.025, d / 2 - 0.025, h + 0.4, 0.05, 0.05, 1.1, HIERRO); m.caja(w / 2 - 0.05, d / 2 - 0.05, h + 1.5, 0.1, 0.1, 0.1, '#e2483d', { mat: MAT.luz }); }
  }
  // terraza: jardín o paneles solares encima de cualquier edificio
  function azotea(m, o, R, h) {
    const { w, d } = o; if (o.verde) { m.plancha(rasgado(R, 0.14, 0.14, w - 0.28, d - 0.28, 0.04), h + 0.04, h + 0.16, '#6fa757', { mat: MAT.pasto }); for (let i = 0, n = clamp(round(w * d * 0.9), 3, 14); i < n; i++) { const r = 0.13 + R() * 0.13; bola(m, 0.35 + R() * (w - 0.7), 0.35 + R() * (d - 0.7), h + 0.16 + r * 0.7, r, r, ['#4c8f63', '#86a84a', '#5f9c4c'][floor(R() * 3)], R, 4); } }
    if (o.paneles) for (let x = 0.25; x + 0.6 <= w - 0.1; x += 0.72) for (let y = 0.25; y + 0.5 <= d - 0.1; y += 0.66) { m.cara([[x, y + 0.5, h + 0.1], [x + 0.6, y + 0.5, h + 0.1], [x + 0.6, y, h + 0.34], [x, y, h + 0.34]], [0, 0.43, 0.9], '#2d4d7a', 0, 0.6, 0.55); m.cara([[x + 0.6, y, h + 0.04], [x, y, h + 0.04], [x, y, h + 0.34], [x + 0.6, y, h + 0.34]], [0, -1, 0], '#8b9196'); }
  }
  function fabrica(m, o, R) {
    const { w, d, h } = o, c = o.color || '#a65d4b', K = caras(0, 0, w, d), n = max(2, round(w / 1.2)), a = w / n; m.caja(0, 0, 0, w, d, h, c); m.caja(-0.05, -0.05, 0, w + 0.1, d + 0.1, 0.14, oscuro(c, 0.4));
    for (let i = 0; i < n; i++) m.recorte([[i * a, h], [(i + 1) * a, h], [i * a, h + 0.62]], 0, d, claro(c, 0.18), { lado: '#b9bdbd' });
    for (const k of TODAS) { const F = K[k], q = max(1, round(F.L / 0.95)); for (let i = 0; i < q; i++) ventana(m, F, (i + 0.2) * F.L / q, h * 0.45, F.L / q * 0.6, h * 0.34); }
    m.bloque(K.y, w * 0.62, 0, 0.9, h * 0.62, 0.03, 0.06, oscuro(c, 0.45)); if (o.letrero) { const lw = min(w * 0.55, 0.22 * String(o.letrero).length + 0.4); m.letrero(K.y, 0.15, h * 0.82, lw, 0.3, 0.07, o.letrero, o.acento || '#fbf4e6', o.tinta || '#3a2c28'); }
    for (const x of [w * 0.2, w * 0.2 + 0.75]) { torno(m, [[0.24, h], [0.17, h + 2.1], [0.2, h + 2.1], [0.2, h + 2.22]], [oscuro(c, 0.15), claro(c, 0.3), claro(c, 0.3)], { x, y: d * 0.28, n: 10, tapa: '#33282a' }); }
  }
  function iglesia(m, o) {
    const { w, d, h } = o, c = o.color || '#f4ecdc', t = o.techo || '#8c4a3a', K = caras(0, 0, w, d), L = w; m.caja(0, 0, 0, w, d, h, c);
    m.recorte([[-0.1, h], [L + 0.1, h], [L / 2, h + w * 0.42]], 0.0, d, c); for (const s of [0, 1]) { const p = s ? [[L / 2, h + w * 0.42], [L + 0.14, h - 0.04], [L + 0.14, h + 0.05], [L / 2, h + w * 0.42 + 0.09]] : [[-0.14, h - 0.04], [L / 2, h + w * 0.42], [L / 2, h + w * 0.42 + 0.09], [-0.14, h + 0.05]]; m.recorte(p, -0.08, d + 0.08, t); }
    for (const k of ['x', '-x']) for (let i = 0, n = max(2, round(d / 0.9)); i < n; i++) ventana(m, K[k], (i + 0.3) * d / n, h * 0.35, d / n * 0.35, h * 0.42);
    const b = w * 0.42, x = w / 2 - b / 2, y = d - b * 0.6, z = h + w * 0.95; m.caja(x, y, 0, b, b, z, claro(c, 0.2)); const T = caras(x, y, x + b, y + b); puerta(m, T.y, b / 2 - 0.2, 0, 0.4, 0.75, '#6b4335'); for (const k of TODAS) m.hoja(T[k], b * 0.3, z - b * 0.75, b * 0.4, b * 0.5, 0.012, '#4a4f57'); m.caja(x - 0.06, y - 0.06, z, b + 0.12, b + 0.12, 0.07, claro(c, 0.5));
    const e = [[x - 0.06, y - 0.06], [x + b + 0.06, y - 0.06], [x + b + 0.06, y + b + 0.06], [x - 0.06, y + b + 0.06]], p = [x + b / 2, y + b / 2, z + b * 1.25]; e.forEach((q, i) => { const r = e[(i + 1) % 4], s = [(q[0] + r[0]) / 2 - p[0], (q[1] + r[1]) / 2 - p[1]], l = hypot(...s); m.tri([...q, z + 0.07], [...r, z + 0.07], p, [s[0] / l * 0.85, s[1] / l * 0.85, 0.5], t); });
    m.caja(p[0] - 0.02, p[1] - 0.02, p[2] - 0.06, 0.04, 0.04, 0.42, '#e6b94f'); m.caja(p[0] - 0.12, p[1] - 0.02, p[2] + 0.18, 0.24, 0.04, 0.04, '#e6b94f');
  }
  const estadio = (m, o) => { const c = o.color || '#c4bfb6', r = o.radio; m.plancha(disco(0, 0, r * 0.62, r * 0.45, 30), 0, 0.05, '#7fb765', { mat: MAT.pasto }); for (let k = 0; k < 5; k++) { const a = disco(0, 0, r * (0.66 + k * 0.08), r * (0.49 + k * 0.08), 34), b = disco(0, 0, r * (0.74 + k * 0.08), r * (0.57 + k * 0.08), 34), z = 0.2 + k * 0.22, col = k % 2 ? c : ['#c8553d', '#4b7fa8', '#e8a33d'][k % 3]; a.forEach((p, i) => { const j = (i + 1) % a.length; m.cara([p, a[j], b[j], b[i]].map((q) => [...q, z]), [0, 0, 1], col); const u = (i + 0.5) / a.length * 2 * PI; m.cara([[...a[j], z - 0.22], [...p, z - 0.22], [...p, z], [...a[j], z]], [-cos(u), -sin(u), 0], oscuro(c, 0.15)); if (k === 4) m.cara([[...b[i], 0], [...b[j], 0], [...b[j], z], [...b[i], z]], [cos(u), sin(u), 0], claro(c, 0.2)); }); } };

  // ── Vehículos que faltaban ──
  function articulado(m, o) {
    const c = o.color, y = 0.45; for (const [a, b] of [[-2.5, -0.1], [0.15, 2.5]]) { m.recorte(redondo(a, 0.2, b - a, 1.06, 0.1, 4), -y, y, c, { atras: c }); m.caja(a + 0.08, -y + 0.05, 1.26, b - a - 0.16, y * 2 - 0.1, 0.05, '#fbf4e6'); const K = caras(a, -y, b, y); for (const k of ['y', '-y']) { for (let i = 0; i < 5; i++) m.hoja(K[k], 0.14 + i * 0.44, 0.74, 0.36, 0.36, 0.01, VIDRIO, MAT.ventana); m.bloque(K[k], 0.02, 0.56, b - a - 0.04, 0.05, 0, 0.014, '#fbf4e6'); m.bloque(K[k], 1.0, 0.26, 0.34, 0.86, 0, 0.012, oscuro(c, 0.35)); } }
    m.caja(-0.12, -y + 0.05, 0.26, 0.29, y * 2 - 0.1, 0.94, '#3c4148'); const K = caras(-2.5, -y, 2.5, y); m.hoja(K.x, 0.08, 0.62, 0.74, 0.42, 0.01, VIDRIO, MAT.ventana); m.letrero(K.x, 0.14, 1.07, 0.62, 0.13, 0.014, o.linea || 'CENTRO', '#2b2622', '#ffc65c'); faros(m, K, 0.38, 0.17); if (o.letrero) for (const k of ['y', '-y']) m.letrero(K[k], 1.0, 0.36, 2.2, 0.18, 0.016, o.letrero, c, '#fff8ea');
  }
  function avion(m, o) {
    const c = o.color, tubo = (x0, r0, x1, r1, col) => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, q = (a + b) / 2, P = (x, r, t) => [x, cos(t) * r, 0.5 + sin(t) * r]; m.cara([P(x0, r0, a), P(x1, r1, a), P(x1, r1, b), P(x0, r0, b)], [(r0 - r1) * 0.8, cos(q), sin(q)], Array.isArray(col) ? col[i >= 6 ? 1 : 0] : col); } };
    tubo(-1.2, 0.3, 1.1, 0.3, ['#fdfdfb', claro(c, 0.65)]); tubo(1.1, 0.3, 1.45, 0.2, '#fdfdfb'); tubo(1.45, 0.2, 1.62, 0.02, c); tubo(-2.0, 0.08, -1.2, 0.3, ['#fdfdfb', claro(c, 0.65)]);
    for (const s of [1, -1]) { m.plancha([[0.45, s * 0.2], [-0.15, s * 0.2], [-0.75, s * 2.0], [-0.45, s * 2.0]], 0.4, 0.45, '#dfe5e8'); m.plancha([[-1.45, s * 0.1], [-1.85, s * 0.1], [-2.05, s * 0.75], [-1.85, s * 0.75]], 0.62, 0.66, '#dfe5e8'); m.caja(0.0, s * 0.85 - 0.11, 0.18, 0.5, 0.22, 0.22, c); for (let i = 0; i < 7; i++) m.cara([[-0.95 + i * 0.28, s * 0.302, 0.54], [-0.8 + i * 0.28, s * 0.302, 0.54], [-0.8 + i * 0.28, s * 0.288, 0.67], [-0.95 + i * 0.28, s * 0.288, 0.67]], [0, s, 0], '#4a6a7a', MAT.ventana, 0.15, 0.13); }
    m.recorte([[-1.35, 0.74], [-1.95, 0.6], [-2.1, 1.35], [-1.8, 1.35]], -0.035, 0.035, c, { atras: c });
  }

  // ── Interiores ──
  function cuarto(m, o) {
    const { w, d, h } = o, p = o.color || '#e9d8b4', g = 0.12, s = o.techo || '#b5824f', n = round(w / 0.5); for (let i = 0; i < n; i++) m.caja(-w / 2 + i * w / n + 0.004, -d / 2, -0.02, w / n - 0.008, d, 0.06, i % 2 ? s : claro(s, 0.08)); m.caja(-w / 2 - g, -d / 2 - g, -0.14, w + g, d + g, 0.12, oscuro(s, 0.3));
    m.caja(-w / 2 - g, -d / 2 - g, 0, w + g, g, h, p); m.caja(-w / 2 - g, -d / 2, 0, g, d, h, claro(p, 0.14)); m.caja(-w / 2, -d / 2, 0.04, w, 0.03, 0.14, GUARDA); m.caja(-w / 2, -d / 2, 0.04, 0.03, d, 0.14, GUARDA);
    const F = { n: [0, 1, 0], P: (u, k, z) => [-w / 2 + u, -d / 2 + k, z] }, G = { n: [1, 0, 0], P: (u, k, z) => [-w / 2 + k, d / 2 - u, z] }; if (!o.sinVentana) { ventana(m, F, w * 0.6, h * 0.38, min(1.4, w * 0.26), h * 0.36); ventana(m, G, d * 0.35, h * 0.38, min(1.2, d * 0.28), h * 0.36); }
  }
  const GUARDA = '#f2e6cc';

  const N = {
    rascacielos: { ancla: 'esquina', def: { w: 2.5, d: 2.5, h: 8, color: '#b9c4c9' }, hace: rascacielos },
    fabrica: { ancla: 'esquina', def: { w: 4.2, d: 2.8, h: 1.5, color: '#a65d4b' }, hace: fabrica, humo: (o) => [[o.w * 0.2, o.d * 0.28, o.h + 2.3], [o.w * 0.2 + 0.75, o.d * 0.28, o.h + 2.3]] },
    iglesia: { ancla: 'esquina', def: { w: 1.9, d: 3, h: 1.5, color: '#f4ecdc' }, hace: iglesia },
    estadio: { def: { radio: 4 }, caja: (o) => [o.radio, o.radio * 0.85], hace: estadio },
    puente: { blando: 1, def: { w: 6, d: 2, h: 1.1 }, hace: (m, o) => { const { w, d, h } = o, c = o.color || '#c4bfb6', n = 12, z = (i) => sin(i / n * PI) * h; for (let i = 0; i < n; i++) { const x0 = -w / 2 + i * w / n, x1 = x0 + w / n; m.recorte([[x0, z(i)], [x1, z(i + 1)], [x1, z(i + 1) + 0.14], [x0, z(i) + 0.14]], -d / 2, d / 2, c, { lado: i % 2 ? '#8b8580' : '#938d87' }); for (const s of [-1, 1]) m.caja(x0 + w / n / 2 - 0.03, s * (d / 2 - 0.04) - 0.03, z(i + 0.5), 0.06, 0.06, 0.5, oscuro(c, 0.35)); } } },
    antena: { def: { w: 0.8, d: 0.8, h: 5 }, hace: (m, o) => { const h = o.h, c = o.color || '#c8553d'; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 6; i++) { const r = (k) => 0.36 * (1 - k / 6.4); m.caja(a * r(i + 0.5) - 0.03, b * r(i + 0.5) - 0.03, i * h / 6, 0.06, 0.06, h / 6, i % 2 ? '#fbf4e6' : c); } for (let i = 1; i < 6; i++) { const r = 0.36 * (1 - i / 6.4); m.caja(-r, -r, i * h / 6, r * 2, r * 2, 0.04, '#8b9196'); } m.caja(-0.06, -0.06, h, 0.12, 0.12, 0.14, '#e2483d', { mat: MAT.luz }); } },
    // campo y clima
    palma: { def: { w: 0.7, d: 0.7 }, hace: (m, o, R) => { const h = o.alto || 2.6, c = o.color || '#5c9c4c'; torno(m, [[0.11, 0], [0.07, h * 0.5], [0.06, h]], ['#a08662', '#8f7553'], { n: 8 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + R() * 0.3, l = h * 0.34, P = (t, s, z) => [cos(a) * t - sin(a) * s, sin(a) * t + cos(a) * s, h + z]; m.cara([P(0, -0.03, 0), P(0, 0.03, 0), P(l * 0.55, 0.13, 0.16), P(l * 0.55, -0.13, 0.16)], [0, 0, 1], c); m.tri(P(l * 0.55, -0.13, 0.16), P(l * 0.55, 0.13, 0.16), P(l, 0, -0.22), [cos(a) * 0.5, sin(a) * 0.5, 0.8], oscuro(c, 0.12)); } } },
    cactus: { def: { w: 0.5, d: 0.5 }, hace: (m, o) => { const h = o.alto || 1.3, c = o.color || '#4c8f63', T = (x, z0, z1, r) => torno(m, [[r, z0], [r, z1 - r], [r * 0.7, z1 - r * 0.3], [0.01, z1]], c, { x, n: 10 }); T(0, 0, h, 0.15); T(0.3, h * 0.42, h * 0.86, 0.08); T(-0.28, h * 0.3, h * 0.68, 0.08); m.caja(0, -0.06, h * 0.42, 0.32, 0.12, 0.12, c); m.caja(-0.3, -0.06, h * 0.3, 0.3, 0.12, 0.12, c); } },
    frailejon: { def: { w: 0.5, d: 0.5 }, hace: (m, o, R) => { const h = o.alto || 1.1, c = o.color || '#a9b86a'; torno(m, [[0.12, 0], [0.14, h * 0.62]], '#6d5a41', { n: 9 }); for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI + k * 0.3, l = h * (k ? 0.24 : 0.36), z = h * 0.6, u = k ? 0.34 : 0.1; m.tri([cos(a + 0.22) * 0.07, sin(a + 0.22) * 0.07, z], [cos(a - 0.22) * 0.07, sin(a - 0.22) * 0.07, z], [cos(a) * l, sin(a) * l, z + h * u], [cos(a) * 0.4, sin(a) * 0.4, 0.8], mezcla(c, '#ffffff', R() * 0.25)); } bola(m, 0, 0, h * 0.72, 0.08, 0.08, '#e6b94f', R, 4); } },
    flor: { blando: 1, def: { w: 0.2, d: 0.2 }, hace: (m, o) => { const c = o.color || '#e8a33d', h = o.alto || 0.42; m.caja(-0.012, -0.012, 0, 0.024, 0.024, h, '#4c8f63'); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; m.plancha(disco(cos(a) * 0.075, sin(a) * 0.075, 0.055, 0.055, 8), h, h + 0.014, c); } m.plancha(disco(0, 0, 0.05, 0.05, 8), h, h + 0.035, '#fbf4e6'); } },
    sol: { aire: 1, plana: 1, def: { w: 3, d: 0.2 }, hace: (m, o) => { const r = o.w / 2, c = o.color || '#ffc94d'; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, q = (k, b) => [cos(a + b) * r * k, sin(a + b) * r * k]; m.recorte([q(0.72, -0.14), q(0.72, 0.14), q(1, 0)], -0.03, 0.0, '#f59a3c', { mat: MAT.luz }); } m.recorte(disco(0, 0, r * 0.66, r * 0.66, 28), -0.02, 0.05, c, { mat: MAT.luz }); } },
    luna: { aire: 1, plana: 1, def: { w: 2, d: 0.2 }, hace: (m, o) => { const r = o.w / 2; m.recorte(disco(0, 0, r, r, 28), -0.03, 0.03, o.color || '#f4efdc', { mat: MAT.luz }); for (const [x, z, q] of [[-0.3, 0.25, 0.2], [0.3, -0.1, 0.14], [-0.1, -0.42, 0.16]]) m.recorte(disco(x * r, z * r, q * r, q * r, 12), 0.03, 0.04, '#d9d2b8', { mat: MAT.luz }); } },
    humo: { aire: 1, def: { w: 0.5, d: 0.5 }, hace: (m) => m.caja(-0.001, -0.001, 0, 0.002, 0.002, 0.002, '#ffffff'), humo: () => [[0, 0, 0]] },
    // objetos y formas para explicar
    flecha: { blando: 1, plana: 1, def: { w: 0.8, d: 0.1 }, hace: (m, o) => { const h = o.alto || 1.6, w = o.w, c = o.color || '#c8553d', s = o.hacia, P = [[-w * 0.2, 0], [w * 0.2, 0], [w * 0.2, h * 0.62], [w / 2, h * 0.62], [0, h], [-w / 2, h * 0.62], [-w * 0.2, h * 0.62]], g = s === 'abajo' ? ([x, z]) => [-x, h - z] : s === 'derecha' ? ([x, z]) => [z - h / 2, w / 2 - x] : s === 'izquierda' ? ([x, z]) => [h / 2 - z, w / 2 + x] : (p) => p; m.recorte(P.map(g), -0.05, 0.05, c, { lado: claro(c, 0.3) }); } },
    cubo: { def: { w: 1, d: 1 }, hace: (m, o) => m.caja(-o.w / 2, -o.d / 2, 0, o.w, o.d, o.alto || o.h || o.w, o.color || '#4b7fa8') },
    cilindro: { def: { radio: 0.5 }, caja: (o) => [o.radio, o.radio], hace: (m, o) => torno(m, [[o.radio, 0], [o.radio, o.alto || 1]], o.color || '#e8a33d', { n: 26, tapa: claro(o.color || '#e8a33d', 0.2) }) },
    cono: { def: { radio: 0.5 }, caja: (o) => [o.radio, o.radio], hace: (m, o) => torno(m, [[o.radio, 0], [0.005, o.alto || 1.2]], o.color || '#3f9a8c', { n: 22 }) },
    esfera: { def: { radio: 0.5 }, caja: (o) => [o.radio, o.radio], hace: (m, o, R) => bola(m, 0, 0, o.radio, o.radio, o.radio, o.color || '#c8553d', R, 9) },
    pedestal: { blando: 1, def: { radio: 1.2 }, caja: (o) => [o.radio, o.radio], hace: (m, o) => { const r = o.radio, c = o.color || '#e9d8b4', h = o.alto || 0.5; torno(m, [[r * 1.08, 0], [r * 1.08, h * 0.3], [r, h * 0.3], [r, h]], [oscuro(c, 0.12), oscuro(c, 0.12), c], { n: 34, tapa: claro(c, 0.3) }); } },
    forma: { blando: 1, def: { w: 1, d: 1 }, hace: (m, o) => { const c = o.color || '#4f8a8b'; if (Array.isArray(o.puntos) && o.puntos.length > 2) m.plancha(o.puntos, 0, o.alto || 0.2, c, { lado: oscuro(c, 0.15) }); } },
    tarjeta: { def: { w: 2.4, d: 0.14 }, hace: (m, o) => { const w = o.w, h = o.alto || 1.4, z = o.z0 || 0.15; m.caja(-w / 2, -0.05, z, w, 0.1, h, o.acento || '#2b2622'); for (const s of [1, -1]) m.letrero(caras(-w / 2, -0.05, w / 2, 0.05)[s > 0 ? 'y' : '-y'], 0.06, z + 0.06, w - 0.12, h - 0.12, 0.008, o.texto || '', o.color || '#fbf4e6', o.tinta || '#3a2c28'); for (const x of [-w * 0.3, w * 0.3]) m.caja(x - 0.12, -0.24, 0, 0.24, 0.48, z, '#8b9196'); } },
    pantalla: { def: { w: 2, d: 0.3 }, hace: (m, o) => { const w = o.w, h = o.alto || w * 0.58, z = o.z0 || 0.3; m.caja(-w / 2, -0.06, z, w, 0.12, h, '#23262b'); m.letrero(caras(-w / 2, -0.06, w / 2, 0.06).y, 0.06, z + 0.06, w - 0.12, h - 0.12, 0.008, o.texto || '', o.color || '#2d4d7a', o.tinta || '#fff8ea'); m.caja(-0.08, -0.05, 0.04, 0.16, 0.1, z, '#3c4148'); m.caja(-0.4, -0.2, 0, 0.8, 0.4, 0.05, '#3c4148'); } },
    telefono: { plana: 1, def: { w: 1, d: 0.1 }, hace: (m, o) => { const w = o.w, h = w * 2; m.recorte(redondo(-w / 2, 0, w, h, w * 0.14, 4), -0.06, 0.06, '#23262b'); m.letrero({ n: [0, 1, 0], P: (u, k, z) => [-w / 2 + u, 0.065 + k, z] }, w * 0.07, h * 0.06, w * 0.86, h * 0.86, 0, o.texto || '', o.color || '#3f9a8c', o.tinta || '#fff8ea'); } },
    libro: { blando: 1, def: { w: 0.7, d: 0.95 }, hace: (m, o) => { const c = o.color || '#c8553d', h = o.alto || 0.16; m.caja(-o.w / 2, -o.d / 2, 0, o.w, o.d, 0.025, c); m.caja(-o.w / 2 + 0.02, -o.d / 2 + 0.03, 0.025, o.w - 0.06, o.d - 0.06, h, '#fbf4e6'); m.caja(-o.w / 2, -o.d / 2, h + 0.025, o.w, o.d, 0.025, c); m.caja(-o.w / 2 - 0.02, -o.d / 2, 0, 0.03, o.d, h + 0.05, oscuro(c, 0.15)); } },
    monedas: { blando: 1, def: { w: 0.4, d: 0.4 }, hace: (m, o, R) => { const n = clamp(round(o.pisos || 6), 1, 30), c = o.color || '#e6b94f'; for (let i = 0; i < n; i++) torno(m, [[0.19, i * 0.065], [0.19, i * 0.065 + 0.055]], i % 2 ? c : oscuro(c, 0.1), { x: (R() - 0.5) * 0.04, y: (R() - 0.5) * 0.04, n: 16, tapa: claro(c, 0.2) }); } },
    // interiores
    cuarto: { blando: 1, def: { w: 6, d: 5, h: 2.6 }, hace: cuarto },
    mesa: { def: { w: 1.5, d: 0.85 }, hace: (m, o) => { const c = o.color || '#a9713f', h = o.alto || 0.55; patas(m, o.w, o.d, h, oscuro(c, 0.2)); tabla(m, 0, 0, h, o.w, o.d, 0.07, c); } },
    silla: { def: { w: 0.45, d: 0.45 }, hace: (m, o) => { const c = o.color || '#c8553d'; patas(m, 0.42, 0.42, 0.3, '#7c5a40', 0.05); tabla(m, 0, 0, 0.3, 0.44, 0.44, 0.06, c); tabla(m, 0, -0.2, 0.36, 0.44, 0.05, 0.48, claro(c, 0.1)); } },
    cama: { def: { w: 1.3, d: 2 }, hace: (m, o) => { const c = o.color || '#4b7fa8', { w, d } = o; tabla(m, 0, 0, 0, w, d, 0.22, '#a9713f'); tabla(m, 0, 0, 0.22, w - 0.06, d - 0.06, 0.16, '#fbf4e6'); tabla(m, 0, d * 0.14, 0.24, w + 0.02, d * 0.7, 0.18, c); tabla(m, 0, -d * 0.36, 0.38, w * 0.7, d * 0.18, 0.1, '#ffffff'); tabla(m, 0, -d / 2 - 0.03, 0, w + 0.06, 0.08, 0.8, '#7c5a40'); } },
    planta: { blando: 1, def: { w: 0.4, d: 0.4 }, hace: (m, o, R) => { torno(m, [[0.13, 0], [0.19, 0.3]], o.acento || '#c8553d', { n: 12, tapa: '#5b4335' }); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, l = 0.26 + R() * 0.1, z = 0.62 + R() * 0.3, c = i % 2 ? '#4c8f63' : '#6fa757', P = (t, s, h) => [cos(a) * t - sin(a) * s, sin(a) * t + cos(a) * s, h]; for (const q of [1, -1]) m.cara([P(0, 0, 0.3), P(l * 0.6, 0.09, z * 0.8), P(l, 0, z), P(l * 0.6, -0.09, z * 0.8)], [cos(a) * 0.6 * q, sin(a) * 0.6 * q, 0.5 * q], c); } } },
    lampara: { def: { w: 0.4, d: 0.4 }, hace: (m, o) => { torno(m, [[0.18, 0], [0.18, 0.04]], HIERRO, { n: 14 }); m.caja(-0.018, -0.018, 0.04, 0.036, 0.036, 1.2, HIERRO); torno(m, [[0.26, 1.16], [0.16, 1.5]], o.color || '#ffe2a3', { n: 16, mat: MAT.luz }); m.luz(0, 0, 1.2, 3.4); } },
    estante: { def: { w: 1.4, d: 0.36, h: 1.7 }, hace: (m, o, R) => { const { w, d, h } = o, c = o.color || '#a9713f', n = max(2, round(h / 0.45)); m.caja(-w / 2, -d / 2, 0, w, 0.03, h, oscuro(c, 0.25)); for (const x of [-w / 2, w / 2 - 0.05]) m.caja(x, -d / 2, 0, 0.05, d, h, c); for (let i = 0; i <= n; i++) m.caja(-w / 2, -d / 2, i * (h - 0.05) / n, w, d, 0.05, c); const K = ['#c8553d', '#4b7fa8', '#e8a33d', '#3f9a8c', '#fbf4e6', '#7a6fae']; for (let i = 0; i < n; i++) for (let x = -w / 2 + 0.08; x < w / 2 - 0.2;) { const g = 0.05 + R() * 0.07; if (R() < 0.86) m.caja(x, -d / 2 + 0.05, i * (h - 0.05) / n + 0.05, g, d * 0.6, (h / n) * (0.5 + R() * 0.3), K[floor(R() * 6)]); x += g + 0.006; } } },
    ventilador: { def: { w: 0.5, d: 0.4 }, hace: (m) => { torno(m, [[0.2, 0], [0.2, 0.05]], HIERRO, { n: 14 }); m.caja(-0.025, -0.025, 0.05, 0.05, 0.05, 0.85, '#8b9196'); m.caja(-0.07, -0.08, 0.86, 0.14, 0.2, 0.14, HIERRO); }, gira: { z: 0.93, y: 0.15, vel: 1.7, hace: (m, o) => { for (let i = 0; i < 4; i++) { const a = i * PI / 2, g = ([x, z]) => [x * cos(a) - z * sin(a), x * sin(a) + z * cos(a)]; m.recorte([[0.02, 0.03], [0.14, 0.12], [0.12, 0.36], [-0.04, 0.3]].map(g), 0, 0.02, o.color || '#4b7fa8'); } m.recorte(disco(0, 0, 0.06, 0.06, 10), 0, 0.06, '#fbf4e6'); } } },
  };
  // ── Bogotá ──
  function cupula(m, x, y, z, r, col, alto = 1) { torno(m, [0, 1, 2, 3, 4, 5].map((i) => [max(0.004, cos(i / 5 * PI / 2) * r), z + sin(i / 5 * PI / 2) * r * alto]), col, { x, y, n: 16 }); }
  const cruz = (m, x, y, z, e = 1) => { m.caja(x - 0.025 * e, y - 0.025 * e, z, 0.05 * e, 0.05 * e, 0.5 * e, '#e6b94f'); m.caja(x - 0.14 * e, y - 0.025 * e, z + 0.28 * e, 0.28 * e, 0.05 * e, 0.05 * e, '#e6b94f'); };
  function estacion(m, o) {   // estación de bus en el separador: plataforma, vidrio, puertas y cubierta
    const { w, d } = o, c = o.color || '#c8342e', x = -w / 2, y = -d / 2, K = caras(x + 0.1, y + 0.1, -x - 0.1, -y - 0.1), n = max(3, round(w / 0.8)), u = (w - 0.2) / n;
    m.caja(x, y, 0, w, d, 0.3, '#a9a59d'); m.caja(x + 0.1, y + 0.1, 0.3, w - 0.2, d - 0.2, 0.92, '#dfe5e8');
    for (const k of ['y', '-y']) for (let i = 0; i < n; i++) { const p = i % 3 === 1; m.hoja(K[k], i * u + 0.04, 0.34, u - 0.08, 0.8, 0.012, p ? '#5d7f8c' : VIDRIO, MAT.ventana); if (p) m.bloque(K[k], i * u + u / 2 - 0.02, 0.34, 0.04, 0.8, 0, 0.03, c); }
    for (const k of ['x', '-x']) m.hoja(K[k], 0.1, 0.34, d - 0.4, 0.8, 0.012, VIDRIO, MAT.ventana);
    m.caja(x - 0.12, y - 0.14, 1.22, w + 0.24, d + 0.28, 0.1, '#cfd5d8'); m.caja(x, y + 0.1, 1.32, w, d - 0.2, 0.08, '#b9c1c5');
    const T = caras(x - 0.12, y - 0.14, -x + 0.12, -y + 0.14), lw = min(w * 0.7, 3.4); for (const k of ['y', '-y']) { m.bloque(T[k], (T[k].L - lw) / 2 - 0.06, 1.2, lw + 0.12, 0.44, 0, 0.05, oscuro(c, 0.3)); m.letrero(T[k], (T[k].L - lw) / 2, 1.23, lw, 0.38, 0.06, o.letrero || 'TransMilenio', c, '#fff8ea'); }
  }
  function colpatria(m, o) {   // torre esbelta con nervios blancos de abajo arriba y corona iluminada
    const { w, d, h } = o, c = o.color || '#f1ede2', b = h * 0.9, n = round(b / 0.42), ph = (b - 0.7) / n, K = caras(0.06, 0.06, w - 0.06, d - 0.06);
    m.caja(-0.18, -0.18, 0, w + 0.36, d + 0.36, 0.62, oscuro(c, 0.18)); m.caja(0.06, 0.06, 0, w - 0.12, d - 0.12, b, '#59656d');
    for (const k of TODAS) { const F = K[k], a = 6, u = F.L / a; for (let i = 0; i < a; i++) for (let p = 0; p < n; p++) m.hoja(F, i * u + 0.06, 0.7 + p * ph + 0.05, u - 0.12, ph - 0.09, 0.008, '#8fb4c2', MAT.ventana); for (let i = 0; i <= a; i++) m.bloque(F, min(F.L - 0.1, max(0, i * u - 0.05)), 0.6, 0.1, b - 0.3, 0, 0.09, c); }
    m.caja(-0.04, -0.04, b - 0.25, w + 0.08, d + 0.08, 0.35, c); m.caja(w * 0.14, d * 0.14, b + 0.1, w * 0.72, d * 0.72, h - b - 0.1, claro(c, 0.2));
    const T = caras(w * 0.14, d * 0.14, w * 0.86, d * 0.86); for (const k of TODAS) ['#f5c531', '#2f5fa8', '#d0342c'].forEach((q, i) => m.bloque(T[k], 0.08, h - 0.22 - i * 0.2, T[k].L - 0.16, 0.14, 0, 0.02, q, { mat: MAT.luz }));
    m.caja(w / 2 - 0.03, d / 2 - 0.03, h, 0.06, 0.06, 1.2, HIERRO); m.caja(w / 2 - 0.06, d / 2 - 0.06, h + 1.2, 0.12, 0.12, 0.12, '#e2483d', { mat: MAT.luz });
  }
  function torresdelparque(m, o) {   // tres torres de ladrillo en curva que bajan en terrazas
    const c = o.color || '#b5623f', h = o.h; [[-3.1, 0.3, 0.82, 2.5], [0, 0, 1, 2.2], [3.1, 0.5, 0.7, 1.9]].forEach(([cx, cy, k, a0]) => { const n = round(h * k / 0.4);
      for (let i = 0; i < n; i++) { const t = i / n, a1 = a0 - PI * 1.25 * (1 - t * t * 0.78), q = 12, R = (r) => Array.from({ length: q + 1 }, (_, j) => { const a = a1 + (a0 - a1) * j / q; return [cx + cos(a) * r, cy + sin(a) * r * 0.9]; }); const z = i * 0.4; m.plancha([...R(1.42), ...R(0.62).reverse()], z, z + 0.2, c, { lado: i % 2 ? c : claro(c, 0.07) }); m.plancha([...R(1.36), ...R(0.68).reverse()], z + 0.2, z + 0.4, '#6f8a94', { lado: '#6f8a94', mat: 0 }); const P = R(1.43); for (let j = 0; j < q; j += 2) m.caja(P[j][0] - 0.05, P[j][1] - 0.05, z, 0.1, 0.1, 0.42, oscuro(c, 0.1)); } });
  }
  function santuario(m, o) {   // iglesia blanca del cerro
    const c = o.color || '#fbf7ec', t = o.techo || '#a8493a', K = caras(-1.6, -0.8, 2.1, 0.8); m.caja(-2.6, -1.3, -1.2, 5.4, 2.6, 1.2, '#cfc6b2'); m.caja(-1.6, -0.8, 0, 3.7, 1.6, 1.5, c);
    for (const s of [1, -1]) { m.cara([[s > 0 ? -1.7 : 2.2, s * 0.95, 1.45], [s > 0 ? 2.2 : -1.7, s * 0.95, 1.45], [s > 0 ? 2.2 : -1.7, 0, 2.2], [s > 0 ? -1.7 : 2.2, 0, 2.2]], [0, s * 0.62, 0.78], t); for (let i = 0; i < 4; i++) ventana(m, K[s > 0 ? 'y' : '-y'], 0.9 + i * 0.7, 0.5, 0.28, 0.62); }
    m.tri([2.1, -0.8, 1.5], [2.1, 0.8, 1.5], [2.1, 0, 2.14], [1, 0, 0], c); m.caja(-2.2, -0.5, 0, 1, 1, 3, c); const T = caras(-2.2, -0.5, -1.2, 0.5); puerta(m, K.y, 0.15, 0, 0.5, 0.8, '#6b4335'); for (const k of TODAS) m.hoja(T[k], 0.32, 2.1, 0.36, 0.62, 0.012, '#4a4f57'); m.caja(-2.28, -0.58, 3, 1.16, 1.16, 0.1, claro(c, 0.4)); cupula(m, -1.7, 0, 3.1, 0.46, t, 1.15); cruz(m, -1.7, 0, 3.6, 1.2);
  }
  function catedral(m, o) {   // fachada de piedra dorada con dos torres
    const c = o.color || '#dcc08a', K = caras(-3, -2, 3, 1.4); m.caja(-3, -3, 0, 6, 4.4, 2.7, c); m.caja(-3.1, -3.1, 2.7, 6.2, 4.6, 0.14, claro(c, 0.3)); m.caja(-3.4, -3.2, 0, 6.8, 5.2, 0.16, '#b9b2a6');
    for (let i = 0; i < 7; i++) m.bloque(K.y, 0.95 + i * 0.64, 0.16, 0.16, 2.5, 0, 0.1, claro(c, 0.25)); for (const [x, w, h] of [[2.65, 0.7, 1.4], [1.35, 0.5, 1.05], [4.15, 0.5, 1.05]]) puerta(m, K.y, x, 0.16, w, h, '#6b4335'); for (const x of [1.4, 2.75, 4.2]) ventana(m, K.y, x, 1.75, 0.42, 0.55);
    m.recorte([[-0.95, 2.84], [0.95, 2.84], [0.95, 3.3], [0, 3.75], [-0.95, 3.3]], 1.1, 1.42, c); cruz(m, 0, 1.26, 3.7);
    for (const s of [-1, 1]) { const x = s * 2.45; m.caja(x - 0.62, 0.25, 0, 1.24, 1.24, 3.9, claro(c, 0.08)); m.caja(x - 0.72, 0.15, 3.9, 1.44, 1.44, 0.12, claro(c, 0.35)); const T = caras(x - 0.62, 0.25, x + 0.62, 1.49); for (const k of TODAS) { m.hoja(T[k], 0.37, 2.95, 0.5, 0.75, 0.012, '#4a4238'); } ventana(m, T.y, 0.42, 1.4, 0.4, 0.7); m.caja(x - 0.45, 0.42, 4.02, 0.9, 0.9, 0.8, c); const U = caras(x - 0.45, 0.42, x + 0.45, 1.32); for (const k of TODAS) m.hoja(U[k], 0.28, 4.12, 0.34, 0.56, 0.012, '#4a4238'); cupula(m, x, 0.87, 4.82, 0.5, claro(c, 0.15), 1.3); cruz(m, x, 0.87, 5.4); }
    for (const k of ['x', '-x']) for (let i = 0; i < 4; i++) ventana(m, caras(-3, -3, 3, 0.2)[k], 0.4 + i * 0.75, 1.0, 0.3, 1.0); cupula(m, 0, -1.4, 2.84, 0.85, claro(c, 0.15), 1.1);
  }
  function capitolio(m, o) {   // columnata de piedra
    const c = o.color || '#d6c399', { w } = o, L = w / 2, K = caras(-L, -1.4, L, 0.5); m.caja(-L - 0.3, -1.5, 0, w + 0.6, 3.3, 0.22, '#b9b2a6'); m.caja(-L, -1.4, 0.22, w, 1.9, 2.2, c); for (const s of [-1, 1]) m.caja(s > 0 ? L - 1.6 : -L, -1.4, 0.22, 1.6, 2.7, 2.2, c);
    const n = round((w - 3.6) / 0.55); for (let i = 0; i <= n; i++) { const x = -L + 1.8 + i * (w - 3.6) / n; torno(m, [[0.13, 0.22], [0.1, 2.3]], claro(c, 0.35), { x, y: 1.1, n: 10 }); } for (let i = 0; i < n; i++) m.hoja(K.y, 1.95 + i * (w - 3.6) / n, 0.5, 0.26, 1.3, 0.012, '#5b5448');
    const A = caras(L - 1.6, -1.4, L, 1.3), B = caras(-L, -1.4, -L + 1.6, 1.3); for (const F of [A.y, B.y]) for (const x of [0.22, 0.95]) for (const z of [0.5, 1.5]) ventana(m, F, x, z, 0.42, 0.62); for (const F of [A.x, B['-x']]) for (let i = 0; i < 4; i++) ventana(m, F, 0.2 + i * 0.62, 1.4, 0.34, 0.66);
    m.caja(-L - 0.1, -1.5, 2.42, w + 0.2, 2.95, 0.26, claro(c, 0.2)); m.caja(-L + 0.2, -1.2, 2.68, w - 0.4, 2.3, 0.16, c);
  }
  function cable(m, o) {   // línea de teleférico: pilonas, cable y cabinas quietas. tramo = [dx, dy, dz]
    const H = Array.isArray(o.tramo) && o.tramo.length > 2 ? o.tramo : [9, 0, 0], h = o.h, n = 10, L = hypot(H[0], H[1]) || 1, u = [H[0] / L, H[1] / L], P = (t, k = 0) => [H[0] * t - u[1] * k, H[1] * t + u[0] * k, h + H[2] * t - sin(t * PI) * L * 0.035];
    for (const t of [0, 1]) { const b = H[2] * t; for (const s of [-1, 1]) m.caja(H[0] * t - 0.1, H[1] * t - 0.1 + s * 0.12, b - (t ? 1 : 0), 0.2, 0.2, h + (t ? 1 : 0), '#8b9196'); m.caja(H[0] * t - 0.3 - abs(u[1]) * 0.3, H[1] * t - 0.3 - abs(u[0]) * 0.3, b + h - 0.05, 0.6 + abs(u[1]) * 0.6, 0.6 + abs(u[0]) * 0.6, 0.16, '#6f777c'); }
    for (const k of [-0.5, 0.5]) for (let i = 0; i < n; i++) { const a = P(i / n, k), b = P((i + 1) / n, k), g = o.grosor || 0.05; for (const [e, f, N] of [[[0, 0, g], [0, 0, 0], [-u[1], u[0], 0]], [[0, 0, g], [0, 0, 0], [u[1], -u[0], 0]]]) { const q = [a, b, [b[0], b[1], b[2] + g], [a[0], a[1], a[2] + g]]; m.cara(N[0] + N[1] > 0 === true ? q : [q[1], q[0], q[3], q[2]], N, '#3c4148'); } }
    for (let i = 0; i < (o.cabinas == null ? 3 : o.cabinas); i++) { const k = i % 2 ? 0.5 : -0.5, p = P((i + 0.6) / ((o.cabinas == null ? 3 : o.cabinas) + 0.2), k); cabinaEn(m, p[0], p[1], p[2], o.color || '#c8342e', o.tam || 1); }
  }
  const { abs } = Math, cabinaEn = (m, x, y, z, c, e = 1) => { m.caja(x - 0.025 * e, y - 0.025 * e, z - 0.4 * e, 0.05 * e, 0.05 * e, 0.42 * e, '#3c4148'); const r = 0.36 * e; m.caja(x - r, y - r, z - 1.1 * e, r * 2, r * 2, 0.7 * e, c); const K = caras(x - r, y - r, x + r, y + r); for (const k of TODAS) m.hoja(K[k], 0.07 * e, z - 0.84 * e, r * 2 - 0.14 * e, 0.34 * e, 0.012, VIDRIO, MAT.ventana); m.caja(x - r - 0.03, y - r - 0.03, z - 0.42 * e, r * 2 + 0.06, r * 2 + 0.06, 0.06 * e, claro(c, 0.6)); };
  Object.assign(N, {
    estacion: { def: { w: 7, d: 1.1 }, hace: estacion },
    colpatria: { ancla: 'esquina', def: { w: 2.1, d: 2.1, h: 11, color: '#f1ede2' }, hace: colpatria },
    torresdelparque: { def: { w: 9.2, d: 3, h: 7 }, hace: torresdelparque },
    santuario: { def: { w: 5.4, d: 2.6 }, hace: santuario },
    catedral: { def: { w: 6.8, d: 5.2 }, hace: catedral },
    capitolio: { def: { w: 8, d: 3 }, hace: capitolio },
    planetario: { def: { radio: 2 }, caja: (o) => [o.radio, o.radio], hace: (m, o) => { const r = o.radio, c = o.color || '#e4ded2'; torno(m, [[r, 0], [r, r * 0.45], [r * 1.05, r * 0.45], [r * 1.05, r * 0.52]], c, { n: 24 }); cupula(m, 0, 0, r * 0.5, r * 0.92, '#d5dbde', 0.8); } },
    estatua: { def: { w: 1, d: 1 }, hace: (m, o) => { const c = o.color || '#4d5b52'; m.caja(-0.5, -0.5, 0, 1, 1, 0.25, '#cfc6b2'); m.caja(-0.32, -0.32, 0.25, 0.64, 0.64, 1.15, '#e4ded2'); for (const s of [-1, 1]) m.caja(s * 0.09 - 0.06, -0.07, 1.4, 0.12, 0.14, 0.42, c); m.caja(-0.18, -0.11, 1.8, 0.36, 0.22, 0.46, c); m.caja(-0.26, -0.16, 1.5, 0.52, 0.06, 0.72, oscuro(c, 0.2)); m.caja(-0.09, -0.09, 2.28, 0.18, 0.18, 0.22, c); m.caja(0.18, -0.04, 1.75, 0.08, 0.3, 0.08, c); } },
    cable: { blando: 1, def: { w: 0.6, d: 0.6, h: 6 }, hace: cable },
    cabina: { aire: 1, def: { w: 0.7, d: 0.7 }, hace: (m, o) => cabinaEn(m, 0, 0, 0, o.color || '#c8342e', 1) },
  });
  Object.assign(C, N);
  C.articulado = { vehiculo: 1, largo: 5, ancho: 0.9, ruedas: [[-1.9, 0.2], [-0.55, 0.2], [1.75, 0.2]], def: { w: 5, d: 0.9, color: '#c8342e' }, hace: articulado };
  C.transmilenio = { ...C.articulado, suyo: 1, def: { ...C.articulado.def, letrero: 'TransMilenio', linea: 'PORTAL' } };
  C.avion = { vehiculo: 1, aire: 1, largo: 3.6, ancho: 4, ruedas: [], def: { w: 3.6, d: 4, color: '#c8553d' }, hace: avion };
  window.MaquetaPiezas.azotea = azotea;
})();
