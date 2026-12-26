// Empaquetador MP4 propio, mínimo: una pista de video H.264 (WebCodecs, avc: { format: 'avc' }).
// Tiene la misma forma de uso que necesita la página: new Muxer({ target, video }), addVideoChunk, finalize, target.buffer.

export class ArrayBufferTarget { constructor() { this.buffer = null; } }

const ESCALA = 90000;   // unidades por segundo: exacta para 12, 24, 25, 30 y 60 cuadros por segundo
const txt = new TextEncoder();
const u8 = (...a) => new Uint8Array(a);
const n2 = (...a) => { const b = new DataView(new ArrayBuffer(a.length * 2)); a.forEach((v, i) => b.setUint16(i * 2, v)); return new Uint8Array(b.buffer); };
const lista = (a) => { const b = new DataView(new ArrayBuffer(a.length * 4)); a.forEach((v, i) => b.setUint32(i * 4, v >>> 0)); return new Uint8Array(b.buffer); };
const n4 = (...a) => lista(a);
const junta = (p) => { const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
const caja = (tipo, ...c) => { const d = junta(c); return junta([n4(d.length + 8), txt.encode(tipo), d]); };
const MATRIZ = n4(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

export class Muxer {
  constructor({ target, video }) {
    if (!target || !video || video.codec !== 'avc') throw new Error('mp4: solo se admite una pista de video H.264 (avc).');
    this.target = target; this.video = video; this.muestras = []; this.desc = null; this.color = {};
  }

  addVideoChunk(chunk, meta) {
    const d = meta && meta.decoderConfig;
    if (d && d.description) { const x = d.description; this.desc = ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength).slice() : new Uint8Array(x).slice(); }
    if (d && d.colorSpace) this.color = d.colorSpace;
    const datos = new Uint8Array(chunk.byteLength); chunk.copyTo(datos);
    this.muestras.push({ datos, t: chunk.timestamp, dur: chunk.duration || 0, clave: chunk.type === 'key' });
  }

  finalize() {
    const M = this.muestras, { width: w, height: h } = this.video;
    if (!M.length) throw new Error('mp4: no hay ningún cuadro.');
    if (!this.desc) throw new Error('mp4: el codificador no entregó la descripción H.264.');
    const ini = M.map((m) => Math.round((m.t - M[0].t) * ESCALA / 1e6));
    const dur = M.map((m, i) => Math.max(1, i + 1 < M.length ? ini[i + 1] - ini[i] : Math.round(m.dur * ESCALA / 1e6) || (i ? ini[i] - ini[i - 1] : ESCALA / 24)));
    const total = dur.reduce((a, b) => a + b, 0), ms = Math.round(total / ESCALA * 1000);
    const iguales = []; for (const v of dur) { const u = iguales[iguales.length - 1]; if (u && u[1] === v) u[0]++; else iguales.push([1, v]); }
    const claves = M.flatMap((m, i) => (m.clave ? [i + 1] : [])), C = this.color;
    const colr = caja('colr', txt.encode('nclx'), n2({ bt709: 1, bt470bg: 5, smpte170m: 6 }[C.primaries] || 1, { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }[C.transfer] || 1, { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }[C.matrix] ?? 1), u8(C.fullRange ? 128 : 0));
    const avc1 = caja('avc1', n4(0), n2(0, 1), n4(0, 0, 0, 0), n2(w, h), n4(0x480000, 0x480000, 0), n2(1), new Uint8Array(32), n2(24, 0xffff), caja('avcC', this.desc), colr);
    const moov = (pos) => caja('moov',
      caja('mvhd', n4(0, 0, 0, 1000, ms, 0x10000), n2(0x100, 0), n4(0, 0), MATRIZ, n4(0, 0, 0, 0, 0, 0, 2)),
      caja('trak',
        caja('tkhd', n4(3, 0, 0, 1, 0, ms, 0, 0), n2(0, 0, 0, 0), MATRIZ, n4(w * 65536, h * 65536)),
        caja('mdia',
          caja('mdhd', n4(0, 0, 0, ESCALA, total), n2(0x55c4, 0)),
          caja('hdlr', n4(0, 0), txt.encode('vide'), n4(0, 0, 0), txt.encode('Video\0')),
          caja('minf', caja('vmhd', n4(1, 0, 0)), caja('dinf', caja('dref', n4(0, 1), caja('url ', n4(1)))),
            caja('stbl',
              caja('stsd', n4(0, 1), avc1),
              caja('stts', n4(0, iguales.length), lista(iguales.flat())),
              caja('stss', n4(0, claves.length), lista(claves)),
              caja('stsc', n4(0, 1, 1, M.length, 1)),
              caja('stsz', n4(0, 0, M.length), lista(M.map((m) => m.datos.length))),
              caja('stco', n4(0, 1, pos)))))));
    const ftyp = caja('ftyp', txt.encode('isom'), n4(0x200), txt.encode('isomiso2avc1mp41'));
    const bytes = M.reduce((s, m) => s + m.datos.length, 0), pos = ftyp.length + moov(0).length + 8;
    this.target.buffer = junta([ftyp, moov(pos), n4(bytes + 8), txt.encode('mdat'), ...M.map((m) => m.datos)]).buffer;
    this.muestras = [];
  }
}
