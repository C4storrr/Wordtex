# Urbe 3D — guía para la IA

Videos sobre **ciudad, transporte, clima urbano y construcción**, con piezas hechas a la medida de **Bogotá**: TransMilenio, SITP, metro elevado, cerros, barrios de ladrillo y obra civil por fases.
Es la Maqueta 3D con otra escala: aquí todo va en **metros y km/h**. Escribes un guion JSON y sale un MP4.

## Cómo trabajar

1. Escribe el guion, pégalo en el cuadro «Guion» de `urbe/` y corrige hasta que la revisión diga «Sin problemas.».
2. Mira **todas** las miniaturas: la revisión no ve un edificio que tapa la toma.
3. Añade la voz (los tiempos se reajustan) y vuelve a mirar. Después, «Descargar MP4».

## Lo esencial

- `x`, `y` son siempre el **centro** de la pieza, en metros. El **norte es −y**: los cerros van al fondo, con `y` negativa. Una persona mide 1,7 m.
- Lo que tiene `x + y` grande queda delante y tapa. Delante de la vía pon un `parque` o nada; las torres, detrás.
- `corredores` hace la vía entera (carriles, estaciones, buses, carros, árboles, gente). `manzanas` la rodea de ciudad. `entorno` rellena hasta el horizonte.
- Las obras se arman **por fases** con `avance`, pegadas a las palabras de la voz.
- **Toda cifra va en pantalla con su fuente** (`"estilo": "fuente"`). Hay datos ya verificados en [`FUENTES.md`](FUENTES.md); los demás, búscalos. No inventes medidas ni resistencias.
- Tiempos: segundos de la escena o `"@palabra"`, `"@palabra.fin"`, `"@palabra#2"`, con `+` o `-`.

```json
{
  "titulo": "Un carril para mucha gente", "formato": "9:16",
  "mundos": { "caracas": {
    "corredores": [{ "id": "c", "eje": "x", "de": -110, "a": 110, "perfil": "troncal",
      "estaciones": [{ "en": 0, "letrero": "Calle 72", "vagones": 2 }] }],
    "manzanas": [{ "x": 0, "y": -48, "w": 170, "d": 40, "tipo": "ladrillo" }, { "x": 0, "y": 45, "w": 170, "d": 34, "tipo": "parque" }],
    "entorno": true } },
  "escenas": [
    { "nombre": "Dato", "mundo": "caracas", "dice": "En el tramo más cargado de TransMilenio pasan cuarenta y tres mil personas por hora.",
      "camara": { "plano": "cuadra", "giro": 28, "altura": 30, "a": { "ancho": 64 } },
      "textos": [{ "estilo": "numero", "a": 43000, "texto": "por hora y sentido", "desde": "@TransMilenio" },
                 { "estilo": "fuente", "texto": "Universidad Javeriana, tramo crítico" }] },
    { "nombre": "Sección", "mundo": "caracas", "dice": "Dos carriles son solo para el bus.",
      "camara": { "vista": "cenital", "giro": 90, "ancho": 60, "centro": [-60, 0] },
      "seccion": { "corredor": "c", "en": -60, "solo": ["bus"], "desde": "@carriles" } }
  ]
}
```

## Corredores

| Clave | Qué hace |
|---|---|
| `id`, `eje`, `en`, `de`, `a` | Nombre, `"x"` o `"y"`, posición del centro y extremos |
| `perfil` | `troncal`, `troncal simple`, `avenida`, `solo carros`, `corredor verde`, `calle`, `barrio`, `calle completa`, `peatonal`, o uno propio: `[["anden", 4], ["ciclorruta", 2.5], ["mixto", 6.5], ["bus", 7], ["separador", 3], …]` |
| `estaciones` | `[{ "en": 0, "letrero", "vagones": 2, "vagon": 36, "puente": true, "espera": 6, "rampa", "sinTecho": true, "gente": 14 }]`. `sinTecho` deja ver la plataforma y a la gente |
| `buses` | `{ "n", "cada", "vel", "piezas", "expresos", "espera", "fila": true }` o `false`. Paran solos en las estaciones; `fila` los pega como cuando el sistema se llena |
| `vehiculos` | `{ "n", "vel", "piezas": ["carro", "taxi"] }` o `false`; `"atasco": true` tranca la vía |
| `peatones`, `bicis`, `arboles`, `luces` | Número, densidad 0–1 o `false` |
| `sentido`, `cruces`, `flujo`, `colorCiclo`, `z` | Un solo sentido (1 o −1), pasos peatonales, etc. |

Franjas: `anden`, `ciclorruta`, `verde`, `mixto`, `bus`, `separador`, `bordillo`, `estacion`, `parqueo`, `agua`, `peatonal`.

Para otra ruta (un tren, un bus por el viaducto): un actor con `"ruta": [[x, y, z], …]`, o `mundo.flota`: `[{ "eje", "en", "de", "a", "z", "vel", "n", "sentido", "paradas": [{ "en", "espera" }], "piezas" }]`.

## Manzanas y entorno

- `manzanas`: `x, y, w, d, tipo` (`barrio`, `ladrillo`, `conjunto`, `centro`, `oficinas`, `parque`, `plaza`, `industria`, `lote`), `pisos`, `densidad`, `semilla`, `color`. En `barrio` las casas salen mezcladas, con esquineras en las puntas y postes con cables; `estilo` (uno o una lista) limita las casas a esos estilos y `cables: false` quita los postes.
- `entorno`: `true`, un tipo (`mixto`, `barrio`, `centro`, `conjuntos`) o `{ "tipo", "radio", "semilla", "altos" }`. Del lado de la cámara solo pone casas bajas; `"altos": true` lo quita.
- `suelo`: `cemento` (por defecto), `pasto`, `tierra`, `papel` (fondo liso para explicar una pieza)…

## Piezas de ciudad

- **Vehículos**: `articulado` (18 m), `biarticulado` (27 m), `bus sitp`, `alimentador`, `metro` (134 m), `metro corto`, `carro`, `campero`, `taxi`, `moto`, `bici`, `volqueta`, `mezcladora`, `excavadora` (`brazo`), `compactador`, `piloteadora`.
- **Gente**: `peaton`, `obrero` (casco y chaleco).
- **Calle**: `estacion brt`, `totem`, `puente peatonal`, `luminaria`, `semaforo bogota`, `paradero`, `valla obra`, `urapan`, `sendero`.
- **Casas de barrio** (`casa barrio`): ladrillo o pañete, voladizo desde el segundo piso, costados en bloque y terraza. `estilo`:
  - `calados`: ladrillo rojo, franjas verdes o blancas, rejas blancas y calados en la terraza. `angosta`: ladrillo oscuro con marcos crema y portón verde.
  - `balcon`: crema, balcón a media fachada, pilastras a rayas y último piso retirado (4 pisos). `zocalo`: crema con franjas terracota, zócalo rojo y rejas de sol.
  - `pintada`: pañete de color con portón dorado. `sin terminar`: bloque a la vista y columnas esperando otro piso.
  - Para ajustar: `pisos`, `w`, `d`, `color`, `acento` (franjas), `esquina` (`"x"` o `"-x"`: segunda fachada), `voladizo` (m), `terraza` (`calado`, `cerrada`, `plana`, `esperas`), `calado` (`marcos`, `rombo`, `onda`), `porton` (`blanco`, `verde`, `negro`, `dorado`, `rombo`, `cortina`, `gris`, `cafe`), `reja` (`barras`, `rombos`, `flor`, `sol`, `corrediza`), `escalera: true` (entrada cubierta), `letrero` (`""` = sin local), `tanque: false`.
  - Ejemplo: `{ "pieza": "casa barrio", "w": 9, "d": 10, "pisos": 2, "estilo": "calados", "acento": "#3f9a6b", "terraza": "cerrada", "porton": "blanco" }`. Las fachadas se aprecian con `altura` de 9 a 16; desde más arriba solo se ven terrazas.
- **Calle de barrio**: `poste luz` (`vano` = metros hasta el siguiente poste, tiende los cables; `casas` 1 o −1 = lado de las acometidas; `transformador: true`), `sardinel pintado` (`w`, `color`).
- **Edificios**: `edificio ladrillo`, `torre ladrillo`, `torre conjunto`, `oficinas`, `torre vidrio`, `torre colpatria`, `torre bacata`.
- **Paisaje**: `cerros` (`w`, `alto`, `monserrate`, `cumbre`, `iglesia`).
- **`mapa bogota`** (esquemático, no a escala; va en las `piezas` del mundo, no en `actores`): `solo` (lista de troncales), `metro`, `cerros`. Señala puntos con `"en": "mapa:portal norte"` y dibuja un trazo con `"ruta": "mapa:caracas"` (`caracas`, `tunal`, `norte`, `suba`, `calle 80`, `nqs`, `americas`, `calle 26`, `carrera 10`, `avenida 68`, `metro`).

Las piezas de la maqueta (`arbol`, `flecha`, `tarjeta`…) también sirven, con sus tamaños en metros.

## Construcción por fases

```json
{ "id": "casa", "pieza": "obra", "sistema": "confinada", "pisos": 2,
  "avance": [[0, "cimientos"], ["@muro", "murosN"], ["@columna", "todo"]] }
```

`avance` es una lista `[tiempo, fase]`: en ese momento la obra **ya llegó** a esa fase, y entre dos marcas se construye de forma pareja. Valen el nombre, un número, `"nada"` y `"todo"`.
`fase` la deja quieta en un punto; `oculta` quita fases; `resalta` ilumina las que nombras. Donde dice N va el piso o el tramo (`muros1`, `losa2`).

| Pieza | Claves | Fases |
|---|---|---|
| `obra` | `sistema`: `porticos`, `confinada`, `industrializado`, `acero`, `guadua`, `tapia`, `prefabricado`; `pisos`, `w`, `d`, `luz`, `hp`, `cimiento: "losa"`, `esperas: true` | `cimientos`, `aisladores`, `columnasN`, `vigasN`, `losaN`, `murosN`, `aceroN`, `formaletaN`, `riostrasN`, `fachadaN`, `cubierta` |
| `puente` | `tipo`: `vigas`, `atirantado`, `voladizos`, `arco`; `vanos`, `torre`, `canto` | `cimientos`, `pilas`, `capiteles`, `vigasN`, `tableroN`, `torre`, `tirantesN`, `dovelasN`, `arcoN`, `pendolones`, `asfalto` |
| `viaducto metro` | `w`, `luz` | `pilas`, `capiteles`, `vanoN`, `vias` |
| `estratos` | `capas`: `[["arcilla blanda", 30, "#6b7a62"], …]` (nombre, espesor, color) de arriba abajo | el nombre de cada capa |
| `pilotes` | `n`, `sup`, `alto`, `radio` | `pilotesN`, `dado` |
| `pavimento` | `tipo`: `flexible`, `rigido`, `articulado`; `capas`, `escalon` | una por capa |
| `techo verde` | | `impermeabilizante`, `drenaje`, `sustrato`, `plantas` |

Sin fases: `detalle columna` (`separacion` de estribos, `descubre`), `muro contencion` (`tipo`: `voladizo`, `gravedad`, `tierra armada`, `anclado`, `gaviones`), `tunel`, `tuneladora`, `viga lanzadora`, `estacion metro`, `grua torre` (`gira`, `pluma`, `carro`, `cuelga`), `andamio`.

**Ensayos** (son esquemas exagerados para que se vean; dilo si das un número):

- Sismo en una `obra`: `"sismo": { "desde": 0.4, "hasta": "@quieto", "fuerza": 1, "periodo": 0.8, "base": "aislada" }`. Con base aislada, los aisladores se deforman y el edificio casi no.
- `viga ensayo`: `"peso": { "desde": "@carga", "dur": 1.2, "texto": "CARGA" }`, `flecha`, `refuerzo`, `esfuerzos` (rojo tracción, azul compresión), `grietas`.

## Isla de calor

- En la escena: `"calor": { "desde": "@asfalto", "leyenda": true }` tiñe todo por temperatura **según el material** (asfalto y techos calientes, árboles y agua frescos). Es un esquema, no una medición.
- `perfil termico`: la curva sobre la ciudad. `puntos` `[[posición, temperatura], …]`, `z0`, `alto`, `postes`; se dibuja con `avance`.
- `superficie` con `material` (`asfalto`, `concreto`, `pasto`, `teja`, `blanco`, `metal`, `tierra`) compara muestras lado a lado.

## Cámara y textos

- `plano` en metros: `region` 700, `ciudad` 340, `sector` 200, `barrio` 130, `cuadra` 78, `calle` 44, `esquina` 28, `vehiculo` 18, `persona` 7, `detalle` 3,5; o `ancho`. **En vertical se ve entre el 56 y el 80 % del `ancho`.**
- `centro`, `sigue`, `giro`, `altura`, `vista`, y `"a": { … }` para mover hasta otro encuadre. `camara` como lista son varias tomas en la misma escena.
- Cortes (`corte`): `seco`, `barrido`, `acerca`, `aleja`, `desenfoque`, `iris`, `papel`. Pantalla partida: `divide`.
- `seccion`: `{ "corredor", "en", "desde", "hasta", "cada", "solo", "nombres" }` acota las franjas de la vía con sus medidas. Va bien en `vista` `cenital`.
- Texto `cota`: `de` y `a` (puntos `[x, y, z]`); escribe los metros solo, o los que pongas en `texto`. `lado` la separa.
- Texto `marca`: letrero sobre un punto (`en`: id, `[x, y, z]` o `mapa:…`). `etiqueta`: lo mismo con línea.
- Texto `numero`: cuenta hasta `a`; `texto` es el rótulo, `prefijo`, `sufijo`, `decimales`. Con `"brt": { "buses": 60, "pasajeros": 160, "ocupacion": 0.9 }` calcula los pasajeros por hora.
- `fuente`: de dónde sale el dato. En vertical, los textos entre 280 y 1250 de alto.

Lo demás (curvas, `entra`, `clima`, `grafico`, `trazos`, `hora`, música) es igual que en la maqueta: `maqueta/GUIA-IA.md`.

## Voz

`"ritmo": 60` en el guion deja el movimiento fluido y el MP4 a 60 cuadros por segundo (tarda unas cinco veces más); sin él son 12 posturas por segundo, con aspecto de hecho a mano.

`dice` en cada escena. `"voz": { "proveedor": "edge", "narrador": "en-US-AndrewMultilingualNeural" }` (o `en-US-EmmaMultilingualNeural`, de mujer) y la voz se genera con la herramienta del skill; los tiempos con `@palabra` se ajustan solos. Escribe las cifras con palabras en `dice` y con números en pantalla.

## Recetas

- **BRT contra carros**: `divide` con un corredor `solo carros` en `atasco` y otro `troncal simple`; después el dato de cada uno con fuente.
- **Cómo funciona una estación**: `sinTecho` para la plataforma, `marca` en cada vagón, `trazos` por el carril de paso.
- **Antes y después de una calle**: dos mundos con la misma cámara y las mismas manzanas, `avenida` y `corredor verde`.
- **Isla de calor**: perfil térmico → barrio con `calor` → materiales → árboles y techo verde.
- **Sistema constructivo**: la obra completa al principio (gancho), y luego una escena por fase sobre `suelo` `tierra` con `valla obra` y `obrero` para dar escala. Cierra comparando dos sistemas.
- **Suelo y cimentación**: `estratos` + `pilotes` sobre `papel`, con una `marca` por capa.
- **Puentes, túneles, vías**: la pieza sola sobre `papel`, por fases; después, en su lugar.

## Errores que ya pasaron

- **La toma sale tapada por casas**: la manzana de delante es de edificios. Pon `parque`, sube `altura` o córrela.
- **La plataforma no se ve**: la tapa el techo. Usa `sinTecho` y `altura` de 35 a 45.
- **Obra a medio hacer al acabar la escena**: la última marca de `avance` llega después del corte; termina en `"todo"` antes de la última palabra.
- **El metro sale del cuadro**: mide 134 m. Para verlo entero, `ancho` de 280 en vertical; para verlo pasar, que ya esté entrando en el segundo 0.
- **Vacío alrededor de una obra**: con `entorno` se deja libre el sitio de cada pieza; el resto lo llenan las `manzanas`.
- **Letras que se montan** en `seccion`: usa `solo` con dos o tres franjas.
- **Un número que no se alcanza a leer**: hazlo salir una o dos palabras antes de decirlo.

## Antes de entregar

Miniaturas vistas, cada cifra con fuente y fecha, sin obras a medias, y ninguna pieza dando por exacto lo que es esquema.
