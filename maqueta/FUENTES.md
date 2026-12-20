# De dónde salen las ideas

Se leyó la documentación de estos repositorios en diciembre de 2026. **No se instaló ni se copió código de ninguno**: se tomaron ideas de dirección y animación, y se programaron desde cero para la Maqueta.

| Repositorio | Licencia | Qué aportó aquí |
|---|---|---|
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | Cortes en movimiento (la escena sale acelerando y la otra entra frenando en la misma dirección), acercar y alejar en el corte, curva `empujon`, tiempo de lectura, música que baja con la voz, primer cuadro con imagen, tramos muertos, revisar los cortes en tiras, zona segura del teléfono |
| [cth9191/animate](https://github.com/cth9191/animate) | MIT | Estilo `linea`, muelle `resorte`, olas escalonadas, cortes al pulso (`bpm`, `pulsos`), «algo nuevo cada 2 a 4 segundos», quietud antes del golpe, «la voz es el reloj» y acciones atadas a palabras |
| [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) | MIT | Barras que corren y cambian de puesto, contadores, rótulos de nombre, variar el encuadre, conservar la dirección en pantalla |
| [remotion-dev/skills](https://github.com/remotion-dev/skills) | sin licencia declarada (solo ideas) | Importar `.srt`, sonido dentro del MP4, subtítulos por palabra, duración de cada escena sacada del audio, efectos de sonido en los cortes |
| [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | MIT | Tiempos enlazados (`"lia.fin+0.2"`), escalonado de grupos (`repite`) |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT | Retrasos que se acortan, salidas más rápidas que las entradas |
| [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) | MIT | Peso: estirar y aplastar al caer, anticipación, curvas según el carácter |
| [adithya-s-k/manim_skill](https://github.com/adithya-s-k/manim_skill), [Yusuke710/manim-skill](https://github.com/Yusuke710/manim-skill), [vumichien/manim-skill](https://github.com/vumichien/manim-skill) | MIT, MIT, Apache-2.0 | Señalar con círculo y etiqueta, rutas que se dibujan, cámara por tramos, ritmo de la voz, órbita y cámara 3D, líneas que crecen, pasar de una vista a otra sin cortar |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Un solo momento protagonista por plano |
| [onewave-ai/claude-skills](https://github.com/onewave-ai/claude-skills), [neonwatty/css-animation-skill](https://github.com/neonwatty/css-animation-skill) | MIT | Antes → acción → después |
| [davila7/claude-code-templates](https://github.com/davila7/claude-code-templates) | MIT | Nada nuevo: sus guías de video resumen las mismas herramientas |

## Qué se dejó fuera

- **Las herramientas en sí** (React y Remotion, GSAP, Manim, ffmpeg, Node): obligarían a instalar programas. La Maqueta funciona solo con el navegador.
- **Animación de botones, menús y páginas**: es para interfaces, no para contar historias.
- **Voces y música generadas**: dependen de servicios externos con cuenta. Aquí se carga un audio propio. Los efectos (viento, golpe, papel, brillo) los sintetiza el navegador.
- **Partículas decorativas, temblor constante y fundidos cruzados**: varias de estas guías los desaconsejan y rompen el aspecto de papel.
