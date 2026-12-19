"""Servidor local de pruebas. No es producción. Lee _redirects 200 del repo."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REWRITES = {}
for line in (ROOT / "_redirects").read_text(encoding="utf-8").splitlines():
    line = line.strip()
    if not line or line.startswith("#"):
        continue
    parts = line.split()
    if len(parts) >= 3 and parts[-1] == "200":
        REWRITES[parts[0]] = parts[1]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path in REWRITES:
            self.path = REWRITES[path]
        elif path.rstrip("/") in REWRITES:
            self.path = REWRITES[path.rstrip("/")]
        return super().do_GET()


if __name__ == "__main__":
    httpd = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    print("http://127.0.0.1:8765  (pruebas, no prod)")
    httpd.serve_forever()
