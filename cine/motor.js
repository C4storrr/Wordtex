// Cine 3D · el motor realista con lenguaje de cine. Usa el núcleo de retro3d (piezas, personas, escenarios, voz, sonido
// y exportador MP4) con la consola «cine»: 720 píxeles de alto o más, texturas filtradas, personas con más polígonos,
// sombras suaves, caída de luz física, oclusión ambiental, antialiasing y curva de tonos de cine (ACES).
// Encima, el lenguaje de cine de retro3d/lenguaje.js: tomas con nombre, eje y regla de los 180°, paneo, tilt y movimientos.
(function () {
  'use strict';
  const R = window.Retro3D;
  if (!R) return;
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  // lo que cambia frente a retro3d: la consola, la letra y los subtítulos de cine si el guion no dice otra cosa
  function conDefecto(G) {
    if (!obj(G)) return G;
    const g = { ...G };
    if (g.consola == null) g.consola = 'cine';
    else if (obj(g.consola) && g.consola.modelo == null) g.consola = { ...g.consola, modelo: 'cine' };
    if (g.subtitulado == null) g.subtitulado = 'cine';
    if (g.titulo == null) g.titulo = 'Cine 3D';
    return g;
  }
  window.Cine3D = { ...R, compilar: (G, o) => R.compilar(conDefecto(G), o), conDefecto };
})();
