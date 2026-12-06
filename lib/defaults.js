// Modelo de datos del perfil y validación. Todas las plantillas comparten este mismo contenido,
// así el cliente puede cambiar de plantilla sin perder lo que escribió.
const TPL = require('./templates');

const ICONS = ['linkedin', 'whatsapp', 'instagram', 'facebook', 'tiktok', 'youtube', 'x', 'telegram', 'github', 'web', 'mail', 'phone', 'download', 'location', 'calendar', 'menu', 'bag', 'star', 'text'];

// Tipos de perfil y módulos que el superadministrador puede habilitar por cliente
const KINDS = ['professional', 'corporate', 'commercial'];
const KIND_INFO = {
  professional: { name: 'Profesional', desc: 'Persona: cargo, bio, redes y contacto.', person: true },
  corporate: { name: 'Corporativo', desc: 'Empresa: logo, rubro, servicios y contacto.', person: false },
  commercial: { name: 'Comercial', desc: 'Negocio: logo, delivery, redes, reseñas y Carta.', person: false },
};
const MODULES = ['catalog'];
const MODULE_INFO = { catalog: { name: 'Carta / catálogo', desc: 'Carta con administrador y carrito de pedidos por WhatsApp.' } };
// Paletas de la tarjeta (el cliente elige una y, si quiere, cambia el color de acento)
const THEMES = {
  navy: { name: 'Azul y dorado', ink: '#0A1D31', panel: '#0F2740', accent: '#E0B02A', teal: '#4FB3BF' },
  wine: { name: 'Rojo y amarillo', ink: '#4a0c12', panel: '#68141c', accent: '#FFC21A', teal: '#FFB59E' },
  ocean: { name: 'Océano y coral', ink: '#0b2f3f', panel: '#0f4256', accent: '#FF7A59', teal: '#6FD3E0' },
  forest: { name: 'Bosque y lima', ink: '#0E2A22', panel: '#14382D', accent: '#C9E265', teal: '#7CD1A8' },
  graphite: { name: 'Grafito y arena', ink: '#0d0d0e', panel: '#18181b', accent: '#D9B27C', teal: '#B7B6B2' },
  plum: { name: 'Ciruela y rosa', ink: '#1E1030', panel: '#2B1845', accent: '#FF8FB1', teal: '#B9A6FF' },
};
const STYLES = ['card', 'pill'];
const ITEM_TYPES = ['link', 'whatsapp', 'email', 'phone', 'file'];
const TONES = ['brand', 'plain', 'gold'];
const SECTION_TYPES = ['links', 'highlight', 'text'];
const LIMITS = { quick: 8, sections: 12, items: 12, rows: 8 };
const RESERVED = ['api', 'p', 'c', 'admin', 'login', 'panel', 'superadmin', 'assets', 'landing', 'inicio'];

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const S = (v, max, d) => (typeof v === 'string' ? v.replace(CTRL, '').replace(/\s+/g, ' ').trim().slice(0, max) : (d == null ? '' : d));
const L = (v, max, d) => (typeof v === 'string' ? v.replace(CTRL, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : (d == null ? '' : d));
const HEX = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : d);
const BOOL = (v, d) => (typeof v === 'boolean' ? v : d);
const pick = (v, list, d) => (list.includes(v) ? v : d);

// Link web: solo http(s). Si escriben "instagram.com/usuario" se le agrega https://
function httpUrl(v) {
  let s = typeof v === 'string' ? v.replace(CTRL, '').trim().slice(0, 600) : '';
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) { if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s)) s = 'https://' + s; else return ''; }
  try { return /^https?:$/.test(new URL(s).protocol) && !/[\s"'<>]/.test(s) ? s : ''; } catch (e) { return ''; }
}
// Archivo guardado en Vercel Blob dentro de la carpeta de ESTE perfil
function ownBlob(v, cid) {
  const s = typeof v === 'string' ? v.trim().slice(0, 600) : '';
  if (!/^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\/[^\s"'<>]+$/i.test(s)) return '';
  try { return new URL(s).pathname.startsWith('/p/' + cid + '/') ? s : ''; } catch (e) { return ''; }
}
function slugify(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

const DEFAULT_ICON = { link: 'web', whatsapp: 'whatsapp', email: 'mail', phone: 'phone', file: 'download' };

// Un "botón" (se usa en accesos rápidos, listas de enlaces y en el botón del bloque destacado)
function cleanItem(i, cid) {
  i = i && typeof i === 'object' ? i : {};
  const type = pick(i.type, ITEM_TYPES, 'link');
  const o = { type, icon: pick(i.icon, ICONS, DEFAULT_ICON[type]), title: S(i.title, 60), subtitle: S(i.subtitle, 90), tone: pick(i.tone, TONES, 'brand') };
  if (type === 'link') o.url = httpUrl(i.url);
  else if (type === 'whatsapp') {
    o.phone = typeof i.phone === 'string' ? i.phone.replace(/\D/g, '').slice(0, 15) : '';
    o.msg = L(i.msg, 240);
  } else if (type === 'email') { const e = S(i.email, 120); o.email = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(e) ? e : ''; }
  else if (type === 'phone') o.tel = typeof i.tel === 'string' ? i.tel.replace(/[^\d+]/g, '').slice(0, 20) : '';
  else if (type === 'file') { o.file = ownBlob(i.file, cid); o.fileName = S(i.fileName, 80); }
  if (o.icon === 'text') { o.mono = S(i.mono, 3); o.badge = BOOL(i.badge, false); }
  const c = HEX(i.color, ''); if (c) o.color = c;
  return o;
}
const items = (arr, max, cid) => (Array.isArray(arr) ? arr.slice(0, max).map((x) => cleanItem(x, cid)) : []);

function cleanSection(s, cid, n) {
  s = s && typeof s === 'object' ? s : {};
  const type = pick(s.type, SECTION_TYPES, 'links');
  const o = { id: S(s.id, 24) || 's' + n, type, label: S(s.label, 50) };
  if (type === 'links') o.items = items(s.items, LIMITS.items, cid);
  else if (type === 'highlight') {
    o.title = S(s.title, 140); o.text = L(s.text, 600);
    o.rows = (Array.isArray(s.rows) ? s.rows : []).slice(0, LIMITS.rows).map((r) => ({ big: S(r && r.big, 60), text: S(r && r.text, 120) })).filter((r) => r.big || r.text);
    o.button = s.button ? { ...cleanItem(s.button, cid), tone: 'gold' } : null;
  } else { o.title = S(s.title, 100); o.text = L(s.text, 1500); }
  return o;
}

function brandFooter() {
  const name = process.env.BRAND_NAME || '', url = process.env.BRAND_URL || '';
  return name ? { text: 'Desarrollado por', linkText: name.slice(0, 40), linkUrl: httpUrl(url) } : { text: '', linkText: '', linkUrl: '' };
}


// Contenido inicial según el tipo de perfil
function kindData(kind, tplId) {
  const t = TPL.get(tplId), d = t.defaults();
  const wa = { type: 'whatsapp', icon: 'whatsapp', title: 'WhatsApp', phone: '', msg: 'Hola, vi tu tarjeta digital y me gustaría más información.' };
  if (kind === 'corporate') {
    Object.assign(d, {
      name: 'Nombre de la empresa', role: 'Rubro · Ciudad', bio: 'Cuenta en dos frases qué hace tu empresa y a quién ayuda.', theme: 'navy',
      quick: [wa, { type: 'link', icon: 'linkedin', title: 'LinkedIn', url: '' }, { type: 'link', icon: 'web', title: 'Web', url: '' }, { type: 'email', icon: 'mail', title: 'Correo', email: '' }],
      sections: [
        { id: 's1', type: 'links', label: 'Contacto', items: [
          { type: 'whatsapp', icon: 'whatsapp', title: 'Escríbenos por WhatsApp', subtitle: 'Cotizaciones y consultas', phone: '', msg: 'Hola, quisiera una cotización.', tone: 'brand' },
          { type: 'email', icon: 'mail', title: 'Correo comercial', subtitle: 'ventas@empresa.com', email: '', tone: 'brand' },
          { type: 'link', icon: 'location', title: 'Cómo llegar', subtitle: 'Dirección de la oficina', url: '', tone: 'brand' },
        ] },
        { id: 's2', type: 'text', label: 'Sobre nosotros', title: 'Quiénes somos', text: 'Presenta tu empresa: años de experiencia, clientes, certificaciones.' },
        { id: 's3', type: 'links', label: 'Servicios', items: [
          { type: 'file', icon: 'download', title: 'Descargar brochure', subtitle: 'PDF', file: '', tone: 'plain' },
        ] },
      ],
    });
  } else if (kind === 'commercial') {
    Object.assign(d, {
      name: 'Nombre del negocio', role: 'Especialidad • Delivery', bio: '', theme: 'wine', style: 'pill',
      quick: [wa, { type: 'link', icon: 'tiktok', title: 'TikTok', url: '' }, { type: 'link', icon: 'facebook', title: 'Facebook', url: '' }, { type: 'link', icon: 'instagram', title: 'Instagram', url: '' }],
      sections: [
        { id: 's1', type: 'links', label: '', items: [
          { type: 'whatsapp', icon: 'whatsapp', title: 'Escríbenos al WhatsApp', subtitle: '', phone: '', msg: 'Hola, quisiera hacer un pedido.', tone: 'plain' },
          { type: 'link', icon: 'tiktok', title: 'TikTok', subtitle: '', url: '', tone: 'plain' },
          { type: 'link', icon: 'facebook', title: 'Facebook', subtitle: '', url: '', tone: 'plain' },
          { type: 'link', icon: 'star', title: 'Déjanos una reseña en Google', subtitle: '', url: '', tone: 'plain' },
        ] },
        { id: 's2', type: 'text', label: '', title: '¡Gracias por ser parte de nuestra familia!', text: '' },
      ],
    });
  }
  return d;
}

// Perfil nuevo: contenido de ejemplo de la plantilla (o un preset de la plantilla, ej. "josias")
function defaultData(tplId, preset, kind) {
  const t = TPL.get(tplId);
  const base = preset && t.presets && t.presets[preset] ? t.presets[preset]() : kindData(kind, tplId);
  if (!base.theme) base.theme = 'navy';
  if (!base.style) base.style = 'card';
  if (base.accent == null) base.accent = '';
  if (!base.footer || (!base.footer.text && !base.footer.linkText)) base.footer = brandFooter();
  base.tplId = t.meta.id;
  base.share = { title: '', description: '', imageUrl: '' };
  return sanitizeData(base, '-', base);
}

// Limpia lo que envía el cliente. Lo que falta se queda como estaba (prev).
function sanitizeData(inp, cid, prev) {
  const p = prev || defaultData();
  const i = inp && typeof inp === 'object' ? inp : {};
  const sec = (k) => (i[k] && typeof i[k] === 'object' && !Array.isArray(i[k]) ? i[k] : {});
  const o = {};
  o.tplId = TPL.has(i.tplId) ? i.tplId : (TPL.has(p.tplId) ? p.tplId : TPL.ids()[0]);
  o.name = S(i.name, 80, p.name); o.role = S(i.role, 110, p.role); o.bio = L(i.bio, 320, p.bio);
  ['avatar', 'cover', 'bg'].forEach((k) => { o[k] = k in i ? ownBlob(i[k], cid) : (p[k] || ''); });
  o.coverAlt = S(i.coverAlt, 120, p.coverAlt || '');
  o.theme = pick(i.theme, Object.keys(THEMES), p.theme || 'navy');
  o.accent = 'accent' in i ? HEX(i.accent, '') : (p.accent || '');
  o.style = pick(i.style, STYLES, p.style || 'card');
  o.quick = Array.isArray(i.quick) ? items(i.quick, LIMITS.quick, cid) : (p.quick || []);
  if (Array.isArray(i.sections)) {
    const seen = new Set();
    o.sections = i.sections.slice(0, LIMITS.sections).map((s, n) => {
      const c = cleanSection(s, cid, n + 1);
      while (seen.has(c.id)) c.id += 'x';
      seen.add(c.id); return c;
    });
  } else o.sections = p.sections || [];
  const f = sec('footer'), fp = p.footer || {};
  o.footer = { text: S(f.text, 60, fp.text || ''), linkText: S(f.linkText, 40, fp.linkText || ''), linkUrl: 'linkUrl' in f ? httpUrl(f.linkUrl) : (fp.linkUrl || '') };
  const sh = sec('share'), sp = p.share || {};
  o.share = { title: S(sh.title, 70, sp.title || ''), description: L(sh.description, 220, sp.description || ''), imageUrl: 'imageUrl' in sh ? ownBlob(sh.imageUrl, cid) : (sp.imageUrl || '') };
  return o;
}

// Todos los archivos propios de un perfil (para borrar los que ya no se usan y al vencer)
function blobUrls(d) {
  const u = [d.avatar, d.cover, d.bg, d.share && d.share.imageUrl];
  const it = (x) => { if (x && x.file) u.push(x.file); };
  (d.quick || []).forEach(it);
  (d.sections || []).forEach((s) => { (s.items || []).forEach(it); if (s.button) it(s.button); });
  return u.filter(Boolean);
}
// Quita todos los archivos del contenido (al vencer o eliminar), conservando los textos
function stripFiles(d) {
  d.avatar = d.cover = d.bg = ''; d.share.imageUrl = '';
  const it = (x) => { if (x && x.file) { x.file = ''; x.fileName = ''; } };
  (d.quick || []).forEach(it);
  (d.sections || []).forEach((s) => { (s.items || []).forEach(it); if (s.button) it(s.button); });
  return d;
}

module.exports = { KINDS, KIND_INFO, MODULES, MODULE_INFO, THEMES, STYLES, kindData, ownBlob, ICONS, ITEM_TYPES, TONES, SECTION_TYPES, LIMITS, RESERVED, S, L, slugify, httpUrl, defaultData, sanitizeData, blobUrls, stripFiles };
