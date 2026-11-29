// Utilidades compartidas por los paneles (cliente y superadministrador).
(function () {
  var P = window.P = {};
  P.$ = function (id) { return document.getElementById(id); };
  P.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  P.api = function (method, path, data) {
    return fetch(path, { method: method, credentials: 'same-origin', headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 401) { location.href = '/login'; throw new Error('Sesión vencida'); }
          if (!r.ok) throw new Error(d.error || 'Error ' + r.status);
          return d;
        });
      });
  };

  var tt = null;
  P.toast = function (msg, bad) {
    var t = P.$('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(function () { t.className = 'toast' + (bad ? ' bad' : ''); }, bad ? 5000 : 2600);
  };

  P.fmtDate = function (ms) { if (!ms) return '—'; var d = new Date(ms); return d.toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' }); };
  P.daysLeft = function (ms) { return Math.ceil((ms - Date.now()) / 86400000); };
  P.slug = function (n) { return String(n || 'archivo').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'archivo'; };

  // Reduce la foto (para que cargue rápido y gaste poco espacio) y la devuelve como JPG.
  P.resizeImage = function (file, maxSide, quality, keepPng) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.round(w * k), ch = Math.round(h * k), c = document.createElement('canvas'); c.width = cw; c.height = ch;
        var x = c.getContext('2d'); if (!keepPng) { x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch); } x.drawImage(img, 0, 0, cw, ch);
        c.toBlob(function (b) { URL.revokeObjectURL(url); b ? resolve({ blob: b, w: cw, h: ch, canvas: c }) : reject(new Error('No se pudo procesar la foto')); }, keepPng ? 'image/png' : 'image/jpeg', quality);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('No se pudo leer la foto. Prueba con un JPG o PNG')); };
      img.src = url;
    });
  };

  // Sube un archivo directo a Vercel Blob (no pasa por el servidor, así aguanta videos y música).
  P.upload = function (file, kind, folder, extra) {
    if (!window.BlobClient) return Promise.reject(new Error('No cargó el módulo de subida. Recarga la página'));
    var name = P.slug(file.name || ('archivo.' + (file.type || '').split('/')[1]));
    return window.BlobClient.upload(folder + '/' + name, file, {
      access: 'public', handleUploadUrl: '/api/upload', clientPayload: JSON.stringify(Object.assign({ kind: kind }, extra || {})),
      multipart: file.size > 8 * 1024 * 1024,
    }).then(function (b) { return b.url; }).catch(function (e) {
      var m = String(e && e.message || e);
      if (/BLOB|Blob|503|conectar/i.test(m) && /conectar|token|store/i.test(m)) throw new Error('Falta conectar Vercel Blob (Storage → Create → Blob).');
      throw new Error(m.replace(/^Vercel Blob: /, ''));
    });
  };

  P.mixHex = function (a, b, t) {
    function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
    var x = rgb(a), y = rgb(b); return '#' + [0, 1, 2].map(function (i) { return Math.round(x[i] + (y[i] - x[i]) * t).toString(16).padStart(2, '0'); }).join('');
  };
})();
