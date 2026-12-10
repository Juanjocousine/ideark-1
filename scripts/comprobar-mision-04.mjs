import { readFileSync } from "node:fs";

let fallos = 0;
function espera(condicion, mensaje) {
  if (!condicion) {
    fallos += 1;
    console.error("FALLO " + mensaje);
  }
}
function leer(ruta) {
  return readFileSync(new URL(ruta, import.meta.url), "utf8");
}

const oferta = leer("../js/oferta.js");
espera(oferta.includes('businessMes: "49 €"') && oferta.includes('premiumMes: "69 €"'), "los precios del código no cambian");
const catalogo = leer("../catalogo-propuesta.html");
espera(catalogo.includes("No aprobado") && catalogo.includes("1.490 €") && catalogo.includes("1.990 €"), "la hipótesis corrige tienda y CRM");
const maqueta = leer("../maqueta-corporativa.html");
["Web y ecommerce", "Automatización", "Inteligencia artificial", "Apps y software", "Crecimiento", "Cloud y SaaS", "Mira cómo quedaría tu web antes de pagar."].forEach(function (texto) {
  espera(maqueta.includes(texto), "maqueta contiene " + texto);
});
espera(leer("../index.html").includes("<h1>Mira cómo quedaría tu web antes de pagar.</h1>"), "la portada publicada no se ha sustituido");
espera(leer("../robots.txt").includes("Disallow: /maqueta-corporativa"), "la maqueta no se indexa");

if (fallos) {
  console.error(fallos + " fallos");
  process.exit(1);
}
console.log("Comprobaciones de la misión 04 en orden.");
