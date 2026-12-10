export async function handler(event) {
  const cabeceras = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
  if (event.httpMethod !== "GET" && event.httpMethod !== "POST") {
    return { statusCode: 405, headers: cabeceras, body: JSON.stringify({ listo: false }) };
  }
  const clave = process.env.STRIPE_SECRET_KEY || "";
  if (clave && !clave.startsWith("sk_test_")) {
    return {
      statusCode: 403,
      headers: cabeceras,
      body: JSON.stringify({ listo: false, mensaje: "Esta función rechaza claves que no sean de prueba." })
    };
  }
  return {
    statusCode: clave ? 200 : 501,
    headers: cabeceras,
    body: JSON.stringify({
      listo: Boolean(clave),
      cobroReal: false,
      viaTemporal: "transferencia",
      mensaje: clave
        ? "Hay una clave de prueba. Esta versión no crea cobros."
        : "Stripe no está configurado. El alta puede prepararse por transferencia cuando Dirección entregue el IBAN por escrito.",
      eventosPendientes: [
        "checkout.session.completed",
        "invoice.paid",
        "invoice.payment_failed",
        "customer.subscription.updated",
        "customer.subscription.deleted"
      ],
      dependencias: [
        "Aprobación comercial de Start, Business, Premium y Soluciones",
        "Texto legal de dominio, baja, impago y cesión",
        "Cuenta Stripe en modo prueba, con productos mensual y anual",
        "Webhook firmado solo con secreto de prueba",
        "IBAN para la vía temporal, fuera de la web",
        "Serie de facturas con la gestoría",
        "No usar la base de Ideark Comercial hasta nueva orden"
      ]
    })
  };
}
