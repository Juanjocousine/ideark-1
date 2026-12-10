const paginas = ["/", "/planes", "/plan-web", "/plan-pro", "/plan-premium", "/business", "/soluciones", "/soluciones-empresariales", "/contratar", "/mantenimiento", "/comparativa-modelos", "/kit-lanzamiento", "/preguntas-frecuentes", "/web-y-ecommerce", "/automatizacion", "/inteligencia-artificial", "/apps-y-software", "/crecimiento", "/cloud-y-saas", "/maqueta-corporativa", "/catalogo-propuesta", "/paquetes-sectores", "/venta-cruzada", "/informe-sincronizacion"];
const vistos = new Set();
const rotos = [];
for (const pagina of paginas) {
  const respuesta = await fetch("http://127.0.0.1:5193" + pagina);
  const html = await respuesta.text();
  if (!respuesta.ok) rotos.push(pagina + " " + respuesta.status);
  const hrefs = [];
  const re = /href="(\/[^"#?]*)/g;
  let hallazgo;
  while ((hallazgo = re.exec(html))) hrefs.push(hallazgo[1]);
  for (const href of hrefs) {
    if (!href || vistos.has(href)) continue;
    vistos.add(href);
    const destino = await fetch("http://127.0.0.1:5193" + href);
    if (!destino.ok) rotos.push(pagina + " -> " + href + " " + destino.status);
  }
}
console.log("enlaces revisados " + vistos.size);
console.log(rotos.length ? rotos.join("\n") : "sin rotos");
if (rotos.length) process.exit(1);
