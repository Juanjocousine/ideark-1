// Botón «Reservar ahora» en las páginas de plan. Solo aparece si el pago con tarjeta está encendido.
(function () {
  var a = document.getElementById('reservar'); if (!a) return;
  fetch('/.netlify/functions/pagar').then(function (r) { return r.json(); }).then(function (d) { if (d.activo) a.hidden = false; }).catch(function () {});
})();
