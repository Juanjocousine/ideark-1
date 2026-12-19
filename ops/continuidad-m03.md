# Continuidad — Misión 03

Rama: `ops/mision-03-cinco-clientes` (sobre `ops/mision-02-automatizacion`). No fusionar con `main`. No publicar.

## Qué hay

- Diagnóstico Netlify: `ops/netlify-diagnostico.json` (el sitio `ideark` no está en las 3 cuentas CLI).
- Fábrica con 5 layouts: `js/fabrica.js` + `ops/generar_demos.py`.
- Cinco demos: `/demo-ficticio/` (noindex).
- Mesa: `/ops/mesa.html` + `js/mesa.js` (localStorage `ideark_mesa_m03`).
- Seguimiento inbound: `/ops/seguimiento.html` (no envía).
- Plan 5 clientes: `/ops/plan-cinco-clientes.html`.
- Economía: `/ops/economia.html` usa catálogo vivo + rama + 59 €.
- Borradores legales: `ops/borradores/`.
- Mediciones: `ops/mediciones-fabrica.json`.
- Tests: `python ops/test_mision01.py`, `test_mision02.py`, `test_mision03.py`.
- Servidor local: `python ops/serve.py` → http://127.0.0.1:8765

## Bloqueo que debe resolver DG

Invitación Viewer a https://app.netlify.com/projects/ideark/overview para `pruebas.cousine@gmail.com`, o el email de la cuenta dueña. Sin eso no hay id de sitio, último deploy Netlify ni buzón de Forms.

## No tocar

Producción, `main`, DNS, credenciales, Magnexo, Multiservicios Sagunto, OficioActivo, carpeta `C:\Users\juanj\proyectos\ideark-1` (otra rama).

## Siguiente misión (propuesta)

Cuando haya Viewer: volcar Forms a CSV de la mesa. Cuando haya NIF+asesoría: facturas. Cuando DG autorice: un solo catálogo. El primero de los cinco clientes sale por inbound, no por el Hub.
