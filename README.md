# Invitación de boda editable · mesa de regalos incluida

100 % gratis: Vercel (plan Hobby) + Upstash Redis + Vercel Blob (planes gratuitos).

- `public/index.html` → la invitación (se arma sola con lo que guardes en el panel)
- `public/admin.html` → panel privado (`tu-sitio.vercel.app/admin.html`)
- `public/frames.css` → galería de marcos para la foto de los novios
- `api/` y `lib/` → funciones de Vercel y acceso a la base de datos

## Qué se puede cambiar desde el panel (pestaña «Editar invitación»)
1. Video de portada (o volver al original / no usar video)
2. Música de fondo
3. Nombres de los novios, frase, texto de invitación, palabras de los novios y despedida
4. Foto de los novios con marco a elegir (9 marcos) y enfoque vertical
5. Fecha y hora (actualiza calendario, cuenta regresiva y «Agregar a mi calendario»), lugar y link de Google Maps
6. Padres y padrinos
7. Código de vestimenta: estilo, indicación, colores (selector de color) y colores a evitar
8. Número de WhatsApp para confirmar asistencia
9. Galería de fotos tipo collage (subida múltiple, ordenar y quitar)

La pestaña «Mesa de regalos» queda igual que antes.

## Configuración en Vercel
1. **Variable**: `ADMIN_PASSWORD` = contraseña del panel.
2. **Upstash Redis** (ya conectado): guarda textos, fecha, colores y regalos.
3. **Vercel Blob** (nuevo, para video, música y fotos): en el proyecto → *Storage* → *Create* → *Blob* → conectarlo al proyecto.
   Esto crea solo la variable `BLOB_READ_WRITE_TOKEN`.
4. Redeploy (Deployments → ⋯ → Redeploy) y entra a `/admin.html`.

## Notas
- Si no guardas nada en el panel, la invitación usa los datos y archivos originales (`assets/intro.mp4`, `assets/musica.mp3`).
- Video: vertical, MP4, ideal menos de 20 MB (máx. 55 MB). Música: MP3, máx. 40 MB. Las fotos se reducen solas antes de subirse.
- La imagen y el texto que aparecen al compartir el link en WhatsApp (`og-image.jpg` y las etiquetas `og:`) son fijos, porque WhatsApp no ejecuta JavaScript.
- Al reemplazar o quitar un video, canción o foto, el archivo anterior se borra de Blob al guardar.

## Mesa de regalos
Los regalos siempre siguen disponibles: varios invitados pueden elegir el mismo. Los invitados no ven quién eligió qué; el panel muestra los nombres y permite quitar una elección.
