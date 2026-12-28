// Plantillas de diseño exacto: cada una usa su propio HTML (lib/templates/exact/<id>.html) y su propio formulario.
// El cliente solo cambia datos, video de entrada y fondos (entre los de la misma plantilla).
const fs = require('fs');
const path = require('path');
const { esc } = require('./util');

const F = (k, label, type, def, extra) => ({ k, label, type: type || 'text', def: def == null ? '' : def, ...(extra || {}) });
const G = (title, fields) => ({ title, fields });

const fecha = (extraDef) => G('Fecha y hora', [F('date', 'Fecha', 'date', extraDef.date), F('time', 'Hora', 'time', extraDef.time)]);
const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

function xvGroups(o) {
  return [
    G('Quinceañera y portada', [F('nombre', 'Nombre', 'text', 'Nombre', { max: 18 }), F('apellidos', 'Apellidos', 'text', 'Apellidos', { max: 34 }), F('titulo', 'Título de portada', 'text', 'Mis XV años', { max: 22 })]),
    fecha({ date: o.date, time: '20:00' }),
    G('Lugar', [F('lugar', 'Nombre del local', 'text', 'Nombre del local', { max: 36 }), F('mapa', 'Link de Google Maps', 'url', '')]),
    G('Cuento «Érase una vez»', o.cuento.map((c, i) => F('cuento' + i, 'Línea ' + (i + 1), c[1].includes('\n') ? 'area' : 'text', c[1], { max: 70 }))),
    ...(o.foto ? [G('Foto', [F('foto', 'Foto', 'image', '/assets/exact/xv-luciana/foto.jpg'), F('fotoTexto', 'Texto bajo la foto', 'text', 'Una noche de cuento', { max: 32 })])] : []),
    G('Invitación', [F('bendicion', 'Texto de bendición', 'area', 'Con la bendición de Dios y el amor de mi familia te invito a celebrar mis', { max: 110 }), F('xvGrande', 'Título grande', 'text', 'XV AÑOS', { max: 10 }), F('espero', 'Frase final', 'area', 'Espero compartir contigo este momento inolvidable.', { max: 90 })]),
    G('Agradecimiento', [F('graciasTitulo', 'Título', 'text', 'Gracias', { max: 14 }), F('gracias', 'Párrafos (uno por línea, máx. 4)', 'area', 'Hoy quiero agradecer a la vida por permitirme llegar a este día tan especial y por rodearme de tanto amor.\nA mis papás, gracias por cuidarme, guiarme y darme todo su cariño en cada etapa de mi vida. Todo lo que soy es gracias a ustedes.\nA cada uno de mis invitados, gracias por acompañarme en una de las noches más importantes para mí. Su presencia hace que mis 15 años sean aún más mágicos.\nLos espero con todo mi corazón.', { max: 560, rows: 9 })]),
    ...(o.padres ? [G('Padres', [F('padresTitulo', 'Título', 'text', 'Padres', { max: 14 }), F('padres', 'Nombres (uno por línea)', 'area', 'Nombre del papá\nNombre de la mamá', { max: 120 })])] : []),
    G('Padrinos', [F('padrinosTitulo', 'Título', 'text', 'Padrinos', { max: 14 }), F('padrinos', 'Nombres (uno por línea; vacío = ocultar)', 'area', 'Nombre del padrino\nNombre de la madrina', { max: 140 })]),
    G('Código de vestimenta', [F('vestEstilo', 'Estilo', 'text', 'Formal', { max: 14 }), F('vestNota', 'Mensaje', 'area', 'Ven con tu mejor elegancia para una noche de gala.', { max: 90 }), F('ellas', 'Ellas', 'text', 'Vestido largo o de cóctel', { max: 42 }), F('ellos', 'Ellos', 'text', 'Terno o camisa y pantalón de vestir', { max: 42 })]),
    G('Mesa de regalos', [F('regalos', 'Regalos (uno por línea, máx. 6)', 'area', 'Ropa\nZapatos\nPerfumes\nMaquillaje\nJoyas y accesorios', { max: 160 }), F('notaRegalos', 'Nota', 'text', 'Tu presencia es mi mejor regalo.', { max: 50 }), F('qr', 'Código QR de pago (vacío = no se muestra)', 'image', '', { png: true }), F('qrTexto', 'Texto bajo el QR', 'text', 'Escanea con Yape', { max: 40 })]),
    G('Confirmación por WhatsApp', [F('whatsapp', 'WhatsApp con código de país (ej. 51987654321)', 'phone', ''), ...(o.extra || [])]),
  ];
}

const cuentoBase = (norte) => [['tx', 'Érase una vez'], ['sc', 'una princesa'], ...(norte ? [['tx nt', 'del norte,']] : []), ['tx', 'Destinada a cumplir un sueño'], ['dia', ''], ['tx', 'Los'], ['sc', 'sueños'], ['tx', 'se cumplen\ny hoy uno de los míos se hace'], ['sc big', 'realidad.']].filter((x) => x[0] !== 'dia');
const FRAMES_XV = [{ id: 'once', name: 'Cuento', file: 'bg-cuento' }, { id: 'ben', name: 'Invitación', file: 'bg-bendicion' }, { id: 'mar', name: 'Marco', file: 'bg-marco' }];

const CUENTO_CAM = cuentoBase(false), CUENTO_LUC = cuentoBase(true);

const TEMPLATES = {
  'xv-camila': {
    name: 'XV años · castillo azul real', kind: 'xv', desc: 'Castillo azul y dorado, con pareja en el balcón y reproductor.',
    cuento: CUENTO_CAM, heart: '♥',
    groups: xvGroups({ date: '2027-01-30', cuento: CUENTO_CAM, extra: [F('rsvpTexto', 'Texto del formulario', 'area', 'Sin ti este día no sería igual. Agradeceré tu confirmación, pero entenderé si no puedes asistir.', { max: 130 }), F('despedida', 'Despedida', 'text', '¡Te espero!', { max: 18 })] }),
    sections: [['historia', 'Érase una vez', 'once'], ['bendicion', 'Invitación', 'ben'], ['gracias', 'Gracias', 'mar'], ['padrinos', 'Padrinos', 'mar'], ['lugar', 'Lugar', 'mar'], ['vestimenta', 'Vestimenta', 'mar'], ['regalos', 'Regalos', 'mar'], ['rsvp', 'Confirmación', 'mar']],
  },
  'xv-luciana': {
    name: 'XV años · cuento esmeralda', kind: 'xv', desc: 'Bosque esmeralda con princesa arquera, foto y confirmación.',
    cuento: CUENTO_LUC, heart: '◆',
    groups: xvGroups({ date: '2027-01-30', cuento: CUENTO_LUC, foto: true, padres: true }),
    sections: [['historia', 'Érase una vez', 'once'], ['foto', 'Foto', 'mar'], ['bendicion', 'Invitación', 'ben'], ['gracias', 'Gracias', 'mar'], ['padres', 'Padres', 'mar'], ['padrinos', 'Padrinos', 'mar'], ['lugar', 'Lugar', 'mar'], ['vestimenta', 'Vestimenta', 'mar'], ['regalos', 'Regalos', 'mar'], ['confirmar', 'Confirmación', 'mar']],
  },
  'grad-mikael': {
    name: 'Graduación de inicial · oliva y oro', kind: 'otro', desc: 'Birrete, calendario, confeti y confirmación por WhatsApp.',
    groups: [
      G('Graduado y portada', [F('nombre', 'Nombre', 'text', 'Nombre', { max: 14 }), F('titulo', 'Título', 'text', 'Graduación de Inicial', { max: 28 }), F('colegio', 'Colegio', 'text', 'Nombre del colegio', { max: 32 }), F('promocion', 'Promoción', 'text', 'Promoción 2026', { max: 32 }), F('lema', 'Lema', 'text', '“Dios encamina nuestros pasos”', { max: 40 })]),
      G('Invitación', [F('invitaTitulo', 'Título', 'area', 'Te invitamos a nuestra fiesta de graduación', { max: 55 }), F('invitaTexto', 'Texto', 'area', 'Hemos terminado con éxito un capítulo importante en nuestras vidas, pero al mismo tiempo hemos abierto las puertas a un nuevo comienzo.', { max: 150 }), F('cinta', 'Cinta', 'text', 'Te esperamos', { max: 20 })]),
      fecha({ date: '2027-01-30', time: '17:30' }),
      G('Lugar', [F('lugarTipo', 'Tipo de local', 'area', 'Salón de\nRecepciones', { max: 30 }), F('lugarNombre', 'Nombre del local', 'text', 'Nombre', { max: 18 }), F('direccion1', 'Dirección (línea 1)', 'text', 'Avenida y número', { max: 30 }), F('direccion2', 'Dirección (línea 2)', 'text', 'Distrito', { max: 30 }), F('mapa', 'Link de Google Maps (vacío = se busca por la dirección)', 'url', '')]),
      G('Confirmación y cierre', [F('whatsapp', 'WhatsApp con código de país (vacío = sin confirmación)', 'phone', ''), F('despedida', 'Despedida', 'text', '¡Te esperamos!', { max: 20 }), F('cancion', 'Nombre en el reproductor', 'text', 'Nuestra graduación', { max: 30 })]),
    ],
    sections: [],
  },
  'bs-principito': {
    name: 'Baby Shower · El Principito', kind: 'bautizo', desc: 'Estrellas doradas, video de sobre, escenas animadas, ecografía y Mesa de regalos interactiva.',
    groups: [
      G('Bebé y portada', [
        F('nombre', 'Nombre del bebé', 'text', 'Anthony Leandro', { max: 28 }),
        F('kicker', 'Encabezado superior', 'text', 'Te invitamos al', { max: 28 }),
        F('titulo', 'Título principal', 'text', 'Baby Shower', { max: 26 }),
        F('subtitulo', 'Subtítulo de portada', 'text', 'Un pequeño príncipe viene en camino', { max: 60 }),
      ]),
      fecha({ date: '2027-01-09', time: '16:00' }),
      G('Mi primera foto (ecografía)', [
        F('foto', 'Foto o ecografía', 'image', '/assets/exact/bs-principito/eco.jpg'),
        F('fotoFrase', 'Frase debajo de la foto', 'text', 'Muy pronto en nuestros brazos', { max: 50 }),
        F('fotoBadge', 'Etiqueta destacada', 'text', '¡Gracias por celebrar conmigo!', { max: 42 }),
      ]),
      G('Lugar', [
        F('lugarFrase', 'Frase de invitación', 'text', 'Ven a celebrar la dulce espera bajo las estrellas', { max: 75 }),
        F('direccion1', 'Dirección (línea 1)', 'text', 'Jr. Rebeca Oquendo 485', { max: 50 }),
        F('direccion2', 'Distrito / ciudad', 'text', 'Breña · Lima, Perú', { max: 50 }),
        F('mapa', 'Link de Google Maps (vacío = se busca por la dirección)', 'url', 'https://maps.app.goo.gl/BFCcFjzhvKFaoqY48?g_st=ic'),
      ]),
      G('Mesa de regalos', [
        F('notaRegalos', 'Mensaje en Mesa de regalos', 'text', 'Tu presencia es nuestro mejor regalo', { max: 80 }),
        F('linkRegalos', 'Link de lista externa (opcional, ej. Onelist/Falabella)', 'url', ''),
        F('qr', 'Código QR de pago / lista (vacío = usa QR del panel o se oculta)', 'image', '/assets/exact/bs-principito/qr.png', { png: true }),
        F('qrTexto', 'Texto bajo el código QR', 'text', 'Escanea el código con la cámara de tu celular o Yape / Plin.', { max: 90 }),
      ]),
      G('Frases de las escenas', [
        F('frase1', 'Escena 1 (palomas)', 'area', '“Te haces eternamente responsable de aquello que has domesticado”', { max: 120 }),
        F('frase2', 'Escena 2 (avioneta)', 'area', '“Un viaje mágico está por comenzar junto a ti...”', { max: 120 }),
        F('frase3', 'Escena 3 (amanecer)', 'area', '“El amor es lo único que crece a medida que se reparte”', { max: 120 }),
      ]),
      G('Confirmación por WhatsApp', [
        F('fechaLimite', 'Fecha límite de confirmación', 'text', '6 de enero', { max: 28 }),
        F('whatsapp', 'WhatsApp Mamá con código de país (ej. 51904306157)', 'phone', '51904306157'),
        F('whatsappPapa', 'WhatsApp Papá (opcional, vacío = solo Mamá)', 'phone', '51945058347'),
        F('despedida', 'Mensaje de cierre', 'text', '¡Te esperamos!', { max: 24 }),
      ]),
    ],
    sections: [],
  },
};
const IDS = Object.keys(TEMPLATES);
const fieldsOf = (id) => TEMPLATES[id].groups.reduce((a, g) => a.concat(g.fields), []);
const asset = (id, f) => `/assets/exact/${id}/${f}`;

// Lo que el panel necesita para armar el formulario.
function schemas() {
  const out = {};
  IDS.forEach((id) => {
    const t = TEMPLATES[id];
    out[id] = {
      name: t.name, groups: t.groups, video: asset(id, 'intro.mp4'), poster: asset(id, 'poster.jpg'),
      sections: t.sections.map(([sid, label, base]) => ({ id: sid, label, base })),
      frames: t.sections.length ? FRAMES_XV.map((f) => ({ id: f.id, name: f.name, url: asset(id, f.file + '.webp') })) : [],
      allowed: ALLOWED[id] || {},
    };
  });
  return out;
}

// Fondos alternativos que caben sin deformar el contenido (comprobado en navegador).
const ALLOWED = {
  'xv-camila': { historia: ['ben', 'mar'], bendicion: ['once', 'mar'], gracias: ['once'], padrinos: ['once', 'ben'], lugar: ['once', 'ben'], vestimenta: ['once', 'ben'], regalos: ['once', 'ben'] },
  'xv-luciana': { historia: ['ben', 'mar'], foto: ['ben'], bendicion: ['once', 'mar'], padres: ['once', 'ben'], padrinos: ['ben'], vestimenta: ['once', 'ben'], regalos: ['once', 'ben'], confirmar: ['once', 'ben'] },
};
// Cuánto ocupa cada bloque en tu diseño original (algunos usan un poco más que su caja).
const LIMIT = { 'xv-camila': { rsvp: 1.15, gracias: 1.07 }, 'xv-luciana': { gracias: 1.14, historia: 1.11, lugar: 1.05 } };

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const BLOB = /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\/[^\s"'<>\\()]+$/i;
function own(v, cid, dir) {
  if (typeof v !== 'string' || !BLOB.test(v)) return '';
  try { const p = new URL(v).pathname; return p.startsWith('/cards/' + cid + '/') || (dir && p.startsWith(dir)) ? v : ''; } catch (e) { return ''; }
}
function clean(f, v, cid, id) {
  if (typeof v !== 'string') return f.def;
  v = v.replace(CTRL, '');
  if (f.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v + 'T12:00:00Z')) ? v : f.def;
  if (f.type === 'time') return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : f.def;
  if (f.type === 'phone') return v.replace(/\D/g, '').slice(0, 15);
  if (f.type === 'url') return /^https:\/\/[^\s"'<>]{4,600}$/i.test(v.trim()) ? v.trim() : '';
  if (f.type === 'image') return v === f.def ? v : own(v, cid) || (v === '' ? (f.k === 'qr' ? '' : f.def) : f.def);
  if (f.type === 'area') return v.replace(/[ \t]+/g, ' ').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 8).join('\n').slice(0, f.max || 200);
  return v.replace(/\s+/g, ' ').trim().slice(0, f.max || 80);
}
function sanitize(inp, cid, prev) {
  const i = inp === undefined ? prev : inp;
  if (!i || !TEMPLATES[i.id]) return null;
  const t = TEMPLATES[i.id], v = i.values || {}, old = prev && prev.id === i.id ? prev.values || {} : {};
  const values = {};
  fieldsOf(i.id).forEach((f) => { values[f.k] = clean(f, f.k in v ? v[f.k] : old[f.k], cid, i.id); });
  const bg = {};
  t.sections.forEach(([sid]) => { const x = i.bg && i.bg[sid]; if (x && ((ALLOWED[i.id] || {})[sid] || []).includes(x)) bg[sid] = x; });
  const video = typeof i.video === 'string' ? (own(i.video, cid, '/catalog/video/') || (/^\/assets\/(videos|exact\/[\w-]+)\/[\w-]+\.mp4$/.test(i.video) ? i.video : '')) : '';
  return { id: i.id, values, bg, video };
}
const blobUrls = (x) => (x && TEMPLATES[x.id] ? [x.video, x.values.foto, x.values.qr].filter((u) => u && u.startsWith('https://')) : []);

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function computed(v, tz) {
  const [y, m, d] = v.date.split('-').map(Number), [h, mi] = v.time.split(':').map(Number);
  const wd = DIA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const h12 = (h % 12 || 12) + ':' + String(mi).padStart(2, '0');
  const iso = `${v.date}T${v.time}:00${tz}`;
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ts = Date.parse(iso);
  return {
    iso, y, m0: m - 1, diaNum: d, anio: String(y), mesAnio: cap(MES[m - 1]) + ' ' + y,
    diaFecha: `${wd} ${d} de ${MES[m - 1]}`, diaFechaMin: `${wd.toLowerCase()} ${d} de ${MES[m - 1]}`, fechaLarga: `${wd} ${d} de ${MES[m - 1]} de ${y}`,
    hora: `${h12} ${h < 12 ? 'AM' : 'PM'}`, horaPuntos: `${h12} ${h < 12 ? 'a.m.' : 'p.m.'}`, horaPuntosMay: `${h12} ${h < 12 ? 'A.M.' : 'P.M.'}`,
    gcal: stamp(ts) + '/' + stamp(ts + 5 * 3600e3),
  };
}

const CACHE = {};
const html = (id) => CACHE[id] || (CACHE[id] = fs.readFileSync(path.join(__dirname, 'templates', 'exact', id + '.html'), 'utf8'));

// Ajusta solo el texto del cliente que no entra en su espacio (el diseño no se mueve).
const FIT = `<script>(function(){function fit(){
document.querySelectorAll('[data-fit]').forEach(function(e){e.style.fontSize='';e.style.whiteSpace='nowrap';var r=document.createRange();r.selectNodeContents(e);var z=e.offsetWidth?e.getBoundingClientRect().width/e.offsetWidth:1,w=r.getBoundingClientRect().width/(z||1),max=e.parentNode.clientWidth*.92;if(max&&w>max)e.style.fontSize=(parseFloat(getComputedStyle(e).fontSize)*max/w)+'px';});
document.querySelectorAll('.sl>.cx').forEach(function(c){c.style.scale='';var k=c.children;if(!k.length||!c.clientHeight)return;var h=k[k.length-1].offsetTop+k[k.length-1].offsetHeight-k[0].offsetTop;var lim=(window.LIM||{})[c.parentNode.id]||1.04;if(/alt-/.test(c.parentNode.className))lim=1.02;if(h>c.clientHeight*lim){c.style.transformOrigin=getComputedStyle(c).justifyContent==='flex-start'?'50% 0':'50% 50%';c.style.scale=String(Math.max(.6,c.clientHeight*lim/h));}});}
fit();addEventListener('load',fit);addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit);})();</script>`;
// Vista previa del panel: salta el video de apertura.
const SKIP = `<style>.intro,#intro,#fx{display:none!important}main>section,#rsvp{opacity:1!important;transform:none!important}</style><script>document.body.classList.remove('locked','lock');var m=document.getElementById('player');if(m&&m.classList.contains('mpl'))m.classList.add('show');</script>`;

const bgRule = (id) => FRAMES_XV.map((f) => {
  const src = html(id), ratio = new RegExp(`\\.sl\\.${f.id}\\{aspect-ratio:([\\d/]+)`).exec(src), box = new RegExp(`\\n\\.${f.id} \\.cx\\{([^}]*)\\}`).exec(src);
  const bgVar = { once: '--bgO', ben: '--bgB', mar: '--bgM' }[f.id];
  return ratio && box ? `.sl.sl.alt-${f.id}{aspect-ratio:${ratio[1]};background-image:var(${bgVar})}.sl.sl.alt-${f.id}>.cx.cx{${box[1].split(';').map((x) => x + '!important').join(';')}}` : '';
}).join('');

function render(x, { meta, tz = '-05:00', intro = true, videoPoster = '', bg = null, canvas = null, preview = false, slug = '', gifts = null }) {
  const id = x.id, t = TEMPLATES[id], v = x.values, c = computed(v, tz);
  const ctx = { ...v, ...c };
  const raw = {};
  raw.poster = x.video ? (videoPoster ? `poster="${esc(videoPoster)}"` : '') : `poster="${asset(id, 'poster.jpg')}"`;
  ctx.video = x.video || asset(id, 'intro.mp4');
  ctx.whatsappVer = (v.whatsapp || '').replace(/^51(?=\d{9}$)/, '').replace(/(\d{3})(?=\d)/g, '$1 ');
  const picks = bg || x.bg || {};
  t.sections.forEach(([sid]) => { ctx['bg_' + sid] = picks[sid] ? 'alt-' + picks[sid] : ''; });
  if (id === 'grad-mikael') {
    const tipo = lines(v.lugarTipo);
    raw.lugarArriba = tipo.map(esc).join('<br>');
    raw.bgPagina = '';
    ctx.lugarCompleto = [tipo.join(' '), v.lugarNombre].filter(Boolean).join(' ');
    ctx.direccionCompleta = [v.direccion1, v.direccion2].filter(Boolean).join(' ');
    ctx.venue = ctx.lugarCompleto + ', ' + ctx.direccionCompleta;
    ctx.evento = `la ${v.titulo.toLowerCase()} de ${v.nombre} (${[v.colegio, v.promocion].filter(Boolean).join(', ')})`;
    ctx.tituloCal = `${v.titulo} de ${v.nombre}`;
    ctx.cuando = `el ${c.diaFechaMin} de ${c.anio} a las ${c.horaPuntos}`;
    ctx.mapaFijo = v.mapa;
  } else if (id === 'bs-principito') {
    const [yy, mm, dd] = v.date.split('-').map(Number);
    ctx.diaSemanaMay = DIA[new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()].toUpperCase();
    ctx.mesMay = MES[mm - 1].toUpperCase();
    ctx.direccionCompleta = [v.direccion1, v.direccion2].filter(Boolean).join(', ');
    ctx.mapa = v.mapa || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ctx.direccionCompleta || v.direccion1 || 'Lima'));
    ctx.tituloCalEnc = encodeURIComponent(`${v.titulo} de ${v.nombre}`);
    ctx.dirEnc = encodeURIComponent(ctx.direccionCompleta);
    ctx.whatsappPapaVer = (v.whatsappPapa || '').replace(/^51(?=\d{9}$)/, '').replace(/(\d{3})(?=\d)/g, '$1 ');
    ctx.qrEfectivo = v.qr || (gifts && gifts.qrUrl) || '';
    ctx.slug = slug || '';
  } else {
    ctx.mapa = v.mapa || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v.lugar);
    raw.cuento = t.cuento.map(([cls], i) => {
      const txt = esc(v['cuento' + i]).replace(/\n/g, '<br>');
      return (i && cls === 'tx' && t.cuento[i - 1][1].startsWith('Destinada') ? `<i class="hd" aria-hidden="true">${t.heart}</i>\n` : '') + `<p class="${cls}">${txt}</p>`;
    }).join('\n');
    raw.gracias = lines(v.gracias).slice(0, 4).map((p) => `<p class="tx sm">${esc(p)}</p>`).join(`<i class="hd" aria-hidden="true">${t.heart}</i>\n`);
    const names = (s) => lines(s).map((n) => `<span>${esc(n)}</span>`).join('<i aria-hidden="true">◆</i>');
    raw.padres = names(v.padres); raw.padrinos = names(v.padrinos);
    ctx.regalos = lines(v.regalos).slice(0, 6).map((title) => ({ icon: /ropa|vest/i.test(title) ? 'dress' : /zapat/i.test(title) ? 'shoe' : /perfum/i.test(title) ? 'perfume' : /maquill/i.test(title) ? 'makeup' : /joy|acces/i.test(title) ? 'gem' : 'gift', title }));
    ctx.qrDescarga = v.qr ? v.qr + '?download=1' : '';
  }
  const js = (val) => JSON.stringify(val == null ? '' : val).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  let out = html(id).replace(/<!--IF (\w+)-->([\s\S]*?)<!--END \1-->/g, (m, k, body) => (ctx[k] ? body : ''));
  if (id !== 'grad-mikael' && id !== 'bs-principito') {
    const hide = [['padres', v.padres], ['padrinos', v.padrinos]].filter(([k, val]) => t.sections.some((s) => s[0] === k) && !lines(val).length).map(([k]) => '#' + k);
    const css = (hide.length ? hide.join(',') + '{display:none}' : '') + bgRule(id);
    out = out.replace('</head>', () => `<style>${css}</style></head>`);
  }
  out = out.replace(/\{\{(!|js:)?(\w+)\}\}/g, (m, mode, k) => (mode === '!' ? raw[k] || '' : mode === 'js:' ? js(ctx[k]) : esc(ctx[k] == null ? '' : ctx[k]).replace(/\n/g, '<br>')));
  const canvasBoot = `<link rel="stylesheet" href="/assets/fonts.css"><script>window.__CANVAS_INIT__=${js({ canvas: canvas || { overrides: {}, layers: [] }, preview: !!preview, isExact: true, slug: slug || '', gifts: gifts || null })};</script><script src="/assets/canvas-runtime.js?v=34"></script>`;
  return out.replace('%%META%%', () => meta).replace('%%EXTRA%%', () => `<script>window.LIM=${JSON.stringify(LIMIT[id] || {})};</script>` + FIT + (intro ? '' : SKIP) + canvasBoot);
}

// Datos resumidos que usa el resto del sistema (lista de clientes, vigencia, compartir).
function summary(x) {
  const v = x.values;
  return { groom: v.nombre, bride: v.apellidos || '', date: v.date, time: v.time, kind: TEMPLATES[x.id].kind, place: v.lugar || v.lugarNombre || v.direccion1 || '' };
}

const catalogEntries = IDS.map((id) => ({ id: 'tpl-' + id, exact: id, name: TEMPLATES[id].name, kind: TEMPLATES[id].kind, desc: TEMPLATES[id].desc, thumb: `/assets/tpl/tpl-${id}.jpg`, data: {} }));

module.exports = { TEMPLATES, ALLOWED, schemas, sanitize, render, summary, blobUrls, catalogEntries, fieldsOf };
