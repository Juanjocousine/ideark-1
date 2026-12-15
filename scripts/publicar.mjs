import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const skipDir = new Set([".git", "dist", "node_modules", "propuesta", "interno", "scripts", "data", ".netlify", ".cursor"]);
const skipFile = new Set(["estado-panel.json", "netlify.toml", "package.json", "package-lock.json"]);

function allowed(name) {
  if (skipFile.has(name) || name.startsWith(".env") || name.startsWith(".")) return false;
  if (/\.(md|py|mjs|zip|pem|key)$/i.test(name)) return false;
  return true;
}

function copy(src, dest) {
  const name = path.basename(src);
  if (skipDir.has(name)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    if (name.startsWith(".")) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const child of fs.readdirSync(src)) copy(path.join(src, child), path.join(dest, child));
    return;
  }
  if (!allowed(name)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const child of fs.readdirSync(root)) copy(path.join(root, child), path.join(dist, child));

const forbidden = ["propuesta", "interno", "scripts", "estado-panel.json"].filter((item) =>
  fs.existsSync(path.join(dist, item))
);
if (forbidden.length) {
  console.error("El directorio público contiene material interno:", forbidden.join(", "));
  process.exit(1);
}
console.log("dist listo");
