// Módulo "Carta" (menú de restaurante, catálogo de tienda…). Se guarda aparte del perfil: pf:catalogs  cid -> catalogo
// Forma:
//  { mode:'food'|'store', title:'Carta', subtitle:'', welcome:'', currency:'S/', whatsapp:'', cart:true,
//    delivery:true, pickup:true, deliveryFee:0, deliveryNote:'', orderIntro:'', theme:'light'|'dark', accent:'#e8452c', layout:'list'|'grid',
//    sections:[{ id, name, items:[{ id, name, desc, price, image, tag, soldOut, variants:[{ name, price }] }] }] }
const crypto = require('crypto');
const D = require('./defaults');

const MODES = ['food', 'store'];
const LIMITS = { sections: 20, items: 200, variants: 8 };
const SUGGEST = {
  food: ['Combos', 'Platos de fondo', 'Entradas', 'Refrescos', 'Postres', 'Adicionales'],
  store: ['Novedades', 'Polos', 'Pantalones', 'Accesorios', 'Ofertas'],
};
const MODE_TEXT = {
  food: { title: 'Carta', subtitle: 'Mira la carta y pide por WhatsApp', icon: 'menu' },
  store: { title: 'Catálogo', subtitle: 'Mira los productos y pide por WhatsApp', icon: 'bag' },
};

const S = D.S, L = D.L;
const rid = () => crypto.randomBytes(4).toString('hex');
const pick = (v, list, d) => (list.includes(v) ? v : d);
const HEX = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : d);
const BOOL = (v, d) => (typeof v === 'boolean' ? v : d);
function money(v) {
  if (v === '' || v == null) return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(999999, Math.round(n * 100) / 100);
}

function cleanVariant(v) {
  v = v && typeof v === 'object' ? v : {};
  return { name: S(v.name, 40), price: money(v.price) == null ? 0 : money(v.price) };
}
function cleanItem(i, cid, seen) {
  i = i && typeof i === 'object' ? i : {};
  let id = S(i.id, 24).replace(/[^\w-]/g, '') || rid();
  while (seen.has(id)) id += 'x';
  seen.add(id);
  const o = {
    id, name: S(i.name, 80), desc: L(i.desc, 300), price: money(i.price),
    image: D.ownBlob(i.image, cid), tag: S(i.tag, 20), soldOut: BOOL(i.soldOut, false),
    variants: (Array.isArray(i.variants) ? i.variants : []).slice(0, LIMITS.variants).map(cleanVariant).filter((v) => v.name),
  };
  if (o.variants.length) o.price = null; // con tamaños/tallas, el precio sale de cada opción
  return o;
}

function defaultCatalog(mode) {
  mode = pick(mode, MODES, 'food');
  const t = MODE_TEXT[mode];
  return {
    mode, title: t.title, subtitle: t.subtitle, welcome: '', currency: 'S/', whatsapp: '', cart: true,
    delivery: true, pickup: true, deliveryFee: 0, deliveryNote: '', orderIntro: '',
    theme: 'light', accent: mode === 'food' ? '#d63a1f' : '#1f2a44', layout: mode === 'food' ? 'list' : 'grid',
    sections: mode === 'food' ? [
      { id: 's' + rid(), name: 'Combos', items: [
        { id: 'p' + rid(), name: 'Combo familiar', desc: 'Describe qué incluye: presas, guarniciones y cremas.', price: 59.9, image: '', tag: 'Más pedido', soldOut: false, variants: [] },
      ] },
      { id: 's' + rid(), name: 'Refrescos', items: [
        { id: 'p' + rid(), name: 'Chicha morada', desc: '', price: null, image: '', tag: '', soldOut: false, variants: [{ name: 'Vaso', price: 4 }, { name: 'Jarra 1 L', price: 12 }] },
      ] },
    ] : [
      { id: 's' + rid(), name: 'Novedades', items: [
        { id: 'p' + rid(), name: 'Polo básico', desc: 'Algodón peinado. Elige tu talla.', price: null, image: '', tag: 'Nuevo', soldOut: false, variants: [{ name: 'S', price: 39 }, { name: 'M', price: 39 }, { name: 'L', price: 39 }] },
      ] },
    ],
  };
}

function sanitizeCatalog(inp, cid, prev) {
  const p = prev || defaultCatalog('food');
  const i = inp && typeof inp === 'object' ? inp : {};
  const has = (k) => k in i;
  const o = {};
  o.mode = pick(i.mode, MODES, p.mode || 'food');
  o.title = S(i.title, 24, p.title) || MODE_TEXT[o.mode].title;
  o.subtitle = S(i.subtitle, 90, p.subtitle || '');
  o.welcome = L(i.welcome, 240, p.welcome || '');
  o.currency = S(i.currency, 4, p.currency || 'S/') || 'S/';
  o.whatsapp = has('whatsapp') ? (typeof i.whatsapp === 'string' ? i.whatsapp.replace(/\D/g, '').slice(0, 15) : '') : (p.whatsapp || '');
  o.cart = BOOL(i.cart, p.cart !== false);
  o.delivery = BOOL(i.delivery, p.delivery !== false);
  o.pickup = BOOL(i.pickup, p.pickup !== false);
  if (!o.delivery && !o.pickup) o.pickup = true;
  o.deliveryFee = has('deliveryFee') ? (money(i.deliveryFee) || 0) : (p.deliveryFee || 0);
  o.deliveryNote = S(i.deliveryNote, 120, p.deliveryNote || '');
  o.orderIntro = S(i.orderIntro, 120, p.orderIntro || '');
  o.theme = pick(i.theme, ['light', 'dark'], p.theme || 'light');
  o.accent = HEX(i.accent, p.accent || '#d63a1f');
  o.layout = pick(i.layout, ['list', 'grid'], p.layout || 'list');
  if (Array.isArray(i.sections)) {
    const seenS = new Set(), seenI = new Set();
    let total = 0;
    o.sections = i.sections.slice(0, LIMITS.sections).map((s) => {
      s = s && typeof s === 'object' ? s : {};
      let id = S(s.id, 24).replace(/[^\w-]/g, '') || 's' + rid();
      while (seenS.has(id)) id += 'x';
      seenS.add(id);
      const items = [];
      for (const it of Array.isArray(s.items) ? s.items : []) {
        if (total >= LIMITS.items) break;
        items.push(cleanItem(it, cid, seenI)); total++;
      }
      return { id, name: S(s.name, 40) || 'Sección', items };
    });
  } else o.sections = p.sections || [];
  return o;
}

function blobUrls(c) {
  const u = [];
  ((c && c.sections) || []).forEach((s) => (s.items || []).forEach((it) => { if (it.image) u.push(it.image); }));
  return u;
}
function stripFiles(c) {
  ((c && c.sections) || []).forEach((s) => (s.items || []).forEach((it) => { it.image = ''; }));
  return c;
}
const countItems = (c) => ((c && c.sections) || []).reduce((n, s) => n + (s.items || []).length, 0);

module.exports = { MODES, LIMITS, SUGGEST, MODE_TEXT, defaultCatalog, sanitizeCatalog, blobUrls, stripFiles, countItems };
