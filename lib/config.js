// Contenido editable de la invitación (se guarda en Upstash Redis, clave "config").
// Los archivos pesados (video, música, fotos) viven en Vercel Blob; aquí solo se guarda su link.
const { redis } = require('./store');

const FRAMES = ['oval', 'arch', 'circle', 'double', 'polaroid', 'sage', 'window', 'heart', 'soft'];

const DEFAULTS = {
  groom: 'Carlos',
  bride: 'Alva',
  eyebrow: 'Con la bendición de Dios y de nuestras familias',
  invite: 'Tenemos el honor de invitarte a celebrar con nosotros el día de nuestra unión',
  message: '',
  thanks: '¡Te esperamos!',
  date: '2026-12-26',
  time: '16:30',
  tz: '-05:00',
  placeLabel: 'Ceremonia religiosa',
  placeName: 'Iglesia San Francisco de Asís',
  mapsUrl: '',
  blessing: 'Con la bendición de nuestros padres y padrinos',
  groomParents: 'Segundo Tamay\nBlanca Paredes',
  brideParents: 'Maximo Romero\nSusana Maza',
  godparents: 'Jacinto Romero\nAmelia Puchaicela',
  dressName: 'Casual',
  dressSub: 'Ven cómodo(a), fresco(a) y con tu mejor estilo.',
  dressColors: [
    { name: 'Verde salvia', hex: '#8c9d7e' },
    { name: 'Verde oliva', hex: '#5f7152' },
    { name: 'Dorado', hex: '#d8bd7c' },
    { name: 'Arena', hex: '#e6d6bb' },
    { name: 'Café claro', hex: '#b7987a' },
    { name: 'Rosa antiguo', hex: '#c9a39a' },
  ],
  dressAvoid: 'Por favor evita el blanco y el marfil: son los colores de la novia.',
  waNumber: '593986894557',
  frame: 'oval',
  couplePhoto: null,
  photoPos: 30,
  videoUrl: null,     // null = video original (assets/intro.mp4)
  videoPoster: null,
  videoOff: false,
  musicUrl: null,     // null = música original (assets/musica.mp3)
  gallery: [],
};

const ctl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;
function str(v, max, def) {
  if (typeof v !== 'string') return def;
  return v.replace(ctl, '').replace(/[ \t]+/g, ' ').trim().slice(0, max);
}
function req(v, max, def) { const s = str(v, max, def); return s || def; }
function lines(v, max, def) {
  if (typeof v !== 'string') return def;
  return v.replace(ctl, '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8).join('\n').slice(0, max);
}
function media(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^https:\/\/[^\s"'<>]{4,600}$/.test(s) ? s : null;
}
function url(v) {
  const s = str(v, 700, '');
  return /^https?:\/\//i.test(s) ? s : '';
}
function validDate(d, t) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}$/.test(t)) return false;
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === day && +t.slice(0, 2) < 24 && +t.slice(3) < 60;
}

function sanitize(b) {
  b = b && typeof b === 'object' ? b : {};
  const g = (k) => (k in b ? b[k] : DEFAULTS[k]);
  const out = {
    groom: req(g('groom'), 40, DEFAULTS.groom),
    bride: req(g('bride'), 40, DEFAULTS.bride),
    eyebrow: str(g('eyebrow'), 120, DEFAULTS.eyebrow),
    invite: str(g('invite'), 220, DEFAULTS.invite),
    message: typeof g('message') === 'string' ? g('message').replace(ctl, '').trim().slice(0, 700) : '',
    thanks: str(g('thanks'), 60, DEFAULTS.thanks),
    date: DEFAULTS.date, time: DEFAULTS.time,
    tz: /^[+-]\d{2}:\d{2}$/.test(g('tz')) ? g('tz') : DEFAULTS.tz,
    placeLabel: str(g('placeLabel'), 60, DEFAULTS.placeLabel),
    placeName: req(g('placeName'), 100, DEFAULTS.placeName),
    mapsUrl: url(g('mapsUrl')),
    blessing: str(g('blessing'), 120, DEFAULTS.blessing),
    groomParents: lines(g('groomParents'), 200, ''),
    brideParents: lines(g('brideParents'), 200, ''),
    godparents: lines(g('godparents'), 300, ''),
    dressName: str(g('dressName'), 40, DEFAULTS.dressName),
    dressSub: str(g('dressSub'), 200, ''),
    dressAvoid: str(g('dressAvoid'), 200, ''),
    waNumber: String(g('waNumber') || '').replace(/\D/g, '').slice(0, 15),
    frame: FRAMES.includes(g('frame')) ? g('frame') : DEFAULTS.frame,
    couplePhoto: media(g('couplePhoto')),
    photoPos: Math.max(0, Math.min(100, parseInt(g('photoPos'), 10) || 0)),
    videoUrl: media(g('videoUrl')),
    videoPoster: media(g('videoPoster')),
    videoOff: g('videoOff') === true,
    musicUrl: media(g('musicUrl')),
    gallery: (Array.isArray(g('gallery')) ? g('gallery') : []).map(media).filter(Boolean).slice(0, 60),
  };
  const d = str(g('date'), 10, ''), t = str(g('time'), 5, '');
  if (validDate(d, t)) { out.date = d; out.time = t; }
  out.dressColors = (Array.isArray(g('dressColors')) ? g('dressColors') : [])
    .map((c) => ({ name: str(c && c.name, 30, ''), hex: /^#[0-9a-fA-F]{6}$/.test(c && c.hex) ? c.hex.toLowerCase() : null }))
    .filter((c) => c.hex).slice(0, 12);
  return out;
}

async function getConfig() {
  try {
    const raw = await redis().get('config');
    const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return sanitize({ ...DEFAULTS, ...(saved || {}) });
  } catch (e) {
    return sanitize(DEFAULTS);
  }
}

async function saveConfig(b) {
  const cfg = sanitize(b);
  await redis().set('config', cfg);
  return cfg;
}

module.exports = { DEFAULTS, FRAMES, sanitize, getConfig, saveConfig };
