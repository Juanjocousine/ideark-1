const libro = new Map();
const tipos = new Set([
  "checkout.session.completed",
  "invoice.paid",
  "invoice.payment_failed",
  "customer.subscription.updated",
  "customer.subscription.deleted"
]);

function salida(status, body) {
  return {
    statusCode: status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
    body: JSON.stringify(body)
  };
}

function simular(entrada) {
  if (!entrada || entrada.simular !== true) return null;
  if (!tipos.has(entrada.tipo)) {
    return salida(400, { simulado: true, cobroReal: false, mensaje: "Evento de prueba no reconocido." });
  }
  const id = String(entrada.id || "");
  if (!id || id.length > 80) return salida(400, { simulado: true, cobroReal: false, mensaje: "Cada evento simulado necesita un id." });
  if (libro.has(id)) return salida(200, Object.assign({ duplicado: true }, libro.get(id)));
  const apunte = {
    simulado: true,
    cobroReal: false,
    id: id,
    tipo: entrada.tipo,
    plan: String(entrada.plan || ""),
    periodo: String(entrada.periodo || ""),
    importe: Number.isFinite(Number(entrada.importe)) ? Number(entrada.importe) : 0,
    en: new Date().toISOString()
  };
  libro.set(id, apunte);
  return salida(200, Object.assign({ duplicado: false }, apunte));
}

export async function handler(event) {
  const clave = process.env.STRIPE_SECRET_KEY || "";
  if (clave && !clave.startsWith("sk_test_")) {
    return salida(403, { listo: false, cobroReal: false, mensaje: "Esta función rechaza claves que no sean de prueba." });
  }
  if (event.httpMethod === "POST") {
    let entrada = null;
    try { entrada = JSON.parse(event.body || ""); } catch (e) { entrada = null; }
    const simulacion = simular(entrada);
    if (simulacion) return simulacion;
  }
  if (event.httpMethod !== "GET" && event.httpMethod !== "POST") return salida(405, { listo: false, cobroReal: false });
  return salida(clave ? 200 : 501, {
    listo: Boolean(clave),
    cobroReal: false,
    simulado: true,
    simulaciones: libro.size,
    viaTemporal: "transferencia",
    mensaje: clave
      ? "Hay una clave de prueba. Esta versión no crea cobros ni llama a Stripe."
      : "No hay clave de Stripe. Los eventos se pueden simular y el alta sigue en transferencia.",
    eventos: Array.from(tipos)
  });
}

export { libro };
