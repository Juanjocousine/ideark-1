import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generarSitio } from "./generar.mjs";
import { validarDirectorio } from "./cli.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const destino = path.join(root, "demos", "encargos");

const fichas = [
  {
    id: "encargo-roda",
    nombre: "Taller Roda",
    sector: "taller",
    plan: "IDEARK Start",
    demo: true,
    colores: { ac: "#e2b340" },
    municipios: ["Sagunto", "Puerto de Sagunto"],
    servicios: [
      { nombre: "Revisión de gasolina y diésel", detalle: "Aceite, filtros y los puntos del libro. Se enseña la pieza usada.", precio: "desde 95 €" },
      { nombre: "Frenos", detalle: "Pastillas y discos con el precio escrito antes de desmontar.", precio: "a consultar" },
      { nombre: "Pre-ITV", detalle: "Luces, frenos y humos. No se promete el apto de la estación.", precio: "desde 49 €" },
      { nombre: "Diagnosis", detalle: "Lectura del testigo y explicación en claro. El aviso no es la reparación.", precio: "desde 39 €" }
    ],
    contacto: { telefono: "600200001", email: "roda@example.com", direccion: "Calle Ejemplo 12, Sagunto" },
    legal: { titular: "Taller Roda", nif: "X00020001", direccion: "Calle Ejemplo 12, Sagunto" },
    seo: { titulo: "Taller Roda · Mecánica en Sagunto", descripcion: "Taller Roda es un negocio ficticio. Revisión, frenos y pre-ITV en Sagunto, con precio antes de empezar." }
  },
  {
    id: "encargo-brisa",
    nombre: "Salón Brisa",
    sector: "peluqueria",
    plan: "IDEARK Start",
    demo: true,
    colores: { ac: "#9a4a55" },
    municipios: ["Burriana", "Vila-real"],
    servicios: [
      { nombre: "Corte mujer", detalle: "Se acuerda el largo antes de sentarse. Incluye lavado y secado.", precio: "desde 24 €" },
      { nombre: "Corte hombre", detalle: "Corte y arreglo de barba corta si se pide en la misma cita.", precio: "desde 14 €" },
      { nombre: "Color", detalle: "Raíz o mechas. El tiempo se dice al reservar, no al llegar.", precio: "desde 42 €" },
      { nombre: "Peinado", detalle: "Recogido con cita previa. No se bloquea el salón entero.", precio: "desde 28 €" }
    ],
    contacto: { telefono: "600200002", email: "brisa@example.com", direccion: "Calle Ejemplo 4, Burriana" },
    legal: { titular: "Salón Brisa", nif: "X00020002", direccion: "Calle Ejemplo 4, Burriana" },
    seo: { titulo: "Salón Brisa · Peluquería en Burriana", descripcion: "Salón Brisa es un negocio ficticio. Corte, color y peinado en Burriana, con cita." }
  },
  {
    id: "encargo-moll",
    nombre: "Bar El Moll",
    sector: "restaurante",
    plan: "IDEARK Business",
    demo: true,
    colores: { ac: "#d86a32" },
    municipios: ["Vinaròs", "Benicarló"],
    servicios: [
      { nombre: "Menú del día", detalle: "De lunes a viernes. Cambia por la mañana y no incluye bebida.", precio: "13,50 €" },
      { nombre: "Arroz", detalle: "Para comer en el local, encargado el día antes. No hay domicilio.", precio: "desde 18 €" },
      { nombre: "Tapas de noche", detalle: "Raciones hasta la hora de cocina publicada.", precio: "desde 6 €" },
      { nombre: "Grupo", detalle: "Más de ocho personas se avisa con un día. La mesa lleva un nombre.", precio: "a consultar" }
    ],
    contacto: { telefono: "600200003", email: "moll@example.com", direccion: "Plaza Ejemplo 1, Vinaròs" },
    legal: { titular: "Bar El Moll", nif: "X00020003", direccion: "Plaza Ejemplo 1, Vinaròs" },
    seo: { titulo: "Bar El Moll · Restaurante en Vinaròs", descripcion: "Bar El Moll es un negocio ficticio. Menú, arroz y tapas en Vinaròs." }
  },
  {
    id: "encargo-ull",
    nombre: "Reformas Ull",
    sector: "reformas",
    plan: "IDEARK Start",
    demo: true,
    colores: { ac: "#d4923c" },
    municipios: ["Llíria", "Benaguasil"],
    servicios: [
      { nombre: "Baño", detalle: "Plato, sanitarios y alicatado de la zona mojada. Se visita antes de cerrar precio.", precio: "desde 1.900 €" },
      { nombre: "Cocina", detalle: "Muebles y tomas. El electrodoméstico lo trae quien encarga, si no se pacta.", precio: "a consultar" },
      { nombre: "Avería", detalle: "Fuga o enchufe. Se dice la hora y si hay desplazamiento.", precio: "salida 40 €" },
      { nombre: "Solado", detalle: "Una estancia pequeña. Una obra de vivienda completa no entra en este plan.", precio: "a consultar" }
    ],
    contacto: { telefono: "600200004", email: "ull@example.com", direccion: "Avenida Ejemplo 8, Llíria" },
    legal: { titular: "Reformas Ull", nif: "X00020004", direccion: "Avenida Ejemplo 8, Llíria" },
    seo: { titulo: "Reformas Ull · Baños y averías en Llíria", descripcion: "Reformas Ull es un negocio ficticio. Baño, cocina y avería en Llíria, con visita antes del precio." }
  },
  {
    id: "encargo-nord",
    nombre: "Consulta Nord",
    sector: "clinica",
    plan: "IDEARK Business",
    demo: true,
    colores: { ac: "#1a6f80" },
    municipios: ["Ontinyent", "Albaida"],
    servicios: [
      { nombre: "Primera visita", detalle: "Se escucha el motivo y se dice si el caso entra. No se diagnostica por mensaje.", precio: "desde 45 €" },
      { nombre: "Revisión", detalle: "Control de un tratamiento ya empezado.", precio: "desde 32 €" },
      { nombre: "Higiene", detalle: "Cita con hora. El precio sanitario lo confirma la consulta.", precio: "desde 48 €" },
      { nombre: "Hueco de dolor", detalle: "El mismo día si la agenda lo permite. No es una guardia.", precio: "a consultar" }
    ],
    contacto: { telefono: "600200005", email: "nord@example.com", direccion: "Calle Ejemplo 3, Ontinyent" },
    legal: { titular: "Consulta Nord", nif: "X00020005", direccion: "Calle Ejemplo 3, Ontinyent" },
    seo: { titulo: "Consulta Nord · Visitas en Ontinyent", descripcion: "Consulta Nord es un negocio ficticio. Primera visita y revisión en Ontinyent. No se envían datos de salud." }
  }
];

const t0 = Date.now();
fs.mkdirSync(destino, { recursive: true });
const encargos = fichas.map((ficha) => {
  const a = performance.now();
  generarSitio(ficha, path.join(destino, ficha.id));
  const ms = Math.round(performance.now() - a);
  const errores = validarDirectorio(path.join(destino, ficha.id), ficha);
  return { id: ficha.id, nombre: ficha.nombre, plan: ficha.plan, sector: ficha.sector, msGeneracion: ms, errores };
});
const informe = {
  medido: true,
  inicio: new Date(t0).toISOString(),
  finGeneracion: new Date().toISOString(),
  msGeneracionTotal: Date.now() - t0,
  nota: "msGeneracion es el reloj de escribir los archivos. El tiempo de personalización y de revisión se añade al cerrar la lectura en el navegador.",
  encargos
};
fs.writeFileSync(path.join(root, "interno", "fabrica", "tiempos-encargos.json"), JSON.stringify(informe, null, 2));
console.log(JSON.stringify(informe, null, 2));
if (encargos.some((e) => e.errores.length)) process.exit(1);
