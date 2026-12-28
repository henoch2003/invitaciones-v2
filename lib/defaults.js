// Contenido incluido de fábrica (fondos, videos, paletas, marcos, música), tarjeta base y validación de datos.

const AR = 1672 / 941; // proporción alto/ancho de los fondos incluidos
const TEMPLATES = require('./tpl-builtin');
const EX = require('./exact');

const BUILTIN = {
  background: [
    { id: 'bg-rosas-argollas', name: 'Rosas, argollas y velas', url: '/assets/bg/bg-rosas-argollas.webp', paper: '#fef9f6', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-rosas-dorado', name: 'Rosas y detalles dorados', url: '/assets/bg/bg-rosas-dorado.webp', paper: '#fef8f4', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-velas', name: 'Velas y seda verde', url: '/assets/bg/bg-velas.webp', paper: '#fef5ed', ar: AR, topPct: 36, botPct: 44 },
    { id: 'bg-rosas-simple', name: 'Rosas y vela', url: '/assets/bg/bg-rosas-simple.webp', paper: '#fcf6f2', ar: AR, topPct: 36, botPct: 37 },
    { id: 'bg-liso-crema', name: 'Liso crema (sin imagen)', url: '', paper: '#fbf7ee', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-liso-rosado', name: 'Liso rosado (sin imagen)', url: '', paper: '#fff7f3', ar: AR, topPct: 36, botPct: 35 },
    { id: 'bg-xv-esmeralda', name: 'XV · Salón esmeralda', url: '/assets/bg/xv-esmeralda.webp', paper: '#fce6c2', ar: 1961 / 802, topPct: 28, botPct: 24, padTop: 84, padBot: 90 },
    { id: 'bg-xv-real', name: 'XV · Castillo azul y rosas', url: '/assets/bg/xv-real.webp', paper: '#fbeadb', ar: 1668 / 943, topPct: 34, botPct: 30, padTop: 80, padBot: 86 },
    { id: 'bg-bautizo-f1', name: 'Bautizo · Pista azul', url: '/assets/bg/bautizo-f1.webp', paper: '#fefefe', ar: 2025 / 777, topPct: 26, botPct: 22 },
    { id: 'bg-neon-party', name: 'Fiesta · Luces neón', url: '/assets/bg/neon-party.webp', paper: '#02051a', ar: 540 / 960, topPct: 100, botPct: 100, padTop: 100, padBot: 84 },
  ],
  video: [
    { id: 'vid-sobre-ca', name: 'Sobre con sello C&A (ejemplo)', url: '/assets/videos/sobre-ca.mp4', poster: '/assets/videos/sobre-ca.jpg' },
    { id: 'vid-sobre-rl', name: 'Sobre con sello R&L (ejemplo)', url: '/assets/videos/sobre-rl.mp4', poster: '/assets/videos/sobre-rl.jpg' },
    { id: 'vid-xv-esmeralda', name: 'XV · Libro esmeralda', url: '/assets/videos/xv-esmeralda.mp4', poster: '/assets/videos/xv-esmeralda.jpg' },
    { id: 'vid-xv-real', name: 'XV · Libro real dorado', url: '/assets/videos/xv-real.mp4', poster: '/assets/videos/xv-real.jpg' },
    { id: 'vid-bautizo-f1', name: 'Bautizo · Sobre con sello', url: '/assets/videos/bautizo-f1.mp4', poster: '/assets/videos/bautizo-f1.jpg' },
    { id: 'vid-neon-party', name: 'Fiesta · Sobre neón', url: '/assets/videos/neon-party.mp4', poster: '/assets/videos/neon-party.jpg' },
  ],
  palette: [
    { id: 'pal-salvia', name: 'Verde salvia y oro', dark: '#50614a', mid: '#7a8c6e', gold: '#a47c2c', ink: '#4b4a3b' },
    { id: 'pal-rosa', name: 'Rosa antiguo y oro', dark: '#7a4a52', mid: '#b98a90', gold: '#a47c2c', ink: '#4d3f40' },
    { id: 'pal-azul', name: 'Azul empolvado', dark: '#3f5568', mid: '#7b95ab', gold: '#a88a4a', ink: '#3e4650' },
    { id: 'pal-burdeos', name: 'Burdeos y oro', dark: '#6b2c3a', mid: '#9c5565', gold: '#b08a3e', ink: '#4a3a3c' },
    { id: 'pal-lavanda', name: 'Lavanda', dark: '#5b4b7a', mid: '#8e7fb0', gold: '#a68a4c', ink: '#46405a' },
    { id: 'pal-terracota', name: 'Terracota', dark: '#8a4b33', mid: '#c07a5b', gold: '#a47c2c', ink: '#50423a' },
    { id: 'pal-azul-oro', name: 'Azul marino y oro', dark: '#0b2a52', mid: '#1e63bd', gold: '#b08a1f', ink: '#3a4a63' },
    { id: 'pal-esmeralda', name: 'Esmeralda y oro', dark: '#0d3b2c', mid: '#1b6a49', gold: '#9b6b14', ink: '#5a3b10' },
    { id: 'pal-real', name: 'Azul real y oro', dark: '#14306e', mid: '#1f48b4', gold: '#9b6b14', ink: '#5a3b10' },
    { id: 'pal-gran-premio', name: 'Celeste pista', dark: '#17304a', mid: '#2a6fa8', gold: '#b39b6b', ink: '#17304a' },
    { id: 'pal-tropical', name: 'Rosa tropical', dark: '#d6336c', mid: '#f2735a', gold: '#a8742a', ink: '#6b3340' },
    { id: 'pal-neon', name: 'Neón (para estilo oscuro)', dark: '#1f6bff', mid: '#39ff14', gold: '#f4ff1a', ink: '#eaf1ff' },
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
    { id: 'mus-xv-esmeralda', name: 'XV · Cuento (ejemplo)', url: '/assets/music/xv-esmeralda.mp3' },
    { id: 'mus-xv-real', name: 'XV · Vals real (ejemplo)', url: '/assets/music/xv-real.mp3' },
    { id: 'mus-bautizo', name: 'Bautizo · Gran Premio (ejemplo)', url: '/assets/music/bautizo-f1.mp3' },
    { id: 'mus-cumple-tropical', name: 'Cumpleaños · Tropical (ejemplo)', url: '/assets/music/cumple-tropical.mp3' },
    { id: 'mus-neon', name: 'Fiesta · Neón (ejemplo)', url: '/assets/music/neon-party.mp3' },
  ],
  pagebg: [
    { id: 'pg-luc-hero', name: 'XV Esmeralda · Portada', url: '/assets/pages/luc-hero.webp', ar: 2.4444, padTop: 29, padBot: 3.5, padX: 14, tone: 'dark' },
    { id: 'pg-luc-story', name: 'XV Esmeralda · Cuento (castillo)', url: '/assets/pages/luc-story.webp', ar: 2.4444, padTop: 18, padBot: 26, padX: 29, tone: 'dark' },
    { id: 'pg-luc-invite', name: 'XV Esmeralda · Invitación (ventana)', url: '/assets/pages/luc-invite.webp', ar: 2.4444, padTop: 17, padBot: 30, padX: 30, tone: 'dark' },
    { id: 'pg-luc-mid', name: 'XV Esmeralda · Marco dorado', url: '/assets/pages/luc-mid.webp', ar: 2.4444, padTop: 25, padBot: 26, padX: 21, tone: 'dark' },
    { id: 'pg-cam-hero', name: 'XV Real · Portada', url: '/assets/pages/cam-hero.webp', ar: 2.3542, padTop: 30, padBot: 3.5, padX: 14, tone: 'dark' },
    { id: 'pg-cam-story', name: 'XV Real · Cuento', url: '/assets/pages/cam-story.webp', ar: 1.7694, padTop: 20, padBot: 20, padX: 29, tone: 'dark' },
    { id: 'pg-cam-invite', name: 'XV Real · Invitación', url: '/assets/pages/cam-invite.webp', ar: 1.7681, padTop: 24, padBot: 24, padX: 29, tone: 'dark' },
    { id: 'pg-cam-mid', name: 'XV Real · Marco', url: '/assets/pages/cam-mid.webp', ar: 1.7655, padTop: 24, padBot: 24, padX: 22, tone: 'dark' },
    { id: 'pg-bau', name: 'Bautizo · Pista y globos', url: '/assets/pages/bau-page.webp', ar: 2.6056, padTop: 22, padBot: 20, padX: 16, tone: 'dark' },
    { id: 'pg-bau-flip', name: 'Bautizo · Pista y globos (espejo)', url: '/assets/pages/bau-page.webp', ar: 2.6056, padTop: 22, padBot: 20, padX: 16, tone: 'dark', flip: true },
    { id: 'pg-ian-hero', name: 'Fiesta neón · Portada ciudad', url: '/assets/pages/ian-hero.webp', fit: 'cover', ar: 0.5625, padTop: 6, padBot: 6, padX: 8, tone: 'light' },
    { id: 'pg-css-perla', name: 'Perla y oro (liso)', css: 'linear-gradient(160deg,#dfe8f4 0%,#fdfcf8 35%,#f6efdf 100%)', ar: 0, padTop: 6, padBot: 6, padX: 7, tone: 'dark', panel: true },
    { id: 'pg-css-rosa', name: 'Atardecer rosa (liso)', css: 'linear-gradient(180deg,#fde4dd 0%,#fff6f1 45%,#fde9e0 100%)', ar: 0, padTop: 6, padBot: 6, padX: 7, tone: 'dark' },
    { id: 'pg-css-noche', name: 'Noche azul (liso)', css: 'linear-gradient(180deg,#05062a 0%,#0a0f3f 50%,#05062a 100%)', ar: 0, padTop: 6, padBot: 6, padX: 7, tone: 'light', panel: true },
    { id: 'pg-css-crema', name: 'Crema (liso)', css: 'linear-gradient(180deg,#fef8f1,#f7ecdc)', ar: 0, padTop: 6, padBot: 6, padX: 7, tone: 'dark' },
  ],
  swatch: [
    { id: 'sw-blanco', name: 'Blanco', hex: '#ffffff' },
    { id: 'sw-marfil', name: 'Marfil', hex: '#f4ecd8' },
    { id: 'sw-crema', name: 'Crema', hex: '#efe3c8' },
    { id: 'sw-arena', name: 'Arena', hex: '#e6d5b8' },
    { id: 'sw-beige', name: 'Beige', hex: '#d8c3a5' },
    { id: 'sw-cafe-claro', name: 'Café claro', hex: '#b8977a' },
    { id: 'sw-cafe', name: 'Café', hex: '#7a5640' },
    { id: 'sw-chocolate', name: 'Chocolate', hex: '#4a2f24' },
    { id: 'sw-terracota', name: 'Terracota', hex: '#c4704f' },
    { id: 'sw-coral', name: 'Coral', hex: '#f2735f' },
    { id: 'sw-durazno', name: 'Durazno', hex: '#f6b79a' },
    { id: 'sw-rosa-palo', name: 'Rosa palo', hex: '#e8b4b8' },
    { id: 'sw-rosa-empolvado', name: 'Rosa empolvado', hex: '#d9a5a8' },
    { id: 'sw-fucsia', name: 'Fucsia', hex: '#d6336c' },
    { id: 'sw-rojo', name: 'Rojo', hex: '#b3202a' },
    { id: 'sw-vino', name: 'Vino', hex: '#6d1a2c' },
    { id: 'sw-lila', name: 'Lila', hex: '#b9a2d6' },
    { id: 'sw-morado', name: 'Morado', hex: '#6b3fa0' },
    { id: 'sw-celeste', name: 'Celeste', hex: '#8ec5ec' },
    { id: 'sw-azul-real', name: 'Azul real', hex: '#1f4fb2' },
    { id: 'sw-azul-marino', name: 'Azul marino', hex: '#14284b' },
    { id: 'sw-menta', name: 'Menta', hex: '#a8dcc3' },
    { id: 'sw-verde-salvia', name: 'Verde salvia', hex: '#8f9f83' },
    { id: 'sw-verde-oliva', name: 'Verde oliva', hex: '#5f6b4a' },
    { id: 'sw-esmeralda', name: 'Esmeralda', hex: '#0f6b4f' },
    { id: 'sw-amarillo', name: 'Amarillo mantequilla', hex: '#f3e08a' },
    { id: 'sw-dorado', name: 'Dorado', hex: '#d4af37' },
    { id: 'sw-plateado', name: 'Plateado', hex: '#c0c0c0' },
    { id: 'sw-gris', name: 'Gris', hex: '#8a8d91' },
    { id: 'sw-negro', name: 'Negro', hex: '#111111' },
  ],
  ogimage: [
    { id: 'og-boda-rosas', name: 'Boda · Rosas y oro', url: '/assets/og/og-boda-rosas.jpg' },
    { id: 'og-boda-azul', name: 'Boda · Azul y oro', url: '/assets/og/og-boda-azul.jpg' },
    { id: 'og-xv-esmeralda', name: 'XV · Esmeralda', url: '/assets/og/og-xv-esmeralda.jpg' },
    { id: 'og-xv-real', name: 'XV · Azul real', url: '/assets/og/og-xv-real.jpg' },
    { id: 'og-bautizo', name: 'Bautizo · Celeste', url: '/assets/og/og-bautizo.jpg' },
    { id: 'og-cumple-tropical', name: 'Cumpleaños · Tropical', url: '/assets/og/og-cumple-tropical.jpg' },
    { id: 'og-neon', name: 'Fiesta · Neón', url: '/assets/og/og-neon.jpg' },
  ],
  template: TEMPLATES,
};
const TYPES = Object.keys(BUILTIN);

// Tipografías (todas incluidas en /assets/fonts.css). kind: script | serif | display
const FONTS = [
  { id: 'great-vibes', name: 'Great Vibes', css: '"Great Vibes", cursive', kind: 'script' },
  { id: 'allura', name: 'Allura', css: '"Allura", cursive', kind: 'script' },
  { id: 'pinyon', name: 'Pinyon Script', css: '"Pinyon Script", cursive', kind: 'script' },
  { id: 'alex-brush', name: 'Alex Brush', css: '"Alex Brush", cursive', kind: 'script' },
  { id: 'parisienne', name: 'Parisienne', css: '"Parisienne", cursive', kind: 'script' },
  { id: 'dancing', name: 'Dancing Script', css: '"Dancing Script", cursive', kind: 'script' },
  { id: 'marcellus', name: 'Marcellus', css: '"Marcellus", Georgia, serif', kind: 'serif' },
  { id: 'cinzel', name: 'Cinzel', css: '"Cinzel", Georgia, serif', kind: 'serif' },
  { id: 'playfair', name: 'Playfair Display', css: '"Playfair Display", Georgia, serif', kind: 'serif' },
  { id: 'cormorant', name: 'Cormorant Garamond', css: '"Cormorant Garamond", Georgia, serif', kind: 'serif' },
  { id: 'lora', name: 'Lora', css: '"Lora", Georgia, serif', kind: 'serif' },
  { id: 'montserrat', name: 'Montserrat', css: '"Montserrat", Arial, sans-serif', kind: 'sans' },
  { id: 'outfit', name: 'Outfit', css: '"Outfit", Arial, sans-serif', kind: 'sans' },
  { id: 'bungee', name: 'Bungee (divertida)', css: '"Bungee", Impact, sans-serif', kind: 'display' },
];
const CALENDARS = [
  { id: 'clasico', name: 'Clásico (mes completo)' },
  { id: 'elegante', name: 'Elegante (número grande)' },
  { id: 'minimal', name: 'Minimalista (día · mes · año)' },
  { id: 'ticket', name: 'Boleto' },
  { id: 'circulo', name: 'Círculo' },
  { id: 'bloques', name: 'Bloques de color' },
  { id: 'banda', name: 'Semana destacada' },
  { id: 'ninguno', name: 'Sin calendario (solo cuenta regresiva)' },
];
const KINDS = ['boda', 'xv', 'bautizo', 'cumple', 'otro'];
const SKINS = ['suave', 'marco', 'oscuro'];
const pick = (v, list, d) => (list.includes(v) ? v : d);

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
    gifts: { enabled: true, mode: 'libre', note: 'Elige el regalo que quieras obsequiarnos. Varias personas pueden escoger el mismo.', qrUrl: '', qrNote: '', widget: false, widgetStyle: 'fab', widgetLabel: 'Mesa de regalos' },
    design: { videoId: '', bgId: 'bg-rosas-argollas', bgUrl: '', bgOverride: false, paletteId: 'pal-salvia', musicId: 'mus-boda-1', musicUrl: '', musicName: '', volume: 0.85, skin: 'suave', player: 'fab' },
    kind: 'boda',
    fonts: { names: 'great-vibes', head: 'marcellus' },
    ui: { location: 'inline', dress: 'inline', gifts: 'button', rsvp: 'form' },
    calendar: { style: 'clasico', title: 'Guarda esta fecha', countdown: true },
    extras: [],
    layout: 'classic',
    pages: [],
    share: { title: '', description: '', imageId: '', imageUrl: '' },
    tplId: '',
    editMode: 'canvas',
    canvas: { overrides: {}, layers: [] },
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

const PAGE_TYPES = ['hero', 'story', 'photo', 'invite', 'thanks', 'people', 'place', 'dress', 'gifts', 'gallery', 'count', 'music', 'rsvp', 'text', 'closing', 'itinerary'];
const ITI_ICONS = ['anillos', 'brindis', 'banquete', 'torta', 'fiesta', 'iglesia', 'musica', 'foto', 'auto', 'cruz', 'globo', 'regalo', 'corazon', 'vals'];
const PLAYERS = ['fab', 'card', 'mini', 'disco', 'cristal', 'neon'];
const LINE_STYLES = ['tx', 'sc', 'big', 'sm', 'dia'];
function sanitizePages(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 24).map((x, n) => {
    x = x && typeof x === 'object' ? x : {};
    if (!PAGE_TYPES.includes(x.type)) return null;
    const pg = { id: S(x.id, 16) || 'p' + n, type: x.type, bg: S(x.bg, 40), title: S(x.title, 80), sub: S(x.sub, 120), text: L(x.text, 1200), sign: S(x.sign, 60), caption: S(x.caption, 80),
      opts: { count: BOOL(x.opts && x.opts.count, x.type === 'hero'), acts: BOOL(x.opts && x.opts.acts, x.type === 'hero'), photo: BOOL(x.opts && x.opts.photo, x.type === 'hero'), player: BOOL(x.opts && x.opts.player, x.type === 'hero') },
      lock: BOOL(x.lock, false), ref: x.ref === 'reception' ? 'reception' : 'ceremony', group: Math.max(0, Math.min(7, parseInt(x.group, 10) || 0)), flip: BOOL(x.flip, false) };
    pg.lines = (Array.isArray(x.lines) ? x.lines : []).slice(0, 16).map((l) => ({ t: pick(l && l.t, LINE_STYLES, 'tx'), text: S(l && l.text, 160) })).filter((l) => l.t === 'dia' || l.text);
    pg.items = (Array.isArray(x.items) ? x.items : []).slice(0, 10).map((it) => ({ time: S(it && it.time, 14), text: S(it && it.text, 50), icon: pick(it && it.icon, ITI_ICONS, 'corazon') })).filter((it) => it.text);
    return pg;
  }).filter(Boolean);
}

// Plantilla bloqueada: el cliente solo cambia datos, fotos y música; el diseño y la estructura quedan tal cual.
// Puede agregar módulos nuevos (páginas sin candado) y quitarlos.
function lockToTemplate(o, p) {
  o.layout = p.layout; o.fonts = p.fonts; o.calendar = { ...o.calendar, style: p.calendar.style };
  o.photo.frame = p.photo.frame;
  Object.assign(o.design, { videoId: p.design.videoId, bgId: p.design.bgId, paletteId: p.design.paletteId, skin: p.design.skin, player: p.design.player });
  const L0 = (p.pages || []).filter((x) => x.lock), byId = {}; L0.forEach((x) => { byId[x.id] = x; });
  const seen = {}, added = [], anchor = [];
  let last = null;
  (o.pages || []).forEach((x) => {
    const b = byId[x.id];
    if (b && !seen[x.id]) { seen[x.id] = { ...x, type: b.type, bg: b.bg, flip: b.flip, lock: true }; last = x.id; }
    else if (!b) { added.push({ ...x, lock: false, id: x.id && !byId[x.id] ? x.id : 'n' + added.length }); anchor.push(last); }
  });
  const out = [];
  const put = (a) => added.forEach((pg, k) => { if (anchor[k] === a) out.push(pg); });
  put(null);
  L0.forEach((b) => { out.push(seen[b.id] || b); put(b.id); });
  o.pages = out.slice(0, 24);
}


const ALIGN_OPTS = ['left', 'center', 'right'];
const LAYER_TYPES = ['text', 'badge', 'divider'];
function sanitizeColor(v, d) {
  if (typeof v !== 'string') return d || '';
  const s = v.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(s)) return s;
  if (s === 'transparent') return s;
  return d || '';
}
function sanitizeCanvas(inp, prev) {
  const p = (prev && typeof prev === 'object') ? prev : { overrides: {}, layers: [] };
  if (inp === undefined) return { overrides: p.overrides || {}, layers: Array.isArray(p.layers) ? p.layers : [] };
  const c = (inp && typeof inp === 'object') ? inp : {};
  const fid = FONTS.map((f) => f.id);
  const overrides = {};
  const rawOv = c.overrides && typeof c.overrides === 'object' && !Array.isArray(c.overrides) ? c.overrides : {};
  Object.keys(rawOv).slice(0, 80).forEach((rawKey) => {
    const k = String(rawKey).replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 60);
    const v = rawOv[rawKey];
    if (!k || !v || typeof v !== 'object') return;
    const item = {};
    if (v.x != null) item.x = Math.round(NUM(v.x, -400, 400, 0));
    if (v.y != null) item.y = Math.round(NUM(v.y, -2000, 2000, 0));
    if (v.fontSize != null && v.fontSize !== '') item.fontSize = Math.round(NUM(v.fontSize, 8, 120, 18));
    if (v.color) { const col = sanitizeColor(v.color, ''); if (col) item.color = col; }
    if (v.bgColor) { const bg = sanitizeColor(v.bgColor, ''); if (bg) item.bgColor = bg; }
    if (v.fontFamily && fid.includes(v.fontFamily)) item.fontFamily = v.fontFamily;
    if (v.align && ALIGN_OPTS.includes(v.align)) item.align = v.align;
    if (v.rotate != null) item.rotate = Math.round(NUM(v.rotate, -180, 180, 0));
    if (v.scale != null) item.scale = Number(NUM(v.scale, 0.4, 2.5, 1).toFixed(2));
    if (v.fontWeight === 'bold' || v.fontWeight === 'normal' || v.fontWeight === '700' || v.fontWeight === '400') item.fontWeight = v.fontWeight;
    if (v.fontStyle === 'italic' || v.fontStyle === 'normal') item.fontStyle = v.fontStyle;
    if (v.letterSpacing != null) item.letterSpacing = Number(NUM(v.letterSpacing, -2, 20, 0).toFixed(1));
    if (v.opacity != null) item.opacity = Number(NUM(v.opacity, 0.1, 1, 1).toFixed(2));
    if (typeof v.hidden === 'boolean' && v.hidden) item.hidden = true;
    if (typeof v.text === 'string') item.text = L(v.text, 600);
    if (Object.keys(item).length) overrides[k] = item;
  });
  const rawLayers = Array.isArray(c.layers) ? c.layers : [];
  const layers = rawLayers.slice(0, 30).map((ly, idx) => {
    if (!ly || typeof ly !== 'object') return null;
    const type = pick(ly.type, LAYER_TYPES, 'text');
    return {
      id: S(ly.id, 24) || ('ly-' + idx),
      type,
      text: L(ly.text, 400, type === 'divider' ? '✦ ─── ✦' : 'Nuevo texto'),
      x: Number(NUM(ly.x, 0, 100, 50).toFixed(1)),
      y: Math.round(NUM(ly.y, 0, 6000, 120)),
      w: Math.round(NUM(ly.w, 60, 380, 240)),
      fontFamily: pick(ly.fontFamily, fid, 'marcellus'),
      fontSize: Math.round(NUM(ly.fontSize, 10, 96, type === 'badge' ? 14 : 24)),
      color: sanitizeColor(ly.color, '#2f3a2b'),
      bgColor: sanitizeColor(ly.bgColor, type === 'badge' ? '#f5efe0' : 'transparent'),
      align: pick(ly.align, ALIGN_OPTS, 'center'),
      rotate: Math.round(NUM(ly.rotate, -180, 180, 0)),
      fontWeight: (ly.fontWeight === 'bold' || ly.fontWeight === '700') ? '700' : '400',
      fontStyle: ly.fontStyle === 'italic' ? 'italic' : 'normal',
      letterSpacing: Number(NUM(ly.letterSpacing, -2, 16, 0).toFixed(1)),
      radius: Math.round(NUM(ly.radius, 0, 99, type === 'badge' ? 99 : 8)),
      opacity: Number(NUM(ly.opacity, 0.1, 1, 1).toFixed(2)),
      zIndex: Math.round(NUM(ly.zIndex, 1, 50, 15)),
    };
  }).filter(Boolean);
  return { overrides, layers };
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
  const bgUrl = 'bgUrl' in de ? ownBlob(de.bgUrl, cid) : (p.design.bgUrl || '');
  let bgId = S(de.bgId, 40, p.design.bgId) || p.design.bgId;
  if (bgId === 'custom' && !bgUrl) bgId = p.design.bgId || 'bg-rosas-argollas';
  o.design = {
    videoId: 'videoId' in de ? S(de.videoId, 40) : p.design.videoId,
    bgId,
    bgUrl,
    bgOverride: 'bgOverride' in de ? !!de.bgOverride : !!p.design.bgOverride,
    paletteId: S(de.paletteId, 40, p.design.paletteId) || p.design.paletteId,
    musicId,
    musicUrl: 'musicUrl' in de ? ownBlob(de.musicUrl, cid) : p.design.musicUrl,
    musicName: S(de.musicName, 80, p.design.musicName),
    volume: NUM(de.volume, 0.1, 1, p.design.volume),
  };
  if (o.design.musicId === 'custom' && !o.design.musicUrl) o.design.musicId = '';
  // ----- Opciones de plantilla (si faltan, se usan las de la tarjeta base) -----
  const dflt = defaultData();
  const q = (k) => p[k] || dflt[k];
  o.kind = pick(i.kind, KINDS, q('kind'));
  const fo = sec('fonts'), fp = q('fonts'), fid = FONTS.map((f) => f.id);
  o.fonts = { names: pick(fo.names, fid, fp.names), head: pick(fo.head, fid, fp.head) };
  const uo = sec('ui'), up = p.ui || { location: 'inline', dress: p.dress.enabled ? 'inline' : 'off', gifts: p.gifts.enabled ? 'button' : 'off', rsvp: p.rsvp.enabled ? 'button' : 'off' };
  o.ui = {
    location: pick(uo.location, ['inline', 'button', 'off'], up.location), dress: pick(uo.dress, ['inline', 'button', 'off'], up.dress),
    gifts: pick(uo.gifts, ['button', 'off'], up.gifts), rsvp: pick(uo.rsvp === 'button' ? 'form' : uo.rsvp, ['form', 'direct', 'off'], up.rsvp === 'button' ? 'form' : up.rsvp),
  };
  o.dress.enabled = o.ui.dress !== 'off'; o.gifts.enabled = o.ui.gifts !== 'off'; o.rsvp.enabled = o.ui.rsvp !== 'off';
  o.layout = pick(i.layout, ['classic', 'pages'], q('layout'));
  o.design.player = pick(de.player, PLAYERS, p.design.player || 'fab');
  o.pages = 'pages' in i ? sanitizePages(i.pages) : (p.pages || []);
  const co = sec('calendar'), cp = q('calendar');
  o.calendar = { style: pick(co.style, CALENDARS.map((c) => c.id), cp.style), title: S(co.title, 40, cp.title), countdown: BOOL(co.countdown, cp.countdown) };
  o.extras = Array.isArray(i.extras)
    ? i.extras.slice(0, 6).map((x) => ({ title: S(x && x.title, 80), text: L(x && x.text, 900) })).filter((x) => x.title || x.text)
    : (p.extras || []);
  const so = sec('share'), sp = q('share');
  o.share = {
    title: S(so.title, 70, sp.title), description: L(so.description, 220, sp.description),
    imageId: 'imageId' in so ? S(so.imageId, 40) : sp.imageId,
    imageUrl: 'imageUrl' in so ? ownBlob(so.imageUrl, cid) : sp.imageUrl,
  };
  if (o.share.imageId === 'custom' && !o.share.imageUrl) o.share.imageId = '';
  o.gifts.qrUrl = 'qrUrl' in gi ? ownBlob(gi.qrUrl, cid) : (p.gifts.qrUrl || '');
  o.gifts.qrNote = L(gi.qrNote, 160, p.gifts.qrNote || '');
  o.gifts.widget = BOOL(gi.widget, !!(p.gifts && p.gifts.widget));
  o.gifts.widgetStyle = pick(gi.widgetStyle, ['fab', 'section'], (p.gifts && p.gifts.widgetStyle) || 'fab');
  o.gifts.widgetLabel = S(gi.widgetLabel, 40, (p.gifts && p.gifts.widgetLabel) || 'Mesa de regalos');
  o.gifts.mode = pick(gi.mode, ['libre', 'tienda'], (p.gifts && p.gifts.mode) || 'libre');
  o.design.skin = pick(de.skin, SKINS, (p.design && p.design.skin) || 'suave');
  o.tplId = S(i.tplId, 40, p.tplId || '');
  o.locked = !!p.locked;
  if (o.locked) lockToTemplate(o, p);
  // Plantilla de diseño exacto: tiene sus propios campos.
  const ex = EX.sanitize(i.exact, cid, p.exact);
  if (ex) {
    o.exact = ex;
    const r = EX.summary(ex);
    Object.assign(o, { groom: r.groom, bride: r.bride, date: r.date, time: r.time, kind: r.kind });
    o.ceremony = { ...o.ceremony, place: r.place };
  }
  const rawCt = i.customTpl === undefined ? p.customTpl : i.customTpl;
  if (rawCt && typeof rawCt === 'object' && rawCt.id) {
    const cv = {};
    const srcVals = rawCt.values && typeof rawCt.values === 'object' ? rawCt.values : {};
    Object.keys(srcVals).slice(0, 40).forEach((k) => {
      const ck = String(k).replace(/[^a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ-]/g, '').slice(0, 40);
      if (ck) cv[ck] = L(srcVals[k], 800, '');
    });
    o.customTpl = { id: S(rawCt.id, 60), values: cv };
  } else {
    o.customTpl = null;
  }
  o.editMode = pick(i.editMode, ['form', 'canvas'], p.editMode || 'canvas');
  o.canvas = sanitizeCanvas(i.canvas, p.canvas);
  return o;
}

// Todas las direcciones de archivos propios de una tarjeta (para borrarlos al cambiar o al vencer).
function blobUrls(data) {
  const u = [];
  if (data.photo && data.photo.url) u.push(data.photo.url);
  ((data.gallery && data.gallery.photos) || []).forEach((p) => u.push(p.url));
  if (data.design && data.design.musicUrl) u.push(data.design.musicUrl);
  if (data.design && data.design.bgUrl) u.push(data.design.bgUrl);
  if (data.share && data.share.imageUrl) u.push(data.share.imageUrl);
  if (data.gifts && data.gifts.qrUrl) u.push(data.gifts.qrUrl);
  return u.concat(EX.blobUrls(data.exact)).filter(Boolean);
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

// ---------- Plantillas ----------
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function deepMerge(a, b) {
  const o = JSON.parse(JSON.stringify(a));
  Object.keys(b || {}).forEach((k) => { o[k] = isObj(b[k]) && isObj(o[k]) ? deepMerge(o[k], b[k]) : JSON.parse(JSON.stringify(b[k])); });
  return o;
}
// mode 'all': toma el contenido y el diseño de la plantilla (conserva fotos, WhatsApp y archivos del cliente).
// mode 'design': solo cambia el diseño (video, fondo, colores, tipografías, calendario, botones) y deja los textos.
function applyTemplate(cur, tpl, mode, cid) {
  const t = (tpl && tpl.data) || {};
  if (tpl && (tpl.customHtml || tpl.isCustomHtml)) {
    const same = cur.customTpl && cur.customTpl.id === tpl.id;
    return sanitizeData({ ...cur, design: { ...cur.design, bgOverride: false }, tplId: tpl.id, exact: null, customTpl: same ? cur.customTpl : { id: tpl.id, values: {} }, canvas: { overrides: {}, layers: [] } }, cid, { ...cur, locked: false, exact: null, customTpl: null });
  }
  if (tpl && tpl.exact) {
    const same = cur.exact && cur.exact.id === tpl.exact;
    return sanitizeData({ ...cur, design: { ...cur.design, bgOverride: false }, tplId: tpl.id, customTpl: null, exact: same ? cur.exact : { id: tpl.exact, values: {} } }, cid, { ...cur, locked: false, exact: null, customTpl: null });
  }
  cur = { ...cur, exact: null, customTpl: null };
  if (mode === 'design') {
    const m = JSON.parse(JSON.stringify(cur));
    const base = deepMerge(defaultData(), t);
    m.design = { ...m.design, videoId: base.design.videoId, bgId: base.design.bgId, paletteId: base.design.paletteId, skin: base.design.skin };
    if (m.design.musicId !== 'custom') m.design.musicId = base.design.musicId;
    m.fonts = base.fonts; m.calendar = { ...m.calendar, style: base.calendar.style }; m.ui = base.ui; m.photo = { ...m.photo, frame: base.photo.frame };
    m.design.player = base.design.player;
    if (base.layout === 'pages') {
      if (cur.layout !== 'pages') { m.layout = 'pages'; m.pages = base.pages; }
      else m.pages = (cur.pages || []).map((pg) => { const t = base.pages.find((x) => x.type === pg.type); return t && t.bg ? { ...pg, bg: t.bg } : pg; });
    } else m.layout = 'classic';
    m.tplId = tpl.id;
    return sanitizeData(m, cid, { ...cur, locked: false });
  }
  const m = deepMerge(defaultData(), t);
  m.photo = { ...m.photo, url: cur.photo.url }; m.gallery = { ...m.gallery, photos: cur.gallery.photos };
  m.rsvp = { ...m.rsvp, cc: cur.rsvp.cc, phone: cur.rsvp.phone };
  m.gifts = { ...m.gifts, qrUrl: cur.gifts.qrUrl, qrNote: cur.gifts.qrNote };
  m.share = { ...m.share, imageUrl: cur.share.imageUrl };
  m.design = { ...m.design, volume: cur.design.volume };
  if (cur.design.musicId === 'custom' && cur.design.musicUrl && !(t.design && t.design.musicId)) { m.design.musicId = 'custom'; m.design.musicUrl = cur.design.musicUrl; m.design.musicName = cur.design.musicName; }
  if (!t.kind && KINDS.includes(tpl.kind)) m.kind = tpl.kind;
  m.pages = JSON.parse(JSON.stringify((t.pages) || [])).map((pg, n) => ({ ...pg, id: pg.id || 't' + n, lock: true }));
  m.locked = m.layout === 'pages';
  m.tplId = tpl.id;
  const res = sanitizeData(m, cid, { ...cur, locked: false });
  res.locked = m.locked;
  return res;
}
// Una tarjeta de cliente convertida en plantilla: sin sus fotos ni archivos personales.
function templateSnapshot(data) {
  const d = JSON.parse(JSON.stringify(data));
  d.photo.url = ''; d.gallery.photos = []; d.rsvp.phone = ''; d.gifts.qrUrl = ''; d.share.imageUrl = ''; d.share.imageId = d.share.imageId === 'custom' ? '' : d.share.imageId;
  if (d.design.musicId === 'custom') { d.design.musicId = ''; d.design.musicUrl = ''; d.design.musicName = ''; }
  if (d.design.bgUrl) { d.design.bgUrl = ''; if (d.design.bgId === 'custom') { d.design.bgId = 'bg-rosas-argollas'; d.design.bgOverride = false; } }
  d.tplId = '';
  if (d.exact) d.exact = { id: d.exact.id, values: {}, bg: {}, video: '' }; // nunca copiar datos personales
  return d;
}

function eventTs(d) { return Date.parse(`${d.date}T${d.time}:00${d.tz}`); }

module.exports = {
  FONTS, CALENDARS, PAGE_TYPES, ITI_ICONS, PLAYERS, KINDS, SKINS, BUILTIN, TYPES, S, L, HEX, NUM, catalogUrl, mapsUrl, ownBlob, slugify, RESERVED, defaultData, sanitizeData, blobUrls, mergeCatalog, eventTs, applyTemplate, templateSnapshot, deepMerge,
};
