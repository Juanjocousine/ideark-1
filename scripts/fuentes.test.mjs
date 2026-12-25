// Las tipografías y los iconos de la web pública salen de la propia web, no de Google Fonts ni de cdnjs.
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

test("ninguna página pública pide fuentes ni iconos a terceros", () => {
  const malas = paginas().filter((f) => /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(fs.readFileSync(f, "utf8"))).map(rel);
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

test("los iconos (Font Awesome Free 6.7.2) están completos y con su licencia", () => {
  const fa = fs.readFileSync(path.join(root, "vendor/fontawesome/css/all.min.css"), "utf8");
  for (const [, u] of fa.matchAll(/url\(\.\.\/webfonts\/([\w-]+\.woff2)\)/g)) assert.ok(fs.existsSync(path.join(root, "vendor/fontawesome/webfonts", u)), `falta ${u}`);
  assert.doesNotMatch(fa, /\.ttf/);
  const definidas = new Set([...fa.matchAll(/\.(fa-[a-z0-9-]+)/g)].map((m) => m[1]));
  const usadas = new Set(); for (const f of paginas()) for (const [, c] of fs.readFileSync(f, "utf8").matchAll(/class="[^"]*?\b(fa-[a-z0-9-]+)/g)) usadas.add(c);
  assert.ok(usadas.size > 10); assert.deepEqual([...usadas].filter((c) => !definidas.has(c)), [], "iconos que no existen en la versión local");
  assert.match(fs.readFileSync(path.join(root, "vendor/fontawesome/LICENSE.txt"), "utf8"), /CC BY 4\.0/);
});
