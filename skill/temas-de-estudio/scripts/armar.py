r"""Arma los JSON del Banco de problemas sin escapar nada a mano.

    import sys; sys.path.insert(0, '<skill>/scripts')
    from armar import Banco, con

    b = Banco('Resistencia de materiales', 'Segundo corte')
    t = b.tema('Flexión')
    t.teoria(r'¿Qué hipótesis …?', r'…')
    t.problema('media', r'Enunciado con \( \sigma \)', con(r'\( M = @M@\ \text{kN·m} \)', M=f'{M:.1f}'),
               diagrama=r'\draw (0,0) -- (3,0);', etiquetas=['viga'])
    b.guardar('salida')

guardar() escribe un .json por tema (para subirlo dentro de un tema que ya existe) y, si hay más de un tema,
también <asignatura>-completa.json (para «Importar respaldo», que crea la asignatura entera).
"""
import json
import re
import unicodedata
from pathlib import Path


def con(texto, /, **valores):
    r"""Pone valores calculados en un texto LaTeX o TikZ sin pelear con las llaves: con(r'\( M = @M@ \)', M='54.0')."""
    for k, v in valores.items():
        texto = texto.replace(f'@{k}@', str(v))
    falta = re.search(r'@\w+@', texto)
    if falta:
        raise ValueError(f'Falta el valor de {falta.group()}')
    return texto


def _archivo(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:60] or 'tema'


class Tema:
    def __init__(self, nombre, fuente):
        self.nombre, self.fuente, self.tarjetas = nombre, fuente, []

    def problema(self, dificultad, enunciado, respuesta, diagrama='', diagrama_respuesta='', etiquetas=(), fuente=None):
        p = {'tema': self.nombre, 'dificultad': dificultad, 'enunciado': enunciado.strip(), 'respuesta': respuesta.strip()}
        if diagrama.strip():
            p['diagrama'] = diagrama.strip()
        if diagrama_respuesta.strip():
            p['diagrama_respuesta'] = diagrama_respuesta.strip()
        if etiquetas:
            p['etiquetas'] = list(etiquetas)
        p['fuente'] = self.fuente if fuente is None else fuente
        self.tarjetas.append(p)

    def teoria(self, pregunta, resumen, dificultad='baja', etiquetas=(), **mas):
        self.problema(dificultad, pregunta, resumen, etiquetas=['teoría', *etiquetas], **mas)


class Banco:
    def __init__(self, asignatura, descripcion='', fuente='Elaboración propia'):
        self.asignatura, self.descripcion, self.fuente, self.temas = asignatura, descripcion, fuente, []

    def tema(self, nombre):
        t = Tema(nombre, self.fuente)
        self.temas.append(t)
        return t

    def guardar(self, carpeta):
        d = Path(carpeta)
        d.mkdir(parents=True, exist_ok=True)
        hechos = []

        def escribir(nombre, datos):
            (d / nombre).write_text(json.dumps(datos, ensure_ascii=False, indent=2), encoding='utf-8')
            hechos.append(str(d / nombre))

        for i, t in enumerate(self.temas, 1):
            escribir((f'{i:02d}-' if len(self.temas) > 1 else '') + _archivo(t.nombre) + '.json', t.tarjetas)
        if len(self.temas) > 1:
            escribir(_archivo(self.asignatura) + '-completa.json', {
                'formato': 'banco-respaldo-v1',
                'asignaturas': [{'nombre': self.asignatura, 'descripcion': self.descripcion,
                                 'temas': [t.nombre for t in self.temas],
                                 'problemas': [p for t in self.temas for p in t.tarjetas]}]})
        print('\n'.join(hechos))
        return hechos
