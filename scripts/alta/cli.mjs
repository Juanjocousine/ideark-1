// Uso: node scripts/alta/cli.mjs ENVIOS.json [CARPETA] [--borradores]
//      Altas aceptadas hacia Ideark Comercial (y de allí a Studio): node scripts/alta/comercial.mjs [CARPETA]
//      --borradores: además, primera versión de la web de cada solicitud con web (CARPETA/<id>-web/,
//      noindex, hecha con la fábrica); no se publica.
//      node scripts/alta/cli.mjs --netlify [CARPETA]   (descarga los envíos de Netlify, solo lectura;
//      necesita NETLIFY_AUTH_TOKEN y NETLIFY_SITE_ID en el entorno, ver netlify.mjs)
// ENVIOS.json: exportación de envíos de Netlify (lista de objetos o de { data: {...} }) del formulario
// «contacto-ideark» o del «chatbot»; se pueden mezclar.
// Escribe en CARPETA (por defecto interno/altas/, fuera de git y de la web) un .txt con el presupuesto
// y un .json con la ficha para la fábrica por cada solicitud. No envía nada.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepararAlta } from "./presupuesto.mjs";
import { descargarEnvios } from "./netlify.mjs";
import { prepararBorrador } from "./borrador.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const FECHA = /^\d{4}-\d{2}-\d{2}(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/** Identidad estable del envío: el id de Netlify si lo hay; si no, una huella del contenido. */
export function identidad(e, datos) {
  const id = e && typeof e === "object" && e !== datos ? String(e.id ?? "") : "";
  if (/^[\w-]{6,64}$/.test(id)) return { envio: `netlify:${limpioId(e.form_name || datos["form-name"] || "formulario")}:${id}`, fiable: true };
  const orden = Object.keys(datos).filter((k) => k !== "bot-field").sort();
  const huella = crypto.createHash("sha256").update(JSON.stringify(orden.map((k) => [k, datos[k]]))).digest("hex").slice(0, 16);
  return { envio: `contenido:${huella}`, fiable: false };
}
const limpioId = (s) => String(s).replace(/[^\w-]/g, "").slice(0, 40) || "formulario";

function yaProcesados(carpeta) {
  const vistos = new Map();
  for (const f of fs.readdirSync(carpeta)) {
    if (!f.endsWith(".json")) continue;
    try { const j = JSON.parse(fs.readFileSync(path.join(carpeta, f), "utf8")); if (j.envio) vistos.set(j.envio, j.id); } catch { /* un .json roto no para el lote */ }
  }
  return vistos;
}

/**
 * Prepara cada envío una sola vez. Devuelve la lista de solicitudes nuevas, con
 * `.repetidas` (ya procesadas antes) y `.errores` (registros que no se han podido leer).
 */
export function procesar(envios, carpeta, hoy, op = {}) {
  fs.mkdirSync(carpeta, { recursive: true });
  const vistos = yaProcesados(carpeta);
  const resumen = [];
  resumen.repetidas = [];
  resumen.errores = [];
  envios.forEach((e, indice) => {
    const datos = e && typeof e === "object" && e.data && typeof e.data === "object" ? e.data : e;
    if (!datos || typeof datos !== "object" || Array.isArray(datos)) { resumen.errores.push({ indice, envio: "", motivo: "registro sin datos de formulario" }); return; }
    if (String(datos["bot-field"] || "").trim()) return;
    let quien = { envio: "", fiable: false };
    try {
      quien = identidad(e, datos);
      if (vistos.has(quien.envio)) { resumen.repetidas.push({ indice, envio: quien.envio, id: vistos.get(quien.envio) }); return; }
      let fecha = hoy;
      if (!fecha && e.created_at != null) {
        const c = String(e.created_at);
        if (!FECHA.test(c) || Number.isNaN(Date.parse(c))) throw new Error("fecha de envío no válida");
        fecha = c.slice(0, 10);
      }
      const alta = prepararAlta(datos, { hoy: fecha });
      alta.envio = quien.envio;
      if (!quien.fiable) { alta.avisos.push("Sin identificador de envío de Netlify: solo se detecta una repetición si el contenido es idéntico. Revisar antes de contestar"); alta.listo = false; }
      // Dos solicitudes distintas con el mismo nombre el mismo día no se pisan
      for (let n = 2, raiz = alta.id; fs.existsSync(path.join(carpeta, `${alta.id}.json`)); n++) alta.id = `${raiz}-${n}`;
      if (alta.ficha) alta.ficha.id = alta.id;
      fs.writeFileSync(path.join(carpeta, `${alta.id}.txt`), `${alta.presupuesto.asunto}\n\n${alta.presupuesto.texto}\n`);
      // El .json se escribe el último y de una vez: si el lote se corta, al repetirlo se vuelve a preparar
      const tmp = path.join(carpeta, `.${alta.id}.json.tmp`);
      fs.writeFileSync(tmp, JSON.stringify(alta, null, 2) + "\n");
      fs.renameSync(tmp, path.join(carpeta, `${alta.id}.json`));
      vistos.set(quien.envio, alta.id);
      const fila = { id: alta.id, envio: quien.envio, plan: alta.plan, listo: alta.listo, faltan: alta.faltan.length };
      if (op.borradores) {
        try { fila.borrador = prepararBorrador(alta, carpeta); } catch (err) { fila.borrador = { hecho: false, motivo: err.message }; }
      }
      resumen.push(fila);
    } catch (err) {
      resumen.errores.push({ indice, envio: quien.envio, motivo: err.message });
    }
  });
  return resumen;
}

export function informe(r) {
  const l = [];
  for (const x of r) {
    l.push(`${x.listo ? "LISTO " : "FALTAN"} ${x.id} · ${x.plan}${x.faltan ? ` · ${x.faltan} datos por pedir` : ""}`);
    if (x.borrador) l.push(x.borrador.hecho ? `       web de prueba: ${x.borrador.dir}` : `       sin web de prueba: ${x.borrador.motivo}`);
  }
  for (const x of r.repetidas) l.push(`YA ESTABA ${x.id} (${x.envio})`);
  for (const x of r.errores) l.push(`ERROR registro ${x.indice + 1}${x.envio ? ` (${x.envio})` : ""}: ${x.motivo}`);
  l.push(`${r.length} nuevas, ${r.repetidas.length} ya procesadas, ${r.errores.length} con error. Revisa y envía a mano: este programa no envía nada.`);
  if (r.length) l.push("Qué toca hoy con cada presupuesto (enviar, recordar, caducan): node scripts/alta/seguimiento.mjs");
  return l.join("\n");
}

const USO = "Uso: node scripts/alta/cli.mjs ENVIOS.json [CARPETA] [--borradores]\n     node scripts/alta/cli.mjs --netlify [CARPETA] [--borradores]  (con NETLIFY_AUTH_TOKEN y NETLIFY_SITE_ID)";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const borradores = args.includes("--borradores");
  const [entrada, salida] = args.filter((a) => a !== "--borradores");
  if (!entrada || entrada === "--help") { console.log(USO); process.exit(entrada ? 0 : 1); }
  const carpeta = salida || path.join(root, "interno", "altas");
  try {
    let envios;
    if (entrada === "--netlify") {
      envios = await descargarEnvios({ token: process.env.NETLIFY_AUTH_TOKEN, siteId: process.env.NETLIFY_SITE_ID });
      for (const f of envios.formulariosSinEncontrar) console.log(`AVISO: el sitio no tiene el formulario «${f}»`);
      console.log(`${envios.length} envíos descargados de Netlify.`);
    } else {
      envios = JSON.parse(fs.readFileSync(entrada, "utf8"));
    }
    console.log(informe(procesar(Array.isArray(envios) ? envios : [envios], carpeta, undefined, { borradores })));
  } catch (err) {
    console.error(`No se ha podido preparar el lote: ${err.message}`);
    process.exit(2);
  }
}
