#!/usr/bin/env python3
"""Revisa, fotografía y arma los videos del Estudio. Solo usa Python y un navegador Chrome, Edge o Chromium.

  python3 animar.py motores                                  qué motores y ejemplos hay
  python3 animar.py guia    MOTOR [sección …]                lo esencial para escribir el guion, o solo esas secciones
  python3 animar.py revisar MOTOR guion.json                 revisión automática + ritmo + hojas de contacto (JPG) + texto para la voz
  python3 animar.py ver     MOTOR guion.json --tiempos 1.5,4 esos segundos, en grande
  python3 animar.py html    MOTOR guion.json                 página única con el video dentro: se abre con doble clic
  python3 animar.py mp4     MOTOR guion.json                 el video terminado

Opciones: --voz audio.mp3   --musica audio.mp3   --salida carpeta   --tam 1080|720   --espera segundos
          --todo (en «revisar»: todas las escenas; si no, desde la segunda vez solo salen las que cambiaron)
"""
import argparse, base64, glob, hashlib, json, os, re, secrets, shlex, shutil, subprocess, sys, tempfile, threading, time, unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

for f in (sys.stdout, sys.stderr):
    if hasattr(f, 'reconfigure'):
        f.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent.parent
MOTORES = {  # carpeta: (objeto del motor, objeto de la página, para qué)
    'pizarra': ('Pizarra', 'PizarraUI', 'explicar un tema dibujando con tiza'),
    'taller': ('Taller', 'TallerUI', 'historias, diálogos y chistes con recortes de papel'),
    'maqueta': ('Maqueta', 'MaquetaUI', 'ciudades, datos y procesos en una maqueta 3D'),
    'urbe': ('Urbe', 'UrbeUI', 'urbanismo, transporte (TransMilenio y BRT), isla de calor, sistemas constructivos e ingeniería civil, en metros y con modelos de Bogotá'),
    'bloques': ('Bloques', 'BloquesUI', 'historias rápidas con personajes de bloques'),
    'retro3d': ('Retro3D', 'RetroUI', 'aventura, terror, cine o ambientes nostálgicos con aspecto de consola de 1996'),
    'cine': ('Cine3D', 'CineUI', 'cine realista: tomas con nombre, plano y contraplano con el eje de 180°, paneo, grúa, cambio de foco, luz y personas realistas'),
    'hibrido': ('Hibrido', 'HibridoUI', 'mezclar motores en un video: cada escena con el suyo, pantalla partida o recuadro'),
}

APARTE = {  # secciones que «guia» no enseña hasta que se piden; el resto es lo esencial
    'pizarra': ['Cómo hacer un video', 'Voz y música'],
    'taller': ['Dibujar piezas propias', 'Voz', 'Cómo dirigir'],
    'maqueta': ['Gráficos', 'Trazos', 'Pantalla partida', 'Mapa de calor', 'Voz, música', 'Recetas', 'Cómo dirigir', 'Cómo se filma'],
    'urbe': ['Voz', 'Recetas', 'Errores que ya pasaron'],
    'bloques': ['Objetos y público', 'Efectos', 'Voz', 'Cómo se dirige'],
    'retro3d': ['La consola', 'Mapas', 'Cuartos', 'Piezas de ambiente', 'Pantallas', 'Sonidos', 'Dentro de un auto', 'Voz', 'Para que el video'],
    'cine': ['La luz realista', 'El editor de código', 'Voz', 'Errores que ya pasaron'],
    'hibrido': ['Sonido', 'Errores que ya pasaron'],
}


def salir(msg, codigo=1):
    print(msg, file=sys.stderr)
    sys.exit(codigo)


def carpeta_motor(m):
    """El motor viene en assets/motores; dentro del repositorio se usa el del repositorio."""
    for base in (AQUI / 'assets' / 'motores', *AQUI.parents):
        if (base / m / 'index.html').is_file() and (base / m / 'motor.js').is_file():
            return base / m
    salir(f'No encuentro los archivos del motor «{m}».')


def llano(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if not unicodedata.combining(c))


def guia(m, pedidas):
    p = AQUI / 'references' / f'{m}.md'
    t = (p if p.is_file() else carpeta_motor(m) / 'GUIA-IA.md').read_text('utf-8')
    S, codigo = [['', []]], False
    for l in t.splitlines():
        if l.startswith('```'): codigo = not codigo
        if not codigo and re.match(r'###? ', l): S.append([l.lstrip('# '), []])
        S[-1][1].append(l)
    S = [(n, '\n'.join(L).strip()) for n, L in S[1:] if n not in ('Cómo trabajar', 'Antes de entregar')]
    if pedidas:
        for q in pedidas:
            R = [c for n, c in S if llano(q) in llano(n)]
            print('\n\n'.join(R) if R else f'No hay ninguna sección «{q}». Hay: ' + ' · '.join(n for n, _ in S)); print()
        return
    aparte = lambda n: any(n.startswith(x) for x in APARTE[m])
    print('\n\n'.join(c for n, c in S if not aparte(n)))
    print(f'\nHAY MÁS, pídelo solo si lo usas (guia {m} palabra …): ' + ' · '.join(n for n, _ in S if aparte(n)))


def huellas(g, a):
    """Una huella por escena, contando lo que hereda de las anteriores: así se sabe cuáles cambiaron."""
    h = lambda v: hashlib.sha1(json.dumps(v, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    audio = [hashlib.sha1(Path(x).read_bytes()).hexdigest() for x in (a.voz, a.musica) if x and Path(x).is_file()]
    comun, sigue, L = h([{k: v for k, v in g.items() if k not in ('escenas', 'titulo')}, audio]), {}, []
    for e in g['escenas']:
        if isinstance(e, dict): sigue.update({k: e[k] for k in ('mundo', 'luz', 'hora', 'pantalla') if k in e})
        L.append(h([comun, sigue, e]))
    return L


def leer_guion(ruta):
    p = Path(ruta)
    if not p.is_file():
        salir(f'No existe el archivo {ruta}')
    t = p.read_text('utf-8-sig')
    b = re.search(r'```[a-z]*\s*\n([\s\S]*?)```', t)
    try:
        g = json.loads(b.group(1) if b and not t.lstrip().startswith('{') else t)
    except json.JSONDecodeError as e:
        L = e.doc.splitlines() or ['']
        salir(f'JSON con error en la línea {e.lineno}, columna {e.colno}: {e.msg}\n  {L[min(e.lineno, len(L)) - 1][max(0, e.colno - 60):e.colno + 30]}')
    if not isinstance(g, dict) or not isinstance(g.get('escenas'), list) or not g['escenas']:
        salir('El guion necesita una lista "escenas" con al menos una escena.')
    return g


def incrusta(v):
    return json.dumps(v, ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


def datos_audio(ruta):
    p = Path(ruta)
    if not p.is_file():
        salir(f'No existe el audio {ruta}')
    return {'nombre': p.name, 'b64': base64.b64encode(p.read_bytes()).decode()}


def pagina(m, guion, voz=None, musica=None, extra=''):
    """index.html del motor con todos los archivos dentro y el guion puesto."""
    d = carpeta_motor(m)
    t = (d / 'index.html').read_text('utf-8')

    def script(x):
        n = x.group(1).split('?')[0]
        if n == 'ejemplo.js':
            return f'<script>window.GUION_EJEMPLOS = [{incrusta(guion)}];</script>'
        return '<script>\n' + re.sub(r'</(script)', r'<\\/\1', (d / n).read_text('utf-8'), flags=re.I) + '\n</script>'
    t, n = re.subn(r'<script src="([^"]+)"></script>', script, t)
    if n < 3:
        salir(f'La página del motor «{m}» no tiene la forma esperada.')
    t = re.sub(r'<a href="(?:\.\./|GUIA-IA\.md)"[^>]*>.*?</a>', '', t)
    audio = {k: v for k, v in (('voz', voz), ('musica', musica)) if v}
    if audio:
        extra = ('<script>(async () => { const A = ' + incrusta(audio) + '; while (!document.documentElement.dataset.listo) await new Promise((r) => setTimeout(r, 60));'
                 ' for (const k of Object.keys(A)) { const b = Uint8Array.from(atob(A[k].b64), (c) => c.charCodeAt(0)); try { await window.' + MOTORES[m][1] + '.recibir([new File([b], A[k].nombre, { type: "audio/" + A[k].nombre.split(".").pop() })], k); } catch (e) { console.error(e); } }'
                 ' document.documentElement.dataset.audio = "1"; })();</script>\n') + extra
    i = t.rindex('</body>')
    return t[:i] + extra + t[i:], bool(audio)


# ── Navegador ──
def navegador():
    e = os.environ.get('NAVEGADOR')
    if e and Path(e).is_file():
        return e
    for n in ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'msedge', 'microsoft-edge', 'chrome-headless-shell'):
        if shutil.which(n):
            return shutil.which(n)
    casa = Path.home()
    pw = [os.environ.get('PLAYWRIGHT_BROWSERS_PATH') or '', '/opt/pw-browsers', '/ms-playwright', casa / '.cache/ms-playwright', casa / 'Library/Caches/ms-playwright', casa / 'AppData/Local/ms-playwright']
    L = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/opt/google/chrome/chrome']
    for v in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'):
        if os.environ.get(v):
            L += [os.path.join(os.environ[v], 'Google/Chrome/Application/chrome.exe'), os.path.join(os.environ[v], 'Microsoft/Edge/Application/msedge.exe')]
    for b in pw:
        if b and str(b) != '0':
            for q in ('chromium-*/chrome-*/chrome', 'chromium-*/chrome-*/chrome.exe', 'chromium-*/chrome-mac*/*.app/Contents/MacOS/*', 'chromium_headless_shell-*/*/headless_shell*', 'chromium_headless_shell-*/*/chrome-headless-shell*'):
                L += sorted(glob.glob(str(Path(b) / q)), reverse=True)
    L += sorted(glob.glob(str(casa / '.cache/puppeteer/chrome*/*/*/chrome*')), reverse=True)
    return next((x for x in L if Path(x).is_file() and os.access(x, os.X_OK)), None)


TRABAJO = r'''<script>(async () => {
  const O = __OPC__, T = window[O.motor], UI = window[O.ui], D = document.documentElement.dataset, $ = (i) => document.getElementById(i), pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  const manda = (que, cuerpo) => fetch('/' + O.clave + '/' + que, { method: 'POST', body: cuerpo }).then((r) => { if (!r.ok) throw new Error('el programa no recibió ' + que); });
  const jpg = (c, q = 0.88) => new Promise((r) => c.toBlob(r, 'image/jpeg', q)), avisos = () => [...document.querySelectorAll('#avisos li')].map((l) => ({ tipo: l.className.split(' ')[0], texto: l.textContent }));
  window.confirm = () => true; let bajado = null; HTMLAnchorElement.prototype.click = function () { if (this.download) bajado = fetch(this.href).then((r) => r.blob()); };
  try {
    while (!D.listo || (O.audio && !D.audio)) await pausa(60);
    const C = UI.comp, base = { avisos: avisos(), dur: C ? C.dur : 0, datos: $('datos').textContent, W: C ? C.fmt.W : 0, H: C ? C.fmt.H : 0 };
    if (!C) { await manda('fin', JSON.stringify({ ...base, error: 'el guion no compila' })); return; }
    const gris = (c) => { const m = document.createElement('canvas'); m.width = 32; m.height = 32; const g = m.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, L = []; for (let i = 0; i < d.length; i += 4) L.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11); const md = L.reduce((a, b) => a + b) / L.length; return { L, md, sd: Math.sqrt(L.reduce((a, b) => a + (b - md) ** 2, 0) / L.length) }; };
    if (O.que === 'revisar' || O.que === 'ver') {
      let L = []; const alto = C.fmt.H > C.fmt.W;
      if (O.que === 'ver') { for (const t of O.tiempos) { const c = document.createElement('canvas'), k = 720 / Math.min(C.fmt.W, C.fmt.H); c.width = Math.round(C.fmt.W * k); c.height = Math.round(C.fmt.H * k); UI.motor.pintar(c.getContext('2d'), C, Math.min(Math.max(0, t), C.dur - 0.02), c.width, c.height); L.push([c, t.toFixed(2) + ' s']); } }
      else { for (let i = 0; !D.hoja && i < 6000; i++) await pausa(50); L = [...document.querySelectorAll('#hoja button')].map((b) => [b.querySelector('canvas'), b.querySelector('span').textContent]); }
      const G = L.map(([c]) => gris(c)), ojo = []; G.forEach((g, i) => { if (g.md < 7) ojo.push('casi negro: ' + L[i][1]); else if (g.sd < 5) ojo.push('casi liso, no se ve nada: ' + L[i][1]); if (i && g.md >= 7 && g.L.reduce((s, v, k) => s + Math.abs(v - G[i - 1].L[k]), 0) / g.L.length < 0.6) ojo.push('igual que la anterior: ' + L[i][1]); });
      if (O.motor === 'Pizarra' && O.que === 'revisar') L.forEach(([c], i) => {  // nada dibujado, sin contar los subtítulos
        const W = 200, H = Math.round(200 * c.height / c.width), m = document.createElement('canvas'); m.width = W; m.height = H; const g = m.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, W, H);
        const d = g.getImageData(0, Math.round(H * 0.06), W, Math.round(H * 0.6)).data, V = []; for (let k = 0; k < d.length; k += 4) V.push(d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11);
        const md = [...V].sort((a, b) => a - b)[V.length >> 1]; if (V.filter((v) => Math.abs(v - md) > 32).length / V.length < 0.002) ojo.push('pizarra vacía: ' + L[i][1] + '. Dibuja algo desde el inicio de la escena ("desde": 0).'); });
      if (O.que === 'revisar') {  // pocas imágenes: las escenas que cambiaron y, si el video es largo, uno o dos cuadros de cada una
        const num = (r) => +((r.match(/· (\d+)\./) || [])[1] || 0); base.total = L.length;
        if (O.escenas) { const F = L.filter(([, r]) => !num(r) || O.escenas.includes(num(r))); if (F.length) L = F; }
        if (!O.todo && L.length > 36) { const m = new Map(); L.forEach((x) => { const k = num(x[1]); m.set(k, [...(m.get(k) || []), x]); }); const uno = m.size > 36; if (m.size > 1) L = [...m.values()].flatMap((v) => v.length < 2 ? v : uno ? [v[v.length >> 1]] : [v[0], v[v.length - 1]]); }
      }
      const col = O.que === 'ver' ? (alto ? 3 : 2) : alto ? 6 : 3, cw = O.que === 'ver' ? (alto ? 480 : 760) : alto ? 250 : 500, ch = Math.round(cw * C.fmt.H / C.fmt.W), fil = Math.max(1, Math.floor(1500 / (ch + 20))), n = col * fil; let h = 0;
      for (let a = 0; a < L.length; a += n) { const P = L.slice(a, a + n), c = document.createElement('canvas'); c.width = Math.min(col, P.length) * cw; c.height = Math.ceil(P.length / col) * (ch + 20); const g = c.getContext('2d'); g.fillStyle = '#15151c'; g.fillRect(0, 0, c.width, c.height); g.font = '13px sans-serif'; P.forEach(([m, r], i) => { const x = i % col * cw, y = Math.floor(i / col) * (ch + 20); g.drawImage(m, x + 2, y + 18, cw - 4, ch); g.fillStyle = '#f2c765'; g.fillText(r, x + 5, y + 14, cw - 10); }); await manda((O.que === 'ver' ? 'ver-' : 'hoja-') + ++h + '.jpg', await jpg(c)); }
      let voz = ''; if (O.que === 'revisar' && !$('b-texto').disabled) { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s) => { voz = s; } }, configurable: true }); await $('b-texto').onclick(); if (!voz) { voz = $('texto-voz').value; const r = document.querySelector('[name=modo][value=nombres]'); if (r && !$('modos').hidden) { r.checked = true; r.onchange(); voz = $('texto-voz').value; } } }
      let ritmo = null; try { ritmo = { esc: (C.escenas || []).map((e) => [+e.ini || 0, +e.dur || 0, Array.isArray(e.planos) ? e.planos.length : 0]), sub: (C.subs || []).map((s) => +s.a).filter((x) => x >= 0).sort((a, b) => a - b).slice(0, 1) };
        const e0 = (C.escenas || [])[0], p0 = e0 && Array.isArray(e0.pal) && e0.pal[0] ? +e0.pal[0].a : NaN; if (!ritmo.sub.length && p0 >= 0) ritmo.sub = [p0 < (+e0.ini || 0) ? p0 + (+e0.ini || 0) : p0]; } catch (e) {}  // sin subtítulos: la primera palabra de la escena 1
      await manda('fin', JSON.stringify({ ...base, ojo, voz, ritmo, cuadros: L.length })); return;
    }
    // mp4: primero con el codificador del navegador; si no lo trae, cuadro por cuadro para ffmpeg
    if (base.avisos.some((a) => a.tipo === 'grave')) throw new Error('hay avisos graves: corrígelos antes de exportar.');
    while (!D.hoja) await pausa(50); let falla = O.sinCodificador ? 'prueba sin codificador' : '';
    if (!falla) { $('tam').value = String(O.tam); const antes = avisos().length, p = $('bajar').onclick(); let ult = ''; const v = setInterval(() => { const s = $('bajar').textContent; if (s !== ult) { ult = s; manda('avance', s.replace(/[^\d%]/g, '')).catch(() => {}); } }, 3000); await p; clearInterval(v); if (bajado) { await manda('video.mp4', await bajado); await manda('fin', JSON.stringify({ ...base, modo: 'navegador' })); return; } falla = avisos().slice(antes).map((a) => a.texto).join(' ') || 'no salió ningún video'; }
    if (!O.ffmpeg) throw new Error(falla + ' Tampoco encuentro ffmpeg.');
    const au = await T.mezclar(C, { voz: UI.voz, musica: UI.musica });
    if (au) { const N = au.length, L = au.getChannelData(0), R = au.getChannelData(au.numberOfChannels - 1), b = new DataView(new ArrayBuffer(44 + N * 4)), s = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); b.setUint32(4, 36 + N * 4, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, au.sampleRate, true); b.setUint32(28, au.sampleRate * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, N * 4, true); for (let i = 0; i < N; i++) { b.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); b.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); } await manda('audio.wav', b.buffer); }
    const k = O.tam / Math.min(C.fmt.W, C.fmt.H), c = document.createElement('canvas'), n = Math.max(1, Math.round(C.dur * C.ritmo)); c.width = Math.round(C.fmt.W * k / 2) * 2; c.height = Math.round(C.fmt.H * k / 2) * 2; const g = c.getContext('2d');
    await manda('empieza', JSON.stringify({ ritmo: C.ritmo, audio: !!au })); for (let i = 0; i < n; i++) { UI.motor.pintar(g, C, (i + 0.01) / C.ritmo, c.width, c.height); await manda('cuadro', await jpg(c, 0.95)); if (i % 60 === 0) manda('avance', Math.round(i / n * 100) + '%').catch(() => {}); }
    await manda('fin', JSON.stringify({ ...base, modo: 'ffmpeg', falla }));
  } catch (e) { await manda('fin', JSON.stringify({ error: e.message, avisos: avisos() })).catch(() => {}); }
})();</script>
'''


def corre(que, m, guion, sal, a):
    """Abre el motor en un navegador sin ventana y recoge lo que devuelve."""
    nav = navegador()
    if not nav:
        salir('No hay Chrome, Edge ni Chromium en este equipo.\nPrueba: python3 -m pip install playwright && python3 -m playwright install --with-deps chromium\n'
              'Si no se puede, usa «html» y entrega esa página: ella misma muestra la revisión automática y descarga el MP4.', 3)
    clave, listo, R, F = secrets.token_hex(12), threading.Event(), {}, {'p': None}
    ff = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
    voz, mus = (datos_audio(x) if x else None for x in (a.voz, a.musica))
    opc = {'motor': MOTORES[m][0], 'ui': MOTORES[m][1], 'que': que, 'clave': clave, 'audio': bool(voz or mus), 'tam': a.tam, 'tiempos': a.tiempos or [], 'ffmpeg': bool(ff), 'sinCodificador': a.sin_codificador, 'todo': a.todo, 'escenas': a.escenas}
    html = pagina(m, guion, voz, mus, TRABAJO.replace('__OPC__', incrusta(opc)))[0].encode()

    class S(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *_):
            pass

        def responde(self, cod, tipo='text/plain', b=b''):
            self.send_response(cod); self.send_header('Content-Type', tipo); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

        def do_GET(self):
            ok = self.path == '/' + clave
            self.responde(200 if ok else 404, 'text/html; charset=utf-8', html if ok else b'')

        def do_POST(self):
            b = self.rfile.read(int(self.headers.get('Content-Length') or 0))
            q = self.path.split('/')
            if len(q) != 3 or q[1] != clave:
                return self.responde(403)
            n = q[2]
            try:
                if n == 'fin': R.update(json.loads(b))
                elif n == 'avance':  # una línea cada 25 %: quien lee es una IA y cada línea cuesta
                    v = int(re.sub(rb'\D', b'', b) or 0) // 25
                    if v > F.get('v', 0): F['v'] = v; print(f'  {v * 25}%', flush=True)
                elif n == 'empieza':
                    e = json.loads(b); wav = sal / 'audio.wav'
                    cmd = [ff, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(e['ritmo']), '-c:v', 'mjpeg', '-i', '-'] + (['-i', str(wav)] if e['audio'] else []) + ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', str(max(30, e['ritmo']))] + (['-c:a', 'aac', '-b:a', '192k', '-shortest'] if e['audio'] else []) + ['-movflags', '+faststart', str(sal / 'video.mp4')]
                    F['p'] = subprocess.Popen(cmd, stdin=subprocess.PIPE)
                elif n == 'cuadro': F['p'].stdin.write(b)
                elif re.fullmatch(r'[a-z]+(-\d+)?\.(jpg|mp4|wav)', n): (sal / n).write_bytes(b)
                else: return self.responde(404)
            except Exception as x:
                R.setdefault('error', f'{n}: {x}'); listo.set(); return self.responde(500)
            self.responde(204)
            if n == 'fin': listo.set()

    srv = ThreadingHTTPServer(('127.0.0.1', 0), S); srv.daemon_threads = True
    srv.handle_error = lambda *_: None  # el navegador corta conexiones al cerrarse
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    perfil = tempfile.mkdtemp(prefix='animar-')
    cmd = [nav, '--headless=new', f'--user-data-dir={perfil}', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--hide-scrollbars', '--window-size=1400,1000', '--autoplay-policy=no-user-gesture-required',
           '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
    if sys.platform.startswith('linux'):
        cmd += ['--use-angle=swiftshader']
        if hasattr(os, 'geteuid') and os.geteuid() == 0: cmd += ['--no-sandbox']  # Chrome no arranca como root sin esto
    cmd += shlex.split(os.environ.get('NAVEGADOR_OPCIONES', ''))
    p = subprocess.Popen(cmd + [f'http://127.0.0.1:{srv.server_port}/{clave}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    t0 = time.time()
    try:
        while not listo.wait(0.5):
            if time.time() - t0 > a.espera: R['error'] = f'pasaron {a.espera} s sin terminar. Sube --espera o usa --tam 720.'; break
            if p.poll() is not None and sys.platform != 'win32': R['error'] = 'el navegador se cerró solo.'; break
    finally:
        if F['p']:
            F['p'].stdin.close()
            if F['p'].wait() and not R.get('error'): R['error'] = 'ffmpeg no pudo crear el video.'
        p.terminate()
        try: p.wait(8)
        except subprocess.TimeoutExpired: p.kill()
        srv.shutdown()
        for _ in range(10):
            shutil.rmtree(perfil, ignore_errors=True)
            if not os.path.exists(perfil): break
            time.sleep(0.4)
    return R


def informe(R):
    malos = [x for x in R.get('avisos', []) if x['tipo'] != 'bien']
    if R.get('datos'): print(R['datos'])
    print(f'REVISIÓN: {len(malos)} avisos' if malos else 'REVISIÓN: sin problemas')
    for x in malos: print(('  [GRAVE] ' if x['tipo'] == 'grave' else '  [aviso] ') + x['texto'])
    for x in R.get('ojo', []): print('  [imagen] ' + x)
    return malos


def ritmo(R):
    """Lo que las plataformas premian y el motor no mide: gancho, cortes desiguales y voz que se puede seguir."""
    r, dur = R.get('ritmo') or {}, R.get('dur') or 0
    E = [(i + 1, d, p) for i, (_, d, p) in enumerate(r.get('esc') or []) if d > 0]
    if not E or dur <= 0: return
    D = [d for _, d, _ in E]; media = sum(D) / len(D)
    texto = re.sub(r'(?m)^[^\S\n]*[^\s:]{1,20}(?: [^\s:]{1,20})?:[^\S\n]+', '', R.get('voz') or '')  # sin «Nombre:» al inicio de línea
    pal = len(re.findall(r'\w+', texto)); sub = r.get('sub') or []
    partes = [f'{dur:.1f} s', f'{len(E)} escenas de {min(D):.1f} a {max(D):.1f} s']
    if sub: partes.append(f'primera palabra a los {sub[0]:.1f} s')
    if pal: partes.append(f'{pal / dur:.1f} palabras/s')
    print('RITMO: ' + ' · '.join(partes))
    if sub and sub[0] > 1.5: print(f'  [ritmo] la primera palabra se oye a los {sub[0]:.1f} s: el gancho tiene que oírse y leerse en el primer segundo')
    tope = 8 if R.get('H', 0) > R.get('W', 0) else 12
    largas = [f'{i} ({d:.1f} s)' for i, d, p in E if d > tope and p < 2]
    if largas: print(f'  [ritmo] escenas de más de {tope} s: {", ".join(largas[:6])}. Comprueba en la hoja que algo cambie cada 2 a 4 s, o pártelas')
    if len(D) >= 6 and (sum((d - media) ** 2 for d in D) / len(D)) ** 0.5 < 0.12 * media: print(f'  [ritmo] todas las escenas duran casi lo mismo (unos {media:.1f} s): alterna cortas y largas')
    if pal / dur > 3.3: print(f'  [ritmo] {pal / dur:.1f} palabras por segundo: cuesta seguir los subtítulos; quita palabras o alarga las escenas')


def main():
    A = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    A.add_argument('orden', choices=['motores', 'guia', 'revisar', 'ver', 'html', 'mp4']); A.add_argument('motor', nargs='?', choices=list(MOTORES)); A.add_argument('guion', nargs='*')
    A.add_argument('--voz'); A.add_argument('--musica'); A.add_argument('--salida'); A.add_argument('--tam', type=int, default=1080, choices=[1080, 720]); A.add_argument('--espera', type=int)
    A.add_argument('--tiempos', type=lambda s: [float(x) for x in s.split(',') if x.strip()]); A.add_argument('--todo', action='store_true'); A.add_argument('--sin-codificador', action='store_true', help=argparse.SUPPRESS)
    a = A.parse_args(); a.escenas = None
    if a.orden == 'motores':
        for m, (_, _, q) in MOTORES.items():
            print(f'{m}: {q}')
            if not (AQUI / 'assets' / 'ejemplos').is_dir(): print('    ejemplos en', carpeta_motor(m) / 'ejemplo.js')
            for f in sorted((AQUI / 'assets' / 'ejemplos').glob(m + '-*.json')): print(f'    {f.relative_to(AQUI).as_posix()}  ({json.loads(f.read_text("utf-8")).get("titulo")})')
        nav = navegador(); print('Navegador:', nav or 'no hay (solo funcionará «html»)', '\nffmpeg:', shutil.which('ffmpeg') or 'no hay (hace falta solo si el navegador no codifica MP4)'); return
    if a.orden == 'guia':
        if not a.motor: A.error('falta el motor')
        return guia(a.motor, a.guion)
    if not a.motor or len(a.guion) != 1: A.error('falta el motor o el guion')
    a.guion = a.guion[0]
    if a.orden == 'ver' and not a.tiempos: A.error('«ver» necesita --tiempos 1.5,4')
    g = leer_guion(a.guion); a.espera = a.espera or (3600 if a.orden == 'mp4' else 420)
    nombre = re.sub(r'[^a-z0-9]+', '-', str(g.get('titulo') or 'video').lower().translate(str.maketrans('áéíóúüñ', 'aeiouun'))).strip('-')[:60] or 'video'
    sal = Path(a.salida) if a.salida else Path(a.guion).resolve().parent; sal.mkdir(parents=True, exist_ok=True)
    if a.orden == 'html':
        t, _ = pagina(a.motor, g, *(datos_audio(x) if x else None for x in (a.voz, a.musica))); f = sal / f'{nombre}.html'; f.write_text(t, 'utf-8', newline='\n')
        print(f'{f}  ({f.stat().st_size // 1024} KB)'); return
    memo, H = sal / '.revision.json', huellas(g, a)
    if a.orden == 'revisar' and not a.todo and memo.is_file():
        try: V = json.loads(memo.read_text('utf-8'))
        except ValueError: V = []
        a.escenas = [i + 1 for i, h in enumerate(H) if h not in V] or None
        if a.escenas is None and V: print('Nada cambió desde la última revisión: van todas las escenas.')
        if a.escenas and len(a.escenas) == len(H): a.escenas = None
    for v in sal.glob('hoja-*.jpg' if a.orden == 'revisar' else 'ver-*.jpg'): v.unlink()
    with tempfile.TemporaryDirectory(prefix='animar-sal-') as tmp:
        d = Path(tmp) if a.orden == 'mp4' else sal
        R = corre(a.orden, a.motor, g, d, a)
        if a.orden == 'revisar' and not R.get('error'): memo.write_text(json.dumps(H), 'utf-8')
        if a.orden != 'ver' or R.get('error'): malos = informe(R)
        if R.get('error'): salir('ERROR: ' + R['error'], 2)
        if a.orden == 'revisar': ritmo(R)
        if a.orden == 'mp4':
            f = sal / f'{nombre}.mp4'; shutil.copyfile(d / 'video.mp4', f); print(f'{f}  ({f.stat().st_size / 1e6:.1f} MB, {R["dur"]:.1f} s, hecho con {R["modo"]})'); return
    F = sorted(sal.glob('hoja-*.jpg' if a.orden == 'revisar' else 'ver-*.jpg'), key=lambda f: int(f.stem.split('-')[1]))
    print('MIRA:', sal.resolve() / F[0].name if F else 'no salió ninguna imagen', *(f.name for f in F[1:]), sep=' ' if len(F) < 2 else ' · ')
    if a.escenas: print('Solo las escenas que cambiaron:', ', '.join(map(str, a.escenas)))
    if R.get('voz'): (sal / 'texto-para-la-voz.txt').write_text(R['voz'] + '\n', 'utf-8')
    if a.orden == 'revisar' and any(x['tipo'] == 'grave' for x in malos): sys.exit(1)


if __name__ == '__main__':
    main()
