// Mesa de regalos de cada tarjeta (Upstash Redis). Todas las funciones reciben el id de la tarjeta (cid).
//   hash  g:<cid>:gifts   : id -> { id, icon, title, note, url, image }
//   hash  g:<cid>:claims  : "<id>|<clave>" -> { by, at }   (varios invitados pueden elegir el mismo regalo)
//   hash  g:<cid>:images  : id -> foto subida (data URL)
//   g:<cid>:seq           : contador de ids
const { redis, parse } = require('./db');

const K = (cid, name) => `g:${cid}:${name}`;

// Agrupa las elecciones por regalo: id -> [{ key, by, at }]
function groupClaims(claims) {
  const out = {};
  Object.entries(claims || {}).forEach(([key, raw]) => {
    const c = parse(raw);
    if (!c || !c.by) return;
    const id = String(key).split('|')[0];
    (out[id] = out[id] || []).push({ key: String(key), by: c.by, at: c.at || null });
  });
  Object.values(out).forEach((arr) => arr.sort((a, b) => String(a.at).localeCompare(String(b.at))));
  return out;
}

async function listGifts(cid) {
  const r = redis();
  const [gifts, claims] = await Promise.all([r.hgetall(K(cid, 'gifts')), r.hgetall(K(cid, 'claims'))]);
  const byGift = groupClaims(claims);
  return Object.values(gifts || {})
    .map(parse).filter(Boolean)
    .sort((a, b) => a.id - b.id)
    .map((g) => ({ ...g, claims: byGift[g.id] || [] }));
}

// Imagen del regalo: link externo (se guarda tal cual) o foto subida (se guarda aparte y se sirve por /api/image).
async function applyImage(r, cid, id, prev, img) {
  if (!img || img.mode === 'keep' || !img.mode) return prev || null;
  if (img.mode === 'upload') {
    await r.hset(K(cid, 'images'), { [id]: img.data });
    return '/api/image?c=' + cid + '&id=' + id + '&v=' + Date.now();
  }
  await r.hdel(K(cid, 'images'), id);
  return img.mode === 'url' ? img.url : null;
}

async function addGift(cid, f, img) {
  const r = redis();
  const id = await r.incr(K(cid, 'seq'));
  const image = await applyImage(r, cid, id, null, img);
  await r.hset(K(cid, 'gifts'), { [id]: { id, ...f, image } });
  return id;
}

async function addGifts(cid, list) {
  if (!list.length) return 0;
  const r = redis();
  const last = await r.incrby(K(cid, 'seq'), list.length);
  const first = last - list.length + 1;
  const obj = {};
  list.forEach((f, i) => { const id = first + i; obj[id] = { id, ...f, image: f.image || null }; });
  await r.hset(K(cid, 'gifts'), obj);
  return list.length;
}

async function deleteAll(cid) {
  await redis().del(K(cid, 'gifts'), K(cid, 'claims'), K(cid, 'images'));
}

async function updateGift(cid, id, f, img) {
  const r = redis();
  const prev = parse(await r.hget(K(cid, 'gifts'), id));
  if (!prev) return false;
  const image = await applyImage(r, cid, id, prev.image, img);
  await r.hset(K(cid, 'gifts'), { [id]: { id, ...f, image } });
  return true;
}

async function deleteGift(cid, id) {
  const r = redis();
  await r.hdel(K(cid, 'gifts'), id);
  await releaseGift(cid, id);
  await r.hdel(K(cid, 'images'), id);
}

async function getImage(cid, id) {
  const v = await redis().hget(K(cid, 'images'), id);
  return typeof v === 'string' ? v : null;
}

async function claimGift(cid, id, name) {
  const r = redis();
  const g = parse(await r.hget(K(cid, 'gifts'), id));
  if (!g) return { status: 'missing' };
  const all = groupClaims(await r.hgetall(K(cid, 'claims')))[g.id] || [];
  if (!all.some((c) => c.by.toLowerCase() === name.toLowerCase())) {
    const key = id + '|' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await r.hset(K(cid, 'claims'), { [key]: { by: name, at: new Date().toISOString() } });
  }
  return { status: 'ok', title: g.title };
}

// Quita una elección concreta (key) o, sin key, todas las de ese regalo.
async function releaseGift(cid, id, key) {
  const r = redis();
  if (key) return r.hdel(K(cid, 'claims'), String(key));
  const all = await r.hgetall(K(cid, 'claims'));
  const keys = Object.keys(all || {}).filter((k) => String(k).split('|')[0] === String(id));
  if (keys.length) await r.hdel(K(cid, 'claims'), ...keys);
}

// Copia la mesa de regalos de la versión anterior (una sola tarjeta) a una tarjeta nueva.
async function importLegacy(cid) {
  const r = redis();
  let n = 0;
  for (const [from, to] of [['gifts', 'gifts'], ['claims', 'claims'], ['gift_images', 'images']]) {
    const h = await r.hgetall(from);
    if (h && Object.keys(h).length) {
      const obj = {};
      Object.entries(h).forEach(([k, v]) => { obj[k] = v; });
      await r.hset(K(cid, to), obj);
      if (to === 'gifts') n = Object.keys(h).length;
    }
  }
  const seq = await r.get('gifts:seq');
  if (seq) await r.set(K(cid, 'seq'), seq);
  return n;
}

// Borra todo lo de una tarjeta (al vencer o al eliminar al cliente).
async function purge(cid) {
  await redis().del(K(cid, 'gifts'), K(cid, 'claims'), K(cid, 'images'), K(cid, 'seq'));
}

module.exports = { listGifts, addGift, addGifts, deleteAll, updateGift, deleteGift, claimGift, releaseGift, getImage, importLegacy, purge };
