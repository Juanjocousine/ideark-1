// Primera versión de la web del cliente, hecha sola a partir de la ficha del alta.
// Se genera con la misma fábrica que las demos (scripts/fabrica/generar.mjs), en local
// y con «noindex»: es un borrador para revisar, no se publica ni se envía a nadie.
import path from "node:path";
import { generarSitio } from "../fabrica/generar.mjs";
import { validarDirectorio } from "../fabrica/cli.mjs";
import { SECTORES } from "../fabrica/sectores.mjs";

/**
 * @param {object} alta  Resultado de prepararAlta (con .ficha)
 * @param {string} carpeta  Carpeta de las altas; el borrador va en CARPETA/<id>-web/
 * @returns {{ hecho: boolean, motivo?: string, dir?: string, errores?: string[] }}
 */
export function prepararBorrador(alta, carpeta) {
  const f = alta?.ficha;
  if (!f) return { hecho: false, motivo: "sin web en el plan (presupuesto aparte)" };
  if (!f.nombre) return { hecho: false, motivo: "falta el nombre del negocio" };
  if (!SECTORES[f.sector]) return { hecho: false, motivo: "falta a qué se dedica" };
  const dir = path.join(carpeta, `${f.id}-web`);
  generarSitio({ ...f, borrador: true }, dir);
  const errores = validarDirectorio(dir, f);
  return { hecho: errores.length === 0, dir, errores, motivo: errores.length ? `la fábrica avisa: ${errores.slice(0, 3).join("; ")}` : undefined };
}
