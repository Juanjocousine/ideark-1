/* Mesa de mantenimiento Misión 03. Solo localStorage. Cero clientes de pago reales. */
(function (w) {
  var KEY = "ideark_mesa_m03";
  var TIPOS = [
    { id: "modificacion", etiqueta: "Modificación" },
    { id: "incidencia", etiqueta: "Incidencia" },
    { id: "renovacion", etiqueta: "Renovación" },
    { id: "backup", etiqueta: "Copia de seguridad" },
    { id: "supervision", etiqueta: "Supervisión de página" },
    { id: "formulario", etiqueta: "Formulario" },
    { id: "informe", etiqueta: "Informe de funcionamiento" },
    { id: "pendiente", etiqueta: "Tarea pendiente" },
    { id: "comercial", etiqueta: "Seguimiento comercial" }
  ];

  var CARTERA_DEMO = [
    { id: "d1", slug: "fontaneria-riu-sec", nombre: "Fontanería Riu Sec (DEMO FICTICIO)", oficio: "Fontaneros", ciudad: "Sagunto", pago: false },
    { id: "d2", slug: "salon-bruma", nombre: "Salón Bruma (DEMO FICTICIO)", oficio: "Peluquerías", ciudad: "Valencia", pago: false },
    { id: "d3", slug: "casa-ensayo", nombre: "Casa Ensayo (DEMO FICTICIO)", oficio: "Restaurantes", ciudad: "Gandia", pago: false },
    { id: "d4", slug: "jardines-ensayo", nombre: "Jardines Ensayo (DEMO FICTICIO)", oficio: "Jardineros", ciudad: "Paterna", pago: false },
    { id: "d5", slug: "taller-el-palmar", nombre: "Taller El Palmar (DEMO FICTICIO)", oficio: "Talleres", ciudad: "Sagunto", pago: false }
  ];

  function uid() {
    return "T03-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  }

  function semilla() {
    var ahora = new Date().toISOString();
    return {
      mision: "03",
      clientes_pago: 0,
      creado: ahora,
      actualizado: ahora,
      cartera: CARTERA_DEMO.slice(),
      tickets: [
        { id: uid(), tipo: "supervision", sitio: "d5", titulo: "Revisar demo Taller El Palmar en local", estado: "abierto", sla_h: 24, creado: ahora },
        { id: uid(), tipo: "backup", sitio: "d1", titulo: "Copia de la HTML de Fontanería Riu Sec (git)", estado: "hecho", sla_h: 168, creado: ahora },
        { id: uid(), tipo: "formulario", sitio: "—", titulo: "Netlify Forms contacto-ideark: sin acceso al proyecto ideark", estado: "bloqueado", sla_h: 24, creado: ahora },
        { id: uid(), tipo: "comercial", sitio: "—", titulo: "Cola inbound: 0 solicitudes reales en esta mesa", estado: "abierto", sla_h: 24, creado: ahora },
        { id: uid(), tipo: "renovacion", sitio: "—", titulo: "0 renovaciones: no hay clientes de pago", estado: "hecho", sla_h: 720, creado: ahora }
      ],
      solicitudes: []
    };
  }

  function leer() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : semilla();
    } catch (e) {
      return semilla();
    }
  }

  function guardar(m) {
    m.actualizado = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(m));
    return m;
  }

  function reset() {
    return guardar(semilla());
  }

  function altaTicket(tipo, sitio, titulo) {
    var m = leer();
    m.tickets.unshift({
      id: uid(),
      tipo: tipo,
      sitio: sitio || "—",
      titulo: titulo || "Tarea",
      estado: "abierto",
      sla_h: tipo === "incidencia" ? 8 : 24,
      creado: new Date().toISOString()
    });
    return guardar(m);
  }

  function altaSolicitud(datos) {
    var m = leer();
    var s = {
      id: uid(),
      ficticio: true,
      estado: "nuevo",
      sla_h: 24,
      creado: new Date().toISOString(),
      datos: datos || {}
    };
    m.solicitudes.unshift(s);
    m.tickets.unshift({
      id: uid(),
      tipo: "comercial",
      sitio: "inbound",
      titulo: "Seguimiento 24 h: " + (datos.negocio || "solicitud de prueba"),
      estado: "abierto",
      sla_h: 24,
      creado: s.creado
    });
    return guardar(m);
  }

  function csvTickets(m) {
    var headers = ["id", "tipo", "sitio", "titulo", "estado", "sla_h", "creado"];
    var lines = (m.tickets || []).map(function (t) {
      return headers.map(function (h) {
        return '"' + String(t[h] || "").replace(/"/g, '""') + '"';
      }).join(",");
    });
    return headers.join(",") + "\n" + lines.join("\n");
  }

  w.IDEARK_MESA = {
    KEY: KEY,
    TIPOS: TIPOS,
    CARTERA_DEMO: CARTERA_DEMO,
    leer: leer,
    guardar: guardar,
    reset: reset,
    altaTicket: altaTicket,
    altaSolicitud: altaSolicitud,
    csvTickets: csvTickets
  };
})(window);
