// Alta automática: presupuesto y ficha a partir de una solicitud. Datos inventados.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { prepararAlta, sectorProbable } from "./presupuesto.mjs";
import { procesar } from "./cli.mjs";
import { PLANES } from "../fabrica/comun.mjs";

const base = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "Web básica", privacidad: "on", mensaje: "Tengo un taller mecánico" };

test("Web básica: precio cerrado de Start, con y sin IVA, y lista para enviar", () => {
  const a = prepararAlta(base, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Start");
  assert.deepEqual(a.importes, { alta: 199, mes: 39, altaConIva: 240.79, mesConIva: 47.19, cerrado: true });
  assert.equal(a.listo, true);
  assert.deepEqual(a.faltan, []);
  assert.match(a.presupuesto.texto, /^Hola, Taller Inventado:/);
  assert.match(a.presupuesto.texto, /IDEARK Start: 199 € de alta \+ 39 € al mes \(o 390 € al año\), sin IVA/);
  assert.match(a.presupuesto.texto, /Con IVA: 240,79 € de alta y 47,19 € al mes/);
  assert.match(a.presupuesto.texto, /hasta 4 páginas, 2 rondas de revisión y un cambio menor/);
  assert.equal(a.presupuesto.validoHasta, "2027-02-09");
  assert.equal(a.ficha.sector, "taller");
  assert.equal(a.ficha.plan, "IDEARK Start");
  assert.deepEqual(a.ficha.municipios, ["Sagunto"]);
  assert.equal(a.id, "alta-taller-inventado-20270110");
});

test("los importes salen de la misma tabla que la fábrica", () => {
  for (const [form, plan] of [["Web básica", "IDEARK Start"], ["Web a medida", "IDEARK Business"]]) {
    const a = prepararAlta({ ...base, plan: form }, { hoy: "2027-01-10" });
    assert.equal(a.importes.alta, PLANES[plan].alta);
    assert.equal(a.importes.mes, PLANES[plan].mes);
  }
});

test("Business: precio cerrado de 499 €, pago 50/50 y pide zonas y oficios", () => {
  const a = prepararAlta({ ...base, plan: "Web a medida" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Business");
  assert.equal(a.importes.cerrado, true);
  assert.equal(a.listo, false);
  assert.ok(a.faltan.includes("municipios y oficios que quiere posicionar"));
  assert.match(a.presupuesto.texto, /IDEARK Business: 499 € de alta/);
  assert.match(a.presupuesto.texto, /50 % al contratar y 50 % antes de publicar/);
  assert.doesNotMatch(a.presupuesto.texto, /orientativo|desde 499/);
  assert.equal(prepararAlta({ ...base, plan: "IDEARK Premium" }).importes.cerrado, false);
});

test("Business: ningún texto público ni dato estructurado lo presenta como «desde»", () => {
  const raizWeb = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const paginas = [...fs.readdirSync(raizWeb), ...fs.readdirSync(path.join(raizWeb, "blog")).map((f) => "blog/" + f)].filter((f) => f.endsWith(".html"));
  let ofertas = 0;
  const mirar = (o, f) => {
    if (!o || typeof o !== "object") return;
    if (o["@type"] === "Offer" && o.name === "IDEARK Business") {
      ofertas++;
      assert.equal(o.price, "499", f);
      assert.equal(o.priceSpecification[0].price, "499", f);
      assert.ok(!JSON.stringify(o).includes("minPrice"), f);
    }
    Object.values(o).forEach((v) => mirar(v, f));
  };
  for (const f of [...paginas, "llms.txt", "js/chatbot-config-ideark.js"]) {
    const h = fs.readFileSync(path.join(raizWeb, f), "utf8");
    assert.equal(h.match(/(?:desde|a partir de)(?:\s|<[^>]+>)*499/i)?.[0], undefined, f);
    for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) mirar(JSON.parse(m[1]), f);
  }
  assert.ok(ofertas >= 2);
});

test("automatización: orientativo desde 299 € y sin ficha de web", () => {
  const a = prepararAlta({ ...base, plan: "Chatbot y automatizaciones" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "automatizacion");
  assert.equal(a.importes.alta, 299);
  assert.equal(a.ficha, null);
  assert.ok(a.faltan.includes("qué quiere automatizar"));
});

test("sin plan elegido propone Start; sin datos dice qué pedir; sin privacidad avisa", () => {
  const a = prepararAlta({ plan: "", ciudad: "", nombre: "", telefono: "", email: "" }, { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Start");
  assert.deepEqual(a.faltan, ["nombre del negocio", "un teléfono o un correo", "municipio donde trabaja", "a qué se dedica"]);
  assert.equal(a.avisos.length, 1);
  assert.equal(a.listo, false);
  assert.match(a.presupuesto.texto, /^Hola:/);
});

test("limpia el texto que llega del formulario", () => {
  const a = prepararAlta({ ...base, nombre: "<script>x</script> Bar\nInventado" }, { hoy: "2027-01-10" });
  assert.ok(!a.presupuesto.texto.includes("<"));
  assert.ok(!a.ficha.nombre.includes("\n"));
});

test("detecta el sector por palabras y no adivina si no hay pista", () => {
  assert.equal(sectorProbable("Somos una clínica dental"), "clinica");
  assert.equal(sectorProbable("Fontanería urgente"), "fontanero");
  assert.equal(sectorProbable("Hola, quiero información"), "");
});

test("el lote de Netlify deja un .txt y un .json por solicitud e ignora el spam", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([{ data: base, created_at: "2027-01-10T09:00:00Z" }, { data: { ...base, "bot-field": "spam" } }, { ...base, nombre: "Peluquería Ficticia", mensaje: "peluquería", plan: "Web a medida" }], dir, "2027-01-10");
  assert.equal(r.length, 2);
  assert.equal(fs.readdirSync(dir).length, 4);
  assert.match(fs.readFileSync(path.join(dir, "alta-taller-inventado-20270110.txt"), "utf8"), /^Presupuesto Ideark · IDEARK Start · Taller Inventado/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "alta-peluqueria-ficticia-20270110.json"), "utf8")).ficha.sector, "peluqueria");
});

// ── Revisión 25/12: valores reales de los formularios ───────────────────────────
import { PLAN_FORM, DESDE } from "./presupuesto.mjs";
import { fileURLToPath } from "node:url";
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function formulariosReales() {
  const out = [];
  for (const f of fs.readdirSync(raiz).filter((x) => x.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    for (const m of html.matchAll(/<form[^>]*name="contacto-ideark"[\s\S]*?<\/form>/g)) out.push({ f, html: m[0] });
  }
  return out;
}

test("formularios reales: cada valor de «plan» y de «privacidad» se reconoce", () => {
  const forms = formulariosReales();
  assert.ok(forms.length >= 10, `solo ${forms.length} formularios`);
  for (const { f, html } of forms) {
    const valores = [...html.matchAll(/<option value="([^"]*)"/g), ...html.matchAll(/name="plan" value="([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
    for (const v of valores) assert.ok(PLAN_FORM[v], `${f}: plan «${v}» sin traducir`);
    const priv = html.match(/name="privacidad"[^>]*value="([^"]*)"/)?.[1];
    assert.ok(priv, `${f}: sin casilla de privacidad`);
    const a = prepararAlta({ ...base, plan: valores[0] || "", privacidad: priv }, { hoy: "2027-01-10" });
    assert.deepEqual(a.avisos, [], `${f}: avisos ${a.avisos}`);
  }
});

test("formularios reales: los «desde» del desplegable coinciden con el código", () => {
  for (const { f, html } of formulariosReales()) {
    for (const m of html.matchAll(/<option value="([^"]+)">[^<]*?(?:desde )?([\d.]+) €/g)) {
      const plan = PLAN_FORM[m[1]];
      const publicado = Number(m[2].replace(/\./g, ""));
      const codigo = DESDE[plan]?.desde ?? PLANES[plan]?.alta;
      assert.equal(codigo, publicado, `${f}: ${m[1]} publica ${publicado} € y el código ${codigo} €`);
    }
  }
});

test("la casilla real envía «aceptada»: no debe avisar", () => {
  const a = prepararAlta({ ...base, privacidad: "aceptada" }, { hoy: "2027-01-10" });
  assert.deepEqual(a.avisos, []);
  assert.equal(a.listo, true);
});

test("nombres actuales del desplegable: Business y Premium no caen en Start", () => {
  const b = prepararAlta({ ...base, plan: "IDEARK Business" }, { hoy: "2027-01-10" });
  assert.equal(b.plan, "IDEARK Business");
  assert.equal(b.importes.alta, 499);
  const p = prepararAlta({ ...base, plan: "IDEARK Premium" }, { hoy: "2027-01-10" });
  assert.equal(p.plan, "IDEARK Premium");
  assert.equal(p.importes.alta, 899);
  assert.equal(p.importes.mes, 99);
  assert.match(p.presupuesto.texto, /IDEARK Premium: desde 899 € de alta \+ 99 € al mes \(o 990 € al año\)/);
  assert.match(p.presupuesto.texto, /50 % al contratar/);
  assert.equal(p.ficha.plan, "IDEARK Premium");
});

test("tienda online y CRM: orientativo con el «desde» publicado y sin ficha de web", () => {
  const t = prepararAlta({ ...base, plan: "Tienda online" }, { hoy: "2027-01-10" });
  assert.equal(t.plan, "tienda");
  assert.deepEqual([t.importes.alta, t.importes.altaConIva, t.importes.cerrado], [1490, 1802.9, false]);
  assert.match(t.presupuesto.texto, /Tienda online: desde 1\.490 € \+ IVA \(1\.802,90 € con IVA\)/);
  assert.match(t.presupuesto.asunto, /Presupuesto Ideark · Tienda online · Taller Inventado/);
  assert.equal(t.ficha, null);
  const c = prepararAlta({ ...base, plan: "CRM empresarial" }, { hoy: "2027-01-10" });
  assert.equal(c.importes.alta, 1990);
  assert.equal(c.listo, false);
});

test("páginas de división sin plan: no se propone Start a quien pide IA o apps", () => {
  const ia = prepararAlta({ ...base, plan: undefined, division: "AI" }, { hoy: "2027-01-10" });
  assert.equal(ia.plan, "medida");
  assert.equal(ia.importes.alta, 0);
  assert.equal(ia.ficha, null);
  assert.match(ia.presupuesto.texto, /AI: bajo presupuesto/);
  assert.ok(!/199 €/.test(ia.presupuesto.texto));
  assert.equal(prepararAlta({ ...base, plan: undefined, division: "Automation" }).plan, "automatizacion");
  assert.equal(prepararAlta({ ...base, plan: "", division: "Web y ecommerce" }).plan, "IDEARK Start");
  assert.equal(prepararAlta({ ...base, plan: "Tienda online", division: "Web y ecommerce" }).plan, "tienda");
});

test("un plan desconocido avisa en vez de presupuestar Start en silencio", () => {
  const a = prepararAlta({ ...base, plan: "Plan Galáctico" }, { hoy: "2027-01-10" });
  assert.equal(a.listo, false);
  assert.match(a.avisos.join(" "), /no reconocido/);
});

test("dos solicitudes con el mismo nombre el mismo día no se sobrescriben", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([base, { ...base, plan: "IDEARK Premium" }], dir, "2027-01-10");
  assert.deepEqual(r.map((x) => x.id), ["alta-taller-inventado-20270110", "alta-taller-inventado-20270110-2"]);
  assert.equal(fs.readdirSync(dir).length, 4);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "alta-taller-inventado-20270110-2.json"), "utf8")).ficha.id, "alta-taller-inventado-20270110-2");
});

// ── Formulario del chatbot (otros nombres de campo) ─────────────────────────────
import { CHAT_SERVICIO } from "./presupuesto.mjs";
const chat = (servicio, detalles, extra = {}) => ({ "form-name": "chatbot", origen: "ideark.es", servicio, detalles, zona: "Gandia", nombre: "Bar Ficticio", telefono: "600000004", email: "", consentimiento: "Sí, otorgado en el chat el 10/1/2027, 9:00:00", ...extra });

test("chatbot: lee zona, consentimiento, sector y el plan elegido en el chat", () => {
  const a = prepararAlta(chat("Una web para mi negocio", "Servicio: Una web para mi negocio\n¿A qué se dedica tu negocio? Restaurante / bar\n¿Tienes web ahora? No\n¿Qué plan te encaja? Business\nZona: Gandia"), { hoy: "2027-01-10" });
  assert.equal(a.plan, "IDEARK Business");
  assert.deepEqual(a.avisos, []);
  assert.deepEqual(a.ficha.municipios, ["Gandia"]);
  assert.equal(a.ficha.sector, "restaurante");
  assert.ok(!a.faltan.includes("municipio donde trabaja"));
});

test("chatbot: «Aún no lo sé» propone Start; automatización y SEO no dan cifra de web", () => {
  assert.equal(prepararAlta(chat("Una web para mi negocio", "¿Qué plan te encaja? Aún no lo sé")).plan, "IDEARK Start");
  const auto = prepararAlta(chat("Chatbot o automatización", "¿Qué quieres automatizar? Pedir citas"));
  assert.equal(auto.plan, "automatizacion");
  const seo = prepararAlta(chat("Aparecer en Google (SEO local)", "¿Tienes web? Sí"));
  assert.equal(seo.plan, "medida");
  assert.match(seo.presupuesto.texto, /Aparecer en Google \(SEO local\): bajo presupuesto/);
  assert.equal(seo.ficha, null);
});

test("chatbot: un servicio nuevo en la configuración no pasa en silencio", () => {
  const a = prepararAlta(chat("Tienda de mascotas", ""));
  assert.match(a.avisos.join(" "), /no reconocido/);
});

test("chatbot real: cada servicio de js/chatbot-config-ideark.js está traducido", () => {
  const cfg = fs.readFileSync(path.join(raiz, "js", "chatbot-config-ideark.js"), "utf8");
  const bloque = cfg.slice(cfg.indexOf("servicios:"));
  const nombres = [...bloque.matchAll(/\{\s*nombre:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(nombres.length >= 4, "no encuentro los servicios del chat");
  for (const n of nombres) assert.ok(n in CHAT_SERVICIO, `servicio del chat «${n}» sin traducir`);
  const planes = [...cfg.matchAll(/plan te encaja\?'.*?botones:\s*\[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  for (const p of planes.filter((x) => x !== "Aún no lo sé")) assert.ok(PLANES[`IDEARK ${p}`], `botón de plan «${p}» sin plan`);
});

test("privacidad: solo cuenta un sí claro", () => {
  for (const v of ["", "no", "sin aceptar", "onda", undefined]) assert.equal(prepararAlta({ ...base, privacidad: v }).avisos.length, 1, `«${v}»`);
  for (const v of ["aceptada", "on", "Sí, otorgado en el chat", "si", true]) assert.deepEqual(prepararAlta({ ...base, privacidad: v }).avisos, [], `«${v}»`);
});

// ── Revisión de ChatGPT del 25/12: reimportación, consentimiento y fechas ──────
import { privacidadAceptada } from "./presupuesto.mjs";
const envio = (id, datos = base, extra = {}) => ({ id, form_name: "contacto-ideark", created_at: "2027-01-10T09:00:00Z", data: datos, ...extra });

test("importar dos veces el mismo envío deja una sola solicitud", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const a = procesar([envio("5f0a1b2c3d4e")], dir);
  const b = procesar([envio("5f0a1b2c3d4e")], dir);
  assert.equal(a.length, 1);
  assert.equal(b.length, 0);
  assert.equal(b.repetidas.length, 1);
  assert.equal(b.repetidas[0].id, a[0].id);
  assert.equal(fs.readdirSync(dir).length, 2);
});

test("dos envíos distintos del mismo negocio son dos solicitudes", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([envio("aaaaaa111111"), envio("bbbbbb222222")], dir);
  assert.equal(r.length, 2);
  assert.notEqual(r[0].id, r[1].id);
  assert.equal(fs.readdirSync(dir).length, 4);
});

test("sin id de Netlify: el mismo contenido no se repite y queda marcado para revisar", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([base, base, { ...base, mensaje: "Otro mensaje de taller" }], dir, "2027-01-10");
  assert.equal(r.length, 2);
  assert.equal(r.repetidas.length, 1);
  const j = JSON.parse(fs.readFileSync(path.join(dir, `${r[0].id}.json`), "utf8"));
  assert.equal(j.listo, false);
  assert.match(j.avisos.join(" "), /Sin identificador de envío/);
});

test("privacidad: solo valores cerrados; negativos o ambiguos bloquean", () => {
  for (const v of ["aceptada", "on", "true", "Sí", "si", true, "Sí, otorgado en el chat el 10/1/2027, 9:00:00"]) assert.equal(privacidadAceptada(v), true, `«${v}»`);
  for (const v of ["aceptada: no", "true false", "sí, no acepto", "no", "", undefined, false, "aceptada no", "on off"]) {
    assert.equal(privacidadAceptada(v), false, `«${v}»`);
    const a = prepararAlta({ ...base, privacidad: v }, { hoy: "2027-01-10" });
    assert.equal(a.listo, false, `«${v}» no debe quedar lista`);
  }
});

test("un registro con fecha no válida no para el lote", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const r = procesar([envio("cccccc333333"), envio("dddddd444444", base, { created_at: "fecha-no-valida" }), envio("eeeeee555555", { ...base, nombre: "Otro Negocio Ficticio" })], dir);
  assert.equal(r.length, 2);
  assert.equal(r.errores.length, 1);
  assert.deepEqual(r.errores[0], { indice: 1, envio: "netlify:contacto-ideark:dddddd444444", motivo: "fecha de envío no válida" });
  assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith(".json")).length, 2);
});

test("repetir un lote cortado a medias termina el trabajo sin duplicar", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "altas-"));
  const lote = [envio("ffffff666666"), envio("gggggg777777", { ...base, nombre: "Segundo Ficticio" })];
  const primero = procesar([lote[0]], dir);
  // Corte simulado: del segundo solo llegó a escribirse el .txt
  fs.writeFileSync(path.join(dir, "alta-segundo-ficticio-20270110.txt"), "a medias\n");
  const r = procesar(lote, dir);
  assert.equal(primero.length, 1);
  assert.equal(r.repetidas.length, 1);
  assert.deepEqual(r.map((x) => x.id), ["alta-segundo-ficticio-20270110"]);
  assert.match(fs.readFileSync(path.join(dir, "alta-segundo-ficticio-20270110.txt"), "utf8"), /^Presupuesto Ideark/);
  assert.equal(fs.readdirSync(dir).length, 4);
});
