# Facturación y seguimiento

## Pago con tarjeta (encendido el 02/01/2027: enlaces y reserva directa)

Qué cobra:

- Start y Business: botón «Reservar ahora» en su página. Cobra la mitad del alta. El resto y la cuota, con un enlace.
- Todo lo demás (pago final, cuota, web a medida, chatbot): Juanjo crea el enlace en `ideark.es/cobros` con su clave. Caduca a los 30 días y no se puede pagar dos veces.

Cada pago queda en Stripe con `negocio: ideark` y una referencia `IDK-…`. Los contactos de la red de oficios llevan `negocio: multiservicios`.

Para encenderlo, en este orden:

1. Usar la cuenta de Stripe «Ideark», no la de Multiservicios Sagunto. Así el extracto dice IDEARK.ES y los cobros y facturas van aparte. Con esta cuenta no hace falta publicar antes multiservicios #40.
2. Probar en local con la clave de prueba: doble clic en `scripts/candidata/probar-stripe.cmd` (ver `scripts/candidata/README.md`). No encender ideark.es con una clave de prueba: cualquier visitante podría completar un pago ficticio.
3. En Netlify, sitio de ideark.es, solo en el contexto de producción: `STRIPE_SECRET_KEY` de la cuenta Ideark, `IDEARK_STRIPE_CUENTA` (identificador `acct_…` de esa cuenta; si la clave es de otra o Stripe no le permite cobrar, no se cobra), `IDEARK_PAGOS_SECRETO` (32 caracteres o más, inventada) e `IDEARK_COBROS_CLAVE` (20 o más, inventada). Las claves no se escriben en el repositorio ni en un chat.
4. Encender con `IDEARK_PAGOS=enlaces` (solo enlaces de `/cobros`, sin botón de reserva) o `IDEARK_PAGOS=1` (también reserva directa) y volver a desplegar.

Opcionales: `STRIPE_IVA_ID` (tipo de IVA del 21 % creado en Stripe como «no incluido», para que el recibo lo desglose; si no es así, no se cobra) y `ATRIO_EVENTOS_CLAVE` (32 o más, para ver los cobros en Atrio).

Devoluciones (decidido por Juanjo el 02/01/2027): si el cliente se equivoca o se arrepiente, se devuelve descontando las comisiones del cobro. La página de pago lo dice antes de pagar. En Stripe: abrir el pago, «Reembolsar» y poner el importe menos la comisión que aparece en ese pago. Pendiente de revisión jurídica.

Para apagarlo: quitar `IDEARK_PAGOS`. El botón desaparece. Las cuotas ya activas se cancelan en Stripe.

Antes de la clave real, preguntar a la gestoría: si el documento de Stripe vale como factura o la emite ella, qué serie usar y si algún cliente debe retener IRPF. Las condiciones del contrato siguen sin validar.

## Forma de trabajo

No hay otro CRM. La solicitud entra por el formulario `contacto-ideark` de Netlify o por WhatsApp 611 661 557. El presupuesto se manda por escrito. El 16/12/2026 Dirección aprobó cobrar las webs con el 50 % al aceptar y el 50 % antes de publicar, por transferencia y con la factura de la gestoría. El 02/01/2027 Juanjo decidió añadir el pago con tarjeta desde la web: está encendido (ver «Pago con tarjeta»). Los borradores de `interno/contratos/` siguen sin validar y no se entregan al cliente.

Webs: 50 % al contratar y 50 % antes de publicar. La factura lleva el IVA aparte. El mantenimiento se factura desde la activación.

Proyectos complejos: 40 %, 30 % en el hito escrito y 30 % antes de la entrega.

Cada semana se anotan, fuera de la web pública: solicitudes, presupuestos enviados, aceptados, cobrado y horas reales. Cada diez clientes nuevos se compara la ficha económica con las horas reales. Si un encargo supera el tope de horas, se para y se presupuesta.

No se envían campañas ni mensajes masivos. Presupuesto de anuncios: 0 €.

## Primeros cinco clientes, sin Stripe

1. La solicitud entra por el formulario o por el WhatsApp 611 661 557. Se anota en el panel local, con nombre ficticio hasta que el cliente sea real.
2. Se elige la demo del oficio y se confirma que el encargo cabe en las horas del plan. Dirección ha aprobado que lo que exceda Start se presupueste aparte o pase a Business antes de contratar.
3. El presupuesto sale con la plantilla de `interno/comercial/presupuesto-plantilla.md`. El cliente lo acepta por escrito.
4. La gestoría emite la factura del 50 % con el IVA añadido. El cliente paga por transferencia a la cuenta que indique la gestoría. Si el pago con tarjeta está encendido, puede pagar también por la web.
5. Con el justificante, se piden los materiales y se construye la web dentro del tope de horas. El panel marca requisitos, material y revisión.
6. El cliente revisa. Si pide algo fuera del cupo, se presupuesta a 60 €/hora.
7. La gestoría emite el segundo 50 % y, pagado, se publica. Hasta entonces la web no sale.
8. El mantenimiento se factura desde la activación, mes a mes o el año ya aprobado, también por la gestoría. El cupo de 15 minutos no se acumula.
9. Cada cambio y cada incidencia se anotan en el panel. No hace falta otro programa.

## Publicación definitiva, todavía no hecha

La candidata es `deacdb8` en `feature/ideark-50-salida`. ideark.es sigue publicando `main` y no se toca hasta una autorización expresa.

Cuando Dirección la dé, el paso es fusionar esta rama en `main` y hacer push de `main`. El sitio conectado a GitHub publica solo esa rama. No hace falta otro despliegue ni otro dominio.

La vista previa de revisión no es esa publicación. Lleva `noindex` y no sustituye las páginas que ya posicionan. El enlace es https://ideark-50-salida--ideark-business-preview.netlify.app/ . No es ideark.es.

## Recuperación inmediata

La producción vigente es el commit `6e8c0392e3f05490002f3863ffab627d77380082` de `origin/main`, también guardado en `recuperacion/publicado-6e8c039`. ideark.es publica solo `main`.

Si una publicación nueva sale mal, en Netlify se vuelve a publicar el deploy anterior de producción. No se usa el directorio de la vista previa: ese directorio lleva `noindex` a propósito. La construcción de `main` usa el contexto de producción y deja la portada indexable. Las demos ficticias siguen con su `noindex`.

Los presupuestos reales entran por el formulario `contacto-ideark` de ideark.es, por el WhatsApp 611 661 557 y por el teléfono. El formulario de la vista previa no es esa bandeja.
