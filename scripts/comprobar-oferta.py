# -*- coding: utf-8 -*-
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
print("h1", len(re.findall(r"<h1", html)))
print("form", 'name="demo-ideark-business"' in html)
for n in ["nombre", "telefono", "negocio", "municipio", "oficio", "mensaje", "privacidad", "bot-field"]:
    print(n, f'name="{n}"' in html)
print("gracias", 'action="/gracias"' in html)
print("oferta", "/js/oferta.js" in html)
print("css", "/css/ideark-business.css" in html)
print("consent", "/js/consent.js" in html)

bad = []
pats = ["199 €", "199€", "499 €", "499€", "29 €/mes", "49 €/mes", "Web básica", "Reserva de 50", "reserva son 50"]
for p in root.rglob("*"):
    if p.suffix.lower() not in {".html", ".js", ".txt", ".md"}:
        continue
    if "demos" in p.parts:
        continue
    t = p.read_text(encoding="utf-8", errors="ignore")
    for pat in pats:
        if pat in t:
            bad.append(f"{p.relative_to(root)} :: {pat}")
print("BAD", len(bad))
for b in bad:
    print(b)

missing = []
for href in re.findall(r'href="(/[^"]+)"', html):
    path = href.split("#")[0].split("?")[0]
    if not path:
        continue
    if path.endswith("/"):
        cand = root / path.lstrip("/") / "index.html"
    else:
        cand = root / path.lstrip("/")
        if not cand.exists() and not path.endswith(".html"):
            cand = root / (path.lstrip("/") + ".html")
    if not cand.exists():
        missing.append(href)
print("missing", len(missing))
for m in missing:
    print(m)
