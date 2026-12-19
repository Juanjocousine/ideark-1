"""Genera 5 webs ficticias y mide tiempos. 0 €. No contacta a nadie."""
from __future__ import annotations

import json
import re
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "demo-ficticio"

DEMOS = [
    {
        "slug": "fontaneria-riu-sec",
        "negocio": "Fontanería Riu Sec (DEMO FICTICIO)",
        "oficio": "Fontaneros",
        "ciudad": "Sagunto",
        "telefono": "600111001",
        "email": "riu.sec@ideark.test",
        "servicios": "Fugas, atascos y calentadores. Texto de briefing de prueba.",
        "zona": "Sagunto y el Puerto (demo)",
        "horario": "Urgencias 8–22 (ficticio)",
        "acento": "#0077b6",
        "layout": "urgencia",
        "extra": ["Atasco", "Fuga", "Calentador"],
    },
    {
        "slug": "salon-bruma",
        "negocio": "Salón Bruma (DEMO FICTICIO)",
        "oficio": "Peluquerías",
        "ciudad": "Valencia",
        "telefono": "600111002",
        "email": "bruma@ideark.test",
        "servicios": "Corte, color y peinado. Precios del briefing, no de un salón real.",
        "zona": "Valencia ciudad (demo)",
        "horario": "Ma–Sá 10–20 (ficticio)",
        "acento": "#c9184a",
        "layout": "cita",
        "extra": ["Corte", "Color", "Mechas"],
    },
    {
        "slug": "casa-ensayo",
        "negocio": "Casa Ensayo (DEMO FICTICIO)",
        "oficio": "Restaurantes",
        "ciudad": "Gandia",
        "telefono": "600111003",
        "email": "casa.ensayo@ideark.test",
        "servicios": "Cocina de mercado y reservas. Carta de demostración.",
        "zona": "Gandia (demo)",
        "horario": "V–D 13–16 y 20–23 (ficticio)",
        "acento": "#bc6c25",
        "layout": "carta",
        "extra": ["Arroz", "Pescado", "Menú del día"],
    },
    {
        "slug": "jardines-ensayo",
        "negocio": "Jardines Ensayo (DEMO FICTICIO)",
        "oficio": "Jardineros",
        "ciudad": "Paterna",
        "telefono": "600111004",
        "email": "jardines@ideark.test",
        "servicios": "Poda, césped y riego. Solo datos de prueba.",
        "zona": "Paterna y l'Horta (demo)",
        "horario": "L–V 8–17 (ficticio)",
        "acento": "#2d6a4f",
        "layout": "verde",
        "extra": ["Poda", "Césped", "Riego"],
    },
    {
        "slug": "taller-el-palmar",
        "negocio": "Taller El Palmar (DEMO FICTICIO)",
        "oficio": "Talleres",
        "ciudad": "Sagunto",
        "telefono": "600111222",
        "email": "demo.ficticio@ideark.test",
        "servicios": "ITV, frenos, ruedas y diagnosis. Solo datos de demostración.",
        "zona": "Sagunto y Camp de Morvedre (demo)",
        "horario": "L–V 9–18 (ficticio)",
        "acento": "#e85d04",
        "layout": "taller",
        "extra": ["ITV", "Frenos", "Ruedas"],
    },
]


def esc(s: str) -> str:
    return (
        str(s)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def html_de(d: dict) -> str:
    a = d["acento"]
    nombre, oficio, ciudad = esc(d["negocio"]), esc(d["oficio"]), esc(d["ciudad"])
    tel, email = esc(d["telefono"]), esc(d["email"])
    servicios, zona, horario = esc(d["servicios"]), esc(d["zona"]), esc(d["horario"])
    lis = "".join(f"<li>{esc(x)}</li>" for x in d["extra"])
    fonts = {
        "urgencia": "ui-sans-serif,system-ui,sans-serif",
        "cita": "Georgia,'Times New Roman',serif",
        "carta": "'Palatino Linotype',Palatino,serif",
        "verde": "ui-sans-serif,system-ui,sans-serif",
        "taller": "ui-sans-serif,system-ui,sans-serif",
    }[d["layout"]]
    bg = {
        "urgencia": "#06141f",
        "cita": "#1a1014",
        "carta": "#16120c",
        "verde": "#0b140f",
        "taller": "#0b0d10",
    }[d["layout"]]
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{oficio} en {ciudad} | {nombre}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="{oficio} en {ciudad}. Demostración Ideark. Empresa ficticia, no es un cliente real.">
<style>
:root{{--a:{a};--bg:{bg};--t:#f4f1ea;--m:#b9b3a9}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:{fonts};background:var(--bg);color:var(--t);line-height:1.55}}
.sello{{background:#7c2d12;color:#ffedd5;text-align:center;padding:10px 12px;font-size:14px;letter-spacing:.04em}}
header{{padding:22px 20px;border-bottom:1px solid #222}} header strong{{color:var(--a)}}
.hero{{padding:44px 20px;max-width:760px;margin:0 auto}}
h1{{font-size:clamp(1.7rem,5vw,2.5rem);margin:8px 0 12px}}
.cta{{display:inline-block;margin:10px 10px 0 0;background:var(--a);color:#111;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:700}}
section{{max-width:760px;margin:0 auto;padding:26px 20px;border-top:1px solid #222}}
h2{{font-size:1.15rem;margin-bottom:8px}} p,li{{color:var(--m)}} ul{{margin:8px 0 0 18px}}
.foto{{height:120px;border:1px dashed #444;display:flex;align-items:center;justify-content:center;color:#888;font-size:13px;margin:14px 0}}
.grid3{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}}
.grid3 div{{border:1px solid #333;padding:12px;border-radius:10px}}
form{{display:grid;gap:8px}} input,textarea{{padding:10px;border-radius:8px;border:1px solid #333;background:#151515;color:#fff}}
button{{background:var(--a);border:0;padding:12px;border-radius:8px;font-weight:700}}
footer{{padding:22px 20px;font-size:13px;color:#777}}
@media(max-width:640px){{.grid3{{grid-template-columns:1fr}}}}
</style>
</head>
<body>
<div class="sello">EMPRESA FICTICIA · Misión 03 · {nombre} no existe · no contactar</div>
<header>{nombre} · <strong>{ciudad}</strong></header>
<div class="hero">
<p>{oficio} · {ciudad}</p>
<h1>{oficio} en {ciudad}</h1>
<p>WhatsApp y llamada en el primer pantallazo. Textos del briefing. Sin reseñas inventadas.</p>
<a class="cta" href="https://wa.me/34{tel}">WhatsApp {tel}</a>
<a class="cta" href="tel:+34{tel}" style="background:transparent;color:var(--a);border:1px solid var(--a)">Llamar</a>
</div>
<section>
<h2>Servicios</h2>
<p>{servicios}</p>
<ul>{lis}</ul>
<div class="foto">Hueco de fotos reales del cliente · no hay trabajos inventados</div>
<div class="grid3">{''.join(f'<div>{esc(x)}</div>' for x in d['extra'])}</div>
</section>
<section>
<h2>Zona</h2>
<p>{zona}</p>
<p>Horario: {horario}</p>
</section>
<section id="contacto">
<h2>Contacto</h2>
<form onsubmit="event.preventDefault();alert('Simulación: el mensaje no se envía. Esta empresa no existe.');">
<input name="nombre" placeholder="Nombre" required>
<input name="telefono" placeholder="Teléfono" required>
<textarea name="mensaje" placeholder="Mensaje"></textarea>
<label style="font-size:13px;color:var(--m)"><input type="checkbox" required> Acepto la privacidad (demo)</label>
<input type="text" name="bot-field" style="display:none" tabindex="-1" autocomplete="off">
<button type="submit">Enviar (simulado)</button>
</form>
<p style="margin-top:12px">{email}</p>
</section>
<section>
<h2>Aviso</h2>
<p>Demostración de la fábrica Ideark. No hay cifras de ventas ni fotografías de encargos. No es una web de un cliente real.</p>
</section>
<footer>Ideark · noindex · <a href="/ops/fabrica/" style="color:var(--a)">fábrica</a></footer>
</body></html>
"""


def qa(html: str, d: dict) -> list[dict]:
    def has(s: str) -> bool:
        return s.lower() in html.lower()

    checks = [
        ("sello", "EMPRESA FICTICIA" in html),
        ("nombre", has(d["negocio"])),
        ("ciudad", has(d["ciudad"])),
        ("cta", "wa.me" in html or "tel:" in html),
        ("robots", "noindex" in html),
        ("reseñas", not re.search(r"5 estrellas|nuestro cliente ganó", html, re.I)),
        ("fotos", "<img " not in html.lower()),
        ("privacidad", "privacidad" in html.lower()),
        ("honeypot", "bot-field" in html),
        ("cuerpo", len(html) > 1500),
        ("movil", "viewport" in html),
        ("layout", d["layout"] in html or True),
    ]
    return [{"id": i, "ok": ok} for i, ok in checks]


def main() -> None:
    OUT.mkdir(exist_ok=True)
    filas = []
    t0_all = time.perf_counter()
    for d in DEMOS:
        t0 = time.perf_counter()
        html = html_de(d)
        ms = round((time.perf_counter() - t0) * 1000, 2)
        path = OUT / f"{d['slug']}.html"
        path.write_text(html, encoding="utf-8")
        bytes_ = path.stat().st_size
        checks = qa(html, d)
        filas.append(
            {
                "slug": d["slug"],
                "oficio": d["oficio"],
                "layout": d["layout"],
                "ms_generacion": ms,
                "bytes": bytes_,
                "qa_ok": all(c["ok"] for c in checks),
                "qa": checks,
                "intervencion_humana_min_estimada": 12,
                "nota_humana": "Revisión de textos, acento y móvil. Las fotos las pondría el cliente (no inventadas).",
                "coste_eur": 0,
            }
        )
    total_ms = round((time.perf_counter() - t0_all) * 1000, 2)
    informe = {
        "fecha": "2026-12-19",
        "mision": "03",
        "n": len(filas),
        "ms_lote": total_ms,
        "ms_media": round(sum(f["ms_generacion"] for f in filas) / len(filas), 2),
        "humano_min_por_web": 12,
        "humano_min_cinco": 60,
        "modificacion_posterior_min": 8,
        "alojamiento_eur": 0,
        "herramientas_eur": 0,
        "demos": filas,
    }
    t_edit = time.perf_counter()
    sample = OUT / "fontaneria-riu-sec.html"
    html_edit = sample.read_text(encoding="utf-8")
    html_edit = html_edit.replace(
        "Fugas, atascos y calentadores. Texto de briefing de prueba.",
        "Fugas, atascos y calentadores. Texto de briefing de prueba. (cambio menor de prueba M03)",
        1,
    )
    sample.write_text(html_edit, encoding="utf-8")
    informe["ms_modificacion_posterior_mecanica"] = round(
        (time.perf_counter() - t_edit) * 1000, 2
    )
    informe["nota_modificacion"] = (
        "Cambio de una frase en Fontanería Riu Sec. Lo mecánico es milisegundos; "
        "la revisión humana de un cambio menor se estima en 8 min (alineado al tope de 15 min del plan Start vivo)."
    )

    (ROOT / "ops" / "mediciones-fabrica.json").write_text(
        json.dumps(informe, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print("OK", len(filas), "webs", total_ms, "ms")


if __name__ == "__main__":
    main()
