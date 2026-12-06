import { createHmac } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { createServer as crearHttp } from "node:http";
import { handler, cuerpoComercial, cuerpoPrueba } from "../netlify/functions/ideark-demo-puente.mjs";

const secreto = "secreto-local-de-pruebas-no-utilizar";
const origenWeb = "https://preview.example.invalid";
const referencia = "07f04101-b201-4ed1-8d81-5f67367db712";
const email = "taller.faro.prueba@example.com";
const negocio = "Taller Faro";

const interesados = new Map();
const solicitudes = new Map();

function solicitar(datos) {
  const correo = datos.p_email.toLowerCase().trim();
  let id = "";
  for (const [clave, ficha] of interesados) {
    if (ficha.email === correo) id = clave;
  }
  if (!id) {
    id = "interesado-1";
    if (interesados.size) id = "interesado-" + (interesados.size + 1);
    interesados.set(id, { email: correo, negocio: datos.p_negocio });
  }
  const clave = datos.p_origen + "|" + datos.p_referencia;
  const previa = solicitudes.get(clave);
  if (!previa) solicitudes.set(clave, { interesado: id, ruta: datos.p_ruta, origen: datos.p_origen });
  else if (previa.interesado !== id) throw new Error("Referencia ya registrada");
  return id;
}

const dir = mkdtempSync(join(tmpdir(), "ideark-demo-"));
const archivo = join(dir, "business-solicitud-real.mjs");
writeFileSync(archivo, execFileSync("git", [
  "-C", "C:\\Users\\juanj\\proyectos\\Ideark_Comercial",
  "show", "origin/operacion-ideark-50:netlify/functions/business-solicitud-real.mjs"
], { encoding: "utf8" }));
const comercial = await import(pathToFileURL(archivo).href);

const fetchReal = globalThis.fetch;
globalThis.fetch = async function (url, opciones) {
  const destino = String(url);
  if (destino.includes("/rest/v1/rpc/business_solicitar_real")) {
    const datos = JSON.parse(opciones.body);
    return new Response(JSON.stringify(solicitar(datos)), { status: 200, headers: { "content-type": "application/json" } });
  }
  return fetchReal(url, opciones);
};

process.env.IDEARK_BUSINESS_REAL_INTAKE_ENABLED = "true";
process.env.IDEARK_BUSINESS_REAL_INGRESS_SECRET = secreto;
process.env.IDEARK_BUSINESS_REAL_PRIVACY_VERSION = "privacidad-septiembre-2026";
process.env.IDEARK_BUSINESS_REAL_SUPABASE_KEY = "fixture";
process.env.IDEARK_BUSINESS_REAL_SUPABASE_URL = "https://real.example.invalid";
process.env.IDEARK_BUSINESS_REAL_WEB_ORIGIN = origenWeb;
delete process.env.IDEARK_BUSINESS_TEST_ENABLED;

const servidor = crearHttp(async function (req, res) {
  const trozos = [];
  for await (const trozo of req) trozos.push(trozo);
  const result = await comercial.handler({
    httpMethod: req.method,
    headers: req.headers,
    body: Buffer.concat(trozos).toString("utf8")
  });
  res.writeHead(result.statusCode, result.headers);
  res.end(result.body);
});
await new Promise(function (resolver) { servidor.listen(0, "127.0.0.1", resolver); });
const puerto = servidor.address().port;
const url = "http://127.0.0.1:" + puerto + "/business-solicitud-real";
process.env.IDEARK_BUSINESS_REAL_URL = url;

function peticion(datos, host) {
  return handler({
    httpMethod: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://" + host,
      host: host,
      "x-nf-client-connection-ip": "203.0.113.10"
    },
    body: JSON.stringify(datos)
  });
}

const base = {
  negocio: negocio,
  email: email,
  ruta: "/business",
  referencia: referencia,
  privacidad_aceptada: true,
  bot_field: "",
  telefono: "600000000",
  plan: "Ideark Business",
  mensaje: "no debe reenviarse"
};
const host = "127.0.0.1:" + puerto;
const primera = await peticion(base, host);
const segunda = await peticion(base, host);
const firmado = JSON.parse(cuerpoComercial({
  referencia: referencia, email: email, negocio: negocio, ruta: "/business"
}));
const guardada = solicitudes.get(origenWeb + "|" + referencia);

if (primera.statusCode !== 202 || JSON.parse(primera.body).recibido !== true) throw new Error("La primera no fue 202");
if (segunda.statusCode !== 202) throw new Error("El reintento no fue 202");
if (!guardada || guardada.ruta !== "/business" || guardada.origen !== origenWeb) throw new Error("No se conservó la página de origen");
if (interesados.size !== 1 || solicitudes.size !== 1) throw new Error("El reintento duplicó al interesado");
if (Object.hasOwn(firmado, "telefono") || Object.hasOwn(firmado, "mensaje") || Object.hasOwn(firmado, "plan")) {
  throw new Error("Se reenvió un campo fuera del contrato");
}
const ajena = await peticion(Object.assign({}, base, { ruta: "/contacto" }), host);
if (ajena.statusCode === 202) throw new Error("Aceptó una ruta que no es la página");
const otroCuerpo = cuerpoComercial({
  referencia: referencia, email: email, negocio: negocio, ruta: "/otra-pagina"
});
const instante = String(Math.floor(Date.now() / 1000));
const otraFirma = createHmac("sha256", secreto).update(instante + ".").update(otroCuerpo).digest("hex");
const otra = await fetchReal(url, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-ideark-timestamp": instante,
    "x-ideark-signature": otraFirma
  },
  body: otroCuerpo
});
if (otra.status !== 202) throw new Error("Comercial rechazó el reintento firmado");
if (solicitudes.get(origenWeb + "|" + referencia).ruta !== "/business") throw new Error("El reintento cambió la página de origen");
const sinConfirmacion = await fetchReal(url, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
if (sinConfirmacion.status === 202) throw new Error("Un envío inválido pareció confirmado");

const sintetico = JSON.parse(cuerpoPrueba({
  negocio: negocio, referencia: referencia, ruta: "/business", email: "real@ideark.es"
}));
if (!sintetico.email.endsWith(".invalid") || sintetico.email.includes("ideark.es") || sintetico.ruta !== "/business") {
  throw new Error("La solicitud de prueba no es sintética");
}
console.log(JSON.stringify({
  primera: primera.statusCode,
  reintento: segunda.statusCode,
  interesados: interesados.size,
  solicitudes: solicitudes.size,
  ruta: guardada.ruta,
  origen: guardada.origen,
  telefonoReenviado: false,
  exitoSoloCon202: true
}));
servidor.close();
