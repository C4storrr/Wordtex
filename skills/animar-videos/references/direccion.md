# Dirección: lo que hace que una animación funcione

Vale para los cinco motores. Los nombres exactos de las claves están en la guía de cada uno.

## Estructura

- **Los dos primeros segundos** ya muestran algo raro, una pregunta o un problema. Nada de saludos ni de un título quieto. El primer cuadro es la miniatura.
- **Una idea por escena.** Si una escena necesita dos frases largas, son dos escenas.
- **Gancho → complicación → giro → cierre que responde al gancho.** Si el final enlaza con el principio, la gente lo ve dos veces.
- Se dicen unas 2,5 palabras por segundo: 30 segundos son unas 75 palabras; un minuto, unas 150. Léelo en voz alta.
- Escribe los números como se dicen. Los datos, solo los que te dieron o puedes comprobar, con su fuente en pantalla.

Reparto del tiempo. Al alargar un video crece el cuerpo; el gancho sigue durando un segundo.

| Parte | Corto (20 s) | Explicación | Qué tiene que pensar quien mira |
|---|---|---|---|
| Gancho | 0–1 s | — | «¿Qué es esto?» |
| Promesa o problema | 1–4 s | 20 % | «Me pasa / quiero saberlo» |
| Cuerpo | 4–17 s | 45 %: uno a tres pasos, el más lento del video | «Ah, así funciona» |
| Respuesta y cierre | 17–20 s | 20 %: se queda quieto un momento | «Lo cuento» o lo vuelve a ver |

## Ritmo y planos

- En vertical, algo nuevo cada 2 a 4 segundos: plano, gesto, objeto o texto. En horizontal, cada 4 o 5. Que los intervalos no sean iguales: el compás fijo se nota y aburre.
- Alterna abierto → medio → cerca. Dos planos seguidos del mismo tamaño y ángulo parecen un salto.
- Quien habla o actúa ocupa el centro. En vertical cabe poco a lo ancho: junta a los personajes o ponlos en profundidad.
- Movimientos de cámara suaves y con motivo.
- Los textos van arriba o en el tercio alto; los subtítulos ocupan abajo. Pocas palabras: lo que ya dice la voz no se repite en un rótulo.

## Movimiento y cortes

- **Anticipación y remate**: antes de saltar, golpear o lanzar, un gesto corto hacia atrás; después, algo se sigue moviendo un instante. Sin eso parece de cartón.
- **Causa y efecto**: cada cosa que entra la trae algo (un empujón, una palabra, un golpe de cámara). Lo que aparece porque sí parece un error.
- Nada se menea sin motivo mientras alguien habla: el movimiento de fondo le roba la mirada.
- **Cortes con motivo**: en mitad de una acción (empieza en un plano, termina en el siguiente), de una forma a otra parecida o con un barrido de cámara en la misma dirección que el movimiento. El corte seco sirve para la sorpresa.
- Antes del golpe más fuerte, medio segundo de quietud y de silencio; el golpe va en la pausa antes de la frase que lo nombra.

## Subtítulos y sonido

- Con voz, subtítulos siempre: casi todos ven sin sonido. De una a tres palabras a la vez en historias rápidas; grupos más largos solo si se cuenta con calma.
- Sin voz, nada de franja de subtítulos: solo la palabra clave dentro de la imagen.
- La música va unos 10 a 12 dB por debajo de la voz. Un solo momento más fuerte, en la respuesta, con un silencio corto justo antes.

## Imagen

- **Contraste entre figura y fondo**: ropa clara sobre fondo oscuro o al revés. Es el fallo que más se ve en las hojas de contacto.
- De noche hacen falta luces concretas (farolas, ventanas, una lámpara). Oscuro no es negro: si la revisión dice «casi negro», acerca una luz o adelanta el corte.
- Llena el fondo lo justo para que se reconozca el lugar. Un suelo vacío hasta el horizonte parece un error.
- Distingue a los personajes por silueta y color, no solo por la cara. Varía edad, piel, pelo y ropa entre quienes pasan por el fondo.

## Errores que ya pasaron

| Se ve | Causa y arreglo |
|---|---|
| Un personaje tapa a otro o al texto | Están en la misma línea de la cámara: separa posiciones o gira la cámara 20° o 30° |
| Personaje de espaldas o mirando a la nada | El `giro` cambia de sentido según el motor: revisa «Medidas» o «Dónde poner las cosas», o usa «mira a…» |
| Manos vacías o un objeto flotando | El objeto va en la clave de la mano (`tiene`, `lleva`), no como pieza suelta |
| Tres miniaturas iguales | Cámara quieta y nadie actúa: añade un corte, un gesto o un movimiento |
| Subtítulos y voz se separan | El texto de `dice` no es exactamente lo grabado |
| Un efecto llega tarde o temprano | Tiempo puesto en segundos sueltos: átalo a la palabra o al final del movimiento |
| La escena abre vacía (pizarra) | Todo espera a una palabra que se dice tarde: el primer elemento, con `"desde": 0`; o `"entra": "sigue"` para no borrar |
| Escena de solo texto | Parece una diapositiva: que un dibujo muestre la idea y el texto solo la nombre |
| Dibujos sin color (pizarra) | `color` es la tiza del trazo; el interior se pinta con `relleno` |
| Un menú, panel o cartel tapa una cara (retro3d) | La revisión lo avisa con el segundo: `"pos": "arriba"` o `"abajo"`, o cambia el plano o la altura de la cámara |
| El subtítulo tapa la boca (bloques) | En planos `cara` y `cerca`, baja los subtítulos: `"subtitulos": { "modo": "grupo", "y": 0.74 }` |
| Pupitres o muebles delante de los personajes | Acércalos a la pared del fondo. En `salon` (bloques), `z` cerca de −1.9 |
| Letrero cortado | Texto demasiado largo: dos o tres palabras por letrero |
| La cámara montada o fija no cambia de tamaño con `ancho` (retro3d) | Con `ojo`, el encuadre se abre o se cierra con `lente` |

## Recrear la escena de un video

1. Saca cuadros con ffmpeg (`ffmpeg -i video.mp4 -vf "fps=2,scale=480:-1,tile=5x4" hoja_%02d.jpg`) y míralos todos. Anota los cortes al décimo de segundo: `ffmpeg -i video.mp4 -vf "select='gt(scene,0.3)',showinfo" -f null -`.
2. Por plano, apunta: tamaño, ángulo, movimiento, quién está y dónde, luz y colores dominantes, textos y cuándo salen.
3. Copia **la técnica**: duración de cada plano, encuadre, luz y ritmo. Los personajes, diálogos, letreros y marcas se hacen propios. Omite marcas de agua y cierres de la plataforma, y nunca reproduzcas la cara de una persona real.
4. Escribe una escena por plano con esas duraciones, saca con `ver` los mismos segundos del original y compáralos lado a lado.
5. Al entregar, di qué coincide y qué cambiaste.
