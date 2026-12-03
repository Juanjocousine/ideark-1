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
    form.addEventListener("submit", function () {
      var contacto = ((form.querySelector('[name="contacto"]') || {}).value || "").trim();
      var localidad = ((form.querySelector('[name="localidad"]') || {}).value || "").trim();
      var negocio = ((form.querySelector('[name="negocio"]') || {}).value || "").trim();
      var actividad = ((form.querySelector('[name="actividad"]') || {}).value || "").trim();
      var mensaje = form.querySelector('[name="mensaje"]');
      oculto("ciudad", localidad);
      if (contacto.indexOf("@") !== -1) oculto("email", contacto);
      else oculto("telefono", contacto);
      if (mensaje) {
        var extra = [negocio, actividad].filter(Boolean).join(" · ");
        if (extra && mensaje.value.indexOf(extra) !== 0) mensaje.value = extra + (mensaje.value ? " — " + mensaje.value : "");
      }
    });
  });
})();
