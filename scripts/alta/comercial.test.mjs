import { test } from "node:test";
import assert from "node:assert/strict";
import { filasComercial, csvComercial, telefonoComercial, celda } from "./comercial.mjs";

const alta = (id, extra = {}) => ({ id, ficha: { nombre: "Bar Inventado", sector: "restaurante", municipios: ["Sagunto"], contacto: { telefono: "+34 600 00 00 02", email: "bar@ejemplo.invalid" }, ...extra } });
const cobrado = { estado: "aceptado", cobro: { pagos: { anticipo: { fecha: "2026-12-28", importe: 30190 } } } };

test("pasa solo lo aceptado con anticipo, con el formato de Comercial", () => {
  const altas = [alta("a"), alta("b"), alta("c")];
  const { filas, fuera } = filasComercial(altas, { a: cobrado, b: { estado: "aceptado" }, c: { estado: "enviado" } });
  assert.deepEqual(filas.map((f) => f.id), ["a"]);
  assert.deepEqual(fuera.map((f) => f.id), ["b"]);
  const csv = csvComercial(filas);
  assert.ok(csv.startsWith("\ufeffnombre;telefono;actividad;municipio;email;fuente\r\n"));
  assert.match(csv, /Bar Inventado;600000002;Hostelería;Sagunto;bar@ejemplo\.invalid;web/);
});

test("--todas incluye las aceptadas sin anticipo", () => {
  const { filas } = filasComercial([alta("b")], { b: { estado: "aceptado" } }, { todas: true });
  assert.equal(filas.length, 1);
});

test("sin teléfono válido o sin municipio no pasa y dice por qué", () => {
  const { filas, fuera } = filasComercial([alta("x", { contacto: { telefono: "12345" }, municipios: [] })], { x: cobrado });
  assert.equal(filas.length, 0);
  assert.match(fuera[0].motivo, /teléfono válido, municipio/);
});

test("teléfonos y celdas seguras", () => {
  assert.equal(telefonoComercial("0034 912.345.678"), "912345678");
  assert.equal(telefonoComercial("500000000"), "");
  assert.equal(celda("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(celda('Bar "La; Marina"'), '"Bar ""La; Marina"""');
});
