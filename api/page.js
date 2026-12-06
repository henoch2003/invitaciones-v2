// Entrega el perfil de cada cliente en /p/<link> (y la portada del sitio en /).
// El HTML sale ya armado desde el servidor (carga rápido al tocar la tarjeta NFC) y trae las etiquetas para que WhatsApp muestre foto y título.
const fs = require('fs');
const path = require('path');
const profiles = require('../lib/profiles');
const TPL = require('../lib/templates');
const A = require('../lib/auth');
const vcard = require('../lib/vcard');
const { esc } = require('../lib/util');
const CAT = require('../lib/catalog');

const T = {};
function file(name) {
  if (!T[name]) T[name] = fs.readFileSync(path.join(__dirname, '..', 'lib', 'templates', 'pages', name + '.html'), 'utf8');
  return T[name];
}
function html(res, status, body, cache) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.status(status).send(body);
}
function message(res, status, title, msg) {
  html(res, status, file('message').replace(/%%TITLE%%/g, esc(title)).replace('%%MSG%%', esc(msg)));
}

const jsonForHtml = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// Página pública de la Carta: /p/<link>/carta. El HTML lleva los datos incrustados; carta.js dibuja todo en el navegador.
async function cartaPage(req, res, card, origin, preview) {
  if (!card.modules || !card.modules.catalog) return message(res, 404, 'No encontramos esta página', 'Este perfil no tiene Carta.');
  const cat = await profiles.getCatalog(card.id);
  if (!cat || (!preview && CAT.countItems(cat) === 0)) return message(res, 404, 'Muy pronto', 'La carta todavía no está lista.');
  const d = card.data;
  const all = [...(d.quick || [])];
  (d.sections || []).forEach((x) => all.push(...(x.items || [])));
  const wa = cat.whatsapp || (all.find((i) => i.type === 'whatsapp' && i.phone) || {}).phone || '';
  const brand = { name: d.name, role: d.role, avatar: d.avatar || '', slug: card.slug, wa };
  const bot = /bot|crawler|spider|facebookexternalhit|^WhatsApp|preview/i.test(req.headers['user-agent'] || '');
  if (!preview && !bot) await profiles.addView(card.id);
  const title = cat.title + ' · ' + d.name;
  const desc = cat.subtitle || cat.welcome || d.bio || '';
  const img = d.avatar || d.cover || '';
  const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${esc(cat.theme === 'dark' ? '#121214' : '#f5f5f3')}">
<title>${esc(title)}</title>${desc ? `<meta name="description" content="${esc(desc)}">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}">${desc ? `<meta property="og:description" content="${esc(desc)}">` : ''}<meta property="og:url" content="${esc(origin + '/p/' + card.slug + '/carta')}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : ''}${preview ? '<meta name="robots" content="noindex,nofollow">' : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Figtree:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/carta.css?v=1"></head><body>
<div id="app"><p style="padding:40px 20px;text-align:center;font:16px system-ui,sans-serif;color:#666">Cargando…</p></div>
<noscript><p style="padding:20px;text-align:center">Activa JavaScript para ver la carta.</p></noscript>
<script id="cdata" type="application/json">${jsonForHtml({ catalog: cat, brand, preview })}</script>
<script src="/assets/carta.js?v=1"></script></body></html>`;
  html(res, 200, doc);
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let slug = (url.searchParams.get('slug') || '').toLowerCase();
  const wantPreview = url.searchParams.get('preview') === '1';
  const view = url.searchParams.get('view') || '';
  if (!slug && process.env.HOME_PROFILE) slug = String(process.env.HOME_PROFILE).toLowerCase();
  if (!slug) return html(res, 200, file('landing'), 'public, max-age=300');
  try {
    const card = await profiles.getCardBySlug(slug);
    if (!card) return message(res, 404, 'No encontramos este perfil', 'Revisa que el link esté completo o pide uno nuevo.');
    // Link anterior (ya impreso en un QR o grabado en NFC): lleva al link actual
    if (card.slug !== slug && url.searchParams.get('slug')) {
      res.setHeader('Location', '/p/' + card.slug + (view === 'carta' ? '/carta' : '') + (url.searchParams.get('vcf') === '1' ? '?vcf=1' : ''));
      res.setHeader('Cache-Control', 'no-store');
      return res.status(302).send('');
    }
    const st = profiles.effectiveStatus(card);
    const s = A.session(req);
    const owner = !!s && (s.role === 'super' || s.uid === card.ownerId);
    const preview = wantPreview && owner;
    if (st !== 'published' && !preview) {
      if (st === 'draft') return message(res, 404, 'Muy pronto', 'Este perfil todavía no está publicado.');
      return message(res, 410, 'Perfil no disponible', 'Este perfil ya terminó su vigencia.');
    }
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const origin = 'https://' + host;
    if (view === 'carta') return cartaPage(req, res, card, origin, preview);
    if (url.searchParams.get('vcf') === '1') {
      res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="' + card.slug + '.vcf"');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(vcard(card.data, origin + '/p/' + card.slug));
    }
    // No contar como visita a los robots que solo arman la vista previa del link
    const bot = /bot|crawler|spider|facebookexternalhit|^WhatsApp|preview/i.test(req.headers['user-agent'] || '');
    if (!preview && !bot) await profiles.addView(card.id);

    const d = Object.assign({}, card.data), tpl = TPL.get(d.tplId);
    // Botón "Carta": solo si el módulo está habilitado y la carta ya tiene productos
    if (card.modules && card.modules.catalog) {
      const cat = await profiles.getCatalog(card.id);
      if (cat && CAT.countItems(cat) > 0) d.carta = { title: cat.title, subtitle: cat.subtitle, icon: CAT.MODE_TEXT[cat.mode].icon, url: '/p/' + card.slug + '/carta' };
    }
    const sh = d.share || {};
    const title = sh.title || [d.name, d.role].filter(Boolean).join(' · ') || 'Perfil profesional';
    const desc = sh.description || d.bio || '';
    const img = sh.imageUrl || d.avatar || d.cover || '';
    const meta = [
      `<title>${esc(title)}</title>`,
      desc ? `<meta name="description" content="${esc(desc)}">` : '',
      `<meta property="og:type" content="profile"><meta property="og:locale" content="es_ES">`,
      `<meta property="og:title" content="${esc(title)}">` + (desc ? `<meta property="og:description" content="${esc(desc)}">` : ''),
      `<meta property="og:url" content="${esc(origin + '/p/' + card.slug)}">`,
      img ? `<meta property="og:image" content="${esc(img)}"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(img)}">` : '<meta name="twitter:card" content="summary">',
      `<meta name="twitter:title" content="${esc(title)}">`,
      preview ? '<meta name="robots" content="noindex,nofollow">' : '',
    ].join('\n');

    // En la vista previa del panel, el contenido se actualiza en vivo con lo que el cliente va escribiendo
    const live = preview
      ? `<script src="/api/tpl/${esc(tpl.meta.id)}.js"></script><script>window.addEventListener('message',function(e){if(e.origin!==location.origin)return;var m=e.data;if(m&&m.type==='data'){document.getElementById('app').innerHTML=window.PROFILE_TPL.render(m.data);}});parent.postMessage({type:'ready'},location.origin);</script>`
      : '';
    // Botones comunes a todas las plantillas: guardar contacto y compartir por QR
    const bar = `<div class="pf-bar">${card.kind === 'commercial' ? '' : `<a href="/p/${esc(card.slug)}?vcf=1">Guardar contacto</a>`}<button type="button" id="pfShare">Mostrar QR</button></div>
<style>.pf-bar{display:flex;gap:10px;max-width:440px;margin:14px auto 0;padding:0 max(16px,env(safe-area-inset-left,0px)) 24px}.pf-bar>*{flex:1;min-height:46px;display:grid;place-items:center;border-radius:14px;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font:600 15px system-ui,sans-serif;text-decoration:none;cursor:pointer}</style>
<script src="/assets/qrcode.js"></script><script src="/assets/qr-ui.js"></script><script>document.getElementById('pfShare').onclick=function(){PFQR.open({url:location.origin+'/p/${esc(card.slug)}'});};</script>`;
    const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="${esc(tpl.meta.themeColor)}">
${meta}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${esc(tpl.meta.fontsHref)}">
<style>${tpl.css}</style></head><body><div id="app">${tpl.render(d)}</div>${bar}${live}</body></html>`;
    html(res, 200, doc);
  } catch (e) {
    console.error(e);
    message(res, 500, 'Algo salió mal', 'No pudimos cargar el perfil. Intenta de nuevo en un momento.');
  }
};
