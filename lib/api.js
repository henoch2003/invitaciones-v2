// Todas las rutas /api/* en una sola función de Vercel (el plan gratis permite máximo 12 funciones).
const store = require('./store');
const cards = require('./cards');
const D = require('./defaults');
const A = require('./auth');
const blob = require('./blob');
const { send, body, clean, cleanUrl, ICONS } = require('./util');

const IMG = ['image/jpeg', 'image/png', 'image/webp'];
const AUDIO = ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm'];
const VIDEO = ['video/mp4', 'video/webm'];
const MB = 1024 * 1024;
// Qué puede subir cada quien y dónde (carpeta, tipos permitidos, tamaño máximo)
const UPLOADS = {
  client: {
    photo: (cid) => ({ prefix: `cards/${cid}/photo/`, types: IMG, max: 6 * MB }),
    gallery: (cid) => ({ prefix: `cards/${cid}/gallery/`, types: IMG, max: 6 * MB }),
    music: (cid) => ({ prefix: `cards/${cid}/music/`, types: AUDIO, max: 12 * MB }),
    og: (cid) => ({ prefix: `cards/${cid}/og/`, types: IMG, max: 4 * MB }),
    qr: (cid) => ({ prefix: `cards/${cid}/qr/`, types: IMG, max: 3 * MB }),
    video: (cid) => ({ prefix: `cards/${cid}/video/`, types: VIDEO, max: 25 * MB }),
    bg: (cid) => ({ prefix: `cards/${cid}/bg/`, types: IMG, max: 6 * MB }),
  },
  super: {
    video: () => ({ prefix: 'catalog/video/', types: VIDEO, max: 60 * MB }),
    poster: () => ({ prefix: 'catalog/poster/', types: IMG, max: 2 * MB }),
    bg: () => ({ prefix: 'catalog/bg/', types: IMG, max: 4 * MB }),
    frame: () => ({ prefix: 'catalog/frame/', types: IMG, max: 3 * MB }),
    music: () => ({ prefix: 'catalog/music/', types: AUDIO, max: 15 * MB }),
    og: () => ({ prefix: 'catalog/og/', types: IMG, max: 4 * MB }),
    pg: () => ({ prefix: 'catalog/pg/', types: IMG, max: 4 * MB }),
    thumb: () => ({ prefix: 'catalog/thumb/', types: IMG, max: 2 * MB }),
    tpl: () => ({ prefix: 'catalog/tpl/', types: ['text/html', 'text/plain', 'application/octet-stream'], max: 30 * MB }),
  },
};

const fail = (res, e) => {
  const msg = e && e.userMessage;
  if (!msg) console.error(e);
  send(res, msg ? 400 : 500, { error: msg || 'Error del servidor' });
};
const bad = (msg) => { const e = new Error(msg); e.userMessage = msg; return e; };
const wrap = (fn) => async (req, res, parts) => { try { await fn(req, res, parts); } catch (e) { fail(res, e); } };

// ---------- Acceso ----------
// Devuelve { role, user } o responde 401/403. roles: lista de roles permitidos.
async function who(req, res, roles) {
  const s = A.session(req);
  if (!s || (roles && !roles.includes(s.role))) { send(res, 401, { error: 'No autorizado' }); return null; }
  if (s.role === 'super') return { role: 'super', user: null };
  const u = await cards.getUser(s.uid);
  if (!u || u.disabled) { send(res, 403, { error: 'Tu cuenta no está activa' }); return null; }
  return { role: 'client', user: u };
}
// La tarjeta que se está editando: la del cliente, o la indicada (?c=) si es superadministrador.
async function myCard(req, res, roles) {
  const a = await who(req, res, roles || ['client', 'super']);
  if (!a) return null;
  const cid = a.role === 'super' ? req.q.c : a.user.cardId;
  const card = cid ? await cards.getCard(cid) : null;
  if (!card) { send(res, 404, { error: 'No se encontró la tarjeta' }); return null; }
  return { ...a, card, user: a.role === 'super' ? await cards.getUser(card.ownerId) : a.user };
}
// ¿Puede ver una tarjeta que no está publicada? (su dueño o el superadministrador, para la vista previa)
function canSeeDraft(req, card) {
  const s = A.session(req);
  return !!s && (s.role === 'super' || s.uid === card.ownerId);
}
const isPublic = (card) => cards.effectiveStatus(card) === 'published';

function viewCard(c) {
  return { id: c.id, slug: c.slug, status: cards.effectiveStatus(c), publishedAt: c.publishedAt, expiresAt: c.expiresAt, purgedAt: c.purgedAt, data: c.data };
}

// ---------- Sesión ----------
const auth = wrap(async (req, res, parts) => {
  const act = parts[1];
  if (act === 'login' && req.method === 'POST') {
    const b = body(req);
    const username = clean(b.username, 80), pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
    if (!process.env.ADMIN_PASSWORD) return send(res, 500, { error: 'Falta ADMIN_PASSWORD en Vercel' });
    if (await A.tooManyLogins(req, username)) return send(res, 429, { error: 'Demasiados intentos. Espera 15 minutos' });
    if (A.superCredentialsOk(username, pw)) {
      res.setHeader('Set-Cookie', A.makeCookie('super', 'super'));
      return send(res, 200, { ok: true, role: 'super' });
    }
    const u = await cards.getUserByName(username);
    const ok = A.verifyPassword(pw, u ? u.passHash : 'x:y') && u && !u.disabled;
    if (!ok) return send(res, 401, { error: u && u.disabled ? 'Tu cuenta está desactivada' : 'Usuario o contraseña incorrectos' });
    res.setHeader('Set-Cookie', A.makeCookie(u.id, 'client'));
    return send(res, 200, { ok: true, role: 'client' });
  }
  if (act === 'logout') { res.setHeader('Set-Cookie', A.clearCookie()); return send(res, 200, { ok: true }); }
  if (act === 'me') {
    const s = A.session(req);
    if (!s) return send(res, 200, { role: null });
    if (s.role === 'super') return send(res, 200, { role: 'super', name: 'Superadministrador' });
    const u = await cards.getUser(s.uid);
    if (!u || u.disabled) return send(res, 200, { role: null });
    return send(res, 200, { role: 'client', name: u.name });
  }
  if (act === 'password' && req.method === 'POST') {
    const a = await who(req, res, ['client']); if (!a) return;
    const b = body(req);
    if (!A.verifyPassword(String(b.old || ''), a.user.passHash)) return send(res, 400, { error: 'La contraseña actual no es correcta' });
    if (String(b.next || '').length < 6) return send(res, 400, { error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    a.user.passHash = A.hashPassword(String(b.next));
    await cards.saveUser(a.user);
    return send(res, 200, { ok: true });
  }
  send(res, 404, { error: 'No existe' });
});

// ---------- Público: mesa de regalos de una tarjeta ----------
const pub = wrap(async (req, res, parts) => {
  const name = parts[0];
  if (name === 'gifts' && req.method === 'GET') {
    const card = await cards.getCardBySlug(req.q.c || req.q.slug);
    if (!card || !(isPublic(card) || canSeeDraft(req, card))) return send(res, 404, { error: 'No disponible' });
    const gifts = (await store.listGifts(card.id)).map((g) => ({
      id: g.id, icon: g.icon, title: g.title, note: g.note, url: g.url, image: g.image || null,
      price: g.price != null ? g.price : null, store: g.store || null, qty: g.qty || 1,
      mustHave: !!g.mustHave, bought: (g.claims || []).length,
    }));
    const d = card.data || {};
    const evDate = (d.exact && d.exact.values && d.exact.values.date) || d.date || '';
    return send(res, 200, {
      gifts,
      mode: (d.gifts && d.gifts.mode) || 'libre',
      date: evDate,
      qrUrl: (d.gifts && d.gifts.qrUrl) || (d.exact && d.exact.values && d.exact.values.qr) || '',
      qrNote: (d.gifts && d.gifts.qrNote) || (d.exact && d.exact.values && d.exact.values.qrTexto) || '',
    });
  }
  if (name === 'claim' && req.method === 'POST') {
    const b = body(req);
    const card = await cards.getCardBySlug(clean(b.c || b.slug, 60));
    if (!card || !isPublic(card)) return send(res, 404, { error: 'La invitación no está disponible' });
    const id = parseInt(b.id != null ? b.id : b.giftId, 10), nm = clean(b.name, 80);
    if (!Number.isInteger(id)) return send(res, 400, { error: 'Regalo inválido' });
    if (nm.length < 2) return send(res, 400, { error: 'Escribe tu nombre y apellido' });
    const r = await store.claimGift(card.id, id, nm);
    if (r.status === 'missing') return send(res, 404, { error: 'Ese regalo ya no está en la lista' });
    return send(res, 200, { ok: true, title: r.title });
  }
  if (name === 'image' && req.method === 'GET') {
    const id = parseInt(req.q.id, 10);
    const card = await cards.getCard(String(req.q.c || ''));
    if (!card || !Number.isInteger(id)) return res.status(404).end();
    const d = await store.getImage(card.id, id);
    const m = d && /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(d);
    if (!m) return res.status(404).end();
    res.setHeader('Content-Type', m[1]);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.status(200).send(Buffer.from(m[2], 'base64'));
  }
  send(res, 405, { error: 'Método no permitido' });
});

// ---------- Cliente: su tarjeta ----------
const my = wrap(async (req, res, parts) => {
  const act = parts[1];
  const ctx = await myCard(req, res); if (!ctx) return;
  const { card, user } = ctx;

  if (act === 'card' && req.method === 'GET') {
    const cat = await cards.catalog({ includeHidden: false });
    const lightCat = { ...cat, template: (cat.template || []).map((t) => ((t.customHtml || t.customHtmlUrl) ? { ...t, customHtml: undefined, isCustomHtml: true } : t)) };
    return send(res, 200, {
      role: ctx.role, card: viewCard(card), catalog: lightCat, theme: cards.resolveTheme(card.data, cat),
      user: { name: user ? user.name : '', durationDays: user ? user.durationDays : 0 },
      meta: { exact: require('./exact').schemas(), fonts: D.FONTS, calendars: D.CALENDARS, kinds: D.KINDS, skins: D.SKINS, pageTypes: D.PAGE_TYPES, itiIcons: D.ITI_ICONS, players: D.PLAYERS },
      views: await cards.getViews(card.id), blobReady: blob.ready(), homeCard: process.env.HOME_CARD || '',
    });
  }
  if (act === 'card' && req.method === 'PUT') {
    if (card.purgedAt) return send(res, 400, { error: 'Esta tarjeta ya finalizó y no se puede editar' });
    const before = D.blobUrls(card.data);
    card.data = D.sanitizeData(body(req).data, card.id, card.data);
    await cards.saveCard(card);
    const keep = new Set(D.blobUrls(card.data));
    await blob.delUrls(before.filter((u) => !keep.has(u))); // borra lo que ya no se usa para no gastar espacio
    const cat = await cards.catalog();
    return send(res, 200, { ok: true, card: viewCard(card), theme: cards.resolveTheme(card.data, cat) });
  }
  if (act === 'publish' && req.method === 'POST') {
    await cards.publish(card, user);
    return send(res, 200, { ok: true, card: viewCard(card) });
  }
  if (act === 'template' && req.method === 'POST') {
    if (card.purgedAt) return send(res, 400, { error: 'Esta tarjeta ya finalizó y no se puede editar' });
    const b = body(req), cat = await cards.catalog({ includeHidden: false });
    const tpl = (cat.template || []).find((x) => x.id === clean(b.id, 60));
    if (!tpl) return send(res, 404, { error: 'Esa plantilla ya no está disponible' });
    const before = D.blobUrls(card.data);
    card.data = D.applyTemplate(card.data, tpl, b.mode === 'design' ? 'design' : 'all', card.id);
    await cards.saveCard(card);
    const keep = new Set(D.blobUrls(card.data));
    await blob.delUrls(before.filter((u) => !keep.has(u)));
    return send(res, 200, { ok: true, card: viewCard(card), theme: cards.resolveTheme(card.data, cat) });
  }
  if (act === 'unpublish' && req.method === 'POST') {
    card.status = 'draft'; await cards.saveCard(card);
    return send(res, 200, { ok: true, card: viewCard(card) });
  }
  send(res, 404, { error: 'No existe' });
});

// Catálogo visible para quien edita
const catalogRoute = wrap(async (req, res) => {
  const a = await who(req, res); if (!a) return;
  send(res, 200, { catalog: await cards.catalog({ includeHidden: a.role === 'super' }) });
});

// ---------- Subida de archivos a Vercel Blob (directo desde el navegador) ----------
const upload = wrap(async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!blob.ready()) return send(res, 503, { error: 'Falta conectar Vercel Blob (Storage → Create → Blob) y volver a publicar' });
  const a = await who(req, res); if (!a) return;
  const { handleUpload } = require('@vercel/blob/client');
  const json = await handleUpload({
    body: body(req), request: req,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      let p = {}; try { p = JSON.parse(clientPayload || '{}'); } catch (e) { /* vacío */ }
      let rule;
      if (a.role === 'super' && UPLOADS.super[p.kind] && !p.cid) rule = UPLOADS.super[p.kind]();
      else if (UPLOADS.client[p.kind]) {
        const cid = a.role === 'super' ? String(p.cid || '') : a.user.cardId;
        const c = cid && (await cards.getCard(cid));
        if (!c) throw bad('Tarjeta no encontrada');
        if (c.purgedAt) throw bad('Esta tarjeta ya finalizó');
        rule = UPLOADS.client[p.kind](c.id);
      }
      if (!rule || !pathname.startsWith(rule.prefix) || /\.\./.test(pathname)) throw bad('Subida no permitida');
      return { allowedContentTypes: rule.types, maximumSizeInBytes: rule.max, addRandomSuffix: true };
    },
  });
  send(res, 200, json);
});

// ---------- Mesa de regalos (panel de cada tarjeta) ----------
function giftFields(b) {
  const rawPrice = b.price === '' || b.price == null ? null : Number(String(b.price).replace(',', '.'));
  const price = rawPrice != null && Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.min(999999, Math.round(rawPrice * 100) / 100) : null;
  const qty = Math.max(1, Math.min(99, parseInt(b.qty, 10) || 1));
  return {
    icon: ICONS.includes(b.icon) ? b.icon : 'gift',
    title: clean(b.title, 100),
    note: clean(b.note, 200) || null,
    url: cleanUrl(b.url),
    price,
    store: clean(b.store, 60) || null,
    qty,
    mustHave: !!b.mustHave,
  };
}
const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function imageOp(b) {
  const mode = b.image_mode;
  if (mode === 'url') {
    const url = cleanUrl(b.image_url);
    if (!url) return { error: 'El link de la imagen no es válido (debe empezar con https://)' };
    return { mode, url };
  }
  if (mode === 'upload') {
    const d = b.image_data;
    if (typeof d !== 'string' || d.length > 700000 || !DATA_URL.test(d)) return { error: 'La imagen no es válida o es muy pesada. Prueba con otra foto' };
    return { mode, data: d };
  }
  if (mode === 'remove') return { mode };
  return { mode: 'keep' };
}

const adminGifts = wrap(async (req, res, parts) => {
  const ctx = await myCard(req, res); if (!ctx) return;
  const cid = ctx.card.id, b = body(req);
  if (parts[1] === 'release') {
    if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
    const id = parseInt(b.id, 10);
    if (!Number.isInteger(id)) return send(res, 400, { error: 'Regalo inválido' });
    await store.releaseGift(cid, id, typeof b.key === 'string' ? b.key.slice(0, 80) : undefined);
    return send(res, 200, { ok: true });
  }
  if (req.method === 'GET') return send(res, 200, { gifts: await store.listGifts(cid), slug: ctx.card.slug });

  if (req.method === 'POST' && Array.isArray(b.bulk)) {
    const items = b.bulk.slice(0, 300).map((x) => ({ ...giftFields(x || {}), image: cleanUrl((x || {}).image) })).filter((f) => f.title);
    if (!items.length) return send(res, 400, { error: 'No hay regalos válidos en la lista' });
    return send(res, 200, { ok: true, added: await store.addGifts(cid, items) });
  }
  if (req.method === 'POST') {
    const f = giftFields(b);
    if (!f.title) return send(res, 400, { error: 'Escribe el nombre del regalo' });
    const img = imageOp(b); if (img.error) return send(res, 400, { error: img.error });
    return send(res, 200, { ok: true, id: await store.addGift(cid, f, img) });
  }
  if (req.method === 'DELETE' && b.all === true) { await store.deleteAll(cid); return send(res, 200, { ok: true }); }

  const id = parseInt(b.id, 10);
  if (!Number.isInteger(id)) return send(res, 400, { error: 'Regalo inválido' });
  if (req.method === 'PUT') {
    const f = giftFields(b);
    if (!f.title) return send(res, 400, { error: 'Escribe el nombre del regalo' });
    const img = imageOp(b); if (img.error) return send(res, 400, { error: img.error });
    if (!(await store.updateGift(cid, id, f, img))) return send(res, 404, { error: 'Ese regalo ya no existe' });
    return send(res, 200, { ok: true });
  }
  if (req.method === 'DELETE') { await store.deleteGift(cid, id); return send(res, 200, { ok: true }); }
  send(res, 405, { error: 'Método no permitido' });
});

// ---------- Superadministrador ----------
function genPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = require('crypto').randomBytes(9);
  return Array.from(buf).map((x) => abc[x % abc.length]).join('');
}

function extractHtmlFields(html) {
  const seen = new Set(), out = [];
  const re = /\{\{\s*([a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ-]+)\s*\}\}/g;
  let m;
  while ((m = re.exec(String(html || ''))) !== null && out.length < 40) {
    const k = m[1];
    if (!seen.has(k)) { seen.add(k); out.push(k); }
  }
  return out;
}
function catalogItem(b, type, prev) {
  const p = prev || {};
  const it = { id: p.id, type, name: D.S(b.name, 60, p.name) || 'Sin nombre', createdAt: p.createdAt || Date.now() };
  const url = (v, d) => (v === undefined ? d : D.catalogUrl(v));
  if (type === 'video') { it.url = url(b.url, p.url); it.poster = url(b.poster, p.poster) || ''; }
  else if (type === 'pagebg') {
    it.url = url(b.url, p.url); it.ar = D.NUM(b.ar, 0.4, 4, p.ar || 1.7);
    it.padTop = D.NUM(b.padTop, 0, 45, p.padTop == null ? 20 : p.padTop); it.padBot = D.NUM(b.padBot, 0, 45, p.padBot == null ? 18 : p.padBot); it.padX = D.NUM(b.padX, 0, 35, p.padX == null ? 18 : p.padX);
    it.tone = b.tone === 'light' ? 'light' : b.tone === 'dark' ? 'dark' : (p.tone || 'dark'); it.flip = typeof b.flip === 'boolean' ? b.flip : !!p.flip;
    it.fit = b.fit === 'cover' ? 'cover' : b.fit === 'stretch' ? '' : (p.fit || '');
  }
  else if (type === 'swatch') { it.hex = D.HEX(b.hex, p.hex); if (!it.hex) throw bad('Elige el color'); }
  else if (type === 'music' || type === 'ogimage') it.url = url(b.url, p.url);
  else if (type === 'template') {
    it.kind = D.KINDS.includes(b.kind) ? b.kind : (p.kind || 'otro'); it.desc = D.S(b.desc, 160, p.desc || '');
    it.thumb = b.thumb === undefined ? (p.thumb || '') : D.catalogUrl(b.thumb);
    const cleanFields = (arr) => (Array.isArray(arr) ? arr.slice(0, 60).map((k) => String(k || '').replace(/[^a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ-]/g, '').slice(0, 40)).filter(Boolean) : []);
    if (typeof b.customHtmlUrl === 'string' && b.customHtmlUrl.trim()) {
      const u = D.catalogUrl(b.customHtmlUrl);
      if (!u) throw bad('URL de plantilla HTML no válida');
      it.customHtmlUrl = u;
      it.isCustomHtml = true;
      it.fields = cleanFields(b.fields);
      it.data = {};
    } else if (typeof b.customHtml === 'string' && b.customHtml.trim()) {
      if (b.customHtml.length > 350000) throw bad('El código HTML supera 350 KB; súbelo como archivo .html para guardarlo en Blob');
      it.customHtml = b.customHtml;
      it.isCustomHtml = true;
      it.fields = extractHtmlFields(b.customHtml);
      it.data = {};
    } else if ((p.customHtml || p.customHtmlUrl) && b.customHtml === undefined && b.customHtmlUrl === undefined) {
      if (p.customHtml) it.customHtml = p.customHtml;
      if (p.customHtmlUrl) it.customHtmlUrl = p.customHtmlUrl;
      it.isCustomHtml = true;
      it.fields = Array.isArray(p.fields) ? p.fields : (p.customHtml ? extractHtmlFields(p.customHtml) : []);
      it.data = {};
    } else {
      it.data = p.data || b.data;
      if (!it.data) throw bad('Falta la tarjeta de origen o el código HTML');
    }
  }
  else if (type === 'background') {
    it.url = url(b.url, p.url); it.paper = D.HEX(b.paper, p.paper || '#fef8f1');
    it.ar = D.NUM(b.ar, 1, 3, p.ar || 1.7769); it.topPct = D.NUM(b.topPct, 10, 100, p.topPct || 36); it.botPct = D.NUM(b.botPct, 10, 100, p.botPct || 35);
    it.padTop = D.NUM(b.padTop, 30, 120, p.padTop || 66); it.padBot = D.NUM(b.padBot, 30, 120, p.padBot || 84);
  } else if (type === 'frame') { it.url = url(b.url, p.url); it.inset = D.NUM(b.inset, 0, 30, p.inset == null ? 10 : p.inset); }
  else if (type === 'palette') {
    ['dark', 'mid', 'gold', 'ink'].forEach((k) => { it[k] = D.HEX(b[k], p[k]); });
    if (!it.dark || !it.mid || !it.gold || !it.ink) throw bad('Elige los 4 colores de la paleta');
  }
  if (type !== 'palette' && type !== 'template' && type !== 'swatch' && !it.url) throw bad('Falta el archivo');
  return it;
}

const sa = wrap(async (req, res, parts) => {
  const a = await who(req, res, ['super']); if (!a) return;
  const b = body(req);
  const what = parts[1];

  if (what === 'clients') {
    const uid = parts[2], act = parts[3];
    if (!uid && req.method === 'GET') return send(res, 200, { clients: await cards.listClients(), blobReady: blob.ready(), homeCard: process.env.HOME_CARD || '' });
    if (!uid && req.method === 'POST') {
      const password = String(b.password || '') || genPassword();
      const { user, card } = await cards.createClient({ name: clean(b.name, 80), username: clean(b.username, 60), password, slug: clean(b.slug, 40), durationDays: b.durationDays, preset: b.preset === 'carlos' ? 'carlos' : '' });
      if (b.preset === 'carlos' && b.importLegacy) await store.importLegacy(card.id);
      return send(res, 200, { ok: true, id: user.id, cardId: card.id, slug: card.slug, username: user.username, password });
    }
    const u = await cards.getUser(uid);
    if (!u) return send(res, 404, { error: 'Cliente no encontrado' });
    const card = await cards.getCard(u.cardId);
    if (req.method === 'DELETE') { await cards.deleteClient(uid); return send(res, 200, { ok: true }); }
    if (req.method === 'PUT') {
      if (typeof b.name === 'string') u.name = clean(b.name, 80) || u.name;
      if (b.durationDays !== undefined) u.durationDays = Math.min(730, Math.max(1, parseInt(b.durationDays, 10) || u.durationDays));
      if (typeof b.disabled === 'boolean') u.disabled = b.disabled;
      let newPass = null;
      if (b.resetPassword) { newPass = String(b.password || '') || genPassword(); if (newPass.length < 6) throw bad('La contraseña debe tener al menos 6 caracteres'); u.passHash = A.hashPassword(newPass); }
      if (typeof b.slug === 'string' && card && D.slugify(b.slug) !== card.slug) {
        const sl = D.slugify(b.slug);
        const { redis } = require('./db');
        if (!sl || D.RESERVED.includes(sl)) throw bad('Link no permitido');
        if (await redis().hget('slugs', sl)) throw bad('Ese link ya está en uso');
        await redis().hdel('slugs', card.slug); await redis().hset('slugs', { [sl]: card.id });
        card.slug = sl; await cards.saveCard(card);
      }
      await cards.saveUser(u);
      return send(res, 200, { ok: true, password: newPass });
    }
    if (req.method === 'POST' && act === 'expiry' && card) {
      await cards.setExpiry(card, { days: b.days, until: typeof b.until === 'string' ? b.until : '' });
      return send(res, 200, { ok: true, expiresAt: card.expiresAt });
    }
    if (req.method === 'POST' && act === 'purge' && card) { await cards.purge(card); return send(res, 200, { ok: true }); }
    return send(res, 405, { error: 'Método no permitido' });
  }

  if (what === 'catalog') {
    const id = parts[2];
    if (!id && req.method === 'GET') return send(res, 200, { catalog: await cards.catalog({ includeHidden: true }), blobReady: blob.ready() });
    if (!id && req.method === 'POST') {
      if (!D.TYPES.includes(b.type)) throw bad('Tipo no válido');
      if (b.type === 'template' && !(typeof b.customHtml === 'string' && b.customHtml.trim()) && !(typeof b.customHtmlUrl === 'string' && b.customHtmlUrl.trim())) {
        const src = await cards.getCard(String(b.fromCard || ''));
        if (!src) throw bad('Elige la tarjeta de un cliente o pega el código HTML de la plantilla');
        b.data = D.templateSnapshot(src.data); if (!D.KINDS.includes(b.kind)) b.kind = src.data.kind;
      }
      const it = catalogItem(b, b.type); it.id = b.type.slice(0, 3) + '-' + cards.rid(4);
      await cards.saveCatalogItem(it);
      return send(res, 200, { ok: true, item: it });
    }
    if (id && req.method === 'PUT') {
      if (typeof b.hidden === 'boolean') await cards.setHidden(id, b.hidden);
      const { redis, parse } = require('./db');
      const prev = parse(await redis().hget('catalog', id));
      if (prev && (b.name !== undefined || b.desc !== undefined || b.kind !== undefined || b.thumb !== undefined || b.paper !== undefined || b.padTop !== undefined || b.dark !== undefined || b.hex !== undefined || b.padX !== undefined || b.tone !== undefined || b.flip !== undefined || b.topPct !== undefined || b.botPct !== undefined || b.inset !== undefined || b.customHtml !== undefined || b.customHtmlUrl !== undefined)) {
        const it = catalogItem(b, prev.type, prev); it.id = prev.id; await cards.saveCatalogItem(it);
      }
      return send(res, 200, { ok: true });
    }
    if (id && req.method === 'DELETE') {
      if (!(await cards.deleteCatalogItem(id))) throw bad('Eso viene incluido de fábrica: puedes ocultarlo, no borrarlo');
      return send(res, 200, { ok: true });
    }
  }

  if (what === 'cleanup' && req.method === 'POST') return send(res, 200, { ok: true, purged: await cards.cleanupExpired() });
  send(res, 404, { error: 'No existe' });
});

// Limpieza diaria automática (Vercel Cron): borra los archivos de las tarjetas vencidas.
const cron = wrap(async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== 'Bearer ' + secret) return send(res, 401, { error: 'No autorizado' });
  send(res, 200, { ok: true, purged: await cards.cleanupExpired() });
});

const ROUTES = { auth, gifts: pub, claim: pub, image: pub, my, catalog: catalogRoute, upload, admin: adminGifts, sa, cron };

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // vercel.json reenvía /api/* a /api/router?p=<ruta>; la ruta real viene en "p"
  const p = url.searchParams.get('p');
  const raw = p !== null ? p : url.pathname.replace(/^\/api\/?/, '');
  const parts = raw.split('/').filter(Boolean).map(decodeURIComponent);
  url.searchParams.delete('p');
  req.q = Object.fromEntries(url.searchParams);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const o = req.headers.origin;
    try { if (o && new URL(o).host !== req.headers.host) return send(res, 403, { error: 'Origen no permitido' }); } catch (e) { return send(res, 403, { error: 'Origen no permitido' }); }
  }
  // gifts-admin usa /api/admin/gifts y /api/admin/release
  const fn = ROUTES[parts[0]];
  if (!fn) return send(res, 404, { error: 'No existe' });
  return fn(req, res, parts);
};
