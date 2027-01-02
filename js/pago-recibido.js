// Solo enseña «Pago confirmado» cuando el servidor lo ha comprobado en Stripe.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search), ref = q.get('ref') || '', sesion = q.get('sesion') || '', intentos = 0, reloj;
  var eur = function (c) { return (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€'; };
  function pinta(t, m, otraVez) {
    $('titulo').textContent = t; document.title = t + ' | Ideark'; $('intro').textContent = m;
    $('comprobar').hidden = !otraVez; $('comprobar').disabled = false;
  }
  var sinConfirmar = function () { pinta('Aún no vemos el pago confirmado', 'Si has pagado, espera un minuto y vuelve a comprobarlo. No pagues otra vez. Si sigue igual, escríbenos con tu referencia.', true); };
  if (!/^IDK-[A-Z0-9]{8}$/.test(ref)) return pinta('No encontramos ningún pago', 'Esta página solo confirma pagos hechos desde ideark.es. Si has pagado y tienes dudas, escríbenos.');
  $('ref').textContent = 'Tu referencia: ' + ref; $('ref').hidden = false;
  $('wa').href = 'https://wa.me/34611661557?text=' + encodeURIComponent('Hola, os escribo por el pago ' + ref);

  function comprobar() {
    clearTimeout(reloj); intentos++;
    pinta('Comprobando tu pago…', 'Un momento, lo estamos consultando con Stripe.');
    fetch('/.netlify/functions/estado-pago?ref=' + ref + (sesion ? '&sesion=' + encodeURIComponent(sesion) : ''), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      $('prueba').hidden = d.prueba !== true;
      if (d.estado === 'pagado') {
        pinta('Pago confirmado', 'Hemos recibido ' + eur(d.total) + ', IVA incluido, por «' + d.concepto + '».' + (d.cuota ? ' Tu cuota de mantenimiento ya está activa.' : ''));
        $('siguiente').hidden = false; $('material').hidden = d.origen !== 'web';
      } else if (d.estado === 'apagado') pinta('No podemos comprobar el pago aquí', 'El pago con tarjeta no está disponible ahora. Si has hecho un pago, escríbenos con tu referencia.');
      else if (d.estado === 'caducado') pinta('Este pago no se completó', 'La página de pago caducó sin cobrarse. Escríbenos y te ayudamos a terminarlo.');
      else if (d.estado === 'error') pinta('No hemos podido comprobar el pago', 'Es un fallo de conexión. Si ya has pagado, no pagues otra vez: vuelve a comprobarlo en un momento.', true);
      else if (intentos < 3) { pinta('Comprobando tu pago…', 'Stripe todavía no lo ha confirmado. Lo volvemos a mirar en unos segundos.'); reloj = setTimeout(comprobar, 3000); }
      else if (d.estado === 'pendiente') pinta('Tu pago se está procesando', 'Stripe aún no lo ha confirmado. No pagues otra vez. Te escribiremos cuando quede confirmado.', true);
      else sinConfirmar();
    }).catch(function () { pinta('No hemos podido comprobar el pago', 'Es un fallo de conexión. Si ya has pagado, no pagues otra vez: vuelve a comprobarlo en un momento.', true); });
  }
  $('comprobar').onclick = comprobar;
  comprobar();
})();
