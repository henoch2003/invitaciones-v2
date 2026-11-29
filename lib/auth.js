// Sesiones y contraseñas.
//  - Superadministrador: usuario ADMIN_USER (por defecto "admin") y contraseña ADMIN_PASSWORD (variable de Vercel).
//  - Clientes: los crea el superadministrador; su contraseña se guarda con scrypt (nunca en texto).
const crypto = require('crypto');
const { redis } = require('./db');

const COOKIE = 'sess';
const MAX_AGE = 7 * 24 * 60 * 60; // 7 días

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || '';
}
const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pw), salt, 32);
  return salt.toString('hex') + ':' + h.toString('hex');
}
function verifyPassword(pw, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [s, h] = stored.split(':');
  try {
    const calc = crypto.scryptSync(String(pw), Buffer.from(s, 'hex'), 32);
    return crypto.timingSafeEqual(calc, Buffer.from(h, 'hex'));
  } catch (e) { return false; }
}

function superCredentialsOk(user, pw) {
  const realU = (process.env.ADMIN_USER || 'admin').toLowerCase();
  const realP = process.env.ADMIN_PASSWORD;
  if (!realP || typeof pw !== 'string' || typeof user !== 'string') return false;
  return safeEqual(user.trim().toLowerCase(), realU) && safeEqual(pw, realP);
}

function makeCookie(uid, role) {
  if (!secret()) throw new Error('Falta ADMIN_PASSWORD en Vercel');
  const payload = b64(JSON.stringify({ u: uid, r: role, e: Math.floor(Date.now() / 1000) + MAX_AGE }));
  return `${COOKIE}=${payload}.${sign(payload)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`;
}
function clearCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

// Devuelve { uid, role } o null.
function session(req) {
  if (!secret()) return null;
  const raw = (req.headers && req.headers.cookie) || '';
  const m = raw.split(';').map((s) => s.trim()).find((s) => s.startsWith(COOKIE + '='));
  if (!m) return null;
  const [payload, sig] = m.slice(COOKIE.length + 1).split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!p || p.e < Math.floor(Date.now() / 1000)) return null;
    if (p.r !== 'super' && p.r !== 'client') return null;
    return { uid: String(p.u), role: p.r };
  } catch (e) { return null; }
}

// Máximo de intentos de inicio de sesión por IP y usuario (protege contra adivinar contraseñas).
async function tooManyLogins(req, user) {
  try {
    const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || 'x').trim();
    const key = 'rl:login:' + crypto.createHash('sha1').update(ip + '|' + String(user).toLowerCase()).digest('hex').slice(0, 20);
    const r = redis();
    const n = await r.incr(key);
    if (n === 1) await r.expire(key, 15 * 60);
    return n > 10;
  } catch (e) { return false; }
}

module.exports = { hashPassword, verifyPassword, superCredentialsOk, makeCookie, clearCookie, session, tooManyLogins };
