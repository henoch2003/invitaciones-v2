// Entrega la tarjeta de cada pareja en /c/<link> (y la portada del sitio en /).
// Arma las etiquetas para que WhatsApp muestre foto y título al compartir el link.
const fs = require('fs');
const path = require('path');
const cards = require('../lib/cards');
const A = require('../lib/auth');
const { esc } = require('../lib/util');
const EX = require('../lib/exact');

const T = {};
const HTML_CACHE = new Map();
function tpl(name) {
  if (!T[name]) T[name] = fs.readFileSync(path.join(__dirname, '..', 'lib', 'templates', name + '.html'), 'utf8');
  return T[name];
}
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function html(res, status, body, cache) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.status(status).send(body);
}
function message(res, status, title, msg) {
  html(res, status, tpl('message').replace(/%%TITLE%%/g, esc(title)).replace('%%MSG%%', esc(msg)));
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let slug = (url.searchParams.get('slug') || '').toLowerCase();
  const wantPreview = url.searchParams.get('preview') === '1';
  if (!slug && process.env.HOME_CARD) slug = String(process.env.HOME_CARD).toLowerCase();
  if (!slug) return html(res, 200, tpl('landing'), 'public, max-age=300');
  try {
    const card = await cards.getCardBySlug(slug);
    if (!card) return message(res, 404, 'No encontramos esta invitación', 'Revisa que el link esté completo o pide uno nuevo a los novios.');
    const st = cards.effectiveStatus(card);
    const s = A.session(req);
    const owner = !!s && (s.role === 'super' || s.uid === card.ownerId);
    const preview = wantPreview && owner;
    if (st !== 'published' && !preview) {
      if (st === 'draft') return message(res, 404, 'Muy pronto', 'Esta invitación todavía no está publicada.');
      return message(res, 410, 'Gracias por acompañarnos', 'Esta invitación ya terminó su vigencia.');
    }
    const cat = await cards.catalog();
    const theme = cards.resolveTheme(card.data, cat);
    if (!preview) await cards.addView(card.id);

    const d = card.data;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const origin = 'https://' + host;
    const p = d.date.split('-').map(Number);
    const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    const who = d.groom + (d.bride ? (d.kind === 'boda' ? ' y ' : ' ') + d.bride : '');
    const K = {
      boda: ['Boda · ', 'a nuestra boda'], xv: ['XV años · ', 'a mis XV años'], bautizo: ['Bautizo · ', 'al bautizo'],
      cumple: ['Cumpleaños · ', 'a mi cumpleaños'], otro: ['Invitación · ', 'a nuestro evento'],
    }[d.kind] || ['Invitación · ', 'a nuestro evento'];
    const sh = d.share || {};
    const title = sh.title || (K[0] + who);
    const desc = sh.description || `Estás invitado(a) ${K[1]}: ${DIA[wd]} ${p[2]} de ${MES[p[1] - 1]} de ${p[0]}, ${d.time} h${d.ceremony.place ? ', ' + d.ceremony.place : ''}.`;
    const abs = (u) => (/^https?:\/\//i.test(u) ? u : origin + u);
    let img = '';
    if (sh.imageId === 'custom' && sh.imageUrl) img = sh.imageUrl;
    else if (theme.shareImage && theme.shareImage.url) img = abs(theme.shareImage.url);
    if (!img && d.exact) img = origin + '/assets/tpl/tpl-' + d.exact.id + '.jpg';
    if (!img) img = d.photo.url || (origin + '/assets/og-default.jpg');
    const meta = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(desc)}">`,
      `<meta property="og:type" content="website"><meta property="og:locale" content="es_ES">`,
      `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">`,
      `<meta property="og:url" content="${esc(origin + '/c/' + card.slug)}">`,
      `<meta property="og:image" content="${esc(img)}"><meta property="og:image:alt" content="${esc(title)}">`,
      `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">`,
    ].join('\n');
    const data = { card: { id: card.id, slug: card.slug, data: d }, theme, preview };
    if (d.customTpl && d.customTpl.id) {
      const ct = (cat.template || []).find((x) => x.id === d.customTpl.id && (x.customHtml || x.customHtmlUrl));
      if (ct) {
        let rawHtml = ct.customHtml || '';
        if (!rawHtml && ct.customHtmlUrl) {
          if (HTML_CACHE.has(ct.customHtmlUrl)) rawHtml = HTML_CACHE.get(ct.customHtmlUrl);
          else {
            const resp = await fetch(ct.customHtmlUrl);
            if (resp.ok) {
              rawHtml = await resp.text();
              if (HTML_CACHE.size > 30) HTML_CACHE.clear();
              HTML_CACHE.set(ct.customHtmlUrl, rawHtml);
            }
          }
        }
        if (rawHtml) {
        const vals = d.customTpl.values || {};
        let out = rawHtml.replace(/\{\{\s*([a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ-]+)\s*\}\}/g, (m, k) => {
          const v = vals[k];
          return v != null && v !== '' ? esc(v).replace(/\n/g, '<br>') : m;
        });
        const cJson = JSON.stringify({ canvas: d.canvas || { overrides: {}, layers: [] }, preview: !!preview, isCustom: true, slug: card.slug, gifts: d.gifts }).replace(/</g, '\\u003c');
        const boot = `<link rel="stylesheet" href="/assets/fonts.css"><script>window.__CANVAS_INIT__=${cJson};</script><script src="/assets/canvas-runtime.js?v=34"></script>`;
        if (/<\/head>/i.test(out)) out = out.replace(/<\/head>/i, () => meta + '\n</head>');
        else out = meta + '\n' + out;
        if (/<\/body>/i.test(out)) out = out.replace(/<\/body>/i, () => boot + '\n</body>');
        else out += boot;
        return html(res, 200, out);
        }
      }
    }
    if (d.exact) {
      const cv = (cat.video || []).find((x) => x.url === d.exact.video);
      return html(res, 200, EX.render(d.exact, { meta: meta, tz: d.tz, intro: !(preview && url.searchParams.get('intro') !== '1'), videoPoster: cv ? cv.poster : '', canvas: d.canvas, preview: preview, slug: card.slug, gifts: d.gifts }));
    }
    const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    html(res, 200, tpl('card').replace('%%META%%', () => meta).replace('%%DATA%%', () => json));
  } catch (e) {
    console.error(e);
    message(res, 500, 'Algo salió mal', 'No pudimos cargar la invitación. Intenta de nuevo en un momento.');
  }
};
