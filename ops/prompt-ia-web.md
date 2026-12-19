# Prompt de entrega — web de cliente Ideark

Usar solo con un briefing real. No inventar reseñas, cifras, clientes ni resultados. No desplegar a producción sin autorización. No contactar a terceros.

```
Construye una web estática para un negocio local de Ideark.

No inventes reseñas, cifras, clientes ni resultados.
No copies textos de otras webs. Escribe con los datos del briefing.

DATOS
Nombre comercial: {{negocio}}
Oficio: {{oficio}}
Ciudad / zona: {{ciudad}}
Teléfono / WhatsApp: {{telefono}}
Email: {{email}}
Plan: {{plan}}
Servicios: {{servicios}}
Zona de actuación: {{zona}}
Horario: {{horario}}
Web actual: {{web_actual}}
Notas: {{notas}}

ENTREGA
- HTML estático, móvil primero, WhatsApp visible en el primer pantallazo.
- Páginas según el plan: Web 5, PRO hasta 20, Premium hasta 40.
- Siempre: inicio, servicios, zona, contacto, aviso legal, privacidad, cookies.
- NAP coherente con el briefing. No inventar dirección si no está.
- Formulario Netlify o CTA a WhatsApp. Honeypot y casilla de privacidad.
- Title y H1 con oficio + ciudad. Sin keyword stuffing.
- Entrega en carpeta lista para Netlify. No desplegar a producción sin autorización.
```

El JSON del briefing se descarga en `/briefing`.
