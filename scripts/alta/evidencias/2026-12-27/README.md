# IDEARK Web #3: un presupuesto ficticio de principio a fin (27/12/2026)

> Nota del 02/01/2027: evidencia histórica. Business tiene ahora un alta fija de 499 €, así que el presupuesto ya no dice «desde» y `--importe` no es necesario.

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

## Prueba en la pantalla real de Comercial (27/12, 21:30)
[C] `6-para-comercial.csv` cargado en «Importación y bloqueos» de ideark-comercial PR #1 (`9f9d1f8`), modo demo con datos ficticios (`vite --mode demo`, sin Supabase), Chromium a 390 px. Sin errores de JavaScript y sin peticiones fuera del equipo.

| Captura | Resultado |
|---|---|
| `c1-vista-previa.jpg` | 1 fila válida, 0 con errores: Bar Ficticio La Marina, 600 00 00 02, Hostelería, Sagunto |
| `c2-importado.jpg` | «Importados 1 de 1. 0 con errores» |
| `c3-negocios.jpg` | El bar aparece en Negocios |
| `c4-reimport-duplicado.jpg` | Al cargar el mismo CSV otra vez: «Ya existe en Ideark (mismo teléfono)», 0 válidas. No se duplica |

Lo que **no** hace todavía: entra como negocio «Sin revisar», igual que un contacto en frío, y Comercial avisa de cotejarlo con la Lista Robinson antes de repartirlo. Un cliente que ya aceptó y pagó el anticipo no debería repartirse como prospecto. Falta convertirlo a oportunidad o cliente a mano (pantalla «Convertir» de Comercial) antes de enviar el proyecto a Studio. La validación del municipio contra `ideark.zonas` solo existe con la base real, así que no se ha probado aquí.
