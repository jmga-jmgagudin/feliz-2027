# Constelación 2027 — Felicitación Interactiva

Felicitación web interactiva pensada primero para móvil y lista para compartir por WhatsApp o correo.

## Qué incluye

- **Constelación interactiva de 2027 (`index.html`, `styles.css`, `app.js`):**
  - El destinatario desliza el dedo (o toca) las estrellas iluminadas para ir trazando **2 · 0 · 2 · 7** en el cielo.
  - Diseño responsive: composición editorial **2×2** (`20` / `27`) en móviles en vertical para trazar cómodamente con el pulgar, y banda panorámica (`2 0 2 7`) en pantallas anchas.
  - **Música navideña cálida (piano suave + celesta con eco de sala):** arreglo polifónico de *We Wish You a Merry Christmas (and a Happy New Year)* que fluye limpia y sin efectos sonoros al unir las estrellas, con botón para activar o silenciar.
  - **Revelación final protagonista y de gran tamaño:** la constelación se recoloca arriba como corona `2 0 2 7` y el mensaje (*«¡Feliz 2027! — Cada estrella la has unido tú. Que 2027 también siga tu trazo.»*) ocupa el centro de la pantalla.
  - **Modo cielo libre al terminar:** quien la recibe puede tocar el cielo para encender sus propias mini-constelaciones, deslizar para lanzar estrellas fugaces y pulsar **Guardar postal** para descargar su cielo único en PNG.
- **Vista previa para WhatsApp (`og-preview.jpg`):** imagen 1200×630 optimizada (< 90 KB) y metadatos Open Graph / Twitter Card listos.
- **Icono de pestaña (`favicon.svg`).**

## Cómo publicarla gratis y compartir el enlace por WhatsApp

1. **Opción más rápida (Netlify Drop, ~30 segundos):**
   - Entra en [app.netlify.com/drop](https://app.netlify.com/drop) y arrastra esta carpeta completa (`felicitacion-2027`).
   - Te dará una URL `https://tu-enlace.netlify.app`.
2. **Para que WhatsApp muestre la miniatura en grande (`og-preview.jpg`):**
   - Abre `index.html` y sustituye las dos líneas donde aparece `content="og-preview.jpg"` por tu URL absoluta, por ejemplo:
     ```html
     <meta property="og:image" content="https://tu-enlace.netlify.app/og-preview.jpg" />
     <meta name="twitter:image" content="https://tu-enlace.netlify.app/og-preview.jpg" />
     ```
   - Vuelve a subir la carpeta actualizada a Netlify (o GitHub Pages / Vercel) y pega el enlace en WhatsApp.
