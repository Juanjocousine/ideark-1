# -*- coding: utf-8 -*-
"""Sustituye la oferta web antigua por Ideark Business. No toca netlify.toml."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP = {"netlify.toml"}
EXTS = {".html", ".txt", ".md"}

REPLACEMENTS = [
    ("199 € de alta + 29 €/mes + IVA", "59 €/mes + IVA, con alta de 0 €"),
    ("199 € de alta y 29 €/mes + IVA", "59 €/mes + IVA, con alta de 0 €"),
    ("199 € de alta y 29 €/mes de mantenimiento", "59 €/mes + IVA, con alta de 0 €"),
    ("199 € de alta y 29 €/mes", "59 €/mes + IVA, con alta de 0 €"),
    ("199 € de alta, 29 € al mes + IVA", "59 €/mes + IVA, con alta de 0 €"),
    ("199 € de puesta en marcha y 29 € al mes", "alta de 0 € y 59 € al mes"),
    ("199 euros de alta y 29 euros al mes", "alta de 0 euros y 59 euros al mes"),
    ("199 euros y 29 al mes", "59 euros al mes, con alta de 0 euros"),
    ("199€ + 29€/mes + IVA", "59 €/mes + IVA, alta 0 €"),
    ("199€ + 29€/mes", "59 €/mes, alta 0 €"),
    ("199 € + 29 €/mes", "59 €/mes, alta 0 €"),
    ("199€ y 29€ al mes", "59 €/mes, alta 0 €"),
    ("199 € y 29 € al mes", "59 € al mes, alta 0 €"),
    ("199 € y 29 €/mes", "59 €/mes, alta 0 €"),
    ("Desde 199€ + 29€/mes", "Ideark Business, 59 €/mes y alta 0 €"),
    ("desde 199€ + 29€/mes", "Ideark Business, 59 €/mes y alta 0 €"),
    ("Desde 199 € + IVA", "Ideark Business, 59 €/mes + IVA y alta 0 €"),
    ("Con 199 € de alta y 29 €/mes", "Con Ideark Business, 59 €/mes y alta 0 €"),
    ("empieza en 199 € de alta y 29 €/mes", "empieza en Ideark Business: 59 €/mes y alta 0 €"),
    ("son 199 € de alta y 29 €/mes", "son 59 €/mes + IVA, con alta de 0 €"),
    ("cuesta 199 € de alta y 29 €/mes", "cuesta 59 €/mes + IVA, con alta de 0 €"),
    ("Web básica (199 € + 29 €/mes)", "Ideark Business (59 €/mes, alta 0 €)"),
    ("Web básica 199 € + 29 €/mes", "Ideark Business, 59 €/mes y alta 0 €"),
    ("Web básica 199€ + 29€/mes", "Ideark Business, 59 €/mes"),
    ("Web básica · 199€ + 29€/mes", "Ideark Business · 59 €/mes, alta 0 €"),
    ("Web básica — 199€ + 29€/mes + IVA", "Ideark Business — 59 €/mes + IVA, alta 0 €"),
    ("Web básica — 199 € + 29 €/mes + IVA", "Ideark Business — 59 €/mes + IVA, alta 0 €"),
    ("Web básica — 199€ + 29€/mes", "Ideark Business — 59 €/mes, alta 0 €"),
    ("desde 499 € de alta + 49 €/mes + IVA", "lo que no cabe en Ideark Business, a presupuesto"),
    ("Desde 499 € de alta y 49 €/mes de mantenimiento, + IVA", "Lo que no cabe en las 5 páginas, a presupuesto"),
    ("desde 499 € + 49 €/mes + IVA", "a presupuesto"),
    ("Desde 499 € + 49 €/mes + IVA", "a presupuesto"),
    ("desde 499€ + 49€/mes", "a presupuesto"),
    ("Desde 499 € + 49 €/mes + IVA", "a presupuesto"),
    ("499 € + 49 €/mes + IVA", "a presupuesto"),
    ("499 € + 49 €/mes", "a presupuesto"),
    ("499€ + 49€/mes", "a presupuesto"),
    ("desde 499 €", "a presupuesto"),
    ("Desde 499 €", "A presupuesto"),
    ("desde 499€", "a presupuesto"),
    ("Desde 499€", "A presupuesto"),
    ("hasta 20 páginas", "hasta 5 páginas"),
    ("Hasta 20 páginas", "Hasta 5 páginas"),
    ("Cada página de más se cobra aparte", "Lo que pase de 5 páginas se presupuesta"),
    ("cada página de más se cobra aparte", "lo que pase de 5 páginas se presupuesta"),
    ("Cada página de más se cobra aparte.", "Lo que pase de 5 páginas se presupuesta."),
    ("Mantenimiento de 29 €/mes en la Web básica y de 49 €/mes en la web a medida", "Mantenimiento de Ideark Business: 59 €/mes + IVA. Lo que no entra en las 5 páginas, a presupuesto"),
    ("En la Web básica son 29 €/mes. En la web a medida, 49 €/mes.", "Ideark Business son 59 €/mes + IVA."),
    ("+ <strong>29 €/mes</strong>", "+ <strong>59 €/mes</strong>"),
    ("+ <strong>49 €/mes</strong> de mantenimiento", "alta <strong>0 €</strong>. El mantenimiento va en los 59 €/mes"),
    ("+ 29 €/mes de mantenimiento", "+ 59 €/mes, alta 0 €"),
    ("+ 29 €/mes + IVA", "+ 59 €/mes + IVA, alta 0 €"),
    ("de alta + 29 €/mes + IVA", "59 €/mes + IVA, alta 0 €"),
    ("de alta + 49 €/mes + IVA", "a presupuesto, fuera de Ideark Business"),
    ("+ 49 €/mes + IVA. Hosting, dominio y cambios.", "Ampliación a presupuesto."),
    ("29 €/mes + IVA en la Web básica y 49 €/mes + IVA en la web a medida", "59 €/mes + IVA en Ideark Business. Lo demás, a presupuesto"),
    ("El alojamiento de la Web básica va en sus 29 €/mes + IVA, y el de la web a medida en sus 49 €/mes + IVA", "El alojamiento de Ideark Business va en los 59 €/mes + IVA"),
    ("Entra en el mantenimiento de cada tarifa, 29 €/mes en la Web básica y 49 €/mes en la web a medida", "Entra en los 59 €/mes + IVA de Ideark Business"),
    ("Qué incluyen los 29 € al mes", "Qué incluyen los 59 € al mes"),
    ("¿Qué incluyen los 29 euros al mes?", "¿Qué incluyen los 59 euros al mes?"),
    ("¿Qué incluyen los 29 € al mes?", "¿Qué incluyen los 59 € al mes?"),
    ("dentro de los 29 €/mes", "dentro de los 59 €/mes"),
    ("dentro de los 29 €", "dentro de los 59 €"),
    ("Los 29 € de la Web básica", "Los 59 € de Ideark Business"),
    ("los 29 euros al mes", "los 59 euros al mes"),
    ("Los 29 euros al mes", "Los 59 euros al mes"),
    ("los 29 € al mes", "los 59 € al mes"),
    ("por 29 €/mes", "por 59 €/mes"),
    ("Web básica", "Ideark Business"),
    ("web básica", "Ideark Business"),
    ('"price": "199"', '"price": "59"'),
    ('"priceRange": "199 € - 499 € + IVA"', '"priceRange": "59 €/mes + IVA"'),
    ("precio-num\">199 €", "precio-num\">59 €<span class=\"ib-mes\">/mes</span>"),
    ("stat-num\">199 <span>€</span>", "stat-num\">59 <span>€/mes</span>"),
    ("Reserva de 50 € en la Ideark Business", "Alta de 0 €"),
    ("reserva de 50 € en la Ideark Business", "alta de 0 €"),
    ("Reserva de 50 euros en la Ideark Business", "Alta de 0 euros"),
    ("La reserva de 50 euros en la Ideark Business aparta el hueco; en una web a medida la", "La alta es de 0 euros. Si el encargo se sale de las 5 páginas, la"),
]


def main() -> None:
    changed = []
    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in EXTS or path.name in SKIP:
            continue
        if "node_modules" in path.parts or path.name == "aplicar-oferta-business.py":
            continue
        text = path.read_text(encoding="utf-8")
        new = text
        for old, repl in REPLACEMENTS:
            new = new.replace(old, repl)
        if new != text:
            path.write_text(new, encoding="utf-8", newline="\n")
            changed.append(str(path.relative_to(ROOT)))
    print("\n".join(changed))
    print("TOTAL", len(changed))


if __name__ == "__main__":
    main()
