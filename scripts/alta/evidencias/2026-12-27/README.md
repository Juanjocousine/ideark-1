# IDEARK Web #3: un presupuesto ficticio de principio a fin (27/12/2026)

[Claude · 06]. Todo inventado: «Bar Ficticio La Marina», teléfono 600000002, correo `@ejemplo.invalid`, IBAN con banco 0000. Sin envíos, sin Netlify, sin cobros. Las fechas posteriores al 27/12 se han simulado con `--fecha`/`--hoy`.

| Paso | Orden | Resultado |
|---|---|---|
| 0. Solicitud del formulario `contacto-ideark` | `0-envio-ficticio.json` | Bar de tapas en Sagunto, plan IDEARK Business |
| 1. Presupuesto listo para copiar | `node scripts/alta/cli.mjs envios.json CARPETA --borradores` → `1-presupuesto.txt` | Desde 499 € + 69 €/mes sin IVA (603,79 € y 83,49 € con IVA), con lo que falta pedir: municipios y oficios |
| 2. Ficha y primera web de prueba | `2-ficha-fabrica.json`, `borrador-portada.jpg`, `borrador-contacto.jpg` | Sector restaurante detectado; borrador con aviso «aún no es su web», `noindex`, 0 errores de JavaScript |
| 3. Enviado y aceptado | `seguimiento.mjs marcar ID enviado` / `aceptado --importe 499` | Cobro `IDK-M3RXZ6`: anticipo 301,90 € y final 301,89 € |
| 4. Llega el anticipo | `seguimiento.mjs conciliar extracto.txt --aplicar` → `3-conciliacion-anticipo.txt` | Transferencia con referencia apuntada; Bizum sin concepto ignorado |
| 5. Agenda del día siguiente | `4-agenda-28-12.txt` | «Empezar o seguir la web (anticipo cobrado)» |
| 6. Web terminada, pago final | `marcar ID terminado`, `cobro ID` → `5-pago-final.txt` | Texto del segundo pago listo para copiar |
| 7. **Salida hacia Studio** | `node scripts/alta/comercial.mjs CARPETA` → `6-para-comercial.csv` | CSV de «Importación y bloqueos» de Comercial. Leído con el propio `leerCsv` de ideark-comercial: 1 fila, 0 columnas que falten |

## Por qué la salida va a Comercial y no directamente a Studio
Studio #2 (`52e15f0`) solo admite entregas `ideark.studio.project-handoff` 0.1.0 con `source: ideark-comercial` y el UUID del proyecto de Comercial. El camino documentado (docs/ECOSISTEMA.md de ideark-comercial) es Ideark.es → Comercial → Studio. Escribir aquí esa entrega sería hacerse pasar por Comercial, así que esto deja el alta lista para entrar en Comercial, y la entrega a Studio sale de Comercial (Comercial #1, de 04/05).

Sin probar [?]: la importación en la pantalla real de Comercial (valida además que el municipio esté en `ideark.zonas`).
