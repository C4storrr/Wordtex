# Híbrido — guía para la IA

Un solo video filmado con **varios motores**: cada escena dice con cuál se filma (`maqueta`, `bloques`, `retro3d` o `taller`).
La voz marca el tiempo de todas; el híbrido pone los cortes entre motores, la **pantalla partida**, el **recuadro**, unos subtítulos comunes y la mezcla del sonido.
Úsalo cuando mezclar estilos ayude a contar: una explicación en la maqueta con la reacción de un personaje de bloques, un «si fuera un videojuego…» en retro, o el formato de TikTok con un juego abajo.
Si todo el video es de un solo motor, usa ese motor: el híbrido no aporta nada.

## Cómo trabajar

1. Escribe el guion del híbrido (abajo). Lo de dentro de cada escena se escribe **como en su motor**: lee solo las secciones que uses de `maqueta/GUIA-IA.md`, `bloques/GUIA-IA.md`, `retro3d/GUIA-IA.md` o `taller/GUIA-IA.md`.
2. Ábrelo en `hibrido/` (o con `animar.py revisar hibrido guion.json`) y corrige los avisos: los de cada motor llevan su nombre al final.
3. Mira la hoja de cuadros, y con «Ver los cortes» los saltos de un motor a otro.
4. Añade la voz (y si quieres música) y descarga el MP4.

## El guion

```json
{
  "titulo": "El agua que se te va",
  "formato": "9:16",
  "motores": {
    "maqueta": { "mundos": { "valle": { … } } },
    "bloques": { "reparto": { "tomas": { "nombre": "Tomás", … } } },
    "retro3d": { "consola": "ps2", "mundos": { "pista": { … } } }
  },
  "escenas": [
    { "motor": "bloques", "mundo": { "tipo": "cuarto", "estilo": "cocina" }, "actores": [ … ], "dice": [{ "quien": "tomas", "di": "¿Yo? Yo casi no gasto agua." }] },
    { "motor": "maqueta", "corte": "papel", "mundo": "valle", "dice": "Una ducha de diez minutos se lleva unos cien litros.", "camara": { … },
      "con": { "motor": "retro3d", "lugar": "abajo", "mundo": "pista", "actores": [ … ], "camara": { "sigue": "a", "vista": "carrera" } } },
    { "motor": "maqueta", "dice": "…", "con": "sigue" }
  ]
}
```

| Clave | Qué es |
|---|---|
| `titulo` `formato` | `"9:16"` (por defecto), `"16:9"` o `"1:1"`; también `vertical`, `horizontal`, `cuadrado` |
| `motores` | Lo que vale para todo un motor: `mundos`, `reparto`, `consola`, `estilo`, `musica`… tal como en su guion. **No pongas** `escenas`, `formato`, `srt` ni `titulo`: los pone el híbrido |
| `motor` | El motor por defecto de las escenas que no digan el suyo |
| `escenas` | La lista. Cada una con `motor` (si no lo dice, sigue el de la anterior) y lo demás como en ese motor |
| `corte` | Corte por defecto entre motores (`fundido` si no lo pones) |
| `subtitulos` | `"hibrido"` (por defecto: unos para todo el video), `"motor"` (los de cada motor), `"nada"`, o `{ "alto": 0.6, "tam": 1.1 }` |
| `cola` | Segundos que siguen tras la última palabra (0.6) |
| `sonido` | `false` quita los efectos de todos los motores |
| `srt` | Los tiempos de la voz: lo pone la herramienta de voz o al cargar un `.srt` |
| `voz` `reparto` `narrador` | Para la herramienta de voz (`skills/animar-videos/scripts/voz.py`): voces del narrador y de cada personaje. El híbrido no los usa |

## Escenas

- `dice` es una frase del narrador, o en `bloques` una lista `[{ "quien": "tomas", "di": "…" }]`. En la maqueta y el retro una lista se junta en una sola frase. En el `taller` también cuentan los `di` y `dice` de sus `pasos`.
- La duración la pone la voz. Sin voz, el híbrido la estima de lo que se dice; una escena sin `dice` dura su `dura` (o 2,5 s). `dur` y `dura` valen las dos: el híbrido le da a cada motor la suya.
- Las referencias a palabras (`"desde": "@cien"`) funcionan como siempre: cada motor recibe su trozo de la voz.
- Escenas seguidas del mismo motor y con la misma forma de pantalla las filma ese motor de una vez (un **tramo**): sus cortes internos son los de ese motor.

## Pantalla partida y recuadro

`"con"` pone **otro motor al lado**, sin voz, el mismo tiempo que dura la escena:

| Clave de `con` | Qué es |
|---|---|
| `motor` | Quién filma lo de al lado |
| `lugar` | `abajo` (por defecto), `arriba`, `izquierda`, `derecha` (pantalla partida) o `recuadro` (una ventanita encima) |
| `parte` | Cuánto ocupa: 0.5 en pantalla partida (de 0.25 a 0.75); 0.42 del ancho en el recuadro |
| `esquina` | Del recuadro: `arriba-derecha` (por defecto), `arriba-izquierda`, `abajo-derecha`, `abajo-izquierda` |
| lo demás | Una escena de ese motor: `mundo`, `actores`, `camara`, `planos`, `hud`… (sin `dice`) |

- `"con": "sigue"` en las escenas siguientes alarga la misma toma de al lado: es una sola escena larga de ese motor (un juego que sigue corriendo abajo, un personaje que sigue en su ventana).
- En pantalla partida cada parte se filma en el formato más parecido a su hueco y se recorta al centro, sin deformar. En vertical cada mitad es casi cuadrada: en la maqueta se ve el 75 % del `ancho` de la cámara.
- Los subtítulos van en la costura. No pongas marcadores (`hud` con `vuelta` o `tiempo`) arriba de la parte de abajo: los tapan.
- El recuadro entra y sale con un salto. Lo que haya arriba en la escena principal (un título con `"pos": "arriba"`) queda debajo del recuadro: bájalo con `"pos": [540, 900]`.

## Cortes entre motores

`"corte"` en la **primera escena de otro motor** (o de otra forma de pantalla) dice cómo se pasa: `"papel"` o `{ "tipo": "papel", "dura": 0.6 }`.

| Corte | Cómo se ve | Bien para |
|---|---|---|
| `seco` | Salto directo | Remates, chistes |
| `fundido` | Una imagen se funde en la otra | Lo normal (por defecto) |
| `negro` `blanco` | Pasa por negro o por blanco | Cambio de tema, flash |
| `barrido` | La nueva empuja a la anterior hacia un lado | Enumerar, «mientras tanto» |
| `papel` | Papel rasgado que barre la pantalla | Entrar a la maqueta |
| `pixel` | Se pixela y aparece la otra | Entrar o salir del retro |
| `tele` | Tele vieja que se apaga en una raya y se prende | Salir del retro, «volvamos» |
| `zoom` | Se acerca y aparece la otra | Pasar a algo más grande |

Entre escenas del mismo motor, `corte` es el de ese motor (sus nombres).

## Subtítulos

Los pone el híbrido, iguales en todo el video: de dos a cuatro palabras (cinco en horizontal), la que suena en amarillo, a 0.64 del alto en vertical y en la costura si la pantalla está partida. Para usar los de cada motor: `"subtitulos": "motor"`.

## Voz

1. Escribe `voz`, `narrador` y las voces del `reparto` (de arriba, no las de `motores`) y genera la voz:
   `python3 skills/animar-videos/scripts/voz.py guion.json salida/` → `voz.wav`, `voz.srt` y `guion-con-voz.json` (con `srt`).
   Proveedores: `edge` (por defecto, voces de Microsoft), `pocket` (libre y en el computador, voz `lola`), `elevenlabs` o `kokoro`.
2. Abre `guion-con-voz.json` con `voz.wav` («Añadir voz»), o `animar.py mp4 hibrido guion-con-voz.json --voz voz.wav`.
3. Con una voz grabada sin `.srt`, el híbrido la empareja por los silencios; con `.srt`, palabra por palabra.

## Sonido

- La voz va entera; los **efectos de cada motor** suenan en su turno (más bajos si hay voz) y se apagan al cambiar de motor; los de la pantalla partida y el recuadro también.
- La música («Añadir música») baja cuando se habla y se apaga al final.
- La música propia de un motor (`musica` dentro de `motores` o de una escena) solo suena en su tramo: úsala para un momento, no para todo el video.

## Recetas

- **Explicación con reacción**: maqueta para los datos, un plano de bloques con la cara del personaje (`"plano": "cerca"`) entre dato y dato, corte `seco` o `tele`.
- **TikTok con juego abajo**: escenas de maqueta o bloques con `"con": { "motor": "retro3d", "lugar": "abajo", … }` y `"con": "sigue"`: una carrera (`vista` `carrera`, unos `vel` 8) o un recorrido que dure todo el tramo.
- **«Si fuera un videojuego…»**: una escena de retro con `textos` `grito` y corte `pixel` al entrar y `tele` al salir.
- **Cierre con el personaje**: la maqueta en plano aéreo y el personaje en `recuadro` celebrando (`"accion": "festeja"`).

## Errores que ya pasaron

- Barras de un `grafico` de la maqueta cortadas en pantalla partida: el gráfico queda **centrado en su `x`**; apunta ahí la cámara y deja `ancho` de sobra (en la mitad de un video vertical solo se ve el 75 %).
- Marcador del retro (`vuelta`, `tiempo`) tapado por los subtítulos en la costura: en la parte de abajo deja solo `puesto`.
- Un texto que aparece con la última palabra de la escena dura menos de un segundo: ponlo en una palabra anterior.
- Título tapado por el recuadro: muévelo con `pos`.
- Escena sin `dice` en un video con voz: no le queda tiempo y desaparece (avisa). Dale una frase o júntala con la de al lado.

## Antes de entregar

- La revisión sin avisos graves, y mirados los cortes de un motor a otro.
- Cada parte se ve como en su propio motor: si algo falla ahí, ábrelo en su motor con la misma escena.
- La voz comprobada (con `verifica_voz.py` o escuchándola).
