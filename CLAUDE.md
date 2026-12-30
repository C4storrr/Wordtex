# Estudio de videos — contexto para asistentes de IA

Página web estática (GitHub Pages) cuyo **objetivo es producir videos para TikTok (9:16) y YouTube (16:9)**.
Conserva un editor de animaciones y presentaciones entre varias personas, con datos en Firebase (Firestore + Auth anónima);
las rutas `#presentaciones/…` y las colecciones de la base de datos no se renombran: hay proyectos guardados. Todo el código, los comentarios y la interfaz están en **español**;
responde en español y de forma organizada.

## Si la tarea es una ANIMACIÓN o un VIDEO

Lee **`herramientas/GUIA-IA.md`** antes de nada. Ahí están los tres motores (recortes planos con personajes que
hablan, collage de papel rasgado, ciudad isométrica 3D), el flujo voz → transcripción → golpes → partes JSON → MP4,
los límites de la página, los errores que ya pasaron y las preferencias de quien usa la página.
Comprobación rápida de que todo funciona: `python3 herramientas/probar_todo.py`.

**Si te piden una animación o un video, sigue `skills/animar-videos/SKILL.md`**: usa un motor 3D salvo que pidan otro, enseña solo la parte de la guía que hace falta, te deja ver los cuadros y saca el MP4.

**Para explicar un tema** (lo más habitual en TikTok y YouTube), `pizarra/`: un guion JSON, sigue la voz y sale en MP4. Lee solo `pizarra/GUIA-IA.md`.
Para **historias, diálogos y chistes** con personajes de recortes, `taller/`: otro guion JSON, admite audio y sale en MP4
(sin Python). Lee solo `taller/GUIA-IA.md`.
Para una **historia rápida con personajes de bloques** (estilo videojuego), `bloques/`: otro guion JSON, admite audio y sale en MP4. Lee solo `bloques/GUIA-IA.md`.
Para una **historia con aspecto de juego retro** (consola de los noventa), `retro3d/`: otro guion JSON, admite audio y sale en MP4. Lee solo `retro3d/GUIA-IA.md`.
Para una **escena realista con lenguaje de cine** (plano y contraplano, eje de 180°, paneo, grúa, foco), `cine/`: usa el núcleo de `retro3d/` y trae editor de código. Lee solo `cine/GUIA-IA.md`.
Para un **video en 3D** (isométrico o con otra perspectiva), `maqueta/`: otro guion JSON, admite audio y sale en MP4. Lee solo `maqueta/GUIA-IA.md`.
Para **urbanismo, transporte (TransMilenio, BRT, metro), isla de calor, sistemas constructivos e ingeniería civil**, sobre todo de Bogotá, `urbe/`: la maqueta en metros, con corredores, manzanas y obras por fases. Lee solo `urbe/GUIA-IA.md`; datos con fuente en `urbe/FUENTES.md`.
Para **mezclar motores en un video** (pantalla partida, una reacción de bloques en medio de una explicación, un momento retro), `hibrido/`: lee `hibrido/GUIA-IA.md` y, de cada motor que uses, solo lo que necesites.

## La página

- **Sin compilación**: módulos ES nativos (`import … from './x.js?v=VERSION'`). Se prueba con
  `python3 -m http.server 8000` en esta carpeta (no con doble clic).
- **Versión y caché**: cada `import`, `<script>` y `<link>` lleva `?v=VERSION` y `version.js` exporta el mismo valor.
  Si cambias cualquier archivo de la página, sube la versión en TODOS a la vez (fuera de `herramientas/`):
  `grep -rl "2026.12.25-d" --include=*.js --include=*.html . | grep -v herramientas | xargs sed -i "s/2026.12.25-d/NUEVA/g"`.
  Si mezclas versiones, la página muestra un aviso rojo.
- Archivos principales: `app.js` (rutas), `editor.js`, `store.js` (Firestore / modo local, importación en tandas),
  `slides.js` (modelo, `sanearImportado`, límites), `sanitize.js` (limpiador de HTML/CSS: la seguridad de la página),
  `stopmotion*.js` (línea de tiempo, motor de reproducción, vibración, bocas, exportar video/PNG/GIF), `README.md`.
- **Seguridad**: todo HTML que entra (pegado, importado, JSON) pasa por `sanitize.js`. No agregues vías que lo
  salten ni permitas scripts; `firebase-config.js` no es secreto (las reglas están en `firestore.rules`).
- Lienzo de 1280 × 720 px; elementos `position:absolute` con `data-t` (texto, forma, img, formula, linea, tabla, codigo).

## Probar sin tocar Firebase

`herramientas/importar.py archivo.json` abre la página en Chrome sin interfaz con los módulos de Firebase
reemplazados por `herramientas/pruebas/mock-*.js` (guardan en memoria) e importa el archivo; con `--mp4` exporta
el video con el exportador de la página. Para otras pruebas con Playwright usa `herramientas/comun/entorno.py`
(`servidor()`, `lanzar()`, `contexto_pagina()`).

## Al terminar un cambio

- Página: sube la versión, prueba en local (y con `importar.py` si toca importación o stop motion), actualiza el README.
- Herramientas: `python3 herramientas/probar_todo.py` y `python3 herramientas/generar_referencia.py`; anota los
  errores nuevos y su arreglo en `herramientas/GUIA-IA.md` §8.
