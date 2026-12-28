// Recorrido de demostración del cobro por Stripe SIMULADO, con tres clientes inventados.
//
//   node scripts/alta/stripe-demo.mjs SALIDA.html
//
// Crea las altas en una carpeta temporal con el flujo real (cli.mjs + seguimiento.mjs), aplica eventos
// de Stripe inventados y firmados con un secreto de usar y tirar, y escribe una página para el móvil
// con lo que pasa en cada paso. No llama a Stripe ni a Netlify y no envía nada.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { procesar } from "./cli.mjs";
import { guardarEstado, leerAltas, leerEstado, marcar } from "./seguimiento.mjs";
import { filasComercial, csvComercial } from "./comercial.mjs";
import { aplicarEvento, apuntarAviso, aUnix, cuota, eventoPrueba, firmar, revisarImpagos, sesionCheckout, suspender, verificarFirma } from "./stripe-simulado.mjs";

const salida = process.argv[2];
if (!salida) { console.error("Uso: node scripts/alta/stripe-demo.mjs SALIDA.html"); process.exit(1); }

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stripe-demo-"));
const secreto = "whsec_demo_" + crypto.randomBytes(16).toString("hex"); // de usar y tirar
const clientes = [
  { nombre: "Taller Ficticio Uno", telefono: "600000001", email: "uno@example.com", ciudad: "Sagunto", plan: "IDEARK Start", privacidad: "aceptada", mensaje: "Taller mecánico" },
  { nombre: "Peluquería Ficticia Dos", telefono: "600000002", email: "dos@example.com", ciudad: "Puçol", plan: "IDEARK Start", privacidad: "aceptada", mensaje: "Peluquería" },
  { nombre: "Clínica Ficticia Tres", telefono: "600000003", email: "tres@example.com", ciudad: "Canet d'en Berenguer", plan: "IDEARK Business", privacidad: "aceptada", mensaje: "Clínica dental" },
];
const ids = procesar(clientes.map((data, i) => ({ id: `envio000${i + 1}`, form_name: "contacto-ideark", data })), dir, "2027-01-10").map((x) => x.id);
// Business es precio «desde»: hace falta el importe acordado por escrito (aquí, el mínimo publicado).
ids.forEach((id, i) => { marcar(dir, id, "enviado", "2027-01-10"); marcar(dir, id, "aceptado", "2027-01-12", clientes[i].plan === "IDEARK Business" ? { importe: "499" } : {}); });
const altas = leerAltas(dir);
const alta = (id) => altas.find((a) => a.id === id);
const nombre = (id) => alta(id).ficha?.nombre ?? id;

const filas = [];
const vistos = new Set();
let n = 0;
const eur = (c) => (c / 100).toLocaleString("es-ES", { minimumFractionDigits: 2 }) + " €";
function paso(fecha, quien, que, fn) { filas.push({ fecha, quien, que, ...fn() }); }

function evento(id, type, fecha, object) {
  const e = eventoPrueba(++n, type, fecha, object);
  const cuerpo = JSON.stringify(e);
  const t = aUnix(fecha) + 60;
  const motivo = verificarFirma(cuerpo, firmar(cuerpo, secreto, t), secreto, t + 5);
  if (motivo) throw new Error(motivo);
  const r = aplicarEvento(leerEstado(dir), JSON.parse(cuerpo), vistos);
  guardarEstado(dir, r.estado);
  return { resultado: r.resultado, accion: r.acciones.map((a) => a.texto.replace(`${id}: `, "")).join(" · ") || "—" };
}
function checkout(id, tramo, fecha) {
  const r = leerEstado(dir)[id];
  const { sesion, total, problemas } = sesionCheckout(alta(id), r, tramo);
  if (problemas) throw new Error(problemas.join("; "));
  return evento(id, "checkout.session.completed", fecha, { id: `cs_sim_${n}`, payment_status: "paid", amount_total: total, client_reference_id: id, metadata: sesion.metadata, ...(tramo === "final" ? { subscription: `sub_sim_${id}` } : {}) });
}

for (const id of ids) paso("12/01", nombre(id), `Paga el anticipo con tarjeta (${eur(leerEstado(dir)[id].cobro.anticipo)})`, () => checkout(id, "anticipo", "2027-01-12"));
const { filas: comercial } = filasComercial(altas, leerEstado(dir));
paso("12/01", "Ideark", `Paso a Comercial: ${comercial.length} fichas en el CSV de siempre`, () => ({ resultado: "csv", accion: comercial.map((f) => `${f.nombre} · ${f.actividad} · ${f.municipio}`).join(" · ") }));
for (const id of ids) {
  marcar(dir, id, "terminado", "2027-01-26");
  const r = leerEstado(dir)[id];
  paso("27/01", nombre(id), `Paga el final (${eur(r.cobro.final)}) y la primera cuota (${eur(cuota(alta(id).plan))})`, () => checkout(id, "final", "2027-01-27"));
  marcar(dir, id, "publicado", "2027-01-28");
}
const [a, b, c] = ids;
const sub = (id) => `sub_sim_${id}`;
paso("10/02", nombre(c), "Pide la baja (sin permanencia)", () => evento(c, "customer.subscription.updated", "2027-02-10", { id: sub(c), cancel_at_period_end: true, current_period_end: aUnix("2027-02-27") }));
paso("27/02", nombre(a), "Cuota de febrero cobrada", () => evento(a, "invoice.paid", "2027-02-27", { subscription: sub(a), billing_reason: "subscription_cycle", amount_paid: cuota(alta(a).plan) }));
paso("27/02", nombre(b), "Falla la cuota de febrero", () => evento(b, "invoice.payment_failed", "2027-02-27", { subscription: sub(b), amount_due: cuota(alta(b).plan) }));
paso("27/02", nombre(c), "Fin del periodo pagado", () => evento(c, "customer.subscription.deleted", "2027-02-27", { id: sub(c) }));
paso("28/02", "Ideark", `Avisa por escrito a ${nombre(b)} (se apunta, no se envía nada desde aquí)`, () => { guardarEstado(dir, apuntarAviso(leerEstado(dir), b, "2027-02-28")); return { resultado: "aviso", accion: revisarImpagos(leerEstado(dir), "2027-03-01")[0].texto }; });
paso("10/03", "Ideark", "¿Se puede suspender ya?", () => { try { suspender(leerEstado(dir), b, "2027-03-10"); return { resultado: "ERROR", accion: "" }; } catch (e) { return { resultado: "no", accion: e.message.replace(`«${b}» `, "") }; } });
paso("15/03", "Ideark", "Pasados 15 días desde el aviso: suspende", () => { guardarEstado(dir, suspender(leerEstado(dir), b, "2027-03-15")); return { resultado: "suspendida", accion: "despublicar hasta que pague" }; });
paso("16/03", nombre(b), "Paga la cuota pendiente", () => evento(b, "invoice.paid", "2027-03-16", { subscription: sub(b), billing_reason: "subscription_cycle", amount_paid: cuota(alta(b).plan) }));
const repetido = eventoPrueba(1, "checkout.session.completed", "2027-01-12", {});
paso("—", "Stripe", "Reenvía un evento ya recibido", () => ({ resultado: aplicarEvento(leerEstado(dir), repetido, vistos).resultado, accion: "no se apunta dos veces" }));
paso("—", "Alguien", "Manda un aviso con la firma mal", () => ({ resultado: verificarFirma("{}", firmar("{}", "otro", 1800000000), secreto, 1800000000) ?? "aceptado", accion: "se rechaza antes de leerlo" }));

const estadoFinal = leerEstado(dir);
const resumen = ids.map((id) => { const s = estadoFinal[id].cobro.suscripcion; return `${nombre(id)}: ${s.estado}, ${s.cuotas.length} cuota(s) cobradas${s.exportarHasta ? `, exportar hasta ${s.exportarHasta}` : ""}`; });
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Stripe simulado · IDEARK Web</title><style>
body{font:15px/1.45 system-ui,sans-serif;margin:0;padding:16px;background:#f6f7f9;color:#14171f}
h1{font-size:1.25rem;margin:0 0 4px}.sim{background:#fff3cd;border:1px solid #e0c060;border-radius:8px;padding:8px 10px;margin:10px 0;font-weight:600}
.p{background:#fff;border-radius:10px;padding:10px 12px;margin:8px 0;box-shadow:0 1px 2px #0001}
.f{color:#667;font-size:.8rem}.q{font-weight:600}.r{display:inline-block;font-size:.75rem;background:#e8eefc;color:#1d3f9a;border-radius:99px;padding:1px 8px;margin-top:4px}
.a{font-size:.85rem;color:#334;margin-top:3px}ul{padding-left:18px}</style></head><body>
<h1>Cobro con tarjeta · alta + cuota</h1><div class="f">IDEARK Web · recorrido de prueba generado por scripts/alta/stripe-demo.mjs</div>
<div class="sim">SIMULADO: clientes, importes de prueba y eventos inventados. Sin cuenta de Stripe, sin claves, sin cobros ni envíos.</div>
${filas.map((p) => `<div class="p"><div class="f">${esc(p.fecha)} · ${esc(p.quien)}</div><div class="q">${esc(p.que)}</div><span class="r">${esc(p.resultado)}</span><div class="a">${esc(p.accion)}</div></div>`).join("\n")}
<div class="p"><div class="q">Estado final</div><ul>${resumen.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
<div class="f">Importes con IVA del 21 %. Comisiones de Stripe, Stripe Tax y factura de cada cobro: PENDIENTE DE VERIFICAR.</div></div>
</body></html>`;
fs.writeFileSync(salida, html);
fs.writeFileSync(salida.replace(/\.html$/, "") + "-comercial.csv", csvComercial(comercial));
console.log(filas.map((p) => `${p.fecha}\t${p.quien}\t${p.que}\t→ ${p.resultado}\t${p.accion}`).join("\n"));
console.log(resumen.join("\n"));
fs.rmSync(dir, { recursive: true, force: true });
