import { clasificarCambio, codigoCliente } from "./demo-comun.mjs";

export async function handler(event) {
  const cabeceras = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex"
  };
  const salida = function (status, body) {
    return { statusCode: status, headers: cabeceras, body: JSON.stringify(body) };
  };
  if (event.httpMethod !== "POST") return salida(405, { recibido: false });
  let entrada;
  try { entrada = JSON.parse(event.body || ""); } catch (e) { return salida(400, { recibido: false, mensaje: "No se ha podido leer la solicitud." }); }
  if (!codigoCliente(entrada.codigo)) return salida(400, { recibido: false, mensaje: "El código tiene la forma IDEARK-0000." });
  const planes = new Set(["start", "business", "premium", "soluciones"]);
  if (!planes.has(entrada.plan)) return salida(400, { recibido: false, mensaje: "Elige el plan contratado." });
  const texto = typeof entrada.cambio === "string" ? entrada.cambio.trim() : "";
  const clase = clasificarCambio(texto, entrada.plan);
  const referencia = "CAM-" + Date.now().toString(36).toUpperCase();
  return salida(202, {
    recibido: true,
    referencia: referencia,
    dentro: clase.dentro,
    cupoMensual: clase.cupo,
    mensaje: clase.motivo + " Referencia " + referencia + ". El cupo real se confirma con el contrato: esta versión no escribe en Ideark Comercial."
  });
}
