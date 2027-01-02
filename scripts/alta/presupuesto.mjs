// Alta de cliente sin trabajo manual: de una solicitud del formulario de ideark.es salen
// el presupuesto por escrito y el borrador de ficha para la fábrica.
// No envía nada ni cobra nada: deja el texto listo para que Juanjo lo revise y lo mande.
// Precios: los de PLANES (scripts/fabrica/comun.mjs), que coinciden con las páginas de plan.
import { PLANES } from "../fabrica/comun.mjs";
import { SECTORES } from "../fabrica/sectores.mjs";

// IVA general del 21 % (art. 90 de la Ley 37/1992). Los precios publicados son sin IVA.
export const IVA = 0.21;
// Servicios sin cuota fija: precio «desde», publicado en index.html (nota de precios y desplegable
// del formulario) y en plan-premium.html. Sin IVA. El importe exacto se presupuesta aparte.
export const DESDE = {
  automatizacion: { nombre: "Automatización sencilla", desde: 299, falta: "qué quiere automatizar" },
  tienda: { nombre: "Tienda online", desde: 1490, falta: "cuántos productos y cómo quiere cobrar" },
  crm: { nombre: "CRM empresarial", desde: 1990, falta: "cuántas personas lo usarán y qué quiere controlar" },
};
export const AUTOMATIZACION_DESDE = DESDE.automatizacion.desde;

// Valor del campo «plan» de cualquier formulario contacto-ideark → plan de la oferta.
// Los formularios usan los nombres actuales; los antiguos se mantienen para
// solicitudes anteriores. La prueba «formularios reales» lo vigila.
export const PLAN_FORM = {
  "IDEARK Start": "IDEARK Start",
  "Web básica": "IDEARK Start",
  "IDEARK Business": "IDEARK Business",
  "Web a medida": "IDEARK Business",
  "IDEARK Premium": "IDEARK Premium",
  "Automatización": "automatizacion",
  "Chatbot y automatizaciones": "automatizacion",
  "Tienda online": "tienda",
  "CRM empresarial": "crm",
  "Reservas o desarrollo a medida": "medida",
};

// Páginas de división sin desplegable de plan (campo oculto «division»).
// «Web y ecommerce» sin plan → se propone Start; «Automation» → automatización;
// el resto se publica «bajo presupuesto» (index.html), así que no se da cifra.
const DIVISION = { "Web y ecommerce": "", Automation: "automatizacion", AI: "medida", "Apps y software": "medida", "Cloud y SaaS": "medida", Growth: "medida" };
// Lista cerrada: el valor de la casilla de las páginas («aceptada»), los de una casilla sin value
// («on», true) y el texto fijo del chatbot. Cualquier otro valor, negativo o ambiguo, bloquea.
const PRIVACIDAD_SI = new Set(["aceptada", "on", "true", "si", "sí"]);
const PRIVACIDAD_CHAT = /^s[ií], otorgado en el chat(?: el [\d/.:, ]+)?$/i;
export function privacidadAceptada(v) {
  if (v === true) return true;
  const t = limpio(v).toLowerCase();
  return PRIVACIDAD_SI.has(t) || PRIVACIDAD_CHAT.test(t);
}

// Formulario «chatbot» (js/chatbot-oficio.js + js/chatbot-config-ideark.js): otros nombres de campo.
// servicio → plan; el plan concreto va en «detalles» («¿Qué plan te encaja? Business»).
export const CHAT_SERVICIO = {
  "Una web para mi negocio": "",
  "Chatbot o automatización": "Automatización",
  "Aparecer en Google (SEO local)": "medida",
  "Arreglar o renovar mi web": "",
};
function desdeChatbot(e) {
  if (e["form-name"] !== "chatbot" && !("servicio" in e) && !("detalles" in e)) return e;
  const servicio = limpio(e.servicio);
  const detalles = String(e.detalles ?? "");
  const elegido = detalles.match(/plan te encaja\?\s*(Start|Business|Premium)\b/i)?.[1];
  const plan = elegido ? `IDEARK ${elegido[0].toUpperCase()}${elegido.slice(1).toLowerCase()}` : CHAT_SERVICIO[servicio] === "medida" ? "" : (CHAT_SERVICIO[servicio] ?? "");
  return {
    ...e,
    ciudad: e.ciudad ?? e.zona,
    mensaje: e.mensaje ?? detalles,
    privacidad: e.privacidad ?? e.consentimiento,
    plan: e.plan ?? plan,
    division: e.division ?? (CHAT_SERVICIO[servicio] === "medida" ? servicio : undefined),
    _noReconocido: servicio && !(servicio in CHAT_SERVICIO) ? servicio : "",
  };
}

const dinero = (n) => n.toLocaleString("es-ES", { useGrouping: "always", minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
const conIva = (n) => Math.round(n * (1 + IVA) * 100) / 100;
const limpio = (s, max = 120) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const slug = (s) => limpio(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** Detecta el sector por palabras del texto libre. Devuelve "" si no hay pista clara. */
export function sectorProbable(texto) {
  const t = limpio(texto, 500).toLowerCase();
  if (!t) return "";
  const pistas = { taller: ["taller", "mecánic", "coche"], peluqueria: ["peluquer", "barber", "estética"], restaurante: ["restaurante", "bar ", "cafeter"], reformas: ["reforma", "albañil", "obra"], clinica: ["clínica", "dental", "dentista"], veterinaria: ["veterinari"], electricista: ["electricist"], fontanero: ["fontaner"], jardinero: ["jardiner", "jardín"], inmobiliaria: ["inmobiliari"], vacacional: ["apartamento", "vacacional", "turístic"], abogados: ["abogad", "despacho"], fisioterapia: ["fisio"], panaderia: ["panader", "pasteler"], autoescuela: ["autoescuela"] };
  for (const [id, palabras] of Object.entries(pistas)) if (SECTORES[id] && palabras.some((p) => t.includes(p))) return id;
  return "";
}

/**
 * @param {Record<string,string>} s  Campos del formulario «contacto-ideark» (nombre, telefono, email, ciudad, plan, origen, mensaje…)
 * @param {{ hoy?: string }} [op]
 */
export function prepararAlta(entrada, op = {}) {
  const s = desdeChatbot(entrada || {});
  const hoy = op.hoy || new Date().toISOString().slice(0, 10);
  const nombre = limpio(s.nombre, 80);
  const ciudad = limpio(s.ciudad, 60);
  const division = limpio(s.division);
  const elegido = PLAN_FORM[limpio(s.plan)] || DIVISION[division] || (division && CHAT_SERVICIO[division] === "medida" ? "medida" : "");
  const sector = SECTORES[limpio(s.sector)] ? limpio(s.sector) : sectorProbable([s.mensaje, s.negocio, s.origen].join(" "));
  const faltan = [];
  if (!nombre) faltan.push("nombre del negocio");
  if (!limpio(s.telefono) && !limpio(s.email)) faltan.push("un teléfono o un correo");
  if (!ciudad) faltan.push("municipio donde trabaja");
  if (!sector) faltan.push("a qué se dedica");
  const avisos = [];
  if (!privacidadAceptada(s.privacidad)) avisos.push("No consta la aceptación de privacidad: no contestar hasta confirmarla");

  // Sin plan elegido se propone Start: es el que menos trabajo exige y el más barato
  const plan = elegido || "IDEARK Start";
  if (limpio(s.plan) && !PLAN_FORM[limpio(s.plan)]) avisos.push(`Plan «${limpio(s.plan)}» no reconocido: revisar el presupuesto antes de enviarlo`);
  if (s._noReconocido) avisos.push(`Servicio del chat «${s._noReconocido}» no reconocido: revisar el presupuesto antes de enviarlo`);
  const lineas = [];
  let alta = 0, mes = 0, cerrado = true;
  if (DESDE[plan]) {
    const d = DESDE[plan];
    alta = d.desde; cerrado = false;
    lineas.push(`${d.nombre}: desde ${dinero(alta)} + IVA (${dinero(conIva(alta))} con IVA). El importe exacto depende de lo que necesites y se confirma por escrito antes de empezar.`);
    faltan.push(d.falta);
  } else if (plan === "medida") {
    cerrado = false;
    lineas.push(`${division || "Proyecto a medida"}: bajo presupuesto. Te pasamos el importe cerrado por escrito cuando sepamos qué necesitas.`);
    faltan.push("qué necesita exactamente y para cuándo");
  } else {
    const p = PLANES[plan];
    alta = p.alta; mes = p.mes; cerrado = plan !== "IDEARK Premium";   // Start y Business: alta fija
    lineas.push(`${plan}: ${cerrado ? "" : "desde "}${dinero(alta)} de alta + ${dinero(mes)} al mes (o ${dinero(p.ano)} al año), sin IVA.`);
    lineas.push(`Con IVA: ${dinero(conIva(alta))} de alta y ${dinero(conIva(mes))} al mes.`);
    lineas.push(`Incluye hasta ${p.paginas} páginas, ${p.rondas} rondas de revisión y ${p.cambios === 1 ? "un cambio menor" : `${p.cambios} cambios menores`} al mes de 15 minutos, no acumulables.`);
    if (plan !== "IDEARK Start") { lineas.push(cerrado ? `Precio cerrado hasta ${p.paginas} páginas. Cada página de más se presupuesta aparte antes de empezar.` : "El precio cerrado depende de las zonas y oficios: se confirma por escrito antes de empezar."); faltan.push("municipios y oficios que quiere posicionar"); }
    if (plan !== "IDEARK Start") lineas.push("Pago del alta: 50 % al contratar y 50 % antes de publicar.");
    lineas.push("El dominio se registra a nombre del cliente y se factura aparte. Sin permanencia y sin puesto garantizado en Google.");
    lineas.push("Plazo: unos 14 días desde que tengamos fotos, teléfono y zona.");
  }
  const saludo = nombre ? `Hola, ${nombre}:` : "Hola:";
  const texto = [
    saludo, "",
    `Gracias por escribir a Ideark${ciudad ? ` desde ${ciudad}` : ""}. Este es el presupuesto${cerrado ? "" : " orientativo"}:`, "",
    ...lineas.map((l) => `- ${l}`), "",
    ...(faltan.length ? [`Para cerrarlo nos falta: ${faltan.join(", ")}.`, ""] : []),
    "Si te encaja, contesta a este mensaje y te enviamos las condiciones para firmar. Presupuesto válido 30 días.",
  ].join("\n");

  // La fábrica solo acepta id de hasta 40 caracteres: «alta-» + 22 + «-AAAAMMDD» + «-NN» si se repite
  const id = `alta-${slug(nombre).slice(0, 22).replace(/-+$/, "") || "sin-nombre"}-${hoy.replace(/-/g, "")}`;
  return {
    id,
    plan,
    importes: { alta, mes, altaConIva: conIva(alta), mesConIva: conIva(mes), cerrado },
    faltan,
    avisos,
    listo: faltan.length === 0 && avisos.length === 0,
    presupuesto: { asunto: `Presupuesto Ideark · ${DESDE[plan]?.nombre || (plan === "medida" ? division || "Proyecto a medida" : plan)}${nombre ? ` · ${nombre}` : ""}`, texto, validoHasta: sumarDias(hoy, 30) },
    // Mismo formato que las fichas de scripts/fabrica/encargos.mjs, para generar la primera versión
    // contacto y legal son obligatorios para generarSitio; el titular y el NIF se piden al cliente
    ficha: !PLANES[plan] ? null : { id, nombre, sector, plan, demo: false, municipios: ciudad ? [ciudad] : [], servicios: [], contacto: { telefono: limpio(s.telefono, 30), email: limpio(s.email, 120), direccion: "" }, legal: { titular: "", nif: "", direccion: "" }, seo: { titulo: [nombre, sector && SECTORES[sector]?.actividad, ciudad].filter(Boolean).join(" · "), descripcion: "" } },
  };
}

function sumarDias(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
