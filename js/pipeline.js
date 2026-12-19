/* Ideark Misión 02 — expediente de pruebas. Solo localStorage. No cobra. No llama al CRM real. */
(function (w) {
  var KEY = "ideark_pipeline_m02";
  var STEPS = [
    { id: "descubrir", n: 1, titulo: "Descubrir" },
    { id: "servicio", n: 2, titulo: "Servicio" },
    { id: "solicitud", n: 3, titulo: "Solicitud" },
    { id: "crm", n: 4, titulo: "CRM de pruebas" },
    { id: "propuesta", n: 5, titulo: "Propuesta" },
    { id: "condiciones", n: 6, titulo: "Condiciones" },
    { id: "pago", n: 7, titulo: "Pago simulado" },
    { id: "briefing", n: 8, titulo: "Briefing" },
    { id: "produccion", n: 9, titulo: "Producción" },
    { id: "control", n: 10, titulo: "Control" }
  ];

  var DEMO = {
    ficticio: true,
    sello: "EMPRESA FICTICIA · Misión 02 · no existe · no contactar",
    negocio: "Taller El Palmar (DEMO FICTICIO)",
    oficio: "Talleres",
    ciudad: "Sagunto",
    telefono: "600111222",
    email: "demo.ficticio@ideark.test",
    persona: "María Demo",
    servicios: "ITV, frenos, ruedas y diagnosis. Solo datos de demostración.",
    zona: "Sagunto y Camp de Morvedre (demo)",
    horario: "L–V 9–18 (ficticio)",
    web_actual: "no tengo",
    notas: "No usar fotos reales ni reseñas. Identidad visual: naranja #e85d04 sobre fondo oscuro.",
    acento: "#e85d04"
  };

  function uid() {
    return "M02-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function vacio() {
    return {
      id: uid(),
      creado: new Date().toISOString(),
      mision: "02",
      produccion: false,
      cobro_real: false,
      paso: "descubrir",
      historial: [],
      datos: {},
      crm: null,
      propuesta: null,
      condiciones: false,
      pago: null,
      briefing: null,
      produccion_tarea: null
    };
  }

  function leer() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : vacio();
    } catch (e) {
      return vacio();
    }
  }

  function guardar(exp) {
    exp.actualizado = new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify(exp));
    return exp;
  }

  function reset() {
    var exp = vacio();
    return guardar(exp);
  }

  function marcar(exp, paso, extra) {
    exp.paso = paso;
    exp.historial.push({ paso: paso, t: new Date().toISOString(), extra: extra || null });
    return guardar(exp);
  }

  function csvCRM(exp) {
    var d = exp.datos || {};
    var headers = ["nombre", "telefono", "whatsapp", "email", "web", "situacion_web", "actividad", "municipio", "forma_juridica", "persona_contacto", "fuente"];
    var row = [
      d.negocio || "",
      d.telefono || "",
      d.telefono || "",
      d.email || "",
      "",
      "sin web",
      d.oficio || "",
      d.ciudad || "",
      "autónomo",
      d.persona || "",
      "web"
    ].map(function (c) {
      return '"' + String(c).replace(/"/g, '""') + '"';
    });
    return headers.join(",") + "\n" + row.join(",");
  }

  function descargar(nombre, texto, tipo) {
    var blob = new Blob([texto], { type: tipo || "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
  }

  /* Hipótesis de horas — no cronometradas. Valor hora: sensibilidad, no salario. */
  var HIPOTESIS = {
    alta_ia_h: 4,
    mes_59_h: 0.5,
    mes_pro_h: 1.5,
    mes_premium_h: 2.5,
    mes_web_h: 0.15,
    nota: "Horas de hipótesis Misión 02. No hay parte de horas real. Valor hora = sensibilidad, no nómina."
  };

  var ESCENARIOS = {
    publicado_web: { id: "web", etiqueta: "Plan Web publicado", alta: 399, mensual: 0, horasAlta: 4, horasMes: 0.15 },
    publicado_pro: { id: "pro", etiqueta: "PRO publicado", alta: 890, mensual: 149, horasAlta: 6, horasMes: 1.5 },
    publicado_premium: { id: "premium", etiqueta: "Premium publicado", alta: 1499, mensual: 199, horasAlta: 8, horasMes: 2.5 },
    cuota_59: { id: "c59", etiqueta: "Cuota 59 €/mes (no publicada)", alta: 0, mensual: 59, horasAlta: 4, horasMes: 0.5 },
    anual_590: { id: "a590", etiqueta: "Anual 590 € (no publicada)", alta: 590, mensual: 0, horasAlta: 4, horasMes: 0.4 }
  };

  function unitario(esc, valorHora) {
    var ingAnio = esc.alta + esc.mensual * 12;
    var horasAnio = esc.horasAlta + esc.horasMes * 12;
    var costeTiempo = horasAnio * valorHora;
    return {
      ingreso_anio: ingAnio,
      horas_anio: Math.round(horasAnio * 10) / 10,
      coste_tiempo: Math.round(costeTiempo),
      margen: Math.round(ingAnio - costeTiempo),
      horas_mes_en_regimen: esc.horasMes
    };
  }

  function escala(esc, n, valorHora) {
    var u = unitario(esc, valorHora);
    return {
      n: n,
      ingreso_anio: u.ingreso_anio * n,
      horas_mes: Math.round(esc.horasMes * n * 10) / 10,
      horas_anio: Math.round(u.horas_anio * n * 10) / 10,
      margen_anio: u.margen * n,
      fte_mes: Math.round((esc.horasMes * n / 160) * 100) / 100
    };
  }

  w.IDEARK_PIPELINE = {
    KEY: KEY,
    STEPS: STEPS,
    DEMO: DEMO,
    HIPOTESIS: HIPOTESIS,
    ESCENARIOS: ESCENARIOS,
    leer: leer,
    guardar: guardar,
    reset: reset,
    marcar: marcar,
    vacio: vacio,
    csvCRM: csvCRM,
    descargar: descargar,
    unitario: unitario,
    escala: escala
  };
})(window);
