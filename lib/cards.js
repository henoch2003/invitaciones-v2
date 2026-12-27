// Clientes, tarjetas, catálogo y vigencia. Todo en Upstash Redis.
//   hash users   : uid -> { id, name, username, passHash, durationDays, cardId, disabled, createdAt }
//   hash unames  : usuario(minúsculas) -> uid
//   hash cards   : cid -> { id, slug, ownerId, status, createdAt, publishedAt, expiresAt, purgedAt, data }
//   hash slugs   : slug -> cid
//   hash catalog : id -> { id, type, name, ... }   (lo que sube el superadministrador)
//   hash cat_hidden : id -> 1                      (cosas incluidas de fábrica que el superadministrador ocultó)
//   views:<cid>  : contador de visitas
const crypto = require('crypto');
const { redis, parse } = require('./db');
const { hashPassword } = require('./auth');
const D = require('./defaults');
const blob = require('./blob');
const store = require('./store');

const rid = (n) => crypto.randomBytes(n).toString('hex');
const ue = (m) => { const e = new Error(m); e.userMessage = m; return e; };
const DAY = 86400e3;

// ---------- Clientes ----------
async function getUser(uid) { return parse(await redis().hget('users', uid)); }
async function getUserByName(username) {
  const uid = await redis().hget('unames', String(username || '').trim().toLowerCase());
  return uid ? getUser(String(uid)) : null;
}
async function saveUser(u) { await redis().hset('users', { [u.id]: u }); }

// ---------- Tarjetas ----------
async function getCard(cid) {
  const c = parse(await redis().hget('cards', cid));
  if (c && c.data) c.data = D.sanitizeData(c.data, c.id, c.data); // rellena las opciones nuevas en tarjetas antiguas
  return c;
}
async function getCardBySlug(slug) {
  const cid = await redis().hget('slugs', String(slug || '').toLowerCase());
  return cid ? getCard(String(cid)) : null;
}
async function saveCard(c) { await redis().hset('cards', { [c.id]: c }); }

// Estado real: borrador, publicada, vencida (pasó la vigencia) o finalizada (ya se borraron los archivos).
function effectiveStatus(c, now) {
  if (!c) return 'missing';
  if (c.purgedAt) return 'purged';
  if (c.status === 'published' && c.expiresAt && (now || Date.now()) > c.expiresAt) return 'expired';
  return c.status;
}

async function createClient({ name, username, password, slug, durationDays, preset }) {
  const r = redis();
  const uname = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9._@+-]{3,60}$/.test(uname)) throw ue('El usuario debe tener entre 3 y 60 letras, números o . _ - @');
  if (!password || String(password).length < 6) throw ue('La contraseña debe tener al menos 6 caracteres');
  if (await r.hget('unames', uname)) throw ue('Ese usuario ya existe');
  let sl = D.slugify(slug || name || uname);
  if (slug && D.RESERVED.includes(sl)) throw ue('Ese link está reservado por el sistema, elige otro');
  if (!sl || D.RESERVED.includes(sl)) sl = (sl || 'boda') + '-' + rid(2);
  if (await r.hget('slugs', sl)) {
    if (slug) throw ue('Ese link ya está en uso, elige otro');
    sl = sl + '-' + rid(2);
  }
  const uid = rid(5), cid = rid(5);
  const user = {
    id: uid, name: String(name || uname).slice(0, 80), username: uname, passHash: hashPassword(password),
    durationDays: Math.min(730, Math.max(1, parseInt(durationDays, 10) || 60)), cardId: cid, disabled: false, createdAt: Date.now(),
  };
  const card = { id: cid, slug: sl, ownerId: uid, status: 'draft', createdAt: Date.now(), publishedAt: null, expiresAt: null, purgedAt: null, data: D.defaultData(preset) };
  await Promise.all([saveUser(user), saveCard(card), r.hset('unames', { [uname]: uid }), r.hset('slugs', { [sl]: cid })]);
  return { user, card };
}

async function deleteClient(uid) {
  const r = redis();
  const u = await getUser(uid);
  if (!u) return false;
  const c = await getCard(u.cardId);
  if (c) { await purgeFiles(c); await r.hdel('slugs', c.slug); await r.hdel('cards', c.id); await r.del('views:' + c.id); }
  await r.hdel('unames', u.username);
  await r.hdel('users', uid);
  return true;
}

async function listClients() {
  const r = redis();
  const [users, cards] = await Promise.all([r.hgetall('users'), r.hgetall('cards')]);
  const out = [];
  for (const raw of Object.values(users || {})) {
    const u = parse(raw); if (!u) continue;
    const c = parse((cards || {})[u.cardId]);
    out.push({
      id: u.id, name: u.name, username: u.username, durationDays: u.durationDays, disabled: !!u.disabled, createdAt: u.createdAt,
      card: c ? {
        id: c.id, slug: c.slug, status: effectiveStatus(c), publishedAt: c.publishedAt, expiresAt: c.expiresAt,
        eventAt: D.eventTs(c.data), groom: c.data.groom, bride: c.data.bride, photos: (c.data.gallery.photos || []).length,
      } : null,
    });
  }
  const viewKeys = out.filter((x) => x.card).map((x) => 'views:' + x.card.id);
  const views = viewKeys.length ? (await r.mget(...viewKeys)) || [] : [];
  let vi = 0;
  out.forEach((x) => { if (x.card) x.card.views = Number(views[vi++]) || 0; });
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

// ---------- Publicar y vigencia ----------
async function publish(c, u) {
  if (c.purgedAt) throw ue('Esta tarjeta ya finalizó');
  if (effectiveStatus(c) === 'expired') throw ue('La vigencia de tu tarjeta terminó. Pide a tu proveedor que la extienda');
  if (!c.publishedAt) c.publishedAt = Date.now();
  if (!c.expiresAt) c.expiresAt = c.publishedAt + (u.durationDays || 60) * DAY;
  c.status = 'published';
  await saveCard(c);
  return c;
}

// El superadministrador cambia la vigencia: extiende N días (desde hoy o desde el vencimiento) o pone una fecha exacta.
async function setExpiry(c, { days, until }) {
  if (until) {
    const t = Date.parse(until + 'T23:59:59');
    if (isNaN(t)) throw ue('Fecha inválida');
    c.expiresAt = t;
  } else {
    const n = Math.min(730, Math.max(-365, parseInt(days, 10) || 0));
    c.expiresAt = Math.max(Date.now(), c.expiresAt || 0) + n * DAY;
  }
  if (c.purgedAt) c.purgedAt = null; // si se reactiva, vuelve a ser editable (los archivos ya borrados no regresan)
  await saveCard(c);
  return c;
}

// Borra los archivos y datos pesados de una tarjeta (fotos, música, regalos). Conserva nombres y textos.
async function purgeFiles(c) {
  await blob.delPrefix('cards/' + c.id + '/');
  await store.purge(c.id);
}
async function purge(c) {
  await purgeFiles(c);
  c.data.photo.url = '';
  c.data.gallery.photos = [];
  c.data.design.musicUrl = '';
  if (c.data.exact) { c.data.exact.video = ''; c.data.exact.values.qr = ''; delete c.data.exact.values.foto; }
  if (c.data.design.musicId === 'custom') c.data.design.musicId = '';
  c.purgedAt = Date.now();
  c.status = 'draft';
  await saveCard(c);
}

// Libera espacio: borra los archivos de las tarjetas cuya vigencia terminó.
async function cleanupExpired() {
  const cards = await redis().hgetall('cards');
  let n = 0;
  for (const raw of Object.values(cards || {})) {
    const c = parse(raw);
    if (c && !c.purgedAt && c.expiresAt && Date.now() > c.expiresAt) { await purge(c); n++; }
  }
  return n;
}

// ---------- Catálogo ----------
async function customCatalog() {
  const h = await redis().hgetall('catalog');
  return Object.values(h || {}).map(parse).filter(Boolean).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}
async function hiddenMap() { return (await redis().hgetall('cat_hidden')) || {}; }

async function catalog({ includeHidden } = {}) {
  const [custom, hidden] = await Promise.all([customCatalog(), hiddenMap()]);
  const all = D.mergeCatalog(custom, hidden);
  if (!includeHidden) D.TYPES.forEach((t) => { all[t] = all[t].filter((x) => !x.hidden); });
  return all;
}

// Elige lo que usa la tarjeta (si lo borraron u ocultaron, cae a lo primero disponible).
const fontOf = (id, d) => D.FONTS.find((f) => f.id === id) || D.FONTS.find((f) => f.id === d);
function resolveTheme(data, cat) {
  const pick = (t, id) => (cat[t] || []).find((x) => x.id === id) || null;
  const first = (t) => (cat[t] || [])[0] || null;
  const d = data.design;
  let music = null;
  if (d.musicId === 'custom' && d.musicUrl) music = { id: 'custom', name: d.musicName || 'Música', url: d.musicUrl };
  else if (d.musicId) music = pick('music', d.musicId);
  return {
    video: d.videoId ? pick('video', d.videoId) : null,
    bg: pick('background', d.bgId) || first('background'),
    palette: pick('palette', d.paletteId) || first('palette'),
    frame: pick('frame', data.photo.frame) || pick('frame', 'oval-gold'),
    music,
    fonts: { names: fontOf(data.fonts && data.fonts.names, 'great-vibes'), head: fontOf(data.fonts && data.fonts.head, 'marcellus') },
    skin: d.skin || 'suave',
    shareImage: pick('ogimage', data.share && data.share.imageId),
    pagebgs: (cat.pagebg || []).map((x) => ({ id: x.id, url: x.url || '', css: x.css || '', ar: x.ar || 0, padTop: x.padTop, padBot: x.padBot, padX: x.padX, tone: x.tone, flip: !!x.flip, panel: !!x.panel, fit: x.fit || '' })),
  };
}

async function saveCatalogItem(item) {
  await redis().hset('catalog', { [item.id]: item });
}
async function deleteCatalogItem(id) {
  const r = redis();
  const it = parse(await r.hget('catalog', id));
  if (!it) return false;
  await r.hdel('catalog', id);
  await blob.delUrls([it.url, it.poster, it.thumb].filter(Boolean));
  return true;
}
async function setHidden(id, hidden) {
  const r = redis();
  if (hidden) await r.hset('cat_hidden', { [id]: 1 }); else await r.hdel('cat_hidden', id);
}

async function addView(cid) { try { await redis().incr('views:' + cid); } catch (e) { /* no es crítico */ } }
async function getViews(cid) { return Number(await redis().get('views:' + cid)) || 0; }

module.exports = {
  rid, getUser, getUserByName, saveUser, getCard, getCardBySlug, saveCard, effectiveStatus,
  createClient, deleteClient, listClients, publish, setExpiry, purge, purgeFiles, cleanupExpired,
  catalog, resolveTheme, saveCatalogItem, deleteCatalogItem, setHidden, addView, getViews,
};
