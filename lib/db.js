// Conexión a Upstash Redis (gratis, no se duerme).
// Vercel crea KV_REST_API_URL y KV_REST_API_TOKEN al conectar la base.
const { Redis } = require('@upstash/redis');

let client = null;

// Busca la URL y el token sin importar el prefijo que Vercel haya puesto
// (KV_, KB_KV_, UPSTASH_, STORAGE_, etc.). Ignora el token de solo lectura.
function findEnv(suffixes, exclude) {
  const names = Object.keys(process.env);
  for (const suf of suffixes) {
    const hit = names.find((n) => n.endsWith(suf) && !(exclude && n.includes(exclude)));
    if (hit && process.env[hit]) return process.env[hit];
  }
  return '';
}

function redis() {
  if (client) return client;
  const url = findEnv(['REST_API_URL', 'REDIS_REST_URL']);
  const token = findEnv(['REST_API_TOKEN', 'REDIS_REST_TOKEN'], 'READ_ONLY');
  if (!url || !token) throw new Error('Falta conectar la base de datos Upstash Redis');
  client = new Redis({ url, token });
  return client;
}

const parse = (v) => {
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return null; }
};

module.exports = { redis, parse };
