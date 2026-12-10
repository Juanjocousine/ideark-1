import { abrirDemo, clasificarCambio, datosDemo, firmarDemo, secretoDemo } from "../netlify/functions/demo-comun.mjs";
import { readFileSync } from "node:fs";

process.env.IDEARK_DEMO_DEV = "local";
let fallos = 0;
function espera(condicion, mensaje) {
  if (!condicion) {
    fallos += 1;
    console.error("FALLO " + mensaje);
  }
}

const datos = datosDemo({ negocio: "Taller Llevant", sector: "taller", localidad: "Sagunto", servicios: ["Pre-ITV"] });
espera(datos && datos.negocio === "Taller Llevant", "ficha valida");
espera(datosDemo({ negocio: "Ana 600000000", sector: "taller", localidad: "Sagunto", servicios: ["Pre-ITV"] }) === null, "rechaza telefono");
const firmado = firmarDemo(datos, secretoDemo(), 1_700_000_000_000);
const abierto = abrirDemo(firmado.token, secretoDemo(), 1_700_000_000_000);
espera(abierto.ok, "token valido");
espera(!abrirDemo(firmado.token, secretoDemo(), firmado.exp + 1).ok, "token caducado");
espera(!abrirDemo(firmado.token + "x", secretoDemo(), 1_700_000_000_000).ok, "firma rota");
espera(clasificarCambio("Cambiar el horario del sábado", "start").dentro, "cambio dentro");
espera(!clasificarCambio("Quiero una tienda online", "start").dentro, "tienda fuera");
espera(!clasificarCambio("Nueva página de servicios", "start").dentro, "página nueva fuera");
espera(clasificarCambio("Cambiar el horario", "soluciones").cupo === 0, "soluciones sin cupo");

const planos = readFileSync(new URL("../planes.html", import.meta.url), "utf8");
["59 €", "49 €", "69 €", "199 €", "499 €", "590 €", "689 €", "1.189 €"].forEach(function (precio) {
  espera(planos.includes(precio), "planes contiene " + precio);
});
const prohibidos = ["la web sigue siendo tuya", "la web es tuya", "29 €/mes", "Reserva de 50 €"];
for (const archivo of ["planes.html", "plan-web.html", "plan-pro.html", "plan-premium.html", "business.html", "index.html"]) {
  const texto = readFileSync(new URL("../" + archivo, import.meta.url), "utf8");
  prohibidos.forEach(function (frase) {
    espera(!texto.includes(frase), archivo + " no debe decir " + frase);
  });
}
const web = readFileSync(new URL("../plan-web.html", import.meta.url), "utf8");
espera(web.includes('"price":"59"') && web.includes('"price":"0"'), "json-ld de Start");
espera(!web.includes('"price": "29"') && !web.includes('"price":"29"'), "json-ld sin 29");

if (fallos) {
  console.error(fallos + " fallos");
  process.exit(1);
}
console.log("Comprobaciones de oferta en orden.");
