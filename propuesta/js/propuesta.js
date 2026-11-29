(function () {
  var cfg = window.IDEARK_PROPUESTA || {};
  var root = document.documentElement;
  var saved = localStorage.getItem("ideark-tema");
  var tema = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.setAttribute("data-theme", tema);

  var toggle = document.querySelector("[data-tema]");
  if (toggle) {
    var pintar = function () {
      toggle.textContent = root.getAttribute("data-theme") === "dark" ? "Modo claro" : "Modo oscuro";
    };
    pintar();
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("ideark-tema", next);
      pintar();
    });
  }

  var burger = document.querySelector("[data-menu]");
  var menu = document.querySelector("nav.menu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function wa(texto) {
    return "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(texto);
  }
  document.querySelectorAll("[data-wa]").forEach(function (el) {
    el.href = wa(el.getAttribute("data-wa"));
  });

  document.querySelectorAll("[data-enlace]").forEach(function (el) {
    var clave = el.getAttribute("data-enlace");
    var url = cfg[clave];
    if (url) {
      el.href = url;
      el.removeAttribute("aria-disabled");
    } else {
      el.addEventListener("click", function (e) { e.preventDefault(); });
      el.setAttribute("aria-disabled", "true");
    }
  });

  var form = document.querySelector("form[name='propuesta-ideark']");
  if (!form) return;
  var motivoUrl = new URLSearchParams(location.search).get("motivo");
  var campoMotivo = form.querySelector("[name='motivo']");
  if (motivoUrl && campoMotivo) campoMotivo.value = motivoUrl;
  var aviso = document.querySelector("[data-aviso]");
  form.addEventListener("submit", function (e) {
    var trampa = form.querySelector("[name='bot-field']");
    if (trampa && trampa.value) { e.preventDefault(); return; }
    var host = location.hostname;
    var publicado = host === "ideark.es" || host === "www.ideark.es";
    if (publicado) return;
    e.preventDefault();
    var datos = new FormData(form);
    var lineas = [
      "Hola, escribo desde la propuesta de ideark.es.",
      "Motivo: " + (datos.get("motivo") || ""),
      "Nombre: " + (datos.get("nombre") || ""),
      "Teléfono: " + (datos.get("telefono") || ""),
      "Email: " + (datos.get("email") || ""),
      "Negocio: " + (datos.get("negocio") || ""),
      "Municipio: " + (datos.get("municipio") || ""),
      "Mensaje: " + (datos.get("mensaje") || "")
    ];
    if (cfg.comercialUrl && aviso) {
      aviso.textContent = "Ideark Comercial aún no está conectado. El mensaje sale por WhatsApp.";
    }
    location.href = wa(lineas.join("\n"));
  });
})();
