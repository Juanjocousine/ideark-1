import { readFileSync } from "node:fs";
import { abrirDemo, firmarDemo, htmlDemo, secretoDemo } from "../netlify/functions/demo-comun.mjs";
import { almacenVacio, consultar, registrar } from "../netlify/functions/mantenimiento-nucleo.mjs";
import { handler as pago } from "../netlify/functions/pago-prueba.mjs";

process.env.IDEARK_DEMO_DEV = "local";
delete process.env.STRIPE_SECRET_KEY;
let fallos = 0;
function espera(condicion, mensaje) {
  if (!condicion) {
    fallos += 1;
    console.error("FALLO " + mensaje);
  }
}

const secreto = secretoDemo();
const ficha = { negocio: "Taller Llevant", sector: "taller", localidad: "Sagunto", servicios: ["Pre-ITV"] };
const inicio = performance.now();
let token = "";
for (let i = 0; i < 50; i += 1) {
  const firmado = firmarDemo(ficha, secreto, 1_700_000_000_000);
  htmlDemo(Object.assign({ exp: firmado.exp }, ficha));
  token = firmado.token;
}
const media = (performance.now() - inicio) / 50;
espera(media < 20, "la portada de demo tarda " + media.toFixed(2) + " ms");
const abierto = abrirDemo(token, secreto, 1_700_000_000_000);
espera(abierto.ok && abierto.datos.id, "el enlace lleva un id");
espera(!abrirDemo(token, secreto, 1_700_000_000_000, new Set([abierto.datos.id])).ok, "un id revocado no abre");

const almacen = almacenVacio();
const enero = Date.UTC(2026, 0, 15);
const primero = registrar(almacen, { codigo: "IDEARK-0000", plan: "start", cambio: "Cambiar el teléfono de la portada" }, enero);
const repetido = registrar(almacen, { codigo: "IDEARK-0000", plan: "start", cambio: "Cambiar el teléfono de la portada" }, enero + 1000);
const extra = registrar(almacen, { codigo: "IDEARK-0000", plan: "start", cambio: "Cambiar el horario del sábado" }, enero + 2000);
const fuera = registrar(almacen, { codigo: "IDEARK-0000", plan: "start", cambio: "Quiero una tienda online", minutos: 40 }, enero + 3000);
espera(primero.estado === "incluido" && primero.usados === 1 && primero.minutosMes === 15, "el primero consume un cambio");
espera(repetido.duplicada && repetido.usados === 1, "la repetición no consume otro");
espera(extra.estado === "sin-cupo" && extra.usados === 1, "sin cupo no descuenta");
espera(fuera.estado === "presupuesto" && fuera.minutosMes === 55, "la tienda se presupuesta y suma minutos");
const febrero = registrar(almacen, { codigo: "IDEARK-0000", plan: "start", cambio: "Cambiar el teléfono de la portada" }, Date.UTC(2026, 1, 2));
espera(febrero.estado === "incluido" && febrero.usados === 1, "el mes nuevo reinicia el cupo");
const vista = consultar(almacen, "IDEARK-0000", Date.UTC(2026, 0, 20));
espera(vista.solicitudes.length === 3 && vista.excesivo === false, "enero conserva el historial");
const pesado = registrar(almacenVacio(), { codigo: "IDEARK-0001", plan: "premium", cambio: "Sustituir la foto de portada", minutos: 60 }, enero);
espera(pesado.excesivo, "sesenta minutos marcan mantenimiento excesivo");

const cobro = await pago({ httpMethod: "POST", body: JSON.stringify({ simular: true, id: "evt-prueba-1", tipo: "invoice.paid", plan: "start", periodo: "mes", importe: 59 }) });
const otra = await pago({ httpMethod: "POST", body: JSON.stringify({ simular: true, id: "evt-prueba-1", tipo: "invoice.paid", plan: "start", periodo: "mes", importe: 59 }) });
const cuerpo = JSON.parse(cobro.body);
const cuerpo2 = JSON.parse(otra.body);
espera(cobro.statusCode === 200 && cuerpo.simulado === true && cuerpo.cobroReal === false && cuerpo.duplicado === false, "el cobro simulado no es real");
espera(cuerpo2.duplicado === true && cuerpo2.id === "evt-prueba-1", "el mismo evento no se registra dos veces");
const sinClave = await pago({ httpMethod: "GET", body: "" });
espera(sinClave.statusCode === 501 && JSON.parse(sinClave.body).cobroReal === false, "sin clave no hay cobro");

const oferta = readFileSync(new URL("../js/oferta.js", import.meta.url), "utf8");
espera(oferta.includes("businessMes: \"49 €\"") && oferta.includes("premiumMes: \"69 €\""), "los precios del código no cambian");
const comparativa = readFileSync(new URL("../comparativa-modelos.html", import.meta.url), "utf8");
espera(comparativa.includes("no sustituye") && comparativa.includes("889 €") && comparativa.includes("1.489 €"), "la comparativa deja el modelo en estudio aparte");

if (fallos) {
  console.error(fallos + " fallos");
  process.exit(1);
}
console.log("Comprobaciones de la misión 03 en orden. Demo media " + media.toFixed(2) + " ms.");
