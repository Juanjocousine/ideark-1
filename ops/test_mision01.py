"""Pruebas locales Misión 01. Sin red, sin cobros, sin contactos."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
fail = []


def ok(cond, msg):
    if not cond:
        fail.append(msg)


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


ok((ROOT / "presupuesto.html").exists(), "falta presupuesto.html")
ok((ROOT / "briefing.html").exists(), "falta briefing.html")
ok((ROOT / "como-trabajamos.html").exists(), "falta como-trabajamos.html")
ok((ROOT / "mantenimiento.html").exists(), "falta mantenimiento.html")
ok((ROOT / "demo.html").exists(), "falta demo.html")
ok((ROOT / "ops" / "index.html").exists(), "falta ops/index.html")
ok("Disallow: /ops/" in read("robots.txt"), "robots no bloquea /ops/")
ok("/presupuesto" in read("_redirects"), "redirect presupuesto")
ok("https://ideark.es/presupuesto" in read("sitemap.xml"), "sitemap presupuesto")
ok("/ops/" not in read("sitemap.xml"), "ops no debe ir al sitemap")
ok("briefing-ideark" in read("briefing.html"), "form briefing")
ok("noindex" in read("ops/index.html"), "ops sin noindex")
placeholders = " ".join(re.findall(r'placeholder="[^"]*"', read("index.html") + read("empezar.html")))
ok("Madrid" not in placeholders, "placeholder Madrid en formularios")
ok('name="oficio"' in read("contacto.html"), "oficio en contacto")
ok('name="oficio"' in read("index.html"), "oficio en index")
ok("399" in read("js/comercial.js") and "890" in read("js/comercial.js"), "tarifas en JS")
ok("149" in read("js/comercial.js") and "199" in read("js/comercial.js"), "cuotas en JS")
ok("X-Robots-Tag" in read("netlify.toml"), "header ops")

bridge = json.loads(read("ops/control-bridge.json"))
ok(bridge["produccion"] is False, "bridge marca producción")
ok(bridge["presupuesto_autorizado_eur"] == 0, "bridge 0€")
ok(bridge["hub"]["fichas_listas_para_contactar"] == 0, "hub 0 fichas")

web_y1 = 399
pro_y1 = 890 + 149 * 12
pre_y1 = 1499 + 199 * 12
ok(pro_y1 == 2678, f"PRO año 1 {pro_y1}")
ok(pre_y1 == 3887, f"Premium año 1 {pre_y1}")
ok(web_y1 + 9 * 12 == 507, "Web año 2 con hosting")

htmls = list(ROOT.glob("*.html")) + list((ROOT / "ops").glob("*.html"))
pat = re.compile(r"testimonio|nuestro cliente|5 estrellas|más de \d+ clientes", re.I)
for f in htmls:
    text = f.read_text(encoding="utf-8")
    if f.name in {"presupuesto.html", "briefing.html", "demo.html", "mantenimiento.html", "como-trabajamos.html"}:
        hits = pat.findall(text)
        ok(not hits, f"posible testimonio inventado en {f.name}: {hits}")

if fail:
    print("FALLÓ")
    for m in fail:
        print(" -", m)
    sys.exit(1)
print("OK", len(htmls), "html revisados; PRO año1", pro_y1, "; Premium año1", pre_y1)
