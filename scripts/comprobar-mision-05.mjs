import { readFileSync } from "node:fs";
let fallos = 0;
function espera(condicion, mensaje) {
  if (!condicion) { fallos += 1; console.error("FALLO " + mensaje); }
}
function leer(ruta) { return readFileSync(new URL(ruta, import.meta.url), "utf8"); }
const oferta = leer("../js/oferta.js");
espera(oferta.includes('businessMes: "49 €"') && oferta.includes('premiumMes: "69 €"'), "los precios del código no cambian");
const portada = leer("../index.html");
espera(portada.includes("<h1>Mira cómo quedaría tu web antes de pagar.</h1>"), "la portada publicada sigue igual");
const maqueta = leer("../maqueta-corporativa.html");
["Web y ecommerce", "Automatización", "Inteligencia artificial", "Apps y software", "Crecimiento", "Cloud y SaaS", "Recorrido A", "Recorrido B", "Plantillas, no clientes"].forEach(function (texto) {
  espera(maqueta.includes(texto), "maqueta contiene " + texto);
});
espera(maqueta.includes("No hay testimonios") && !maqueta.includes("Manicar"), "la maqueta no presenta casos privados ni opiniones inventadas");
const catalogo = leer("../catalogo-propuesta.html");
espera(catalogo.includes("No aprobado") && catalogo.includes("1.500 €") && catalogo.includes("1.700 €") && catalogo.includes("29,6 %"), "el catálogo marca los suelos y el alta de Business");
espera(leer("../solucion-integral.html").includes('name="contacto-ideark"'), "el recorrido B reutiliza el formulario de contacto");
espera(leer("../robots.txt").includes("Disallow: /maqueta-corporativa"), "la candidata no se indexa");
if (fallos) { console.error(fallos + " fallos"); process.exit(1); }
console.log("Comprobaciones de la misión 05 en orden.");
