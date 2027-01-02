// Envío del formulario contacto-ideark sin recargar: evita duplicados, conserva los datos si falla
// y solo lleva a /gracias cuando Netlify confirma la recepción. Sin JavaScript, el envío normal sigue valiendo.
(function () {
  'use strict';
  var PLANES = { 'IDEARK Start': 'start', 'IDEARK Business': 'business', 'IDEARK Premium': 'premium' };
  var css = document.createElement('style');
  css.textContent = '.idf-error{margin:14px 0 0;padding:14px 16px;border-radius:10px;background:#fff1ee;border:1px solid #e5484d;color:#5c1a12!important;font-size:.95rem;line-height:1.5;text-align:left}.idf-error a{color:#5c1a12!important;font-weight:700;text-decoration:underline}form[name="contacto-ideark"] button[aria-busy="true"]{opacity:.65;cursor:progress}';
  document.head.appendChild(css);

  document.querySelectorAll('form[name="contacto-ideark"]').forEach(function (form) {
    var boton = form.querySelector('button[type="submit"],button:not([type])');
    if (!boton || !window.fetch || !window.URLSearchParams) return;
    var original = boton.innerHTML, enviando = false, aviso = null;
    var tel = form.querySelector('[name="telefono"]');

    function validar() {
      ['nombre', 'ciudad'].forEach(function (n) {
        var c = form.querySelector('[name="' + n + '"]');
        if (c && c.type !== 'hidden') c.setCustomValidity(c.value && !c.value.trim() ? 'Rellena este campo.' : '');
      });
      if (tel) tel.setCustomValidity(tel.value && tel.value.replace(/\D/g, '').length < 9 ? 'Escribe un teléfono completo, de 9 cifras o más.' : '');
    }
    form.addEventListener('input', validar);
    boton.addEventListener('click', validar);

    function libre() { enviando = false; boton.disabled = false; boton.removeAttribute('aria-busy'); boton.innerHTML = original; }
    function fallo() {
      libre();
      if (!aviso) { aviso = document.createElement('p'); aviso.className = 'idf-error'; aviso.setAttribute('role', 'alert'); boton.insertAdjacentElement('afterend', aviso); }
      aviso.innerHTML = 'No hemos podido enviar tu solicitud. Tus datos siguen aquí: vuelve a intentarlo o escríbenos por <a href="https://wa.me/34611661557" target="_blank" rel="noopener noreferrer">WhatsApp</a>.';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (enviando) return;
      validar();
      if (!form.reportValidity()) return;
      enviando = true; if (aviso) { aviso.remove(); aviso = null; }
      var datos = new URLSearchParams(new FormData(form));
      datos.set('form-name', 'contacto-ideark');
      boton.disabled = true; boton.setAttribute('aria-busy', 'true'); boton.textContent = 'Enviando…';
      var corte = window.AbortController ? new AbortController() : null;
      var reloj = setTimeout(function () { if (corte) corte.abort(); }, 15000);
      fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: datos.toString(), signal: corte ? corte.signal : undefined })
        .then(function (r) {
          clearTimeout(reloj);
          if (!r.ok) return fallo();
          var plan = PLANES[datos.get('plan')];
          location.href = '/gracias' + (plan ? '?plan=' + plan : '');
        })
        .catch(function () { clearTimeout(reloj); fallo(); });
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) libre(); });
  });
})();
