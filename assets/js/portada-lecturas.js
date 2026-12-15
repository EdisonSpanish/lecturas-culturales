/* portada-lecturas.js — BORRADOR. Muestras de la lectura abierta «Dos apellidos, una persona».
   Reproduce el mismo marcado y la misma lógica de corrección instantánea que lectura.js (ejercicios opcion_multiple / situaciones / verdadero_falso),
   porque lectura.js no pinta ejercicios en el catálogo. Sin llamadas externas ni traducción. No guarda resultados. */
(function () {
  'use strict';
  var nodo = document.getElementById('datos-muestras'); if (!nodo) return;
  var D = JSON.parse(nodo.textContent), cont = document.getElementById('ejercicios-muestra'); if (!cont) return;
  function el(t, a, k) { var n = document.createElement(t); Object.keys(a || {}).forEach(function (x) { if (x === 'text') n.textContent = a[x]; else if (a[x] !== false) n.setAttribute(x, a[x]); }); (k || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return n; }
  var EN_TIT = { '¿Quién es Ana?': 'Who is Ana?', '¿Qué dices? ¿Qué haces?': 'What do you say? What do you do?', '¿Verdadero o falso?': 'True or false?' };
  var EN_CON = { 'Elige la respuesta.': 'Choose the answer.', 'Elige la mejor opción.': 'Choose the best option.', 'Decide y mira la frase del texto que lo demuestra.': 'Decide, then read the sentence from the text that proves it.' };
  var EN_HAB = { Leer: 'Reading', Cultura: 'Culture', Escuchar: 'Listening', Escribir: 'Writing', Hablar: 'Speaking' };
  function tr(m, s) { return m[s] || s; }
  var barra = document.querySelector('#muestras-prog .barra-prog i'), txt = document.querySelector('#muestras-prog .txt-prog');
  var hechos = 0, total = D.ejercicios.reduce(function (a, e) { return a + e.items.length; }, 0), g = 0;  // Asesor: contador por ítem (0 of 9)
  function nota(b, t) { var r = b + ' of ' + t; return b === t ? r + ' · All correct.' : b >= t - 1 ? r + ' · Almost! Read the explanations.' : r + ' · Go back to the text and try again.'; }
  function opTxt(it) { return '«' + String(it.opciones[it.correcta]).replace(/^«|»$/g, '') + '»'; }
  function eleccion(fs, ops, ok, bien, mal, alResponder) {
    var nombre = 'm' + (++g), c = el('div', { class: 'opciones' + (ops.every(function (o) { return String(o).length < 22; }) ? ' fila' : '') });
    ops.forEach(function (o, k) { c.appendChild(el('label', { class: 'chip' }, [el('input', { type: 'radio', name: nombre, value: String(k) }), el('span', { text: o })])); });
    c.addEventListener('change', function (e) {
      if (fs.dataset.respondido) return; fs.dataset.respondido = '1';
      var v = +e.target.value, acierto = v === ok;
      c.querySelectorAll('input').forEach(function (x) { x.disabled = true; });
      c.children[ok].classList.add('es-correcta'); if (!acierto) c.children[v].classList.add('es-mal');
      fs.classList.add(acierto ? 'ok' : 'mal'); fs.appendChild(el('p', { class: 'fb ' + (acierto ? 'ok' : 'mal'), text: acierto ? bien : mal }));
      alResponder(acierto);
    });
    return c;
  }
  D.ejercicios.forEach(function (ej, k) {
    var caja = el('section', { class: 'ejercicio', 'data-tipo': ej.tipo }, [
      el('div', { class: 'habilidades' }, (ej.habilidades || []).map(function (h) { return el('span', { class: 'hab', 'data-h': h, text: tr(EN_HAB, h) }); })),
      el('h3', {}, [el('span', { class: 'num', text: (k + 1) + '.' }), tr(EN_TIT, ej.titulo)]), el('p', { class: 'consigna', text: tr(EN_CON, ej.consigna) })]);
    var bien = 0, resp = 0, n = ej.items.length, res = el('p', { class: 'resultado', role: 'status' });
    function responder(ok) { resp++; hechos++; if (ok) bien++; barra.style.width = (100 * hechos / total) + '%'; txt.textContent = hechos + ' of ' + total + (hechos === total ? ' · completed' : ''); if (resp === n) { res.textContent = nota(bien, n); } else res.textContent = bien + ' of ' + resp + ' · keep going…'; }
    ej.items.forEach(function (it) {
      var fs;
      if (ej.tipo === 'verdadero_falso') {
        var c = it.correcta ? 0 : 1, que = it.correcta ? 'verdadero. ' : 'falso. ';
        fs = el('fieldset', { class: 'item' }, [el('legend', { text: it.afirmacion })]);
        var queEn = it.correcta ? 'true. ' : 'false. ';
        fs.appendChild(eleccion(fs, ['True', 'False'], c, 'Correct! It is ' + queEn + 'El texto dice: ' + it.justificacion, "Look again: it's " + queEn + 'El texto dice: ' + it.justificacion, responder));
      } else if (ej.tipo === 'situaciones') {
        fs = el('fieldset', { class: 'item situacion' }, [el('legend', {}, [it.icono ? el('span', { class: 'icono', 'aria-hidden': 'true', text: it.icono }) : null, it.situacion])]);
        fs.appendChild(eleccion(fs, it.opciones, it.correcta, 'Correct! ' + it.explicacion, 'Better: ' + opTxt(it) + '. ' + it.explicacion, responder));
      } else {
        fs = el('fieldset', { class: 'item' }, [el('legend', { text: it.pregunta })]);
        fs.appendChild(eleccion(fs, it.opciones, it.correcta, 'Correct! ' + it.explicacion, 'Not quite. The answer is ' + opTxt(it) + '. ' + it.explicacion, responder));
      }
      caja.appendChild(fs);
    });
    caja.appendChild(el('div', { class: 'acciones' }, [res]));
    cont.appendChild(caja);
  });
})();
