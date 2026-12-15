# Publicar la propuesta, sin sustituir la web actual

Esta carpeta es una copia para verla y aprobarla. `index.html` de la raíz, las páginas de ciudades y los precios publicados no se han cambiado.

## Verla ahora

En la carpeta del proyecto:

```powershell
npx --yes serve . -p 5191
```

Abre http://localhost:5191/propuesta/

No uses el puerto 5190 si Ideark Comercial está arrancado ahí.

## Qué está comprobado

- Las hasta 4 páginas se leen en el móvil: portada, servicios, sectores, demostraciones y contacto.
- El modo claro y el oscuro se guardan en este navegador.
- WhatsApp abre `https://wa.me/34611661557` con el texto del botón. El número es el de la web actual, 611 661 557.
- El teléfono `tel:+34611661557` y el correo `mailto:info@ideark.es` están en la página de contacto.
- En local, el formulario no llama a Netlify: copia los campos y abre WhatsApp. Así el mensaje sale de verdad antes de publicar.
- En ideark.es, el mismo formulario se envía a Netlify con el nombre `propuesta-ideark` y vuelve a `/gracias`. Hay que activarlo en el sitio la primera vez que se publique, igual que el formulario de `/contacto`.
- Ideark Experience, Ideark Studio e Ideark Comercial se encienden en `propuesta/js/config.js`. Vacío significa “aún no”. No hay un segundo catálogo de precios.

## Precios

No hay tarifas nuevas. La Web básica sigue en 199 € + 39 €/mes + IVA. La web a medida, desde 499 € + 69 €/mes + IVA. El resto, presupuesto por escrito. Las fichas son `/plan-web`, `/plan-pro` y `/plan-premium`.

## SEO

Las páginas llevan `noindex` para no competir con ideark.es mientras sean un borrador.

Sagunto, Valencia y Castellón enlazan a las páginas que ya existen. No se han creado pueblos nuevos.

Cuando se autorice la publicación y esta propuesta pase a ser la portada:

1. Quitar `noindex`.
2. Poner la canonical de cada URL definitiva.
3. Decidir si sustituye a `index.html` o vive en `/propuesta`. Sustituir la portada solo con un sí explícito.
4. No borrar la web actual: el historial de git es la copia de respaldo. Antes de cambiar `index.html`, el commit anterior sigue en GitHub.

## Publicar

El sitio de Netlify publica la rama `main`. Un push a `main` sube también esta carpeta a https://ideark.es/propuesta/ y no cambia la portada.

No se ha hecho ese push. No se ha usado `netlify deploy`. No se ha contratado dominio, API ni alojamiento nuevo.
