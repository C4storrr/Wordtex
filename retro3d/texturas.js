// Retro 3D · matrices, texturas de píxeles y mallas de pocos polígonos. Todo se dibuja con números: no hay imágenes ajenas.
// Mundo en metros, como en la Maqueta: x e y en el suelo, z hacia arriba. Una persona mide 1,75.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, abs, floor, ceil, round, hypot, sqrt, atan2 } = Math, TAU = PI * 2, { azar, rgb, hex, mezcla, oscuro, claro, clamp, lerp } = window.MaquetaPiezas;

  // ── Matrices 4×4 por columnas (las de la Maqueta) ──
  const I4 = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3]; return o; };
  const cadena = (...m) => m.reduce(por);
  const tras = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], esc = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rotZ = (a) => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  const rotX = (a) => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = (a) => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]; };
  const aplica = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ── Texturas: 64 × 64, pocos colores, se repiten sin costura. Son claras y neutras: el color de la pieza las tiñe ──
  const L = 64, N = 128, h2 = (x, y, s) => { let n = Math.imul(x * 374761393 + y * 668265263 + s * 2147483647, 1) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const ruido = (x, y, p, s) => { const u = x / L * p, v = y / L * p, i = floor(u), j = floor(v), f = u - i, g = v - j, q = (a, b) => h2(((i + a) % p + p) % p, ((j + b) % p + p) % p, s), a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(q(0, 0), q(1, 0), a), lerp(q(0, 1), q(1, 1), a), b); };
  const nube = (x, y, s) => ruido(x, y, 4, s) * 0.5 + ruido(x, y, 8, s + 1) * 0.3 + ruido(x, y, 16, s + 2) * 0.2, g3 = (v) => [v, v, v];
  const junta = (x, y, w, h, corre = 0, g = 1) => { const f = floor(y / h), X = (x + (f % 2) * corre) % w; return [X < g || y % h < g, floor((x + (f % 2) * corre) / w) % floor(L / w), f, X, y % h]; };
  const an = (x, y, cx, cy, s) => { const u = x / N * cx, v = y / N * cy, i = floor(u), j = floor(v), f = u - i, g = v - j, q = (a, b) => h2(((i + a) % cx + cx) % cx, ((j + b) % cy + cy) % cy, s), A = f * f * (3 - 2 * f), B = g * g * (3 - 2 * g); return lerp(lerp(q(0, 0), q(1, 0), A), lerp(q(0, 1), q(1, 1), A), B); };   // ruido estirado: mechones
  const T = {   // cada una: (x, y) → [r, g, b, a]; e = metros que cubre la textura
    liso: { e: 2, f: (x, y) => g3(0.9 + (h2(x, y, 1) - 0.5) * 0.06 + (nube(x, y, 3) - 0.5) * 0.1) },
    pelo: { e: 0.16, fino: 1, f: (x, y) => { const a = an(x, y, 32, 2, 81), b = an(x, y, 64, 3, 82), c = an(x, y, 16, 1, 83); return g3(0.62 + 0.2 * a + 0.12 * b + 0.12 * c + 0.05 * cos((y / N + 0.05 * c) * TAU * 2)); } },
    tela: { e: 0.5, f: (x, y) => g3(0.86 + ((x + y) % 2) * 0.07 + (h2(x, y, 2) - 0.5) * 0.06) },
    pasto: { e: 2.5, f: (x, y) => { const v = 0.62 + nube(x, y, 11) * 0.34 + (h2(x, y >> 1, 4) > 0.82 ? 0.2 : 0) - (h2(x, y >> 1, 5) > 0.85 ? 0.16 : 0); return [v * 0.97, v * 1.04, v * 0.8]; } },
    tierra: { e: 2.5, f: (x, y) => { const v = 0.68 + nube(x, y, 21) * 0.34 - (h2(x, y, 6) > 0.95 ? 0.22 : 0) + (h2(x, y, 8) > 0.96 ? 0.15 : 0); return [v, v * 0.96, v * 0.9]; } },
    arena: { e: 3, f: (x, y) => { const v = 0.86 + sin((y + sin(x / L * TAU) * 4) / L * TAU * 5) * 0.05 + (h2(x, y, 9) - 0.5) * 0.1; return [v, v * 0.98, v * 0.92]; } },
    nieve: { e: 3, f: (x, y) => { const v = 0.9 + nube(x, y, 25) * 0.12 + (h2(x, y, 7) > 0.97 ? 0.08 : 0); return [v * 0.95, v * 0.98, v]; } },
    asfalto: { e: 3, f: (x, y) => g3(0.72 + (h2(x, y, 10) - 0.5) * 0.3 + (nube(x, y, 31) - 0.5) * 0.24) },
    cemento: { e: 2, f: (x, y) => g3(0.82 + (nube(x, y, 41) - 0.5) * 0.28 + (h2(x, y, 12) - 0.5) * 0.08) },
    acera: { e: 2, f: (x, y) => { const j = junta(x, y, 32, 32); return g3(j[0] ? 0.55 : 0.8 + h2(j[1], j[2], 3) * 0.12 + (h2(x, y, 13) - 0.5) * 0.1); } },
    adoquin: { e: 2, f: (x, y) => { const j = junta(x, y, 16, 11, 8), b = h2(j[1], j[2], 14); return g3(j[0] || y > 54 && y % 11 > 9 ? 0.42 : 0.66 + b * 0.3 + (j[4] < 3 ? 0.08 : j[4] > 8 ? -0.1 : 0) + (h2(x, y, 15) - 0.5) * 0.1); } },
    baldosa: { e: 2, f: (x, y) => { const c = ((x >> 5) + (y >> 5)) % 2, j = x % 32 === 0 || y % 32 === 0; return g3(j ? 0.5 : (c ? 0.94 : 0.5) + (nube(x, y, 51) - 0.5) * 0.14); } },
    azulejo: { e: 1.2, f: (x, y) => { const j = junta(x, y, 16, 16); return g3(j[0] ? 0.6 : 0.88 + h2(j[1], j[2], 16) * 0.1 + (j[3] < 3 && j[4] < 3 ? 0.08 : 0)); } },
    ladrillo: { e: 1.6, f: (x, y) => { const j = junta(x, y, 16, 8, 8); return j[0] ? [0.72, 0.7, 0.67] : g3(0.72 + h2(j[1], j[2], 17) * 0.26 + (j[4] === 1 ? 0.08 : j[4] === 7 ? -0.14 : 0) + (h2(x, y, 18) - 0.5) * 0.1); } },
    piedra: { e: 2.4, f: (x, y) => { const j = junta(x, y, 32, 16, 16, 2), b = h2(j[1], j[2], 19); return g3(j[0] ? 0.32 : 0.62 + b * 0.22 + (j[4] < 4 ? 0.14 : j[4] > 13 ? -0.14 : 0) + (nube(x, y, 61) - 0.5) * 0.36); } },
    roca: { e: 3, f: (x, y) => { const v = nube(x, y, 71); return g3(0.5 + v * 0.55 - (abs(v - 0.5) < 0.025 ? 0.22 : 0)); } },
    madera: { e: 1.6, f: (x, y) => { const p = y >> 4, v = 0.8 + h2(p, 1, 20) * 0.16 + sin((x + p * 23) / L * TAU * 2 + sin(y * 0.9) * 1.2) * 0.07 + (h2(x >> 3, y, 22) - 0.5) * 0.16; return g3(y % 16 === 0 ? 0.42 : (x + p * 19) % 64 === 0 ? 0.5 : v); } },
    parquet: { e: 1.6, f: (x, y) => { const a = ((x >> 5) + (y >> 5)) % 2, u = a ? x : y, v = a ? y : x; return g3(u % 8 === 0 ? 0.52 : 0.78 + h2(u >> 3, (x >> 5) + (y >> 5) * 2, 23) * 0.2 + (h2(u, v >> 2, 24) - 0.5) * 0.12); } },
    corteza: { e: 1, f: (x, y) => g3(0.6 + ruido(x, y, 16, 81) * 0.26 + (h2(x >> 1, y >> 3, 25) > 0.7 ? -0.2 : 0.06)) },
    tejas: { e: 1.6, f: (x, y) => { const f = y >> 3, X = (x + (f % 2) * 4) % 8, k = y % 8; return g3(X === 0 ? 0.48 : 0.72 + h2((x + (f % 2) * 4) >> 3, f, 26) * 0.22 + (k > 5 ? 0.12 : k < 2 ? -0.2 : 0)); } },
    paja: { e: 1.4, f: (x, y) => g3(0.72 + (h2(x, y >> 3, 27) - 0.5) * 0.5 - (y % 16 < 2 ? 0.18 : 0)) },
    metal: { e: 2, f: (x, y) => { const X = x % 32, Y = y % 32, r = (X === 4 || X === 27) && (Y === 4 || Y === 27); return g3(X === 0 || Y === 0 ? 0.42 : X === 1 || Y === 1 ? 1 : r ? 1.05 : 0.76 + (h2(x >> 4, y, 28) - 0.5) * 0.12); } },
    oxido: { e: 2, f: (x, y) => { const v = nube(x, y, 91), q = v > 0.52; return q ? [0.78 + v * 0.1, 0.48 + v * 0.1, 0.34] : g3(0.66 + v * 0.3); } },
    chapa: { e: 1.6, f: (x, y) => g3(0.78 + sin(x / 8 * TAU) * 0.18 + (h2(x, y >> 2, 29) - 0.5) * 0.08) },
    panel: { e: 2, f: (x, y) => { const X = x % 32, Y = y % 16; return X === 0 || Y === 0 ? [0.3, 0.32, 0.36] : h2(x >> 5, y >> 4, 30) > 0.6 && Y > 5 && Y < 9 && X > 5 && X < 26 ? (X % 4 < 2 ? [0.4, 0.42, 0.46] : [0.95, 1, 1]) : g3(0.74 + h2(x >> 5, y >> 4, 32) * 0.2); } },
    circuito: { e: 2, f: (x, y) => { const j = x % 16 === 3 && h2(x >> 4, y >> 3, 33) > 0.4 || y % 16 === 9 && h2(x >> 3, y >> 4, 34) > 0.4; return j ? [0.35, 1, 0.9, 0.75] : g3(0.36 + h2(x >> 3, y >> 3, 35) * 0.14); } },
    tapiz: { e: 1.2, f: (x, y) => { const X = x % 16, Y = (y + (x >> 4) % 2 * 8) % 16, d = abs(X - 8) + abs(Y - 8); return g3(x % 16 === 0 ? 0.7 : d < 4 && d > 1 ? 0.68 : 0.9 + (h2(x, y, 36) - 0.5) * 0.06); } },
    rayas: { e: 1.2, f: (x) => g3(x % 16 < 8 ? 0.92 : 0.74) },
    alfombra: { e: 1.6, f: (x, y) => { const X = abs(x - 32), Y = abs(y - 32), d = X + Y; return g3((d > 24 && d < 29) || d < 9 ? 1.05 : d < 24 ? 0.72 : 0.84 + (h2(x, y, 37) - 0.5) * 0.12); } },
    agua: { e: 4, f: (x, y) => { const v = sin((x + sin(y / L * TAU * 2) * 5) / L * TAU * 3) * 0.5 + sin((y + sin(x / L * TAU * 2) * 6) / L * TAU * 4) * 0.5; return g3(v > 0.72 ? 1.25 : 0.72 + v * 0.16 + (h2(x, y, 38) - 0.5) * 0.04); } },
    lava: { e: 3, f: (x, y) => { const v = nube(x, y, 101), q = abs(v - 0.5) * 9; return q < 0.35 ? [1.1, 0.95, 0.45, 0.75] : q < 0.9 ? [1, 0.55, 0.15, 0.75] : [0.42 + h2(x, y, 39) * 0.1, 0.16, 0.12]; } },
    hielo: { e: 3, f: (x, y) => { const v = nube(x, y, 111); return abs(v - 0.48) < 0.02 ? [1, 1, 1] : [0.72 + v * 0.2, 0.85 + v * 0.14, 1]; } },
    hojas: { e: 2, f: (x, y) => { const v = h2(x >> 1, y >> 1, 40), q = nube(x, y, 121); return [0.5 + v * 0.45 + q * 0.2, 0.55 + v * 0.45 + q * 0.2, 0.42 + v * 0.3]; } },
    cuadros: { e: 4, f: (x, y) => g3(((x >> 4) + (y >> 4)) % 2 ? 1 : 0.55) },
    malla: { e: 1.2, f: (x, y) => ((x + y) % 8 === 0 || (x - y + 64) % 8 === 0 ? [0.85, 0.88, 0.9, 1] : [0, 0, 0, 0]) },
    reja: { e: 1, f: (x, y) => (x % 16 < 4 || y < 4 || (y > 30 && y < 34) ? g3(x % 16 === 0 ? 1 : 0.72) : [0, 0, 0, 0]) },
    rejilla: { e: 1, f: (x, y) => (x % 8 < 2 || y % 8 < 2 ? g3(0.85) : [0.06, 0.07, 0.08]) },
    peligro: { e: 1, f: (x, y) => ((x + y) % 32 < 16 ? [1, 0.82, 0.12] : [0.14, 0.13, 0.12]) },
    cuerda: { e: 0.5, f: (x, y) => g3(0.6 + ((x + y) % 16) / 16 * 0.4) },
    ventana: { e: 1, f: (x, y) => { const m = x < 5 || x > 58 || y < 5 || y > 58 || abs(x - 31.5) < 2 || abs(y - 31.5) < 2; return m ? g3(0.95) : [0.42 + (x + y) / 260, 0.6 + (x + y) / 300, 0.78, 0.75]; } },
    vidrio: { e: 2, f: (x, y) => ((x - y + 64) % 64 < 8 || (x - y + 64) % 64 === 12 ? [1.1, 1.15, 1.2] : [0.62, 0.8, 0.9]) },
    // fachadas: un piso por textura; las ventanas (alfa 0,75) se encienden de noche
    fachada: { e: 3, f: (x, y) => { const X = x % 32, l = h2(x >> 5, 3, 42); if (y > 60) return g3(0.62); if (X > 7 && X < 25 && y > 16 && y < 48) return X === 8 || X === 24 || y === 17 || y === 47 || X === 16 ? g3(0.5) : l > 0.4 ? [0.5, 0.62, 0.74, 0.75] : [0.34, 0.42, 0.52]; return y === 48 || y === 49 ? g3(1.02) : g3(0.82 + (nube(x, y, 131) - 0.5) * 0.2); } },
    oficinas: { e: 3, f: (x, y) => { const X = x % 16, l = h2(x >> 4, y >> 5, 43); if (X < 2 || y % 32 < 5) return g3(0.62 + (X === 0 ? 0.2 : 0)); return l > 0.45 ? [0.5, 0.66, 0.8, 0.75] : [0.3, 0.4, 0.52]; } },
  };
  // ── Texturas finas: 128 × 128, con mugre, vetas y grietas. Son las de los ambientes (tiendas, cuartos, callejones de noche) ──
  const rf = (x, y, p, s) => ruido(x / 2, y / 2, p, s), nf = (x, y, s) => rf(x, y, 4, s) * 0.5 + rf(x, y, 9, s + 1) * 0.3 + rf(x, y, 23, s + 2) * 0.2, gr = (x, y, s, k = 0.1) => (h2(x, y, s) - 0.5) * k, grieta = (x, y, s, a = 0.012) => abs(rf(x, y, 5, s) * 0.6 + rf(x, y, 13, s + 5) * 0.4 - 0.5) < a, tinte = (v, r, g, b) => [v * r, v * g, v * b], fina = (e, f) => ({ e, f, fino: 1 });
  Object.assign(T, {
    ladrillo_viejo: fina(1.4, (x, y) => { const f = y >> 3, X = (x + (f % 2) * 16) % 128, i = X >> 5, u = X % 32, v = y % 8, b = h2(i, f, 201), m = nf(x, y, 202); if (u < 1 || v < 1) return tinte(0.42 + m * 0.25, 1, 0.95, 0.88); const q = 0.5 + b * 0.34 + (v === 1 ? -0.1 : v === 7 ? 0.08 : 0) + gr(x, y, 203, 0.16) - (m > 0.6 ? 0.16 : 0); return b > 0.86 ? tinte(q * 0.6, 1, 0.86, 0.8) : tinte(q * 1.1, 1.12, 0.74, 0.6); }),
    cortina_metal: fina(1.7, (x, y) => { const v = y % 8, o = nf(x, y >> 2, 211), ch = rf(x, y >> 4, 16, 212), k = [0.34, 0.62, 0.86, 0.98, 0.92, 0.8, 0.66, 0.5][v] * (0.78 + o * 0.34) + gr(x, y, 213, 0.08); return ch > 0.62 && o > 0.42 ? tinte(k * 0.86, 1.05, 0.74, 0.5) : tinte(k, 1, 0.97, 0.9); }),
    concreto: fina(3.2, (x, y) => { const m = nf(x, y, 221); return tinte(0.66 + (m - 0.5) * 0.62 + gr(x, y, 222, 0.14) - (grieta(x, y, 223) ? 0.24 : 0) - (h2(x >> 1, y >> 1, 224) > 0.985 ? 0.2 : 0), 1, 0.98, 0.93); }),
    losas: fina(3, (x, y) => { const X = x % 64, Y = y % 64, i = (x >> 6) + (y >> 6) * 2, m = nf(x, y, 231); if (X < 2 || Y < 2) return tinte(0.3 + m * 0.14, 1, 0.97, 0.9); return tinte(0.72 + h2(i, 1, 232) * 0.12 + (m - 0.5) * 0.44 + gr(x, y, 233, 0.15) - (grieta(x, y, 234, 0.008) ? 0.26 : 0) - (hypot(X - 20 - i * 9, Y - 36 + i * 5) < 2.2 ? 0.26 : 0), 1, 0.98, 0.93); }),
    asfalto_roto: fina(3.4, (x, y) => { const m = nf(x, y, 241), l = h2(x >> 1, y >> 1, 244); return l > 0.994 ? [0.95, 0.6, 0.25] : tinte(0.56 + (m - 0.5) * 0.5 + gr(x, y, 242, 0.42) - (grieta(x, y, 243, 0.014) ? 0.3 : 0), 1, 0.97, 0.94); }),
    yeso: fina(3, (x, y) => { const m = nf(x, y, 251), c = rf(x, y >> 4, 20, 252); return tinte(0.86 + (m - 0.5) * 0.36 + gr(x, y, 253, 0.05) - (c > 0.74 ? (c - 0.74) * 0.8 : 0) - (grieta(x, y, 254, 0.005) ? 0.16 : 0), 1, 0.985, 0.95); }),
    papel_flores: fina(1.3, (x, y) => { const m = nf(x, y, 261), fl = [[32, 34, 0], [96, 98, 2]].map(([a, b, s]) => { const dx = x - a, dy = y - b, d = hypot(dx, dy), t = atan2(dy, dx) + s, p = 9 + 4 * cos(t * 5); return d < 3 ? 3 : d < p ? 2 : abs(dx - sin(dy * 0.16) * 6) < 1.3 && dy < -8 && dy > -34 ? 1 : hypot(dx - 9, dy + 18) < 4.5 || hypot(dx + 8, dy + 25) < 4 ? 1 : 0; }), k = max(...fl), v = 0.84 + (m - 0.5) * 0.3 + gr(x, y, 262, 0.05); return k === 3 ? tinte(v, 1.05, 0.88, 0.55) : k === 2 ? tinte(v * 0.86, 1, 0.66, 0.56) : k === 1 ? tinte(v * 0.76, 0.86, 0.92, 0.66) : tinte(v, 1, 0.96, 0.86); }),
    papel_rayas: fina(1, (x, y) => { const X = x % 32, v = (X < 16 ? 0.92 : 0.76) + (X === 0 || X === 16 ? -0.12 : 0) + (nf(x, y, 271) - 0.5) * 0.22 + gr(x, y, 272, 0.05); return g3(v); }),
    tablas: fina(1.9, (x, y) => { const v = y % 16, f = y >> 4; return tinte((v < 1 ? 0.36 : v < 3 ? 0.62 : 0.8 + v * 0.006) + (rf(x >> 2, y, 30, 281) - 0.5) * 0.14 + (h2(f, 3, 282) - 0.5) * 0.08 + gr(x, y, 283, 0.04) - ((x + f * 47) % 128 < 1 ? 0.3 : 0), 0.98, 1, 1); }),
    madera_mesa: fina(0.9, (x, y) => { const f = y >> 4, L0 = (x + floor(h2(f, 2, 291) * 128)) % 128, b = h2(f, L0 >> 6, 292), v = 0.74 + b * 0.36 + (rf(x >> 3, y, 32, 293) - 0.5) * 0.2 + sin(y * 0.7 + rf(x, y, 6, 294) * 7) * 0.035 - (y % 16 === 0 || L0 % 64 === 0 ? 0.24 : 0); return tinte(v, 1, 0.93 - b * 0.06, 0.82 - b * 0.12); }),
    madera_vieja: fina(1.5, (x, y) => { const X = x % 32, f = x >> 5, m = rf(x, y >> 3, 26, 301), n = hypot((X - 16) * 1.5, (y - 30 - f * 27) * 0.7), v = 0.62 + h2(f, 5, 302) * 0.22 + (m - 0.5) * 0.5 + gr(x, y, 303, 0.08) - (n < 5 ? 0.22 : n < 7 ? 0.1 : 0); return tinte(X < 2 ? 0.2 : X === 2 ? v + 0.1 : m > 0.8 ? v - 0.24 : v, 1, 0.94, 0.86); }),
    panel_madera: fina(1.2, (x, y) => { const X = x % 21, f = floor(x / 21), v = 0.78 + h2(f, 7, 311) * 0.22 + (rf(x, y >> 4, 30, 312) - 0.5) * 0.3 + gr(x, y, 313, 0.04); return tinte(X < 1 ? 0.3 : X < 2 ? 0.55 : X > 19 ? v + 0.08 : v, 1, 0.93, 0.82); }),
    parquet_viejo: fina(1.8, (x, y) => { const f = y >> 4, X = (x + (f % 3) * 41) % 128, b = h2(f, X >> 6, 321), v = 0.64 + b * 0.3 + (rf(x >> 3, y, 32, 322) - 0.5) * 0.24 + (nf(x, y, 323) - 0.5) * 0.3 + gr(x, y, 324, 0.06); return tinte(y % 16 === 0 || X % 64 === 0 ? 0.24 : v, 1, 0.94, 0.84); }),
    telon: fina(1.5, (x, y) => { const w = sin(x / 128 * TAU * 5 + sin(x / 128 * TAU * 2) * 1.2 + (rf(x, y >> 3, 4, 331) - 0.5) * 0.9), v = 0.62 + w * 0.36 + (w > 0.86 ? 0.14 : 0) + gr(x, y, 332, 0.05); return g3(v); }),
    zigzag: fina(1.7, (x, y) => { const z = abs((x % 64) - 32) * 0.72, k = floor((y + z) / 16) % 2; return g3((k ? 1.02 : 0.07) + (nf(x, y, 341) - 0.5) * 0.14 + gr(x, y, 342, 0.03)); }),
    colcha: fina(0.8, (x, y) => { const a = (x + y) % 32, b = (x - y + 128) % 32, d = min(a, 32 - a, b, 32 - b), v = 0.6 + min(1, d / 9) * 0.34 + ((a < 16) === (b < 16) ? 0.05 : -0.02) + gr(x, y, 351, 0.06); return g3(d < 1 ? 0.5 : v); }),
    escoces: fina(0.7, (x, y) => { const q = (u) => { const k = u % 64; return k < 20 ? 1 : k > 38 && k < 43 ? 2 : k > 48 && k < 51 ? 2 : 0; }, a = q(x), b = q(y), t = (x + y) % 4 < 2, k = t ? a : b, v = 0.62 + gr(x, y, 361, 0.08); return k === 2 ? g3(1.05 + gr(x, y, 361, 0.1)) : g3(k === 1 ? v * 0.42 : v); }),
    moqueta: fina(1.6, (x, y) => tinte(0.62 + (nf(x, y, 371) - 0.5) * 0.5 + gr(x, y, 372, 0.4), 1, 0.97, 0.93)),
    azulejo_sucio: fina(1.2, (x, y) => { const X = x % 16, Y = y % 16, b = h2(x >> 4, y >> 4, 381), m = nf(x, y, 382); return X < 1 || Y < 1 ? tinte(0.4 + m * 0.2, 1, 0.94, 0.82) : g3(0.84 + b * 0.1 + (m - 0.5) * 0.34 + (X === 1 || Y === 15 ? 0.1 : 0) - (b > 0.95 ? 0.22 : 0)); }),
    damero: fina(1.6, (x, y) => { const c = ((x >> 6) + (y >> 6)) % 2, j = x % 64 < 1 || y % 64 < 1, m = nf(x, y, 391); return g3(j ? 0.34 : (c ? 1 : 0.42) + (m - 0.5) * 0.3 + gr(x, y, 392, 0.05)); }),
    alfombra_hotel: fina(1.1, (x, y) => { const Y = y % 64, X = (x + (y >> 6) * 32) % 64, d = max(abs(X - 32) * 0.87 + abs(Y - 32) * 0.5, abs(Y - 32)), k = gr(x, y, 611, 0.16); return d < 6 ? tinte(0.95 + k, 1, 0.7, 0.35) : d < 13 ? tinte(0.3 + k, 0.7, 0.8, 1.3) : d < 17 ? tinte(0.85 + k, 1, 0.72, 0.4) : d < 25 ? tinte(0.24 + k, 0.6, 0.75, 1.3) : tinte(0.5 + k, 0.5, 0.8, 1.2); }),
    granito: fina(1.8, (x, y) => { const v = h2(x >> 2, y >> 2, 621), w = h2(x >> 1, y >> 1, 622); return g3(0.72 + (nf(x, y, 623) - 0.5) * 0.2 + (v > 0.86 ? -0.34 : v < 0.12 ? 0.2 : 0) + (w > 0.93 ? -0.25 : 0)); }),
    mantel: fina(0.6, (x, y) => { const X = x % 32, Y = y % 32, b = X < 2 || Y < 2, d = hypot(X - 17, Y - 17), q = ((x >> 5) + (y >> 5)) % 2; return b ? [0.98, 0.78, 0.4] : d < 3 ? [1, 0.8, 0.2] : d < 8 && abs(sin(atan2(Y - 17, X - 17) * 2.5)) > 0.4 ? (q ? [0.92, 0.36, 0.3] : [0.45, 0.55, 0.95]) : hypot(X - 27, Y - 8) < 3 ? [0.45, 0.68, 0.35] : [1.05, 1, 0.9]; }),
    techo_placas: fina(1.2, (x, y) => { const X = x % 64, Y = y % 64; return g3(X < 2 || Y < 2 ? 1 : X < 3 || Y < 3 ? 0.5 : 0.8 + (nf(x, y, 401) - 0.5) * 0.2 - (h2(x, y, 402) > 0.93 ? 0.26 : 0)); }),
    cuero: fina(0.7, (x, y) => { const v = rf(x, y, 26, 411); return g3(0.8 + (nf(x, y, 412) - 0.5) * 0.17 + gr(x, y, 413, 0.05) + (v > 0.66 ? 0.03 : v < 0.3 ? -0.05 : 0)); }),
    oxido_fino: fina(1.6, (x, y) => { const m = nf(x, y, 421), c = rf(x, y >> 4, 18, 422), v = 0.66 + gr(x, y, 423, 0.12); return m + c * 0.3 > 0.68 ? tinte(v * 0.86, 1.06, 0.62, 0.36) : tinte(v + 0.12, 0.96, 1, 0.98); }),
    follaje: fina(1.5, (x, y) => { let v = 0.2, s = 0; for (let k = 0; k < 3; k++) { const c = 11 - k * 2, a = floor((x + k * 5) / c), b = floor((y + k * 7) / c), px = (a + 0.2 + h2(a, b, 431 + k) * 0.6) * c - k * 5, py = (b + 0.2 + h2(b, a, 441 + k) * 0.6) * c - k * 7, t = h2(a, b, 451 + k) * PI, dx = x - px, dy = y - py, u = dx * cos(t) + dy * sin(t), w = -dx * sin(t) + dy * cos(t); if ((u / 6) ** 2 + (w / 3) ** 2 < 1) { v = 0.42 + k * 0.17 + h2(a, b, 461) * 0.2 + (abs(w) < 0.6 ? 0.12 : 0) + w * 0.03; s = h2(a, b, 471); } } return [v * (0.62 + s * 0.24), v, v * 0.42]; }),
    corteza_fina: fina(0.9, (x, y) => { const v = rf(x, y >> 2, 26, 481) * 0.7 + rf(x, y >> 3, 11, 482) * 0.4; return tinte(0.24 + v * 0.75 + gr(x, y, 483, 0.12), 1, 0.92, 0.82); }),
    roca_fina: fina(3.5, (x, y) => { const m = nf(x, y, 491), k = rf(x, y, 9, 492), q = abs(k - 0.5), v = 0.34 + m * 0.6 + gr(x, y, 493, 0.18) - (q < 0.05 ? 0.3 : 0); return m > 0.56 ? tinte(v, 1.12, 0.86, 0.66) : tinte(v, 1, 0.92, 0.86); }),
    agua_fina: fina(5, (x, y) => { const v = rf(x >> 2, y, 26, 501) * 0.6 + rf(x >> 3, y, 44, 502) * 0.4; return g3(v > 0.68 ? 1.25 : 0.4 + v * 0.6); }),
    perforado: fina(0.24, (x, y) => (hypot(x % 16 - 7.5, y % 16 - 7.5) < 4.2 ? g3(0.12) : g3(0.86 + gr(x, y, 511, 0.05)))),
    // fachadas de varios pisos: cuatro ventanas por cuatro plantas; las encendidas llevan alfa 0,75
    pisos_viejos: fina(12, (x, y) => { const X = x % 32, Y = y % 32, i = x >> 5, j = y >> 5, m = nf(x, y, 521), l = h2(i, j, 522) > 0.7, balcon = (i + j) % 3 === 1; if (balcon && Y > 5 && Y < 15 && X > 4 && X < 28) return tinte(0.6 + (X % 4 === 0 ? -0.16 : 0) + (Y === 14 ? 0.2 : 0), 0.9, 0.94, 1); if (X > 7 && X < 25 && Y > 9 && Y < 26) { if (X === 8 || X === 24 || Y === 10 || Y === 25 || X === 16) return g3(0.5); return l ? [1.1, 0.78 + (Y - 10) * 0.012, 0.34, 0.75] : tinte(0.2 + h2(i, j, 523) * 0.1 + (X + Y) % 9 * 0.01, 0.9, 1, 1.2); } return tinte((Y < 1 ? 0.5 : 0.78) + (m - 0.5) * 0.34 + gr(x, y, 524, 0.07) - (X < 1 ? 0.14 : 0), 1, 0.92, 0.84); }),
    torre_noche: fina(16, (x, y) => { const X = x % 8, Y = y % 8, i = x >> 3, j = y >> 3, l = h2(i >> 1, j, 531) * 0.6 + h2(i, j, 532) * 0.4; return X < 1 || Y < 3 ? g3(0.34) : l > 0.6 ? [1.2, 1.08, 0.72 + h2(i, j, 533) * 0.4, 0.75] : tinte(0.16 + h2(i, j, 534) * 0.08, 0.9, 1, 1.25); }),
  });
  // dibujos con transparencia (una vez, sin repetir)
  const D = (x, y, cx, cy, r) => hypot(x - cx, y - cy) / r, SP = {
    s_arbol: (x, y) => { if (y > 42 && abs(x - 32) < 3.2 + (y > 58 ? 2 : 0)) return [0.5, 0.36, 0.24, 1]; const k = min(D(x, y, 32, 22, 20), D(x, y, 19, 30, 13), D(x, y, 45, 30, 13), D(x, y, 32, 36, 15)) + (h2(x >> 1, y >> 1, 50) - 0.5) * 0.34; if (k > 1) return [0, 0, 0, 0]; const v = 0.5 + h2(x >> 1, y >> 1, 51) * 0.36 + (22 - y) * 0.006 + (x - 32) * 0.004; return [v * 0.62, v, v * 0.42, 1]; },
    s_pino: (x, y) => { if (y > 56) return abs(x - 32) < 3 ? [0.42, 0.3, 0.2, 1] : [0, 0, 0, 0]; const k = (y % 14) / 14, w = (y / 56) * 20 * (0.62 + k * 0.5) + 2 + (h2(x, y >> 1, 52) - 0.5) * 4; return abs(x - 32) > w ? [0, 0, 0, 0] : (() => { const v = 0.36 + h2(x >> 1, y >> 1, 53) * 0.26 + (1 - k) * 0.14; return [v * 0.6, v, v * 0.66, 1]; })(); },
    s_seco: (x, y) => { const t = abs(x - 32 - sin(y * 0.16) * 2) < 1 + y / 20, r = [[40, -1], [34, 1], [26, -0.8], [22, 0.9], [14, -0.6]].some(([b, s]) => { const d = (x - 32) * Math.sign(s); return d > 0 && d < 22 && abs(y - (b - d * abs(s))) < 1.6 - d / 22; }); return (t && y > 8) || r ? [0.42 + h2(x, y >> 2, 54) * 0.14, 0.36, 0.32, 1] : [0, 0, 0, 0]; },
    s_mata: (x, y) => { const k = min(D(x, y, 32, 46, 22), D(x, y, 16, 50, 14), D(x, y, 48, 50, 14)) + (h2(x >> 1, y >> 1, 55) - 0.5) * 0.4; if (k > 1) return [0, 0, 0, 0]; const v = 0.48 + h2(x >> 1, y >> 1, 56) * 0.4; return [v * 0.64, v, v * 0.44, 1]; },
    s_yerba: (x, y) => { const c = x >> 2, a = 18 + h2(c, 0, 57) * 34, i = (h2(c, 1, 58) - 0.5) * 8 * (1 - (y - (64 - a)) / a); return y > 64 - a && abs(x - (c * 4 + 2 + i)) < 1.4 ? [0.5 + y / 260, 0.8, 0.36, 1] : [0, 0, 0, 0]; },
    s_palma: (x, y) => { if (y > 20 && abs(x - 32 - (64 - y) * 0.06) < 2.6) return [0.6 - (y % 6 < 1 ? 0.16 : 0), 0.48, 0.32, 1]; for (let i = 0; i < 7; i++) { const s = i < 4 ? 1 : -1, b = [2, 9, 18, 28, 4, 14, 26][i], d = (x - 34) * s; if (d > 0 && d < 30 && abs(y - (18 - sin(d / 30 * PI) * (14 - b * 0.3) + d * b * 0.026)) < 3 - d / 14 + (d % 3 < 1 ? 1 : 0)) return [0.32, 0.62 + h2(x, y, 59) * 0.2, 0.28, 1]; } return [0, 0, 0, 0]; },
    s_flor: (x, y) => { if (abs(x - 32) < 1.4 && y > 24) return [0.35, 0.62, 0.3, 1]; if (D(x, y, 32, 20, 4) < 1) return [1, 0.86, 0.3, 1]; const a = atan2(y - 20, x - 32), d = hypot(x - 32, y - 20); return d < 10 + 4 * cos(a * 5) ? [1, 1, 1, 1] : D(x, y, 40, 46, 6) < 1 && y < 47 ? [0.4, 0.7, 0.34, 1] : [0, 0, 0, 0]; },
    s_halo: (x, y) => { const k = max(0, 1 - hypot(x - 31.5, y - 31.5) / 31); return [k * k, k * k, k * k, 1]; },
    s_llama: (x, y) => { const Y = y / 64, w = 20 * sin(min(1, Y * 1.05) * PI * 0.8) * (0.5 + Y * 0.5), d = abs(x - 32 - sin(y * 0.24) * 3 * (1 - Y)) / max(1, w); return d > 1 || y < 4 ? [0, 0, 0, 1] : d < 0.35 && Y > 0.45 ? [1, 0.95, 0.6, 1] : d < 0.7 ? [1, 0.62, 0.14, 1] : [0.75, 0.22, 0.06, 1]; },
    s_humo: (x, y) => { const k = min(D(x, y, 32, 32, 24), D(x, y, 20, 36, 16), D(x, y, 44, 28, 16)) + (nube(x, y, 141) - 0.5) * 0.7; return k > 1 ? [0, 0, 0, 0] : g3(0.72 + (1 - k) * 0.2 + (x - y) * 0.003); },
    s_estrella: (x, y) => { const a = abs(x - 31.5), b = abs(y - 31.5), v = max(0, 1 - (a * b * 0.12 + (a + b) * 0.03)); return [v, v, v, 1]; },
    s_chispa: (x, y) => { const k = max(0, 1 - hypot(x - 31.5, y - 31.5) / 12); return [k > 0 ? 1 : 0, k > 0.3 ? 1 : k > 0 ? 0.6 : 0, k > 0.6 ? 1 : 0, 1]; },
    s_corazon: (x, y) => { const X = (x - 32) / 24, Y = -(y - 34) / 24; return (X * X + Y * Y - 1 + 0.35) ** 3 - X * X * Y * Y * Y * 1.6 < 0 ? (X < -0.2 && Y > 0.2 && Y < 0.5 ? [1, 0.85, 0.9, 1] : [1, 0.28, 0.4, 1]) : [0, 0, 0, 0]; },
    s_copo: (x, y) => (D(x, y, 32, 32, 13) < 1 ? [1, 1, 1, 1] : [0, 0, 0, 0]), s_gota: (x, y) => (abs(x - 32) < 1.6 ? [0.75, 0.85, 1, 1] : [0, 0, 0, 0]),
    s_hoja: (x, y) => (D(x, y * 1.8 - 26, 32, 32, 22) + (h2(x, y, 60) - 0.5) * 0.2 < 1 ? [0.95, 0.7 + (x % 6 ? 0 : 0.15), 0.4, 1] : [0, 0, 0, 0]),
    s_aro: (x, y) => { const d = abs(hypot(x - 31.5, y - 31.5) - 26) / 4, v = max(0, 1 - d); return [v, v, v, 1]; },
    s_golpe: (x, y) => { const a = atan2(y - 32, x - 32), d = hypot(x - 32, y - 32), r = 15 + 14 * abs(((a / TAU * 9 + 9) % 1) * 2 - 1) ** 1.4; return d > r ? [0, 0, 0, 0] : d > r - 5 ? [1, 0.45, 0.1, 1] : d > r - 10 ? [1, 0.86, 0.2, 1] : [1, 1, 0.9, 1]; },
    s_rayo: (x, y) => { const c = 32 + [-6, 5, -4, 8, -2, 6][floor(y / 11)] * (1 - (y % 11) / 11) + [5, -4, 8, -2, 6, 0][floor(y / 11)] * ((y % 11) / 11), v = max(0, 1 - abs(x - c) / 7); return [v ** 0.5, v ** 0.6, min(1, v * 1.4), 1]; },
    s_nota: (x, y) => (D(x, y, 24, 48, 9) < 1 || D(x, y, 48, 42, 9) < 1 || (abs(x - 31) < 2 && y > 14 && y < 48) || (abs(x - 55) < 2 && y > 8 && y < 42) || (x > 29 && x < 57 && abs(y - 14 + (x - 30) * 0.22) < 4) ? [1, 1, 1, 1] : [0, 0, 0, 0]),
    s_bokeh: (x, y) => { const d = hypot(x - 31.5, y - 31.5) / 29, v = d > 1 ? 0 : d > 0.84 ? 0.95 : 0.62 + 0.14 * d; return [v, v, v, 1]; },
    s_borroso: (x, y) => { const q = (u) => clamp((31.5 - abs(u - 31.5)) / 13), v = q(x) * q(y); return [v * v, v * v, v * v, 1]; },
    s_reflejo: (x, y) => { const k = max(0, 1 - abs(x - 31.5) / 31), f = 0.35 + 0.65 * h2(1, y >> 1, 71), v = k * k * f * (h2(x >> 2, y, 72) > 0.35 ? 1 : 0.45) + (k > 0.5 && h2(x >> 1, y, 73) > 0.9 ? 0.45 : 0); return [v, v, v, 1]; },
    s_sombra: (x, y) => { const k = 1 - hypot(x - 31.5, y - 31.5) / 31; return [0, 0, 0, k > 0.28 ? 0.5 : k > 0 ? k / 0.28 * 0.5 : 0]; },
  };
  const FINO = new Set();
  // los mismos dibujos, finos: 128 × 128
  Object.assign(SP, {
    s_abeto: (x, y) => { if (y > 116) return abs(x - 64) < 4 ? [0.3, 0.22, 0.15, 1] : [0, 0, 0, 0]; const k = (y % 13) / 13, w = (y / 116) * 46 * (0.5 + k * 0.62) + 2 + (h2(x >> 1, y, 541) - 0.5) * 13, d = abs(x - 64); if (d > w || (h2(x, y >> 1, 542) > 0.8 && d > w * 0.45)) return [0, 0, 0, 0]; const v = 0.2 + h2(x, y >> 1, 543) * 0.28 + (1 - k) * 0.13 + d / 330; return [v * 0.62, v, v * 0.62, 1]; },
    s_follaje: (x, y) => { if (y > 86 && abs(x - 64 - sin(y * 0.1) * 2) < 3.5 + (y > 118 ? 3 : 0)) return [0.34, 0.26, 0.2, 1]; const k = min(D(x, y, 64, 42, 40), D(x, y, 36, 58, 27), D(x, y, 92, 58, 27), D(x, y, 64, 72, 30)) + (h2(x >> 1, y >> 1, 551) - 0.5) * 0.36 + (rf(x, y, 12, 552) - 0.5) * 0.5; if (k > 1) return [0, 0, 0, 0]; const v = 0.24 + h2(x >> 1, y >> 1, 553) * 0.3 + rf(x, y, 9, 554) * 0.3 + (40 - y) * 0.002; return [v * 0.68, v, v * 0.42, 1]; },
    s_seto: (x, y) => { const k = min(D(x, y, 64, 92, 58), D(x, y, 28, 96, 30), D(x, y, 100, 96, 30)) + (h2(x >> 1, y >> 1, 561) - 0.5) * 0.3; if (k > 1 && y < 100) return [0, 0, 0, 0]; const v = 0.22 + h2(x >> 1, y >> 1, 562) * 0.4 + rf(x, y, 11, 563) * 0.26; return [v * 0.66, v, v * 0.42, 1]; },
    s_pasto: (x, y) => { const c = x >> 2, a = 30 + h2(c, 0, 571) * 88, i = (h2(c, 1, 572) - 0.5) * 22 * (1 - (y - (128 - a)) / a) ** 2; return y > 128 - a && abs(x - (c * 4 + 2 + i)) < 1.5 ? [0.36 + h2(c, 2, 573) * 0.3, 0.52 + y / 420, 0.22, 1] : [0, 0, 0, 0]; },
    s_vapor: (x, y) => { const a = 64 + sin(y / 128 * TAU) * 17 + sin(y / 128 * TAU * 2 + 1) * 8, b = 64 - sin(y / 128 * TAU + 1.4) * 22, q = (c, w) => max(0, 1 - abs(x - c) / w), v = (q(a, 11 + 6 * sin(y / 128 * TAU * 3)) + q(b, 9) * 0.7) * (0.6 + rf(x, y, 12, 581) * 0.7); return [v * 0.9, v * 0.9, v * 0.9, 1]; },
    s_hilo: (x, y) => { const c = 64 + sin(y / 128 * TAU) * 13 + sin(y / 128 * TAU * 3 + 2) * 5, v = max(0, 1 - abs(x - c) / 7) * 0.9 + max(0, 1 - abs(x - 128 + c - 7) / 5) * 0.4; return [v, v, v, 1]; },
    s_haz: (x, y) => { const k = 1 - abs(x - 63.5) / 64, v = k ** 1.2 * (0.86 + h2(x >> 3, 0, 591) * 0.14); return [v, v, v, 1]; },
    s_encaje: (x, y) => { const r = (x + y) % 6 === 0 || (x - y + 126) % 6 === 0, f = [[32, 32], [96, 80], [40, 104]].some(([a, b]) => { const d = hypot(x - a, y - b), t = atan2(y - b, x - a); return d < 13 + 5 * cos(t * 6) && d > 3; }); return f ? [0.95, 0.94, 0.9, 0.86] : r ? [0.9, 0.9, 0.88, 0.5] : [0.8, 0.8, 0.85, 0.12]; },
    s_burbuja: (x, y) => { const d = hypot(x - 63.5, y - 63.5) / 62; if (d > 1) return [0, 0, 0, 1]; const v = 0.16 + d ** 4 * 0.75 + max(0, 1 - hypot(x - 42, y - 36) / 15) * 0.7; return [v, v, v, 1]; },
    s_lunares: (x, y) => { const X = x % 12, Y = (y + (floor(x / 12) % 2) * 6) % 12; return hypot(X - 5.5, Y - 5.5) < 3.4 ? [0, 0, 0, 0] : [0.86 + gr(x, y, 601, 0.1), 0.88, 0.88, 1]; },
    s_espuma: (x, y) => { const v = h2(x >> 1, y >> 1, 611) * 0.6 + rf(x, y, 24, 612) * 0.55; return v > 0.62 ? [1, 1, 1, 1] : v > 0.52 ? [0.8, 0.82, 0.9, 1] : [0, 0, 0, 0]; },
    s_grafiti: (x, y) => { const c = (a, b, r, w, t0, t1) => { const d = hypot(x - a, y - b), t = atan2(y - b, x - a); return abs(d - r) < w && t > t0 && t < t1; }; const s = c(30, 62, 20, 3, -3, 1.6) || c(62, 60, 17, 3, -1.8, 2.8) || c(94, 64, 19, 3, -2.9, 1.2) || abs(y - 88 + (x - 14) * 0.13) < 1.8 && x > 14 && x < 118 || abs(x - 48 - (y - 60) * 0.3) < 2 && y > 34 && y < 88 || abs(x - 78 + (y - 60) * 0.35) < 2 && y > 40 && y < 84; return s ? [1, 1, 1, h2(x, y, 621) > 0.12 ? 1 : 0] : [0, 0, 0, 0]; },
  }); for (const k of ['s_abeto', 's_follaje', 's_seto', 's_pasto', 's_vapor', 's_hilo', 's_haz', 's_encaje', 's_burbuja', 's_lunares', 's_espuma', 's_grafiti']) FINO.add(k); for (const k in T) if (T[k].fino) FINO.add(k);
  const CAPA = {}, nombres = [...Object.keys(T), ...Object.keys(SP)]; nombres.forEach((k, i) => { CAPA[k] = i; });
  const cuant = (v) => round(clamp(v / 1.25) * 31) / 31 * 255;   // 1,25 = lo más claro que puede dar una textura
  let fijas = null;
  function bases() {   // las capas que no cambian, una sola vez
    if (fijas) return fijas; fijas = nombres.map((k) => { const o = new Uint8Array(N * N * 4), sp = !T[k], f = sp ? SP[k] : T[k].f; if (FINO.has(k)) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = f(x, y); o.set([cuant(c[0]), cuant(c[1]), cuant(c[2]), round((c[3] == null ? 1 : c[3]) * 255)], (y * N + x) * 4); } return o; } for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const c = f(x, y), a = round((c[3] == null ? 1 : c[3]) * 255), C = [cuant(c[0]), cuant(c[1]), cuant(c[2]), a]; for (const [p, q] of sp ? [[x * 2, y * 2], [x * 2 + 1, y * 2], [x * 2, y * 2 + 1], [x * 2 + 1, y * 2 + 1]] : [[x, y], [x + L, y], [x, y + L], [x + L, y + L]]) o.set(C, (q * N + p) * 4); } return o; }); return fijas;
  }

  // ── Atlas: capas de 128 × 128 dibujadas para este video (caras, ropa, letreros) ──
  class Atlas {
    constructor() { this.capas = []; this.m = new Map(); this.c = document.createElement('canvas'); this.c.width = this.c.height = N; this.g = this.c.getContext('2d', { willReadFrequently: true }); this.lleno = false; this.tope = window.Retro.tope || 150; this.vivas = []; }
    capa(clave, pinta) {   // devuelve el número de capa; pinta(g, 128) dibuja con rectángulos enteros
      if (this.m.has(clave)) return this.m.get(clave); if (this.capas.length >= this.tope) { this.lleno = true; return CAPA.liso; }
      const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.imageSmoothingEnabled = false; pinta(g, N); const d = g.getImageData(0, 0, N, N).data, o = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) o[i + k] = cuant(d[i + k] / 255); o[i + 3] = d[i + 3] > 250 ? 255 : d[i + 3] > 100 ? 191 : 0; }
      const n = nombres.length + this.capas.length; this.capas.push(o); this.m.set(clave, n); return n;
    }
    // capa que se vuelve a pintar en cada cuadro: lo que se ve en una tele o en un computador. pinta(g, t, azar) usa un lienzo de 160 × 120
    viva(clave, dato) { const k = 'viva' + clave; if (this.m.has(k)) return this.m.get(k); const n = this.capa(k, (g) => { g.fillStyle = '#101820'; g.fillRect(0, 0, N, N); }); if (n >= nombres.length && !this.lleno) this.vivas.push({ capa: n, ...dato }); return n; }
    // letrero con letra de píxeles; lo usan también las piezas de la Maqueta (por eso devuelve [u0, v0, u1, v1] con la capa dentro de u)
    pide(txt, prop, fondo, color, forma) {
      const al = clamp(round(N / max(1, prop)), 16, N), an = prop < 1 ? max(16, round(N * prop)) : N, k = ['letrero', txt, al, an, fondo, color, forma].join('|');
      const c = this.capa(k, (g) => {
        g.fillStyle = fondo; g.fillRect(0, 0, N, N); if (forma === 'reloj') { const m = /^(\d+):(\d+)/.exec(txt) || [0, 7, 10], P = (a, r) => [64 + sin(a) * r, 64 - cos(a) * r]; g.fillStyle = color; for (let i = 0; i < 180; i++) { const [x, y] = P(i / 180 * TAU, 58); g.fillRect(round(x / 4) * 4 - 2, round(y / 4) * 4 - 2, 4, 4); } for (let i = 0; i < 12; i++) { const [x, y] = P(i / 12 * TAU, 46); g.fillRect(round(x / 4) * 4 - 2, round(y / 4) * 4 - 2, 4, i % 3 ? 4 : 8); } for (const [a, l] of [[((m[1] % 12) + m[2] / 60) / 12 * TAU, 26], [m[2] / 60 * TAU, 40]]) for (let r = 0; r < l; r += 2) { const [x, y] = P(a, r); g.fillRect(round(x / 4) * 4 - 2, round(y / 4) * 4 - 2, 4, 4); } return; }
        const F = window.RetroLetras, R = F.renglones(String(txt), 1, 1e9), mas = R.length > 1 ? R : String(txt).length > 13 && prop < 3.4 ? F.renglones(String(txt), 1, max(40, F.ancho(txt, 1) / 2 + 8)) : R, w = max(1, ...mas.map((l) => F.ancho(l, 1))), s = max(1, min(floor((an - 8) / w), floor((al - 4) / (mas.length * 9)))), e = w * s > an - 2 ? (an - 4) / (w * s) : 1; g.save(); g.scale(e, 1); mas.forEach((l, i) => F.texto(g, l, (an / e - F.ancho(l, s)) / 2, al / 2 + (i - mas.length / 2) * 9 * s + s, s, color)); g.restore();
      }); return [c * 2 + 0.004, 0.004, c * 2 + an / N - 0.004, al / N - 0.004];
    }
  }

  // ── Malla: pos3 normal3 color3 uv2 capa modo. Los cuadros grandes se parten, como se hacía para que la luz y la textura aguantaran ──
  const CAMPOS = 13, MODO = { normal: 0, luz: 1, cara: 2, corre: 3, dentro: 4, cae: 5, viento: 6 };   // luz: no recibe sombra. corre: agua. dentro: solo se ve por su lado bueno
  // ── Más polígonos (modo PS2): cada anillo con k veces más puntos, por una curva que pasa por los suyos, y anillos intermedios donde el tubo se dobla ──
  const curva = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t2 + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t3)); };
  function afina(R, k) {   // → { R, jm: anillo original de cada anillo nuevo, ka: veces que se multiplicó cada anillo }
    const n = R[0].length; if (R.some((r) => r.length !== n)) return { R, jm: R.map((_, j) => j), ka: 1 }; const ka = n >= 5 ? k : 1;   // con 4 puntos o menos es una caja: se queda con sus esquinas
    const A = ka < 2 ? R : R.map((r) => { const o = []; for (let i = 0; i < n; i++) { const a = r[(i - 1 + n) % n], b = r[i], c = r[(i + 1) % n], d = r[(i + 2) % n]; o.push(b); for (let s = 1; s < ka; s++) o.push(curva(a, b, c, d, s / ka)); } return o; });
    const cen = A.map((r) => r.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / r.length)), di = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), S = [A[0]], jm = [0];
    for (let j = 0; j + 1 < A.length; j++) {
      const L = di(cen[j], cen[j + 1]);
      if (L > 1e-3) {   // un escalón (anillos casi en el mismo sitio) hace de borde: ahí no se curva
        const pa = j > 0 && di(cen[j - 1], cen[j]) > 0.3 * L ? A[j - 1] : null, pd = j + 2 < A.length && di(cen[j + 1], cen[j + 2]) > 0.3 * L ? A[j + 2] : null;
        for (let s = 1; s < k; s++) { S.push(A[j].map((b, i) => { const c = A[j + 1][i], a = pa ? pa[i] : [2 * b[0] - c[0], 2 * b[1] - c[1], 2 * b[2] - c[2]], d = pd ? pd[i] : [2 * c[0] - b[0], 2 * c[1] - b[1], 2 * c[2] - b[2]]; return curva(a, b, c, d, s / k); })); jm.push(j); }
      }
      S.push(A[j + 1]); jm.push(j + 1);
    }
    return { R: S, jm, ka };
  }

  class Malla {
    constructor(atlas) { this.atlas = atlas; this.v = []; this.t = []; this.s = []; this.luces = []; this.M = null; this.alto = 0; this.focos = []; this.vapores = []; this.vivas = []; }   // v: opaco, t: translúcido, s: suma luz
    en(M, f) { const a = this.M; this.M = a ? por(a, M) : M; f(this); this.M = a; return this; }
    donde(o) { return o.capa === 'suma' ? this.s : o.capa === 'vidrio' ? this.t : this.v; }
    vert(D, p, n, c, u, v, capa, modo) { if (this.M) { const M = this.M; p = aplica(M, p); n = uno([M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]]); } if (p[2] > this.alto) this.alto = p[2]; D.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u, v, capa, modo); }
    mat(o) { const t = o.t || 'liso', q = typeof t === 'number' ? { capa: t, e: 1, f: 1 } : { capa: CAPA[t] == null ? 0 : CAPA[t], e: o.e || (T[t] ? T[t].e : 1), f: T[t] && !T[t].fino ? 0.5 : 1 }; q.c = rgb(o.c || '#ffffff'); q.modo = (MODO[o.modo] || 0) + (o.brillo ? min(0.45, o.brillo * 0.45) : 0); return q; }
    // p0 izquierda-abajo, p1 derecha-abajo, p2 derecha-arriba, p3 izquierda-arriba
    quad(P, o = {}) {
      const m = this.mat(o), D = this.donde(o), n = o.n || uno(cruz3(resta(P[3], P[0]), resta(P[1], P[0]))), w = o.w || hypot(...resta(P[1], P[0])), h = o.h || hypot(...resta(P[3], P[0])), div = o.div || 1.5, a = clamp(ceil(w / div - 0.01), 1, 60), b = clamp(ceil(h / div - 0.01), 1, 60), U = o.uv || (o.estira ? [0, 0, 1, 1] : [0, 0, w / m.e * m.f, h / m.e * m.f]), k2 = o.c2 ? rgb(o.c2) : m.c, du = (o.du || 0) / m.e * m.f, dv = (o.dv || 0) / m.e * m.f;
      const pt = (i, j) => { const x = i / a, y = j / b, p = [0, 1, 2].map((k) => lerp(lerp(P[0][k], P[1][k], x), lerp(P[3][k], P[2][k], x), y)), c = o.c2 ? m.c.map((q, k) => lerp(q, k2[k], y)) : m.c; return [p, c, lerp(U[0], U[2], x) + du, (o.estira || o.uv ? lerp(U[3], U[1], y) : lerp(U[1], U[3], y)) + dv]; };
      const G = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) G.push(pt(i, j)); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = j * (a + 1) + i, A = G[q], B = G[q + 1], C = G[q + a + 2], E = G[q + a + 1]; for (const v of (i + j) % 2 ? [A, B, C, A, C, E] : [A, B, E, B, C, E]) this.vert(D, v[0], n, v[1], v[2], v[3], m.capa, m.modo); } return this;
    }
    tri(a, b, c, o = {}) { const m = this.mat(o), D = this.donde(o), n = o.n || uno(cruz3(resta(c, a), resta(b, a))), k = m.f / m.e, ax = abs(n[2]) > 0.6 ? [0, 1] : abs(n[0]) > abs(n[1]) ? [1, 2] : [0, 2]; [a, b, c].forEach((p, i) => { const u = o.uvs ? o.uvs[i] : [p[ax[0]] * k, p[ax[1]] * k]; this.vert(D, p, o.ns ? o.ns[i] : n, m.c, u[0], u[1], m.capa, m.modo); }); return this; }
    // caja con esquina en x, y, z. o.sin = letras de las caras que no van (x X y Y z Z)
    caja(x, y, z, w, d, h, o = {}) {
      if (!(w > 0 && d > 0 && h > 0)) return this; const X = x + w, Y = y + d, Z = z + h, no = o.sin || 'z', l = o.lado ? { ...o, ...o.lado } : o, te = o.techo ? { ...o, ...o.techo } : o, q = (k, P, s) => { if (!no.includes(k)) this.quad(P, s); };
      q('Y', [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], { ...l, n: [0, 1, 0] }); q('X', [[X, Y, z], [X, y, z], [X, y, Z], [X, Y, Z]], { ...l, n: [1, 0, 0] }); q('y', [[X, y, z], [x, y, z], [x, y, Z], [X, y, Z]], { ...l, n: [0, -1, 0] }); q('x', [[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], { ...l, n: [-1, 0, 0] });
      q('Z', [[x, Y, Z], [X, Y, Z], [X, y, Z], [x, y, Z]], { ...te, n: [0, 0, 1] }); q('z', [[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], { ...te, n: [0, 0, -1] }); return this;
    }
    cubo(cx, cy, z, w, d, h, o) { return this.caja(cx - w / 2, cy - d / 2, z, w, d, h, o); }
    // anillos [[x, y, z]…] del mismo largo unidos en un tubo; la luz es suave alrededor
    tubo(R, o = {}) {
      const fi = (window.Retro && window.Retro.FINO) || 1; if (fi > 1 && !o.plano && R.length > 1 && R[0].length > 2) { const F = afina(R, fi), ka = F.ka, s0 = o.solo; R = F.R; if (s0) o = { ...o, solo: (i, j) => s0(floor(i / ka), F.jm[j]) }; }
      const m = this.mat(o), D = this.donde(o), n = R[0].length, per = o.per || hypot(...resta(R[0][0], R[0][1])) * n, rep = o.vuelta ? 1 : max(1, round(per / m.e)) * m.f, c2 = o.c2 ? rgb(o.c2) : null; let alt = 0; const A = [0]; for (let j = 1; j < R.length; j++) A.push(alt += hypot(...resta(R[j][0], R[j - 1][0])));
      const cen = R.map((r) => r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0])), nor = (j, i) => { const p = R[j][i], u = uno(resta(p, cen[j])); if (o.plano) return u; const a = R[min(R.length - 1, j + 1)][i], b = R[max(0, j - 1)][i], ea = hypot(...resta(a, cen[min(R.length - 1, j + 1)])), eb = hypot(...resta(b, cen[max(0, j - 1)])), dz = hypot(...resta(cen[min(R.length - 1, j + 1)], cen[max(0, j - 1)])) || 1e-3, ej = uno(resta(cen[min(R.length - 1, j + 1)], cen[max(0, j - 1)])), k = (eb - ea) / dz; return uno([u[0] + ej[0] * k, u[1] + ej[1] * k, u[2] + ej[2] * k]); };
      for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { if (o.solo && !o.solo(i, j)) continue; const i1 = (i + 1) % n, f = (J, I, i0) => { const u = o.uvf ? o.uvf(R[J][I], i0 / n, A[J] / (alt || 1), J) : [i0 / n * rep, A[J] / m.e * m.f], c = c2 ? m.c.map((q, k) => lerp(q, c2[k], A[J] / (alt || 1))) : m.c; return [R[J][I], nor(J, I), c, u]; }, a = f(j, i, i), b = f(j, i1, i + 1), c = f(j + 1, i1, i + 1), e = f(j + 1, i, i); for (const v of [a, b, c, a, c, e]) this.vert(D, v[0], v[1], v[2], v[3][0], v[3][1], m.capa, m.modo); }
      const tapa = (r, c, s, t) => { for (let i = 0; i < n; i++) this.tri(c, r[i], r[(i + 1) % n], { ...o, ...(t || {}), n: s, uvs: o.tapaUV ? [o.tapaUV, o.tapaUV, o.tapaUV] : null }); }; if (o.tapa !== false) tapa(R[R.length - 1], cen[R.length - 1], uno(resta(cen[R.length - 1], cen[R.length - 2])), o.techo); if (o.base) tapa(R[0], cen[0], uno(resta(cen[0], cen[1])), o.techo); return this;
    }
    cil(x, y, z, r0, r1, h, n, o = {}) { const g = o.giro || 0, A = (r, Z) => Array.from({ length: n }, (_, i) => { const a = (i + g) / n * TAU; return [x + cos(a) * r, y + sin(a) * r, Z]; }), k = o.tramos || max(1, round(h / 2.5)); return this.tubo(Array.from({ length: k + 1 }, (_, i) => A(lerp(r0, max(0.001, r1), i / k), z + h * i / k)), o); }
    bola(x, y, z, r, rz, o = {}) { const n = o.lados || 8, k = o.pisos || 5, R = o.azar; return this.tubo(Array.from({ length: k + 1 }, (_, j) => { const b = (j / k - 0.5) * PI; return Array.from({ length: n }, (_, i) => { const a = (i + (o.giro || 0)) / n * TAU, q = R && j && j < k ? 1 + (R() - 0.5) * (o.rugo || 0.2) : 1; return [x + cos(a) * cos(b) * r * q, y + sin(a) * cos(b) * r * q, z + sin(b) * rz * q]; }); }), { ...o, tapa: false }); }
    // dos láminas cruzadas con un dibujo: así eran los árboles
    cruz(x, y, z, w, h, sp, o = {}) { const g = o.giro || 0; for (const a of [g, g + PI / 2]) { const dx = cos(a) * w / 2, dy = sin(a) * w / 2; this.quad([[x - dx, y - dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + h], [x - dx, y - dy, z + h]], { t: sp, c: o.c, estira: 1, n: [0.2, 0.2, 0.9], div: 4 }); } return this; }
    // techo a dos aguas sobre x…x+w, y…y+d; la cumbrera corre en «eje»
    techo(x, y, z, w, d, h, o = {}) {
      const v = o.vuelo == null ? 0.35 : o.vuelo, ej = o.eje === 'y'; const P = (a, b, c) => (ej ? [x + b, y + a, c] : [x + a, y + b, c]), La = ej ? d : w, An = ej ? w : d, dz = h / (An / 2) * v, ob = { t: 'tejas', ...o }, N = (b, q) => uno(ej ? [b, 0, q] : [0, b, q]), k = An / 2;
      this.quad([P(-v, -v, z - dz), P(La + v, -v, z - dz), P(La + v, k, z + h), P(-v, k, z + h)], { ...ob, n: N(-h, k) }); this.quad([P(La + v, An + v, z - dz), P(-v, An + v, z - dz), P(-v, k, z + h), P(La + v, k, z + h)], { ...ob, n: N(h, k) });
      const pa = o.pared || {}; for (const [a, s] of [[0, -1], [La, 1]]) this.tri(P(a, 0, z), P(a, An, z), P(a, k, z + h), { ...pa, n: ej ? [0, s, 0] : [s, 0, 0] }); return this;
    }
    cartel(P, txt, fondo, tinta, o = {}) { const w = hypot(...resta(P[1], P[0])), h = hypot(...resta(P[3], P[0])), r = this.atlas.pide(txt, w / h, fondo, tinta, o.forma), c = floor(r[0] / 2); return this.quad(P, { t: c, uv: [r[0] - c * 2, r[1], r[2] - c * 2, r[3]], modo: o.luz ? 'luz' : undefined, div: 9, n: o.n, capa: o.capa }); }
    luz(x, y, z, r, c = '#ffc878', f = 1, vibra = 0, viva) { const p = this.M ? aplica(this.M, [x, y, z]) : [x, y, z]; this.luces.push({ p, r, c: rgb(c).map((v) => v * f), vibra, viva }); return this; }
    // una pantalla encendida: «tipo» es un nombre de pantallas.js o el de una escena de "pantallas" del guion. Devuelve su capa, para que una luz tome su color
    pantalla(P, tipo, o = {}) { const PN = window.RetroPantallas, es = PN && !PN.TIPOS.includes(tipo), d = { tipo: es ? 'apagada' : tipo, o: { texto: o.texto, color: o.color, semilla: o.semilla }, escena: es ? tipo : null }, n = this.atlas.viva(tipo + JSON.stringify(d.o), d); if (!this.atlas.lleno) this.vivas.push({ capa: n, ...d }); this.quad(P, { t: n, uv: [0.004, 0.004, 0.996, 0.996], modo: 'luz', div: 9, n: o.n, c: o.c }); return n; }
    // foco: luz con dirección que hace sombra. (x, y, z) → hacia (a, b, c), con «ang» grados de abertura
    foco(x, y, z, a, b, c, o = {}) { const q = (p) => (this.M ? aplica(this.M, p) : p); this.focos.push({ p: q([x, y, z]), q: q([a, b, c]), ang: o.ang || 60, r: o.r || 6, borde: o.borde == null ? 0.35 : o.borde, c: rgb(o.c || '#ffd8a0').map((v) => v * (o.f == null ? 1.5 : o.f)), vibra: o.vibra || 0, forma: o.forma || 0, haz: o.haz || 0, sombra: o.sombra !== false, viva: o.viva }); return this; }
    vapor(x, y, z, w, h, o = {}) { const p = this.M ? aplica(this.M, [x, y, z]) : [x, y, z]; this.vapores.push({ p, w, h, hilo: !!o.hilo, f: o.f == null ? 0.5 : o.f, c: rgb(o.c || '#ffffff'), v: o.v || 0.35, k: 1 }); return this; }
    suma(m, M) { for (const k of ['v', 't', 's']) { const a = m[k], D = this[k]; for (let i = 0; i < a.length; i += CAMPOS) { const p = aplica(M, [a[i], a[i + 1], a[i + 2]]), n = uno([M[0] * a[i + 3] + M[4] * a[i + 4] + M[8] * a[i + 5], M[1] * a[i + 3] + M[5] * a[i + 4] + M[9] * a[i + 5], M[2] * a[i + 3] + M[6] * a[i + 4] + M[10] * a[i + 5]]); D.push(p[0], p[1], p[2], n[0], n[1], n[2], a[i + 6], a[i + 7], a[i + 8], a[i + 9], a[i + 10], a[i + 11], a[i + 12]); } } for (const l of m.luces) this.luces.push({ ...l, p: aplica(M, l.p), r: l.r * hypot(M[0], M[1], M[2]) }); const e = hypot(M[0], M[1], M[2]); for (const f of m.focos || []) this.focos.push({ ...f, p: aplica(M, f.p), q: aplica(M, f.q), r: f.r * e }); for (const v of m.vapores || []) this.vapores.push({ ...v, p: aplica(M, v.p), w: v.w * e, h: v.h * e }); for (const n of m.vivas || []) if (!this.vivas.includes(n)) this.vivas.push(n); return this; }
    nevar() {   // nieve encima: lo que mira hacia arriba se vuelve blanco y toma la textura de nieve (lo que da luz no)
      const a = this.v, n = CAMPOS, w = rgb('#f2f6fc'), ca = CAPA.nieve; for (let i = 0; i + 3 * n <= a.length; i += 3 * n) { let z = 0, ok = true; for (let k = 0; k < 3; k++) { const j = i + k * n; z += a[j + 5]; if (floor(a[j + 12]) !== 0) ok = false; } if (!ok || z < 1.65) continue; for (let k = 0; k < 3; k++) { const j = i + k * n, q = 0.93 + 0.07 * abs(sin(a[j] * 12.9 + a[j + 1] * 78.2)); a[j + 6] = w[0] * q; a[j + 7] = w[1] * q; a[j + 8] = w[2] * q; a[j + 11] = ca; } } return this;
    }
    lista() { return { v: new Float32Array(this.v), t: new Float32Array(this.t), s: new Float32Array(this.s), luces: this.luces, focos: this.focos, vapores: this.vapores, vivas: this.vivas, alto: this.alto }; }
  }

  // ── Piezas de la Maqueta con texturas: mismo catálogo, en metros ──
  const VERDE = (c) => c[1] > c[0] * 1.12 && c[1] > c[2] * 1.05, CAFE = (c) => c[0] > c[2] * 1.45 && c[0] < 0.75 && c[1] < c[0] * 0.85, GRIS = (c) => max(...c) - min(...c) < 0.09;
  function deMaqueta(atlas, hace, o, R, k) {
    const M0 = new window.MaquetaPiezas.Malla(atlas), q = { ...o }; for (const c of ['w', 'd', 'h', 'alto', 'radio', 'z0', 'alza', 'cota']) if (typeof q[c] === 'number') q[c] /= k; if (Array.isArray(q.tramo)) q.tramo = q.tramo.map((v) => v / k); if (Array.isArray(q.puntos)) q.puntos = q.puntos.map((p) => p.map((v) => v / k)); hace(M0, q, R);
    const m = new Malla(atlas), a = M0.v, C = 14; for (let i = 0; i < a.length; i += C * 3) {
      const mat = a[i + 11], col = [a[i + 6], a[i + 7], a[i + 8]], n = [a[i + 3], a[i + 4], a[i + 5]], ax = abs(n[2]) > 0.6 ? [0, 1] : abs(n[0]) > abs(n[1]) ? [1, 2] : [0, 2], t = { 1: 'nieve', 2: 'asfalto', 5: 'agua', 7: 'pasto', 3: 'ventana' }[mat] || (VERDE(col) ? 'hojas' : CAFE(col) ? 'madera' : GRIS(col) ? 'cemento' : 'liso'), e = T[t].e;
      for (let j = 0; j < 3; j++) { const b = i + j * C, p = [a[b] * k, a[b + 1] * k, a[b + 2] * k]; let capa = CAPA[t], u, v, c = col, modo = 0; if (mat === 4) { capa = floor(a[b + 9] / 2); u = a[b + 9] - capa * 2; v = a[b + 10]; c = [1, 1, 1]; } else if (mat === 3) { u = a[b + 9] / (a[b + 12] || 1) * 0.5; v = a[b + 10] / (a[b + 13] || 1) * 0.5; c = [1, 1, 1]; } else { u = p[ax[0]] / e * 0.5; v = p[ax[1]] / e * 0.5; if (mat === 6) modo = 1; if (mat === 5) modo = 3; } m.vert(m.v, p, n, c, u, v, capa, modo); } }
    for (const l of M0.luces) m.luces.push({ p: l.p.map((v) => v * k), r: l.r * k, c: l.c, vibra: 0 }); return m;
  }
  window.Retro = { I4, por, cadena, tras, esc, rotX, rotY, rotZ, aplica, resta, uno, cruz3, clamp, lerp, azar, rgb, hex, mezcla, oscuro, claro, TAU, T, CAPA, N, CAMPOS, NFIJAS: nombres.length, bases, Atlas, Malla, deMaqueta, TEXTURAS: Object.keys(T) };
})();
