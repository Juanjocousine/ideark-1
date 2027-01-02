(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var h = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
  var que = h.get('e') ? { e: h.get('e') } : { plan: q.get('plan') || '' };
  var eur = function (c) { return (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€'; };
  function api(d) { return fetch('/.netlify/functions/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, que, d)) }).then(function (r) { return r.json().then(function (j) { j._s = r.status; return j; }); }); }
  function fila(a, b, clase) { var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; if (clase) d.className = clase; d.append(t, v); $('lineas').append(d); }
  var NOMBRES = { start: 'IDEARK Start', business: 'IDEARK Business', premium: 'IDEARK Premium' };
  function parar(m) {
    $('titulo').textContent = 'No se puede pagar ahora'; $('intro').textContent = m || 'No se ha podido cargar. Inténtalo en un momento.';
    if (NOMBRES.hasOwnProperty(que.plan)) $('alternativa').href = '/contacto?plan=' + encodeURIComponent(NOMBRES[que.plan]) + '#solicitud';
    $('salida').hidden = !!que.e;
  }
  // Si esta misma pestaña ya salió hacia Stripe y ha vuelto, se avisa.
  var clave = que.e || que.plan, previo = history.state && history.state.pago;
  if (!previo || previo.clave !== clave || Date.now() - previo.t > 30 * 60000) previo = null;
  var vuelve = !!previo || /^https:\/\/checkout\.stripe\.com\//.test(document.referrer);
  var destino = function (u) { return /^https:\/\/checkout\.stripe\.com\//.test(u || ''); };
  function error(m) { $('error').textContent = m; $('error').hidden = false; }

  api({ accion: 'ver' }).then(function (d) {
    if (d.error || d._s !== 200 || !d.hoy) return parar(d.error);
    $('cancelado').hidden = !vuelve;
    $('prueba').hidden = !d.prueba;
    var cada = d.periodo === 'anio' ? 'año' : 'mes';
    $('titulo').textContent = d.plan ? 'Reserva ' + d.plan.nombre : d.concepto;
    if (d.plan) {
      var a = document.createElement('a'); a.href = d.plan.pagina; a.textContent = 'Mira qué incluye';
      $('intro').textContent = 'Pagas ahora la mitad del alta y empezamos con tu web. '; $('intro').append(a, '.');
      $('despues').textContent = 'La otra mitad, ' + eur(d.ahora) + ' + IVA, se paga antes de publicar. El mantenimiento, ' + eur(d.plan.mes) + ' + IVA al mes o ' + eur(d.plan.anio) + ' + IVA al año, empieza cuando la web se publica. Sin permanencia.';
      $('textoAcepto').textContent = 'He leído qué incluye el plan y sus precios, y quiero que empecéis con el trabajo.';
    } else {
      $('intro').textContent = 'Revisa el importe antes de pagar.';
      $('despues').textContent = d.cuota ? 'Después se cobrarán ' + eur(d.cuotaTotal) + ' cada ' + cada + ', IVA incluido, hasta que pidas la baja. Sin permanencia: basta un mensaje a info@ideark.es o al 611 661 557, y se deja de cobrar en el ciclo siguiente.' : 'Es un pago único.';
      $('textoAcepto').textContent = d.cuota ? 'Estoy de acuerdo con el importe y con la cuota que se repite cada ' + cada + '.' : 'Estoy de acuerdo con el concepto y el importe.';
    }
    if (d.ahora) { fila(d.plan ? 'Mitad del alta' : 'Importe', eur(d.ahora)); }
    if (d.cuota) fila('Primera cuota (' + cada + ')', eur(d.cuota));
    fila('IVA 21 %', eur(d.hoy - d.ahora - d.cuota)); fila('Pagas hoy', eur(d.hoy), 'hoy');
    $('pagar').textContent = d.cuota ? 'Pagar y activar la cuota' : 'Pagar ' + eur(d.hoy);
    $('datos').hidden = false;
  }).catch(function () { parar(); });

  $('pagar').onclick = function () {
    var b = this, antes = b.textContent; $('error').hidden = true;
    if (!$('profesional').checked || !$('acepto').checked) return error('Marca las dos casillas para seguir.');
    b.disabled = true; b.textContent = 'Abriendo el pago…';
    var falla = function (m) { b.disabled = false; b.textContent = antes; error(m || 'No se ha podido abrir el pago. Inténtalo en un momento.'); };
    api({ accion: 'pagar', profesional: true, acepto: true }).then(function (d) {
      if (!destino(d.url)) return falla(d.error);
      try { history.replaceState({ pago: { clave: clave, t: Date.now() } }, ''); } catch (e) { /* sin historial */ }
      location.href = d.url;
    }).catch(function () { falla(); });
  };
  // Al volver con «atrás» desde Stripe, el botón tiene que servir otra vez
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
