#!/usr/bin/env python3
"""Crea temas-de-estudio.skill con el motor TikZ actual de la página (old/tikz*.js), para no mantener dos copias.

    python3 skill/empaquetar.py [destino.skill]
"""
import re
import sys
import zipfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ, SKILL = AQUI.parent, AQUI / 'temas-de-estudio'
destino = Path(sys.argv[1] if len(sys.argv) > 1 else AQUI / 'temas-de-estudio.skill')

pend, motor = ['tikz.js'], {}
while pend:
    n = pend.pop()
    if n in motor:
        continue
    src = (RAIZ / 'old' / n).read_text(encoding='utf-8')
    pend += re.findall(r"from '\./([\w-]+\.js)", src)
    motor[n] = re.sub(r"(from '\./[\w-]+\.js)\?v=[^']*'", r"\1'", src)

with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(SKILL.rglob('*')):
        if f.is_file() and '__pycache__' not in f.parts and 'motor' not in f.parts:
            z.write(f, Path('temas-de-estudio') / f.relative_to(SKILL))
    for n, s in sorted(motor.items()):
        z.writestr(f'temas-de-estudio/scripts/motor/{n}', s)
    z.writestr('temas-de-estudio/scripts/motor/package.json', '{"type":"module"}')
print(destino, f'{destino.stat().st_size // 1024} kB, motor: {", ".join(sorted(motor))}')
