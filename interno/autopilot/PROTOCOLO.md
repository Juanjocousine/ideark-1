# Bandeja local para misiones

No está conectada a HP SERVER02 ni a ningún otro equipo. No modifica Autopilot. No guarda claves.

## Qué hace hoy

`node scripts/fabrica/adaptador.mjs` lee `interno/autopilot/entrada/*.json` y escribe el resultado en `interno/autopilot/salida/` con el mismo nombre. El índice queda en `salida/indice.json`.

Una misión lleva `id` y `tipo`. Los tipos que se ejecutan son `presupuesto`, `generar`, `validar` y `estado`. Un tipo distinto se rechaza. No hay terminal, red ni publicación.

## Qué dice la documentación de Cursor sobre ejecución sin una persona delante

Hay tres vías oficiales, y ninguna está activada aquí:

- El SDK (`@cursor/sdk` en TypeScript y `cursor_sdk` en Python) puede crear un agente local o en la nube. Para dejarlo solo, la propia guía pide cerrar el agente al terminar, distinguir un fallo de arranque de un fallo de la tarea, guardar el identificador de la ejecución, no reintentar si el error no lo permite, no cargar la configuración del entorno y pasar la clave de API de forma explícita. En integración continua se puede omitir la petición de revisor. El identificador de un agente en la nube empieza por `bc-`.
- La API HTTP de agentes en la nube está en `/v1/agents`.
- Las automatizaciones de Cursor se programan con un cron y se ejecutan en el cálculo en la nube, con los permisos de la cuenta.

Un móvil, el día que se autorice, no debería saltarse esos permisos. Dejaría una misión en esta bandeja o llamaría a la API con una clave que no está en este repositorio. Esta preparación no abre esa puerta.

El control de esta sesión sigue igual: si una herramienta pide aprobación, se para. No se desactiva.

## No condiciona la venta

Los primeros clientes se captan, se presupuestan y se facturan por la gestoría sin esta bandeja. El móvil y Autopilot se conectan el día que haya autorización. Hasta entonces no hay que esperarlos para vender.
