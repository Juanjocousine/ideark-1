import { abrirDemo, clasificarCambio, codigoCliente, datosDemo, firmarDemo, htmlDemo, secretoDemo } from "./demo-comun.mjs";

const cupos = new Map();

function json(status, body) {
  return {
    statusCode: status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow"
    },
    body: JSON.stringify(body)
  };
}

function cupo(ip) {
  const ahora = Date.now();
  const previas = (cupos.get(ip) || []).filter(function (t) { return ahora - t < 600000; });
  previas.push(ahora);
  cupos.set(ip, previas);
  return previas.length <= 8;
}

export async function handler(event) {
  const headers = Object.fromEntries(Object.entries(event.headers || {}).map(function (par) {
    return [par[0].toLowerCase(), par[1]];
  }));
  const ip = headers["x-nf-client-connection-ip"] || headers["client-ip"] || "local";
  const secreto = secretoDemo();
  if (!secreto) return json(503, { recibido: false, mensaje: "La demostración privada no está activada en este entorno." });

  if (event.httpMethod === "GET") {
    const token = (event.queryStringParameters && event.queryStringParameters.t) || "";
    const abierto = abrirDemo(token, secreto);
    if (!abierto.ok) {
      const texto = abierto.motivo === "caducado" ? "Este enlace ha caducado." : "Este enlace no es válido.";
      return {
        statusCode: abierto.motivo === "caducado" ? 410 : 401,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "referrer-policy": "no-referrer" },
        body: "<!DOCTYPE html><html lang=\"es\"><meta charset=\"utf-8\"><title>Demostración</title><p>" + texto + "</p><p><a href=\"/business\">Pedir otra demostración</a></p></html>"
      };
    }
    return {
      statusCode: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex, nofollow, noarchive",
        "referrer-policy": "no-referrer",
        "x-frame-options": "DENY"
      },
      body: htmlDemo(abierto.datos)
    };
  }

  if (event.httpMethod !== "POST") return json(405, { recibido: false });
  if (!cupo(ip)) return json(429, { recibido: false, mensaje: "Demasiadas peticiones. Prueba más tarde." });
  let entrada;
  try { entrada = JSON.parse(event.body || ""); } catch (e) { return json(400, { recibido: false, mensaje: "No se ha podido leer la solicitud." }); }
  const datos = datosDemo(entrada);
  if (!datos) return json(400, { recibido: false, mensaje: "Indica negocio, localidad, sector y al menos un servicio. Sin teléfono ni correo en esos campos." });
  const firmado = firmarDemo(datos, secreto);
  return json(201, {
    recibido: true,
    url: "/.netlify/functions/demo-privada?t=" + firmado.token,
    caduca: new Date(firmado.exp).toISOString()
  });
}

export { clasificarCambio, codigoCliente };
