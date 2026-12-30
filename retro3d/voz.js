// Voz, música y efectos. La voz es el reloj: cada escena con "dice" dura lo que dura su frase en el audio.
// La sincronía (pausas del audio ↔ puntos y comas del texto) es la misma de la Pizarra y la Maqueta. Sin dependencias.
(function () {
  'use strict';
  const { min, max, abs, floor, ceil, round, sin, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const norma = (w) => String(w).toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, ''), VACIAS = new Set('que los las una uno unos unas con por para del como mas pero sus este esta estos estas ese esa eso son hay muy sin sobre entre cuando todo toda todos fue ser era han les nos porque donde cada tambien'.split(' '));
  const silabas = (w) => { const n = norma(w); return max(1, (n.replace(/\d/g, '').match(/[aeiouy]+/g) || []).length + (n.match(/\d/g) || []).length * 1.9 + (/%/.test(w) ? 3 : 0) + (/\$/.test(w) ? 2 : 0)); };
  const trozos = (s) => { const o = []; for (const w of String(s || '').split(/\s+/)) { if (!w) continue; if (!norma(w)) { if (o.length) o[o.length - 1].p = max(o[o.length - 1].p, /[.!?…—–-]/.test(w) ? 2 : 1); continue; } o.push({ w, s: silabas(w) + 0.35, p: /[.!?…:]["»”')]*$/.test(w) ? 2 : /[,;]["»”')]*$/.test(w) ? 1 : 0 }); } return o; };
  const igual = (a, b) => { if (a === b) return true; const n = min(a.length, b.length), s = (x) => x.replace(/(es|s)$/, ''); if (n >= 3 && s(a) === s(b)) return true; let k = 0; while (k < n && a[k] === b[k]) k++; return n >= 5 && k >= max(4, ceil(n * 0.7)); };
  function busca(pal, frase, desde = 0) { const F = String(frase).split(/\s+/).map(norma).filter(Boolean); if (!F.length) return -1; for (let i = desde; i + F.length <= pal.length; i++) if (F.every((f, k) => igual(norma(pal[i + k].w), f))) return i; return -1; }
  function leerSRT(txt) {
    const s = (h) => { const m = /(?:(\d+):)?(\d+):(\d+)[,.](\d+)/.exec(h || ''); return m ? (+m[1] || 0) * 3600 + m[2] * 60 + +m[3] + +('0.' + m[4]) : NaN; };
    return String(txt).replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\s*\n/).map((b) => { const l = b.split('\n'), i = l.findIndex((x) => x.includes('-->')); if (i < 0) return null; const [desde, hasta] = l[i].split('-->').map(s), texto = l.slice(i + 1).join(' ').replace(/<[^>]*>|\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim(); return texto && hasta > desde ? { desde, hasta, texto } : null; }).filter(Boolean);
  }
  function estima(P, t0, vel = 0.172) { let t = t0; return P.map((q) => { const a = t; t += q.s * vel; const b = t; t += [0.02, 0.22, 0.42][q.p]; return { w: q.w, a, b, p: q.p }; }); }
  function analizarVoz(buf) {   // dónde hay voz y dónde silencio, cada 10 ms
    const sr = buf.sampleRate, n = floor(sr / 100), N = floor(buf.length / n), C = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), dB = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0; for (const d of C) for (let k = i * n, e = k + n; k < e; k++) s += d[k] * d[k]; dB[i] = 10 * Math.log10(s / (n * C.length) + 1e-10); }
    const o = Float32Array.from(dB).sort(), alto = o[floor(N * 0.95)] || -90, bajo = max(o[floor(N * 0.08)] || -90, alto - 45), u = lerp(bajo, alto, 0.36), h = Array.from(dB, (v) => v > u), tapa = (val, m) => { for (let i = 0; i < N;) { let j = i; while (j < N && h[j] === h[i]) j++; if (h[i] === val && j - i < m && i > 0 && j < N) for (let k = i; k < j; k++) h[k] = !val; i = j; } }; tapa(true, 4); tapa(false, 11);
    const ac = new Float32Array(N + 1); for (let i = 0; i < N; i++) ac[i + 1] = ac[i] + (h[i] ? 0.01 : 0); const sil = []; for (let i = 0; i < N;) { let j = i; while (j < N && h[j] === h[i]) j++; if (!h[i]) sil.push({ a: i / 100, b: j / 100 }); i = j; } return { dur: buf.duration, sil, ac, hay: alto > -60 && ac[N] > 0.3 };
  }
  function porPausas(dichos, V) {   // empareja los puntos y las comas del texto con los silencios del audio
    const P = []; dichos.forEach((d, e) => d.forEach((q, i) => P.push({ ...q, e, p: i === d.length - 1 ? 3 : q.p }))); const N = V.ac.length - 1, hab = (t) => V.ac[clamp(round(t * 100), 0, N)], S = V.ac[N], inv = (s) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (V.ac[m] < s - 1e-4) a = m + 1; else b = m; } return a / 100; };
    const C = P.reduce((s, q) => s + q.s, 0), r = S / C, B = [{ i: -1, w: 0, p: 0 }]; let w = 0; P.forEach((q, i) => { w += q.s; if (q.p && i < P.length - 1) B.push({ i, w, p: q.p }); }); B.push({ i: P.length - 1, w: C, p: 0 });
    const K = [{ s: 0, l: 0 }, ...V.sil.filter((z) => z.a > 0.02 && z.b < V.dur - 0.02 && hab(z.a) > 0.01 && hab(z.a) < S - 0.01).map((z) => ({ s: hab(z.a), l: z.b - z.a, z })), { s: S, l: 0 }], m = K.length, n = B.length, D = Array.from({ length: n }, () => new Float64Array(m).fill(1e9)), prev = Array.from({ length: n }, () => []); D[0][0] = 0;
    for (let j = 1; j < n; j++) for (let k = 1; k < m; k++) { if ((j === n - 1) !== (k === m - 1)) continue; let salB = 0; for (let a = j - 1; a >= max(0, j - 9); a--) { let salK = 0; for (let c = k - 1; c >= max(0, k - 12); c--) { if (D[a][c] < 1e8) { const dw = (B[j].w - B[a].w) * r, ds = K[k].s - K[c].s, v = D[a][c] + salB + salK + (ds - dw) ** 2 / (2 * (0.12 + 0.16 * dw) ** 2) - (j < n - 1 ? min(0.6, K[k].l) * B[j].p * 0.5 : 0); if (v < D[j][k]) { D[j][k] = v; prev[j][k] = [a, c]; } } salK += min(2, K[c].l * 2.4); } salB += [0, 0.35, 1.5, 3][B[a].p]; } }
    const anc = []; if (D[n - 1][m - 1] < 1e8) for (let j = n - 1, k = m - 1; ;) { anc.unshift([B[j], K[k]]); if (!prev[j][k]) break; [j, k] = prev[j][k]; } else anc.push([B[0], K[0]], [B[n - 1], K[m - 1]]);
    const T = []; for (let q = 1; q < anc.length; q++) { const [b0, k0] = anc[q - 1], [b1, k1] = anc[q]; let x = b0.w; for (let i = b0.i + 1; i <= b1.i; i++) { const s = (y) => lerp(k0.s, k1.s, (y - b0.w) / (b1.w - b0.w)), a = inv(s(x) + 0.012), b = inv(s(x + P[i].s)); x += P[i].s; T.push({ a, b: max(b, a + 0.05) }); } } return reparte(dichos, T, V.dur);
  }
  function porSRT(dichos, srt, dur) {   // busca cada palabra del guion en los subtítulos, que ya traen su tiempo
    const S = srt.flatMap((x) => { const P = trozos(x.texto), t = P.reduce((s, q) => s + q.s, 0) || 1; let a = x.desde; return P.map((q) => { const b = a + (x.hasta - x.desde) * q.s / t, r = { n: norma(q.w), a, b }; a = b; return r; }); }), P = dichos.flat(), n = P.length, m = S.length; if (!m || n * m > 9e6) return null;
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = igual(norma(P[i].w), S[j].n) ? L[i + 1][j + 1] + 1 : max(L[i + 1][j], L[i][j + 1]); const T = []; let i = 0, j = 0; while (i < n && j < m) { if (igual(norma(P[i].w), S[j].n) && L[i][j] === L[i + 1][j + 1] + 1) { T[i] = { a: S[j].a, b: S[j].b }; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
    const ok = T.filter(Boolean).length; if (ok < n * 0.5) return null; for (let k = 0; k < n; k++) if (!T[k]) { let z = k; while (z < n && !T[z]) z++; const a = k ? T[k - 1].b : max(0, T[z].a - 0.2 * (z - k)), b = z < n ? T[z].a : min(dur || 1e9, a + 0.3 * (z - k)), c = z - k; for (let q = 0; q < c; q++) T[k + q] = { a: lerp(a, b, q / c), b: lerp(a, b, (q + 1) / c) }; } return reparte(dichos, T, max(dur || 0, S[m - 1].b));
  }
  function reparte(dichos, T, dur) {   // cada escena se queda con su trozo de audio, cortado justo después de su última palabra
    const o = []; let k = 0, A = 0; const ult = dichos.reduce((u, d, i) => (d.length ? i : u), -1); dichos.forEach((d, e) => { if (!d.length) { o.push(null); return; } const pal = d.map((q, i) => ({ w: q.w, p: q.p, ...T[k + i] })); k += d.length; const fin = pal[pal.length - 1].b, sig = T[k] ? T[k].a : dur, B = e === ult ? dur : min(sig, fin + min(0.18, max(0, sig - fin) * 0.4)); o.push({ A, B, pal: pal.map((q) => ({ ...q, a: max(0, q.a - A), b: max(0.02, q.b - A) })) }); A = B; }); return o;
  }

  // ── Efectos hechos con números: viento en los cortes, golpe, aparición, papel ──
  function efectos(L, dur, sr) {
    const N = ceil(dur * sr), o = new Float32Array(N), ruido = (n, s) => { let x = (Math.imul(n + 1, 374761393) + Math.imul(s + 7, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 2147483648 - 1; };
    L.forEach((q, i) => {
      const D = { viento: 0.62, golpe: 0.42, pop: 0.13, papel: 0.2, brillo: 0.9 }[q.tipo], n0 = round((q.t - (q.tipo === 'viento' ? D * 0.5 : 0)) * sr), n = floor(D * sr); let a = 0, b = 0, f = 0;
      for (let k = 0; k < n; k++) { const s = n0 + k; if (s < 0 || s >= N) continue; const u = k / n, t = k / sr; let v = 0;
        if (q.tipo === 'viento') { const c = 0.015 + 0.16 * sin(PI * u) ** 2; a += c * (ruido(k, i) - a); b += c * 0.25 * (a - b); v = (a - b) * sin(PI * u) ** 1.6 * 1.5; }
        else if (q.tipo === 'golpe') { f += 2 * PI * (46 + 70 * Math.exp(-t * 26)) / sr; a += 0.07 * (ruido(k, i) - a); v = sin(f) * Math.exp(-t * 11) * 0.95 + a * Math.exp(-t * 40) * 1.2; }
        else if (q.tipo === 'pop') { f += 2 * PI * (380 + 520 * u) / sr; v = sin(f) * sin(PI * min(1, u * 1.02)) ** 0.7 * (1 - u) * 0.5; }
        else if (q.tipo === 'papel') { a += 0.5 * (ruido(k, i) - a); b += 0.12 * (a - b); v = (a - b) * (0.35 + 0.65 * abs(sin(u * 19 + i))) * sin(PI * u) * 0.5; }
        else { const e = min(1, t / 0.01) * Math.exp(-t * 5); v = (sin(2 * PI * 1318.5 * t) + 0.6 * sin(2 * PI * 1975.5 * t) * (t > 0.07) + 0.3 * sin(2 * PI * 2637 * t)) * e * 0.18; }
        o[s] += v * (q.vol == null ? 1 : q.vol); }
    }); return o;
  }
  // voz por escenas + música que baja cuando alguien habla + efectos, a un volumen parejo
  async function mezclar(C, { voz = null, musica = null } = {}) {
    const S = C.sonidos || []; if (!voz && !musica && !(C.sonido !== false && S.length)) return null;
    const sr = 48000, N = ceil(C.dur * sr), arma = async (f) => { const off = new OfflineAudioContext(2, N, sr); f(off); const b = await off.startRendering(); return [b.getChannelData(0), b.getChannelData(1)]; };
    const toca = (off, buf, t, de, dur, rep) => { const s = off.createBufferSource(), g = off.createGain(); s.buffer = buf; s.loop = !!rep; s.connect(g).connect(off.destination); if (dur != null) { const a = min(0.012, dur / 4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + a); g.gain.setValueAtTime(1, t + dur - a); g.gain.linearRampToValueAtTime(0, t + dur); s.start(t, de, dur); } else s.start(t, de); };
    const V = voz ? await arma((off) => { if (C.voces && C.voces.length) for (const v of C.voces) toca(off, voz, v.t, v.de, v.dur); else toca(off, voz, 0, 0); }) : null, M = musica ? await arma((off) => toca(off, musica, 0, 0, undefined, musica.duration < C.dur)) : null, X = C.sonido !== false && S.length ? (C.sintetiza || efectos)(S, C.dur, sr) : null;
    const fuerza = (P) => { let s = 0, n = 0; const w = 4800; for (let i = 0; i + w <= N; i += w) { let e = 0; for (const d of P) for (let k = i; k < i + w; k += 3) e += d[k] * d[k]; e /= w / 3 * P.length; if (e > 1e-5) { s += e; n++; } } return n ? Math.sqrt(s / n) : 0; }, gan = (P, meta) => { const r = fuerza(P); return r > 1e-5 ? min(12, meta / r) : 0; };
    const gV = V ? gan(V, 0.14) : 0, gM = M ? gan(M, voz ? 0.085 : 0.14) : 0, gX = voz || musica ? 0.24 : 0.65, o = new AudioBuffer({ numberOfChannels: 2, length: N, sampleRate: sr }), L = new Float32Array(N), R = new Float32Array(N), h = 480; let g = 1, quieto = 1e9;
    for (let i = 0; i < N; i += h) { const j = min(N, i + h); let e = 0; if (V) { const z = min(N, j + 4800); for (let k = i; k < z; k += 8) e = max(e, abs(V[0][k])); } quieto = e * gV > 0.02 ? 0 : quieto + 0.01; const meta = quieto < 0.35 ? 0.3 : 1, g0 = g; g += (meta - g) * (meta < g ? 0.09 : 0.02); for (let k = i; k < j; k++) { const m = M ? gM * lerp(g0, g, (k - i) / (j - i)) * min(1, (N - k) / (1.4 * sr)) * min(1, k / (0.02 * sr)) : 0, x = X ? X[k] * gX : 0; L[k] = (V ? V[0][k] * gV : 0) + (M ? M[0][k] * m : 0) + x; R[k] = (V ? V[1][k] * gV : 0) + (M ? M[1][k] * m : 0) + x; } }
    const tope = (v) => { const a = abs(v); return a < 0.7 ? v : Math.sign(v) * (0.7 + 0.2 * Math.tanh((a - 0.7) / 0.2)); }; for (let k = 0; k < N; k++) { L[k] = tope(L[k]); R[k] = tope(R[k]); } o.copyToChannel(L, 0); o.copyToChannel(R, 1); return o;
  }
  window.RetroVoz = { norma, trozos, busca, estima, leerSRT, analizarVoz, porPausas, porSRT, efectos, mezclar };
})();
