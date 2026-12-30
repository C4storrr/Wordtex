# Retro 3D: guía para la IA

Escribes un **guion JSON** (sin HTML ni código) y el motor lo convierte en un video 3D que parece un juego de consola de 1996: pocos
píxeles, vértices que tiemblan, texturas que se deforman, colores con tramado, niebla corta, cajas de diálogo, menús, marcadores y cortes
de batalla. Personajes, nombres y textos siempre **propios**: no copies marcas, logotipos, pantallas de inicio ni personajes de otros.

## Cómo trabajar

1. Escribe el guion y pégalo en la página del motor (`retro3d/`). También puedes abrir el archivo con «Abrir guion (JSON)».
2. Corrige todo lo que diga **Revisión automática**.
3. **Mira la hoja de contacto**: la revisión no ve si un plano se entiende.
4. «Copiar texto para la voz» → grábalo o pásalo por una IA de voz → «Añadir voz». **Las escenas, las bocas, los diálogos y los subtítulos se ajustan solos a la voz.**
5. «Descargar MP4».

## Un guion completo

```json
{
  "titulo": "La llave del pozo", "formato": "9:16", "musica": "misterio",
  "reparto": {
    "mara": { "nombre": "Mara", "silueta": "curva", "pelo": "coleta", "colorPelo": "#b8402c", "ropa": "chaqueta", "color": "#3c6cb8" },
    "guardia": { "nombre": "Guardián", "raza": "esqueleto", "sombrero": "casco" }
  },
  "mundos": {
    "bosque": {
      "suelo": "pasto", "hora": "noche", "cielo": { "montanas": true },
      "piezas": [{ "pieza": "ruinas", "x": -3, "y": -7 }, { "pieza": "fogata", "x": 2, "y": -1 }],
      "zonas": [{ "tipo": "pinar", "x": -24, "y": -30, "w": 48, "d": 18 }]
    },
    "cripta": {
      "mapa": { "planta": ["#######", "#..C..#", "#a...a#", "#..B..#", "###.###", "  #A#  ", "  ###  "], "leyenda": { "a": { "pieza": "antorcha" } } }
    }
  },
  "escenas": [
    { "nombre": "Gancho", "mundo": "bosque", "dice": "Nadie baja al pozo después de las doce.",
      "actores": [{ "id": "mara", "ruta": [[-3, 2], [1, 0]], "tiene": "linterna", "accion": "linterna" }],
      "camara": [{ "centro": [0, -1, 1], "ancho": 9, "giro": 20, "movimiento": "acerca" }, { "desde": "@pozo", "sigue": "mara", "vista": "trescuartos", "plano": "medio" }],
      "textos": [{ "estilo": "lugar", "texto": "Bosque de Nim", "sub": "11:58 p. m.", "hasta": 2.5 }] },
    { "nombre": "Guardián", "mundo": "cripta", "corte": "pixel", "camara": "dialogo",
      "dice": [{ "quien": "guardia", "texto": "¿Quién anda ahí?" }, { "quien": "mara", "texto": "Solo vengo por la llave.", "cara": "susto" }],
      "actores": [{ "id": "mara", "en": "B", "y": 0.6, "mira": "guardia" }, { "id": "guardia", "en": "C", "mira": "mara", "tiene": "lanza" }] },
    { "nombre": "Cofre", "mundo": "cripta", "dice": "Y entonces, el cofre se abrió solo.", "cola": 1,
      "actores": [{ "id": "caja", "pieza": "cofre", "en": "C", "abre": "@abrió" }, { "id": "mara", "en": "B", "giro": -90, "accion": [[0, "quieto"], ["@abrió", "sorpresa"]] }],
      "camara": { "centro": "C", "ancho": 4, "giro": 24, "altura": 14, "movimiento": "acerca" },
      "efectos": [{ "tipo": "brillo", "en": "caja", "desde": "@abrió" }],
      "textos": [{ "estilo": "objeto", "texto": "Llave del pozo", "icono": "llave", "desde": "@solo" }] }
  ]
}
```

## Medidas

Todo va en **metros**. Una persona mide 1,75. `x` crece a la derecha, `y` **hacia el espectador** y `z` hacia arriba. `giro` va en grados:

- **Personas, animales y vehículos**: `0` mira a la derecha, `90` mira al espectador, `180` a la izquierda, `-90` de espaldas. Si se mueven, miran solos hacia donde van.
- **Casas, muebles y demás piezas**: con `0` el frente mira al espectador; con `90`, a la izquierda; con `-90`, a la derecha.

## El guion

| Clave | Valores |
|---|---|
| `formato` | `9:16` (TikTok), `16:9` (YouTube), `1:1` |
| `musica` | `aventura`, `pueblo`, `batalla`, `terror`, `carrera`, `misterio`, `triste`, `fiesta`, `espacio`, `menu`, `victoria`, `noche` (saxo lento de madrugada), o `{ "tema", "vol" }`. Una escena puede cambiarla, o callarla con `"nada"` |
| `consola` | El aspecto: nada para PS1, `"ps2"` para PS2 (más realista: texturas suaves, personajes redondeados, letra limpia). Ver **La consola** |
| `acabado` | Luz, sombras y color de película para ambientes nostálgicos: `nostalgia`, `tienda`, `calido`… Ver **Ambientes** |
| `reparto` | Personajes con nombre, para usarlos en varias escenas con su `id` |
| `mundos` · `escenas` | Los lugares · la historia |
| `subtitulado` | `karaoke` (marca la palabra que suena) o `cine`: amarillos, en dos renglones y sin marcar |
| `ritmo` | `30` cuadros por segundo, o `15` para que se vea como un juego lento |
| `subtitulos` · `srt` · `sonido` | Subtítulos sueltos `[{ "desde", "hasta", "texto" }]` · tiempos de una voz ya hecha · `false` para quitar todos los sonidos |

### La consola

**PS1 o PS2.** Sin nada, el aspecto tosco de 1996. `"consola": "ps2"` da el de la consola siguiente: 480 píxeles, nada tiembla, texturas suaves sin cuadritos, personajes con el doble de polígonos y la cara `realista`, letra limpia, 30 posturas por segundo y el acabado `ps2` (resplandor y sombras). Para dramas, misterio, deportes o escenas de juego de los años 2000. Se ajusta igual que la otra: `{ "modelo": "ps2", "resolucion": 540 }`; un `acabado` o una `letra` propios mandan sobre los del modo.

`"consola": { "resolucion": 270, "temblor": 1, "deforma": 0.6, "tramado": 1, "colores": 32, "tele": 0, "posturas": 15 }`

| Clave | Qué hace |
|---|---|
| `resolucion` | Píxeles del lado corto: `216` (muy tosco), `270`, `360`, `480` o `540` (casi limpio) |
| `temblor` | Vértices que saltan de píxel en píxel: 0 a 3 |
| `deforma` | Texturas torcidas sin corrección de perspectiva: 0 a 1 |
| `tramado` · `colores` | Puntitos entre colores: 0 a 2 · tonos por canal: 4 a 256 |
| `tele` | Líneas y bordes oscuros de un televisor de tubo: 0 a 1 |
| `posturas` | Posturas por segundo de los personajes: 6 a 30 |
| `filtro` · `detalle` · `liso` | Texturas suavizadas (1) o de píxeles (0) · polígonos de los personajes: 1 a 3 · la imagen se amplía suave (1) o con píxeles nítidos (0). El modo `ps2` los pone en 1, 2 y 1 |

## Mundos

Se construyen una vez y se usan en muchas escenas.

| Clave | Qué es |
|---|---|
| `suelo` `color` | `pasto`, `tierra`, `arena`, `nieve`, `asfalto`, `cemento`, `adoquin`, `baldosa`, `madera`, `piedra`, `roca`, `agua`, `lava`, `hielo`, `metal`, `panel`, `circuito`, `cuadros`, `alfombra`, `rejilla`, `azulejo` o `nada` (para cuartos y el espacio) |
| `hora` | `dia`, `amanecer`, `tarde`, `nublado`, `noche`, `madrugada` (casi negra: solo se ve lo que tiene luz), `neblina`, `terror`, `interior`, `penumbra`, `mazmorra`, `infierno`, `espacio`, `sueno`. La escena puede cambiarla, o pasar de una a otra: `{ "de": "dia", "a": "noche", "desde": 1, "dur": 3 }` |
| `piezas` | `[{ "pieza": "casa", "x": 0, "y": -6, "giro": 0, "escala": 1, "id": "casa1" }]` |
| `calles` | `{ "eje": "x", "en": 6, "ancho": 7, "acera": 2 }`: corre a lo largo de `x`, a la altura `y = 6`. Los cruces se hacen solos |
| `zonas` | Relleno automático que respeta calles y piezas: `bosque`, `pinar`, `parque`, `pradera`, `rocas`, `cementerio`, `casas`, `edificios`, `torres`. `{ "tipo", "x", "y", "w", "d", "densidad": 0.6 }`, con la esquina de arriba a la izquierda en `x`, `y` |
| `trafico` · `gente` | `{ "calle": 0, "n": 4, "vel": 10, "sentido": -1 }` · peatones de fondo (como un actor, sin diálogo) |
| `cielo` | `["#arriba", "#horizonte"]` o `{ "montanas": true, "ciudad": true, "nubes": 0.6, "estrellas": 1, "luna": true, "sol": true }` |
| `niebla` | `30` (metros hasta que todo se pierde), `false`, o `{ "color", "de", "a" }` |
| `luces` | `[{ "x", "y", "z", "color", "radio": 7, "fuerza": 1.3, "titila": 1 }]`. Con `titila: 2`, tubo dañado |
| `mojado` | Suelo mojado: cada luz deja una estela brillante hacia la cámara. De 0 a 2; también va en la escena |
| `mapa` | Pasillos y salas dibujados con letras. Ver abajo |

`"repite": { "n": 8, "paso": [12, 0], "colores": ["#c84c3c", "#3c78c8"] }` copia una pieza o un actor; con `"cada": 0.4` salen uno tras otro.

### Mapas: mazmorras, pasillos, oficinas

`"mapa": { "planta": ["#####", "#.A.#", "#####"], "celda": 3, "alto": 3.2, "pared": "piedra", "suelo": "adoquin", "techo": "piedra", "leyenda": { … } }`

`#` es pared, `.` suelo, el espacio no es nada, y **cualquier otra letra es suelo con una marca**: sirve en `"en": "A"`, en `"ruta": ["A", "B"]`, en `centro` y en `mira`. Con `leyenda`, la letra pone una pieza: `{ "a": { "pieza": "antorcha" } }`. `"techo": false` lo deja abierto. Texturas: las de los suelos y también `ladrillo`, `tapiz`, `chapa`, `oxido`, `tejas`, `oficinas`.

### Cuartos

`{ "pieza": "cuarto", "w": 6, "d": 5, "h": 2.9, "color": "#8fb0d8" }` con `"suelo": "nada"` en el mundo. Las paredes que estorban a la cámara desaparecen solas. Pon los muebles pegados a la pared del fondo (`y` negativa).

### Piezas

| | |
|---|---|
| Edificios | `casa` `cabana` `edificio` `torre` `tienda` `escaparate` `gasolinera` `castillo` `torreon` `muro` `bloque` `arco` `templo` `faro` `granero` `mansion` `ruinas` `puente` `iglesia` `fabrica` `estadio` `molino` `rascacielos` `estacion` `capitolio` `catedral` `santuario` `colpatria` `torresdelparque` `planetario` |
| Naturaleza | `arbol` `pino` `arbolseco` `palma` `roble` `arbusto` `hierba` `flores` `roca` `colina` `montana` `tronco` `tocon` `hongo` `cristal` `estanque` `cascada` `fogata` `calabaza` `cactus` `frailejon` `lapida` |
| Calle | `farola` `farol` `banco` `valla` `reja` `malla` `caja` `barril` `contenedor` `cono` `barrera` `letrero` `neon` `semaforo` `buzon` `cabina` `expendedora` `hidrante` `basura` `poste` `antena` |
| Casa | `cuarto` `puerta` `ventana` `mesa` `silla` `sofa` `cama` `estante` `armario` `comoda` `tele` `consola` `computador` `lampara` `foco` `cuadro` `afiche` `alfombra` `nevera` `estufa` `planta` `reloj` `escalera` `columna` `camilla` `inodoro` `ventilador` `pantalla` |
| Aventura | `antorcha` `cofre` `altar` `estatua` `trono` `ataud` `jaula` `palanca` `panel` `tanque` `tuberia` `generador` `guardado` `portal` `plataforma` `pinchos` `meta` `neumaticos` |
| Objetos | `moneda` `monedas` `estrella` `corazon` `gema` `bomba` `flecha` `esfera` `cubo` `cilindro` `piramide` `tarjeta` |
| Para la mano | `espada` `espadon` `daga` `hacha` `martillo` `maza` `baston` `lanza` `escudo` `pistola` `escopeta` `antorcha` `linterna` `llave` `pocion` `libro` `telefono` `control` `control_remoto` `microfono` `taza` `flor` `globo` `bandera` `maletin` `disco` `pan` |
| Luz | `bokeh` |
| Vehículos | `auto` `cabina_auto` `patrulla` `carreras` `camioneta` `furgoneta` `autobus` `camion` `moto` `tren` `barco` `lancha` `nave` `helicoptero` `aerostato` |

Casi todas aceptan `color`, `w`, `d`, `h`, `escala` y `textura`. Con `letrero` se escribe en `tienda`, `letrero`, `neon`, `afiche`, `meta`, `gasolinera` y `escaparate`. `"gira": 2` la hace dar vueltas y `"flota": 0.2`, flotar.

- `escaparate`: local de noche con la vitrina encendida. `acento` es el color de su luz, `luz` la fuerza (0 a 1), `texto` sus carteles separados por `|` (`"AREPAS|JUGOS"`), y acepta `letrero`, `toldo`, `zocalo` y `"puerta": true`.
- `bokeh`: luces desenfocadas de fondo, repartidas en la caja `w` × `d` × `h`. `n` cuántas, `radio` en metros, `colores` una lista, `largo` 3 para letreros borrosos, `luz` la fuerza. Ponlas a 10–30 m de la cámara.
- `cabina_auto`: un auto visto **por dentro**, con volante, espejo y taxímetro (`texto`). Quien lo `monta` sí se ve. Es para la cámara montada, abajo.

## Ambientes: noches, cuartos y bodegones

Para esos videos de nostalgia que parecen un juego de 1998 encontrado en un cajón: una tienda sola de madrugada, un cuarto con la tele prendida, un café que humea junto a la ventana. Se piden con **`acabado`**, en el guion o en una escena:

`"acabado": "nostalgia"` o `"acabado": { "base": "tienda", "vineta": 0.6, "grano": 0.3 }`

| `base` | Para qué |
|---|---|
| `nostalgia` | Noches violetas: cuartos, computadores, consolas |
| `tienda` | Azul profundo y vitrinas que brillan |
| `callejon` | Verdoso y apagado: rejas cerradas, basureros, botellas |
| `calido` | Naranja y suave, casi pintado: cocinas, fruterías, bodegones |
| `cinta` | Grabación de video: colores corridos y líneas |
| `pintado` | Pinceladas y sol fuerte: cocinas de día, recuerdos |
| `mirilla` · `monitor` | Lente redondo de puerta · pantalla curva con líneas |
| `pesadilla` · `gris` · `limpio` | Negros cerrados · blanco y negro · solo la luz nueva |
| `ps2` | El del modo PS2: resplandor suave y color limpio, de día o de noche |

Ajustes (0 a 1, salvo que se diga): `brillo` `contraste` `saturacion` (1 es normal) · `resplandor` · `aberracion` (bordes de color) · `vineta` · `grano` · `cinta` · `mirilla` · `tubo` · `oleo` · `suave` (quita el píxel duro) · `sombras` y `luces` (colores que tiñen lo oscuro y lo claro) · `desenfoque` (el fondo se borra; `enfoque`, a cuántos metros está lo nítido).

Con `acabado`, la luz se calcula por píxel, los focos hacen sombra y la consola pasa sola a 360 píxeles con menos temblor. Sin él, todo se ve como siempre.

**Tres reglas.** 1) Casi todo a oscuras y **una o dos luces** que cuenten algo: la tele, una lámpara, la luna por la persiana. 2) Horas hechas para esto: `noche_azul` `noche_morada` `crepusculo` `atardecer` `gris_frio` `noche_gris` (exterior) y `manana` `cuarto` `cuarto_azul` `cuarto_calido` `oscuro` (interior). 3) Cámara con `ojo` y `mira`, casi quieta, de 3 a 5 segundos, con `"lente": 2.6` a `3`. Si el plano se mueve con `a`, **repite `mira`**: `"a": { "ojo": […], "mira": […] }`.

**Focos.** En `luces` del mundo o de la escena:
`{ "tipo": "foco", "x": 2, "y": 1.5, "z": 2.5, "hacia": [-1.6, -2.2, 1.3], "angulo": 40, "color": "#8478f0", "fuerza": 2.4, "forma": "persiana" }`
`forma`: `redondo`, `persiana`, `ventana`, `reja`, `hojas` · `borde` (0 duro, 1 difuso) · `haz` (rayo visible) · `titila` · `radio` (hasta dónde llega) · `"sombra": false`. Hacen sombra los cinco más cercanos.

**Una cosa sobre otra.** `"sobre": "mesa"` apoya la pieza en la que tiene ese `id` (que va **antes** en la lista); `x` e `y` se miden desde su centro: `{ "pieza": "cafe", "sobre": "mesa", "x": -0.1, "y": 0.05 }`. Los objetos tienen su tamaño real: un bodegón se filma a menos de un metro.

**Letra.** `"letra": "maquina"` en el guion o en un texto le pone remates; `"limpia"` es una letra lisa, sin píxeles (la del modo PS2). Botones del mando dentro de un texto: `"PULSA {x} PARA JUGAR"` (`{x}` `{o}` `{a}` triángulo, `{b}` cuadrado).

**Persona realista.** `"estilo": "realista"` en el reparto: cara, manos y ropa con detalle, como en los juegos de PS1 y PS2, para planos cercanos. En el modo PS2 es la de todas las personas que no digan otro `estilo`. Peinados propios: `raya` (raya al lado), `atras` (peinado hacia atrás), `tupe` (copete alto y lados cortos), `flequillo` (partido al medio, cae a los lados de la frente) y `coronilla` (calvo arriba y pelo a los lados; con `"edad": "mayor"` y `"bigote": true` es un señor mayor), además de `corto`, `rapado` y `calvo`. Ropa: `chaqueta` (abierta, con solapas y bolsillos; `color2` es la camiseta de abajo), `cuero` (chaqueta de cuero con brillo y cremallera), `camisa` y `uniforme` (bolsillos con tapa y botones), `tactico` (traje acolchado con correas y cinturón), `chaleco` (sobre camisa: `color` la camisa, `color2` el chaleco y `"letras": "POLICIA"` en el pecho y la espalda); con `pantalon` azul salen vaqueros con costuras. Accesorios: `"cinta": "#262a30"` (cinta en la frente con dos puntas atrás), `"guantes": true` o un color, `"insignia": true`, un color o hasta tres colores (`["#2a52b8", "#f0f0f0", "#c83c32"]`, parche de bandera en la manga). Además acepta `"barba": "corta"`, `"edad": "mayor"`, `"ropa": "sin_camisa"` y `"collar": "#d8d4c8"`. Acciones para quien habla a cámara: `explica` y `yo`; `apunta` con `"tiene": "pistola"` sujeta el arma con las dos manos. No imites a una persona real ni a un personaje conocido, ni pongas marcas en la ropa.

**Personas, no furros.** Los personajes son personas. No hagas animales con cuerpo de persona salvo que lo pidan de forma explícita; un animal de verdad va como animal (ver **Actores**).

**Esqueleto detallado.** `"raza": "esqueleto", "estilo": "realista"`: cráneo con cuencas, costillas y mandíbula que se mueve al hablar.

**Muñeca.** `"estilo": "muneca"`: ojos enormes y cara de dibujo. `maquillaje`: `arlequin` o `gotico` · `"ropa": "arlequin"` · `"sombrero": "cono"` · `"collar": "gorguera"`. Va mejor con `pelo` `melena` o `largo`. Que sea un personaje tuyo, no uno conocido.

**Encuadres de cine.** Para que parezca una película y no un juego:

- **Pantalla ancha**: `"bandas": 2.39` (en el guion para todo el video, o en una escena) deja la imagen en proporción de cine con negro arriba y abajo; también `1.85`, `2` o `"2.39:1"`. Un número menor que 1 es la parte del alto que se tapa (`0.2`). En vertical, la cámara encuadra la franja que se ve y el subtítulo cae en la banda de abajo.
- **Lente en milímetros**: `"mm": 24` en la cámara, como en una cámara de cine: 14–18 gran angular (salas enormes, grúas), 24–35 normal ancho (pasillos, planos de situación), 50 como el ojo, 85–135 tele (primeros planos, fondo borroso y aplastado).
- **Ángulo**: `"angulo"`: `normal`, `picado`, `picado_alto`, `aereo`, `cenital` (desde arriba, para insertos), `contrapicado`, `nadir` (desde el suelo) u `holandes` (cámara ladeada, inquietud). `altura` e `inclina` mandan si también están.
- **Tamaños de plano**: además de los de siempre, `gran_general`, `general`, `conjunto`, `americano` (de rodillas arriba), `medio_corto`, `primer_plano`, `primerisimo` y `macro`.
- **Movimientos**: `empuje` (acercamiento lento de dolly), `retroceso`, `travelling` (de lado), `grua` (sube y se abre), `grua_baja`, `arco` (rodea un poco), `dolly_zoom` (el vértigo).
- **Foco**: `"foco"` es a qué distancia enfoca (metros) o a quién (`id` de un actor o `[x, y, z]`). En `a`, el foco pasa de uno a otro: `{ "foco": 2.5, "a": { "desde": 0.7, "hasta": 2, "foco": "sombra" } }` es el cambio de foco del cartel a la figura del fondo. Con `foco` el fondo se borra aunque el `acabado` no pida `desenfoque`.

Planos típicos, con `ojo` y `mira` para dejarlos quietos y medidos:

| Plano | Cómo |
|---|---|
| Situación de noche | `mm` 24–28, `ojo` lejos y a la altura de los ojos, `a` con el `ojo` 3 m más cerca (empuje lento) |
| Simetría de pasillo | `ojo` y `mira` en el eje del pasillo (misma `x`), `mm` 24, sin `mano` |
| Inserto cenital | `"angulo": "cenital"`, `ancho` 3–5, `"movimiento": { "tipo": "arco", "cuanto": 12 }` |
| Marco dentro del marco | La cámara en un cuarto oscuro y una abertura de una celda hacia una sala con luz; alguien cruza al fondo |
| Grúa sobre una sala | `mm` 18, `ojo` alto y lejos mirando al suelo, `a` más adelante y más bajo |
| Figura pequeña | `mm` 20–24, la persona de espaldas, centrada, delante de la luz |
| Primer plano de una mano | `ojo` casi paralelo a la pared, a un palmo, `mm` 30, `foco` a la distancia de la mano |

### Piezas de ambiente

| | |
|---|---|
| De cerca | `botella` `lata` `cajetilla` `radio` `bolsa` `pizza` `revista` (con `letrero` y `color`) · `vaso` `cafetera` (`llena`: 0 a 1) · `cafe` `olla` (`"humo": false` los enfría) · `cenicero` (`n` colillas) `cigarrillo` (`activa`) `vela` `donas` `platos` `tablero` `telefono_fijo` · `fruta` y `cajon_fruta` con `diseno`: `naranja` `manzana` `durazno` `limon` `tomate` `sandia` `mango` `granada` `granada_abierta` `calabacin` |
| Aparatos | `televisor` `monitor` (con `muestra`, abajo) `teclado` `raton` `torre_pc` `parlante` `reproductor` `videoconsola` `mando` |
| Cuarto | `escritorio` `cajonera` `mesa_madera` `sillon` `cama_colcha` `repisa` `cortinas` `ventilador_techo` `lampara_mesa` `lampara_techo` `tubo_luz` `persiana` · `poster` con `diseno`: `ovni` `banda` `sol` `luna` `gato` `ojo` `carro` `robot` `playa` `ciudad` · `ventana_noche` con `diseno`: `noche` `ciudad` `luna` `atardecer` `azul` `pisos` `lluvia`, y `"cortina": "encaje"` |
| Cocina | `cocina` `gabinete` `alacena` `calentador` `mesa_mantel` `florero` `taburete` · `ventana_sol` (entra el sol y dibuja la ventana en el piso) `cortina_viento` (se mueve sola) |
| Cuarto de los 2000 | `lampara_lava` `cesta_ropa` `ropa_suelta` `cubo_puzle` `reloj_digital` (`texto`) `celular_tapa` `estuche` `tapete` `maceta` `grabadora` (salta al ritmo) `carrusel_discos` (carátulas que pasan; va con el texto `flechas`) |
| Lavandería y pasillo | `lavadora` (`"activa": false` la apaga) `maquina_snacks` `ventanal` (`"agua": true` le pone gotas) `aviso` (`letrero` con barras entre renglones, `tinta`, `luz`, `"hacia": "derecha"`) `rejilla_aire` `puerta_vieja` (`numero`) `aviso_neon` |
| Azotea y estación | `aire_exterior` `ventilador_mesa` `caneca_fuego` `tendedero` `techo_zinc` `baranda` `antena_tv` `combi` `viaducto` `paradero` (`letrero` o `diseno`) `interior_bus` (bus por dentro, de noche: asientos que miran a +x en `x` = −3,9 + 0,85·n y `y` = ±0,75, tubos y luces que pasan por la ventana; `letrero`) · como actores con `ruta`: `vagon` (`"frente": "si"` en el primero) y `bus_noche` |
| Escenario | `bateria` `aplique` `silla_estudio` `pelotas` (malabares: actor en el mismo punto que quien use la acción `malabares`) `mascara` (`abierto`: cuánto abre la boca, `fuerza`: en qué segundo) |
| Calle | `minimercado` `torre_anuncio` `cortina_local` (local cerrado, con `letrero`) `poste_luz` `telefono_publico` `basurero` `bolsas_basura` `carrito` `jardinera` `toldo` `semaforo_colgante` `valla_publicitaria` `garaje` `bloque_pisos` `cables` · `figura_neon` con `diseno`: `taza` `copa` `flecha` `corazon` `palmera` `estrella` `luna` |
| Campo | `abeto` `arbol_frondoso` `pasto_alto` `caida_agua` · `prado` (pasto con margaritas para acostarse en él; `color` los pétalos, `acento` el centro, `n` matas) |
| Navidad y nieve | `muneco_nieve` (`color` la bufanda, `acento` el sombrero) `pala_nieve` `papa_noel` (inflable que brilla; `"activa": false` lo apaga) `reno_luz` (de alambre con luces; `"diseno": "come"` lo agacha) `guirnalda` (`w` largo, `alza` cuánto cuelga, `colores`, `titila`) `corona_navidad` (`z0` altura) `senal_rombo` (`letrero` en dos renglones, `"CRUCE\|DE RENOS"`; `diseno`: `reno` `nino` `pato` `ninguno`) · como actor con `ruta` alta: `trineo` (`n` renos) · `"nieve": true` en **cualquier** pieza le pone nieve encima · `casa` con `"navidad": true` lleva luces en el alero y corona en la puerta; con `"titila": true` las luces parpadean |
| Sala de los 70 | `tocadiscos` (el disco gira; `color2` el vinilo) `estante_discos` (cubos de discos y carátulas encima) `equipo_sonido` (agujas que bailan) · `tapete` con `"diseno": "estrella"` |
| Calle | `organillo` (de manivela sobre un palo, con tubos, fleco y pajarito; `color` la caja, `acento` el fleco, `color2` el pajarito; la manivela queda a su derecha: pon a quien toca a ese lado, con `"accion": "manivela"`) |
| Tienda de barrio | `mostrador` (dulces y caja registradora; se le puede poner algo `sobre`) `estante_tienda` (pared de paquetes con precios; `pisos`, `colores`) |
| De videojuego | `burbuja` (`"dentro": "lata"` mete cualquier pieza a girar en una esfera brillante) `marcador` (cono que flota; con `"diseno": "orbe"`, esfera de luz) |

Suelos y texturas con mugre: `losas` `concreto` `asfalto_roto` `tablas` `madera_vieja` `parquet_viejo` `moqueta` `damero` `zigzag` `azulejo_sucio` `granito` `alfombra_hotel`; y para paredes (`textura`), también `papel_rayas` `papel_flores` `panel_madera` `yeso` `ladrillo_viejo` `oxido_fino`. En la pieza `cuarto`, el piso se cambia con `"suelo": "damero"` y su color con `acento`.

### Pantallas

`televisor` y `monitor` aceptan `"muestra"`: `estatica` `barras` `azul` `escritorio` `tubos` `figura` `rebota` `terminal` `arranque` `juego` `carrera` `pelicula` `noticias` `musica` `dibujos` `vigilancia` `cajero` `apagada`. Con `texto` se cambia lo que dicen `rebota`, `arranque`, `noticias`, `escritorio`, `terminal` (renglones separados por `|`)… La pantalla ilumina el cuarto con su propio color; `luz` es la fuerza.

También puede verse **otra escena del guion** dentro de la tele:

`"pantallas": { "la_sala": { "mundo": "sala", "actores": […], "camara": {…}, "dur": 6 } }` y en la pieza `"muestra": "la_sala"`.


**Lenguaje de cine** (`lenguaje.js`, el mismo del motor Cine 3D): `"toma": "dos"` / `{ "tipo": "hombro", "de": "ana", "hacia": "luis" }` (también `establecimiento`, `contraplano`, `primer_plano`, `reaccion`, `perfil`, `subjetivo`, `nuca`), `"eje": ["ana", "luis"]` (regla de los 180°), `"camara": "cobertura"` (plano y contraplano frase a frase), `"en": 3` (corta en esa frase), `"mueve": "empuje"` (`travelling`, `grua`, `arco`…), `"paneo": 30`, `"tilt": 10`, `"estilo": "mano"`, cortes `encadenado` y `fundido_negro`. Detalles en `../cine/GUIA-IA.md`. `"consola": "cine"` da la imagen realista.
## Escenas

| Clave | Qué es |
|---|---|
| `mundo` `hora` `clima` | Dónde, a qué hora y con qué tiempo: `lluvia`, `nieve`, `hojas`, `ceniza`, `luciernagas`, `polvo`, `petalos`, `estrellas` |
| `dice` | Un texto (narrador, sale en subtítulos) o `[{ "quien": "mara", "texto": "¡Hola!", "cara": "feliz" }]` (sale en una caja de diálogo). Si quien habla no está en la escena, la caja muestra su retrato |
| `dur` · `cola` | Segundos, si no hay voz · segundos de más al final |
| `actores` `camara` `textos` `efectos` `hud` | Ver abajo |
| `corte` | Cómo **entra** esta escena: `fundido`, `disuelve` (se mezcla poco a poco con el final de la anterior), `blanco`, `pixel`, `espiral`, `batalla`, `persianas`, `iris`, `tiras` |
| `fundido` · `filtro` | `entra`, `sale` o `ambos` · `gris`, `sepia`, `rojo`, `azul`, `verde`, `frio`, `calido`, `negativo` |
| `dialogo` | Color de las cajas: `azul`, `negro`, `gris`, `verde`, `rojo`, `madera`, `morado` |
| `musica` `sonidos` | Desde aquí · `[{ "tipo": "susto", "en": "@puerta", "vol": 0.8 }]` |
| `quitar` | `id` de piezas del mundo que aquí no están |
| `divide` | Pantalla partida: `[{ "titulo": "1996", "mundo": "…", "camara": {…} }, {…}]` |

**Tiempos.** Donde va un segundo también sirve `"@palabra"` (cuando la voz la dice), `"@palabra#2"` (la segunda vez), `"@palabra.fin+0.3"`, `"#2"` (la segunda línea de `dice`) e `"id.fin"` (cuando ese actor termina de moverse). Úsalos: si cambia la voz, todo sigue en su sitio.

### Sonidos

`cursor` `acepta` `cancela` `error` `moneda` `objeto` `mision` `nivel` `guarda` `cura` `magia` `brillo` `arranque` `espada` `metal` `golpe` `disparo` `laser` `explosion` `rayo` `fuego` `salto` `paso` `puerta` `cofre` `llave` `cristal` `chapuzon` `motor` `acelera` `derrape` `bocina` `sirena` `telefono` `codec` `alarma` `estatica` `campana` `latido` `susto` `grunido` `ladrido` `viento` `lluvia` `grillos` `gota` `aplauso` `ciudad` (motor y calle de noche). Los pasos, golpes, menús, cortes y cofres suenan solos.

## Actores

Un actor es un `id` del `reparto`, o una `pieza`: `persona`, un animal (`perro` `gato` `lobo` `caballo` `cerdo` `gallina` `slime` `fantasma` `murcielago` `arana` `dragon` `dron` `rata` `ciervo`) o cualquier pieza del catálogo. A los de cuatro patas, `"pelaje": "atigrado"` o `"manchas"` (con `color` y `color2`, la barriga); el `gato` tiene ojos de color (`ojos`) con pupila vertical.

| Clave | Qué es |
|---|---|
| `x` `y` `z` · `en` | Dónde está · marca del mapa |
| `ruta` `vel` `corre` `desde` | `[[0, 1], [4, 1]]` · metros por segundo · a la carrera · cuándo sale. Caminar es 1,5 y correr 4,4 |
| `accion` · `cara` | Una, o varias con su tiempo: `[[0, "quieto"], ["@puerta", "sorpresa"]]` |
| `mira` | Un `id`, `"camara"` o `[x, y]` |
| `tiene` · `tieneI` | Objeto en la mano derecha · izquierda. Con `toma` y `suelta`, cuándo lo coge y lo deja |
| `aparece` `hasta` `entra` `sale` | Cuándo está, y cómo llega (`cae`, `crece`, `luz`, `salta`) y se va (`encoge`, `luz`, `sube`) |
| `monta` | `id` del caballo o vehículo que lleva |
| `abre` | Cuándo se abre una `puerta` o un `cofre` |

**Acciones**: `quieto` `espera` `habla` `explica` `yo` `malabares` `redobla` (a la batería, con `baqueta` en las dos manos) `saluda` `senala` `senalaArriba` `cruza` `piensa` `celebra` `victoria` `triste` `llora` `miedo` `sorpresa` `enojo` `rie` `asiente` `niega` `busca` `encoge` `descansa` · `guardia` `ataca` `golpea` `patea` `bloquea` `recibe` `cae` `levanta` `apunta` `conjura` `lanza` `transforma` · `salta` `agacha` `arrodilla` `reza` `sienta` `sienta_apoya` (sentado, con la cabeza apoyada en la mano) `sientaSuelo` `tumbado` `duerme` `sube` `vuela` `nada` `flota` `tambalea` · `juega` `maneja` `teclea` `manivela` `abre` `recoge` `empuja` `muestra` `alza` `carga` `telefono` `mira_telefono` `linterna` · `baila` `baila_robot` `baila_giro` `baila_puños` `brazos_arriba` `pose_t`. Caminar y correr salen solos con `ruta`. Los animales saben menos: `salta`, `ataca`, `cae`, `duerme`, `come`, `celebra`.

**Caras**: `normal` `feliz` `triste` `enojo` `susto` `dolor` `dormido` `picaro`. La boca se mueve sola al hablar.

### Crear personajes

| | |
|---|---|
| `raza` | `humano` `zombi` `esqueleto` `robot` `duende` `demonio` `maniqui` |
| `ropa` `color` `color2` `pantalon` `botas` | `camiseta` `sudadera` `chaqueta` `traje` `camisa` `rayas` `vestido` `tunica` `armadura` `bata` `tactico` `overol` `abrigo` `uniforme` `ruana` `sin_camisa` `cuero` `chaleco` |
| `pelo` `colorPelo` | `corto` `largo` `coleta` `mono` `puas` `afro` `cresta` `melena` `trenzas` `rapado` `calvo` · con `realista` también `raya` `atras` `tupe` `flequillo` `coronilla` |
| `sombrero` `colorSombrero` | `gorra` `casco` `sombrero` `capucha` `corona` `gorro` `cuernos` `boina` `mago` `audifonos` `obrero` `cono` `yelmo` (yelmo cerrado de caballero; con `"ropa": "armadura"` el metal brilla) |
| Cuerpo | `silueta`: `recta` o `curva` · `complexion`: `delgada`, `fuerte`, `gorda` · `edad`: `nino` · `talla`: 1.1 · `estilo`: `cabezon` (cabeza grande y cuerpo corto) o `realista` (ver **Ambientes**) |
| Detalles | `piel` `ojos` `labios` (colores) · `barba` `bigote` `gafas` `cicatriz` `parche` `pestanas` `mochila` `malo` (`true`) · `capa` `bufanda` (color) · `numero` · con `realista`: `cinta` `guantes` `insignia` `letras` |

## Cámara

Un objeto, o **una lista para cortar dentro de la escena**: `[{ "sigue": "mara", "plano": "entero" }, { "desde": "@llave", "plano": "cerca" }]`. Con `"dialogo"` alterna sola entre quienes hablan.

| Clave | Qué es |
|---|---|
| `sigue` · `centro` | Uno o varios `id` · `[x, y, z]`, un `id` o una marca |
| `plano` | `panorama` 70 m, `ciudad` 40, `barrio` 24, `calle` 14, `sala` 8,5, `entero` 5, `medio` 2,9, `cerca` 1,9, `detalle` 1 (y los de cine: ver **Encuadres de cine**); o `ancho` en metros (el lado largo de la imagen) |
| `giro` `altura` | De dónde mira: giro 0 de frente, 90 desde la derecha · 0 a ras, 88 desde arriba, negativa desde abajo |
| `vista` | Fijas: `frontal` `esquina` `lateral` `aerea` `cenital` `peaton` `contrapicado` `isometrica` `tactica` `plataformas`. Pegadas a quien sigues: `frente` `trescuartos` `perfil` `tercera` `hombro` `carrera` `heroe` `primera` |
| `movimiento` | `acerca` `aleja` `orbita` `vuelta` `sube` `baja` `desliza` `avanza` `vertigo`, los de cine `empuje` `retroceso` `travelling` `grua` `grua_baja` `arco` `dolly_zoom`, o `{ "tipo": "orbita", "cuanto": 40 }` |
| `a` | A dónde llega: `{ "ancho": 4, "giro": 60 }`, o una lista de paradas |
| `mm` · `angulo` · `foco` | Lente de cine en milímetros · `picado`, `cenital`, `contrapicado`, `holandes`… · a qué distancia o a quién enfoca (ver **Encuadres de cine**) |
| `ojo` `mira` | Cámara fija en un punto que mira a alguien, como las de seguridad |
| `monta` | `id` de un vehículo: la cámara va subida en él, y `ojo` y `centro` se miden **desde el vehículo** (`x` hacia delante, `y` a su derecha, `z` arriba). El encuadre se abre o se cierra con `lente` |
| `mano` `golpe` `lente` `inclina` `corte` | Temblor de mano (0 a 3) · sacudidas `[0.5, "@cae"]` · perspectiva (0 plana, 1.8 normal, 3 exagerada) · grados · transición de ese plano |

### Dentro de un auto

```json
"actores": [{ "id": "taxi", "pieza": "cabina_auto", "ruta": [[0, 0], [40, 0]], "vel": 6 }, { "id": "chofer", "monta": "taxi", "accion": "maneja" }],
"camara": { "monta": "taxi", "ojo": [0.2, 0.62, 1.2], "centro": [0.16, -0.38, 1.14], "mano": 0.4 }
```

| Plano | `ojo` | `centro` |
|---|---|---|
| Perfil de quien maneja | `[0.2, 0.62, 1.2]` | `[0.16, -0.38, 1.14]` |
| De frente, tras el volante | `[1.25, -0.1, 1.2]` | `[-0.1, -0.26, 1.14]` |
| Desde el asiento de atrás | `[-1.12, -0.28, 1.27]` | `[0.7, -0.2, 1.17]` |
| Por la ventanilla, a la acera | `[-0.76, 0, 1.27]` | `[-0.7, 6, 1.42]`, `lente` 2.1 |
| El asfalto delante del auto | `[2.6, 0, 1.15]` | `[6.4, 0, 0]` |

Con `"hora": "madrugada"`, pon `bokeh` detrás de las ventanas y alguna de las `luces` junto a la ruta, para que la cara se encienda al pasar.

## Textos, marcadores y efectos

`"textos": [{ "estilo": "titulo", "texto": "LA LLAVE", "sub": "capítulo uno", "desde": 0, "hasta": 3 }]`

| `estilo` | Para qué |
|---|---|
| `titulo` `grito` `fin` | Logotipo del juego · «¡YA!», «¡GANASTE!» · pantalla de derrota |
| `pulsa` `lugar` `cartel` `fuente` | «PULSA INICIO» que parpadea · nombre de la zona · texto corriente · de dónde sale un dato |
| `mision` `objeto` | Aviso de misión · objeto conseguido, con `icono`: `corazon`, `moneda`, `estrella`, `llave`, `gema`, `reloj`, `calavera` |
| `menu` | `"opciones": ["Sí", "No"], "elige": 0, "cuando": "@sí"` |
| `numero` | `"de": 0, "a": 28, "sufijo": " años"`; también `prefijo` y `decimales` |
| `boton` | Botón gigante que late: `"texto": "{x}", "sub": "PULSA A TIEMPO", "cuando": 2` (el segundo en que lo pulsan) |
| `ritmo` | Juego musical: `"notas": [[0.8, "b"], [1.3, "a"]]` (segundo y botón); `texto` sale al acertar |
| `panel` | Ficha con borde de luz: `opciones` como `"GUION - ANA"` y `"resalta": [[0, 0], [1.5, 1]]` (segundo y renglón) |
| `flechas` | Flechas a los lados, para elegir |
| `saltar` | «PULSA {x} PARA SALTAR» quieto abajo, como en las escenas de un juego |
| `redes` | Leyenda de video corto: letras de color (`color`) con borde blanco grueso, al centro; hasta tres renglones |
| `etiqueta` | Cartelito sobre alguien: `"en": "mara"` |
| `carga` `guardar` | Pantallas completas de carga y de partida guardada |

`pos`: `arriba`, `centro`, `abajo` o `[x, y]` en píxeles del video. `color`: un color, o `fuego` `hielo` `oro` `metal` `sangre` `bosque` `neon`. Si un menú, un panel, un cartel o la caja de diálogo tapa una cara, la revisión lo avisa: cambia `pos`, el plano o la altura de la cámara.

`"hud": { "nombre": "MARA", "vida": [[0, 100], ["@golpe", 40]], "energia": 60, "corazones": 3, "puntos": 1200, "cuenta": 8, "icono": "llave", "tiempo": 61, "vuelta": "2/3", "puesto": "1°", "jefe": { "nombre": "EL GUARDIÁN", "vida": 80 } }`. Pon solo lo que haga falta.

`"efectos": [{ "tipo": "explosion", "en": "auto", "desde": "@boom", "tam": 1.5, "color": "#60b0ff" }]`: `explosion` `humo` `polvo` `chispas` `magia` `curacion` `fuego` `brillo` `destello` `onda` `rayo` `corazones` `notas` `golpe` `estrellas` `confeti` `portal` `disparo` (con `"a": "id"` del blanco).

## Voz

Una frase corta por escena, escrita como se dice: «veintiocho años», no «28 años». Al añadir el audio, el motor busca las pausas y reparte las frases; no cambies el texto después de grabar. Un solo audio sirve para todos los personajes, en el orden del guion.

## Para que el video funcione

- **Primer segundo**: algo raro o una pregunta, no un título quieto. La pantalla de `guardar`, un menú o un plano en primera persona atrapan.
- **Cambia de plano cada 2 a 4 segundos.** Alterna abierto y cerrado, y casi siempre con un `movimiento` suave.
- **En vertical cabe poco a lo ancho**: un `ancho` de 5 muestra unos 2,8 metros de lado a lado. Junta a los personajes o ponlos uno delante del otro.
- **Deja el centro para los personajes**: los textos van arriba, y los subtítulos y los diálogos, en el tercio de abajo.
- **De noche, pon luces**: fogatas, antorchas, farolas, ventanas o `luces`. La niebla corta da misterio y esconde el fondo vacío.
- **Usa el lenguaje de los juegos para contar**: un menú para una decisión, la barra de vida para el cansancio, «objeto conseguido» para una idea, un jefe para un problema.
- **Datos**: di la fuente en la voz o con un texto `fuente`. No inventes cifras.
- Termina con una pregunta o volviendo al principio, para que se repita.
