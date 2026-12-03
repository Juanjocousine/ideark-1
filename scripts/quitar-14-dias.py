# -*- coding: utf-8 -*-
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
PARES = [
    ("guardar el hueco de 14 días", "seguir sin compromiso hasta confirmar"),
    ("el hueco de 14 días", "seguir sin compromiso hasta confirmar"),
    ("en unos 14 días", "en el plazo acordado al contratar"),
    ("en 14 días", "en el plazo acordado al contratar"),
    ("14 días para publicar la base", "publicación en el plazo acordado al contratar"),
    ("14 días para la base", "publicación en el plazo acordado al contratar"),
    ("14 días con materiales", "publicación en el plazo acordado, con los materiales"),
    ("14 días con fotos", "el plazo acordado al contratar, con fotos"),
    (". 14 días.", ". La publicación se acuerda al contratar."),
    (", 14 días.", ". La publicación se acuerda al contratar."),
    (" 14 días.", " La publicación se acuerda al contratar."),
    ("14 días", "el plazo acordado al contratar"),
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
