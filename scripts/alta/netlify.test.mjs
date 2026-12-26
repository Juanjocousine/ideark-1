// Descarga de envíos desde Netlify, con una API simulada y datos inventados (sin red).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { descargarEnvios } from "./netlify.mjs";
import { procesar } from "./cli.mjs";

const TOKEN = "token-inventado-123";
const SITE = "sitio-inventado-0001";

function netlifyFalso({ formas, envios = {}, estado = {} }) {
  const llamadas = [];
  const fetch = async (url, op) => {
    llamadas.push({ url, auth: op.headers.Authorization });
    const u = new URL(url);
    assert.equal(u.origin, "https://api.netlify.com");
    const responde = (status, cuerpo) => ({ status, ok: status < 400, json: async () => cuerpo });
    if (estado[u.pathname]) return responde(estado[u.pathname], {});
    if (u.pathname === `/api/v1/sites/${SITE}/forms`) return responde(200, formas);
    const m = u.pathname.match(/^\/api\/v1\/forms\/([\w-]+)\/submissions$/);
    if (m) {
      const todos = envios[m[1]] || [];
      const pp = Number(u.searchParams.get("per_page")), p = Number(u.searchParams.get("page"));
      return responde(200, todos.slice((p - 1) * pp, p * pp));
    }
    return responde(404, {});
  };
  fetch.llamadas = llamadas;
  return fetch;
}

const envio = (n, data, form = "contacto-ideark") => ({ id: `env${String(n).padStart(6, "0")}`, form_name: form, created_at: "2027-01-10T09:00:00Z", data });
const contacto = { nombre: "Taller Inventado", telefono: "600000001", email: "taller@example.com", ciudad: "Sagunto", plan: "Web básica", privacidad: "aceptada", mensaje: "Tengo un taller mecánico" };

test("descarga los dos formularios, pagina y deja fuera los que no son de alta", async () => {
  const muchos = Array.from({ length: 150 }, (_, i) => envio(i + 1, { ...contacto, nombre: `Negocio ${i + 1}` }));
  const fetch = netlifyFalso({
    formas: [{ id: "form-contacto", name: "contacto-ideark" }, { id: "form-chat", name: "chatbot" }, { id: "form-otro", name: "boletin" }],
    envios: { "form-contacto": muchos, "form-chat": [envio(900, { nombre: "Peluquería Inventada", servicio: "Web profesional", consentimiento: "sí" }, null)], "form-otro": [envio(999, { email: "x@example.com" })] },
  });
  const r = await descargarEnvios({ token: TOKEN, siteId: SITE, fetch });
  assert.equal(r.length, 151);
  assert.deepEqual(r.formulariosSinEncontrar, []);
  assert.equal(r.at(-1).form_name, "chatbot", "el nombre sale del formulario pedido, no del envío");
  assert.ok(!fetch.llamadas.some((l) => l.url.includes("form-otro")), "no se descargan otros formularios");
  assert.equal(fetch.llamadas.filter((l) => l.url.includes("form-contacto")).length, 2, "dos páginas de 100");
  assert.ok(fetch.llamadas.every((l) => l.auth === `Bearer ${TOKEN}`));
});

test("lo descargado pasa por el mismo proceso y no se repite al volver a lanzarlo", async () => {
  const fetch = netlifyFalso({ formas: [{ id: "form-contacto", name: "contacto-ideark" }], envios: { "form-contacto": [envio(1, contacto)] } });
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "alta-netlify-"));
  const primero = procesar(await descargarEnvios({ token: TOKEN, siteId: SITE, fetch }), carpeta);
  assert.equal(primero.length, 1);
  assert.equal(primero[0].envio, "netlify:contacto-ideark:env000001");
  assert.equal(primero[0].listo, true);
  const segundo = procesar(await descargarEnvios({ token: TOKEN, siteId: SITE, fetch }), carpeta);
  assert.equal(segundo.length, 0);
  assert.equal(segundo.repetidas.length, 1);
});

test("avisa del formulario que no existe en vez de fallar", async () => {
  const fetch = netlifyFalso({ formas: [{ id: "form-contacto", name: "contacto-ideark" }] });
  const r = await descargarEnvios({ token: TOKEN, siteId: SITE, fetch });
  assert.deepEqual(r.formulariosSinEncontrar, ["chatbot"]);
});

test("errores claros: sin token, id raro, token rechazado, sitio inexistente", async () => {
  const fetch = netlifyFalso({ formas: [], estado: { [`/api/v1/sites/${SITE}/forms`]: 401 } });
  await assert.rejects(descargarEnvios({ siteId: SITE, fetch }), /falta NETLIFY_AUTH_TOKEN/);
  await assert.rejects(descargarEnvios({ token: TOKEN, siteId: "../../otro", fetch }), /NETLIFY_SITE_ID/);
  await assert.rejects(descargarEnvios({ token: TOKEN, siteId: SITE, fetch }), /rechaza el token/);
  await assert.rejects(descargarEnvios({ token: TOKEN, siteId: "sitio-que-no-existe", fetch: netlifyFalso({ formas: [] }) }), /404/);
});

test("el programa sin token explica qué falta y no muestra secretos", () => {
  const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), "cli.mjs");
  const env = { ...process.env, NETLIFY_AUTH_TOKEN: "", NETLIFY_SITE_ID: SITE };
  let salida = "";
  try { execFileSync(process.execPath, [cli, "--netlify", fs.mkdtempSync(path.join(os.tmpdir(), "alta-cli-"))], { env, encoding: "utf8", stdio: "pipe" }); }
  catch (e) { salida = e.stderr; assert.equal(e.status, 2); }
  assert.match(salida, /falta NETLIFY_AUTH_TOKEN/);
});
