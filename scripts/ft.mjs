// Las tipografías de la web pública salen de la propia web, no de Google Fonts.
// Uso: node --test scripts/fuentes.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Fuera de alcance: demostraciones de clientes, propuesta interna (no se publica) y la app Continental, con sus propias fuentes
const aparte = new Set(["demos", "propuesta", "apps", "interno", "scripts", "dist", "node_modules", ".git"]);

function paginas(dir = root) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) { if (!aparte.has(name) && !name.startsWith(".")) out.push(...paginas(full)); }
    else if (name.endsWith(".html")) out.push(full);
  }
  return out;
}
const rel = (f) => path.relative(root, f);
const css = fs.readFileSync(path.join(root, "css/fuentes.css"), "utf8");

test("ninguna página pública pide nada a Google Fonts", () => {
  const malas = paginas().filter((f) => /fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(f, "utf8"))).map(rel);
  assert.deepEqual(malas, []);
});

test("toda página que usa Syne o DM Sans carga /css/fuentes.css", () => {
  const usa = paginas().filter((f) => /font-family:[^;]*('|")?(Syne|DM Sans)/.test(fs.readFileSync(f, "utf8")));
  assert.ok(usa.length > 40, `solo ${usa.length} páginas usan las fuentes`);
  const sin = usa.filter((f) => !fs.readFileSync(f, "utf8").includes('href="/css/fuentes.css"')).map(rel);
  assert.deepEqual(sin, []);
});

test("cada archivo de fuente existe y cubre los pesos que se usaban", () => {
  const urls = [...css.matchAll(/url\((\/fuentes\/[\w.-]+\.woff2)\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 16);
  for (const u of urls) assert.ok(fs.existsSync(path.join(root, u)), `falta ${u}`);
  const pesos = (familia) => new Set([...css.matchAll(new RegExp(`font-family: '${familia}';[^}]*font-weight: (\\d+)`, "g"))].map((m) => Number(m[1])));
  assert.deepEqual([...pesos("Syne")].sort(), [400, 600, 700, 800]);
  assert.deepEqual([...pesos("DM Sans")].sort(), [300, 400, 500, 700]);
  assert.ok(css.includes("font-display: swap"), "el texto se ve mientras carga la fuente");
});

test("la licencia acompaña a las fuentes y se publica", () => {
  const lic = fs.readFileSync(path.join(root, "fuentes/LICENCIAS.txt"), "utf8");
  assert.match(lic, /SIL Open Font License/);
  assert.match(lic, /syne/i); assert.match(lic, /dm-sans/i);
});
