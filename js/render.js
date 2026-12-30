// Renderizado de diagramas y fórmulas.
//
// Los diagramas usan el intérprete TikZ local que ya incluía Wordtex. Genera
// SVG directamente en JavaScript: no depende de TikZJax ni WebAssembly, y
// devuelve avisos para las instrucciones que aproxima o no reconoce. Las
// fórmulas de los diagramas las dibuja MathJax como trazos (mate-svg.js); el
// resto del texto usa Latin Modern, con las mismas medidas que LaTeX.

import { tikzSvg } from '../old/tikz.js?v=2026.12.30-motor2';
import { prepararMate, mateSvg } from './mate-svg.js?v=2026.12.30-motor2';

// ── Adaptación al tema claro/oscuro ──────────────────────────────────────
// Antes los diagramas se invertían con un filtro CSS en modo oscuro, lo que
// alteraba cualquier color con significado. Ahora:
//   · Si el diagrama es solo de tonos neutros (negro, blanco, grises), se
//     reasigna a los colores del tema: el negro pasa a `currentColor`, el
//     blanco al color de fondo y los grises se mezclan entre ambos.
//   · Si usa algún color real (rojo, azul…), NO se toca ningún color y en modo
//     oscuro se muestra sobre un panel claro, de modo que se vea tal como se
//     dibujó.
const esHex6 = /#([0-9a-f]{6})\b/gi;

export function tieneColor(svg) {
  for (const m of svg.matchAll(esHex6)) {
    const n = parseInt(m[1], 16);
    const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 12) return true;
  }
  // \color{red} dentro de una fórmula: MathJax lo escribe con el nombre del color
  return /\b(?:fill|stroke)="(?!none|currentColor|white|black|gray|url)[a-z]+"/i.test(svg);
}

// Devuelve { valor, estilo } para un gris/negro/blanco. `prop` = fill | stroke | color.
function neutro(hex, prop) {
  const v = parseInt(hex.slice(0, 2), 16);
  if (v <= 8) return { valor: 'currentColor', estilo: '' };
  if (v >= 247) return { valor: '#' + hex, estilo: prop + ':var(--surface)' };
  const pct = Math.round((1 - v / 255) * 100);
  return { valor: '#' + hex, estilo: prop + ':color-mix(in srgb,var(--text) ' + pct + '%,var(--surface))' };
}

function adaptarEtiqueta(tag) {
  const estilos = [];
  let t = tag.replace(/\b(fill|stroke|color)="#([0-9a-f]{6})"/gi, (m, attr, hex) => {
    const r = neutro(hex.toLowerCase(), attr.toLowerCase());
    if (r.estilo) estilos.push(r.estilo);
    return attr + '="' + r.valor + '"';
  });
  if (estilos.length) {
    if (/\sstyle="/.test(t)) t = t.replace(/\sstyle="/, ' style="' + estilos.join(';') + ';');
    else t = t.replace(/(\/?>)$/, ' style="' + estilos.join(';') + '"$1');
  }
  return t;
}

export function adaptarSvg(svg) {
  if (tieneColor(svg)) return { svg, conColor: true };
  let out = svg.replace(/<(?:path|circle|ellipse|rect|line|polygon|polyline|text|g)\b[^>]*>/g, adaptarEtiqueta);
  // Texto de los nodos (divs dentro de foreignObject): color:#xxxxxx
  out = out.replace(/color:#([0-9a-f]{6})/gi, (m, hex) => {
    const r = neutro(hex.toLowerCase(), 'color');
    return r.estilo ? r.estilo : 'color:currentColor';
  });
  return { svg: out, conColor: false };
}

// Diagramas que aún se están dibujando (p. ej. esperando a MathJax).
const pendientes = new Set();
/** Se resuelve cuando no queda ningún diagrama a medias. La usa la impresión. */
export async function diagramasListos(ms = 8000) {
  const limite = new Promise((ok) => setTimeout(ok, ms));
  while (pendientes.size) {
    const fin = await Promise.race([Promise.all([...pendientes]).then(() => false), limite.then(() => true)]);
    if (fin) return;
  }
}

const TIENE_FORMULAS = /\$|\\\(|\\\[|\\(?:SI|si|qty|unit|num|ang)\b|\\begin\s*\{(?:axis|semilog|loglog|polaraxis|groupplot)|matrix of math/;

export function crearDiagramaTikZ(codigo) {
  const cont = document.createElement('div');
  cont.className = 'problema-diagrama';
  const marco = document.createElement('div');
  marco.className = 'diagrama-marco';
  const lienzo = document.createElement('div');
  lienzo.className = 'tikz-lienzo';
  marco.appendChild(lienzo);
  cont.appendChild(marco);

  const dibujar = (mate) => {
    let avisos = [];
    try {
      const figuras = separarTikzpictures(codigo).map(({ src, opc }) => tikzSvg(src, { opc, mate }));
      const adaptado = adaptarSvg(figuras.map((f) => f.svg).join('\n'));
      lienzo.innerHTML = adaptado.svg;
      lienzo.dataset.colores = adaptado.conColor ? 'si' : 'no';
      avisos = [...new Set(figuras.flatMap((f) => f.avisos))];
    } catch (e) {
      console.warn('Diagrama TikZ:', e);
      marco.querySelector('.btn-ampliar')?.remove();
      lienzo.replaceChildren();
      const error = document.createElement('p');
      error.className = 'diagrama-error';
      error.textContent = 'No se pudo dibujar el diagrama: ' + (e?.message || String(e));
      lienzo.appendChild(error);
      return;
    }

    // Botón para ver la figura en grande (útil en figuras densas y en móvil).
    if (!marco.querySelector('.btn-ampliar')) {
      const ampliar = document.createElement('button');
      ampliar.type = 'button';
      ampliar.className = 'btn-ampliar';
      ampliar.textContent = '⤢ Ampliar';
      ampliar.setAttribute('aria-label', 'Ampliar figura');
      ampliar.addEventListener('click', () => {
        marco.dispatchEvent(new CustomEvent('ampliar-figura', {
          bubbles: true,
          detail: { html: lienzo.outerHTML },
        }));
      });
      marco.appendChild(ampliar);
    }

    cont.querySelector('.diagrama-avisos')?.remove();
    if (avisos.length) {
      const detalles = document.createElement('details');
      detalles.className = 'diagrama-avisos';
      const resumen = document.createElement('summary');
      resumen.textContent = 'El diagrama se mostró con algunas aproximaciones';
      const lista = document.createElement('ul');
      for (const aviso of avisos) {
        const item = document.createElement('li');
        item.textContent = aviso;
        lista.appendChild(item);
      }
      detalles.append(resumen, lista);
      cont.appendChild(detalles);
    }
  };

  // Se difiere un fotograma para pintar primero el resto de la tarjeta. Si las
  // fórmulas todavía no se pueden componer, se dibuja una versión provisional
  // y se repite en cuanto MathJax está listo.
  const tarea = new Promise((fin) => {
    requestAnimationFrame(async () => {
      try {
        if (!cont.isConnected) return;
        if (!TIENE_FORMULAS.test(codigo)) { dibujar(null); return; }
        let listo = false;
        const mate = prepararMate().then((ok) => { listo = ok; return ok; });
        await Promise.race([mate, new Promise((ok) => setTimeout(ok, 60))]);
        dibujar(listo ? mateSvg : null);
        if (!listo && (await mate) && cont.isConnected) dibujar(mateSvg);
      } finally { fin(); }
    });
  });
  pendientes.add(tarea);
  tarea.finally(() => pendientes.delete(tarea));

  return cont;
}

// Acepta tanto el contenido interior recomendado por el prompt como un bloque
// completo \begin{tikzpicture}[opciones] ... \end{tikzpicture} (las opciones
// pueden llevar corchetes anidados: >={Stealth[length=3mm]}). Lo que va antes
// del bloque (\tdplotsetmaincoords, \pgfplotsset, \definecolor…) se conserva;
// \usetikzlibrary, \usepgfplotslibrary y \usepackage se quitan: el intérprete
// local ya trae esas librerías.
export function separarTikzpicture(codigo) {
  let texto = String(codigo || '').trim();
  texto = texto.replace(/\\(?:usetikzlibrary|usepgfplotslibrary|usepackage)\s*(?:\[[^\]]*\])?\s*\{[^}]*\}/g, '').trim();

  const ini = /\\begin\s*\{tikzpicture\}/.exec(texto);
  const fin = texto.lastIndexOf('\\end{tikzpicture}');
  if (!ini || fin < ini.index) return { src: texto, opc: '' };
  let j = ini.index + ini[0].length;
  while (/\s/.test(texto[j] || '')) j++;
  let opc = '';
  if (texto[j] === '[') {
    let prof = 0, k = j;
    for (; k < texto.length; k++) {
      const c = texto[k];
      if (c === '\\') { k++; continue; }
      if (c === '[' || c === '{') prof++;
      else if (c === ']' || c === '}') { prof--; if (prof === 0 && c === ']') break; }
    }
    opc = texto.slice(j + 1, k);
    j = k + 1;
  }
  const antes = texto.slice(0, ini.index).trim();
  const cuerpo = texto.slice(j, fin).trim();
  return { src: (antes ? antes + '\n' : '') + cuerpo, opc: opc.trim() };
}

// Un diagrama puede traer varios tikzpicture seguidos (p. ej. la viga y su
// diagrama de cortante): cada uno se dibuja aparte, uno debajo de otro.
export function separarTikzpictures(codigo) {
  const texto = String(codigo || '').trim();
  const bloques = [...texto.matchAll(/\\begin\s*\{tikzpicture\}[\s\S]*?\\end\s*\{tikzpicture\}/g)];
  if (bloques.length < 2) return [separarTikzpicture(texto)];
  const preambulo = texto.slice(0, bloques[0].index);
  return bloques.map((b) => separarTikzpicture(preambulo + b[0]));
}

// MathJax carga con defer. Esperamos a typesetPromise para no perder las
// fórmulas del primer render; si el CDN falla, el texto LaTeX queda visible.
let mathListo = null;
function esperarMathJax(timeoutMs = 20000) {
  if (window.MathJax && window.MathJax.typesetPromise) return Promise.resolve(window.MathJax);
  if (mathListo) return mathListo;
  mathListo = new Promise((resolve) => {
    const inicio = Date.now();
    const id = setInterval(() => {
      if (window.MathJax && window.MathJax.typesetPromise) { clearInterval(id); resolve(window.MathJax); }
      else if (window.__mathFallo || Date.now() - inicio > timeoutMs) { clearInterval(id); resolve(null); }
    }, 120);
  });
  return mathListo;
}

// Los textos usan white-space: pre-wrap, así que los saltos de línea que rodean
// a una ecuación en bloque ($$…$$) se veían como renglones vacíos extra. La
// ecuación ya tiene su propio margen: quitamos esos saltos sobrantes.
function compactarEcuaciones(raiz) {
  raiz.querySelectorAll('mjx-container[display="true"]').forEach((eq) => {
    const prev = eq.previousSibling, sig = eq.nextSibling;
    if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/[ \t]*\n[\s]*$/, '');
    if (sig && sig.nodeType === 3) sig.textContent = sig.textContent.replace(/^[ \t]*\n[ \t]*/, '');
  });
}

let colaMath = Promise.resolve();
// Devuelve la promesa de la cola para que quien lo necesite (p. ej. imprimir)
// pueda esperar a que las fórmulas estén tipografiadas.
export function tipografiarMatematicas(scope) {
  colaMath = colaMath
    .then(async () => {
      const MJ = await esperarMathJax();
      if (!MJ) return;
      await MJ.typesetPromise(scope ? [scope] : undefined);
      compactarEcuaciones(scope || document.body);
    })
    .catch((e) => console.warn('MathJax:', e));
  return colaMath;
}
