# Formato de los archivos

## Tarjeta

| Campo | Obligatorio | Contenido | Límite |
|---|---|---|---|
| `tema` | sí | Mismo texto exacto en todas las tarjetas del tema | 120 |
| `dificultad` | sí | `baja`, `media` o `alta` | |
| `enunciado` | sí | Texto con fórmulas | 20 000 |
| `respuesta` | sí | Solución por pasos | 20 000 |
| `diagrama` | no | TikZ con los datos del enunciado | 20 000 |
| `diagrama_respuesta` | no | TikZ con la solución | 20 000 |
| `etiquetas` | no | Lista de 2 a 5 palabras en minúscula; `teoría` en las de repaso | 20 de 40 |
| `fuente` | no | «Elaboración propia» o el material real | 300 |

La página descarta cualquier otro campo y recorta lo que pase del límite.

## Un tema

Lista de tarjetas (también vale `{"problemas": [ … ]}`). Se sube con el tema abierto, que reemplaza el campo `tema` de todas.

```json
[ { "tema": "Flexión", "dificultad": "baja", "enunciado": "…", "respuesta": "…", "etiquetas": ["viga"], "fuente": "Elaboración propia" } ]
```

## Una asignatura con varios temas

```json
{
  "formato": "banco-respaldo-v1",
  "asignaturas": [
    { "nombre": "Resistencia de materiales", "descripcion": "Segundo corte",
      "temas": ["Flexión", "Torsión"],
      "problemas": [ { "tema": "Flexión", "…": "…" } ] }
  ]
}
```

`temas` fija el orden. `nombre` admite 120 caracteres y `descripcion` 400. «Importar respaldo» siempre crea una asignatura nueva.

## Texto y fórmulas

- Fórmulas de MathJax: `\( … \)` en línea y `\[ … \]` centrada. Un `$` suelto como moneda puede abrir una fórmula: escribe «COP 20 000».
- `\n` es un salto de línea. No hay Markdown, HTML ni `\textbf` fuera de las fórmulas.
- Funcionan `cases`, `pmatrix`, `aligned`, `array`, `\boxed`, `\underbrace`, `\text{}` y `\cancel`.
- Unidades: `12\ \text{kN/m}`. No uses `\SI{}{}` ni `\qty` en el texto (sí se entienden dentro de las figuras).
- En un celular caben unos 16 em (más o menos `M = \frac{wL^2}{8} = \frac{12(6)^2}{8} = 54\ \text{kN·m}`). Si el desarrollo es más largo, usa `aligned` con un `=` por línea; `validar.mjs` avisa de las que no caben.
