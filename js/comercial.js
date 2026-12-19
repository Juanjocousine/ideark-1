/* Ideark — calculadora, briefing y captación (sin cobros, sin envío a terceros). */
(function (w) {
  var PLANES = {
    web: { id: "web", nombre: "Plan Web", alta: 399, mensual: 0, paginas: 5, reserva: 100, extraPagina: 0 },
    pro: { id: "pro", nombre: "PRO", alta: 890, mensual: 149, paginas: 20, reserva: 200, extraPagina: 0 },
    premium: { id: "premium", nombre: "Premium", alta: 1499, mensual: 199, paginas: 40, reserva: 200, extraPagina: 0 }
  };

  var CIUDADES = [
    { slug: "sagunto", nombre: "Sagunto" },
    { slug: "valencia", nombre: "Valencia" },
    { slug: "castellon", nombre: "Castellón" },
    { slug: "paterna", nombre: "Paterna" },
    { slug: "torrent", nombre: "Torrent" },
    { slug: "lliria", nombre: "Llíria" },
    { slug: "vila-real", nombre: "Vila-real" },
    { slug: "borriana", nombre: "Borriana" },
    { slug: "vinaros", nombre: "Vinaròs" },
    { slug: "gandia", nombre: "Gandia" },
    { slug: "alzira", nombre: "Alzira" },
    { slug: "xativa", nombre: "Xàtiva" },
    { slug: "cullera", nombre: "Cullera" },
    { slug: "ontinyent", nombre: "Ontinyent" }
  ];

  var SECTORES = [
    { slug: "fontaneros", nombre: "Fontaneros" },
    { slug: "electricistas", nombre: "Electricistas" },
    { slug: "jardineros", nombre: "Jardineros" },
    { slug: "reformas", nombre: "Reformas" },
    { slug: "peluquerias", nombre: "Peluquerías" },
    { slug: "talleres", nombre: "Talleres" },
    { slug: "restaurantes", nombre: "Restaurantes" },
    { slug: "clinicas", nombre: "Clínicas" },
    { slug: "abogados", nombre: "Abogados" },
    { slug: "veterinarios", nombre: "Veterinarios" },
    { slug: "inmobiliarias", nombre: "Inmobiliarias" },
    { slug: "alquiler-vacacional", nombre: "Alquiler vacacional" },
    { slug: "autonomos", nombre: "Autónomos" }
  ];

  var WA = "34611661557";
  var UPGRADE_WEB_PRO = 491;
  var HOSTING_Y2 = 9;

  function euros(n) {
    return Number(n).toLocaleString("es-ES") + "€";
  }

  function calcular(opts) {
    var plan = PLANES[opts.plan] || PLANES.web;
    var paginas = Math.max(plan.paginas, parseInt(opts.paginas, 10) || plan.paginas);
    var extra = Math.max(0, paginas - plan.paginas);
    var alta = plan.alta;
    var mensual = plan.mensual;
    var reserva = plan.reserva;
    var restoAlta = Math.max(0, alta - reserva);
    var anio1 = alta + mensual * 12;
    var anio2 = mensual > 0 ? mensual * 12 : HOSTING_Y2 * 12;
    return {
      plan: plan,
      paginas: paginas,
      extra: extra,
      alta: alta,
      mensual: mensual,
      reserva: reserva,
      restoAlta: restoAlta,
      anio1: anio1,
      anio2: anio2,
      hostingY2: mensual === 0 ? HOSTING_Y2 : 0,
      upgradeWebPro: plan.id === "web" ? UPGRADE_WEB_PRO : 0,
      ivaIndicacion: "Los precios publicados no indican IVA. Confirmar con asesoría antes de facturar."
    };
  }

  function textoPresupuesto(c, datos) {
    var lineas = [
      "Ideark — presupuesto orientativo (no es factura, no hay cobro).",
      "Plan: " + c.plan.nombre,
      "Alta: " + euros(c.alta),
      c.mensual ? "Cuota: " + euros(c.mensual) + "/mes, sin permanencia" : "Sin cuota mensual",
      "Páginas incluidas: " + c.plan.paginas + (c.extra ? " (pedidas: " + c.paginas + ")" : ""),
      "Reserva para guardar hueco de 14 días: " + euros(c.reserva),
      "Resto al confirmar: " + euros(c.restoAlta),
      "Total año 1 a tarifas publicadas: " + euros(c.anio1),
      c.hostingY2 ? "Hosting Plan Web desde el 2.º año: " + euros(c.hostingY2) + "/mes" : "Año 2 si sigue el mensual: " + euros(c.anio2),
      c.upgradeWebPro ? "Paso a PRO en 6 meses: " + euros(c.upgradeWebPro) + " más" : "",
      datos && datos.negocio ? "Negocio: " + datos.negocio : "",
      datos && datos.ciudad ? "Ciudad: " + datos.ciudad : "",
      datos && datos.oficio ? "Oficio: " + datos.oficio : "",
      c.ivaIndicacion,
      "Faura, junto a Sagunto · 611 661 557 · ideark.es"
    ];
    return lineas.filter(Boolean).join("\n");
  }

  function waUrl(texto) {
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(texto);
  }

  function briefingPayload(form) {
    var d = {};
    new FormData(form).forEach(function (v, k) {
      if (k === "bot-field") return;
      d[k] = String(v).trim();
    });
    d.generado = new Date().toISOString();
    d.sistema = "ideark-briefing";
    d.version = "mision-01";
    d.aviso = "Borrador local. No es un contrato. No se ha cobrado ni contactado a nadie.";
    return d;
  }

  function promptIA(d) {
    return [
      "Construye una web estática para un negocio local de Ideark.",
      "No inventes reseñas, cifras, clientes ni resultados.",
      "No copies textos de otras webs. Escribe con los datos del briefing.",
      "",
      "DATOS",
      "Nombre comercial: " + (d.negocio || "(falta)"),
      "Oficio: " + (d.oficio || "(falta)"),
      "Ciudad / zona: " + (d.ciudad || "(falta)"),
      "Teléfono / WhatsApp: " + (d.telefono || "(falta)"),
      "Email: " + (d.email || "(no dado)"),
      "Plan: " + (d.plan || "Plan Web"),
      "Servicios: " + (d.servicios || "(preguntar)"),
      "Zona de actuación: " + (d.zona || d.ciudad || "(preguntar)"),
      "Horario: " + (d.horario || "(preguntar)"),
      "Web actual: " + (d.web_actual || "ninguna o desconocida"),
      "Notas: " + (d.notas || "ninguna"),
      "",
      "ENTREGA",
      "- HTML estático, móvil primero, WhatsApp visible en el primer pantallazo.",
      "- Páginas según el plan: Web 5, PRO hasta 20, Premium hasta 40.",
      "- Siempre: inicio, servicios, zona, contacto, aviso legal, privacidad, cookies.",
      "- NAP coherente con el briefing. No inventar dirección si no está.",
      "- Formulario Netlify o CTA a WhatsApp. Honeypot y casilla de privacidad.",
      "- Title y H1 con oficio + ciudad. Sin keyword stuffing.",
      "- Entrega en carpeta lista para Netlify. No desplegar a producción sin autorización."
    ].join("\n");
  }

  function consultasCaptacion(filtroCiudad, filtroSector) {
    var out = [];
    CIUDADES.forEach(function (c) {
      if (filtroCiudad && c.slug !== filtroCiudad) return;
      SECTORES.forEach(function (s) {
        if (filtroSector && s.slug !== filtroSector) return;
        var q = s.nombre + " " + c.nombre;
        out.push({
          ciudad: c.nombre,
          sector: s.nombre,
          consulta: q,
          maps: "https://www.google.com/maps/search/" + encodeURIComponent(q),
          landing: "/web-para-" + s.slug,
          ciudadUrl: "/diseno-web-" + c.slug
        });
      });
    });
    return out;
  }

  function payloadControl() {
    return {
      origen: "ideark.es",
      mision: "01-activacion-comercial",
      fecha: "2026-12-19",
      produccion: false,
      rama: "ops/mision-01-activacion",
      crm: "Ideark_Comercial 0.4.4 — no modificado en esta misión",
      hub: "IDEARK-DATA-HUB 1.0.0 — 0 fichas listas para contactar",
      panel: "estado-panel.json"
    };
  }

  w.IDEARK_COMERCIAL = {
    PLANES: PLANES,
    CIUDADES: CIUDADES,
    SECTORES: SECTORES,
    WA: WA,
    UPGRADE_WEB_PRO: UPGRADE_WEB_PRO,
    HOSTING_Y2: HOSTING_Y2,
    euros: euros,
    calcular: calcular,
    textoPresupuesto: textoPresupuesto,
    waUrl: waUrl,
    briefingPayload: briefingPayload,
    promptIA: promptIA,
    consultasCaptacion: consultasCaptacion,
    payloadControl: payloadControl
  };
})(window);
