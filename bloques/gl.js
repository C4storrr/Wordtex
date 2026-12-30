// Bloques 3D · dibujo. Todo el mundo son piezas (bloque redondeado, cilindro, esfera…) repetidas por instancias en WebGL2.
// Sombras duras del sol o la luna, un foco de color con sombra, luces puntuales, agua, vidrio, brillo y oclusión. Sin dependencias.
(function () {
  'use strict';
  const { sin, cos, tan, PI, min, max, abs, floor, ceil, round, sqrt, hypot } = Math;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

  // ── Matrices de 3 × 4 (giro, escala pareja y posición), por filas ──
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  function mul(a, b) { const r = new Array(12); for (let i = 0; i < 12; i += 4) { const x = a[i], y = a[i + 1], z = a[i + 2]; r[i] = x * b[0] + y * b[4] + z * b[8]; r[i + 1] = x * b[1] + y * b[5] + z * b[9]; r[i + 2] = x * b[2] + y * b[6] + z * b[10]; r[i + 3] = x * b[3] + y * b[7] + z * b[11] + a[i + 3]; } return r; }
  const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], ESC = (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0];
  const RX = (a) => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }, RY = (a) => { const c = cos(a), s = sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; }, RZ = (a) => { const c = cos(a), s = sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
  const punto = (m, x = 0, y = 0, z = 0) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  const v3 = { resta: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno: (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mezcla: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] };
  // matrices de 4 × 4 por columnas, para la cámara
  const m4 = {
    por(a, b) { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3]; return r; },
    vista(o, m, arriba = [0, 1, 0]) { const z = v3.uno(v3.resta(o, m)), x = v3.uno(v3.cruz(arriba, z)), y = v3.cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.punto(x, o), -v3.punto(y, o), -v3.punto(z, o), 1]); },
    lente(fov, asp, n, f) { const t = 1 / tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
    orto(r, n, f) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  };

  // ── Colores: se escriben en #rrggbb y se calcula con luz lineal ──
  const tabla = new Map();
  function color(c) { if (Array.isArray(c)) return c; let r = tabla.get(c); if (!r) { const m = /^#?([0-9a-f]{6})$/i.exec(String(c)), h = m ? parseInt(m[1], 16) : 0xff00ff, l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; r = [l(h >> 16), l(h >> 8 & 255), l(h & 255)]; tabla.set(c, r); } return r; }
  const tono = (c, k) => { const q = color(c); return k < 1 ? [q[0] * k, q[1] * k, q[2] * k] : [lerp(q[0], 1, k - 1), lerp(q[1], 1, k - 1), lerp(q[2], 1, k - 1)]; };

  // ── Mallas. Las «blandas» (caja, cápsula, toro) llevan el radio aparte: el redondeo no se deforma al estirarlas ──
  const arma = (P, N, X) => ({ p: new Float32Array(P.flat()), n: new Float32Array(N.flat()), i: new Uint16Array(X) });
  function gCaja(s) {
    const P = [], N = [], X = [], L = 2 * s, E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], neg = (v) => v.map((x) => -x);
    for (let e = 0; e < 3; e++) for (const sg of [1, -1]) { const w = sg > 0 ? E[e] : neg(E[e]), u = sg > 0 ? E[(e + 1) % 3] : E[(e + 2) % 3], v = sg > 0 ? E[(e + 2) % 3] : E[(e + 1) % 3], b0 = P.length, cual = (i) => (s > 1 ? tan((i < s ? -(1 - i / (s - 1)) : (i - s) / (s - 1)) * PI / 4) : 0);
      for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) { const a = cual(i), b = cual(j), su = i < s ? -1 : 1, sv = j < s ? -1 : 1; N.push(v3.uno([0, 1, 2].map((k) => w[k] + u[k] * a + v[k] * b))); P.push([0, 1, 2].map((k) => w[k] + u[k] * su + v[k] * sv)); }
      for (let j = 0; j < L - 1; j++) for (let i = 0; i < L - 1; i++) { const a = b0 + j * L + i; X.push(a, a + 1, a + L + 1, a, a + L + 1, a + L); } }
    return arma(P, N, X);
  }
  function revolucion(perfil, seg, sup = 2) {   // perfil: [radio, y, nr, ny]; sup > 2 acerca el círculo a un cuadrado
    const P = [], N = [], X = [], pot = (v, e) => Math.sign(v) * abs(v) ** e;
    for (const [r, y, nr, ny] of perfil) for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI, c = cos(a), s = sin(a), x = pot(c, 2 / sup), z = pot(s, 2 / sup), nx = pot(x, sup - 1), nz = pot(z, sup - 1), l = hypot(nx, nz) || 1; P.push([x * r, y, -z * r]); N.push(v3.uno([nx / l * nr, ny, -nz / l * nr])); }
    for (let j = 0; j < perfil.length - 1; j++) { if (perfil[j][4]) continue; for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; X.push(a, a + 1, b + 1, a, b + 1, b); } }
    return arma(P, N, X);
  }
  const gEsfera = (seg, an) => revolucion(Array.from({ length: an + 1 }, (_, i) => { const a = -PI / 2 + i / an * PI; return [cos(a), sin(a), cos(a), sin(a)]; }), seg);
  const gCil = (seg) => revolucion([[0, -1, 0, -1], [1, -1, 0, -1, 1], [1, -1, 1, 0], [1, 1, 1, 0, 1], [1, 1, 0, 1], [0, 1, 0, 1]], seg);
  function gCabeza(b, seg, sup) { const L = [[0, -1, 0, -1]], k = 6; for (let i = 0; i <= k; i++) { const a = -PI / 2 + i / k * PI / 2; L.push([1 - b + b * cos(a), -1 + b + b * sin(a), cos(a), sin(a)]); } for (let i = 0; i <= k; i++) { const a = i / k * PI / 2; L.push([1 - b + b * cos(a), 1 - b + b * sin(a), cos(a), sin(a)]); } L.push([0, 1, 0, 1]); return revolucion(L, seg, sup); }
  const gDomo = (seg, an) => revolucion([[0, -1, 0, -1], [1, -1, 0, -1, 1], ...Array.from({ length: an + 1 }, (_, i) => { const a = i / an * PI / 2; return [cos(a), 2 * sin(a) - 1, cos(a), sin(a) / 2]; })], seg);
  function gCapsula(seg) { const P = [], N = [], X = [], an = 5; for (const sg of [-1, 1]) for (let j = 0; j <= an; j++) { const a = sg < 0 ? -PI / 2 + j / an * PI / 2 : j / an * PI / 2; for (let i = 0; i <= seg; i++) { const g = i / seg * 2 * PI; N.push([cos(a) * cos(g), sin(a), -cos(a) * sin(g)]); P.push([0, sg, 0]); } } for (let j = 0; j < 2 * an + 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; X.push(a, a + 1, b + 1, a, b + 1, b); } return arma(P, N, X); }
  function gToro(A, B) { const P = [], N = [], X = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const a = i / A * 2 * PI, b = j / B * 2 * PI; P.push([cos(a), 0, sin(a)]); N.push([cos(a) * cos(b), sin(b), sin(a) * cos(b)]); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; X.push(a, a + 1, b + 1, a, b + 1, b); } return arma(P, N, X); }
  function caras(L) { const P = [], N = [], X = []; for (const f of L) { const n = v3.uno(v3.cruz(v3.resta(f[1], f[0]), v3.resta(f[2], f[0]))), b = P.length; f.forEach((p) => { P.push(p); N.push(n); }); for (let i = 1; i < f.length - 1; i++) X.push(b, b + i, b + i + 1); } return arma(P, N, X); }
  const gPrisma = () => caras([[[-1, -1, 1], [1, -1, 1], [0, 1, 1]], [[1, -1, -1], [-1, -1, -1], [0, 1, -1]], [[1, -1, 1], [1, -1, -1], [0, 1, -1], [0, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [0, 1, 1], [0, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]);
  const gCuna = () => caras([[[-1, -1, 1], [1, -1, 1], [1, 1, -1], [-1, 1, -1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]);
  function gPlaca(pts) {   // figura plana con grosor (estrella, corazón, rayo…)
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    const ix = pts.map((_, i) => i), tri = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let g = 0; ix.length > 3 && g < 999; g++) { for (let i = 0; i < ix.length; i++) { const A = ix[(i + ix.length - 1) % ix.length], B = ix[i], C = ix[(i + 1) % ix.length], a = pts[A], b = pts[B], c = pts[C]; if (cr(a, b, c) <= 1e-9) continue; if (ix.some((k) => k !== A && k !== B && k !== C && cr(a, b, pts[k]) > 0 && cr(b, c, pts[k]) > 0 && cr(c, a, pts[k]) > 0)) continue; tri.push([A, B, C]); ix.splice(i, 1); break; } } if (ix.length === 3) tri.push(ix.slice());
    const L = []; for (const [a, b, c] of tri) { L.push([[...pts[a], 1], [...pts[b], 1], [...pts[c], 1]], [[...pts[c], -1], [...pts[b], -1], [...pts[a], -1]]); } pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; L.push([[...p, -1], [...q, -1], [...q, 1], [...p, 1]]); }); return caras(L);
  }
  const estrella = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.46 : 1; return [cos(a) * r, sin(a) * r]; }), corazon = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * PI; return [0.95 * sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5) / 15]; });
  const MALLAS = {
    caja: [() => gCaja(4), 1], cubo: [() => gCaja(1), 0], esfera: [() => gEsfera(26, 16), 0], bola: [() => gEsfera(10, 7), 0], cil: [() => gCil(22), 0], palo: [() => gCil(8), 0], cabeza: [() => gCabeza(0.42, 36, 2.5), 0], domo: [() => gDomo(26, 8), 0], capsula: [() => gCapsula(12), 1], toro: [() => gToro(28, 10), 1], prisma: [gPrisma, 0], cuna: [gCuna, 0],
    estrella: [() => gPlaca(estrella), 0], corazon: [() => gPlaca(corazon), 0], rayo: [() => gPlaca([[0.15, 1], [-0.62, -0.12], [-0.08, -0.12], [-0.3, -1], [0.62, 0.22], [0.06, 0.22], [0.42, 1]]), 0], flecha: [() => gPlaca([[0, 1], [1, 0.05], [0.42, 0.05], [0.42, -1], [-0.42, -1], [-0.42, 0.05], [-1, 0.05]]), 0],
  };

  // ── Obra: donde se apilan las piezas. y es la base en bloque, cil, prisma y cuna; el centro en esf, toro y pieza ──
  const PAT = { liso: 0, cesped: 1, tablas: 2, ladrillo: 3, cemento: 4, losetas: 5, agua: 6, tejas: 7, tingladillo: 8, balon: 9, rayas: 10, damero: 11, vidrio: 12, parquet: 13, tela: 14, tierra: 15, laja: 16, tejido: 17 }, NF = 28;
  class Monton {
    constructor(n = 16) { this.a = new Float32Array(n * NF); this.n = 0; }
    sitio() { if ((this.n + 1) * NF > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } return this.n++ * NF; }
  }
  class Obra {
    constructor(motor, fija = false) { this.motor = motor; this.fija = fija; this.L = {}; this.V = []; this.m = I(); this.pila = []; this.claves = []; }
    limpia() { for (const k in this.L) this.L[k].n = 0; this.V.length = 0; this.m = I(); this.pila.length = 0; return this; }
    entra(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.pila.push(this.m); let m = mul(this.m, T(x, y, z)); if (ry) m = mul(m, RY(ry)); if (s !== 1) m = mul(m, ESC(s)); this.m = m; return this; }
    gira(rx = 0, ry = 0, rz = 0) { if (ry) this.m = mul(this.m, RY(ry)); if (rx) this.m = mul(this.m, RX(rx)); if (rz) this.m = mul(this.m, RZ(rz)); return this; }
    sale() { this.m = this.pila.pop() || I(); return this; }
    con(x, y, z, ry, fn, s = 1) { this.entra(x, y, z, ry, s); fn(this); return this.sale(); }
    // o: r redondeo, k punta (1 recto, 0 cono), pat patrón, esc tamaño del patrón, emi luz propia, bri brillo, alfa, capa dibujo, modo dónde va el dibujo, zoom, rx ry rz
    pieza(malla, x, y, z, w, h, d, c, o = {}) {
      if (this.mat) { const M = this.mat; c = M.tono(color(c)); if (Array.isArray(o.capa)) { const [k, f] = o.capa; o = { ...o, bri: M.o.bri, capa: [k + '|' + M.n, (g, L) => { f(g, L); tine(g, L, M.tono); }] }; } else o = o.capa ? { ...o, bri: M.o.bri } : { ...o, ...M.o }; }
      let m = mul(this.m, T(x, y, z)); if (o.ry) m = mul(m, RY(o.ry)); if (o.rz) m = mul(m, RZ(o.rz)); if (o.rx) m = mul(m, RX(o.rx));
      const al = o.alfa == null ? 1 : o.alfa, q = color(c); let M = this.L[malla], i; if (al < 1 || o.pat === 'agua') { M = new Monton(1); i = M.sitio(); this.V.push({ malla, a: M.a, p: [m[3], m[7], m[11]], r: max(w, h, d) / 2 }); } else { if (!M) M = this.L[malla] = new Monton(this.fija ? 64 : 16); i = M.sitio(); }
      const a = M.a; for (let k = 0; k < 12; k++) a[i + k] = m[k]; i += 12; let capa = -1; if (o.capa) { capa = typeof o.capa === 'number' ? o.capa : this.motor.capa(o.capa[0], o.capa[1], this.fija); if (this.fija && typeof o.capa !== 'number') this.claves.push(o.capa[0]); }
      a[i] = w / 2; a[i + 1] = h / 2; a[i + 2] = d / 2; a[i + 3] = o.r == null ? 0 : min(o.r, w / 2, malla === 'toro' ? 9 : h / 2, malla === 'toro' ? 9 : d / 2); a[i + 4] = q[0]; a[i + 5] = q[1]; a[i + 6] = q[2]; a[i + 7] = al; a[i + 8] = PAT[o.pat] || 0; a[i + 9] = o.esc || 1; a[i + 10] = o.emi || 0; a[i + 11] = o.bri == null ? 0.12 : o.bri; a[i + 12] = capa; a[i + 13] = o.modo || 1; a[i + 14] = o.k == null ? 1 : o.k; a[i + 15] = o.zoom || 1; return this;
    }
    bloque(x, y, z, w, h, d, c, o = {}) { return this.pieza(o.r ? 'caja' : 'cubo', x, y + h / 2, z, w, h, d, c, o); }
    cil(x, y, z, r, h, c, o = {}) { return this.pieza(r < 0.09 && !o.capa ? 'palo' : 'cil', x, y + h / 2, z, r * 2, h, r * 2, c, o); }
    cono(x, y, z, r, h, c, o = {}) { return this.cil(x, y, z, r, h, c, { k: 0.02, ...o }); }
    esf(x, y, z, rx, ry, rz, c, o = {}) { return this.pieza(o.poco ? 'bola' : 'esfera', x, y, z, rx * 2, (ry == null ? rx : ry) * 2, (rz == null ? rx : rz) * 2, c, o); }
    domo(x, y, z, rx, h, rz, c, o = {}) { return this.pieza('domo', x, y + h / 2, z, rx * 2, h, rz * 2, c, o); }
    toro(x, y, z, R, r, c, o = {}) { return this.pieza('toro', x, y, z, (R + r) * 2, (R + r) * 2, (R + r) * 2, c, { ...o, r }); }
    prisma(x, y, z, w, h, d, c, o = {}) { return this.pieza('prisma', x, y + h / 2, z, w, h, d, c, o); }
    cuna(x, y, z, w, h, d, c, o = {}) { return this.pieza('cuna', x, y + h / 2, z, w, h, d, c, o); }
    vara(a, b, r, c, o = {}) { const d = v3.resta(b, a), l = hypot(...d), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; this.pila.push(this.m); this.m = mul(mul(mul(this.m, T(...m)), RY(Math.atan2(d[0], d[2]))), RX(Math.acos(clamp(d[1] / (l || 1), -1, 1)))); this.pieza('palo', 0, 0, 0, r * 2, l, r * 2, c, o); return this.sale(); }
  }

  // ── Sombreadores ──
  const CAB = '#version 300 es\nprecision highp float;precision highp int;\n', VERT = `${CAB}
layout(location=0) in vec3 a_p;layout(location=1) in vec3 a_n;layout(location=2) in vec4 i_0;layout(location=3) in vec4 i_1;layout(location=4) in vec4 i_2;layout(location=5) in vec4 i_s;layout(location=6) in vec4 i_c;layout(location=7) in vec4 i_m;layout(location=8) in vec4 i_d;
uniform mat4 u_vp;uniform float u_caja;
out vec3 v_w,v_n,v_ln,v_l,v_q;flat out vec4 f_c,f_m,f_d;flat out float f_s;
void main(){vec3 h=i_s.xyz;float r=i_s.w,k=i_d.z;vec3 p=u_caja>.5?a_p*(h-r)+a_n*r:a_p*h;vec3 n=u_caja>.5?a_n:normalize(a_n/max(h,vec3(1e-4)));v_q=p/max(h,vec3(1e-4));v_l=p;v_ln=n;
 if(k!=1.){float f=mix(1.,k,clamp((p.y/h.y+1.)*.5,0.,1.)),g=(k-1.)/(2.*h.y);n=normalize(vec3(n.x,n.y*f-g*(p.x*n.x+p.z*n.z),n.z));p.xz*=f;}
 v_w=vec3(dot(i_0.xyz,p)+i_0.w,dot(i_1.xyz,p)+i_1.w,dot(i_2.xyz,p)+i_2.w);v_n=normalize(vec3(dot(i_0.xyz,n),dot(i_1.xyz,n),dot(i_2.xyz,n)));f_c=i_c;f_m=i_m;f_d=i_d;f_s=float(gl_InstanceID);gl_Position=u_vp*vec4(v_w,1.);}`;
  const RUIDO = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*7.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const FRAG = `${CAB}precision highp sampler2DArray;precision highp sampler2DShadow;
in vec3 v_w,v_n,v_ln,v_l,v_q;flat in vec4 f_c,f_m,f_d;flat in float f_s;
uniform vec3 u_ojo,u_sdir,u_scol,u_cie,u_sue,u_nie,u_alto,u_fc,u_fd;uniform vec4 u_fp;uniform float u_den,u_t,u_off;uniform mat4 u_ms,u_mf;uniform sampler2DShadow u_ss,u_sf;uniform sampler2DArray u_cap;uniform int u_nl;uniform vec4 u_lp[12];uniform vec3 u_lc[12];out vec4 o;
${RUIDO}
float som(sampler2DShadow s,vec4 p,float e){vec3 q=p.xyz/p.w*.5+.5;if(p.w<=0.||q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.)return 1.;q.z-=e;vec2 d=.75/vec2(textureSize(s,0));float v=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=textureLod(s,vec3(q.xy+vec2(i,j)*d,q.z),0.);return v/9.;}
float lin(float x,float a){float w=max(fwidth(x),1e-4);float d=abs(fract(x-.5)-.5);return 1.-smoothstep(a-w,a+w,d);}
void main(){
 vec3 n=normalize(v_n),ln=normalize(v_ln),V=normalize(u_ojo-v_w),c=f_c.rgb;float al=f_c.a,bri=f_m.w,emi=f_m.z,e=f_m.y,pw=48.;int pat=int(f_m.x+.5);vec3 an=abs(ln);vec2 uv=an.y>.6?v_l.xz:an.x>an.z?v_l.zy:v_l.xy;float dis=length(u_ojo-v_w),lej=1.-smoothstep(14.,70.,dis);
 if(pat==1){vec2 w=v_w.xz;float a=vn(w*2.1),b=vn(w*9.),d=vn(w*27.);c*=mix(1.,.66+.36*a+.34*b*lej+.3*(d-.3)*lej,.9);c+=vec3(.02,.03,0.)*step(.83,d)*lej;}
 else if(pat==2){float k=floor(uv.x/e),g=vn(vec2(uv.x*38.,uv.y*1.6+k*7.));c*=(.8+.34*h1(vec2(k,f_s)))*(.86+.28*g)*(1.-.6*lin(uv.x/e,.035));}
 else if(pat==3){vec2 b=uv/vec2(e,e*.42);b.x+=.5*floor(mod(floor(b.y),2.));vec2 k=floor(b);float m=max(lin(b.x,.045),lin(b.y,.1));c=mix(c*(.78+.42*h1(k)),c*1.25+.06,m*.75);}
 else if(pat==4){c*=.88+.12*vn(uv*1.1)+.1*vn(uv*5.)+.06*vn(uv*23.)*lej;}
 else if(pat==5){vec2 b=uv/e;c*=(.93+.1*h1(floor(b)))*(1.-.22*max(lin(b.x,.03),lin(b.y,.03)));}
 else if(pat==6){vec2 w=v_w.xz;float a=vn(w*2.4+u_t*.7),b=vn(w*2.4+vec2(5.2,1.3)-u_t*.6),d=vn(w*6.+u_t);n=normalize(vec3((a-.5)*.16+(d-.5)*.05,1.,(b-.5)*.16));c*=.86+.3*a*b;pw=150.;bri=2.4;}
 else if(pat==7){vec2 b=uv/vec2(e,e*.7);b.x+=.5*floor(mod(floor(b.y),2.));c*=(.8+.3*h1(floor(b)))*(1.-.4*max(lin(b.y,.07),lin(b.x,.03)));}
 else if(pat==8){float y=fract(uv.y/e);if(an.y<.6)c*=(.9+.12*h1(vec2(floor(uv.y/e),3.)))*mix(1.,.72,smoothstep(.86,.98,y)*lej);}
 else if(pat==9){vec3 q=normalize(v_q);float w=.035;float a=min(min(abs(q.x),abs(q.y)),abs(length(vec2(q.x-sign(q.x)*1.25,q.z))-.8));c*=mix(.1,.94+.1*vn(q.xy*40.),smoothstep(w,w+fwidth(a)*1.5+.004,a));}
 else if(pat==10){float y=(v_q.y*.5+.5)*e;c=mix(c,vec3(.86,.84,.8),smoothstep(.62,.62+fwidth(y)+.001,fract(y))*step(.0,y)*(1.-smoothstep(.96,1.,fract(y))*0.));}
 else if(pat==11){vec2 b=floor(uv/e);c*=mod(b.x+b.y,2.)<.5?1.:.62;}
 else if(pat==12){float f=pow(1.-abs(dot(n,V)),2.2);al=mix(al,.82,f);c=mix(c,vec3(1.),f*.3);bri=2.;pw=90.;}
 else if(pat==13){float k=floor(uv.x/e),y=uv.y/(e*7.)+h1(vec2(k,2.))*5.;c*=(.8+.34*h1(vec2(k,floor(y))))*(.88+.22*vn(vec2(uv.x*42.,uv.y*3.)))*(1.-.5*max(lin(uv.x/e,.03)*lej,lin(y,.006)*lej));}
 else if(pat==14){c*=.9+.2*vn(uv*60.)*lej;}
 else if(pat==15){c*=.75+.3*vn(uv*1.7)+.25*vn(uv*8.)*lej;}
 else if(pat==16){vec2 b=uv/e,i=floor(b),f=fract(b),id=i;float a=9.,d2=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y),r=g+.12+.76*vec2(h1(i+g),h1(i+g+17.3))-f;float d=dot(r,r);if(d<a){d2=a;a=d;id=i+g;}else if(d<d2)d2=d;}float q=sqrt(d2)-sqrt(a);c=mix(c*.5,c*(.84+.3*h1(id+3.1))*(.94+.1*vn(uv*9.)),smoothstep(.03,.1+fwidth(q),q));}
 else if(pat==17){vec2 b=uv/vec2(.034,.03);float k=floor(b.x),s=abs(fract(b.x)-.5),y=fract(b.y+s*1.1+k*.0);c*=mix(1.,.8+.3*smoothstep(.0,.35,.5-s)*(.72+.28*smoothstep(.0,.3,y)),lej*smoothstep(12.,4.,dis));}
 if(f_d.x>-.5){int mo=int(f_d.y+.5);vec2 q=mo==5?vec2(v_q.x,-v_q.z):mo==6?vec2(v_q.z*sign(ln.x),v_q.y):v_q.xy;float mk=mo==1?step(.25,ln.z):mo==2?step(.25,abs(ln.z)):mo==4?step(.25,-ln.z):mo==5?step(.5,ln.y):mo==6?step(.5,abs(ln.x)):mo==7?1.:step(.25,ln.z);if(mo!=1&&mo<5&&ln.z<0.)q.x=-q.x;if(mo==7)q=vec2(atan(v_q.x,v_q.z)/3.14159,v_q.y);q/=f_d.w;vec4 t=texture(u_cap,vec3(q*vec2(.5,-.5)+.5,f_d.x));mk*=step(abs(q.x),1.)*step(abs(q.y),1.);t*=mk;if(t.a>.003)c=mix(c,pow(t.rgb/t.a,vec3(2.2)),t.a);}
 if(!gl_FrontFacing)n=-n;
 vec3 am=mix(u_sue,u_cie,n.y*.5+.5),L=am,E=vec3(0.);float nl=max(dot(n,u_sdir),0.),s=nl>0.?som(u_ss,u_ms*vec4(v_w+n*u_off,1.),.0006):0.;L+=u_scol*nl*s;E+=u_scol*s*pow(max(dot(n,normalize(u_sdir+V)),0.),pw)*bri;
 if(u_fp.w>0.){vec3 d=u_fp.xyz-v_w;float r=length(d);d/=r;float k=max(dot(n,d),0.),co=smoothstep(.52,.8,dot(-d,u_fd)),q=co>0.&&k>0.?som(u_sf,u_mf*vec4(v_w+n*.02,1.),.0012):0.,at=u_fp.w/(1.+r*r*.018);vec3 z=u_fc*co*q*at;L+=z*(k*.85+.15);E+=z*pow(max(dot(n,normalize(d+V)),0.),pw)*bri;}
 for(int i=0;i<u_nl;i++){vec3 d=u_lp[i].xyz-v_w;float r=length(d),R=u_lp[i].w;if(r>R)continue;d/=r;float a=1.-r*r/(R*R);a=a*a/(1.+r*r*.35);L+=u_lc[i]*a*(max(dot(n,d),0.)*.8+.2);E+=u_lc[i]*a*pow(max(dot(n,normalize(d+V)),0.),pw)*bri*1.6;}
 vec3 x=c*L+E*(pat==6||pat==12?vec3(1.):mix(vec3(1.),c,.3));if(pat==6){float f=.06+.6*pow(1.-max(dot(n,V),0.),4.);x=mix(x,u_nie*.9,f);}
 x=mix(x,c*max(emi,1.),clamp(emi,0.,1.));float nb=1.-exp(-dis*dis*u_den*u_den);x=mix(x,u_nie,nb*(1.-.6*clamp(emi,0.,1.)));o=vec4(x*al,al);}`;
  const PANT = `${CAB}out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,1.,1.);}`;
  const CIELO = `${CAB}in vec2 v;uniform vec3 u_f,u_x,u_y,u_c0,u_c1,u_c2,u_ld,u_lc;uniform float u_lr,u_est,u_t;out vec4 o;${RUIDO}
void main(){vec2 p=v*2.-1.;vec3 d=normalize(u_f+u_x*p.x+u_y*p.y);float h=d.y;vec3 c=h<.0?u_c0:mix(mix(u_c0,u_c1,smoothstep(0.,.3,h)),u_c2,smoothstep(.22,.85,h));
 if(u_est>0.&&h>.02){vec2 q=vec2(atan(d.x,d.z)*38.,asin(clamp(h,-1.,1.))*38.);vec2 k=floor(q);float r=h1(k);if(r>.72){vec2 m=fract(q)-vec2(.2+.6*h1(k+7.1),.2+.6*h1(k+3.7));m.x*=sqrt(1.-h*h);float z=.02+.03*h1(k+1.9);c+=vec3(.75,.82,1.)*u_est*(.35+.65*h1(k+9.))*smoothstep(z+.02,z*.4,length(m))*smoothstep(.02,.16,h);}}
 if(u_lr>0.){float a=acos(clamp(dot(d,u_ld),-1.,1.)),w=fwidth(a);c=mix(c,u_lc,1.-smoothstep(u_lr-w,u_lr+w,a));c+=u_lc*.05*exp(-a*9.);}o=vec4(c,1.);}`;
  const AOC = `${CAB}in vec2 v;uniform sampler2D u_d;uniform vec4 u_p;uniform vec2 u_px;uniform float u_r;out vec4 o;
vec3 P(vec2 t){float z=texture(u_d,t).r*2.-1.;float w=u_p.w/(z-u_p.z);return vec3((t*2.-1.)*u_p.xy*w,-w);}
void main(){float z0=texture(u_d,v).r;if(z0>.99999){o=vec4(1.);return;}vec3 p=P(v),a=P(v+vec2(u_px.x,0.))-p,b=p-P(v-vec2(u_px.x,0.)),c=P(v+vec2(0.,u_px.y))-p,d=p-P(v-vec2(0.,u_px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float R=u_r*(1.+min(-p.z*.03,2.)),s=R/(-p.z)/u_p.y*.5,k=0.,g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832;float asp=u_px.x/u_px.y;s=min(s,.16);
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,t=g+float(i)*2.4;vec2 q=v+vec2(cos(t)*asp,sin(t))*f*s;vec3 w=P(q)-p;float l=dot(w,w);k+=max(0.,dot(w,n)-.012*-p.z*.12-.006)/(l+.0012)*smoothstep(R*R*1.6,0.,l)*R;}o=vec4(clamp(1.-k*.135,0.,1.));}`;
  const BOR = `${CAB}in vec2 v;uniform sampler2D u_a;uniform vec2 u_px;out vec4 o;void main(){float s=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++)s+=texture(u_a,v+(vec2(i,j)+.5)*u_px).r;o=vec4(s/16.);}`;
  const BRI = `${CAB}in vec2 v;uniform sampler2D u_a;uniform vec2 u_px;uniform float u_u;out vec4 o;void main(){vec3 s=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)s+=min(texture(u_a,v+vec2(i,j)*u_px).rgb,vec3(8.));s*=.25;float l=max(s.r,max(s.g,s.b));o=vec4(s*(u_u>0.?clamp((l-u_u)/.6,0.,1.):1.),1.);}`;
  const DES = `${CAB}in vec2 v;uniform sampler2D u_a;uniform vec2 u_px;out vec4 o;void main(){vec3 s=texture(u_a,v).rgb*.196;float w[4]=float[4](.175,.121,.065,.027);for(int i=1;i<5;i++)s+=(texture(u_a,v+u_px*float(i)*1.4).rgb+texture(u_a,v-u_px*float(i)*1.4).rgb)*w[i-1];o=vec4(s,1.);}`;
  const FIN = `${CAB}in vec2 v;uniform vec4 u_fi;uniform float u_t;uniform sampler2D u_a,u_o,u_b1,u_b2;uniform float u_exp,u_sat,u_bl;uniform vec3 u_tin;uniform vec4 u_vel;out vec4 o;${RUIDO}
void main(){vec3 c=texture(u_a,v).rgb;float l=max(c.r,max(c.g,c.b));c*=mix(texture(u_o,v).r,1.,smoothstep(.9,1.6,l));c+=(texture(u_b1,v).rgb*.55+texture(u_b2,v).rgb*.5)*u_bl;c*=u_exp;c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));c*=u_tin;float g=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(g),c,u_sat),0.);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));if(u_fi.x+u_fi.y+u_fi.z+u_fi.w>0.){float y=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(y),u_fi.y);c=mix(c,pow(vec3(y),vec3(.92,1.02,1.22))*vec3(1.02,.93,.76),u_fi.x);c*=1.-u_fi.z*smoothstep(.3,.78,length(v-.5));vec2 z=floor(v*vec2(540.,960.));c+=(h1(z+vec2(floor(u_t*15.)*3.7,11.))-.5)*u_fi.w;}c=mix(c,u_vel.rgb,u_vel.a);
 float d=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;o=vec4(c+d/255.,1.);}`;

  // ── El que dibuja ──
  // tiñe una capa ya pintada (cara, corbata…) con el material de una estatua: cada píxel según lo claro que era
  function tine(g, L, f) { const d = g.getImageData(0, 0, L, L), p = d.data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, srgb = (v) => { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const q = f([lin(p[i]), lin(p[i + 1]), lin(p[i + 2])]); p[i] = srgb(q[0]); p[i + 1] = srgb(q[1]); p[i + 2] = srgb(q[2]); } g.putImageData(d, 0, 0); }
  const LADO = 512, CAPAS = 72, NIV = 10, SOM = 2048, ATR = [[2, 4, 0], [3, 4, 4], [4, 4, 8], [5, 4, 12], [6, 4, 16], [7, 4, 20], [8, 4, 24]];
  class Pintor {
    constructor() {
      const cv = this.cv = document.createElement('canvas'), g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!g) throw new Error('este navegador no tiene WebGL2. Abre la página en Chrome o Edge actualizados.');
      this.hdr = !!g.getExtension('EXT_color_buffer_float'); g.getExtension('OES_texture_float_linear'); const an = g.getExtension('EXT_texture_filter_anisotropic'), fmt = this.hdr ? g.RGBA16F : g.RGBA8; this.fmt = fmt; this.muestras = min(4, g.getInternalformatParameter(g.RENDERBUFFER, fmt, g.SAMPLES)[0] || 0, g.getParameter(g.MAX_SAMPLES));
      const prog = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('el gráfico no aceptó el dibujo: ' + g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error('el gráfico no aceptó el dibujo: ' + g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = g.getUniformLocation(p, a); } return { p, u }; };
      this.P = { cosa: prog(VERT, FRAG), som: prog(VERT, `${CAB}void main(){}`), cielo: prog(PANT, CIELO), ao: prog(PANT, AOC), bor: prog(PANT, BOR), bri: prog(PANT, BRI), des: prog(PANT, DES), fin: prog(PANT, FIN) };
      this.mallas = {}; for (const k in MALLAS) { const m = MALLAS[k][0](), bp = g.createBuffer(), bn = g.createBuffer(), bi = g.createBuffer(); g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, bp); g.bufferData(g.ARRAY_BUFFER, m.p, g.STATIC_DRAW); g.bindBuffer(g.ARRAY_BUFFER, bn); g.bufferData(g.ARRAY_BUFFER, m.n, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, bi); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.i, g.STATIC_DRAW); this.mallas[k] = { bp, bn, bi, n: m.i.length, caja: MALLAS[k][1] }; }
      this.vacio = g.createVertexArray(); this.vivas = {}; this.fijas = new Map(); this.vid = null;
      const tx = this.atlas = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, tx); g.texStorage3D(g.TEXTURE_2D_ARRAY, NIV, g.RGBA8, LADO, LADO, CAPAS); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (an) g.texParameterf(g.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, min(8, g.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      this.capas = new Map(); this.libres = Array.from({ length: CAPAS }, (_, i) => CAPAS - 1 - i); this.tic = 0; this.lz = document.createElement('canvas'); this.lz.width = this.lz.height = LADO; this.lzc = this.lz.getContext('2d', { willReadFrequently: false }); this.mini = document.createElement('canvas');
      const som = () => { const t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, SOM, SOM); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return { t, f }; };
      this.som = [som(), som()]; this.tam = new Map();
    }
    // dibujo de 512 × 512 (cara, camiseta, letrero…). Las del mundo fijo no se pueden desalojar
    capa(clave, pinta, fija = false) {
      const g = this.g; let c = this.capas.get(clave); if (c) { c.uso = ++this.tic; if (fija) c.fijas++; return c.i; }
      let i = this.libres.pop(); if (i == null) { let v = null, kv; for (const [k, x] of this.capas) if (!x.fijas && (!v || x.uso < v.uso)) { v = x; kv = k; } if (!v) return -1; this.capas.delete(kv); i = v.i; }
      const x = this.lzc; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, LADO, LADO); x.save(); pinta(x, LADO); x.restore();
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.atlas); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); let f = this.lz, l = LADO; for (let n = 0; n < NIV; n++) { g.texSubImage3D(g.TEXTURE_2D_ARRAY, n, 0, 0, i, l, l, 1, g.RGBA, g.UNSIGNED_BYTE, f); l >>= 1; if (!l) break; const m = document.createElement('canvas'); m.width = m.height = l; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(f, 0, 0, l, l); f = m; } g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      this.capas.set(clave, { i, uso: ++this.tic, fijas: fija ? 1 : 0 }); return i;
    }
    suelta(claves) { for (const k of claves) { const c = this.capas.get(k); if (c) c.fijas = max(0, c.fijas - 1); } }
    vao(malla, b) { const g = this.g, m = this.mallas[malla], v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, m.bp); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, m.bn); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.bi); g.bindBuffer(g.ARRAY_BUFFER, b); for (const [l, n, o] of ATR) { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, NF * 4, o * 4); g.vertexAttribDivisor(l, 1); } g.bindVertexArray(null); return v; }
    sube(obra) { const g = this.g, L = []; for (const k in obra.L) { const M = obra.L[k]; if (!M.n) continue; const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, M.a.subarray(0, M.n * NF), g.STATIC_DRAW); L.push({ malla: k, b, v: this.vao(k, b), n: M.n }); } return { L, V: obra.V, claves: obra.claves }; }
    borra(f) { const g = this.g; for (const x of f.L) { g.deleteBuffer(x.b); g.deleteVertexArray(x.v); } this.suelta(f.claves); }
    vivo(obra) { const g = this.g, L = []; for (const k in obra.L) { const M = obra.L[k]; if (!M.n) continue; let q = this.vivas[k]; if (!q) { const b = g.createBuffer(); q = this.vivas[k] = { b, v: this.vao(k, b) }; } g.bindBuffer(g.ARRAY_BUFFER, q.b); g.bufferData(g.ARRAY_BUFFER, M.a.subarray(0, M.n * NF), g.STREAM_DRAW); L.push({ malla: k, v: q.v, n: M.n }); } return L; }
    lienzos(w, h) {
      const k = w + 'x' + h; let q = this.tam.get(k); if (q) { this.tam.delete(k); this.tam.set(k, q); return q; } const g = this.g; if (this.tam.size > 2) { const [k0, v] = this.tam.entries().next().value; this.tam.delete(k0); v.T.forEach((t) => g.deleteTexture(t)); v.F.forEach((f) => g.deleteFramebuffer(f)); v.R.forEach((r) => g.deleteRenderbuffer(r)); }
      q = { w, h, T: [], F: [], R: [] }; const tex = (f, a, b, filtro = g.LINEAR) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, f, a, b); for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, filtro); for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE); q.T.push(t); return t; }, fbo = (c, d) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); if (c) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, c, 0); if (d) g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, d, 0); q.F.push(f); return f; }, rb = (f) => { const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.muestras, f, w, h); q.R.push(r); return r; };
      q.msaa = g.createFramebuffer(); q.F.push(q.msaa); const rc = rb(this.fmt), rd = rb(g.DEPTH_COMPONENT24); g.bindFramebuffer(g.FRAMEBUFFER, q.msaa); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rc); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, rd);
      q.col = tex(this.fmt, w, h); q.pro = tex(g.DEPTH_COMPONENT24, w, h, g.NEAREST); q.res = fbo(q.col, q.pro); const m = (d) => [max(1, ceil(w / d)), max(1, ceil(h / d))]; q.m2 = m(2); q.ao1 = tex(g.RGBA8, ...q.m2); q.ao2 = tex(g.RGBA8, ...q.m2); q.fa1 = fbo(q.ao1); q.fa2 = fbo(q.ao2); q.m4 = m(4); q.m12 = m(12); for (const [n, t] of [['b', q.m4], ['c', q.m12]]) { q[n + 1] = tex(this.fmt, ...t); q[n + 2] = tex(this.fmt, ...t); q['f' + n + 1] = fbo(q[n + 1]); q['f' + n + 2] = fbo(q[n + 2]); } this.tam.set(k, q); return q;
    }
    tira(L, P) { const g = this.g; for (const x of L) { const m = this.mallas[x.malla]; g.uniform1f(P.u.u_caja, m.caja); g.bindVertexArray(x.v); g.drawElementsInstanced(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0, x.n); } }
    /** C: { ojo, mira, fov, rueda }, A: aire (colores, sol, foco, luces…), fija: lo que devolvió sube(), obra: lo que se mueve */
    pinta(w, h, C, A, fija, obra, t) {
      const g = this.g, q = this.lienzos(w, h), asp = w / h, U = (P, n, v) => { const l = P.u[n]; if (l == null) return; if (typeof v === 'number') g.uniform1f(l, v); else if (v.length === 3) g.uniform3fv(l, v); else if (v.length === 4) g.uniform4fv(l, v); else if (v.length === 2) g.uniform2fv(l, v); else g.uniformMatrix4fv(l, false, v); }, tx = (P, n, i, t, tipo = g.TEXTURE_2D) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(tipo, t); g.uniform1i(P.u[n], i); };
      const din = this.vivo(obra), cerca = C.cerca || 0.06, lejos = 260, f = v3.uno(v3.resta(C.mira, C.ojo)); let ar = [0, 1, 0]; if (abs(f[1]) > 0.999) ar = [0, 0, -1]; if (C.rueda) { const x = v3.uno(v3.cruz(f, ar)), y = v3.cruz(x, f), c = cos(C.rueda), s = sin(C.rueda); ar = [0, 1, 2].map((k) => y[k] * c + x[k] * s); }
      const V = m4.vista(C.ojo, C.mira, ar), L = m4.lente(C.fov, asp, cerca, lejos), VP = m4.por(L, V);
      g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.BLEND); g.enable(g.CULL_FACE); g.cullFace(g.BACK);
      // sombras del sol: una caja alrededor de lo que se ve, encajada a los puntos del mapa para que no tiemble
      const R = A.alcance, sd = v3.uno(A.sol), LV0 = m4.vista(sd, [0, 0, 0], abs(sd[1]) > 0.99 ? [0, 0, 1] : [0, 1, 0]), ce = A.centro, paso = 2 * R / SOM, px = LV0[0] * ce[0] + LV0[4] * ce[1] + LV0[8] * ce[2], py = LV0[1] * ce[0] + LV0[5] * ce[1] + LV0[9] * ce[2], dx = round(px / paso) * paso, dy = round(py / paso) * paso, dz = LV0[2] * ce[0] + LV0[6] * ce[1] + LV0[10] * ce[2], LV = new Float32Array(LV0); LV[12] = -dx; LV[13] = -dy; LV[14] = -dz; const MS = m4.por(m4.orto(R, -90, 90), LV), F = A.foco; let MF = new Float32Array(16);
      let P = this.P.som; g.useProgram(P.p); g.viewport(0, 0, SOM, SOM); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2);
      const haz = (i, m) => { g.bindFramebuffer(g.FRAMEBUFFER, this.som[i].f); g.clear(g.DEPTH_BUFFER_BIT); U(P, 'u_vp', m); this.tira(fija.L, P); this.tira(din, P); }; haz(0, MS); if (F) { MF = m4.por(m4.lente(1.9, 1, 0.4, 60), m4.vista(F.p, F.a, abs(v3.uno(v3.resta(F.a, F.p))[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0])); haz(1, MF); } g.disable(g.POLYGON_OFFSET_FILL);
      // escena
      g.bindFramebuffer(g.FRAMEBUFFER, q.msaa); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); P = this.P.cosa; g.useProgram(P.p); tx(P, 'u_cap', 0, this.atlas, g.TEXTURE_2D_ARRAY); tx(P, 'u_ss', 1, this.som[0].t); tx(P, 'u_sf', 2, this.som[1].t);
      U(P, 'u_vp', VP); U(P, 'u_ojo', C.ojo); U(P, 'u_sdir', sd); U(P, 'u_scol', A.solc); U(P, 'u_cie', A.amb); U(P, 'u_sue', A.ambs); U(P, 'u_nie', A.niebla); U(P, 'u_den', A.densidad); U(P, 'u_t', t); U(P, 'u_off', paso * 1.6); U(P, 'u_ms', MS); U(P, 'u_mf', MF); U(P, 'u_fp', F ? [...F.p, F.fuerza] : [0, 0, 0, 0]); U(P, 'u_fc', F ? F.c : [0, 0, 0]); U(P, 'u_fd', F ? v3.uno(v3.resta(F.a, F.p)) : [0, -1, 0]);
      const lu = A.luces.slice(0, 12), lp = new Float32Array(48), lc = new Float32Array(36); lu.forEach((x, i) => { lp.set([...x.p, x.r], i * 4); lc.set(x.c, i * 3); }); g.uniform1i(P.u.u_nl, lu.length); g.uniform4fv(P.u.u_lp, lp); g.uniform3fv(P.u.u_lc, lc); this.tira(fija.L, P); this.tira(din, P);
      // cielo, detrás de todo
      P = this.P.cielo; g.useProgram(P.p); g.bindVertexArray(this.vacio); g.depthMask(false); const tf = tan(C.fov / 2), X = [V[0], V[4], V[8]], Y = [V[1], V[5], V[9]]; U(P, 'u_f', f); U(P, 'u_x', X.map((v) => v * tf * asp)); U(P, 'u_y', Y.map((v) => v * tf)); U(P, 'u_c0', A.cielo[0]); U(P, 'u_c1', A.cielo[1]); U(P, 'u_c2', A.cielo[2]); U(P, 'u_ld', v3.uno(A.astro || A.sol)); U(P, 'u_lc', A.astroc); U(P, 'u_lr', A.astror); U(P, 'u_est', A.estrellas); U(P, 'u_t', t); g.drawArrays(g.TRIANGLES, 0, 3);
      // agua y vidrio, de atrás hacia delante
      const tr = [...fija.V, ...obra.V].map((v) => ({ v, d: hypot(v.p[0] - C.ojo[0], v.p[1] - C.ojo[1], v.p[2] - C.ojo[2]) - (v.a[20] === 6 ? -50 : 0) })).sort((a, b) => b.d - a.d); if (tr.length) { P = this.P.cosa; g.useProgram(P.p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); if (!this.vid) { const b = g.createBuffer(); this.vid = { b, v: {} }; for (const k in this.mallas) this.vid.v[k] = this.vao(k, b); } const a = new Float32Array(tr.length * NF); tr.forEach((x, i) => a.set(x.v.a.subarray(0, NF), i * NF)); g.bindBuffer(g.ARRAY_BUFFER, this.vid.b); for (let i = 0; i < tr.length; i++) { g.bindBuffer(g.ARRAY_BUFFER, this.vid.b); g.bufferData(g.ARRAY_BUFFER, a.subarray(i * NF, (i + 1) * NF), g.STREAM_DRAW); this.tira([{ malla: tr[i].v.malla, v: this.vid.v[tr[i].v.malla], n: 1 }], P); } g.disable(g.BLEND); }
      g.depthMask(true); g.bindFramebuffer(g.READ_FRAMEBUFFER, q.msaa); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, q.res); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.DEPTH_BUFFER_BIT, g.NEAREST);
      // oclusión, brillo y acabado
      g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.bindVertexArray(this.vacio); const pasa = (p, fb, [a, b], fn) => { g.useProgram(p.p); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, a, b); fn(p); g.drawArrays(g.TRIANGLES, 0, 3); };
      pasa(this.P.ao, q.fa1, q.m2, (p) => { tx(p, 'u_d', 0, q.pro); U(p, 'u_p', [1 / L[0], 1 / L[5], -L[10], L[14]]); U(p, 'u_px', [1 / q.m2[0], 1 / q.m2[1]]); U(p, 'u_r', A.oclusion || 0.34); }); pasa(this.P.bor, q.fa2, q.m2, (p) => { tx(p, 'u_a', 0, q.ao1); U(p, 'u_px', [1 / q.m2[0], 1 / q.m2[1]]); });
      const des = (a, n, t, u) => { pasa(this.P.bri, q['f' + n + 1], t, (p) => { tx(p, 'u_a', 0, a); U(p, 'u_px', [0.5 / t[0], 0.5 / t[1]]); U(p, 'u_u', u); }); for (let i = 0; i < 2; i++) { pasa(this.P.des, q['f' + n + 2], t, (p) => { tx(p, 'u_a', 0, q[n + 1]); U(p, 'u_px', [1 / t[0], 0]); }); pasa(this.P.des, q['f' + n + 1], t, (p) => { tx(p, 'u_a', 0, q[n + 2]); U(p, 'u_px', [0, 1 / t[1]]); }); } }; des(q.col, 'b', q.m4, 1.5); des(q.b1, 'c', q.m12, 0);
      if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } pasa(this.P.fin, null, [w, h], (p) => { tx(p, 'u_a', 0, q.col); tx(p, 'u_o', 1, q.ao2); tx(p, 'u_b1', 2, q.b1); tx(p, 'u_b2', 3, q.c1); U(p, 'u_exp', A.exposicion); U(p, 'u_sat', A.saturacion); U(p, 'u_bl', A.brillo); U(p, 'u_tin', A.tinte); U(p, 'u_fi', A.filtro || [0, 0, 0, 0]); U(p, 'u_t', t); U(p, 'u_vel', A.velo || [0, 0, 0, 0]); }); g.bindVertexArray(null); return VP;
    }
  }

  window.BloquesGL = { Pintor, Obra, I, mul, T, ESC, RX, RY, RZ, punto, v3, m4, color, tono, clamp, lerp, PAT, MALLAS: Object.keys(MALLAS), NF };
})();
