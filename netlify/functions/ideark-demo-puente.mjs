import { createHmac } from "node:crypto";

const version = "ideark.demo/1.0.0";
const privacidadVersion = "privacidad-septiembre-2026";
const correoSintetico = "mirala.preview.business@example.invalid";
const rutas = new Set(["/business"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const cupos = new Map();

function salida(statusCode, body) {
  return {
    statusCode,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
    body: JSON.stringify(body)
  };
}

async function enviarPrueba(prueba, datos) {
  const cuerpo = cuerpoPrueba(datos);
  try {
    const respuesta = await fetch(prueba.destino, {
      method: "POST",
      headers: { "content-type": "application/json", origin: prueba.origen },
      body: cuerpo,
      signal: AbortSignal.timeout(8000)
    });
    if (respuesta.status !== 202) return salida(502, { recibido: false });
    const confirmacion = await respuesta.json().catch(function () { return null; });
    if (!confirmacion || confirmacion.recibido !== true) return salida(502, { recibido: false });
    return salida(202, { recibido: true });
  } catch (e) {
    return salida(502, { recibido: false });
  }
}

function cupo(ip) {
  const ahora = Date.now();
  const previas = (cupos.get(ip) || []).filter(function (t) { return ahora - t < 600000; });
  previas.push(ahora);
  cupos.set(ip, previas);
  return previas.length <= 8;
}

export function cuerpoPrueba(datos) {
  return JSON.stringify({
    accion: "demo",
    email: correoSintetico,
    negocio: datos.negocio,
    referencia: datos.referencia,
    ruta: datos.ruta
  });
}

function pruebaActiva() {
  if (process.env.IDEARK_DEMO_PRUEBA !== "true") return null;
  const destino = process.env.IDEARK_DEMO_PRUEBA_URL || "";
  const origen = process.env.IDEARK_DEMO_ORIGEN_PRUEBA || "";
  let host = "";
  try { host = new URL(destino).host; } catch (e) { host = ""; }
  if (host !== "ideark-comercial-stripe-test.netlify.app") return null;
  if (!destino.endsWith("/.netlify/functions/business")) return null;
  if (origen !== "https://ideark-comercial-stripe-test.netlify.app") return null;
  return { destino: destino, origen: origen };
}

export function cuerpoComercial(datos) {
  return JSON.stringify({
    version: version,
    referencia: datos.referencia,
    email: datos.email,
    negocio: datos.negocio,
    ruta: datos.ruta,
    privacidad_version: privacidadVersion,
    privacidad_aceptada: true
  });
}

export async function handler(event) {
  if (event.httpMethod !== "POST") return salida(405, { recibido: false });
  const headers = Object.fromEntries(Object.entries(event.headers || {}).map(function (par) {
    return [par[0].toLowerCase(), par[1]];
  }));
  if (!/^application\/json(?:\s*;|$)/i.test(headers["content-type"] || "")) return salida(415, { recibido: false });
  const origin = headers.origin || "";
  const host = headers.host || "";
  let originHost = "";
  try { originHost = new URL(origin).host; } catch (e) { originHost = ""; }
  if (!originHost || originHost !== host) return salida(403, { recibido: false });
  const ip = headers["x-nf-client-connection-ip"] || headers["client-ip"] || "local";
  if (!cupo(ip)) return salida(429, { recibido: false });

  let entrada;
  try { entrada = JSON.parse(event.body || ""); } catch (e) { return salida(400, { recibido: false }); }
  if (!entrada || typeof entrada !== "object" || entrada.bot_field) return salida(400, { recibido: false });
  const email = typeof entrada.email === "string" ? entrada.email.trim() : "";
  const negocio = typeof entrada.negocio === "string" ? entrada.negocio.trim() : "";
  const ruta = entrada.ruta;
  if (entrada.privacidad_aceptada !== true || !rutas.has(ruta) ||
      !uuid.test(entrada.referencia || "") ||
      !negocio || negocio.length > 120 || /[\x00-\x1f\x7f]/.test(negocio)) {
    return salida(400, { recibido: false });
  }
  const prueba = pruebaActiva();
  if (prueba) return await enviarPrueba(prueba, { negocio: negocio, referencia: entrada.referencia, ruta: ruta });
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,63}$/i.test(email) || /\.invalid$/i.test(email)) {
    return salida(400, { recibido: false });
  }

  const secreto = process.env.IDEARK_BUSINESS_REAL_INGRESS_SECRET;
  const destino = process.env.IDEARK_BUSINESS_REAL_URL;
  if (!secreto || secreto.length < 32 || !destino) return salida(503, { recibido: false });
  const cuerpo = cuerpoComercial({
    referencia: entrada.referencia,
    email: email,
    negocio: negocio,
    ruta: ruta
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const firma = createHmac("sha256", secreto).update(timestamp + ".").update(cuerpo).digest("hex");
  try {
    const respuesta = await fetch(destino, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-ideark-timestamp": timestamp,
        "x-ideark-signature": firma
      },
      body: cuerpo,
      signal: AbortSignal.timeout(8000)
    });
    if (respuesta.status !== 202) return salida(502, { recibido: false });
    const confirmacion = await respuesta.json().catch(function () { return null; });
    if (!confirmacion || confirmacion.recibido !== true) return salida(502, { recibido: false });
    return salida(202, { recibido: true });
  } catch (e) {
    return salida(502, { recibido: false });
  }
}
