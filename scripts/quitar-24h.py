# -*- coding: utf-8 -*-
"""Sustituye el presupuesto en 24 h. No toca un servicio que atiende 24 h."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PARES = [
    ("presupuesto por escrito en 24 horas", "la demostración en 48 horas laborables"),
    ("Presupuesto por escrito en 24 horas", "La demostración en 48 horas laborables"),
    ("por escrito en 24 horas", "con la demostración en 48 horas laborables"),
    ("Presupuesto por escrito en 24 h", "Demostración en 48 horas laborables"),
    ("presupuesto por escrito en 24 h", "demostración en 48 horas laborables"),
    ("Presupuesto escrito en 24 h", "Demostración en 48 horas laborables"),
    ("presupuesto escrito en 24 h", "demostración en 48 horas laborables"),
    ("Presupuesto en 24 h", "Demostración en 48 horas laborables"),
    ("presupuesto en 24 h", "demostración en 48 horas laborables"),
    ("Precio por escrito en 24 h", "Demostración en 48 horas laborables"),
    ("precio por escrito en 24 h", "demostración en 48 horas laborables"),
    ("Precio escrito en 24 h", "Demostración en 48 horas laborables"),
    ("precio escrito en 24 h", "demostración en 48 horas laborables"),
    ("Precio cerrado en 24 h", "Demostración en 48 horas laborables"),
    ("precio cerrado en 24 h", "demostración en 48 horas laborables"),
    ("Precio en 24 h", "Demostración en 48 horas laborables"),
    ("precio en 24 h", "demostración en 48 horas laborables"),
    ("en 24 h, por WhatsApp", "en 48 horas laborables"),
    ("en 24 h de la llamada", "de la demostración, en 48 horas laborables"),
    ("WhatsApp en 24 h", "demostración en 48 horas laborables"),
    ("en 24 h", "en 48 horas laborables"),
    ("5 páginas con hosting, dominio y cambios pequeños", "5 páginas, alojamiento, dominio y dos cambios de contenido al mes, que no se acumulan"),
]
n = 0
for p in ROOT.rglob("*.html"):
    if "demos" in p.parts:
        continue
    t = p.read_text(encoding="utf-8")
    o = t
    for a, b in PARES:
        t = t.replace(a, b)
    if t != o:
        p.write_text(t, encoding="utf-8", newline="\n")
        n += 1
print("files", n)
