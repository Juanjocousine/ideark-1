# Kit de cierre de IDEARK

Mensajes para copiar y enviar a mano a quien ya ha pedido presupuesto o ha reservado. No se usan para escribir a desconocidos ni para envíos masivos.

Sustituye lo que va entre [corchetes]. Lo marcado como **[PENDIENTE]** sigue sin decidir.

## Qué camino seguir

- **Start o Business y el cliente lo tiene claro:** puede reservar él mismo en la web. Envíale el mensaje 2A.
- **Start o Business con dudas o algo fuera del plan:** presupuesto (2B) y, cuando acepte, enlace de pago (4).
- **Premium:** siempre presupuesto (2B) y enlace de pago (4).
- **Ya reservó y pagó en la web:** pasa directamente al mensaje 5B.

## Tarifas

| | Start | Business | Premium |
|---|---|---|---|
| Alta sin IVA | 199 € | 499 € | desde 899 € |
| Cada pago del 50 %, sin IVA | 99,50 € | 249,50 € | desde 449,50 € |
| Cada pago del 50 %, con IVA | 120,40 € | 301,90 € | desde 543,90 € |
| Cuota mensual sin IVA | 39 € | 69 € | 99 € |
| Cuota mensual con IVA | 47,19 € | 83,49 € | 119,79 € |
| Cuota anual sin IVA | 390 € | 690 € | 990 € |
| Cuota anual con IVA | 471,90 € | 834,90 € | 1.197,90 € |
| Páginas | hasta 4 | hasta 7 | hasta 10 |
| Rondas de revisión | 2 | 2 | 3 |
| Cambios al mes (15 min) | 1 | 2 | 3 |

Hora adicional: 60 € + IVA. Para crear un enlace en https://ideark.es/cobros se escribe el importe **sin IVA**; la página suma el 21 %.

## 1. Primera respuesta (en menos de 24 h)

```
Hola, [nombre]. Soy Juanjo, de Ideark. Gracias por escribirnos.
Para recomendarte el plan que mejor te encaja, cuéntame:
1. ¿A qué se dedica tu negocio y en qué pueblos trabajas?
2. ¿Tienes ya web o dominio?
3. ¿Necesitas algo especial, como vender online o dar citas?
Si lo prefieres, lo hablamos en una llamada de 20 minutos.
```

## 2A. Propuesta con reserva directa (solo Start y Business)

Úsala solo si el encargo cabe en el plan. La página de pago no menciona que el anticipo no se devuelve, así que no quites esa línea del mensaje.

```
Hola, [nombre]. Para [negocio] te recomiendo IDEARK [Start/Business].
- Alta: [199/499] € + IVA. Pagas la mitad ahora ([120,40/301,90] € con IVA) y la otra mitad antes de publicar.
- Mantenimiento: [39/69] € + IVA al mes, o [390/690] € + IVA al año. Empieza cuando se publica la web. Sin permanencia.
- Incluye hasta [4/7] páginas, 2 rondas de revisión, alojamiento y [1 cambio/2 cambios] al mes.
- El dominio va a tu nombre y se paga aparte.
- Si cancelas después de pagar, el anticipo no se devuelve.
Puedes ver un ejemplo de tu sector (es un negocio ficticio): [enlace a la demo]
Si te encaja, aquí tienes el detalle y puedes reservar con tarjeta: https://ideark.es/[plan-web/plan-pro]
Y si tienes cualquier duda, dímelo.
```

## 2B. Presupuesto para aceptar por escrito

```
PRESUPUESTO IDEARK · [fecha]
Para: [nombre], [negocio], [ciudad]

Plan: IDEARK [plan]
Qué incluye: hasta [n] páginas ([lista de páginas]), [n] rondas de revisión antes de publicar, alojamiento, certificado SSL, copia semanal y [n] cambio(s) menor(es) al mes de hasta 15 minutos, no acumulables.
No incluye: dominio (se registra a tu nombre y se paga aparte), tienda online, agenda de citas, automatizaciones, anuncios ni trabajo fuera de este alcance. Lo que se añada se presupuesta antes, a 60 € + IVA la hora.

Alta: [importe] € + IVA.
- Al aceptar (50 %): [mitad] € + IVA = [mitad con IVA] €.
- Antes de publicar (50 %): [mitad] € + IVA = [mitad con IVA] €.
Mantenimiento: [cuota] € + IVA al mes ([cuota con IVA] € con IVA) o [anual] € + IVA al año. Empieza al publicar la web.

Plazo: [unos 14 días / plazo acordado] desde que tenga tus fotos y datos.
Si pasan 30 días sin respuesta tuya, te aviso antes y pauso el proyecto.
Forma de pago: con tarjeta, mediante un enlace seguro de Stripe, o por transferencia. Te envío la factura por correo después de cada pago.
IMPORTANTE · CANCELACIÓN: si cancelas el encargo después de pagar el anticipo, el anticipo no se devuelve.
Baja: sin permanencia. Basta un mensaje y el mantenimiento se detiene en el ciclo siguiente. Tu marca, textos, fotos y datos son tuyos y puedes exportarlos durante 30 días. La plantilla y el código son de Ideark y se usan mientras el mantenimiento está pagado.
No se garantiza un puesto en Google.
Validez: 30 días.

Si estás de acuerdo, responde «Acepto el presupuesto, incluida la condición de cancelación» e indícame si prefieres el mantenimiento mensual o anual. Después te envío el enlace del primer pago.
```

Plazos publicados: Start, unos 14 días; Business, unos 14 días para la primera versión y más si hay catálogo o muchas zonas; Premium, el que se fije en el presupuesto.

## 3. Recordatorios

Día 3:

```
Hola, [nombre]. ¿Has podido mirar la propuesta para la web de [negocio]? Si tienes alguna duda o quieres ajustar algo, dímelo y lo vemos. Y si ahora no es buen momento, con un «ahora no» me basta.
```

Día 10, último mensaje:

```
Hola, [nombre]. No quiero insistir más, así que este es mi último mensaje sobre la web de [negocio]. La propuesta sigue en pie hasta el [fecha de envío + 30 días]. Si más adelante te interesa, escríbeme y lo retomamos.
```

## 4. Enlace del anticipo (tras el «Acepto»)

En `/cobros`, deja «Otro servicio», escribe el concepto y la mitad del alta sin IVA, y deja la cuota vacía.

```
¡Gracias, [nombre]! Aquí tienes el enlace para pagar el anticipo de [mitad con IVA] €, IVA incluido:
[enlace de pago]
Referencia: [IDK-…]
En cuanto se confirme el pago, empezamos y te envío la factura por correo.
```

## 5A. Bienvenida tras pagar

Comprueba antes en Stripe que el pago está cobrado.

```
¡Pago recibido, [nombre]! Bienvenido a Ideark. Te envío la factura por correo.
Para empezar necesito:
- Nombre comercial y teléfono que quieres publicar.
- Pueblos donde trabajas y horario.
- Servicios principales.
- Dos o tres fotos reales del trabajo, el local o el vehículo.
- Tu logo, si lo tienes.
- Datos para las páginas legales: titular, NIF y dirección.
No hace falta que escribas los textos. ¿Cuándo te viene bien que hablemos 20 minutos?
```

## 5B. Bienvenida tras una reserva directa

```
Hola, [nombre]. Soy Juanjo, de Ideark. He recibido tu reserva de IDEARK [Start/Business] (referencia [IDK-…]). ¡Gracias por confiar en nosotros!
Antes de empezar quiero confirmar contigo en 20 minutos qué necesitas, para asegurarme de que todo cabe en el plan.
[Añadir la lista de materiales del mensaje 5A]
```

Si el encargo no cabe en el plan, ofrécele otro plan o un extra:

```
Hola, [nombre]. Revisando lo que necesitas, [motivo] no cabe en IDEARK [plan]. Te propongo [pasar a IDEARK … / añadir … por … € + IVA]. ¿Cómo lo ves?
```

**[PENDIENTE]** Qué pasa con el anticipo si el cliente rechaza la alternativa e Ideark no puede entregar lo reservado. Hasta que se decida, no le digas que no se devuelve.

## 6. Si falta material

```
Hola, [nombre]. Para seguir con tu web me falta: [material]. El plazo empieza a contar cuando lo tenga. ¿Te ayudo con algo?
```

Si sigue sin responder, envía este aviso antes de que se cumplan 30 días:

```
Hola, [nombre]. Sigo pendiente de [material o respuesta] para continuar con tu web. Si el [fecha: 30 días desde su última respuesta] no he sabido de ti, pausaré el proyecto.
```

Pasados los 30 días sin respuesta y con el aviso enviado:

```
Hola, [nombre]. Como te avisé, he pausado el proyecto de tu web. Cuando quieras retomarlo, escríbeme.
```

## 7. Pago final y comienzo del mantenimiento

Para Start y Business, elige en `/cobros` la opción «pago final» del plan. Para Premium, escribe a mano la mitad pendiente y la cuota, sin IVA.

```
Hola, [nombre]. Tu web está lista para publicar.
Este es el pago final: [mitad] € de la segunda mitad del alta y [cuota] € del primer [mes/año] de mantenimiento, más IVA. Total hoy: [total con IVA] €.
[enlace de pago]
Después se cobrarán [cuota con IVA] € cada [mes/año], IVA incluido, hasta que pidas la baja. Sin permanencia.
En cuanto se confirme el pago, la publico y te envío la factura por correo.
```

| Pago final + primera cuota, con IVA | Mensual | Anual |
|---|---|---|
| Start | 167,59 € | 592,30 € |
| Business | 385,39 € | 1.136,80 € |

## 8. Web publicada

```
¡[negocio] ya está online! [dirección de la web]
Cuando necesites cambiar un horario, un precio o una foto, escríbeme por aquí. Tu plan incluye [n] cambio(s) al mes.
Si conoces a alguien a quien le pueda venir bien, te agradezco que le pases mi contacto.
```

## Respuestas a dudas frecuentes

- **«Es caro.»** Lo entiendo. El alta se paga en dos mitades y la cuota cubre alojamiento, copias y cambios. Si te basta con lo esencial, Start cuesta 199 € + 39 €/mes, más IVA.
- **«¿Saldré el primero en Google?»** Eso no lo puede garantizar nadie. Preparo la web para las búsquedas de tu oficio y tu zona.
- **«¿La web es mía?»** Tu marca, textos, fotos, datos y dominio son tuyos. La plantilla y el código son de Ideark y se usan mientras mantienes el servicio.
- **«¿Hay permanencia?»** No. Lo dejas con un mensaje y se detiene en el ciclo siguiente.
- **«¿Puedo pagar por transferencia?»** Sí. Te paso los datos y la referencia que debes poner en el concepto.
- **«¿Me dais factura?»** Sí. Te la envío por correo después de cada pago.
- **«Me lo pienso.»** Claro. Si te surge cualquier duda, aquí estoy.

## Demos por oficio

Todas son negocios ficticios. Añade `https://ideark.es` delante.

- Peluquería `/demos/peluqueria/` · Taller `/demos/taller/` · Restaurante `/demos/restaurante/` · Reformas `/demos/reformas/` · Abogados `/demos/abogados/` · Clínica dental `/demos/clinica-dental/` · Escuela infantil `/demos/guarderia/`
- Más oficios (fontanero, electricista, jardinero, veterinaria, inmobiliaria, fisioterapia, panadería, autoescuela, vacacional): `/demos/muestras/`

## Pendiente de Juanjo

Qué ocurre con el anticipo de una reserva directa cuando el cliente rechaza otro plan o un extra e Ideark no puede entregar lo reservado.

La web dice que lo que no cabe en el plan se presupuesta antes de contratar, y la página de reserva no avisa de que el anticipo no se devuelve.

Este kit no sustituye un contrato revisado por un profesional. Está pensado para clientes que contratan para su negocio.
