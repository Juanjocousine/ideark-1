# -*- coding: utf-8 -*-
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
PARES = [
    ("Catorce días si las fotos llegan al empezar.", "La demostración tiene como objetivo 48 horas laborables. La publicación se acuerda al contratar."),
    ("cambios pequeños de textos, fotos y horarios", "dos cambios de contenido al mes, que no se acumulan"),
    ("hosting, dominio y cambios pequeños", "alojamiento, dominio y dos cambios de contenido al mes, que no se acumulan"),
    ("hosting, dominio .es y los cambios pequeños", "alojamiento, dominio y dos cambios de contenido al mes, que no se acumulan"),
    ("dominio y cambios pequeños", "dominio y dos cambios de contenido al mes, que no se acumulan"),
    ("con los cambios pequeños incluidos", "con los dos cambios de contenido al mes, que no se acumulan"),
    ("los cambios pequeños incluidos", "los dos cambios de contenido al mes, que no se acumulan"),
    ("y cambios pequeños", "y dos cambios de contenido al mes, que no se acumulan"),
    ("Presupuesto por escrito en las 24 h siguientes a la charla", "La demostración tiene como objetivo 48 horas laborables"),
    ("en las 24 h siguientes a la charla", "con la demostración, cuyo objetivo son 48 horas laborables"),
    ("en menos de 24 horas", "con el objetivo de 48 horas laborables para la demostración"),
    ("Respondemos en menos de 24 horas", "La demostración tiene como objetivo 48 horas laborables"),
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
