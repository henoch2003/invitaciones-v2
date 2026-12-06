// Clientes, perfiles y vigencia. Todo en Upstash Redis.
//   (todas las claves empiezan con pf: para no mezclarse con otros proyectos en la misma base)
//   hash users    : uid -> { id, name, username, passHash, durationDays (0 = sin vencimiento), cardId, disabled, createdAt }
//   hash unames   : usuario(minúsculas) -> uid
//   hash profiles : cid -> { id, slug, ownerId, status, createdAt, publishedAt, expiresAt, purgedAt, data }
//   hash slugs    : slug -> cid
//   hash catalogs : cid -> carta/catálogo del perfil (módulo Carta)
//   views:<cid>   : contador de visitas
const crypto = require('crypto');
const { redis, parse } = require('./db');
const { hashPassword } = require('./auth');
const D = require('./defaults');
const blob = require('./blob');
const CAT = require('./catalog');

const rid = (n) => crypto.randomBytes(n).toString('hex');
const ue = (m) => { const e = new Error(m); e.userMessage = m; return e; };
const DAY = 86400e3;

// ---------- Clientes ----------
async function getUser(uid) { return parse(await redis().hget('pf:users', uid)); }
async function getUserByName(username) {
  const uid = await redis().hget('pf:unames', String(username || '').trim().toLowerCase());
  return uid ? getUser(String(uid)) : null;
}
async function saveUser(u) { await redis().hset('pf:users', { [u.id]: u }); }

// ---------- Perfiles ----------
async function getCard(cid) {
  const c = parse(await redis().hget('pf:profiles', cid));
  if (c && c.data) c.data = D.sanitizeData(c.data, c.id, c.data);
  if (c) { c.kind = D.KINDS.includes(c.kind) ? c.kind : 'professional'; c.modules = { catalog: !!(c.modules && c.modules.catalog) }; }
  return c;
}
async function getCardBySlug(slug) {
  const cid = await redis().hget('pf:slugs', String(slug || '').toLowerCase());
  return cid ? getCard(String(cid)) : null;
}
async function saveCard(c) { await redis().hset('pf:profiles', { [c.id]: c }); }

// ---------- Carta (módulo) ----------
async function getCatalog(cid) {
  const c = parse(await redis().hget('pf:catalogs', cid));
  return c ? CAT.sanitizeCatalog(c, cid, c) : null;
}
async function saveCatalog(cid, c) { await redis().hset('pf:catalogs', { [cid]: c }); }

// Estado real: borrador, publicado, vencido (pasó la vigencia) o finalizado (ya se borraron los archivos)
function effectiveStatus(c, now) {
  if (!c) return 'missing';
  if (c.purgedAt) return 'purged';
  if (c.status === 'published' && c.expiresAt && (now || Date.now()) > c.expiresAt) return 'expired';
  return c.status;
}

const days = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(3650, Math.max(0, n)) : d; };

async function createClient({ name, username, password, slug, durationDays, tplId, preset, kind, modules }) {
  kind = D.KINDS.includes(kind) ? kind : 'professional';
  const r = redis();
  const uname = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._@+-]{3,60}$/.test(uname)) throw ue('El usuario debe tener entre 3 y 60 letras, números o . _ - @');
  if (!password || String(password).length < 6) throw ue('La contraseña debe tener al menos 6 caracteres');
  if (await r.hget('pf:unames', uname)) throw ue('Ese usuario ya existe');
  let sl = D.slugify(slug || name || uname);
  if (slug && D.RESERVED.includes(sl)) throw ue('Ese link está reservado por el sistema, elige otro');
  if (!sl || D.RESERVED.includes(sl)) sl = (sl || 'perfil') + '-' + rid(2);
  if (await r.hget('pf:slugs', sl)) {
    if (slug) throw ue('Ese link ya está en uso, elige otro');
    sl = sl + '-' + rid(2);
  }
  const uid = rid(5), cid = rid(5);
  const user = { id: uid, name: String(name || uname).slice(0, 80), username: uname, passHash: hashPassword(password), durationDays: days(durationDays, 365), cardId: cid, disabled: false, createdAt: Date.now() };
  const data = D.defaultData(tplId, preset, kind);
  if (!preset && name) data.name = String(name).slice(0, 80);
  const card = { id: cid, slug: sl, ownerId: uid, kind, modules: { catalog: !!(modules && modules.catalog) }, status: 'draft', createdAt: Date.now(), publishedAt: null, expiresAt: null, purgedAt: null, data };
  await Promise.all([saveUser(user), saveCard(card), r.hset('pf:unames', { [uname]: uid }), r.hset('pf:slugs', { [sl]: cid })]);
  return { user, card };
}

async function deleteClient(uid) {
  const r = redis();
  const u = await getUser(uid);
  if (!u) return false;
  const c = await getCard(u.cardId);
  if (c) { await blob.delPrefix('p/' + c.id + '/'); await r.hdel('pf:slugs', c.slug, ...(c.oldSlugs || [])); await r.hdel('pf:profiles', c.id); await r.hdel('pf:catalogs', c.id); await r.del('pf:views:' + c.id); }
  await r.hdel('pf:unames', u.username);
  await r.hdel('pf:users', uid);
  return true;
}

async function listClients() {
  const r = redis();
  const [users, cards] = await Promise.all([r.hgetall('pf:users'), r.hgetall('pf:profiles')]);
  const out = [];
  for (const raw of Object.values(users || {})) {
    const u = parse(raw); if (!u) continue;
    const c = parse((cards || {})[u.cardId]);
    out.push({
      id: u.id, name: u.name, username: u.username, durationDays: u.durationDays, disabled: !!u.disabled, createdAt: u.createdAt,
      card: c ? { id: c.id, slug: c.slug, status: effectiveStatus(c), publishedAt: c.publishedAt, expiresAt: c.expiresAt, title: c.data.name, role: c.data.role, tplId: c.data.tplId, kind: D.KINDS.includes(c.kind) ? c.kind : 'professional', modules: { catalog: !!(c.modules && c.modules.catalog) } } : null,
    });
  }
  const views = out.length ? await Promise.all(out.map((x) => (x.card ? r.get('pf:views:' + x.card.id) : 0))) : [];
  out.forEach((x, i) => { if (x.card) x.card.views = Number(views[i]) || 0; });
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

// ---------- Publicar y vigencia ----------
async function publish(c, u) {
  if (c.purgedAt) throw ue('Este perfil ya finalizó');
  if (effectiveStatus(c) === 'expired') throw ue('La vigencia de tu perfil terminó. Pide a tu proveedor que la extienda');
  if (!c.publishedAt) c.publishedAt = Date.now();
  if (!c.expiresAt && u.durationDays > 0) c.expiresAt = c.publishedAt + u.durationDays * DAY;
  c.status = 'published';
  await saveCard(c);
  return c;
}

// El superadministrador extiende N días (desde hoy o desde el vencimiento), pone una fecha exacta o quita el vencimiento
async function setExpiry(c, { days: n, until, unlimited }) {
  if (unlimited) c.expiresAt = null;
  else if (until) {
    const t = Date.parse(until + 'T23:59:59-05:00'); // fin del día en Perú / Ecuador
    if (isNaN(t)) throw ue('Fecha inválida');
    c.expiresAt = t;
  } else {
    const k = Math.min(3650, Math.max(-365, parseInt(n, 10) || 0));
    c.expiresAt = Math.max(Date.now(), c.expiresAt || 0) + k * DAY;
  }
  if (c.purgedAt) c.purgedAt = null;
  await saveCard(c);
  return c;
}

// Borra los archivos (fotos, PDF) de un perfil y conserva los textos
async function purge(c) {
  await blob.delPrefix('p/' + c.id + '/');
  D.stripFiles(c.data);
  const cat = await getCatalog(c.id);
  if (cat) { CAT.stripFiles(cat); await saveCatalog(c.id, cat); }
  c.purgedAt = Date.now();
  c.status = 'draft';
  await saveCard(c);
}
async function cleanupExpired() {
  const cards = await redis().hgetall('pf:profiles');
  let n = 0;
  for (const raw of Object.values(cards || {})) {
    const c = parse(raw);
    if (c && !c.purgedAt && c.expiresAt && Date.now() > c.expiresAt) { await purge(c); n++; }
  }
  return n;
}

async function addView(cid) { try { await redis().incr('pf:views:' + cid); } catch (e) { /* no es crítico */ } }
async function getViews(cid) { return Number(await redis().get('pf:views:' + cid)) || 0; }

module.exports = { getCatalog, saveCatalog, rid, getUser, getUserByName, saveUser, getCard, getCardBySlug, saveCard, effectiveStatus, createClient, deleteClient, listClients, publish, setExpiry, purge, cleanupExpired, addView, getViews };
