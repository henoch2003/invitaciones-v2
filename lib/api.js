// Todas las rutas /api/* en una sola función de Vercel (el plan gratis permite máximo 12 funciones).
const fs = require('fs');
const path = require('path');
const profiles = require('./profiles');
const D = require('./defaults');
const A = require('./auth');
const blob = require('./blob');
const CAT = require('./catalog');
const TPL = require('./templates');
const { send, body, clean } = require('./util');

const IMG = ['image/jpeg', 'image/png', 'image/webp'];
const MB = 1024 * 1024;
// Qué puede subir el cliente y dónde (carpeta, tipos permitidos, tamaño máximo)
const UPLOADS = {
  avatar: (cid) => ({ prefix: `p/${cid}/avatar/`, types: IMG, max: 6 * MB }),
  cover: (cid) => ({ prefix: `p/${cid}/cover/`, types: IMG, max: 6 * MB }),
  bg: (cid) => ({ prefix: `p/${cid}/bg/`, types: IMG, max: 6 * MB }),
  og: (cid) => ({ prefix: `p/${cid}/og/`, types: IMG, max: 4 * MB }),
  prod: (cid) => ({ prefix: `p/${cid}/prod/`, types: IMG, max: 4 * MB }),
  file: (cid) => ({ prefix: `p/${cid}/file/`, types: ['application/pdf'], max: 12 * MB }),
};

const fail = (res, e) => {
  const msg = e && e.userMessage;
  if (!msg) console.error(e);
  send(res, msg ? 400 : 500, { error: msg || 'Error del servidor' });
};
const bad = (msg) => { const e = new Error(msg); e.userMessage = msg; return e; };
const wrap = (fn) => async (req, res, parts) => { try { await fn(req, res, parts); } catch (e) { fail(res, e); } };

// ---------- Acceso ----------
async function who(req, res, roles) {
  const s = A.session(req);
  if (!s || (roles && !roles.includes(s.role))) { send(res, 401, { error: 'No autorizado' }); return null; }
  if (s.role === 'super') return { role: 'super', user: null };
  const u = await profiles.getUser(s.uid);
  if (!u || u.disabled) { send(res, 403, { error: 'Tu cuenta no está activa' }); return null; }
  return { role: 'client', user: u };
}
// El perfil que se está editando: el del cliente, o el indicado (?c=) si es superadministrador
async function myCard(req, res) {
  const a = await who(req, res, ['client', 'super']);
  if (!a) return null;
  const cid = a.role === 'super' ? req.q.c : a.user.cardId;
  const card = cid ? await profiles.getCard(cid) : null;
  if (!card) { send(res, 404, { error: 'No se encontró el perfil' }); return null; }
  return { ...a, card, user: a.role === 'super' ? await profiles.getUser(card.ownerId) : a.user };
}
function viewCard(c) {
  return { id: c.id, slug: c.slug, kind: c.kind, modules: c.modules, status: profiles.effectiveStatus(c), publishedAt: c.publishedAt, expiresAt: c.expiresAt, purgedAt: c.purgedAt, data: c.data };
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
    const u = await profiles.getUserByName(username);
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
    const u = await profiles.getUser(s.uid);
    if (!u || u.disabled) return send(res, 200, { role: null });
    return send(res, 200, { role: 'client', name: u.name });
  }
  if (act === 'password' && req.method === 'POST') {
    const a = await who(req, res, ['client']); if (!a) return;
    const b = body(req);
    if (!A.verifyPassword(String(b.old || ''), a.user.passHash)) return send(res, 400, { error: 'La contraseña actual no es correcta' });
    if (String(b.next || '').length < 6) return send(res, 400, { error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    a.user.passHash = A.hashPassword(String(b.next));
    await profiles.saveUser(a.user);
    return send(res, 200, { ok: true });
  }
  send(res, 404, { error: 'No existe' });
});

// WhatsApp del perfil (el primero que tenga número), como respaldo para los pedidos de la Carta
function profileWhatsapp(d) {
  const all = [...(d.quick || [])];
  (d.sections || []).forEach((x) => all.push(...(x.items || [])));
  const w = all.find((i) => i.type === 'whatsapp' && i.phone);
  return w ? w.phone : '';
}
// Lo que necesita el botón "Carta" de la tarjeta (solo si el módulo está activo y la carta tiene productos)
async function cartaInfo(card) {
  if (!card.modules || !card.modules.catalog) return null;
  const cat = await profiles.getCatalog(card.id);
  return cat ? { title: cat.title, subtitle: cat.subtitle, icon: CAT.MODE_TEXT[cat.mode].icon, items: CAT.countItems(cat), url: '/p/' + card.slug + '/carta' } : { title: 'Carta', subtitle: '', icon: 'menu', items: 0, url: '/p/' + card.slug + '/carta' };
}

// ---------- Cliente: su perfil ----------
const my = wrap(async (req, res, parts) => {
  const act = parts[1];
  const ctx = await myCard(req, res); if (!ctx) return;
  const { card, user } = ctx;

  if (act === 'card' && req.method === 'GET') {
    return send(res, 200, {
      role: ctx.role, card: viewCard(card), templates: TPL.info(), icons: D.ICONS, limits: D.LIMITS,
      kinds: D.KIND_INFO, themes: D.THEMES, carta: await cartaInfo(card),
      user: { name: user ? user.name : '', durationDays: user ? user.durationDays : 0 },
      views: await profiles.getViews(card.id), blobReady: blob.ready(),
    });
  }
  if (act === 'card' && req.method === 'PUT') {
    if (card.purgedAt) return send(res, 400, { error: 'Este perfil ya finalizó y no se puede editar' });
    const before = D.blobUrls(card.data);
    card.data = D.sanitizeData(body(req).data, card.id, card.data);
    await profiles.saveCard(card);
    const keep = new Set(D.blobUrls(card.data));
    await blob.delUrls(before.filter((u) => !keep.has(u))); // borra lo que ya no se usa para no gastar espacio
    return send(res, 200, { ok: true, card: viewCard(card) });
  }
  if (act === 'catalog') {
    if (ctx.role !== 'super' && !card.modules.catalog) return send(res, 403, { error: 'La Carta no está habilitada en tu plan. Pídela a tu proveedor' });
    if (req.method === 'GET') {
      let cat = await profiles.getCatalog(card.id);
      if (!cat) { cat = CAT.defaultCatalog(req.q.mode); cat.sections = []; cat.__new = true; } // nace vacía: el cliente elige qué vende y agrega sus secciones
      return send(res, 200, {
        role: ctx.role, catalog: cat, limits: CAT.LIMITS, suggest: CAT.SUGGEST, modeText: CAT.MODE_TEXT, blobReady: blob.ready(),
        card: viewCard(card), brand: { name: card.data.name, avatar: card.data.avatar, role: card.data.role }, profileWa: profileWhatsapp(card.data),
      });
    }
    if (req.method === 'PUT') {
      if (card.purgedAt) return send(res, 400, { error: 'Este perfil ya finalizó y no se puede editar' });
      const prev = await profiles.getCatalog(card.id);
      const next = CAT.sanitizeCatalog(body(req).catalog, card.id, prev || CAT.defaultCatalog('food'));
      await profiles.saveCatalog(card.id, next);
      if (prev) { const keep = new Set(CAT.blobUrls(next)); await blob.delUrls(CAT.blobUrls(prev).filter((u) => !keep.has(u))); }
      return send(res, 200, { ok: true, catalog: next });
    }
    return send(res, 405, { error: 'Método no permitido' });
  }
  if (act === 'publish' && req.method === 'POST') {
    await profiles.publish(card, user);
    return send(res, 200, { ok: true, card: viewCard(card) });
  }
  if (act === 'unpublish' && req.method === 'POST') {
    card.status = 'draft'; await profiles.saveCard(card);
    return send(res, 200, { ok: true, card: viewCard(card) });
  }
  send(res, 404, { error: 'No existe' });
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
      if (!UPLOADS[p.kind]) throw bad('Subida no permitida');
      const cid = a.role === 'super' ? String(p.cid || '') : a.user.cardId;
      const c = cid && (await profiles.getCard(cid));
      if (!c) throw bad('Perfil no encontrado');
      if (c.purgedAt) throw bad('Este perfil ya finalizó');
      if (p.kind === 'prod' && !(c.modules && c.modules.catalog)) throw bad('La Carta no está habilitada');
      const rule = UPLOADS[p.kind](c.id);
      if (!pathname.startsWith(rule.prefix) || /\.\./.test(pathname)) throw bad('Subida no permitida');
      return { allowedContentTypes: rule.types, maximumSizeInBytes: rule.max, addRandomSuffix: true };
    },
  });
  send(res, 200, json);
});

// ---------- Superadministrador ----------
function genPassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const buf = require('crypto').randomBytes(9);
  return Array.from(buf).map((x) => abc[x % abc.length]).join('');
}

const sa = wrap(async (req, res, parts) => {
  const a = await who(req, res, ['super']); if (!a) return;
  const b = body(req);
  const what = parts[1];

  if (what === 'clients') {
    const uid = parts[2], act = parts[3];
    if (!uid && req.method === 'GET') return send(res, 200, { clients: await profiles.listClients(), templates: TPL.info(), blobReady: blob.ready(), kinds: D.KIND_INFO, modules: D.MODULE_INFO });
    if (!uid && req.method === 'POST') {
      const password = String(b.password || '') || genPassword();
      const tplId = TPL.has(b.tplId) ? b.tplId : TPL.ids()[0];
      const preset = TPL.get(tplId).presets && TPL.get(tplId).presets[b.preset] ? b.preset : '';
      const { user, card } = await profiles.createClient({ name: clean(b.name, 80), username: clean(b.username, 60), password, slug: clean(b.slug, 40), durationDays: b.durationDays, tplId, preset, kind: b.kind, modules: b.modules });
      return send(res, 200, { ok: true, id: user.id, cardId: card.id, slug: card.slug, username: user.username, password });
    }
    const u = await profiles.getUser(uid);
    if (!u) return send(res, 404, { error: 'Cliente no encontrado' });
    const card = await profiles.getCard(u.cardId);
    if (req.method === 'DELETE') { await profiles.deleteClient(uid); return send(res, 200, { ok: true }); }
    if (req.method === 'PUT') {
      if (typeof b.name === 'string') u.name = clean(b.name, 80) || u.name;
      if (b.durationDays !== undefined) u.durationDays = Math.min(3650, Math.max(0, parseInt(b.durationDays, 10) || 0));
      if (typeof b.disabled === 'boolean') u.disabled = b.disabled;
      if (card && (b.kind !== undefined || b.modules)) {
        if (D.KINDS.includes(b.kind)) card.kind = b.kind;
        if (b.modules && typeof b.modules === 'object') card.modules = { catalog: b.modules.catalog === true };
        await profiles.saveCard(card);
      }
      let newPass = null;
      if (b.resetPassword) { newPass = String(b.password || '') || genPassword(); if (newPass.length < 6) throw bad('La contraseña debe tener al menos 6 caracteres'); u.passHash = A.hashPassword(newPass); }
      if (typeof b.slug === 'string' && card && D.slugify(b.slug) !== card.slug) {
        const sl = D.slugify(b.slug);
        const { redis } = require('./db');
        if (!sl || D.RESERVED.includes(sl)) throw bad('Link no permitido');
        const taken = await redis().hget('pf:slugs', sl);
        if (taken && String(taken) !== card.id) throw bad('Ese link ya está en uso');
        // El link anterior se conserva y redirige, para no romper QR impresos ni tarjetas NFC
        card.oldSlugs = [...new Set([...(card.oldSlugs || []), card.slug])].filter((x) => x !== sl);
        await redis().hset('pf:slugs', { [sl]: card.id });
        card.slug = sl; await profiles.saveCard(card);
      }
      await profiles.saveUser(u);
      return send(res, 200, { ok: true, password: newPass });
    }
    if (req.method === 'POST' && act === 'expiry' && card) {
      await profiles.setExpiry(card, { days: b.days, until: typeof b.until === 'string' ? b.until : '', unlimited: b.unlimited === true });
      return send(res, 200, { ok: true, expiresAt: card.expiresAt });
    }
    if (req.method === 'POST' && act === 'purge' && card) { await profiles.purge(card); return send(res, 200, { ok: true }); }
    return send(res, 405, { error: 'Método no permitido' });
  }
  if (what === 'cleanup' && req.method === 'POST') return send(res, 200, { ok: true, purged: await profiles.cleanupExpired() });
  send(res, 404, { error: 'No existe' });
});

// Limpieza diaria automática (Vercel Cron): borra los archivos de los perfiles vencidos
const cron = wrap(async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== 'Bearer ' + secret) return send(res, 401, { error: 'No autorizado' });
  send(res, 200, { ok: true, purged: await profiles.cleanupExpired() });
});

// El navegador necesita el mismo código de la plantilla para la vista previa en vivo
const tpl = wrap(async (req, res, parts) => {
  const id = String(parts[1] || '').replace(/\.js$/, '');
  if (!TPL.has(id) || id !== TPL.get(id).meta.id) return send(res, 404, { error: 'No existe' });
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).send(fs.readFileSync(path.join(__dirname, 'templates', id + '.js'), 'utf8'));
});

const ROUTES = { auth, my, upload, sa, cron, tpl };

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
  const fn = ROUTES[parts[0]];
  if (!fn) return send(res, 404, { error: 'No existe' });
  return fn(req, res, parts);
};
