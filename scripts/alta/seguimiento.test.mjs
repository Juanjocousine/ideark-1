// Seguimiento de presupuestos. Datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { procesar } from "./cli.mjs";
import { agenda, informeAgenda, leerAltas, leerEstado, marcar, ARCHIVO } from "./seguimiento.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "seguimiento.mjs");
const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "IDEARK Start", privacidad: "aceptada", mensaje: "Tengo un taller mecánico" };
function carpeta(envios, fecha = "2027-01-10") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "seguimiento-"));
  // Formato real de la exportación de Netlify (con id de envío); los que ya lo traen se dejan
  let n = 0;
  const netlify = envios.map((e) => (e.data ? e : { id: `envio${String(++n).padStart(4, "0")}`, form_name: "contacto-ideark", data: e }));
  const r = procesar(netlify, dir, fecha);
  assert.equal(r.errores.length, 0);
  return { dir, ids: r.map((x) => x.id) };
}
const ver = (dir, hoy) => agenda(leerAltas(dir), leerEstado(dir), hoy);

test("una solicitud nueva sale para enviar, y atrasada si pasa de las 24 h prometidas", () => {
  const { dir, ids } = carpeta([base]);
  let a = ver(dir, "2027-01-10");
  assert.deepEqual(a.enviar.map((x) => [x.id, x.atrasado]), [[ids[0], false]]);
  a = ver(dir, "2027-01-12");
  assert.equal(a.enviar[0].atrasado, true);
  assert.equal(a.enviar[0].espera, 2);
  assert.match(informeAgenda(a, "2027-01-12"), /ATRASADO: 2 días esperando/);
});

test("con datos por pedir se envía igual (el texto ya los pide); sin privacidad o sin contacto, se revisa a mano", () => {
  const { dir } = carpeta([
    { ...base, nombre: "Bar Inventado", mensaje: "" },
    { ...base, nombre: "Sin Permiso Inventado", privacidad: "" },
    { ...base, nombre: "Sin Contacto Inventado", telefono: "", email: "" },
  ]);
  const a = ver(dir, "2027-01-10");
  assert.deepEqual(a.enviar.map((x) => x.id), ["alta-bar-inventado-20270110"]);
  assert.ok(a.enviar[0].faltan.includes("a qué se dedica"));
  assert.deepEqual(a.revisar.map((x) => x.id).sort(), ["alta-sin-contacto-inventado-20270110", "alta-sin-permiso-inventado-20270110"]);
  assert.ok(a.revisar.find((x) => x.id.includes("contacto")).avisos.some((t) => /Sin teléfono ni correo/.test(t)));
  assert.ok(a.revisar.find((x) => x.id.includes("permiso")).avisos.some((t) => /privacidad/.test(t)));
});

test("recordatorios: el primero a los 3 días del envío, el último a los 10 y ninguno más", () => {
  const { dir, ids: [id] } = carpeta([base]);
  marcar(dir, id, "enviado", "2027-01-10");
  assert.equal(ver(dir, "2027-01-10").enviar.length, 0);
  assert.equal(ver(dir, "2027-01-12").recordar.length, 0);
  let a = ver(dir, "2027-01-13");
  assert.equal(a.recordar.length, 1);
  assert.equal(a.recordar[0].n, 1);
  assert.match(a.recordar[0].texto, /^Re: Presupuesto Ideark · IDEARK Start · Taller Inventado\n\nHola, Taller Inventado:/);
  assert.match(a.recordar[0].texto, /enviamos el 10\/01\/2027/);
  assert.match(a.recordar[0].texto, /válido hasta el 09\/02\/2027/);
  // Si no se apunta, sigue saliendo al día siguiente
  assert.equal(ver(dir, "2027-01-15").recordar.length, 1);
  marcar(dir, id, "recordado", "2027-01-15");
  assert.equal(ver(dir, "2027-01-16").recordar.length, 0);
  a = ver(dir, "2027-01-20");
  assert.equal(a.recordar[0].n, 2);
  assert.match(a.recordar[0].texto, /último mensaje/);
  marcar(dir, id, "recordado", "2027-01-20");
  assert.equal(ver(dir, "2027-02-01").recordar.length, 0);
});

test("el segundo recordatorio no sale pegado al primero si el primero se mandó tarde", () => {
  const { dir, ids: [id] } = carpeta([base]);
  marcar(dir, id, "enviado", "2027-01-10");
  marcar(dir, id, "recordado", "2027-01-19");
  assert.equal(ver(dir, "2027-01-20").recordar.length, 0);
  assert.equal(ver(dir, "2027-01-22").recordar[0].n, 2);
});

test("caducidad: aviso los 3 últimos días y, pasada la fecha, caducado en vez de recordatorio", () => {
  const { dir, ids: [id] } = carpeta([base]);
  marcar(dir, id, "enviado", "2027-01-10");
  assert.equal(ver(dir, "2027-02-05").caducan.length, 0);
  assert.deepEqual(ver(dir, "2027-02-06").caducan.map((x) => x.quedan), [3]);
  assert.match(informeAgenda(ver(dir, "2027-02-09"), "2027-02-09"), /caduca hoy/);
  const a = ver(dir, "2027-02-10");
  assert.deepEqual(a.caducados.map((x) => x.caduco), ["2027-02-09"]);
  assert.equal(a.recordar.length, 0);
});

test("aceptado: cuenta como ganado, sale una semana con el siguiente paso y deja de pedir recordatorios", () => {
  const { dir, ids } = carpeta([base, { ...base, nombre: "Clínica Inventada", plan: "IDEARK Business", mensaje: "clínica dental" }]);
  marcar(dir, ids[0], "enviado", "2027-01-10");
  marcar(dir, ids[1], "enviado", "2027-01-10");
  marcar(dir, ids[0], "aceptado", "2027-01-11");
  const a = ver(dir, "2027-01-13");
  assert.deepEqual(a.recordar.map((x) => x.id), [ids[1]]);
  assert.deepEqual(a.aceptados.map((x) => x.id), [ids[0]]);
  assert.equal(a.abiertos, 1);
  const t = informeAgenda(a, "2027-01-13");
  assert.match(t, /web de prueba \(cli\.mjs --borradores\)/);
  assert.equal(ver(dir, "2027-01-19").aceptados.length, 0);
  assert.ok(a.ganado > 0 && a.enJuego > 0);
});

test("lo que está en juego usa los precios de la oferta (alta + 12 cuotas, sin IVA)", () => {
  const { dir } = carpeta([base]);
  const [alta] = leerAltas(dir);
  assert.equal(ver(dir, "2027-01-10").enJuego, alta.importes.alta + 12 * alta.importes.mes);
});

test("marcar rechaza lo imposible y no toca el estado", () => {
  const { dir, ids: [id] } = carpeta([base]);
  assert.throws(() => marcar(dir, "alta-no-existe-20270110", "enviado", "2027-01-10"), /no hay ninguna solicitud/);
  assert.throws(() => marcar(dir, id, "recordado", "2027-01-10"), /solo se recuerda un presupuesto enviado/);
  assert.throws(() => marcar(dir, id, "pagado", "2027-01-10"), /acción no válida/);
  assert.throws(() => marcar(dir, id, "enviado", "2027-02-30"), /fecha no válida/);
  assert.throws(() => marcar(dir, id, "enviado", "2027-01-09"), /anterior a la solicitud/);
  assert.equal(fs.existsSync(path.join(dir, ARCHIVO)), false);
  marcar(dir, id, "enviado", "2027-01-10");
  assert.throws(() => marcar(dir, id, "enviado", "2027-01-11"), /ya está enviado/);
  assert.throws(() => marcar(dir, id, "recordado", "2027-01-09"), /anterior/);
  marcar(dir, id, "recordado", "2027-01-10");
  assert.throws(() => marcar(dir, id, "recordado", "2027-01-10"), /ya consta un recordatorio/);
  marcar(dir, id, "rechazado", "2027-01-12");
  assert.throws(() => marcar(dir, id, "aceptado", "2027-01-13"), /ya está rechazado/);
  assert.deepEqual(leerEstado(dir)[id], { estado: "rechazado", recordatorios: ["2027-01-10"], enviado: "2027-01-10", caduca: "2027-02-09", cerrado: "2027-01-12" });
});

test("el estado no rompe el alta: volver a procesar el lote no repite solicitudes", () => {
  const { dir, ids: [id] } = carpeta([{ id: "abc123def", form_name: "contacto-ideark", data: base }]);
  marcar(dir, id, "enviado", "2027-01-10");
  const r = procesar([{ id: "abc123def", form_name: "contacto-ideark", data: base }], dir, "2027-01-11");
  assert.equal(r.length, 0);
  assert.equal(r.repetidas.length, 1);
  assert.equal(r.errores.length, 0);
});

test("un .json roto o un estado de una solicitud borrada avisan sin parar la agenda", () => {
  const { dir, ids: [id] } = carpeta([base]);
  marcar(dir, id, "enviado", "2027-01-10");
  fs.writeFileSync(path.join(dir, "roto.json"), "{");
  fs.renameSync(path.join(dir, `${id}.json`), path.join(dir, `${id}.json.bak`));
  const altas = leerAltas(dir);
  assert.deepEqual(altas.rotos, ["roto.json"]);
  const a = agenda(altas, leerEstado(dir), "2027-01-11");
  assert.deepEqual(a.huerfanos, [id]);
  assert.match(informeAgenda(a, "2027-01-11"), /ya no están en la carpeta/);
});

test("sin nada pendiente lo dice; y la línea de comandos marca y saca la agenda", () => {
  const vacia = fs.mkdtempSync(path.join(os.tmpdir(), "seguimiento-"));
  assert.match(informeAgenda(ver(vacia, "2027-01-10"), "2027-01-10"), /Nada que hacer hoy/);
  const { dir, ids: [id] } = carpeta([base]);
  assert.match(execFileSync("node", [CLI, "marcar", id, "enviado", "--fecha", "2027-01-10", dir], { encoding: "utf8" }), /enviado 2027-01-10 · válido hasta 2027-02-09/);
  const salida = execFileSync("node", [CLI, dir, "--hoy", "2027-01-13"], { encoding: "utf8" });
  assert.match(salida, /RECORDAR \(texto listo para copiar\) \(1\)/);
  assert.match(salida, /no envía nada/);
  const mal = spawnSync("node", [CLI, "marcar", id, "enviado", "--fecha", "2027-01-11", dir], { encoding: "utf8" });
  assert.equal(mal.status, 2);
  assert.match(mal.stderr, /ya está enviado/);
});
