// Generación del QR (usa /assets/qrcode.js). Lo usan los paneles y el perfil público.
(function () {
  var M = 4; // margen blanco obligatorio para que las cámaras lo lean
  function make(text) { var q = window.qrcode(0, 'Q'); q.addData(text); q.make(); return q; }
  function canvas(text, size, color) {
    var q = make(text), n = q.getModuleCount(), cell = Math.floor(size / (n + M * 2));
    var c = document.createElement('canvas'); c.width = c.height = cell * (n + M * 2);
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = color;
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + M) * cell, (r + M) * cell, cell, cell);
    return c;
  }
  function svg(text, color) {
    var q = make(text), n = q.getModuleCount(), s = n + M * 2, d = '';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) d += 'M' + (k + M) + ' ' + (r + M) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" width="1000" height="1000" shape-rendering="crispEdges"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path fill="' + color + '" d="' + d + '"/></svg>';
  }
  function save(href, name) { var a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function el(tag, css, txt) { var e = document.createElement(tag); e.style.cssText = css || ''; if (txt) e.textContent = txt; return e; }

  // Ventana con el QR. opts: { url, name (para el archivo), download (true en los paneles) }
  function open(opts) {
    var prev = document.activeElement, color = '#000000';
    var back = el('div', 'position:fixed;inset:0;z-index:300;background:rgba(10,29,49,.7);display:flex;align-items:center;justify-content:center;padding:16px');
    var box = el('div', 'background:#fff;color:#14263a;border-radius:18px;padding:20px;width:100%;max-width:340px;max-height:94vh;overflow:auto;text-align:center;font:15px/1.4 system-ui,sans-serif');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Código QR');
    var img = el('img', 'width:100%;height:auto;display:block;image-rendering:pixelated'); img.alt = 'Código QR de ' + opts.url;
    function paint() { img.src = canvas(opts.url, 600, color).toDataURL('image/png'); }
    function btn(label, fn) { var b = el('button', 'min-height:40px;padding:0 14px;margin:4px;border-radius:10px;border:1px solid #c7d2de;background:#fff;color:#14263a;font:600 14px system-ui,sans-serif;cursor:pointer', label); b.type = 'button'; b.onclick = fn; return b; }
    function close() { back.remove(); document.removeEventListener('keydown', key); if (prev && prev.focus) prev.focus(); }
    function key(e) { if (e.key === 'Escape') close(); }
    box.appendChild(el('b', 'display:block;font-size:17px;margin-bottom:6px', 'Escanea para abrir el perfil'));
    paint(); box.appendChild(img);
    box.appendChild(el('div', 'font-size:12px;color:#61707f;word-break:break-all;margin:4px 0 10px', opts.url));
    if (opts.download) {
      var colors = el('div', 'margin-bottom:6px');
      [['Negro', '#000000'], ['Azul', '#0f2740'], ['Verde', '#14524a']].forEach(function (c) { colors.appendChild(btn(c[0], function () { color = c[1]; paint(); })); });
      box.appendChild(colors);
      box.appendChild(btn('Descargar PNG', function () { save(canvas(opts.url, 1600, color).toDataURL('image/png'), 'qr-' + opts.name + '.png'); }));
      box.appendChild(btn('SVG (imprenta)', function () { var u = URL.createObjectURL(new Blob([svg(opts.url, color)], { type: 'image/svg+xml' })); save(u, 'qr-' + opts.name + '.svg'); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }));
    }
    var x = btn('Cerrar', close); box.appendChild(x);
    back.appendChild(box); back.onclick = function (e) { if (e.target === back) close(); };
    document.addEventListener('keydown', key); document.body.appendChild(back); x.focus();
  }
  window.PFQR = { open: open };
})();
