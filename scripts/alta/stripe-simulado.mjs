// Cobro con tarjeta por Stripe (alta + cuota), SOLO SIMULADO. Decisión de Juanjo del 28/12/2026:
// IDEARK Web cobrará con tarjeta por Stripe el alta y la cuota. Nada de esto está activado.
//
// Este módulo no llama a Stripe, no lee claves y no envía nada. Modela lo que haría la integración:
//   1. Al aceptar: sesión de Checkout en modo «payment» por el anticipo (50 % del alta con IVA).
//   2. Con la web terminada: sesión en modo «subscription» con el pago final (50 %, cargo único) y la
//      cuota recurrente, que empieza ese día. Así la cuota arranca con la activación (interno/comercial/facturacion.md).
//   3. Los avisos de Stripe (webhooks) se verifican con la firma «Stripe-Signature» y se apuntan en el
//      mismo estado que usa seguimiento.mjs (r.cobro.pagos), para que agenda, publicar y Comercial
//      (comercial.mjs) funcionen igual que con transferencia.
//   4. Impago: Stripe avisa de que falló la cuota. Ideark avisa por escrito y da 15 días desde ese aviso
//      (interno/contratos/00-condiciones-generales.md, «Impago»). Sin aviso apuntado no se suspende nunca.
//   5. Baja: sin permanencia; la cuota se detiene al final del periodo pagado, la web se despublica ese
//      día y los contenidos se pueden exportar 30 días (misma fuente, «Baja»).
//
// Lo que se activa de verdad (cuenta, claves, precios en Stripe, factura) queda fuera y necesita
// autorización de Juanjo. PENDIENTE DE VERIFICAR: comisiones de Stripe para tarjetas, si se usa Stripe
// Tax o el IVA va incluido en el precio, qué factura emite la gestoría por cada cobro y la retención de IRPF.
import crypto from "node:crypto";
import { reparto, IVA } from "./cobros.mjs";

// Precios publicados sin IVA (plan-web.html y plan-pro.html, main 977b21e, 28/12/2026).
export const CUOTAS = {
  "IDEARK Start": { mes: 39, anio: 390 },
  "IDEARK Business": { mes: 69, anio: 690 },
};
export const PLAZO_IMPAGO = 15; // días desde el aviso por escrito
export const DIAS_EXPORTAR = 30;
export const TOLERANCIA_FIRMA = 300; // segundos, la misma que usan las librerías de Stripe

const conIva = (euros) => { const b = Math.round(euros * 100); return b + Math.round(b * IVA); };
const masDias = (f, n) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const deUnix = (s) => new Date(s * 1000).toISOString().slice(0, 10);
const aUnix = (f) => Math.floor(Date.parse(`${f}T00:00:00Z`) / 1000);
export const mesSiguiente = (f, periodo = "mes") => {
  const d = new Date(`${f}T00:00:00Z`);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  periodo === "anio" ? d.setUTCFullYear(d.getUTCFullYear() + 1) : d.setUTCMonth(d.getUTCMonth() + 1);
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return d.toISOString().slice(0, 10);
};

/** Cuota con IVA en céntimos. Plan desconocido → null (se presupuesta a mano). */
export function cuota(plan, periodo = "mes") {
  const c = CUOTAS[plan];
  if (!c || !["mes", "anio"].includes(periodo)) return null;
  return conIva(c[periodo]);
}

/**
 * Parámetros de la sesión de Checkout que se crearía (no se crea). Devuelve { sesion } o { problemas }.
 * tramo «anticipo»: al aceptar. tramo «final»: con la web terminada, lleva además la suscripción.
 */
export function sesionCheckout(alta, r, tramo, { periodo = "mes" } = {}) {
  const c = r?.cobro;
  const problemas = [];
  if (r?.estado !== "aceptado") problemas.push("la solicitud no está aceptada");
  if (!c?.acordado) problemas.push("falta el importe acordado del alta");
  if (c?.pagos?.[tramo]) problemas.push(`el ${tramo} ya consta pagado`);
  if (tramo === "final" && !c?.pagos?.anticipo) problemas.push("falta el anticipo");
  if (tramo === "final" && !r?.terminado) problemas.push("la web no está terminada: el pago final se pide antes de publicar, con la web lista");
  const mensual = tramo === "final" ? cuota(alta.plan, periodo) : null;
  if (tramo === "final" && mensual == null) problemas.push(`no hay cuota publicada para «${alta.plan}» (${periodo})`);
  if (!["anticipo", "final"].includes(tramo)) problemas.push(`tramo no válido: ${tramo}`);
  if (problemas.length) return { problemas };
  const metadata = { alta_id: alta.id, referencia: c.referencia, tramo, ...(tramo === "final" ? { periodo } : {}) };
  const unico = { price_data: { currency: "eur", unit_amount: c[tramo], product_data: { name: `${tramo === "anticipo" ? "Anticipo" : "Pago final"} del alta · ${alta.plan} · ${c.referencia}` } }, quantity: 1 };
  const sesion = tramo === "anticipo"
    ? { mode: "payment", line_items: [unico], metadata, payment_intent_data: { metadata } }
    : {
        mode: "subscription",
        line_items: [unico, { price_data: { currency: "eur", unit_amount: mensual, recurring: { interval: periodo === "anio" ? "year" : "month" }, product_data: { name: `Mantenimiento ${alta.plan}` } }, quantity: 1 }],
        metadata,
        subscription_data: { metadata },
      };
  return { sesion: { ...sesion, currency: "eur", locale: "es", client_reference_id: alta.id, success_url: "https://ideark.es/gracias", cancel_url: "https://ideark.es/plan-web", livemode: false }, total: c[tramo] + (mensual ?? 0) };
}

/** Firma como Stripe: v1 = HMAC-SHA256(secreto, `${t}.${cuerpo}`). Solo para las pruebas y la demo. */
export function firmar(cuerpo, secreto, t) {
  return `t=${t},v1=${crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

/** Comprueba la cabecera Stripe-Signature. Devuelve null si vale o el motivo del rechazo. */
export function verificarFirma(cuerpo, cabecera, secreto, ahora) {
  if (!secreto) return "no hay secreto de webhook configurado";
  const partes = String(cabecera ?? "").split(",").map((p) => p.split("="));
  const t = Number(partes.find(([k]) => k === "t")?.[1]);
  const firmas = partes.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !firmas.length) return "cabecera sin t o sin v1";
  if (Math.abs(ahora - t) > TOLERANCIA_FIRMA) return "firma caducada (posible reenvío)";
  const esperada = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest();
  const ok = firmas.some((f) => /^[0-9a-f]{64}$/.test(f) && crypto.timingSafeEqual(Buffer.from(f, "hex"), esperada));
  return ok ? null : "firma no válida";
}

/**
 * Aplica un evento de Stripe ya verificado al estado de seguimiento. Puro: devuelve
 * { estado, resultado, acciones } sin tocar el original. Las acciones son tareas para una persona
 * (avisar, despublicar, revisar); este módulo nunca las ejecuta.
 */
export function aplicarEvento(estado, evento, procesados = new Set()) {
  const nada = (resultado, acciones = []) => ({ estado, resultado, acciones });
  if (evento?.livemode) return nada("rechazado_modo_real", [{ tipo: "revisar", texto: "llegó un evento en modo real a un flujo simulado" }]);
  if (procesados.has(evento?.id)) return nada("ya_procesado");
  const o = evento?.data?.object ?? {};
  const meta = o.metadata ?? o.subscription_details?.metadata ?? o.parent?.subscription_details?.metadata ?? {};
  const subId = o.subscription ?? (String(o.id ?? "").startsWith("sub_") ? o.id : null);
  // Los avisos de cuota y de baja se casan por la suscripción apuntada; los metadatos son la reserva.
  const id = meta.alta_id ?? o.client_reference_id ?? (subId && Object.keys(estado).find((k) => estado[k]?.cobro?.suscripcion?.id === subId));
  const nuevo = structuredClone(estado);
  const r = nuevo[id];
  if (!r?.cobro) return nada("alta_desconocida", [{ tipo: "revisar", texto: `evento ${evento?.type} sin alta conocida (${id ?? "sin alta_id"})` }]);
  const c = r.cobro;
  const fecha = deUnix(evento.created);
  const hecho = (resultado, acciones = []) => { procesados.add(evento.id); return { estado: nuevo, resultado, acciones }; };

  switch (evento.type) {
    case "checkout.session.completed": {
      const tramo = meta.tramo;
      if (o.payment_status !== "paid") return nada("sin_pagar");
      if (!["anticipo", "final"].includes(tramo)) return nada("tramo_desconocido", [{ tipo: "revisar", texto: `${id}: sesión sin tramo` }]);
      if (meta.referencia !== c.referencia) return nada("referencia_distinta", [{ tipo: "revisar", texto: `${id}: la referencia ${meta.referencia} no es ${c.referencia}` }]);
      if (c.pagos[tramo]) return hecho("ya_pagado");
      const mensual = tramo === "final" ? (o.amount_total - c.final) : 0;
      const importeTramo = o.amount_total - mensual;
      if (tramo === "anticipo" && o.amount_total !== c.anticipo) return nada("importe_distinto", [{ tipo: "revisar", texto: `${id}: cobrados ${o.amount_total} céntimos, se esperaban ${c.anticipo}` }]);
      if (tramo === "final" && (!o.subscription || mensual <= 0)) return nada("sin_suscripcion", [{ tipo: "revisar", texto: `${id}: pago final sin la cuota` }]);
      c.pagos[tramo] = { fecha, importe: importeTramo, via: "stripe", sesion: o.id };
      c.movimientos.push(`stripe:${evento.id}`);
      if (tramo === "final") {
        const periodo = meta.periodo === "anio" ? "anio" : "mes";
        c.suscripcion = { id: o.subscription, estado: "activa", periodo, cuota: mensual, desde: fecha, hasta: mesSiguiente(fecha, periodo), cuotas: [{ fecha, importe: mensual }] };
        return hecho("final_y_cuota", [{ tipo: "publicar", texto: `${id}: pago final y primera cuota cobrados; ya se puede marcar publicado` }]);
      }
      return hecho("anticipo", [{ tipo: "empezar", texto: `${id}: anticipo cobrado; empezar la web y pasarla a Comercial (comercial.mjs)` }]);
    }
    case "invoice.paid": {
      const s = c.suscripcion;
      if (!s || o.subscription !== s.id) return nada("sin_suscripcion");
      if (o.billing_reason === "subscription_create") return hecho("primera_cuota_ya_apuntada");
      s.cuotas.push({ fecha, importe: o.amount_paid });
      s.hasta = mesSiguiente(s.hasta, s.periodo);
      const acciones = [];
      if (s.estado === "impago" || s.estado === "suspendida") acciones.push({ tipo: s.estado === "suspendida" ? "reactivar" : "cerrar_impago", texto: `${id}: cuota pagada tras el impago${s.estado === "suspendida" ? "; volver a publicar la web" : ""}` });
      s.estado = s.baja ? "baja_pedida" : "activa";
      delete s.impago;
      return hecho("cuota", acciones);
    }
    case "invoice.payment_failed": {
      const s = c.suscripcion;
      if (!s || o.subscription !== s.id) return nada("sin_suscripcion");
      if (!s.impago) s.impago = { fallo: fecha, intentos: 0, aviso: null, limite: null };
      s.impago.intentos++;
      if (s.estado === "activa" || s.estado === "baja_pedida") s.estado = "impago";
      return hecho("impago", s.impago.aviso ? [] : [{ tipo: "avisar", texto: `${id}: falló el cobro de la cuota (${(o.amount_due / 100).toFixed(2).replace(".", ",")} €). Avisar por escrito y apuntarlo; el plazo de ${PLAZO_IMPAGO} días cuenta desde ese aviso` }]);
    }
    case "customer.subscription.updated": {
      const s = c.suscripcion;
      if (!s || o.id !== s.id) return nada("sin_suscripcion");
      if (o.cancel_at_period_end && !s.baja) {
        s.baja = { pedida: fecha, efectiva: deUnix(o.current_period_end ?? o.items?.data?.[0]?.current_period_end) };
        if (s.estado === "activa") s.estado = "baja_pedida";
        return hecho("baja_pedida", [{ tipo: "confirmar_baja", texto: `${id}: baja recibida; la web sigue publicada hasta el ${s.baja.efectiva} y no se cobra más` }]);
      }
      if (!o.cancel_at_period_end && s.baja) { delete s.baja; if (s.estado === "baja_pedida") s.estado = "activa"; return hecho("baja_anulada"); }
      return hecho("sin_cambios");
    }
    case "customer.subscription.deleted": {
      const s = c.suscripcion;
      if (!s || o.id !== s.id) return nada("sin_suscripcion");
      const porImpago = s.estado === "suspendida" || s.estado === "impago";
      s.estado = "cancelada";
      s.fin = fecha;
      s.exportarHasta = masDias(fecha, DIAS_EXPORTAR);
      return hecho("cancelada", [{ tipo: "despublicar", texto: `${id}: suscripción cerrada${porImpago ? " por impago" : ""}; despublicar y dejar exportar contenidos hasta el ${s.exportarHasta}` }]);
    }
    default:
      return nada("ignorado");
  }
}

/** Apunta que se avisó por escrito del impago. El plazo de 15 días empieza aquí. */
export function apuntarAviso(estado, id, fecha) {
  const nuevo = structuredClone(estado);
  const s = nuevo[id]?.cobro?.suscripcion;
  if (!s?.impago) throw new Error(`«${id}» no tiene ningún impago abierto`);
  if (s.impago.aviso) throw new Error(`«${id}» ya tiene el aviso apuntado (${s.impago.aviso})`);
  s.impago.aviso = fecha;
  s.impago.limite = masDias(fecha, PLAZO_IMPAGO);
  return nuevo;
}

/** Qué hacer hoy con los impagos. Nunca propone suspender sin aviso o antes de que acabe el plazo. */
export function revisarImpagos(estado, hoy) {
  const out = [];
  for (const [id, r] of Object.entries(estado)) {
    const s = r?.cobro?.suscripcion;
    if (!s?.impago || s.estado === "cancelada") continue;
    if (!s.impago.aviso) out.push({ id, accion: "avisar", texto: `falló la cuota el ${s.impago.fallo}; falta avisar por escrito` });
    else if (hoy < s.impago.limite) out.push({ id, accion: "esperar", texto: `avisado el ${s.impago.aviso}; plazo hasta el ${s.impago.limite}` });
    else if (s.estado !== "suspendida") out.push({ id, accion: "suspender", texto: `plazo vencido el ${s.impago.limite}; se puede suspender publicación y mantenimiento` });
  }
  return out;
}

/** Marca la suspensión cuando una persona la decide tras revisarImpagos. */
export function suspender(estado, id, hoy) {
  const nuevo = structuredClone(estado);
  const s = nuevo[id]?.cobro?.suscripcion;
  const ok = revisarImpagos(estado, hoy).find((x) => x.id === id && x.accion === "suspender");
  if (!ok) throw new Error(`«${id}» no se puede suspender hoy: hace falta aviso por escrito y ${PLAZO_IMPAGO} días`);
  s.estado = "suspendida";
  s.suspendida = hoy;
  return nuevo;
}

/** Evento de prueba con la forma de Stripe (modo test). Ids y fechas inventados. */
export function eventoPrueba(n, type, fecha, object) {
  return { id: `evt_sim_${String(n).padStart(4, "0")}`, object: "event", type, created: aUnix(fecha), livemode: false, data: { object } };
}
export { aUnix, masDias };
