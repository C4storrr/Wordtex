---
name: animar-videos
description: Crea animaciones y videos terminados (MP4, o una página que lo descarga) para TikTok, Reels, Shorts y YouTube con motores incluidos, en 3D por defecto - personajes de bloques, maqueta isométrica, urbanismo e ingeniería civil (Bogotá), cine realista y 3D retro tipo PS1 o PS2; también recortes de papel y pizarra si se piden. Planea el gancho y los golpes, mide el ritmo, revisa los cuadros y deja el texto listo para la voz. Úsalo siempre que alguien pida una animación, un video corto o vertical, un reel, un short, un video explicativo, un cuento, una historia, una leyenda o un chiste animado, un video con datos o noticias, un guion animado, recrear o imitar la escena de un video, poner voz o subtítulos a una animación, o corregir un guion JSON de estos motores, aunque no nombre el motor ni el formato («hazme un video sobre…», «anima esto», «quiero un tiktok de…», «make a short about…»). No es para editar video grabado, generar video con modelos de imagen, hacer diapositivas ni animar la interfaz de una web.
---

# Animar videos

Escribes un **guion JSON**; el motor dibuja, sincroniza, pone sonido y saca el video. No dibujes a mano en HTML, canvas ni Python: sale peor y no se puede corregir. La calidad depende de dos cosas: **la historia planeada antes** y **que mires los cuadros**. La revisión automática mide el ritmo, pero no sabe si alguien tapa a otro.

Si falta algo en el pedido, elige y dilo al entregar; pregunta solo si no hay tema. Por defecto: vertical, 30 a 45 segundos, en el idioma de quien pide, sin voz grabada.

## 1. Elegir el motor: 3D salvo que pidan otro

| Pedido | Motor |
|---|---|
| Lo normal: historias, explicaciones con personajes, humor, deportes, baile | `bloques` |
| Urbanismo, transporte (TransMilenio, BRT, metro), isla de calor, sistemas constructivos, puentes, suelos e ingeniería civil, sobre todo de Bogotá | `urbe` (la maqueta en metros y km/h; obras por fases; datos con fuente) |
| Lugares, ciudades, noticias con datos, procesos, «cómo funciona…», vista isométrica | `maqueta` |
| Escenas realistas o de cine: diálogos con plano y contraplano, tráiler, cortometraje, drama, suspenso, «como una película»; personas y luz realistas | `cine` (núcleo de retro3d con luz realista, tomas con nombre, eje de 180°, paneo, grúa, foco; editor de código en la página) |
| Aventura, terror, nostalgia, batallas, menús de juego, planos de cine (`"bandas": 2.39`, lente `mm`, `angulo`, cambio de `foco`), interiores de auto, ambientes de noche (cuartos, tiendas, bodegones), clips cortos estilo PS1 o, con `"consola": "ps2"`, PS2 (más realista; personas realistas como en los juegos de esas consolas, animales, caballeros, navidad con nieve, «PULSA ⊗ PARA SALTAR», leyendas de redes) | `retro3d` |
| Mezclar estilos en un video: explicación con reacciones de personajes, «si fuera un videojuego…», pantalla partida con un juego abajo, recuadro con un personaje | `hibrido` (usa los otros motores dentro) |
| **Solo si piden** recortes de papel o estilo stop motion | `taller` |
| **Solo si piden** pizarra o dibujos con tiza | `pizarra` |

Si nombran una serie o un juego, usa el motor de técnica parecida, con personajes, textos y logotipos propios. Los personajes son personas: no hagas animales con cuerpo de persona (furros) salvo que lo pidan de forma explícita.

## 2. Leer lo justo

```bash
python3 scripts/animar.py guia bloques                    # lo esencial, con un guion completo de muestra
python3 scripts/animar.py guia bloques objetos efectos    # solo las secciones que vayas a usar
```

Con eso basta casi siempre. Las claves cambian de un motor a otro (`dura`/`dur`, `mundo`/`fondo`), así que no escribas de memoria. No abras la guía entera ni los ejemplos (`assets/ejemplos/`, o `<motor>/ejemplo.js` en el repositorio): algunos son muy largos y solo valen la pena si algo no te sale. `references/direccion.md`, para recrear la escena de un video, para el ritmo de cada parte o si los cuadros no convencen y no sabes por qué.

## 3. Planear

Cambiar una frase cuesta poco; rehacer escenas, mucho. Antes del JSON, decide:

1. **La idea en una frase** que quien lo vea pueda repetir. Si no cabe en una, sobra algo: otra idea es otro video.
2. **El gancho** del primer segundo, de un solo tipo: una pregunta que queda abierta («¿por qué nadie…?»), una promesa («tres trucos para…»), una imagen que no cuadra o una negación («deja de…»). Abre una duda que solo el final responde: no la contestes antes.
3. **Los golpes**: una línea por escena con el segundo, qué se ve, qué se dice y qué cambia. El problema va rápido, la explicación pausada y el final respira.
4. **El final** responde al gancho. Si el último cuadro se parece al primero, el video se ve en bucle.

Escribe ese plan en tu respuesta solo si el pedido es vago o dura más de 45 segundos, y sigue sin esperar salvo que pidan aprobarlo antes.

## 4. Escribir

Escribe `guion.json` en una carpeta nueva, sin copiarlo en el chat.

- **El cuadro 1 es la miniatura**: ya muestra lo más llamativo y el gancho escrito, porque casi todos empiezan a verlo sin sonido. Sin saludos, título quieto ni fundido desde negro.
- Una idea por escena; unas 2,5 palabras por segundo (hasta 3 en historias rápidas). Algo cambia cada 2 a 4 segundos (plano, gesto, objeto o texto) y a intervalos desiguales: un compás fijo aburre.
- **Dos capas**: `dice` es lo que se oye, en frases completas y escrito como se pronuncia (la voz hace pausa al cambiar de escena). Los carteles muestran solo la cifra, el nombre o la palabra clave, nunca la frase repetida.
- **La voz manda el reloj**: ata los tiempos a ella (`"@palabra"`, `id.fin`…) y todo sigue en su sitio si cambia. El golpe fuerte va en la pausa justo antes de la frase que lo nombra; debajo de la voz se pierde.
- **En vertical** cabe poco a lo ancho: junta a la gente. Caras y textos fuera del 6 % de arriba, del 17 % de abajo y del 11 % de la derecha, donde la aplicación pone sus botones. Textos en el tercio alto, subtítulos abajo, caras libres.
- Datos: solo los que te dieron o comprobaste, con la fuente en pantalla.

## 5. Revisar y mirar

```bash
python3 scripts/animar.py revisar bloques carpeta/guion.json
```

1. Lee la línea **RITMO** y sus avisos: cuándo se oye la primera palabra, escenas largas o todas iguales, demasiadas palabras por segundo.
2. Abre las hojas de contacto que indica. ¿Se entiende sin sonido? ¿Nadie tapa a quien habla, ni los subtítulos una boca o una cifra? ¿Algo sale cortado, vacío o repetido? ¿El primer cuadro sirve de miniatura?
3. Apunta **todos** los fallos y corrígelos juntos con cambios puntuales; no reescribas el archivo entero.
4. Revisa otra vez: la hoja trae solo las escenas que cambiaron (`--todo` las muestra todas). Dos o tres vueltas es lo normal; para cuando no quede ningún fallo que se note.
5. Solo si un cuadro se ve dudoso en pequeño: `ver bloques carpeta/guion.json --tiempos 3.2,7.5`.

Si no puedes abrir imágenes, dilo al entregar.

## 6. Entregar

```bash
python3 scripts/animar.py mp4  bloques carpeta/guion.json    # el video
python3 scripts/animar.py html bloques carpeta/guion.json    # página única: ver, cambiar, añadir voz y descargar el MP4
```

Hazlo una sola vez, al final. Sin tarjeta gráfica tarda varios minutos: en segundo plano, o con `--tam 720`. Entrega el MP4, la página y `texto-para-la-voz.txt`. Si el MP4 no sale, basta la página: se abre en Chrome o Edge y tiene «Descargar MP4».

**Voz:** se genera **un solo audio** con ese texto, sin cambiar palabras, en cualquier IA de voz, y se carga con «Añadir voz» o te lo devuelven: `--voz voz.mp3` (y `--musica tema.mp3`) en cualquier orden. Con voz los tiempos cambian: revisa otra vez.
Si piden voz y no traen audio, hazla tú: pon en el guion `"voz": { "proveedor": "edge", "narrador": "en-US-AndrewMultilingualNeural" }` (si esa voz no responde, `en-US-BrianMultilingualNeural`) (y las voces del `reparto`) y corre `python3 scripts/voz.py carpeta/guion.json carpeta/voz`; luego revisa y saca el MP4 con `carpeta/voz/guion-con-voz.json --voz carpeta/voz/voz.wav`. Voces más naturales: `en-US-AndrewMultilingualNeural` (hombre) y `en-US-EmmaMultilingualNeural` (mujer), que hablan español. La herramienta dice de corrido lo seguido de una misma voz; no aceleres `pocket` (deja un timbre metálico). `edge` necesita internet (`pip install edge-tts av numpy`). Sin internet, o si piden una alternativa libre a ElevenLabs: `"proveedor": "pocket"` (voz `lola`; `pip install pocket-tts faster-whisper numpy`, baja ≈700 MB la primera vez). Lo demás, en el inicio de `scripts/voz.py`.

Mensaje final breve y con datos, no «se ve bien»: qué cuenta, cuánto dura y cuántas escenas tiene, qué decidiste, qué arregló la revisión, el plano más flojo y qué no comprobaste (el sonido no lo oyes). Si apareció un fallo que no está en «Errores que ya pasaron» de `references/direccion.md`, propón la línea que lo añadiría.

## Si algo falla

- `python3 scripts/animar.py motores` dice qué navegador y qué ejemplos hay.
- Sin navegador: intenta instalar el que propone el programa. Si no hay red, entrega la página, avisa de que no viste el resultado y pide una captura de «Escenas» y el texto de «Revisión automática».
- No modifiques los archivos de los motores: cuéntalo de otra forma.
