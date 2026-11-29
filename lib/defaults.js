// Contenido incluido de fábrica (fondos, videos, paletas, marcos, música), tarjeta base y validación de datos.

const AR = 1672 / 941; // proporción alto/ancho de los fondos incluidos

const BUILTIN = {
  background: [
    { id: 'bg-rosas-argollas', name: 'Rosas, argollas y velas', url: '/assets/bg/bg-rosas-argollas.webp', paper: '#fef9f6', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-rosas-dorado', name: 'Rosas y detalles dorados', url: '/assets/bg/bg-rosas-dorado.webp', paper: '#fef8f4', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-velas', name: 'Velas y seda verde', url: '/assets/bg/bg-velas.webp', paper: '#fef5ed', ar: AR, topPct: 36, botPct: 44 },
    { id: 'bg-rosas-simple', name: 'Rosas y vela', url: '/assets/bg/bg-rosas-simple.webp', paper: '#fcf6f2', ar: AR, topPct: 36, botPct: 37 },
  ],
  video: [
    { id: 'vid-sobre-ca', name: 'Sobre con sello C&A (ejemplo)', url: '/assets/videos/sobre-ca.mp4', poster: '/assets/videos/sobre-ca.jpg' },
    { id: 'vid-sobre-rl', name: 'Sobre con sello R&L (ejemplo)', url: '/assets/videos/sobre-rl.mp4', poster: '/assets/videos/sobre-rl.jpg' },
  ],
  palette: [
    { id: 'pal-salvia', name: 'Verde salvia y oro', dark: '#50614a', mid: '#7a8c6e', gold: '#a47c2c', ink: '#4b4a3b' },
    { id: 'pal-rosa', name: 'Rosa antiguo y oro', dark: '#7a4a52', mid: '#b98a90', gold: '#a47c2c', ink: '#4d3f40' },
    { id: 'pal-azul', name: 'Azul empolvado', dark: '#3f5568', mid: '#7b95ab', gold: '#a88a4a', ink: '#3e4650' },
    { id: 'pal-burdeos', name: 'Burdeos y oro', dark: '#6b2c3a', mid: '#9c5565', gold: '#b08a3e', ink: '#4a3a3c' },
    { id: 'pal-lavanda', name: 'Lavanda', dark: '#5b4b7a', mid: '#8e7fb0', gold: '#a68a4c', ink: '#46405a' },
    { id: 'pal-terracota', name: 'Terracota', dark: '#8a4b33', mid: '#c07a5b', gold: '#a47c2c', ink: '#50423a' },
  ],
  frame: [
    { id: 'oval-gold', name: 'Óvalo dorado' },
    { id: 'circle-double', name: 'Círculo doble' },
    { id: 'arch', name: 'Arco' },
    { id: 'classic', name: 'Clásico dorado' },
    { id: 'heart', name: 'Corazón' },
    { id: 'polaroid', name: 'Polaroid' },
    { id: 'rounded', name: 'Redondeado' },
    { id: 'diamond', name: 'Rombo' },
    { id: 'none', name: 'Sin marco' },
  ],
  music: [
    { id: 'mus-boda-1', name: 'Música de boda 1', url: '/assets/music/boda-1.mp3' },
  ],
};
const TYPES = Object.keys(BUILTIN);

// ---------- Limpieza de textos ----------
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const S = (v, max, d) => (typeof v === 'string' ? v.replace(CTRL, '').replace(/\s+/g, ' ').trim().slice(0, max) : (d == null ? '' : d));
const L = (v, max, d) => (typeof v === 'string' ? v.replace(CTRL, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : (d == null ? '' : d));
const HEX = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : d);
const BOOL = (v, d) => (typeof v === 'boolean' ? v : d);
const NUM = (v, min, max, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d; };

// Un link https cualquiera (para el mapa) o uno propio de la tarjeta.
function mapsUrl(v) {
  const s = typeof v === 'string' ? v.replace(CTRL, '').trim().slice(0, 600) : '';
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
}
// Archivo guardado en Vercel Blob dentro de la carpeta de ESA tarjeta.
function ownBlob(v, cid) {
  const s = typeof v === 'string' ? v.trim().slice(0, 600) : '';
  if (!/^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\/[^\s"'<>]+$/i.test(s)) return '';
  try { return new URL(s).pathname.startsWith('/cards/' + cid + '/') ? s : ''; } catch (e) { return ''; }
}
// Archivo del catálogo: incluido en el proyecto o subido por el superadministrador.
function catalogUrl(v) {
  const s = typeof v === 'string' ? v.trim().slice(0, 600) : '';
  if (/^\/assets\/[\w\-./]+$/.test(s)) return s;
  if (/^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\/catalog\/[^\s"'<>]+$/i.test(s)) return s;
  return '';
}

function slugify(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
const RESERVED = ['api', 'c', 'admin', 'login', 'panel', 'superadmin', 'assets', 'gifts-admin', 'landing', 'inicio'];

// ---------- Tarjeta base ----------
function isoIn(days) { return new Date(Date.now() + days * 86400e3).toISOString().slice(0, 10); }

function defaultData(preset) {
  const d = {
    groom: 'Nombre del novio', bride: 'Nombre de la novia',
    kicker: 'Nuestra boda',
    blessing: 'Con la bendición de Dios y de nuestras familias',
    invite: 'Tenemos el honor de invitarte a celebrar con nosotros el día de nuestra unión',
    quote: '',
    thanks: '¡Te esperamos!',
    photo: { url: '', frame: 'oval-gold' },
    date: isoIn(60), time: '16:00', tz: '-05:00',
    ceremony: { title: 'Ceremonia religiosa', place: 'Nombre de la iglesia', address: '', mapsUrl: '' },
    reception: { enabled: false, title: 'Recepción', place: '', address: '', time: '19:00', mapsUrl: '' },
    familiesTitle: 'Con la bendición de Dios y de nuestros padres',
    families: [
      { title: 'Padres del novio', lines: ['Nombre del padre', 'Nombre de la madre'] },
      { title: 'Padres de la novia', lines: ['Nombre del padre', 'Nombre de la madre'] },
      { title: 'Nuestros padrinos', lines: ['Nombre del padrino', 'Nombre de la madrina'] },
    ],
    dress: {
      enabled: true, title: 'Código de vestimenta', style: 'Casual',
      note: 'Ven cómodo(a), fresco(a) y con tu mejor estilo.',
      avoid: 'Por favor evita el blanco y el marfil: son los colores de la novia.',
      colors: [
        { name: 'Verde salvia', hex: '#8c9d7e' }, { name: 'Verde oliva', hex: '#5f7152' }, { name: 'Dorado', hex: '#d8bd7c' },
        { name: 'Arena', hex: '#e6d6bb' }, { name: 'Café claro', hex: '#b7987a' }, { name: 'Rosa antiguo', hex: '#c9a39a' },
      ],
    },
    gallery: { enabled: true, title: 'Nuestra historia', photos: [] },
    rsvp: { enabled: true, cc: '593', phone: '' },
    gifts: { enabled: true, note: 'Elige el regalo que quieras obsequiarnos. Varias personas pueden escoger el mismo.' },
    design: { videoId: '', bgId: 'bg-rosas-argollas', paletteId: 'pal-salvia', musicId: 'mus-boda-1', musicUrl: '', musicName: '', volume: 0.85 },
  };
  if (preset === 'carlos') {
    Object.assign(d, {
      groom: 'Carlos', bride: 'Alva', date: '2026-12-26', time: '16:30',
      ceremony: { title: 'Ceremonia religiosa', place: 'Iglesia San Francisco de Asís', address: '', mapsUrl: '' },
      families: [
        { title: 'Padres del novio', lines: ['Segundo Tamay', 'Blanca Paredes'] },
        { title: 'Padres de la novia', lines: ['Maximo Romero', 'Susana Maza'] },
        { title: 'Nuestros padrinos', lines: ['Jacinto Romero', 'Amelia Puchaicela'] },
      ],
      rsvp: { enabled: true, cc: '593', phone: '986894557' },
    });
    d.design.videoId = 'vid-sobre-ca';
  }
  return d;
}

// Limpia lo que envía el cliente. Lo que falta se queda como estaba (prev) o como en la tarjeta base.
function sanitizeData(inp, cid, prev) {
  const p = prev || defaultData();
  const i = inp && typeof inp === 'object' ? inp : {};
  const sec = (k) => (i[k] && typeof i[k] === 'object' && !Array.isArray(i[k]) ? i[k] : {});
  const o = {};

  o.groom = S(i.groom, 40, p.groom); o.bride = S(i.bride, 40, p.bride);
  o.kicker = S(i.kicker, 40, p.kicker);
  o.blessing = L(i.blessing, 160, p.blessing);
  o.invite = L(i.invite, 260, p.invite);
  o.quote = L(i.quote, 700, p.quote);
  o.thanks = S(i.thanks, 60, p.thanks);

  const ph = sec('photo');
  o.photo = { url: 'url' in ph ? ownBlob(ph.url, cid) : p.photo.url, frame: S(ph.frame, 40, p.photo.frame) || 'oval-gold' };

  const date = typeof i.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && !isNaN(Date.parse(i.date + 'T12:00:00Z')) ? i.date : p.date;
  o.date = date;
  o.time = typeof i.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(i.time) ? i.time : p.time;
  o.tz = typeof i.tz === 'string' && /^[+-](0\d|1[0-2]):[0-5]\d$/.test(i.tz) ? i.tz : p.tz;

  const ce = sec('ceremony');
  o.ceremony = { title: S(ce.title, 60, p.ceremony.title), place: S(ce.place, 120, p.ceremony.place), address: S(ce.address, 200, p.ceremony.address), mapsUrl: 'mapsUrl' in ce ? mapsUrl(ce.mapsUrl) : p.ceremony.mapsUrl };
  const re = sec('reception');
  o.reception = {
    enabled: BOOL(re.enabled, p.reception.enabled), title: S(re.title, 60, p.reception.title), place: S(re.place, 120, p.reception.place),
    address: S(re.address, 200, p.reception.address),
    time: typeof re.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(re.time) ? re.time : p.reception.time,
    mapsUrl: 'mapsUrl' in re ? mapsUrl(re.mapsUrl) : p.reception.mapsUrl,
  };

  o.familiesTitle = L(i.familiesTitle, 160, p.familiesTitle);
  if (Array.isArray(i.families)) {
    o.families = i.families.slice(0, 8).map((g) => ({
      title: S(g && g.title, 60),
      lines: (Array.isArray(g && g.lines) ? g.lines : []).slice(0, 8).map((x) => S(x, 70)).filter(Boolean),
    })).filter((g) => g.title || g.lines.length);
  } else o.families = p.families;

  const dr = sec('dress');
  o.dress = {
    enabled: BOOL(dr.enabled, p.dress.enabled), title: S(dr.title, 60, p.dress.title), style: S(dr.style, 40, p.dress.style),
    note: L(dr.note, 200, p.dress.note), avoid: L(dr.avoid, 200, p.dress.avoid),
    colors: Array.isArray(dr.colors)
      ? dr.colors.slice(0, 10).map((c) => ({ name: S(c && c.name, 30), hex: HEX(c && c.hex, '') })).filter((c) => c.hex)
      : p.dress.colors,
  };

  const ga = sec('gallery');
  o.gallery = {
    enabled: BOOL(ga.enabled, p.gallery.enabled), title: S(ga.title, 60, p.gallery.title),
    photos: Array.isArray(ga.photos)
      ? ga.photos.slice(0, 40).map((x) => ({ url: ownBlob(x && x.url, cid), w: Math.round(NUM(x && x.w, 1, 6000, 0)), h: Math.round(NUM(x && x.h, 1, 6000, 0)) })).filter((x) => x.url)
      : p.gallery.photos,
  };

  const rs = sec('rsvp');
  const cc = typeof rs.cc === 'string' ? rs.cc.replace(/\D/g, '').slice(0, 4) : p.rsvp.cc;
  let ph2 = typeof rs.phone === 'string' ? rs.phone.replace(/\D/g, '') : p.rsvp.phone;
  if (cc && ph2.startsWith(cc) && ph2.length > 10) ph2 = ph2.slice(cc.length);
  ph2 = ph2.replace(/^0+/, '').slice(0, 12);
  o.rsvp = { enabled: BOOL(rs.enabled, p.rsvp.enabled), cc: cc || '593', phone: ph2 };

  const gi = sec('gifts');
  o.gifts = { enabled: BOOL(gi.enabled, p.gifts.enabled), note: L(gi.note, 200, p.gifts.note) };

  const de = sec('design');
  const musicId = typeof de.musicId === 'string' ? S(de.musicId, 40) : p.design.musicId;
  o.design = {
    videoId: 'videoId' in de ? S(de.videoId, 40) : p.design.videoId,
    bgId: S(de.bgId, 40, p.design.bgId) || p.design.bgId,
    paletteId: S(de.paletteId, 40, p.design.paletteId) || p.design.paletteId,
    musicId,
    musicUrl: 'musicUrl' in de ? ownBlob(de.musicUrl, cid) : p.design.musicUrl,
    musicName: S(de.musicName, 80, p.design.musicName),
    volume: NUM(de.volume, 0.1, 1, p.design.volume),
  };
  if (o.design.musicId === 'custom' && !o.design.musicUrl) o.design.musicId = '';
  return o;
}

// Todas las direcciones de archivos propios de una tarjeta (para borrarlos al cambiar o al vencer).
function blobUrls(data) {
  const u = [];
  if (data.photo && data.photo.url) u.push(data.photo.url);
  ((data.gallery && data.gallery.photos) || []).forEach((p) => u.push(p.url));
  if (data.design && data.design.musicUrl) u.push(data.design.musicUrl);
  return u.filter(Boolean);
}

// Une lo incluido de fábrica con lo que subió el superadministrador (sin lo oculto).
function mergeCatalog(custom, hidden) {
  const out = {};
  TYPES.forEach((t) => {
    const own = (custom || []).filter((x) => x.type === t);
    const base = BUILTIN[t].map((x) => ({ ...x, type: t, builtin: true }));
    out[t] = base.concat(own).map((x) => ({ ...x, hidden: !!(hidden && hidden[x.id]) }));
  });
  return out;
}

function eventTs(d) { return Date.parse(`${d.date}T${d.time}:00${d.tz}`); }

module.exports = {
  BUILTIN, TYPES, S, L, HEX, NUM, catalogUrl, mapsUrl, ownBlob, slugify, RESERVED, defaultData, sanitizeData, blobUrls, mergeCatalog, eventTs,
};
