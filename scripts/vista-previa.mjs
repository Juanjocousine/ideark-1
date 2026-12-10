import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { abrirDemo, datosDemo, firmarDemo, htmlDemo, secretoDemo } from "../netlify/functions/demo-comun.mjs";
import { almacenVacio, consultar, registrar } from "../netlify/functions/mantenimiento-nucleo.mjs";
import { handler as pagoPrueba } from "../netlify/functions/pago-prueba.mjs";

process.env.IDEARK_DEMO_DEV = "local";
const raiz = process.cwd();
const puerto = Number(process.env.PORT || 5193);
const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml" };

function enviar(res, status, body, tipo) {
  res.writeHead(status, {
    "content-type": tipo || "text/plain; charset=utf-8",
    "cache-control": "no-store",
    "x-robots-tag": "noindex"
  });
  res.end(body);
}

async function cuerpo(req) {
  const trozos = [];
  for await (const trozo of req) trozos.push(trozo);
  return Buffer.concat(trozos).toString("utf8");
}

const rutaAlmacen = join(raiz, "data", "mantenimiento-pruebas.json");
const rutaRevocadas = join(raiz, "data", "demos-revocadas.json");

async function leerAlmacen() {
  try { return JSON.parse(await readFile(rutaAlmacen, "utf8")); }
  catch (e) { return almacenVacio(); }
}

async function guardarAlmacen(almacen) {
  await mkdir(dirname(rutaAlmacen), { recursive: true });
  await writeFile(rutaAlmacen, JSON.stringify(almacen));
}

async function revocadas() {
  try {
    const lista = JSON.parse(await readFile(rutaRevocadas, "utf8"));
    return new Set(Array.isArray(lista) ? lista : []);
  } catch (e) {
    return new Set();
  }
}

const server = createServer(async function (req, res) {
  const url = new URL(req.url, "http://127.0.0.1");
  try {
    if (url.pathname === "/.netlify/functions/demo-privada" && req.method === "POST") {
      const datos = datosDemo(JSON.parse(await cuerpo(req)));
      if (!datos) return enviar(res, 400, JSON.stringify({ recibido: false, mensaje: "Indica negocio, localidad, sector y al menos un servicio. Sin teléfono ni correo en esos campos." }), "application/json");
      const firmado = firmarDemo(datos, secretoDemo());
      return enviar(res, 201, JSON.stringify({ recibido: true, url: "/.netlify/functions/demo-privada?t=" + firmado.token, caduca: new Date(firmado.exp).toISOString() }), "application/json");
    }
    if (url.pathname === "/.netlify/functions/demo-privada" && req.method === "GET") {
      const abierto = abrirDemo(url.searchParams.get("t") || "", secretoDemo(), Date.now(), await revocadas());
      if (!abierto.ok) return enviar(res, abierto.motivo === "caducado" ? 410 : 401, abierto.motivo === "caducado" ? "Este enlace ha caducado." : "Este enlace no es válido.");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow" });
      return res.end(htmlDemo(abierto.datos));
    }
    if (url.pathname === "/.netlify/functions/mantenimiento" && req.method === "GET") {
      const vista = consultar(await leerAlmacen(), url.searchParams.get("codigo") || "");
      return enviar(res, vista.status, JSON.stringify(Object.assign({ persistencia: "archivo-local" }, vista)), "application/json");
    }
    if (url.pathname === "/.netlify/functions/mantenimiento" && req.method === "POST") {
      const almacen = await leerAlmacen();
      const resultado = registrar(almacen, JSON.parse(await cuerpo(req)));
      if (resultado.ok) await guardarAlmacen(almacen);
      return enviar(res, resultado.status, JSON.stringify(Object.assign({ persistencia: "archivo-local" }, resultado)), "application/json");
    }
    if (url.pathname === "/.netlify/functions/pago-prueba") {
      const resultado = await pagoPrueba({ httpMethod: req.method, body: req.method === "POST" ? await cuerpo(req) : "" });
      return enviar(res, resultado.statusCode, resultado.body, "application/json");
    }
    if (req.method === "POST" && url.pathname === "/") return enviar(res, 200, "recibido");

    let ruta = decodeURIComponent(url.pathname);
    if (ruta.includes("..")) return enviar(res, 400, "ruta");
    if (ruta === "/") ruta = "/index.html";
    const absoluta = normalize(join(raiz, ruta));
    if (!absoluta.startsWith(normalize(raiz))) return enviar(res, 400, "ruta");
    let archivo = absoluta;
    try {
      const info = await stat(archivo);
      if (info.isDirectory()) {
        const indice = join(archivo, "index.html");
        try { await stat(indice); archivo = indice; }
        catch (e) { archivo = absoluta + ".html"; }
      }
    } catch (e) {
      archivo = absoluta.endsWith(".html") ? absoluta : absoluta + ".html";
    }
    const datos = await readFile(archivo);
    return enviar(res, 200, datos, tipos[extname(archivo)] || "application/octet-stream");
  } catch (e) {
    return enviar(res, 404, "No encontrado");
  }
});

server.listen(puerto, "127.0.0.1", function () {
  console.log("Vista previa en http://127.0.0.1:" + puerto + "/");
});
