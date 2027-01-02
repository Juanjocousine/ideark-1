// Cobro de altas aceptadas (50 % al aceptar, 50 % antes de publicar). Datos inventados.
// El IBAN de las pruebas es el de ejemplo que publican los bancos (ES91 2100 0418 4502 0005 1332).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { procesar } from "./cli.mjs";
import { agenda, conciliarCarpeta, informeAgenda, leerAltas, leerEstado, marcar, pedirCobro } from "./seguimiento.mjs";
import { conciliar, datosPago, ibanValido, importeLinea, leerEuros, referencia, reparto, REF_RE } from "./cobros.mjs";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "seguimiento.mjs");
const ENV = { IDEARK_PAGO_IBAN: "ES91 2100 0418 4502 0005 1332", IDEARK_PAGO_TITULAR: "Titular Inventado", IDEARK_PAGO_BIZUM: "" };
const PAGO = datosPago(ENV);
const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "IDEARK Start", privacidad: "aceptada", mensaje: "Tengo un taller mecánico" };

function carpeta(envios, fecha = "2027-01-10") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cobros-"));
  let n = 0;
  const r = procesar(envios.map((e) => ({ id: `envio${String(++n).padStart(4, "0")}`, form_name: "contacto-ideark", data: e })), dir, fecha);
  assert.equal(r.errores.length, 0);
  return { dir, ids: r.map((x) => x.id) };
}
const ver = (dir, hoy) => agenda(leerAltas(dir), leerEstado(dir), hoy);
function aceptado(envio = base, importe) {
  const { dir, ids: [id] } = carpeta([envio]);
  marcar(dir, id, "enviado", "2027-01-10");
  marcar(dir, id, "aceptado", "2027-01-12", importe != null ? { importe } : {});
  return { dir, id, ref: leerEstado(dir)[id].cobro?.referencia };
}

test("reparto: total con IVA en dos mitades que suman exacto (el céntimo impar va en el anticipo)", () => {
  assert.deepEqual(reparto(199), { base: 19900, total: 24079, anticipo: 12040, final: 12039 });
  assert.deepEqual(reparto(899), { base: 89900, total: 108779, anticipo: 54390, final: 54389 });
  for (const n of [1, 299, 1490.5, 1990, 12345.67]) { const r = reparto(n); assert.equal(r.anticipo + r.final, r.total); }
});

test("importe acordado escrito a mano: formatos españoles sí, ambiguos o negativos no", () => {
  assert.equal(leerEuros("899"), 899);
  assert.equal(leerEuros("1.490"), 1490);
  assert.equal(leerEuros("1.490,50"), 1490.5);
  assert.equal(leerEuros("1490.50"), 1490.5);
  assert.equal(leerEuros("899 €"), 899);
  for (const malo of ["", "-899", "0", "1,490.50", "diez", "1.4900"]) assert.equal(leerEuros(malo), null, malo);
});

test("referencia: estable, sin letras confusas y distinta si ya está usada", () => {
  const r = referencia("alta-taller-inventado-20270110");
  assert.equal(r, referencia("alta-taller-inventado-20270110"));
  assert.match(r, /^IDK-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  assert.notEqual(referencia("alta-taller-inventado-20270110", new Set([r])), r);
  assert.match(`Transferencia recibida idk ${r.slice(4)}`, REF_RE);
});

test("IBAN: se comprueban los dígitos de control; uno mal copiado no se da al cliente", () => {
  assert.equal(ibanValido("ES9121000418450200051332"), true);
  assert.equal(ibanValido("ES9121000418450200051333"), false);
  assert.equal(ibanValido("ES91210004184502000513"), false);
  assert.deepEqual(datosPago({ IDEARK_PAGO_IBAN: "ES9121000418450200051333", IDEARK_PAGO_TITULAR: "Titular Inventado" }).metodos, []);
  assert.match(datosPago({ IDEARK_PAGO_IBAN: "ES9121000418450200051333", IDEARK_PAGO_TITULAR: "x" }).problemas[0], /no es un IBAN válido/);
  assert.match(datosPago({}).problemas[0], /no hay datos de pago/);
  assert.match(datosPago({ IDEARK_PAGO_IBAN: ENV.IDEARK_PAGO_IBAN }).problemas[0], /falta IDEARK_PAGO_TITULAR/);
  assert.deepEqual(datosPago({ IDEARK_PAGO_BIZUM: "600 000 002" }).metodos, ["Bizum al 600000002"]);
});

test("Start aceptado (precio cerrado): el anticipo sale en la agenda y el texto lleva importe, referencia e IBAN", () => {
  const { dir, id, ref } = aceptado();
  const a = ver(dir, "2027-01-12");
  assert.deepEqual(a.cobrar.map((x) => [x.id, x.tramo, x.importe, x.referencia]), [[id, "anticipo", 12040, ref]]);
  assert.match(informeAgenda(a, "2027-01-12"), /COBRAR[\s\S]*anticipo 120,40 €/);
  assert.match(informeAgenda(a, "2027-01-12"), /por cobrar de altas aceptadas: 240,79 €/);
  const t = pedirCobro(dir, id, PAGO);
  assert.match(t.texto, /^Anticipo · IDEARK Start · Taller Inventado · IDK-/);
  assert.match(t.texto, /Importe: 120,40 € \(IVA incluido\)/);
  assert.match(t.texto, /199,00 € \+ IVA = 240,79 €, en dos pagos de 120,40 € y 120,39 €/);
  assert.match(t.texto, new RegExp(`Concepto: ${ref}`));
  assert.match(t.texto, /Transferencia a Titular Inventado · IBAN ES91 2100 0418 4502 0005 1332/);
  // A los 3 días sin llegar, la agenda pregunta
  assert.match(informeAgenda(ver(dir, "2027-01-15"), "2027-01-15"), /pedido hace 3 días o más/);
});

test("Business aceptado (precio cerrado de 499 €): el anticipo sale sin --importe", () => {
  const { dir, id } = aceptado({ ...base, nombre: "Clínica Inventada", plan: "IDEARK Business", mensaje: "clínica dental" });
  assert.deepEqual(ver(dir, "2027-01-12").cobrar.map((x) => [x.id, x.tramo, x.importe]), [[id, "anticipo", 30190]]);
});

test("precio «desde» (Premium): sin importe acordado no se pide nada; con --importe sí", () => {
  const { dir, id } = aceptado({ ...base, nombre: "Clínica Inventada", plan: "IDEARK Premium", mensaje: "clínica dental" });
  let a = ver(dir, "2027-01-12");
  assert.equal(a.cobrar[0].sinImporte, true);
  assert.match(informeAgenda(a, "2027-01-12"), /falta el importe acordado: marcar .* importe --importe N/);
  assert.throws(() => pedirCobro(dir, id, PAGO), /falta el importe acordado/);
  assert.throws(() => marcar(dir, id, "importe", "2027-01-12"), /falta --importe/);
  assert.throws(() => marcar(dir, id, "importe", "2027-01-12", { importe: "-5" }), /importe no válido/);
  marcar(dir, id, "importe", "2027-01-12", { importe: "949" });
  a = ver(dir, "2027-01-12");
  assert.equal(a.cobrar[0].importe, reparto(949).anticipo);
  // Aceptar con --importe directamente también vale
  const otro = aceptado({ ...base, nombre: "Tienda Inventada", plan: "Tienda online" }, "1.490");
  assert.equal(leerEstado(otro.dir)[otro.id].cobro.total, reparto(1490).total);
});

test("sin datos de pago en el entorno no se prepara el texto (no se inventa un IBAN)", () => {
  const { dir, id } = aceptado();
  assert.throws(() => pedirCobro(dir, id, datosPago({})), /no hay datos de pago/);
});

test("conciliar: solo apunta lo que cuadra exacto; un cargo con la referencia nunca es un cobro", () => {
  const { dir, id, ref } = aceptado();
  const extracto = [
    `12/01/2027;TRANSFERENCIA DE CLIENTE ${ref};-120,40`,
    `13/01/2027;TRANSF ${ref.toLowerCase()} anticipo;100,00`,
    `13/01/2027;TRANSF IDK-ZZZZZZ;120,40`,
    `14/01/2027;Recibo luz;-45,10`,
    `14/01/2027;TRANSFERENCIA ${ref} TALLER;120,40`,
    `14/01/2027;TRANSFERENCIA ${ref} TALLER (repetida);120,40`,
  ].join("\n");
  const l = conciliar(extracto, leerAltas(dir), leerEstado(dir));
  assert.deepEqual(l.map((x) => x.estado), ["cargo", "importe_menor", "referencia_desconocida", "sin_referencia", "cuadra", "duplicada"]);
  // Sin --aplicar no cambia nada
  conciliarCarpeta(dir, extracto, { hoy: "2027-01-15" });
  assert.equal(leerEstado(dir)[id].cobro.pagos.anticipo, undefined);
  conciliarCarpeta(dir, extracto, { aplicar: true, hoy: "2027-01-15" });
  assert.deepEqual(leerEstado(dir)[id].cobro.pagos.anticipo, { fecha: "2027-01-14", importe: 12040 });
  // Repetir el mismo extracto no apunta dos veces
  const otra = conciliarCarpeta(dir, extracto, { aplicar: true, hoy: "2027-01-15" });
  assert.equal(otra.filter((x) => x.estado === "cuadra").length, 0);
  assert.equal(otra[4].estado, "ya_aplicada");
});

test("ciclo completo: anticipo → trabajar → terminado → pago final → publicar → publicado", () => {
  const { dir, id, ref } = aceptado();
  conciliarCarpeta(dir, `2027-01-13 ${ref} 120,40`, { aplicar: true, hoy: "2027-01-13" });
  let a = ver(dir, "2027-01-13");
  assert.equal(a.cobrar.length, 0);
  assert.deepEqual(a.trabajar.map((x) => x.id), [id]);
  assert.throws(() => pedirCobro(dir, id, PAGO), /pago final se pide cuando la web esté lista/);
  // El pago final antes de terminar no se apunta solo
  assert.equal(conciliar(`2027-01-14 ${ref} 120,39`, leerAltas(dir), leerEstado(dir))[0].estado, "adelantado");
  assert.throws(() => marcar(dir, id, "publicado", "2027-01-20"), /no tiene apuntado el pago final/);
  marcar(dir, id, "terminado", "2027-01-20");
  a = ver(dir, "2027-01-20");
  assert.deepEqual(a.cobrar.map((x) => [x.tramo, x.importe]), [["final", 12039]]);
  assert.match(pedirCobro(dir, id, PAGO).texto, /^Pago final · IDEARK Start/);
  assert.equal(conciliar(`2027-01-21 ${ref} 120,40`, leerAltas(dir), leerEstado(dir))[0].estado, "importe_mayor");
  conciliarCarpeta(dir, `2027-01-21 ${ref} 120,39`, { aplicar: true, hoy: "2027-01-21" });
  a = ver(dir, "2027-01-21");
  assert.deepEqual(a.publicar.map((x) => x.id), [id]);
  assert.equal(a.cobrado, 24079);
  assert.equal(a.porCobrar, 0);
  assert.equal(conciliar(`2027-01-22 ${ref} 120,39 otra vez`, leerAltas(dir), leerEstado(dir))[0].estado, "ya_pagado");
  assert.throws(() => marcar(dir, id, "importe", "2027-01-21", { importe: "300" }), /ya hay pagos apuntados/);
  marcar(dir, id, "publicado", "2027-01-22");
  a = ver(dir, "2027-01-22");
  assert.equal(a.publicar.length + a.trabajar.length + a.cobrar.length, 0);
  assert.equal(a.cobrado, 24079);
});

test("dos solicitudes aceptadas no comparten referencia; terminado sin aceptar da error", () => {
  const { dir, ids } = carpeta([base, { ...base, nombre: "Bar Inventado" }]);
  for (const id of ids) { marcar(dir, id, "enviado", "2027-01-10"); marcar(dir, id, "aceptado", "2027-01-11"); }
  const refs = ids.map((id) => leerEstado(dir)[id].cobro.referencia);
  assert.notEqual(refs[0], refs[1]);
  const { dir: d2, ids: [p] } = carpeta([base]);
  assert.throws(() => marcar(d2, p, "terminado", "2027-01-11"), /no está aceptado/);
  assert.throws(() => marcar(d2, p, "enviado", "2027-01-11", { importe: "10" }), /--importe solo vale/);
});

test("importe de una línea de extracto: formatos de banco y signo", () => {
  assert.equal(importeLinea("14/01/2027;TRANSF;1.234,56"), 123456);
  assert.equal(importeLinea("14/01/2027 TRANSF -29,04 €"), -2904);
  assert.equal(importeLinea("2027-01-14,TRANSF,120.40"), 12040);
  assert.equal(importeLinea("sin importe"), null);
});

test("por la línea de órdenes: cobro con el IBAN del entorno y conciliar sin y con --aplicar", () => {
  const { dir, id, ref } = aceptado();
  let r = spawnSync(process.execPath, [CLI, "cobro", id, dir], { env: { ...process.env, ...ENV }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /IBAN ES91 2100 0418 4502 0005 1332/);
  r = spawnSync(process.execPath, [CLI, "cobro", id, dir], { env: { ...process.env, IDEARK_PAGO_IBAN: "", IDEARK_PAGO_TITULAR: "", IDEARK_PAGO_BIZUM: "" }, encoding: "utf8" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no hay datos de pago/);
  const ext = path.join(dir, "extracto.txt");
  fs.writeFileSync(ext, `14/01/2027;TRANSFERENCIA ${ref};120,40\n`);
  r = spawnSync(process.execPath, [CLI, "conciliar", ext, dir], { encoding: "utf8" });
  assert.match(r.stdout, /CUADRA .* anticipo · 120,40 €[\s\S]*repite con --aplicar/);
  r = spawnSync(process.execPath, [CLI, "conciliar", ext, dir, "--aplicar"], { encoding: "utf8" });
  assert.match(r.stdout, /APUNTADO/);
  r = spawnSync(process.execPath, [CLI, "marcar", id, "terminado", dir, "--fecha", "2027-01-20"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  r = spawnSync(process.execPath, [CLI, "--hoy", "2027-01-20", dir], { encoding: "utf8" });
  assert.match(r.stdout, /COBRAR[\s\S]*pago final 120,39 €/);
});
