"""Genera la voz de un guion, con el tiempo de cada palabra, para cualquier motor del estudio.

uso: python voz.py guion.json salida/ [--velocidad 1.1] [--oido carpeta-whisper] [--modelo carpeta-kokoro]

Proveedores ("voz": { "proveedor": … }):
  edge        (por defecto) voces neuronales de Microsoft, con internet.      pip install edge-tts av numpy
              Las más naturales: en-US-AndrewMultilingualNeural (hombre) y en-US-EmmaMultilingualNeural (mujer);
              hablan español aunque el nombre diga en-US.
  pocket      Pocket TTS de Kyutai: libre, en el computador y sin tarjeta gráfica; copia una voz
              desde un audio corto. Los tiempos los saca Whisper.            pip install pocket-tts faster-whisper numpy
  elevenlabs  la más expresiva, de pago; clave en ELEVENLABS_API_KEY.         pip install av numpy
  kokoro      en el computador, más robótica; necesita --modelo.             pip install kokoro-onnx numpy

En el guion (opcional):
  "voz": { "proveedor": "edge", "narrador": "en-US-AndrewMultilingualNeural", "pronuncia": { "PK": "pe ka" } }
  "reparto": { "rosa": { "voz": "lola" }, "luis": { "voz": { "id": "es-MX-JorgeNeural", "proveedor": "edge", "velocidad": 1.05 } } }
  (cada voz del reparto puede ser de otro proveedor)
  "narrador": "rosa"   (quien narra, si es del reparto)
La velocidad de edge es natural hasta 1,3; por defecto 1,25, el ritmo de los videos cortos. La de pocket estira el sonido y deja un timbre metálico: déjala en 1.
Con pocket, una voz es «lola» (español) o la ruta de un audio de 5 a 20 s de alguien que dio permiso;
"modelo": "spanish_24l" suena mejor y tarda más.

Deja en salida/:
  voz.wav             la voz de todo el video, en el orden del guion
  voz.srt             una palabra por línea, con su tiempo
  guion-con-voz.json  el guion con esos tiempos dentro ("srt") y sin las claves de voz
  voz-informe.json    quién dice qué, con qué voz, y a cuántas palabras por minuto
Cada frase se guarda en salida/cache: si cambias una, solo se rehace esa.
"""
import argparse, difflib, hashlib, json, os, re, sys, time, unicodedata, wave
from pathlib import Path

import numpy as np

SR = 24000
PASO = 600 / SR                      # cada unidad de duración del modelo son 25 ms
PAUSA = {'.': 0.10, '!': 0.10, '?': 0.12, '…': 0.22, ',': 0.04, ';': 0.08, ':': 0.08}   # silencio añadido: con el aire de cada lado, ≈0,3 s tras un punto
ANTES, DESPUES = 0.04, 0.16          # aire que se deja antes de la primera palabra y después de la última
ADELANTO = 3 * PASO                  # el sonido sale 3 pasos antes de lo que dicen las duraciones (Kokoro corrige igual)


def norma(w):
    return re.sub(r'[^\w]', '', unicodedata.normalize('NFD', str(w).lower())).replace('_', '')


def partes(g):
    """'¿pan?' → ('¿', 'pan', '?'): puntuación delante, palabra, puntuación detrás."""
    m = re.match(r'^(\W*)(.*?)(\W*)$', g, re.S)
    return m.group(1), m.group(2), m.group(3)


def final(texto):
    t = re.sub(r'["»”\')\]]+$', '', texto.strip())
    return '…' if t.endswith('...') else (t[-1] if t and t[-1] in PAUSA else '')


class Voz:
    ayuda = 'En español: ef_dora, em_alex, em_santa.'

    def __init__(self, modelo, acento):
        m = Path(modelo)
        onnx = next((p for p in sorted(m.glob('*.onnx')) if 'tiempos' in p.name), None) or next(iter(sorted(m.glob('*.onnx'))))
        from kokoro_onnx import Kokoro
        self.k = Kokoro(str(onnx), str(m / 'voices-v1.0.bin'))
        self.voices = self.k.voices
        salidas = [o.name for o in self.k.sess.get_outputs()]
        if len(salidas) < 2:
            raise SystemExit(f'El modelo {onnx.name} no da la duración de cada sonido. Usa el de onnx-community/Kokoro-82M-v1.0-ONNX-timestamped.')
        self.entrada = [i.name for i in self.k.sess.get_inputs() if i.name in ('input_ids', 'tokens')][0]
        self.acento, self.nombre = acento, onnx.name

    def fon(self, texto):
        return self.k.tokenizer.phonemize(texto, self.acento).strip()

    def grupos(self, palabras, dichas):
        """Los fonemas de cada palabra. Primero con la frase entera (suena más natural);
        si no se pueden repartir palabra por palabra, cada una por su lado."""
        cuenta = [len(d.split()) for d in dichas]
        F = self.fon(' '.join(dichas)).split()
        F = [f for f in F if re.search(r'\w', f)]
        if len(F) == sum(cuenta):
            G, i = [], 0
            for n in cuenta:
                G.append(' '.join(F[i:i + n])); i += n
            return G, 'frase'
        return [self.fon(d) for d in dichas], 'palabra'

    def frase(self, palabras, dichas, voz, velocidad, cache):
        """Una frase: audio recortado y [(desde, hasta)] de cada palabra, en segundos desde el inicio del audio."""
        G, modo = self.grupos(palabras, dichas)
        ids, pos = [], []
        espacio = self.k.tokenizer.tokenize(' ')
        for j, (p, g) in enumerate(zip(palabras, G)):
            a, _, z = partes(p)
            pre = self.k.tokenizer.tokenize(''.join(c for c in a if c in ',.!?…;:'))
            nuc = self.k.tokenizer.tokenize(g)
            post = self.k.tokenizer.tokenize(''.join(c for c in z if c in ',.!?…;:'))
            if j: ids += espacio
            ids += pre; ini = len(ids); ids += nuc; pos.append((ini, len(ids))); ids += post
        if len(ids) > 500:
            raise SystemExit(f'Frase demasiado larga para una sola pasada ({len(ids)} fonemas): pártela con un punto.')
        clave = hashlib.sha1(json.dumps([self.nombre, voz, velocidad, ids], ensure_ascii=False).encode()).hexdigest()[:16]
        f = cache / f'{clave}.npz'
        if f.exists():
            z = np.load(f); audio, dur = z['audio'], z['dur']
        else:
            estilo = self.k._style_for(self.k.voices[voz], len(ids))
            out = self.k.sess.run(None, {self.entrada: np.array([[0, *ids, 0]], np.int64), 'style': np.asarray(estilo, np.float32).reshape(1, -1), 'speed': np.array([velocidad], np.float32)})
            audio, dur = np.asarray(out[0], np.float32).ravel(), np.asarray(out[1], np.float32).ravel()
            np.savez(f, audio=audio, dur=dur)
        cuadros = np.maximum(1, np.rint(dur))                   # el modelo redondea cada duración y usa al menos un paso
        t = np.concatenate([[0], np.cumsum(cuadros)]) * PASO    # t[k] = inicio del símbolo k (0 = relleno inicial)
        if abs(t[-1] - len(audio) / SR) > 0.08:
            raise SystemExit(f'Los tiempos del modelo ({t[-1]:.2f} s) no cuadran con su audio ({len(audio) / SR:.2f} s).')
        T = [(max(0.0, float(t[a + 1]) - ADELANTO), float(t[b + 1]) - ADELANTO) for a, b in pos]
        x0, x1 = max(0.0, T[0][0] - ANTES), min(len(audio) / SR, T[-1][1] + DESPUES)
        trozo = audio[int(x0 * SR):int(x1 * SR)].copy()
        n = min(len(trozo) // 4, int(0.006 * SR))
        if n:
            trozo[:n] *= np.linspace(0, 1, n); trozo[-n:] *= np.linspace(1, 0, n)
        return trozo, [(a - x0, b - x0) for a, b in T], modo, clave


class VozEdge:
    """Voces neuronales de Microsoft (las de «Leer en voz alta» de Edge). Necesitan internet; el servicio da el tiempo de cada palabra."""
    ayuda = 'Las más naturales, también en español: en-US-AndrewMultilingualNeural y en-US-EmmaMultilingualNeural. Con acento: es-ES-XimenaNeural, es-MX-JorgeNeural, es-MX-DaliaNeural, es-CO-GonzaloNeural, es-CO-SalomeNeural, es-US-AlonsoNeural, es-US-PalomaNeural.'

    def __init__(self):
        try:
            import asyncio, io, ssl, av, edge_tts, edge_tts.communicate as EC, edge_tts.voices as EV
        except ImportError:
            raise SystemExit('Faltan las voces de Microsoft: pip install edge-tts av numpy')
        EC.SSL_CTX = EV.SSL_CTX = ssl.create_default_context()   # certificados de Windows, con verificación
        self.asyncio, self.io, self.av, self.et = asyncio, io, av, edge_tts
        self.voices = {v['ShortName'] for v in self._reintenta(lambda: edge_tts.list_voices())}

    def _reintenta(self, hacer):
        for k in range(3):
            try:
                return self.asyncio.run(hacer())
            except Exception as e:
                if k == 2:
                    raise SystemExit(f'El servicio de voz no respondió ({type(e).__name__}). A veces falla solo una voz: prueba con otra o en un rato.')
                time.sleep(2 + 3 * k)

    async def _pide(self, texto, voz, rate):
        audio, marcas = b'', []
        async for c in self.et.Communicate(texto, voz, rate=rate, boundary='WordBoundary').stream():
            if c['type'] == 'audio':
                audio += c['data']
            elif c['type'] == 'WordBoundary':
                marcas.append((c['offset'] / 1e7, (c['offset'] + c['duration']) / 1e7, c['text']))
        if not audio:
            raise RuntimeError('sin audio')
        return audio, marcas

    def frase(self, palabras, dichas, voz, velocidad, cache):
        texto = ' '.join(partes(p)[0] + d + partes(p)[2] for p, d in zip(palabras, dichas))
        rate = f'{round((velocidad - 1) * 100):+d}%'
        clave = hashlib.sha1(json.dumps(['edge', voz, rate, texto], ensure_ascii=False).encode()).hexdigest()[:16]
        f = cache / f'{clave}.npz'
        if f.exists():
            z = np.load(f); audio, M, MT = z['audio'], z['m'], list(z['t'])
        else:
            mp3, marcas = self._reintenta(lambda: self.asyncio.wait_for(self._pide(texto, voz, rate), 25))   # sin límite, a veces se queda colgado
            c = self.av.open(self.io.BytesIO(mp3)); r = self.av.AudioResampler(format='flt', layout='mono', rate=SR)
            audio = np.concatenate([q.to_ndarray().ravel() for fr in c.decode(c.streams.audio[0]) for q in r.resample(fr)]).astype(np.float32)
            M, MT = np.array([[a, b] for a, b, _ in marcas], np.float64).reshape(-1, 2), [t for _, _, t in marcas]
            np.savez(f, audio=audio, m=M, t=np.array(MT))
        T = empareja(dichas, M, MT, len(audio) / SR, texto, 'El servicio')
        x0, x1 = max(0.0, T[0][0] - ANTES), min(len(audio) / SR, T[-1][1] + 0.12)
        trozo = audio[int(x0 * SR):int(x1 * SR)].copy()
        n = min(len(trozo) // 4, int(0.006 * SR))
        if n:
            trozo[:n] *= np.linspace(0, 1, n); trozo[-n:] *= np.linspace(1, 0, n)
        return trozo, [(float(a) - x0, float(b) - x0) for a, b in T], 'servicio', clave


def empareja(dichas, M, MT, dur, texto, quien):
    """Marcas de tiempo M [(desde, hasta)] con su texto MT → el tiempo de cada palabra del guion.
    Una palabra con «pronuncia» puede ser varias marcas; las que no se marcaron se reparten entre sus vecinas."""
    E = [(i, norma(t)) for i, d in enumerate(dichas) for t in d.split() if norma(t)]
    sm = difflib.SequenceMatcher(None, [n for _, n in E], [norma(t) for t in MT], autojunk=False)
    T = [None] * len(dichas)
    for b in sm.get_matching_blocks():
        for k in range(b.size):
            i = E[b.a + k][0]; a0, b0 = M[b.b + k]
            T[i] = (a0, b0) if T[i] is None else (min(T[i][0], a0), max(T[i][1], b0))
    if sum(1 for x in T if x) < max(1, len(T) // 2):
        raise SystemExit(f'{quien} no marcó las palabras de: {texto}')
    for i in range(len(T)):
        if T[i] is None:
            a = T[i - 1][1] if i and T[i - 1] else 0.0
            j = next((k for k in range(i + 1, len(T)) if T[k]), None)
            b = T[j][0] if j is not None else min(dur, a + 0.35)
            T[i] = (a, a + (b - a) / ((j if j is not None else len(T)) - i))
    return T


def estira(x, v):
    """Habla v veces más rápido sin cambiar el tono (WSOLA: trozos de 30 ms que se solapan donde más se parecen)."""
    N = int(0.03 * SR); H = N // 2; R = int(0.008 * SR); ven = np.hanning(N).astype(np.float32)
    n = int(len(x) / v); xp = np.concatenate([x, np.zeros(N + 2 * R, np.float32)])
    y = np.zeros(n + N, np.float32); peso = np.zeros_like(y); antes = None
    for o in range(0, n, H):
        c = min(int(o * v), len(x))
        if antes is not None:
            lo = max(0, c - R); ref = xp[antes + H:antes + H + N]
            c = lo + int(np.argmax(np.correlate(xp[lo:c + R + N], ref, 'valid')))
        y[o:o + N] += xp[c:c + N] * ven; peso[o:o + N] += ven; antes = c
    return (y / np.maximum(peso, 1e-3))[:n]


def nivela(x, db=-18.5):
    """Sube o baja una frase hasta db dBFS al hablar; un limitador suave cuida los picos (Pocket sale bajo)."""
    e = np.sqrt(np.convolve(x.astype(np.float64) ** 2, np.ones(2400) / 2400, 'same')); hab = e > 0.1 * e.max()
    if not hab.any():
        return x
    x = (x * np.float32(10 ** (db / 20) / max(1e-6, float(np.sqrt(np.mean(x[hab].astype(np.float64) ** 2)))))).astype(np.float32)
    m = np.abs(x) > 0.85
    x[m] = np.sign(x[m]) * (0.85 + 0.1 * np.tanh((np.abs(x[m]) - 0.85) / 0.1))
    return x


def bordes(audio):
    """Dónde empieza y termina el sonido (para no cortar la última sílaba)."""
    e = np.sqrt(np.convolve(audio.astype(np.float64) ** 2, np.ones(240) / 240, 'same'))
    s = np.flatnonzero(e > max(0.008, e.max() * 0.05))
    return (s[0] / SR, s[-1] / SR) if len(s) else (0.0, len(audio) / SR)


POCKET_VOCES = ('lola', 'alba', 'giovanni', 'juergen', 'rafael', 'estelle', 'anna', 'azelma', 'bill_boerst', 'caro_davy', 'charles', 'cosette', 'eponine',
                'eve', 'fantine', 'george', 'jane', 'jean', 'javert', 'marius', 'mary', 'michael', 'paul', 'peter_yearsley', 'stuart_bell', 'vera')
LENGUAS = {'spanish': 'es', 'english': 'en', 'french': 'fr', 'german': 'de', 'portuguese': 'pt', 'italian': 'it', 'dutch': 'nl'}


class VozPocket:
    """Pocket TTS de Kyutai (código MIT, modelo CC-BY 4.0): libre, en el computador y sin tarjeta gráfica.
    Copia una voz desde un audio corto. No da tiempos: Whisper oye cada frase y marca sus palabras."""
    ayuda = 'En español: lola; o la ruta (desde la carpeta del guion) de un audio .wav o .mp3 de 5 a 20 s de alguien que dio permiso.'

    def __init__(self, modelo, oido, base):
        modelo = {v: k for k, v in LENGUAS.items()}.get(modelo, modelo)
        self.modelo, self.lengua, self.base, self.estados = modelo, LENGUAS.get(modelo.split('_')[0], 'es'), Path(base), {}
        try:
            from pocket_tts import TTSModel
            from faster_whisper import WhisperModel
        except ImportError:
            raise SystemExit('Falta Pocket TTS: pip install pocket-tts faster-whisper')
        try:
            self.m = TTSModel.load_model(language=modelo, temp=0.7, sampler_decode_steps=4)   # con los valores de fábrica (0,3 y 1) la melodía sale plana
        except Exception as e:
            raise SystemExit(f'No pude cargar Pocket TTS «{modelo}» ({type(e).__name__}: {e}). La primera vez descarga el modelo de Hugging Face '
                             '(kyutai/pocket-tts); si pide permiso, acepta allí sus condiciones e inicia sesión con «hf auth login».')
        o = Path(oido) if oido else None
        self.w = WhisperModel(str(o), device='cpu', compute_type='int8') if o and (o / 'model.bin').is_file() else \
            WhisperModel('small', device='cpu', compute_type='int8', download_root=str(o) if o else None)
        motor = self

        class Voces:
            def __contains__(self, v):
                return v in POCKET_VOCES or motor.ruta(v) is not None
        self.voices = Voces()

    def ruta(self, voz):
        if not voz or voz in POCKET_VOCES:
            return None
        p = Path(voz) if Path(voz).is_absolute() else self.base / voz
        return p if p.is_file() and p.suffix.lower() in ('.wav', '.mp3', '.flac', '.ogg', '.safetensors') else None

    def oye(self, audio, texto):
        x = np.convolve(audio, np.array([0.25, 0.5, 0.25], np.float32), 'same')
        x16 = np.interp(np.arange(0, len(x) - 1, SR / 16000), np.arange(len(x)), x).astype(np.float32)
        for pista in (texto, None):   # con el texto como pista; si se confunde (pasa en frases muy cortas), sin ella
            segs, _ = self.w.transcribe(x16, language=self.lengua, word_timestamps=True, initial_prompt=pista, beam_size=5, temperature=0.0, condition_on_previous_text=False)
            W = [(w.start, w.end, w.word.strip()) for s in segs for w in (s.words or [])]
            M, MT = np.array([[a, b] for a, b, _ in W], np.float64).reshape(-1, 2), [t for _, _, t in W]
            if self.acierto(texto.split(), MT) >= 0.5:
                break
        return M, MT

    @staticmethod
    def acierto(dichas, MT):
        E = [norma(t) for d in dichas for t in d.split() if norma(t)]
        sm = difflib.SequenceMatcher(None, E, [norma(t) for t in MT], autojunk=False)
        return sum(b.size for b in sm.get_matching_blocks()) / max(1, len(E))

    def frase(self, palabras, dichas, voz, velocidad, cache):
        texto = ' '.join(partes(p)[0] + d + partes(p)[2] for p, d in zip(palabras, dichas))
        texto = re.sub(r'\s*(…|\.\.\.)', '.', texto)   # con «…» Pocket sigue murmurando sílabas sin sentido; el subtítulo conserva los puntos suspensivos
        r = self.ruta(voz); huella = voz if r is None else hashlib.sha1(r.read_bytes()).hexdigest()[:12]
        clave = hashlib.sha1(json.dumps(['pocket', 'vivo', self.modelo, huella, round(velocidad, 3), texto], ensure_ascii=False).encode()).hexdigest()[:16]
        f = cache / f'{clave}.npz'
        if f.exists():
            z = np.load(f); audio, M, MT = z['audio'], z['m'], list(z['t'])
        else:
            if huella not in self.estados:
                try:
                    self.estados[huella] = self.m.get_state_for_audio_prompt(str(r) if r else voz)
                except ValueError as e:
                    raise SystemExit('Copiar una voz desde un audio necesita el modelo completo de Pocket TTS: acepta sus condiciones en '
                                     'huggingface.co/kyutai/pocket-tts con tu cuenta, inicia sesión con «hf auth login» y repite. '
                                     f'Sin eso, usa una voz del catálogo (lola en español). ({str(e)[:120]})' if r else f'Pocket TTS no tiene la voz «{voz}»: {e}')
            audio = np.asarray(self.m.generate_audio(self.estados[huella], texto).detach().cpu().numpy(), np.float32).ravel()
            if self.m.sample_rate != SR:
                audio = np.interp(np.arange(0, len(audio) - 1, self.m.sample_rate / SR), np.arange(len(audio)), audio).astype(np.float32)
            if abs(velocidad - 1) > 0.01:
                audio = estira(audio, velocidad)
            M, MT = self.oye(audio, texto)
            np.savez(f, audio=audio, m=M, t=np.array(MT, dtype=str))
        if self.acierto(dichas, MT) < 0.5:   # lo guardado quedó mal oído: se vuelve a oír, sin rehacer la voz
            M, MT = self.oye(audio, texto)
            np.savez(f, audio=audio, m=M, t=np.array(MT, dtype=str))
        s0, s1 = bordes(audio)
        if self.acierto(dichas, MT) >= 0.5:
            T, modo = empareja(dichas, M, MT, len(audio) / SR, texto, 'Whisper'), 'whisper'
        else:   # Whisper no la entendió: las palabras se reparten por sílabas dentro del sonido
            sil = [max(1, len(re.findall(r'[aeiouáéíóúü]+', d.lower()))) for d in dichas]
            c = np.concatenate([[0], np.cumsum(sil)]) / sum(sil) * (s1 - s0) + s0
            T, modo = [(float(c[i]), float(c[i + 1])) for i in range(len(dichas))], 'sílabas'
            print(f'aviso: Whisper no entendió «{texto}»; tiempos repartidos por sílabas. Escúchala.')
        fin = T[-1][1] + 0.12 if modo == 'whisper' and s1 > T[-1][1] + 0.4 else max(T[-1][1] + 0.12, s1 + 0.05)   # sonido largo tras la última palabra: es murmullo y se corta
        x0, x1 = max(0.0, min(T[0][0] - ANTES, s0 - 0.02)), min(len(audio) / SR, fin)
        trozo = audio[int(x0 * SR):int(x1 * SR)].copy()
        n = min(len(trozo) // 4, int(0.03 * SR if fin < s1 else 0.006 * SR))
        if n:
            trozo[:n] *= np.linspace(0, 1, n); trozo[-n:] *= np.linspace(1, 0, n)
        return nivela(trozo), [(float(a) - x0, float(b) - x0) for a, b in T], modo, clave


def clave_eleven():
    """La clave de ElevenLabs: de la variable de entorno o, si esta sesión no la ve, de las variables del usuario en Windows. Nunca se muestra."""
    k = os.environ.get('ELEVENLABS_API_KEY')
    if not k and sys.platform == 'win32':
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as r:
                k = winreg.QueryValueEx(r, 'ELEVENLABS_API_KEY')[0]
        except OSError:
            k = None
    return (k or '').strip() or None


TONOS = {'susurro': 'whispers', 'grito': 'shouting', 'risa': 'laughs', 'emocion': 'excited', 'emoción': 'excited', 'triste': 'sad', 'miedo': 'nervous', 'enojo': 'angry', 'calma': 'calm', 'sorpresa': 'surprised'}


class VozEleven:
    """ElevenLabs (de pago, con plan gratis): la voz más expresiva. Da el tiempo de cada letra."""
    ayuda = 'Usa el nombre o el id de una voz de tu cuenta: python voz_kokoro.py --voces lo lista.'
    API = 'https://api.elevenlabs.io/v1'

    def __init__(self, modelo):
        self.clave = clave_eleven()
        if not self.clave:
            raise SystemExit('Falta la clave de ElevenLabs: guárdala como variable de entorno ELEVENLABS_API_KEY (ver las instrucciones).')
        self.modelo, self.gastado, self.aviso = modelo or 'eleven_v4', 0, set()
        V = self._pide('GET', '/voices')['voices']
        self.lista = V
        self.voices = {v['voice_id']: v['voice_id'] for v in V}
        for v in V:
            self.voices.setdefault(v['name'].lower(), v['voice_id']); self.voices.setdefault(v['name'].split(' ')[0].lower(), v['voice_id'])

    CONOCIDAS = {'adam': 'pNInz6obpgDQGcFmaJgB', 'rachel': '21m00Tcm4TlvDq8ikWAM'}   # voces de fábrica, por si la cuenta no las lista

    def id_de(self, v):
        v = str(v); r = self.voices.get(v) or self.voices.get(v.lower()) or self.CONOCIDAS.get(v.lower())
        return r or (v if re.fullmatch(r'[A-Za-z0-9]{20}', v) else None)

    def _pide(self, metodo, ruta, cuerpo=None, consulta=''):
        import urllib.request, urllib.error
        q = urllib.request.Request(self.API + ruta + consulta, method=metodo, data=json.dumps(cuerpo).encode() if cuerpo is not None else None,
                                   headers={'xi-api-key': self.clave, 'Content-Type': 'application/json', 'Accept': 'application/json'})
        for k in range(4):
            try:
                with urllib.request.urlopen(q, timeout=120) as r:
                    return json.loads(r.read())
            except urllib.error.HTTPError as e:
                det = e.read().decode('utf-8', 'replace')[:300]
                if e.code in (401, 403):
                    raise SystemExit(f'ElevenLabs rechazó la clave o el permiso ({e.code}): {det}')
                if e.code == 429 or e.code >= 500:
                    time.sleep(3 + 5 * k); continue
                raise ValueError(f'{e.code}: {det}')
            except urllib.error.URLError as e:
                if k == 3: raise SystemExit(f'No pude conectar con ElevenLabs: {e.reason}')
                time.sleep(3)
        raise SystemExit('ElevenLabs no respondió (demasiados pedidos o servicio caído). Prueba en un rato.')

    def frase(self, palabras, dichas, voz, velocidad, cache, como=None):
        vid = self.id_de(voz)
        texto = ' '.join(partes(p)[0] + d + partes(p)[2] for p, d in zip(palabras, dichas))
        tag = TONOS.get(str(como).lower(), como) if como else None
        pre = f'[{tag}] ' if tag and not self.modelo.startswith('eleven_multilingual') else ''
        clave = hashlib.sha1(json.dumps(['eleven', self.modelo, vid, round(velocidad, 2), pre + texto], ensure_ascii=False).encode()).hexdigest()[:16]
        f = cache / f'{clave}.npz'
        if f.exists():
            z = np.load(f); audio, ini, fin = z['audio'], z['ini'], z['fin']
        else:
            cuerpo = {'text': pre + texto, 'model_id': self.modelo, 'voice_settings': {'speed': max(0.7, min(1.2, velocidad))}}
            if not self.modelo.startswith('eleven_multilingual'):
                cuerpo['language_code'] = 'es'
            try:
                R = self._pide('POST', f'/text-to-speech/{vid}/with-timestamps', cuerpo, '?output_format=mp3_44100_128')
            except ValueError as e:
                if self.modelo == 'eleven_multilingual_v2':
                    raise SystemExit(f'ElevenLabs no aceptó el pedido: {e}')
                print(f'[voz] el modelo {self.modelo} no sirvió con tiempos ({e}); sigo con eleven_multilingual_v2')
                self.modelo = 'eleven_multilingual_v2'
                return self.frase(palabras, dichas, voz, velocidad, cache, como)
            A = R.get('alignment') or R.get('normalized_alignment')
            if not A:
                raise SystemExit('ElevenLabs no devolvió los tiempos de las letras.')
            chars = ''.join(A['characters'])
            import base64, io, av
            c = av.open(io.BytesIO(base64.b64decode(R['audio_base64']))); r = av.AudioResampler(format='flt', layout='mono', rate=SR)
            audio = np.concatenate([q.to_ndarray().ravel() for fr in c.decode(c.streams.audio[0]) for q in r.resample(fr)]).astype(np.float32)
            # cada letra del texto pedido → su tiempo (si el servicio cambió algo, se emparejan las letras)
            pedido = pre + texto; ini = np.full(len(pedido), np.nan); fin = np.full(len(pedido), np.nan)
            sm = difflib.SequenceMatcher(None, pedido, chars, autojunk=False)
            for b in sm.get_matching_blocks():
                ini[b.a:b.a + b.size] = A['character_start_times_seconds'][b.b:b.b + b.size]
                fin[b.a:b.a + b.size] = A['character_end_times_seconds'][b.b:b.b + b.size]
            np.savez(f, audio=audio, ini=ini, fin=fin)
            self.gastado += len(pedido)
        T, i = [], len(pre)
        for p, d in zip(palabras, dichas):
            a, n, z = partes(p)[0], d, partes(p)[2]
            s0 = i + len(a); s1 = s0 + len(n)   # solo las letras de la palabra, sin la puntuación
            ok = [k for k in range(s0, s1) if not np.isnan(ini[k])]
            T.append((float(ini[ok[0]]), float(fin[ok[-1]])) if ok else None)
            i = s1 + len(z) + 1
        hay = [x for x in T if x]
        if len(hay) < max(1, len(T) // 2):
            raise SystemExit(f'ElevenLabs no marcó las palabras de: {texto}')
        for k in range(len(T)):
            if T[k] is None:
                a = T[k - 1][1] if k else max(0.0, hay[0][0] - 0.2)
                j = next((q for q in range(k + 1, len(T)) if T[q]), None)
                b = T[j][0] if j is not None else min(len(audio) / SR, a + 0.35)
                T[k] = (a, a + (b - a) / ((j if j is not None else len(T)) - k))
        x0, x1 = max(0.0, T[0][0] - ANTES), min(len(audio) / SR, T[-1][1] + 0.12)
        trozo = audio[int(x0 * SR):int(x1 * SR)].copy()
        n = min(len(trozo) // 4, int(0.006 * SR))
        if n:
            trozo[:n] *= np.linspace(0, 1, n); trozo[-n:] *= np.linspace(1, 0, n)
        return trozo, [(a - x0, b - x0) for a, b in T], self.modelo, clave


def quien_sigue(juntos, i):
    return juntos[i + 1][1] if i + 1 < len(juntos) else None


def main():
    A = argparse.ArgumentParser(); A.add_argument('guion', nargs='?'); A.add_argument('salida', nargs='?'); A.add_argument('--modelo'); A.add_argument('--voces', action='store_true'); A.add_argument('--velocidad', type=float); A.add_argument('--oido', help='carpeta del modelo de Whisper (pocket)')
    a = A.parse_args()
    if a.voces:   # lista las voces de la cuenta de ElevenLabs
        for v in VozEleven(None).lista:
            L = v.get('labels') or {}
            print(f"{v['name']:<28} {v['voice_id']}  {L.get('gender', '')} {L.get('age', '')} {L.get('accent', '')} {L.get('description', '') or L.get('descriptive', '')} {L.get('use_case', '')}")
        return
    if not (a.guion and a.salida):
        A.error('faltan el guion y la carpeta de salida')
    G = json.loads(Path(a.guion).read_text('utf-8'))
    V = G.get('voz') or {}
    reparto = G.get('reparto') or {}
    prov = V.get('proveedor', 'edge')
    pron = {norma(k): v for k, v in (V.get('pronuncia') or {}).items()}
    vel_de = lambda p: a.velocidad or float(V.get('velocidad', {'edge': 1.25, 'pocket': 1.0}.get(p, 1.15)))

    def voz_de(quien):
        """(voz, velocidad, proveedor) de alguien del reparto: cada voz puede ser de otro proveedor."""
        v = (reparto.get(quien) or {}).get('voz') if quien else None
        if isinstance(v, dict):
            p = v.get('proveedor', prov)
            return v.get('id'), float(v.get('velocidad', vel_de(p))), p
        return v or None, vel_de(prov), prov

    narr = G.get('narrador')
    vn, veln, pn = voz_de(narr)
    narrador = (vn or V.get('narrador') or {'edge': 'en-US-AndrewMultilingualNeural', 'kokoro': 'em_alex', 'pocket': 'lola'}.get(pn), veln, pn)
    if not narrador[0]:
        raise SystemExit('Falta la voz del narrador: "voz": { "narrador": "…" } (nombre o id de una voz de tu cuenta).')
    motores = {}

    def motor_de(p):
        if p not in ('kokoro', 'edge', 'elevenlabs', 'pocket'):
            raise SystemExit(f'No conozco el proveedor de voz «{p}»: edge (voces de Microsoft), pocket (libre, en el computador), elevenlabs (con tu clave) o kokoro.')
        if p not in motores:
            if p == 'kokoro' and not a.modelo:
                raise SystemExit('Con Kokoro hace falta --modelo: la carpeta del modelo y las voces.')
            mod = V.get('modelo') if p == prov else None
            motores[p] = VozEdge() if p == 'edge' else VozEleven(mod) if p == 'elevenlabs' else \
                VozPocket(mod or 'spanish', a.oido, Path(a.guion).resolve().parent) if p == 'pocket' else Voz(a.modelo, V.get('acento', 'es-419'))
        return motores[p]

    for q, (v, _, p) in [(None, narrador)] + [(k, voz_de(k)) for k in reparto]:
        m = motor_de(p)
        if v and not (m.id_de(v) if p == 'elevenlabs' else v in m.voices):
            raise SystemExit(f'No conozco la voz «{v}» ({q or "narrador"}) en {p}. {m.ayuda}')

    sal = Path(a.salida); cache = sal / 'cache'; cache.mkdir(parents=True, exist_ok=True)
    pedazos, srt, informe, t = [], [], [], 0.0
    dichos = []
    for e, esc in enumerate(G.get('escenas') or []):
        d = esc.get('dice')
        if isinstance(d, str) and d.strip():
            dichos.append((e, narr, d, esc.get('como')))
        elif isinstance(d, list):
            dichos += [(e, x.get('quien') or narr, x.get('di') or x.get('texto') or '', x.get('como')) for x in d if isinstance(x, dict) and (x.get('di') or x.get('texto') or '').strip()]   # «di» en bloques, «texto» en retro3d
    # Lo seguido de una misma voz se dice de corrido: así la entonación enlaza las frases y las pausas son las suyas.
    # Frase por frase suena a lista leída. Edge aguanta unas cuatro escenas (con textos largos se cuelga); Pocket, una o poco más.
    juntos = []
    for e, quien, texto, como in dichos:
        v, vel, pv = voz_de(quien) if quien and quien != narr else (None, None, None)
        pv = (pv if v else None) or narrador[2]; tope = {'edge': 420, 'pocket': 220}.get(pv, 0); texto = texto.strip()
        u = juntos[-1] if juntos else None
        if u and u[1] == quien and len(u[2]) + len(texto) < tope:
            u[2] += ('' if u[2][-1] in '.!?…,;:' else '.') + ' ' + texto
        else:
            juntos.append([e, quien, texto, como])
    for i, (e, quien, texto, como) in enumerate(juntos):
        v, vel, pv = voz_de(quien) if quien and quien != narr else (None, None, None)
        v, vel, pv = (v, vel, pv) if v else narrador
        for oracion in ([texto.strip()] if pv in ('edge', 'pocket') else [o for o in re.split(r'(?<=[.!?…])\s+', texto.strip()) if o]):
            palabras = [w for w in oracion.split() if norma(w)]
            if not palabras:
                continue
            dichas = [pron.get(norma(w), partes(w)[1]) for w in palabras]
            m = motores[pv]
            audio, T, modo, clave = m.frase(palabras, dichas, v, vel, cache, como) if pv == 'elevenlabs' else m.frase(palabras, dichas, v, vel, cache)
            for w, (x, y) in zip(palabras, T):
                srt.append((t + x, t + y, w))
            hablado = T[-1][1] - T[0][0]
            informe.append({'escena': e + 1, 'quien': quien or 'narrador', 'proveedor': pv, 'voz': v, 'velocidad': vel, 'texto': oracion, 'desde': round(t, 3), 'dura': round(len(audio) / SR, 3), 'palabras_min': round(len(palabras) / hablado * 60) if hablado > 0 else None, 'fonemas': modo, 'cache': clave})
            pedazos.append(audio); t += len(audio) / SR
            p = 0.28 if pv in ('edge', 'pocket') and quien_sigue(juntos, i) == quien else PAUSA.get(final(oracion), 0.12)
            pedazos.append(np.zeros(int(p * SR), np.float32)); t += p
    if not pedazos:
        raise SystemExit('Ninguna escena tiene "dice": no hay nada que decir.')
    voz = np.concatenate(pedazos[:-1])
    pico = float(np.abs(voz).max()) or 1
    voz = voz * min(1.0, 0.95 / pico)
    with wave.open(str(sal / 'voz.wav'), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(voz, -1, 1) * 32767).astype('<i2').tobytes())
    hms = lambda s: f'{int(s // 3600):02d}:{int(s % 3600 // 60):02d}:{s % 60:06.3f}'.replace('.', ',')
    (sal / 'voz.srt').write_text(''.join(f'{i + 1}\n{hms(a)} --> {hms(b)}\n{w}\n\n' for i, (a, b, w) in enumerate(srt)), 'utf-8')
    G2 = {k: v for k, v in G.items() if k != 'voz'}
    G2['reparto'] = {k: {a: b for a, b in v.items() if a != 'voz'} for k, v in reparto.items()} if reparto else reparto
    for esc in G2.get('escenas') or []:   # "como" es solo para la voz: el motor no lo conoce
        esc.pop('como', None)
        if isinstance(esc.get('dice'), list):
            esc['dice'] = [{k: v for k, v in x.items() if k != 'como'} if isinstance(x, dict) else x for x in esc['dice']]
    G2['srt'] = [{'desde': round(a, 3), 'hasta': round(b, 3), 'texto': w} for a, b, w in srt]
    if not reparto:
        G2.pop('reparto', None)
    (sal / 'guion-con-voz.json').write_text(json.dumps(G2, ensure_ascii=False, indent=1), 'utf-8')
    (sal / 'voz-informe.json').write_text(json.dumps(informe, ensure_ascii=False, indent=1), 'utf-8')
    hablado = sum(b - a for a, b, _ in srt)
    voces = sorted({(x['quien'], x['voz']) for x in informe})
    print(f'VOZ: {len(voz) / SR:.1f} s · {len(dichos)} frases · {len(srt)} palabras · {len(srt) / (len(voz) / SR) * 60:.0f} palabras/min contando pausas · voces: ' + ', '.join(f'{q}={v}' for q, v in voces))
    if 'elevenlabs' in motores:
        print(f'ElevenLabs ({motores["elevenlabs"].modelo}): {motores["elevenlabs"].gastado} caracteres gastados en esta pasada; lo demás salió de la caché.')
    if 'kokoro' in motores:
        print('fonemas por frase entera en', sum(x['fonemas'] == 'frase' for x in informe), 'de', len(informe))
    print('en caché:', len(list(cache.glob('*.npz'))), 'frases')


if __name__ == '__main__':
    main()
