// Botones «Reservar ahora» en la portada y en las páginas de plan. Solo aparecen si el pago con tarjeta está encendido.
(function () {
  var bs = document.querySelectorAll('#reservar,[data-reservar]'); if (!bs.length) return;
  fetch('/.netlify/functions/pagar').then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
    if (d.activo !== true) return;
    bs.forEach(function (a) { a.hidden = false; if (a.parentNode) a.parentNode.classList.add('con-pago'); });
  }).catch(function () {});
})();
