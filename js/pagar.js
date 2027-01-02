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
  // Identificador aleatorio de esta reserva: al reintentar, el servidor devuelve el mismo pago.
  var K = 'ideark_reserva_' + que.plan, intento = '';
  function nuevoIntento() {
    var b = crypto.getRandomValues(new Uint8Array(16));
    intento = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    try { localStorage.setItem(K, JSON.stringify({ i: intento, t: Date.now() })); } catch (e) { /* solo en esta página */ }
    return intento;
  }
  function leerIntento() {
    try { var g = JSON.parse(localStorage.getItem(K)); if (g && /^[a-f0-9]{32}$/.test(g.i) && Date.now() - g.t < 7 * 864e5) return (intento = g.i); } catch (e) { /* sin guardar */ }
    return intento || nuevoIntento();
  }
  var clave = que.e || que.plan, previo = history.state && history.state.pago;
  var vuelve = q.get('cancelado') === '1' || !!(previo && previo.clave === clave);
  var rutaEstado = function (u) { return /^\/pago-recibido\?/.test(u || ''); };
  function hecho(m, ruta) {
    $('cancelado').hidden = true; $('datos').hidden = true;
    $('titulo').textContent = 'Este pago ya está hecho'; $('intro').textContent = m;
    if (rutaEstado(ruta)) { $('verEstado').href = ruta; $('verEstado').hidden = false; }
    $('otra').hidden = !!que.e; $('hecho').hidden = false;
  }
  $('otra').onclick = function () { nuevoIntento(); history.replaceState(null, '', '/pagar?plan=' + encodeURIComponent(que.plan)); location.reload(); };
  function avisarVuelta() {
    if (!vuelve) return;
    $('cancelado').hidden = false;
    var s = q.get('sesion');
    if (q.get('cancelado') !== '1' || !s) return;
    fetch('/.netlify/functions/estado-pago?sesion=' + encodeURIComponent(s), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.estado === 'abierto' || d.estado === 'caducado') $('cancelado').textContent = 'Has cancelado el pago y no se ha cobrado nada. Puedes intentarlo de nuevo cuando quieras.';
      else if (d.estado === 'pagado' || d.estado === 'pendiente') hecho('Este pago ya se completó. No hace falta repetirlo.', '/pago-recibido?ref=' + encodeURIComponent(d.ref) + '&sesion=' + encodeURIComponent(s));
    }).catch(function () {});
  }
  var destino = function (u) { return /^https:\/\/checkout\.stripe\.com\//.test(u || ''); };
  function error(m) { $('error').textContent = m; $('error').hidden = false; }

  api({ accion: 'ver' }).then(function (d) {
    if (d.error || d._s !== 200 || !d.hoy) return parar(d.error);
    $('prueba').hidden = !d.prueba;
    var cada = d.periodo === 'anio' ? 'año' : 'mes';
    $('titulo').textContent = d.plan ? 'Reserva ' + d.plan.nombre : d.concepto;
    if (d.plan) {
      var a = document.createElement('a'); a.href = d.plan.pagina; a.textContent = 'Mira qué incluye';
      $('intro').textContent = 'Pagas ahora la mitad del alta y empezamos con tu web. '; $('intro').append(a, '.');
      $('despues').textContent = 'La otra mitad, ' + eur(d.ahora) + ' + IVA, se paga antes de publicar. El mantenimiento, ' + eur(d.plan.mes) + ' + IVA al mes o ' + eur(d.plan.anio) + ' + IVA al año, empieza cuando la web se publica. Sin permanencia.';
      $('textoAcepto').textContent = 'He leído qué incluye el plan, sus precios y la condición de devolución, y quiero que empecéis con el trabajo.';
    } else {
      $('intro').textContent = 'Revisa el importe antes de pagar.';
      $('despues').textContent = d.cuota ? 'Después se cobrarán ' + eur(d.cuotaTotal) + ' cada ' + cada + ', IVA incluido, hasta que pidas la baja. Sin permanencia: basta un mensaje a info@ideark.es o al 611 661 557, y se deja de cobrar en el ciclo siguiente.' : 'Es un pago único.';
      $('textoAcepto').textContent = d.cuota ? 'Estoy de acuerdo con el importe, con la condición de devolución y con la cuota que se repite cada ' + cada + '.' : 'Estoy de acuerdo con el concepto, el importe y la condición de devolución.';
    }
    if (d.ahora) { fila(d.plan ? 'Mitad del alta' : 'Importe', eur(d.ahora)); }
    if (d.cuota) fila('Primera cuota (' + cada + ')', eur(d.cuota));
    fila('IVA 21 %', eur(d.hoy - d.ahora - d.cuota)); fila('Pagas hoy', eur(d.hoy), 'hoy');
    $('pagar').textContent = d.cuota ? 'Pagar y activar la cuota' : 'Pagar ' + eur(d.hoy);
    $('datos').hidden = false;
    avisarVuelta();
  }).catch(function () { parar(); });

  $('pagar').onclick = function () {
    var b = this, antes = b.textContent; $('error').hidden = true;
    if (!$('profesional').checked || !$('acepto').checked) return error('Marca las dos casillas para seguir.');
    b.disabled = true; b.textContent = 'Abriendo el pago…';
    var falla = function (m) { b.disabled = false; b.textContent = antes; error(m || 'No se ha podido abrir el pago. Inténtalo en un momento.'); };
    api({ accion: 'pagar', profesional: true, acepto: true, intento: que.e ? undefined : leerIntento() }).then(function (d) {
      if (d.hecho) { b.disabled = false; b.textContent = antes; return hecho(d.error, d.estado); }
      if (!destino(d.url)) return falla(d.error);
      try { history.replaceState({ pago: { clave: clave, t: Date.now() } }, ''); } catch (e) { /* sin historial */ }
      location.href = d.url;
    }).catch(function () { falla(); });
  };
  // Al volver con «atrás» desde Stripe, el botón tiene que servir otra vez
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
