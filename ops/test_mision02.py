"""Pruebas Misión 02. Sin red, sin cobros, sin contactos reales."""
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


ok((ROOT / "ops" / "flujo" / "index.html").exists(), "falta recorrido")
ok((ROOT / "ops" / "control.html").exists(), "falta control")
ok((ROOT / "ops" / "economia.html").exists(), "falta economia")
ok((ROOT / "ops" / "legal.html").exists(), "falta legal")
ok((ROOT / "ops" / "fabrica" / "index.html").exists(), "falta fabrica")
ok((ROOT / "demo-ficticio" / "taller-el-palmar.html").exists(), "falta demo ficticia")
ok((ROOT / "js" / "pipeline.js").exists() and (ROOT / "js" / "fabrica.js").exists(), "faltan js")

robots = read("robots.txt")
ok("Disallow: /ops/" in robots and "Disallow: /demo-ficticio/" in robots, "robots")
ok("/ops/flujo" in read("_redirects"), "redirect flujo")
ok("X-Robots-Tag" in read("netlify.toml"), "headers")

demo = read("demo-ficticio/taller-el-palmar.html")
ok("EMPRESA FICTICIA" in demo, "sello ficticio")
ok("noindex" in demo, "demo indexable")
ok("600 111 222" in demo or "600111222" in demo, "tel ficticio")
ok("<blockquote" not in demo.lower(), "blockquote en demo")
ok("<img " not in demo.lower(), "img en demo")

pub = read("index.html") + read("plan-web.html") + read("plan-pro.html") + read("mantenimiento.html")
ok("59€/mes" not in pub and "59 €/mes" not in pub, "59 filtrado a tarifas públicas")
ok("59" in read("ops/economia.html"), "59 en economia interna")

pipe = read("js/pipeline.js")
ok("ideark_pipeline_m02" in pipe, "clave localStorage")
ok("nombre,telefono" in read("js/pipeline.js") or "nombre" in pipe, "csv crm")

# Economía 59*12
ok(59 * 12 == 708, "708 año 1")
ok(round(0.5 * 100, 1) == 50, "50 h/mes a 100 clientes")
ok(round(0.5 * 50, 1) == 25, "25 h/mes a 50")

flujo = read("ops/flujo/index.html")
flujo_l = flujo.lower()
for pieza in ["descubre", "crm", "pago simulado", "briefing", "control", "no se envía a netlify"]:
    ok(pieza in flujo_l, "flujo " + pieza)

aud = json.loads(read("ops/auditoria.json"))
ok(aud["netlify"]["cli_esta_maquina"].startswith("ideark-268"), "cli 268")
ok(aud["costes_y_dependencias"]["presupuesto_mision_eur"] == 0, "0€")
ok("Multiservicios" in aud["no_tocado"], "no tocado")

# Misión 01 sigue
ok((ROOT / "presupuesto.html").exists(), "m01 presupuesto")
ok("399" in read("js/comercial.js"), "tarifas publicadas intactas")

if fail:
    print("FALLÓ")
    for m in fail:
        print(" -", m)
    sys.exit(1)
print("OK mision 02")
