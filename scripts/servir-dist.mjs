import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const port = Number(process.argv[2] || 5195);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2" };

function fileFor(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const rel = clean === "/" ? "/index.html" : clean;
  const candidates = [rel, rel + ".html", path.posix.join(rel, "index.html")];
  for (const item of candidates) {
    const full = path.join(dist, item);
    if (!full.startsWith(dist)) continue;
    if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
  }
  return "";
}

http.createServer((req, res) => {
  const full = fileFor(req.url || "/");
  if (!full) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }
  res.writeHead(200, { "content-type": types[path.extname(full)] || "application/octet-stream" });
  fs.createReadStream(full).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log("http://127.0.0.1:" + port + "/");
});
