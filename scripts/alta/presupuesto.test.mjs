// Alta automática: presupuesto y ficha a partir de una solicitud. Datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { prepararAlta, sectorProbable } from "./presupuesto.mjs";
import { procesar } from "./cli.mjs";
import { PLANES } from "../fabrica/comun.mjs";

const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "Web básica", privacidad: "on", mensaje: "Tengo un taller mecánico" };

test("Web básica: precio cerrado de Start, con y sin IVA, y lista para enviar", () => {
  const a = prepararAlta(base, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Start");
  assert.deepEqual(a.importes, { alta: 199, mes: 39, altaConIva: 240.79, mesConIva: 47.19, cerrado: true });
  assert.equal(a.listo, true);
  assert.deepEqual(a.faltan, []);
  assert.match(a.presupuesto.texto, /^Hola, Taller Inventado:/);
  assert.match(a.presupuesto.texto, /IDEARK Start: 199 € de alta \+ 39 € al mes \(o 390 € al año\), sin IVA/);
  assert.match(a.presupuesto.texto, /Con IVA: 240,79 € de alta y 47,19 € al mes/);
  assert.match(a.presupuesto.texto, /hasta 4 páginas, 2 rondas de revisión y un cambio menor/);
  assert.equal(a.presupuesto.validoHasta, "2027-02-09");
  assert.equal(a.ficha.sector, "taller");
  assert.equal(a.ficha.plan, "IDEARK Start");
  assert.deepEqual(a.ficha.municipios, ["Sagunto"]);
  assert.equal(a.id, "alta-taller-inventado-20270110");
});

test("los importes salen de la misma tabla que la fábrica", () => {
  for (const [form, plan] of [["Web básica", "IDEARK Start"], ["Web a medida", "IDEARK Business"]]) {
    const a = prepararAlta({ ...base, plan: form }, { hoy: "2027-01-10" });
    assert.equal(a.importes.alta, PLANES[plan].alta);
    assert.equal(a.importes.mes, PLANES[plan].mes);
  }
});

test("Web a medida: «desde», pago 50/50 y pide zonas y oficios", () => {
  const a = prepararAlta({ ...base, plan: "Web a medida" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Business");
  assert.equal(a.importes.cerrado, false);
  assert.equal(a.listo, false);
  assert.ok(a.faltan.includes("municipios y oficios que quiere posicionar"));
  assert.match(a.presupuesto.texto, /desde 499 € de alta/);
  assert.match(a.presupuesto.texto, /50 % al contratar y 50 % antes de publicar/);
  assert.match(a.presupuesto.texto, /presupuesto orientativo/);
});

test("automatización: orientativo desde 299 € y sin ficha de web", () => {
  const a = prepararAlta({ ...base, plan: "Chatbot y automatizaciones" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "automatizacion");
  assert.equal(a.importes.alta, 299);
  assert.equal(a.ficha, null);
  assert.ok(a.faltan.includes("qué quiere automatizar"));
});

test("sin plan elegido propone Start; sin datos dice qué pedir; sin privacidad avisa", () => {
  const a = prepararAlta({ plan: "", ciudad: "", nombre: "", telefono: "", email: "" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Start");
  assert.deepEqual(a.faltan, ["nombre del negocio", "un teléfono o un correo", "municipio donde trabaja", "a qué se dedica"]);
  assert.equal(a.avisos.length, 1);
  assert.equal(a.listo, false);
  assert.match(a.presupuesto.texto, /^Hola:/);
});

test("limpia el texto que llega del formulario", () => {
  const a = prepararAlta({ ...base, nombre: "<script>x</script> Bar\nInventado" }, { hoy: "2027-01-10" });
  assert.ok(!a.presupuesto.texto.includes("<"));
  assert.ok(!a.ficha.nombre.includes("\n"));
});

test("detecta el sector por palabras y no adivina si no hay pista", () => {
  assert.equal(sectorProbable("Somos una clínica dental"), "clinica");
  assert.equal(sectorProbable("Fontanería urgente"), "fontanero");
  assert.equal(sectorProbable("Hola, quiero información"), "");
});

test("el lote de Netlify deja un .txt y un .json por solicitud e ignora el spam", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([{ data: base, created_at: "2027-01-10T09:00:00Z" }, { data: { ...base, "bot-field": "spam" } }, { ...base, nombre: "Peluquería Ficticia", mensaje: "peluquería", plan: "Web a medida" }], dir, "2027-01-10");
  assert.equal(r.length, 2);
  assert.equal(fs.readdirSync(dir).length, 4);
  assert.match(fs.readFileSync(path.join(dir, "alta-taller-inventado-20270110.txt"), "utf8"), /^Presupuesto Ideark · IDEARK Start · Taller Inventado/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "alta-peluqueria-ficticia-20270110.json"), "utf8")).ficha.sector, "peluqueria");
});
