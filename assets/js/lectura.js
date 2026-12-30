/* Lecturas culturales — plantilla de lectura (vanilla JS, sin dependencias).
   Uso: /<carpeta>/  (página estática) o index.html?l=<carpeta>  →  lecturas/<carpeta>/<carpeta>.json
   Sin parámetro en la raíz: muestra el catálogo de lecturas/indice.json.
   Si el catálogo o la lectura ya vienen en el HTML, no se vuelve a pintar el texto. */
(function () {
  'use strict';

  var main = document.getElementById('contenido');
  var pop = document.getElementById('glosa-pop');
  var anuncio = document.getElementById('anuncio');

  /* ---------- utilidades ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function decir(t) { anuncio.textContent = ''; setTimeout(function () { anuncio.textContent = t; }, 30); }
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return r.json();
    }).then(function (j) {
      // Lecturas para alumnos: el JSON publicado está cifrado (AES-256-GCM); acceso-alumnos.js lo descifra.
      var A = window.EdisonAcceso;
      if (A && A.esCifrado(j)) {
        if (!A.desbloqueado()) throw new Error('bloqueado');
        return A.descifrarJSON(j);
      }
      return j;
    });
  }
  // normaliza: minúsculas, sin puntuación, espacios simples
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[¡!¿?.,;:«»"“”'’()]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function sinTildes(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  // Cifras y números en palabras al mismo valor (voz: «2» = «dos»). No se usa al escribir.
  var UNID = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
  var DIEZ29 = { diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 };
  var DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  var CENTENAS = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
  var ORDINALES = { primer: 1, primero: 1, primera: 1, primeros: 1, primeras: 1, segundo: 2, segunda: 2, segundos: 2, segundas: 2, tercer: 3, tercero: 3, tercera: 3, terceros: 3, terceras: 3, cuarto: 4, cuarta: 4, cuartos: 4, cuartas: 4, quinto: 5, quinta: 5, quintos: 5, quintas: 5, sexto: 6, sexta: 6, sextos: 6, sextas: 6, septimo: 7, septima: 7, septimos: 7, septimas: 7, octavo: 8, octava: 8, octavos: 8, octavas: 8, noveno: 9, novena: 9, novenos: 9, novenas: 9, decimo: 10, decima: 10, decimos: 10, decimas: 10, undecimo: 11, undecima: 11, duodecimo: 12, duodecima: 12, decimotercero: 13, decimotercera: 13, decimocuarto: 14, decimocuarta: 14, decimoquinto: 15, decimoquinta: 15, decimosexto: 16, decimosexta: 16, decimoseptimo: 17, decimoseptima: 17, decimoctavo: 18, decimoctava: 18, decimonoveno: 19, decimonovena: 19, vigesimo: 20, vigesima: 20, trigesimo: 30, trigesima: 30, cuadragesimo: 40, cuadragesima: 40, quincuagesimo: 50, quincuagesima: 50, sexagesimo: 60, sexagesima: 60, septuagesimo: 70, septuagesima: 70, octogesimo: 80, octogesima: 80, nonagesimo: 90, nonagesima: 90, centesimo: 100, centesima: 100 };
  function esDigito(t) { return /^\d+$/.test(t); }
  function esOrdinalCifra(t) { return /^\d+º$/.test(t); }
  function leerHasta99(toks, i) {
    if (i >= toks.length) return null;
    var t = toks[i];
    if (esDigito(t) && +t <= 99) return [+t, i + 1];
    if (Object.prototype.hasOwnProperty.call(DIEZ29, t)) {
      if (t === 'veinte' && toks[i + 1] === 'y' && Object.prototype.hasOwnProperty.call(UNID, toks[i + 2]) && toks[i + 2] !== 'cero') return [20 + UNID[toks[i + 2]], i + 3];
      return [DIEZ29[t], i + 1];
    }
    if (Object.prototype.hasOwnProperty.call(DECENAS, t)) {
      if (toks[i + 1] === 'y' && Object.prototype.hasOwnProperty.call(UNID, toks[i + 2]) && toks[i + 2] !== 'cero') return [DECENAS[t] + UNID[toks[i + 2]], i + 3];
      return [DECENAS[t], i + 1];
    }
    if (Object.prototype.hasOwnProperty.call(UNID, t)) return [UNID[t], i + 1];
    return null;
  }
  function leerHasta999(toks, i) {
    if (i >= toks.length) return null;
    var t = toks[i];
    if (esDigito(t) && +t <= 999) return [+t, i + 1];
    if (Object.prototype.hasOwnProperty.call(CENTENAS, t)) {
      var c = CENTENAS[t], j = i + 1;
      if (t === 'cien' && toks[j] !== 'mil' && toks[j] !== 'millon' && toks[j] !== 'millones') return [100, j];
      var r = leerHasta99(toks, j);
      if (r) return [c + r[0], r[1]];
      return [c, j];
    }
    return leerHasta99(toks, i);
  }
  function leerNumero(toks, i) {
    if (i >= toks.length) return null;
    if (esDigito(toks[i]) && +toks[i] >= 1000) return [+toks[i], i + 1];
    var acc, j, a, b, c, d, e, f;
    if (toks[i] === 'millon' || toks[i] === 'millones') { acc = 1000000; j = i + 1; }
    else {
      a = leerHasta999(toks, i);
      if (a && (toks[a[1]] === 'millon' || toks[a[1]] === 'millones')) { acc = a[0] * 1000000; j = a[1] + 1; }
      else acc = null;
    }
    if (acc != null) {
      if (toks[j] === 'y') j++;
      b = leerHasta999(toks, j);
      if (b && toks[b[1]] === 'mil') {
        acc += b[0] * 1000; j = b[1] + 1;
        if (toks[j] === 'y') j++;
        c = leerHasta999(toks, j); if (c) { acc += c[0]; j = c[1]; }
      } else if (toks[j] === 'mil') {
        acc += 1000; j++;
        if (toks[j] === 'y') j++;
        d = leerHasta999(toks, j); if (d) { acc += d[0]; j = d[1]; }
      } else if (b) { acc += b[0]; j = b[1]; }
      return [acc, j];
    }
    if (toks[i] === 'mil') {
      acc = 1000; j = i + 1;
      if (toks[j] === 'y') j++;
      e = leerHasta999(toks, j); if (e) { acc += e[0]; j = e[1]; }
      return [acc, j];
    }
    e = leerHasta999(toks, i);
    if (!e) return null;
    if (toks[e[1]] === 'mil') {
      acc = e[0] * 1000; j = e[1] + 1;
      if (toks[j] === 'y') j++;
      f = leerHasta999(toks, j); if (f) { acc += f[0]; j = f[1]; }
      return [acc, j];
    }
    return e;
  }
  function leerOrdinal(toks, i) {
    if (i >= toks.length) return null;
    if (esOrdinalCifra(toks[i])) return [parseInt(toks[i], 10), i + 1];
    var t = toks[i];
    if (!Object.prototype.hasOwnProperty.call(ORDINALES, t)) return null;
    var n = ORDINALES[t], j = i + 1;
    if ((t === 'vigesimo' || t === 'vigesima') && Object.prototype.hasOwnProperty.call(ORDINALES, toks[j]) && ORDINALES[toks[j]] <= 9) return [20 + ORDINALES[toks[j]], j + 1];
    return [n, j];
  }
  function normCifras(s) {
    s = String(s || '');
    s = s.replace(/(\d+)\s*\.?\s*([ºª°])/g, function (_, n) { return n + 'º'; });
    s = s.replace(/(\d+)\.?(er|ro|do|to|mo|vo|no|ra|da|ta|ma|va|na|o|a)\b/gi, function (_, n) { return n + 'º'; });
    s = sinTildes(norm(s));
    var toks = s.split(' ').filter(Boolean), out = [], i = 0;
    while (i < toks.length) {
      var o = leerOrdinal(toks, i);
      if (o) { out.push(String(o[0]) + 'º'); i = o[1]; continue; }
      var n = leerNumero(toks, i);
      if (n) { out.push(String(n[0])); i = n[1]; continue; }
      out.push(toks[i]); i++;
    }
    return out.join(' ');
  }

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // barajado determinista (mismo orden en cada carga, para pruebas reproducibles)
  function semilla(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function barajar(arr, clave) {
    var a = arr.slice(), s = semilla(clave) || 1;
    function rnd() { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function claveBaraja(ej, api) { return (api && api.clave) || ej.id; }
  function itemsDe(ej, api) {
    var a = ej.items || [];
    return (api && api.ronda > 1) ? barajar(a, claveBaraja(ej, api)) : a.slice();
  }
  function imagen(base, img, cls) {
    var pic = el('picture');
    if (img.webp) pic.appendChild(el('source', { srcset: base + img.webp, type: 'image/webp' }));
    pic.appendChild(el('img', { src: base + img.archivo, alt: img.alt || '', width: img.ancho, height: img.alto, loading: cls === 'portada' ? 'eager' : 'lazy', decoding: 'async' }));
    return pic;
  }


  function aplicarNivel(nivel) {
    if (nivel && /^[ABC][12]$/.test(nivel)) {
      document.body.setAttribute('data-nivel', nivel);
      if (main) main.setAttribute('data-nivel', nivel);
    } else {
      document.body.removeAttribute('data-nivel');
      if (main) main.removeAttribute('data-nivel');
    }
  }


  var DESCARGAS = 'https://gramatica.edisonspanish.com/descargas/';
  function quitarCta() {
    var n = document.querySelector('.cta-gramatica');
    if (n) n.remove();
  }
  function asegurarCta() {
    var n = document.querySelector('.cta-gramatica');
    if (n) return n;
    n = el('aside', { class: 'cta-gramatica', lang: 'en' }, [
      el('p', {}, [
        'Want free Spanish grammar worksheets? ',
        el('a', { href: DESCARGAS, text: 'Download them here →' })
      ])
    ]);
    if (main && main.parentNode) main.insertAdjacentElement('afterend', n);
    return n;
  }

  /* ---------- arranque ---------- */
  function esPaginaLectura() {
    return /\/(lectura[a-z0-9_-]+)\/?(?:index\.html)?$/i.test(location.pathname);
  }
  function lecturaId() {
    var q = new URLSearchParams(location.search).get('l');
    if (q) return q;
    var attr = main && main.getAttribute('data-lectura');
    if (attr) return attr;
    var m = location.pathname.match(/\/(lectura[a-z0-9_-]+)\/?(?:index\.html)?$/i);
    return m ? m[1] : null;
  }
  var param = lecturaId();
  var raiz = esPaginaLectura() ? '../' : '';
  if (!param) return catalogo();
  if (!/^[a-z0-9_-]{1,60}$/i.test(param)) return error('El nombre de la lectura no es válido.');
  var base = raiz + 'lecturas/' + param + '/';
  var estatica = !!(main && main.getAttribute('data-lectura') === param);
  function arrancar() {
    getJSON(base + param + '.json').then(function (L) {
      var ej = Array.isArray(L.ejercicios) ? Promise.resolve({ ejercicios: L.ejercicios })
        : L.ejercicios_archivo ? getJSON(base + L.ejercicios_archivo).catch(function () { return null; })
        : Promise.resolve(null);
      return ej.then(function (E) { (estatica ? mejorar : render)(L, E); });
    }).catch(function (e) {
      if (e && e.message === 'bloqueado') return bloqueada();
      error('No encontramos esta lectura (' + param + ').');
    });
  }
  // Página protegida sin contraseña: se espera a que acceso-alumnos.js descifre el contenido.
  if (window.EdisonAcceso && window.EdisonAcceso.pendiente()) document.addEventListener('acceso:contenido', arrancar, { once: true });
  else arrancar();

  function bloqueada() {
    main.innerHTML = '';
    main.appendChild(el('div', { class: 'bloque acceso-gate', lang: 'en' }, [
      el('p', { class: 'acceso-icono', text: '🔒' }),
      el('h2', {}, ['Included for Edison Spanish students · ', el('a', { href: 'https://www.edisonspanish.com/#section-5b0a4ba521825', text: 'Book a trial class' })]),
      el('p', {}, [el('a', { href: '#acceso', 'data-acceso-abrir': '', text: 'Already a student? Log in' })])
    ]));
    document.addEventListener('acceso:entrada', function () { location.reload(); }, { once: true });
  }

  function error(msg) {
    main.innerHTML = '';
    quitarCta();
    main.appendChild(el('div', { class: 'bloque' }, [el('h1', { text: 'Ups' }), el('p', { text: msg }), el('p', {}, [el('a', { href: raiz || './', text: 'Ver todas las lecturas' })])]));
  }

  // Catálogo: lecturas/indice.json agrupado por nivel (portada, título, nivel, país). Enlaces: <carpeta>/
  function catalogo() {
    // Si el HTML ya trae el catálogo (generado por _build_seo), no lo volvemos a pintar.
    aplicarNivel(null);
    quitarCta();
    if (main.querySelector('.catalogo li')) return;
    var NIVELES = { A1: 'Acceso', A2: 'Plataforma', B1: 'Umbral', B2: 'Avanzado', C1: 'Dominio', C2: 'Maestría' };
    getJSON(raiz + 'lecturas/indice.json').then(function (I) {
      var serie = I.serie || 'Lecturas culturales';
      document.title = serie + ' · Edison Spanish';
      main.innerHTML = '';
      var grupos = {}, orden = [];
      (I.lecturas || []).forEach(function (x) {
        var n = x.nivel || 'Otros';
        if (!grupos[n]) { grupos[n] = []; orden.push(n); }
        grupos[n].push(x);
      });
      var claves = Object.keys(NIVELES);
      orden.sort(function (a, b) { var i = claves.indexOf(a), j = claves.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
      var cab = el('section', { class: 'bloque catalogo-cab' }, [
        el('h1', { text: serie }),
        el('p', { class: 'entradilla', text: 'Historias cortas sobre costumbres del mundo hispano. Elige tu nivel y una lectura.' }),
        el('nav', { class: 'niveles-nav', 'aria-label': 'Niveles' }, [el('ul', {}, orden.map(function (n) {
          return el('li', {}, [el('a', { href: '#nivel-' + n, class: 'nivel-salto', 'data-nivel': n }, [el('b', { text: n }), ' ' + (NIVELES[n] || '') + ' · ' + grupos[n].length])]);
        }))])
      ]);
      main.appendChild(cab);
      orden.forEach(function (n) {
        var ul = el('ul', { class: 'catalogo' });
        grupos[n].forEach(function (x) {
          var dir = 'lecturas/' + x.carpeta + '/';
          var pic = null;
          if (x.miniatura) {
            var webp = /\.webp$/i.test(x.miniatura);
            pic = el('picture', {}, [
              webp && x.respaldo ? el('source', { srcset: dir + x.miniatura, type: 'image/webp' }) : null,
              el('img', { src: dir + (webp && x.respaldo ? x.respaldo : x.miniatura), alt: x.titulo || '', loading: 'lazy', decoding: 'async', width: 1152, height: 768 })
            ]);
          }
          ul.appendChild(el('li', { 'data-carpeta': x.carpeta, 'data-nivel': x.nivel || n }, [el('a', { href: x.carpeta + '/' }, [
            pic,
            el('div', { class: 'info' }, [
              el('p', { class: 'meta' }, [el('span', { class: 'nivel', text: x.nivel }), x.pais ? el('span', { class: 'pais', text: x.pais }) : null]),
              el('strong', { text: x.titulo }),
              x.etiqueta ? el('span', { class: 'tema', text: x.etiqueta }) : null
            ])
          ])]));
        });
        main.appendChild(el('section', { class: 'bloque nivel-grupo', id: 'nivel-' + n, 'data-nivel': n, 'aria-labelledby': 'hn-' + n }, [
          el('h2', { id: 'hn-' + n }, [el('span', { class: 'nivel-insignia', text: n }), ' ' + (NIVELES[n] || n)]), ul]));
      });
    }).catch(function () { error('No se pudo cargar la lista de lecturas.'); });
  }

  /* ---------- página de lectura ---------- */
  function render(L, E) {
    document.title = L.titulo + ' · ' + (L.nivel || '') + ' · Lecturas culturales · Edison Spanish';
    aplicarNivel(L.nivel);
    main.innerHTML = '';
    var imgs = L.imagenes || [];
    var portada = imgs.filter(function (i) { return i.tipo === 'portada'; })[0];

    if (portada) main.appendChild(el('section', { class: 'portada' }, [el('figure', {}, [imagen(base, portada, 'portada')])]));
    main.appendChild(el('header', { class: 'cabecera' }, [el('div', { class: 'cabecera-caja' }, [
      el('ul', { class: 'etiquetas', 'aria-label': 'Nivel y tema' }, [
        el('li', { class: 'nivel', title: 'Nivel del MCER', text: L.nivel }),
        L.etiqueta ? el('li', { class: 'tema', text: L.etiqueta }) : null]),
      el('h1', { text: L.titulo }),
      L.entradilla ? el('p', { class: 'entradilla', text: L.entradilla }) : null
    ])]));

    main.appendChild(bloqueAudio(L));
    main.appendChild(bloqueTexto(L, imgs));
    if (hayGrafico(L.grafico)) main.appendChild(bloqueGrafico(L.grafico));
    if (L.glosario && L.glosario.length) main.appendChild(bloqueGlosario(L.glosario));
    if (E && E.ejercicios && E.ejercicios.length) main.appendChild(bloqueEjercicios(L, E.ejercicios, E.mas_practica_titulo));
    asegurarCta();
  }

  // Página estática: se conserva portada y cabecera ya presentes en el HTML;
  // el reproductor, las glosas, el gráfico, el glosario y los ejercicios se añaden aquí.
  function mejorar(L, E) {
    document.title = L.titulo + ' · ' + (L.nivel || '') + ' · Lecturas culturales · Edison Spanish';
    aplicarNivel(L.nivel);
    var imgs = L.imagenes || [];
    var keep = [main.querySelector('.portada'), main.querySelector('.cabecera')].filter(Boolean);
    main.innerHTML = '';
    keep.forEach(function (n) { main.appendChild(n); });
    main.appendChild(bloqueAudio(L));
    main.appendChild(bloqueTexto(L, imgs));
    if (hayGrafico(L.grafico)) main.appendChild(bloqueGrafico(L.grafico));
    if (L.glosario && L.glosario.length) main.appendChild(bloqueGlosario(L.glosario));
    if (E && E.ejercicios && E.ejercicios.length) main.appendChild(bloqueEjercicios(L, E.ejercicios, E.mas_practica_titulo));
    asegurarCta();
  }

  // Corta en frases solo fuera de las comillas «…» y antes de mayúscula (o ¿ ¡ «).
  function frases(t) {
    var out = [], ini = 0, dentro = 0;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (c === '«') dentro++;
      else if (c === '»') dentro = Math.max(0, dentro - 1);
      if (dentro === 0 && /[.!?…»]/.test(c) && t[i + 1] === ' ' && /[A-ZÁÉÍÓÚÑ¿¡«]/.test(t[i + 2] || '') && (c !== '»' || /[.!?…]/.test(t[i - 1]))) {
        out.push(t.slice(ini, i + 1).trim()); ini = i + 2;
      }
    }
    if (ini < t.length) out.push(t.slice(ini).trim());
    return out.filter(Boolean);
  }
  function archivoAudio(L) {
    /* estado "listo" (también mp3/grabado/disponible): reproduce lecturaNN.mp3.
       voz_del_navegador / pendiente: solo TTS. Si el MP3 no carga, se usa la voz del navegador. */
    var a = L.audio || {};
    var est = String(a.estado || '');
    if (est === 'voz_del_navegador' || est === 'pendiente') return null;
    var listo = !est || est === 'listo' || est === 'mp3' || est === 'grabado' || est === 'disponible';
    var archivo = a.archivo || a.mp3 || (listo ? param + '.mp3' : null);
    return archivo || null;
  }
  function bloqueAudio(L) {
    var caja = el('div', { class: 'audio' });
    var sec = el('section', { class: 'bloque', 'aria-labelledby': 'h-audio' }, [el('h2', { id: 'h-audio' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '🎧' }), 'Escucha la lectura']), caja]);
    // Frase por frase (Chrome corta los enunciados largos); pausa más larga entre párrafos. Fallback si no hay MP3.
    var partes = [];
    [L.titulo].concat(L.texto_parrafos || []).filter(Boolean).forEach(function (p) {
      var fr = frases(String(p).replace(/\s+/g, ' ').trim());
      fr.map(function (f) { return f.trim(); }).filter(Boolean).forEach(function (f, k, a) { partes.push({ t: f, pausa: k === a.length - 1 ? 700 : 150 }); });
    });
    var mp3 = archivoAudio(L), audioEl = null;
    if (mp3) {
      audioEl = el('audio', { class: 'd-audio', controls: true, controlslist: 'nodownload noplaybackrate', preload: 'metadata', src: base + mp3, oncontextmenu: function (ev) { ev.preventDefault(); } });
      caja.appendChild(audioEl);
      caja.classList.add('con-mp3');
    }
    var bPlay = el('button', { type: 'button', class: 'btn d-play', text: '▶ Escuchar la lectura' });
    var bLento = el('button', { type: 'button', class: 'btn sec d-lento', text: '🐢 Más despacio' });
    var bPausa = el('button', { type: 'button', class: 'btn sec d-pausa', hidden: true, text: '⏸ Pausa' });
    var bStop = el('button', { type: 'button', class: 'btn sec d-stop', hidden: true, text: '⏹ Detener' });
    var estado = el('p', { class: 'pronto' });
    [bPlay, bLento, bPausa, bStop, estado].forEach(function (n) { caja.appendChild(n); });
    var turno = 0, pausado = false;
    function reiniciar() { bPausa.hidden = true; bStop.hidden = true; bPausa.textContent = '⏸ Pausa'; pausado = false; }
    function pararMp3() { if (audioEl && !audioEl.paused) try { audioEl.pause(); } catch (e) {} }
    function pararTts() { turno++; try { window.speechSynthesis.cancel(); } catch (e) {} reiniciar(); }
    function leer(rate) {
      if (!Voz.soporte || !Voz.voz) { estado.textContent = 'Tu navegador no tiene una voz en español. Puedes leer el texto y usar la traducción.'; return; }
      pararMp3();
      window.speechSynthesis.cancel();
      var mio = ++turno, i = 0;
      bPausa.hidden = false; bStop.hidden = false; pausado = false; bPausa.textContent = '⏸ Pausa';
      function sig() {
        if (mio !== turno) return;
        if (i >= partes.length) { reiniciar(); return; }
        var parte = partes[i++];
        var u = new SpeechSynthesisUtterance(parte.t);
        u.voice = Voz.voz; u.lang = Voz.voz.lang; u.rate = rate;
        u.onend = function () { setTimeout(sig, parte.pausa); };
        u.onerror = function () { if (mio === turno) reiniciar(); };
        window.speechSynthesis.speak(u);
      }
      sig();
    }
    if (audioEl) {
      audioEl.addEventListener('play', pararTts);
      audioEl.addEventListener('error', function () {
        audioEl.hidden = true;
        caja.classList.remove('con-mp3');
        caja.classList.add('sin-mp3');
      });
    }
    bPlay.addEventListener('click', function () { leer(0.9); });
    bLento.addEventListener('click', function () { leer(0.7); });
    bPausa.addEventListener('click', function () {
      if (!pausado) { window.speechSynthesis.pause(); pausado = true; bPausa.textContent = '▶ Seguir'; }
      else { window.speechSynthesis.resume(); pausado = false; bPausa.textContent = '⏸ Pausa'; }
    });
    bStop.addEventListener('click', function () { turno++; window.speechSynthesis.cancel(); reiniciar(); });
    window.addEventListener('pagehide', function () { try { window.speechSynthesis.cancel(); } catch (e) {} pararMp3(); });
    Voz.cargar().then(function (v) {
      if (caja.classList.contains('con-mp3')) return; // el MP3 es el reproductor principal
      if (!Voz.soporte || !v) { bPlay.disabled = true; bLento.disabled = true; estado.textContent = 'Tu navegador no tiene una voz en español. Puedes leer el texto y usar la traducción.'; return; }
      var l = String(v.lang || '').replace('_', '-').toLowerCase();
      estado.textContent = (l === 'es-es' || l === 'es') ? 'Tu dispositivo solo tiene una voz de España; la pronunciación puede variar un poco.' : 'Voz de tu dispositivo.';
    });
    return sec;
  }

  /* --- glosario dentro del texto --- */
  function indiceGlosario(G) {
    var mapa = {}, terms = [];
    G.forEach(function (g) {
      var formas = (g.formas && g.formas.length) ? g.formas : [g.palabra];
      formas.forEach(function (f) { var k = f.toLowerCase(); if (!mapa[k]) { mapa[k] = g; terms.push(f); } });
    });
    terms.sort(function (a, b) { return b.length - a.length; });
    if (!terms.length) return null;
    var re = new RegExp('(?<![\\p{L}\\p{N}])(' + terms.map(escRe).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
    return { re: re, mapa: mapa };
  }
  var nGlosa = 0;
  function conGlosas(texto, idx) {
    var frag = document.createDocumentFragment();
    if (!idx) { frag.appendChild(document.createTextNode(texto)); return frag; }
    var last = 0, m;
    idx.re.lastIndex = 0;
    while ((m = idx.re.exec(texto))) {
      if (m.index > last) frag.appendChild(document.createTextNode(texto.slice(last, m.index)));
      var g = idx.mapa[m[1].toLowerCase()];
      frag.appendChild(el('button', { type: 'button', class: 'glosa', 'data-en': g.traduccion_en, 'aria-expanded': 'false', 'aria-controls': 'glosa-pop', id: 'gl' + (++nGlosa), text: m[1] }));
      last = m.index + m[1].length;
    }
    if (last < texto.length) frag.appendChild(document.createTextNode(texto.slice(last)));
    return frag;
  }

  function bloqueTexto(L, imgs) {
    var idx = L.glosario ? indiceGlosario(L.glosario) : null;
    var T = L.traduccion_parrafos || [];
    var cont = el('div', { class: 'texto' });
    var todos = el('button', { type: 'button', class: 'btn sec peq', 'aria-pressed': 'false', id: 'trad-todo' }, ['Mostrar traducción']);
    var tools = el('div', { class: 'herramientas' }, [T.length ? todos : null, idx ? el('p', { class: 'pista', text: 'Toca las palabras subrayadas para ver su significado en inglés.' }) : null]);
    var botones = [];
    function poner(btn, abierto) {
      var en = document.getElementById(btn.getAttribute('aria-controls'));
      en.hidden = !abierto; btn.setAttribute('aria-expanded', String(abierto));
      btn.textContent = abierto ? 'Ocultar traducción' : 'Ver traducción';
    }
    (L.texto_parrafos || []).forEach(function (p, i) {
      var d = el('div', { class: 'parrafo' }, [el('p', { class: 'es' }, [conGlosas(p, idx)])]);
      if (T[i]) {
        var b = el('button', { type: 'button', class: 'ver-trad', 'aria-expanded': 'false', 'aria-controls': 'trad' + i, text: 'Ver traducción' });
        b.addEventListener('click', function () { poner(b, b.getAttribute('aria-expanded') !== 'true'); sincTodo(); });
        botones.push(b);
        d.appendChild(b);
        d.appendChild(el('p', { class: 'en', id: 'trad' + i, lang: 'en', hidden: true, text: T[i] }));
      }
      cont.appendChild(d);
      imgs.forEach(function (im) {
        if (im.tipo !== 'portada' && (im.despues_parrafo === i + 1)) cont.appendChild(figura(im));
      });
    });
    // imágenes sin posición: al final del texto
    imgs.forEach(function (im) { if (im.tipo !== 'portada' && !im.despues_parrafo) cont.appendChild(figura(im)); });
    function sincTodo() {
      var abiertos = botones.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; }).length;
      var all = abiertos === botones.length;
      todos.setAttribute('aria-pressed', String(all));
      todos.textContent = all ? 'Ocultar traducción' : 'Mostrar traducción';
    }
    todos.addEventListener('click', function () {
      var abrir = todos.getAttribute('aria-pressed') !== 'true';
      botones.forEach(function (b) { poner(b, abrir); }); sincTodo();
      decir(abrir ? 'Traducción visible' : 'Traducción oculta');
    });
    return el('section', { class: 'bloque', 'aria-labelledby': 'h-texto' }, [el('h2', { id: 'h-texto', class: 'sr', text: 'Texto' }), tools, cont]);
  }
  function figura(im) {
    return el('figure', { class: 'fig' }, [imagen(base, im), im.pie ? el('figcaption', { text: im.pie }) : null]);
  }

  // el bloque del gráfico solo aparece si hay imagen o datos (null, {}, "" → no se muestra)
  function hayGrafico(G) { return !!(G && typeof G === 'object' && (G.archivo || (Array.isArray(G.datos) && G.datos.length))); }
  function bloqueGrafico(G) {
    // ícono del título: genérico 📊; se cambia con "grafico.icono" en el JSON ("" = sin ícono)
    var ico = (typeof G.icono === 'string') ? G.icono : '📊';
    var sec = el('section', { class: 'bloque', 'aria-labelledby': 'h-graf' }, [el('h2', { id: 'h-graf' }, [ico ? el('span', { class: 'ico', 'aria-hidden': 'true', text: ico }) : null, G.titulo || 'Gráfico'])]);
    if (G.archivo) sec.appendChild(el('figure', { class: 'fig' }, [imagen(base, { archivo: G.archivo, webp: G.webp, alt: G.alt || G.titulo, ancho: G.ancho, alto: G.alto }), G.nota ? el('figcaption', { text: G.nota }) : null]));
    if (G.datos && G.datos.length) {
      var cols = Object.keys(G.datos[0]);
      var nombres = G.columnas || {};
      var tabla = el('table', {}, [
        el('caption', { class: 'sr', text: G.titulo }),
        el('thead', {}, [el('tr', {}, cols.map(function (c) { return el('th', { scope: 'col', text: nombres[c] || (c.charAt(0).toUpperCase() + c.slice(1)) }); }))]),
        el('tbody', {}, G.datos.map(function (r) { return el('tr', {}, cols.map(function (c, i) { return el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, [String(r[c])]); })); }))
      ]);
      var estrecho = window.matchMedia && matchMedia('(max-width: 40rem)').matches;
      sec.appendChild(el('details', { open: estrecho }, [el('summary', { text: 'Ver los datos en una tabla' }), tabla]));
    }
    return sec;
  }

  function bloqueGlosario(G) {
    var dl = el('dl');
    G.forEach(function (g) { dl.appendChild(el('dt', { text: g.palabra })); dl.appendChild(el('dd', { lang: 'en', text: g.traduccion_en })); });
    return el('section', { class: 'bloque glosario', 'aria-label': 'Glosario' }, [el('details', {}, [el('summary', { text: '📖 Glosario (' + G.length + ' palabras)' }), dl])]);
  }

  /* --- popover del glosario --- */
  var actual = null, fijo = false;
  function mostrar(btn) {
    if (actual && actual !== btn) actual.setAttribute('aria-expanded', 'false');
    actual = btn;
    btn.setAttribute('aria-expanded', 'true');
    pop.firstChild.textContent = btn.getAttribute('data-en');
    pop.hidden = false;
    btn.setAttribute('aria-describedby', 'glosa-pop');
    var r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    var vw = document.documentElement.clientWidth;
    var cx = r.left + r.width / 2;
    var left = Math.max(8, Math.min(vw - pw - 8, cx - pw / 2));
    var arriba = r.top > ph + 16;
    var top = arriba ? r.top - ph - 10 : r.bottom + 10;
    pop.dataset.lado = arriba ? 'arriba' : 'abajo';
    pop.style.left = (left + window.scrollX) + 'px';
    pop.style.top = (top + window.scrollY) + 'px';
    pop.style.setProperty('--flecha', Math.max(12, Math.min(pw - 12, cx - left)) + 'px');
  }
  function ocultar() {
    if (actual) { actual.setAttribute('aria-expanded', 'false'); actual.removeAttribute('aria-describedby'); }
    actual = null; fijo = false; pop.hidden = true;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.glosa');
    if (b) {
      if (actual === b && fijo) { ocultar(); return; }
      mostrar(b); fijo = true; decir(b.textContent + ': ' + b.getAttribute('data-en'));
      return;
    }
    if (actual) ocultar();
  });
  var hoverOK = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hoverOK) {
    document.addEventListener('mouseover', function (e) { var b = e.target.closest && e.target.closest('.glosa'); if (b && !fijo) mostrar(b); });
    document.addEventListener('mouseout', function (e) { var b = e.target.closest && e.target.closest('.glosa'); if (b && !fijo && b === actual) ocultar(); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && actual) { var b = actual; ocultar(); b.focus(); } });
  document.addEventListener('focusout', function (e) { if (actual && e.target === actual) setTimeout(function () { if (actual && document.activeElement !== actual) ocultar(); }, 0); });
  window.addEventListener('resize', function () { if (actual) mostrar(actual); });

  /* ---------- ejercicios ---------- */

  /* sonidos-ejercicios v1 */
  var SON_CLAVE = 'lecturas:sonido', sonCtx = null;
  function sonidoActivo() { try { return localStorage.getItem(SON_CLAVE) !== 'off'; } catch (e) { return true; } }
  // correcto: arpegio ascendente suave (do–mi–sol–do); incorrecto: dos notas graves y cortas, sin estridencia
  function sonido(ok) {
    if (!sonidoActivo()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      sonCtx = sonCtx || new AC();
      if (sonCtx.state === 'suspended' && sonCtx.resume) sonCtx.resume();
      var t0 = sonCtx.currentTime + 0.02, sal = sonCtx.createGain();
      sal.gain.value = ok ? 0.20 : 0.16; sal.connect(sonCtx.destination);
      var notas = ok ? [[523.25, 0, 0.32], [659.25, 0.07, 0.32], [783.99, 0.14, 0.34], [1046.5, 0.21, 0.5]]
                     : [[246.94, 0, 0.2], [196.00, 0.13, 0.34]];
      notas.forEach(function (n) {
        [['sine', 1], ['triangle', ok ? 0.25 : 0.35]].forEach(function (capa) {
          var o = sonCtx.createOscillator(), g = sonCtx.createGain(), t = t0 + n[1];
          o.type = capa[0]; o.frequency.setValueAtTime(n[0], t);
          if (!ok) o.frequency.exponentialRampToValueAtTime(n[0] * 0.94, t + n[2]);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(capa[1], t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
          o.connect(g); g.connect(sal); o.start(t); o.stop(t + n[2] + 0.05);
        });
      });
    } catch (e) {}
  }
  function cambiarSonido(b) {
    var on = !sonidoActivo();
    try { localStorage.setItem(SON_CLAVE, on ? 'on' : 'off'); } catch (e) {}
    b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '🔊' : '🔇';
    b.title = on ? 'Sound effects: on (tap to mute)' : 'Sound effects: off (tap to turn on)';
    if (on) sonido(true);
  }
  function animar(n, cls) { if (!n) return; n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); }

  /* --- voz: speechSynthesis (fallback si el MP3 no carga; también ejercicios) --- */
  var Voz = {
    soporte: 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function',
    voz: null, promesa: null,
    elegir: function () {
      var vs = window.speechSynthesis.getVoices() || [];
      // Voz de América (criterios_lengua.md): es-US, es-MX, es-419 y otras es-* de América; nunca es-ES.
      var america = vs.filter(function (v) { var l = String(v.lang || '').replace('_', '-').toLowerCase(); return l.indexOf('es') === 0 && l !== 'es-es' && l !== 'es'; });
      function de2(pref) { return america.filter(function (v) { return String(v.lang).replace('_', '-').toLowerCase().indexOf(pref) === 0; })[0]; }
      // último recurso: cualquier voz en español, incluida es-ES (con nota)
      var cualquiera = vs.filter(function (v) { return String(v.lang || '').toLowerCase().indexOf('es') === 0; });
      return de2('es-us') || de2('es-mx') || de2('es-419') || america[0] || cualquiera[0] || null;
    },
    cargar: function () {
      if (!Voz.soporte) return Promise.resolve(null);
      if (Voz.promesa) return Voz.promesa;
      Voz.promesa = new Promise(function (ok) {
        var v = Voz.elegir();
        if (v) return ok(Voz.voz = v);
        var hecho = false;
        function fin() { if (hecho) return; hecho = true; ok(Voz.voz = Voz.elegir()); }
        try { window.speechSynthesis.addEventListener('voiceschanged', fin); } catch (e) {}
        setTimeout(fin, 1500);
      });
      return Voz.promesa;
    },
    decir: function (texto, rate) {
      if (!Voz.soporte || !Voz.voz) return false;
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(texto);
        u.voice = Voz.voz; u.lang = Voz.voz.lang; u.rate = rate || 0.9;
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    }
  };
  var Reconocer = window.SpeechRecognition || window.webkitSpeechRecognition || null;

  // botones Escuchar / Más despacio (+ «Ver la frase» si no hay voz)
  function botonesVoz(texto) {
    var frase = el('p', { class: 'frase-oculta', hidden: true, text: '«' + texto + '»' });
    var b1 = el('button', { type: 'button', class: 'btn peq voz', text: '▶ Escuchar' });
    var b2 = el('button', { type: 'button', class: 'btn sec peq voz', text: '🐢 Más despacio' });
    var ver = el('button', { type: 'button', class: 'btn sec peq ver-frase', hidden: true, text: '👁 Ver la frase' });
    b1.addEventListener('click', function () { if (Voz.decir(texto, 0.9)) animar(b1, 'pulso'); else { ver.hidden = false; } });
    b2.addEventListener('click', function () { if (Voz.decir(texto, 0.7)) animar(b2, 'pulso'); else { ver.hidden = false; } });
    ver.addEventListener('click', function () { frase.hidden = false; ver.hidden = true; });
    var fila = el('div', { class: 'fila-voz' }, [b1, b2, ver]);
    return { fila: fila, frase: frase, ver: ver };
  }
  function avisoVoz(caja, botones) {
    Voz.cargar().then(function (v) {
      if (caja.querySelector('.aviso-voz')) return;
      var donde = caja.querySelector('.consigna').nextSibling;
      if (v) {
        if (/^es[-_]es$/i.test(String(v.lang || ''))) caja.insertBefore(el('p', { class: 'fb nota aviso-voz voz-espana', text: 'Tu dispositivo solo tiene una voz de España; la pronunciación puede variar un poco.' }), donde);
        return;
      }
      caja.insertBefore(el('p', { class: 'fb nota aviso-voz sin-voz', text: 'Tu navegador no tiene una voz en español. Puedes leer la frase con «Ver la frase» (prueba en Chrome, Edge o Safari para escucharla).' }), donde);
      botones.forEach(function (b) { b.ver.hidden = false; });
    });
  }

  /* --- estructura: principal + «Más práctica» y progreso --- */
  var ETIQ = { Leer: '📖', Escuchar: '🎧', Escribir: '✏️', Hablar: '🎤', Cultura: '🌎' };
  function bloqueEjercicios(L, todos, extraTitulo) {
    var visibles = todos.filter(function (e) { return TIPOS[e.tipo] && !(e.requiere === 'reconocimiento_voz' && !Reconocer); });
    var lista = visibles.filter(function (e) { return e.seccion !== 'mas_practica'; });
    var mas = visibles.filter(function (e) { return e.seccion === 'mas_practica'; });
    var principales = todos.filter(function (e) { return e.seccion !== 'mas_practica'; });
    function numCanonico(ej) { var i = principales.indexOf(ej); return i >= 0 ? i + 1 : 0; }
    var hechos = {}, mejores = {}, rondas = {};
    var barra = el('i');
    var txtProg = el('span', { class: 'txt-prog', text: '0 de ' + lista.length });
    var bSon = el('button', { type: 'button', class: 'son', 'aria-pressed': String(sonidoActivo()), 'aria-label': 'Sound effects', title: sonidoActivo() ? 'Sound effects: on (tap to mute)' : 'Sound effects: off (tap to turn on)', text: sonidoActivo() ? '🔊' : '🔇' });
    bSon.addEventListener('click', function () { cambiarSonido(bSon); });
    var sec = el('section', { class: 'bloque', 'aria-labelledby': 'h-ej', id: 'ejercicios' }, [
      el('h2', { id: 'h-ej' }, [el('span', { class: 'ico', 'aria-hidden': 'true', text: '✏️' }), 'Ahora, practica']),
      el('div', { class: 'progreso' }, [el('div', { class: 'barra-prog', 'aria-hidden': 'true' }, [barra]), txtProg, bSon])
    ]);
    function puntos(id, n) {
      if (!(n <= (mejores[id] || 0))) mejores[id] = n;
    }
    function hecho(id, esExtra) {
      if (esExtra) return;
      hechos[id] = true; var n = Object.keys(hechos).length;
      barra.style.width = (100 * n / lista.length) + '%';
      txtProg.textContent = n + ' de ' + lista.length + (n === lista.length ? ' · completado' : '');
    }
    function pintar(ej, num, esExtra) {
      var id = ej.id || ('e' + num);
      var caja = el('section', { class: 'ejercicio', id: 'ej-' + id, 'data-tipo': ej.tipo, 'aria-labelledby': 'ejh-' + id }, [
        el('div', { class: 'habilidades' }, (ej.habilidades || []).map(function (h) { return el('span', { class: 'hab', 'data-h': h, text: (ETIQ[h] ? ETIQ[h] + ' ' : '') + h }); })),
        el('h3', { id: 'ejh-' + id }, [el('span', { class: 'num', text: num + '.' }), ej.titulo || '']),
        el('p', { class: 'consigna', text: ej.consigna || '' })
      ]);
      rondas[id] = (rondas[id] || 0) + 1;
      (ej.items || []).forEach(function (it, idx) { if (it && typeof it === 'object' && !it._n) it._n = idx + 1; });
      (ej.pares || []).forEach(function (it, idx) { if (it && typeof it === 'object' && !it._n) it._n = idx + 1; });
      var ultimo = 0, errores = [];
      var api = {
        listo: function () { hecho(id, esExtra); document.dispatchEvent(new CustomEvent('ejercicio:terminado', { detail: { ejercicio: id, titulo: ej.titulo || '', numero: numCanonico(ej) || num, aciertos: ultimo, total: (ej.items && ej.items.length) || (ej.pares && ej.pares.length) || (ej.pasos && ej.pasos.length) || (ej.zonas && ej.zonas.length) || 1, detalles: (function () { try { if (typeof formatearErrores !== 'function') return ''; var s = formatearErrores(errores); return s == null ? '' : s; } catch (e) { return ''; } })() } })); },
        puntos: function (n) { ultimo = n; puntos(id, n); },
        error: function (e) { if (e) errores.push(e); },
        limpiarErrores: function () { errores = []; },
        clave: id + ':' + rondas[id],
        ronda: rondas[id],
        reiniciar: function () { var nueva = pintar(ej, num, esExtra); caja.replaceWith(nueva); var h = nueva.querySelector('h3'); h.setAttribute('tabindex', '-1'); h.focus(); }
      };
      TIPOS[ej.tipo](caja, ej, L, api);
      return caja;
    }
    lista.forEach(function (ej, i) { sec.appendChild(pintar(ej, i + 1, false)); });
    if (mas.length) {
      var det = el('details', { class: 'mas-practica', id: 'mas-practica' }, [el('summary', { text: '➕ ' + (extraTitulo || 'Más práctica') + ' (' + mas.length + (mas.length === 1 ? ' ejercicio' : ' ejercicios') + ')' })]);
      mas.forEach(function (ej, k) { det.appendChild(pintar(ej, lista.length + k + 1, true)); });
      sec.appendChild(det);
    }
    return sec;
  }

  /* --- piezas comunes --- */
  /* ---------- registro de errores para «Progreso web» (máx. 10000 chars, JSON válido) ---------- */
  function limpiarTxtErr(s, max) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return max && t.length > max ? t.slice(0, Math.max(1, max - 1)) + '…' : t;
  }
  function formatearErrores(lista, prefijo) {
    try {
      var MAX = 10000;
      var pre = prefijo ? limpiarTxtErr(prefijo) : '';
      var arr = Array.isArray(lista) ? lista.filter(Boolean) : [];
      function obj(it, lim) {
        return {
          n: typeof it.n === 'number' ? it.n : (+it.n || 0),
          pregunta: limpiarTxtErr(it.pregunta, lim[0]) || '(sin enunciado)',
          respuesta: limpiarTxtErr(it.respuesta, lim[1]) || '(sin respuesta)',
          correcta: limpiarTxtErr(it.correcta, lim[2]) || '(sin dato)'
        };
      }
      if (!arr.length) {
        var sin = pre ? (pre + ' | sin errores') : 'sin errores';
        return sin.length <= MAX ? sin : limpiarTxtErr(pre, MAX - 14) + ' | sin errores';
      }
      var sep = pre ? ' | errores: ' : 'errores: ';
      var reserva = 150;
      if (pre && pre.length + sep.length + reserva > MAX) pre = limpiarTxtErr(pre, Math.max(24, MAX - sep.length - reserva));
      var base = pre + sep;
      var niveles = [[200, 120, 120], [120, 80, 80]];
      for (var k = 0; k < niveles.length; k++) {
        var todo = arr.map(function (it) { return obj(it, niveles[k]); });
        var cand = base + JSON.stringify(todo);
        if (cand.length <= MAX) return cand;
      }
      var packed = [];
      for (var i = 0; i < arr.length; i++) {
        var next = packed.concat([obj(arr[i], niveles[1])]);
        if ((base + JSON.stringify(next)).length <= MAX) packed = next;
        else break;
      }
      if (!packed.length) {
        var uno = [obj(arr[0], [48, 28, 28])];
        if ((base + JSON.stringify(uno)).length <= MAX) packed = uno;
        else packed = [obj(arr[0], [28, 18, 18])];
      }
      return base + JSON.stringify(packed);
    } catch (e) { return null; }
  }

  function fb(tipo, texto) { return el('p', { class: 'fb ' + tipo, text: texto }); }
  function limpiar(caja) { caja.querySelectorAll('.fb:not(.aviso-voz)').forEach(function (n) { n.remove(); }); caja.querySelectorAll('.ok,.mal').forEach(function (n) { n.classList.remove('ok', 'mal'); }); }
  function nota(bien, total) {
    var r = bien + ' de ' + total;
    if (bien === total) return r + ' · Todo correcto.';
    if (bien >= total - 1) return r + ' · Casi todo. Mira las explicaciones.';
    return r + ' · Vuelve al texto y prueba otra vez.';
  }
  function acciones(caja, comprobar, api) {
    var res = el('p', { class: 'resultado', role: 'status' });
    var b = el('button', { type: 'button', class: 'btn comprobar', text: 'Comprobar' });
    var otra = el('button', { type: 'button', class: 'btn sec peq otra', hidden: true, text: '↻ Otra vez' });
    if (api) otra.addEventListener('click', api.reiniciar);
    b.addEventListener('click', comprobar);
    caja.appendChild(el('div', { class: 'acciones' }, [b, res, otra]));
    res.otra = otra; res.comprobar = b;
    return res;
  }
  function terminarIntento(res, api) {
    if (res && res.comprobar) res.comprobar.disabled = true;
    if (res && res.otra) res.otra.hidden = false;
    api.listo();
  }
  function pieInstantaneo(caja, api) {
    var res = el('p', { class: 'resultado', role: 'status' });
    var otra = el('button', { type: 'button', class: 'btn sec peq otra', hidden: true, text: '↻ Otra vez' });
    otra.addEventListener('click', api.reiniciar);
    caja.appendChild(el('div', { class: 'acciones' }, [res, otra]));
    return { res: res, otra: otra };
  }
  function faltan(res, n) { res.textContent = n === 1 ? 'Te falta 1 respuesta.' : 'Te faltan ' + n + ' respuestas.'; }
  // compara un texto escrito con las respuestas: 'ok' | {casi, motivo} | null
  function comparar(valor, respuestas) {
    var v = norm(valor);
    if (respuestas.some(function (r) { return norm(r) === v; })) return 'ok';
    var r = respuestas.filter(function (x) { return sinTildes(norm(x)) === sinTildes(v); })[0];
    if (!r) return null;
    var motivo = /ñ/i.test(r) && !/ñ/i.test(valor) ? 'con ñ' : (sinTildes(r) === r && sinTildes(valor) !== valor ? 'sin tilde' : 'con tilde');
    return { casi: r, motivo: motivo };
  }

  // grupo de opciones con corrección instantánea (un intento por ítem)
  var nGrupo = 0;
  function eleccion(item, opciones, correcta, explicacionOK, explicacionMal, alResponder, conImagen) {
    var nombre = 'g' + (++nGrupo);
    var cont = el('div', { class: 'opciones' + (conImagen ? ' tarjetas' : (opciones.every(function (o) { return String(o).length < 22; }) ? ' fila' : '')) });
    opciones.forEach(function (o, k) {
      var contenido = conImagen
        ? el('span', {}, [imagen(base, { archivo: o.respaldo || o.imagen, webp: o.respaldo ? o.imagen : null, alt: o.alt || '' }), el('b', { text: o.texto })])
        : el('span', { text: o });
      cont.appendChild(el('label', { class: 'chip' }, [el('input', { type: 'radio', name: nombre, value: String(k) }), contenido]));
    });
    cont.addEventListener('change', function (e) {
      if (item.dataset.respondido) return;
      item.dataset.respondido = '1';
      var v = +e.target.value, ok = v === correcta;
      cont.querySelectorAll('input').forEach(function (x) { x.disabled = true; });
      cont.children[correcta].classList.add('es-correcta');
      if (!ok) cont.children[v].classList.add('es-mal');
      item.classList.add(ok ? 'ok' : 'mal');
      item.appendChild(fb(ok ? 'ok' : 'mal', ok ? explicacionOK : explicacionMal));
      animar(ok ? cont.children[v] : item, ok ? 'pop' : 'shake');
      sonido(ok);
      var txtOp = function (x) { return x && typeof x === 'object' ? (x.texto || x.alt || '') : String(x == null ? '' : x); };
      alResponder(ok, txtOp(opciones[v]), txtOp(opciones[correcta]));
    });
    return cont;
  }
  // ejercicio de ítems instantáneos: crea ítems con fabricar(item, i, responder)
  function instantaneo(caja, ej, api, fabricar) {
    var bien = 0, hechos = 0;
    var listaItems = itemsDe(ej, api), total = listaItems.length;
    var pie;
    listaItems.forEach(function (it, i) {
      var nodo = fabricar(it, i, function (ok, resp, corr) {
        hechos++; if (ok) bien++; else api.error({ n: it._n || (i + 1), pregunta: (it.decir ? '[audio] ' + it.decir : '') || it.pregunta || it.situacion || it.afirmacion || it.texto || '', respuesta: resp, correcta: corr });
        api.puntos(bien);
        if (hechos === total) { pie.res.textContent = nota(bien, total); pie.otra.hidden = false; api.listo(); }
        else pie.res.textContent = bien + ' de ' + hechos + ' · sigue…';
      });
      nodo.setAttribute('data-i', i);
      caja.appendChild(nodo);
    });
    pie = pieInstantaneo(caja, api);
  }
  function opcionTexto(it) { return '«' + String(it.opciones[it.correcta]).replace(/^«|»$/g, '') + '»'; }

  var TIPOS = {
    opcion_multiple: function (caja, ej, L, api) {
      instantaneo(caja, ej, api, function (it, i, responder) {
        var fs = el('fieldset', { class: 'item' }, [el('legend', { text: it.pregunta })]);
        fs.appendChild(eleccion(fs, it.opciones, it.correcta, '¡Bien! ' + it.explicacion, 'No exactamente. La respuesta es ' + opcionTexto(it) + '. ' + it.explicacion, responder));
        return fs;
      });
    },

    situaciones: function (caja, ej, L, api) {
      instantaneo(caja, ej, api, function (it, i, responder) {
        var fs = el('fieldset', { class: 'item situacion' }, [el('legend', {}, [it.icono ? el('span', { class: 'icono', 'aria-hidden': 'true', text: it.icono }) : null, it.situacion])]);
        fs.appendChild(eleccion(fs, it.opciones, it.correcta, '¡Bien! ' + it.explicacion, 'Mejor: ' + opcionTexto(it) + '. ' + it.explicacion, responder));
        return fs;
      });
    },

    verdadero_falso: function (caja, ej, L, api) {
      instantaneo(caja, ej, api, function (it, i, responder) {
        var fs = el('fieldset', { class: 'item' }, [el('legend', { text: it.afirmacion })]);
        var c = it.correcta ? 0 : 1, que = it.correcta ? 'verdadero. ' : 'falso. ';
        fs.appendChild(eleccion(fs, ['Verdadero', 'Falso'], c, '¡Bien! Es ' + que + 'El texto dice: ' + it.justificacion, 'Mira otra vez: es ' + que + 'El texto dice: ' + it.justificacion, responder));
        return fs;
      });
    },

    clasificar: function (caja, ej, L, api) {
      instantaneo(caja, ej, api, function (it, i, responder) {
        var fs = el('fieldset', { class: 'item' }, [el('legend', { text: it.texto })]);
        fs.appendChild(eleccion(fs, ej.categorias, ej.categorias.indexOf(it.categoria), '¡Bien! ' + it.explicacion, 'Es ' + it.categoria + '. ' + it.explicacion, responder));
        return fs;
      });
    },

    escuchar_elegir: function (caja, ej, L, api) {
      var bots = [];
      instantaneo(caja, ej, api, function (it, i, responder) {
        var bv = botonesVoz(it.decir); bots.push(bv);
        var fs = el('fieldset', { class: 'item escucha' }, [el('legend', { text: (i + 1) + '. ' + it.pregunta }), bv.fila, bv.frase]);
        fs.appendChild(eleccion(fs, it.opciones, it.correcta, '¡Bien! Oíste: «' + it.decir + '» ' + it.explicacion, 'La respuesta es ' + opcionTexto(it) + '. Oíste: «' + it.decir + '» ' + it.explicacion, responder));
        return fs;
      });
      avisoVoz(caja, bots);
    },

    escuchar_imagen: function (caja, ej, L, api) {
      var bots = [];
      instantaneo(caja, ej, api, function (it, i, responder) {
        var bv = botonesVoz(it.decir); bots.push(bv);
        var correctaTxt = ej.opciones[it.correcta].texto;
        var fs = el('fieldset', { class: 'item escucha' }, [el('legend', { text: 'Frase ' + (i + 1) }), bv.fila, bv.frase]);
        fs.appendChild(eleccion(fs, ej.opciones, it.correcta, '¡Bien! «' + it.decir + '» ' + it.explicacion, 'Es «' + correctaTxt + '». «' + it.decir + '» ' + it.explicacion, responder, true));
        return fs;
      });
      avisoVoz(caja, bots);
    },

    dictado: function (caja, ej, L, api) {
      var bots = [], inputs = [];
      var listaItems = itemsDe(ej, api);
      listaItems.forEach(function (it, i) {
        var bv = botonesVoz(it.decir); bots.push(bv);
        var inp = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Dictado ' + (i + 1) });
        inputs.push(inp);
        caja.appendChild(el('div', { class: 'item dictado', 'data-i': i }, [bv.fila, bv.frase, el('p', { class: 'hueco' }, [it.antes + (/[«(¿¡]$/.test(it.antes) ? '' : ' '), inp, (/^[.,;:!?»)]/.test(it.despues) ? '' : ' ') + it.despues])]));
      });
      avisoVoz(caja, bots);
      var res = acciones(caja, function () {
        limpiar(caja);
        var sin = inputs.filter(function (x) { return !x.value.trim(); }).length;
        if (sin) return faltan(res, sin);
        var bien = 0; api.limpiarErrores();
        listaItems.forEach(function (it, i) {
          var d = caja.querySelector('.dictado[data-i="' + i + '"]'), c = comparar(inputs[i].value, it.respuesta);
          if (c) bien++; else api.error({ n: it._n || (i + 1), pregunta: '[audio] ' + (it.decir || it.pista || ''), respuesta: inputs[i].value.trim(), correcta: it.respuesta[0] });
          d.classList.add(c ? 'ok' : 'mal');
          d.appendChild(c && c !== 'ok' ? fb('nota', '¡Correcto! Un detalle: se escribe «' + c.casi + '», ' + c.motivo + '. ' + it.explicacion)
            : fb(c ? 'ok' : 'mal', (c ? '¡Bien! ' : 'Es «' + it.respuesta[0] + '». ') + it.explicacion));
        });
        sonido(bien === ej.items.length);
        res.textContent = nota(bien, ej.items.length); api.puntos(bien); terminarIntento(res, api);
      }, api);
    },

    hablar: function (caja, ej, L, api) {
      if (!Reconocer) { caja.hidden = true; return; }
      var logrados = {};
      var idioma = (ej.idioma && !/^es-es$/i.test(ej.idioma)) ? ej.idioma : 'es-US';
      var pieHablar, listaItems = itemsDe(ej, api);
      function logrado(i) { logrados[i] = true; var n = Object.keys(logrados).length; api.puntos(n); if (n === listaItems.length) { if (pieHablar) pieHablar.otra.hidden = false; api.listo(); } }
      // Respuesta libre: cualquier respuesta razonable (unas palabras) vale; después se muestra un modelo.
      function libre(it, i) {
        var min = it.minimo_palabras || 3;
        var mic = el('button', { type: 'button', class: 'btn mic', text: '🎤 Responder' });
        var estado = el('p', { class: 'estado-mic', 'aria-live': 'polite' });
        var bvm = botonesVoz(it.modelo);
        var caja2 = el('div', { class: 'modelo-libre', hidden: true }, [el('p', { class: 'nota-modelo' }, ['Una respuesta posible: ', el('strong', { text: it.modelo })]), el('div', { class: 'fila-voz' }, [bvm.fila.children[0], bvm.fila.children[1]])]);
        var d = el('div', { class: 'item hablar libre', 'data-i': i }, [el('p', { class: 'preg' }, [el('span', { class: 'etq-libre', text: 'Responde con tus palabras. ' }), it.pregunta]), el('div', { class: 'fila-voz' }, [mic]), estado, caja2]);
        mic.addEventListener('click', function () {
          var r;
          try { r = new Reconocer(); } catch (e) { estado.textContent = 'El micrófono no está disponible en este navegador.'; return; }
          r.lang = idioma; r.interimResults = false; r.maxAlternatives = 3;
          mic.disabled = true; estado.textContent = 'Te escucho…';
          r.onresult = function (e) {
            var alts = [], res0 = e.results[0];
            for (var k = 0; k < res0.length; k++) alts.push(String(res0[k].transcript || '').trim());
            var mejor = alts.sort(function (x, y) { return norm(y).split(' ').length - norm(x).split(' ').length; })[0] || '';
            var n = norm(mejor) ? norm(mejor).split(' ').length : 0;
            limpiar(d);
            if (n >= min) {
              d.classList.add('ok');
              caja2.before(fb('ok', 'Gracias. Oí: «' + mejor + '». No hay una sola respuesta correcta; compara con este modelo.'));
              caja2.hidden = false; sonido(true); logrado(i);
            } else {
              d.classList.add('mal');
              caja2.before(fb('mal', (n ? 'Oí: «' + mejor + '». ' : 'No te oí bien. ') + 'Intenta decir una oración completa, de ' + min + ' palabras o más.'));
              sonido(false);
            }
          };
          r.onerror = function (e) {
            estado.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Necesito permiso para usar el micrófono.' : e.error === 'no-speech' ? 'No te oí. Prueba otra vez.' : 'No se pudo usar el micrófono.';
          };
          r.onend = function () { mic.disabled = false; if (estado.textContent === 'Te escucho…') estado.textContent = ''; };
          try { r.start(); } catch (e) { mic.disabled = false; estado.textContent = 'No se pudo usar el micrófono.'; }
        });
        return d;
      }
      listaItems.forEach(function (it, i) {
        if (it.libre) { caja.appendChild(libre(it, i)); return; }
        var bv = botonesVoz(it.frase);
        var mic = el('button', { type: 'button', class: 'btn mic', text: '🎤 Dilo' });
        var estado = el('p', { class: 'estado-mic', 'aria-live': 'polite' });
        var d = el('div', { class: 'item hablar', 'data-i': i }, [el('p', { class: 'preg' }, [it.contexto + ' ', el('strong', { text: it.frase })]), el('div', { class: 'fila-voz' }, [bv.fila.children[0], bv.fila.children[1], mic]), estado]);
        mic.addEventListener('click', function () {
          var r;
          try { r = new Reconocer(); } catch (e) { estado.textContent = 'El micrófono no está disponible en este navegador.'; return; }
          r.lang = idioma; r.interimResults = false; r.maxAlternatives = 3;
          mic.disabled = true; estado.textContent = 'Te escucho…';
          r.onresult = function (e) {
            var alts = [], res0 = e.results[0];
            for (var k = 0; k < res0.length; k++) alts.push(res0[k].transcript);
            var mejor = alts.map(function (a) { return { a: a, s: parecido(a, it.frase) }; }).sort(function (x, y) { return y.s - x.s; })[0];
            limpiar(d);
            var ok = mejor && mejor.s >= 0.75 && parecidoPalabras(mejor.a, it.frase) >= 0.8;
            d.classList.add(ok ? 'ok' : 'mal');
            var exacto = ok && sinTildes(norm(mejor.a)) === sinTildes(norm(it.frase));
            d.appendChild(fb(ok ? 'ok' : 'mal', ok ? (exacto ? '¡Muy bien! Oí: «' + mejor.a + '».' : '¡Bien! Se dice: «' + it.frase.replace(/[.]$/, '') + '».') : 'Casi. Oí: «' + (mejor ? mejor.a : '…') + '». Escucha el modelo y prueba otra vez.'));
            animar(d, ok ? 'pop' : 'shake'); sonido(ok);
            if (ok) logrado(i);
          };
          r.onerror = function (e) {
            estado.textContent = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Necesito permiso para usar el micrófono.' : e.error === 'no-speech' ? 'No te oí. Prueba otra vez.' : 'No se pudo usar el micrófono.';
          };
          r.onend = function () { mic.disabled = false; if (estado.textContent === 'Te escucho…') estado.textContent = ''; };
          try { r.start(); } catch (e) { mic.disabled = false; estado.textContent = 'No se pudo usar el micrófono.'; }
        });
        caja.appendChild(d);
      });
      pieHablar = pieInstantaneo(caja, api);
      caja.appendChild(el('p', { class: 'contador', text: 'El reconocimiento de voz lo hace tu navegador. No se guarda nada en esta página.' }));
    },

    arrastrar: function (caja, ej, L, api) {
      var fig = el('div', { class: 'lamina' }, [imagen(base, { archivo: ej.respaldo || ej.imagen, webp: ej.respaldo ? ej.imagen : null, alt: ej.alt || '', ancho: ej.ancho, alto: ej.alto })]);
      var salida = el('div', { class: 'salida', 'aria-live': 'polite' });
      var pie = el('p', { class: 'resultado', role: 'status' });
      var palabras = ej.zonas.map(function (z) { return { palabra: z.palabra, explicacion: z.explicacion }; }).concat(ej.distractores || []);
      var bandeja = el('div', { class: 'bandeja', role: 'group', 'aria-label': 'Palabras' });
      var seleccion = null, intentos = {}, bien = 0, hechas = 0;
      // Un solo arrastre a la vez. El fantasma vive en document.body, así que hay que
      // quitarlo siempre: si no, al borrar el chip (colocarlo o reiniciar) se queda flotando.
      var arrastre = { ini: null, chip: null, fantasma: null, arrastrando: false, ultimo: 0, pointerId: null, cerrando: false };
      ej.zonas.forEach(function (z, i) {
        var b = el('button', { type: 'button', class: 'zona', 'data-i': i, style: 'left:' + z.x + '%;top:' + z.y + '%', 'aria-label': 'Lugar ' + (i + 1) + ' en la imagen' }, [el('span', { class: 'n', text: String(i + 1) })]);
        alTocar(b, function () { if (seleccion) colocar(seleccion, b); });
        fig.appendChild(b);
      });
      function elegir(chip) {
        if (seleccion) seleccion.setAttribute('aria-pressed', 'false');
        seleccion = (seleccion === chip) ? null : chip;
        if (seleccion) { seleccion.setAttribute('aria-pressed', 'true'); decir('Elegiste «' + chip.textContent + '». Ahora toca un lugar en la imagen.'); }
        fig.classList.toggle('esperando', !!seleccion);
      }
      function viva() { return caja.isConnected; }
      function quitarFantasmas() {
        if (arrastre.fantasma) { try { arrastre.fantasma.remove(); } catch (e) {} arrastre.fantasma = null; }
        document.querySelectorAll('.palabra.fantasma').forEach(function (n) { n.remove(); });
        if (arrastre.chip) arrastre.chip.classList.remove('levantada');
        fig.querySelectorAll('.zona.encima').forEach(function (zb) { zb.classList.remove('encima'); });
        arrastre.arrastrando = false;
      }
      function terminarArrastre(e, soltar) {
        if (arrastre.cerrando) return;
        if (!arrastre.ini) { quitarFantasmas(); return; }
        if (e && e.pointerId != null && arrastre.pointerId != null && e.pointerId !== arrastre.pointerId) return;
        arrastre.cerrando = true;
        var chip = arrastre.chip, estaba = arrastre.arrastrando, pid = arrastre.pointerId;
        var x = e ? e.clientX : 0, y = e ? e.clientY : 0;
        quitarFantasmas();
        arrastre.ini = null; arrastre.chip = null; arrastre.pointerId = null; arrastre.arrastrando = false;
        if (chip && pid != null) { try { chip.releasePointerCapture(pid); } catch (x) {} }
        try {
          if (estaba) {
            arrastre.ultimo = Date.now();
            var destino = soltar ? zonaEn(x, y) : null;
            if (destino && chip && document.body.contains(chip)) colocar(chip, destino);
          } else if (soltar && chip && document.body.contains(chip) && e && e.pointerType && e.pointerType !== 'mouse') {
            arrastre.ultimo = Date.now();
            elegir(chip);
          }
        } finally { arrastre.cerrando = false; }
      }
      function colocar(chip, zonaBtn) {
        terminarArrastre(null, false);
        var z = ej.zonas[+zonaBtn.dataset.i];
        if (zonaBtn.classList.contains('ok')) return;
        var w = chip.textContent;
        salida.innerHTML = '';
        intentos[zonaBtn.dataset.i] = (intentos[zonaBtn.dataset.i] || 0) + 1;
        if (norm(w) === norm(z.palabra)) {
          zonaBtn.classList.add('ok');
          zonaBtn.innerHTML = ''; zonaBtn.appendChild(el('span', { class: 'etq', text: z.palabra }));
          zonaBtn.setAttribute('aria-label', 'Lugar ' + (+zonaBtn.dataset.i + 1) + ': ' + z.palabra + ', correcto');
          chip.remove(); seleccion = null; fig.classList.remove('esperando');
          if (intentos[zonaBtn.dataset.i] === 1) bien++;
          hechas++;
          salida.appendChild(fb('ok', '¡Bien! «' + z.palabra + '». ' + z.explicacion));
          leyenda.hidden = false;
          leyenda.appendChild(el('li', {}, [el('b', { text: (+zonaBtn.dataset.i + 1) + ' ' }), z.palabra + ' ✓']));
          animar(zonaBtn, 'pop'); sonido(true); api.puntos(bien);
          if (hechas === ej.zonas.length) {
            quitarFantasmas();
            pie.textContent = 'Al primer intento: ' + nota(bien, ej.zonas.length);
            bandeja.querySelectorAll('.palabra').forEach(function (c) { c.disabled = true; });
            otra.hidden = false; api.listo();
          }
        } else {
          if (intentos[zonaBtn.dataset.i] === 1) api.error({ n: +zonaBtn.dataset.i + 1, pregunta: '[imagen] Zona ' + (+zonaBtn.dataset.i + 1), respuesta: w, correcta: z.palabra });
          var p = palabras.filter(function (x) { return x.palabra === w; })[0];
          var esDistractor = (ej.distractores || []).some(function (d) { return d.palabra === w; });
          salida.appendChild(fb('mal', esDistractor ? 'No. ' + p.explicacion : 'Ahí no está «' + w + '». Pista: ' + p.explicacion));
          animar(zonaBtn, 'shake'); animar(chip, 'shake'); sonido(false);
          if (seleccion) { seleccion.setAttribute('aria-pressed', 'false'); seleccion = null; fig.classList.remove('esperando'); }
        }
      }
      function onMove(e) {
        if (!viva() || !arrastre.ini || e.pointerId !== arrastre.pointerId) return;
        var chip = arrastre.chip;
        if (!chip || chip.disabled) { terminarArrastre(e, false); return; }
        if (!arrastre.arrastrando && Math.abs(e.clientX - arrastre.ini.x) + Math.abs(e.clientY - arrastre.ini.y) > 8) {
          if (arrastre.fantasma) { try { arrastre.fantasma.remove(); } catch (err) {} arrastre.fantasma = null; }
          document.querySelectorAll('.palabra.fantasma').forEach(function (n) { n.remove(); });
          arrastre.arrastrando = true;
          arrastre.fantasma = el('span', { class: 'palabra fantasma', 'aria-hidden': 'true', text: chip.textContent });
          document.body.appendChild(arrastre.fantasma); chip.classList.add('levantada');
        }
        if (arrastre.arrastrando && arrastre.fantasma) {
          arrastre.fantasma.style.left = e.clientX + 'px'; arrastre.fantasma.style.top = e.clientY + 'px';
          fig.querySelectorAll('.zona').forEach(function (zb) { zb.classList.remove('encima'); });
          var deb = zonaEn(e.clientX, e.clientY); if (deb) deb.classList.add('encima');
        }
      }
      function onDocUp(e) { if (!viva()) { soltarEscucha(); quitarFantasmas(); return; } terminarArrastre(e, true); }
      function onDocCancel(e) { if (!viva()) { soltarEscucha(); quitarFantasmas(); return; } terminarArrastre(e, false); }
      function onBlur() { if (!viva()) soltarEscucha(); terminarArrastre(null, false); }
      function onVis() { if (document.hidden) onBlur(); }
      function soltarEscucha() {
        document.removeEventListener('pointerup', onDocUp, true);
        document.removeEventListener('pointercancel', onDocCancel, true);
        document.removeEventListener('lostpointercapture', onDocCancel, true);
        document.removeEventListener('pointermove', onMove, true);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('pagehide', onBlur);
      }
      document.addEventListener('pointerup', onDocUp, true);
      document.addEventListener('pointercancel', onDocCancel, true);
      document.addEventListener('lostpointercapture', onDocCancel, true);
      document.addEventListener('pointermove', onMove, true);
      window.addEventListener('blur', onBlur);
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('pagehide', onBlur);
      var _reiniciar = api.reiniciar;
      api.reiniciar = function () { terminarArrastre(null, false); quitarFantasmas(); soltarEscucha(); _reiniciar(); };
      barajar(palabras, claveBaraja(ej, api)).forEach(function (p) {
        var chip = el('button', { type: 'button', class: 'palabra', 'aria-pressed': 'false', text: p.palabra });
        chip.addEventListener('pointerdown', function (e) {
          if (e.button > 0 || chip.disabled) return;
          if (arrastre.ini) terminarArrastre(e, false);
          arrastre.ini = { x: e.clientX, y: e.clientY };
          arrastre.chip = chip; arrastre.pointerId = e.pointerId; arrastre.arrastrando = false;
          try { chip.setPointerCapture(e.pointerId); } catch (x) {}
        });
        chip.addEventListener('pointermove', onMove);
        chip.addEventListener('pointerup', function (e) { terminarArrastre(e, true); });
        chip.addEventListener('pointercancel', function (e) { terminarArrastre(e, false); });
        chip.addEventListener('lostpointercapture', function (e) { terminarArrastre(e, false); });
        chip.addEventListener('click', function () { if (Date.now() - arrastre.ultimo < 700) return; elegir(chip); });
        chip.addEventListener('dragstart', function (e) { e.preventDefault(); });
        bandeja.appendChild(chip);
      });
      function zonaEn(x, y) {
        var r = null;
        fig.querySelectorAll('.zona:not(.ok)').forEach(function (zb) {
          var b = zb.getBoundingClientRect(), m = 14;
          if (x >= b.left - m && x <= b.right + m && y >= b.top - m && y <= b.bottom + m) r = zb;
        });
        return r;
      }
      var otra = el('button', { type: 'button', class: 'btn sec peq otra', hidden: true, text: '↻ Otra vez' });
      otra.addEventListener('click', api.reiniciar);
      var leyenda = el('ul', { class: 'leyenda', hidden: true, 'aria-label': 'Palabras colocadas' });
      caja.appendChild(fig); caja.appendChild(leyenda); caja.appendChild(bandeja); caja.appendChild(salida);
      caja.appendChild(el('div', { class: 'acciones' }, [pie, otra]));
    },

    relacionar: function (caja, ej, L, api) {
      var pares = (api.ronda > 1) ? barajar(ej.pares, claveBaraja(ej, api)) : ej.pares;
      var derechas = barajar(pares.map(function (p) { return p.derecha; }), claveBaraja(ej, api));
      pares.forEach(function (p, i) {
        var id = ej.id + '-s' + i;
        var sel = el('select', { id: id, 'data-i': i }, [el('option', { value: '', text: 'Elige…' })].concat(derechas.map(function (d) { return el('option', { value: d, text: d }); })));
        caja.appendChild(el('div', { class: 'par item', 'data-i': i }, [el('label', { class: 'lado preg', for: id, text: p.izquierda }), sel]));
      });
      function unicos() {
        var ss = [].slice.call(caja.querySelectorAll('select'));
        ss.forEach(function (s) {
          var usados = ss.filter(function (o) { return o !== s && o.value; }).map(function (o) { return o.value; });
          [].forEach.call(s.options, function (op) { if (op.value) op.disabled = usados.indexOf(op.value) >= 0; });
        });
      }
      caja.addEventListener('change', function (e) { if (e.target.tagName === 'SELECT') unicos(); });
      var res = acciones(caja, function () {
        limpiar(caja);
        var sels = caja.querySelectorAll('select');
        var sin = [].filter.call(sels, function (s) { return !s.value; }).length;
        if (sin) return faltan(res, sin);
        var bien = 0; api.limpiarErrores();
        pares.forEach(function (p, i) {
          var row = caja.querySelector('.par[data-i="' + i + '"]'), ok = sels[i].value === p.derecha;
          if (ok) bien++; else api.error({ n: p._n || (i + 1), pregunta: p.izquierda, respuesta: sels[i].value, correcta: p.derecha });
          row.classList.add(ok ? 'ok' : 'mal');
          row.appendChild(fb(ok ? 'ok' : 'mal', (ok ? '¡Bien! ' : 'Va con «' + p.derecha + '». ') + p.explicacion));
        });
        sonido(bien === ej.pares.length);
        res.textContent = nota(bien, ej.pares.length); api.puntos(bien); terminarIntento(res, api);
      }, api);
    },

    ordenar: function (caja, ej, L, api) {
      var orden = barajar(ej.pasos.map(function (_, i) { return i; }), claveBaraja(ej, api));
      if (orden.every(function (v, i) { return v === i; })) orden.reverse();
      var ol = el('ol', { class: 'orden', 'aria-label': 'Pasos para ordenar' });
      function pintar(foco) {
        ol.innerHTML = '';
        orden.forEach(function (k, pos) {
          var t = ej.pasos[k];
          var up = el('button', { type: 'button', class: 'flecha', 'aria-label': 'Subir: ' + t, disabled: pos === 0, text: '↑' });
          var dn = el('button', { type: 'button', class: 'flecha', 'aria-label': 'Bajar: ' + t, disabled: pos === orden.length - 1, text: '↓' });
          up.addEventListener('click', function () { mover(pos, -1, 'up'); });
          dn.addEventListener('click', function () { mover(pos, 1, 'dn'); });
          ol.appendChild(el('li', { 'data-k': k }, [el('span', { class: 'txt', text: t }), up, dn]));
        });
        if (foco) {
          var li = ol.children[foco.pos], b = li && li.querySelectorAll('.flecha')[foco.dir === 'up' ? 0 : 1];
          if (b && b.disabled) b = li.querySelectorAll('.flecha')[foco.dir === 'up' ? 1 : 0];
          if (b) b.focus();
        }
      }
      function mover(pos, d, dir) {
        var np = pos + d; if (np < 0 || np >= orden.length) return;
        var t = orden[pos]; orden[pos] = orden[np]; orden[np] = t;
        limpiar(caja); res.textContent = '';
        pintar({ pos: np, dir: dir });
        decir(ej.pasos[orden[np]] + ': posición ' + (np + 1));
      }
      caja.appendChild(ol);
      pintar();
      var res = acciones(caja, function () {
        limpiar(caja);
        var bien = 0; api.limpiarErrores();
        [].forEach.call(ol.children, function (li, pos) {
          var kVal = +li.getAttribute('data-k'), ok = kVal === pos; if (ok) bien++; else api.error({ n: pos + 1, pregunta: 'Posición ' + (pos + 1) + ' de ' + orden.length, respuesta: ej.pasos[kVal], correcta: ej.pasos[pos] });
          li.classList.add(ok ? 'ok' : 'mal');
        });
        var todo = bien === orden.length;
        caja.querySelector('.acciones').before(fb(todo ? 'ok' : 'mal', todo ? '¡Bien! ' + ej.explicacion : 'Hay ' + (orden.length - bien) + ' pasos en otro lugar (marcados en rojo). ' + (ej.pista || 'Vuelve al texto y prueba otra vez.')));
        sonido(todo);
        res.textContent = nota(bien, orden.length); api.puntos(bien); terminarIntento(res, api);
      }, api);
    },

    completar: function (caja, ej, L, api) {
      var ultimo = null;
      var inputs = [];
      if (ej.banco && ej.banco.length) {
        caja.appendChild(el('div', { class: 'banco', role: 'group', 'aria-label': 'Palabras para usar' }, barajar(ej.banco, claveBaraja(ej, api)).map(function (w) {
          return el('button', { type: 'button', text: w, 'aria-label': 'Escribir «' + w + '»', onclick: function () {
            var dest = (ultimo && !ultimo.value) ? ultimo : inputs.filter(function (x) { return !x.value; })[0] || ultimo;
            if (dest) { dest.value = w; dest.focus(); }
          } });
        })));
      }
      var listaItems = itemsDe(ej, api);
      listaItems.forEach(function (it, i) {
        var inp = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Hueco ' + (i + 1) + ': ' + it.antes + ' … ' + it.despues });
        inp.addEventListener('focus', function () { ultimo = inp; });
        inputs.push(inp);
        caja.appendChild(el('p', { class: 'hueco item', 'data-i': i }, [it.antes + (/[«(¿¡]$/.test(it.antes) ? '' : ' '), inp, (/^[.,;:!?»)]/.test(it.despues) ? '' : ' ') + it.despues]));
      });
      var res = acciones(caja, function () {
        limpiar(caja);
        var sin = inputs.filter(function (x) { return !x.value.trim(); }).length;
        if (sin) return faltan(res, sin);
        var bien = 0; api.limpiarErrores();
        listaItems.forEach(function (it, i) {
          var p = caja.querySelector('.hueco[data-i="' + i + '"]'), c = comparar(inputs[i].value, it.respuesta);
          if (c) bien++; else api.error({ n: it._n || (i + 1), pregunta: it.antes + ' ___ ' + it.despues, respuesta: inputs[i].value.trim(), correcta: it.respuesta[0] });
          p.classList.add(c ? 'ok' : 'mal');
          p.appendChild(c && c !== 'ok' ? fb('nota', '¡Correcto! Un detalle: se escribe «' + c.casi + '», ' + c.motivo + '. ' + it.explicacion)
            : fb(c ? 'ok' : 'mal', (c ? '¡Bien! ' : 'La palabra es «' + it.respuesta[0] + '». ') + it.explicacion));
        });
        sonido(bien === ej.items.length);
        res.textContent = nota(bien, ej.items.length); api.puntos(bien); terminarIntento(res, api);
      }, api);
    },

    reflexion: function (caja, ej, L, api) {
      var clave = 'lecturas:' + (L.id || param) + ':' + (ej.id || 'reflexion');
      var min = ej.minimo_caracteres || 20;
      var guardado = '';
      try { guardado = localStorage.getItem(clave) || ''; } catch (e) {}
      var idT = 'ta-' + (ej.id || 'r');
      caja.appendChild(el('label', { for: idT, class: 'preg', style: 'display:block;font-weight:600;margin-bottom:.4rem', text: ej.pregunta }));
      if (ej.ayuda) caja.appendChild(el('ul', { class: 'ayudas', 'aria-label': 'Frases que te pueden ayudar' }, ej.ayuda.map(function (a) { return el('li', { text: a }); })));
      var ta = el('textarea', { id: idT, 'aria-describedby': idT + '-c' });
      ta.value = guardado;
      var cont = el('p', { class: 'contador', id: idT + '-c' });
      var btn = el('button', { type: 'button', class: 'btn', text: 'Ver una respuesta modelo' });
      var modelo = el('div', { class: 'modelo', hidden: true, tabindex: '-1' }, [
        el('p', {}, [el('strong', { text: 'Una respuesta posible:' })]), el('p', { text: ej.modelo }), ej.guia ? el('p', { class: 'contador', text: ej.guia }) : null]);
      function act() {
        var n = ta.value.trim().length;
        btn.disabled = n < min;
        cont.textContent = n < min ? 'Escribe un poco más para ver la respuesta modelo (' + n + '/' + min + ').' : 'Tu respuesta se guarda solo en este dispositivo.';
        try { localStorage.setItem(clave, ta.value); } catch (e) {}
      }
      ta.addEventListener('input', act);
      var otra = el('button', { type: 'button', class: 'btn sec peq otra', hidden: true, text: '↻ Otra vez' });
      otra.addEventListener('click', api.reiniciar);
      btn.addEventListener('click', function () { modelo.hidden = false; api.puntos(1); api.listo(); sonido(true); modelo.focus(); otra.hidden = false; btn.disabled = true; });
      caja.appendChild(ta); caja.appendChild(cont);
      caja.appendChild(el('div', { class: 'acciones' }, [btn, otra]));
      caja.appendChild(modelo);
      act();
    }
  };

  // toque fiable en pantallas táctiles (pointerup) sin perder el clic de ratón/teclado
  function alTocar(n, fn) {
    var t = 0, ini = null;
    n.addEventListener('pointerdown', function (e) { ini = (e.pointerType !== 'mouse') ? { x: e.clientX, y: e.clientY } : null; });
    n.addEventListener('pointerup', function (e) {
      if (!ini) return;
      var lejos = Math.abs(e.clientX - ini.x) + Math.abs(e.clientY - ini.y) > 10; ini = null;
      if (!lejos) { t = Date.now(); fn(); }
    });
    n.addEventListener('click', function () { if (Date.now() - t < 700) return; fn(); });
  }
  // parecido entre palabras (cada palabra del modelo debe aparecer, con pequeñas diferencias)
  function parecidoPalabras(oido, modelo) {
    var o = normCifras(oido).split(' ').filter(Boolean), m = normCifras(modelo).split(' ').filter(Boolean);
    var hits = m.filter(function (w) { return o.some(function (x) { return parecido(x, w) >= 0.75; }); }).length;
    return hits / m.length;
  }
  // parecido entre dos frases (0–1), sin tildes ni puntuación; «2» y «dos» cuentan igual
  function parecido(a, b) {
    a = normCifras(a); b = normCifras(b);
    if (!a || !b) return 0;
    if (a === b) return 1;
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return 1 - d[m][n] / Math.max(m, n);
  }
})();
