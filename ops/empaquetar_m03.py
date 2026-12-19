"""ZIP único de entrega Misión 03. Sin tokens ni _*.py."""
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "ops" / "entrega-m03.zip"

FILES = [
    "ops/netlify-diagnostico.json",
    "ops/catalogo-publicado.json",
    "ops/mediciones-fabrica.json",
    "ops/plan-cinco-clientes.html",
    "ops/continuidad-m03.md",
    "ops/pruebas-m03.md",
    "ops/registro.json",
    "ops/mesa.html",
    "ops/seguimiento.html",
    "ops/economia.html",
    "ops/legal.html",
    "ops/index.html",
    "ops/borradores/condiciones-encargo.md",
    "ops/borradores/checklist-fiscal.md",
    "ops/borradores/encargo-tratamiento.md",
    "js/fabrica.js",
    "js/mesa.js",
    "js/pipeline.js",
    "demo-ficticio/index.html",
    "demo-ficticio/fontaneria-riu-sec.html",
    "demo-ficticio/salon-bruma.html",
    "demo-ficticio/casa-ensayo.html",
    "demo-ficticio/jardines-ensayo.html",
    "demo-ficticio/taller-el-palmar.html",
    "estado-panel.json",
    "ops/test_mision03.py",
    "ops/generar_demos.py",
]

LEEME = """IDEARK — Misión 03 — entrega
Rama: ops/mision-03-cinco-clientes
Candidato: python ops/serve.py → http://127.0.0.1:8765/ops/
No publicar. No fusionar main. 0 €.

Contenido:
- ops/netlify-diagnostico.json — cuenta CLI ≠ proyecto ideark. Pedir Viewer.
- demo-ficticio/ — cinco empresas ficticias.
- ops/mediciones-fabrica.json — tiempos reales de generación.
- ops/plan-cinco-clientes.html — captación inbound.
- ops/economia.html — 199 vivo vs 399 rama vs 59 interno. No precios definitivos.
- ops/mesa.html — mantenimiento.
- ops/borradores/ — legales para revisión profesional.
- ops/continuidad-m03.md — siguiente paso.

Petición a Dirección General: invitación de solo lectura a
https://app.netlify.com/projects/ideark/overview para pruebas.cousine@gmail.com.
"""


def main() -> None:
    if OUT.exists():
        OUT.unlink()
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("LEEME-M03.txt", LEEME)
        for rel in FILES:
            p = ROOT / rel
            if not p.exists():
                raise SystemExit("falta " + rel)
            z.write(p, rel.replace("\\", "/"))
    print("ZIP", OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
