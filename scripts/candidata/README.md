# Ensayo del recorrido comercial

Todo ocurre en local, con las funciones reales de pago y un Stripe simulado. No hay claves, cobros ni envíos.

```
node --test scripts/candidata/*.test.mjs
node scripts/publicar.mjs
node scripts/candidata/servidor.mjs 5196        # --apagado como en producción, --enlaces solo con enlaces
```

Abre http://127.0.0.1:5196/. En `/__sim` se ven los envíos y se pueden apagar los pagos o provocar fallos.

Prueba en navegador (Chrome y `playwright-core`):

```
node scripts/candidata/servidor.mjs 5197 &
PLAYWRIGHT=/ruta/a/playwright-core/index.mjs CHROME=/ruta/a/chrome node scripts/candidata/navegador.mjs http://127.0.0.1:5197
```

## Prueba de humo en el sandbox de Stripe

```
node scripts/candidata/humo-stripe.mjs --simulado
read -rs STRIPE_SECRET_KEY && export STRIPE_SECRET_KEY     # clave sk_test_ de la cuenta Ideark
IDEARK_STRIPE_CUENTA=acct_XXXX node scripts/candidata/humo-stripe.mjs [--pagar]
```

Ejecuta en local las funciones de cobro. Rechaza claves reales y otras cuentas antes de crear nada. Comprueba reserva, enlace con cuota, duplicados, cancelación y retorno, y caduca las sesiones que abre.

Stripe no permite completar un Checkout por API. Con `--pagar`, el script muestra dos enlaces para pagarlos a mano con la tarjeta 4242; después cancela la suscripción, devuelve el cobro único y borra los clientes. El historial de pagos de prueba permanece en Stripe. Usa una clave secreta de prueba: una restringida puede no tener todos los permisos.

### Modo guiado (Windows)

Doble clic en `probar-stripe.cmd`, o `node scripts/candidata/humo-stripe.mjs --guiada`. En Windows basta copiar la clave y pulsar Intro: la lee del portapapeles y lo vacía. No la muestra ni la guarda, enseña la cuenta para confirmarla y prueba el modo solo enlaces con un único pago manual. Requiere Node 20 o superior.
