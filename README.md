# Invitaciones de boda (SaaS) — guía rápida

Sistema con dos tipos de usuario:
- **Superadministrador** (`/superadmin`): crea clientes, define cuántos días vive cada tarjeta, y administra el catálogo (videos de entrada, fondos, paletas, marcos y música).
- **Cliente** (`/panel`): edita su tarjeta con vista previa en vivo, sube fotos/galería/música, elige del catálogo, administra su mesa de regalos y pulsa **Publicar** para obtener su link `/c/<link>`.

Todos entran por `/login`.

## 1. Variables de entorno (Vercel → Settings → Environment Variables)
| Variable | Para qué |
|---|---|
| `ADMIN_PASSWORD` | **Obligatoria.** Contraseña del superadministrador |
| `ADMIN_USER` | Opcional. Usuario del superadmin (por defecto `admin`) |
| `SESSION_SECRET` | Recomendada. Texto largo al azar para firmar sesiones |
| `HOME_CARD` | Opcional. Link de la tarjeta que se muestra en la raíz `/` (ej. `carlos-y-alva`). Si no se pone, `/` muestra una página de presentación |
| `CRON_SECRET` | Opcional. Protege la limpieza automática diaria |

## 2. Almacenamiento (Vercel → Storage)
1. **Upstash Redis** (ya lo tienes): guarda usuarios, tarjetas, catálogo y regalos.
2. **Blob** (nuevo, tipo **Public**): guarda fotos, videos y música. Conéctalo al proyecto y vuelve a desplegar. Sin Blob, el sistema funciona pero nadie podrá subir archivos (los paneles lo avisan).

## 3. Primer uso
1. Entra a `/login` con `admin` + tu `ADMIN_PASSWORD`.
2. **Clientes → Crear cliente**. Marca *"Empezar con la tarjeta de Carlos y Alva"* para recrear la tuya (y *traer la mesa de regalos* anterior). Usa el link `carlos-y-alva`.
3. Copia usuario y contraseña (se muestran **una sola vez**) y envíaselos al cliente.
4. En las pestañas del catálogo sube tus videos/fondos/paletas/marcos. Lo que ocultes o borres deja de ofrecerse a los clientes.

## 4. Vigencia y limpieza
- La vigencia empieza cuando el cliente publica y dura los **días que tú fijes** (por cliente). Puedes extenderla, fijar una fecha exacta o borrar los archivos al instante.
- Cada día (08:00 UTC) un cron borra fotos, música y regalos de las tarjetas vencidas. También puedes pulsar **Limpiar vencidas**.
- Verás un aviso ⚠ si la vigencia termina antes del evento.

## Notas
- Los videos incluidos de fábrica tienen las iniciales C&A / R&L: son ejemplos; sube los tuyos sin iniciales para otros clientes.
- Mantén los videos de entrada por debajo de ~4 MB (formato vertical 9:16) para que abran rápido; se muestran completos.
- Probado con bases simuladas (API, permisos, vigencia, regalos, catálogo y pantallas). La subida real a Blob y el cron solo se pueden probar ya desplegado.
- Límites de Vercel Hobby: máximo 12 funciones (aquí se usan 2) y los archivos se suben directo a Blob por el límite de 4,5 MB.


## Novedades v2: plantillas y personalización

- **Plantillas listas** (ver «Plantillas de diseño exacto» más abajo). El cliente las elige en su panel («Usar completa» o «Solo diseño») y luego modifica todo.
- **Superadmin → pestaña Plantillas**: ocultar/mostrar, editar nombre/descripción/tipo y crear nuevas desde la tarjeta de cualquier cliente (se copian diseño y textos, nunca sus fotos).
- **Superadmin → Imágenes al compartir**: galería de imágenes 1200×630 que los clientes pueden elegir para el link (o subir la suya).
- El cliente puede cambiar: letra de nombres y encabezados (14 tipografías), hasta 4 botones (ubicación, vestimenta, regalos, confirmar), 8 estilos de calendario, páginas extra (encabezado + texto, hasta 6), título/descripción/imagen al compartir y QR de pago.
- Fondos: sliders de espacio superior/inferior para que los nombres no choquen con adornos.

## Vercel
En la carpeta `api/` deben existir **solo** `page.js` y `router.js` (límite de 12 funciones del plan Hobby). Variables: `ADMIN_PASSWORD`, `ADMIN_USER`, `SESSION_SECRET`, Upstash (KV_*), `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, opcional `HOME_CARD`.

---

## Novedades: estructura por páginas

- **Plantillas con estructura propia**: cada plantilla (XV Esmeralda, XV Real, Bautizo, Pedida azul y oro, Cumple tropical, Cumple neón) usa su propio orden de páginas y sus propios fondos. El cliente solo cambia datos, fotos o música.
- **Editor de páginas** (panel → «Estructura de la invitación»): cambiar fondo de cada página, reordenar, quitar, y agregar páginas (frase, encabezado y texto, **itinerario**, galería, etc.). No se agrega ninguna página de confirmación a menos que la pidas.
- **Itinerario**: íconos de línea, línea vertical con puntos, hora y texto.
- **Reproductor de música**: galería de 6 diseños (solo botón, tarjeta, mini, disco, cristal, neón).
- **Confirmación**: formulario, WhatsApp directo o no mostrar.
- **Superadmin → «Fondos de página»**: sube imágenes de fondo con su proporción, espacios libres arriba/abajo/lados, tono claro/oscuro y espejado.
- Los botones repetidos al final de la tarjeta clásica se eliminaron.

## Subir a GitHub

Ahora el proyecto tiene más de 100 archivos: sube en dos tandas (1: `api`, `lib`, archivos de la raíz; 2: `public`). `api/` debe contener solo `page.js` y `router.js`.

## Plantillas bloqueadas

Al usar una plantilla por páginas, la tarjeta queda **bloqueada**: el servidor conserva el fondo, el orden, el tipo de cada página, la paleta, las letras, el reproductor y el calendario de la plantilla. El cliente solo cambia sus datos, fotos y música, y puede **agregar módulos nuevos** (fotos, itinerario, texto…) que sí puede mover o quitar. Para cambiar de diseño debe elegir otra plantilla.

---

## Plantillas de diseño exacto

Incluidas: **Boda clásica verde salvia** (la estándar), **XV castillo azul real**, **XV cuento esmeralda** y **Graduación de inicial**.

- Cada una de las 3 nuevas usa su propio HTML (`lib/templates/exact/`) y su propio formulario (`lib/exact.js`).
- El cliente cambia: datos y textos, video de entrada, fondos (solo los de la misma plantilla; la graduación tiene uno solo) y, donde existe, foto y QR de pago.
- No cambia: diseño, letras, colores, orden, dibujos ni música.
- Los nombres, teléfonos y QR de ejemplo se quitaron: cada cliente pone los suyos.
- La mesa de regalos de estas 3 es una lista simple dentro del formulario (no usa el administrador de regalos).
