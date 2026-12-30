// Retro 3D · personas realistas para el modo cine. Cada persona es un cuerpo de una sola pieza esculpido con volúmenes
// suaves (campos de distancia) y convertido en malla; la piel se dobla con pesos en cuello, hombros, codos, muñecas,
// cintura, cadera, rodillas y tobillos. La cara tiene cuencas, nariz, labios, párpados que parpadean, ojos con iris y una
// mandíbula que se abre al hablar; el pelo, la barba y los gorros tienen volumen; las manos tienen dedos.
// Usa el esqueleto y las acciones de figuras.js. Miran hacia +x; su derecha es +y; arriba es +z. Medidas en metros.
(function () {
  'use strict';
  const { sin, cos, PI, min, max, abs, sqrt, hypot, exp, atan2, acos, ceil } = Math;
  const Q = window.Retro, { cadena, tras, rotY, por, rgb, clamp, lerp, Malla, CAPA, I4 } = Q;
  const sign = Math.sign, suave = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, paso = (a, b, x) => suave((x - a) / (b - a));
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const ruido = (x, y, z) => { const v = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };

  // ── Huesos: los 15 del esqueleto de figuras.js y 5 de la cara ──
  const HUESOS = ['cadera', 'musloD', 'canillaD', 'pieD', 'musloI', 'canillaI', 'pieI', 'torso', 'cabeza', 'brazoD', 'anteD', 'manoD', 'brazoI', 'anteI', 'manoI', 'mandibula', 'comisuraD', 'comisuraI', 'cejaD', 'cejaI'];
  const NB = HUESOS.length, PADRE = [-1, 0, 1, 2, 0, 4, 5, 0, 7, 7, 9, 10, 7, 12, 13, 8, 8, 8, 8, 8];
  const HIJOS = HUESOS.map((_, i) => PADRE.map((p, j) => (p === i && j < 15 ? j : -1)).filter((j) => j >= 0));
  const MEZCLA = [0, 0.065, 0.045, 0.03, 0.065, 0.045, 0.03, 0.07, 0.045, 0.05, 0.04, 0.022, 0.05, 0.04, 0.022];   // ancho de la articulación con el padre
  const RADIAL = [0, 0.125, 0.075, 0.09, 0.125, 0.075, 0.09, 0.32, 0.075, 0.075, 0.062, 0.045, 0.075, 0.062, 0.045];   // qué tan lejos del eje del hijo aún se dobla con él
  const ARRIBA = new Set([7, 8]);   // el torso y la cabeza nacen hacia arriba; lo demás, hacia abajo

  // ── Volúmenes con su distancia (negativa por dentro) ──
  const smin = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  function elip(c, r) {
    const [cx, cy, cz] = c, [rx, ry, rz] = r;
    return { f: (x, y, z) => { const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = sqrt(px * px + py * py + pz * pz), qx = px / rx, qy = py / ry, qz = pz / rz, k1 = sqrt(qx * qx + qy * qy + qz * qz); return k1 < 1e-12 ? -min(rx, ry, rz) : k0 * (k0 - 1) / k1; }, bb: [cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz] };
  }
  function esfera(c, r) { const [cx, cy, cz] = c; return { f: (x, y, z) => hypot(x - cx, y - cy, z - cz) - r, bb: [cx - r, cy - r, cz - r, cx + r, cy + r, cz + r] }; }
  function cono(a, b, r1, r2) {   // de a (radio r1) a b (radio r2), con las puntas redondas
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, sr = sign(rr) * rr * rr;
    return {
      f: (x, y, z) => {
        const px = x - a[0], py = y - a[1], pz = z - a[2], yy = px * bx + py * by + pz * bz, zz = yy - l2, wx = px * l2 - bx * yy, wy = py * l2 - by * yy, wz = pz * l2 - bz * yy, x2 = wx * wx + wy * wy + wz * wz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = sr * x2;
        if (sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
        if (sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
        return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
      },
      bb: [min(a[0] - r1, b[0] - r2), min(a[1] - r1, b[1] - r2), min(a[2] - r1, b[2] - r2), max(a[0] + r1, b[0] + r2), max(a[1] + r1, b[1] + r2), max(a[2] + r1, b[2] + r2)],
    };
  }
  function caja(c, h, r) { const [cx, cy, cz] = c, [hx, hy, hz] = h; return { f: (x, y, z) => { const qx = abs(x - cx) - hx, qy = abs(y - cy) - hy, qz = abs(z - cz) - hz; return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r; }, bb: [cx - hx - r, cy - hy - r, cz - hz - r, cx + hx + r, cy + hy + r, cz + hz + r] }; }
  function aro(c, R, r) { const [cx, cy, cz] = c; return { f: (x, y, z) => hypot(hypot(x - cx, y - cy) - R, z - cz) - r, bb: [cx - R - r, cy - R - r, cz - r, cx + R + r, cy + R + r, cz + r] }; }
  function disco(c, R, h) { const [cx, cy, cz] = c; return { f: (x, y, z) => max(hypot(x - cx, y - cy) - R, abs(z - cz) - h), bb: [cx - R, cy - R, cz - h, cx + R, cy + R, cz + h] }; }

  // ── Un campo: piezas de piel (unión suave o resta) y capas encima (ropa, zapatos, pelo…). Cada pieza vive en el marco de su hueso ──
  function campo(P, capas, marcos) {
    const bs = [...new Set(P.map((p) => p.b))], lx = new Float64Array(NB), ly = new Float64Array(NB), lz = new Float64Array(NB), d = new Float64Array(P.length), lb = new Float64Array(P.length), st = new Int32Array(P.length), piel = P.map((p, i) => (p.piel ? i : -1)).filter((i) => i >= 0);
    let sello = 0;
    const evalua = (x, y, z) => {   // marcos locales y, de cada pieza, la distancia a su caja (nunca mayor que la real)
      sello++;
      for (const b of bs) { const m = marcos && marcos[b]; if (!m) { lx[b] = x; ly[b] = y; lz[b] = z; } else { lx[b] = m[0] * x + m[4] * y + m[8] * z + m[12]; ly[b] = m[1] * x + m[5] * y + m[9] * z + m[13]; lz[b] = m[2] * x + m[6] * y + m[10] * z + m[14]; } }
      for (let i = 0; i < P.length; i++) { const B = P[i].bb, b = P[i].b, X = lx[b], Y = ly[b], Z = lz[b], dx = X < B[0] ? B[0] - X : X > B[3] ? X - B[3] : 0, dy = Y < B[1] ? B[1] - Y : Y > B[4] ? Y - B[4] : 0, dz = Z < B[2] ? B[2] - Z : Z > B[5] ? Z - B[5] : 0; lb[i] = sqrt(dx * dx + dy * dy + dz * dz); }
    };
    const D = (i) => { if (st[i] === sello) return d[i]; st[i] = sello; const p = P[i], b = p.b; return (d[i] = p.f(lx[b], ly[b], lz[b])); };
    const dPiel = () => {   // primero la pieza más cercana: con eso, las lejanas se saltan
      let j = -1, m = 1e9; for (const i of piel) if (P[i].op > 0 && lb[i] < m) { m = lb[i]; j = i; }
      if (j < 0) return 1e9; let s = D(j);
      for (const i of piel) { if (i === j) continue; const p = P[i]; if (p.op > 0) { if (lb[i] > s + p.k) continue; s = smin(s, D(i), p.k); } else { if (s > p.k - lb[i]) continue; s = smax(s, -D(i), p.k); } }
      return s;
    };
    const dCapa = (c, tope) => {
      let s = 1e9;
      for (const q of c.partes) {
        const t = q.t == null ? c.t : q.t, l = lb[q.i] - t;
        if (q.resta) { const k = q.k || 0.002; if (s > k - l) continue; s = smax(s, -(D(q.i) - t), k); continue; }
        if (l > s + c.k || l > tope + c.k) continue;
        let v = D(q.i) - t; if (q.cut) { const b = P[q.i].b; v = smax(v, q.cut(lx[b], ly[b], lz[b]), 0.005); } s = smin(s, v, c.k);
      }
      return s;
    };
    const f = (x, y, z) => { evalua(x, y, z); let s = dPiel(); for (const c of capas) { const v = dCapa(c, s); if (v < s) s = v; } return s; };
    const hayPiel = piel.some((i) => P[i].op > 0);
    const quien = (x, y, z) => {
      evalua(x, y, z);
      let bi = -1, bd = 1e9; for (let i = 0; i < P.length; i++) if (P[i].op > 0 && !P[i].nohueso && (P[i].piel || !hayPiel) && lb[i] < bd) { const v = D(i); if (v < bd) { bd = v; bi = i; } }
      let k = -1;
      for (let j = capas.length - 1; j >= 0 && k < 0; j--) for (const q of capas[j].partes) {
        if (q.resta) continue; const pz = P[q.i], tt = q.t == null ? capas[j].t : q.t;
        if (pz.piel ? q.i !== bi : D(q.i) - tt > 0.004) continue;
        if (q.cut && q.cut(lx[pz.b], ly[pz.b], lz[pz.b]) > 0) continue;
        if (capas[j].hueco && pz.b === 7 && capas[j].hueco(lx[7], ly[7], lz[7]) > 0) break;
        k = j; break;
      }
      return { capa: k, pieza: bi, b: bi >= 0 ? P[bi].b : 0 };
    };
    return { f, quien, dist: D, lx, ly, lz };
  }

  // ── De campo a malla («surface nets»): un vértice por celda que cruza la superficie, cuadros entre celdas vecinas.
  //    Solo se calcula cerca de la superficie: primero una rejilla gruesa, luego la fina donde hace falta ──
  function mallar(f, bb, h) {
    const x0 = bb[0] - 2 * h, y0 = bb[1] - 2 * h, z0 = bb[2] - 2 * h, nx = ceil((bb[3] - bb[0]) / h) + 5, ny = ceil((bb[4] - bb[1]) / h) + 5, nz = ceil((bb[5] - bb[2]) / h) + 5;
    const N = nx * ny * nz, V = new Float32Array(N), hecho = new Uint8Array(N), id = (i, j, k) => i + nx * (j + ny * k);
    const B = 4, bx = ceil((nx - 1) / B), by = ceil((ny - 1) / B), bz = ceil((nz - 1) / B), gx = bx + 1, gy = by + 1, G = new Float32Array(gx * gy * (bz + 1));
    for (let k = 0; k <= bz; k++) for (let j = 0; j <= by; j++) for (let i = 0; i <= bx; i++) { const I = min(i * B, nx - 1), J = min(j * B, ny - 1), K = min(k * B, nz - 1), v = f(x0 + I * h, y0 + J * h, z0 + K * h), q = id(I, J, K); G[i + gx * (j + gy * k)] = v; V[q] = v; hecho[q] = 1; }
    const umbral = B * h * 0.866 * 1.4;
    for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
      let mn = 1e9, neg = 0; for (let c = 0; c < 8; c++) { const v = G[(i + (c & 1)) + gx * ((j + ((c >> 1) & 1)) + gy * (k + ((c >> 2) & 1)))]; if (abs(v) < mn) mn = abs(v); if (v < 0) neg++; }
      const I0 = i * B, I1 = min(I0 + B, nx - 1), J0 = j * B, J1 = min(J0 + B, ny - 1), K0 = k * B, K1 = min(K0 + B, nz - 1);
      if ((neg === 0 || neg === 8) && mn > umbral) { const s = neg ? -1e3 : 1e3; for (let kk = K0; kk <= K1; kk++) for (let jj = J0; jj <= J1; jj++) for (let ii = I0; ii <= I1; ii++) { const q = id(ii, jj, kk); if (!hecho[q]) V[q] = s; } }
      else for (let kk = K0; kk <= K1; kk++) for (let jj = J0; jj <= J1; jj++) for (let ii = I0; ii <= I1; ii++) { const q = id(ii, jj, kk); if (!hecho[q]) { V[q] = f(x0 + ii * h, y0 + jj * h, z0 + kk * h); hecho[q] = 1; } }
    }
    const mx = nx - 1, my = ny - 1, Cid = new Int32Array(mx * my * (nz - 1)).fill(-1), pos = [], AR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], vv = new Float64Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
      let neg = 0; for (let c = 0; c < 8; c++) { const v = V[id(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; vv[c] = v; if (v < 0) neg++; }
      if (neg === 0 || neg === 8) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of AR) { const va = vv[a], vb = vv[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++; }
      Cid[i + mx * (j + my * k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
    }
    const tri = [], ci = (i, j, k) => Cid[i + mx * (j + my * k)], d2 = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
    const cuad = (a, b, c, e, s) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; if (!s) { const t = b; b = e; e = t; } if (d2(a, c) < d2(b, e)) tri.push(a, b, c, a, c, e); else tri.push(a, b, e, b, c, e); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s0 = V[id(i, j, k)] < 0;
      if ((V[id(i + 1, j, k)] < 0) !== s0) cuad(ci(i, j - 1, k - 1), ci(i, j, k - 1), ci(i, j, k), ci(i, j - 1, k), s0);
      if ((V[id(i, j + 1, k)] < 0) !== s0) cuad(ci(i - 1, j, k - 1), ci(i - 1, j, k), ci(i, j, k), ci(i, j, k - 1), s0);
      if ((V[id(i, j, k + 1)] < 0) !== s0) cuad(ci(i - 1, j - 1, k), ci(i, j - 1, k), ci(i, j, k), ci(i - 1, j, k), s0);
    }
    return { P: new Float32Array(pos), T: new Uint32Array(tri), n: pos.length / 3 };
  }
  function normalesMalla(M) { const P = M.P, T = M.T, N = new Float32Array(P.length); for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; } } for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
  function normales(f, P, h) { const n = P.length / 3, N = new Float32Array(P.length), e = h * 0.4; for (let v = 0; v < n; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hypot(gx, gy, gz) || 1; N[v * 3] = gx / l; N[v * 3 + 1] = gy / l; N[v * 3 + 2] = gz / l; } return N; }
  function suaviza(M, veces, fijo) {   // acerca cada vértice al promedio de sus vecinos: quita la escalera de la rejilla
    const n = M.n, P = M.P, T = M.T, vec = Array.from({ length: n }, () => new Set());
    for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2]; vec[a].add(b).add(c); vec[b].add(a).add(c); vec[c].add(a).add(b); }
    for (let r = 0; r < veces; r++) { const Pn = P.slice(); for (let v = 0; v < n; v++) { if (fijo && fijo(v)) continue; let sx = 0, sy = 0, sz = 0, k = 0; for (const u of vec[v]) { sx += P[u * 3]; sy += P[u * 3 + 1]; sz += P[u * 3 + 2]; k++; } if (!k) continue; Pn[v * 3] = lerp(P[v * 3], sx / k, 0.5); Pn[v * 3 + 1] = lerp(P[v * 3 + 1], sy / k, 0.5); Pn[v * 3 + 2] = lerp(P[v * 3 + 2], sz / k, 0.5); } P.set(Pn); }
  }

  function bordes(M, atr, tipo) {   // donde cambia el material, mezcla el color con los vecinos: borde suave en vez de dientes
    const vec = Array.from({ length: M.n }, () => []), T = M.T;
    for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3]; if (tipo[a] !== tipo[b]) { vec[a].push(b); vec[b].push(a); } }
    const nuevo = atr.map((q) => q.slice());
    for (let v = 0; v < M.n; v++) if (vec[v].length) { const L = [v, ...new Set(vec[v])]; for (let k = 0; k < 3; k++) nuevo[v][k] = L.reduce((s, u) => s + atr[u][k], 0) / L.length; }
    return nuevo;
  }

  // ── Matrices ──
  const inv = (m) => { const r = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1]; r[12] = -(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]); r[13] = -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]); r[14] = -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14]); return r; };
  const ap = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  const apn = (m, x, y, z) => { const a = m[0] * x + m[4] * y + m[8] * z, b = m[1] * x + m[5] * y + m[9] * z, c = m[2] * x + m[6] * y + m[10] * z, l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  const cajaMundo = (P, R) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of P) { const m = R ? R[p.b] : null, e = p.extra == null ? 0.025 : p.extra; for (let c = 0; c < 8; c++) { const x = c & 1 ? p.bb[3] + e : p.bb[0] - e, y = c & 2 ? p.bb[4] + e : p.bb[1] - e, z = c & 4 ? p.bb[5] + e : p.bb[2] - e, q = m ? ap(m, x, y, z) : [x, y, z]; for (let i = 0; i < 3; i++) { b[i] = min(b[i], q[i]); b[i + 3] = max(b[i + 3], q[i]); } } } return b; };

  // ── Datos de la persona ──
  const COMPLEXION = { normal: [1, 1, 0], delgada: [0.88, 0.88, 0], fuerte: [1.12, 1.2, 0], gorda: [1.2, 1.18, 1] };
  const norm = (o) => ({ piel: '#e0ac88', colorPelo: '#3a2618', ropa: 'camiseta', color: '#3c78c8', color2: '#f0f0f0', pantalon: '#3a4258', botas: '#3a2a20', ojos: '#5a3a22', pelo: 'corto', ...o });
  const hex = (c, d) => rgb(/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : d);
  const MAT = (c, t, brillo, u = 0, v = 0) => [c[0], c[1], c[2], u, v, CAPA[t] == null ? 0 : CAPA[t], min(0.45, brillo * 0.45)];

  // ── Cuerpo: piezas en el marco de cada hueso ──
  function cuerpo(o, K) {
    const [an, gr, go] = COMPLEXION[o.complexion] || COMPLEXION.normal, f = o.silueta === 'curva', P = [], nom = {};
    const pon = (n, b, prim, k = 0.02, x = {}) => { nom[n] = P.length; P.push({ n, b, f: prim.f, bb: prim.bb, k, op: x.op || 1, piel: !x.capa, ...x }); };
    // cadera (0): el origen está a la altura de las articulaciones de las piernas
    pon('cad', 0, elip([-0.005, 0, 0.035], [0.1 + go * 0.02, 0.15 * an * (f ? 1.1 : 1), 0.1]), 0);
    for (const s of [1, -1]) pon('glu' + s, 0, elip([-0.05, s * 0.06 * an, -0.025], [0.07 * (f ? 1.12 : 1), 0.072 * (f ? 1.08 : 1), 0.085]), 0.03);
    pon('vien', 0, elip([0.035, 0, 0.06], [0.075 + go * 0.05, 0.12 * an, 0.075]), 0.03);
    pon('entre', 0, elip([0.005, 0, -0.055], [0.055, 0.07, 0.05]), 0.02);
    // torso (7): de la cintura al cuello; hombros a 0.41
    const fs = f ? 0.9 : 1;
    pon('cint', 7, elip([0, 0, 0.06], [0.092 + go * 0.04, 0.13 * an * (f ? 0.88 : 1) + go * 0.03, 0.11]), 0.04);
    pon('abd', 7, elip([0.03 + go * 0.035, 0, 0.1 + go * 0.02], [0.08 + go * 0.07, 0.115 * an + go * 0.035, 0.1 + go * 0.03]), 0.04);
    pon('torax', 7, elip([-0.005, 0, 0.27], [0.1, 0.13 * an * fs, 0.155]), 0.05);
    for (const s of [1, -1]) {
      if (f) pon('pecho' + s, 7, elip([0.068, s * 0.066, 0.282], [0.058, 0.062, 0.058]), 0.035);
      else pon('pecho' + s, 7, elip([0.052, s * 0.062 * an, 0.305], [0.05 * gr, 0.075, 0.055]), 0.03);
      pon('omo' + s, 7, elip([-0.055, s * 0.072 * an, 0.32], [0.055, 0.08, 0.09]), 0.04);
    }
    for (const s of [1, -1]) pon('trap' + s, 7, cono([-0.012, s * 0.035, 0.455], [-0.012, s * 0.15 * an * fs, 0.405], 0.045, 0.04), 0.05);
    pon('cuello', 7, cono([0, 0, 0.37], [0.008, 0, 0.555], 0.059 * (f ? 0.9 : 1), 0.054 * (f ? 0.86 : 1)), 0.04);
    if (!f) pon('nuez', 7, elip([0.052, 0, 0.525], [0.01, 0.011, 0.014]), 0.01);
    // brazos (9, 10 · 12, 13): el hombro en el origen, el brazo hacia −z
    for (const [s, bb, ba] of [[1, 9, 10], [-1, 12, 13]]) {
      pon('delt' + s, bb, elip([0, s * 0.004, -0.046], [0.047 * gr * fs, 0.043 * gr * fs, 0.07]), 0.03);
      pon('brazo' + s, bb, cono([0, 0, -0.01], [0, 0, -0.27], 0.04 * gr * fs, 0.035 * gr * fs), 0.03);
      pon('bic' + s, bb, elip([0.014, 0, -0.13], [0.042 * gr * fs, 0.04 * gr * fs, 0.1]), 0.025);
      pon('codo' + s, ba, esfera([-0.01, 0, 0], 0.036 * gr * fs), 0.02);
      pon('ante' + s, ba, cono([0, 0, 0], [0, 0, -0.235], 0.039 * gr * fs, 0.025 * gr * fs), 0.025);
      pon('antm' + s, ba, elip([0, 0, -0.07], [0.039 * gr * fs, 0.043 * gr * fs, 0.085]), 0.025);
    }
    // piernas (1, 2, 3 · 4, 5, 6)
    const bajoFalda = o.ropa === 'vestido' || !!o.falda || ['abrigo', 'bata', 'tunica'].includes(o.ropa), gm = bajoFalda ? gr * 0.85 : gr;
    for (const [s, m, c, p] of [[1, 1, 2, 3], [-1, 4, 5, 6]]) {
      pon('muslo' + s, m, cono([0, 0, 0.02], [0, 0, -0.43], 0.085 * gm, 0.05 * gr), 0.04);
      pon('cuad' + s, m, elip([0.018, 0, -0.17], [0.072 * gm, 0.07 * gm, 0.17]), 0.03);
      if (f && !bajoFalda) pon('cadf' + s, m, elip([-0.005, s * 0.022, -0.06], [0.075, 0.078, 0.11]), 0.04);
      pon('rod' + s, c, esfera([0.018, 0, 0], 0.048 * gr), 0.03);
      pon('can' + s, c, cono([0, 0, 0], [0, 0, -0.37], 0.048 * gr, 0.032 * gr), 0.03);
      pon('gem' + s, c, elip([-0.022, 0, -0.12], [0.05 * gr, 0.048 * gr, 0.1]), 0.03);
      pon('tob' + s, p, esfera([0, 0, -0.005], 0.033), 0.02);
      pon('pie' + s, p, caja([0.045, 0, -0.055], [0.1, 0.038, 0.02], 0.018), 0.02);
      // zapato: capa propia
      pon('zap' + s, p, caja([0.048, 0, -0.051], [0.114, 0.043, 0.027], 0.022), 0, { capa: 1 });
      pon('zapt' + s, p, esfera([-0.004, 0, -0.012], 0.043), 0, { capa: 1 });
    }
    return { P, nom, an, gr, go, f };
  }
  const cuelloRopa = (z0) => (x, y, z) => z - (z0 + 11 * y * y + 0.035 * paso(0.02, -0.04, x)), sobre = (z0) => (x, y, z) => z0 - z, bajo = (z0) => (x, y, z) => z - z0, ambos = (a, b) => (x, y, z) => max(a(x, y, z), b(x, y, z));
  const vee = (z0, w0, k) => (x, y, z) => (x > 0 && z > z0 ? w0 + (z - z0) * k - abs(y) : -1);

  // ── Ropa: capas de adentro hacia afuera ──
  function ropa(o, C) {
    const { P, nom } = C, cap = [], n = (l) => l.map((q) => nom[q]).filter((i) => i != null);
    const L = (nombre, t, k, mat, cubre, extra = []) => { const partes = []; for (const [ns, cut] of cubre) for (const i of n(ns)) partes.push({ i, cut }); for (const [nm, cut, t2] of extra) partes.push({ i: nom[nm], cut, t: t2 == null ? 0 : t2 }); cap.push({ nombre, t, k, mat, partes }); };
    const extra = (nm, b, prim, x = {}) => { nom[nm] = P.length; P.push({ n: nm, b, f: prim.f, bb: prim.bb, k: 0, op: 1, piel: false, capa: 1, ...x }); };
    const PELVIS = ['cad', 'glu1', 'glu-1', 'vien', 'entre'], TORSO = ['cint', 'abd', 'torax', 'pecho1', 'pecho-1', 'omo1', 'omo-1', 'trap1', 'trap-1'];
    const BRAZOS = ['delt1', 'brazo1', 'bic1', 'delt-1', 'brazo-1', 'bic-1'], ANTES = ['codo1', 'ante1', 'antm1', 'codo-1', 'ante-1', 'antm-1'];
    const MUSLOS = ['muslo1', 'cuad1', 'cadf1', 'muslo-1', 'cuad-1', 'cadf-1'], CANILLAS = ['rod1', 'can1', 'gem1', 'rod-1', 'can-1', 'gem-1'];
    const r = o.ropa, c1 = hex(o.color, '#3c78c8'), c2 = hex(o.color2, '#f0f0f0'), cp = hex(o.pantalon, '#3a4258'), tela = (c, b = 0.05) => () => MAT(c, 'tela', b);
    const faldaCol = /^#/.test(o.falda || '') ? hex(o.falda) : c1, conFalda = r === 'vestido' || !!o.falda;
    // pantalón (u overol)
    if (!conFalda) L('pantalon', 0.0055, 0.03, tela(r === 'overol' ? c1 : r === 'traje' ? c1 : cp, 0.05), [[PELVIS, bajo(0.1)], [MUSLOS, null], [CANILLAS, sobre(-0.355)]]);
    const camiseta = (col, mangas, patron) => L('camiseta', 0.006, 0.035, patron || tela(col), [[TORSO, cuelloRopa(0.41)], [['cuello'], cuelloRopa(0.41)], [['cad', 'vien'], sobre(0.0)], [BRAZOS, mangas === 'larga' ? null : sobre(-0.115)], ...(mangas === 'larga' ? [[ANTES, sobre(-0.215)]] : [])]);
    const camisa = (col) => { extra('cuellocam', 7, aro([0.008, 0, 0.432], 0.064, 0.0075)); const cc = ambos(cuelloRopa(0.43), vee(0.38, 0.003, 0.5)); L('camisa', 0.006, 0.035, tela(col, 0.06), [[TORSO, cc], [['cuello'], cc], [['cad', 'vien'], sobre(0.0)], [BRAZOS, null], [ANTES, sobre(-0.215)]], [['cuellocam', vee(0.4, 0.004, 0.6)]]); };
    const chaqueta = (col, t, v, mat, largo) => { const cn = cuelloRopa(0.44); L('chaqueta', t, 0.028, mat || tela(col, 0.06), [[TORSO, cn], [['cuello'], cn], [['cad', 'vien', 'glu1', 'glu-1'], sobre(largo == null ? -0.07 : largo)], [BRAZOS, null], [ANTES, sobre(-0.205)]]); if (v) cap[cap.length - 1].hueco = vee(v[0], v[1], v[2]); };
    const rayas = () => { const a = c1, b = c2; return (lx, ly, lz, w) => MAT(Math.floor(w[2] / 0.034) % 2 ? a : b, 'tela', 0.05); };
    const arlequin = () => (lx, ly, lz, w) => MAT((Math.floor((w[1] + w[2]) / 0.06) + Math.floor((w[2] - w[1]) / 0.06)) % 2 ? c1 : c2, 'tela', 0.05);
    if (r === 'camiseta' || r === 'arlequin' || r === 'rayas' || !['sin_camisa', 'camisa', 'uniforme', 'sudadera', 'chaqueta', 'cuero', 'traje', 'abrigo', 'bata', 'tunica', 'armadura', 'chaleco', 'tactico', 'overol', 'vestido', 'ruana'].includes(r)) camiseta(c1, 'corta', r === 'rayas' ? rayas() : r === 'arlequin' ? arlequin() : null);
    else if (r === 'camisa' || r === 'uniforme') camisa(c1);
    else if (r === 'sudadera') { extra('gorro_suda', 7, elip([-0.07, 0, 0.445], [0.05, 0.11, 0.045])); L('sudadera', 0.011, 0.035, tela(c1, 0.03), [[TORSO, null], [['cuello'], cuelloRopa(0.43)], [['cad', 'vien', 'glu1', 'glu-1'], sobre(-0.05)], [BRAZOS, null], [ANTES, sobre(-0.22)]], [['gorro_suda', null]]); }
    else if (r === 'chaqueta' || r === 'cuero') { camiseta(c2, 'corta'); chaqueta(c1, 0.012, [0.25, 0.004, 0.3], r === 'cuero' ? () => MAT(c1, 'liso', 0.38) : null); }
    else if (r === 'traje') { const camisaB = o.color2 && o.color2 !== '#f0f0f0' ? c2 : rgb('#f2f0ea'); camisa(camisaB); extra('corbata', 7, caja([0.112, 0, 0.3], [0.004, 0.011, 0.11], 0.003)); L('corbata', 0, 0.01, () => MAT(o.color2 && o.color2 !== '#f0f0f0' ? oscuro3(c1) : rgb('#7a1e2c'), 'tela', 0.15), [], [['corbata', null]]); chaqueta(c1, 0.013, [0.17, 0.006, 0.34]); }
    else if (r === 'abrigo' || r === 'bata' || r === 'tunica') { if (r !== 'tunica') camiseta(c2, 'larga'); const l = r === 'tunica' ? -0.7 : r === 'bata' ? -0.52 : -0.5; extra('faldon', 0, cono([0, 0, 0.02], [0, 0, l - 0.2], 0.165 * C.an, (r === 'tunica' ? 0.23 : 0.25) * C.an), { falda: 1 }); chaqueta(c1, 0.015, r === 'tunica' ? null : [0.25, 0.004, 0.3]); cap[cap.length - 1].partes.push({ i: nom.faldon, t: 0, cut: sobre(l) }); }
    else if (r === 'armadura') { camiseta(c2, 'larga'); chaqueta(c1, 0.022, null, () => MAT(c1, 'metal', 0.9)); }
    else if (r === 'chaleco' || r === 'tactico') { camisa(c2); L('chaleco', r === 'tactico' ? 0.022 : 0.013, 0.04, tela(c1, 0.05), [[TORSO, cuelloRopa(0.42)], [['cuello'], cuelloRopa(0.42)], [['cad', 'vien'], sobre(-0.02)]]); cap[cap.length - 1].hueco = vee(0.22, 0.01, 0.45); }
    else if (r === 'overol') { camiseta(c2, 'corta'); L('peto', 0.009, 0.03, tela(c1), [[['cint', 'abd', 'torax'], (x, y, z) => (x > 0.02 ? z - 0.32 : z - 0.12)]]); }
    else if (r === 'vestido') camiseta(c1, 'corta');
    else if (r === 'ruana') { camiseta(c2, 'larga'); extra('ruana', 7, elip([0, 0, 0.3], [0.17, 0.36 * C.an, 0.25])); L('ruana', 0, 0.02, (lx, ly, lz, w) => MAT(abs(w[1]) % 0.12 < 0.02 ? c2 : c1, 'tela', 0.04), [], [['ruana', ambos(sobre(0.05), (x, y, z) => -hypot(x, y) + 0.05)]]); }
    if (conFalda) { extra('falda', 0, cono([0, 0, 0.06], [0, 0, -0.62], 0.15 * C.an, 0.27 * C.an), { falda: 1 }); L('falda', 0, 0.03, tela(faldaCol), [[['cad', 'vien', 'glu1', 'glu-1'], bajo(0.1)]], [['falda', sobre(-0.42)]]); }
    if (o.bufanda) { const c = hex(o.bufanda, '#c83c3c'); extra('bufanda', 7, aro([0.005, 0, 0.43], 0.068, 0.026)); L('bufanda', 0, 0.01, tela(c), [], [['bufanda', null]]); }
    if (o.mochila) { const c = hex(o.mochila, '#c84c3c'); extra('mochila', 7, caja([-0.175, 0, 0.24], [0.055, 0.12, 0.16], 0.035)); L('mochila', 0, 0.01, tela(c, 0.12), [], [['mochila', null]]); }
    if (o.hombreras) { for (const s of [1, -1]) extra('hombrera' + s, 7, elip([0, s * 0.2, 0.43], [0.08, 0.075, 0.05])); L('hombreras', 0, 0.01, () => MAT(claro3(c1), 'metal', 0.9), [], [['hombrera1', null], ['hombrera-1', null]]); }
    const cz = hex(o.botas, '#3a2a20'); L('zapatos', 0, 0.03, (lx, ly, lz) => MAT(lz < -0.07 ? mix3(cz, [0.08, 0.07, 0.06], 0.6) : cz, 'liso', 0.42), [], [['zap1', bajo(0.012)], ['zapt1', bajo(0.012)], ['zap-1', bajo(0.012)], ['zapt-1', bajo(0.012)]]);
    return cap;
  }
  const oscuro3 = (c) => c.map((v) => v * 0.7), claro3 = (c) => c.map((v) => min(1, v * 1.25 + 0.05));

  // ── Cabeza: en su marco (origen arriba del cuello), sin escala ──
  const BAJA = -0.022, OJO = [0.0835, 0.031, 0.157], R_OJO = 0.0122, BISAGRA = [0.0, 0, 0.12], BOCA = 0.0765;
  function cabeza(o) {
    const f = o.silueta === 'curva' || o.edad === 'nino', ni = o.edad === 'nino', P = [], nom = {}, pon = (n, prim, k = 0.02, x = {}) => { nom[n] = P.length; P.push({ n, b: 8, f: prim.f, bb: prim.bb, k, op: x.op || 1, piel: !x.capa, ...x }); }, resta = { op: -1 };
    pon('craneo', elip([0, 0, 0.165], [0.098, 0.076, 0.1]), 0);
    pon('frente', elip([0.045, 0, 0.195], [0.055, 0.066, 0.06]), 0.03);
    pon('maxilar', elip([0.053, 0, 0.115], [0.048, 0.058, 0.06]), 0.03);
    for (const s of [1, -1]) { pon('mejilla' + s, elip([0.058, s * 0.043, 0.11], [0.032, 0.028, 0.034]), 0.03); pon('sien' + s, elip([0.045, s * 0.06, 0.178], [0.04, 0.02, 0.035]), 0.03); }
    pon('mandib', elip([0.04, 0, 0.075], [0.055, 0.058 * (f ? 0.92 : 1), 0.042]), 0.03);
    for (const s of [1, -1]) pon('angulo' + s, elip([0.005, s * 0.048 * (f ? 0.94 : 1), 0.085], [0.035, 0.02, 0.035 * (f ? 0.85 : 1)]), 0.03);
    pon('menton', elip([0.082, 0, 0.049], [0.021, 0.026 * (f ? 0.85 : 1), 0.02]), 0.02);
    for (const s of [1, -1]) pon('pomulo' + s, elip([0.072, s * 0.046, 0.135], [0.024, 0.02, 0.015]), 0.02);
    pon('arco', cono([0.087, -0.04, 0.174], [0.087, 0.04, 0.174], f ? 0.008 : 0.0095, f ? 0.008 : 0.0095), 0.02);
    for (const s of [1, -1]) pon('cuenca' + s, elip([0.095, s * 0.031, 0.158], [0.014, 0.018, 0.0115]), 0.01, resta);
    pon('puente', cono([0.097, 0, 0.162], [ni ? 0.111 : 0.115, 0, 0.118], 0.006, f ? 0.0075 : 0.0085), 0.012);
    pon('punta', esfera([ni ? 0.11 : 0.114, 0, 0.1135], ni ? 0.0078 : f ? 0.0088 : 0.0096), 0.008);
    for (const s of [1, -1]) pon('aleta' + s, esfera([0.103, s * 0.0112, 0.1095], 0.0071), 0.006);
    for (const s of [1, -1]) pon('fosa' + s, esfera([0.11, s * 0.0062, 0.1025], 0.0032), 0.002, resta);
    pon('bigotera', elip([0.093, 0, 0.09], [0.013, 0.023, 0.013]), 0.015);
    pon('labioS', elip([0.0995, 0, 0.081], [0.0068, 0.0205, 0.0052 * (f ? 1.2 : 1)]), 0.006);
    pon('labioI', elip([0.097, 0, 0.0718], [0.0075, 0.0185, 0.0058 * (f ? 1.22 : 1)]), 0.006);
    pon('boca', elip([0.101, 0, BOCA], [0.014, 0.0212, 0.0009]), 0.0015, resta);
    pon('cavidad', elip([0.074, 0, BOCA], [0.022, 0.02, 0.011]), 0.004, resta);
    for (const s of [1, -1]) pon('oreja' + s, elip([-0.004, s * 0.074, 0.152], [0.015, 0.009, 0.027]), 0.006);
    for (const s of [1, -1]) pon('concha' + s, elip([0, s * 0.082, 0.15], [0.008, 0.005, 0.014]), 0.003, resta);
    // barba y bigote: capas de la cabeza (se mueven con la mandíbula)
    const capas = [], cb = hex(typeof o.barba === 'string' && /^#/.test(o.barba) ? o.barba : o.colorPelo, '#3a2618');
    const pelo = () => MAT(cb, 'pelo', 0.25);
    if (o.barba && o.barba !== 'sombra') {
      const larga = o.barba === 'larga'; if (larga) pon('barbaL', elip([0.085, 0, 0.03], [0.03, 0.042, 0.042]), 0, { capa: 1 });
      const nolabios = (x, y, z) => { const enLabios = x > 0.088 && abs(y) < 0.027 && z > 0.062 && z < 0.093 ? 1 : 0; return max(z - 0.122 + max(0, 0.06 - x) * 0.5 - (abs(y) > 0.05 ? 0.0 : 0), -x - 0.01, enLabios ? 0.004 : -1); };
      capas.push({ nombre: 'barba', t: larga ? 0.011 : 0.0065, k: 0.02, mat: pelo, partes: [...['mandib', 'menton', 'angulo1', 'angulo-1', 'maxilar', 'bigotera'].map((q) => ({ i: nom[q], cut: nolabios })), ...(larga ? [{ i: nom.barbaL, t: 0, cut: null }] : [])] });
    }
    if (o.bigote) { for (const s of [1, -1]) pon('bigote' + s, cono([0.1, s * 0.002, 0.0905], [0.093, s * 0.026, 0.08], 0.0052, 0.0035), 0, { capa: 1 }); capas.push({ nombre: 'bigote', t: 0, k: 0.004, mat: pelo, partes: [{ i: nom.bigote1, t: 0 }, { i: nom['bigote-1'], t: 0 }] }); }
    return { P, nom, capas, f };
  }
  // ── Pelo y gorros: otra malla, rígida sobre la cabeza ──
  function peinado(o) {
    const P = [], nom = {}, pon = (n, prim, x = {}) => { nom[n] = P.length; P.push({ n, b: 8, f: prim.f, bb: prim.bb, k: 0, op: 1, piel: false, capa: 1, extra: 0.05, ...x }); };
    pon('craneo', elip([0, 0, 0.165], [0.098, 0.076, 0.1])); pon('frente', elip([0.045, 0, 0.195], [0.055, 0.066, 0.06]));
    const estilo = o.pelo || 'corto', cp = hex(o.colorPelo, '#3a2618'), capas = [];
    const oreja = (x, y, z) => 0.036 - hypot(x + 0.005, abs(y) - 0.077, z - 0.152) + (z > 0.19 ? -1 : 0);
    const linea = (x, y, z) => max((x > 0 ? 0.13 + 1.05 * x : 0.13 + 0.5 * x) - z, oreja(x, y, z));
    const matPelo = (lx, ly, lz) => { const k = 0.9 + 0.2 * ruido(lx * 40, ly * 40, lz * 9); return MAT(cp.map((v) => min(1, v * k)), 'pelo', 0.3, atan2(ly, lx) * 0.1 * 6.25, lz * 6.25); };
    const capaPelo = (t, cut, extra = [], k = 0.03) => capas.push({ nombre: 'pelo', t, k, mat: matPelo, partes: [{ i: nom.craneo, cut }, { i: nom.frente, cut }, ...extra] });
    const ex = (n, prim, cut = null) => { pon(n, prim); return { i: nom[n], t: 0, cut }; };
    switch (estilo) {
      case 'calvo': case 'rapado': break;
      case 'raya': pon('surco', cono([0.1, 0.028, 0.282], [-0.06, 0.028, 0.278], 0.0035, 0.0035)); capaPelo(0.013, linea, [{ i: nom.surco, t: 0, resta: 1, k: 0.003 }]); break;
      case 'atras': capaPelo(0.012, linea, [ex('volumen', elip([0.01, 0, 0.245], [0.085, 0.064, 0.045]), linea)]); break;
      case 'tupe': capaPelo(0.011, linea, [ex('tupe', elip([0.072, 0, 0.255], [0.042, 0.056, 0.034]), linea)]); break;
      case 'flequillo': capaPelo(0.012, (x, y, z) => (x > 0.06 ? max(0.183 - z, oreja(x, y, z)) : linea(x, y, z)), [ex('fleco', elip([0.092, 0, 0.207], [0.016, 0.07, 0.03]), bajo(0.3))]); break;
      case 'coronilla': capaPelo(0.01, ambos(linea, (x, y, z) => 0.058 - hypot(x - 0.02, y, z - 0.27))); break;
      case 'largo': case 'melena': { const fin = estilo === 'largo' ? -0.13 : 0.0, cara = (x, y, z) => max(x - 0.03 - max(0, z - 0.17) * 1.2, fin - z, z - 0.21); capaPelo(0.013, (x, y, z) => max((x > 0 ? 0.13 + 0.9 * x : 0.0) - z, 0), [ex('cortina', elip([-0.018, 0, (0.2 + fin) / 2], [0.098, 0.088, (0.2 - fin) / 2 + 0.02]), cara)]); break; }
      case 'coleta': capaPelo(0.008, linea, [ex('liga', esfera([-0.098, 0, 0.178], 0.02)), ex('cola1', cono([-0.108, 0, 0.178], [-0.132, 0, 0.1], 0.022, 0.019)), ex('cola2', cono([-0.132, 0, 0.1], [-0.122, 0, 0.015], 0.019, 0.01))]); break;
      case 'mono': capaPelo(0.009, linea, [ex('mono', esfera([-0.075, 0, 0.255], 0.038))]); break;
      case 'trenzas': { const ext = []; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const t = i / 8; ext.push(ex('tr' + s + i, esfera([-0.03 + 0.02 * t + (i % 2) * 0.004, s * (0.074 + 0.012 * t), 0.13 - 0.22 * t], 0.0135 - 0.003 * t))); } capaPelo(0.009, linea, ext); break; }
      case 'afro': capaPelo(0.042, (x, y, z) => (x > 0 ? 0.12 + 0.95 * x : 0.11 + 0.4 * x) - z); break;
      case 'puas': { const ext = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, xx = cos(a) * 0.05, yy = sin(a) * 0.045; ext.push(ex('pua' + i, cono([xx, yy, 0.24], [xx * 1.6 - 0.02, yy * 1.6, 0.31], 0.018, 0.002))); } capaPelo(0.01, linea, ext); break; }
      case 'cresta': capaPelo(0.002, linea, [ex('cresta', elip([0.0, 0, 0.262], [0.1, 0.014, 0.05]), linea)]); break;
      default: capaPelo(0.0075, linea);
    }
    // gorros
    const s = o.sombrero, cs = hex(/^#/.test(o.colorSombrero || '') ? o.colorSombrero : o.color2 === '#f0f0f0' ? o.color : o.color2, '#3c4a5a'), mg = () => MAT(cs, 'tela', 0.08);
    const gorro = (partes) => capas.push({ nombre: 'gorro', t: 0, k: 0.01, mat: mg, partes });
    if (s) switch (s) {
      case 'gorra': gorro([ex('gorraC', elip([0.005, 0, 0.2], [0.106, 0.084, 0.088]), sobre(0.198)), ex('visera', caja([0.12, 0, 0.203], [0.045, 0.072, 0.0025], 0.002))]); break;
      case 'sombrero': gorro([ex('copa', cono([0, 0, 0.2], [0, 0, 0.275], 0.092, 0.084)), ex('ala', disco([0, 0, 0.214], 0.17, 0.0035))]); break;
      case 'boina': gorro([ex('boina', elip([0.005, 0, 0.255], [0.112, 0.1, 0.035]))]); break;
      case 'casco': case 'obrero': case 'yelmo': gorro([ex('casco', elip([0, 0, 0.185], [0.122, 0.1, 0.112]), sobre(0.15)), ...(s === 'obrero' ? [ex('alaC', disco([0.02, 0, 0.16], 0.13, 0.004))] : [])]); break;
      case 'capucha': gorro([ex('capucha', elip([-0.008, 0, 0.15], [0.118, 0.096, 0.132]), sobre(-0.02)), { i: (pon('cara_cap', elip([0.115, 0, 0.14], [0.06, 0.06, 0.082])), nom.cara_cap), t: 0, resta: 1, k: 0.01 }]); break;
      case 'mago': gorro([ex('magoC', cono([0, 0, 0.2], [-0.03, 0, 0.48], 0.1, 0.004)), ex('magoA', disco([0, 0, 0.205], 0.16, 0.003))]); break;
      case 'corona': gorro([ex('corona', cono([0, 0, 0.235], [0, 0, 0.28], 0.082, 0.088), (x, y, z) => max(0.235 - z, z - 0.27 - 0.012 * cos(atan2(y, x) * 8)))]); capas[capas.length - 1].mat = () => MAT(rgb('#d8b040'), 'metal', 0.9); break;
      case 'audifonos': gorro([ex('diadema', aro([0, 0, 0.17], 0.088, 0.006), (x, y, z) => -1), ex('cop1', elip([-0.005, 0.09, 0.15], [0.03, 0.014, 0.036])), ex('cop2', elip([-0.005, -0.09, 0.15], [0.03, 0.014, 0.036]))]); break;
      default: gorro([ex('gorroL', elip([0, 0, 0.18], [0.108, 0.086, 0.106]), (x, y, z) => 0.17 - z + max(0, -x) * 0.15)]);
    }
    if (o.cinta) { const c = hex(o.cinta, '#c83c3c'); capas.push({ nombre: 'cinta', t: 0, k: 0.005, mat: () => MAT(c, 'tela', 0.1), partes: [ex('cinta', elip([0.0, 0, 0.2], [0.104, 0.082, 0.014]))] }); }
    return { P, nom, capas, hay: capas.length > 0 };
  }

  // ── Manos: en el marco de la muñeca, la mano hacia −z, el pulgar hacia +x, la palma hacia −s·y ──
  function mano(o, s, puno) {
    const f = o.silueta === 'curva', k = f ? 0.9 : 1, P = [], pon = (prim, kk = 0.006) => P.push({ b: 11, f: prim.f, bb: prim.bb, k: kk, op: 1, piel: true });
    pon(elip([0, 0, -0.004], [0.028 * k, 0.019 * k, 0.026]), 0);
    pon(caja([0, 0, -0.05 * k], [0.032 * k, 0.0105 * k, 0.038 * k], 0.009 * k), 0.012);
    pon(elip([0.021 * k, -s * 0.008, -0.034 * k], [0.017 * k, 0.012 * k, 0.024 * k]), 0.01);
    const dedos = [[0.024, [0.042, 0.025, 0.02], 1], [0.008, [0.046, 0.028, 0.021], 1], [-0.008, [0.043, 0.026, 0.02], 0.97], [-0.023, [0.033, 0.019, 0.017], 0.86]];
    const curva = puno ? [1.5, 1.65, 1.05] : [0.22, 0.3, 0.2];
    for (const [x, L, r] of dedos) {
      let p = [x * k, 0, -0.088 * k], a = 0; const rad = [0.0095, 0.0083, 0.0072].map((v) => v * r * k);
      for (let i = 0; i < 3; i++) { a += curva[i]; const l = L[i] * k, q = [p[0], p[1] - s * sin(a) * l, p[2] - cos(a) * l]; pon(cono(p, q, rad[i], rad[min(2, i + 1)] * (i === 2 ? 0.92 : 1)), 0.004); p = q; }
    }
    // pulgar
    let p = [0.028 * k, -s * 0.008 * k, -0.028 * k]; const dir = puno ? [0.35, -s * 0.72, -0.6] : [0.55, -s * 0.33, -0.77], dl = hypot(...dir), dd = dir.map((v) => v / dl);
    const largos = [0.035, 0.028, 0.025], radios = [0.0115, 0.0098, 0.0088];
    for (let i = 0; i < 3; i++) { const l = largos[i] * k, b = puno && i > 0 ? [dd[0] * 0.4, dd[1] * 1.3, dd[2] * 0.6] : dd, q = [p[0] + b[0] * l, p[1] + b[1] * l, p[2] + b[2] * l]; pon(cono(p, q, radios[i] * k, radios[min(2, i + 1)] * k * (i === 2 ? 0.92 : 1)), 0.005); p = q; }
    return P;
  }

  // ── Ojos, párpados y dientes: mallas a mano ──
  function esferaMalla(m, c, R, color, el0, el1, az0, az1, ne, na) {   // casquete: elevación y acimut alrededor de +x
    const pt = (el, az) => [cos(el) * cos(az), cos(el) * sin(az), sin(el)];
    for (let i = 0; i < ne; i++) for (let j = 0; j < na; j++) {
      const e0 = lerp(el0, el1, i / ne), e1 = lerp(el0, el1, (i + 1) / ne), a0 = lerp(az0, az1, j / na), a1 = lerp(az0, az1, (j + 1) / na), q = [[e0, a0], [e0, a1], [e1, a1], [e1, a0]].map(([e, a]) => { const n = pt(e, a); return { n, p: [c[0] + n[0] * R, c[1] + n[1] * R, c[2] + n[2] * R], col: color(e, a, n, i, j) }; });
      for (const v of [q[0], q[1], q[2], q[0], q[2], q[3]]) m.v.push(v.p[0], v.p[1], v.p[2], v.n[0], v.n[1], v.n[2], ...v.col);
    }
  }
  function ojos(o, piel, hk) {
    const m = new Malla(null), iris = hex(o.ojos, '#5a3a22'), blanco = rgb('#e9e3db'), pupila = [0.02, 0.018, 0.02];
    for (const s of [1, -1]) {
      const c = [OJO[0] * hk, s * OJO[1] * hk, OJO[2] * hk];
      esferaMalla(m, c, R_OJO * hk, (e, a, n) => {
        const ang = acos(clamp(n[0], -1, 1)), az = atan2(n[2], n[1]), veta = 0.85 + 0.3 * ruido(az * 7, 1, 2);
        let col = ang < 0.17 ? pupila : ang < 0.47 ? iris.map((v) => v * veta * (ang < 0.25 ? 0.75 : 1)) : ang < 0.53 ? mix3(iris, [0.05, 0.04, 0.04], 0.6) : mix3(blanco, rgb('#d8a8a0'), clamp((ang - 1.0) / 1.2, 0, 0.5));
        return MAT(col, 'liso', ang < 0.53 ? 1 : 0.7);
      }, -PI / 2, PI / 2, -PI, PI, 16, 24);
      // párpado de abajo (fijo)
      esferaMalla(m, c, (R_OJO + 0.0011) * hk, (e, a, n, i) => MAT(i >= 5 ? mix3(piel, rgb('#b86a60'), 0.35) : mix3(piel, [0.6, 0.35, 0.3], 0.12), 'liso', 0.4), -1.35, -0.3, -1.5, 1.5, 6, 18);
    }
    return m;
  }
  function parpado(piel, hk, oscuroBorde) {   // casquete de arriba, con el borde en la elevación 0; se gira para abrir y cerrar
    const m = new Malla(null);
    esferaMalla(m, [0, 0, 0], (R_OJO + 0.0013) * hk, (e, a, n, i) => MAT(i === 0 ? oscuroBorde : i === 1 ? mix3(piel, oscuroBorde, 0.45) : mix3(piel, [0.55, 0.35, 0.3], 0.1), 'liso', i < 2 ? 0.3 : 0.35), 0, 1.4, -1.6, 1.6, 8, 18);
    return m;
  }
  function dientes(hk, arriba) {
    const m = new Malla(null), c = rgb('#e8e2d4'), n = 12, z0 = arriba ? 0.086 : 0.0756, z1 = arriba ? 0.0772 : 0.0675, x0 = arriba ? 0.0915 : 0.089;
    for (let i = 0; i < n; i++) {
      const t0 = -1 + 2 * i / n, t1 = -1 + 2 * (i + 1) / n, P = (t, z) => [(x0 - 0.013 * t * t) * hk, t * 0.0175 * hk, z * hk], a = P(t0, z0), b = P(t1, z0), cc = P(t1, z1), d = P(t0, z1), nn = [1, 0, 0];
      const borde = (k) => MAT(k ? c : mix3(c, [0.5, 0.45, 0.4], 0.35), 'liso', 0.6);
      for (const [p, k] of [[a, 0], [b, 0], [cc, 1], [a, 0], [cc, 1], [d, 1]]) m.v.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], ...borde(arriba ? k : !k));
    }
    return m;
  }
  function gafas(hk) {
    const m = new Malla(null), col = MAT([0.08, 0.075, 0.08], 'liso', 0.8), r = 0.0018 * hk;
    const tubo = (L) => { for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), t = d.map((v) => v / l), u = abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], v1 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], lv = hypot(...v1), e1 = v1.map((x) => x / lv), e2 = [t[1] * e1[2] - t[2] * e1[1], t[2] * e1[0] - t[0] * e1[2], t[0] * e1[1] - t[1] * e1[0]]; for (let k = 0; k < 6; k++) { const q0 = (k / 6) * PI * 2, q1 = ((k + 1) / 6) * PI * 2, n0 = e1.map((x, j) => x * cos(q0) + e2[j] * sin(q0)), n1 = e1.map((x, j) => x * cos(q1) + e2[j] * sin(q1)), A = a.map((x, j) => x + n0[j] * r), B = a.map((x, j) => x + n1[j] * r), C = b.map((x, j) => x + n1[j] * r), D = b.map((x, j) => x + n0[j] * r); for (const [p, n] of [[A, n0], [B, n1], [C, n1], [A, n0], [C, n1], [D, n0]]) m.v.push(p[0], p[1], p[2], n[0], n[1], n[2], ...col); } } };
    for (const s of [1, -1]) { const L = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * PI * 2; L.push([0.111 * hk, (s * 0.031 + cos(a) * 0.0195) * hk, (0.157 + sin(a) * 0.0145) * hk]); } tubo(L); tubo([[0.109 * hk, s * 0.0505 * hk, 0.161 * hk], [0.06 * hk, s * 0.074 * hk, 0.168 * hk], [-0.005 * hk, s * 0.08 * hk, 0.164 * hk]]); }
    tubo([[0.111 * hk, 0.0115 * hk, 0.16 * hk], [0.114 * hk, 0, 0.162 * hk], [0.111 * hk, -0.0115 * hk, 0.16 * hk]]);
    return m;
  }

  // ── Expresiones: párpado (giro), mandíbula extra y desplazamientos de comisuras y cejas en el marco de la cabeza ──
  const EXPRESION = {
    normal: { parpado: 0.42, boca: 0, comD: [0, 0, 0], comI: [0, 0, 0], cejaD: [0, 0, 0], cejaI: [0, 0, 0] },
    feliz: { parpado: 0.28, boca: 0.02, comD: [-0.003, 0.0035, 0.0045], comI: [-0.003, -0.0035, 0.0045], cejaD: [0, 0, 0.0015], cejaI: [0, 0, 0.0015] },
    triste: { parpado: 0.3, boca: 0, comD: [0, 0.001, -0.0035], comI: [0, -0.001, -0.0035], cejaD: [0, -0.002, 0.0028], cejaI: [0, 0.002, 0.0028] },
    enojo: { parpado: 0.24, boca: 0, comD: [0, 0.0005, -0.0018], comI: [0, -0.0005, -0.0018], cejaD: [0.001, -0.003, -0.0042], cejaI: [0.001, 0.003, -0.0042] },
    susto: { parpado: 0.56, boca: 0.13, comD: [-0.001, 0.002, -0.002], comI: [-0.001, -0.002, -0.002], cejaD: [0, 0, 0.0065], cejaI: [0, 0, 0.0065] },
    dolor: { parpado: 0.1, boca: 0.06, comD: [-0.002, 0.004, -0.002], comI: [-0.002, -0.004, -0.002], cejaD: [0.001, -0.003, -0.003], cejaI: [0.001, 0.003, -0.003] },
    dormido: { parpado: -0.34, boca: 0, comD: [0, 0, 0], comI: [0, 0, 0], cejaD: [0, 0, -0.001], cejaI: [0, 0, -0.001] },
    picaro: { parpado: 0.32, boca: 0, comD: [-0.002, 0.003, 0.004], comI: [0, 0, 0], cejaD: [0, 0, 0.004], cejaI: [0, 0, -0.0012] },
  };

  // ── Color de la piel de la cara ──
  function colorCara(o, C, f, dist, x, y, z) {
    const piel = hex(o.piel, '#e0ac88'), labio = o.labios ? hex(o.labios, '#a4484a') : mix3(piel, rgb('#a4484a'), f ? 0.5 : 0.32), pelo = hex(o.colorPelo, '#3a2618'), nm = C.nom;
    let c = piel.map((v) => v * (0.97 + 0.05 * ruido(x * 300, y * 300, z * 300)));
    const ay = abs(y);
    c = mix3(c, rgb('#c86058'), 0.13 * exp(-((x - 0.085) ** 2 + (ay - 0.046) ** 2 + (z - 0.118) ** 2) / (2 * 0.018 ** 2)) + 0.08 * exp(-((x - 0.115) ** 2 + y * y + (z - 0.113) ** 2) / (2 * 0.01 ** 2)));
    if (ay > 0.07 && x < 0.02) c = mix3(c, rgb('#c06a60'), 0.08);
    // cuencas un poco más oscuras
    const dc = min(abs(dist(nm.cuenca1)), abs(dist(nm['cuenca-1'])));
    if (x > 0.075 && dc < 0.004) c = mix3(c, piel.map((v) => v * 0.8), 0.2 * (1 - dc / 0.004));
    // cejas
    if (x > 0.084 && ay > 0.01 && ay < 0.052) { const u = (ay - 0.011) / 0.04, zc = 0.177 + (f ? 0.006 : 0.004) * sin(u * PI * 0.85) - 0.003 * u, th = (f ? 0.0032 : 0.0052) * (1 - 0.4 * u); if (abs(z - zc) < th) c = mix3(c, pelo.map((v) => v * 0.9), 0.9 - 0.25 * u); }
    // labios y boca por dentro
    const dl = min(dist(nm.labioS), dist(nm.labioI));
    if (x > 0.088 && dl < 0.0016) c = mix3(c, labio, clamp(1 - dl / 0.0016, 0, 1) * 0.95);
    if (x < 0.1 && ay < 0.024 && abs(z - BOCA) < 0.016 && abs(dist(nm.cavidad)) < 0.002 || (x > 0.084 && x < 0.1 && ay < 0.02 && abs(z - BOCA) < 0.0011)) c = x > 0.089 ? mix3(labio, [0.25, 0.06, 0.06], 0.6) : [0.16, 0.05, 0.05];
    // pelo rapado, sombra de barba, cicatriz
    if (o.pelo === 'rapado' || o.pelo === 'cresta') { const lz = (x > 0 ? 0.13 + 0.9 * x : 0.13 + 0.5 * x); if (z > lz && !(hypot(x + 0.005, ay - 0.077, z - 0.152) < 0.036 && z < 0.19)) c = mix3(c, pelo, 0.55); }
    if (o.barba === 'sombra' && z < 0.12 - max(0, 0.06 - x) * 0.5 && x > -0.01 && dl > 0.002) c = mix3(c, pelo, 0.28);
    if (o.cicatriz && y < -0.03 && y > -0.05 && x > 0.06 && abs(z - 0.135 + (y + 0.04) * 0.6) < 0.0012) c = mix3(c, rgb('#9a5050'), 0.7);
    return MAT(c, 'liso', 0.24);
  }

  // ── Pesos de la piel ──
  function pesos(b, p, R, pz) {
    const sal = [];
    const eje = (c) => { const J = R.org[c], d = R.dir[c], vx = p[0] - J[0], vy = p[1] - J[1], vz = p[2] - J[2], s = vx * d[0] + vy * d[1] + vz * d[2]; return [s, hypot(vx - s * d[0], vy - s * d[1], vz - s * d[2])]; };
    let tp = 1;
    if (PADRE[b] >= 0 && b < 15) { const [s] = eje(b), r = MEZCLA[b]; tp = suave((s + r) / (2 * r)); if (tp < 1) sal.push([PADRE[b], 1 - tp]); }
    const ts = []; let T = 0;
    for (const c of HIJOS[b]) { const [s, rad] = eje(c), r = MEZCLA[c], t = suave((s + r) / (2 * r)) * suave((RADIAL[c] - rad) / 0.02); if (t > 0) { ts.push([c, t]); T += t; } }
    if (T > 1) for (const q of ts) q[1] /= T;
    let resto = tp; for (const [c, t] of ts) { sal.push([c, tp * t]); resto -= tp * t; }
    sal.push([b, max(0, resto)]);
    if (pz && pz.falda) {   // faldas y faldones: la parte de abajo sigue un poco a la pierna de su lado
      const k = clamp((R.org[0][2] - p[2]) / 0.3, 0, 1) * 0.92, wd = paso(-0.07, 0.07, p[1] - R.org[0][1]); for (const q of sal) q[1] *= 1 - k; sal.push([1, k * wd], [4, k * (1 - wd)]);
    }
    return sal;
  }
  const tres = (sal) => { const m = new Map(); for (const [b, w] of sal) if (w > 1e-4) m.set(b, (m.get(b) || 0) + w); const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 3), s = L.reduce((a, q) => a + q[1], 0) || 1; return L.map(([b, w]) => [b, w / s]); };

  // ── Arma la persona ──
  const DESCANSO = () => ({ z: 0, x: 0, yaw: 0, inc: 0, lad: 0, tp: 0, ty: 0, tr: 0, cp: 0, cy: 0, cr: 0, D: [0, 0.5, 0, 0.1], I: [0, 0.5, 0, 0.1], md: [0, 0.06, 0, 0], mi: [0, 0.06, 0, 0], salto: 0, fijo: -1 });
  function captura(pon, B, manos) {
    let nm = 0, nc = 0, np = 0, nb = 0, na = 0;
    return (m, A, x) => {
      const h = m && m._h; if (!h) return pon(m, A, x);
      if (h === 'cadera') B[0] = A; else if (h === 'torso') B[7] = A; else if (h === 'cabeza') B[8] = por(A, tras(0, 0, BAJA * (m.k || 1)));
      else if (h === 'muslo') B[nm++ ? 4 : 1] = A; else if (h === 'canilla') B[nc++ ? 5 : 2] = A; else if (h === 'pie') B[np++ ? 6 : 3] = A;
      else if (h === 'brazo') B[nb++ ? 12 : 9] = A; else if (h === 'ante') B[na++ ? 13 : 10] = A;
      else if (h === 'mano') { B[m.l ? 14 : 11] = A; manos[m.l] = m.f; }
    };
  }
  const sirve = (o) => (o.raza == null || ['humano', 'zombi', 'demonio'].includes(o.raza)) && !['cabezon', 'muneca'].includes(o.estilo);

  function persona(atlas, o0) {
    const t0 = performance.now(), o = norm(o0), [an] = COMPLEXION[o.complexion] || COMPLEXION.normal, f = o.silueta === 'curva', nino = o.edad === 'nino', hk = nino ? 1.22 : 1;
    if (o.raza === 'zombi' && !o0.piel) o.piel = '#8fa67c'; if (o.raza === 'demonio' && !o0.piel) o.piel = '#c8483c';
    const K = { cadera: 0.93, muslo: 0.45, canilla: 0.4, suela: 0.08, torso: 0.47, hombro: 0.188 * an * (f ? 0.92 : 1), brazo: 0.29, ante: 0.25, piernas: 0.095 * an * (f ? 1.04 : 1), talla: (o.talla || 1) * (nino ? 0.66 : 1) };
    const s = (h, x = {}) => ({ _h: h, ...x }), partes = { cadera: s('cadera'), muslo: s('muslo'), canilla: s('canilla'), pie: s('pie'), torso: s('torso'), cabeza: s('cabeza', { k: hk }), brazo: s('brazo'), ante: s('ante'), manoD0: s('mano', { l: 0, f: 0 }), manoD1: s('mano', { l: 0, f: 1 }), manoI0: s('mano', { l: 1, f: 0 }), manoI1: s('mano', { l: 1, f: 1 }) };
    const F = { tipo: 'persona', humano: true, real: true, o, K, kc: hk, partes, atlas, caras: new Proxy({}, { get: () => [0, 0, 0, 0] }) };
    // pose de descanso (brazos un poco abiertos) con talla 1
    const R = new Array(NB), ta = K.talla; K.talla = 1; window.RetroFiguras.dibujaBase(F, I4(), { acc: 'quieto', ta: 1, t: 0, s: 0, vel: 0, retoca: DESCANSO }, captura(() => {}, R, [0, 0])); K.talla = ta;
    for (let b = 15; b < NB; b++) R[b] = R[8];
    const IR = R.map(inv), org = R.map((m) => [m[12], m[13], m[14]]), dir = R.map((m, b) => (ARRIBA.has(b) ? [m[8], m[9], m[10]] : [-m[8], -m[9], -m[10]])), RD = { org, dir };
    const piel = hex(o.piel, '#e0ac88');
    // vértices de piel que se doblan: posición de descanso en el mundo, normal, atributos y pesos
    const V = { P: [], N: [], A: [], W: [], T: [] };
    const agrega = (M, Pw, Nw, atr, wts) => { const base = V.P.length / 3; for (let v = 0; v < M.n; v++) { V.P.push(Pw[v * 3], Pw[v * 3 + 1], Pw[v * 3 + 2]); V.N.push(Nw[v * 3], Nw[v * 3 + 1], Nw[v * 3 + 2]); V.A.push(...atr[v]); V.W.push(wts[v]); } for (const i of M.T) V.T.push(base + i); };
    // 1 · cuerpo
    const C = cuerpo(o, K), capas = ropa(o, C), fc = campo(C.P, capas, IR), hC = 0.011, bbC = cajaMundo(C.P, R);
    const MC = mallar(fc.f, bbC, hC); suaviza(MC, 1); const NC = normalesMalla(MC), atrC = [], wC = [], tipoC = [];
    for (let v = 0; v < MC.n; v++) {
      const x = MC.P[v * 3], y = MC.P[v * 3 + 1], z = MC.P[v * 3 + 2], q = fc.quien(x, y, z), pz = C.P[q.pieza], b = q.b;
      atrC.push(q.capa >= 0 ? capas[q.capa].mat(fc.lx[b], fc.ly[b], fc.lz[b], [x, y, z]).map((v2, i) => (i === 3 ? (x + y) * 2 : i === 4 ? z * 2 : v2)) : MAT(piel.map((c) => c * (0.97 + 0.05 * ruido(x * 200, y * 200, z * 200))), 'liso', 0.22));
      wC.push(tres(pesos(b, [x, y, z], RD, pz))); tipoC.push(q.capa);
    }
    agrega(MC, MC.P, NC, bordes(MC, atrC, tipoC), wC);
    // 2 · cabeza (marco de la cabeza; se pasa al mundo de descanso)
    const H = cabeza(o), fh = campo(H.P, H.capas, null), hH = 0.0027, MH = mallar(fh.f, cajaMundo(H.P, null), hH); suaviza(MH, 1);
    const NH = normalesMalla(MH), Pw = new Float32Array(MH.P.length), Nw = new Float32Array(MH.P.length), atrH = [], wH = [];
    for (let v = 0; v < MH.n; v++) {
      const x = MH.P[v * 3], y = MH.P[v * 3 + 1], z = MH.P[v * 3 + 2], q = fh.quien(x, y, z);
      atrH.push(q.capa >= 0 ? H.capas[q.capa].mat(x, y, z) : colorCara(o, H, f, fh.dist, x, y, z));
      const pw = ap(R[8], x * hk, y * hk, z * hk), nw = apn(R[8], NH[v * 3], NH[v * 3 + 1], NH[v * 3 + 2]); Pw.set(pw, v * 3); Nw.set(nw, v * 3);
      // cuello con el torso; cara con sus huesos
      const sal = pesos(8, pw, RD), ay = abs(y), lab = x > 0.08 ? 0.0009 : 0.006, zl = BOCA + max(0, 0.09 - x) * 0.45;
      const jaw = paso(zl + lab, zl - lab, z) * paso(-0.008, 0.01, x) * paso(0.012, 0.028, z), com = 0.9 * exp(-((x - 0.098) ** 2 / (2 * 0.008 ** 2) + (ay - 0.022) ** 2 / (2 * 0.007 ** 2) + (z - BOCA) ** 2 / (2 * 0.008 ** 2)));
      const ceja = 0.9 * exp(-((ay - 0.032) ** 2 / (2 * 0.016 ** 2) + (z - 0.176) ** 2 / (2 * 0.009 ** 2))) * paso(0.072, 0.088, x);
      const cara = [[15, jaw], [y > 0 ? 16 : 17, com], [y > 0 ? 18 : 19, ceja]].map((q2) => [q2[0], q2[1] < 0.03 ? 0 : q2[1] > 0.97 ? 1 : q2[1]]).filter((q2) => q2[1] > 0), Ft = cara.reduce((a, q2) => a + q2[1], 0), sc = Ft > 0.95 ? 0.95 / Ft : 1;
      const wh = sal.find((q2) => q2[0] === 8); if (wh && cara.length) { const h0 = wh[1]; wh[1] = h0 * (1 - Ft * sc); for (const [bb, w] of cara) sal.push([bb, h0 * w * sc]); }
      wH.push(tres(sal));
    }
    agrega(MH, Pw, Nw, atrH, wH);
    // 3 · separa: triángulos de un solo hueso → mallas rígidas; los demás se doblan en cada cuadro
    const nv = V.P.length / 3, puro = new Int16Array(nv).fill(-1);
    for (let v = 0; v < nv; v++) { const w = V.W[v]; if (w.length === 1 || w[0][1] > 0.999) puro[v] = w[0][0]; }
    const rig = new Map(), dinT = [];
    for (let i = 0; i < V.T.length; i += 3) {
      const a = V.T[i], b = V.T[i + 1], c = V.T[i + 2], h = puro[a];
      if (h >= 0 && h === puro[b] && h === puro[c]) { let m = rig.get(h); if (!m) rig.set(h, (m = new Malla(atlas))); for (const v of [a, b, c]) { const p = ap(IR[h], V.P[v * 3], V.P[v * 3 + 1], V.P[v * 3 + 2]), n = apn(IR[h], V.N[v * 3], V.N[v * 3 + 1], V.N[v * 3 + 2]); m.v.push(p[0], p[1], p[2], n[0], n[1], n[2], ...V.A.slice(v * 7, v * 7 + 7)); } }
      else dinT.push(a, b, c);
    }
    const mapa = new Map(), dv = []; for (const v of dinT) if (!mapa.has(v)) { mapa.set(v, dv.length); dv.push(v); }
    const G = { n: dv.length, P: new Float32Array(dv.length * 3), N: new Float32Array(dv.length * 3), A: new Float32Array(dv.length * 7), J: new Uint8Array(dv.length * 3), W: new Float32Array(dv.length * 3), T: new Uint32Array(dinT.map((v) => mapa.get(v))), inv: IR, usados: new Set() };
    dv.forEach((v, i) => { for (let k = 0; k < 3; k++) { G.P[i * 3 + k] = V.P[v * 3 + k]; G.N[i * 3 + k] = V.N[v * 3 + k]; } for (let k = 0; k < 7; k++) G.A[i * 7 + k] = V.A[v * 7 + k]; V.W[v].forEach(([b, w], k) => { G.J[i * 3 + k] = b; G.W[i * 3 + k] = w; G.usados.add(b); }); });
    F.rigidas = [...rig];
    F.din = Array.from({ length: 8 }, () => ({ dina: null, k: 0, ix: G.T })); F.di = 0; F.G = G;
    // 4 · pelo y gorros
    const PE = peinado(o);
    if (PE.hay) { const fp = campo(PE.P, PE.capas, null), hP = 0.0036, MP = mallar(fp.f, cajaMundo(PE.P, null), hP); suaviza(MP, 1); const NP = normalesMalla(MP), m = new Malla(atlas); for (let i = 0; i < MP.T.length; i++) { const v = MP.T[i], x = MP.P[v * 3], y = MP.P[v * 3 + 1], z = MP.P[v * 3 + 2], q = fp.quien(x, y, z), at = PE.capas[max(0, q.capa)].mat(x, y, z); m.v.push(x * hk, y * hk, z * hk, NP[v * 3], NP[v * 3 + 1], NP[v * 3 + 2], ...at); } F.pelo = m; }
    // 5 · manos (abierta y puño, derecha e izquierda)
    const guante = o.guantes ? hex(o.guantes, '#24262c') : null;
    const espejo = (m) => { const r = new Malla(atlas), v = m.v; for (let i = 0; i < v.length; i += 13) r.v.push(v[i], -v[i + 1], v[i + 2], v[i + 3], -v[i + 4], v[i + 5], v[i + 6], v[i + 7], v[i + 8], v[i + 9], v[i + 10], v[i + 11], v[i + 12]); return r; };
    const derecha = [false, true].map((pu) => {
      const PM = mano(o, 1, pu), fm = campo(PM, [], null), hm = 0.003, MM = mallar(fm.f, cajaMundo(PM, null), hm); suaviza(MM, 1); const NM = normalesMalla(MM), m = new Malla(atlas);
      for (let i = 0; i < MM.T.length; i++) { const v = MM.T[i], x = MM.P[v * 3], y = MM.P[v * 3 + 1], z = MM.P[v * 3 + 2], una = !guante && z < -0.12 && y > 0.001 ? 0.35 : 0, c = guante || mix3(piel.map((q) => q * (0.97 + 0.05 * ruido(x * 300, y * 300, z * 300))), rgb('#f0c8c0'), una); m.v.push(x, y, z, NM[v * 3], NM[v * 3 + 1], NM[v * 3 + 2], ...MAT(c, 'liso', guante ? 0.3 : 0.2)); }
      return m;
    });
    F.manos = [derecha, derecha.map(espejo)];
    // 6 · ojos, párpados, dientes, gafas
    const borde = o.pestanas || f ? [0.05, 0.035, 0.03] : mix3(hex(o.colorPelo, '#3a2618'), [0.05, 0.04, 0.03], 0.6);
    F.ojos = ojos(o, piel, hk); F.parpado = parpado(piel, hk, borde); F.dientes = [dientes(hk, true), dientes(hk, false)]; if (o.gafas) F.gafas = gafas(hk);
    F.ojo = [1, -1].map((sd) => [OJO[0] * hk, sd * OJO[1] * hk, OJO[2] * hk]); F.bisagra = BISAGRA.map((v) => v * hk);
    F.ms = performance.now() - t0; F.tris = MC.T.length / 3 + MH.T.length / 3;
    return F;
  }

  // ── Piel que se dobla: cada vértice sigue a hasta tres huesos ──
  function pielar(G, B, D) {
    const S = D.S || (D.S = new Float32Array(NB * 12));
    for (const b of G.usados) { const m = por(B[b], G.inv[b]), o = b * 12; S[o] = m[0]; S[o + 1] = m[1]; S[o + 2] = m[2]; S[o + 3] = m[4]; S[o + 4] = m[5]; S[o + 5] = m[6]; S[o + 6] = m[8]; S[o + 7] = m[9]; S[o + 8] = m[10]; S[o + 9] = m[12]; S[o + 10] = m[13]; S[o + 11] = m[14]; }
    const n = G.n, P = G.P, N = G.N, J = G.J, W = G.W, tp = D.tp || (D.tp = new Float32Array(n * 3)), tn = D.tn || (D.tn = new Float32Array(n * 3));
    for (let v = 0; v < n; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], a = N[v * 3], b = N[v * 3 + 1], c = N[v * 3 + 2]; let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 3; k++) { const w = W[v * 3 + k]; if (!w) continue; const o = J[v * 3 + k] * 12; px += w * (S[o] * x + S[o + 3] * y + S[o + 6] * z + S[o + 9]); py += w * (S[o + 1] * x + S[o + 4] * y + S[o + 7] * z + S[o + 10]); pz += w * (S[o + 2] * x + S[o + 5] * y + S[o + 8] * z + S[o + 11]); nx += w * (S[o] * a + S[o + 3] * b + S[o + 6] * c); ny += w * (S[o + 1] * a + S[o + 4] * b + S[o + 7] * c); nz += w * (S[o + 2] * a + S[o + 5] * b + S[o + 8] * c); }
      const l = hypot(nx, ny, nz) || 1; tp[v * 3] = px; tp[v * 3 + 1] = py; tp[v * 3 + 2] = pz; tn[v * 3] = nx / l; tn[v * 3 + 1] = ny / l; tn[v * 3 + 2] = nz / l;
    }
    const A = G.A, out = D.out || (D.out = new Float32Array(n * 13));   // un vértice por punto: los triángulos van por índices
    for (let v = 0; v < n; v++) { const o = v * 13; out[o] = tp[v * 3]; out[o + 1] = tp[v * 3 + 1]; out[o + 2] = tp[v * 3 + 2]; out[o + 3] = tn[v * 3]; out[o + 4] = tn[v * 3 + 1]; out[o + 5] = tn[v * 3 + 2]; for (let k = 0; k < 7; k++) out[o + 6 + k] = A[v * 7 + k]; }
    return out;
  }

  // ── Cada cuadro: el esqueleto de figuras.js da las matrices; la cara y la piel se arman aquí ──
  function dibuja(F, M, e, pon, base) {
    const B = new Array(NB), manos = [0, 0], p = base(F, M, e, captura(pon, B, manos));
    if (!B[8]) return p;
    const cara = e.cara || p.cara || 'normal', bo = e.parpadea && !p.boca ? 3 : (e.boca || p.boca || 0), X = EXPRESION[cara] || EXPRESION.normal, C = B[8], hk = F.kc, piv = F.bisagra;
    const jaw = (bo === 1 ? 0.09 : bo === 2 ? 0.19 : 0) + X.boca;
    B[15] = cadena(C, tras(piv[0], 0, piv[2]), rotY(-jaw), tras(-piv[0], 0, -piv[2]));
    const desp = (v) => tras(v[0] * hk, v[1] * hk, v[2] * hk);
    B[16] = por(C, desp(X.comD)); B[17] = por(C, desp(X.comI)); B[18] = por(C, desp(X.cejaD)); B[19] = por(C, desp(X.cejaI));
    for (const [b, m] of F.rigidas) pon(m, B[b]);
    pon(F.manos[0][manos[0] ? 1 : 0], B[11]); pon(F.manos[1][manos[1] ? 1 : 0], B[14]);
    pon(F.ojos, C); if (F.pelo) pon(F.pelo, C); if (F.gafas) pon(F.gafas, C); pon(F.dientes[0], C); pon(F.dientes[1], B[15]);
    const ab = bo === 3 || cara === 'dormido' ? -0.34 : X.parpado;
    for (const E of F.ojo) pon(F.parpado, cadena(C, tras(E[0], E[1], E[2]), rotY(ab)));
    const D = F.din[(F.di = (F.di + 1) % F.din.length)], Bs = B; D.k++; D.dina = () => pielar(F.G, Bs, D);
    pon(D, I4());
    return p;
  }

  window.RetroHumano = { sirve, persona, dibuja, EXPRESION };
})();
