(function () {
  var cfg = window.IDEARK_CONFIG || {};
  var params = new URLSearchParams(location.search);
  var utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "gbraid", "wbraid", "fbclid"];
  function leerUtm() {
    var stored = {};
    if (consentido()) {
      try { stored = JSON.parse(sessionStorage.getItem("id_utm") || "{}"); } catch (e) { stored = {}; }
    }
    utmKeys.forEach(function (k) {
      var v = params.get(k);
      if (v) stored[k] = v;
    });
    if (consentido()) {
      try { sessionStorage.setItem("id_utm", JSON.stringify(stored)); } catch (e) {}
    }
    return stored;
  }
  var stored = leerUtm();

  function consentido() {
    try { return localStorage.getItem("id_consent") === "1"; }
    catch (e) { return false; }
  }

  function reciente(clave) {
    var ahora = Date.now();
    var anterior = sessionStorage.getItem("ideark_clk_k") || "";
    var cuando = Number(sessionStorage.getItem("ideark_clk") || 0);
    if (anterior === clave && ahora - cuando < 4000) return true;
    sessionStorage.setItem("ideark_clk_k", clave);
    sessionStorage.setItem("ideark_clk", String(ahora));
    return false;
  }

  function fire(name, data) {
    if (!consentido()) return;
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

  var abierto = Date.now();
  document.querySelectorAll("form[name='contacto-ideark']").forEach(function (form) {
    Object.keys(stored).forEach(function (k) {
      if (form.querySelector('[name="' + k + '"]')) return;
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = stored[k];
      form.appendChild(input);
    });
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
    if (plan && planInput && planInput.options) {
      var ok = Array.prototype.some.call(planInput.options, function (o) { return o.value === plan; });
      if (ok) planInput.value = plan;
    }

    var oficio = params.get("oficio");
    var mensaje = form.querySelector('[name="mensaje"]');
    if (oficio && mensaje && !mensaje.value) mensaje.value = "Oficio: " + oficio;
    campoOculto(form, "oficio", oficio);
    form.addEventListener("submit", function () {
      var nombre = (form.nombre && form.nombre.value) || "";
      var email = (form.email && form.email.value) || "";
      var trampa = form.querySelector('[name="bot-field"]');
      var privacidad = form.querySelector('[name="privacidad"]');
      var aceptada = !privacidad || privacidad.checked;
      var rapido = Date.now() - abierto < 2000;
      var prueba = !aceptada || rapido || /prueba/i.test(nombre) || /@example\./i.test(email) || !!(trampa && trampa.value);
      try { sessionStorage.setItem("ideark_envio", JSON.stringify({ t: Date.now(), prueba: prueba })); }
      catch (e) {}
    });
  });

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest("a");
    if (!a || !a.href) return;
    var tipo = "";
    if (a.href.indexOf("wa.me") !== -1 || a.href.indexOf("whatsapp") !== -1) tipo = "click_whatsapp";
    else if (a.href.indexOf("tel:") === 0) tipo = "click_llamar";
    if (!tipo || !consentido() || reciente(tipo + "|" + a.href)) return;
    fire(tipo, { method: tipo === "click_whatsapp" ? "whatsapp" : "phone", page: location.pathname });
  });

  if (location.pathname.replace(/\/$/, "") === "/gracias") {
    var crudo = "";
    try { crudo = sessionStorage.getItem("ideark_envio") || ""; sessionStorage.removeItem("ideark_envio"); }
    catch (e) { crudo = ""; }
    if (!crudo) return;
    var envio = {};
    try { envio = JSON.parse(crudo); } catch (e) { return; }
    if (!envio.t || Date.now() - envio.t > 30 * 60 * 1000) return;
    if (envio.prueba) fire("generate_lead_prueba", { method: "form_thanks", prueba: true });
    else fire("generate_lead", { method: "form_thanks", prueba: false });
  }
})();
