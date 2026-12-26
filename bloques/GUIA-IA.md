# Bloques 3D: guía para la IA

Escribes un **guion JSON** (sin HTML ni código) y el motor lo convierte en un video 3D con personajes de bloques, como los de los
videojuegos: barrios, canchas, un pueblo con plaza, cuartos, cámara en movimiento, luces, música, efectos y subtítulos palabra por palabra.
Personajes, ropa y textos siempre **propios**: no copies marcas, logotipos ni personajes de otros.

## Cómo trabajar

1. Escribe el guion y pégalo en la página del motor (`bloques/`). También puedes abrir el archivo con «Abrir guion (JSON)».
2. Corrige todo lo que diga **Revisión automática**.
3. **Mira la hoja de contacto**: la revisión no ve si un plano se entiende.
4. «Copiar texto para la voz» → grábalo o pásalo por una IA de voz → «Añadir voz». **Los cortes, las bocas y los subtítulos se ajustan solos a la voz.**
5. «Descargar MP4».

## Un guion completo

```json
{
  "titulo": "Nadie me pasa el balón", "formato": "vertical", "narrador": "leo", "musica": "fiesta",
  "reparto": {
    "leo": { "piel": "#c98a5e", "camisa": { "tipo": "sudadera", "color": "#7a4fd0", "texto": "a mi ritmo", "patron": "confeti" }, "pantalon": "#7a4fd0", "sombrero": { "tipo": "gorro", "emblema": "rayo" } },
    "ana": { "camisa": { "tipo": "camiseta", "color": "#d9483b", "numero": 9 }, "pelo": { "tipo": "cola", "color": "#2d1c16" } }
  },
  "escenas": [
    { "nombre": "Gancho", "mundo": "barrio", "luz": "noche", "dice": "En mi barrio todos juegan.", "camara": { "plano": "aereo", "mueve": "derecha" } },
    { "nombre": "Leo", "mundo": "patio", "luz": "noche", "actores": [{ "quien": "leo", "en": "centro", "cara": "guino" }], "dice": "Menos yo.", "camara": { "plano": "cerca", "mueve": "acerca" } },
    { "nombre": "Practica", "actores": [{ "quien": "leo", "en": "linea", "accion": "rebota", "cara": "decidido" }], "dura": 1, "camara": { "plano": "entero", "alto": "suelo" } },
    { "nombre": "El tiro", "mundo": { "tipo": "cancha", "letrero": "GRAN FINAL" }, "luz": "atardecer", "publico": { "cuantos": 30, "accion": "aplaude", "cara": "risa" },
      "marcador": [{ "v": [0, 0] }, { "desde": "@entró", "v": [0, 3] }],
      "actores": [{ "quien": "leo", "en": [5.2, 0.5], "accion": "lanza", "tiene": "balon" }, { "quien": "ana", "en": [3, -2], "cara": "sorpresa", "ve": "leo" }],
      "dice": "Hasta que un día… ¡entró!", "camara": { "plano": "entero", "a": "leo", "giro": 160, "alto": 8 } }
  ]
}
```

## El guion

| Clave | Valores |
|---|---|
| `formato` | `vertical` (TikTok), `horizontal` (YouTube), `cuadrado` |
| `narrador` | Quién cuenta la historia cuando `dice` es un texto suelto. Si sale en pantalla, mueve la boca |
| `musica` | `fiesta`, `juego`, `suave`, `misterio`, `heroica`, `triste`, `urbano` (para bailar, 96 pulsos por minuto), o `{ "tema": "fiesta", "vol": 0.7 }`. Una escena puede cambiarla desde ahí, o callarla con `false` |
| `subtitulos` | `palabra` (una a la vez), `grupo` (de dos o tres, para historias contadas con calma), `bloque` (dos renglones en mayúsculas, quietos mientras se dicen), `frase` (varias, la que suena resaltada) o `nada`; también `{ "modo", "y": 0.6, "tamano": 1, "color", "resalta", "mayusculas": true, "colores": { "canción": "#ff5a72" } }`. `colores` pinta las palabras que digas; `"claves": true` (o un color, o `{ "color", "cada": 7 }`) resalta sola la palabra más importante de cada frase, como en los videos de historias |
| `nombres` | `true` o `["ana", "leo"]`: el nombre de cada uno, pequeño, sobre su cabeza (el `nombre` del reparto). Una escena lo cambia con su propia clave `nombres` |
| `reparto` · `escenas` | Personajes · la historia |
| `bpm` | Ritmo de los bailes y de las luces (126 si no dices nada; 96 con `urbano`) |

## Escena

Una escena es **un plano**. Este estilo corta cada 1 a 2,5 segundos, así que un video de un minuto lleva entre 25 y 50 escenas.

| Clave | Qué es |
|---|---|
| `mundo` `luz` | Dónde y a qué hora. **Si no los pones, siguen los de la escena anterior** |
| `dice` | Un texto (lo dice el narrador) o `[{ "quien": "ana", "di": "¡Hola!" }]` |
| `dura` | Segundos como mínimo. Con voz, la escena dura lo que dura la frase |
| `actores` `objetos` `publico` | Quién y qué hay |
| `camara` | Un plano, o `planos`: `[{ "plano": "medio" }, { "desde": "@palabra", "plano": "cara" }]` para cortar dentro de la escena |
| `marcador` | `[0, 18]`, o cambios: `[{ "v": [0, 6] }, { "desde": 0.5, "v": [0, 18] }]` (solo en `cancha`) |
| `pantalla` | Lo que muestra la pantalla del mundo (`tarima`, `noticiero`, `graduacion`): un texto o `{ "modo", "texto", "texto2" }` (ver **Pantallas**). Sigue en las escenas siguientes hasta que cambies de mundo |
| `volumen` | Barras de la radio en `garaje`: de 0 a 1, o `[0.1, 1]` para que suba durante la escena |
| `subtitulo_y` | Altura del subtítulo solo en esa escena (0.1 arriba, 0.9 abajo), cuando tapa algo |
| `ventanas` | `apagadas`, `encendidas`, `gente` (siluetas) o `{ "modo": "gente", "desde": 0.3, "hasta": 1.5 }`: se van encendiendo |
| `trafico` | `false`, o cuántos carros (1 = normal) |
| `gente` | `true` llena de invitados las fiestas del mundo; `false` las vacía. Con `"luz": "fiesta"` salen solas |
| `textos` | `[{ "texto": "DÍA 1", "estilo": "titulo", "desde": 0, "dura": 1 }]`. Estilos: `titulo`, `cartel` (grande), `nota` (pequeño, para fuentes), `grito` (calcomanía que tiembla), `rotulo` (placa de color `fondo`; `"MES\n6"` pone el primer renglón pequeño: sirve de contador). Con `"sobre": "leo"` va encima de su cabeza y lo sigue. `sube`: «+$10» que sale de `sobre` y sube (verde, 1,3 s, suena caja). `boton`: botón rojo que un cursor pulsa a la mitad; `texto2` es lo que dice después y `"cursor": false` quita el cursor |
| `suena` | `["golpe", { "tipo": "campana", "desde": "@hora", "vol": 0.8 }]` |
| `efectos` | Lo que pasa en el aire o sobre alguien: premio, destello, humo, signos, confeti, lluvia… (ver **Efectos**) |
| `filtro` | Cambia toda la imagen: `recuerdo` (sepia), `blanco_y_negro`, `sueno`, `pesadilla`, `frio`, `calido`, `cinta` (video viejo). Solo vale en esa escena |
| `corte` | Cómo entra: `seco`, `fundido`, `negro`, `blanco`, `giro`. Casi siempre seco |
| `sale` | `negro` o `blanco`: la escena se apaga al terminar. Para el final |

**Tiempos.** `desde`, `llega`, `aparece`, `quita` y `abre` van en segundos desde que empieza la escena, o en una palabra de lo que se dice:
`"@balón"`, `"@balón#2"` (la segunda vez), `"@balón.fin"`, `"@balón-0.2"`. Con palabras, todo sigue a la voz aunque la cambies.

## Dónde poner las cosas

En metros: `[x, z]` o `[x, y, z]`. `x` crece a la derecha, `z` **hacia la cámara**, `y` hacia arriba. Una persona mide 1,8. También vale el nombre de un sitio.

| Mundo | Qué es | Sitios |
|---|---|---|
| `barrio` | Calle con casas. `"fiestas": true` pone tres fiestas | calle, acera, jardin, casa |
| `patio` | Patio con aro de baloncesto | centro, linea, aro, banca |
| `cancha` | Cancha grande, gradas y marcador. `letrero`, `color`, `color2` | centro, aro, aro2, mesa, marcador |
| `piscina` | Piscina con trampolín. `"vacia": true`, `"apagado": true` | trampolin, agua, borde, centro |
| `pizzas` `cumple` | Fiestas en el jardín, con mesa y globos | mesa, centro, frente · mesa, lampara, centro |
| `cuarto` | `estilo`: dormitorio, musica, karate, yoga, sala, cocina, oficina, juegos. `color`, `piso`, `tapete` | centro, lampara |
| `salon` `tienda` `escenario` | Interiores. `pizarra` (6 letras se leen enteras), `letrero`. En `salon`, los pupitres tapan a la gente: ponla en `z` −1.9 | tablero, centro · mostrador, centro · centro, micro |
| `parque` `ciudad` `playa` `bosque` | Exteriores | centro, banca · acera, calle · orilla, centro · centro |
| `obby` | Plataformas sobre lava (`"lava": false` la quita) | inicio, p1 … p9, meta |
| `plaza` | Pueblo: alcaldía con cúpula y reloj, fuente, puestos y calle de casas de colores. `hora` (3.5 = tres y media), `corre` (horas por segundo), `letrero`, `color`, `"puestos": false` | centro, fuente, calle, acera, puesto, reloj, ayuntamiento |
| `callejon` | Pasaje entre muros de ladrillo, ropa tendida y un árbol hueco al fondo (para esconderse: sitio `arbol`) | entrada, centro, fondo, arbol |
| `porche` | Fachada con puerta. `"abre": 0.8` la abre a ese segundo; `"abierta": true` ya abierta. `puerta` (color), `hora`, `"reloj": false` | camino, centro, puerta, reloj |
| `ventana` | Alguien asomado, visto desde fuera (`giro` 0) o desde su cuarto (`giro` 165) | ventana, cuarto, fuera |
| `desvan` | Buhardilla de madera con ventana redonda y cajas. `"noche": true` | centro, caja, ventana |
| `rio` | Río con muelle | orilla, muelle, agua |
| `hogar` | Sala con puerta doble, librero, sofá y un baño detrás de otra puerta. `"abre"` o `"abierta"` para la del baño. `color`, `color2`, `tapete` | centro, puerta, sofa, ventana, bano, dentro |
| `comedor` | Cocina con mesa para dos | silla1 (mira 90), silla2 (mira -90), mesa, centro, cocina |
| `consulta` | Consultorio con ecógrafo que se mueve. `letrero` | camilla (`"sentado": 0.7`), doctor, pantalla, centro |
| `hospital` | Fachada con cruz; `"abre": 0.2` corre las puertas de vidrio. `letrero`, `letrero2` | vestibulo, puerta, centro, prensa |
| `noticiero` | Estudio de noticias con mesa. `letrero` es el canal y `pantalla` lo que dice la mesa | mesa1, mesa2, centro, frente |
| `mercado` | Plaza empedrada con casas de entramado, puestos y montañas. `"arco": true` pone un arco de flores; `letrero` | centro, puesto, arco |
| `tarima` | Tarima redonda en la plaza, gradas y **pantalla gigante** | centro, pantalla, gradas, pueblo |
| `graduacion` | Escenario con telón, letrero y sillas | centro, diploma, podio |
| `cuarto_bebe` | Cuarto infantil con cuna, oso y cuadros de cohete y luna | centro, cuna, ventana |
| `garaje` | Patio de fiesta con radio, carro y regalos. `"carro": false`, `"radio": false` | centro, radio, carro, afuera |
| `estudio` | Fondo liso de un `color`, para explicar cosas | centro |
| `fachada` | Calle frente a un local con letrero, toldo y vitrina. `estilo`: escuela (ladrillo y bandera), panaderia, floreria, peluqueria, correo, comida, tienda, cafe. `letrero`, `color`, `color2`, `abre` o `abierta` | centro, acera, puerta, vitrina, calle (escuela: escalera, bandera) |

**Luz:** `dia`, `pastel` (cielo durazno de cuento), `tarde` (cielo lila), `atardecer`, `ocaso`, `noche`, `fiesta` (foco de colores al ritmo), `nublado`, `terror`, `interior`, `interior_noche`, `disco`.
A mano: `{ "tipo": "noche", "sol": [giro, alto], "astro": [giro, alto], "brillo": 1.2, "color": "#ff66cc" }`. `astro` es la luna que se ve; `sol`, de dónde viene la luz. De día hay nubes; `"nubes": false` las quita. Giro 0 = desde la cámara, 180 = desde el fondo. `"niebla": 0.4` (de 0 a 1) pone bruma de puerto: lo lejano se pierde.

## Actores

`{ "quien": "leo", "en": [0, 1], "mira": 0, "accion": "rebota", "cara": "picaro" }`

- `mira`: hacia dónde apunta el cuerpo. Grados (0 = a la cámara, 90 = a la derecha, 180 = de espaldas), `"camara"`, otro personaje, o un punto. `ve` gira **solo la cabeza**.
- `hasta`: se mueve hasta ahí; el motor elige caminar o correr según la distancia y el tiempo. `desde` y `llega` ajustan cuándo.
- `pasos`: lo que cambia durante el plano. `[{ "desde": "@entonces", "accion": "festeja", "cara": "risa" }, { "desde": 1.2, "hasta": [4, 1] }]`.
- `tiene`: un objeto en la mano (`"balon"` o `{ "tipo": "vaso", "color": "#…" }`); `mano`: derecha, izquierda, ambas. Se suelta con `false`.
- `sentado`: `true` (silla), `"suelo"` o la altura del asiento.
- `fiesta`: `true` o un color, para ponerle gorrito. `talla`: 0.7 = niño, 2 = gigante, hasta 8 (un monumento). `aparece`, `quita`.
- `sombrero`, `gafas`, `chupete`: en el actor o en un paso, se los pone o se los quita (`"fedora"`, `{ "tipo": "copa", "color": "#…" }`, `"anchas"` o `false`). Con `se_pone`, cambia las gafas a los 0,5 s; con `se_quita`, a los 0,3 s.
- `en_brazos`: `"mama"`. Ese personaje lo carga contra el pecho y lo lleva a donde vaya; no hace falta `en`. Sirve para bebés y niños. En un paso, `"en_brazos": false` lo baja a su `en`.
- **Bebé en la silla alta:** objeto `silla_bebe` en `[0, 0, -0.2]` y el bebé en `[0, 0, -0.22]` con `"sentado": 1.1`.

**Acciones:** quieto, camina, corre, baila, festeja, saluda, habla, explica, rie, senala, burla, aplaude, rebota, lanza, salta, clavado, flota, nada, flexiones, abdominales, karate, guitarra, piensa, asustado, triste, enojado, cruzado, levanta, ofrece, teclea, lee, llama, come, mira, pesas, patea, cae, duerme, zombi, vuela, trepa, conduce, selfi, agacha, abraza, acaricia, ven, encoge, de_la_mano, asoma, tapa_boca, husmea, carga, patalea, gatea, mece, reza, arrodilla, ruega, desmaya, discute, choca, graba (con `celular`), informa (con `micro_tv`), entrevista, canta, limpia (con `esponja`), perilla, teclado_dj, acomoda_gafas, se_pone, se_quita, cartel, cartel_arriba (con `cartel`), senala_arriba, puno, toca_barriga, escucha_barriga, brinda, sorbe (con `taza`), mueve_hombros.
**Bailes** (`"accion": "baila", "baile": …`): olas, alterna, bombeo, palmas, caderas, giro, robot, brinco, molino, lateral, onda, hombros, rodilla, perfil, agachado, senales, vuelta y `coreo`, que encadena los nuevos cada cuatro tiempos. Todos los que bailan lo mismo van sincronizados: pon `coreo` a dos o tres personajes para un baile en grupo.

- `rebota` pasa el balón de una mano a otra y suena solo. `lanza` lo suelta a los 0,42 s hacia el `aro` (o `"hacia": [x, y, z]`); tarda cerca de 1 s en llegar. `"falla": true` para que no entre.
- Para un abrazo, pon a los dos a 0,8 m, mirándose, con `abraza`. Para ir de la mano, a 1,1 m, con `de_la_mano` y el mismo `hasta`: las manos quedan juntas, no agarradas.
- `clavado` sale de `trampolin`: `espera` (0.45), `lejos` (2.4) y `baja` (0.8) lo ajustan.

**Caras:** normal, feliz, risa, sonrisa, picaro, guino, serio, triste, llanto, preocupado, enojo, furia, sorpresa, susto, asombro, aburrido, dormido, sospecha, orgullo, decidido, enamorado, mareado, burla, nervioso, confundido, apurado, emocionado (lágrimas de alegría), ilusion, incredulo (una ceja arriba), galan, sonrisota, esfuerzo, asco, berrinche, llora, canta. O a mano: `{ "ojos": "grandes", "cejas": "alza", "boca": "o", "mas": "gota" }` (`mas`: gota de sudor, o lagrimas).
Ojos: puntos, lado, felices, guino, cerrados, medio, grandes, corazones, equis, llanto, espiral, brillantes, ceja, apretados, galan, torcidos. Cejas: alza, enojo, triste, una, galan. Bocas: sonrisa, media, linea, triste, ondulada, abierta, carcajada, o, o_chica, grito, dientes, dientona, lengua, sonrisota, ladina, mueca.

## Reparto

Lo que no pongas se elige solo, siempre igual para el mismo nombre.

- `bebe`: `true` hace un bebé (pequeño, cabezón y con overol); lo demás se cambia igual.
- `barriga`: de 0 a 1.4, embarazo. `delantal`, `tirantes`, `chupete`: `true` o un color. `estetoscopio`: `true`.
- `camisa` con `"tejido": true` se ve de lana.
- `piel`, `zapatos`, `capa`, `mochila`, `bufanda`, `falda`: un color.
- `camisa` `{ "tipo", "color", "mangas", "patron", "color2", "texto", "texto2", "tinta", "numero", "figura", "cordones", "cuello", "corbata" }`. Tipos: camiseta, sudadera, camisa, overol, vestido, traje, chaleco, bata. Patrones: rayas, verticales, cuadros, lunares, confeti. Figuras: estrella, corazon, rayo, luna, punto.
- `pantalon`: un color, o `{ "color", "patron", "vertical": "texto por la pierna", "tinta" }`.
- `pelo` `{ "tipo", "color" }`: corto, hongo, rizado, mono, chongos, largo, cola, trenzas, puntas, afro, flequillo, abuela, mohicano, rapado, calvo.
- `sombrero` `{ "tipo", "color", "emblema" }`: gorro, gorra, fiesta, copa, corona, vaquero, casco, audifonos, lazo, chef, bruja, paja, grado, fedora, soldado, boina, animal (gorro tejido con `"animal"`: rana, gato, oso, conejo o pollito). `alto`: 2 hace una chistera gigante (`copa`). Emblemas: estrella, corazon, rayo, flecha.
- `banda`: un texto corto (`"ALCALDESA"`) o `{ "texto", "color", "color2", "tinta" }`, cruzada en el pecho y con medalla.
- `gafas`: cuadradas, redondas, sol, anchas. `cristal`: color de los vidrios. `rasgos`: `["rubor", "pecas", "barba", "pestanas", "bigote", "barbon"]`. `cabeza`: 1.3 = cabezón. `nombre`: con tilde, para el texto de la voz y para `nombres`.
- `alas`: `angel`, `murcielago`, `hada` o `{ "tipo", "color" }`; aletean solas. `material`: `piedra`, `oro`, `bronce` o `sombra` (silueta negra) vuelve estatua a todo el personaje, cara y ropa incluidas. Con `talla` 4 a 6 es un monumento.

## Objetos y público

`{ "tipo": "pecera", "en": "mesa", "giro": 90, "escala": 1.5, "color": "#…" }`. Con `hasta` se mueven (`arco`: altura de la parábola), `gira` son grados por segundo, `aparece` y `quita` los muestran y esconden. En un mundo, con `[x, z]` se apoyan en el suelo.
Algunos cambian: `"abierto": true` (cofre), `"abierta": true` (puerta), `"abre": 0.8` (la puerta o el cofre se abren en ese segundo), `"fuego": true` (cohete), `"puntos": [0, 3], "nombres": ["VISITA", "CASA"]` (marcador).

- **Foto que se retrata sola:** `{ "tipo": "foto", "de": "leo" }`. `de` es un personaje, una lista, o el **nombre de una escena** (sale ese momento del video). `mundo`, `cara` y `accion` dicen cómo posa; `texto` es lo escrito detrás, y `"vuelta": true` la muestra por ese lado.
- **Frasco que se llena:** `{ "tipo": "frasco", "de": "moneda", "lleno": [0.2, 0.9], "texto": "Viaje" }`. `lleno` es un número de 0 a 1, o de dónde a dónde se llena durante la escena. `de`: moneda, estrella, corazon, canica.
- **Pantallas:** objeto `pantalla` (`ancho`, `alto`) o la clave `pantalla` de la escena. `modo`: `texto` (con `texto2` pequeño encima), `barras` (ecualizador), `votos` (`"datos": [["SÍ", 1], ["NO", 99]]`, y `"lleno": [0, 1]` para que el conteo suba), `corazon`, `ecografia`, `medidor` (aguja de verde a rojo: `texto` "PELIGRO", `lleno` de 0 a 1 o `[0.2, 0.95]`; pasado 0,82 tiembla).
- **Noticias:** `periodico` (`"de": "leo"` pone su foto; `texto` titular, `texto2` nombre del diario), `telefono` gigante (`texto` con hasta seis renglones), `camara_tv`, `micro_tv` (`texto`), `podio` (`texto`).
- **Bebé y casa:** biberon, chupete, osito, pelota_playa, bloques_letras (`texto`), silla_bebe, cuna, librero, taza, radio (`volumen`), audifonos, torta (`"texto": "1"`, el número), camilla, ecografia, cruz, arco_flores, camiseta (`texto`), esponja, prueba (`n`: rayas), diploma (`texto`), cartel (`texto`, `texto2`).
- **En la mano:** balon, pelota, libro, cuaderno, celular, camara, vaso, helado, hamburguesa, papas, pizza, pastel, pocion, espada, escudo, varita, bandera, flor, microfono, guitarra, electrica, trofeo, medalla, billete, moneda, gema, corazon, regalo, caja, carton, cofre, letrero, globo, foto, carta (con `texto`), frasco, llave, lupa, caja_abierta.
- **Muebles:** mesa, mesa_redonda, silla, sofa, cama, escritorio, televisor, computador, nevera, lampara, planta, parlante, pedestal, puerta, tapete, pecera, reloj (con `hora` y `corre`).
- **Calle:** carro, bus, bicicleta, patineta, farol, semaforo, hidrante, buzon, basurero, cono, banca, arbol, pino, palma, arbusto, roca, fogata, carpa, sombrilla, flotador, canasta, marcador, cohete, ovni, camion (con `texto`), puesto (con `texto`), fuente, valla (con `ancho`), bote, faro (`"luz": true`), avion (con `hasta` cruza el cielo), engrane (`vel`, `n` dientes), casilleros (`n`), parrilla (`n` carnes), ojos (saltones: pégalos delante de una roca u objeto; roca de escala 1.3 en `[0, 0]` → ojos en `[0, 0.62, 0.78]`).
- **Adornos y signos:** letrero y pancarta (con `texto`), globos, banderines, bombillos (con `ancho` y `alto`), estrella, rayo, flecha, bloque, esfera, cilindro, rampa (con `ancho`, `alto`, `fondo`).
- **Vivos:** perro, gato, pato, fantasma, dinosaurio.

`publico`: `{ "cuantos": 30, "accion": "aplaude", "cara": "risa", "fiesta": true }`. Se sienta en las gradas de `cancha`, los pupitres de `salon` o frente al `escenario`. También en las gradas de `tarima` y las sillas de `graduacion`. `"carteles": "EQUIPO ANA"` le da un cartel a uno de cada tres. En otro lugar, di dónde: `{ "cuantos": 8, "en": [0, -3], "ancho": 6, "fondo": 3 }`.

## Efectos

`"efectos": ["confeti", { "tipo": "premio", "a": "leo", "desde": "@gané", "objeto": "moneda" }]`

- `premio`: algo salta de la cabeza de `a`, brilla y cae en su pecho, o en `hacia` (otro personaje o un punto). `objeto`: moneda, estrella, corazon, gema. Suena solo.
- `destello`: brillo corto sobre `a`. `humo`: nube que tapa un cambio (un actor que `aparece` o se transforma).
- Signos sobre la cabeza: `exclamacion`, `pregunta`, `amor`, `musica`, `sueno`.
- Ambiente, toda la escena: `confeti`, `nieve`, `lluvia`, `hojas`, `petalos`, `polvo`, `chispas`, `burbujas`, `corazones`. `cuantos` (hasta 500), `color`.
- Acción: `impacto` (destello, onda y escombros en `a`), `explosion` (bola de fuego, humo y escombros, en `a` o en un punto), `poder` (rayo de energía del pecho de `a` hacia `hacia`; `color`). `"suelo": true` saca el impacto del suelo, a los pies: pisadas de un gigante.
- Para todos: `desde`, `dura`, `vol`.

## Cámara

`{ "plano": "cerca", "a": "leo", "giro": 15, "alto": "bajo", "mueve": "acerca", "fuerza": 1 }`

- `plano`: detalle, cara, cerca (cabeza y pecho), medio, entero, grupo, general, aereo, cenital, `hombro` y `ojos` (necesitan `"de"`: quién está delante o quién mira).
- `a`: a quién o qué mira. Un nombre, una lista, un sitio o un punto. Sin él, al primer actor.
- `giro`: grados alrededor del personaje. 0 = de frente, 90 = de perfil, 180 = por la espalda.
- `alto`: suelo, bajo (engrandece), ojos, normal, alto, picado, o grados.
- `mueve`: suave, quieta, acerca, aleja, orbita, izquierda, derecha, sube, baja, mano (tiembla un poco), golpe (entra de golpe). `fuerza` 0.5 a 3.
- `distancia`: 0.8 más cerca, 1.5 más lejos. `lente`: 25 = teleobjetivo, 70 = gran angular. `encuadre`: `[x, y]` mueve al personaje en el cuadro.
- A mano, para planos exactos: `{ "ojo": [0, 2, 8], "ojo2": [0, 2, 6], "mira": [0, 1, 0], "mira2": …, "lente": 48 }`. La cámara va de `ojo` a `ojo2`; `lente2` cambia el zoom y `rueda` la inclina (grados).

**Sonidos:** rebote, red, chapuzon, golpe, saco, pop, viento, brillo, moneda, salto, error, campana, bocina, silbato, raya, explosion, puerta, paso, papel, aplauso, multitud, grillos, latido, rasgueo, llanto, foto, redoble, noticias, caja, clic, zas, poder. El rebote, la red, el chapuzón, los golpes de karate y la guitarra suenan solos.

## Voz

- `dice` es **exactamente lo que se graba**, en el mismo orden y en una sola grabación, con una pausa corta entre frases.
- También acepta un `.srt` o `.vtt`. Las pausas entre escenas las pone el guion, no la grabación.
- Para hacer coincidir los cortes con un audio que ya existe: `"tiempos": "fijos"`, `dura` exacta en cada escena y, si quieres, `"palabras": [["hola", 0.12, 0.4], …]`.

## Cómo se dirige este estilo

- **El gancho va en los dos primeros segundos**: una regla del mundo y quién la rompe («todos van de fiesta… menos yo»).
- **Cada frase, un plano nuevo**; cada palabra importante, algo que la ilustre de verdad.
- **Alterna tamaños**: general → cara → cuerpo entero desde el suelo. Nunca tres iguales seguidos.
- **La cámara nunca está muerta**, pero se mueve poco: acercar despacio, orbitar apenas. `golpe` y `mano`, solo en los momentos fuertes.
- **Un grito o gesto que se repite** y que al final significa otra cosa.
- **Los recuerdos se ven distintos**: `"filtro": "recuerdo"` con `"corte": "blanco"` al entrar y al volver.
- **Un objeto que vuelve** (una moneda, una llave, una foto) cuenta la historia mejor que una explicación. Repite su efecto y su sonido cada vez.
- **Historias tiernas**: luz `pastel`, subtítulos `grupo`, planos de 2 a 3 segundos y un final con `"sale": "negro"`.
- **Un chisme que crece**: algo pasa en casa → sale en el `noticiero` → vota el pueblo → termina en la `tarima`. Cada paso, un lugar más grande.
- **Cierre bailado**: cinco a ocho segundos de `coreo` con `urbano`, `pantalla` en `barras` y dos o tres `planos`. Es lo que la gente repite.
- **Cambia la luz para contar el tiempo**: noche, día, atardecer, en planos de medio segundo.
- **Antes del giro, calla la música** (`"musica": false`) y deja un segundo de silencio con caras.
- **El último plano recuerda al primero**, pero algo cambió.
- **Historias de pueblo en primera persona**: `subtitulos` `palabra` con `claves`, `nombres` al presentar a cada uno, un `sube` («+$1») cada vez que alguien gana, un `medidor` para el miedo y un `boton` «SEGUIR» → «SIGUIENDO» al final.
- **Contrasta**: la ropa del protagonista no debe parecerse al fondo.
- En temas con datos, usa cifras reales y pon la fuente en un texto `nota`.
