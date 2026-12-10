import { consultar, registrar, almacenVacio } from "./mantenimiento-nucleo.mjs";

const memoria = almacenVacio();

function salida(status, body) {
  return {
    statusCode: status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex"
    },
    body: JSON.stringify(Object.assign({ persistencia: "memoria" }, body))
  };
}

export async function handler(event) {
  if (event.httpMethod !== "POST") return salida(405, { recibido: false, mensaje: "La consulta del cupo queda en la prueba local." });
  let entrada;
  try { entrada = JSON.parse(event.body || ""); }
  catch (e) { return salida(400, { recibido: false, mensaje: "No se ha podido leer la solicitud." }); }
  const resultado = registrar(memoria, entrada);
  return salida(resultado.status, resultado);
}

export { memoria };
