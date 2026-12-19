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

  /* Hipótesis de horas. Alta IA: medición M03 de generación es milisegundos; 4 h cubre briefing, fotos, dominio y revisión. Valor hora: sensibilidad, no salario. */
  var HIPOTESIS = {
    alta_ia_h: 4,
    mes_59_h: 0.5,
    mes_pro_h: 1.5,
    mes_premium_h: 2.5,
    mes_web_h: 0.15,
    mes_start_h: 0.25,
    incidencia_anio_h: 0.5,
    iva_escenario: 0.21,
    nota: "Horas de hipótesis. Generación HTML cronometrada en ops/mediciones-fabrica.json. Valor hora = sensibilidad, no nómina. IVA 21 % solo escenario, no dato fiscal de Ideark."
  };

  var CATALOGO_VIVO = {
    fuente: "https://ideark.es 2026-12-19",
    iva_en_web: "Precios sin IVA (indicado en producción)",
    start: { alta: 199, mensual: 39, anual_cuota: 390 },
    business: { alta: 499, mensual: 69, anual_cuota: 690 },
    premium: { alta: 899, mensual: 99, anual_cuota: 990 }
  };

  var ESCENARIOS = {
    vivo_start_mes: { id: "vs", etiqueta: "Start vivo 199+39/mes", alta: 199, mensual: 39, horasAlta: 4, horasMes: 0.25, publicado: "ideark.es" },
    vivo_start_anual: { id: "vsa", etiqueta: "Start vivo 199+390/año", alta: 199, mensual: 390 / 12, horasAlta: 4, horasMes: 0.25, publicado: "ideark.es" },
    vivo_business: { id: "vb", etiqueta: "Business vivo 499+69/mes", alta: 499, mensual: 69, horasAlta: 5, horasMes: 0.5, publicado: "ideark.es" },
    vivo_premium: { id: "vp", etiqueta: "Premium vivo desde 899+99/mes", alta: 899, mensual: 99, horasAlta: 8, horasMes: 0.75, publicado: "ideark.es" },
    rama_web: { id: "web", etiqueta: "Plan Web rama 399 (no en prod)", alta: 399, mensual: 0, horasAlta: 4, horasMes: 0.15, publicado: "rama M01-M03" },
    rama_pro: { id: "pro", etiqueta: "PRO rama 890+149 (no en prod)", alta: 890, mensual: 149, horasAlta: 6, horasMes: 1.5, publicado: "rama M01-M03" },
    rama_premium: { id: "premium", etiqueta: "Premium rama 1499+199 (no en prod)", alta: 1499, mensual: 199, horasAlta: 8, horasMes: 2.5, publicado: "rama M01-M03" },
    cuota_59: { id: "c59", etiqueta: "Cuota 59 €/mes (no publicada)", alta: 0, mensual: 59, horasAlta: 4, horasMes: 0.5, publicado: "interno" },
    anual_590: { id: "a590", etiqueta: "Anual 590 € (no publicada)", alta: 590, mensual: 0, horasAlta: 4, horasMes: 0.4, publicado: "interno" }
  };

  function unitario(esc, valorHora) {
    var ingAnio = esc.alta + esc.mensual * 12;
    var horasAnio = esc.horasAlta + esc.horasMes * 12 + (HIPOTESIS.incidencia_anio_h || 0);
    var costeTiempo = horasAnio * valorHora;
    var ivaRecaudar = Math.round(ingAnio * (HIPOTESIS.iva_escenario || 0));
    var herramientas = 0;
    var alojamiento = 0;
    return {
      ingreso_anio: Math.round(ingAnio * 100) / 100,
      horas_anio: Math.round(horasAnio * 10) / 10,
      coste_tiempo: Math.round(costeTiempo),
      herramientas: herramientas,
      alojamiento: alojamiento,
      iva_escenario_recaudar: ivaRecaudar,
      margen: Math.round(ingAnio - costeTiempo - herramientas - alojamiento),
      horas_mes_en_regimen: esc.horasMes,
      nota_iva: "El IVA 21 % es escenario de recaudación, no un dato fiscal de Ideark. No está confirmado el régimen."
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
    CATALOGO_VIVO: CATALOGO_VIVO,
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
