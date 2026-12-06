// Carta pública: dibuja el catálogo, maneja el carrito y arma el pedido para WhatsApp.
// Los datos vienen incrustados en la página (#cdata). En la vista previa del panel se actualizan por postMessage.
(function () {
  'use strict';
  var RAW;
  try { RAW = JSON.parse(document.getElementById('cdata').textContent); } catch (e) { return; }
  var S = { cat: RAW.catalog, brand: RAW.brand, preview: !!RAW.preview, q: '', cart: [], sheet: null, view: '', form: { name: '', mode: 'delivery', addr: '', ref: '', note: '' }, current: '' };
  var app = document.getElementById('app');
  var LS = 'carta:' + (S.brand.slug || 'x');
  var lastFocus = null, io = null;

  // ---------- Utilidades ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return (S.cat.currency || 'S/') + ' ' + (Number(n) || 0).toFixed(2); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } return null; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  var ICON = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h5l3 8M10 9L8 6H5M13 13h4"/>',
    shop: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9a3 3 0 0 0 5.3 1.9A3 3 0 0 0 14.7 10.9 3 3 0 0 0 20 9"/>',
    wa: '<path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.3l-4.5 1.2z"/><path d="M9 8.5c.2 2.6 3.4 5.8 6 6l1.3-1.3-2-1-1 .7c-.8-.4-1.8-1.4-2.2-2.2l.7-1-1-2L9 8.5z" fill="currentColor" stroke="none"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  };
  function ic(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n] + '</svg>'; }

  function theme() {
    var c = S.cat, h = /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent : '#d63a1f', r = [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    var lum = 0.299 * r[0] + 0.587 * r[1] + 0.114 * r[2], root = document.documentElement;
    root.setAttribute('data-theme', c.theme === 'dark' ? 'dark' : 'light');
    root.style.setProperty('--accent', h); root.style.setProperty('--accent-rgb', r.join(', ')); root.style.setProperty('--on-accent', lum > 160 ? '#17181c' : '#ffffff');
  }

  // ---------- Datos ----------
  function find(id) { var s = S.cat.sections, i, j; for (i = 0; i < s.length; i++) for (j = 0; j < s[i].items.length; j++) if (s[i].items[j].id === id) return s[i].items[j]; return null; }
  function unit(it, vi) { return it.variants && it.variants.length ? ((it.variants[vi] || it.variants[0]).price || 0) : (it.price || 0); }
  function priceHtml(it) {
    if (it.variants && it.variants.length) { var m = Math.min.apply(null, it.variants.map(function (v) { return v.price; })); return '<span class="price"><small>Desde</small>' + money(m) + '</span>'; }
    return it.price == null ? '' : '<span class="price">' + money(it.price) + '</span>';
  }
  function cartOn() { return S.cat.cart !== false; }
  function lines() {
    return S.cart.map(function (l, i) { var it = find(l.id); return it ? { i: i, it: it, vi: l.vi, qty: l.qty, note: l.note, price: unit(it, l.vi), vn: it.variants && it.variants.length ? (it.variants[l.vi] || it.variants[0]).name : '' } : null; }).filter(Boolean);
  }
  function count() { return lines().reduce(function (n, l) { return n + l.qty; }, 0); }
  function sub() { return lines().reduce(function (n, l) { return n + l.qty * l.price; }, 0); }
  function fee() { return S.form.mode === 'delivery' && S.cat.delivery ? (S.cat.deliveryFee || 0) : 0; }
  function saveCart() { store(LS, { cart: S.cart, form: S.form }); }
  function cleanCart() { S.cart = S.cart.filter(function (l) { var it = find(l.id); return it && !it.soldOut; }); S.cart.forEach(function (l) { var it = find(l.id); if (!it.variants || !it.variants.length) l.vi = 0; else if (l.vi >= it.variants.length) l.vi = 0; }); }

  // ---------- Dibujo de la página ----------
  function card(it) {
    var addable = cartOn() && !it.soldOut, img = it.image, grid = S.cat.layout === 'grid';
    var btn = addable ? '<button class="add" type="button" data-act="add" data-id="' + esc(it.id) + '" aria-label="Agregar ' + esc(it.name) + '">' + ic('plus') + '</button>' : '';
    var media = (img || grid) ? '<div class="p-img">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : '<div class="ph" aria-hidden="true">' + esc((it.name || '?').charAt(0).toUpperCase()) + '</div>') +
      (it.soldOut ? '<span class="sold">Agotado</span>' : '') + (img ? btn : '') + '</div>' : '';
    return '<li><div class="p' + (it.soldOut ? ' is-sold' : '') + (img ? '' : ' noimg') + '" data-act="open" data-id="' + esc(it.id) + '">' +
      '<div class="p-body"><h3 class="p-name"><button type="button" class="p-link" data-act="open" data-id="' + esc(it.id) + '">' + esc(it.name) + '</button></h3>' +
      (it.desc ? '<p class="p-desc">' + esc(it.desc) + '</p>' : '') +
      '<div class="p-foot">' + priceHtml(it) + (it.tag ? '<span class="tag">' + esc(it.tag) + '</span>' : '') + (img ? '' : btn) + (!img && it.soldOut && !grid ? '<span class="tag">Agotado</span>' : '') + '</div></div>' + media + '</div></li>';
  }
  function visibleSections() {
    var q = S.q.trim().toLowerCase();
    return S.cat.sections.map(function (s) {
      var items = s.items.filter(function (it) { return it.name && (!q || (it.name + ' ' + it.desc + ' ' + it.tag).toLowerCase().indexOf(q) >= 0); });
      return { id: s.id, name: s.name, items: items };
    }).filter(function (s) { return s.items.length; });
  }
  function secsHtml() {
    var v = visibleSections();
    if (!v.length) return '<div class="empty"><b>' + (S.q ? 'No encontramos “' + esc(S.q) + '”' : 'Aún no hay productos') + '</b>' + (S.q ? 'Prueba con otra palabra.' : 'Vuelve en un momento.') + '</div>';
    return v.map(function (s) { return '<section class="sec" id="sec-' + esc(s.id) + '" data-sec="' + esc(s.id) + '"><h2>' + esc(s.name) + '<small>' + s.items.length + '</small></h2><ul class="list">' + s.items.map(card).join('') + '</ul></section>'; }).join('');
  }
  function railHtml() {
    var v = visibleSections();
    return v.map(function (s, i) { return '<button type="button" data-act="rail" data-id="' + esc(s.id) + '" aria-current="' + ((S.current ? S.current === s.id : i === 0) ? 'true' : 'false') + '">' + esc(s.name) + '</button>'; }).join('');
  }
  function chipsHtml() {
    var c = S.cat, a = [];
    if (c.delivery) a.push('<li>' + ic('bike') + 'Delivery' + (c.deliveryFee ? ' ' + money(c.deliveryFee) : '') + '</li>');
    if (c.pickup) a.push('<li>' + ic('shop') + 'Recojo en local</li>');
    if (c.deliveryNote) a.push('<li>' + esc(c.deliveryNote) + '</li>');
    return a.length && cartOn() ? '<ul class="chips">' + a.join('') + '</ul>' : (c.deliveryNote ? '<ul class="chips"><li>' + esc(c.deliveryNote) + '</li></ul>' : '');
  }
  function cartbarHtml() {
    var n = count();
    if (!cartOn() || !n) return '';
    return '<div class="cartbar" id="cartbar"><button type="button" data-act="cart"><span class="n">' + n + '</span><span class="l">Ver mi pedido</span><span class="t">' + money(sub()) + '</span></button></div>';
  }
  function shell() {
    var c = S.cat, b = S.brand;
    app.className = c.layout === 'grid' ? 'grid' : 'list-mode';
    app.innerHTML =
      '<header class="head wrap">' + (S.preview ? '' : '<a class="back" href="/p/' + esc(b.slug) + '">' + ic('back') + 'Tarjeta</a>') +
      '<div class="brand">' + (b.avatar ? '<img class="logo" src="' + esc(b.avatar) + '" alt="">' : '<div class="logo" aria-hidden="true">' + esc((b.name || '?').charAt(0).toUpperCase()) + '</div>') +
      '<div><h1>' + esc(c.title) + '</h1><p class="by">' + esc(b.name) + '</p></div></div>' +
      (c.welcome ? '<p class="welcome">' + esc(c.welcome) + '</p>' : '') + chipsHtml() + '</header>' +
      '<div class="bar"><div class="wrap"><label class="search"><span class="sr">Buscar en la ' + esc(c.title.toLowerCase()) + '</span>' + ic('search') + '<input id="q" type="search" placeholder="Buscar…" autocomplete="off" enterkeyhint="search" value="' + esc(S.q) + '"></label>' +
      '<div class="rail" id="rail" role="group" aria-label="Secciones">' + railHtml() + '</div></div></div>' +
      '<main class="wrap" id="secs">' + secsHtml() + '</main>' +
      '<footer class="foot wrap">' + esc(b.name) + '</footer>' +
      '<div id="cartslot">' + cartbarHtml() + '</div><div id="layer"></div>';
    observe();
  }
  function refreshList() { $('#secs').innerHTML = secsHtml(); $('#rail').innerHTML = railHtml(); observe(); }
  function refreshBar(bump) { $('#cartslot').innerHTML = cartbarHtml(); if (bump) { var b = $('#cartbar'); if (b) { b.classList.add('pop'); } } }

  function observe() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { S.current = e.target.getAttribute('data-sec'); markRail(); } });
    }, { rootMargin: '-140px 0px -65% 0px' });
    document.querySelectorAll('.sec').forEach(function (s) { io.observe(s); });
  }
  function markRail() {
    var r = $('#rail'); if (!r) return;
    r.querySelectorAll('button').forEach(function (b) { var on = b.getAttribute('data-id') === S.current; b.setAttribute('aria-current', on ? 'true' : 'false'); if (on && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - 24, behavior: 'smooth' }); });
  }

  // ---------- Hojas (producto y pedido) ----------
  function openLayer(html, side) {
    lastFocus = document.activeElement;
    var l = $('#layer');
    l.innerHTML = '<div class="veil' + (side ? ' side' : '') + '" data-act="veil"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="dlgt">' + html + '</div></div>';
    document.documentElement.classList.add('lock');
    var f = $('.x', l) || $('button, input', l); if (f) f.focus({ preventScroll: true });
  }
  function closeLayer() {
    $('#layer').innerHTML = ''; document.documentElement.classList.remove('lock'); S.sheet = null; S.view = '';
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  function sheetHtml() {
    var sh = S.sheet, it = find(sh.id); if (!it) return '';
    var hasV = it.variants && it.variants.length, price = unit(it, sh.vi), can = cartOn() && !it.soldOut;
    var h = '<div class="grab"></div><div class="sheet-in"><button class="x" type="button" data-act="close" aria-label="Cerrar">' + ic('close') + '</button><div class="sheet-scroll">' +
      (it.image ? '<img class="d-img" src="' + esc(it.image) + '" alt="' + esc(it.name) + '">' : '') +
      '<div class="d-body"><h3 id="dlgt">' + esc(it.name) + '</h3>' + (hasV ? '' : priceHtml(it)) + (it.tag ? ' <span class="tag">' + esc(it.tag) + '</span>' : '') + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') +
      (hasV ? '<fieldset class="opts"><legend>Elige una opción</legend>' + it.variants.map(function (v, i) { return '<label class="opt"><input type="radio" name="var" data-f="svar" value="' + i + '"' + (i === sh.vi ? ' checked' : '') + '><span>' + esc(v.name) + '</span><b>' + money(v.price) + '</b></label>'; }).join('') + '</fieldset>' : '') +
      (can ? '<label class="fld"><span>Indicaciones (opcional)</span><textarea data-f="snote" rows="2" maxlength="120" placeholder="Ej.: sin ají, bien cocido…">' + esc(sh.note) + '</textarea></label>' : '') +
      (it.soldOut ? '<p><b>Este producto está agotado por ahora.</b></p>' : '') + '</div></div>';
    if (can) h += '<div class="sheet-foot"><div class="qty" role="group" aria-label="Cantidad"><button type="button" data-act="sq" data-d="-1" aria-label="Menos"' + (sh.qty <= 1 ? ' disabled' : '') + '>−</button><output aria-live="polite">' + sh.qty + '</output><button type="button" data-act="sq" data-d="1" aria-label="Más">+</button></div>' +
      '<button class="btn grow" type="button" data-act="sadd">Agregar · ' + money(price * sh.qty) + '</button></div>';
    return h + '</div>';
  }
  function openSheet(id) {
    var it = find(id); if (!it) return;
    S.sheet = { id: id, vi: 0, qty: 1, note: '' }; S.view = 'sheet';
    openLayer(sheetHtml());
  }
  function redrawSheet() {
    var sc = $('.sheet-scroll'), top = sc ? sc.scrollTop : 0, a = document.activeElement, act = a && a.getAttribute && a.getAttribute('data-act'), d = a && a.getAttribute && a.getAttribute('data-d');
    $('.sheet').innerHTML = sheetHtml();
    var n = $('.sheet-scroll'); if (n) n.scrollTop = top;
    var f = act ? $('.sheet [data-act="' + act + '"]' + (d ? '[data-d="' + d + '"]' : '')) : null; if (f && !f.disabled) f.focus({ preventScroll: true });
  }

  function add(id, vi, qty, note) {
    var it = find(id); if (!it || it.soldOut) return;
    var l = S.cart.filter(function (x) { return x.id === id && x.vi === vi && x.note === (note || ''); })[0];
    if (l) l.qty = Math.min(99, l.qty + qty); else S.cart.push({ id: id, vi: vi, qty: qty, note: note || '' });
    saveCart(); refreshBar(true); toast('Agregado: ' + it.name);
  }

  // ---------- Pedido (ticket) ----------
  function cartHtml() {
    var ls = lines(), f = S.form, total = sub() + fee();
    var h = '<div class="sheet-in"><div class="grab"></div><div class="ticket-top"><h3 id="dlgt">Tu pedido</h3><button class="x" type="button" data-act="close" aria-label="Cerrar">' + ic('close') + '</button></div><div class="sheet-scroll">';
    if (!ls.length) return h + '<div class="empty"><b>Tu pedido está vacío</b>Agrega productos de la ' + esc(S.cat.title.toLowerCase()) + '.</div></div><div class="sheet-foot"><button class="btn grow" type="button" data-act="close">Ver ' + esc(S.cat.title.toLowerCase()) + '</button></div></div>';
    h += '<ul class="lines">' + ls.map(function (l) {
      return '<li class="line"><div><b>' + esc(l.it.name) + '</b>' + (l.vn ? '<div class="var">' + esc(l.vn) + '</div>' : '') + '</div><div class="lt">' + money(l.price * l.qty) + '</div>' +
        (l.note ? '<div class="note">“' + esc(l.note) + '”</div>' : '') +
        '<div class="ctl"><div class="qty sm"><button type="button" data-act="lq" data-i="' + l.i + '" data-d="-1" aria-label="Menos ' + esc(l.it.name) + '">−</button><output>' + l.qty + '</output><button type="button" data-act="lq" data-i="' + l.i + '" data-d="1" aria-label="Más ' + esc(l.it.name) + '">+</button></div><button class="rm" type="button" data-act="lrm" data-i="' + l.i + '">Quitar</button></div></li>';
    }).join('') + '</ul>';
    var c = S.cat, modes = [];
    if (c.delivery) modes.push(['delivery', 'Delivery']); if (c.pickup) modes.push(['pickup', 'Recojo en local']);
    h += '<div class="stub"><label class="fld" style="margin-top:0"><span>Tu nombre</span><input data-f="name" type="text" autocomplete="name" maxlength="60" value="' + esc(f.name) + '" placeholder="Nombre y apellido"></label>';
    if (modes.length > 1) h += '<fieldset class="fld" style="border:0;padding:0;margin:14px 0 0;min-width:0"><legend>¿Cómo lo recibes?</legend><div class="seg">' + modes.map(function (m) { return '<label><input type="radio" name="mode" data-f="mode" value="' + m[0] + '"' + (f.mode === m[0] ? ' checked' : '') + '>' + m[1] + '</label>'; }).join('') + '</div></fieldset>';
    if (f.mode === 'delivery' && c.delivery) h += '<label class="fld"><span>Dirección</span><input data-f="addr" type="text" autocomplete="street-address" maxlength="120" value="' + esc(f.addr) + '" placeholder="Calle, número, distrito"></label><label class="fld"><span>Referencia (opcional)</span><input data-f="ref" type="text" maxlength="80" value="' + esc(f.ref) + '" placeholder="Frente al parque, casa verde…"></label>';
    h += '<label class="fld"><span>Comentarios para el pedido (opcional)</span><textarea data-f="note" rows="2" maxlength="160" placeholder="Ej.: pago con Yape, cambio de S/ 100…">' + esc(f.note) + '</textarea></label>' +
      '<div class="tot"><div><span>Subtotal</span><span>' + money(sub()) + '</span></div>' + (fee() ? '<div><span>Delivery</span><span>' + money(fee()) + '</span></div>' : '') + '<div class="g"><span>Total</span><span>' + money(total) + '</span></div></div>' +
      '<p class="err" id="err" role="alert"></p>' + (!S.brand.wa ? '<p class="hint">Este negocio aún no configuró su WhatsApp. Puedes copiar el pedido y enviarlo por tu cuenta.</p>' : '<p class="hint">Se abrirá WhatsApp con tu pedido listo. Tú lo envías.</p>') + '</div></div>' +
      '<div class="sheet-foot"><button class="btn ghost" type="button" data-act="copy" aria-label="Copiar pedido">' + ic('copy') + '</button><button class="btn wa grow" type="button" data-act="send"' + (S.brand.wa ? '' : ' disabled') + '>' + ic('wa') + 'Enviar por WhatsApp</button></div></div>';
    return h;
  }
  function openCart() { S.view = 'cart'; openLayer(cartHtml(), true); }
  function redrawCart(focusSel) {
    var sc = $('.sheet-scroll'), top = sc ? sc.scrollTop : 0;
    $('.sheet').innerHTML = cartHtml();
    var n = $('.sheet-scroll'); if (n) n.scrollTop = top;
    var f = focusSel && $('.sheet ' + focusSel); if (f && !f.disabled) f.focus({ preventScroll: true }); else { var x = $('.sheet .x'); if (x && !f) x.focus({ preventScroll: true }); }
  }

  function orderText() {
    var c = S.cat, f = S.form, ls = lines(), t = [];
    t.push((c.orderIntro || 'Hola, quiero hacer este pedido:') + ' *' + S.brand.name + '*', '');
    t.push('*Cliente:* ' + (f.name || '—'));
    if (c.delivery && f.mode === 'delivery') t.push('*Entrega:* Delivery' + (f.addr ? ' – ' + f.addr : '') + (f.ref ? ' (' + f.ref + ')' : '')); else t.push('*Entrega:* Recojo en local');
    t.push('', '*Pedido*');
    ls.forEach(function (l) { t.push(l.qty + ' x ' + l.it.name + (l.vn ? ' (' + l.vn + ')' : '') + ' – ' + money(l.price * l.qty)); if (l.note) t.push('   _' + l.note + '_'); });
    t.push('', 'Subtotal: ' + money(sub()));
    if (fee()) t.push('Delivery: ' + money(fee()));
    t.push('*Total: ' + money(sub() + fee()) + '*');
    if (f.note) t.push('', 'Comentarios: ' + f.note);
    return t.join('\n');
  }
  function validate() {
    var f = S.form, e = $('#err');
    var msg = !lines().length ? 'Agrega al menos un producto.' : !f.name.trim() ? 'Escribe tu nombre.' : (S.cat.delivery && f.mode === 'delivery' && !f.addr.trim()) ? 'Escribe la dirección de entrega.' : '';
    if (e) e.textContent = msg;
    if (msg) { var fld = $(!f.name.trim() ? '[data-f="name"]' : '[data-f="addr"]'); if (fld) fld.focus(); }
    return !msg;
  }
  function send() {
    if (!validate()) return;
    var txt = orderText(), url = 'https://wa.me/' + S.brand.wa + '?text=' + encodeURIComponent(txt);
    if (url.length > 7000) { toast('El pedido es muy largo. Usa “Copiar pedido”.'); return; }
    saveCart();
    var w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (e) { /* bloqueado */ }
    if (!w) location.href = url;
  }
  function copyOrder() {
    if (!validate()) return;
    var t = orderText();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Pedido copiado'); }).catch(function () { toast('No se pudo copiar'); });
  }

  var tt = null;
  function toast(m) {
    var t = $('.toast'); if (t) t.remove();
    t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m; document.body.appendChild(t);
    clearTimeout(tt); tt = setTimeout(function () { t.remove(); }, 2200);
  }

  // ---------- Eventos ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    if (a === 'veil') { if (e.target === b) closeLayer(); return; }
    if (a === 'open') { if (e.target.closest('.add')) return; openSheet(id); }
    else if (a === 'add') { var it = find(id); e.stopPropagation(); if (it.variants && it.variants.length) openSheet(id); else add(id, 0, 1, ''); }
    else if (a === 'rail') { S.current = id; markRail(); var t = $('#sec-' + id); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
    else if (a === 'cart') openCart();
    else if (a === 'close') closeLayer();
    else if (a === 'sq') { S.sheet.qty = Math.max(1, Math.min(99, S.sheet.qty + (+b.getAttribute('data-d')))); redrawSheet(); }
    else if (a === 'sadd') { add(S.sheet.id, S.sheet.vi, S.sheet.qty, S.sheet.note.trim()); closeLayer(); }
    else if (a === 'lq') { var l = S.cart[+b.getAttribute('data-i')]; if (l) { l.qty += +b.getAttribute('data-d'); if (l.qty < 1) S.cart.splice(+b.getAttribute('data-i'), 1); l && l.qty > 99 && (l.qty = 99); } saveCart(); refreshBar(); redrawCart('[data-act="lq"][data-i="' + b.getAttribute('data-i') + '"][data-d="' + b.getAttribute('data-d') + '"]'); }
    else if (a === 'lrm') { S.cart.splice(+b.getAttribute('data-i'), 1); saveCart(); refreshBar(); redrawCart(); }
    else if (a === 'send') send();
    else if (a === 'copy') copyOrder();
  });
  document.addEventListener('input', function (e) {
    var t = e.target, f = t.getAttribute && t.getAttribute('data-f');
    if (t.id === 'q') { S.q = t.value; refreshList(); return; }
    if (!f) return;
    if (f === 'snote' && S.sheet) S.sheet.note = t.value;
    else if (f === 'svar' && S.sheet) { S.sheet.vi = +t.value; redrawSheet(); }
    else if (f === 'mode') { S.form.mode = t.value; saveCart(); redrawCart('[data-f="mode"]:checked'); }
    else if (f in S.form) { S.form[f] = t.value; saveCart(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.view) { closeLayer(); return; }
    if (e.key === 'Tab' && S.view) { // el foco se queda dentro de la hoja
      var els = [].slice.call(document.querySelectorAll('.sheet button:not([disabled]), .sheet input:not([disabled]), .sheet textarea')); if (!els.length) return;
      var first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---------- Inicio y vista previa en vivo ----------
  function start() {
    theme();
    var saved = store(LS);
    if (saved && !S.preview) { S.cart = Array.isArray(saved.cart) ? saved.cart.filter(function (l) { return l && typeof l.id === 'string'; }).map(function (l) { return { id: l.id, vi: +l.vi || 0, qty: Math.max(1, Math.min(99, +l.qty || 1)), note: String(l.note || '').slice(0, 120) }; }) : []; if (saved.form) Object.keys(S.form).forEach(function (k) { if (typeof saved.form[k] === 'string') S.form[k] = saved.form[k].slice(0, 200); }); }
    if (!S.cat.delivery) S.form.mode = 'pickup'; else if (!S.cat.pickup) S.form.mode = 'delivery';
    cleanCart(); shell();
  }
  start();
  if (S.preview) {
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'cdata') return;
      var y = window.scrollY; S.cat = e.data.catalog; if (e.data.brand) S.brand = e.data.brand;
      theme(); if (!S.cat.delivery) S.form.mode = 'pickup'; else if (!S.cat.pickup) S.form.mode = 'delivery';
      cleanCart(); var v = S.view; shell(); window.scrollTo(0, y); if (v === 'cart') openCart();
    });
    if (parent !== window) parent.postMessage({ type: 'ready' }, location.origin);
  }
})();
