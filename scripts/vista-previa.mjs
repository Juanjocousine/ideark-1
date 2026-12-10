import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { abrirDemo, datosDemo, firmarDemo, htmlDemo, secretoDemo, clasificarCambio, codigoCliente } from "../netlify/functions/demo-comun.mjs";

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
      const abierto = abrirDemo(url.searchParams.get("t") || "", secretoDemo());
      if (!abierto.ok) return enviar(res, abierto.motivo === "caducado" ? 410 : 401, abierto.motivo === "caducado" ? "Este enlace ha caducado." : "Este enlace no es válido.");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow" });
      return res.end(htmlDemo(abierto.datos));
    }
    if (url.pathname === "/.netlify/functions/mantenimiento" && req.method === "POST") {
      const entrada = JSON.parse(await cuerpo(req));
      if (!codigoCliente(entrada.codigo)) return enviar(res, 400, JSON.stringify({ mensaje: "El código tiene la forma IDEARK-0000." }), "application/json");
      const clase = clasificarCambio(entrada.cambio, entrada.plan);
      return enviar(res, 202, JSON.stringify({ recibido: true, dentro: clase.dentro, cupoMensual: clase.cupo, mensaje: clase.motivo + " Prueba local, sin guardar datos." }), "application/json");
    }
    if (url.pathname === "/.netlify/functions/pago-prueba") {
      return enviar(res, 501, JSON.stringify({ listo: false, cobroReal: false, mensaje: "Stripe no está configurado. El alta puede prepararse por transferencia cuando Dirección entregue el IBAN por escrito." }), "application/json");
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
      if (info.isDirectory()) archivo = join(archivo, "index.html");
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
