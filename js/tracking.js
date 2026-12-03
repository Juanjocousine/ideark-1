(function () {
  var cfg = window.IDEARK_CONFIG || {};
  var params = new URLSearchParams(location.search);
  var utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid"];
  var stored = {};
  try { stored = JSON.parse(sessionStorage.getItem("id_utm") || "{}"); } catch (e) { stored = {}; }
  utmKeys.forEach(function (k) {
    var v = params.get(k);
    if (v) stored[k] = v;
  });
  sessionStorage.setItem("id_utm", JSON.stringify(stored));

  function fire(name, data) {
    var payload = data || {};
    if (window.dataLayer) window.dataLayer.push(Object.assign({ event: name }, payload));
    if (typeof window.gtag === "function") {
      window.gtag("event", name, payload);
      if (name === "generate_lead" && cfg.googleAdsId && cfg.googleAdsLead) {
        window.gtag("event", "conversion", { send_to: cfg.googleAdsId + "/" + cfg.googleAdsLead });
      }
      if (name === "click_whatsapp" && cfg.googleAdsId && cfg.googleAdsWhatsapp) {
        window.gtag("event", "conversion", { send_to: cfg.googleAdsId + "/" + cfg.googleAdsWhatsapp });
      }
    }
    if (typeof window.fbq === "function") {
      if (name === "generate_lead") window.fbq("track", "Lead");
      if (name === "click_whatsapp" || name === "click_llamar") window.fbq("track", "Contact");
    }
  }

  function campoOculto(form, nombre, valor) {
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

  document.querySelectorAll("form[name='contacto-ideark'], form[name='ideark-business'], form[name='demo-ideark-business']").forEach(function (form) {
    Object.keys(stored).forEach(function (k) {
      var existing = form.querySelector('input[name="' + k + '"]');
      if (existing) {
        if (!existing.value) existing.value = stored[k];
        return;
      }
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = stored[k];
      form.appendChild(input);
    });
    if (form.getAttribute("name") === "ideark-business") {
      campoOculto(form, "ref", params.get("ref"));
      campoOculto(form, "sector", params.get("sector"));
    }
    if (!form.querySelector('[name="origen"]')) {
      var origen = document.createElement("input");
      origen.type = "hidden";
      origen.name = "origen";
      origen.value = location.pathname;
      form.appendChild(origen);
    }

    var ciudad = params.get("ciudad");
    var ciudadInput = form.querySelector('[name="ciudad"]');
    if (ciudad && ciudadInput && !ciudadInput.value) ciudadInput.value = ciudad;
    campoOculto(form, "ciudad", ciudad);

    var plan = params.get("plan");
    var planInput = form.querySelector('[name="plan"]');
    if (plan && planInput) {
      var ok = Array.prototype.some.call(planInput.options, function (o) { return o.value === plan; });
      if (ok) planInput.value = plan;
    }

    var oficio = params.get("oficio");
    var mensaje = form.querySelector('[name="mensaje"]');
    if (oficio && mensaje && !mensaje.value) mensaje.value = "Oficio: " + oficio;
    campoOculto(form, "oficio", oficio);
    form.addEventListener("submit", function () {
      fire("generate_lead", { method: form.getAttribute("name"), page: location.pathname, producto: "ideark-business" });
    });
  });

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("a");
    if (!a || !a.href) return;
    if (a.href.indexOf("wa.me") !== -1 || a.href.indexOf("whatsapp") !== -1) {
      fire("click_whatsapp", { method: "whatsapp", page: location.pathname });
    } else if (a.href.indexOf("tel:") === 0) {
      fire("click_llamar", { method: "phone", page: location.pathname });
    }
  });

  if (location.pathname.replace(/\/$/, "") === "/gracias") {
    fire("generate_lead", { method: "form_thanks" });
  }
})();
