# Taller de recortes: guía para la IA

Escribes un **guion JSON** (sin HTML ni código) y el motor dibuja los fotogramas de papel recortado.
Personajes siempre **originales**: toma la técnica, no copies personajes de ninguna serie.

## Cómo trabajar

1. Escribe el guion y pégalo en la página del taller (`taller/`).
2. Corrige todo lo que diga **Revisión automática**.
3. **Mira la hoja de contacto**. La revisión no ve si la escena se entiende o tiene gracia; tú sí.
4. Pulsa «Descargar para el editor» e importa el archivo con «Importar JSON» en la portada. Si salen varias partes, impórtalas una a una.

## Lo básico

- Lienzo de 1280 × 720. `x` es el centro del personaje; `y`, el suelo donde pisa (620 por defecto).
- El tiempo se cuenta en **dibujos: 12 por segundo**. Solo `t` y `dura` van en segundos.
- Cada paso escribe **solo lo que cambia**; lo demás sigue igual que en el paso anterior.
- Las pistas corren a la vez, una por personaje u objeto. `t` ancla un paso a un segundo de la escena (por ejemplo, al de la voz).

## Estructura

```json
{
  "titulo": "…",
  "reparto": { "mika": { "cabeza": "huevo", "cuerpo": "campana", "piel": "#c98d62", "ropa": "#e0a526", "pelo": { "estilo": "colas", "color": "#2d1c16" }, "piezas": [] } },
  "objetos": { "globo": { "dibujo": [["elipse", 0, -150, 40, 48, "#d8433a"]] } },
  "escenas": [{
    "nombre": "…", "fondo": "parque", "camara": "auto",
    "carteles": [{ "t": 0.3, "dura": 2.5, "texto": "…" }],
    "pistas": { "mika": [
      { "x": -120, "tiene": "globo", "cara": "feliz", "en": 2 },
      { "haz": "camina", "a": 440 },
      { "t": 4.2, "vista": "frente", "haz": "habla", "di": "¡Hola! ¿Hay alguien?", "gesto": 85 },
      { "cara": "sospecha", "pupilaX": 7, "en": 12 }
    ] }
  }]
}
```

## Dos tipos de paso

**Pose** (dibujo a mano): `en` = cuántos dibujos dura; `llega` = en cuántos se mueve hasta la pose (1 = corte seco).
Para animar cuadro por cuadro, escribe una pose por dibujo con `"en": 1`.

| Propiedad | Qué hace |
|---|---|
| `x` `y` `escala` `mira` (1 derecha, −1 izquierda) `capa` `visible` | Dónde está y qué queda encima |
| `vista` | frente, lado, espalda. El giro es un cambio de pieza, no un movimiento |
| `inclina` `rot` `salto` `agacha` | Todo el cuerpo (grados y altura) |
| `cabeza` `cabezaX` `cabezaY` | Giro y posición de la cabeza |
| `brazo` `brazoAtras` | 0 colgando · 90 horizontal · 180 arriba. `brazo` es el del lado al que mira |
| `pie` `pieAtras` | Giro de las piernas |
| `pupilaX` `pupilaY` | Mirada: `pupilaX` positivo mira hacia donde apunta el cuerpo; `pupilaY` negativo, arriba |
| `tiene` `tieneAtras` `tieneRot` | Objeto en cada mano |
| `cara` | neutra, feliz, triste, enojo, sorpresa, sospecha, susto, llanto, dormido |
| `ojos` · `boca` · `cejas` | abiertos, cerrados, entre, grandes · sonrisa, recta, triste, chueca, o, media, abierta, grito, dientes, temblor · grados |

**Acción** (`haz`). La duración se calcula sola; usa `en` solo si hace falta.

- Moverse: `camina` y `corre` (`a`), `salta` (`alto`, `a`), `flota` (`alto`, `a`).
- Actuar: `habla` (`di`, `gesto`), `saluda`, `asiente`, `niega`, `celebra`, `sobresalta`, `tiembla`, `espera`.
- Golpes: `cae` (queda tumbado), `levanta`, `vuela` (`a`, `y1`, `vueltas`, `crece`: 4 = se acerca a la cámara hasta 4 veces su tamaño).

En `habla`, el texto decide la boca de cada dibujo. Con `"globo": false` no sale el globo. Con `"audio": true` usa las tres
bocas de la página, para sincronizarlas con una voz grabada (botón 👄).

## Cámara

- `"camara": "auto"`: abre en general, corta a quien habla y vuelve.
- A mano, un corte por paso: `{ "t": 3.2, "plano": "cara", "de": "mika" }`. Planos: `general`, `grupo`, `medio`, `cara`; `de` acepta una lista.
- También puedes poner `x`, `y`, `zoom` directamente.

## Dibujar piezas propias

Una pieza es una lista de figuras. **El punto (0, 0) es donde gira o se agarra**; hacia arriba es negativo.

```
["elipse", cx, cy, rx, ry, color]     ["caja", x, y, ancho, alto, color, radio]
["poli", [x,y, x,y, …], color]        ["curva", [x,y, …], color]        ["linea", [x,y, …], color, grosor]
```

- `reparto.X.piezas`: `{ "en": "cabeza" | "cuerpo" | "espalda", "dibujo": […] }`. El cuello y la cadera son el (0, 0). La cabeza mide unos 100 × 95.
  Un gorro que deba verse también de espaldas lleva `"siempre": true`.
- Fondos: `parque`, `otono`, `cuarto`, `noche`, o uno propio: `{ "cielo": "#…", "capas": [{ "prof": 0.3, "dibujo": […] }] }` (`prof` 0 = lejos, 1 = plano de los personajes).
- Cabezas: redonda, huevo, caja, pera. Cuerpos: campana, caja, pera. Pelos: ninguno, flequillo, corto, colas, rizos, largo, puntas.
- Colores solo en hexadecimal.

## Cómo se mueve el papel (medido en una serie de recortes)

- **Quien habla no mueve el cuerpo.** Cambian la boca (7–9 veces por segundo) y la cabeza, que salta solo un 1–3 % de su alto. Usa `gesto` en las frases importantes, no en todas.
- **Quien escucha se queda quieto.** Basta un parpadeo, una mirada o una cara nueva al final de la frase.
- **Las poses cambian de golpe**: `llega` 1–3. Nada tiembla ni flota porque sí.
- **Corta, no muevas la cámara.** El plano medio dura 2,7 s; los largos casi nunca pasan de 12 s.
- **Las pausas cuentan el chiste**: 0,5–1,5 s sin hablar, con una cara que reacciona. Nunca 2 s con todo congelado.
- **Los golpes son brutales y cortos**: de pie a tumbado en 3 dibujos, y luego una pausa larga.
- **Fondo oscuro o apagado, ropa viva**: el personaje tiene que saltar a la vista.
- Orden que funciona: prepara (mirada), actúa, pausa, reacción en primer plano.

## Cómo dirigir

- **La historia en una línea** antes del guion: quién quiere qué, qué pasa, cómo cambia.
- **Se presenta → pasa algo → consecuencia → cierre.** El último plano recuerda al primero, pero algo cambió.
- **Una sola cosa importante por plano.** Si todo se mueve, no se mira nada.
- **Algo nuevo cada 2 a 4 segundos**: una cara, una frase, un corte.
- **Medio segundo de quietud antes del golpe.** Ahí se nota.
- **Conserva la dirección**: quien sale por la derecha entra en el plano siguiente por la izquierda.
- **Nunca tres planos seguidos del mismo tamaño.**
- **El primer dibujo ya tiene imagen**: será la miniatura del video.
