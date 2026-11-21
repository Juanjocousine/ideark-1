(function () {
  var button = document.getElementById("i2-burger");
  var menu = document.getElementById("i2-menu");
  if (!button || !menu) return;

  function setOpen(open) {
    menu.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (open) {
      var first = menu.querySelector("a");
      if (first) first.focus();
    }
  }

  button.addEventListener("click", function () {
    setOpen(!menu.classList.contains("is-open"));
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      button.focus();
    }
  });

  menu.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !menu.classList.contains("is-open")) return;
    if (!window.matchMedia("(max-width: 1180px)").matches) return;
    var links = menu.querySelectorAll("a");
    if (!links.length) return;
    var first = links[0];
    var last = links[links.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      if (window.matchMedia("(max-width: 1180px)").matches) setOpen(false);
    });
  });
})();
