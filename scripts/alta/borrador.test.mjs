// Primera versión de la web desde el alta. Datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { prepararAlta } from "./presupuesto.mjs";
import { prepararBorrador } from "./borrador.mjs";
import { procesar, informe } from "./cli.mjs";
import { generarSitio } from "../fabrica/generar.mjs";

const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "IDEARK Business", privacidad: "aceptada", mensaje: "Tengo un taller mecánico" };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "borrador-"));

test("la ficha del alta la acepta la fábrica tal cual (antes fallaba por falta de contacto)", () => {
  const a = prepararAlta(base, { hoy: "2027-01-10" });
  const dir = tmp();
  assert.doesNotThrow(() => generarSitio(a.ficha, path.join(dir, a.ficha.id)));
  assert.equal(a.ficha.contacto.telefono, "600000001");
});

test("un nombre largo no deja un id que la fábrica rechace, ni repetido", () => {
  const largo = { ...base, nombre: "Peluquería y Estética Hermanas Inventadas de Sagunto" };
  const dir = tmp();
  const r = procesar(Array.from({ length: 11 }, (_, i) => ({ ...largo, mensaje: `peluquería ${i}` })), dir, "2027-01-10", { borradores: true });
  assert.equal(r.errores.length, 0);
  for (const x of r) {
    assert.ok(x.id.length <= 40, x.id);
    assert.ok(/^[a-z0-9-]{3,40}$/.test(x.id), x.id);
    assert.equal(x.borrador.hecho, true, x.borrador.motivo);
  }
  assert.equal(new Set(r.map((x) => x.id)).size, 11);
});

test("--borradores: web de prueba de cada solicitud con web, marcada como borrador y sin indexar", () => {
  const dir = tmp();
  const r = procesar([base, { ...base, nombre: "Bar Inventado", plan: "Automatización", mensaje: "bar" }, { ...base, nombre: "Algo Inventado", mensaje: "no sé" }], dir, "2027-01-10", { borradores: true });
  const [taller, bar, algo] = r;
  assert.equal(taller.borrador.hecho, true);
  const web = taller.borrador.dir;
  assert.ok(fs.existsSync(path.join(web, "index.html")));
  const index = fs.readFileSync(path.join(web, "index.html"), "utf8");
  assert.match(index, /noindex/);
  assert.match(index, /Borrador de Ideark para revisar con Taller Inventado/);
  for (const f of fs.readdirSync(web).filter((x) => x.endsWith(".html"))) assert.doesNotMatch(fs.readFileSync(path.join(web, f), "utf8"), /ficticio/i, f);
  assert.match(fs.readFileSync(path.join(web, "legal.html"), "utf8"), /Aviso legal pendiente/);
  assert.equal(bar.borrador.hecho, false);
  assert.match(bar.borrador.motivo, /sin web/);
  assert.equal(algo.borrador.hecho, false);
  assert.match(algo.borrador.motivo, /a qué se dedica/);
  const txt = informe(r);
  assert.match(txt, /web de prueba: .*alta-taller-inventado-20270110-web/);
  assert.match(txt, /sin web de prueba: falta a qué se dedica/);
});

test("sin --borradores no se genera ninguna web y repetir el lote no la duplica", () => {
  const dir = tmp();
  procesar([{ id: "abc123456", form_name: "contacto-ideark", data: base, created_at: "2027-01-10T09:00:00Z" }], dir);
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith("-web")).length, 0);
  const r = procesar([{ id: "abc123456", form_name: "contacto-ideark", data: base, created_at: "2027-01-10T09:00:00Z" }], dir, undefined, { borradores: true });
  assert.equal(r.length, 0);
  assert.equal(r.repetidas.length, 1);
});

test("las demos de la fábrica no cambian: siguen diciendo negocio ficticio", () => {
  const dir = tmp();
  const ficha = { ...prepararAlta(base, { hoy: "2027-01-10" }).ficha, demo: true };
  generarSitio(ficha, dir);
  const index = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  assert.match(index, /negocio ficticio/i);
  assert.doesNotMatch(index, /Borrador de Ideark/);
});

test("prepararBorrador sin ficha no rompe", () => {
  assert.equal(prepararBorrador({ ficha: null }, tmp()).hecho, false);
  assert.equal(prepararBorrador({ ficha: { id: "alta-x-20270110", nombre: "", sector: "taller", plan: "IDEARK Start" } }, tmp()).motivo, "falta el nombre del negocio");
});
