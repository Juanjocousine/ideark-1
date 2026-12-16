import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { textoPresupuesto, rentabilidad } from "./comun.mjs";
import { generarSitio } from "./generar.mjs";
import { validarDirectorio } from "./cli.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const entrada = path.join(root, "interno", "autopilot", "entrada");
const salida = path.join(root, "interno", "autopilot", "salida");
const webs = path.join(root, "interno", "fabrica", "salida");

const TIPOS = new Set(["presupuesto", "generar", "validar", "estado"]);

function idSeguro(id) {
  if (!/^[a-z0-9-]{3,40}$/.test(id || "")) throw new Error("id de misión no permitido");
  return id;
}

function procesar(mision) {
  const id = idSeguro(mision.id);
  if (!TIPOS.has(mision.tipo)) {
    return { id, estado: "rechazada", error: "Tipo no permitido. No hay shell, red ni publicación." };
  }
  if (mision.tipo === "estado") {
    const informe = path.join(root, "interno", "fabrica", "informe.json");
    const datos = fs.existsSync(informe) ? JSON.parse(fs.readFileSync(informe, "utf8")).simulacion : null;
    return { id, estado: "hecha", resultado: datos, error: null };
  }
  if (mision.tipo === "presupuesto") {
    const ficha = mision.ficha || {};
    if (!ficha.nombre || !ficha.plan || !ficha.sector) return { id, estado: "error", error: "Faltan nombre, plan o sector." };
    const r = rentabilidad(ficha.plan, ficha.horas || 0);
    return { id, estado: "hecha", documento: textoPresupuesto(ficha), margenAlta: r.margenAlta, desviacion: r.desviacion, error: null };
  }
  if (mision.tipo === "generar" || mision.tipo === "validar") {
    const ficha = mision.ficha;
    if (!ficha?.id) return { id, estado: "error", error: "Falta la ficha." };
    idSeguro(ficha.id);
    const destino = path.join(webs, ficha.id);
    if (mision.tipo === "generar") generarSitio(ficha, destino);
    const errores = validarDirectorio(destino, ficha);
    return { id, estado: errores.length ? "error" : "hecha", errores, destino: "interno/fabrica/salida/" + ficha.id, error: errores[0] || null };
  }
  return { id, estado: "rechazada", error: "No ejecutada." };
}

export function correr() {
  fs.mkdirSync(entrada, { recursive: true });
  fs.mkdirSync(salida, { recursive: true });
  const archivos = fs.readdirSync(entrada).filter((f) => f.endsWith(".json"));
  const hechos = [];
  for (const archivo of archivos) {
    let mision;
    try { mision = JSON.parse(fs.readFileSync(path.join(entrada, archivo), "utf8")); }
    catch (e) { mision = { id: "lectura-" + archivo.replace(/\.json$/, "").slice(0, 20), estado: "error" }; }
    let resultado;
    try { resultado = mision.estado ? mision : procesar(mision); }
    catch (e) { resultado = { id: mision.id || archivo, estado: "error", error: e.message }; }
    fs.writeFileSync(path.join(salida, path.basename(archivo)), JSON.stringify(resultado, null, 2), "utf8");
    hechos.push({ archivo, estado: resultado.estado });
  }
  fs.writeFileSync(path.join(salida, "indice.json"), JSON.stringify({ cuando: new Date().toISOString(), hechos }, null, 2), "utf8");
  return hechos;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(correr(), null, 2));
}
