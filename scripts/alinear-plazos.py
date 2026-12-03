# -*- coding: utf-8 -*-
"""Alinea plazos y la frase de propiedad con la campaña. No toca las demos."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PARES = [
    ("lista en 14 días", "demostración en 48 horas laborables"),
    ("Lista en 14 días", "Demostración en 48 horas laborables"),
    ("Web lista en 14 días", "Demostración en 48 horas laborables"),
    ("online en 14 días", "publicación en el plazo acordado al contratar"),
    ("La web publicada sigue siendo tuya", "En Ideark Business, dominio, contenidos y uso se confirman por escrito antes de contratar"),
    ("la web publicada sigue siendo tuya", "en Ideark Business, dominio, contenidos y uso se confirman por escrito antes de contratar"),
    ("La web sigue siendo tuya", "Dominio, contenidos y uso se confirman por escrito antes de contratar"),
    ("la web sigue siendo tuya", "dominio, contenidos y uso se confirman por escrito antes de contratar"),
    ("te entregamos los archivos", "las condiciones de entrega se confirman por escrito antes de contratar"),
]
n = 0
for p in ROOT.rglob("*.html"):
    if "demos" in p.parts or "propuesta" in p.parts:
        continue
    t = p.read_text(encoding="utf-8")
    o = t
    for a, b in PARES:
        t = t.replace(a, b)
    if t != o:
        p.write_text(t, encoding="utf-8", newline="\n")
        n += 1
        print(p.relative_to(ROOT).as_posix())
print("files", n)
