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

const contexto = process.env.CONTEXT;
if (contexto === "deploy-preview" || contexto === "branch-deploy") {
  fs.writeFileSync(
    path.join(dist, "robots.txt"),
    "User-agent: *\nDisallow:\n\n# Vista previa de revisión. No es ideark.es.\n"
  );
  fs.appendFileSync(
    path.join(dist, "_headers"),
    "\n/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n"
  );
  const meta = '<meta name="robots" content="noindex, nofollow, noarchive">';
  const marcar = (dir) => {
    for (const child of fs.readdirSync(dir)) {
      const file = path.join(dir, child);
      if (fs.statSync(file).isDirectory()) {
        marcar(file);
        continue;
      }
      if (!file.endsWith(".html")) continue;
      let html = fs.readFileSync(file, "utf8");
      if (/<meta\s+name=["']robots["'][^>]*>/i.test(html)) {
        html = html.replace(/<meta\s+name=["']robots["'][^>]*>/i, meta);
      } else {
        html = html.replace(/<head[^>]*>/i, (tag) => `${tag}${meta}`);
      }
      fs.writeFileSync(file, html);
    }
  };
  marcar(dist);
  console.log("vista previa marcada como noindex");
}

console.log("dist listo");
