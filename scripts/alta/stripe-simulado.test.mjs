// Stripe alta + cuota, solo simulado. Datos y eventos inventados; ningún secreto real.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { procesar } from "./cli.mjs";
import { guardarEstado, leerAltas, leerEstado, marcar } from "./seguimiento.mjs";
import { filasComercial } from "./comercial.mjs";
import { aplicarEvento, apuntarAviso, aUnix, cuota, eventoPrueba, firmar, mesSiguiente, revisarImpagos, sesionCheckout, suspender, verificarFirma } from "./stripe-simulado.mjs";

const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "IDEARK Start", privacidad: "aceptada", mensaje: "Tengo un taller mecánico" };
const SECRETO = "whsec_prueba_" + "x".repeat(24); // inventado, solo para firmar en la prueba

function aceptada() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stripe-sim-"));
  const [{ id }] = procesar([{ id: "envio0001", form_name: "contacto-ideark", data: base }], dir, "2027-01-10");
  marcar(dir, id, "enviado", "2027-01-10");
  marcar(dir, id, "aceptado", "2027-01-12");
  return { dir, id, alta: leerAltas(dir).find((a) => a.id === id) };
}
let n = 0;
const ev = (type, fecha, object) => eventoPrueba(++n, type, fecha, object);
const pagoAnticipo = (alta, r, fecha = "2027-01-12") => ev("checkout.session.completed", fecha, { id: "cs_sim_1", payment_status: "paid", amount_total: r.cobro.anticipo, client_reference_id: alta.id, metadata: sesionCheckout(alta, r, "anticipo").sesion.metadata });
const pagoFinal = (alta, r, fecha) => ev("checkout.session.completed", fecha, { id: "cs_sim_2", payment_status: "paid", subscription: "sub_sim_1", amount_total: r.cobro.final + cuota(alta.plan), client_reference_id: alta.id, metadata: sesionCheckout(alta, r, "final").sesion.metadata });

/** Recorrido común: aceptada → anticipo por Stripe → terminada → pago final + primera cuota. */
function publicable() {
  const { dir, id, alta } = aceptada();
  let estado = leerEstado(dir);
  ({ estado } = aplicarEvento(estado, pagoAnticipo(alta, estado[id])));
  guardarEstado(dir, estado);
  marcar(dir, id, "terminado", "2027-01-26");
  estado = leerEstado(dir);
  ({ estado } = aplicarEvento(estado, pagoFinal(alta, estado[id], "2027-01-27")));
  guardarEstado(dir, estado);
  return { dir, id, alta, estado };
}

test("cuotas publicadas con IVA: Start 39 → 47,19 €/mes y 390 → 471,90 €/año; Business 69 → 83,49 €", () => {
  assert.equal(cuota("IDEARK Start"), 4719);
  assert.equal(cuota("IDEARK Start", "anio"), 47190);
  assert.equal(cuota("IDEARK Business"), 8349);
  assert.equal(cuota("Plan inventado"), null);
});

test("Checkout del anticipo: modo pago, 120,40 € (50 % de 199 + IVA), modo prueba y metadatos de la referencia", () => {
  const { dir, id, alta } = aceptada();
  const r = leerEstado(dir)[id];
  const { sesion, total } = sesionCheckout(alta, r, "anticipo");
  assert.equal(sesion.mode, "payment");
  assert.equal(total, 12040);
  assert.equal(sesion.livemode, false);
  assert.deepEqual(sesion.metadata, { alta_id: id, referencia: r.cobro.referencia, tramo: "anticipo" });
});

test("el pago final no se pide sin anticipo ni con la web sin terminar", () => {
  const { dir, id, alta } = aceptada();
  const { problemas } = sesionCheckout(alta, leerEstado(dir)[id], "final");
  assert.ok(problemas.some((p) => /anticipo/.test(p)));
  assert.ok(problemas.some((p) => /terminada/.test(p)));
});

test("anticipo por Stripe → la ficha pasa a Comercial con el CSV de siempre; antes no", () => {
  const { dir, id, alta } = aceptada();
  let estado = leerEstado(dir);
  assert.equal(filasComercial([alta], estado).filas.length, 0);
  const res = aplicarEvento(estado, pagoAnticipo(alta, estado[id]));
  assert.equal(res.resultado, "anticipo");
  assert.equal(res.estado[id].cobro.pagos.anticipo.via, "stripe");
  assert.equal(estado[id].cobro.pagos.anticipo, undefined, "no toca el original");
  const { filas } = filasComercial([alta], res.estado);
  assert.equal(filas.length, 1);
  assert.equal(filas[0].municipio, "Sagunto");
});

test("evento repetido o en modo real no apunta nada dos veces", () => {
  const { dir, id, alta } = aceptada();
  const estado = leerEstado(dir);
  const e = pagoAnticipo(alta, estado[id]);
  const vistos = new Set();
  const a = aplicarEvento(estado, e, vistos);
  assert.equal(aplicarEvento(a.estado, e, vistos).resultado, "ya_procesado");
  assert.equal(aplicarEvento(estado, { ...e, id: "evt_otro", livemode: true }).resultado, "rechazado_modo_real");
});

test("importe o referencia que no cuadran quedan para revisar, sin apuntar", () => {
  const { dir, id, alta } = aceptada();
  const estado = leerEstado(dir);
  const e = pagoAnticipo(alta, estado[id]);
  e.data.object.amount_total -= 1;
  const r1 = aplicarEvento(estado, e);
  assert.equal(r1.resultado, "importe_distinto");
  assert.equal(r1.estado[id].cobro.pagos.anticipo, undefined);
  const e2 = pagoAnticipo(alta, estado[id]);
  e2.data.object.metadata = { ...e2.data.object.metadata, referencia: "IDK-ZZZZZZ" };
  assert.equal(aplicarEvento(estado, e2).resultado, "referencia_distinta");
});

test("pago final + primera cuota: se puede publicar y la cuota arranca ese día", () => {
  const { dir, id, estado } = publicable();
  const s = estado[id].cobro.suscripcion;
  assert.equal(estado[id].cobro.pagos.final.importe, estado[id].cobro.final);
  assert.equal(s.cuota, 4719);
  assert.equal(s.desde, "2027-01-27");
  assert.equal(s.hasta, "2027-02-27");
  assert.equal(marcar(dir, id, "publicado", "2027-01-28").publicado, "2027-01-28");
});

test("impago: sin aviso no se suspende; con aviso, solo pasados 15 días; al pagar se reactiva", () => {
  const { id, estado: e0 } = publicable();
  let { estado, acciones } = aplicarEvento(e0, ev("invoice.payment_failed", "2027-02-27", { subscription: "sub_sim_1", amount_due: 4719 }));
  assert.equal(acciones[0].tipo, "avisar");
  assert.equal(revisarImpagos(estado, "2027-06-01")[0].accion, "avisar");
  assert.throws(() => suspender(estado, id, "2027-06-01"), /aviso/);
  estado = apuntarAviso(estado, id, "2027-02-28");
  assert.equal(revisarImpagos(estado, "2027-03-14")[0].accion, "esperar");
  assert.throws(() => suspender(estado, id, "2027-03-14"));
  assert.equal(revisarImpagos(estado, "2027-03-15")[0].accion, "suspender");
  estado = suspender(estado, id, "2027-03-15");
  assert.equal(estado[id].cobro.suscripcion.estado, "suspendida");
  const pag = aplicarEvento(estado, ev("invoice.paid", "2027-03-16", { subscription: "sub_sim_1", billing_reason: "subscription_cycle", amount_paid: 4719 }));
  assert.equal(pag.acciones[0].tipo, "reactivar");
  assert.equal(pag.estado[id].cobro.suscripcion.estado, "activa");
  assert.equal(pag.estado[id].cobro.suscripcion.impago, undefined);
});

test("baja: sigue publicada hasta fin de periodo, luego despublicar y 30 días para exportar", () => {
  const { id, estado: e0 } = publicable();
  let r = aplicarEvento(e0, ev("customer.subscription.updated", "2027-02-10", { id: "sub_sim_1", cancel_at_period_end: true, current_period_end: aUnix("2027-02-27") }));
  assert.equal(r.resultado, "baja_pedida");
  assert.equal(r.estado[id].cobro.suscripcion.baja.efectiva, "2027-02-27");
  r = aplicarEvento(r.estado, ev("customer.subscription.deleted", "2027-02-27", { id: "sub_sim_1" }));
  assert.equal(r.acciones[0].tipo, "despublicar");
  assert.equal(r.estado[id].cobro.suscripcion.exportarHasta, "2027-03-29");
});

test("firma Stripe-Signature: vale la buena; caducada, alterada o sin secreto, no", () => {
  const cuerpo = JSON.stringify({ id: "evt_sim_x" });
  const t = 1800000000;
  const cab = firmar(cuerpo, SECRETO, t);
  assert.equal(verificarFirma(cuerpo, cab, SECRETO, t + 10), null);
  assert.match(verificarFirma(cuerpo, cab, SECRETO, t + 301), /caducada/);
  assert.match(verificarFirma(cuerpo + " ", cab, SECRETO, t), /no válida/);
  assert.match(verificarFirma(cuerpo, cab, "", t), /secreto/);
});

test("cuota en fin de mes no se salta febrero", () => {
  assert.equal(mesSiguiente("2027-01-31"), "2027-02-28");
  assert.equal(mesSiguiente("2027-01-27", "anio"), "2028-01-27");
});
