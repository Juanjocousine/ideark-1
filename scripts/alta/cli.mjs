// Uso: node scripts/alta/cli.mjs ENVIOS.json [CARPETA]
// ENVIOS.json: exportación de envíos de Netlify (lista de objetos o de { data: {...} }) del formulario
// «contacto-ideark» o del «chatbot»; se pueden mezclar.
// Escribe en CARPETA (por defecto interno/altas/, fuera de git y de la web) un .txt con el presupuesto
// y un .json con la ficha para la fábrica por cada solicitud. No envía nada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepararAlta } from "./presupuesto.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function procesar(envios, carpeta, hoy) {
  fs.mkdirSync(carpeta, { recursive: true });
  const resumen = [];
  for (const e of envios) {
    const datos = e && typeof e === "object" && e.data && typeof e.data === "object" ? e.data : e;
    if (!datos || typeof datos !== "object" || String(datos["bot-field"] || "").trim()) continue;
    const alta = prepararAlta(datos, { hoy: hoy || (e.created_at ? String(e.created_at).slice(0, 10) : undefined) });
    // Dos solicitudes con el mismo nombre el mismo día no se pisan
    for (let n = 2, raiz = alta.id; fs.existsSync(path.join(carpeta, `${alta.id}.json`)); n++) alta.id = `${raiz}-${n}`;
    if (alta.ficha) alta.ficha.id = alta.id;
    fs.writeFileSync(path.join(carpeta, `${alta.id}.txt`), `${alta.presupuesto.asunto}\n\n${alta.presupuesto.texto}\n`);
    fs.writeFileSync(path.join(carpeta, `${alta.id}.json`), JSON.stringify(alta, null, 2) + "\n");
    resumen.push({ id: alta.id, plan: alta.plan, listo: alta.listo, faltan: alta.faltan.length });
  }
  return resumen;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [entrada, salida] = process.argv.slice(2);
  if (!entrada || entrada === "--help") { console.log("Uso: node scripts/alta/cli.mjs ENVIOS.json [CARPETA]"); process.exit(entrada ? 0 : 1); }
  const envios = JSON.parse(fs.readFileSync(entrada, "utf8"));
  const r = procesar(Array.isArray(envios) ? envios : [envios], salida || path.join(root, "interno", "altas"));
  for (const x of r) console.log(`${x.listo ? "LISTO " : "FALTAN"} ${x.id} · ${x.plan}${x.faltan ? ` · ${x.faltan} datos por pedir` : ""}`);
  console.log(`${r.length} solicitudes preparadas. Revisa y envía a mano: este programa no envía nada.`);
}
