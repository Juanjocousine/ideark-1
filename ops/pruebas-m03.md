# Pruebas Misión 03 — 2026-12-19

Entorno: `python ops/serve.py` → http://127.0.0.1:8765  
No producción. No cobros. No contactos reales.

## Automáticas

- `python ops/test_mision01.py` → OK (53 HTML)
- `python ops/test_mision02.py` → OK
- `python ops/test_mision03.py` → OK

## HTTP local (pretty URLs)

200: `/ops/`, `/ops/mesa`, `/demo-ficticio/`, cinco slugs de demo, `/ops/seguimiento`, `/ops/plan-cinco-clientes`, `/ops/fabrica/`

`/ops/economia.html` 200 (pretty `/ops/economia` añadido en `_redirects`; requiere recarga del serve.py)

## Navegador

- `/ops/`: hub Misión 03 visible, noindex, 0 €.
- Fontanería Riu Sec, Salón Bruma, Casa Ensayo, Jardines Ensayo: sello EMPRESA FICTICIA, CTA WhatsApp, sin fotos inventadas.
- Mesa: 0 clientes de pago, 5 demos, ticket de Forms bloqueado. Alta de tarea «Cambio menor de prueba M03 (ficticio)» → 6 tickets, 3 abiertos.
- Fábrica: cargar Taller El Palmar → QA 11/11 OK.
- Móvil 390px (Jardines): grid de servicios en una columna.

## No hecho a propósito

- No clic en WhatsApp de producción.
- No envío de formularios Netlify.
- No relleno con nombres de empresas reales.
