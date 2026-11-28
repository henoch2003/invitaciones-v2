// Panel: borra archivos que ya no se usan (para no llenar el espacio gratuito).
const { del } = require('@vercel/blob');
const { send, body, isAdmin } = require('../../lib/util');

module.exports = async (req, res) => {
  if (!isAdmin(req)) return send(res, 401, { error: 'No autorizado' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const urls = (Array.isArray(body(req).urls) ? body(req).urls : [])
    .filter((u) => typeof u === 'string' && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(u)).slice(0, 80);
  try {
    if (urls.length) await del(urls);
    send(res, 200, { ok: true, deleted: urls.length });
  } catch (e) {
    console.error(e);
    send(res, 200, { ok: false });
  }
};
