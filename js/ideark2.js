(function () {
  var button = document.getElementById("i2-burger");
  var menu = document.getElementById("i2-menu");
  var drop = document.querySelector(".i2-drop");
  var dropBtn = document.querySelector(".i2-drop-btn");

  function setDrop(open) {
    if (!drop || !dropBtn) return;
    drop.classList.toggle("is-open", open);
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function setOpen(open) {
    if (!button || !menu) return;
    menu.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (!open) setDrop(false);
    if (open && dropBtn) dropBtn.focus();
  }

  if (button && menu) {
    button.addEventListener("click", function () {
      setOpen(!menu.classList.contains("is-open"));
    });
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.matchMedia("(max-width: 1180px)").matches) setOpen(false);
      });
    });
    menu.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !menu.classList.contains("is-open")) return;
      if (!window.matchMedia("(max-width: 1180px)").matches) return;
      var items = menu.querySelectorAll("a, button");
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  if (dropBtn) {
    dropBtn.addEventListener("click", function () {
      setDrop(!drop.classList.contains("is-open"));
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (drop && (drop.classList.contains("is-open") || drop.contains(document.activeElement))) {
      setDrop(false);
      if (dropBtn) dropBtn.blur();
      return;
    }
    if (menu && menu.classList.contains("is-open")) {
      setOpen(false);
      if (button) button.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (drop && !drop.contains(e.target)) setDrop(false);
  });

  var slot = document.getElementById("i2-calendar");
  var url = (window.IDEARK_CONFIG && window.IDEARK_CONFIG.calendarUrl) || "";
  if (slot && url) {
    var link = document.createElement("a");
    link.href = url;
    link.textContent = "Elegir hora en el calendario";
    slot.textContent = "";
    slot.appendChild(link);
  }
})();
