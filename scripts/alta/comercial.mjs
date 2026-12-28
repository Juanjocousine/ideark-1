// Paso a Ideark Comercial de las altas aceptadas, para que de allí salgan venta, proyecto y la entrega a Studio.
//
//   node scripts/alta/comercial.mjs [CARPETA] [--todas]
//
// Escribe CARPETA/comercial-AAAA-MM-DD.csv con el formato de «Importación y bloqueos» de Comercial
// (docs/IMPORTACION-CSV.md de ideark-comercial: nombre; telefono; actividad; municipio; email; fuente).
// Por defecto solo pasan las altas aceptadas con el anticipo cobrado; --todas incluye las aceptadas sin anticipo.
// El camino documentado es Ideark.es → Comercial → Studio (docs/ECOSISTEMA.md de ideark-comercial):
// Studio solo admite entregas de Comercial con el UUID de su proyecto, así que este archivo no las imita.
// No envía nada ni llama a ningún servicio. CARPETA está fuera de git (interno/altas por defecto).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { leerAltas, leerEstado } from "./seguimiento.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Sector de la fábrica → actividad legible en Comercial. Lo desconocido va como «Servicios». */
export const ACTIVIDAD = {
  restaurante: "Hostelería",
  clinica: "Salud",
  belleza: "Belleza",
  reformas: "Reformas",
  industria: "Industria",
  servicios: "Servicios",
};

export const COLUMNAS = ["nombre", "telefono", "actividad", "municipio", "email", "fuente"];

/** 9 cifras españolas que empiezan por 6, 7, 8 o 9, quitando +34/0034 y separadores. Si no, vacío. */
export function telefonoComercial(valor) {
  const d = String(valor ?? "").replace(/[\s.()-]/g, "").replace(/^(?:\+|00)34/, "");
  return /^[6789]\d{8}$/.test(d) ? d : "";
}

/** Campo CSV con «;»: entre comillas si hace falta y sin fórmulas que Excel ejecute. */
export function celda(valor) {
  let s = String(valor ?? "").replace(/[\r\n]+/g, " ").trim();
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
  return /[";]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * Filas para Comercial. Devuelve { filas, fuera }: fuera lleva las altas que no pasan y el motivo,
 * para que nadie se quede sin dar de alta sin saber por qué.
 */
export function filasComercial(altas, estado, { todas = false } = {}) {
  const filas = [];
  const fuera = [];
  for (const alta of altas) {
    const s = estado[alta.id];
    if (!s || s.estado !== "aceptado") continue;
    if (!todas && !s.cobro?.pagos?.anticipo) { fuera.push({ id: alta.id, motivo: "aceptada, falta cobrar el anticipo (usa --todas para pasarla igual)" }); continue; }
    const f = alta.ficha ?? {};
    const telefono = telefonoComercial(f.contacto?.telefono);
    const municipio = (f.municipios ?? [])[0] ?? "";
    const faltan = [!f.nombre && "nombre", !telefono && "teléfono válido", !municipio && "municipio"].filter(Boolean);
    if (faltan.length) { fuera.push({ id: alta.id, motivo: `falta ${faltan.join(", ")}` }); continue; }
    filas.push({
      id: alta.id,
      nombre: f.nombre,
      telefono,
      actividad: ACTIVIDAD[f.sector] ?? "Servicios",
      municipio,
      email: f.contacto?.email ?? "",
      fuente: "web",
    });
  }
  return { filas, fuera };
}

export function csvComercial(filas) {
  return "\ufeff" + [COLUMNAS.join(";"), ...filas.map((r) => COLUMNAS.map((c) => celda(r[c])).join(";"))].join("\r\n") + "\r\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const todas = args.includes("--todas");
  const carpeta = path.resolve(args.find((a) => !a.startsWith("--")) ?? path.join(root, "interno", "altas"));
  try {
    const { filas, fuera } = filasComercial(leerAltas(carpeta), leerEstado(carpeta), { todas });
    for (const f of fuera) console.log(`FUERA  ${f.id} · ${f.motivo}`);
    if (!filas.length) { console.log("Ninguna alta para pasar a Comercial."); process.exit(0); }
    const destino = path.join(carpeta, `comercial-${new Date().toISOString().slice(0, 10)}.csv`);
    fs.writeFileSync(destino, csvComercial(filas));
    for (const r of filas) console.log(`PASA   ${r.id} · ${r.actividad} · ${r.municipio}`);
    console.log(`${filas.length} para Comercial: ${destino}`);
    console.log("En Comercial: Importación y bloqueos → vista previa → Importar. Después, su entrega a Studio.");
  } catch (err) {
    console.error(`No se ha podido completar: ${err.message}`);
    process.exit(1);
  }
}
