---
name: temas-de-estudio
description: Genera temas de estudio con teoría de repaso, problemas resueltos paso a paso y figuras TikZ, en el JSON que lee la página «Banco de problemas» (Wordtex). Úsala siempre que pidan crear, ampliar o completar un tema, banco de problemas, taller, guía de ejercicios o repaso para un parcial de cualquier asignatura; convertir apuntes, fotos, PDF o parciales en problemas del banco; o añadir o arreglar figuras TikZ de esa página, aunque no mencionen el JSON.
---

# Temas de estudio con problemas

El resultado es uno o varios archivos `.json` que el estudiante sube a su página y estudia ahí: ve el enunciado con su figura, intenta resolverlo y luego abre la respuesta. Dos cosas lo arruinan: un resultado numérico equivocado y una figura que contradice el enunciado. Por eso los números se calculan con código y las figuras se miran antes de entregar.

`SK` es la carpeta de esta skill.

## 1. Alcance

Saca de la conversación (y de lo que hayan adjuntado) la asignatura, los temas, el nivel y la cantidad. Solo pregunta si no se sabe **qué tema** es; para lo demás usa estos valores y dilo al entregar:

- 8 tarjetas por tema: 2 de teoría y 6 problemas (2 baja, 3 media, 1 alta).
- Nivel universitario, unidades SI, español, notación del material del curso si lo hay.

Si hay material (apuntes, parcial, programa), manda sobre lo que tú harías: usa su notación, su convención de signos y su nivel. Las normas y tablas (NSR‑10, HCM, INVIAS, AASHTO…) cambian: cita edición y artículo solo si los tienes delante o los has consultado; si no, da el valor como dato del enunciado.

## 2. Plan

Antes de escribir, haz la lista de lo que hay que **saber hacer** en el tema (de 4 a 8 habilidades: «trazar el diagrama de cortante», «elegir el factor integrante») y asigna cada tarjeta a una. Así el tema queda cubierto y no salen seis variaciones del mismo ejercicio con otros números.

- **Teoría**: el banco no tiene un campo de teoría, así que va como pregunta de repaso, que además se estudia mejor. El enunciado pregunta («¿Cuándo es válida \( \sigma = My/I \) y qué significa cada término?») y la respuesta es un resumen de 5 a 12 líneas con fórmulas, condiciones de validez y el error típico.
- **Baja**: una idea, uno o dos pasos.
- **Media**: varios pasos, o hay que elegir el método.
- **Alta**: combina ideas, da los datos de forma indirecta o pide interpretar o diseñar. No es una media con cuentas más largas.

Ordena las tarjetas como se estudiarían: teoría, luego de baja a alta.

## 3. Escribir y resolver

Enunciado autocontenido: todos los datos con unidades, qué se pide y, si importa, la convención de signos. Debe poder resolverse sin la figura o decir «como muestra la figura».

Respuesta: planteamiento → ecuación → sustitución → resultado con unidades, una idea por línea. Termina con una comprobación breve cuando exista (equilibrio, unidades, caso límite). Resultados con 3 cifras significativas.

Calcula todo en Python (`sympy`, `numpy` o aritmética) en el mismo guion que arma el JSON, y mete los valores en el texto desde las variables en vez de copiarlos. Para lo que se pueda, comprueba por un segundo camino: suma de momentos en otro punto, sustituir la solución en la EDO, integrar numéricamente. Elige datos que den resultados realistas (una viga no trabaja a 900 MPa).

En `fuente` pon «Elaboración propia», salvo que el problema venga de un material que tengas delante: entonces cita ese material. No atribuyas a un libro un problema que has escrito tú; el estudiante lo buscará ahí. Si te piden problemas «de» un libro que no tienes, escríbelos originales con ese estilo.

## 4. Figuras

Pon figura cuando la geometría, las cargas o una gráfica formen parte del problema; en vigas, cerchas, cuerpos libres, perfiles de suelo, circuitos o vías, casi siempre. `diagrama` lleva solo los datos; lo que se calcula (reacciones, cortante y momento, círculo de Mohr) va en `diagrama_respuesta`, para no regalar la solución.

La página no usa LaTeX, sino un intérprete propio. **Lee `references/tikz.md` antes de dibujar**: dice qué entiende y trae recetas comprobadas para copiar y adaptar.

Dibuja a escala con los datos y toma las coordenadas de las mismas variables que el cálculo.

## 5. Armar el archivo

Usa `scripts/armar.py`, que escapa el JSON por ti. Escribir a mano `\\frac` dentro de un JSON acaba en caracteres rotos.

```python
import sys; sys.path.insert(0, f'{SK}/scripts')
from armar import Banco, con

b = Banco('Resistencia de materiales')
t = b.tema('Flexión en vigas')

t.teoria(r'¿Qué hipótesis exige \( \sigma = \dfrac{M y}{I} \)?',
         r'''Se cumple si:
• las secciones planas siguen planas,
• el material es elástico lineal y …''')

L, w = 6, 12                                    # m, kN/m
M = w*L**2/8
assert abs(M - (w*L/2*L/2 - w*L/2*L/4)) < 1e-9  # segundo camino
v = dict(L=L, w=w, M=f'{M:.1f}')
t.problema('baja',
    con(r'Una viga simplemente apoyada de \( @L@\ \text{m} \) soporta \( w = @w@\ \text{kN/m} \). Halle el momento máximo.', **v),
    con(r'''Por simetría, el máximo está en el centro:
\[ M_{\max} = \frac{w L^2}{8} = \frac{@w@\,(@L@)^2}{8} = @M@\ \text{kN·m} \]''', **v),
    diagrama=con(VIGA, **v), etiquetas=['viga', 'momento máximo'])

b.guardar('salida')
```

`con()` cambia cada `@nombre@` por su valor, en textos y figuras, y falla si olvidas alguno. En el texto funcionan `\( … \)`, `\[ … \]` y los saltos de línea; no hay Markdown ni tablas (usa líneas con «•»). El formato completo y sus límites están en `references/formato.md`.

## 6. Revisar

```bash
node $SK/scripts/validar.mjs salida/archivo.json --salida revision
```

Comprueba el formato, que MathJax entienda cada fórmula, que el motor de la página dibuje cada figura sin avisos y que ninguna línea o etiqueta pise a otra. Corrige todos los errores y repite.

Luego **abre las imágenes de `revision/laminas/`** y compara cada figura con su enunciado: ¿las cargas, cotas y apoyos son los del texto?, ¿se lee todo?, ¿`diagrama` adelanta algún resultado? El programa no puede saberlo. Los avisos de choque son indicios: míralos en la imagen y decide.

Por último relee cada respuesta como si corrigieras un parcial.

## 7. Entregar

Entrega el archivo que toca, no todos:

- **La asignatura ya existe en su página, o es un solo tema** → el `.json` de cada tema. Se abre el tema y se arrastra el archivo a la zona de subida. (El tema abierto manda: reemplaza el campo `tema`.)
- **Asignatura nueva con varios temas** → `…-completa.json`, con «Importar respaldo» en la página principal. Crea una asignatura nueva; no se mezcla con una que ya exista con el mismo nombre.

Di en pocas líneas qué cubre, los supuestos que tomaste y cualquier dato que convenga contrastar con el curso. Si no puedes entregar archivos, da el JSON en un bloque de código para pegarlo en «Generar con IA».

Sin terminal para ejecutar código, sigue los mismos pasos a mano, duplica cada barra invertida del JSON, limita las figuras a las recetas y avisa de que no se comprobaron.
