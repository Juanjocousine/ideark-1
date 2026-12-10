(function () {
  var form = document.querySelector("form[data-demo]");
  if (!form) return;
  var estado = form.querySelector("[data-estado]");
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var servicios = (form.servicios.value || "").split(",").map(function (parte) { return parte.trim(); }).filter(Boolean);
    estado.textContent = "Preparando el enlace privado…";
    fetch("/.netlify/functions/demo-privada", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        negocio: form.negocio.value,
        sector: form.sector.value,
        localidad: form.localidad.value,
        servicios: servicios
      })
    }).then(function (respuesta) {
      return respuesta.json().then(function (cuerpo) {
        return { status: respuesta.status, cuerpo: cuerpo };
      });
    }).then(function (resultado) {
      estado.replaceChildren();
      if (resultado.status === 201 && resultado.cuerpo && resultado.cuerpo.url) {
        var texto = document.createElement("span");
        texto.textContent = "Enlace privado listo. Caduca en 7 días. No lo reenvíes. ";
        var enlace = document.createElement("a");
        enlace.href = resultado.cuerpo.url;
        enlace.textContent = "Abrir la demostración";
        enlace.rel = "nofollow";
        estado.append(texto, enlace);
        if (window.dataLayer) window.dataLayer.push({ event: "generate_lead", plan: "demo" });
      } else {
        estado.textContent = (resultado.cuerpo && resultado.cuerpo.mensaje) || "No se ha podido crear la demostración.";
      }
    }).catch(function () {
      estado.textContent = "No se ha podido crear la demostración en este entorno.";
    });

    if (form.getAttribute("data-netlify") === "true") {
      var datos = new URLSearchParams(new FormData(form));
      fetch("/", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: datos }).catch(function () {});
    }
  });
})();
