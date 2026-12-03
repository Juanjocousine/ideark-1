(function () {
  var o = window.IDEARK_OFERTA || {};
  document.querySelectorAll("[data-oferta]").forEach(function (el) {
    var clave = el.getAttribute("data-oferta");
    if (o[clave] != null && o[clave] !== "") el.textContent = String(o[clave]);
  });
  document.querySelectorAll("form[data-producto]").forEach(function (form) {
    function oculto(nombre, valor) {
      if (!valor) return;
      var input = form.querySelector('input[type="hidden"][name="' + nombre + '"]');
      if (!input) {
        input = document.createElement("input");
        input.type = "hidden";
        input.name = nombre;
        form.appendChild(input);
      }
      if (!input.value) input.value = valor;
    }
    oculto("producto", form.getAttribute("data-producto"));
    oculto("privacidad_version", o.privacidadVersion || "");
    var ref = form.querySelector('input[name="referencia"]');
    if (!ref) {
      ref = document.createElement("input");
      ref.type = "hidden";
      ref.name = "referencia";
      form.appendChild(ref);
    }
    if (!ref.value && window.crypto && crypto.randomUUID) ref.value = crypto.randomUUID();
    form.addEventListener("submit", function (ev) {
      var actividad = ((form.querySelector('[name="actividad"]') || {}).value || "").trim();
      var sector = form.querySelector('[name="sector"]');
      if (sector && !sector.value && actividad) sector.value = actividad;
      var tel = ((form.querySelector('[name="telefono"]') || {}).value || "").trim();
      var email = ((form.querySelector('[name="email"]') || {}).value || "").trim();
      var emailInput = form.querySelector('[name="email"]');
      if (!tel && !email) {
        ev.preventDefault();
        if (emailInput) {
          emailInput.setCustomValidity("Indica un correo o un teléfono");
          emailInput.reportValidity();
        }
      } else if (emailInput) {
        emailInput.setCustomValidity("");
      }
    });
  });
})();
