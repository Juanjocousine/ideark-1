// Cobro de una web aceptada sin llevarlo a mano: cuánto pedir, con qué referencia y qué ha llegado.
//
// La web publica «El pago de una web es el 50 % al aceptar y el 50 % antes de publicar» (index.html,
// páginas de plan y de sector). Este módulo:
//   - Da a cada solicitud aceptada una referencia de pago (IDK-XXXXXX) y reparte el total con IVA en
//     dos pagos: anticipo (al aceptar) y final (cuando la web está lista, antes de publicarla).
//   - Prepara el texto con las instrucciones de pago, listo para copiar. El IBAN, el beneficiario y el
//     Bizum salen de variables de entorno (IDEARK_PAGO_IBAN, IDEARK_PAGO_TITULAR, IDEARK_PAGO_BIZUM):
//     son datos del titular y nunca se escriben en el repositorio.
//   - Concilia líneas copiadas del extracto del banco: busca la referencia y el importe, y apunta
//     el pago solo si cuadra exacto. Un cargo con la referencia (una devolución) nunca cuenta como cobro.
//
// Es puro: no lee ni escribe archivos ni envía nada. Lo usa seguimiento.mjs.
// PENDIENTE DE VERIFICAR con la gestoría: si a clientes empresa o profesionales hay que aplicar
// retención de IRPF y qué datos debe llevar la factura de cada pago. Hasta entonces el texto no la aplica.
import crypto from "node:crypto";

export const IVA = 0.21; // art. 90 de la Ley 37/1992, igual que presupuesto.mjs
// Sin 0/O ni 1/I/L: se dictan y se copian a mano sin confusiones (mismo criterio que ComeCerca)
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const REF_RE = new RegExp(`\\bIDK[-\\s]?([${ALFABETO}]{6})\\b`, "i");
export const TRAMOS = ["anticipo", "final"];

const euros = (c) => (c / 100).toLocaleString("es-ES", { useGrouping: "always", minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const fechaEs = (f) => f.split("-").reverse().join("/");

/** Referencia estable para una solicitud. Si choca con una ya usada, prueba la siguiente variante. */
export function referencia(id, usadas = new Set()) {
  for (let n = 0; ; n++) {
    const h = crypto.createHash("sha256").update(`${id}#${n}`).digest();
    let code = "";
    for (let i = 0; i < 6; i++) code += ALFABETO[h[i] % ALFABETO.length];
    const ref = `IDK-${code}`;
    if (!usadas.has(ref)) return ref;
  }
}

/** Importe acordado (alta sin IVA, en euros) → total con IVA y los dos pagos, en céntimos. */
export function reparto(acordado) {
  const base = Math.round(acordado * 100);
  const total = base + Math.round(base * IVA);
  const anticipo = Math.ceil(total / 2); // el céntimo impar va en el anticipo
  return { base, total, anticipo, final: total - anticipo };
}

/** Importe en euros escrito a mano (299, 1.490, 1490,50, 1490.50). Devuelve null si no es un importe válido. */
export function leerEuros(t) {
  const s = String(t ?? "").trim().replace(/\s*€$/, "");
  let n;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s) || /^\d+(,\d{1,2})?$/.test(s)) n = Number(s.replace(/\./g, "").replace(",", "."));
  else if (/^\d+\.\d{1,2}$/.test(s)) n = Number(s);
  else return null;
  return n > 0 && n < 1e6 ? n : null;
}

/**
 * Prepara el cobro al aceptar. Precio cerrado (Start y Business): el del presupuesto. Precio «desde» o bajo
 * presupuesto: hace falta el importe acordado por escrito; sin él, el cobro queda a la espera.
 */
export function nuevoCobro(alta, importe, usadas) {
  const acordado = importe ?? (alta.importes?.cerrado && alta.importes.alta > 0 ? alta.importes.alta : null);
  return { referencia: referencia(alta.id, usadas), ...(acordado ? { acordado, ...reparto(acordado) } : { acordado: null }), pagos: {}, movimientos: [] };
}

export function fijarImporte(cobro, importe) {
  if (TRAMOS.some((t) => cobro.pagos[t])) throw new Error("ya hay pagos apuntados: el importe no se cambia aquí, se recalcula por escrito con el cliente");
  return { ...cobro, acordado: importe, ...reparto(importe) };
}

/** Qué pago toca pedir ahora: el anticipo; el final solo cuando la web está terminada. */
export function tramoPendiente(r) {
  const c = r.cobro;
  if (!c || !c.acordado) return null;
  if (!c.pagos.anticipo) return "anticipo";
  if (r.terminado && !c.pagos.final) return "final";
  return null;
}

/** Datos de pago desde el entorno. El IBAN se comprueba (dígitos de control) para no dar uno mal copiado. */
export function datosPago(env = process.env) {
  const iban = String(env.IDEARK_PAGO_IBAN || "").replace(/\s+/g, "").toUpperCase();
  const titular = String(env.IDEARK_PAGO_TITULAR || "").trim();
  const bizum = String(env.IDEARK_PAGO_BIZUM || "").replace(/\s+/g, "");
  const problemas = [];
  if (iban && !ibanValido(iban)) problemas.push("IDEARK_PAGO_IBAN no es un IBAN válido (revisa los dígitos)");
  if (iban && !titular) problemas.push("falta IDEARK_PAGO_TITULAR (beneficiario de la transferencia)");
  if (bizum && !/^\+?\d{9,12}$/.test(bizum)) problemas.push("IDEARK_PAGO_BIZUM no es un número de teléfono");
  const metodos = [];
  if (iban && titular && ibanValido(iban)) metodos.push(`Transferencia a ${titular} · IBAN ${iban.replace(/(.{4})/g, "$1 ").trim()}`);
  if (bizum && /^\+?\d{9,12}$/.test(bizum)) metodos.push(`Bizum al ${bizum}`);
  if (!metodos.length && !problemas.length) problemas.push("no hay datos de pago: define IDEARK_PAGO_IBAN e IDEARK_PAGO_TITULAR (o IDEARK_PAGO_BIZUM) en el entorno");
  return { metodos, problemas };
}

export function ibanValido(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  if (iban.startsWith("ES") && iban.length !== 24) return false;
  const reordenado = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let resto = 0;
  for (const d of reordenado) resto = (resto * 10 + Number(d)) % 97;
  return resto === 1;
}

/** Texto de la petición de pago, listo para copiar. Devuelve { texto } o { problemas } si no se puede pedir aún. */
export function textoPago(alta, r, tramo, pago = datosPago()) {
  const c = r.cobro;
  if (!c?.acordado) return { problemas: ["falta el importe acordado: marcar ID importe --importe N (sin IVA)"] };
  if (pago.problemas.length || !pago.metodos.length) return { problemas: pago.problemas };
  const importe = c[tramo];
  const nombre = alta.ficha?.nombre || alta.presupuesto?.asunto?.split(" · ")[2] || "";
  const plan = alta.presupuesto?.asunto?.split(" · ")[1] || alta.plan;
  const asunto = `${tramo === "anticipo" ? "Anticipo" : "Pago final"} · ${plan}${nombre ? ` · ${nombre}` : ""} · ${c.referencia}`;
  const cuerpo = [
    nombre ? `Hola, ${nombre}:` : "Hola:", "",
    tramo === "anticipo"
      ? "Gracias por confiar en Ideark. Para empezar tu web, este es el primer pago (50 % al aceptar):"
      : "Tu web está lista para publicar. Este es el segundo y último pago del alta (50 % antes de publicar):",
    "",
    `- Importe: ${euros(importe)} (IVA incluido)`,
    `- Total del alta: ${euros(c.base)} + IVA = ${euros(c.total)}, en dos pagos de ${euros(c.anticipo)} y ${euros(c.final)}`,
    `- Concepto: ${c.referencia} (ponlo tal cual, así lo identificamos sin preguntarte)`,
    ...pago.metodos.map((m) => `- ${m}`),
    "",
    tramo === "anticipo"
      ? "En cuanto llegue empezamos y te enviamos la factura. La cuota mensual empieza cuando la web se publique."
      : "En cuanto llegue la publicamos y te enviamos la factura.",
  ];
  return { asunto, texto: `${asunto}\n\n${cuerpo.join("\n")}`, importe };
}

/**
 * Lee un importe como en un extracto español («1.234,56», «-29,04 €») o con punto decimal (el último de la línea).
 * Conserva el signo: negativo es un cargo, no un cobro.
 */
export function importeLinea(t) {
  const m = [...String(t).matchAll(/(?<![\d,.])[+-]?\d{1,3}(?:\.\d{3})*,\d{2}(?!\d)|(?<![\d.])[+-]?\d+\.\d{2}(?![\d.,])/g)];
  if (!m.length) return null;
  const raw = m[m.length - 1][0];
  return Math.round(Number(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw) * 100);
}

/** Fecha de la línea (DD/MM/AAAA, DD-MM-AAAA o AAAA-MM-DD), o null. */
export function fechaLinea(t) {
  let m = String(t).match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = String(t).match(/\b(\d{2})[/-](\d{2})[/-](\d{4})\b/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

const huella = (linea) => crypto.createHash("sha256").update(linea.replace(/\s+/g, " ").trim()).digest("hex").slice(0, 16);

/**
 * Casa líneas del extracto con los cobros pendientes. Puro: no cambia el estado.
 * Estados: cuadra · cargo · importe_menor · importe_mayor · sin_importe · adelantado (pago final con la
 * web sin terminar) · ya_pagado · ya_aplicada · duplicada · sin_importe_acordado · referencia_desconocida · sin_referencia.
 */
export function conciliar(texto, altas, estado) {
  const porRef = new Map();
  for (const alta of altas) {
    const r = estado[alta.id];
    if (r?.cobro?.referencia) porRef.set(r.cobro.referencia, { alta, r });
  }
  const resueltos = new Set();
  return String(texto ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 2000).map((linea) => {
    const m = linea.match(REF_RE);
    if (!m) return { linea, estado: "sin_referencia" };
    const ref = `IDK-${m[1].toUpperCase()}`;
    const hit = porRef.get(ref);
    if (!hit) return { linea, ref, estado: "referencia_desconocida" };
    const { alta, r } = hit;
    const c = r.cobro;
    const recibido = importeLinea(linea.replace(m[0], " "));
    const base = { linea, ref, id: alta.id, recibido, huella: huella(linea), fecha: fechaLinea(linea) };
    if (c.movimientos.includes(base.huella)) return { ...base, estado: "ya_aplicada" };
    if (recibido != null && recibido <= 0) return { ...base, estado: "cargo" };
    if (!c.acordado) return { ...base, estado: "sin_importe_acordado" };
    const tramo = !c.pagos.anticipo ? "anticipo" : !c.pagos.final ? "final" : null;
    if (!tramo) return { ...base, estado: "ya_pagado" };
    const esperado = c[tramo];
    let e = "cuadra";
    if (recibido == null) e = "sin_importe";
    else if (recibido !== esperado) e = recibido < esperado ? "importe_menor" : "importe_mayor";
    else if (tramo === "final" && !r.terminado) e = "adelantado";
    const clave = `${alta.id}:${tramo}`;
    if (e === "cuadra") { if (resueltos.has(clave)) e = "duplicada"; else resueltos.add(clave); }
    return { ...base, tramo, esperado, estado: e };
  });
}

/** Apunta en el estado los pagos que cuadran. Devuelve el estado nuevo (no toca el original). */
export function aplicar(lineas, estado, hoy) {
  const nuevo = structuredClone(estado);
  for (const l of lineas) {
    if (l.estado !== "cuadra") continue;
    const c = nuevo[l.id].cobro;
    c.pagos[l.tramo] = { fecha: l.fecha || hoy, importe: l.recibido };
    c.movimientos.push(l.huella);
  }
  return nuevo;
}

export const MOTIVO = {
  cuadra: "cuadra",
  cargo: "es un cargo, no un cobro: no se apunta",
  importe_menor: "llega menos de lo pedido: revisar con el cliente",
  importe_mayor: "llega más de lo pedido: revisar (¿ha pagado todo de una vez?)",
  sin_importe: "no se ve el importe en la línea",
  adelantado: "pago final con la web sin terminar: revisar antes de apuntarlo",
  ya_pagado: "los dos pagos ya constan",
  ya_aplicada: "esta línea ya se apuntó",
  duplicada: "repetida en este extracto",
  sin_importe_acordado: "falta el importe acordado de esa solicitud",
  referencia_desconocida: "referencia que no es de ninguna solicitud",
};

export function informeConciliacion(lineas, aplicado) {
  const l = [];
  const con = lineas.filter((x) => x.estado !== "sin_referencia");
  for (const x of con) l.push(`${x.estado === "cuadra" ? (aplicado ? "APUNTADO " : "CUADRA   ") : "REVISAR  "} ${x.ref}${x.id ? ` · ${x.id}` : ""}${x.tramo ? ` · ${x.tramo}` : ""}${x.recibido != null ? ` · ${euros(x.recibido)}` : ""}${x.esperado != null && x.recibido !== x.esperado ? ` (se esperaba ${euros(x.esperado)})` : ""}${x.estado !== "cuadra" ? ` · ${MOTIVO[x.estado]}` : ""}`);
  const cuadran = con.filter((x) => x.estado === "cuadra").length;
  l.push(`${lineas.length} líneas leídas, ${con.length} con referencia IDK, ${cuadran} ${aplicado ? "apuntadas" : "cuadran"}.${!aplicado && cuadran ? " Para apuntarlas: repite con --aplicar." : ""}`);
  return l.join("\n");
}

export { euros, fechaEs };
