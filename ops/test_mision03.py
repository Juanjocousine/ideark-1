"""Pruebas Misión 03. Sin red, sin cobros, sin contactos reales."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
fail = []


def ok(cond, msg):
    if not cond:
        fail.append(msg)


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


slugs = [
    "fontaneria-riu-sec",
    "salon-bruma",
    "casa-ensayo",
    "jardines-ensayo",
    "taller-el-palmar",
]
for slug in slugs:
    p = ROOT / "demo-ficticio" / f"{slug}.html"
    ok(p.exists(), "falta demo " + slug)
    if p.exists():
        html = p.read_text(encoding="utf-8")
        ok("EMPRESA FICTICIA" in html, slug + " sello")
        ok("noindex" in html, slug + " robots")
        ok("<img " not in html.lower(), slug + " img")
        ok("5 estrellas" not in html.lower(), slug + " estrellas")
        ok("viewport" in html, slug + " movil")
        ok("bot-field" in html, slug + " honeypot")

ok((ROOT / "ops" / "mesa.html").exists(), "mesa")
ok((ROOT / "js" / "mesa.js").exists(), "mesa.js")
ok("ideark_mesa_m03" in read("js/mesa.js"), "clave mesa")
ok((ROOT / "ops" / "seguimiento.html").exists(), "seguimiento")
ok("NO ENVIAR" in read("ops/seguimiento.html") or "No se ha enviado" in read("ops/seguimiento.html") or "no envía" in read("ops/seguimiento.html").lower(), "seguimiento no envia")
ok((ROOT / "ops" / "plan-cinco-clientes.html").exists(), "plan 5")
ok((ROOT / "ops" / "netlify-diagnostico.json").exists(), "diagnostico json")

diag = json.loads(read("ops/netlify-diagnostico.json"))
ok(diag["cuenta_y_equipo_propietario"]["estado"] == "BLOQUEO", "bloqueo netlify documentado")
ok("Viewer" in diag["cuenta_y_equipo_propietario"]["peticion_a_dg"], "peticion viewer")

ok("vivo_start_mes" in read("js/pipeline.js"), "catalogo vivo en pipeline")
ok("399" in read("js/comercial.js"), "rama 399 intacta")
pub = read("index.html") + read("plan-web.html") + read("plan-pro.html") + read("mantenimiento.html")
ok("59 €/mes" not in pub and "59€/mes" not in pub, "59 no publico")

ok("/ops/mesa" in read("_redirects"), "redirect mesa")
ok("/demo-ficticio/salon-bruma" in read("_redirects"), "redirect bruma")
ok("Disallow: /demo-ficticio/" in read("robots.txt"), "robots demo")

ok((ROOT / "ops" / "borradores" / "condiciones-encargo.md").exists(), "borrador encargo")
ok("NIF: [a completar" in read("ops/borradores/condiciones-encargo.md"), "nif no inventado")
ok((ROOT / "ops" / "mediciones-fabrica.json").exists(), "mediciones")
med = json.loads(read("ops/mediciones-fabrica.json"))
ok(med.get("n") == 5, "5 mediciones")
ok(all(d.get("qa_ok") for d in med.get("demos", [])), "qa demos")
ok(med.get("coste") == 0 or all(d.get("coste_eur") == 0 for d in med.get("demos", [])), "coste 0")

ok("ops/mision-03-cinco-clientes" in read("ops/index.html") or "mision-03" in read("ops/index.html").lower() or "Misión 03" in read("ops/index.html"), "ops index m03")
ok("Magnexo" in read("ops/continuidad-m03.md"), "no tocar magnexo")

if fail:
    print("FALLÓ")
    for m in fail:
        print(" -", m)
    sys.exit(1)
print("OK mision 03")
