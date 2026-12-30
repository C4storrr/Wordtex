# Figuras TikZ para el Banco de problemas

La página convierte TikZ a SVG con su propio intérprete. Sigue las medidas de PGF, así que lo que se ve bien en LaTeX se ve igual. `validar.mjs` usa ese mismo motor: la imagen que genera es la que verá el estudiante.

1. [Reglas](#reglas) · 2. [Qué entiende](#qué-entiende) · 3. [Recetas](#recetas): [viga](#viga-con-cargas) · [cortante y momento](#cortante-y-momento) · [stanli](#estructuras-con-stanli) · [cercha](#cercha) · [cuerpo libre en un plano](#plano-inclinado-y-cuerpo-libre) · [masa-resorte](#masa-resorte-amortiguador) · [Mohr](#círculo-de-mohr) · [sección](#sección-transversal) · [estratos](#perfil-de-suelo) · [curva con ejes](#curva-experimental) · [escala logarítmica](#escala-logarítmica) · [región o área](#región-entre-curvas) · [campo de pendientes](#campo-de-pendientes) · [vía](#vía) · [poligonal](#poligonal) · [circuito](#circuito) · [3D](#ejes-en-3d) · [diagrama de flujo](#diagrama-de-flujo)

## Reglas

- **De 6 a 12 cm de ancho.** En pantalla se encoge lo que no cabe, y con ello el texto. Con longitudes reales (una viga de 14 m) usa `x=0.6cm` en las opciones; `scale` también sirve y no cambia el tamaño del texto.
- **Proporciones reales.** Si el tramo AB mide el doble que BC, que se vea.
- **Nada encima del texto.** Coloca con `above`, `below left=2pt`, o pon `fill=white` en las cotas. Los nodos `midway` sobre una línea necesitan un lado o fondo.
- **Cotas fuera de la pieza**, a 0.8 cm o más, con `|<->|`. Las cotas parciales más cerca que la total.
- **Colores con significado**: cargas en rojo o azul, reacciones en `green!50!black`, geometría en negro. Una figura solo en negro se adapta al modo oscuro; una de color sale sobre fondo blanco. Las dos se leen bien.
- **Números como en el enunciado**: mismas unidades, mismos nombres de puntos.
- No dibujes la solución en `diagrama`.
- `diagrama` admite el interior del `tikzpicture`, el bloque completo (necesario para opciones generales) o varios bloques, que salen uno debajo de otro.

## Qué entiende

No hace falta `\usetikzlibrary`.

| | |
|---|---|
| Caminos | `--`, `-\|`, `\|-`, `rectangle`, `circle`, `ellipse`, `arc (0:90:1)`, `grid`, `.. controls ..`, `to[out=,in=]`, `to[bend left]`, `edge`, `plot`, `cycle`, `\clip`, `\shade` |
| Coordenadas | `(30:2)`, `++(1,0)`, `(A \|- B)`, `($(A)!0.5!(B)$)`, `($(A)!1cm!90:(B)$)`, proyección `($(A)!(P)!(B)$)`, `name path` + `name intersections={of=a and b, by=P}` |
| Nodos | `right=of a`, `label=`, `pin=`, `sloped`, `pos=`, `align=center` con `\\`, `text width=`, `fit=`, `\matrix [matrix of nodes]` |
| Formas | `circle`, `ellipse`, `diamond`, `regular polygon`, `trapezium`, `star`, `cylinder`, `cloud` |
| Flechas | `>=Stealth`, `-{Latex[length=3mm]}`, `<->`, `\|<->\|`, `shorten >=2pt` |
| Tramas | `pattern=north east lines`, `north west lines`, `crosshatch`, `dots`, `bricks`, `pattern color=` |
| Decoraciones | `coil`, `zigzag`, `snake`, `brace` (con `mirror`, `raise=`), `markings` |
| Cálculo | `\foreach`, `\pgfmathsetmacro`, `\newcommand`, `\ifthenelse`, `\def` |
| Ángulos | `\pic[draw, "$\theta$", angle radius=8mm, angle eccentricity=1.4] {angle = A--B--C}` (de A a C en sentido antihorario; los tres deben ser `\coordinate`), `{right angle = A--B--C}` |
| Gráficas | `axis`, `semilogxaxis`, `semilogyaxis`, `loglogaxis`; `\addplot {…}`, `coordinates`, `ybar`, `y dir=reverse`, `fill between`, `\addplot3[surf]`, leyendas |
| Estructuras | stanli: `\point \beam \support \hinge \load \lineload \dimensioning \notation \internalforces` |
| Circuitos | `to[R=$R$]`, `L`, `C`, `V`, `I`, `battery1`, `D`, `lamp`, `switch`, `ammeter`, `voltmeter`, `*-*`, `node[ground]` |

No entiende: archivos externos, `gnuplot`, `\includegraphics`, `\graph`, `groupplots`, paquetes no listados. En `axis` y `\addplot` los ángulos van en grados: `sin(deg(x))`.

## Recetas

Todas están comprobadas. Cópialas y cambia los datos.

### Viga con cargas

```tikz
\begin{tikzpicture}[>=Stealth]
\draw[very thick] (0,0) -- (8,0);
% apoyo fijo en A
\draw[fill=gray!20] (0,0) -- (-0.3,-0.5) -- (0.3,-0.5) -- cycle;
\draw (-0.5,-0.5) -- (0.5,-0.5);
\fill[pattern=north east lines] (-0.5,-0.7) rectangle (0.5,-0.5);
% apoyo móvil en B
\draw[fill=white] (6,-0.2) circle (0.2);
\draw (5.6,-0.4) -- (6.4,-0.4);
\fill[pattern=north east lines] (5.6,-0.6) rectangle (6.4,-0.4);
% cargas
\foreach \x in {0,0.5,...,4} \draw[->,blue] (\x,1) -- (\x,0.05);
\draw[blue] (0,1) -- (4,1) node[midway,above]{$w = 20\,\text{kN/m}$};
\draw[->,red,very thick] (8,1.3) node[above]{$P = 15\,\text{kN}$} -- (8,0.05);
\node[above left] at (0,0) {$A$};
\node[below right] at (6.2,0) {$B$};
\node[right] at (8,0) {$C$};
\draw[|<->|] (0,-1.2) -- (4,-1.2) node[midway,fill=white]{$4\,\text{m}$};
\draw[|<->|] (4,-1.2) -- (6,-1.2) node[midway,fill=white]{$2\,\text{m}$};
\draw[|<->|] (6,-1.2) -- (8,-1.2) node[midway,fill=white]{$2\,\text{m}$};
\end{tikzpicture}
```

Empotramiento: `\draw[thick] (0,-0.7) -- (0,0.7); \fill[pattern=north east lines] (-0.25,-0.7) rectangle (0,0.7);`. Carga triangular: `\foreach \x in {0.5,1,...,4} \draw[->,blue] (\x,{\x/4*1.2}) -- (\x,0.05); \draw[blue] (0,0) -- (4,1.2);`. Momento: `\draw[->,red,very thick] (4.4,-0.4) arc (-45:225:0.55);`.

### Cortante y momento

Para `diagrama_respuesta`. Los dos diagramas comparten la escala horizontal; la vertical se ajusta para que cada uno mida entre 1.5 y 2.5 cm.

```tikz
\begin{tikzpicture}[>=Stealth]
% V en kN, escala 1 cm = 20 kN
\begin{scope}
\draw[fill=blue!15, draw=blue, thick] (0,0) -- (0,1.8) -- (6,-1.8) -- (6,0) -- cycle;
\draw[->] (0,0) -- (6.8,0) node[right]{$x$};
\node[left] at (0,1.8) {$36$};
\node[right] at (6,-1.8) {$-36$};
\node[left] at (-0.2,0) {$V$ (kN)};
\end{scope}
% M en kN·m, escala 1 cm = 27 kN·m
\begin{scope}[yshift=-4.6cm]
\draw[fill=red!12, draw=red, thick] plot[domain=0:6, samples=50] (\x,{(36*\x-6*\x*\x)/27}) -- cycle;
\draw[->] (0,0) -- (6.8,0) node[right]{$x$};
\draw[dashed] (3,2) -- (3,0) node[below]{$3\,\text{m}$};
\node[above] at (3,2) {$M_{\max} = 54$};
\node[left] at (-0.2,0) {$M$ (kN$\cdot$m)};
\end{scope}
\end{tikzpicture}
```

### Estructuras con stanli

Más corto que dibujar los apoyos a mano; bueno para pórticos.

```tikz
\begin{tikzpicture}
\point{a}{0}{0}; \point{b}{0}{3}; \point{c}{5}{3}; \point{d}{5}{0};
\beam{1}{a}{b}; \beam{1}{b}{c}; \beam{1}{c}{d};
\support{3}{a}; \support{1}{d};
\lineload{1}{b}{c}[0.8][0.8];
\load{1}{b}[180];
\notation{1}{a}{$A$}[above left]; \notation{1}{d}{$D$}[above right];
\node[above] at (2.5,4.1) {$w = 8\,\text{kN/m}$};
\node[above] at (-0.9,3.05) {$H = 10\,\text{kN}$};
\dimensioning{1}{a}{d}{-1.3}[$5\,\text{m}$];
\dimensioning{2}{a}{b}{-2.2}[$3\,\text{m}$];
\end{tikzpicture}
```

`\support`: 1 articulado, 2 móvil, 3 empotrado (con `[giro]`). `\load{1}{p}[ángulo]` es una fuerza y `\load{2}{p}` un momento.

### Cercha

```tikz
\begin{tikzpicture}[scale=1.1]
\coordinate (A) at (0,0); \coordinate (B) at (2,0); \coordinate (C) at (4,0); \coordinate (D) at (6,0);
\coordinate (E) at (1,1.8); \coordinate (F) at (3,1.8); \coordinate (G) at (5,1.8);
\draw[thick] (A) -- (D) -- (G) -- (E) -- cycle (E) -- (B) -- (F) -- (C) -- (G);
\draw (A) -- ++(-0.25,-0.45) -- ++(0.5,0) -- cycle;
\draw (D) ++(0,-0.2) circle (0.14);
\draw (5.7,-0.35) -- (6.3,-0.35);
\foreach \p/\pos in {A/left, B/below left, C/below right, D/right, E/above, F/above, G/above}
  \filldraw[fill=white] (\p) circle (2pt) node[\pos=3pt] {$\p$};
\draw[->, >=Latex, red, very thick] (2,-0.12) -- (2,-1.2) node[below] {$30\,\text{kN}$};
\draw[->, >=Latex, red, very thick] (4,-0.12) -- (4,-1.2) node[below] {$45\,\text{kN}$};
\end{tikzpicture}
```

### Plano inclinado y cuerpo libre

```tikz
\begin{tikzpicture}[>=Stealth, scale=1.2]
\def\ang{30}
\coordinate (O) at (0,0); \coordinate (P) at (5,0); \coordinate (Q) at (5,{5*tan(\ang)});
\draw[thick, fill=gray!15] (O) -- (P) -- (Q) -- cycle;
\pic[draw, "$\theta$", angle radius=10mm, angle eccentricity=1.25] {angle = P--O--Q};
\begin{scope}[shift={(\ang:2.5)}, rotate=\ang]
  \draw[fill=orange!40] (0,0) rectangle (1.2,0.8);
  \node at (0.25,0.55) {$m$};
  \draw[->,thick,blue] (0.6,0.8) -- (0.6,2) node[above] {$\vec{N}$};
  \draw[->,thick,red] (0,0.1) -- (-1,0.1) node[above left] {$\vec{f}_r$};
  \coordinate (G) at (0.6,0.4);
\end{scope}
\fill (G) circle (1.2pt);
\draw[->,thick] (G) -- ++(0,-1.6) node[right] {$m\vec{g}$};
\end{tikzpicture}
```

Las fuerzas del cuerpo libre suelen ser parte de la solución: déjalas para `diagrama_respuesta`.

### Masa, resorte, amortiguador

```tikz
\begin{tikzpicture}[>=Latex]
\fill[pattern=north east lines] (-0.3,0) rectangle (0,2); \draw[thick] (0,0) -- (0,2);
\draw[thick] (0,0) -- (7,0);
\draw (0,1.4) -- (0.5,1.4);
\draw[decorate, decoration={coil, aspect=0.6, segment length=2mm, amplitude=2mm}] (0.5,1.4) -- (3,1.4);
\draw (3,1.4) -- (3.5,1.4);
\node[above] at (1.75,1.6) {$k$};
\draw (0,0.6) -- (1.5,0.6) (1.5,0.35) -- (1.5,0.85) (1.3,0.35) -- (1.9,0.35) (1.3,0.85) -- (1.9,0.85);
\draw (1.7,0.45) -- (1.7,0.75) (1.7,0.6) -- (3.5,0.6);
\node[below] at (2.6,0.6) {$c$};
\draw[thick, fill=blue!20] (3.5,0.2) rectangle (5,1.8) node[midway] {$m$};
\draw (3.8,0.1) circle (0.1) (4.7,0.1) circle (0.1);
\draw[->, red, very thick] (5,1) -- (6.4,1) node[right] {$F(t)$};
\draw[|->] (4.25,2.2) -- (5.5,2.2) node[right] {$x$};
\end{tikzpicture}
```

### Círculo de Mohr

Escala: 1 cm = 20 MPa. Calcula el centro y el radio antes.

```tikz
\begin{tikzpicture}[>=Stealth]
\draw[->] (-1.6,0) -- (5.2,0) node[right] {$\sigma$ (MPa)};
\draw[->] (0,-2.9) -- (0,2.9) node[above] {$\tau$ (MPa)};
\draw[blue, thick] (1.25,0) circle (2.5);
\coordinate (C) at (1.25,0); \coordinate (X) at (2.75,2); \coordinate (Y) at (-0.25,-2); \coordinate (S) at (3.75,0);
\draw[dashed] (X) -- (Y);
\filldraw[red] (X) circle (1.8pt) node[above right] {$X(55,\,40)$};
\filldraw[red] (Y) circle (1.8pt) node[below left] {$Y(-5,\,-40)$};
\filldraw (C) circle (1.5pt) node[below right] {$C$};
\node[below right] at (S) {$\sigma_1 = 75$};
\node[below left] at (-1.25,0) {$\sigma_2 = -25$};
\pic[draw, ->, "$2\theta_p$", angle radius=8mm, angle eccentricity=1.5] {angle = S--C--X};
\end{tikzpicture}
```

### Sección transversal

```tikz
\begin{tikzpicture}[>=Stealth, x=0.03cm, y=0.03cm]
\draw[thick, fill=gray!25] (0,0) -- (40,0) -- (40,120) -- (95,120) -- (95,150) -- (-55,150) -- (-55,120) -- (0,120) -- cycle;
\draw[dash dot, red] (-75,95) -- (115,95) node[right] {eje neutro};
\draw[|<->|] (-55,170) -- (95,170) node[midway, fill=white] {150};
\draw[|<->|] (0,-20) -- (40,-20) node[midway, below] {40};
\draw[|<->|] (-85,0) -- (-85,120) node[midway, left] {120};
\draw[|<->|] (-85,120) -- (-85,150) node[midway, left] {30};
\node[below right] at (45,-5) {medidas en mm};
\end{tikzpicture}
```

### Perfil de suelo

```tikz
\begin{tikzpicture}[>=Stealth]
\fill[brown!25] (0,0) rectangle (7,-1.5);
\fill[pattern=dots, pattern color=brown!80!black] (0,0) rectangle (7,-1.5);
\fill[gray!25] (0,-1.5) rectangle (7,-3.5);
\fill[pattern=north west lines, pattern color=gray] (0,-1.5) rectangle (7,-3.5);
\fill[pattern=crosshatch] (0,-3.5) rectangle (7,-3.9);
\draw[thick] (0,0) -- (7,0);
\draw (0,-1.5) -- (7,-1.5) (0,-3.5) -- (7,-3.5);
\draw[blue, dashed, thick] (0,-1) -- (7,-1) node[right] {NF};
\draw[blue] (6.5,-1) -- (6.35,-0.75) -- (6.65,-0.75) -- cycle;
\node[fill=white, inner sep=2pt] at (3,-0.5) {Arena: $\gamma = 17\,\text{kN/m}^3$};
\node[fill=white, inner sep=2pt] at (3,-2.5) {Arcilla: $\gamma_{sat} = 19\,\text{kN/m}^3$};
\node[right] at (7,-3.7) {Roca};
\draw[|<->|] (-0.4,0) -- (-0.4,-1.5) node[midway,left] {1.5 m};
\draw[|<->|] (-0.4,-1.5) -- (-0.4,-3.5) node[midway,left] {2.0 m};
\end{tikzpicture}
```

### Curva experimental

```tikz
\begin{tikzpicture}
\begin{axis}[width=9cm, height=6.5cm, xlabel={Humedad $w$ (\%)}, ylabel={$\gamma_d$ (kN/m$^3$)}, grid=major, xmin=6, xmax=20, ymin=16, ymax=19]
\addplot[mark=*, blue, thick, smooth] coordinates {(8,16.8) (10,17.6) (12,18.3) (14,18.1) (16,17.4) (18,16.6)};
\draw[dashed, red] (axis cs:12.6,16) -- (axis cs:12.6,18.35);
\node[red, right] at (axis cs:12.7,16.3) {$w_{opt}$};
\end{axis}
\end{tikzpicture}
```

Perfiles con la profundidad hacia abajo: `y dir=reverse, axis x line*=top`.

### Escala logarítmica

```tikz
\begin{tikzpicture}
\begin{semilogxaxis}[width=10cm, height=6.5cm, x dir=reverse, xlabel={Abertura del tamiz (mm)}, ylabel={Pasa (\%)}, xmin=0.05, xmax=100, ymin=0, ymax=100, grid=both, log ticks with fixed point]
\addplot[blue, thick, mark=*] coordinates {(50,100) (25,92) (9.5,71) (4.75,55) (2,38) (0.425,18) (0.075,6)};
\end{semilogxaxis}
\end{tikzpicture}
```

### Región entre curvas

```tikz
\begin{tikzpicture}
\begin{axis}[width=8cm, height=6.5cm, axis lines=middle, xlabel={$x$}, ylabel={$y$}, xmin=-0.5, xmax=2.8, ymin=-0.5, ymax=5, samples=60]
\addplot[name path=f, blue, thick, domain=0:2.2] {x^2};
\addplot[name path=g, red, thick, domain=0:2.4] {2*x};
\addplot[gray!30] fill between[of=f and g, soft clip={domain=0:2}];
\node[blue, left] at (axis cs:2.05,4.5) {$y=x^2$};
\node[red, left] at (axis cs:0.95,2.2) {$y=2x$};
\end{axis}
\end{tikzpicture}
```

### Campo de pendientes

Para \( y' = x - y \); cambia la función dentro de `atan`.

```tikz
\begin{tikzpicture}[>=Stealth]
\draw[->] (-2.6,0) -- (2.8,0) node[right] {$x$};
\draw[->] (0,-2.6) -- (0,2.8) node[above] {$y$};
\foreach \x in {-2.25,-1.75,...,2.25} \foreach \y in {-2.25,-1.75,...,2.25} {
  \pgfmathsetmacro{\a}{atan(\x-\y)}
  \draw[gray, rotate around={\a:(\x,\y)}] (\x-0.17,\y) -- (\x+0.17,\y);
}
\draw[blue, very thick] plot[domain=-0.95:2.5, samples=60] (\x,{\x-1+exp(-\x)});
\end{tikzpicture}
```

### Vía

```tikz
\begin{tikzpicture}[>=Stealth]
\fill[gray!55] (0,0) rectangle (9,2.4);
\draw[white, very thick, dashed] (0,1.2) -- (9,1.2);
\draw[yellow, thick] (0,0.1) -- (9,0.1) (0,2.3) -- (9,2.3);
\foreach \x/\c in {1/red, 4/blue, 7/green!60!black} {
  \draw[fill=\c!70, rounded corners=2pt] (\x,0.35) rectangle ++(1.2,0.55);
  \draw[->, thick, white] (\x+1.3,0.62) -- ++(0.6,0);
}
\draw[|<->|] (1,-0.35) -- (4,-0.35) node[midway, below] {espaciamiento $s$};
\draw[|<->|] (9.3,0) -- (9.3,1.2) node[midway, right] {3.65 m};
\end{tikzpicture}
```

### Poligonal

```tikz
\begin{tikzpicture}[>=Stealth]
\coordinate (E1) at (0,0); \coordinate (E2) at (5,1); \coordinate (E3) at (6.2,4); \coordinate (E4) at (1.4,4.4);
\draw[thick] (E1) -- (E2) node[midway, sloped, below] {80.25 m} -- (E3) node[midway, sloped, below] {57.60 m} -- (E4) node[midway, sloped, above] {76.03 m} -- cycle;
\foreach \p/\a in {E1/225, E2/-45, E3/45, E4/135}
  \node[regular polygon, regular polygon sides=3, draw, fill=white, inner sep=1.5pt, label=\a:{\p}] at (\p) {};
\coordinate (N) at (0,1.8);
\draw[dashed, ->] (E1) -- (N) node[above] {N};
\pic[draw, <-, "$Az$", angle eccentricity=1.4, angle radius=9mm] {angle = E2--E1--N};
\end{tikzpicture}
```

### Circuito

```tikz
\begin{circuitikz}
\draw (0,3) to[V, l_=$E(t)$] (0,0);
\draw (0,3) to[R, l=$R$] (3,3) to[L, l=$L$] (6,3) to[C, l=$C$] (6,0) -- (0,0);
\draw (0,0) node[ground]{};
\end{circuitikz}
```

En las fuentes `V` el signo + queda en el primer punto del tramo; `l=` pone el rótulo a un lado y `l_=` al otro.

### Ejes en 3D

```tikz
\tdplotsetmaincoords{70}{115}
\begin{tikzpicture}[tdplot_main_coords, >=Stealth, scale=1.1]
\draw[->] (0,0,0) -- (4,0,0) node[below left] {$x$};
\draw[->] (0,0,0) -- (0,4,0) node[right] {$y$};
\draw[->] (0,0,0) -- (0,0,3.5) node[above] {$z$};
\draw[dashed, gray] (3,0,0) -- (3,3,0) -- (0,3,0) (3,3,0) -- (3,3,2.5) (0,0,0) -- (3,3,0);
\draw[->, red, very thick] (0,0,0) -- (3,3,2.5) node[above right] {$\vec{F}$};
\end{tikzpicture}
```

### Diagrama de flujo

```tikz
\begin{tikzpicture}[>=Stealth, node distance=7mm, caja/.style={draw, rounded corners, fill=blue!10, align=center, inner sep=6pt}]
\node[caja] (a) {Leer datos};
\node[draw, diamond, aspect=2, fill=yellow!20, below=of a] (b) {¿$n > 0$?};
\node[caja, below=of b] (c) {Calcular promedio};
\node[caja, right=14mm of b] (d) {Mostrar error};
\draw[->] (a) -- (b);
\draw[->] (b) -- node[right] {sí} (c);
\draw[->] (b) -- node[above] {no} (d);
\end{tikzpicture}
```
