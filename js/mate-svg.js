// Fórmulas como trazos SVG para los diagramas.
//
// La página ya usa MathJax con salida CHTML (HTML + fuentes web) para los enunciados. Dentro de un SVG eso obliga a
// usar <foreignObject>, que Safari coloca mal y que no se puede medir hasta estar pintado. Aquí se carga, solo si algún
// diagrama tiene fórmulas, la salida SVG de la misma versión de MathJax: devuelve los trazos de cada fórmula con su
// ancho, altura y profundidad exactos, que es justo lo que necesita el motor para colocar los nodos como LaTeX.

let documento = null;
let promesa = null;
const cache = new Map();

const esperar = (cond, ms) => new Promise((ok) => {
  const t0 = Date.now();
  const mirar = () => { if (cond()) ok(true); else if (window.__mathFallo || Date.now() - t0 > ms) ok(false); else setTimeout(mirar, 60); };
  mirar();
});

/** Prepara el compositor. Resuelve true si se pueden componer fórmulas; false si MathJax no está disponible. */
export function prepararMate() {
  if (documento) return Promise.resolve(true);
  if (!promesa) {
    promesa = (async () => {
      if (!(await esperar(() => !!(window.MathJax && window.MathJax.tex2chtml && window.MathJax.loader), 20000))) return false;
      const MJ = window.MathJax;
      await MJ.loader.load('output/svg');
      await MJ.loader.load('output/svg/fonts/tex');
      const { SVG } = MJ._.output.svg_ts;
      const { TeX } = MJ._.input.tex_ts;
      const { mathjax } = MJ._.mathjax;
      const salida = new SVG({ fontCache: 'none', scale: 1, font: MJ.config.svg?.font || new MJ._.output.svg.fonts.tex_ts.TeXFont(), mtextInheritFont: false, unknownFamily: "'TikZ LM','Latin Modern Roman',serif" });
      const entrada = new TeX({ ...(MJ.config.tex || {}) });
      documento = mathjax.document(document, { InputJax: entrada, OutputJax: salida });
      return true;
    })().catch((e) => { console.warn('Fórmulas de los diagramas:', e); promesa = null; return false; });
  }
  return promesa;
}

/** Fórmula → { w, alto, prof, svg } en em (svg en milésimas de em, línea base en y=0), o null si no se puede. */
export function mateSvg(tex, display = false) {
  if (!documento) return null;
  const clave = (display ? 'D' : 'T') + tex;
  if (cache.has(clave)) return cache.get(clave);
  let r = null;
  try {
    const nodo = documento.convert(tex, { display, em: 16, ex: 8, containerWidth: 1e6 });
    const svg = nodo.querySelector ? nodo.querySelector('svg') : null;
    const vb = svg && (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
    if (vb && vb.length === 4 && vb.every(Number.isFinite)) {
      const error = svg.querySelector('[data-mjx-error]');
      if (!error) {
        svg.querySelectorAll('a').forEach((a) => a.replaceWith(...a.childNodes));
        r = { w: vb[2] / 1000, alto: -vb[1] / 1000, prof: (vb[1] + vb[3]) / 1000, svg: svg.innerHTML.replace(/\s(?:data-[a-z-]+|aria-[a-z]+|class|focusable|role)="[^"]*"/g, '') };
      }
    }
  } catch (e) { console.warn('Fórmula no compuesta:', tex, e); }
  if (cache.size > 3000) cache.clear();
  cache.set(clave, r);
  return r;
}
