import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLANES, paginasDe, rentabilidad, textoPresupuesto, euros } from "./comun.mjs";
import { SECTORES } from "./sectores.mjs";
import { generarSitio } from "./generar.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const base = path.join(root, "interno", "fabrica");
const catalogo = path.join(base, "catalogo");
const salida = path.join(base, "salida");
const copias = path.join(base, "copias");

const MUNICIPIOS = ["Sagunto", "Canet d'en Berenguer", "Faura", "Puerto de Sagunto", "Gilet", "Petrés"];

const NOMBRES = [
  "Taller Llevant", "Estudio Nácar", "Casa Llum", "Reformas Nord", "Dental Mar Blau",
  "Veterinaria Rial", "Eléctrica Fosca", "Fontanería Clara", "Jardines Humit", "Cases del Palau",
  "Casa Vora Mar", "Bufete Serra", "Fisio Calma", "Forn de la Plaça", "Autoescuela Raval"
];

function fichaCatalogo(idSector, i) {
  const plan = i < 8 ? "IDEARK Start" : i < 13 ? "IDEARK Business" : "IDEARK Premium";
  return fichaBase({
    id: "catalogo-" + idSector,
    nombre: NOMBRES[i],
    sector: idSector,
    plan,
    demo: true
  }, i);
}

function fichaBase(parcial, i) {
  const n = String(i + 1).padStart(2, "0");
  return {
    demo: true,
    ficticio: true,
    municipios: [MUNICIPIOS[i % MUNICIPIOS.length], MUNICIPIOS[(i + 1) % MUNICIPIOS.length]],
    contacto: {
      telefono: "600100" + n,
      email: `prueba${n}@example.com`,
      direccion: `Calle Ejemplo ${i + 1}, ${MUNICIPIOS[i % MUNICIPIOS.length]}`
    },
    legal: {
      titular: parcial.nombre,
      nif: "X0000000" + n,
      direccion: `Calle Ejemplo ${i + 1}`
    },
    seo: {
      titulo: `${parcial.nombre} · ${SECTORES[parcial.sector].actividad}`,
      descripcion: `${parcial.nombre} es un negocio ficticio de ${SECTORES[parcial.sector].actividad}.`
    },
    ...parcial
  };
}

export function fichasSimulacion() {
  const ids = Object.keys(SECTORES);
  const fichas = [];
  for (let i = 0; i < 50; i++) {
    const sector = ids[i % ids.length];
    const plan = i < 30 ? "IDEARK Start" : i < 45 ? "IDEARK Business" : "IDEARK Premium";
    const nombre = `Negocio Ficticio ${String(i + 1).padStart(2, "0")} ${SECTORES[sector].actividad.split(" ")[0]}`;
    fichas.push(fichaBase({
      id: `sim-${String(i + 1).padStart(2, "0")}`,
      nombre,
      sector,
      plan,
      demo: true
    }, i));
  }
  return fichas;
}

function leerHtml(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => ({
    f,
    html: fs.readFileSync(path.join(dir, f), "utf8")
  }));
}

export function validarDirectorio(dir, ficha) {
  const errores = [];
  const paginas = paginasDe(ficha.plan);
  for (const id of paginas) {
    const nombre = id === "index" ? "index.html" : id + ".html";
    if (!fs.existsSync(path.join(dir, nombre))) errores.push("falta " + nombre);
  }
  const archivos = leerHtml(dir);
  if (archivos.length !== paginas.length) errores.push("número de páginas " + archivos.length);
  for (const { f, html } of archivos) {
    const h1 = html.match(/<h1/g) || [];
    if (h1.length !== 1) errores.push(f + " tiene " + h1.length + " h1");
    if (!html.includes("noindex")) errores.push(f + " sin noindex");
    if (/data-netlify|44802710K|lorem ipsum/i.test(html)) errores.push(f + " contenido no permitido");
    if (f === "contacto.html" && !html.includes("No se ha enviado ningún dato")) errores.push("formulario sin aviso");
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    for (const href of links) {
      if (/^(https?:|tel:|mailto:|#|\/)/.test(href)) continue;
      const limpio = href.split("#")[0];
      const archivo = limpio === "./" || limpio === "" ? "index.html" : limpio;
      if (!fs.existsSync(path.join(dir, archivo))) errores.push(f + " enlace roto " + href);
    }
  }
  const todo = archivos.map((a) => a.html).join("\n");
  if (!todo.includes(ficha.nombre)) errores.push("no aparece el nombre");
  const sector = SECTORES[ficha.sector];
  if (!todo.includes(sector.servicios[0][0])) errores.push("falta el primer servicio");
  return errores;
}

function aislamiento(dirPadre, fichas) {
  const fallos = [];
  for (const ficha of fichas) {
    const dir = path.join(dirPadre, ficha.id);
    const html = leerHtml(dir).map((a) => a.html).join("\n");
    for (const otra of fichas) {
      if (otra.id === ficha.id) continue;
      if (html.includes(otra.nombre)) fallos.push(ficha.id + " contiene " + otra.nombre);
    }
  }
  return fallos;
}

function copiar(origen, destino) {
  fs.cpSync(origen, destino, { recursive: true });
}

function probarCopia(ficha) {
  const origen = path.join(salida, ficha.id);
  const copia = path.join(copias, ficha.id);
  const rota = path.join(copias, ficha.id + "-rota");
  fs.rmSync(copia, { recursive: true, force: true });
  fs.rmSync(rota, { recursive: true, force: true });
  copiar(origen, copia);
  copiar(origen, rota);
  fs.rmSync(path.join(rota, "index.html"));
  const antes = !fs.existsSync(path.join(rota, "index.html"));
  copiar(copia, rota);
  const despues = fs.existsSync(path.join(rota, "index.html"));
  return { antes, despues, ok: antes && despues };
}

function indiceCatalogo(fichas) {
  const cards = fichas.map((f) => `<a class="card" href="${f.id}/"><strong>${f.nombre}</strong><span>${SECTORES[f.sector].actividad}</span><span>${f.plan} · ${PLANES[f.plan].paginas} páginas</span></a>`).join("");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Catálogo de 15 sectores · local</title>
<style>body{margin:0;font:16px/1.5 "Segoe UI",sans-serif;background:#080c14;color:#e8edf5}main{width:min(1000px,calc(100% - 32px));margin:24px auto}a{color:inherit;text-decoration:none}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{display:grid;gap:4px;background:#111927;border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:16px}.card span{color:#8a96a8}@media(max-width:800px){.g{grid-template-columns:1fr}}</style></head>
<body><main><h1>Quince sectores</h1><p>Negocios ficticios. Cada uno enlaza al presupuesto de Ideark. Cada diseño cambia de composición, no solo de color.</p><div class="g">${cards}</div></main></body></html>`;
  fs.mkdirSync(catalogo, { recursive: true });
  fs.writeFileSync(path.join(catalogo, "index.html"), html, "utf8");
}

function limpiar(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

export function ejecutar() {
  const t0 = performance.now();
  limpiar(catalogo);
  const sectores = Object.keys(SECTORES);
  const fichasCat = sectores.map((id, i) => fichaCatalogo(id, i));
  const tiemposCat = [];
  for (const ficha of fichasCat) {
    const a = performance.now();
    generarSitio(ficha, path.join(catalogo, ficha.id));
    tiemposCat.push(performance.now() - a);
  }
  indiceCatalogo(fichasCat);
  fs.cpSync(catalogo, path.join(root, "demos", "muestras"), { recursive: true });
  const erroresCat = fichasCat.flatMap((f) => validarDirectorio(path.join(catalogo, f.id), f).map((e) => f.id + ": " + e));

  limpiar(salida);
  const fichas = fichasSimulacion();
  const clientes = [];
  const tSim0 = performance.now();
  for (const ficha of fichas) {
    const a = performance.now();
    generarSitio(ficha, path.join(salida, ficha.id));
    const ms = performance.now() - a;
    const horas = ficha.id === "sim-04" || ficha.id === "sim-12" ? PLANES[ficha.plan].horas + 1 : Math.round(PLANES[ficha.plan].horas * 0.6 * 4) / 4;
    const r = rentabilidad(ficha.plan, horas);
    const errores = validarDirectorio(path.join(salida, ficha.id), ficha);
    clientes.push({
      id: ficha.id,
      nombre: ficha.nombre,
      sector: ficha.sector,
      plan: ficha.plan,
      ms: Math.round(ms * 10) / 10,
      horas,
      margenAlta: Math.round(r.margenAlta * 1000) / 10,
      desviacion: r.desviacion,
      cuota: r.mes,
      minutos: r.minutosMes,
      errores,
      incidencia: ficha.id === "sim-09" ? "Faltan fotos. El reloj de horas no corre." : ""
    });
  }
  const msSim = performance.now() - tSim0;
  const ais = aislamiento(salida, fichas);
  const copia = probarCopia(fichas[0]);
  const facturacion = clientes.reduce((s, c) => s + c.cuota, 0);
  const minutos = clientes.reduce((s, c) => s + c.minutos, 0);
  const informe = {
    medido: true,
    nota: "Los milisegundos de generación están medidos en este ordenador. Los minutos de mantenimiento son la suma de los cupos aprobados, no un cronómetro de trabajo futuro. Las cuotas usan las tarifas aprobadas, sin IVA.",
    catalogo: { sitios: fichasCat.length, errores: erroresCat, msMedia: Math.round(tiemposCat.reduce((a, b) => a + b, 0) / tiemposCat.length) },
    simulacion: {
      sitios: clientes.length,
      msTotal: Math.round(msSim),
      msMedia: Math.round(msSim / clientes.length),
      errores: clientes.filter((c) => c.errores.length).length,
      enlacesRotos: clientes.reduce((s, c) => s + c.errores.filter((e) => e.includes("enlace")).length, 0),
      aislamiento: ais.length ? ais : "ok",
      copia,
      facturacionMensual: facturacion,
      minutosMantenimiento: minutos,
      horasMantenimiento: Math.round((minutos / 60) * 10) / 10,
      desviaciones: clientes.filter((c) => c.desviacion).map((c) => c.id),
      incidenciasAbiertas: clientes.filter((c) => c.incidencia).length
    },
    clientes,
    presupuestoEjemplo: textoPresupuesto(fichasCat[0]),
    msTotal: Math.round(performance.now() - t0)
  };
  fs.writeFileSync(path.join(base, "informe.json"), JSON.stringify(informe, null, 2), "utf8");
  fs.writeFileSync(path.join(catalogo, "..", "presupuesto-ejemplo.txt"), textoPresupuesto(fichasCat[0]), "utf8");
  return informe;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log("Uso: node scripts/fabrica/cli.mjs");
    console.log("Genera el catalogo de 15 sectores y 50 sitios ficticios.");
    console.log("--help muestra esta ayuda y no escribe archivos.");
    process.exit(0);
  }

  const informe = ejecutar();
  const s = informe.simulacion;
  console.log(JSON.stringify({
    catalogoErrores: informe.catalogo.errores.length,
    sitios: s.sitios,
    msTotal: s.msTotal,
    msMedia: s.msMedia,
    errores: s.errores,
    enlacesRotos: s.enlacesRotos,
    aislamiento: s.aislamiento,
    copia: s.copia,
    facturacion: euros(s.facturacionMensual),
    horasMantenimiento: s.horasMantenimiento,
    desviaciones: s.desviaciones
  }, null, 2));
  if (informe.catalogo.errores.length || s.errores || s.enlacesRotos || s.aislamiento !== "ok" || !s.copia.ok) process.exit(1);
}
