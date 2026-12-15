/* Medidor compartido de Mes Cero.
 *
 * Hasta hoy solo medían la portada y la calculadora de prescripción: 2 de 28
 * páginas. Los once artículos, las seis guías de banco y las cinco de
 * renegociar eran invisibles — no se sabía cuánta gente entra ni qué lee, y
 * tres videos de la tanda 6 mandaban gente justo ahí.
 *
 * Va como archivo aparte y no pegado en cada página a propósito: son 26
 * sitios y el día que haya que cambiar algo —la dirección del Apps Script,
 * por ejemplo— no se pueden editar 26 copias sin olvidarse de una.
 *
 * Manda lo mismo que la portada para no romper lo que ya cuenta el puente:
 *   columna C = de dónde viene (referente, o la etiqueta ?de=)
 *   columna D = el detalle, y ahí va QUÉ PÁGINA es
 */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwRAdVws_9OrYMYVHnbOuaV2mhcbkdZYGPmA-6icjLrlmjC7LFdDAlNcZQ9XE_rY-xE/exec';

  /* Nombre corto y estable de la página, para poder agrupar después:
     /articulos/salir-de-infocorp.html → art·salir-de-infocorp          */
  function pagina() {
    var p = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    if (p === '/' || p === '') return 'portada';
    var t = p.split('/').filter(Boolean);
    var grupo = { articulos: 'art', bancos: 'banco', renegociar: 'reneg' }[t[0]] || t[0];
    return t.length > 1 ? grupo + '·' + t[t.length - 1] : grupo;
  }

  function origen() {
    var o = '';
    try {
      var e = new URLSearchParams(location.search).get('de');
      if (e) o = 'bio·' + e.slice(0, 12).replace(/[^a-z0-9_-]/gi, '');
    } catch (err) {}
    if (!o) {
      var r = document.referrer || '';
      if (!r) o = 'directo';
      else {
        try { o = new URL(r).hostname.replace(/^www\./, ''); }
        catch (err2) { o = 'otro'; }
      }
    }
    try {
      if (localStorage.getItem('mc_duenio')) o = 'dueño·' + o;
    } catch (err) {}
    return o;
  }

  try {
    fetch(ENDPOINT, {
      method: 'POST', mode: 'no-cors', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        puerta: '__visita',
        correo: origen(),
        clics: { ancho: window.innerWidth, pagina: pagina() },
        cuando: new Date().toISOString()
      })
    }).catch(function () {});
  } catch (err) {}

  /* Cuánto se quedó. Es el dato que distingue "entró y se fue" de "entró a
     leer", y en la portada ya demostró valer: el 37% pasa de 30 segundos. */
  var desde = Date.now(), ido = false;
  function despedirse() {
    if (ido) return;
    ido = true;
    try {
      var seg = Math.round((Date.now() - desde) / 1000);
      fetch(ENDPOINT, {
        method: 'POST', mode: 'no-cors', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          puerta: '__salida',
          correo: origen(),
          clics: { segundos: seg, pagina: pagina(), uso: false, propias: false, deudas: 0 },
          cuando: new Date().toISOString()
        })
      }).catch(function () {});
    } catch (err) {}
  }
  /* pagehide y no unload: en móvil, cerrar la pestaña o cambiar de app casi
     nunca dispara unload, y justo el móvil es de donde viene la gente. */
  window.addEventListener('pagehide', despedirse);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') despedirse();
  });
})();
