// Taller de recortes: convierte un GUION (datos, sin código) en una animación de papel recortado.
//
//   Taller.compilar(guion, { voz })  → { dibujos, escenas, avisos, subs, voces, sonidos, dur, ritmo, fmt }
//   new Taller.Motor().pintar(ctx, comp, t, ancho, alto)   pinta el instante t en un lienzo (vista previa y MP4)
//   Taller.exportar(guion, comp)     → archivos «presentaciones-v1» para «Importar JSON» (solo en horizontal)
//
// Reglas del motor:
//  · Cada pieza se dibuja UNA vez, con su punto de giro en (0, 0). El motor la coloca, gira y sombrea.
//  · El tiempo se cuenta en DIBUJOS: 12 por segundo. Una pose suele durar 1 o 2; lo que no actúa se queda quieto.
//  · La voz es el reloj: si hay audio, cada frase dura lo que dura en el audio y la boca sigue sus palabras.
//  · El guion solo tiene números, colores hexadecimales y textos: nunca HTML. Todo se valida aquí.
(function (global) {
  'use strict';

  const FPS = 12, EXP = 1, POR_SEG = FPS, MAX_DIAP = 290, MAX_DIB = 12 * 60 * 10, MX = 640, MY = 360, SUELO = 620;   // MX, MY: centro del mundo
  const FORMATOS = { horizontal: [1280, 720], vertical: [720, 1280], cuadrado: [960, 960] };
  let W = 1280, H = 720, alto = false;   // lienzo del guion que se está compilando
  const FUENTE = "'Poppins','Comic Sans MS',sans-serif";
  const { CABEZAS, CUERPOS, MEDIO, PELOS, BOCAS, CARAS, OJOS, PRENDAS, ACCESORIOS, ANIMALES, OBJETOS, EMOTES, FONDOS, tono, T: TINTA } = global.TallerDibujos, VOZ = global.TallerVoz;

  // ── Utilidades ──────────────────────────────────────────────────────────
  const n1 = (v) => String(Math.round(v * 10) / 10), rad = (d) => (d * Math.PI) / 180, tope = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (t) => t * t * (3 - 2 * t);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nombreGrupo = (t) => String(t).replace(/[^\w-]/g, '').slice(0, 32) || 'pieza';
  const color = (c, alt = '#999999') => (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c || '') ? c : alt);
  const objeto = (v) => v && typeof v === 'object' && !Array.isArray(v), lista = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]), num = (v, d) => (Number.isFinite(v) ? v : d), tiene = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function azar(semilla, k) {            // siempre da lo mismo para la misma pieza: el recorte no «hierve»
    let h = 2166136261 ^ k;
    for (const c of String(semilla)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  function parecido(mal, validos) {
    const d = (a, b) => { let f = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; } return f[b.length]; };
    const q = String(mal).toLowerCase().slice(0, 40), m = validos.map((v) => [d(q, v.toLowerCase()), v]).sort((a, b) => a[0] - b[0])[0];
    return m && m[0] <= Math.min(3, Math.ceil(q.length / 2)) ? ` ¿Querías decir «${m[1]}»?` : validos.length > 40 ? '' : ` Opciones: ${validos.join(', ')}.`;
  }

  // ── Figuras con borde de tijera ─────────────────────────────────────────
  //  ["elipse", cx, cy, rx, ry, color]      ["caja", x, y, ancho, alto, color, radio?]
  //  ["poli", [x,y, x,y, …], color]         ["curva", [x,y, …], color]  (contorno redondeado)
  //  ["linea", [x,y, …], color, grosor]     ["texto", cx, cy, "letras", tamaño, color]
  const FIGURAS = ['elipse', 'caja', 'poli', 'curva', 'linea', 'texto'];
  const pares = (l) => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push([+l[i] || 0, +l[i + 1] || 0]); return o; };

  function figura(f, semilla, caja) {   // → { d, c, g } (trazado SVG, color, grosor) o { tx, x, y, tam, c }
    const ver = (x, y, m = 0) => { caja[0] = Math.min(caja[0], x - m); caja[1] = Math.min(caja[1], y - m); caja[2] = Math.max(caja[2], x + m); caja[3] = Math.max(caja[3], y + m); };
    const tij = (k, a) => (azar(semilla, k) * 2 - 1) * a, [t] = f, v = (i, d = 0) => num(+f[i], d);
    if (t === 'texto') { const tx = String(f[3] ?? '').slice(0, 60), tam = tope(v(4, 20), 4, 300), w = ancho(tx, tam); ver(v(1) - w / 2, v(2) - tam * 0.6); ver(v(1) + w / 2, v(2) + tam * 0.6); return { tx, x: v(1), y: v(2), tam, c: color(f[5], TINTA) }; }
    if (t === 'elipse') {
      const cx = v(1), cy = v(2), rx = Math.abs(v(3, 10)), ry = Math.abs(v(4, 10)), c = color(f[5]); ver(cx - rx, cy - ry); ver(cx + rx, cy + ry);
      if (Math.max(rx, ry) < 9) return { d: `M${n1(cx - rx)} ${n1(cy)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0Z`, c };
      const N = tope(Math.round(Math.sqrt(Math.max(rx, ry)) * 3), 14, 64), a = azar(semilla, 99) * 0.4, p = Array.from({ length: N }, (_, i) => { const th = a + (i / N) * Math.PI * 2, r = 1 + tij(i, Math.min(0.014, 1.1 / Math.max(rx, ry))); return [cx + Math.cos(th) * rx * r, cy + Math.sin(th) * ry * r]; });
      // curvas entre puntos medios: irregular como un recorte, pero sin esquinas cuando la cámara se acerca
      const n2 = (q) => String(Math.round(q * 100) / 100), med = (i) => `${n2((p[i][0] + p[(i + 1) % N][0]) / 2)} ${n2((p[i][1] + p[(i + 1) % N][1]) / 2)}`;
      return { d: `M${med(N - 1)}${p.map((q, i) => `Q${n2(q[0])} ${n2(q[1])} ${med(i)}`).join('')}Z`, c };
    }
    if (t === 'caja') {
      const x = v(1), y = v(2), w = Math.max(0.5, v(3, 10)), h = Math.max(0.5, v(4, 10)), r = Math.min(Math.max(0, v(6)), w / 2, h / 2), q = Math.min(1, w / 30, h / 30); ver(x, y, 1); ver(x + w, y + h, 1);
      const e = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b], i) => [a + tij(i, q), b + tij(i + 9, q)]); let d = '';
      e.forEach((p, i) => { const hacia = (o) => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]) || 1; return [p[0] + ((o[0] - p[0]) / l) * r, p[1] + ((o[1] - p[1]) / l) * r]; }, u = hacia(e[(i + 3) % 4]), z = hacia(e[(i + 1) % 4]); d += `${i ? 'L' : 'M'}${n1(u[0])} ${n1(u[1])}Q${n1(p[0])} ${n1(p[1])} ${n1(z[0])} ${n1(z[1])}`; });
      return { d: d + 'Z', c: color(f[5]) };
    }
    const pts = pares(Array.isArray(f[1]) ? f[1] : []); if (pts.length < 2) return null;
    if (t === 'linea') {
      const g = tope(v(3, 3), 0.5, 60); pts.forEach(([x, y]) => ver(x, y, g)); let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
      for (let i = 1; i < pts.length - 1; i++) d += `Q${n1(pts[i][0])} ${n1(pts[i][1])} ${n1((pts[i][0] + pts[i + 1][0]) / 2)} ${n1((pts[i][1] + pts[i + 1][1]) / 2)}`;
      const z = pts[pts.length - 1]; return { d: `${d}L${n1(z[0])} ${n1(z[1])}`, c: color(f[2]), g };
    }
    pts.forEach(([x, y]) => ver(x, y, 1));
    if (t === 'poli') return { d: `M${pts.map(([x, y], i) => `${n1(x + tij(i, 0.7))} ${n1(y + tij(i + 50, 0.7))}`).join('L')}Z`, c: color(f[2]) };
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], N = pts.length, ini = m(pts[N - 1], pts[0]); let d = `M${n1(ini[0])} ${n1(ini[1])}`;
    pts.forEach((p, i) => { const s = m(p, pts[(i + 1) % N]); d += `Q${n1(p[0])} ${n1(p[1])} ${n1(s[0])} ${n1(s[1])}`; });
    return { d: d + 'Z', c: color(f[2]) };
  }

  let cache = new Map(), porLista = new WeakMap();
  function pieza(dibujo, semilla) {
    let m = porLista.get(dibujo); if (m && m.has(semilla)) return m.get(semilla);
    const k = semilla + JSON.stringify(dibujo); let r = cache.get(k);
    if (r === undefined) { const b = [Infinity, Infinity, -Infinity, -Infinity], figs = dibujo.map((f, i) => (Array.isArray(f) ? figura(f, semilla + i, b) : null)).filter(Boolean); r = figs.length ? { figs, x: b[0] - 1, y: b[1] - 1, w: b[2] - b[0] + 2, h: b[3] - b[1] + 2, txt: figs.some((f) => f.tx != null) } : null; if (cache.size > 12000) cache = new Map(); cache.set(k, r); }
    if (!m) porLista.set(dibujo, m = new Map()); m.set(semilla, r); return r;
  }

  // ── Colocar: marco = { x, y, rot, s, m }  (m = −1 → espejo) ─────────────
  function hijo(M, x, y, rot = 0) { const c = Math.cos(rad(M.rot)), s = Math.sin(rad(M.rot)), a = x * M.m * M.s, b = y * M.s; return { x: M.x + a * c - b * s, y: M.y + a * s + b * c, rot: M.rot + M.m * rot, s: M.s, m: M.m }; }
  function poner(dibujo, M, semilla, { grupo, sombra = 1, boca } = {}) { const p = dibujo && dibujo.length ? pieza(dibujo, semilla) : null; return p ? { k: 'p', p, M, sombra, grupo, boca } : null; }
  const mancha = (x, y, rx, ry, a) => ({ k: 's', x, y, rx, ry, a }), velo = (c) => ({ k: 'v', c }), letras = (x, y, w, ls, tam, c, rot, grupo, peso = 700) => ({ k: 't', x, y, w, ls, tam, c: color(c), rot, grupo, peso });

  // ── Cada elemento como HTML, para el editor de la página ────────────────
  const caja = (x, y, w, h, css) => `<div data-t="forma" style="position:absolute;left:${n1(x)}px;top:${n1(y)}px;width:${n1(w)}px;height:${n1(h)}px;${css}"></div>`;
  const svg = (p, m) => p.figs.map((f) => (f.tx != null ? `<text x="${n1(f.x)}" y="${n1(f.y)}" font-size="${n1(f.tam)}" font-weight="700" font-family="Poppins,sans-serif" text-anchor="middle" dominant-baseline="central" fill="${f.c}"${m < 0 ? ` transform="translate(${n1(f.x * 2)} 0) scale(-1 1)"` : ''}>${esc(f.tx)}</text>` : f.g ? `<path d="${f.d}" fill="none" stroke="${f.c}" stroke-width="${n1(f.g)}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${f.d}" fill="${f.c}"/>`)).join('');
  function aHTML(e) {
    if (e.html) return e.html; if (e.k === 's') return caja(e.x - e.rx, e.y - e.ry, e.rx * 2, e.ry * 2, `background:radial-gradient(ellipse at 50% 50%,rgba(45,25,8,${n1(e.a * 10) / 10}),rgba(45,25,8,0) 70%)`); if (e.k === 'v') return caja(0, 0, W, H, `background:${e.c};mix-blend-mode:multiply;pointer-events:none`);
    if (e.k === 't') return `<div data-t="texto" data-grupo="${nombreGrupo(e.grupo)}" style="position:absolute;left:${n1(e.x)}px;top:${n1(e.y)}px;width:${n1(e.w)}px;font-size:${n1(e.tam)}px;font-weight:${e.peso};color:${e.c};text-align:center;line-height:1.2;white-space:nowrap;font-family:${FUENTE}${e.rot ? `;transform:rotate(${n1(e.rot)}deg)` : ''}">${e.ls.map(esc).join('<br>')}</div>`;
    const { p, M, sombra, grupo, boca } = e; let css = `position:absolute;left:${n1(M.x + p.x * M.s)}px;top:${n1(M.y + p.y * M.s)}px;width:${n1(p.w * M.s)}px;height:${n1(p.h * M.s)}px`;
    if (Math.abs(M.rot) > 0.05 || M.m < 0) css += `;transform-origin:${n1(-p.x * M.s)}px ${n1(-p.y * M.s)}px;transform:rotate(${n1(M.rot)}deg)${M.m < 0 ? ' scaleX(-1)' : ''}`;
    if (sombra) { const c = Math.cos(rad(M.rot)), s = Math.sin(rad(M.rot)), luz = (x, y) => `${n1((x * c + y * s) * M.m)}px ${n1(-x * s + y * c)}px`; css += `;filter:drop-shadow(${luz(0.9, -0.9)} 0 rgba(255,255,255,.28)) drop-shadow(${luz(-2.2 * sombra, 3 * sombra)} ${n1(1.6 * sombra)}px rgba(50,28,10,.34))`; }   // la luz viene siempre de arriba a la derecha
    return `<div data-t="forma"${grupo ? ` data-grupo="${nombreGrupo(grupo)}"` : ''}${boca != null ? ` data-boca="${boca}"` : ''} style="${css}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(p.x)} ${n1(p.y)} ${n1(p.w)} ${n1(p.h)}" width="100%" height="100%">${svg(p, M.m)}</svg></div>`;
  }
  const FIBRA = 'url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJmIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC41NSAwLjkiIG51bU9jdGF2ZXM9IjIiIHNlZWQ9IjciLz48ZmVDb2xvck1hdHJpeCB2YWx1ZXM9IjAgMCAwIDAgMC4zNSAwIDAgMCAwIDAuMjUgMCAwIDAgMCAwLjEyIDAgMCAwIDAuNTUgLTAuMjQiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgZmlsdGVyPSJ1cmwoI2YpIi8+PC9zdmc+)';
  const LUZ = { k: 'l', html: caja(0, 0, 1280, 720, `background:${FIBRA},radial-gradient(ellipse 75% 70% at 88% 8%,rgba(255,236,190,.2),rgba(255,236,190,0) 70%),radial-gradient(ellipse 85% 85% at 55% 45%,rgba(40,20,5,0) 60%,rgba(40,20,5,.2) 100%);background-size:300px 300px,100% 100%,100% 100%;pointer-events:none`) };

  // ── Hablar: el texto decide la boca; las palabras dicen cuándo ──────────
  const SONIDO = { a: ['va', 2], e: ['ve', 2], i: ['vi', 1.8], y: ['vi', 1.2], o: ['vo', 2], u: ['vu', 1.8], m: ['vm', 1.1], b: ['vm', 1], p: ['vm', 1], v: ['vm', 1], f: ['vf', 1.1], l: ['vl', 0.8], n: ['vl', 0.7], t: ['vl', 0.7], d: ['vl', 0.7], r: ['vl', 0.7], s: ['vi', 0.7], z: ['vi', 0.7], c: ['vi', 0.5] };
  const CIFRA = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const sonidosDe = (w) => [...String(w || '').toLowerCase().replace(/\d/g, (d) => CIFRA[d]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g')].map((c) => SONIDO[c]).filter(Boolean);
  function visemas(pal, N) {     // una boca por dibujo; '' = la boca de la cara que tenga puesta
    const M = pal.map((q) => ({ ...q, l: sonidosDe(q.w) })).filter((q) => q.l.length);
    return Array.from({ length: N }, (_, k) => {
      const a = k / POR_SEG, b = (k + 1) / POR_SEG; let mejor = '', peso = 0.012;
      for (const q of M) { if (q.b <= a || q.a >= b) continue; const tot = q.l.reduce((s, x) => s + x[1], 0), e = (q.b - q.a) / tot; let t = q.a; for (const [v, w] of q.l) { const s = (Math.min(b, t + w * e) - Math.max(a, t)) * ('va ve vi vo vu'.includes(v) ? 1.5 : 1); if (s > peso) { peso = s; mejor = v; } t += w * e; } }
      return mejor;
    });
  }
  function fraseEstimada(texto, en) {   // sin audio: ritmo de habla calculado
    const t = String(texto || ''), pal = VOZ.estima(VOZ.trozos(t), 0.04); if (!pal.length) return { N: Math.round(en || 10), pal: [] };
    const fin = pal[pal.length - 1].b, N = Math.round(en || Math.max(10, Math.ceil((fin + 0.12) * POR_SEG))), k = Math.min(1, (N / POR_SEG - 0.06) / fin); return { N, pal: pal.map((q) => ({ ...q, a: q.a * k, b: q.b * k })) };
  }

  // ── Pose ────────────────────────────────────────────────────────────────
  const VISTAS = ['frente', 'lado', 'espalda'], PLANOS = ['general', 'grupo', 'medio', 'cara'], MANOS = ['normal', 'abierta', 'senala', 'puno', 'pulgar'];
  const POSE = {
    x: 640, y: SUELO, escala: 1.5, mira: 1, rot: 0, inclina: 0, salto: 0, agacha: 0, cabeza: 0, cabezaX: 0, cabezaY: 0,
    brazo: 14, brazoAtras: 14, pie: 0, pieAtras: 0, pupilaX: 2, pupilaY: 0, cejas: 0,
    ojos: 'abiertos', boca: 'sonrisa', habla: false, voz: null, vista: 'frente', tiene: null, tieneAtras: null, tieneRot: 0, mano: 'normal', manoAtras: 'normal', emote: null, visible: true, capa: 0, di: null, rubor: false,
  };
  const CAMARA = { x: MX, y: MY, zoom: 1, empuje: 0, sacude: 0, pl: 0 };

  function mano(tipo, c) {   // la mano cuelga en (0, 46)
    if (tipo === 'senala') return [['linea', [2, 46, 2, 68], c, 6.5], ['elipse', 0, 46, 10, 9.5, c]]; if (tipo === 'puno') return [['elipse', 0, 46, 11, 10.5, c], ['linea', [-5, 50, 5, 50], tono(c, 0.8), 1.6]];
    if (tipo === 'abierta') return [['linea', [-5, 50, -10, 62], c, 5], ['linea', [0, 50, 0, 65], c, 5], ['linea', [5, 50, 10, 62], c, 5], ['elipse', 0, 47, 10, 9, c]]; if (tipo === 'pulgar') return [['linea', [4, 44, 14, 33], c, 6.5], ['elipse', 0, 46, 10.5, 10, c]];
    return [['linea', [5, 44, 10, 52], c, 5.5], ['elipse', 0, 46, 10, 10, c]];
  }

  function dibujarPersonaje(id, r, p, cam, OBJ, info, edad) {
    const z = cam.zoom, pant = (x, y) => [W / 2 + (x - cam.x) * z, H / 2 + (y - cam.y) * z], animal = ANIMALES[r.animal];
    const g = { grupo: id }, talla = p.escala * num(r.talla, 1), s = talla * z, piel = color(r.piel, animal ? animal.piel : '#e9b48a'), ropa = color(r.ropa, '#c8553d');
    const [px, suelo] = pant(p.x, p.y), M = { x: px, y: suelo - p.salto * z, rot: p.inclina + p.rot, s, m: p.mira < 0 ? -1 : 1 }, out = [], ag = p.agacha, f = tope(1 - p.salto / 260, 0.35, 1);
    out.push(mancha(px, suelo + 0.5 * s, 52 * s * f, 7.5 * s, f * 0.4));
    const lado3 = p.vista === 'lado', detras = p.vista === 'espalda', dx = lado3 ? 20 : 2, pelo = r.pelo || {}, colorPelo = color(pelo.color, '#3b2417'), [peloA, peloD] = (PELOS[pelo.estilo] || PELOS.ninguno)(colorPelo);
    const cab = hijo(M, p.cabezaX, -84 + ag + p.cabezaY, p.cabeza), cuerpo = hijo(M, 0, -26 + ag), cabDib = (CABEZAS[r.cabeza] || CABEZAS.redonda), tipoC = CUERPOS[r.cuerpo] ? r.cuerpo : 'campana';
    const ojos = [-1, 1].map((l) => { const gr = p.ojos === 'grandes' ? 1.15 : 1; return [lado3 ? (l < 0 ? 12 : 33) : l * 12.6 * gr + 2, (lado3 && l > 0 ? 9 : 12.8) * gr, 15.5 * gr]; });
    const extra = (donde, marco) => lista(r.piezas).filter((q) => objeto(q) && q.en === donde).forEach((q, i) => out.push(poner(lista(q.dibujo), marco, id + donde + i, g)));
    const puestos = (en, marco, o = g) => r.acc.filter((a) => a.A.en === en).forEach((a) => out.push(poner(a.A.f({ c: a.c, ojos, dx }), marco, id + a.n, o)));
    const brazo = (lado, ang, cosa, tipoM) => {
      const h = lado3 ? hijo(M, lado * 9, -76 + ag, -ang) : hijo(M, 27 * lado, -76 + ag, -lado * ang), q = hijo(h, 0, 46);
      if (cosa && OBJ(cosa)) out.push(poner(OBJ(cosa).dibujo, { x: q.x, y: q.y, rot: p.tieneRot * M.m + p.rot, s: s * OBJ(cosa).escala, m: M.m }, cosa, g));
      const manga = color(r.mangas, r.prenda === 'bata' ? '#fbfaf5' : ropa), corta = r.manga === 'corta';
      out.push(poner([...mano(tipoM, color(r.manos, piel)), ...(corta ? [['caja', -7.5, 8, 15, 35, piel, 6], ['caja', -10, -6, 20, 24, manga, 7]] : [['caja', -9.5, -6, 19, 46, manga, 8]])], h, id + 'brazo' + lado, g));
    };
    if (animal) out.push(poner([...animal.cola(piel)], cuerpo, id + 'cola', g));
    out.push(poner(peloA, cab, id + 'pa', g)); if (animal) out.push(poner(animal.orejas(piel), cab, id + 'orejas', g));
    if (!detras) { puestos('espalda', cuerpo); extra('espalda', cuerpo); }
    brazo(-1, p.brazoAtras, p.tieneAtras, p.manoAtras);
    const pant2 = color(r.pantalon, '#33415c'), faldas = r.prenda === 'vestido';
    for (const [lado, a] of [[-1, p.pieAtras], [1, p.pie]]) {
      out.push(poner([['caja', -11, -6, 22, 30 - ag * 0.6, faldas ? piel : pant2, 3], ['curva', [-12, 18 - ag * 0.6, 8, 16 - ag * 0.6, 20, 26 - ag * 0.6, 20, 31 - ag * 0.6, -14, 31 - ag * 0.6], color(r.zapatos, '#2b2320')], ['linea', [-11, 29 - ag * 0.6, 17, 29 - ag * 0.6], tono(color(r.zapatos, '#2b2320'), 1.5), 2]], hijo(M, 16 * lado, -30 + ag * 0.6, -a), id + 'pie' + lado, g));
    }
    out.push(poner(CUERPOS[tipoC](ropa), cuerpo, id + 'cuerpo', g));
    if (r.prenda && PRENDAS[r.prenda]) out.push(poner(PRENDAS[r.prenda](ropa, MEDIO[tipoC], r.ropa2 ? color(r.ropa2) : undefined).slice(0, detras ? 1 : 99), cuerpo, id + 'prenda', { ...g, sombra: r.prenda === 'ruana' ? 1 : 0.35 }));
    if (detras) { puestos('espalda', cuerpo); extra('espalda', cuerpo); } else { puestos('cuerpo', cuerpo); extra('cuerpo', cuerpo); }
    out.push(poner(cabDib(piel), cab, id + 'cab', g)); if (animal && animal.encima) out.push(poner(animal.encima(piel), cab, id + 'encima', g));
    if (animal && !detras) out.push(poner(animal.cara({ dx }), cab, id + 'hocico', { ...g, sombra: 0.3 }));
    if (!detras) puestos('bajoCara', cab);
    out.push(poner(peloD, hijo(cab, lado3 ? 3 : 0, 0), id + 'pd', g));
    if (detras && PELOS[pelo.estilo] && !['ninguno', 'calvo', 'cresta'].includes(pelo.estilo)) out.push(poner(cabDib(colorPelo), hijo(cab, 0, -9), id + 'nuca', { ...g, sombra: 0 }));
    if (!detras) {   // cara: sin sombra, para que los ojos no parezcan tener ojeras. De lado, el ojo lejano se estrecha contra el borde.
      const cara = []; if (r.rubor || p.rubor) cara.push(...(lado3 ? [[6, 9]] : [[-28, 10], [32, 10]]).map(([x, w]) => ['elipse', x, -27, w, 6.5, '#e8605055']));
      ojos.forEach(([ex, rx, ry], i) => {
        const l = i ? 1 : -1;
        if (p.ojos === 'cerrados') cara.push(['elipse', ex, -48, rx, ry, tono(piel, 0.72)], ['elipse', ex, -48, rx - 1.5, ry - 1.5, piel], ['linea', [ex - rx + 2, -47, ex, -43.5, ex + rx - 2, -47], tono(piel, 0.5), 2]);
        else if (p.ojos === 'alegres') cara.push(['linea', [ex - rx + 1, -43, ex, -59, ex + rx - 1, -43], TINTA, 3.4]);
        else if (p.ojos === 'equis') cara.push(['linea', [ex - 8, -55, ex + 8, -41], TINTA, 3.2], ['linea', [ex + 8, -55, ex - 8, -41], TINTA, 3.2]);
        else {
          const px1 = tope(p.pupilaX + (lado3 ? 2 : 0), -rx + 4.5, rx - 4.5), py1 = tope(p.pupilaY, -10, 10);
          cara.push(['elipse', ex, -48, rx, ry, '#fdfbf5'], ['elipse', ex + px1, -47 + py1, 3.3, 3.8, '#1c1512'], ['elipse', ex + px1 + 1.1, -48.4 + py1, 1.1, 1.1, '#ffffff']);
          if (p.ojos === 'entre') cara.push(['caja', ex - rx - 0.5, -65, 2 * rx + 1, 12, piel, 0], ['linea', [ex - rx + 1, -53, ex + rx - 1, -53], tono(piel, 0.5), 2]);
        }
        if (r.pestanas && p.ojos !== 'equis') cara.push(['linea', [ex + l * (rx - 3), -58, ex + l * (rx + 4), -63], TINTA, 2.2], ['linea', [ex + l * (rx - 0.5), -53, ex + l * (rx + 6), -56], TINTA, 2.2]);
        if (p.cejas) { const d = Math.tan(rad(p.cejas)) * 11 * l; cara.push(['linea', [ex - 11, -68 + d, ex + 11, -68 - d], TINTA, 3.4]); }   // positivo = enojo (baja la punta de adentro); negativo = tristeza
      });
      if (r.nariz && !animal) cara.push(...(r.nariz === 'larga' ? [['curva', lado3 ? [dx + 8, -40, dx + 40, -30, dx + 34, -22, dx + 6, -26] : [dx - 5, -42, dx + 5, -42, dx + 9, -25, dx - 9, -25], tono(piel, 0.86)]] : r.nariz === 'redonda' ? [['elipse', dx + (lado3 ? 8 : 0), -32, 8, 7, tono(piel, 0.86)]] : [['elipse', dx + (lado3 ? 8 : 0), -32, 3.6, 2.8, tono(piel, 0.78)]]));
      out.push(poner(cara, cab, id + 'cara', { ...g, sombra: 0 }));
      const bm = hijo(cab, lado3 ? 21 : 2, animal ? 3 : 0), B = { ...g, sombra: 0 };
      if (p.habla) [['sonrisa', 'triste', 'chueca'].includes(p.boca) ? p.boca : 'recta', 've', 'va'].forEach((b, i) => out.push(poner(BOCAS[b], bm, 'boca' + b, { ...B, boca: i })));
      else out.push(poner(BOCAS[p.boca] || BOCAS.sonrisa, bm, 'boca' + p.boca, B));
      puestos('cara', cab, { ...g, sombra: 0.35 }); puestos('cabeza', cab); extra('cabeza', cab);
    } else { puestos('cabeza', cab); lista(r.piezas).filter((q) => objeto(q) && q.en === 'cabeza' && q.siempre).forEach((q, i) => out.push(poner(lista(q.dibujo), cab, id + 'cabezas' + i, g))); }
    brazo(1, p.brazo, p.tiene, p.mano);
    if (p.emote && EMOTES[p.emote]) { const e = [0.55, 1.2, 1][Math.min(edad, 2)], b = (edad >> 2) % 2; out.push(poner(EMOTES[p.emote], { ...hijo(cab, p.emote === 'estrellas' ? 0 : 50, (animal ? -118 : -104) - b * 3, 0), rot: b ? 5 : -4, s: s * e, m: 1 }, 'em' + p.emote, g)); }
    const c = hijo(cab, 0, -48); info.caras.push({ id, x: c.x, y: c.y, r: 50 * s }); return { els: out, cabeza: c, s };
  }

  // ── Texto: se mide de verdad (en el navegador) para que nunca se salga ──
  let ctxM = null; const anchos = new Map();
  function ancho(t, tam, peso = 700) {
    const k = peso + '|' + t; if (!anchos.has(k)) { if (!ctxM && typeof document !== 'undefined') ctxM = document.createElement('canvas').getContext('2d'); if (ctxM) ctxM.font = `${peso} 100px ${FUENTE}`; if (anchos.size > 6000) anchos.clear(); anchos.set(k, ctxM ? ctxM.measureText(t).width / 100 : t.length * 0.6); }
    return anchos.get(k) * tam;
  }
  function lineas(t, tam, max, peso) { const out = []; for (const parte of String(t).split('\n')) { let l = ''; for (const p of parte.split(/\s+/)) { const c = l ? `${l} ${p}` : p; if (l && ancho(c, tam, peso) > max) { out.push(l); l = p; } else l = c; } out.push(l); } return out; }
  function globo(id, texto, c, s, info) {
    const tam = alto ? 32 : 27, ls = lineas(texto, tam, alto ? 400 : 340), w = Math.max(...ls.map((l) => ancho(l, tam))) + 46, h = ls.length * tam * 1.2 + 30;
    const x = tope(c.x - w / 2, 22, W - 22 - w), y = tope(c.y - 72 * s - h - 26, alto ? 150 : 18, Math.max(18, H - h - 60)), bx = tope(c.x, x + 34, x + w - 34), punta = Math.max(y + h + 16, c.y - 64 * s), g = 'globo-' + id;
    info.globos.push({ id, x, y, w, h, texto });
    return [poner([['poli', [bx - x - 14, h - 8, bx - x + 14, h - 8, tope(c.x - x, 10, w - 10), Math.min(punta - y, h + 46)], '#fffdf6'], ['caja', 0, 0, w, h, '#fffdf6', 22]], { x, y, rot: 0, s: 1, m: 1 }, g, { grupo: g, sombra: 1.4 }), letras(x, y + 15, w, ls, tam, TINTA, 0, g)];
  }

  // ── Carteles ────────────────────────────────────────────────────────────
  const CARTELES = ['cartel', 'letras', 'cinta', 'numero', 'fuente'], COLORES = ['#d8433a', '#f2b632', '#3f8f7c', '#3d7fc4', '#e0733a', '#7a4fb0'];
  const miles = (v, d = 0) => { const [a, b] = Math.abs(v).toFixed(d).split('.'); return (v < 0 ? '−' : '') + a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
  function cartel(q, k, quedan) {
    const est = CARTELES.includes(q.estilo) ? q.estilo : 'cartel', cx = num(q.x, W / 2), max = W * (alto ? 0.86 : 0.78);
    if (est === 'fuente') { const tam = num(q.tam, alto ? 20 : 17), ls = lineas(q.texto, tam, max, 600), w = Math.max(...ls.map((l) => ancho(l, tam, 600))) + 26, h = ls.length * tam * 1.2 + 14, y = num(q.y, alto ? 148 : H - 32) - h / 2; return [poner([['caja', 0, 0, w, h, color(q.fondo, '#2b2320d9'), 5]], { x: cx - w / 2, y, rot: 0, s: 1, m: 1 }, 'fuente', { grupo: 'cartel', sombra: 0.5 }), letras(cx - w / 2, y + 7, w, ls, tam, q.color || '#fbf3e0', 0, 'cartel', 600)]; }
    let texto = String(q.texto ?? ''); if (est === 'numero') { const u = suave(tope(k / Math.max(1, num(q.cuenta, 1.2) * POR_SEG), 0, 1)), a = num(q.a, 100), de = num(q.de, 0), dec = tope(Math.round(num(q.decimales, Number.isInteger(a) ? 0 : 1)), 0, 3); texto = `${q.antes || ''}${miles(de + (a - de) * u, dec)}${q.despues || ''}`; }
    let tam = tope(num(q.tam, { cartel: alto ? 58 : 54, letras: alto ? 84 : 76, cinta: 34, numero: alto ? 130 : 116 }[est]), 14, 220); const y0 = num(q.y, alto ? 250 : 110), peso = 700;
    if (est === 'letras') {   // cada letra es un papelito que cae en su sitio
      const pal = texto.toUpperCase().split(/\s+/).filter(Boolean), an = (t) => [...t].length * tam * 0.92, L = []; tam = Math.min(tam, max / 0.92 / Math.max(1, ...pal.map((w) => [...w].length))); for (const w of pal) { const u = L[L.length - 1]; if (u && an(u + ' ' + w) <= max) L[L.length - 1] = u + ' ' + w; else L.push(w); }
      const out = []; let n = 0; L.forEach((l, j) => [...l].forEach((c, i, t) => { n++; if (c === ' ') return; const e = k - Math.floor(n / 2); if (e < 0) return; const x = cx + (i - (t.length - 1) / 2) * tam * 0.92, y = y0 + (j - (L.length - 1) / 2) * tam * 1.16 + (azar(texto, n) - 0.5) * 9 + [-60, 10, -4, 0][Math.min(e, 3)], rot = (azar(texto, n + 40) - 0.5) * 13, w = tam * 0.88, fo = COLORES[Math.floor(azar(texto, n + 80) * COLORES.length)]; out.push(poner([['caja', -w / 2, -tam * 0.55, w, tam * 1.1, q.fondo ? color(q.fondo) : fo, 5]], { x, y, rot, s: 1, m: 1 }, 'l' + n, { grupo: 'cartel', sombra: 1.6 }), letras(x - w / 2, y - tam * 0.46, w, [c], tam * 0.76, q.color || '#fffaf0', rot, 'cartel')); })); return out;
    }
    const ls = est === 'numero' ? [texto] : lineas(texto, tam, max - 50, peso), w = Math.max(...ls.map((l) => ancho(l, tam, peso))) + (est === 'cinta' ? 48 : 70), h = ls.length * tam * 1.2 + (est === 'cinta' ? 18 : 36), rot = num(q.rot, est === 'cinta' ? 0 : -2);
    if (w > W - 16 && ls.length) { const f = (W - 30) / w; return cartel({ ...q, estilo: est, tam: Math.max(14, tam * f * 0.96) }, k, quedan); }
    const cae = est === 'cinta' ? 0 : [-190, -110, -40, 12, 5, 0][Math.min(k, 5)], des = est === 'cinta' ? [-420, -150, 18, 0][Math.min(k, 3)] : 0, sal = quedan < 2 ? (2 - quedan) * (est === 'cinta' ? 260 : -170) : 0, x = cx - w / 2 + des + (est === 'cinta' ? sal : 0), y = y0 - h / 2 + cae + (est === 'cinta' ? 0 : sal);
    const fo = color(q.fondo, { cartel: '#f7e3b5', cinta: '#c8443a', numero: '#fffaf0' }[est]), figs = est === 'cinta' ? [['poli', [-w / 2 - 12, -h / 2, w / 2 + 12, -h / 2, w / 2, 0, w / 2 + 12, h / 2, -w / 2 - 12, h / 2, -w / 2, 0], fo]] : [['caja', -w / 2, -h / 2, w, h, fo, 6]];
    return [poner(figs, { x: x + w / 2, y: y + h / 2, rot, s: 1, m: 1 }, 'cartel' + est + (est === 'numero' ? '' : texto), { grupo: 'cartel', sombra: 2 }), letras(x, y + (est === 'cinta' ? 9 : 18), w, ls, tam, q.color || { cartel: '#7a2e1d', cinta: '#fffaf0', numero: '#c8322b' }[est], rot, 'cartel', peso)];
  }

  // ── Clima y luz ─────────────────────────────────────────────────────────
  const mod = (a, b) => ((a % b) + b) % b, CLIMAS = {
    lluvia: (i, k) => [[['linea', [0, 0, -7, 30], '#cfe8f3', 3]], mod(azar('x', i) * W * 1.2 - k * 13, W * 1.2) - W * 0.1, mod(azar('y', i) * H * 1.15 + k * 74, H * 1.15) - 50, 0, 70],
    nieve: (i, k) => [[['elipse', 0, 0, 4 + (i % 4) * 1.7, 4 + (i % 4) * 1.7, '#fbfdff']], mod(azar('x', i) * W + Math.sin((k + i * 9) / 11) * 22, W), mod(azar('y', i) * H * 1.1 + k * (3.4 + (i % 4)), H * 1.1) - 30, 0, 70],
    hojas: (i, k) => [[['curva', [-13, 0, 0, -9, 14, 0, 0, 9], ['#c4662f', '#e0a03a', '#a8452f'][i % 3]]], mod(azar('x', i) * W * 1.1 + k * 5 + Math.sin((k + i * 7) / 7) * 28, W * 1.1) - 30, mod(azar('y', i) * H * 1.1 + k * (5 + (i % 3) * 2), H * 1.1) - 30, (k >> 1) * 14 * (i % 2 ? 1 : -1) + i * 40, 22],
    confeti: (i, k) => [[['caja', -7, -4, 14, 8, COLORES[i % 6], 1]], mod(azar('x', i) * W + Math.sin((k + i * 5) / 5) * 20, W), mod(azar('y', i) * H * 1.2 + k * (9 + (i % 4) * 2), H * 1.2) - 40, (k >> 1) * 31 + i * 50, 60],
  };
  const LUCES = { dia: null, manana: '#ffe9cfb0', tarde: '#ffb87a80', noche: '#4a5fa8b8', lluvia: '#a9bccb90', sepia: '#e8c79a90' };

  // ── Acciones: cada una devuelve sus dibujos (cambios sobre la pose) y cómo queda al final ──
  const rep = (N, f) => Array.from({ length: N }, (_, k) => f(k)), borde = (lado) => MX + (lado < 0 ? -1 : 1) * (alto ? 590 : W / 2 + 110), porLado = (a, p) => (a.por === 'izquierda' ? -1 : a.por === 'derecha' ? 1 : (Number.isFinite(a.a) ? a.a : p.x) < MX ? -1 : 1);
  const ACCIONES = {
    espera: { def: 12, f: (p, a, N) => [rep(N, () => ({}))] },
    camina: {      // balanceo de papel: se ladea a un lado 2 dibujos y al otro 2, casi sin mover las piernas
      largo: (p, a) => Math.max(2, Math.round(Math.abs(a.a - p.x) / num(a.paso, 16))),
      f: (p, a, N, fuerza = 1) => {
        const m = a.a === p.x ? p.mira : a.a > p.x ? 1 : -1;
        return [rep(N, (k) => { const l = (k >> 1) % 2 ? 1 : -1; return { x: p.x + ((a.a - p.x) * (k + 1)) / N, mira: m, vista: a.vista || (k === 0 && m !== p.mira ? 'frente' : 'lado'), inclina: l * 5.5 * fuerza, salto: p.salto + (k % 2 ? 6 : 0) * fuerza, pie: l * 13 * fuerza, pieAtras: -l * 13 * fuerza, brazoAtras: 10 - l * 12, ...(p.tiene ? {} : { brazo: 10 + l * 12 }) }; }), { x: a.a, mira: m }];
      },
    },
    corre: { largo: (p, a) => Math.max(2, Math.round(Math.abs(a.a - p.x) / num(a.paso, 38))), f: (p, a, N) => ACCIONES.camina.f(p, a, N, 2.1) },
    entra: { largo: (p, a) => Math.max(4, Math.round(Math.abs(num(a.a, p.x) - borde(porLado(a, p))) / num(a.paso, 19))), f: (p, a, N) => ACCIONES.camina.f({ ...p, x: borde(porLado(a, p)) }, { ...a, a: num(a.a, p.x) }, N, a.paso > 28 ? 2 : 1) },
    sale: { largo: (p, a) => Math.max(4, Math.round(Math.abs(borde(porLado(a, p)) - p.x) / num(a.paso, 19))), f: (p, a, N) => { const [d, fin] = ACCIONES.camina.f(p, { ...a, a: borde(porLado({ por: a.por }, p)) }, N, a.paso > 28 ? 2 : 1); return [d, { ...fin, visible: false }]; } },
    salta: {
      def: 13, f: (p, a, N) => {
        const al = num(a.alto, 110), x1 = num(a.a, p.x), v = Math.max(1, N - 6);
        return [rep(N, (k) => { if (k < 3) return { agacha: 6 + k * 4, brazo: p.tiene ? p.brazo : -10, brazoAtras: -10 }; if (k >= N - 3) return { x: x1, agacha: [12, 7, 2][k - N + 3] }; const u = (k - 2) / (v + 1); return { x: p.x + (x1 - p.x) * u, salto: p.salto + al * 4 * u * (1 - u), brazo: p.tiene ? p.brazo : 130, brazoAtras: 130, pie: 14, pieAtras: 14 }; }), { x: x1 }];
      },
    },
    habla: {       // el cuerpo NO se mueve: cambia la boca con cada sonido y la cabeza da saltitos de 1 a 3 unidades
      f: (p, a, N, h) => {
        const v = visemas(h.pal, N); let n = 0, pausas = 0;
        return [rep(N, (k) => {
          if (k && v[k] !== v[k - 1]) { if (v[k] && 'va ve vi vo vu'.includes(v[k])) n++; if (!v[k]) pausas++; }
          const q = n % 5, d = { voz: a.di || null, di: a.globo === false ? null : a.di, cabezaX: p.cabezaX + [0, 1.4, -1, 0.8, -1.4][q], cabezaY: p.cabezaY + [0, -2.6, 0.6, -1.5, 1][q] };
          if (a.audio) d.habla = true; else if (v[k]) { d.boca = v[k]; if (p.ojos === 'equis') d.ojos = 'abiertos'; }
          if (a.gesto != null) d.brazo = k === 0 ? (p.brazo + a.gesto) / 2 : a.gesto - (pausas % 2) * 16;
          return d;
        })];
      },
    },
    saluda: { def: 16, f: (p, a, N) => [rep(N, (k) => ({ mano: 'abierta', brazo: k === 0 ? 80 : 145 + ((k >> 1) % 2 ? 15 : -15), cabeza: p.cabeza + 4 }))] },
    asiente: { def: 10, f: (p, a, N) => [rep(N, (k) => ({ cabezaY: (k >> 1) % 2 ? 5 : 0, cabeza: p.cabeza + ((k >> 1) % 2 ? 4 : 0) }))] },
    niega: { def: 12, f: (p, a, N) => [rep(N, (k) => ({ cabezaX: [4, 0, -4, 0][(k >> 1) % 4], pupilaX: [6, 0, -6, 0][(k >> 1) % 4] }))] },
    senala: { def: 14, f: (p, a, N) => { const g = num(a.gesto, 95); return [rep(N, (k) => ({ mano: 'senala', brazo: k === 0 ? p.brazo - 12 : k === 1 ? g * 0.7 : g + (k === 2 ? 8 : 0), pupilaX: 6 })), { mano: 'senala', brazo: g }]; } },
    piensa: { def: 20, f: (p, a, N) => [rep(N, (k) => ({ pupilaX: (k / 8 | 0) % 2 ? -5 : 6, pupilaY: -8, cabeza: p.cabeza + 5, boca: 'chueca', emote: k > 2 ? 'puntos' : null }))] },
    rie: { def: 18, f: (p, a, N) => [rep(N, (k) => ({ ...CARAS.risa, cabezaY: [0, -5, -2, 3][k % 4], cabeza: p.cabeza - 5, inclina: [0, 1.5, 0, -1.5][(k >> 1) % 4], brazo: p.tiene ? p.brazo : 34, brazoAtras: 34 })), { ...CARAS.feliz }] },
    llora: { def: 24, f: (p, a, N) => [rep(N, (k) => ({ ...CARAS.llanto, ojos: 'cerrados', boca: (k >> 2) % 2 ? 'grito' : 'temblor', cabezaY: (k >> 1) % 2 ? 3 : 0, cabeza: p.cabeza + 4, emote: 'gota' })), { ...CARAS.llanto }] },
    aplaude: { def: 16, f: (p, a, N) => [rep(N, (k) => ({ vista: 'lado', mano: 'abierta', manoAtras: 'abierta', brazo: (k >> 1) % 2 ? 74 : 98, brazoAtras: (k >> 1) % 2 ? 112 : 88 }))] },
    encoge: { def: 14, f: (p, a, N) => [rep(N, (k) => { const u = k === 0 || k === N - 1 ? 0.5 : 1; return { brazo: 14 + 58 * u, brazoAtras: 14 + 58 * u, mano: 'abierta', manoAtras: 'abierta', cabezaY: 5 * u, cabeza: p.cabeza + 6 * u, cejas: -12, boca: 'chueca' }; })] },
    baila: { def: 32, f: (p, a, N) => [rep(N, (k) => { const j = (k >> 1) % 8, l = j % 2 ? 1 : -1; return { inclina: l * 8, salto: p.salto + (k % 2 ? 9 : 0), brazo: p.tiene ? p.brazo : j < 4 ? (l > 0 ? 150 : 60) : 100 + l * 30, brazoAtras: j < 4 ? (l > 0 ? 60 : 150) : 100 - l * 30, pie: l > 0 ? 24 : 0, pieAtras: l > 0 ? 0 : 24, cabeza: p.cabeza - l * 6, ...(k % 16 > 13 ? { vista: 'lado' } : {}) }; })] },
    gira: { def: 8, f: (p, a, N) => [rep(N, (k) => { const j = Math.floor((k / N) * 4); return { vista: ['lado', 'espalda', 'lado', 'frente'][j], mira: j === 2 ? -p.mira : p.mira, salto: p.salto + (k % 2 ? 5 : 0) }; })] },
    golpea: { def: 9, f: (p, a, N) => [rep(N, (k) => (k < 3 ? { vista: 'lado', inclina: -7 * p.mira, brazo: -40, mano: 'puno' } : k < 6 ? { vista: 'lado', x: p.x + 26 * p.mira, inclina: 11 * p.mira, brazo: 94, mano: 'puno' } : { vista: 'lado', x: p.x + 10 * p.mira, brazo: 50, mano: 'puno' }))] },
    tiembla: { def: 12, f: (p, a, N) => [rep(N, (k) => ({ x: p.x + (k % 2 ? 3 : -3), cabezaX: k % 2 ? -1.5 : 1.5 }))] },
    sobresalta: { def: 12, f: (p, a, N) => [rep(N, (k) => ({ ...CARAS.susto, ...(k < 2 ? { agacha: 10 } : k < 6 ? { salto: p.salto + [34, 40, 26, 10][k - 2], brazo: 110, brazoAtras: 110, cabezaY: -7, mano: 'abierta', manoAtras: 'abierta' } : { brazo: 60, brazoAtras: 60 }) })), { ...CARAS.sorpresa }] },
    celebra: { def: 18, f: (p, a, N) => [rep(N, (k) => ({ salto: p.salto + [0, 16, 28, 34, 26, 12][k % 6], brazo: p.tiene ? p.brazo : 150 + ((k >> 1) % 2) * 14, brazoAtras: 150 - ((k >> 1) % 2) * 14, boca: 'abierta' }))] },
    flota: { def: 30, f: (p, a, N) => { const s1 = num(a.alto, 200), x1 = num(a.a, p.x); return [rep(N, (k) => { const u = suave((k + 1) / N), j = k >> 1; return { x: p.x + (x1 - p.x) * u, salto: p.salto + (s1 - p.salto) * u, inclina: [0, 3, 5, 3, 0, -3, -5, -3][j % 8], pie: j % 2 ? 22 : -6, pieAtras: j % 2 ? -6 : 22 }; }), { x: x1, salto: s1 }]; } },   // sube con «salto»: la sombra se queda en el suelo
    cae: { def: 8, f: (p, a, N) => { const g = -88 * p.mira, h = 34 * p.escala; return [rep(N, (k) => ({ rot: k === 0 ? g * 0.15 : k === 1 ? g * 0.6 : g, salto: k < 2 ? h * 0.4 * k : h + (k === 3 ? 12 : 0), brazo: 120, brazoAtras: 120, pie: k < 3 ? 20 : 0 })), { rot: g, salto: h, brazo: 80, brazoAtras: 80 }]; } },   // de pie → en el suelo en 3 dibujos; rebota una vez y se queda tumbado
    levanta: { def: 6, f: (p, a, N) => [rep(N, (k) => { const u = k < 2 ? 1 : k === 2 ? 0.45 : 0; return { rot: p.rot * u, salto: p.salto * u, agacha: k > 2 ? 10 : 0, brazo: 14, brazoAtras: 14 }; }), { rot: 0, salto: 0, brazo: 14, brazoAtras: 14 }] },
    mueve: { largo: (p, a) => Math.max(1, Math.round(Math.hypot(num(a.a, p.x) - p.x, num(a.y1, p.y) - p.y) / num(a.paso, 22))), f: (p, a, N) => { const x1 = num(a.a, p.x), y1 = num(a.y1, p.y); return [rep(N, (k) => { const u = a.suave === false ? (k + 1) / N : suave((k + 1) / N); return { x: p.x + (x1 - p.x) * u, y: p.y + (y1 - p.y) * u }; }), { x: x1, y: y1 }]; } },   // se desliza: carros, aviones, nubes
    vuela: {       // sale despedido: acelera, gira y puede crecer hacia la cámara
      def: 9, f: (p, a, N) => { const x1 = num(a.a, p.x), y1 = num(a.y1, p.y), e1 = p.escala * num(a.crece, 1), giro = 360 * num(a.vueltas, 1) * (x1 < p.x ? -1 : 1); return [rep(N, (k) => { const u = Math.pow((k + 1) / N, 1.5); return { x: p.x + (x1 - p.x) * u, y: p.y + (y1 - p.y) * u, escala: p.escala + (e1 - p.escala) * u, rot: p.rot + giro * u, capa: a.crece ? 9 : p.capa }; }), { x: x1, y: y1, escala: e1, rot: p.rot + giro, capa: a.crece ? 9 : p.capa }]; },
    },
  };

  // ── Cámara: encuadra a quien se le diga, o corta sola siguiendo el diálogo ──
  const quieta = { empuje: 0, sacude: 0 };   // el empuje y la sacudida no pasan de un plano al siguiente
  function encuadre(it, k, E, donde, av, pl) {
    const gente = E.gente; let { plano } = it; if (!PLANOS.includes(plano)) { av(donde, `plano «${plano}» no existe.${parecido(plano, PLANOS)}`, 1); plano = 'general'; }
    const en = (id) => { const q = E.pistas[id]; return q.out[k] || (k >= q.out.length ? q.p : q.out[0]) || q.p; };
    if (plano === 'general') {
      if (!alto && W > 1000) return { x: MX, y: MY, zoom: 1, ...quieta, ...it, pl };   // en vertical y cuadrado se abre o se cierra hasta que quepan todos
      const xs = Object.keys(gente).flatMap((id) => [gente[id].p.x, en(id).x]).filter((x) => Math.abs(x - MX) < (alto ? 400 : 580)), ta = Math.max(1, ...Object.values(gente).map((q) => q.p.escala)), x0 = Math.min(...xs, 1e9) - 88 * ta, x1 = Math.max(...xs, -1e9) + 88 * ta, z = xs.length ? tope((W * 0.96) / (x1 - x0), W > 900 ? 0.8 : 0.72, W > 900 ? 1.05 : 1.12) : 1;
      return { x: xs.length ? (x0 + x1) / 2 : MX, y: SUELO - ((alto ? 0.7 : 0.8) - 0.5) * H / z, zoom: z, ...quieta, ...it, pl };
    }
    const todos = E.pistas, ids = (it.de ? lista(it.de) : Object.keys(gente).filter((id) => en(id).visible && en(id).x > 0 && en(id).x < 1280)).filter((id) => { if (todos[id]) return true; av(donde, `«${id}» no sale en esta escena.${parecido(id, Object.keys(todos))}`, 1); return false; }); if (!ids.length) return { x: MX, y: MY, zoom: 1, ...quieta, ...it, pl };
    const cj = ids.map((id) => { const p = en(id), e = p.escala; if (!gente[id]) { const o = E.OBJ(id).caja, q = p.escala * E.OBJ(id).escala; return [p.x + o[0] * q, p.y - p.salto + o[1] * q, p.x + o[2] * q, p.y - p.salto + o[3] * q]; } const al = e * num((E.reparto[id] || {}).talla, 1); return [p.x - 62 * al, p.y - p.salto - 192 * al, p.x + 62 * al, p.y - p.salto - { grupo: -8, medio: 30, cara: 76 }[plano] * al]; });
    const x0 = Math.min(...cj.map((c) => c[0])), y0 = Math.min(...cj.map((c) => c[1])), x1 = Math.max(...cj.map((c) => c[2])), y1 = Math.max(...cj.map((c) => c[3])), an = alto ? { grupo: 0.92, medio: 0.66, cara: 0.84 }[plano] : 0.84;
    const z = tope(Math.min((W * an) / Math.max(20, x1 - x0), (H * (plano === 'grupo' ? 0.66 : 0.72)) / Math.max(20, y1 - y0)), alto ? 0.72 : 1, 3.2), arriba = alto ? (plano === 'cara' ? 0.27 : 0.3) : plano === 'cara' ? 0.22 : 0.26;
    return { x: (x0 + x1) / 2, y: y0 + (H / 2 - H * arriba) / z, zoom: z, ...quieta, ...it, pl };
  }
  function camaraSola(E, T) {      // abre en general, corta a quien habla y vuelve; nunca dos cortes en menos de 1,5 s ni más de 7 s sin cortar
    const ev = Object.entries(E.gente).flatMap(([id, p]) => p.marcas.filter((m) => m.haz === 'habla').map((m) => ({ ...m, id }))).sort((a, b) => a.k - b.k), items = [{ plano: 'general', empuje: 0.05 }], MIN = 1.5 * POR_SEG, seg = (k) => k / POR_SEG; let ult = 0, foco = null;
    ev.forEach((e, i) => {
      if (e.k - ult >= MIN) { items.push(e.id === foco ? { t: seg(e.k), plano: 'general', empuje: 0.05 } : { t: seg(e.k), plano: 'medio', de: e.id, empuje: 0.04 }); foco = e.id === foco ? null : e.id; ult = e.k; }
      const v = e.fin + 6, s = ev[i + 1]; if (foco && v - ult >= MIN && (!s || s.k - v >= MIN) && T - v >= MIN) { items.push({ t: seg(v), plano: 'general', empuje: 0.05 }); foco = null; ult = v; }
    });
    const ids = Object.keys(E.gente), o = []; items.forEach((it, i) => { o.push(it); const a = it.t || 0, b = i + 1 < items.length ? items[i + 1].t : seg(T); let t = a, n = 0; while (b - t > 7.4 && ids.length) { t += Math.min(4.5, (b - t) / 2); n++; const id = it.de || ids[n % ids.length], q = E.gente[id].out[Math.round(t * POR_SEG)] || E.gente[id].p; o.push(n % 2 && q.visible && q.x > 200 && q.x < 1080 ? { t, plano: it.plano === 'medio' ? 'cara' : 'medio', de: id, empuje: 0.04 } : { t, plano: it.plano, de: it.de, empuje: 0.05 }); } }); return o;
  }

  // ── Pistas: una lista de poses, un dibujo tras otro ─────────────────────
  const NUMERICAS = Object.keys(POSE).filter((k) => typeof POSE[k] === 'number'), DE_PASO = ['t', 'en', 'llega', 'haz', 'di', 'gesto', 'globo', 'alto', 'a', 'paso', 'cara', 'nota', 'audio', 'y1', 'crece', 'vueltas', 'plano', 'de', 'por', 'suelto', 'suave', 'plal'];
  const DE_LISTA = { boca: () => Object.keys(BOCAS), vista: () => VISTAS, ojos: () => OJOS, mano: () => MANOS, manoAtras: () => MANOS, emote: () => Object.keys(EMOTES) };
  function leerPose(it, base, donde, av, OBJ) {
    const c = {}; if (it.cara != null) { if (tiene(CARAS, it.cara)) Object.assign(c, CARAS[it.cara]); else av(donde, `cara «${it.cara}» no existe.${parecido(it.cara, Object.keys(CARAS))}`, 1); }
    for (const [k, v] of Object.entries(it)) {
      if (DE_PASO.includes(k)) continue; if (!tiene(base, k)) { av(donde, `propiedad «${k}» no existe.${parecido(k, [...Object.keys(base), ...DE_PASO])}`, 1); continue; }
      if (typeof base[k] === 'number' && !Number.isFinite(v)) { av(donde, `«${k}» debe ser un número.`, 1); continue; }
      if (DE_LISTA[k] && v != null && !DE_LISTA[k]().includes(v)) { av(donde, `${k} «${v}» no existe.${parecido(v, DE_LISTA[k]())}`, 1); continue; } if (DE_LISTA[k] && v == null && k !== 'emote') continue;
      if ((k === 'tiene' || k === 'tieneAtras') && v && !OBJ(v)) { av(donde, `«${v}» no es un objeto del catálogo ni está en «objetos».${parecido(v, Object.keys(OBJETOS))}`, 1); continue; }
      c[k] = k === 'escala' ? tope(v, 0.02, 30) : v;
    }
    return c;
  }
  function nuevaPista(base, av, OBJ, C) {
    const P = { base, out: [], marcas: [], p: { ...base }, hasta(k, q) { while (P.out.length < k && P.out.length <= MAX_DIB) P.out.push(q || { ...P.p }); } };
    P.suma = (it, aqui, ini = 0, encuadrar = null) => {
      if (!objeto(it)) { av(aqui, 'cada paso es un objeto: { … }.', 1); return; } const orig = it, { out } = P;
      if (it.t != null) { const d = Math.round(num(it.t, 0) * POR_SEG) + ini; if (d < out.length - (C.holgura || 0)) av(aqui, `debía empezar en ${it.t} s, pero lo anterior termina en ${((out.length - ini) / POR_SEG).toFixed(1)} s. Acorta lo anterior, retrásalo o usa "pasos".`, 1); P.hasta(d); }
      if (it.plano != null) { if (encuadrar) it = encuadrar(it, out.length, aqui); else av(aqui, '«plano» solo va en la cámara.', 1); }
      const cambio = leerPose(it, base, aqui, av, OBJ), p0 = P.p;
      if (it.haz) {
        const A = tiene(ACCIONES, it.haz) ? ACCIONES[it.haz] : null; if (!A) { av(aqui, `acción «${it.haz}» no existe.${parecido(it.haz, Object.keys(ACCIONES))}`, 1); return; }
        if ((it.haz === 'camina' || it.haz === 'corre') && !Number.isFinite(it.a)) { av(aqui, '«' + it.haz + '» necesita "a": la x de destino.', 1); return; }
        if (it.por != null && !['izquierda', 'derecha'].includes(it.por)) av(aqui, '"por" es "izquierda" o "derecha".', 1); if (it.haz === 'entra') cambio.visible = true;
        const p = { ...p0, ...cambio }; let N, h = null, aa = it;
        if (it.haz === 'habla') { h = C.habla(orig, out.length, P); N = h.N; aa = { ...it, di: it.di == null ? null : String(it.di) }; if (!C.globos || it.globo === false) aa.globo = false; } else N = tope(Math.round(num(it.en, A.largo ? A.largo(p, it) : A.def)), 1, 600);
        const [ds, fin] = A.f(p, aa, N, it.haz === 'habla' ? h : undefined); P.marcas.push({ haz: it.haz, k: out.length, fin: out.length + ds.length, h, it: orig }); ds.forEach((d) => out.push({ ...p, ...d })); P.p = { ...p, ...(fin || {}) }; return;
      }
      if (it.di != null) av(aqui, '"di" va con "haz": "habla".', 1);
      // pose: en = cuántos dibujos dura; llega = en cuántos de ellos se mueve hasta la pose nueva (1 = corte)
      const N = tope(Math.round(num(it.en, num(it.llega, 1))), 1, 600), L = tope(Math.round(num(it.llega, 1)), 1, N), p = { ...p0, ...cambio }; P.p = p;
      for (let k = 1; k <= N; k++) {
        const q = { ...p }; if (k < L) for (const c of Object.keys(cambio)) if (typeof base[c] === 'number' && c !== 'mira' && c !== 'capa') q[c] = p0[c] + (p[c] - p0[c]) * suave(k / L);
        if (k === 1 && N > 1 && out.length && 'vista' in base) { if ((p0.vista === 'espalda') !== (p.vista === 'espalda') && p0.vista !== 'lado' && p.vista !== 'lado') q.vista = 'lado'; else if (p0.mira !== p.mira && p0.vista === 'lado' && p.vista === 'lado') q.vista = 'frente'; }   // girar pasa por la vista intermedia durante un dibujo
        out.push(q);
      }
    };
    return P;
  }

  // ── Subtítulos: pocas palabras a la vez, con la que suena resaltada ─────
  function subtitula(pal, t0, quien, tinta) {
    const cabe = alto ? 21 : 36, G = []; let g = [], n = 0; pal.forEach((q, i) => { if (n + q.w.length > cabe && g.length) { G.push(g); g = []; n = 0; } g.push(q); n += q.w.length + 1; if (q.p >= 2 || (q.p === 1 && n > cabe * 0.45)) { G.push(g); g = []; n = 0; } }); if (g.length) G.push(g);
    return G.map((l, i) => { const a = l[0].a, b = l[l.length - 1].b, s = G[i + 1]; return { a: t0 + a, b: t0 + (s ? Math.min(s[0].a, b + 0.35) : b + 0.25), pal: l.map((q) => ({ w: q.w, a: t0 + q.a, b: t0 + q.b })), quien, tinta }; });
  }

  // ── Compilar ────────────────────────────────────────────────────────────
  const CORTES = ['seco', 'papel', 'rasgado', 'circulo', 'fundido', 'barrido'], N_CORTE = { papel: 5, rasgado: 6, circulo: 8, fundido: 6, barrido: 4 }, SONIDOS = ['golpe', 'pop', 'papel', 'viento', 'brillo'];
  const CLAVES = {
    guion: ['titulo', 'formato', 'texto', 'reparto', 'objetos', 'escenas', 'srt', 'sonido', 'nota'], escena: ['nombre', 'fondo', 'camara', 'carteles', 'pistas', 'pasos', 'dura', 'clima', 'luz', 'corte', 'piezas', 'dice', 'nota'], reparto: ['cabeza', 'cuerpo', 'piel', 'ropa', 'ropa2', 'prenda', 'manga', 'mangas', 'manos', 'pantalon', 'zapatos', 'pelo', 'piezas', 'pose', 'animal', 'accesorios', 'nariz', 'rubor', 'pestanas', 'talla', 'subtitulo', 'nombre', 'nota'],
    cartel: ['t', 'dura', 'texto', 'estilo', 'x', 'y', 'tam', 'rot', 'color', 'fondo', 'de', 'a', 'antes', 'despues', 'decimales', 'cuenta', 'nota'], decorado: ['pieza', 'x', 'y', 'escala', 'rot', 'mira', 'color', 'texto', 'prof', 'delante', 'repite', 'dibujo', 'nota'],
  };
  const PASO = ['dice', 'camara', 'cartel', 'suena', 'espera', 'nota'];

  function compilar(guion, { voz = null } = {}) {
    const avisos = [], vistos = new Set(); if (!objeto(guion)) guion = {};
    const av = (donde, texto, grave = 0) => { const k = donde + texto.replace(/[\d.]+/g, ''); /* el mismo problema en varios dibujos se avisa una vez */ if (!vistos.has(k)) { vistos.add(k); avisos.push({ donde, texto, grave: !!grave }); } }, callado = () => {};
    const revisaClaves = (o, tipo, donde) => Object.keys(o).forEach((k) => { if (!CLAVES[tipo].includes(k)) av(donde, `no conozco «${k}».${parecido(k, CLAVES[tipo])}`, 1); });
    const G = JSON.parse(JSON.stringify(guion)); revisaClaves(G, 'guion', 'guion'); const formato = G.formato == null ? 'horizontal' : G.formato; if (!tiene(FORMATOS, formato)) av('guion', `formato «${formato}» no existe.${parecido(formato, Object.keys(FORMATOS))}`, 1); [W, H] = FORMATOS[tiene(FORMATOS, formato) ? formato : 'horizontal']; alto = H > W;
    const modoTexto = ['globos', 'subtitulos', 'ambos', 'nada'].includes(G.texto) ? G.texto : W > H ? 'globos' : 'subtitulos'; if (G.texto != null && G.texto !== modoTexto) av('guion', '"texto" es "globos", "subtitulos", "ambos" o "nada".', 1);
    const globos = modoTexto === 'globos' || modoTexto === 'ambos', subtitulos = modoTexto === 'subtitulos' || modoTexto === 'ambos';

    // reparto y objetos
    const revisarDibujo = (d, donde) => { if (!Array.isArray(d)) { av(donde, '"dibujo" es una lista de figuras.', 1); return []; } return d.filter((f, i) => { if (Array.isArray(f) && FIGURAS.includes(f[0])) return true; av(`${donde}[${i}]`, `figura «${f && f[0]}» no existe.${parecido(f && f[0], FIGURAS)}`, 1); return false; }); };
    const reparto = Object.create(null); for (const [id, r0] of Object.entries(objeto(G.reparto) ? G.reparto : {})) {
      const d = `reparto.${id}`, r = objeto(r0) ? r0 : {}; revisaClaves(r, 'reparto', d); if (PASO.includes(id)) av(d, `«${id}» es una palabra del guion: usa otro nombre.`, 1);
      for (const [k, tabla] of [['cabeza', CABEZAS], ['cuerpo', CUERPOS], ['prenda', PRENDAS], ['animal', ANIMALES]]) if (r[k] != null && !tiene(tabla, r[k])) { av(d, `${k} «${r[k]}» no existe.${parecido(r[k], Object.keys(tabla))}`, 1); delete r[k]; }
      if (typeof r.pelo === 'string') r.pelo = { estilo: r.pelo }; if (r.pelo != null && (!objeto(r.pelo) || !tiene(PELOS, r.pelo.estilo))) { av(d, `pelo «${objeto(r.pelo) ? r.pelo.estilo : r.pelo}» no existe.${parecido(objeto(r.pelo) ? r.pelo.estilo : r.pelo, Object.keys(PELOS))}`, 1); delete r.pelo; }
      for (const k of ['piel', 'ropa', 'ropa2', 'mangas', 'manos', 'pantalon', 'zapatos', 'subtitulo']) if (r[k] != null && color(r[k], '') === '') { av(d, `«${k}» debe ser un color como "#c8553d".`, 1); delete r[k]; }
      r.acc = lista(r.accesorios).map((a) => { const n = objeto(a) ? a.pieza : a; if (!tiene(ACCESORIOS, n)) { av(d, `accesorio «${n}» no existe.${parecido(n, Object.keys(ACCESORIOS))}`, 1); return null; } return { n, A: ACCESORIOS[n], c: color(objeto(a) ? a.color : null, ACCESORIOS[n].c) }; }).filter(Boolean);
      r.piezas = lista(r.piezas).filter(objeto).map((q, i) => ({ ...q, dibujo: revisarDibujo(q.dibujo, `${d}.piezas[${i}]`) })); reparto[id] = r;
    }
    const hechos = new Map(), misObjetos = objeto(G.objetos) ? G.objetos : {}; const hazObjeto = (o, n, d) => { const b = n != null && tiene(OBJETOS, n) ? OBJETOS[n] : null; let dib = o && o.dibujo ? revisarDibujo(o.dibujo, d) : b ? b[1](color(o && o.color, b[0]), o || {}) : null; if (!dib || !dib.length) return null; const q = pieza(dib, d); return q ? { dibujo: dib, escala: tope(num(o && o.escala, 1), 0.02, 30), caja: [q.x, q.y, q.x + q.w, q.y + q.h] } : null; };
    const OBJ = (id) => { if (typeof id !== 'string') return null; if (!hechos.has(id)) { const o = tiene(misObjetos, id) && objeto(misObjetos[id]) ? misObjetos[id] : null; if (o && o.pieza != null && !tiene(OBJETOS, o.pieza)) av(`objetos.${id}`, `pieza «${o.pieza}» no existe.${parecido(o.pieza, Object.keys(OBJETOS))}`, 1); hechos.set(id, hazObjeto(o, o && o.pieza != null ? o.pieza : id, `objetos.${id}`)); } return hechos.get(id); };
    Object.keys(misObjetos).forEach((id) => { if (!OBJ(id)) av(`objetos.${id}`, 'necesita "pieza" (del catálogo) o "dibujo".', 1); });

    // escenas: dejar todo en la misma forma
    if (G.escenas != null && !Array.isArray(G.escenas)) av('guion', '"escenas" es una lista.', 1); const ES = (Array.isArray(G.escenas) ? G.escenas : []).filter(objeto).slice(0, 200), frase = (v) => (typeof v === 'string' ? { haz: 'habla', di: v } : objeto(v) ? { ...v, di: v.di ?? v.texto, texto: undefined, haz: 'habla' } : null);
    ES.forEach((e, i) => { e.nom = String(e.nombre || `escena ${i + 1}`); revisaClaves(Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'nom')), 'escena', e.nom); e.dice = lista(e.dice).map(frase).filter(Boolean); if (e.pasos != null && !Array.isArray(e.pasos)) { av(e.nom, '"pasos" es una lista.', 1); e.pasos = null; } e.pasos = lista(e.pasos).filter(objeto); e.pasos.forEach((p) => { if (p.dice != null) p.dice = lista(p.dice).map(frase).filter(Boolean); }); e.pistas = objeto(e.pistas) ? e.pistas : {}; e.carteles = lista(e.carteles).map((c) => (typeof c === 'string' ? { texto: c } : c)).filter(objeto); e.carteles.forEach((c, k) => revisaClaves(c, 'cartel', `${e.nom} › cartel ${k + 1}`)); });

    let hablas = new Map(), frases = [];
    const armar = (e, i, avisa) => {   // del guion a las pistas: se hace dos veces, la segunda con los tiempos de la voz
      const nom = e.nom, E = { pistas: Object.create(null), gente: Object.create(null), OBJ, reparto }, C = { globos, habla(it, k, P) { const h = hablas.get(it) || fraseEstimada(it.di, num(it.en, 0) || 0); frases.push({ it, k, i, h, quien: P.quien }); return h; } }, enPasos = []; for (const p of e.pasos) for (const id of Object.keys(p)) if (!PASO.includes(id) && reparto[id] && !enPasos.includes(id)) enPasos.push(id);
      const llega = (id) => { for (const p of e.pasos) for (const q of lista(p[id])) if (objeto(q)) return q.haz === 'entra' && q.a == null ? (q.por === 'izquierda' ? -1 : q.por === 'derecha' ? 1 : 0) : 0; return 0; }, lados = new Map(enPasos.map((id) => [id, llega(id)])); enPasos.sort((a, b) => lados.get(a) - lados.get(b));   // quien entra por un lado se queda en ese lado y no atraviesa a nadie
      const sitios = alto ? [[640], [490, 790], [410, 640, 870], [380, 555, 725, 900]] : [[640], [440, 840], [340, 640, 940], [250, 510, 770, 1030]], S = sitios[Math.min(enPasos.length, 4) - 1] || [640];
      const pista = (id, donde) => {
        if (E.pistas[id]) return E.pistas[id]; if (!reparto[id] && !OBJ(id)) { avisa(donde, `«${id}» no está en «reparto» ni es un objeto.${parecido(id, [...Object.keys(reparto), ...Object.keys(misObjetos), ...Object.keys(OBJETOS)])}`, 1); return null; }
        const r = reparto[id], n = enPasos.indexOf(id), base = { ...POSE, escala: r ? (alto ? 1.9 : 1.5) : alto ? 1.25 : 1, ...(n >= 0 ? { x: S[Math.min(n, S.length - 1)], mira: n > 0 && n >= enPasos.length / 2 ? -1 : 1 } : {}) }; if (r && objeto(r.pose)) Object.assign(base, leerPose(r.pose, base, `reparto.${id}.pose`, avisa, OBJ));
        const P = nuevaPista(base, avisa, OBJ, C); P.quien = id; E.pistas[id] = P; if (r) E.gente[id] = P; return P;
      };
      for (const [id, items] of Object.entries(e.pistas)) { const P = pista(id, nom); if (P) lista(items).forEach((it, k) => P.suma(it, `${nom} › ${id}[${k}]`)); }
      const nar = nuevaPista({ ...POSE }, avisa, OBJ, C); nar.quien = null; e.dice.forEach((it, k) => nar.suma(it, `${nom} › dice[${k}]`)); const cams = [], carteles = e.carteles.map((c) => ({ ...c })), suena = []; let K = 0;
      e.pasos.forEach((paso, n) => {   // cada paso empieza cuando termina el anterior
        const donde = `${nom} › paso ${n + 1}`, ini = K; let fin = ini;
        for (const [id, v] of Object.entries(paso)) { if (PASO.includes(id)) continue; const nueva = !E.pistas[id], P = pista(id, donde); if (!P) continue; if (nueva && ini) P.hasta(ini, { ...P.p, visible: false }); P.hasta(ini); let suelto = false; lista(v).forEach((it, k) => { P.suma(it, `${donde} › ${id}${Array.isArray(v) ? `[${k}]` : ''}`, ini); if (objeto(it) && it.suelto) suelto = true; }); if (!suelto) fin = Math.max(fin, P.out.length); }
        if (paso.dice) { nar.hasta(ini); paso.dice.forEach((it, k) => nar.suma(it, `${donde} › dice`, ini)); fin = Math.max(fin, nar.out.length); }
        for (const c of lista(paso.camara)) if (objeto(c)) cams.push({ ...c, t: ini / POR_SEG + num(c.t, 0), dn: donde }); else if (typeof c === 'string') cams.push({ plano: c, t: ini / POR_SEG, dn: donde });
        for (const s of lista(paso.suena)) { const q = objeto(s) ? s : { tipo: s }; if (SONIDOS.includes(q.tipo)) suena.push({ k: ini + Math.round(num(q.t, 0) * POR_SEG), tipo: q.tipo }); else avisa(donde, `sonido «${q.tipo}» no existe.${parecido(q.tipo, SONIDOS)}`, 1); }
        fin += Math.round(tope(num(paso.espera, 0), 0, 600)); K = Math.max(fin, ini + 1);
        for (const c0 of lista(paso.cartel)) { const c = typeof c0 === 'string' ? { texto: c0 } : c0; if (!objeto(c)) continue; revisaClaves(c, 'cartel', donde + ' › cartel'); carteles.push({ ...c, t: ini / POR_SEG + num(c.t, 0), dura: num(c.dura, Math.max(1.8, (K - ini) / POR_SEG - num(c.t, 0))) }); }
      });
      const T = Math.min(MAX_DIB + 1, Math.max(1, Math.round(num(e.dura, 0) * POR_SEG), nar.out.length, K, ...Object.values(E.pistas).map((p) => p.out.length), ...(e.pasos.length ? [] : carteles.map((c) => Math.round((num(c.t, 0) + num(c.dura, 2)) * POR_SEG)))));
      return { E, nar, cams, carteles, suena, T };
    };
    ES.forEach((e, i) => armar(e, i, callado)); frases.sort((a, b) => a.i - b.i || a.k - b.k); const paraVoz = frases.map((f) => ({ quien: f.quien ? String(reparto[f.quien] && reparto[f.quien].nombre || f.quien[0].toUpperCase() + f.quien.slice(1)) : '', di: f.it.di })), dichos = frases.map((f) => VOZ.trozos(f.it.di || '')), hablado = dichos.some((d) => d.length); let modo = 'estimada', res = null;
    if (hablado && G.srt) { const s = typeof G.srt === 'string' ? VOZ.leerSRT(G.srt) : lista(G.srt).filter((x) => objeto(x) && Number.isFinite(x.desde) && Number.isFinite(x.hasta)); res = VOZ.porSRT(dichos, s, voz ? voz.dur : 0); if (res) modo = 'srt'; else av('Voz', 'los subtítulos no se parecen a lo que dicen los personajes: se usa el audio o un ritmo calculado.'); }
    if (hablado && !res && voz) { if (voz.hay) { res = VOZ.porPausas(dichos, voz); modo = 'voz'; } else av('Voz', 'el audio está en silencio.', 1); }
    const voces = []; if (res) frases.forEach((f, i) => { const r = res[i]; if (!r) return; const d = Math.max(0, r.pal[0].a - 0.08), A = r.A + d, pal = r.pal.map((q) => ({ ...q, a: q.a - d, b: q.b - d })), B = Math.min(r.B, A + pal[pal.length - 1].b + 0.22); hablas.set(f.it, { N: Math.max(2, Math.ceil((B - A) * POR_SEG - 0.05)), pal, A, B }); });
    frases = []; const dibujos = [], escenas = [], subs = [], sonidos = []; let finVoz = -1, nFr = 0;

    ES.forEach((e, ne) => {
      if (dibujos.length >= MAX_DIB) return; const nom = e.nom, A = armar(e, ne, av), { E, T } = A, { pistas, gente } = E, k0 = dibujos.length;
      let F0 = e.fondo; const pide = objeto(F0) ? F0.base : F0 == null ? 'parque' : F0; let F = null; if (pide != null) { if (typeof pide === 'string' && tiene(FONDOS, pide)) F = fondoDe(pide); else av(nom, `fondo «${pide}» no existe.${parecido(pide, Object.keys(FONDOS))}`, 1); } F = F || (objeto(F0) && F0.capas ? { cielo: '#a9d8e6', capas: [] } : fondoDe('parque'));
      if (objeto(F0)) F = { cielo: color(F0.cielo || F0.color, F.cielo), capas: [...(F0.color && pide === 'liso' ? [{ prof: 0.5, dibujo: [['elipse', 640, 420, 430, 330, tono(color(F0.color, '#e9dcc3'), 1.35)]] }, { prof: 1, dibujo: [['curva', [-500, 1700, -500, 556, 640, 548, 1800, 556, 1800, 1700], tono(color(F0.color, '#e9dcc3'), 0.88)]] }] : F.capas), ...lista(F0.capas).filter(objeto).map((c, i) => ({ ...c, dibujo: revisarDibujo(c.dibujo, `${nom} › fondo.capas[${i}]`) }))] };
      const deco = lista(e.piezas).filter(objeto).flatMap((o, i) => { const d = `${nom} › piezas[${i}]`; revisaClaves(o, 'decorado', d); const q = hazObjeto(o, o.pieza, d); if (!q) { av(d, `pieza «${o.pieza}» no existe.${parecido(o.pieza, Object.keys(OBJETOS))}`, 1); return []; } const rp = objeto(o.repite) ? o.repite : {}, n = tope(Math.round(num(rp.n, 1)), 1, 40), ps = Array.isArray(rp.paso) ? rp.paso : [rp.paso]; return rep(n, (j) => ({ q, d: d + j, x: num(o.x, 640) + j * num(ps[0], 120), y: num(o.y, 600) + j * num(ps[1], 0), escala: num(o.escala, 1) * q.escala, rot: num(o.rot, 0), m: o.mira < 0 ? -1 : 1, prof: tope(num(o.prof, 1), 0, 2.5), delante: !!o.delante })); });
      const atras = deco.filter((o) => !o.delante).sort((a, b) => a.prof - b.prof), luz = e.luz == null ? null : tiene(LUCES, e.luz) ? LUCES[e.luz] : (av(nom, `luz «${e.luz}» no existe.${parecido(e.luz, Object.keys(LUCES))}`, 1), null); let clima = e.clima; if (clima != null && !tiene(CLIMAS, clima)) { av(nom, `clima «${clima}» no existe.${parecido(clima, Object.keys(CLIMAS))}`, 1); clima = null; }
      let corte = objeto(e.corte) ? e.corte.tipo : e.corte; if (corte != null && !CORTES.includes(corte)) { av(nom, `corte «${corte}» no existe.${parecido(corte, CORTES)}`, 1); corte = null; } if (!ne || corte === 'seco') corte = null;

      // cámara
      let nPl = 0; const cam = nuevaPista(CAMARA, av, OBJ, { habla: () => ({ N: 1, pal: [] }) }), aMano = [...(Array.isArray(e.camara) ? e.camara : objeto(e.camara) ? [e.camara] : typeof e.camara === 'string' && e.camara !== 'auto' ? [{ plano: e.camara }] : []), ...A.cams], enc = (it, k, d) => encuadre(it, it.t != null ? Math.max(k, Math.round(it.t * POR_SEG)) : k, E, d, av, ++nPl), auto = !aMano.length && (e.camara === 'auto' || (e.camara == null && e.pasos.length));
      if (aMano.length && aMano[0].t > 0) aMano.unshift({ plano: 'general' }); (auto ? camaraSola(E, T) : aMano).forEach((it, i) => { const { dn, ...q } = objeto(it) ? it : {}; cam.suma(q, dn ? `${dn} › camara` : `${nom} › camara[${i}]`, 0, enc); }); if (!cam.out.length) cam.suma({ plano: 'general' }, nom, 0, enc);
      const vistaCam = (k) => cam.out[k] || cam.p, tramos = []; for (let k = 0; k < T; k++) { const c = vistaCam(k), u = tramos[tramos.length - 1]; if (u && u.pl === c.pl) u.fin = k + 1; else tramos.push({ pl: c.pl, ini: k, fin: k + 1 }); }

      // golpes y sonidos que salen solos de las acciones
      const sac = new Map(), t0 = k0 / POR_SEG, son = (k, tipo, vol) => sonidos.push({ t: t0 + k / POR_SEG, tipo, vol }); if (corte) son(0, { papel: 'papel', rasgado: 'papel', circulo: 'pop', fundido: 'viento', barrido: 'viento' }[corte], corte === 'papel' || corte === 'rasgado' ? 1.6 : 0.8);
      for (const P of Object.values(pistas)) { for (const m of P.marcas) { const s = { cae: ['golpe', 2, 1], golpea: ['golpe', 3, 0.9], sobresalta: ['pop', 2, 0.9], vuela: ['viento', 3, 1], salta: ['pop', 3, 0.5], gira: ['viento', 2, 0.4] }[m.haz]; if (s) son(m.k + s[1], s[0], s[2]); if (m.haz === 'cae' || m.haz === 'golpea') [9, -7, 4].forEach((v, j) => sac.set(m.k + (m.haz === 'cae' ? 2 : 3) + j, v)); } let ant = null; P.out.forEach((q, k) => { if (q.emote && q.emote !== ant) son(k, q.emote === 'idea' ? 'brillo' : 'pop', 0.6); ant = q.emote; }); }
      for (const s of A.suena) son(s.k, s.tipo, 1); for (const c of A.carteles) if (c.estilo !== 'fuente') son(Math.round(num(c.t, 0) * POR_SEG) + 1, c.estilo === 'numero' ? 'brillo' : 'papel', 0.7);

      // voz y subtítulos
      for (const P of [A.nar, ...Object.values(pistas)]) for (const m of P.marcas) if (m.haz === 'habla' && m.h) { const t = t0 + m.k / POR_SEG; if (m.h.B != null) voces.push({ t, de: m.h.A, dur: m.h.B - m.h.A }); nFr++; if (m.h.pal.length && (P === A.nar ? modoTexto !== 'nada' : subtitulos)) subs.push(...subtitula(m.h.pal, t, P.quien, color((reparto[P.quien] || {}).subtitulo, '#ffd84d'))); }
      const habladas = [A.nar, ...Object.values(pistas)].flatMap((P) => P.marcas.filter((m) => m.haz === 'habla' && m.h && m.h.pal.length).map((m) => ({ ...m, q: P.quien || 'la voz' }))).sort((a, b) => a.k - b.k); habladas.forEach((m, i) => { const s = habladas[i + 1]; if (s && s.k < m.fin - 3) av(nom, `«${m.q}» y «${s.q}» hablan a la vez en ${(s.k / POR_SEG).toFixed(1)} s. Ponlos en pasos distintos.`); });

      let firmaEsc = '', quieta = 0, firmaCam = '', plano = 0; const edadEm = {}, antesVis = {};
      for (let k = 0; k < T; k++) {
        const c0 = vistaCam(k), tr = tramos.find((t) => k < t.fin), u = (k - tr.ini) / Math.max(1, tr.fin - tr.ini), zz = tope(c0.zoom * (1 + c0.empuje * u), 0.3, 12), sa = (sac.get(k) || 0) + (c0.sacude ? c0.sacude * (k % 2 ? 1 : -1) : 0), c = { ...c0, zoom: zz, x: c0.x + (sa * 0.5) / zz, y: c0.y + sa / zz }, info = { caras: [], globos: [] }, els = [], nubes = [];
        const capa = (pr) => { const z = 1 + (zz - 1) * pr, cx = MX + (c.x - MX) * pr, cy = MY + (c.y - MY) * pr; return { z, x: W / 2 - cx * z, y: H / 2 - cy * z }; }, ponDeco = (o) => { const q = capa(o.prof); els.push(poner(o.q.dibujo, { x: q.x + o.x * q.z, y: q.y + o.y * q.z, rot: o.rot, s: o.escala * q.z, m: o.m }, o.d, { grupo: 'decorado', sombra: 1.3 })); };
        let j = 0; F.capas.forEach((q, i) => { const pr = num(q.prof, 1); while (j < atras.length && atras[j].prof < pr) ponDeco(atras[j++]); const v = capa(pr); els.push(poner(lista(q.dibujo), { x: v.x, y: v.y, rot: 0, s: v.z, m: 1 }, `fondo${i}`, { sombra: num(q.sombra, 1.8) })); }); while (j < atras.length) ponDeco(atras[j++]);
        const prof = (id, p) => p.capa * 1e5 + (gente[id] || p.y > 500 ? p.y : SUELO), orden = Object.keys(pistas).map((id) => [id, pistas[id].out[k] || pistas[id].p]).filter(([, p]) => p.visible).sort((a, b) => prof(...a) - prof(...b));
        for (const [id, p0] of orden) {
          const p = { ...p0 };
          if (!gente[id]) { const o = OBJ(id), s = p.escala * o.escala * c.zoom; els.push(poner(o.dibujo, { x: W / 2 + (p.x - c.x) * c.zoom, y: H / 2 + (p.y - p.salto - c.y) * c.zoom, rot: p.rot + p.inclina, s, m: p.mira < 0 ? -1 : 1 }, id, { grupo: id })); continue; }
          if (p.ojos === 'abiertos' && !p.voz && (k + Math.round(azar(id, 3) * 40)) % 43 === 42) p.ojos = 'cerrados';   // parpadeo
          const ee = edadEm[id]; edadEm[id] = p.emote ? (ee && ee.e === p.emote ? { e: p.emote, n: ee.n + 1 } : { e: p.emote, n: 0 }) : null;
          const r = dibujarPersonaje(id, reparto[id], p, c, OBJ, info, edadEm[id] ? edadEm[id].n : 0); els.push(...r.els); if (p.di) nubes.push(...globo(id, p.di, r.cabeza, r.s, info));
          // revisión automática de este dibujo
          const t = (k / POR_SEG).toFixed(1), antes = antesVis[id], cara = info.caras[info.caras.length - 1]; if (antes && antes.k === k - 1 && Math.abs(antes.x - p.x) > 130) av(`${nom} › ${id}`, `salta ${Math.round(Math.abs(antes.x - p.x))} px de golpe en ${t} s. Usa «camina» o «llega».`); antesVis[id] = { k, x: p.x };
          if (p.voz && (cara.x < -cara.r * 0.3 || cara.x > W + cara.r * 0.3 || cara.y < -cara.r || cara.y > H + cara.r)) av(`${nom} › ${id}`, `habla fuera de cuadro en ${t} s. Encuadra a quien habla o usa "camara": "auto".`);
        }
        for (const o of deco) if (o.delante) ponDeco(o);
        const t = (k / POR_SEG).toFixed(1), fe = JSON.stringify(orden), fc = JSON.stringify(c0), limite = A.nar.out.length ? 3 : 2; quieta = fe === firmaEsc ? quieta + 1 : 0; firmaEsc = fe; plano = fc === firmaCam ? plano + 1 : 0; firmaCam = fc;
        if (quieta === limite * POR_SEG && k < T - 1) av(nom, `nadie se mueve durante ${limite} s (hacia ${t} s). Que alguien mire, cambie la cara o reaccione, o acorta la pausa.`);
        if (plano === 12 * POR_SEG) av(nom, `la cámara lleva 12 s en el mismo plano (hasta ${t} s). Corta a una cara o usa "camara": "auto".`);
        for (const g of info.globos) { for (const r of info.caras) { const dx = tope(r.x, g.x, g.x + g.w) - r.x, dy = tope(r.y, g.y, g.y + g.h) - r.y; if (Math.hypot(dx, dy) < r.r * 0.75) av(nom, `el globo de «${g.id}» tapa la cara de «${r.id}» en ${t} s.`); } for (const o of info.globos) if (o !== g && g.id < o.id && g.x < o.x + o.w && o.x < g.x + g.w && g.y < o.y + o.h && o.y < g.y + g.h) av(nom, `los globos de «${g.id}» y «${o.id}» se enciman en ${t} s.`); }
        info.caras.forEach((a, i) => info.caras.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.55) av(nom, `las caras de «${a.id}» y «${b.id}» se enciman en ${t} s.`); }));
        if (clima) { const n = CLIMAS[clima](0, k)[4]; for (let i = 0; i < n; i++) { const [d, x, y, rot] = CLIMAS[clima](i, k); els.push(poner(d, { x, y, rot, s: 1, m: 1 }, clima + (i % 12), { sombra: clima === 'lluvia' ? 0 : 0.5 })); } } if (luz) els.push(velo(luz));
        els.push(...nubes); for (const q of A.carteles) { const a = Math.round(num(q.t, 0) * POR_SEG), n = Math.round(num(q.dura, 2) * POR_SEG); if (k >= a && k < a + n && (q.texto != null || q.estilo === 'numero')) els.push(...cartel(q, k - a, a + n - 1 - k)); }
        els.push(LUZ); dibujos.push({ bg: color(F.cielo, '#a9d8e6'), els: els.filter(Boolean), escena: nom, e: ne, q: k, corte, primero: k === 0, caras: info.caras, voz: orden.filter(([, p]) => p.voz).map(([id, p]) => `${id}: ${p.voz}`).join(' / ') });
        if (dibujos.length >= MAX_DIB) { av('guion', 'dura más de 10 minutos: se corta ahí.', 1); break; }
      }
      escenas.push({ i: ne, nombre: nom, ini: t0, dur: T / POR_SEG, corte: corte ? { tipo: corte } : null, planos: tramos.map((x) => ({ ini: x.ini / POR_SEG, fin: x.fin / POR_SEG })) }); e.carteles.concat(A.carteles).forEach((c) => { if (c.estilo != null && !CARTELES.includes(c.estilo)) av(nom, `estilo de cartel «${c.estilo}» no existe.${parecido(c.estilo, CARTELES)}`, 1); });
      const lee = (it) => { if (it && it.haz === 'habla' && it.di && it.en && it.en / POR_SEG < String(it.di).split(/\s+/).length / 3.6) av(nom, `«${it.di}» dura ${(it.en / POR_SEG).toFixed(1)} s: es muy poco para leerla. Quita "en" y se calcula sola.`); }; if (!res) frases.filter((f) => f.i === ne).forEach((f) => lee(f.it));
    });
    subs.sort((a, b) => a.a - b.a); for (const s of subs) { const d = dibujos[Math.round((s.a + s.b) / 2 * POR_SEG)]; if (d && alto) for (const c of d.caras) if (Math.abs(c.x - W / 2) < W * 0.4 && Math.abs(c.y - H * 0.775) < c.r * 0.7) av(d.escena, `el subtítulo tapa la cara de «${c.id}». Sube al personaje ("y" menor) o cambia el plano.`); }
    if (!dibujos.length) av('guion', 'no tiene escenas.', 1);
    return { titulo: String(G.titulo || 'Animación'), dibujos, avisos, segundos: dibujos.length / POR_SEG, dur: dibujos.length / POR_SEG, ritmo: POR_SEG, fmt: { W, H, alto, nombre: formato }, escenas, subs, voces, paraVoz, sonidos: sonidos.filter((s) => s.t < dibujos.length / POR_SEG), sonido: G.sonido, hablado, modoVoz: hablado ? modo : null };
  }
  const fondos = new Map(), fondoDe = (n) => { if (!fondos.has(n)) fondos.set(n, FONDOS[n]()); return fondos.get(n); };

  // ── Pintar en un lienzo ─────────────────────────────────────────────────
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function papel() {   // fibra de cartulina: motas y pelitos claros y oscuros, siempre los mismos
    const c = lienzo(512, 512), x = c.getContext('2d'), im = x.createImageData(512, 512); let s = 7; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    for (let i = 0; i < im.data.length; i += 4) { const v = r(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v > 0.5 ? 255 : 30; im.data[i + 3] = Math.abs(v - 0.5) * 30; } x.putImageData(im, 0, 0); x.lineCap = 'round';
    for (let i = 0; i < 1500; i++) { const a = r() * 512, b = r() * 512, g = r() * 6.28, l = 3 + r() * 11; x.strokeStyle = r() > 0.45 ? `rgba(255,250,235,${0.05 + r() * 0.11})` : `rgba(60,30,10,${0.04 + r() * 0.08})`; x.lineWidth = 0.6 + r() * 0.9; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(g) * l, b + Math.sin(g) * l, a + Math.cos(g + 0.7) * l * 1.7, b + Math.sin(g + 0.7) * l * 1.7); x.stroke(); } return c;
  }
  class Motor {
    constructor() { this.hojas = new Map(); this.capas = new Map(); this.area = 0; this.fibra = null; this.luz = null; this.aux = []; }
    figuras(x, p, m, solo) {   // pinta las figuras de una pieza en su propio sistema de coordenadas
      for (const f of p.figs) {
        if (f.tx != null) { x.save(); x.translate(f.x, f.y); if (m < 0) x.scale(-1, 1); x.font = `700 ${f.tam}px ${FUENTE}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = solo || f.c; x.fillText(f.tx, 0, f.tam * 0.06); x.restore(); continue; }
        const d = f.P || (f.P = new Path2D(f.d)); if (f.g) { x.lineWidth = f.g; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = solo || f.c; x.stroke(d); if (!solo) { x.strokeStyle = this.fibra; x.stroke(d); } } else { x.fillStyle = solo || f.c; x.fill(d); if (!solo && p.w * p.h > 500) { x.fillStyle = this.fibra; x.fill(d); } }
      }
    }
    guarda(p, k, w, h, pinta) {   // hojas ya hechas, por pieza y por tamaño; si ocupan demasiado se empieza de nuevo
      let u = this.hojas.get(p); if (u && u.has(k)) return u.get(k); if (this.area > 6e7) { this.hojas.clear(); this.area = 0; u = null; } if (!u) this.hojas.set(p, u = new Map());
      const c = lienzo(w, h); this.area += c.width * c.height; pinta(c.getContext('2d')); u.set(k, c); return c;
    }
    recorte(p, q, m, canto) {   // pieza recortada, con fibra y canto claro, sin sombra
      const e = p.txt && m < 0 ? -1 : 1; return this.guarda(p, `${q.toFixed(3)}${e}${m}${canto}`, p.w * q + 4, p.h * q + 4, (x) => { x.translate(2, 2); x.scale(q, q); x.translate(-p.x, -p.y); if (canto && p.w * p.h > 300) { x.save(); x.translate(0.9 * m, -0.9); this.figuras(x, p, m, 'rgba(255,252,240,.55)'); x.restore(); } this.figuras(x, p, m); });
    }
    pega(x, e, K, w, h) {
      const { p, M, sombra } = e, s = M.s * K, m = M.m < 0 ? -1 : 1, q = Math.pow(2, Math.ceil(Math.log2(Math.max(0.05, s)) * 4) / 4), alz = (z) => sombra * K * Math.min(2.2, 0.72 + (z / K) * 0.3);
      if (Math.max(p.w, p.h) * q > 1500 || p.w * p.h * q * q > 1.4e6) { this.grande(x, e, K, w, h, alz(s)); return; }
      // la sombra cae siempre hacia abajo a la izquierda, así que cada giro tiene su propia hoja
      const rot = Math.round(mod(M.rot, 360)) % 360, a = alz(q), pad = Math.ceil(13 * a) + 3, c = Math.cos(rad(rot)), n = Math.sin(rad(rot)), X = [], Y = []; for (const px of [p.x, p.x + p.w]) for (const py of [p.y, p.y + p.h]) { X.push((px * m * c - py * n) * q); Y.push((px * m * n + py * c) * q); } const x0 = Math.floor(Math.min(...X)) - pad, y0 = Math.floor(Math.min(...Y)) - pad;
      const hoja = this.guarda(p, `${q.toFixed(3)}|${m}|${rot}|${sombra}|${K}`, Math.max(...X) - x0 + pad, Math.max(...Y) - y0 + pad, (y) => {
        const r = this.recorte(p, q, m, sombra > 0), sale = () => { y.setTransform(1, 0, 0, 1, -x0, -y0); y.rotate(rad(rot)); y.scale(m, 1); y.drawImage(r, p.x * q - 2, p.y * q - 2); };
        if (sombra) { y.shadowColor = 'rgba(45,24,8,.30)'; y.shadowOffsetX = -3.2 * a; y.shadowOffsetY = 4.6 * a; y.shadowBlur = 8 * a; sale(); y.shadowColor = 'rgba(40,20,6,.34)'; y.shadowOffsetX = -a; y.shadowOffsetY = 1.5 * a; y.shadowBlur = 1.8 * a; } sale();
      }), z = s / q; x.drawImage(hoja, M.x * K + x0 * z, M.y * K + y0 * z, hoja.width * z, hoja.height * z);
    }
    grande(x, e, K, w, h, a) {   // fondos y primerísimos planos: se guarda lo que se ve, y sirve mientras la cámara apenas se mueva
      const { p, M, sombra } = e, s = M.s * K, pinta = (y, tx, ty) => {
        y.setTransform(1, 0, 0, 1, tx, ty); if (M.rot) y.rotate(rad(M.rot)); y.scale(M.m < 0 ? -s : s, s);
        if (sombra) { y.shadowColor = 'rgba(45,24,8,.30)'; y.shadowOffsetX = -3.2 * a; y.shadowOffsetY = 4.6 * a; y.shadowBlur = 8 * a; for (const f of p.figs) if (f.tx == null && !f.g) { y.fillStyle = f.c; y.fill(f.P || (f.P = new Path2D(f.d))); } y.shadowColor = 'rgba(0,0,0,0)'; } this.figuras(y, p, M.m);
      }, X = M.x * K, Y = M.y * K; if (M.rot || M.m < 0) { x.save(); pinta(x, X, Y); x.restore(); return; }
      const mg = Math.round(w * 0.07); let g = this.capas.get(p), r = g ? s / g.s : 0, dx = g ? X - g.X * r : 0, dy = g ? Y - g.Y * r : 0; const sirve = g && g.K === K && g.c.width === w + mg * 2 && r > 0.985 && r < 1.035 && dx - mg * r <= 0 && dy - mg * r <= 0 && dx + (w + mg) * r >= w && dy + (h + mg) * r >= h;
      if (!sirve) { const c = g && g.c.width === w + mg * 2 && g.c.height === h + mg * 2 ? g.c : lienzo(w + mg * 2, h + mg * 2), y = c.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, c.width, c.height); y.save(); pinta(y, X + mg, Y + mg); y.restore(); if (!g && this.capas.size > 24) this.capas.clear(); g = { c, s, X, Y, K }; this.capas.set(p, g); r = 1; dx = dy = 0; }
      x.drawImage(g.c, dx - mg * r, dy - mg * r, g.c.width * r, g.c.height * r);
    }
    texto(x, e, K) { x.save(); x.font = `${e.peso} ${e.tam * K}px ${FUENTE}`; x.fillStyle = e.c; x.textAlign = 'center'; x.textBaseline = 'middle'; const h = e.ls.length * e.tam * 1.2; x.translate((e.x + e.w / 2) * K, (e.y + h / 2) * K); if (e.rot) x.rotate(rad(e.rot)); e.ls.forEach((l, i) => x.fillText(l, 0, ((i + 0.5) * e.tam * 1.2 - h / 2 + e.tam * 0.05) * K)); x.restore(); }
    dibujo(x, d, w, h, K) {
      if (!this.fibra) this.fibra = x.createPattern(papel(), 'repeat'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = d.bg; x.fillRect(0, 0, w, h); x.save(); x.scale(K, K); x.fillStyle = this.fibra; x.fillRect(0, 0, w / K, h / K); x.restore();
      for (const e of d.els) {
        if (e.k === 'p') { const m = (Math.max(Math.abs(e.p.x), Math.abs(e.p.y), Math.abs(e.p.x + e.p.w), Math.abs(e.p.y + e.p.h)) * 1.42 * e.M.s + 30) * K; if (e.M.x * K + m < 0 || e.M.x * K - m > w || e.M.y * K + m < 0 || e.M.y * K - m > h) continue; this.pega(x, e, K, w, h); }
        else if (e.k === 't') this.texto(x, e, K); else if (e.k === 'v') { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = e.c; x.fillRect(0, 0, w, h); x.restore(); }
        else if (e.k === 's') { x.save(); x.translate(e.x * K, e.y * K); x.scale(e.rx * K, e.ry * K); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(45,25,8,${e.a})`); g.addColorStop(0.55, `rgba(45,25,8,${e.a * 0.45})`); g.addColorStop(1, 'rgba(45,25,8,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
        else if (e.k === 'l') { if (!this.luz || this.luz.width !== w || this.luz.height !== h) { this.luz = lienzo(w, h); const y = this.luz.getContext('2d'), R = Math.hypot(w, h); let g = y.createRadialGradient(w * 0.88, h * 0.05, 0, w * 0.88, h * 0.05, R * 0.6); g.addColorStop(0, 'rgba(255,236,190,.22)'); g.addColorStop(1, 'rgba(255,236,190,0)'); y.fillStyle = g; y.fillRect(0, 0, w, h); g = y.createRadialGradient(w * 0.52, h * 0.46, R * 0.3, w * 0.52, h * 0.46, R * 0.62); g.addColorStop(0, 'rgba(40,20,5,0)'); g.addColorStop(1, 'rgba(40,20,5,.3)'); y.fillStyle = g; y.fillRect(0, 0, w, h); } x.drawImage(this.luz, 0, 0); }
      }
    }
    subtitulo(x, C, t, w, h, K) {
      const s = C.subs.find((q) => t >= q.a - 1e-3 && t < q.b); if (!s) return; const tam = (C.fmt.alto ? 52 : 40) * K, max = w * 0.88, L = [[]]; x.save(); x.font = `700 ${tam}px ${FUENTE}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const esp = x.measureText(' ').width, an = (l) => l.reduce((a, q) => a + q.n + esp, -esp);
      for (const q of s.pal) { const p = { ...q, n: x.measureText(q.w).width }, u = L[L.length - 1]; if (u.length && an([...u, p]) > max) L.push([p]); else u.push(p); } const y0 = h * (C.fmt.alto ? 0.775 : 0.905) - (L.length - 1) * tam * 0.6;
      L.forEach((l, i) => { const A = an(l), z = Math.min(1, max / A); let a = -A / 2; x.save(); x.translate(w / 2, y0 + i * tam * 1.2); x.scale(z, z); for (const q of l) { q.x = a; a += q.n + esp; } x.strokeStyle = 'rgba(34,18,10,.94)'; x.lineWidth = tam * 0.24; for (const q of l) x.strokeText(q.w, q.x, 0); for (const q of l) { x.fillStyle = t >= q.a - 0.02 && t < q.b + 0.04 ? s.tinta : '#fffdf6'; x.fillText(q.w, q.x, 0); } x.restore(); }); x.restore();
    }
    pintar(ctx, C, t, w, h) {
      if (!C.dibujos.length) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); return; } const k = tope(Math.floor(t * POR_SEG + 1e-3), 0, C.dibujos.length - 1), d = C.dibujos[k], K = w / C.fmt.W, n = d.corte ? N_CORTE[d.corte] : 0; ctx.save();
      if (d.q >= n) this.dibujo(ctx, d, w, h, K); else {   // corte entre escenas: la anterior se queda quieta mientras entra la nueva
        const A = C.dibujos[k - d.q - 1], u = (d.q + 1) / (n + 1), [a, b] = [0, 1].map((i) => { let c = this.aux[i]; if (!c || c.width !== w || c.height !== h) c = this.aux[i] = lienzo(w, h); return c; }), xa = a.getContext('2d'), xb = b.getContext('2d'); this.dibujo(xa, A, w, h, K); this.dibujo(xb, d, w, h, K); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; const R = Math.hypot(w, h) / 2, zig = (i) => (azar('zig', i) - 0.5) * w * 0.07;
        if (d.corte === 'papel') { ctx.drawImage(a, 0, 0); const x = w * (1 - suave(u)); ctx.save(); ctx.shadowColor = 'rgba(40,20,6,.5)'; ctx.shadowBlur = 26 * K; ctx.shadowOffsetX = -8 * K; ctx.translate(x, 0); ctx.rotate(rad((1 - u) * 4)); ctx.drawImage(b, 0, 0); ctx.restore(); }
        else if (d.corte === 'barrido') { const x = w * suave(u); ctx.drawImage(a, -x, 0); ctx.drawImage(b, w - x, 0); }
        else if (d.corte === 'fundido') { ctx.drawImage(u < 0.5 ? a : b, 0, 0); ctx.fillStyle = `rgba(30,16,8,${1 - Math.abs(u - 0.5) * 2})`; ctx.fillRect(0, 0, w, h); }
        else if (d.corte === 'circulo') { const abre = u > 0.5, r = R * 1.05 * Math.pow(Math.abs(u - 0.5) * 2, 1.4); ctx.fillStyle = '#2a1712'; ctx.fillRect(0, 0, w, h); ctx.save(); ctx.beginPath(); ctx.arc(w / 2, h * 0.46, Math.max(1, r), 0, 7); ctx.clip(); ctx.drawImage(abre ? b : a, 0, 0); ctx.restore(); }
        else { ctx.drawImage(b, 0, 0); for (const l of [-1, 1]) { ctx.save(); ctx.translate(l * w * 0.62 * u * u, h * 0.1 * u * u); ctx.translate(l < 0 ? 0 : w, h); ctx.rotate(rad(l * 13 * u)); ctx.translate(l < 0 ? 0 : -w, -h); const borde2 = (m) => { ctx.beginPath(); ctx.moveTo(l < 0 ? -9 : w + 9, -9); for (let i = 0; i <= 16; i++) ctx.lineTo(w * 0.52 + zig(i) + m * l, -9 + (h + 18) * i / 16); ctx.lineTo(l < 0 ? -9 : w + 9, h + 9); ctx.closePath(); }; ctx.shadowColor = 'rgba(40,20,6,.5)'; ctx.shadowBlur = 22 * K; ctx.fillStyle = '#fbf6ea'; borde2(l < 0 ? -7 * K : -7 * K); ctx.fill(); ctx.shadowColor = 'rgba(0,0,0,0)'; borde2(6 * K); ctx.clip(); ctx.drawImage(a, 0, 0); ctx.restore(); } }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); this.subtitulo(ctx, C, t, w, h, K); ctx.restore();
    }
  }

  /** Une dibujos iguales seguidos (duran más) y reparte en archivos de ≤ 290 fotogramas, cortando entre escenas. Solo en horizontal. */
  function exportar(guion, c = compilar(guion)) {
    if (c.fmt.nombre !== 'horizontal' && c.fmt.W !== 1280) return []; [W, H, alto] = [1280, 720, false]; const fr = [];
    c.dibujos.forEach((d, k) => { const t = (k + 0.5) / POR_SEG, s = c.subs.find((q) => t >= q.a && t < q.b), els = d.els.map(aHTML); if (s) { const l = s.pal.map((q) => q.w).join(' '), w = ancho(l, 36) + 36; els.push(aHTML(poner([['caja', 0, 0, w, 56, '#2b2320d9', 8]], { x: 640 - w / 2, y: 626, rot: 0, s: 1, m: 1 }, 'sub', { grupo: 'subtitulo', sombra: 0.5 })), aHTML(letras(640 - w / 2, 632, w, [l], 36, '#fffdf6', 0, 'subtitulo'))); } const firma = els.join(''), u = fr[fr.length - 1]; if (u && u.firma === firma && u.escena === d.escena && u.exp + EXP <= 600) u.exp += EXP; else fr.push({ bg: d.bg, escena: d.escena, voz: d.voz, primero: d.primero, els, firma, exp: EXP }); });
    const partes = []; let act = [];
    for (let i = 0; i < fr.length; i++) { if (fr[i].primero && act.length) { let j = i + 1; while (j < fr.length && !fr[j].primero) j++; if (act.length + j - i > MAX_DIAP) { partes.push(act); act = []; } } if (act.length >= MAX_DIAP) { partes.push(act); act = []; } act.push(fr[i]); } if (act.length) partes.push(act);
    return partes.map((l, k) => ({ formato: 'presentaciones-v1', titulo: `${c.titulo}${partes.length > 1 ? ` · Parte ${k + 1} de ${partes.length}` : ''}`.slice(0, 120), tema: 'claro', anim: { fps: FPS, exp: EXP, bucle: false, vib: 0 }, diapositivas: l.map((d, i) => ({ bg: d.bg, notas: `Fotograma ${i + 1}. ${d.escena}${d.voz ? ` — ${d.voz}` : ''}`, exp: d.exp, el: Object.fromEntries(d.els.map((h, z) => [`e${String(z + 1).padStart(5, '0')}`, { z: z + 1, h }])) })) }));
  }

  const ks = Object.keys; global.Taller = { compilar, exportar, Motor, FPS, EXP, POR_SEG, exportarMP4: (...a) => global.TallerMP4.exportarMP4(...a), mezclar: VOZ.mezclar, analizarVoz: VOZ.analizarVoz, leerSRT: VOZ.leerSRT, opciones: { formatos: ks(FORMATOS), acciones: ks(ACCIONES), caras: ks(CARAS), bocas: ks(BOCAS), ojos: OJOS, vistas: VISTAS, manos: MANOS, emotes: ks(EMOTES), planos: PLANOS, cabezas: ks(CABEZAS), cuerpos: ks(CUERPOS), pelos: ks(PELOS), prendas: ks(PRENDAS), accesorios: ks(ACCESORIOS), animales: ks(ANIMALES), objetos: ks(OBJETOS), fondos: ks(FONDOS), climas: ks(CLIMAS), luces: ks(LUCES), cortes: CORTES, carteles: CARTELES, sonidos: SONIDOS, figuras: FIGURAS, pose: NUMERICAS } };
})(typeof window !== 'undefined' ? window : globalThis);
