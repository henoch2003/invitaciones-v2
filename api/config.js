// Contenido público de la invitación (textos, fecha, colores, links de video/música/fotos).
const { getConfig } = require('../lib/config');
const { send } = require('../lib/util');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'Método no permitido' });
  send(res, 200, await getConfig());
};
