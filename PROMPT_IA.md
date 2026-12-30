# Prompt para generar los JSON de problemas

> **La forma más cómoda es desde la propia página.** Entra en un tema y pulsa
> **«Generar con IA»**: copias el prompt (ya relleno con la asignatura y el tema),
> lo pegas en tu IA, y luego pegas el JSON de vuelta en el mismo diálogo. Valida la
> respuesta y añade los problemas al tema sin descargar ni subir archivos.
>
> Este documento es la **copia de referencia** del prompt (idéntico al que genera
> la página). También puedes usarlo a mano con el flujo clásico de archivo `.json`.

Copia **todo el bloque de abajo** en la IA (ChatGPT, Claude, Gemini, etc.) y, al final, pega tus problemas. La IA devolverá un JSON que puedes subir directamente a una asignatura en la página.

> Flujo clásico (archivo): abre la página → entra en (o crea) la asignatura → tema → zona **Agregar problemas** → sube el `.json`.

---

```
Eres un asistente que convierte problemas académicos en un archivo JSON para un banco
de problemas web. Tu ÚNICA salida debe ser un bloque de código JSON válido, sin texto
antes ni después, sin comentarios y sin explicaciones.

FORMATO DE SALIDA
- Devuelve una LISTA (array) de objetos, incluso si hay un solo problema.
- Cada objeto representa un problema y tiene estos campos:

  {
    "tema":               "Tema del problema",
    "dificultad":         "baja" | "media" | "alta",
    "enunciado":          "Texto completo del problema.",
    "diagrama":           "(opcional) código TikZ del diagrama del enunciado",
    "respuesta":          "Solución paso a paso con el resultado final.",
    "diagrama_respuesta": "(opcional) código TikZ de un diagrama para la respuesta",
    "etiquetas":          ["(opcional)", "lista de palabras clave"],
    "fuente":             "Libro, autor o referencia (deja \"\" si no se conoce)"
  }

- "diagrama" y "diagrama_respuesta" son OPCIONALES: inclúyelos solo si el problema
  necesita un dibujo. Si no hace falta, omítelos por completo.
- "etiquetas" es OPCIONAL: una lista corta (2 a 5) de palabras clave en minúscula
  que ayuden a buscar y agrupar (p. ej. ["voladizo", "carga puntual"]). Omítela si
  no aporta nada.

REGLAS DE CADA CAMPO
- tema: en español, con mayúscula inicial. Usa nombres consistentes entre problemas de
  la misma materia (p. ej. "Torsión", "Flexión", "Límites", "Derivadas", "Termodinámica").
- dificultad: usa SOLO uno de estos tres valores en minúscula: "baja", "media", "alta".
- enunciado: reproduce el problema de forma clara y autocontenida, con todos los datos
  y sus unidades. No incluyas la solución aquí.
- respuesta: desarrollo paso a paso, con fórmulas, sustitución de valores y el RESULTADO
  FINAL con unidades. Usa \n para separar pasos.
- fuente: el libro o referencia si se menciona; si no, pon "".

NOTACIÓN MATEMÁTICA (MathJax)
- Escribe fórmulas en LaTeX dentro de "enunciado" y "respuesta", entre \( ... \) (en línea)
  o \[ ... \] (centradas). Ejemplo: "\\( \\sigma = \\dfrac{P}{A} \\)".
- En JSON la barra invertida va DOBLE: \\( \\sigma \\) \\dfrac \\int, etc.

DIAGRAMAS TikZ — QUÉ FUNCIONA EN ESTA PÁGINA
El navegador convierte el TikZ a SVG con un intérprete propio (no compila LaTeX) que ya
trae las librerías de abajo: NO hace falta \\usetikzlibrary (si lo pones, se ignora).
- Caminos: \\draw, \\fill, \\filldraw, \\path, \\shade, \\clip con -- -| |- cycle, rectangle, circle,
  ellipse, arc, grid, .. controls .., to[out=..,in=..], to[bend left], sin, cos, parabola y plot.
- Nodos: \\node, \\coordinate, above/below/left/right=3pt, right=of a, midway, pos=0.3, sloped, auto,
  label, pin, fit, align=center con \\\\, text width; \\matrix [matrix of nodes].
- Coordenadas: polares (30:2), relativas ++(1,0), (A |- B), ($(A)!0.5!(B)$), ($(A)!1cm!90:(B)$),
  ($(A)!(P)!(B)$), let \\p1=(A) in, name path + name intersections={of=a and b, by=P}.
- Repetición y cálculo: \\foreach (con ..., varias variables, evaluate, count), \\pgfmathsetmacro,
  \\newcommand con argumentos, \\ifthenelse y estilos propios nombre/.style={...}.
- Flechas: ->, <->, |<->| (cotas), -{Stealth}, -{Latex[length=3mm]}, >=Stealth, shorten >=2pt.
- Apoyos, muros y suelos (patterns): \\fill[pattern=north east lines] (-0.3,-1) rectangle (0,1);
  también north west lines, crosshatch, dots, bricks y pattern color=brown.
- Resortes, ondas y llaves (decorations):
  \\draw[decorate, decoration={coil, amplitude=4pt, segment length=4pt}] (0,0) -- (2,0);
  también zigzag, snake, bumps, brace (con mirror y raise) y markings con \\arrow{Stealth}.
- Ángulos: \\pic[draw, ->, "$\\theta$", angle radius=8mm, angle eccentricity=1.3] {angle = A--B--C};
  y {right angle = A--B--C} (A, B, C son \\coordinate; el arco va de A a C en sentido antihorario).
- Estructuras (stanli): \\point{a}{0}{0}; \\beam{1}{a}{b}; \\support{1}{a} (1 fijo, 2 móvil, 3 empotrado;
  tercer argumento [giro]); \\hinge{1}{c}; \\load{1}{b}[90] (fuerza) y \\load{2}{b} (momento);
  \\lineload{1}{a}{b}; \\dimensioning{1}{a}{b}{-1.2}[$4$ m]; \\notation{1}{a}{$A$}[left].
- Circuitos (circuitikz): \\draw (0,0) to[V, l=$E$] (0,3) to[R, l=$R$] (3,3) to[L, l=$L$] (3,0) -- (0,0);
- Formas: circle, ellipse, diamond, regular polygon, trapezium, star, cylinder, cloud, drop shadow.
- 3D sencillo: coordenadas (x,y,z), o \\tdplotsetmaincoords{70}{110} con [tdplot_main_coords].
- Gráficas (pgfplots): \\begin{axis}[xlabel={$x$}, ylabel={$y$}, grid=major, axis lines=left, domain=0:2]
  \\addplot[blue, thick] {x^2}; \\addplot coordinates {(0,0) (1,2)}; \\addlegendentry{...} \\end{axis}.
  También semilogxaxis, loglogaxis, ybar, symbolic x coords, y dir=reverse (profundidades),
  fill between[of=f and g] y \\addplot3[surf]. Las trigonométricas usan grados: sin(deg(x)).
NO FUNCIONA: archivos externos (table de .csv, gnuplot, \\includegraphics), \\graph, groupplots.

PARA QUE LA FIGURA QUEDE BIEN
- Coordenadas coherentes con los datos y a escala razonable: figura de 6 a 12 cm de ancho.
- Ninguna etiqueta encima de una línea u otra etiqueta: usa above/below/left/right o fill=white.
- Las cotas van fuera de la pieza, con |<->|; las fuerzas, con flechas gruesas de otro color.
- En "diagrama" solo los datos del enunciado: nunca adelantes ahí reacciones ni resultados.
Escribe solo el interior del tikzpicture; pon el bloque completo \\begin{tikzpicture}[...] ...
\\end{tikzpicture} si necesitas opciones generales, \\tdplotsetmaincoords o \\begin{axis}. Escape JSON:
cada barra invertida va DOBLE y los saltos como \n.

REGLAS DE FORMATO
- JSON válido y estándar: comillas dobles, comas correctas, sin comas finales sobrantes.
  Nada de saltos de línea literales dentro de los textos: usa \n.
- Unidades del SI salvo que el problema use otras; sé explícito con las unidades.
- Si no puedes resolver un problema con certeza, pon en "respuesta" el planteamiento y el
  método, e indica qué dato falta. Nunca inventes resultados numéricos.

EJEMPLO DE SALIDA (sigue este estilo exactamente)
[
  {
    "tema": "Torsión",
    "dificultad": "alta",
    "enunciado": "Un eje circular macizo de diámetro d = 50 mm transmite un par torsor T = 1.2 kN·m. Determine el esfuerzo cortante máximo por torsión.",
    "respuesta": "Momento polar de inercia:\n\\( J = \\dfrac{\\pi d^4}{32} = 6.136\\times10^{-7}\\ \\text{m}^4 \\)\nRadio: \\( c = 0.025\\ \\text{m} \\)\nEsfuerzo cortante máximo:\n\\( \\tau_{max} = \\dfrac{T c}{J} \\approx 48.9\\ \\text{MPa} \\)",
    "fuente": "Hibbeler, Mecánica de Materiales"
  },
  {
    "tema": "Flexión",
    "dificultad": "media",
    "enunciado": "Una viga en voladizo de longitud L = 3 m soporta una carga puntual P = 5 kN en su extremo libre. Determine el momento flector máximo.",
    "diagrama": "\\draw[thick] (0,0) -- (5,0);\n\\fill[pattern=north east lines] (-0.3,-0.6) rectangle (0,0.6);\n\\draw (0,-0.6) -- (0,0.6);\n\\draw[->,very thick] (5,1.2) node[above]{$P = 5$ kN} -- (5,0.05);\n\\draw[|<->|] (0,-0.9) -- (5,-0.9) node[midway, below]{$L = 3$ m};",
    "respuesta": "El momento máximo está en el empotramiento:\n\\( M_{max} = P L = 5 \\times 3 = 15\\ \\text{kN·m} \\)",
    "fuente": "Beer & Johnston, Mecánica de Materiales"
  }
]

Ahora convierte los siguientes problemas a ese JSON. Devuelve SOLO el JSON:

<<< PEGA AQUÍ TUS PROBLEMAS >>>
```

---

## Notas

- Sirve para **cualquier asignatura** (física, cálculo, química…), no solo mecánica de sólidos: cambia los temas del ejemplo si quieres.
- Puedes pasarle varios problemas a la vez; la IA los pondrá todos en la misma lista.
- El intérprete dibuja casi todo el TikZ habitual (nodos, `calc`, intersecciones, matrices, pgfplots, `stanli` para estructuras y circuitos básicos). La tabla completa está en el [README](README.md).
- Para generar temas completos con teoría de repaso y problemas escalonados, usa la skill [`temas-de-estudio`](skill/temas-de-estudio/SKILL.md).
