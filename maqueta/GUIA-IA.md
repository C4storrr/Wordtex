# Guía para una IA: videos con la Maqueta

Escribes un **guion JSON**. El motor construye un mundo de papel en 3D, lo filma con la perspectiva que pidas (isométrica o cualquiera de otras doce) y descarga un **MP4**.
No se escribe código ni se dibuja: solo se describe qué hay, quién se mueve y qué mira la cámara.

1. Abre la Maqueta en Chrome o Edge y pega el guion en el cuadro «Guion», o abre el archivo con «Abrir guion (JSON)».
2. Lee la **Revisión automática** y corrige hasta que diga «Sin problemas.».
3. Mira **todas** las miniaturas de «Escenas» y después «Ver los cortes». La revisión no detecta un encuadre feo: eso se ve.
4. «Añadir voz» y «Añadir música» si las hay: los tiempos se reajustan solos, así que vuelve a mirar las miniaturas. Después, «Descargar MP4».

**Sirve para** noticias y datos explicados, historias, recorridos, comparaciones, procesos («cómo funciona…»), ciencia, historia y producto. Lee «Recetas por tipo de video».

**Personajes, marcas y lugares siempre originales.** Se aprende la técnica de una serie, no se copian sus diseños.

## El mapa

- `x` crece hacia **abajo-derecha**, `y` hacia **abajo-izquierda**, `z` hacia **arriba**. Una persona mide 1,15 unidades.
- Se ven las caras `+x` y `+y` de los edificios. Lo que tiene `x + y` grande está más cerca de la cámara y **tapa** lo de atrás.
- Eso vale para el giro normal (45°). Si la cámara da la vuelta, los edificios también tienen ventanas por detrás, pero lo que estaba atrás queda delante.
- Por eso: edificios altos detrás de la calle (`y` negativa si la calle va en `x`), y casas bajas, parques o agua delante.
- Los tiempos (`desde`, `dur`, `hasta`…) van en **segundos desde el inicio de su escena**. Los ángulos, en grados. Los colores, `#rrggbb`.

## Guion mínimo

```json
{
  "titulo": "Mi barrio",
  "reparto": { "bus": { "pieza": "autobus", "color": "#3f9a8c", "linea": "CENTRO" } },
  "mundos": {
    "centro": {
      "suelo": "pasto",
      "calles": [{ "eje": "x", "en": 0 }, { "eje": "y", "en": 0 }],
      "piezas": [
        { "pieza": "tienda", "x": -5, "y": -4.2, "w": 2.8, "d": 2, "letrero": "PAN", "toldo": "#c8553d" },
        { "pieza": "torre", "x": 2.6, "y": -4.4, "hora": "8:15" }
      ],
      "zonas": [{ "tipo": "casas", "x": -15, "y": 3, "w": 12, "d": 9 }],
      "trafico": [{ "calle": 1, "n": 4, "vel": 2.5 }]
    }
  },
  "escenas": [
    { "nombre": "Llega el bus", "dur": 2.4, "mundo": "centro",
      "camara": { "centro": [-3, 0], "plano": "calle", "foco": "bus" },
      "actores": [{ "id": "bus", "ruta": [[-12, 0.6], [-2.4, 0.6]], "dur": 2, "curva": "frena" }],
      "textos": [{ "texto": "8:15, puntual", "desde": 0.5 }] }
  ]
}
```

## Guion (claves generales)

| Clave | Qué hace |
|---|---|
| `formato` | `"16:9"` (por defecto), `"9:16"` para el teléfono, `"1:1"`. En vertical la cámara ve solo el 56 % de su `ancho`: para que algo quepa entero, pon un `ancho` de casi el doble de lo que mide |
| `estilo` | `maqueta` (por defecto), `linea` (dibujo a tinta; solo los actores tienen color), `plano` (azul de arquitecto). También por escena |
| `bpm` | Pulsos por minuto de la música. Entonces una escena puede usar `"pulsos": 4` en vez de `dur`, y los cortes caen en el ritmo. Con 72, 80, 90, 120 o 144 son exactos |
| `srt` | El contenido de un `.srt` de la voz: marca cuándo se dice cada `dice` (al cargar el archivo se pone solo) |
| `sonido` | `false` quita los efectos (viento en los barridos, golpes, papel, brillo). También por escena |
| `subtitulos` | `[{ "desde": 0, "hasta": 2, "texto": "…" }]` en segundos del **video entero**, o el contenido de un `.srt` |
| `ritmo` | Posturas por segundo: 12 (hecho a mano), 24, 30 o 60 (muy fluido; el MP4 sale a 60 cuadros por segundo y tarda unas cinco veces más) |

## Mundo

| Clave | Qué es |
|---|---|
| `suelo` | `pasto`, `nieve` (nieva también los techos), `arena`, `cemento`, `agua`, `tierra`, `madera`, `ladrillo`, `papel` (fondo liso para explicar cosas). `color` lo cambia |
| `isla` | `[x0, y0, x1, y1]`: base flotante de cartón en vez de suelo infinito |
| `calles` | `eje` `"x"` o `"y"`, `en` (centro), `de`/`a` (extremos), `ancho` 2,4. Los cruces, aceras y pasos peatonales salen solos (`acera`, `linea`, `pasos`: `false` para quitarlos). Para un camino de tierra: `"color": "#b58a5c", "acera": false, "linea": false, "pasos": false` |
| `piezas` | Lista de piezas fijas (abajo) |
| `zonas` | Relleno automático: `tipo` `casas`, `edificios`, `torres`, `bosque` o `parque`, con `x, y, w, d`, `densidad` 0–1, `semilla`, `frente`, `colores` (lista) y `alto`. Evita calles y piezas |
| `trafico` | Autos en bucle: `calle` (posición en la lista), `n`, `vel`, `sentido` 1 o −1, `piezas` |
| `gente` | Personas de ambiente, iguales en todas las escenas |
| `nieve`, `fondo` | `true`/`false` para la nieve; dos colores `[arriba, abajo]` para el fondo de una isla |

**Carriles** (circulan por la derecha, con `ancho` 2,4): calle en `x` → hacia `+x` usa `y = en + 0.6`; hacia `−x`, `y = en − 0.6`.
Calle en `y` → hacia `+y` usa `x = en − 0.6`; hacia `−y`, `x = en + 0.6`. La acera está entre 1,2 y 2,0 del centro.

## Piezas

Todas aceptan `x, y, z, giro, escala, color, semilla, id, nieve`.

- **Edificios** (`x, y` es la **esquina trasera**): `edificio`, `tienda`, `casa` con `w, d, h`, `frente` (`"x"` o `"y"`), `techo`, `letrero`, `toldo`, `acento`, `pisos`. `torre` con `hora`.
- **Naturaleza** (`x, y` es el centro): `pino`, `arbol`, `arbusto`, `roca`, `nieve`, `colina` (`radio`, `alto`), `lago` (`w, d`), `nube`.
- **Calle**: `farola` (se enciende de tarde y de noche), `semaforo` (`luz`), `banco`, `valla` (`w`), `buzon`, `letrero` (`texto`, `w`), `caja`, `parche`, `molino` (gira).
- **Vehículos**: `auto` (`taxi`), `camioneta`, `autobus` (`linea`), `camion` (`carga`). Los tres últimos llevan `letrero`.
- **Aire y agua**: `globo`, `bote`.
- **`persona`**: `ropa`, `pantalon`, `piel`, `pelo`, `peinado` (`alto`, `largo`), `gorro`, `mochila`, `bufanda`. Es un recorte plano que siempre mira a la cámara.
- **Ciudad grande**: `rascacielos` (`h`, `letrero`, `verde` o `paneles` en la azotea), `fabrica` (echa humo), `iglesia`, `estadio`, `puente`, `antena`. `edificio` también acepta `verde` y `paneles`.
- **Bogotá**: `colpatria` (torre, `h`), `torresdelparque`, `catedral`, `capitolio`, `estatua`, `planetario`, `santuario` (la iglesia de Monserrate: ponla con `z` sobre una `colina`), `estacion` (en el separador de una calle de `ancho` 5,6), `cabina` (actor con `ruta` por el aire) y `cable` (teleférico: `h` y `tramo` `[dx, dy, dz]` hasta el otro extremo, `cabinas`). Vehículo `transmilenio`, siempre rojo, también en `trafico`.
- **Más naturaleza**: `palma`, `cactus`, `frailejon`, `flor`, `sol`, `luna`, `humo`.
- **Más vehículos**: `articulado` (bus largo), `avion`.
- **Para explicar**: `tarjeta` (`texto`, `w`, `alto`, `z0` = altura a la que empieza, `tinta`), `flecha` (`hacia`: `arriba`, `abajo`, `derecha`, `izquierda`), `cubo`, `cilindro`, `cono`, `esfera`, `pedestal`, `forma` (`puntos` `[[x, y]…]` y `alto`: el mapa de un país, una silueta), `pantalla`, `telefono`, `libro`, `monedas`.
- **Interior**: `cuarto` (suelo y dos paredes; `sinVentana`), `mesa`, `silla`, `cama`, `planta`, `lampara`, `estante`, `ventilador`.
- **Animales**: una `persona` con `"animal"`: `conejo`, `tigre`, `zorro`, `oso`, `gato` o `pajaro`. `piel` es el color del pelaje y `pelo` el de las rayas o la cresta. No hace falta `gorro`.

**Repetir**: cualquier pieza, persona o actor acepta `"repite": { "n": 4, "paso": [1, 0], "cada": 0.2, "colores": ["#…"] }`.
`paso` es la distancia entre copias y `cada` el retraso en segundos, que se va acortando para que se lea como una ola. Las copias se llaman `caja`, `caja-2`, `caja-3`…

## Escena

`dur` (o `pulsos`), `mundo`, `hora` (`amanecer`, `dia`, `calor`, `nublado`, `tarde`, `noche`; para que pase el tiempo, `{ "de": "dia", "a": "noche" }`), `estilo`, `camara`, `actores`, `textos`, `clima` (`nieve`, `hojas`, `lluvia`, `polvo`, `calor`: el aire tiembla),
`corte`, `fundido` (`entra`, `sale`, `ambos`), `dice` (lo que se narra: sale como subtítulo y marca la duración), `cola` (segundos de aire tras la voz), `grafico`, `trazos`, `divide`, `calor`,
`bruma` (0–1, niebla a lo lejos), `sol` (giro de las sombras, o `{ "de": 0, "a": 70 }`),
`arma` (la ciudad brota pieza a pieza: `{ "desde": 0.1, "dur": 2 }`), `quitar` (ids de piezas que no salen),
`primerPlano` (piezas borrosas pegadas al borde; aquí `x, y` **no son del mapa**: van de −1 a 1 en pantalla. Una esquina típica es `"x": -1, "y": -1.45`).

**Actores**: una pieza, o un `id` del `reparto`, más:

| Clave | Qué hace |
|---|---|
| `ruta` | Puntos `[x, y]` o `[x, y, z]`. Las esquinas se redondean y el vehículo gira solo |
| `desde`, y `dur` o `vel` | Cuándo arranca y cuánto tarda (o unidades por segundo). Sin eso, ocupa toda la escena |
| `curva` | Ver «Curvas» |
| `curvas` | Radio con que se redondean las esquinas (1,5 en vehículos) |
| `salto` | Altura de un arco durante la ruta (algo que cae o se lanza) |
| `accion` | Personas quietas: `saluda`, `habla`, `salta`, `celebra`, `sorpresa`, `senala`, `triste`, `sostiene` (brazos arriba, aguantando algo pesado). O en lista: `[[0, "quieto"], [0.8, "sorpresa"], [1.4, "habla"]]`. Al moverse caminan solas |
| `mira` | `izquierda`, `derecha`, `fondo` (de espaldas: no se le ve la cara; no la uses si habla) |
| `lleva`, `toma`, `suelta` | Pieza en las manos o en el techo; segundo en que la recibe y en que la suelta |
| `aparece`, `hasta` | Cuándo entra y cuándo se va: segundos, una palabra (`"@ignorarlos"`) o el tiempo de otro actor |
| `entra`, `sale` | Cómo aparece: `cae`, `brota`, `salta`. Cómo se va (necesita `hasta`): `encoge`, `sube` |

**Tiempos enlazados.** En vez de calcular segundos, usa el tiempo de otro actor: `"desde": "lia.fin+0.2"`, `"toma": "lia.fin"`, `"golpe": "caja.fin"`.
Sirven `id.inicio` e `id.fin`, con `+` o `−`, en actores, textos, cámara, gráficos y trazos. Si cambias la ruta de Lía, todo lo demás se ajusta solo.

**Tiempos por palabra.** Si la escena tiene `dice`, cualquier tiempo puede ser una palabra: `"desde": "@bosque"` es cuando se dice «bosque».
`"@bosque#2"` es la segunda vez que sale, `"@bosque.fin"` cuando termina, y admite `+` o `−`: `"@bosque-0.2"`. Sirve en actores, textos, cámara, gráficos, trazos y `accion`.
**Úsalo siempre que haya voz**: al cambiar la grabación todo sigue cayendo en su sitio. Si la palabra no está en el `dice`, la revisión avisa.

**Curvas**: `igual` (viaja parejo), `suave`, `frena` (llega), `aterriza` (llega rápido y se posa), `arranca` (se va), `empujon` (lento, golpe, cola larga),
`anticipa` (retrocede antes de salir), `rebote`, `resorte` (se pasa y vuelve). Usa `rebote` y `resorte` solo en cosas livianas o simpáticas.

**Cámara**: `centro` o `sigue` (id, con `desfase`); `plano` (`panorama` 60, `ciudad` 30, `barrio` 20, `calle` 13, `cerca` 8, `detalle` 4,5) o `ancho` en unidades;
`vista` (perspectiva, abajo); `giro` (cualquiera, 45 por defecto), `altura` en grados (−40 desde abajo, 90 desde arriba), `lente` (0 sin perspectiva, 1 normal, hasta 5 gran angular), `inclina` (horizonte torcido).

### Perspectivas (`vista`)

| `vista` | Qué es | Para qué |
|---|---|---|
| `isometrica` | Los tres ejes iguales | Lo normal: mapa, sistema, conjunto |
| `dimetrica`, `trimetrica` | Parecidas, más tumbada o girada | Variar sin cambiar de lenguaje |
| `caballera` | El frente sin deformar y el fondo en diagonal | Fachadas, explicar un objeto |
| `militar` | La planta sin deformar y las alturas hacia arriba | Planos, barrios, recorridos |
| `frontal`, `lateral` | Alzado plano, como un teatrino | Comparar alturas, desfilar |
| `cenital` | Desde arriba | Mapas, calor, rutas, cuántos hay |
| `perspectiva` | Cámara normal de cine | Historias, emoción, profundidad |
| `aerea` | Dron alto con perspectiva | Presentar un lugar |
| `peaton` | A la altura de los ojos | Estar ahí; la gente y los carteles |
| `contrapicado` | Desde el suelo hacia arriba | Que algo se vea enorme |
| `planeta` | El suelo se curva como un mundo pequeño | Abrir, cerrar, una idea grande |

`vista` solo pone valores de partida: puedes cambiar `giro`, `altura` o `lente` encima. Para **pasar de una a otra sin corte**, `"a": { "vista": "cenital" }`.

### Giros y movimientos

`"movimiento": "orbita"`, o `{ "tipo": "orbita", "cuanto": -40 }`:

| Tipo | Qué hace | `cuanto` |
|---|---|---|
| `orbita` | Gira alrededor del centro | grados, 60 si no dices nada (negativo, al otro lado) |
| `vuelta` | Da la vuelta completa | cuántas vueltas |
| `acerca`, `aleja` | Cambia el encuadre | cuántas veces |
| `sube`, `baja` | La cámara cambia de altura mirando al mismo punto | grados |
| `desliza`, `avanza` | Se desplaza de lado o hacia dentro | parte del encuadre |
| `vertigo` | El fondo se estira y el protagonista no cambia de tamaño | cuánta lente, 3 |
| `espiral` | Gira mientras sube y se aleja | grados |
| `cae` | Baja desde donde esté hasta la altura de la calle | — |

- A mano: `"a": { "centro": …, "ancho": …, "giro": …, "orbita": 90 }`, con `curva`. `orbita` son grados que se suman.
- Por tramos: `"a": [{ "centro": [2, 0], "hasta": 1 }, { "plano": "cerca", "curva": "aterriza" }]`. Cada tramo parte de donde quedó el anterior.
- `"despeja": true` quita los edificios que se ponen entre la cámara y el foco. Úsalo en las vueltas completas.
- `mano` 0–1: cámara en mano. `golpe`: segundo (o lista) en que algo pesado toca el suelo; la cámara tiembla y se calma sola.
- `foco`: un punto, un id, o `{ "de": "caja", "a": "lia", "desde": 0.6, "dur": 0.5 }`. `desenfoque` 1 (0–2,5).
- Hasta unos 60° por segundo se sigue bien; a más de 110 marea y la revisión avisa.

### Cambios de plano

`camara` puede ser una **lista**: cada plano empieza en su `desde` y hereda lo que no digas del anterior. El corte es seco, o el que pongas en `corte`.

```json
"camara": [
  { "vista": "aerea", "plano": "ciudad", "movimiento": "orbita" },
  { "desde": "@mercado", "vista": "peaton", "centro": [-5, 1.6, 1], "ancho": 6, "foco": "ana" },
  { "desde": "@precio-0.1", "vista": "cenital", "plano": "calle", "corte": "acerca" }
]
```

Que el corte caiga en la palabra que nombra lo que se va a ver. Entre dos planos seguidos cambia al menos dos cosas (tamaño, perspectiva o giro): si se parecen, parece un error.

**Corte** (va en la escena que **entra**): `"corte": "barrido"` o `{ "tipo": "barrido", "hacia": "derecha", "dur": 0.7 }`.

| Tipo | Cuándo |
|---|---|
| sin `corte` (seco) | Lo normal. La mayoría de los cortes |
| `barrido` | Seguir en la misma dirección: alguien viaja, la historia avanza. `hacia`: `derecha`, `izquierda`, `arriba`, `abajo` |
| `acerca` / `aleja` | Entrar en un detalle / salir a ver el conjunto |
| `desenfoque` | Cambio de momento, recuerdo |
| `papel` | Cambio de capítulo: una hoja rasgada cruza la pantalla. Acepta `hacia` y `color` |
| `iris` | Cierre simpático sobre el protagonista (o sobre el foco) |

### Textos

`texto` (máx. 42 letras), `desde`, `hasta`, `pos` (`arriba`, `centro`, `abajo` o `[x, y]`), `tam`, `color`, `tinta` y `estilo`:

- `tira` (por defecto) y `letras` (recortes de colores, para títulos).
- `rotulo`: nombre y dato, abajo a la izquierda. `{ "estilo": "rotulo", "texto": "Vera", "sub": "vecina", "desde": 0.3 }`
- `numero`: cuenta de un valor a otro. `{ "estilo": "numero", "de": 0, "a": 1200, "prefijo": "$", "sufijo": " t", "decimales": 0, "dur": 1.3, "texto": "qué es" }`
- `etiqueta`: cartelito que sigue a alguien. `{ "estilo": "etiqueta", "en": "caja", "texto": "aquí", "circulo": true }`. `en` también puede ser `[x, y, z]`.

- `fuente`: de dónde sale el dato, pequeño y arriba. `{ "estilo": "fuente", "texto": "Datos: Ideam, 2026" }`

`[x, y]` va en 1920×1080, en 1080×1920 (vertical) o en 1080×1080. En vertical deja libres los 280 de arriba y los 670 de abajo: ahí va la interfaz de la aplicación.

### Gráficos

Barras de papel que crecen en la ciudad:

```json
"grafico": { "x": 0, "y": -1, "alto": 3, "ancho": 1, "hueco": 0.5, "resalta": "papel", "sufijo": " t", "desde": 0.6,
  "etapas": ["2023", "2024", "2025"],
  "datos": [{ "nombre": "vidrio", "valores": [42, 47, 51] }, { "nombre": "papel", "valores": [14, 48, 88] }] }
```

Con un solo `"valor"` por dato, las barras solo crecen. Con `valores` y `etapas`, corren y cambian de puesto. `eje` `"y"` las pone en la otra diagonal.
Deja un suelo despejado de `(ancho + hueco) × barras`. Usa solo datos que te hayan dado o que puedas citar; si son inventados, escríbelo en pantalla.

Otros dos tipos: `"tipo": "linea"` (una línea por dato, con `valores` y `etapas`) y `"tipo": "termometro"`:
`{ "tipo": "termometro", "x": 0, "y": 2, "alto": 5, "de": 23.8, "a": 24.3, "min": 22, "max": 26, "desde": "@récord", "dur": 1.5 }`. `sufijo` es ` °C` si no pones otro. **`min` y `max` cambian lo que aparenta la diferencia**: no los aprietes para exagerar.

### Trazos

Ruta punteada que se dibuja en el suelo: `"trazos": [{ "ruta": [[-6, 4], [2, 4]], "desde": 0, "dur": 2, "color": "#e8483a" }]`.
Con `"tipo": "flecha"` es una flecha de papel, que puede ir por el aire (`[x, y, z]`), `hasta` la quita y `"fluye": true` hace que corran muchas: calor que sube, agua, dinero, datos.

### Pantalla partida

Cada parte con su mundo, su cámara y su `calor`. De dos a tres partes. En un video vertical van una encima de otra y en uno horizontal, lado a lado; `"eje": "vertical"` fuerza lado a lado y `"horizontal"`, una encima de otra.

```json
"divide": { "partes": [
  { "titulo": "Campo", "mundo": "campo", "camara": { "vista": "perspectiva", "ancho": 15 } },
  { "titulo": "Ciudad", "mundo": "centro", "camara": { "vista": "perspectiva", "ancho": 15 } } ] }
```

### Mapa de calor

Pinta la escena como una cámara térmica. `"calor": { "desde": "@calor", "dur": 0.8, "fuerza": 0.9, "focos": [[0, -4, 12, 1], [8, 6, 6, -1]], "leyenda": true }`.
Cada foco es `[x, y, radio, −1 (fresco) a 1 (caliente)]`. Ya salen calientes el asfalto y los techos, y frescos los árboles y el agua. Es una ilustración: si no son medidas reales, no lo presentes como tales.

## Voz, música y subtítulos

- **La voz es el reloj.** Pon en cada escena su frase en `dice` y no escribas `dur`: dura lo que tarde en decirse. `cola` añade aire al final.
- Sin audio, se estima (unas 2,5 palabras por segundo). Al cargar la voz, el motor empareja los puntos y las comas del guion con los silencios de la grabación. Un `.srt` es aún más preciso.
- El `dice` tiene que decir **lo mismo que el audio y en el mismo orden**, en una sola grabación, con una pausa corta entre escenas. Las cifras pueden ir en número: `24,3` por «veinticuatro coma tres».
- La música baja sola cuando hay voz. Los efectos salen solos con los cortes, los golpes y lo que aparece.
- «Copiar texto para la voz» saca todas las frases en orden, listas para pegarlas en una IA de voz.
- La Maqueta no genera voces ni música: usa audio propio o con licencia.

## Recetas por tipo de video

| Tipo | Cómo |
|---|---|
| **Noticia o dato** | Gancho con la cifra (`termometro` o `numero`) → lugar (`aerea`) → por qué → qué significa → pregunta. `fuente` en cada dato |
| **Cómo funciona** | Mundo de `papel` o `isla`, pocas piezas, `caballera` o `isometrica`, flechas con `fluye`, una parte por escena |
| **Comparación** | `divide` con la misma cámara en las dos partes: solo cambia lo que se compara |
| **Historia** | `perspectiva` y `peaton`, protagonista con un color propio, `foco`, planos cortos |
| **Recorrido o lugar** | `planeta` → `aerea` con `orbita` → `peaton` que `avanza` → `aleja` |
| **Antes y después** | `hora` con `de` y `a`, `arma` para construir, o la misma cámara en dos mundos con corte `papel` |
| **Datos en el tiempo** | `grafico` de `linea` o barras con `etapas`, cámara casi quieta |
| **Interior o producto** | `cuarto` o `pedestal`, `vuelta` lenta, `detalle` |

## Cómo dirigir

1. **Escribe la historia en una línea** antes del guion: quién quiere qué, qué pasa, cómo cambia. Sin eso, son planos bonitos sueltos.
2. **Estructura**: se presenta el sitio → pasa algo → consecuencia → cierre. El último plano se parece al primero, pero algo cambió.
3. **Una sola cosa importante por plano.** El protagonista se mueve; lo demás acompaña poco o nada.
4. **Algo nuevo cada 2 a 4 segundos**: un movimiento, un texto, un corte. La revisión avisa de los tramos muertos.
5. **Antes del momento fuerte, medio segundo de quietud.** Ahí se nota el golpe.
6. **Causa y efecto en el mismo instante**: la caja toca el suelo y la cámara tiembla (`golpe: "caja.fin"`), el camión frena y Lía levanta la vista.
7. **Conserva la dirección.** Si alguien va a la derecha, en el plano siguiente sigue a la derecha.
8. **Dos o tres tipos de corte en todo el video**, y casi todos secos. Con las perspectivas, igual: que cada una signifique algo (por ejemplo, `cenital` siempre para el mapa).
9. **Las entradas se notan, las salidas son rápidas.**
10. **Un color para el protagonista** que no se repita cerca, y siempre el mismo.

## Cómo se filma una maqueta (medido en una intro de 12 planos)

1. **Planos cortos.** Duraban de 1,5 a 4,1 s, con mediana de 1,8 s. Todos con corte seco.
2. **12 posturas por segundo para todo**, también vehículos y cámara. Es lo que da el aspecto de hecho a mano. `"ritmo": 24` lo suaviza y `60` lo deja fluido del todo.
3. **Plano general = cámara quieta.** En las tres vistas elevadas la cámara no se movió nada: se movía un solo vehículo protagonista.
4. **Movimiento de cámara con motivo**: seguir a alguien, descubrir la ciudad o cerrar la historia. Uno por escena.
5. **Enfoque en franja.** La zona nítida era entre 6 y 11 veces más nítida que el borde inferior. Pon siempre `foco` en el protagonista.
6. **Algo borroso delante** (`primerPlano`) da escala de miniatura. Ponlo en una esquina, sin tapar la acción.
7. **Cambio de foco** de un objeto a quien lo descubre: cuenta una idea sin mover la cámara.
8. **Alterna escalas**: ciudad → calle → detalle → ciudad.

## Antes de entregar

- La revisión dice «Sin problemas.», con la voz definitiva cargada.
- Cada cifra está en una fuente que puedes nombrar, y sale en pantalla. Si dos fuentes no coinciden, o un dato es de otro año, dilo.
- Ningún subtítulo tapa una cara ni una cifra (en vertical van hacia los 1.240 de alto).
- Nada de lo que se quiere enseñar queda cortado por el borde. La revisión avisa cuando una pieza con el centro en el cuadro se sale de él casi todo un plano (no mira lo que se repite cinco veces o más, como árboles o alfileres).
- En cada miniatura se entiende quién es el protagonista y nada lo tapa.
- En «Ver los cortes», el paso de un plano al otro se entiende y los textos no se quedan a medias.
- El primer cuadro ya tiene imagen (será la miniatura del video) y el último texto dura al menos 2 segundos.
- Un objeto que cambia de manos está siempre en un solo sitio (`suelta` de uno = `toma` del otro).
