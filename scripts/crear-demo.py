# -*- coding: utf-8 -*-
"""Crea una portada de demostración a partir de una ficha JSON.

Uso: python scripts/crear-demo.py demos/fichas/taller-llevant.json

La ficha pide nombre, sector, localidad, teléfono y hasta tres servicios.
Colores y foto son opcionales: si faltan, se usa la paleta del sector
y el ejemplo ya publicado en /demos/. Sale una sola portada, no una web completa,
en /demos/preview/<slug>/ con noindex.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SECTORES = {
    "peluqueria": {"etiqueta": "Peluquería", "fondo": "#fbf6f1", "texto": "#2b211c", "suave": "#7a6a60", "acento": "#b4553a", "boton": "#ffffff", "foto": "/img/proyectos/demo-peluqueria.webp", "base": "/demos/peluqueria/"},
    "restaurante": {"etiqueta": "Restaurante", "fondo": "#f8f3ea", "texto": "#1f2a22", "suave": "#64705f", "acento": "#c8742a", "boton": "#ffffff", "foto": "/img/proyectos/demo-restaurante.webp", "base": "/demos/restaurante/"},
    "taller": {"etiqueta": "Taller", "fondo": "#111316", "texto": "#eef0f3", "suave": "#9aa3ae", "acento": "#ffc400", "boton": "#111316", "foto": "/img/proyectos/demo-taller.webp", "base": "/demos/taller/"},
    "clinica": {"etiqueta": "Clínica", "fondo": "#f4faf9", "texto": "#0f2a2e", "suave": "#56706f", "acento": "#0e8f86", "boton": "#ffffff", "foto": "/img/proyectos/demo-clinica-dental.webp", "base": "/demos/clinica-dental/"},
    "abogados": {"etiqueta": "Abogados", "fondo": "#f7f5f0", "texto": "#16233b", "suave": "#5d6779", "acento": "#a07d3b", "boton": "#16233b", "foto": "/img/proyectos/demo-abogados.webp", "base": "/demos/abogados/"},
    "guarderia": {"etiqueta": "Escuela infantil", "fondo": "#fffaf0", "texto": "#2f3a56", "suave": "#6b7591", "acento": "#ff7a59", "boton": "#ffffff", "foto": "/img/proyectos/demo-guarderia.webp", "base": "/demos/guarderia/"},
    "otro": {"etiqueta": "Negocio local", "fondo": "#080c14", "texto": "#e8edf5", "suave": "#8a96a8", "acento": "#00e5ff", "boton": "#081018", "foto": "", "base": "/#ejemplos"},
}
ALIASES = {
    "peluquería": "peluqueria", "peluqueria": "peluqueria",
    "restaurante": "restaurante", "bar": "restaurante",
    "taller": "taller", "clínica": "clinica", "clinica": "clinica",
    "abogados": "abogados", "despacho": "abogados",
    "escuela infantil": "guarderia", "guarderia": "guarderia", "otro": "otro",
}


def esc(valor):
    return html.escape(str(valor or ""), quote=True)


def slugify(texto):
    texto = texto.lower().strip()
    texto = texto.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")
    texto = re.sub(r"[^a-z0-9]+", "-", texto).strip("-")
    if not texto or ".." in texto:
        raise SystemExit("El slug no es válido.")
    return texto


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Uso: python scripts/crear-demo.py demos/fichas/nombre.json")
    ficha_path = Path(sys.argv[1])
    ficha = json.loads(ficha_path.read_text(encoding="utf-8"))
    sector = ALIASES.get(str(ficha.get("sector", "otro")).strip().lower(), "otro")
    base = dict(SECTORES[sector])
    colores = ficha.get("colores") or {}
    for clave, destino in (("fondo", "fondo"), ("texto", "texto"), ("acento", "acento")):
        if colores.get(clave):
            base[destino] = colores[clave]
    slug = slugify(ficha.get("slug") or ficha["nombre"])
    nombre = ficha["nombre"].strip()
    localidad = ficha.get("localidad", "").strip()
    servicios = [s.strip() for s in ficha.get("servicios", []) if str(s).strip()][:3]
    while len(servicios) < 3:
        servicios.append("A consultar")
    foto = ficha.get("foto") or base["foto"]
    telefono = re.sub(r"[^\d+]", "", str(ficha.get("telefono", "")))
    whatsapp = re.sub(r"\D", "", str(ficha.get("whatsapp") or telefono))
    email = ficha.get("email", "").strip()
    tel_href = f"tel:{telefono}" if telefono else ""
    wa_href = f"https://wa.me/{whatsapp}" if whatsapp else ""
    foto_html = f'<img src="{esc(foto)}" alt="Portada de demostración de {esc(nombre)}">' if foto else "<div class=\"hueco\">Aquí va una foto del negocio</div>"
    contacto = []
    if tel_href:
        contacto.append(f'<a class="btn" href="{esc(tel_href)}">Llamar</a>')
    if wa_href:
        contacto.append(f'<a class="btn secundario" href="{esc(wa_href)}" target="_blank" rel="noopener">WhatsApp</a>')
    if email:
        contacto.append(f'<a class="btn secundario" href="mailto:{esc(email)}">Email</a>')
    pagina = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(nombre)} · Portada de demostración</title>
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="https://ideark.es/demos/preview/{esc(slug)}/">
<style>
:root{{--fondo:{esc(base["fondo"])};--texto:{esc(base["texto"])};--suave:{esc(base["suave"])};--acento:{esc(base["acento"])};--boton:{esc(base["boton"])}}}
*{{box-sizing:border-box}}body{{margin:0;font-family:system-ui,sans-serif;background:var(--fondo);color:var(--texto);line-height:1.5}}
.aviso{{background:#0b0f19;color:#e8edf5;padding:10px 16px;text-align:center;font-size:.92rem}}
.aviso a{{color:#00e5ff}}
main{{max-width:980px;margin:0 auto;padding:28px 18px 64px;display:grid;gap:22px}}
.hero{{display:grid;grid-template-columns:1.1fr .9fr;gap:22px;align-items:center}}
.kicker{{letter-spacing:.08em;text-transform:uppercase;font-size:.78rem;font-weight:700;color:var(--acento)}}
h1{{font-size:clamp(2rem,5vw,3.4rem);line-height:1.05;margin:8px 0}}
p{{color:var(--suave)}}
.acciones{{display:flex;gap:10px;flex-wrap:wrap}}
.btn{{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:var(--acento);color:var(--boton);text-decoration:none;font-weight:700}}
.secundario{{background:transparent;color:var(--texto);border:1px solid currentColor}}
img,.hueco{{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:18px;background:rgba(127,127,127,.15)}}
.hueco{{display:grid;place-items:center}}
ul{{display:grid;gap:10px;padding:0;list-style:none}}
li{{border:1px solid rgba(127,127,127,.35);border-radius:14px;padding:14px 16px;font-weight:700}}
@media(max-width:760px){{.hero{{grid-template-columns:1fr}}}}
:focus-visible{{outline:2px solid var(--acento);outline-offset:3px}}
</style>
</head>
<body>
<p class="aviso">Portada de demostración. No es la web completa ni un cliente. <a href="{esc(base["base"])}">Ver el ejemplo del sector</a></p>
<main>
<section class="hero">
<div>
<p class="kicker">{esc(base["etiqueta"])}{(" · " + esc(localidad)) if localidad else ""}</p>
<h1>{esc(nombre)}</h1>
<p>Así podría quedar la portada. El resto de la web se prepara si decides seguir.</p>
<div class="acciones">{"".join(contacto)}</div>
</div>
{foto_html}
</section>
<ul>{"".join(f"<li>{esc(s)}</li>" for s in servicios)}</ul>
</main>
</body>
</html>
"""
    destino = ROOT / "demos" / "preview" / slug
    destino.mkdir(parents=True, exist_ok=True)
    (destino / "index.html").write_text(pagina, encoding="utf-8", newline="\n")
    print(f"/demos/preview/{slug}/")


if __name__ == "__main__":
    main()
