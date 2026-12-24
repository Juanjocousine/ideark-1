// Alta de cliente sin trabajo manual: de una solicitud del formulario de ideark.es salen
// el presupuesto por escrito y el borrador de ficha para la fábrica.
// No envía nada ni cobra nada: deja el texto listo para que Juanjo lo revise y lo mande.
// Precios: los de PLANES (scripts/fabrica/comun.mjs), que coinciden con las páginas de plan.
import { PLANES } from "../fabrica/comun.mjs";
import { SECTORES } from "../fabrica/sectores.mjs";

// IVA general del 21 % (art. 90 de la Ley 37/1992). Los precios publicados son sin IVA.
export const IVA = 0.21;
// Publicado en plan-premium.html: «La automatización sencilla parte de 299 €»
export const AUTOMATIZACION_DESDE = 299;

// Valor del desplegable «plan» del formulario → plan de la oferta
const PLAN_FORM = {
  "Web básica": "IDEARK Start",
  "Web a medida": "IDEARK Business",
  "Chatbot y automatizaciones": "automatizacion",
};

const dinero = (n) => n.toLocaleString("es-ES", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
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
export function prepararAlta(s, op = {}) {
  const hoy = op.hoy || new Date().toISOString().slice(0, 10);
  const nombre = limpio(s.nombre, 80);
  const ciudad = limpio(s.ciudad, 60);
  const elegido = PLAN_FORM[limpio(s.plan)] || "";
  const sector = SECTORES[limpio(s.sector)] ? limpio(s.sector) : sectorProbable([s.mensaje, s.negocio, s.origen].join(" "));
  const faltan = [];
  if (!nombre) faltan.push("nombre del negocio");
  if (!limpio(s.telefono) && !limpio(s.email)) faltan.push("un teléfono o un correo");
  if (!ciudad) faltan.push("municipio donde trabaja");
  if (!sector) faltan.push("a qué se dedica");
  const avisos = [];
  if (limpio(s.privacidad).toLowerCase() !== "on" && limpio(s.privacidad).toLowerCase() !== "si" && s.privacidad !== true) avisos.push("No consta la aceptación de privacidad: no contestar hasta confirmarla");

  // Sin plan elegido se propone Start: es el que menos trabajo exige y el más barato
  const plan = elegido === "automatizacion" ? "automatizacion" : elegido || "IDEARK Start";
  const lineas = [];
  let alta = 0, mes = 0, cerrado = true;
  if (plan === "automatizacion") {
    alta = AUTOMATIZACION_DESDE; cerrado = false;
    lineas.push(`Automatización sencilla: desde ${dinero(alta)} + IVA. El importe exacto depende de qué se automatiza.`);
    faltan.push("qué quiere automatizar");
  } else {
    const p = PLANES[plan];
    alta = p.alta; mes = p.mes; cerrado = plan === "IDEARK Start";
    lineas.push(`${plan}: ${cerrado ? "" : "desde "}${dinero(alta)} de alta + ${dinero(mes)} al mes (o ${dinero(p.ano)} al año), sin IVA.`);
    lineas.push(`Con IVA: ${dinero(conIva(alta))} de alta y ${dinero(conIva(mes))} al mes.`);
    lineas.push(`Incluye hasta ${p.paginas} páginas, ${p.rondas} rondas de revisión y ${p.cambios === 1 ? "un cambio menor" : `${p.cambios} cambios menores`} al mes de 15 minutos, no acumulables.`);
    if (plan === "IDEARK Business") { lineas.push("El precio cerrado depende de las zonas y oficios: se confirma por escrito antes de empezar."); faltan.push("municipios y oficios que quiere posicionar"); }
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

  const id = `alta-${slug(nombre) || "sin-nombre"}-${hoy.replace(/-/g, "")}`;
  return {
    id,
    plan,
    importes: { alta, mes, altaConIva: conIva(alta), mesConIva: conIva(mes), cerrado },
    faltan,
    avisos,
    listo: faltan.length === 0 && avisos.length === 0,
    presupuesto: { asunto: `Presupuesto Ideark · ${plan === "automatizacion" ? "Automatización" : plan}${nombre ? ` · ${nombre}` : ""}`, texto, validoHasta: sumarDias(hoy, 30) },
    // Mismo formato que las fichas de scripts/fabrica/encargos.mjs, para generar la primera versión
    ficha: plan === "automatizacion" ? null : { id, nombre, sector, plan, demo: false, municipios: ciudad ? [ciudad] : [], servicios: [], seo: { titulo: [nombre, sector && SECTORES[sector]?.actividad, ciudad].filter(Boolean).join(" · "), descripcion: "" } },
  };
}

function sumarDias(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
