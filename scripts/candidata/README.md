# Ensayo del recorrido comercial

Todo ocurre en local, con las funciones reales de pago y un Stripe simulado. No hay claves, cobros ni envíos.

```
node --test scripts/candidata/*.test.mjs
node scripts/publicar.mjs
node scripts/candidata/servidor.mjs 5196        # --apagado para ver la web como en producción
```

Abre http://127.0.0.1:5196/. En `/__sim` se ven los envíos y se pueden apagar los pagos o provocar fallos.

Prueba en navegador (Chrome y `playwright-core`):

```
node scripts/candidata/servidor.mjs 5197 &
PLAYWRIGHT=/ruta/a/playwright-core/index.mjs CHROME=/ruta/a/chrome node scripts/candidata/navegador.mjs http://127.0.0.1:5197
```

Las pruebas marcadas `todo` recogen carencias conocidas del backend de pagos.
