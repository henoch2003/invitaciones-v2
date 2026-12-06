// Plantilla 1 · Tarjeta digital NFC (una columna, portada, foto circular, botones anchos).
// El DISEÑO (css + estructura del html) es el de la plantilla original y no cambia; solo cambia el contenido.
// Este archivo funciona en el servidor (página pública) y en el navegador (vista previa en vivo del panel).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PROFILE_TPL = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var meta = {
    id: 'nfc-minero',
    name: 'Tarjeta NFC · azul y dorado',
    desc: 'Portada, foto circular, accesos rápidos, botones anchos y bloque destacado con descarga.',
    sections: ['links', 'highlight', 'text'],
    fontsHref: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=Instrument+Sans:wght@400;500;600&display=swap',
    themeColor: '#0A1D31',
    kinds: ['professional', 'corporate', 'commercial'],
  };

  var css = [
    ':root{--ink:#0A1D31;--panel:rgba(12,32,52,.72);--panel-solid:#0F2740;--line:rgba(234,240,245,.14);--text:#EAF0F5;--muted:#A9BACB;--gold:#E0B02A;--gold-ink:#1A1405;--ink-rgb:10,29,49;--panel-rgb:15,39,64;--teal:#4FB3BF;--font-display:"Bricolage Grotesque","Segoe UI",system-ui,sans-serif;--font-body:"Instrument Sans","Segoe UI",system-ui,sans-serif;color-scheme:dark}',
    '*{box-sizing:border-box}html,body{min-height:100%}',
    'body{margin:0;background:var(--ink);color:var(--text);font-family:var(--font-body);font-size:16px;line-height:1.5;padding-block:20px 36px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}',
    '.bg{position:fixed;inset:0;z-index:-1;overflow:hidden;background:var(--ink)}',
    '.bg::before{content:"";position:absolute;inset:-40px;background:var(--bg-img,none) center 55%/cover no-repeat;filter:blur(14px) saturate(1.1)}',
    '.bg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(var(--ink-rgb),.55),rgba(var(--ink-rgb),.82) 60%,rgba(var(--ink-rgb),.94))}',
    '.card{width:100%;max-width:440px;margin:0 auto;display:flex;flex-direction:column;gap:14px}',
    '.hero{position:relative;border-radius:22px;overflow:hidden;background:var(--panel-solid);border:1px solid var(--line)}',
    '.cover{height:150px;background:linear-gradient(135deg,rgba(var(--panel-rgb),.7),var(--ink)) center 40%/cover no-repeat}',
    '.cover::after{content:"";display:block;height:100%;background:linear-gradient(180deg,rgba(var(--ink-rgb),0) 40%,rgb(var(--panel-rgb)))}',
    '.id{padding:0 20px 22px;margin-top:-58px;position:relative;text-align:center}',
    '.avatar{width:116px;height:116px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 12px;border:3px solid var(--gold);background:var(--panel-solid);box-shadow:0 8px 28px rgba(0,0,0,.45)}',
    '.avatar.ph{display:grid;place-items:center;font-family:var(--font-display);font-weight:700;font-size:2.4rem;color:var(--gold);letter-spacing:-.02em}',
    'h1{margin:0;font-family:var(--font-display);font-weight:700;font-size:1.65rem;line-height:1.15;letter-spacing:-.01em;text-wrap:balance}',
    '.role{margin:6px 0 0;color:var(--gold);font-weight:600;font-size:.95rem;text-wrap:balance}',
    '.bio{margin:12px auto 0;color:var(--muted);font-size:.95rem;max-width:34ch;text-wrap:pretty}',
    'a:focus-visible,button:focus-visible{outline:2px solid var(--teal);outline-offset:3px}',
    '.panel{background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:18px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;flex-direction:column;gap:10px}',
    '.label{margin:0 0 2px;font-size:.72rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--teal)}',
    '.btn{display:flex;align-items:center;gap:14px;min-width:0;padding:12px 14px;border-radius:14px;text-decoration:none;color:var(--ink);background:#F3F7FA;font-weight:600;font-size:.97rem;border:0;width:100%;text-align:left;cursor:pointer;font-family:inherit;transition:transform .12s,background .15s}',
    '.btn:hover{background:#fff;transform:translateY(-1px)}',
    '.btn .ico{width:36px;height:36px;border-radius:10px;background:var(--ink);color:var(--gold);display:grid;place-items:center;flex:none}',
    '.btn .ico svg{width:20px;height:20px;display:block}',
    '.btn .txt{min-width:0;display:flex;flex-direction:column;line-height:1.25}',
    '.btn .txt small{font-weight:500;font-size:.78rem;color:#4B5E71;overflow-wrap:anywhere}',
    '.btn .go{margin-left:auto;flex:none;width:18px;height:18px;color:#4B5E71}',
    '.btn.ig .ico{background:linear-gradient(45deg,#F9A13B 0%,#E1306C 50%,#833AB4 100%);color:#fff}',
    '.btn.ml .ico{background:#C2410C;color:#fff}.btn.wa .ico{background:#1F9D57;color:#fff}.btn.li .ico{background:#0A66C2;color:#fff}',
    '.event h2{margin:0;font-family:var(--font-display);font-size:1.35rem;line-height:1.2;text-wrap:balance}',
    '.event p{margin:0;color:var(--muted);font-size:.94rem;text-wrap:pretty}.event p.pre{white-space:pre-line}',
    '.dates{display:grid;gap:8px;margin:4px 0 2px}',
    '.dates div{display:grid;grid-template-columns:1fr;gap:2px;padding:10px 12px;border-radius:12px;background:rgba(var(--ink-rgb),.6);border:1px solid var(--line)}',
    '.dates b{font-family:var(--font-display);font-size:1.2rem;color:var(--gold);font-variant-numeric:tabular-nums;line-height:1.1}',
    '.dates span{font-size:.88rem;color:var(--text);min-width:0}',
    '.btn.gold{background:var(--gold);color:var(--gold-ink);justify-content:center}.btn.gold:hover{background:#F0C13C}',
    '.btn.gold .ico{background:var(--gold-ink);color:var(--gold)}',
    '.foot{text-align:center;font-size:.78rem;color:var(--muted);padding-top:4px;margin:0}',
    '.foot a{color:var(--gold);font-weight:600;text-decoration:none}.foot a:hover{text-decoration:underline}',
    '.quick{display:flex;flex-wrap:wrap;justify-content:center;margin-top:18px;gap:10px 4px;align-items:flex-start}',
    '.quick a.q{width:auto;height:auto;flex:0 1 72px;min-width:0;border:0;background:none;border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:2px 0 4px;color:var(--text);text-decoration:none}',
    '.q .dot{position:relative;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--ink);border:2px solid var(--c);color:var(--c);transition:background .15s,color .15s}',
    '.q:hover .dot{background:var(--c);color:var(--ink)}',
    '.q .dot svg{width:24px;height:24px}',
    '.mono{font-family:var(--font-display);font-weight:700;font-size:1.1rem;letter-spacing:-.02em;font-style:normal}',
    '.q .badge{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:6px;background:#0A66C2;color:#fff;display:grid;place-items:center;border:2px solid rgb(var(--panel-rgb))}',
    '.q .badge svg{width:11px;height:11px}',
    '.q .cap{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.68rem;font-weight:600;line-height:1.2;text-align:center;color:var(--text)}',
    '.btn.carta{background:var(--gold);color:var(--gold-ink);min-height:62px;box-shadow:0 8px 22px rgba(0,0,0,.3)}.btn.carta:hover{background:var(--gold);filter:brightness(1.08)}.btn.carta .ico{background:var(--gold-ink);color:var(--gold);width:42px;height:42px;border-radius:12px}.btn.carta .txt{font-size:1.05rem}.btn.carta .txt small{color:var(--gold-ink);opacity:.78}.btn.carta .go{color:var(--gold-ink)}',
    '.panel.cartap{padding:10px;background:transparent;border:0;backdrop-filter:none;-webkit-backdrop-filter:none}',
    '.card.pill .btn{border-radius:999px;padding:10px 14px}.card.pill .btn .ico{border-radius:50%}.card.pill .btn .txt{flex:1;align-items:center;text-align:center}.card.pill .btn .go{display:none}.card.pill .btn.gold{justify-content:center}.card.pill .panel{border-radius:26px}.card.pill .hero{border-radius:26px}',
    '.card.pill .btn:not(.gold):not(.carta){color:var(--ink)}.card.pill .btn .txt small{text-align:center}',
    '.thanks{margin:6px 0;text-align:center;color:var(--gold);font-family:var(--font-display);font-weight:700;font-size:1.2rem;line-height:1.3;text-wrap:balance}',
    '@media (max-width:360px){h1{font-size:1.4rem}.id{padding:0 14px 20px}.panel{padding:14px}.btn{padding:10px 12px;gap:10px}}',
    '@media (prefers-reduced-motion:reduce){.btn{transition:none}.btn:hover{transform:none}}',
  ].join('\n');

  // ---------- Iconos ----------
  var LI = 'M4.5 3A2 2 0 1 0 4.5 7 2 2 0 0 0 4.5 3zM3 9h3v12H3zM9 9h2.9v1.7h.1c.4-.8 1.4-1.9 3.3-1.9 3.5 0 4.2 2.3 4.2 5.3V21h-3v-6.2c0-1.5 0-3.3-2-3.3s-2.3 1.6-2.3 3.2V21H9z';
  var ICON = {
    linkedin: { f: 1, d: '<path d="' + LI + '"/>' },
    whatsapp: { d: '<path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.3l-4.5 1.2z"/><path d="M9 8.5c.2 2.6 3.4 5.8 6 6l1.3-1.3-2-1-1 .7c-.8-.4-1.8-1.4-2.2-2.2l.7-1-1-2L9 8.5z" fill="currentColor" stroke="none"/>' },
    instagram: { d: '<rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/>' },
    mail: { d: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7.5l8 6 8-6"/>' },
    facebook: { d: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v6h4v-6h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>' },
    tiktok: { d: '<path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.4 2.3 2 3.8 4.5 4"/>' },
    youtube: { d: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5l5 2.5-5 2.5z" fill="currentColor"/>' },
    x: { d: '<path d="M5 5l14 14M19 5L5 19"/>' },
    telegram: { d: '<path d="M21 4L3 11l6 2.2L11 20l3-4.5 4.5 3.3L21 4z"/>' },
    github: { d: '<path d="M9 19c-4 1.2-4-2-6-2.5m12 4.5v-3a2.6 2.6 0 0 0-.7-2c2.8-.3 5.7-1.4 5.7-6.2a4.8 4.8 0 0 0-1.3-3.3 4.5 4.5 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.8 3 5.8 3.3 5.8 3.3a4.5 4.5 0 0 0-.1 3.3 4.8 4.8 0 0 0-1.3 3.3c0 4.8 2.9 5.9 5.7 6.2a2.6 2.6 0 0 0-.7 2v3"/>' },
    web: { d: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>' },
    phone: { d: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>' },
    download: { d: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>' },
    location: { d: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    calendar: { d: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>' },
    menu: { d: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2.2 1.2-3.5 3.8-3.5 7 0 2 .9 3.2 3.5 3.5"/>' },
    bag: { d: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
    star: { d: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5z"/>' },
  };
  var COLOR = { linkedin: '#0A66C2', whatsapp: '#35C277', instagram: '#E1306C', mail: '#E08A4F', facebook: '#4F8EF7', tiktok: '#E8E8E8', youtube: '#FF5A5A', x: '#EAF0F5', telegram: '#3BA9E0', github: '#EAF0F5', web: '#4FB3BF', phone: '#4FB3BF', download: '#E0B02A', location: '#4FB3BF', calendar: '#E0B02A', menu: '#E0B02A', bag: '#E0B02A', star: '#E0B02A' };
  var BRAND = { instagram: 'ig', mail: 'ml', whatsapp: 'wa', linkedin: 'li' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(name, cls) {
    var i = ICON[name] || ICON.web;
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" ' + (i.f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"') + '>' + i.d + '</svg>';
  }
  function cssUrl(u) { return u ? "url('" + String(u).replace(/['"()\\\s]/g, encodeURIComponent) + "')" : ''; }

  // Dirección final de un botón según su tipo
  function href(it) {
    var t = it.type || 'link';
    if (t === 'whatsapp') return it.phone ? 'https://wa.me/' + String(it.phone).replace(/\D/g, '') + (it.msg ? '?text=' + encodeURIComponent(it.msg) : '') : '';
    if (t === 'email') return it.email ? 'mailto:' + it.email : '';
    if (t === 'phone') return it.tel ? 'tel:' + it.tel : '';
    if (t === 'file') return it.file || '';
    return it.url || '';
  }
  function ext(h) { return /^https?:/i.test(h) ? ' target="_blank" rel="noopener"' : ''; }

  var THEMES = {
    navy: ['#0A1D31', '#0F2740', '#E0B02A', '#4FB3BF'], wine: ['#4a0c12', '#68141c', '#FFC21A', '#FFB59E'], ocean: ['#0b2f3f', '#0f4256', '#FF7A59', '#6FD3E0'],
    forest: ['#0E2A22', '#14382D', '#C9E265', '#7CD1A8'], graphite: ['#0d0d0e', '#18181b', '#D9B27C', '#B7B6B2'], plum: ['#1E1030', '#2B1845', '#FF8FB1', '#B9A6FF'],
  };
  function rgb(h) { h = String(h).replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) || 0; }).join(','); }
  function onColor(h) { var c = rgb(h).split(','); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 150 ? '#1A1405' : '#ffffff'; }
  function themeCss(d) {
    var t = THEMES[d.theme] || THEMES.navy, acc = /^#[0-9a-f]{6}$/i.test(d.accent || '') ? d.accent : t[2];
    return '<style>:root{--ink:' + t[0] + ';--ink-rgb:' + rgb(t[0]) + ';--panel-solid:' + t[1] + ';--panel-rgb:' + rgb(t[1]) + ';--panel:rgba(' + rgb(t[1]) + ',.72);--gold:' + acc + ';--gold-ink:' + onColor(acc) + ';--teal:' + t[3] + '}</style>';
  }

  function cartaBlock(c) {
    var h = c.url; if (!h) return '';
    return '<section class="panel cartap"><a class="btn carta" href="' + esc(h) + '"><span class="ico">' + svg(c.icon || 'menu') + '</span><span class="txt">' + esc(c.title || 'Carta') +
      (c.subtitle ? '<small>' + esc(c.subtitle) + '</small>' : '') + '</span><svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></a></section>';
  }
  function cartaQuick(c) {
    if (!c || !c.url) return '';
    return '<a class="q" href="' + esc(c.url) + '" style="--c:var(--gold)" aria-label="' + esc(c.title || 'Carta') + '"><span class="dot">' + svg(c.icon || 'menu') + '</span><span class="cap">' + esc(c.title || 'Carta') + '</span></a>';
  }

  function quick(it) {
    var h = href(it); if (!h) return '';
    var color = it.color || COLOR[it.icon] || '#E0B02A';
    var inner = it.icon === 'text'
      ? '<b class="mono">' + esc(it.mono || (it.title || '?').slice(0, 1).toUpperCase()) + '</b>' + (it.badge ? '<i class="badge">' + svg('linkedin') + '</i>' : '')
      : svg(it.icon);
    return '<a class="q" href="' + esc(h) + '"' + ext(h) + ' style="--c:' + esc(color) + '" aria-label="' + esc(it.title || it.icon) + '"><span class="dot">' + inner + '</span><span class="cap">' + esc(it.title) + '</span></a>';
  }

  function button(it) {
    var h = href(it); if (!h) return '';
    var tone = it.tone || 'brand';
    var cls = tone === 'gold' ? ' gold' : (tone === 'brand' && BRAND[it.icon] ? ' ' + BRAND[it.icon] : '');
    var icon = it.icon === 'text' ? 'web' : it.icon;
    return '<a class="btn' + cls + '" href="' + esc(h) + '"' + ext(h) + '><span class="ico">' + svg(icon) + '</span><span class="txt">' + esc(it.title) +
      (it.subtitle ? '<small>' + esc(it.subtitle) + '</small>' : '') + '</span>' +
      (tone === 'gold' ? '' : '<svg class="go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>') + '</a>';
  }

  function section(s) {
    var lab = s.label ? '<p class="label">' + esc(s.label) + '</p>' : '';
    if (s.type === 'links') {
      var b = (s.items || []).map(button).join('');
      return b || lab ? '<section class="panel">' + lab + b + '</section>' : '';
    }
    if (s.type === 'highlight') {
      var rows = (s.rows || []).filter(function (r) { return r.big || r.text; }).map(function (r) { return '<div><b>' + esc(r.big) + '</b><span>' + esc(r.text) + '</span></div>'; }).join('');
      return '<section class="panel event">' + lab + (s.title ? '<h2>' + esc(s.title) + '</h2>' : '') + (s.text ? '<p class="pre">' + esc(s.text) + '</p>' : '') +
        (rows ? '<div class="dates">' + rows + '</div>' : '') + (s.button ? button(Object.assign({}, s.button, { tone: 'gold' })) : '') + '</section>';
    }
    if (s.type === 'text') {
      if (!s.label && !s.text && s.title) return '<p class="thanks">' + esc(s.title) + '</p>';
      return '<section class="panel event">' + lab + (s.title ? '<h2>' + esc(s.title) + '</h2>' : '') + (s.text ? '<p class="pre">' + esc(s.text) + '</p>' : '') + '</section>';
    }
    return '';
  }

  function render(d) {
    d = d || {};
    var initials = String(d.name || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
    var q = cartaQuick(d.carta) + (d.quick || []).map(quick).join('');
    var f = d.footer || {};
    var foot = f.text || f.linkText
      ? '<p class="foot">' + esc(f.text || '') + (f.linkText ? ' ' + (f.linkUrl ? '<a href="' + esc(f.linkUrl) + '" target="_blank" rel="noopener">' + esc(f.linkText) + '</a>' : esc(f.linkText)) : '') + '</p>' : '';
    return themeCss(d) + '<div class="bg" aria-hidden="true"' + (d.bg ? ' style="--bg-img:' + cssUrl(d.bg) + '"' : '') + '></div>' +
      '<main class="card' + (d.style === 'pill' ? ' pill' : '') + '"><header class="hero">' +
      '<div class="cover" role="img" aria-label="' + esc(d.coverAlt || '') + '"' + (d.cover ? ' style="background-image:' + cssUrl(d.cover) + '"' : '') + '></div>' +
      '<div class="id">' +
      (d.avatar ? '<img class="avatar" src="' + esc(d.avatar) + '" alt="' + esc(d.name) + '">' : '<div class="avatar ph" aria-hidden="true">' + esc(initials) + '</div>') +
      '<h1>' + esc(d.name) + '</h1>' + (d.role ? '<p class="role">' + esc(d.role) + '</p>' : '') + (d.bio ? '<p class="bio">' + esc(d.bio) + '</p>' : '') +
      (q ? '<nav class="quick" aria-label="Accesos rápidos">' + q + '</nav>' : '') +
      '</div></header>' + (d.carta ? cartaBlock(d.carta) : '') + (d.sections || []).map(section).join('') + foot + '</main>';
  }

  // Contenido de ejemplo con el que nace un perfil nuevo
  function defaults() {
    return {
      name: 'Tu nombre completo', role: 'Tu cargo · Tu empresa', bio: 'Cuenta en una o dos frases a qué te dedicas y qué valor aportas.',
      avatar: '', cover: '', coverAlt: '', bg: '',
      quick: [
        { type: 'whatsapp', icon: 'whatsapp', title: 'WhatsApp', phone: '', msg: 'Hola, vi tu tarjeta digital y me gustaría conectar contigo.' },
        { type: 'link', icon: 'linkedin', title: 'LinkedIn', url: '' },
      ],
      sections: [
        { id: 's1', type: 'links', label: 'Contacto', items: [
          { type: 'link', icon: 'linkedin', title: 'Conecta conmigo en LinkedIn', subtitle: 'Mi perfil profesional', url: '', tone: 'brand' },
          { type: 'whatsapp', icon: 'whatsapp', title: 'Escríbeme por WhatsApp', subtitle: 'Consultas, alianzas y proyectos', phone: '', msg: 'Hola, vi tu tarjeta digital.', tone: 'brand' },
          { type: 'email', icon: 'mail', title: 'Escríbeme por correo', subtitle: 'tu@correo.com', email: '', tone: 'brand' },
        ] },
      ],
      footer: { text: '', linkText: '', linkUrl: '' },
    };
  }

  // Contenido de la tarjeta original entregada como referencia (sin imágenes)
  var presets = {
    josias: function () {
      var li = 'https://www.linkedin.com/company/';
      return {
        name: 'Josias Caleb Carhua Espinoza', role: 'Presidente de NEXTMINE · CEO de Econiza',
        bio: 'Impulsando la innovación joven y las soluciones sostenibles para la minería: gestión hídrica, economía circular e impacto en el territorio.',
        avatar: '', cover: '', coverAlt: 'Reconocimiento en PERUMIN 37 Convención Minera', bg: '',
        quick: [
          { type: 'link', icon: 'linkedin', title: 'LinkedIn', url: 'https://www.linkedin.com/in/josias-caleb-carhua-espinoza-823263183' },
          { type: 'whatsapp', icon: 'whatsapp', title: 'WhatsApp', phone: '51978258754', msg: 'Hola, vi tu tarjeta digital y me gustaría conectar contigo para hacer networking en el sector minero. ¡Mucho gusto!' },
          { type: 'link', icon: 'instagram', title: 'Instagram', url: 'https://www.instagram.com/josiascalebce' },
          { type: 'link', icon: 'text', mono: 'E', badge: true, title: 'Econiza', url: li + '105488069/', color: '#4FB3BF' },
          { type: 'link', icon: 'text', mono: 'N', badge: true, title: 'NEXTMINE', url: li + '72740704/', color: '#E0B02A' },
          { type: 'link', icon: 'text', mono: 'HM', badge: true, title: 'Hablemos', url: li + '106794038/', color: '#8FB2F0' },
        ],
        sections: [
          { id: 's1', type: 'links', label: 'Contacto', items: [
            { type: 'link', icon: 'linkedin', title: 'Conecta conmigo en LinkedIn', subtitle: 'Mi perfil profesional', url: 'https://www.linkedin.com/in/josias-caleb-carhua-espinoza-823263183', tone: 'brand' },
            { type: 'whatsapp', icon: 'whatsapp', title: 'Escríbeme por WhatsApp', subtitle: 'Consultas, alianzas y proyectos', phone: '51978258754', msg: 'Hola, vi tu tarjeta digital y me gustaría conectar contigo para hacer networking en el sector minero. ¡Mucho gusto!', tone: 'brand' },
            { type: 'link', icon: 'instagram', title: 'Sígueme en Instagram', subtitle: '@josiascalebce', url: 'https://www.instagram.com/josiascalebce', tone: 'brand' },
            { type: 'email', icon: 'mail', title: 'Escríbeme por correo', subtitle: 'josiascarhua@nextmine-latam.com', email: 'josiascarhua@nextmine-latam.com', tone: 'brand' },
          ] },
          { id: 's2', type: 'links', label: 'Proyectos en LinkedIn', items: [
            { type: 'link', icon: 'linkedin', title: 'Econiza', subtitle: 'Página de empresa', url: li + '105488069/', tone: 'plain' },
            { type: 'link', icon: 'linkedin', title: 'NEXTMINE', subtitle: 'Encuentro internacional de jóvenes líderes', url: li + '72740704/', tone: 'plain' },
            { type: 'link', icon: 'linkedin', title: 'Hablemos de Minería', subtitle: 'Comunidad y divulgación minera', url: li + '106794038/', tone: 'plain' },
          ] },
          { id: 's3', type: 'highlight', label: 'Evento 2026 – 2027', title: 'NEXTMINE: el puente entre la innovación joven y la operación minera real',
            text: 'Plataforma de aceleración con tres fases: onboarding virtual, inmersión presencial y validación en terreno en operaciones mineras.',
            rows: [
              { big: '18–19 mar', text: 'Feria Cumbre en la UNALM, Lima' },
              { big: '25–26 mar', text: 'Feria Cumbre en la UNSA, Arequipa' },
              { big: '23 oct · 13 y 27 nov · 18 dic', text: 'Activaciones regionales en 8 universidades' },
            ],
            button: { type: 'file', icon: 'download', title: 'Más información del evento', subtitle: 'Descargar folleto en PDF', file: '', tone: 'gold' } },
        ],
        footer: { text: '', linkText: '', linkUrl: '' },
      };
    },
  };

  return { meta: meta, css: css, render: render, defaults: defaults, presets: presets, icons: Object.keys(ICON).concat(['text']) };
});
