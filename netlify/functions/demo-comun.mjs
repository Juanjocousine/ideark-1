import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const sectores = new Set(["peluqueria", "taller", "restaurante", "clinica", "abogados", "guarderia", "oficio"]);

const acentos = {
  peluqueria: ["#8d6e63", "Peluquería"],
  taller: ["#1f3a5f", "Taller"],
  restaurante: ["#6b2d3c", "Restaurante"],
  clinica: ["#0f6e6e", "Clínica"],
  abogados: ["#1c2331", "Despacho"],
  guarderia: ["#2f6f4e", "Escuela infantil"],
  oficio: ["#143d2e", "Oficio"]
};

export function secretoDemo() {
  const valor = process.env.IDEARK_DEMO_TOKEN_SECRET || "";
  if (valor.length >= 32) return valor;
  if (process.env.IDEARK_DEMO_DEV === "local") return "ideark-demo-local-solo-pruebas-32bytes";
  return "";
}

export function firmarDemo(datos, secreto, ahora = Date.now()) {
  const cuerpo = Buffer.from(JSON.stringify({
    v: 1,
    id: randomBytes(8).toString("hex"),
    negocio: datos.negocio,
    sector: datos.sector,
    localidad: datos.localidad,
    servicios: datos.servicios,
    exp: ahora + 7 * 24 * 60 * 60 * 1000
  })).toString("base64url");
  const firma = createHmac("sha256", secreto).update(cuerpo).digest("base64url");
  return { token: cuerpo + "." + firma, exp: ahora + 7 * 24 * 60 * 60 * 1000 };
}

export function abrirDemo(token, secreto, ahora = Date.now(), revocados) {
  if (!secreto || typeof token !== "string" || token.length > 2500 || !token.includes(".")) {
    return { ok: false, motivo: "token" };
  }
  const punto = token.indexOf(".");
  const cuerpo = token.slice(0, punto);
  const firma = token.slice(punto + 1);
  const esperada = createHmac("sha256", secreto).update(cuerpo).digest("base64url");
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, motivo: "firma" };
  let datos;
  try { datos = JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8")); }
  catch (e) { return { ok: false, motivo: "token" }; }
  if (!datos || typeof datos.exp !== "number" || datos.exp < ahora) return { ok: false, motivo: "caducado" };
  if (datos.id && revocados && revocados.has(datos.id)) return { ok: false, motivo: "revocado" };
  if (!sectores.has(datos.sector)) return { ok: false, motivo: "sector" };
  return { ok: true, datos };
}

function limpiar(valor, max) {
  const texto = String(valor || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!texto || texto.length > max) return "";
  if (/@/.test(texto) || /\d{9,}/.test(texto)) return "";
  return texto;
}

export function datosDemo(entrada) {
  const negocio = limpiar(entrada && entrada.negocio, 80);
  const localidad = limpiar(entrada && entrada.localidad, 60);
  const sector = entrada && sectores.has(entrada.sector) ? entrada.sector : "";
  const lista = Array.isArray(entrada && entrada.servicios) ? entrada.servicios : [];
  const servicios = lista.map(function (item) { return limpiar(item, 40); }).filter(Boolean).slice(0, 6);
  if (!negocio || !localidad || !sector || servicios.length < 1) return null;
  return { negocio, localidad, sector, servicios };
}

function escapar(valor) {
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function htmlDemo(datos) {
  const tono = acentos[datos.sector] || acentos.oficio;
  const fecha = new Date(datos.exp).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  const servicios = datos.servicios.map(function (item) {
    return "<li>" + escapar(item) + "</li>";
  }).join("");
  return "<!DOCTYPE html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex, nofollow, noarchive\"><title>" + escapar(datos.negocio) + "</title><link rel=\"preconnect\" href=\"https://fonts.googleapis.com\"><link href=\"https://fonts.googleapis.com/css2?family=Outfit:wght@500;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,650&display=swap\" rel=\"stylesheet\"><style>body{margin:0;font-family:Outfit,sans-serif;color:#1c1917;background:#f6f3ee}header{background:" + tono[0] + ";color:#fff;padding:18px 22px;font-size:.92rem}main{max-width:760px;margin:0 auto;padding:42px 20px 64px}h1{font-family:'Source Serif 4',serif;font-size:clamp(2.4rem,6vw,4.2rem);line-height:1;margin:12px 0}p{font-size:1.12rem;line-height:1.55}.lugar{letter-spacing:.08em;text-transform:uppercase;font-size:.78rem}ul{display:grid;gap:10px;padding:0;list-style:none}li{background:#fff;border:1px solid #e7e1d8;border-radius:14px;padding:14px 16px}a{display:inline-block;margin-top:22px;background:" + tono[0] + ";color:#fff;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700}</style></head><body><header>Demostración privada de Ideark. Caduca el " + escapar(fecha) + ". No la reenvíes: muestra el nombre del negocio.</header><main><p class=\"lugar\">" + escapar(tono[1]) + " · " + escapar(datos.localidad) + "</p><h1>" + escapar(datos.negocio) + "</h1><p>Así puede presentarse tu negocio antes de decidir. Esta portada usa una plantilla del sector. No es la web completa y no publica teléfono ni correo.</p><ul>" + servicios + "</ul><a href=\"/planes\">Si te encaja, elige plan</a></main></body></html>";
}

export function clasificarCambio(texto, plan) {
  const cupos = { start: 1, business: 2, premium: 3, soluciones: 0 };
  const cupo = Object.prototype.hasOwnProperty.call(cupos, plan) ? cupos[plan] : 0;
  const limpio = String(texto || "").trim();
  const fuera = limpio.length < 8 || limpio.length > 500 || /p[aá]gina nueva|nueva p[aá]gina|p[aá]gina adicional|otra p[aá]gina|tienda|cat[aá]logo|redise|reserva propia|automatiz|aplicaci|\bcrm\b|varias sedes/i.test(limpio);
  return {
    cupo: cupo,
    dentro: cupo > 0 && !fuera,
    motivo: cupo === 0 ? "Este plan se presupuesta aparte." : (fuera ? "Queda fuera del cambio mensual. Se prepara presupuesto." : "Cabe como cambio de contenido, si queda cupo este mes.")
  };
}

export function codigoCliente(valor) {
  return /^IDEARK-\d{4}$/.test(String(valor || "").trim());
}
