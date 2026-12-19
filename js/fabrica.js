/* Genera HTML estático a partir del briefing. Sin APIs de pago. No inventa reseñas. */
(function (w) {
  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var LAYOUTS = {
    urgencia: { font: "ui-sans-serif,system-ui,sans-serif", bg: "#06141f" },
    cita: { font: "Georgia,'Times New Roman',serif", bg: "#1a1014" },
    carta: { font: "'Palatino Linotype',Palatino,serif", bg: "#16120c" },
    verde: { font: "ui-sans-serif,system-ui,sans-serif", bg: "#0b140f" },
    taller: { font: "ui-sans-serif,system-ui,sans-serif", bg: "#0b0d10" }
  };

  function layoutDe(d) {
    if (d.layout && LAYOUTS[d.layout]) return d.layout;
    var o = String(d.oficio || "").toLowerCase();
    if (/fontan|electric|urgencia/.test(o)) return "urgencia";
    if (/peluqu|clínic|clinic|cita/.test(o)) return "cita";
    if (/restaura|bar|carta/.test(o)) return "carta";
    if (/jardin/.test(o)) return "verde";
    return "taller";
  }

  function generar(d) {
    d = d || {};
    var ficticio = d.ficticio !== false;
    var nombre = escapeHtml(d.negocio || "Negocio demo");
    var oficio = escapeHtml(d.oficio || "Servicios");
    var ciudad = escapeHtml(d.ciudad || "Sagunto");
    var tel = escapeHtml(d.telefono || "");
    var email = escapeHtml(d.email || "");
    var servicios = escapeHtml(d.servicios || "Servicios pendientes de confirmar con el cliente.");
    var zona = escapeHtml(d.zona || ciudad);
    var horario = escapeHtml(d.horario || "Horario por confirmar");
    var acento = /^#[0-9a-fA-F]{6}$/.test(d.acento || "") ? d.acento : "#00e5ff";
    var lay = layoutDe(d);
    var L = LAYOUTS[lay];
    var sello = ficticio
      ? '<div class="sello">EMPRESA FICTICIA · demostración Ideark · no existe · no es un cliente real</div>'
      : "";
    var wa = tel.replace(/\s/g, "");
    var title = oficio + " en " + ciudad + " | " + nombre;
    var robots = "noindex, nofollow";

    return "<!DOCTYPE html>\n<html lang=\"es\"><head><meta charset=\"UTF-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<title>" + title + "</title>" +
      "<meta name=\"robots\" content=\"" + robots + "\">" +
      "<meta name=\"description\" content=\"" + oficio + " en " + ciudad + ". Página de demostración generada por Ideark. No es un negocio real si figura el sello de empresa ficticia.\">" +
      "<style>" +
      ":root{--a:" + acento + ";--bg:" + L.bg + ";--t:#f4f1ea;--m:#b9b3a9}" +
      "*{box-sizing:border-box;margin:0;padding:0}body{font-family:" + L.font + ";background:var(--bg);color:var(--t);line-height:1.55}" +
      ".sello{background:#7c2d12;color:#ffedd5;text-align:center;padding:8px 12px;font-family:sans-serif;font-size:13px;letter-spacing:.04em}" +
      "header{padding:28px 20px;border-bottom:1px solid #222}header strong{color:var(--a)}" +
      ".hero{padding:48px 20px 36px;max-width:720px;margin:0 auto}h1{font-size:clamp(1.8rem,5vw,2.6rem);margin:8px 0 12px}" +
      ".cta{display:inline-block;margin:10px 10px 0 0;background:var(--a);color:#111;padding:12px 18px;border-radius:8px;text-decoration:none;font-family:sans-serif;font-weight:700}" +
      "section{max-width:720px;margin:0 auto;padding:28px 20px;border-top:1px solid #222}h2{font-size:1.2rem;margin-bottom:8px}" +
      "p,li{color:var(--m)}ul{margin:8px 0 0 18px}.foto{height:140px;border:1px dashed #444;display:flex;align-items:center;justify-content:center;color:#888;font-family:sans-serif;font-size:13px;margin:16px 0}" +
      ".grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}@media(max-width:640px){.grid3{grid-template-columns:1fr}}" +
      "form{display:grid;gap:8px}input,textarea{padding:10px;border-radius:8px;border:1px solid #333;background:#151515;color:#fff}" +
      "button{background:var(--a);border:0;padding:12px;border-radius:8px;font-weight:700}" +
      "footer{padding:24px 20px;font-size:13px;color:#777;font-family:sans-serif}" +
      "</style></head><body>" + sello +
      "<header>" + nombre + " · <strong>" + ciudad + "</strong> · <span style=\"font-size:12px;color:#888\">" + lay + "</span></header>" +
      "<div class=\"hero\"><p>" + oficio + " · " + ciudad + "</p>" +
      "<h1>" + oficio + " en " + ciudad + "</h1>" +
      "<p>WhatsApp y llamada en el primer pantallazo. Textos del briefing. Sin reseñas inventadas.</p>" +
      (wa ? "<a class=\"cta\" href=\"https://wa.me/34" + wa + "\">WhatsApp " + tel + "</a>" : "") +
      (tel ? "<a class=\"cta\" href=\"tel:+34" + wa + "\" style=\"background:transparent;color:var(--a);border:1px solid var(--a)\">Llamar</a>" : "") +
      "</div>" +
      "<section><h2>Servicios</h2><p>" + servicios + "</p>" +
      "<div class=\"foto\">Hueco de fotos del cliente · no hay trabajos inventados</div></section>" +
      "<section><h2>Zona</h2><p>" + zona + "</p><p>Horario: " + horario + "</p></section>" +
      "<section><h2>Contacto</h2>" +
      "<form onsubmit=\"event.preventDefault();alert('Simulación: el mensaje no se envía.');\">" +
      "<input name=\"nombre\" placeholder=\"Nombre\" required>" +
      "<input name=\"telefono\" placeholder=\"Teléfono\" required>" +
      "<textarea name=\"mensaje\" placeholder=\"Mensaje\"></textarea>" +
      "<label style=\"font-size:13px\"><input type=\"checkbox\" required> Acepto la privacidad (demo)</label>" +
      "<input type=\"text\" name=\"bot-field\" style=\"display:none\" tabindex=\"-1\" autocomplete=\"off\">" +
      "<button type=\"submit\">Enviar (simulado)</button></form>" +
      (email ? "<p style=\"margin-top:12px\">" + email + "</p>" : "") +
      "</section>" +
      "<section><h2>Aviso</h2><p>Página generada por el prototipo de fábrica Ideark. Titularidad del dominio y legales definitivos: pendientes de asesoría. No es una web entregada a un cliente real si aparece el sello de empresa ficticia.</p></section>" +
      "<footer>Ideark · vista previa privada · noindex · layout " + lay + "</footer></body></html>";
  }

  function qa(html, d) {
    var checks = [];
    function add(ok, id, msg) { checks.push({ ok: !!ok, id: id, msg: msg }); }
    function hasText(s) {
      s = String(s || "");
      if (!s) return false;
      return html.toLowerCase().indexOf(s.toLowerCase()) !== -1;
    }
    add(/EMPRESA FICTICIA/.test(html) || d.ficticio === false, "sello", "Sello de empresa ficticia o briefing no ficticio");
    add(hasText(d.negocio), "nombre", "Nombre comercial presente");
    add(hasText(d.ciudad), "ciudad", "Ciudad presente");
    add(/WhatsApp|tel:/.test(html), "cta", "CTA de llamada o WhatsApp");
    add(/noindex/.test(html), "robots", "noindex en previews");
    add(!/5 estrellas|nuestro cliente|testimonio/i.test(html), "reseñas", "Sin testimonios inventados");
    add(!/<img /i.test(html), "fotos", "Sin fotos (hueco declarado)");
    add(/privacidad/i.test(html), "privacidad", "Mención de privacidad");
    add(/bot-field/.test(html), "honeypot", "Honeypot en el formulario");
    add(html.length > 1500, "cuerpo", "HTML con cuerpo suficiente");
    add(/viewport/.test(html), "movil", "Meta viewport");
    return checks;
  }

  w.IDEARK_FABRICA = { generar: generar, qa: qa, layoutDe: layoutDe, LAYOUTS: LAYOUTS };
})(window);
