// Piezas de la maqueta: todo se construye con hojas de papel y cajas. Sin dependencias.
// Mundo: x hacia abajo-derecha, y hacia abajo-izquierda, z arriba. 1 unidad ≈ el alto de una persona.
(function () {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const azar = (s) => { let a = (s * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
  const hex = (c) => '#' + c.map((x) => Math.round(clamp(x) * 255).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((x, i) => lerp(x, B[i], t))); };
  const oscuro = (c, k = 0.25) => mezcla(c, '#1a1c24', k), claro = (c, k = 0.3) => mezcla(c, '#ffffff', k);

  const MAT = { papel: 0, nieve: 1, asfalto: 2, ventana: 3, texto: 4, agua: 5, luz: 6, pasto: 7 };
  const CAMPOS = 14;   // pos3 normal3 color3 uv2 material ancho alto

  // ── Atlas de letreros (textos pintados sobre papel) ──
  class Atlas {
    constructor() { this.n = 2048; this.c = document.createElement('canvas'); this.c.width = this.c.height = this.n; this.g = this.c.getContext('2d'); this.x = this.y = this.fila = 0; this.m = new Map(); this.lleno = false; this.version = 0; }
    pide(txt, prop, fondo, color, forma) {
      const k = [txt, prop.toFixed(2), fondo, color, forma].join('|'); if (this.m.has(k)) return this.m.get(k);
      const h = forma === 'reloj' ? 160 : 112, w = Math.min(1000, Math.round(h * prop)), g = this.g;
      if (this.x + w + 4 > this.n) { this.x = 0; this.y += this.fila + 4; this.fila = 0; }
      if (this.y + h > this.n) { this.lleno = true; return [0, 0, 0.001, 0.001]; }
      const { x, y } = this; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = fondo; g.fillRect(x, y, w, h); g.fillStyle = g.strokeStyle = color;
      if (forma === 'reloj') {
        const [hh, mm] = txt.split(':').map(Number), c = [x + w / 2, y + h / 2], mano = (a, l, gr) => { g.lineWidth = gr; g.lineCap = 'round'; g.beginPath(); g.moveTo(...c); g.lineTo(c[0] + Math.sin(a) * l, c[1] - Math.cos(a) * l); g.stroke(); };
        g.lineWidth = 9; g.beginPath(); g.arc(...c, h * 0.44, 0, 7); g.stroke();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(c[0] + Math.sin(a) * h * 0.34, c[1] - Math.cos(a) * h * 0.34, i % 3 ? 3 : 6, 0, 7); g.fill(); }
        mano((hh % 12 + (mm || 0) / 60) * Math.PI / 6, h * 0.2, 10); mano((mm || 0) * Math.PI / 30, h * 0.3, 6);
      } else {
        g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * 0.72; const f = () => { g.font = `700 ${s}px Poppins, system-ui, sans-serif`; };
        f(); const a = g.measureText(txt).width; if (a > w * 0.9) { s *= w * 0.9 / a; f(); } g.fillText(txt, x + w / 2, y + h * 0.54);
      }
      g.restore(); const r = [(x + 1) / this.n, (y + 1) / this.n, (x + w - 1) / this.n, (y + h - 1) / this.n]; this.x += w + 4; this.fila = Math.max(this.fila, h); this.m.set(k, r); this.version++; return r;
    }
  }

  function triangula(p) {   // recorte de orejas; p en sentido antihorario
    const I = p.map((_, i) => i), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let seguro = 4000;
    while (I.length > 3 && seguro--) {
      let hecho = false;
      for (let i = 0; i < I.length; i++) {
        const ia = I[(i + I.length - 1) % I.length], ib = I[i], ic = I[(i + 1) % I.length], a = p[ia], b = p[ib], c = p[ic];
        if (cr(a, b, c) <= 1e-9) continue;
        if (I.some((k) => k !== ia && k !== ib && k !== ic && cr(a, b, p[k]) >= 0 && cr(b, c, p[k]) >= 0 && cr(c, a, p[k]) >= 0)) continue;
        out.push([ia, ib, ic]); I.splice(i, 1); hecho = true; break;
      }
      if (!hecho) break;
    }
    if (I.length >= 3) for (let i = 1; i + 1 < I.length; i++) out.push([I[0], I[i], I[i + 1]]);
    return out;
  }
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

  class Malla {
    constructor(atlas) { this.v = []; this.atlas = atlas; this.luces = []; this.alto = 0; }
    vert(p, n, c, u, v, mat, w, h) { if (p[2] > this.alto) this.alto = p[2]; this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u, v, mat, w, h); }
    tri(a, b, c, n, col, mat = 0) { const k = rgb(col); for (const p of [a, b, c]) this.vert(p, n, k, 0, 0, mat, 0, 0); }
    // rectángulo p0 (izq-abajo) p1 (der-abajo) p2 (der-arriba) p3 (izq-arriba)
    cara(p, n, col, mat = 0, w = 0, h = 0, uv = null) {
      const k = rgb(col), U = uv ? [[uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]] : [[0, 0], [w, 0], [w, h], [0, h]];
      for (const i of [0, 1, 2, 0, 2, 3]) this.vert(p[i], n, k, U[i][0], U[i][1], mat, w, h);
    }
    caja(x, y, z, w, d, h, col, o = {}) {
      if (w <= 0 || d <= 0 || h <= 0) return this;
      const X = x + w, Y = y + d, Z = z + h, m = o.mat || 0, l = o.lado || col;
      this.cara([[x, Y, Z], [X, Y, Z], [X, y, Z], [x, y, Z]], [0, 0, 1], o.techo || col, o.matTecho == null ? m : o.matTecho, w, d);
      this.cara([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], [0, 1, 0], l, m, w, h); this.cara([[X, Y, z], [X, y, z], [X, y, Z], [X, Y, Z]], [1, 0, 0], l, m, d, h);
      this.cara([[X, y, z], [x, y, z], [x, y, Z], [X, y, Z]], [0, -1, 0], l, m, w, h); this.cara([[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], [-1, 0, 0], l, m, d, h);
      return this;
    }
    // polígono 2D con grosor: f(a, b, k) lo coloca (k = 0 atrás, 1 adelante), dir(a, b) orienta los cantos
    extruir(pts, f, dir, n, col, o = {}) {
      const p = area(pts) < 0 ? [...pts].reverse() : pts, lado = o.lado || col, m = o.mat || 0;
      for (const t of triangula(p)) { this.tri(...t.map((i) => f(p[i][0], p[i][1], 1)), n, col, m); if (o.atras) this.tri(...t.map((i) => f(p[i][0], p[i][1], 0)), n.map((x) => -x), o.atras === true ? col : o.atras, m); }
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nn = dir((b[1] - a[1]) / l, -(b[0] - a[0]) / l); this.cara([f(a[0], a[1], 0), f(b[0], b[1], 0), f(b[0], b[1], 1), f(a[0], a[1], 1)], nn, lado, o.matLado == null ? 0 : o.matLado); });
      return this;
    }
    plancha(pts, z0, z1, col, o) { return this.extruir(pts, (a, b, k) => [a, b, k ? z1 : z0], (a, b) => [a, b, 0], [0, 0, 1], col, o); }          // acostada (x, y)
    recorte(pts, y0, y1, col, o) { return this.extruir(pts, (a, b, k) => [a, k ? y1 : y0, b], (a, b) => [a, 0, b], [0, 1, 0], col, { atras: true, ...o }); }   // de pie, mira a +y (x, z)
    perfil(pts, x0, x1, col, o) { return this.extruir(pts, (a, b, k) => [k ? x1 : x0, a, b], (a, b) => [0, a, b], [1, 0, 0], col, { atras: true, ...o }); }      // de pie, mira a +x (y, z)
    hoja(F, u, z, w, h, o, col, mat = 0) { this.cara([F.P(u, o, z), F.P(u + w, o, z), F.P(u + w, o, z + h), F.P(u, o, z + h)], F.n, col, mat, w, h); return this; }
    bloque(F, u, z, w, h, a, b, col, o) { const p = F.P(u, a, z), q = F.P(u + w, b, z + h); return this.caja(Math.min(p[0], q[0]), Math.min(p[1], q[1]), z, Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), h, col, o); }
    letrero(F, u, z, w, h, o, txt, fondo, color, forma) { const r = this.atlas.pide(String(txt), w / h, fondo, color, forma); this.cara([F.P(u, o, z), F.P(u + w, o, z), F.P(u + w, o, z + h), F.P(u, o, z + h)], F.n, '#ffffff', MAT.texto, 0, 0, r); return this; }
    luz(x, y, z, r, color = '#ffc978') { this.luces.push({ p: [x, y, z], r, c: rgb(color) }); }
  }
  // caras de una caja vistas de frente: u va de izquierda a derecha
  const caras = (x0, y0, x1, y1) => ({
    y: { L: x1 - x0, n: [0, 1, 0], P: (u, o, z) => [x0 + u, y1 + o, z] }, x: { L: y1 - y0, n: [1, 0, 0], P: (u, o, z) => [x1 + o, y1 - u, z] },
    '-y': { L: x1 - x0, n: [0, -1, 0], P: (u, o, z) => [x1 - u, y0 - o, z] }, '-x': { L: y1 - y0, n: [-1, 0, 0], P: (u, o, z) => [x0 - o, y0 + u, z] },
  });

  // ── Formas de papel ──
  const disco = (cx, cy, rx, ry = rx, n = 20) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * Math.PI) * rx, cy + Math.sin(i / n * 2 * Math.PI) * ry]);
  const redondo = (x, y, w, h, r, n = 5) => { r = Math.min(r, w / 2, h / 2); const o = []; [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].forEach(([a, b, g]) => { for (let i = 0; i <= n; i++) { const t = (g + i * 90 / n) * Math.PI / 180; o.push([a + Math.cos(t) * r, b + Math.sin(t) * r]); } }); return o; };
  const mancha = (R, cx, cy, rx, ry, n = 22, rugo = 0.22) => { const f1 = R() * 6, f2 = R() * 6; return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, k = 1 + rugo * (0.5 * Math.sin(a * 2 + f1) + 0.45 * Math.sin(a * 3 + f2) + 0.5 * (R() - 0.5)); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }); };
  // rectángulo con el borde rasgado (nieve del techo, parches)
  const rasgado = (R, x, y, w, d, amp = 0.07, paso = 0.28) => { const o = [], l = (a, b) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso)); for (let i = 0; i < n; i++) { const t = i / n; o.push([lerp(a[0], b[0], t) + (R() - 0.5) * amp * 2, lerp(a[1], b[1], t) + (R() - 0.5) * amp * 2]); } }; l([x, y], [x + w, y]); l([x + w, y], [x + w, y + d]); l([x + w, y + d], [x, y + d]); l([x, y + d], [x, y]); return o; };
  function rueda(m, x, y, r, g = 0.12) { m.recorte(disco(x, r, r, r, 14), y - g / 2, y + g / 2, '#23262b'); m.recorte(disco(x, r, r * 0.55, r * 0.55, 10), y - g / 2 - 0.012, y + g / 2 + 0.012, '#c9ced1'); }

  // ── Construcciones (esquina en 0,0; se ven las caras +x y +y) ──
  const PARED = ['#e8a33d', '#c8553d', '#4f8a8b', '#e9d8b4', '#7a6fae', '#5c9c6e', '#d98e73', '#4b7fa8'];
  const GUARDA = '#f2e6cc';
  function ventana(m, F, u, z, w, h, marco = GUARDA) { m.bloque(F, u - 0.045, z - 0.045, w + 0.09, h + 0.09, 0, 0.03, marco); m.hoja(F, u, z, w, h, 0.034, '#9fd0dc', MAT.ventana); m.bloque(F, u + w / 2 - 0.012, z, 0.024, h, 0.03, 0.05, marco); m.bloque(F, u - 0.07, z - 0.08, w + 0.14, 0.04, 0, 0.08, marco); }
  function puerta(m, F, u, z, w, h, col) { m.bloque(F, u - 0.05, z, w + 0.1, h + 0.05, 0, 0.03, GUARDA); m.bloque(F, u, z, w, h, 0.03, 0.045, col); m.hoja(F, u + w * 0.2, z + h * 0.55, w * 0.6, h * 0.3, 0.05, '#9fd0dc', MAT.ventana); m.bloque(F, u + w * 0.8, z + h * 0.42, 0.04, 0.04, 0.045, 0.075, '#e6b94f'); }
  function toldo(m, F, u, z, w, col) { const n = Math.max(4, Math.round(w / 0.2)), a = w / n; for (let i = 0; i < n; i++) { const c = i % 2 ? '#fbf4e6' : col, p = [F.P(u + i * a, 0.42, z - 0.2), F.P(u + i * a + a, 0.42, z - 0.2), F.P(u + i * a + a, 0.02, z), F.P(u + i * a, 0.02, z)]; m.cara(p, [F.n[0] * 0.45, F.n[1] * 0.45, 0.9], c); m.cara([F.P(u + i * a, 0.42, z - 0.3), F.P(u + i * a + a, 0.42, z - 0.3), p[1], p[0]], F.n, c); } }
  function edificio(m, o, R) {
    const { w, d, h } = o, c = o.color, C = caras(0, 0, w, d), pisos = Math.max(1, o.pisos || Math.round(h / 0.95)), ph = h / pisos, fr = o.frente || 'y';
    m.caja(0, 0, 0, w, d, h, c); m.caja(-0.03, -0.03, 0, w + 0.06, d + 0.06, 0.1, oscuro(c, 0.45));
    for (const k of o.rodea ? ['y', 'x', '-y', '-x'] : ['y', 'x']) {
      const F = C[k], n = Math.max(1, Math.round(F.L / 0.72)), a = F.L / n, tienda = k === fr && (o.letrero || o.toldo);
      for (let p = 0; p < pisos; p++) for (let i = 0; i < n; i++) { if (!p && (tienda || (k === fr && i === n >> 1))) continue; ventana(m, F, i * a + a * 0.24, p * ph + ph * 0.34, a * 0.52, ph * 0.46); }
      if (pisos > 1) m.bloque(F, 0, ph - 0.04, F.L, 0.07, 0, 0.04, claro(c, 0.35));
      if (k !== fr) continue;
      if (tienda) { const pw = Math.min(0.5, F.L * 0.26), vw = F.L - pw - 0.5; puerta(m, F, F.L - pw - 0.16, 0.1, pw, ph * 0.66, oscuro(o.acento || c, 0.15)); m.bloque(F, 0.12, 0.22, vw + 0.1, ph * 0.5, 0, 0.03, GUARDA); m.hoja(F, 0.17, 0.27, vw, ph * 0.5 - 0.1, 0.036, '#9fd0dc', MAT.ventana); } else puerta(m, F, (n >> 1) * a + a * 0.2, 0.08, a * 0.6, ph * 0.66, oscuro(o.acento || c, 0.3));
      if (o.toldo) toldo(m, F, 0.08, ph * 0.86, F.L - 0.16, o.toldo);
      if (o.letrero) { const lw = Math.min(F.L * 0.9, 0.2 * String(o.letrero).length + 0.5), lh = 0.36, z = Math.min(h - 0.1, ph * 0.94); m.bloque(F, (F.L - lw) / 2 - 0.04, z - 0.04, lw + 0.08, lh + 0.08, 0, 0.1, oscuro(o.acento || '#c8553d', 0.2)); m.letrero(F, (F.L - lw) / 2, z, lw, lh, 0.106, o.letrero, o.acento || '#fbf4e6', o.tinta || (o.acento ? '#fff8ea' : '#3a2c28')); }
    }
    const b = 0.1, e = claro(c, 0.2); m.caja(-0.05, -0.05, h, w + 0.1, b, 0.2, e); m.caja(-0.05, d - b + 0.05, h, w + 0.1, b, 0.2, e); m.caja(-0.05, 0.05, h, b, d - 0.1, 0.2, e); m.caja(w - b + 0.05, 0.05, h, b, d - 0.1, 0.2, e);
    m.caja(0.05, 0.05, h, w - 0.1, d - 0.1, 0.05, o.techo || '#8b8580');
    if (o.nieve) m.plancha(rasgado(R, 0.12, 0.12, w - 0.24, d - 0.24, 0.05), h + 0.05, h + 0.17, '#f7fbff', { mat: MAT.nieve });
    if (o.verde || o.paneles) window.MaquetaPiezas.azotea(m, o, R, h);
    else if (w > 1.5 && d > 1.4) { const x = 0.35 + R() * (w - 1.1), y = 0.3 + R() * (d - 1); m.caja(x, y, h + 0.05, 0.42, 0.36, 0.34, '#b9bdbd'); m.caja(x + 0.06, y + 0.06, h + 0.39, 0.3, 0.24, 0.04, '#83888a'); }
  }
  function casa(m, o, R) {
    const { w, d, h } = o, c = o.color, C = caras(0, 0, w, d), fr = o.frente || 'y', alza = o.alza || Math.min(w, d) * 0.42, v = 0.14, t = o.techo || '#8c4a3a', g = 0.07;
    m.caja(0, 0, 0, w, d, h, c); m.caja(-0.04, -0.04, 0, w + 0.08, d + 0.08, 0.1, '#9a938a');
    const largo = fr === 'y' ? d : w, luz = fr === 'y' ? w : d, pend = alza / (luz / 2);   // el hastial mira al frente
    const pr = (pts, a, b, col, q) => (fr === 'y' ? m.recorte(pts, a, b, col, q) : m.perfil(pts.map(([x, z]) => [luz - x, z]), a, b, col, q));
    pr([[0, h], [luz, h], [luz / 2, h + alza]], 0, largo, c);
    const faldon = (x0, x1, dz, gr, a, b, col, q) => { const y = (x) => h + alza - Math.abs(x - luz / 2) * pend + dz; pr([[x0, y(x0)], [x1, y(x1)], [x1, y(x1) + gr], [x0, y(x0) + gr]], a, b, col, q); };
    faldon(-v, luz / 2, 0, g, -v, largo + v, t); faldon(luz / 2, luz + v, 0, g, -v, largo + v, t);
    if (o.nieve) for (const s of [0, 1]) for (let i = 0, n = Math.round(largo / 0.25); i < n; i++) { const a = -v * 0.5 + i * (largo + v) / n, b = a + (largo + v) / n + 0.002, q = 0.08 + R() * 0.16; if (s) faldon(luz / 2, luz + v - q, g, 0.06, a, b, '#f7fbff', { mat: MAT.nieve }); else faldon(-v + q, luz / 2, g, 0.06, a, b, '#f7fbff', { mat: MAT.nieve }); }
    const cx = w * 0.26, cy = d * 0.3; m.caja(cx, cy, h + alza * 0.35, 0.22, 0.22, alza * 0.95, '#a65d4b'); m.caja(cx - 0.03, cy - 0.03, h + alza * 1.3, 0.28, 0.28, 0.06, '#7c443a');
    for (const k of o.rodea ? ['y', 'x', '-y', '-x'] : ['y', 'x']) { const F = C[k]; if (k === fr) { const pw = 0.4; puerta(m, F, F.L * 0.5 - pw / 2, 0.08, pw, Math.min(0.78, h * 0.72), o.acento || '#3f6f73'); for (const u of [0.1, 0.72]) if (F.L > 1.3) ventana(m, F, F.L * u, h * 0.36, F.L * 0.18, h * 0.36); if (alza > 0.5) ventana(m, F, F.L / 2 - 0.14, h + alza * 0.22, 0.28, 0.28); } else for (let i = 0, n = Math.max(1, Math.round(F.L / 0.9)); i < n; i++) ventana(m, F, (i + 0.28) * F.L / n, h * 0.36, F.L / n * 0.44, h * 0.38); }
  }
  function torreReloj(m, o, R) {
    const { w, h } = o, c = o.color, C = caras(0, 0, w, w); m.caja(0, 0, 0, w, w, h, c); m.caja(-0.1, -0.1, 0, w + 0.2, w + 0.2, 0.35, oscuro(c, 0.3)); m.caja(-0.08, -0.08, h - w * 1.15, w + 0.16, w + 0.16, 0.1, claro(c, 0.4)); m.caja(-0.1, -0.1, h, w + 0.2, w + 0.2, 0.14, claro(c, 0.4));
    for (const k of o.rodea ? ['y', 'x', '-y', '-x'] : ['y', 'x']) { const F = C[k]; m.letrero(F, w * 0.12, h - w * 0.96, w * 0.76, w * 0.76, 0.04, o.hora || '7:10', '#fdf6e4', '#3a2c28', 'reloj'); for (let z = 0.9; z < h - w * 1.5; z += 0.85) ventana(m, F, w / 2 - 0.15, z, 0.3, 0.45); }
    puerta(m, C.y, w / 2 - 0.24, 0.1, 0.48, 0.8, '#6b4335');
    const q = -0.16, r = w + 0.16, z = h + 0.14, p = [w / 2, w / 2, z + w * 1.15], E = [[q, q], [r, q], [r, r], [q, r]]; E.forEach((a, i) => { const b = E[(i + 1) % 4], s = [(a[0] + b[0]) / 2 - w / 2, (a[1] + b[1]) / 2 - w / 2], l = Math.hypot(...s); m.tri([...a, z], [...b, z], p, [s[0] / l * 0.75, s[1] / l * 0.75, 0.6], o.techo || '#3f6f73'); });
    m.caja(w / 2 - 0.03, w / 2 - 0.03, p[2] - 0.05, 0.06, 0.06, 0.4, '#e6b94f');
  }

  // ── Naturaleza y calle (centradas en 0,0) ──
  function pino(m, o, R) {
    const h = o.alto || 1.9, n = 4, c = o.color || '#2f7a5b'; m.caja(-0.07, -0.07, 0, 0.14, 0.14, h * 0.22, '#7c5a40');
    for (let i = 0; i < n; i++) {
      const z = h * (0.14 + i * 0.2), r = h * 0.3 * (1 - i * 0.2), top = z + h * 0.34, k = 9, g = R() * 2, col = i % 2 ? c : oscuro(c, 0.12);
      const falda = (rr, z0, zt, cc, mat) => { const P = []; for (let j = 0; j < k * 2; j++) { const a = g + j * Math.PI / k, q = rr * (j % 2 ? 0.74 : 1) * (0.94 + R() * 0.12); P.push([Math.cos(a) * q, Math.sin(a) * q, z0 + (j % 2 ? h * 0.035 : 0)]); } P.forEach((a, j) => { const b = P[(j + 1) % P.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, l = Math.hypot(x, y), giro = j % 2 ? 0.25 : -0.25; m.tri(a, b, [0, 0, zt], [x / l * 0.72 - y / l * giro, y / l * 0.72 + x / l * giro, 0.6], cc, mat); }); };
      falda(r, z, top, col, 0); if (o.nieve) falda(r * 0.62, z + h * 0.135, top + 0.02, '#f4f9ff', MAT.nieve);
    }
  }
  function bola(m, x, y, z, r, rz, col, R, n = 7) { const A = 10, P = (i, j) => { const a = i / A * 2 * Math.PI + (j % 2) * 0.3, b = (j / n - 0.5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(a) * Math.cos(b) * r, z + Math.sin(b) * rz]; }; for (let j = 0; j < n; j++) for (let i = 0; i < A; i++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), col2 = mezcla(col, R() < 0.5 ? '#ffffff' : '#1d3326', R() * 0.12); for (const t of [[a, b, c], [a, c, d]]) { const g = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3 - [x, y, z][k]), l = Math.hypot(...g) || 1; m.tri(...t, g.map((q) => q / l), col2); } } }
  function arbol(m, o, R) { const h = o.alto || 1.7, c = o.color || '#5f9c4c'; m.caja(-0.07, -0.07, 0, 0.14, 0.14, h * 0.5, '#7c5a40'); bola(m, 0, 0, h * 0.66, h * 0.3, h * 0.3, c, R); bola(m, h * 0.16, h * 0.1, h * 0.52, h * 0.19, h * 0.18, oscuro(c, 0.1), R, 5); bola(m, -h * 0.15, h * 0.12, h * 0.57, h * 0.18, h * 0.17, claro(c, 0.1), R, 5); if (o.nieve) m.plancha(mancha(R, 0, 0, h * 0.17, h * 0.17, 12), h * 0.925, h * 0.97, '#f7fbff', { mat: MAT.nieve }); }
  function colina(m, o, R) { const r = o.radio || 3, h = o.alto || 2, n = Math.max(3, Math.round(h / 0.28)), c = o.color || '#8fb573', fase = azar(Math.floor(R() * 1e6)); const base = mancha(fase, 0, 0, 1, o.aplasta || 0.85, 30, 0.2); for (let i = 0; i < n; i++) { const t = i / n, k = r * Math.sqrt(1 - t) * (1 - t * 0.12), blanca = o.nieve && t > (o.cota == null ? 0.55 : o.cota); m.plancha(base.map(([a, b]) => [a * k, b * k]), i * h / n, (i + 1) * h / n, blanca ? '#f4f9ff' : mezcla(c, i % 2 ? '#ffffff' : '#2c4a3a', 0.08), { mat: blanca ? MAT.nieve : MAT.papel, lado: blanca ? '#dfeaf5' : oscuro(c, 0.14) }); } }
  function lago(m, o, R) { const p = mancha(R, 0, 0, o.w / 2, o.d / 2, 34, 0.16); m.plancha(p.map(([a, b]) => [a * 1.1, b * 1.1]), 0, 0.05, o.orilla || '#e6d3a8', {}); m.plancha(p, 0.02, 0.056, o.color || '#3f8fb8', { mat: MAT.agua }); }
  function globo(m, o) { const c = o.color || '#c8553d', n = 12, N = 9, P = (i, j) => { const a = i / n * 2 * Math.PI, b = j / N * Math.PI, r = Math.sin(b) * (j > 5 ? 1 - (j - 5) * 0.075 : 1) * 0.85; return [Math.cos(a) * r, Math.sin(a) * r, 2.0 + Math.cos(b) * 0.95 - (j > 5 ? (j - 5) * 0.05 : 0)]; }; for (let j = 0; j < N - 1; j++) for (let i = 0; i < n; i++) { const q = [P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], g = [0, 1].map((k) => (q[0][k] + q[2][k]) / 2), z = Math.cos((j + 0.5) / N * Math.PI), l = Math.hypot(...g) || 1, s = Math.sqrt(1 - z * z); m.cara(q, [g[0] / l * s, g[1] / l * s, z], i % 2 ? '#fbf1dc' : c); } m.caja(-0.22, -0.22, 0.18, 0.44, 0.44, 0.34, '#b5824f'); for (const [x, y] of [[-0.2, -0.2], [0.18, -0.2], [-0.2, 0.18], [0.18, 0.18]]) m.caja(x, y, 0.5, 0.025, 0.025, 0.65, '#6b4a33'); }

  // ── Vehículos (centrados, avanzan hacia +x) ──
  function costados(m, x0, x1, y, f) { const C = caras(x0, -y, x1, y); f(C.y, 1); f(C['-y'], -1); return C; }
  function faros(m, C, z, sep) { const F = C.x, B = C['-x']; for (const u of [0.07, F.L - 0.07 - sep]) { m.hoja(F, u, z, sep, 0.11, 0.012, '#fff3c9', MAT.luz); m.hoja(B, u, z + 0.02, sep * 0.8, 0.09, 0.012, '#e2483d', MAT.luz); } m.bloque(F, 0.02, z - 0.16, F.L - 0.04, 0.08, 0, 0.05, '#d5d9da'); m.bloque(B, 0.02, z - 0.16, B.L - 0.04, 0.08, 0, 0.05, '#d5d9da'); }
  const V = {
    auto: { largo: 1.4, ancho: 0.66, hace(m, o) { const c = o.color, y = 0.33; m.recorte([[-0.7, 0.15], [0.7, 0.15], [0.7, 0.36], [0.62, 0.43], [0.34, 0.46], [-0.56, 0.47], [-0.7, 0.4]], -y, y, c, { atras: c }); m.recorte([[-0.5, 0.46], [0.36, 0.45], [0.14, 0.72], [-0.36, 0.72]], -y + 0.05, y - 0.05, claro(c, 0.12), { atras: claro(c, 0.12) });
      for (const s of [1, -1]) { const Y = s * (y - 0.044), g = [[-0.42, 0.49], [-0.07, 0.49], [-0.07, 0.68], [-0.33, 0.68]], g2 = [[-0.02, 0.49], [0.27, 0.49], [0.12, 0.68], [-0.02, 0.68]]; for (const q of [g, g2]) m.cara(q.map(([a, b]) => [a, Y, b]), [0, s, 0], '#9fd0dc', MAT.ventana, 0.3, 0.2); }
      m.cara([[0.345, 0.25, 0.48], [0.345, -0.25, 0.48], [0.165, -0.25, 0.69], [0.165, 0.25, 0.69]], [0.75, 0, 0.6], '#9fd0dc', MAT.ventana, 0.5, 0.25); m.cara([[-0.5, -0.25, 0.49], [-0.5, 0.25, 0.49], [-0.38, 0.25, 0.69], [-0.38, -0.25, 0.69]], [-0.8, 0, 0.5], '#9fd0dc', MAT.ventana, 0.5, 0.25);
      faros(m, caras(-0.7, -y, 0.7, y), 0.27, 0.15); if (o.taxi) { m.caja(-0.14, -0.14, 0.72, 0.22, 0.28, 0.1, '#fdf6e4'); } }, ruedas: [[-0.42, 0.15], [0.42, 0.15]] },
    camioneta: { largo: 1.85, ancho: 0.78, hace(m, o) { const c = o.color, y = 0.39; m.recorte([[-0.92, 0.17], [0.92, 0.17], [0.92, 0.5], [0.84, 0.58], [0.6, 0.63], [0.44, 1.0], [-0.92, 1.0]], -y, y, c, { atras: c }); m.caja(-0.95, -y - 0.02, 1.0, 1.4, y * 2 + 0.04, 0.05, claro(c, 0.35));
      const C = costados(m, -0.92, 0.44, y, (F, s) => { m.cara([[0.1, s * (y + 0.006), 0.64], [0.52, s * (y + 0.006), 0.64], [0.4, s * (y + 0.006), 0.92], [0.1, s * (y + 0.006), 0.92]], [0, s, 0], '#9fd0dc', MAT.ventana, 0.4, 0.28); m.bloque(F, 0.02, 0.3, 1.32, 0.05, 0, 0.012, claro(c, 0.5)); if (o.letrero) m.letrero(F, s > 0 ? 0.06 : 0.44, 0.52, 0.86, 0.32, 0.01, o.letrero, o.fondoLetrero || '#fdf6e4', o.tinta || '#3a2c28'); });
      m.cara([[0.612, 0.32, 0.65], [0.612, -0.32, 0.65], [0.458, -0.32, 0.96], [0.458, 0.32, 0.96]], [0.88, 0, 0.42], '#9fd0dc', MAT.ventana, 0.6, 0.35); faros(m, caras(-0.92, -y, 0.92, y), 0.32, 0.16); m.hoja(caras(-0.92, -y, 0.92, y)['-x'], 0.1, 0.5, 0.58, 0.38, 0.01, oscuro(c, 0.18)); void C; }, ruedas: [[-0.56, 0.17], [0.56, 0.17]] },
    autobus: { largo: 3, ancho: 0.9, hace(m, o) { const c = o.color, y = 0.45; m.recorte(redondo(-1.5, 0.2, 3, 1.04, 0.12, 4), -y, y, c, { atras: c }); m.caja(-1.42, -y + 0.05, 1.24, 2.84, y * 2 - 0.1, 0.06, '#fbf4e6'); m.caja(-0.7, -0.22, 1.3, 0.8, 0.44, 0.08, '#d9d4c8');
      costados(m, -1.5, 1.5, y, (F, s) => { for (let i = 0; i < 6; i++) { const u = 0.16 + i * 0.4; m.hoja(F, s > 0 ? u : 3 - u - 0.32, 0.72, 0.32, 0.36, 0.008, '#9fd0dc', MAT.ventana); } const p = s > 0 ? 2.54 : 0.14; m.bloque(F, p - 0.02, 0.26, 0.36, 0.84, 0, 0.01, oscuro(c, 0.3)); m.hoja(F, p + 0.02, 0.32, 0.28, 0.72, 0.015, '#9fd0dc', MAT.ventana); m.bloque(F, 0.02, 0.6, 2.96, 0.045, 0, 0.012, '#fbf4e6'); m.bloque(F, 0.02, 0.5, 2.96, 0.03, 0, 0.012, '#fbf4e6'); if (o.letrero) m.letrero(F, 0.78, 0.26, 1.3, 0.22, 0.008, o.letrero, c, '#fffaf0'); });
      const C = caras(-1.5, -y, 1.5, y); m.hoja(C.x, 0.08, 0.64, 0.74, 0.4, 0.01, '#9fd0dc', MAT.ventana); m.letrero(C.x, 0.16, 1.07, 0.58, 0.13, 0.014, o.linea || 'CENTRO', '#2b2622', '#ffc65c'); m.hoja(C['-x'], 0.16, 0.74, 0.58, 0.32, 0.01, '#9fd0dc', MAT.ventana); faros(m, C, 0.38, 0.17); }, ruedas: [[-0.95, 0.2], [0.95, 0.2]] },
    camion: { largo: 2.5, ancho: 0.9, hace(m, o) { const c = o.color, y = 0.45; m.caja(-1.25, -y, 0.34, 1.75, y * 2, 1.06, o.carga || '#f2e6cc'); m.caja(-1.25, -0.3, 0.2, 2.4, 0.6, 0.16, '#3c4148'); m.recorte([[0.55, 0.2], [1.25, 0.2], [1.25, 0.66], [1.08, 1.1], [0.55, 1.1]], -y + 0.03, y - 0.03, c, { atras: c });
      costados(m, -1.25, 0.5, y, (F, s) => { if (o.letrero) m.letrero(F, 0.15, 0.66, 1.45, 0.48, 0.008, o.letrero, o.carga || '#f2e6cc', o.tinta || oscuro(c, 0.2)); m.cara([[0.66, s * (y - 0.024), 0.68], [1.12, s * (y - 0.024), 0.68], [1.0, s * (y - 0.024), 1.0], [0.66, s * (y - 0.024), 1.0]], [0, s, 0], '#9fd0dc', MAT.ventana, 0.4, 0.3); }); m.cara([[1.245, 0.36, 0.7], [1.245, -0.36, 0.7], [1.11, -0.36, 1.05], [1.11, 0.36, 1.05]], [0.93, 0, 0.36], '#9fd0dc', MAT.ventana, 0.7, 0.36); faros(m, caras(-1.25, -y + 0.03, 1.25, y - 0.03), 0.36, 0.16); }, ruedas: [[-0.8, 0.2], [0.85, 0.2]] },
  };

  // ── Personas: recortes planos que siempre dan la cara a la cámara ──
  // Animales: mismo cuerpo de papel, con orejas, hocico, rayas, cresta o cola según el caso
  const ANIMALES = ['conejo', 'tigre', 'zorro', 'oso', 'gato', 'pajaro'];
  function animal(m, o, det, piel, ropa, bl) {
    const k = o.animal, claro2 = '#fbf4e6', raya = o.pelo || '#2b2320', par = (f) => { for (const s of [-1, 1]) f(s, (P) => (s > 0 ? P : P.map(([x, z]) => [-x, z]).reverse())); };
    if (k === 'conejo') par((s) => { m.recorte(redondo(s * 0.1 - 0.055, 0.9, 0.11, 0.46, 0.055, 4), -0.035, 0.03, piel, bl(piel)); if (det) m.recorte(redondo(s * 0.1 - 0.028, 0.99, 0.056, 0.31, 0.028, 4), 0.03, 0.036, '#eeb0a8'); });
    if (k === 'tigre' || k === 'oso') par((s) => { m.recorte(disco(s * 0.165, 0.985, 0.08, 0.08, 14), -0.03, 0.035, piel, bl(piel)); if (det) m.recorte(disco(s * 0.165, 0.985, 0.042, 0.042, 12), 0.035, 0.042, k === 'tigre' ? claro2 : oscuro(piel, 0.25)); });
    if (k === 'zorro' || k === 'gato') par((s, e) => { m.recorte(e([[0.045, 0.94], [0.205, 0.88], [0.185, 1.16]]), -0.03, 0.035, piel, bl(piel)); if (det) m.recorte(e([[0.085, 0.96], [0.175, 0.93], [0.168, 1.08]]), 0.035, 0.042, k === 'zorro' ? '#3a2a24' : '#eeb0a8'); });
    if (k === 'pajaro') for (const [x, h] of [[-0.06, 0.1], [0, 0.17], [0.06, 0.1]]) m.recorte([[x - 0.035, 0.97], [x + 0.035, 0.97], [x * 1.7, 0.99 + h]], -0.02, 0.03, o.pelo || claro(piel, 0.25), bl(piel));
    if (k === 'tigre') { const y0 = det ? 0.04 : 0.04, y1 = 0.046; m.recorte([[0, 0.885], [0.026, 1.0], [-0.026, 1.0]], y0, y1, raya); par((s, e) => { m.recorte(e([[0.075, 0.9], [0.115, 0.985], [0.07, 0.995]]), y0, y1, raya); for (const z of [0.83, 0.745]) m.recorte(e([[0.135, z], [0.212, z - 0.024], [0.212, z + 0.024]]), y0, y1, raya); for (const [z, x] of [[0.5, 0.167], [0.4, 0.176], [0.3, 0.184]]) m.recorte(e([[0.055, z], [x, z - 0.024], [x - 0.004, z + 0.024]]), 0.03, 0.037, raya); }); }
    if (!det) { if (k === 'conejo') m.recorte(disco(0, 0.27, 0.085, 0.08, 14), 0.03, 0.1, claro2, bl(claro2)); else if (k !== 'pajaro' && k !== 'oso') { m.recorte(redondo(0.05, 0.2, 0.075, 0.4, 0.037, 4), 0.03, 0.08, piel, bl(piel)); m.recorte(redondo(0.05, 0.49, 0.075, 0.12, 0.037, 4), 0.08, 0.087, k === 'tigre' ? raya : claro2); } return; }
    if (k === 'pajaro') { m.recorte(disco(0, 0.4, 0.1, 0.14, 16), 0.03, 0.037, claro(ropa, 0.6)); m.recorte([[0, 0.655], [0.06, 0.735], [-0.06, 0.735]], 0.04, 0.085, '#e8a33d', bl('#e8a33d')); }
    else { m.recorte(disco(0, 0.665, 0.1, 0.068, 18), 0.038, 0.043, claro2); m.recorte([[0, 0.69], [0.032, 0.727], [-0.032, 0.727]], 0.043, 0.06, k === 'conejo' ? '#d9776c' : '#33282a'); if (k === 'conejo') m.recorte(redondo(-0.026, 0.598, 0.052, 0.045, 0.008, 2), 0.043, 0.049, '#ffffff'); }
  }
  function persona(atlas, o) {
    const n = () => new Malla(atlas), piel = o.piel || '#e2a77f', ropa = o.ropa || '#c8553d', pant = o.pantalon || '#3b4a63', pelo = o.pelo || '#4a3128', bl = (c) => ({ lado: claro(c, 0.45) }), P = { frente: n(), espalda: n(), pierna: n(), brazo: n(), bocas: [n(), n(), n()], parpado: n() };
    for (const [m, det] of [[P.frente, 1], [P.espalda, 0]]) {
      m.recorte([[-0.19, 0.2], [0.19, 0.2], [0.16, 0.56], [0.1, 0.62], [-0.1, 0.62], [-0.16, 0.56]], -0.03, 0.03, ropa, bl(ropa)); if (det) { m.recorte([[-0.012, 0.22], [0.012, 0.22], [0.012, 0.6], [-0.012, 0.6]], 0.03, 0.036, oscuro(ropa, 0.3)); if (o.mochila) for (const s of [-1, 1]) m.recorte(redondo(s * 0.1 - 0.02, 0.3, 0.04, 0.3, 0.02, 2), 0.03, 0.04, o.mochila); } else if (o.mochila) m.recorte(redondo(-0.15, 0.24, 0.3, 0.34, 0.08), 0.03, 0.12, o.mochila, bl(o.mochila));
      const esAnimal = ANIMALES.includes(o.animal), nuca = esAnimal ? piel : pelo; m.recorte(redondo(-0.21, 0.58, 0.42, 0.42, 0.15), -0.04, 0.04, det ? piel : nuca, bl(det ? piel : nuca)); if (esAnimal) animal(m, o, det, piel, ropa, bl);
      const alto = o.peinado === 'alto' ? 0.14 : 0.04, flequillo = det ? [[-0.23, 0.82], [-0.14, 0.88], [-0.05, 0.83], [0.06, 0.89], [0.15, 0.83], [0.23, 0.86]] : [[-0.23, 0.7], [0.23, 0.7]];
      if (!esAnimal) m.recorte([...flequillo, [0.23, 0.94], [0.15, 1.02 + alto * 0.6], [0, 1.02 + alto], [-0.15, 1.01 + alto * 0.5], [-0.23, 0.94]], -0.05, 0.065, pelo, bl(pelo));
      if (o.peinado === 'largo' && !esAnimal) for (const s of [-1, 1]) m.recorte(redondo(s * 0.215 - 0.05, 0.56, 0.1, 0.4, 0.05, 3), -0.05, 0.05, pelo, bl(pelo));
      if (o.gorro) { m.recorte([[-0.25, 0.87], [0.25, 0.87], [0.22, 1.02], [0.1, 1.12], [-0.1, 1.12], [-0.22, 1.02]], -0.06, 0.08, o.gorro, bl(o.gorro)); m.recorte(redondo(-0.26, 0.84, 0.52, 0.09, 0.04, 3), -0.07, 0.095, claro(o.gorro, 0.45)); m.recorte(disco(0, 1.14, 0.06, 0.06, 10), -0.04, 0.06, '#fdf6e4'); }
      if (det) { for (const s of [-1, 1]) { m.recorte(disco(s * 0.085, 0.765, 0.03, 0.038, 10), 0.04, 0.05, '#2a211f'); m.recorte(disco(s * 0.15, 0.69, 0.035, 0.022, 8), 0.04, 0.045, mezcla(piel, '#e0503f', 0.35)); } if (!esAnimal) m.recorte(disco(0, 0.715, 0.025, 0.02, 8), 0.04, 0.055, oscuro(piel, 0.16)); if (o.bufanda) m.recorte(redondo(-0.17, 0.545, 0.34, 0.085, 0.035, 3), 0.03, 0.07, o.bufanda, bl(o.bufanda)); }
    }
    P.pierna.recorte(redondo(-0.06, -0.2, 0.12, 0.24, 0.03, 2), -0.025, 0.025, pant, bl(pant)); P.pierna.recorte(redondo(-0.07, -0.21, 0.16, 0.07, 0.03, 3), -0.03, 0.035, '#33282a');
    P.brazo.recorte(redondo(-0.045, -0.27, 0.09, 0.3, 0.045, 3), -0.02, 0.02, oscuro(ropa, 0.1), bl(ropa)); P.brazo.recorte(disco(0, -0.28, 0.048, 0.048, 10), -0.022, 0.024, piel, bl(piel));
    P.bocas[0].recorte(redondo(-0.045, 0.645, 0.09, 0.016, 0.008, 2), 0.04, 0.05, '#5a2c2a'); P.bocas[1].recorte(disco(0, 0.65, 0.035, 0.022, 12), 0.04, 0.05, '#5a2c2a'); P.bocas[2].recorte(disco(0, 0.645, 0.045, 0.04, 12), 0.04, 0.05, '#5a2c2a');
    for (const s of [-1, 1]) P.parpado.recorte(redondo(s * 0.085 - 0.038, 0.722, 0.076, 0.085, 0.02, 2), 0.05, 0.054, piel);
    return P;
  }

  // ── Catálogo: lo que se puede pedir en "piezas" ──
  // ancla 'esquina': x, y es la esquina trasera; 'centro': x, y es el centro de la base
  const C = {
    edificio: { ancla: 'esquina', def: { w: 2.4, d: 2, h: 2.9 }, hace: edificio }, tienda: { ancla: 'esquina', def: { w: 2.4, d: 2, h: 1.35, toldo: '#c8553d' }, hace: edificio },
    casa: { ancla: 'esquina', def: { w: 1.8, d: 1.8, h: 1.1 }, hace: casa }, torre: { ancla: 'esquina', def: { w: 1.5, d: 1.5, h: 4.4, color: '#d9b98c' }, hace: torreReloj },
    pino: { def: { w: 0.8, d: 0.8 }, hace: pino }, arbol: { def: { w: 0.7, d: 0.7 }, hace: arbol }, arbusto: { blando: 1, def: { w: 0.5, d: 0.5 }, hace: (m, o, R) => bola(m, 0, 0, 0.16, 0.28, 0.26, o.color || '#5f9c4c', R, 5) },
    colina: { def: { radio: 3 }, caja: (o) => [o.radio * 1.2, o.radio * 1.1 * (o.aplasta || 0.85) / 0.85], hace: colina }, lago: { def: { w: 6, d: 5 }, hace: lago },
    roca: { def: { w: 0.6, d: 0.5 }, hace: (m, o, R) => { const c = o.color || '#9a9c9f'; m.plancha(mancha(R, 0, 0, 0.36, 0.28, 9, 0.35), 0, 0.2, c); m.plancha(mancha(R, 0.02, -0.02, 0.24, 0.18, 8, 0.35), 0.2, 0.36, claro(c, 0.12)); } },
    nieve: { blando: 1, def: { w: 1.6, d: 1 }, hace: (m, o, R) => m.plancha(mancha(R, 0, 0, o.w / 2, o.d / 2, 26, 0.3), 0, o.alto || 0.13, '#f7fbff', { mat: MAT.nieve, lado: '#dfeaf5' }) },
    parche: { blando: 1, def: { w: 2, d: 2 }, hace: (m, o, R) => m.plancha(rasgado(R, -o.w / 2, -o.d / 2, o.w, o.d, 0.05), 0, o.alto || 0.03, o.color || '#d8c9a8') },
    farola: { def: { w: 0.16, d: 0.16 }, hace: (m) => { m.caja(-0.07, -0.07, 0, 0.14, 0.14, 0.12, '#2e3d42'); m.caja(-0.028, -0.028, 0.1, 0.056, 0.056, 1.6, '#2e3d42'); m.caja(-0.1, -0.1, 1.7, 0.2, 0.2, 0.04, '#2e3d42'); m.caja(-0.08, -0.08, 1.74, 0.16, 0.16, 0.2, '#ffe2a3', { mat: MAT.luz }); m.caja(-0.12, -0.12, 1.94, 0.24, 0.24, 0.06, '#2e3d42'); m.luz(0, 0, 1.75, 3.2); } },
    semaforo: { def: { w: 0.16, d: 0.16 }, hace: (m, o) => { m.caja(-0.03, -0.03, 0, 0.06, 0.06, 1.3, '#3c4148'); m.caja(-0.1, -0.1, 1.25, 0.2, 0.2, 0.5, '#2b2f35'); for (const F of Object.values(caras(-0.1, -0.1, 0.1, 0.1))) ['verde', 'ambar', 'rojo'].forEach((k, i) => m.hoja(F, 0.05, 1.3 + i * 0.15, 0.1, 0.1, 0.01, (o.luz || 'verde') === k ? { verde: '#4fe08a', ambar: '#ffc64a', rojo: '#ff5a4a' }[k] : '#4a4f57', (o.luz || 'verde') === k ? MAT.luz : 0)); } },
    banco: { def: { w: 0.9, d: 0.34 }, hace: (m, o) => { const c = o.color || '#a9713f'; for (const x of [-0.36, 0.3]) m.caja(x, -0.14, 0, 0.06, 0.28, 0.24, '#2e3d42'); for (let i = 0; i < 3; i++) m.caja(-0.45, -0.14 + i * 0.1, 0.24, 0.9, 0.08, 0.035, c); for (let i = 0; i < 2; i++) m.caja(-0.45, -0.17, 0.36 + i * 0.12, 0.9, 0.035, 0.09, c); } },
    valla: { def: { w: 3, d: 0.1 }, hace: (m, o) => { const c = o.color || '#fbf4e6', L = o.w, n = Math.round(L / 0.22); for (const z of [0.12, 0.3]) m.caja(-L / 2, -0.02, z, L, 0.03, 0.05, oscuro(c, 0.12)); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; m.recorte([[x - 0.055, 0], [x + 0.055, 0], [x + 0.055, 0.4], [x, 0.48], [x - 0.055, 0.4]], 0.01, 0.04, c); } } },
    buzon: { def: { w: 0.3, d: 0.3 }, hace: (m, o) => { const c = o.color || '#c8553d'; m.caja(-0.05, -0.05, 0, 0.1, 0.1, 0.3, '#3c4148'); m.recorte([[-0.16, 0.3], [0.16, 0.3], [0.16, 0.62], [0.1, 0.72], [-0.1, 0.72], [-0.16, 0.62]], -0.14, 0.14, c, { atras: c }); m.bloque(caras(-0.16, -0.14, 0.16, 0.14).y, 0.06, 0.54, 0.2, 0.03, 0, 0.012, '#2b2622'); } },
    letrero: { def: { w: 1.6, d: 0.12 }, hace: (m, o) => { const w = o.w, h = o.alto || 0.55, z = o.z0 || 0.45; for (const x of [-w * 0.36, w * 0.36 - 0.07]) m.caja(x, -0.05, 0, 0.07, 0.06, z + h * 0.9, '#7c5a40'); m.caja(-w / 2, 0, z, w, 0.06, h, '#a9713f'); m.letrero(caras(-w / 2, 0, w / 2, 0.06).y, 0.05, z + 0.05, w - 0.1, h - 0.1, 0.006, o.texto || '', o.color || '#f2e6cc', o.tinta || '#3a2c28'); } },
    caja: { blando: 1, def: { w: 0.36, d: 0.36 }, hace: (m, o) => { const c = o.color || '#c79257', w = o.w, h = o.alto || w * 0.8; m.caja(-w / 2, -w / 2, 0, w, w, h, c); m.caja(-w * 0.09, -w / 2 - 0.004, 0, w * 0.18, w + 0.008, h + 0.006, o.cinta || '#e8d3a0'); } },
    bote: { def: { w: 1.3, d: 0.6 }, hace: (m, o) => { const c = o.color || '#c8553d'; m.plancha([[-0.6, -0.26], [0.35, -0.26], [0.7, 0], [0.35, 0.26], [-0.6, 0.26]], 0, 0.26, oscuro(c, 0.35), { lado: c }); m.caja(-0.03, -0.03, 0.2, 0.06, 0.06, 1.3, '#7c5a40'); m.recorte([[0.06, 0.4], [0.62, 0.45], [0.06, 1.45]], -0.01, 0.015, '#fdf6e4'); } },
    globo: { aire: 1, def: { w: 1, d: 1 }, hace: globo }, nube: { aire: 1, plana: 1, def: { w: 3, d: 0.2 }, hace: (m, o) => { const w = o.w; m.recorte([[-0.5, 0], [0.5, 0], [0.52, 0.1], [0.4, 0.19], [0.28, 0.2], [0.2, 0.32], [0.04, 0.38], [-0.12, 0.33], [-0.2, 0.22], [-0.34, 0.24], [-0.47, 0.16], [-0.53, 0.07]].map(([a, b]) => [a * w, b * w]), -0.04, 0.04, '#fdfdfb', { lado: '#e6edf2' }); } },
    molino: { def: { w: 1, d: 1 }, hace: (m, o) => { const c = o.color || '#e9d8b4', p = (r, z) => disco(0, 0, r, r, 8).map(([a, b]) => [a, b, z]), A = p(0.62, 0), B = p(0.4, 2.2); A.forEach((a, i) => { const j = (i + 1) % 8, q = (i + 0.5) / 8 * 2 * Math.PI; m.cara([a, A[j], B[j], B[i]], [Math.cos(q), Math.sin(q), 0.1], c, 0, 0.45, 2.2); m.tri([B[i][0] * 1.2, B[i][1] * 1.2, 2.2], [B[j][0] * 1.2, B[j][1] * 1.2, 2.2], [0, 0, 2.85], [Math.cos(q) * 0.75, Math.sin(q) * 0.75, 0.6], o.techo || '#8c4a3a'); }); puerta(m, { n: [0, 1, 0], P: (u, k, z) => [u - 0.2, 0.585 + k - z * 0.09, z] }, 0, 0, 0.4, 0.7, '#6b4335'); }, gira: { z: 2.15, y: 0.62, vel: 0.22, hace: (m, o) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = ([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]; m.recorte([[-0.03, 0], [0.03, 0], [0.03, 1.35], [-0.03, 1.35]].map(g), 0, 0.04, '#7c5a40'); m.recorte([[0.03, 0.3], [0.3, 0.34], [0.3, 1.3], [0.03, 1.3]].map(g), 0.01, 0.03, '#fdf6e4'); } m.recorte(disco(0, 0, 0.1, 0.1, 10), 0, 0.08, '#c8553d'); } } },
  };
  for (const [k, v] of Object.entries(V)) C[k] = { vehiculo: 1, ...v, def: { w: v.largo, d: v.ancho, color: { auto: '#c8553d', camioneta: '#4b7fa8', autobus: '#3f9a8c', camion: '#e8a33d' }[k] }, hace: v.hace };
  C.persona = { persona: 1, def: { w: 0.3, d: 0.1 } };

  window.MaquetaPiezas = { Malla, Atlas, MAT, CAMPOS, CATALOGO: C, caras, disco, redondo, ventana, puerta, bola, faros, PARED, ANIMALES, persona, rueda, azar, rgb, hex, mezcla, oscuro, claro, clamp, lerp, rasgado, mancha };
})();
