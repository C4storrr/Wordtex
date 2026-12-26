# Cine 3D — guía para la IA

Motor realista que habla **lenguaje de cine**. Usa el núcleo de `retro3d` (mundos, piezas, personas, acciones, voz, sonido y MP4),
así que todo lo de [`../retro3d/GUIA-IA.md`](../retro3d/GUIA-IA.md) vale aquí. Este motor cambia tres cosas:

- **Imagen realista por defecto** (`"consola": "cine"`): 720 píxeles de alto o más, texturas filtradas, personas con más polígonos, sombras suaves, caída de luz física, oclusión ambiental, antialiasing y curva de tonos de cine (ACES).
- **Gramática de cine**: tomas con nombre, eje de acción y regla de los 180°, plano y contraplano automáticos, paneo y tilt de verdad, movimientos de cámara, estilos de cámara y cortes que caen en una frase.
- **Los diálogos van como subtítulos** (no como cajas de videojuego), y la página trae un **editor de código** para escribir las escenas a mano.

## Cómo trabajar

1. Escribe el guion (abajo, lo esencial). Mundos, piezas y acciones: `python3 scripts/animar.py guia retro3d Piezas` (o `Mapas`, `Cuartos`, `Acciones`…).
2. `python3 scripts/animar.py revisar cine guion.json` y **mira las hojas de contacto**: quién tapa a quién, si la toma enseña lo que la frase dice.
3. Voz: `voz.py guion.json carpeta` y luego `revisar` / `mp4` con `--voz carpeta/voz.wav` sobre `carpeta/guion-con-voz.json`. Deja `dice` como lista `[{ "quien", "texto" }]`: la cobertura necesita saber quién habla.

## Lo esencial

```json
{
  "titulo": "La carta", "formato": "16:9", "bandas": 2.39,
  "reparto": { "ana": { "estilo": "realista", "pelo": "coleta", "ropa": "chaqueta", "color": "#6b3a2e", "voz": { "id": "alba" } } },
  "mundos": { "salon": { "hora": "noche", "mapa": { "planta": ["#####", "#...#", "#####"], "celda": 1.2, "alto": 2.7 }, "luces": [] } },
  "escenas": [
    { "nombre": "Conversación", "mundo": "salon", "eje": ["ana", "luis"], "camara": "cobertura",
      "actores": [ { "id": "ana", "x": -0.6, "y": 0, "giro": 0 }, { "id": "luis", "x": 1.4, "y": 0, "giro": 180 } ],
      "dice": [ { "quien": "ana", "texto": "…" }, { "quien": "luis", "texto": "…" } ] }
  ]
}
```

- Coordenadas: **x a la derecha, y hacia el público, z arriba**. `giro` 0 mira a la derecha, 90 al público, 180 a la izquierda.
- Para TikTok: `"formato": "9:16"` y `"bandas": 2.39` deja una franja de cine en el centro con los subtítulos debajo. Sin `bandas`, imagen completa.
- Luz: es realista, así que **un cuarto sin luces queda a oscuras**. Pon 2 o 3 `luces` por cuarto (lámpara cálida, relleno suave, ventana fría). `"acabado": { "base": "cine", "exposicion": 1.1 }` aclara todo.

## Tomas con nombre

Dentro de `camara` (o de cada plano de una lista de cámaras): `"toma": "dos"` o `"toma": { "tipo": "hombro", "de": "ana", "hacia": "luis" }`.
La toma calcula `ojo`, `mira` y la lente a partir de dónde están los actores al empezar la escena (`x`, `y` o el primer punto de `ruta`).

| Tipo | Qué es | Lente |
|---|---|---|
| `establecimiento` | plano general alto que sitúa a los dos en el lugar | 24 mm |
| `dos` | plano de dos: los dos de cuerpo entero o medio, de lado | 35 mm |
| `hombro` | sobre el hombro de `de`, mirando a `hacia` | 45 mm |
| `contraplano` | la respuesta a la última toma `hombro`, desde el otro, sin cruzar el eje | 45 mm |
| `primer_plano` | la cara de `de` | 70 mm |
| `reaccion` | `de` escuchando, un poco más abierto | 55 mm |
| `perfil` | `de` de perfil | 50 mm |
| `subjetivo` (`pov`) | lo que ve `de`: la cámara en sus ojos mirando a `hacia` | 28 mm |
| `nuca` | detrás de la cabeza de `de`, mirando lo que tiene delante | 40 mm |

Opciones de la toma: `lado` (`"izquierda"` / `"derecha"` del eje), `distancia` (1 = normal; 1.5 más lejos). `mm` y `angulo` siguen valiendo encima.

## El eje y la regla de los 180°

`"eje": ["ana", "luis"]` en la escena traza la línea entre los dos. Todas las tomas de dos personas se quedan del mismo lado,
así el público no siente que los personajes cambian de sitio. El eje **sigue en las escenas siguientes** hasta otro `eje` o `"eje": false`.
Si no hay `eje`, lo fija la primera toma de dos personas. Una cámara con `ojo` puesto al otro lado da un aviso; si es a propósito, `"cruza": true`.

## Plano y contraplano automáticos

`"camara": "cobertura"`: abre con un plano de dos que se acerca y luego corta, frase a frase, a sobre el hombro de quien escucha
(cada cuarta frase, un primer plano de quien habla). Necesita dos personajes que hablen en `dice`, con posición.

## Cortar en una frase

En una lista de cámaras, `"en": 3` corta a ese plano justo antes de la tercera frase de `dice` de la escena (cuenta desde 1):

```json
"camara": [ { "toma": "dos" }, { "toma": { "tipo": "hombro", "de": "luis", "hacia": "ana" }, "en": 2 }, { "toma": "contraplano", "en": 3 } ]
```

## Movimientos, paneo y tilt

Con una `toma` o con `ojo` y `mira` puestos:

- `"mueve": "empuje"` (acercarse), `retroceso`, `travelling` (de lado, a la derecha de la pantalla; `cuanto` negativo a la izquierda), `grua` (sube), `grua_baja`, `sube`, `baja`, `arco` (rodea lo que mira). `{ "tipo": "travelling", "cuanto": 3 }` multiplica (travelling: ~0,9 m por unidad).
- `"paneo": 30`: la cámara gira sobre sí misma 30° hacia la derecha (negativo: izquierda). `"tilt": 15`: hacia arriba. Arranca y frena suave. Se puede juntar con `mueve`.
- `"estilo"`: `tripode` (quieta), `steadicam`, `dron`, `hombro`, `mano` (cámara en mano), `nervioso`.
- Si necesitas otra cosa, el final a mano con `"a": { "ojo": [...], "mira": [...] }` (no junto con `mueve`/`paneo`).

## Lentes, ángulos, planos y foco

Igual que en retro3d: `mm` (lente en milímetros), `angulo` (`picado`, `contrapicado`, `cenital`, `holandes`, `nadir`…), `plano`
(`gran_general` … `primer_plano`, `macro`), `foco` (metros o un actor) y el cambio de foco con `"a": { "desde": 1, "hasta": 2.2, "foco": "ana" }`.

## Montaje: cortes

`"corte"` en la escena que entra: `encadenado`, `fundido_negro`, `fundido_blanco`, `cortinilla`, `iris` (y los de retro3d). `"fundido": "entra"` / `"sale"` abre o cierra desde negro.

## La luz realista

- `"consola": "cine"` ya viene puesta. `{ "modelo": "cine", "resolucion": 1080 }` da más detalle (más lento); `"consola": "ps2"` vuelve al aspecto de consola.
- `"acabado"`: base `cine` (por defecto) y las de retro3d (`gris` para blanco y negro, `callejon`, `calido`…). Claves nuevas: `exposicion` (1 = normal) y `oclusion` (sombras en rincones y contactos; 0 la apaga).
- Las sombras de los focos y el sol son suaves; las lámparas iluminan con caída física: cerca brillan mucho y se apagan rápido. Mejor varias luces medianas que una enorme.

## Las personas

En `cine` las personas del reparto son de una sola pieza: un cuerpo esculpido que se dobla en el cuello, los hombros, los codos, las muñecas,
la cintura, la cadera, las rodillas y los tobillos; una cara con cuencas, nariz, labios, dientes, ojos con iris y párpados que parpadean,
y una mandíbula que se abre al hablar; pelo, barba y gorros con volumen; manos con dedos (abiertas o en puño). Las acciones son las de retro3d.

- Claves: `silueta` (`recta` / `curva`), `complexion` (`normal`, `delgada`, `fuerte`, `gorda`), `edad` (`nino` cambia la talla y la cara), `talla`, `piel`, `ojos`, `labios`, `pestanas`, `cicatriz`.
- `pelo`: `corto`, `raya`, `atras`, `tupe`, `flequillo`, `coronilla`, `largo`, `melena`, `coleta`, `mono`, `trenzas`, `afro`, `puas`, `cresta`, `rapado`, `calvo`; color con `colorPelo`.
- `barba`: `corta`, `larga`, `sombra` o un color; `bigote: true`; `gafas: true`.
- `ropa`: `camiseta`, `rayas`, `arlequin`, `camisa`, `uniforme`, `sudadera`, `chaqueta`, `cuero`, `traje`, `abrigo`, `bata`, `tunica`, `armadura`, `chaleco`, `tactico`, `overol`, `vestido`, `ruana`, `sin_camisa`. Colores: `color` (la prenda de fuera), `color2` (la de dentro, p. ej. la camisa bajo la chaqueta), `pantalon`, `botas`, `falda` (true o un color).
- `sombrero`: `gorra`, `sombrero`, `boina`, `casco`, `obrero`, `capucha`, `mago`, `corona`, `audifonos`; cualquier otro, un gorro de lana. Color con `colorSombrero`. También `bufanda`, `mochila`, `guantes`, `hombreras`, `cinta` (true o un color).
- `cara` en el actor: `normal`, `feliz`, `triste`, `enojo`, `susto`, `dolor`, `dormido`, `picaro` (mueven cejas, comisuras, párpados y mandíbula).
- `capa` (manto), `collar`, `insignia` y `maquillaje` todavía no salen en estas personas.
- Animales con cuerpo de persona (`raza`) y los estilos `cabezon` o `muneca` usan las figuras de retro3d.
- Cada persona tarda 1–3 s en armarse al abrir el guion (se arma una vez por combinación de claves). Doblar la piel cuesta unos 2 ms por persona y cuadro.

## El editor de código

En la página (`cine/`), el guion se escribe en un editor con colores y números de línea:

- **Autocompletado** según dónde esté el cursor: claves de la escena, la cámara, la toma, los actores, las piezas; y valores (tipos de toma, planos, ángulos, cortes, horas, acciones, ids del reparto). Ctrl+Espacio lo abre a mano.
- **Escenas** arriba: un clic lleva el cursor y la vista previa a esa escena; con «La vista sigue al cursor», moverse por el texto cambia la vista previa. Las escenas con avisos salen marcadas.
- **Errores**: la línea con el error de JSON se marca en rojo.
- **Insertar…**: fragmentos listos (escena nueva, cobertura, eje, sobre el hombro, contraplano, paneo, travelling, grúa, cambio de foco…).
- Atajos: Ctrl+S guarda, Ctrl+Enter aplica, Ctrl+D duplica la línea, Alt+↑/↓ mueve líneas, Tab/Mayús+Tab sangran, Mayús+Alt+F da formato. Ctrl+Z deshace.

## Voz

Como en retro3d: `"voz": { "proveedor": "pocket", "narrador": "alba" }` y `"voz": { "id": "giovanni" }` en cada persona del reparto.
Las escenas, los cortes con `en` y los subtítulos siguen el audio.

## Errores que ya pasaron

- Planta (`planta`) junto a un actor: en el plano sobre el hombro sale como una mancha verde delante de la cámara. Revisa qué hay detrás de cada actor.
- Un cuarto con una sola lámpara se ve negro en los planos cortos: añade un relleno suave (`fuerza` 0.4–0.5) cerca de la cámara.
- `primer_plano` con un actor muy pegado a la pared: la cámara entra en la pared. Separa al actor 1,5 m o usa `distancia`.
- `dice` como texto suelto en vez de lista: la cobertura no sabe quién habla.
- Personas: el color de la ropa salía con bordes dentados porque se decidía comparando distancias entre capas; ahora sale de las líneas de corte (cuello, escote, mangas) y el borde se mezcla con los vecinos. Si añades una prenda, define su corte con una función, no con otra capa encima.
- Personas: una falda o un faldón con la punta redonda se veía como una pera; ahora es un cono con el fondo cortado y la tela sigue a las dos piernas. Bajo la falda los muslos son más finos para que no asomen al andar.

## Antes de entregar

Mira todas las hojas: que la toma enseñe lo que dice la frase, que nadie tape la cara de quien habla, que la cámara no atraviese paredes y que el eje no salte sin querer.
