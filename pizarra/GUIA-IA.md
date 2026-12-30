# Guía para una IA: videos de pizarra para TikTok y YouTube

Escribes un **guion JSON**. El motor dibuja y escribe con tiza, trazo a trazo, **en el momento en que la voz nombra cada cosa**, y descarga un **MP4**.
No se escribe código: se describe qué se dice y qué se dibuja.

1. Abre la Pizarra en Chrome o Edge y pega el guion en el cuadro «Guion», o abre el archivo con «Abrir guion (JSON)».
2. Corrige lo que diga la **Revisión automática** hasta que ponga «Sin problemas.».
3. Mira **todas** las miniaturas. La revisión no sabe si un dibujo se entiende: eso se ve.
4. «Añadir voz» (y, si quieres, «Añadir música»). El dibujo se ajusta solo a tu voz. Después, «Descargar MP4».

Personajes, marcas y textos **siempre originales**. Los datos, solo si te los dieron o puedes comprobarlos.

## Guion mínimo

```json
{
  "titulo": "Por qué flota un barco",
  "formato": "tiktok",
  "escenas": [
    { "dice": "Un barco pesa miles de toneladas. ¿Por qué no se hunde?",
      "dibuja": [
        { "titulo": "¿Por qué flota?" },
        { "id": "barco", "dibujo": "barco", "tam": 460, "con": "barco", "color2": "azul" }
      ] },
    { "dice": "Porque empuja agua hacia los lados, y el agua lo empuja hacia arriba.",
      "dibuja": [
        { "id": "barco", "dibujo": "barco", "tam": 420, "pos": [505, 560], "con": "porque" },
        { "flecha": [[505, 1080], [505, 820]], "color": "azul", "grosor": 12, "con": "arriba" },
        { "texto": "empuje", "pos": [505, 1160], "tam": 120, "color": "azul" }
      ] }
  ]
}
```

## Claves del guion

| Clave | Qué hace |
|---|---|
| `formato` | `"tiktok"` (9:16, por defecto; también `shorts`, `reels`), `"youtube"` (16:9), `"cuadrado"` (1:1) |
| `estilo` | `pizarra` (verde), `negra`, `blanca` (marcador), `papel` (cuaderno y lápiz), `plano` (azul de arquitecto). También por escena |
| `subtitulos` | `true` / `false`. En vertical salen si hay voz; en horizontal no, salvo que los pidas |
| `srt` | Contenido de un `.srt`, o `[{ "desde", "hasta", "texto" }]`. Da el tiempo exacto de cada frase. También se carga con «Añadir voz» |
| `sonido` | `false` quita el roce de la tiza |

## Tamaño y zona segura

| Formato | Lienzo | Coloca lo importante entre |
|---|---|---|
| `tiktok` | 1080 × 1920 | `x` 60–950, `y` 230–1290. Los subtítulos van en 1400. Lo demás lo tapan los botones y el texto de la aplicación (medida aproximada) |
| `youtube` | 1920 × 1080 | `x` 80–1840, `y` 56–1024 (hasta 900 con subtítulos) |
| `cuadrado` | 1080 × 1080 | `x` 56–1024, `y` 56–1024 (hasta 880 con subtítulos) |

El centro útil en vertical es **`x` = 505**, no 540. Textos: 84 o más en vertical, 60 o más en horizontal. Mínimo, 40 y 34.

## Escena

| Clave | Qué hace |
|---|---|
| `dice` | Lo que dice la voz. Marca la duración: no pongas `dur` si hay `dice` |
| `dibuja` | Lista de elementos, **en el orden en que se dibujan** |
| `entra` | `borra` (por defecto: pasa el borrador), `sigue` (continúa en la misma pizarra), `desliza` (pasa a otra) |
| `camara` | Ver «Cámara» |
| `pausa` | Segundos de silencio al final, para dejar respirar |
| `dur` | Duración, solo en escenas sin voz |
| `nombre`, `nota` | Para ti; no salen en el video |

## Cuándo se dibuja cada cosa

1. `"con": "palabra"` → cuando la voz dice esa palabra (o frase corta) de `dice`. **Es lo más importante del motor: úsalo.**
2. Sin `con`, si el texto o el nombre del dibujo aparece en `dice`, se dibuja al nombrarlo.
3. Si no, justo después del elemento anterior.
4. `"desde": 1.5` (segundos desde el inicio de la escena) o `"desde": "sol.fin+0.3"` (`id.inicio`, `id.fin`).

`con` busca hacia delante, así que escribe los elementos en el mismo orden en que se nombran. `dur` fija cuánto tarda; sin ella, se calcula y se acelera si la voz va rápida.
`hasta` lo borra en ese segundo.

Sin voz cargada, el tiempo de cada palabra se **estima**. Con voz, el motor empareja los puntos y las comas de `dice` con las pausas del audio:
por eso `dice` debe ser **exactamente** lo que se grabó, con su puntuación. El error típico medido con una voz clara es de una décima de segundo.

## Elementos

Todos aceptan `id`, `color`, `color2`, `tam`, `con`, `desde`, `dur`, `hasta`, `anima`, `mueve` y una forma de colocarse.

**Colores**: `tinta` (blanco en pizarra, negro en papel), `amarillo`, `azul`, `verde`, `rojo`, `naranja`, `rosa`, `morado`, `gris`, o `"#rrggbb"`.

**Colocar** (siempre por el **centro** del elemento):

- `"pos": [x, y]`, o un nombre: `centro`, `arriba`, `abajo`, `izquierda`, `derecha`, `arriba-izquierda`, `abajo-derecha`…
- Respecto a otro: `"debajo": "sol"`, `"encima"`, `"derecha"`, `"izquierda"`, con `"margen": 36`.
- Sin nada: los elementos se reparten solos (en fila en horizontal, en columna en vertical). El título va arriba.

| Elemento | Ejemplo |
|---|---|
| Título | `{ "titulo": "El ciclo del agua" }` (`"raya": false` quita el subrayado) |
| Texto | `{ "texto": "se evapora", "tam": 96, "ancho": 600 }`. `\n` salta de línea |
| Dibujo | `{ "dibujo": "sol", "tam": 320, "relleno": "amarillo", "texto": "pie" }`. `voltea: true` lo refleja |
| Persona | `{ "dibujo": "persona", "gesto": "saluda", "pelo": "largo", "relleno": "rojo" }` |
| Lista | `{ "lista": ["uno", { "texto": "dos", "con": "palabra" }], "vineta": "1" }` (`•`, `✓`, `1`…) |
| Flecha | `{ "flecha": ["sol", "mar"], "curva": 0.3, "texto": "calienta", "doble": false, "punteada": false }`. Extremos: `id` o `[x, y]` |
| Línea | `{ "linea": [[200, 800], [900, 800]] }` |
| Forma | `{ "forma": "caja", "texto": "idea" }`: `caja`, `redonda`, `circulo`, `ovalo`, `rombo`, `nube`, `globo` (de diálogo). `ancho`, `alto`, `relleno`, `dibujo` |
| Énfasis | `{ "encierra": "t", "palabra": "agua" }`, `{ "subraya": "t" }`, `{ "tacha": "t" }` |
| Proceso | `{ "proceso": [{ "texto": "Idea", "dibujo": "bombilla" }, "Guion", "Grabar"] }` |
| Ciclo | `{ "ciclo": [{ "texto": "semilla", "dibujo": "semilla" }, …] }` |
| Mapa mental | `{ "mapa": "Buen video", "ramas": [{ "texto": "gancho", "dibujo": "iman" }, …] }` |
| Tabla | `{ "tabla": [["", "antes", "ahora"], ["precio", "10", "15"]] }` |
| Línea de tiempo | `{ "tiempo": [{ "fecha": "1969", "texto": "llegada a la Luna" }, …] }` |
| Gráfico | `{ "grafico": "barras", "datos": [{ "nombre": "A", "valor": 40 }], "sufijo": " %", "resalta": "A" }`. También `linea` y `pastel` |
| Fórmula | `{ "formula": "x = {-b ± √{b^2 - 4ac}}/{2a}" }`. `^` sube, `_` baja, `{…}/{…}` es fracción |
| Trazos propios | `{ "trazos": [{ "puntos": [[10,80],[50,20],[90,80]], "curva": true, "cierra": false, "color": "rojo" }], "tam": 400 }` en una caja de 100 × 100 |

En listas, procesos, ciclos, tablas y demás, **cada parte se dibuja por separado**. Puedes dar un `con` a cada una, o una lista: `"con": ["idea", "guion", "grabar"]`.
Una parte se nombra con su número: `{ "encierra": "pasos.2" }`.

**Dibujos**:

- Naturaleza: `sol` `luna` `nube` `lluvia` `estrella` `gota` `rayo` `fuego` `viento` `montana` `volcan` `ola` `arbol` `pino` `flor` `hoja` `planta` `semilla` `cactus`
- Lugares: `casa` `edificio` `ciudad` `escuela` `fabrica` `iglesia` `hospital` `puente` `tienda` `carpa`
- Gente y cuerpo: `persona` `grupo` `feliz` `triste` `sorprendido` `enojado` `cerebro` `corazon` `ojo` `pulgar` `hueso` `diente` `pulmones`
- Estudio y medios: `libro` `cuaderno` `lapiz` `documento` `pizarron` `birrete` `computador` `celular` `camara` `microfono` `altavoz` `antena` `megafono` `mensaje` `musica`
- Objetos: `bombilla` `engranaje` `reloj` `arena` `calendario` `lupa` `llave` `candado` `martillo` `iman` `bateria` `termometro` `balanza` `sobre` `caja` `regalo` `taza` `vaso` `corona` `escudo` `bandera` `trofeo` `diana` `cruz`
- Dinero: `moneda` `billete` `bolsa` `alcancia` `carrito` `grafica`
- Transporte y mundo: `mundo` `ubicacion` `cohete` `carro` `bus` `bicicleta` `avion` `barco`
- Comida y animales: `manzana` `pan` `arroz` `pez` `pajaro` `gato` `perro` `mariposa`
- Ciencia: `atomo` `adn` `matraz` `celula` `virus`
- Signos: `si` `no` `pregunta` `exclamacion` `alerta` `infinito`

Persona: `gesto` (`quieto`, `saluda`, `senala`, `celebra`, `piensa`, `explica`, `triste`, `brazos`), `cara` (`feliz`, `triste`, `sorpresa`, `seria`), `pelo` (`corto`, `largo`, `rizado`, `ninguno`), `camina: true`.

**Vida** (empieza al terminar de dibujarse): `"anima"`: `late`, `gira`, `balancea`, `flota`, `tiembla`. `"mueve": { "a": [x, y], "con": "palabra", "dur": 1 }` lo desplaza. Uno o dos por escena.

## Cámara

`"camara": "sol"` se acerca a ese elemento. `{ "a": "sol", "zoom": 1.6, "con": "calor", "dur": 1 }`, o una lista de movimientos. `"a": "todo"` vuelve al plano completo.
Acércate para **un** detalle que importe y vuelve.

## Cómo hacer un video que se quede viendo la gente

1. **Una sola idea por video.** Si necesitas «además», es otro video.
2. **Gancho en los primeros 3 segundos**: una pregunta, una contradicción o una promesa concreta. Nada de saludos ni presentaciones.
3. **Pregunta → sorpresa → explicación → ejemplo → cierre.** El cierre responde al gancho; si encaja, que enlace con el principio.
4. **Frases cortas, habladas.** Léelas en voz alta. De 12 a 15 palabras como mucho. Cuenta unas 2,5 por segundo.
5. **Algo nuevo en pantalla cada 2 o 3 segundos** en vertical; cada 4 o 5 en horizontal.
6. **Se dibuja lo que se dice, cuando se dice.** Ni antes (revienta la sorpresa) ni después (estorba).
7. **Escribe palabras clave, no la frase entera.** De una a cuatro palabras por texto: la frase ya va en el subtítulo.
8. **Grande.** En vertical, un dibujo protagonista de 400 a 600. Mejor dos cosas grandes que seis pequeñas.
9. **Un color, un significado**: si el agua es azul, es azul en todo el video.
10. **`sigue` para construir** una idea por capas; `borra` para cambiar de idea.

| | TikTok, Shorts, Reels | YouTube |
|---|---|---|
| Duración orientativa | 20 a 60 s | 2 a 8 min |
| Escenas | 4 a 8, de 3 a 8 s | Una idea por bloque, con un `titulo` cada uno |
| Composición | En columna, centrada en `x` = 505 | En fila, con aire a los lados |
| Cierre | Frase corta que invite a verlo otra vez o a comentar | Resumen dibujado de lo visto |

Son puntos de partida, no reglas de las plataformas.

## Voz y música

- Graba la voz leyendo los `dice` **en orden y de corrido**, con una pausa corta en cada punto.
- Escribe las cifras como se oyen si el motor se adelanta: «veinticinco», no «25».
- La música baja sola cuando hay voz. Usa música propia o con licencia: un audio ajeno puede hacer que la plataforma silencie el video.
- «Copiar texto para la voz» saca todas las frases en orden, listas para pegarlas en una IA de voz.
- El motor no genera voces. Los archivos no salen del equipo.

## Antes de entregar

- La revisión dice «Sin problemas.», también **con la voz cargada**.
- El primer cuadro ya tiene algo dibujado.
- Cada miniatura se entiende sin sonido.
- Nada importante queda debajo de los botones de la aplicación.
- El último texto se ve al menos un segundo.
