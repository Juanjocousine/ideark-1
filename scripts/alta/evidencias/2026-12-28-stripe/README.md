# Cobro con tarjeta por Stripe: alta + cuota, SIMULADO (28/12/2026)

Decisión de Juanjo del 28/12/2026 (Control #8, comentario 8156871035): IDEARK Web cobrará con tarjeta por Stripe el alta y la cuota. Orden 28/12 noche de 00: dejarlo **solo simulado**, con impago, baja y paso a Comercial.

**Nada está activado.** No hay cuenta de Stripe, claves, función de Netlify ni endpoint. El módulo no hace llamadas de red. Los clientes, importes de prueba y eventos son inventados. `scripts/` no entra en `dist` (`scripts/publicar.mjs`), así que esta carpeta no se publica.

## Qué hay

| Archivo | Qué es |
|---|---|
| `../../stripe-simulado.mjs` | Lógica pura: sesión de Checkout que se crearía, verificación de `Stripe-Signature`, aplicación de eventos al estado de `seguimiento.mjs`, impago y baja |
| `../../stripe-simulado.test.mjs` | 11 pruebas |
| `../../stripe-demo.mjs` | Recorrido con tres clientes inventados que genera esta evidencia |
| `recorrido-390.png` | La página del recorrido a 390 px (móvil) |
| `recorrido.html` | La misma página, abierta en local |
| `recorrido-comercial.csv` | El CSV que sale para Comercial (formato de `comercial.mjs`, sin cambios) |

## Cómo funciona

1. **Al aceptar:** Checkout en modo `payment` por el anticipo, el 50 % del alta con IVA. Start: 199 € + IVA = 240,79 €, así que el anticipo es de 120,40 €.
2. **Anticipo cobrado:** el aviso `checkout.session.completed` apunta `cobro.pagos.anticipo` igual que la conciliación por transferencia. La ficha pasa a Comercial con el CSV de siempre (`comercial.mjs`). No hay un formato nuevo y Studio sigue recibiendo solo entregas de Comercial.
3. **Web terminada:** Checkout en modo `subscription` con el pago final (120,39 €, cargo único) y la cuota (39 € + IVA = 47,19 €/mes). La cuota empieza ese día. Así lo dicen `interno/comercial/facturacion.md` («El mantenimiento se factura desde la activación») y el texto de pago de `cobros.mjs`. `marcar publicado` sigue exigiendo el pago final.
4. **Impago:** `invoice.payment_failed` abre el impago y pide avisar por escrito. El plazo de 15 días cuenta **desde el aviso apuntado**, como dicen las condiciones generales. Sin ese aviso no se puede suspender. `invoice.paid` lo cierra y, si la web estaba suspendida, pide volver a publicarla.
5. **Baja:** no hay permanencia. Con `cancel_at_period_end`, la web sigue publicada hasta el final del periodo pagado y no se cobra más. Con `customer.subscription.deleted` toca despublicar, y los contenidos se pueden exportar durante 30 días.
6. **Defensas:** un evento repetido no se apunta dos veces. Uno en modo real (`livemode`) se rechaza. Un importe o una referencia que no cuadran se dejan para revisar. Una firma mala, caducada (más de 300 s) o sin secreto se rechaza antes de leer el evento.

## Prueba

```
node scripts/alta/stripe-demo.mjs /tmp/recorrido.html
node --test scripts/alta/*.test.mjs        # 76/76 (65 previas + 11 nuevas)
```

## Estado

**Preparado.** Ni fusionado ni publicado. Es solo código interno: al fusionarlo no cambia nada de lo que se ve en ideark.es.

**Reversión:** revertir el merge. No toca la web ni datos reales, y las 65 pruebas previas no cambian.

## Pasos para activarlo de verdad (necesitan la autorización de Juanjo)

1. Crear la cuenta de Stripe y trabajar primero en modo de prueba.
2. Añadir una función de Netlify que cree la sesión con estos parámetros y otra que reciba los webhooks con `verificarFirma` + `aplicarEvento`. Las claves van en variables de entorno, nunca en el repositorio.
3. Ensayo completo en modo de prueba con tarjetas de prueba.
4. Cambiar los textos de la web y de `interno/comercial/facturacion.md`, que hoy dicen «por transferencia» y «Stripe no se activa».

## Decisiones imprescindibles de Juanjo

1. Con tarjeta, ¿se mantiene el alta en dos pagos del 50 % (lo que dice la web hoy) o se cobra entera al aceptar? El código sigue la web.
2. ¿IVA incluido en el precio de Stripe (lo que hace el simulador) o Stripe Tax? Stripe Tax puede tener coste: PENDIENTE DE VERIFICAR.
3. Comisiones de Stripe por tarjeta y qué factura emite la gestoría por cada cobro: PENDIENTE DE VERIFICAR, sin fuente comprobada hoy.
