(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, K = 'ideark_cobros_clave';
  var eur = function (c) { return (c / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€'; };
  try { $('clave').value = localStorage.getItem(K) || ''; } catch (e) { /* sin guardar */ }
  // «1.490,50», «1490.5» o «299» → céntimos. Vacío = 0. null si no se entiende
  function cent(t) {
    t = t.replace(/[\s€]/g, ''); if (!t) return 0;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    return /^\d{1,6}(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null;
  }
  $('rapido').onchange = function () { if (!this.value) return; var v = this.value.split('|'); $('concepto').value = v[0]; $('ahora').value = v[1]; $('cuota').value = v[2]; $('periodo').value = v[3]; };
  $('crear').onclick = function () {
    var b = this, a = cent($('ahora').value), c = cent($('cuota').value), error = function (m) { $('error').textContent = m; $('error').hidden = false; b.disabled = false; b.textContent = 'Crear enlace'; };
    $('error').hidden = true; $('hecho').hidden = true;
    if (a === null || c === null) return error('Escribe los importes con números, por ejemplo 299 o 99,50.');
    b.disabled = true; b.textContent = 'Creando…';
    fetch('/.netlify/functions/pagar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ideark-clave': $('clave').value }, body: JSON.stringify({ accion: 'crear-enlace', concepto: $('concepto').value, ahora: a, cuota: c, periodo: $('periodo').value }) })
      .then(function (r) { return r.json(); }).then(function (d) {
        if (!d.enlace) return error(d.error || 'No se ha podido crear.');
        try { localStorage.setItem(K, $('clave').value); } catch (e) { /* sin guardar */ }
        b.disabled = false; b.textContent = 'Crear otro enlace';
        var cada = d.periodo === 'anio' ? 'año' : 'mes';
        $('resumen').textContent = d.concepto + '. El cliente paga hoy ' + eur(d.hoy) + (d.cuota ? ' y después ' + eur(d.cuotaTotal) + ' cada ' + cada : '') + ', IVA incluido. Referencia ' + d.referencia + '.';
        $('prueba').hidden = !d.prueba; $('enlace').value = d.enlace;
        $('wa').href = 'https://wa.me/?text=' + encodeURIComponent('Hola, soy Juanjo, de Ideark. Aquí tienes el enlace para el pago de «' + d.concepto + '»: ' + eur(d.hoy).replace('\u00a0', ' ') + ', IVA incluido' + (d.cuota ? ', y después ' + eur(d.cuotaTotal).replace('\u00a0', ' ') + ' cada ' + cada : '') + '.\n\n' + d.enlace + '\n\nEs válido 30 días. Si tienes cualquier duda, dime.');
        $('hecho').hidden = false; $('hecho').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }).catch(function () { error('Sin conexión. Inténtalo otra vez.'); });
  };
  $('copiar').onclick = function () { var b = this; navigator.clipboard.writeText($('enlace').value).then(function () { b.textContent = 'Copiado'; }).catch(function () { $('enlace').select(); }); };
})();
