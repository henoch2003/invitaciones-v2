// Panel: da permiso para subir video, música y fotos directo a Vercel Blob (sin pasar por el servidor).
const { handleUpload } = require('@vercel/blob/client');
const { send, body, isAdmin } = require('../../lib/util');

const TYPES = [
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/webm', 'video/quicktime',
  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/ogg',
];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  try {
    const json = await handleUpload({
      body: body(req),
      request: req,
      onBeforeGenerateToken: async () => {
        if (!isAdmin(req)) throw new Error('No autorizado');
        return { allowedContentTypes: TYPES, maximumSizeInBytes: 60 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    send(res, 200, json);
  } catch (e) {
    console.error(e);
    send(res, 400, { error: e.message || 'No se pudo subir' });
  }
};
