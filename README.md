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
