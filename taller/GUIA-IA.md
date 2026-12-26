# Taller de recortes: guía para la IA

Escribes un **guion JSON** (sin HTML ni código) y el motor lo convierte en un video de papel recortado: personajes que hablan,
fondos, cortes, subtítulos y sonidos. Personajes siempre **originales**: no copies los de ninguna serie.

## Cómo trabajar

1. Escribe el guion y pégalo en la página del taller (`taller/`). También puedes abrir el archivo con «Abrir guion (JSON)».
2. Corrige todo lo que diga **Revisión automática**.
3. **Mira la hoja de contacto**. La revisión no ve si la escena se entiende o tiene gracia.
4. «Añadir voz» con la grabación: las bocas, los planos y los subtítulos se ajustan a ella. Sin voz, el ritmo se estima.
5. «Descargar MP4».

## Un guion completo

```json
{
  "titulo": "El paraguas", "formato": "vertical",
  "reparto": {
    "lina": { "cabeza": "huevo", "piel": "#c98d62", "pelo": { "estilo": "mono", "color": "#2d1c16" }, "prenda": "ruana", "ropa": "#c8553d", "accesorios": ["aretes"] },
    "felix": { "animal": "zorro", "prenda": "camisa", "ropa": "#3f8f7c" }
  },
  "escenas": [
    { "nombre": "Sol", "fondo": "bogota", "pasos": [
      { "camara": "general", "cartel": { "texto": "El paraguas", "estilo": "letras", "dura": 2 }, "felix": { "cara": "feliz", "en": 6 }, "lina": { "haz": "entra", "por": "izquierda", "tiene": "paraguas" } },
      { "camara": { "plano": "medio", "de": "felix", "empuje": 0.05 }, "felix": { "haz": "habla", "di": "¡Pero si hace un sol increíble!", "gesto": 95 } },
      { "camara": { "plano": "cara", "de": "lina" }, "lina": { "haz": "habla", "di": "Félix… esto es Bogotá.", "cara": "aburrido" } }
    ] },
    { "nombre": "Aguacero", "fondo": "bogota", "corte": "rasgado", "clima": "lluvia", "luz": "lluvia", "pasos": [
      { "lina": { "x": 490, "tiene": "paraguas", "brazo": 168, "cara": "orgullo", "en": 16 }, "felix": { "x": 790, "ojos": "grandes", "emote": "gota", "en": 16 } },
      { "camara": { "plano": "medio", "de": "felix" }, "felix": { "haz": "habla", "di": "¿Me haces un campito?", "cara": "llanto" } }
    ] }
  ]
}
```

## El guion

| Clave | Valores |
|---|---|
| `formato` | `vertical` (TikTok), `horizontal` (YouTube), `cuadrado` |
| `texto` | `subtitulos`, `globos`, `ambos`, `nada`. Si no lo pones: subtítulos en vertical, globos en horizontal |
| `reparto` · `objetos` · `escenas` | Personajes · dibujos propios · la historia |

**Escena:** `nombre`, `fondo`, `pasos`, y si hace falta `corte` (cómo entra), `clima`, `luz`, `piezas` (decorado), `camara`, `carteles`, `dura`.

## Pasos: la forma de contar

`pasos` es una lista de momentos. **Cada uno empieza cuando termina el anterior**; dentro de uno, todo ocurre a la vez.

- Cada clave es un personaje u objeto con su paso, o una lista de pasos seguidos: `"felix": [{ "cara": "sorpresa", "en": 8 }, { "cara": "feliz" }]`.
- `dice`: frase de un narrador que no sale en pantalla.
- `camara`, `cartel`, `suena` (golpe, pop, papel, viento, brillo), `espera` (en dibujos).
- `"suelto": true` en un paso: los demás no esperan a que termine.
- Los objetos del catálogo se usan por su nombre, sin declararlos: `"bicicleta": { "x": 800, "escala": 1.5 }`.
- Sin `x`, los personajes se colocan solos y se miran entre sí.

Para controlar cada segundo a mano existe `pistas`: `{ "felix": [pasos] }`, todas a la vez desde el inicio de la escena; `t` ancla un paso a un segundo.

## Un paso es una pose o una acción

Escribe **solo lo que cambia**; lo demás sigue igual. Se cuenta en **dibujos: 12 por segundo**. Solo `t` y `dura` van en segundos.

**Pose.** `en` = cuántos dibujos dura; `llega` = en cuántos llega a ella (1 = golpe seco).

| Propiedad | Qué hace |
|---|---|
| `x` `y` `escala` `mira` (1 derecha, −1 izquierda) `capa` `visible` | Dónde está. El mundo mide 1280 × 720, el centro es `x` 640 y el suelo `y` 620. **En vertical, pon a la gente entre `x` 470 y 810** |
| `vista` | frente, lado, espalda |
| `cara` | neutra, feliz, triste, enojo, sorpresa, sospecha, susto, dormido, llanto, risa, orgullo, burla, mareo, aburrido |
| `ojos` · `boca` · `cejas` | abiertos, cerrados, entre, grandes, alegres, equis · sonrisa, recta, triste, chueca, o, media, abierta, grito, dientes, temblor, lengua, carcajada · grados |
| `pupilaX` `pupilaY` | Mirada: `pupilaX` positivo, hacia donde apunta el cuerpo; `pupilaY` negativo, arriba |
| `emote` | exclama, pregunta, gota, enojo, corazon, sueno, idea, musica, puntos, estrellas. Se quita con `null` |
| `brazo` `brazoAtras` | 0 colgando · 90 horizontal · 180 arriba. `brazo` es el del lado al que mira |
| `mano` `manoAtras` | normal, abierta, senala, puno, pulgar |
| `tiene` `tieneAtras` `tieneRot` | Objeto en cada mano. Se suelta con `null` |
| `inclina` `rot` `salto` `agacha` `cabeza` `cabezaX` `cabezaY` `pie` `pieAtras` | Ajustes finos del cuerpo |

**Acción** (`haz`). La duración se calcula sola.

- Moverse: `camina` y `corre` (`a`), `entra` y `sale` (`por`: izquierda o derecha; `a`), `salta` (`alto`, `a`), `flota`, `mueve` (`a`, `y1`: para objetos), `gira`.
- Actuar: `habla` (`di`, `gesto`: grados del brazo), `saluda`, `asiente`, `niega`, `senala`, `piensa`, `rie`, `llora`, `aplaude`, `encoge`, `baila`, `celebra`, `sobresalta`, `tiembla`, `espera`.
- Golpes: `golpea`, `cae` (queda tumbado), `levanta`, `vuela` (`a`, `y1`, `vueltas`, `crece`). `cae` y `golpea` sacuden la cámara y suenan solos.

## Reparto

- **Persona:** `cabeza` (redonda, huevo, caja, pera, alargada), `cuerpo` (campana, caja, pera, flaco), `piel`, `pelo`, `prenda`, `ropa`, `ropa2`, `pantalon`, `zapatos`, `manga` ("corta"), `nariz` (punto, larga, redonda), `rubor`, `pestanas`, `talla` (0.8 = niño), `subtitulo` (color de su texto).
- **Animal:** `animal` (conejo, tigre, gato, perro, oso, zorro, raton, cerdo, leon, vaca, rana) más ropa y accesorios.
- **Pelo** `{ "estilo", "color" }`: ninguno, flequillo, corto, colas, rizos, largo, puntas, raya, mono, afro, trenzas, calvo, cresta, coleta.
- **Prenda:** lisa, rayas, camisa, chaqueta, traje, overol, sueter, vestido, ruana, bata, deportiva, delantal.
- **`accesorios`** (lista): gafas, lentes, bigote, barba, gorra, gorro, sombrero, vueltiao, casco, corona, chef, lazo, flor, audifonos, aretes, bufanda, corbata, corbatin, collar, mochila, capa.

## Escenario

- **Fondos:** parque, otono, cuarto, noche, ciudad, calle, bogota, salon, cocina, oficina, playa, nieve, campo, bosque, escenario, espacio, liso. Un color propio: `{ "base": "liso", "color": "#f2c98b" }`.
- **Objetos:** globo, celular, libro, taza, balon, ramo, lupa, dinero, moneda, megafono, microfono, paraguas, bolsa, carta, regalo, pan, manzana, martillo, escoba, helado, maleta, llave, guitarra, pincel, botella, bombillo, corazon, estrella, pum, flecha, letrero, arbol, pino, palma, arbusto, planta, casa, edificio, tienda, banca, mesa, silla, sofa, cama, lampara, farola, semaforo, caneca, carro, bus, transmilenio, bicicleta, televisor, computador, tablero, puerta, nevera, roca, cerca, fogata, cohete, sol, luna, nube, avion, pajaro.
- **`piezas`** de la escena, para decorar con objetos quietos: `{ "pieza": "letrero", "texto": "HOY", "x": 900, "y": 620, "escala": 1.2, "prof": 1 }`. `prof` 0 = lejos, 1 = junto a los personajes; `"delante": true` lo pone por encima; `"repite": { "n": 4, "paso": 160 }`.
- **Clima:** lluvia, nieve, hojas, confeti. **Luz:** dia, manana, tarde, noche, lluvia, sepia.
- **Corte:** seco, papel, rasgado, circulo, fundido, barrido. Usa uno vistoso solo cuando cambie el lugar o el tiempo.

## Cámara y carteles

- Sin `camara`, el motor corta a quien habla y vuelve al general.
- `"camara": "general"` o `{ "plano": "cara", "de": "lina", "empuje": 0.06, "sacude": 4 }`. Planos: general, grupo, medio, cara; `de` acepta una lista. `empuje` acerca despacio (0.04–0.12).
- A mano: `[{ "x": 640, "y": 420, "zoom": 1.2 }]`.
- `cartel`: `{ "texto", "estilo", "dura", "tam", "x", "y", "color" }`. Estilos: `cartel`, `letras` (recortadas una a una, para el título), `cinta`, `fuente` (cita pequeña), `numero`.
- Cifra que cuenta: `{ "estilo": "numero", "de": 0, "a": 365000, "antes": "$ ", "despues": " al año", "decimales": 0 }`.

## Dibujar piezas propias

Una pieza es una lista de figuras. **El punto (0, 0) es donde se apoya o se agarra**; hacia arriba es negativo. Colores solo en hexadecimal.

```
["elipse", cx, cy, rx, ry, color]     ["caja", x, y, ancho, alto, color, radio]     ["texto", cx, cy, "HOLA", tamaño, color]
["poli", [x,y, x,y, …], color]        ["curva", [x,y, …], color]                   ["linea", [x,y, …], color, grosor]
```

- Objeto: `"objetos": { "cochinito": { "dibujo": [ … ] } }`.
- En un personaje: `"piezas": [{ "en": "cabeza" | "cuerpo" | "espalda", "dibujo": [ … ] }]`. La cabeza mide unos 100 × 95 desde el cuello.
- Fondo propio: `{ "cielo": "#…", "capas": [{ "prof": 0.3, "dibujo": [ … ] }] }`.

## Voz

- Escribe en `di` y `dice` **exactamente lo que se graba**, en el mismo orden, en una sola grabación y con una pausa de medio segundo entre frases.
- «Copiar texto para la voz» saca todas las frases en orden, listas para pegarlas en una IA de voz. Puede incluir el nombre de cada personaje: si lleva tilde o espacios, ponlo en `"nombre"` dentro de `reparto`.
- También acepta un `.srt` o `.vtt`. Las pausas entre frases las pone el guion, no la grabación.

## Cómo se mueve el papel

- **Quien habla no mueve el cuerpo**: cambian la boca y la cabeza. Usa `gesto` en las frases importantes, no en todas.
- **Quien escucha se queda quieto** y reacciona al final de la frase.
- **Las poses cambian de golpe** (`llega` 1–3). Nada tiembla ni flota porque sí.
- **Las pausas cuentan el chiste**: 0,5–1,5 s sin hablar, con una cara que reacciona. Nunca 2 s con todo congelado.
- **Los golpes son cortos**, y después viene una pausa.
- **Fondo apagado, ropa viva**: el personaje tiene que saltar a la vista.

## Cómo dirigir

- **La historia en una línea** antes del guion: quién quiere qué, qué pasa, cómo cambia.
- **El gancho va en los dos primeros segundos**, y el primer dibujo ya tiene imagen: será la miniatura.
- **Se presenta → pasa algo → consecuencia → cierre.** El último plano recuerda al primero, pero algo cambió.
- **Una sola cosa importante por plano**, y algo nuevo cada 2 a 4 segundos: una cara, una frase, un corte.
- **Nunca tres planos seguidos del mismo tamaño.**
- **Conserva la dirección**: quien sale por la derecha entra en el plano siguiente por la izquierda.
- **Frases cortas**: una idea por frase, menos de doce palabras.
- En temas con datos, usa cifras reales y pon de dónde salen con un cartel `fuente`.
