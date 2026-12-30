// Cine 3D · editor de código para escribir las escenas a mano: números de línea, colores, autocompletado que sabe
// dónde está el cursor (claves de la cámara, tipos de toma, planos, ids del reparto…), la línea con el error marcada,
// la lista de escenas (un clic lleva la vista previa a esa escena) y fragmentos listos para insertar.
// Todo queda en el mismo <textarea>: la página lo lee y lo escribe como siempre.
(function () {
  'use strict';
  const nodo = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ALTO = 20, IND = '  ';

  // ── recorrer el JSON (aunque esté a medias): dónde está el cursor y dónde empieza cada escena ──
  function analiza(t, fin) {
    const st = []; let i = 0; const escenas = [], todo = fin == null; if (todo) fin = t.length;
    const ruta = () => st.slice(0, -1).map((f) => (f.t === 'o' ? f.key : f.i));
    while (i < fin) {
      const ch = t[i];
      if (ch === '"') {
        let j = i + 1; while (j < t.length && t[j] !== '"' && t[j] !== '\n') { if (t[j] === '\\') j++; j++; }
        const top = st[st.length - 1];
        if (!todo && j >= fin) return { ruta: ruta(), cadena: true, ini: i + 1, rol: top && top.t === 'o' && top.espera === 'k' ? 'clave' : 'valor', clave: top && top.t === 'o' ? top.key : null, padre: top };
        if (top && top.t === 'o' && top.espera === 'k') top.key = t.slice(i + 1, j);
        i = j + 1; continue;
      }
      if (ch === '{' || ch === '[') {
        if (todo && st.length === 2 && st[0].key === 'escenas' && st[1].t === 'a' && ch === '{') escenas.push({ i: st[1].i, ini: i, fin: t.length });
        st.push(ch === '{' ? { t: 'o', key: null, espera: 'k' } : { t: 'a', i: 0 });
      } else if (ch === '}' || ch === ']') { st.pop(); if (todo && st.length === 2 && escenas.length && ch === '}') escenas[escenas.length - 1].fin = i + 1; }
      else if (ch === ':') { const top = st[st.length - 1]; if (top && top.t === 'o') top.espera = 'v'; }
      else if (ch === ',') { const top = st[st.length - 1]; if (top) { if (top.t === 'o') { top.espera = 'k'; top.key = null; } else top.i++; } }
      i++;
    }
    if (todo) return escenas;
    const top = st[st.length - 1];
    return { ruta: ruta(), cadena: false, rol: top && top.t === 'o' ? (top.espera === 'k' ? 'clave' : 'valor') : 'valor', clave: top && top.t === 'o' ? top.key : null, padre: top };
  }

  // ── qué sugerir ──
  function sugerencias(a, guion) {
    const R = window.RetroGuion || {}, O = R.opciones || {}, CL = O.claves || {}, AC = window.RetroAcabado || {}, k = (o) => (Array.isArray(o) ? o : o ? Object.keys(o) : []);
    const ids = guion && guion.reparto && typeof guion.reparto === 'object' ? Object.keys(guion.reparto) : [], mundos = guion && guion.mundos ? Object.keys(guion.mundos) : [];
    const r = a.ruta.filter((x) => typeof x === 'string'), ult = r[r.length - 1], ant = r[r.length - 2];
    if (a.rol === 'clave') {
      if (!a.ruta.length) return CL.guion;
      if (ult === 'toma') return ['tipo', 'de', 'hacia', 'lado', 'distancia'];
      if (ult === 'mueve' || ult === 'movimiento') return ['tipo', 'cuanto', 'curva'];
      if (ult === 'eje') return ['entre', 'lado'];
      if (ult === 'acabado') return ['base', ...k(AC.BASE)];
      if (ult === 'camara' || ult === 'a') return CL.camara;
      if (ult === 'reparto' || ult === 'mundos') return null;
      if (ant === 'reparto') return ['nombre', 'voz', ...(O.cuerpo || [])];
      if (ant === 'mundos') return CL.mundo;
      if (ult === 'actores') return ['id', 'x', 'y', 'giro', 'escala', ...(O.deActor || [])];
      if (ult === 'piezas') return ['pieza', 'id', 'x', 'y', 'giro', 'escala', 'sobre', ...(O.forma || [])];
      const sing = { escenas: 'escena', actores: 'actor', textos: 'texto', dice: 'linea', efectos: 'efecto', piezas: 'pieza', luces: 'luz', sonidos: 'sonido', zonas: 'zona' }[ult];
      return CL[sing] || CL[ult] || CL[ult && ult.replace(/e?s$/, '')] || null;
    }
    const c = a.clave;
    if (!c) return null;
    if (c === 'tipo') return ult === 'toma' ? O.tomas : ult === 'mueve' ? O.mueve : ult === 'movimiento' ? O.movimientos : ult === 'corte' ? O.cortes : ult === 'efectos' ? O.efectos : null;
    if (c === 'estilo') return ult === 'camara' || ult === 'a' ? O.estilos : k(O.textos);
    const V = { toma: O.tomas, mueve: O.mueve, plano: k(O.planos), angulo: O.angulos, movimiento: O.movimientos, corte: O.cortes, hora: O.horas, consola: ['cine', 'ps2', 'ps1'], modelo: ['cine', 'ps2', 'ps1'], lado: ['izquierda', 'derecha'], accion: O.acciones, pieza: O.piezas, suelo: O.suelos, fundido: ['entra', 'sale', 'ambos'], base: k(AC.ACABADOS), vista: O.vistas, clima: O.climas, formato: O.formatos, cara: O.caras, ropa: O.ropas, pelo: O.pelos, subtitulado: ['cine', 'abajo', 'karaoke', 'nada'], curva: ['suave', 'igual', 'frena', 'arranca', 'golpe', 'resorte'], mundo: mundos };
    if (V[c]) return V[c];
    if (['de', 'hacia', 'sigue', 'quien', 'id', 'foco', 'centro', 'mira', 'entre', 'monta'].includes(c)) return ids;
    return null;
  }

  function montar(ta, op) {
    const caja = nodo('div', 'ed'), barra = nodo('div', 'ed-barra'), lista = nodo('div', 'ed-escenas'), marco = nodo('div', 'ed-marco'), canal = nodo('div', 'ed-canal'), zona = nodo('div', 'ed-zona'), pre = nodo('pre', 'ed-color'), raya = nodo('div', 'ed-raya'), menu = nodo('ul', 'ed-menu'), pista = nodo('div', 'ed-pista');
    menu.hidden = true; menu.setAttribute('role', 'listbox'); raya.hidden = true; pista.setAttribute('aria-live', 'polite');
    ta.parentNode.insertBefore(caja, ta); zona.append(pre, raya, ta, menu); marco.append(canal, zona); caja.append(barra, lista, marco, pista);
    ta.classList.add('ed-texto'); ta.setAttribute('wrap', 'off'); ta.spellcheck = false; ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocomplete', 'off');
    // barra: fragmentos, formato y seguir el cursor
    const sel = nodo('select'); sel.setAttribute('aria-label', 'Insertar un fragmento'); sel.append(new Option('Insertar…', ''));
    for (const n of Object.keys(FRAG)) sel.append(new Option(n, n));
    const bF = nodo('button', '', 'Dar formato'), bA = nodo('button', '', 'Aplicar ya'), seg = nodo('label', 'ed-sigue'), cb = nodo('input'); cb.type = 'checkbox'; cb.checked = true; seg.append(cb, ' La vista sigue al cursor');
    bF.title = 'Ordena las sangrías del guion (Mayús+Alt+F)'; bA.title = 'Aplica el guion sin esperar (Ctrl+Enter)';
    barra.append(sel, bF, bA, seg, nodo('span', 'ed-atajos', 'Ctrl+Espacio sugiere · Ctrl+S guarda · Ctrl+D duplica la línea · Alt+↑↓ mueve la línea'));
    let guion = null, escenas = [], actual = -1, errorLinea = -1, avisosPorEscena = {}, ancho = 7.8, M = { items: [], i: 0, ini: 0 };
    const mide = () => { const c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(ta).font; ancho = c.measureText('0'.repeat(50)).width / 50 || 7.8; };
    // colores
    const TOK = /("(?:[^"\\\n]|\\.)*"?)(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],])/g;
    function pinta() {
      const t = ta.value; let h = '', u = 0, m; TOK.lastIndex = 0;
      while ((m = TOK.exec(t))) { h += esc(t.slice(u, m.index)); if (m[1]) h += m[2] ? `<span class="k">${esc(m[1])}</span>${esc(m[2])}` : `<span class="s">${esc(m[1])}</span>`; else if (m[3]) h += `<span class="n">${m[3]}</span>`; else if (m[4]) h += `<span class="b">${m[4]}</span>`; else h += `<span class="p">${m[5]}</span>`; u = TOK.lastIndex; }
      pre.innerHTML = h + esc(t.slice(u)) + '\n';
      const n = (t.match(/\n/g) || []).length + 1; if (canal.childElementCount !== n) { let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; canal.textContent = s; }
      escenas = analiza(t); try { guion = JSON.parse(t); } catch (e) { /* a medio escribir */ }
      dibujaLista(); sincroniza(); cursor();
    }
    // el valor del textarea sigue siendo el de siempre; al cambiarlo desde la página se vuelve a pintar
    const D = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    Object.defineProperty(ta, 'value', { get() { return D.get.call(this); }, set(v) { D.set.call(this, v); errorLinea = -1; raya.hidden = true; requestAnimationFrame(pinta); }, configurable: true });
    function sincroniza() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; canal.scrollTop = ta.scrollTop; raya.style.transform = `translateY(${-ta.scrollTop}px)`; cierra(); }
    ta.addEventListener('scroll', sincroniza);
    // escenas
    function nombreDe(k) { const E = guion && Array.isArray(guion.escenas) ? guion.escenas[k] : null; return E && E.nombre ? E.nombre : 'Escena ' + (k + 1); }
    function dibujaLista() {
      lista.replaceChildren(); escenas.forEach((s, k) => { const b = nodo('button', 'ed-chip' + (k === actual ? ' activa' : '') + (avisosPorEscena[k + 1] ? ' ojo' : ''), `${k + 1}. ${nombreDe(k)}`); if (avisosPorEscena[k + 1]) b.title = avisosPorEscena[k + 1].join('\n'); b.onclick = () => irA(k, true); lista.append(b); });
    }
    function linea(of) { return ta.value.slice(0, of).split('\n').length - 1; }
    function irA(k, foco) {
      const s = escenas[k]; if (!s) return; const t = ta.value, j = t.indexOf('"nombre"', s.ini), of = j > 0 && j < s.fin ? j : s.ini;
      if (foco) { ta.focus(); ta.setSelectionRange(of, of); ta.scrollTop = max0(linea(of) * ALTO - ta.clientHeight / 3); }
      actual = k; dibujaLista(); if (op.ir) op.ir(k);
    }
    const max0 = (v) => Math.max(0, v);
    function cursor() {
      const p = ta.selectionStart, k = escenas.findIndex((s) => p >= s.ini && p <= s.fin);
      if (k !== actual && k >= 0) { actual = k; dibujaLista(); if (cb.checked && op.ir && document.activeElement === ta) op.ir(k); }
    }
    ta.addEventListener('click', cursor); ta.addEventListener('keyup', (e) => { if (!/^(Arrow|Page|Home|End)/.test(e.key)) return; cursor(); });
    // autocompletado
    function cierra() { menu.hidden = true; M.items = []; }
    function abre(forzado) {
      const p = ta.selectionStart, t = ta.value, a = analiza(t, p);
      let ini, parcial;
      if (a.cadena) { ini = a.ini; parcial = t.slice(ini, p); }
      else if (forzado) { ini = p; parcial = ''; }
      else return cierra();
      const L = sugerencias(a, guion); if (!L || !L.length) return cierra();
      const q = parcial.toLowerCase(), it = L.filter((x) => String(x).toLowerCase().startsWith(q) && x !== parcial).slice(0, 40);
      if (!it.length) return cierra();
      M = { items: it, i: 0, ini, cadena: a.cadena, clave: a.rol === 'clave' };
      menu.replaceChildren(...it.map((x, j) => { const li = nodo('li', j ? '' : 'sel', x); li.setAttribute('role', 'option'); li.onmousedown = (e) => { e.preventDefault(); M.i = j; acepta(); }; return li; }));
      const l = linea(p), col = p - t.lastIndexOf('\n', p - 1) - 1;
      menu.style.left = Math.min(zona.clientWidth - 200, Math.max(0, 10 + col * ancho - ta.scrollLeft)) + 'px'; menu.style.top = (10 + (l + 1) * ALTO - ta.scrollTop) + 'px'; menu.hidden = false;
    }
    function marca() { [...menu.children].forEach((li, j) => li.classList.toggle('sel', j === M.i)); const s = menu.children[M.i]; if (s) s.scrollIntoView({ block: 'nearest' }); }
    function acepta() {
      const x = M.items[M.i]; if (x == null) return cierra(); const t = ta.value, p = ta.selectionStart;
      let fin = p; if (M.cadena) while (fin < t.length && /[^"\n]/.test(t[fin])) fin++;
      let ins = M.cadena ? String(x) : `"${x}"`, salto = ins.length;
      const cierraComilla = M.cadena && t[fin] !== '"';
      if (cierraComilla) ins += '"';
      if (M.clave) { const resto = t.slice(fin + (cierraComilla ? 0 : 1)); if (!/^\s*:/.test(resto)) { if (!cierraComilla && M.cadena) { fin++; ins += '"'; } ins += ': '; salto = ins.length; } else salto = ins.length + (cierraComilla ? 0 : 1); }
      else salto = ins.length + (M.cadena && !cierraComilla ? 1 : 0);
      cierra(); pon(ins, M.ini, fin, M.ini + salto);
    }
    // edición
    function cambio() { pinta(); ta.dispatchEvent(new Event('input', { bubbles: true })); }
    function pon(txt, a, b, s1, s2) { ta.focus(); ta.setSelectionRange(a, b); if (!document.execCommand('insertText', false, txt)) { ta.setRangeText(txt, a, b, 'end'); cambio(); } if (s1 != null) ta.setSelectionRange(s1, s2 == null ? s1 : s2); }   // así Ctrl+Z deshace
    function lineasSel() { const t = ta.value, a = t.lastIndexOf('\n', ta.selectionStart - 1) + 1; let b = t.indexOf('\n', Math.max(ta.selectionEnd - (ta.selectionEnd > ta.selectionStart && t[ta.selectionEnd - 1] === '\n' ? 1 : 0), ta.selectionStart)); if (b < 0) b = t.length; return [a, b]; }
    ta.addEventListener('keydown', (e) => {
      if (!menu.hidden) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); M.i = (M.i + (e.key === 'ArrowDown' ? 1 : M.items.length - 1)) % M.items.length; marca(); return; }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); acepta(); return; }
        if (e.key === 'Escape') { e.preventDefault(); cierra(); return; }
      }
      const t = ta.value, s = ta.selectionStart, f = ta.selectionEnd, mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === ' ') { e.preventDefault(); abre(true); return; }
      if (mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); if (op.guardar) op.guardar(); return; }
      if (mod && e.key === 'Enter') { e.preventDefault(); if (op.aplicar) op.aplicar(); return; }
      if (e.shiftKey && e.altKey && (e.key === 'F' || e.key === 'f')) { e.preventDefault(); formato(); return; }
      if (mod && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); const [a, b] = lineasSel(), l = t.slice(a, b); pon('\n' + l, b, b, s + l.length + 1, f + l.length + 1); return; }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault(); const [a, b] = lineasSel(), bloque = t.slice(a, b);
        if (e.key === 'ArrowUp') { if (!a) return; const a2 = t.lastIndexOf('\n', a - 2) + 1, arriba = t.slice(a2, a - 1); pon(bloque + '\n' + arriba, a2, b, s - arriba.length - 1, f - arriba.length - 1); }
        else { if (b >= t.length) return; let b2 = t.indexOf('\n', b + 1); if (b2 < 0) b2 = t.length; const abajo = t.slice(b + 1, b2); pon(abajo + '\n' + bloque, a, b2, s + abajo.length + 1, f + abajo.length + 1); }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault(); const [a, b] = lineasSel();
        if (s === f && !e.shiftKey) pon(IND, s, f);
        else { const L = t.slice(a, b).split('\n'), N = L.map((l) => (e.shiftKey ? l.replace(/^ {1,2}/, '') : IND + l)).join('\n'); pon(N, a, b, a, a + N.length); }
        return;
      }
      if (e.key === 'Enter' && !mod) {
        e.preventDefault(); const a = t.lastIndexOf('\n', s - 1) + 1, sang = t.slice(a).match(/^ */)[0], antes = t[s - 1], despues = t[s];
        if ((antes === '{' && despues === '}') || (antes === '[' && despues === ']')) { pon('\n' + sang + IND + '\n' + sang, s, f, s + sang.length + 3); }
        else pon('\n' + sang + (antes === '{' || antes === '[' ? IND : ''), s, f);
        return;
      }
      const par = { '{': '}', '[': ']', '"': '"' }[e.key];
      if (par && !mod && !e.altKey) {
        if (e.key === '"' && t[s] === '"' && s === f) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
        if (s === f && (/[\s,:\]}]/.test(t[s] || ' '))) { e.preventDefault(); pon(e.key + par, s, f, s + 1); if (e.key === '"') abre(false); return; }
      }
      if ((e.key === '}' || e.key === ']') && t[s] === e.key && s === f) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
    });
    ta.addEventListener('input', (e) => { if (e.isTrusted) { pinta(); if (/^[\p{L}\d_]$/u.test(e.data || '')) abre(false); else if (e.data == null || !/[\p{L}\d_"]/u.test(e.data)) cierra(); } });
    ta.addEventListener('blur', () => setTimeout(cierra, 120));
    function formato() { try { const v = JSON.parse(ta.value), p = ta.selectionStart; ta.value = (op.bonito || ((x) => JSON.stringify(x, null, 2)))(v); ta.setSelectionRange(Math.min(p, ta.value.length), Math.min(p, ta.value.length)); ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { pista.textContent = 'No se puede dar formato: ' + e.message; } }
    bF.onclick = formato; bA.onclick = () => op.aplicar && op.aplicar();
    sel.onchange = () => {
      const n = sel.value; sel.value = ''; if (!n) return; const F = FRAG[n], t = ta.value; let p = ta.selectionStart;
      if (F.donde === 'escena') { const s = escenas[actual >= 0 ? actual : escenas.length - 1]; if (s) { p = s.fin; const txt = ',\n    ' + F.texto.replace(/\n/g, '\n    '); pon(txt, p, p, p + 2); cursor(); return; } }
      const a = t.lastIndexOf('\n', p - 1) + 1, sang = t.slice(a).match(/^ */)[0], txt = (t.slice(a, p).trim() ? '\n' + sang : '') + F.texto.replace(/\n/g, '\n' + sang);
      pon(txt, p, ta.selectionEnd);
      pista.textContent = F.ayuda || '';
    };
    // lo que la página le cuenta
    function error(msg) {
      const t = ta.value; let l = -1, m = /line (\d+) column (\d+)/i.exec(msg), q = /position (\d+)/i.exec(msg);
      if (m) l = +m[1] - 1; else if (q) l = linea(+q[1]);
      errorLinea = l; raya.hidden = l < 0; if (l >= 0) { raya.style.top = (10 + l * ALTO) + 'px'; } pista.textContent = l >= 0 ? `Error en la línea ${l + 1}: ${msg}` : msg; void t;
      [...canal.querySelectorAll('.err')].forEach((x) => x.remove());
    }
    function avisos(L) { avisosPorEscena = {}; for (const a of L || []) { const m = /Escena (\d+)/.exec(a.donde || ''); if (m) (avisosPorEscena[+m[1]] = avisosPorEscena[+m[1]] || []).push(a.texto); } errorLinea = -1; raya.hidden = true; pista.textContent = ''; dibujaLista(); }
    mide(); pinta();
    return { pinta, error, avisos, irA, get escena() { return actual; }, formato };
  }

  // fragmentos: escena completa y piezas del lenguaje de cine
  const FRAG = {
    'Escena nueva (al final de la actual)': { donde: 'escena', texto: '{\n  "nombre": "Nueva",\n  "mundo": "",\n  "camara": { "toma": "dos", "mueve": "empuje" },\n  "actores": [],\n  "dice": []\n}' },
    'Plano y contraplano automáticos': { texto: '"camara": "cobertura",', ayuda: 'Un plano de dos para situar y luego sobre el hombro de quien escucha, frase a frase. Necesita a dos personajes en "dice" con "x" e "y".' },
    'Eje de acción (regla de 180°)': { texto: '"eje": { "entre": ["", ""], "lado": "izquierda" },', ayuda: 'Todas las tomas de dos personas se quedan de este lado de la línea que los une.' },
    'Toma sobre el hombro': { texto: '{ "toma": { "tipo": "hombro", "de": "", "hacia": "" }, "en": 2 },', ayuda: '"en": el número de la frase de "dice" en que corta a esta toma.' },
    'Contraplano': { texto: '{ "toma": "contraplano", "en": 3 },', ayuda: 'Responde a la toma "hombro" anterior desde el otro personaje, sin cruzar el eje.' },
    'Plano de dos': { texto: '{ "toma": "dos", "mueve": "empuje" },' },
    'Primer plano': { texto: '{ "toma": { "tipo": "primer_plano", "de": "" }, "estilo": "mano" },' },
    'Plano subjetivo': { texto: '{ "toma": { "tipo": "subjetivo", "de": "", "hacia": "" } },' },
    'Paneo': { texto: '"camara": { "ojo": [0, 6, 1.6], "mira": [0, 0, 1.4], "mm": 35, "paneo": 45 },', ayuda: '"paneo": grados hacia la derecha (negativo: a la izquierda). "tilt": grados hacia arriba.' },
    'Travelling lateral': { texto: '"camara": { "ojo": [0, 6, 1.6], "mira": [0, 0, 1.4], "mm": 40, "mueve": { "tipo": "travelling", "cuanto": 2 } },' },
    'Grúa': { texto: '"camara": { "ojo": [0, 8, 1.2], "mira": [0, 0, 1], "mm": 24, "mueve": { "tipo": "grua", "cuanto": 2 } },' },
    'Cambio de foco': { texto: '"camara": { "ojo": [0, 3, 1.5], "mira": [0, 0, 1.5], "mm": 85, "foco": 1.5, "a": { "desde": 1, "hasta": 2.2, "foco": "" } },' },
    'Franjas de cine 2.39': { texto: '"bandas": 2.39,' },
    'Actor': { texto: '{ "id": "", "x": 0, "y": 0, "giro": 90 },' },
    'Frase': { texto: '{ "quien": "", "texto": "" },' },
  };

  window.CineEditor = { montar, analiza, sugerencias, FRAG };
})();
