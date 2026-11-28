// Panel: guardar el contenido de la invitación.
const { saveConfig } = require('../../lib/config');
const { send, body, isAdmin } = require('../../lib/util');

module.exports = async (req, res) => {
  if (!isAdmin(req)) return send(res, 401, { error: 'No autorizado' });
  if (req.method !== 'PUT') return send(res, 405, { error: 'Método no permitido' });
  try {
    send(res, 200, { ok: true, config: await saveConfig(body(req)) });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'No se pudo guardar. ¿Está conectada la base de datos?' });
  }
};
