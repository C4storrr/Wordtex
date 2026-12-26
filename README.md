# Estudio de videos

Página web (sin servidor propio) para **producir videos para TikTok y YouTube** a partir de un guion. Se publica como archivos estáticos (GitHub Pages).

| Motor | Para qué | Formatos | Guía para la IA |
|---|---|---|---|
| ✏️ **Pizarra** (`pizarra/`) | Explicar algo dibujándolo con tiza, al ritmo de la voz | 9:16, 16:9, 1:1 | [`pizarra/GUIA-IA.md`](pizarra/GUIA-IA.md) |
| 🧱 **Bloques 3D** (`bloques/`) | Historias rápidas con personajes de bloques, como en los videojuegos, con cámara en movimiento | 9:16, 16:9, 1:1 | [`bloques/GUIA-IA.md`](bloques/GUIA-IA.md) |
| 🎬 **Cine 3D** (`cine/`) | Escenas realistas con lenguaje de cine: tomas con nombre, plano y contraplano, eje de 180°, paneo, grúa y foco; editor de código en la página | 16:9, 9:16 | [`cine/GUIA-IA.md`](cine/GUIA-IA.md) |
| 🎮 **Retro 3D** (`retro3d/`) | Historias que parecen un juego de consola de 1996 o, con `"consola": "ps2"`, de la siguiente: aventura, terror, carreras, diálogos y batallas | 9:16, 16:9, 1:1 | [`retro3d/GUIA-IA.md`](retro3d/GUIA-IA.md) |
| 🧩 **Híbrido** (`hibrido/`) | Un video con varios motores: cada escena con el suyo, pantalla partida o recuadro con otro motor, cortes entre mundos y subtítulos comunes | 9:16, 16:9, 1:1 | [`hibrido/GUIA-IA.md`](hibrido/GUIA-IA.md) |
| 🏙 **Maqueta 3D** (`maqueta/`) | Historias, noticias y explicaciones en un mundo de papel en 3D: isométrico y doce perspectivas más | 9:16, 16:9, 1:1 | [`maqueta/GUIA-IA.md`](maqueta/GUIA-IA.md) |
| 🚍 **Urbe 3D** (`urbe/`) | Urbanismo e ingeniería civil con énfasis en Bogotá: TransMilenio y BRT, metro, isla de calor, sistemas constructivos, puentes, túneles y suelos | 9:16, 16:9, 1:1 | [`urbe/GUIA-IA.md`](urbe/GUIA-IA.md) |
| ✂ **Taller de recortes** (`taller/`) | Historias y chistes con personajes de papel recortado que hablan | 9:16, 16:9, 1:1 | [`taller/GUIA-IA.md`](taller/GUIA-IA.md) |

Cómo se hace un video: «Copiar guía para la IA» en la portada → pegarla en una IA con el tema → pegar el JSON que responde en el motor, o abrirlo con «Abrir guion (JSON)» →
corregir lo que diga la revisión automática → «Copiar texto para la voz», generarla con una IA (o grabarla) y añadirla → **Descargar MP4**.

La página también conserva su editor de animaciones a mano (stop motion) y de **presentaciones** entre varias personas, con los datos en Firebase.
Los proyectos que ya había siguen igual, en «Proyectos guardados».

## Skill para Claude

`skills/animar-videos/` enseña a Claude a hacer un video completo con estos motores: elegir el estilo, planear el gancho y los golpes, escribir el guion, medir el ritmo, mirar los cuadros y sacar el MP4.
Con Claude Code abierto en este repositorio basta con pedir el video. Para usarlo en cualquier chat de Claude hace falta el paquete `animar-videos.skill`, que lleva los motores dentro.
El programa `skills/animar-videos/scripts/animar.py` también sirve suelto: `python3 skills/animar-videos/scripts/animar.py motores`. Necesita Python y Chrome, Edge o Chromium.

## Voz automática

`skills/animar-videos/scripts/voz.py` lee el guion de cualquier motor (`dice`, `reparto`, `narrador`) y deja `voz.wav`, `voz.srt` y `guion-con-voz.json` con el tiempo de cada palabra,
listo para abrirlo con «Añadir voz» o para `animar.py mp4 … --voz voz.wav`: `python3 skills/animar-videos/scripts/voz.py guion.json salida/`. El proveedor va en el guion, `"voz": { "proveedor": "edge", "narrador": "en-US-AndrewMultilingualNeural" }`:

| Proveedor | Cómo es | Qué necesita |
|---|---|---|
| `edge` (por defecto) | Voces neuronales de Microsoft. Las más naturales en español: `en-US-AndrewMultilingualNeural` y `en-US-EmmaMultilingualNeural`; también latinas y de España. Usa el servicio de lectura de Edge, que no es una vía oficial para programas: la oficial es Azure Speech | Internet · `pip install edge-tts av numpy` |
| `pocket` | **Alternativa libre a ElevenLabs**: [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) de Kyutai (código MIT, modelo CC-BY 4.0). Voz natural en tu computador, sin tarjeta gráfica y a la velocidad del tiempo real. En español, `lola`; las del catálogo en inglés (`george`, `michael`…) también leen español. Copia una voz desde un audio de 5 a 20 s si aceptas las condiciones del modelo en Hugging Face e inicias sesión (`hf auth login`). Los tiempos de las palabras los saca Whisper | `pip install pocket-tts faster-whisper numpy`; la primera vez baja el modelo (≈220 MB) y Whisper (≈460 MB) |
| `elevenlabs` | La más expresiva | Clave en `ELEVENLABS_API_KEY` (de pago, con plan gratis) |
| `kokoro` | En el computador, más robótica | `pip install kokoro-onnx numpy` y `--modelo` |

Cada personaje del `reparto` puede usar otro proveedor: `"voz": { "id": "es-CO-SalomeNeural", "proveedor": "edge" }`.
Solo se copian voces de quien dio permiso. Lo seguido de una misma voz se dice de corrido, para que la entonación enlace las frases, y queda guardado: solo se rehace el trozo que cambies.

## El editor de animaciones y presentaciones

- **Editor visual** tipo Canva: mover, redimensionar, girar, imán de alineación, texto en el lienzo, formas, imágenes, capas.
- **Para quien no usa HTML**: barra de formato al escribir (negrita, color, tamaño, listas…), **fórmulas LaTeX**, **tablas**, **líneas y flechas**.
- **Editor de código**: el HTML de cada diapositiva (o de un solo elemento) se edita y se aplica con `Ctrl+Enter`.
- **Colaboración en tiempo real**: los cambios de otras personas aparecen al instante; se ve quién está conectado, en qué diapositiva y qué elemento selecciona.
- **Modo presentar** (`F` = pantalla completa, `N` = notas) y enlaces directos: `#presentar/<id>/4`.
- **Stop motion**: cada diapositiva es un fotograma; línea de tiempo, papel cebolla, personajes de papel recortado, intermedios y exportación a video MP4/WebM, GIF, PNG o HTML animado.
- **Exportar**: HTML autónomo (funciona sin conexión), copia `.json`, PDF (imprimir).

## Probarla ya, sin configurar nada

```bash
cd presentaciones
python3 -m http.server 8000
```

Abre <http://localhost:8000>. Mientras `firebase-config.js` tenga `firebaseConfig = null`, todo se guarda en tu navegador (modo local).
No abras `index.html` con doble clic: los módulos de JavaScript necesitan un servidor.

## Activar la edición entre varias personas (Firebase, gratis)

1. Entra a <https://console.firebase.google.com> → **Agregar proyecto**.
2. En el proyecto: **Compilación → Authentication → Comenzar → Método de acceso → Anónimo → Habilitar**.
   (Si quieres limitar quién edita, habilita **Google** y usa la variante B de las reglas; ver abajo.)
3. **Compilación → Firestore Database → Crear base de datos** (modo producción, la región más cercana).
4. En Firestore, pestaña **Reglas**: pega el contenido de `firestore.rules` y **Publicar**.
5. **Configuración del proyecto (⚙) → Tus apps → `</>` Web** → registra la app y copia el objeto `firebaseConfig`.
6. Pégalo en `firebase-config.js` en lugar de `null`.
7. **Authentication → Configuración → Dominios autorizados**: agrega tu dominio de GitHub Pages
   (por ejemplo `tu-usuario.github.io`). Sin esto el inicio de sesión falla en la web publicada.

## Publicar en GitHub Pages

1. Crea un repositorio y sube **el contenido de esta carpeta** (el `index.html` debe quedar en la raíz del repositorio o de la carpeta publicada).
2. **Settings → Pages → Deploy from a branch →** `main` / `(root)`.
3. Tu página queda en `https://tu-usuario.github.io/tu-repo/`.

Para añadirla a tu sitio de horarios, puedes subirla como subcarpeta (`horarios_unal/presentaciones/`) y enlazarla.

## Quién puede editar

| Variante | Quién edita | Cuándo usarla |
|---|---|---|
| **A · abierta con enlace** (por defecto) | Cualquiera que abra la página | Un grupo de clase o equipo de confianza |
| **B · lista de correos** | Solo los correos que pongas en las reglas | Cuando el contenido deba estar protegido |

La clave de `firebaseConfig` **no es secreta**: lo que protege tus datos son las reglas de Firestore.
Con la variante A, quien conozca la dirección de la página puede editar; no publiques el enlace en abierto.

## Cómo se guarda

```
presentaciones/{id}                     título, tema, fechas
presentaciones/{id}/diapositivas/{sid}  orden, fondo, notas, elementos
presentaciones/{id}/presencia/{uid}     nombre, color, diapositiva y elemento seleccionado
```

Cada elemento de una diapositiva se guarda por separado (`el.<id>`), así que dos personas que editen
elementos distintos de la misma diapositiva **no se pisan**. Si dos personas editan el *mismo* elemento a la vez, gana el último cambio.

Límite de Firestore: ≈ 1 MB por diapositiva. Las imágenes subidas se reducen y se incrustan; si una diapositiva se llena,
usa imágenes por dirección web (`https://…`).

## Editor de código (al estilo Overleaf)

En la pestaña **Código** del panel derecho:

- **Ensanchar**: arrastra el divisor entre la diapositiva y el panel (doble clic = restablecer; con el teclado, enfócalo y usa ← →). La pestaña Código recuerda su propio ancho.
- **Modo dividido** (botón ⤢): el código ocupa la izquierda y la diapositiva se ve en vivo a la derecha. Vuelve con ⤡.
- **Plegar** la lista de diapositivas o el panel con la flecha que aparece sobre cada divisor.
- **Editor real**: números de línea (también con líneas ajustadas), colores de HTML y de los estilos CSS, buscar y reemplazar (Ctrl+F / Ctrl+H), autocompletado de etiquetas, propiedades CSS y valores (Ctrl+Espacio), sangría automática, cierre de etiquetas y comillas, tamaño de letra (A− A+) y ajuste de líneas largas.
- **Código ordenado**: cada propiedad CSS va en su propia línea para que sea legible. Al aplicar, se vuelve a normalizar.
- **Sincronía con el lienzo**: al poner el cursor dentro de un elemento, se selecciona en el lienzo; al seleccionar un elemento en el lienzo, su código se resalta y el cursor salta a él.
- **Aplicar al escribir**: la diapositiva se actualiza sola poco después de dejar de teclear. Todo lo aplicado así cuenta como **un solo paso** de deshacer. También puedes aplicar a mano con Ctrl+Enter.

## Herramientas visuales

- **Fórmulas (∑ Fórmula)**: escribe código LaTeX (`\frac{a}{b}`, `\int_0^1 x^2\,dx`, `\ce{H2O}` para química) y se dibuja al instante.
  El panel trae una paleta de símbolos, letras griegas, matrices y ejemplos. Doble clic en la fórmula para editarla; se escala con las esquinas.
  KaTeX viene incluido en `vendor/katex`, así que funciona sin internet y también en el HTML exportado. Por seguridad no se permiten `\href`, `\url` ni imágenes.
- **Formato de texto**: al hacer doble clic en un texto aparece una barra sobre él con negrita, cursiva, subrayado, tachado, tamaño (de la selección),
  color, alineación y listas.
- **Tablas (Tabla ▾)**: elige el tamaño y escribe en las celdas. `Tab` pasa a la siguiente celda (en la última crea una fila).
  En el panel: añadir o quitar filas y columnas junto a la celda activa, encabezado, filas alternas y colores.
- **Líneas y flechas (Formas ▾)**: línea, flecha, flecha de doble punta y línea punteada. Se alargan con los puntos laterales, se giran con el de arriba,
  y en el panel se cambia grosor, color, puntas y estilo. También hay rombo y hexágono.
- **Bloques de código (‹/› Código ▾ → Bloque de código)**: ventana de código con colores para Python, JavaScript, Java, C, C++, MATLAB/Octave, R, SQL, Bash, HTML, CSS y JSON.
  En el panel: lenguaje, tema (oscuro, claro, terminal), números de línea, barra con título, líneas resaltadas (`2, 4-6`) y «mostrar línea por línea al presentar».
  Solo se guarda el texto; los colores se calculan al mostrarlo. Doble clic para editar; las esquinas cambian el tamaño de la letra.
- **Animaciones (panel Diseño → Animación)**: cualquier elemento puede tener un *efecto de entrada* (aparecer, subir, bajar, entrar de un lado, zoom, rebote, desenfoque, barrido),
  un *movimiento continuo* (pulso, flotar, girar, saltar, parpadeo, latido), duración, retraso y empezar *con un clic*: esos elementos aparecen uno a uno con espacio, → o un toque,
  y ← los vuelve a ocultar. «▶ Probar animaciones» las reproduce en el editor. Respetan «reducir movimiento» del sistema.

## Stop motion (animación de papel recortado)

Cada diapositiva es un **fotograma**. El botón **🎞 Stop motion** (arriba) abre bajo el lienzo una línea de tiempo con todos los fotogramas.
También puedes empezar con **🎞 Nueva animación** en la lista (trae una escena con cielo, colinas, calle, un cartel y un personaje).
Si importas un JSON cuyas notas dicen «Fotograma…», el apartado se abre solo.

- **＋ Fotograma** (tecla `+`): copia el fotograma actual como el siguiente para mover un poco las piezas. Es el gesto básico del stop motion.
- **Papel cebolla** (tecla `O`): el fotograma anterior se ve encima, transparente y teñido de rojo (el siguiente, de verde). Por defecto muestra **solo lo que cambió**, así el fondo no se repite. En ⚙ eliges cuántos anteriores/siguientes y la opacidad.
- **Personajes que se mueven enteros**: al arrastrar una pieza se mueve todo el personaje: su **grupo** (`data-grupo`) o, si no tiene, las piezas pequeñas que se tocan entre sí. La primera vez que lo mueves queda guardado como grupo, para que no se mezcle con otro personaje al acercarse. Con **Ctrl/⌘** se mueve solo la pieza (para doblar un brazo o una pierna con las asas). Las flechas del teclado mueven igual.
- **Panel «Stop motion · personaje»**: mover por pasos, girar ±5° y agrandar/achicar alrededor del centro del grupo, **voltear** (mirar al otro lado), agrupar o separar piezas.
- **🧍 Personaje ▾**: inserta un personaje de papel recortado (cabeza, gorro, ojos, chaqueta, brazos, piernas…) en cinco combinaciones de color, ya agrupado.
- **Duración de cada fotograma** («Dura − 2 +»): cuántos cuadros se mantiene (exposición). A 12 fps, 2 cuadros = 0,17 s. Para un cartel que se debe leer, súbelo (24 cuadros = 2 s). En ⚙ hay una duración por defecto y «Aplicar a todos».
- **Intermedios…**: crea fotogramas entre el actual y el siguiente; cada pieza va de su posición, tamaño, giro y opacidad a la del otro (con suavizado opcional). Las piezas se emparejan por id o por su forma y color.
- **fps**, **🔁 bucle** y **vibración de recorte** (suave, media o fuerte): los personajes tiemblan un poco en cada cuadro, como si se hubieran colocado a mano. Las piezas grandes (cielo, suelo, colinas) no vibran.
- **Reproducir** (`Espacio`) dentro del lienzo; al pausar quedas en ese fotograma para corregirlo. `,` y `.` cambian de fotograma; `Inicio`/`Fin` van al primero o al último. **⛶ Ver** la abre a pantalla completa.
- **♪ Audio**: elige un archivo de música o narración para ensayar la sincronía y para meterlo en el video. No se sube a la base (solo vale en esa pestaña).
- **🎬 Exportar ▾**:
  - **MP4 cuadro a cuadro (para CapCut)**: se codifica fotograma por fotograma con WebCodecs a los fps exactos de la animación, sin grabar en tiempo real ni saltarse cuadros. Sin audio (se agrega en el editor). Chrome o Edge.
  - **MP4 / WebM en tiempo real**: graba con el audio elegido (opción «repetir la animación hasta que termine el audio»).
  - **Fotogramas PNG en ZIP**: *secuencia* (un PNG por cuadro, para importar como secuencia en DaVinci, Premiere o After Effects) o *uno por fotograma + `duraciones.csv`*.
  - **GIF animado** (640×360 recomendado), **página HTML animada** sin conexión y **PNG** del fotograma actual (1920×1080).
  - En 1080p, 720p o 480p.

### Bocas sincronizadas con el audio (👄)

Los personajes que hablan pueden traer tres bocas (`data-boca="0"` cerrada, `"1"` entreabierta, `"2"` abierta).
El botón **👄** de la barra de stop motion lee el audio de la voz y guarda en la animación una pista de labios
(`anim.labios`: un dígito 0/1/2 por cuadro, que sigue las sílabas: la boca se abre en cada pico de la voz y se cierra entre sílabas). Al reproducir y al exportar (video, GIF, PNG, HTML) se muestra en cada
cuadro la boca que pide la pista. Si el video va en varias partes, indica en qué segundo del audio empieza cada parte.
Sin pista, esas bocas aletean de forma genérica.

### Llevar la animación a CapCut

CapCut no importa secuencias de imágenes como un solo clip, así que usa **Exportar ▾ → Video MP4 → MP4 cuadro a cuadro**.
Si la animación está en varias partes, exporta cada una, ponlas en orden en la línea de tiempo y luego agrega el audio.
  El video se graba en tiempo real: tarda lo mismo que la animación y la pestaña debe quedar visible. Las imágenes por dirección web solo se incluyen si su sitio lo permite.
- **Enlace de solo lectura**: `#animacion/<id>` reproduce la animación a pantalla completa y se actualiza en vivo (está en «Compartir»).

En el JSON, la presentación guarda `"anim": { "fps": 12, "exp": 2, "bucle": true, "vib": 0 }` y cada diapositiva puede llevar `"exp"` (cuadros que dura).

## Pizarra (guion → video)

**✏️ Pizarra** (en la portada, o `pizarra/`) dibuja y escribe con tiza, trazo a trazo, en el momento en que la voz nombra cada cosa, y descarga un **MP4**
vertical, horizontal o cuadrado, con subtítulos grandes, tu voz, tu música y el roce de la tiza. Deja libre la zona que tapan los botones de TikTok.
Cinco estilos (verde, negra, blanca, papel y plano), más de cien dibujos, listas, procesos, gráficos, fórmulas y mapas.
Al cargar la voz, empareja los puntos y las comas del guion con las pausas del audio; también acepta un `.srt`.
Funciona en Chrome o Edge, no hay que instalar nada, los archivos no salen del equipo y no escribe en la base de datos.

## Taller de recortes (guion → video)

**✂ Taller de recortes** (en la portada, o `taller/`) dibuja animaciones de papel recortado cuadro por cuadro a partir de un guion JSON:
personas y once animales, 17 fondos, 66 objetos, acciones hechas (`camina`, `habla`, `celebra`…), clima, cortes, carteles y subtítulos.
Las bocas y los planos siguen tu voz, y descarga un **MP4** vertical, horizontal o cuadrado. Los horizontales también se pueden retocar
cuadro por cuadro: «Para el editor» y luego **Importar JSON**. No hay que instalar nada y no escribe en la base de datos. La guía para que una IA escriba el guion es [`taller/GUIA-IA.md`](taller/GUIA-IA.md).

## Urbe 3D (guion → video)

**🚍 Urbe 3D** (en la portada, o `urbe/`) es la Maqueta 3D para hablar de ciudad: todo va en metros y km/h. Un `corredor` levanta la vía entera (carriles, estaciones, buses que paran, carros, árboles),
las `manzanas` la rodean de barrio, y las obras se arman por fases al ritmo de la voz. Trae buses articulados y biarticulados, SITP, metro elevado, cerros, mapa esquemático de las troncales, mapa de calor,
siete sistemas constructivos, puentes, túnel, pilotes, pavimentos, muros de contención y ensayos de sismo y de viga. Depende de los archivos de `maqueta/`: sube las dos carpetas.
Guía para la IA: [`urbe/GUIA-IA.md`](urbe/GUIA-IA.md). Datos y fuentes: [`urbe/FUENTES.md`](urbe/FUENTES.md).

## Maqueta 3D (guion → video)

**🏙 Maqueta 3D** (en la portada, o `maqueta/`) construye un mundo de papel en 3D a partir de un guion JSON, lo filma como una miniatura
y descarga un **MP4** (horizontal, vertical o cuadrado). Trece perspectivas (isométrica, caballera, cenital, a pie de calle, planeta…), giros y cambios de plano
que siguen la voz, pantalla partida, mapa de calor, gráficos, subtítulos, efectos de sonido y música que baja cuando hablas.
La revisión avisa si una pieza que se quiere enseñar queda cortada por el borde del cuadro, y las piezas pueden irse (`hasta` y `sale`) en una palabra de la voz.
Funciona en Chrome o Edge, no hay que instalar nada y no escribe en la base de datos. El video no se guarda en la lista de presentaciones.
Guía para la IA: [`maqueta/GUIA-IA.md`](maqueta/GUIA-IA.md). De dónde salen las ideas: [`maqueta/FUENTES.md`](maqueta/FUENTES.md).

## Bloques 3D (guion → video)

**🧱 Bloques 3D** (en la portada, o `bloques/`) filma historias con personajes de bloques en un mundo 3D con luces y sombras, y descarga un **MP4** vertical, horizontal o cuadrado.
Treinta y tres mundos (barrio, plaza de pueblo, cancha, hospital, noticiero, tarima con pantalla gigante, fachadas de tiendas y de la escuela, cuartos…), más de 130 objetos, 82 acciones, 18 bailes, bebés que se cargan en brazos, público, efectos (premios, confeti, lluvia, golpes, explosiones, rayos de poder…), estatuas de piedra, oro o bronce, alas, nombres sobre la cabeza, «+$» que suben, un botón de seguir con cursor, filtros como el sepia para los recuerdos, ropa y peinados a elegir, cámara en movimiento, música y efectos incluidos,
y subtítulos palabra por palabra que resaltan solos la palabra clave. Los cortes, las bocas y los textos siguen tu voz; también acepta un `.srt`.
Funciona en Chrome o Edge con aceleración gráfica (WebGL 2), no hay que instalar nada y no escribe en la base de datos. Guía para la IA: [`bloques/GUIA-IA.md`](bloques/GUIA-IA.md).

## Retro 3D (guion → video)

**🎮 Retro 3D** (en la portada, o `retro3d/`) filma historias que parecen un juego de consola de los noventa: pocos píxeles, vértices que tiemblan,
texturas que se deforman, colores con tramado y niebla corta. Nace del motor de la Maqueta 3D y descarga un **MP4** vertical, horizontal o cuadrado.
Más de 280 piezas, mazmorras y pasillos dibujados con letras, calles con tráfico, trece razas de personajes, personas realistas, animales y un dragón, 70 acciones,
cajas de diálogo con retrato, menús, marcadores, pantallas de carga y de guardado, cortes de batalla, música y efectos incluidos.
Con `"consola": "ps2"` pasa a la consola siguiente: más píxeles, texturas suaves, personajes redondeados con cara realista, letra limpia y resplandor.
Con `"acabado"` hace **ambientes nostálgicos**: tiendas de madrugada, cuartos con la tele prendida y bodegones, con focos que dan sombra, vapor, pantallas que se mueven, resplandor y grano.
Las escenas, las bocas y los diálogos siguen tu voz; también acepta un `.srt`. Funciona en Chrome o Edge con aceleración gráfica (WebGL 2),
no hay que instalar nada y no escribe en la base de datos. Guía para la IA: [`retro3d/GUIA-IA.md`](retro3d/GUIA-IA.md). Sabe los encuadres del cine: pantalla ancha (`"bandas": 2.39`), lente en milímetros (`mm`), ángulos (`picado`, `cenital`, `holandes`…), grúa, travelling y cambio de foco.

## Cine 3D (guion → video, con editor de código)

**🎬 Cine 3D** (en la portada, o `cine/`) es el motor realista: usa todo el núcleo de Retro 3D (mundos, más de 280 piezas, personas realistas, acciones, voz, sonido y MP4)
con la consola `cine`: 720 píxeles de alto o más, texturas filtradas, personas con más polígonos, sombras suaves, luz con caída física, oclusión ambiental,
antialiasing y curva de tonos de cine (ACES). Habla **lenguaje de cine**: tomas con nombre (`establecimiento`, `dos`, `hombro`, `contraplano`, `primer_plano`,
`reaccion`, `perfil`, `subjetivo`), eje de acción con la regla de los 180°, plano y contraplano automáticos frase a frase (`"camara": "cobertura"`), cortes que caen
en una frase (`"en": 3`), paneo y tilt de verdad, empuje, travelling, grúa y arco, estilos de cámara (trípode, steadicam, en mano) y cortes de montaje
(`encadenado`, `fundido_negro`). Los diálogos salen como subtítulos de cine. El guion se escribe en un **editor de código** con colores, números de línea,
autocompletado según dónde está el cursor, la línea del error marcada, la lista de escenas (un clic lleva la vista previa a esa escena), fragmentos para insertar
y atajos (Ctrl+S, Ctrl+Enter, Ctrl+D, Alt+↑↓, Ctrl+Z). Guía para la IA: [`cine/GUIA-IA.md`](cine/GUIA-IA.md). Las claves de lenguaje de cine también funcionan en Retro 3D.


Las personas de Cine 3D salen de `retro3d/humano.js`: cuerpo de una sola pieza que se dobla en las articulaciones, cara con párpados, dientes y mandíbula que habla, pelo y ropa con volumen y manos con dedos. Las claves están en `cine/GUIA-IA.md` («Las personas»). Los guiones de retro3d con consola PS1 o PS2 siguen con sus figuras de siempre.
## Híbrido (varios motores en un video)

**🧩 Híbrido** (en la portada, o `hibrido/`) junta los motores en un solo video: cada escena dice si la filma la maqueta, los bloques, el retro o el taller.
La voz marca el tiempo de todas; el híbrido pone los cortes entre motores (papel rasgado, píxeles, tele que se apaga, zoom, barrido, fundidos), la **pantalla partida** o un **recuadro** con otro motor al lado
(por ejemplo, un juego retro abajo mientras la maqueta explica arriba), subtítulos iguales en todo el video y la mezcla del sonido de cada motor con la voz y la música. Descarga un **MP4**.
Guía para la IA: [`hibrido/GUIA-IA.md`](hibrido/GUIA-IA.md).

## Herramientas para crear animaciones con IA

La carpeta [`herramientas/`](herramientas/LEEME.md) tiene los motores y scripts con los que se hacen videos animados
sincronizados con una narración (transcripción de la voz, golpes anclados al audio, bocas sincronizadas, partes JSON
listas para importar, validación con el limpiador real, MP4 para CapCut) en tres estilos: recortes planos con
personajes que hablan, collage de papel rasgado y ciudad isométrica 3D. La guía para que una IA los use está en
[`herramientas/GUIA-IA.md`](herramientas/GUIA-IA.md); `CLAUDE.md` y `AGENTS.md` en la raíz apuntan a ella.

## Temas, guiones e IA

- **Temas (panel Diseño, sin elementos seleccionados)**: diez temas listos (Claro, Oscuro, Verde institucional, Cálido, Azul corporativo, Pizarra, Académico, Violeta, Minimalista, Alto contraste)
  y «Personalizar colores y fuentes». Al elegir uno se recolorean y cambian de fuente todas las diapositivas a la vez (un solo Ctrl+Z lo deshace);
  los elementos con colores propios no se tocan. Las diapositivas y elementos nuevos usan el tema elegido. También hay **A− / A+** para cambiar el tamaño de todo el texto.
- **Diseños nuevos (＋)**: Comparación A/B, Pasos 1·2·3, Tres tarjetas, Código y explicación y Fórmula destacada.
- **Importar guion (＋ → Importar guion o HTML…)**: pega o abre un `.md`/`.txt` y cada título se vuelve una diapositiva con el tema de la presentación.
  `# Título` = portada/sección, `## Título` = diapositiva, `---` = diapositiva nueva, `- punto` listas (dos niveles), `**negrita**`, `*cursiva*`, `` `código` ``,
  bloques ```` ```python ```` con colores, `$$ fórmula $$`, `![](https://…)` imágenes, tablas con `|`, `> cita` y `Notas: …` (notas del orador).
  Lo que no cabe continúa en otra diapositiva «(cont.)». También acepta HTML: cada `<section>` pegada se convierte en una diapositiva.
- **Crear con una IA (＋ → Crear con una IA…)**: describes lo que quieres y copias un prompt con las reglas de esta página y el tema de tu presentación.
  Pégalo en tu asistente de IA y luego importa su respuesta con «Importar guion o HTML…».

## Editor del JSON de la presentación

El botón **{ } JSON** (arriba, o **Exportar → Editar el JSON de la presentación…**) abre toda la presentación como texto: título, tema, y para cada diapositiva su `id`, `bg` (fondo),
`notas` y `el` (los elementos, cada uno con `z` —orden de capas— y `h` —su HTML—).

- Edítalo con libertad: **Formatear**, tamaño de letra, ajuste de líneas, números de línea y un aviso en vivo con la línea y columna de cualquier error de sintaxis («Ir al error»).
- Al **Aplicar** (Ctrl+Enter) se compara con lo que hay y solo se envía lo que cambió. Si conservas el `id` de una diapositiva o de un elemento se actualiza; si lo quitas se crea uno nuevo;
  lo que borres del texto se elimina. El orden de la lista es el orden de las diapositivas.
- Antes de aplicar se muestra un resumen (cuántas se modifican, crean o eliminan). Todo el HTML y los fondos pasan por el mismo limpiador de seguridad que el resto de la página.
- No se puede deshacer con Ctrl+Z, pero al volver a abrir el editor aparece **Cargar versión anterior** con el JSON previo a tu última aplicación.
- **Descargar .json** guarda el texto actual; **Recargar** lo vuelve a leer de la presentación.

## El código HTML de una diapositiva

```html
<section style="background:#ffffff">
  <div data-eid="eab12cd" data-t="texto"
       style="position:absolute;left:96px;top:120px;width:900px;font-size:64px;font-weight:700">
    Mi título
  </div>
  <img data-eid="exy98zq" data-t="img" src="https://…"
       style="position:absolute;left:700px;top:300px;width:400px;height:260px;object-fit:cover">
</section>
```

- El lienzo mide **1280 × 720 px**; todo es `position:absolute`.
- El orden en el código es el orden de capas (lo último queda encima).
- `data-eid` identifica el elemento: si lo conservas, el cambio se aplica a ese elemento; si lo quitas, se crea uno nuevo.
- Se permiten estilos en línea, SVG, tablas, listas, enlaces y `https`/`data:image`. Se eliminan automáticamente
  `<script>`, `<iframe>`, formularios, eventos (`onclick`…) y URLs `javascript:`. Esto protege a quienes abren
  la presentación de código malicioso pegado por otra persona.
- Elementos especiales: `data-t="formula"` con `data-tex="…"` (el LaTeX), `data-t="linea"` (línea/flecha) y `data-t="tabla"` (con un `<table>` dentro).
- Atributos de animación: `data-anim="zoom"` (aparecer, arriba, abajo, izquierda, derecha, zoom, pop, desenfoque, barrido),
  `data-bucle="flotar"` (pulso, flotar, girar, rebote, parpadeo, latido), `data-disp="clic"`, y `--dur` / `--delay` en el `style` (por ejemplo `--dur:900ms`).
- Bloque de código: `<div data-t="codigo" data-lang="python" data-tema="oscuro" data-nums="1" data-barra="1" data-titulo="ejemplo.py" data-res="2,4-6"><pre>…tu código…</pre></div>`.
- **Animaciones propias con CSS**: al principio de la diapositiva puedes escribir un `<style>` con `@keyframes` y reglas de selectores simples
  (`.clase`, `#id`, `etiqueta`, `[data-t="texto"]`), por ejemplo `.latir { animation: mi-latido 1.2s infinite; }`, y poner `class="latir"` en un elemento.
  Se permiten solo propiedades visuales seguras; `@import`, `@media`, `url()` externas y `position:fixed` se eliminan. Los nombres de `@keyframes` son globales:
  usa nombres únicos (no empiecen por `pres-`). Las animaciones solo corren al presentar, en el HTML exportado y con «Probar».
- No se permiten `<script>` propios (por seguridad); para eso exporta el HTML autónomo y edítalo fuera de la página.

## Atajos

| Tecla | Acción |
|---|---|
| Doble clic / Enter | Escribir en un texto |
| Supr | Eliminar elemento |
| Flechas (+ Mayús) | Mover 1 px (10 px) |
| Ctrl+C / X / V / D | Copiar / cortar / pegar / duplicar |
| Ctrl+Z / Ctrl+Y | Deshacer / rehacer (solo tus cambios) |
| Ctrl+] / Ctrl+[ | Subir / bajar capa |
| Mayús al mover | Bloquear eje · Alt: sin imán |
| Tab / Mayús+Tab (en una tabla) | Celda siguiente / anterior |
| Enter (con una fórmula seleccionada) | Editar su LaTeX |
| Ctrl+Enter (en Código) | Aplicar el código |
| Ctrl+F / Ctrl+H (en Código) | Buscar / reemplazar |
| Ctrl+Espacio (en Código) | Autocompletar |
| Tab / Mayús+Tab (en Código) | Sangrar / quitar sangría |
| ← → / Espacio (presentar) | Anterior / siguiente · `F` pantalla completa · `N` notas · `Esc` salir |
| Espacio (stop motion) | Reproducir / pausar en el lienzo (Mayús+Espacio: desde el principio) |
| `,` / `.` (stop motion) | Fotograma anterior / siguiente |
| `+` (stop motion) | Copiar el fotograma como el siguiente |
| `O` (stop motion) | Papel cebolla sí / no |
| Ctrl/⌘ al arrastrar (stop motion) | Mover solo la pieza, no el personaje |

## Archivos

- `index.html`, `styles.css`, `slide.css` — estructura y estilos (`slide.css` también se usa al exportar).
- `app.js` (arranque y rutas), `lista.js`, `editor.js`, `presentar.js`, `exportar.js` — pantallas.
- `codigo-editor.js` — el editor de código (sin dependencias). `paneles.js` — divisores y modo dividido.
- `store.js` — acceso a datos (Firebase o modo local). `slides.js` — modelo de diapositivas. `sanitize.js` — limpieza del HTML.
- `json-editor.js` (editor del JSON), `temas.js` (cambio de tema), `importar.js` (guiones Markdown/HTML), `prompt-ia.js` (prompt para IA), `resaltar.js` (colores del código).
- `formula.js` (fórmulas LaTeX), `formato.js` (barra de formato de texto), `tabla.js` (operaciones de tablas), `vendor/katex/` (KaTeX 0.16, licencia MIT).
- `stopmotion.js` (línea de tiempo, papel cebolla, grupos, reproducción en el lienzo), `stopmotion-nucleo.js` (motor de reproducción, vibración, intermedios, personaje y escena),
  `stopmotion-visor.js` (pantalla completa y audio), `stopmotion-exportar.js` (video, GIF, PNG, ZIP de fotogramas, HTML animado), `gif.js` (codificador GIF), `zip.js` (empaquetador ZIP), `vendor/mp4-muxer/` (empaquetador MP4 propio, solo video H.264), `animacion.js` (enlace `#animacion/<id>`).
- `version.js` — número de versión (aparece al final de la lista y en los avisos de error).
- `firebase-config.js` — **el único archivo que debes editar** para activar Firebase.
- `firestore.rules` — reglas de seguridad.
- `pizarra/` — pizarra: `trazos.js` (letras y dibujos), `motor.js` (guion → video), `mp4.js`, `ejemplo.js`, `index.html` y la guía para la IA.
- `taller/` — taller de recortes: `dibujos.js` (catálogo), `motor.js` (guion → video), `voz.js`, `mp4.js`, `ejemplo.js`, `index.html` y la guía para la IA.
- `maqueta/` — maqueta 3D: `piezas.js` y `utileria.js` (catálogo 3D), `voz.js` (sincronía y sonido), `motor.js` (guion → video), `ejemplo.js`, `index.html`, la guía y las fuentes.
- `urbe/` — Urbe 3D: `piezas-ciudad.js`, `piezas-casas.js` y `piezas-obra.js` (catálogo de Bogotá, casas de barrio y obra), `motor.js` (metros, corredores, manzanas y secciones sobre el núcleo de `maqueta/`), `ejemplo.js`, `index.html`, la guía y las fuentes de los datos.
- `bloques/` — bloques 3D: `gl.js` (dibujo en WebGL 2), `figuras.js` (personajes y acciones), `mundos.js`, `extras.js` y `escenarios.js` (escenarios, objetos, efectos y filtros), `sonidos.js` (efectos y música), `voz.js`, `mp4.js`, `motor.js` (guion → video), `ejemplo.js`, `index.html` y la guía para la IA.
- `cine/` — Cine 3D: `motor.js` (valores realistas sobre el núcleo de `retro3d/`), `editor.js` (editor de código), `ejemplo.js`; el lenguaje de cine está en `retro3d/lenguaje.js` y la luz realista en `retro3d/acabado.js`.
- `retro3d/` — retro 3D: `texturas.js`, `letras.js` (textos y menús), `figuras.js` y `rostro.js` (personajes y acciones), `piezas.js`, `ambiente.js`, `escenarios.js` y `maqueta-*.js` (catálogo 3D), `pantallas.js` (lo que se ve en teles y monitores), `acabado.js` (luz por píxel, sombras y color), `guion.js` (guion → película), `estado.js` (movimiento y cámaras), `motor.js` (dibujo en WebGL 2), `sonidos.js`, `voz.js`, `mp4.js`, `ejemplo.js`, `index.html` y la guía para la IA.
- `hibrido/` — híbrido: `motor.js` (reparte el guion entre los motores, cortes, pantalla partida, subtítulos y sonido) e `index.html`, que carga los cuatro motores; la guía y el ejemplo.
- `herramientas/` — motores y scripts de animación (Python + Chrome sin interfaz; la página no los usa); `CLAUDE.md` / `AGENTS.md` — contexto para asistentes de IA.

## Si algo se ve raro después de subir cambios

GitHub Pages tarda unos minutos en actualizar los archivos. Recarga con **Ctrl+Shift+R**. Al final de la lista de presentaciones aparece la
**versión**; si la página mezcla archivos viejos y nuevos, un aviso rojo lo indica. El aviso también muestra cualquier error y tiene un botón para copiar el detalle.
