// Motor visual tipo Canva para Invitaciones Studio v3
// Funciona tanto en modo invitado (renderizado ligero) como en modo estudio (?preview=1).
(function () {
  if (window.CanvasRuntime) return;

  var FONT_MAP = {
    'great-vibes': '"Great Vibes", cursive',
    'allura': '"Allura", cursive',
    'pinyon': '"Pinyon Script", cursive',
    'alex-brush': '"Alex Brush", cursive',
    'parisienne': '"Parisienne", cursive',
    'dancing': '"Dancing Script", cursive',
    'marcellus': '"Marcellus", Georgia, serif',
    'cinzel': '"Cinzel", Georgia, serif',
    'playfair': '"Playfair Display", Georgia, serif',
    'cormorant': '"Cormorant Garamond", Georgia, serif',
    'lora': '"Lora", Georgia, serif',
    'montserrat': '"Montserrat", Arial, sans-serif',
    'outfit': '"Outfit", Arial, sans-serif',
    'bungee': '"Bungee", Impact, sans-serif'
  };

  var state = {
    preview: false,
    isExact: false,
    editMode: 'form', // 'canvas' | 'form'
    canvas: { overrides: {}, layers: [] },
    selectedKey: null,
    selectedIsLayer: false,
    editingEl: null
  };

  var styleEl = null, layerHost = null, snapLine = null, badgeEl = null, quickBar = null, boxEl = null;

  function ensureStyles() {
    if (styleEl) return;
    styleEl = document.createElement('style');
    styleEl.id = 'ce-styles';
    styleEl.textContent = [
      '.ce-layer-host{position:absolute;inset:0;pointer-events:none;z-index:25;overflow:visible}',
      '.ce-layer{position:absolute;transform-origin:center center;pointer-events:auto;box-sizing:border-box;word-break:break-word;line-height:1.25;user-select:text;transition:box-shadow .12s}',
      '.ce-layer.is-badge{padding:6px 16px;box-shadow:0 4px 14px rgba(0,0,0,.12);border:1px solid rgba(255,255,255,.35)}',
      '.ce-layer.is-divider{padding:4px 8px;letter-spacing:.25em}',
      'body.ce-active [data-ce], body.ce-active .ce-layer{cursor:grab;user-select:none;touch-action:none}',
      'body.ce-active [data-ce]:hover, body.ce-active .ce-layer:hover{outline:1.5px dashed rgba(99,102,241,.75);outline-offset:3px;border-radius:4px}',
      'body.ce-active [data-ce].ce-editing, body.ce-active .ce-layer.ce-editing{cursor:text;user-select:text;outline:2px solid #4f46e5!important;outline-offset:3px;background:rgba(255,255,255,.14);border-radius:6px}',
      '.ce-box{position:fixed;pointer-events:none;border:2px solid #6366f1;border-radius:6px;z-index:9998;box-shadow:0 0 0 1px rgba(255,255,255,.8);display:none}',
      '.ce-handle{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #6366f1;border-radius:50%;pointer-events:auto;box-shadow:0 2px 6px rgba(0,0,0,.22)}',
      '.ce-handle.se{right:-7px;bottom:-7px;cursor:nwse-resize}',
      '.ce-handle.rot{top:-28px;left:50%;transform:translateX(-50%);cursor:grab;width:14px;height:14px;background:#6366f1;border-color:#fff}',
      '.ce-handle.rot::after{content:"";position:absolute;left:50%;top:12px;width:2px;height:14px;background:#6366f1;transform:translateX(-50%);pointer-events:none}',
      '.ce-snap{position:fixed;top:0;bottom:0;left:50%;width:1.5px;border-left:1.5px dashed #ec4899;z-index:9997;pointer-events:none;display:none}',
      '.ce-badge{position:fixed;z-index:9999;background:#1e1b4b;color:#fff;font:600 11px/1 system-ui,sans-serif;padding:4px 8px;border-radius:6px;pointer-events:none;display:none;box-shadow:0 4px 12px rgba(0,0,0,.25)}',
      '.ce-qbar{position:fixed;z-index:9999;display:none;gap:4px;background:#1e293b;padding:4px 6px;border-radius:10px;box-shadow:0 8px 24px rgba(15,23,42,.32);align-items:center}',
      '.ce-qbar button{border:0;background:transparent;color:#f8fafc;font:500 11px/1 system-ui,sans-serif;padding:5px 8px;border-radius:6px;cursor:pointer;white-space:nowrap}',
      '.ce-qbar button:hover{background:rgba(255,255,255,.14)}',
      '.ce-qbar button.del{color:#fda4af}'
    ].join('');
    document.head.appendChild(styleEl);
  }

  function getCardRoot() {
    return document.getElementById('home') || document.getElementById('card') || document.querySelector('main') || document.body;
  }

  function ensureLayerHost() {
    var root = getCardRoot();
    if (!root) return null;
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    if (!layerHost || !root.contains(layerHost)) {
      layerHost = document.createElement('div');
      layerHost.className = 'ce-layer-host';
      root.appendChild(layerHost);
    }
    return layerHost;
  }

  function ensureEditorChrome() {
    if (!state.preview) return;
    if (!boxEl) {
      boxEl = document.createElement('div');
      boxEl.className = 'ce-box';
      boxEl.innerHTML = '<div class="ce-handle se" data-act="resize" title="Arrastra para cambiar tamaño"></div><div class="ce-handle rot" data-act="rotate" title="Arrastra para rotar"></div>';
      document.body.appendChild(boxEl);
      bindHandles();
    }
    if (!snapLine) {
      snapLine = document.createElement('div');
      snapLine.className = 'ce-snap';
      document.body.appendChild(snapLine);
    }
    if (!badgeEl) {
      badgeEl = document.createElement('div');
      badgeEl.className = 'ce-badge';
      document.body.appendChild(badgeEl);
    }
    if (!quickBar) {
      quickBar = document.createElement('div');
      quickBar.className = 'ce-qbar';
      document.body.appendChild(quickBar);
    }
  }

  function tagEditableElements() {
    var root = getCardRoot();
    if (!root) return;
    var candidates = root.querySelectorAll('h1, h2, h3, p, .eyebrow, .kicker, .names, .invite, .quote, .thanks, .date, .fam-title, .label, .tx, .sc');
    var idx = 0;
    candidates.forEach(function (el) {
      if (el.closest('.ce-layer-host') || el.closest('button') || el.closest('form') || el.closest('a') || el.closest('.actions')) return;
      if (el.closest('[data-ce]') && el.closest('[data-ce]') !== el) return;
      if (!el.textContent || !el.textContent.trim()) return;
      if (!el.getAttribute('data-ce')) {
        el.setAttribute('data-ce', 'el-' + idx);
      }
      idx++;
    });
  }

  function applyOverrideToEl(el, ov) {
    if (!ov) {
      if (el.dataset.ceOrigTransform !== undefined) el.style.transform = el.dataset.ceOrigTransform;
      else el.style.transform = '';
      el.style.fontSize = '';
      el.style.color = '';
      el.style.backgroundColor = '';
      el.style.fontFamily = '';
      el.style.textAlign = '';
      el.style.fontWeight = '';
      el.style.fontStyle = '';
      el.style.letterSpacing = '';
      el.style.opacity = '';
      el.style.position = '';
      el.style.zIndex = '';
      return;
    }
    if (el.dataset.ceOrigTransform === undefined) el.dataset.ceOrigTransform = el.style.transform || '';
    var parts = [];
    if (ov.x || ov.y) parts.push('translate(' + (ov.x || 0) + 'px,' + (ov.y || 0) + 'px)');
    if (ov.rotate) parts.push('rotate(' + ov.rotate + 'deg)');
    if (ov.scale && ov.scale !== 1) parts.push('scale(' + ov.scale + ')');
    el.style.transform = parts.join(' ');
    if (ov.x || ov.y || ov.rotate) { el.style.position = 'relative'; el.style.zIndex = '12'; }
    el.style.fontSize = ov.fontSize ? ov.fontSize + 'px' : '';
    el.style.color = ov.color || '';
    el.style.backgroundColor = ov.bgColor || '';
    el.style.fontFamily = ov.fontFamily && FONT_MAP[ov.fontFamily] ? FONT_MAP[ov.fontFamily] : '';
    el.style.textAlign = ov.align || '';
    el.style.fontWeight = ov.fontWeight || '';
    el.style.fontStyle = ov.fontStyle || '';
    el.style.letterSpacing = ov.letterSpacing != null && ov.letterSpacing !== 0 ? ov.letterSpacing + 'px' : '';
    el.style.opacity = ov.opacity != null && ov.opacity < 1 ? String(ov.opacity) : '';
    if (typeof ov.text === 'string' && ov.text.length && state.editingEl !== el) {
      if (!el.children.length || el.dataset.ceTextApplied === '1') {
        el.textContent = ov.text;
        el.dataset.ceTextApplied = '1';
      }
    }
  }

  function renderLayers() {
    var host = ensureLayerHost();
    if (!host) return;
    var layers = (state.canvas && state.canvas.layers) || [];
    host.innerHTML = '';
    layers.forEach(function (ly) {
      var d = document.createElement('div');
      d.className = 'ce-layer' + (ly.type === 'badge' ? ' is-badge' : ly.type === 'divider' ? ' is-divider' : '');
      d.setAttribute('data-layer-id', ly.id);
      d.style.left = (ly.x != null ? ly.x : 50) + '%';
      d.style.top = (ly.y != null ? ly.y : 120) + 'px';
      d.style.width = (ly.w || 240) + 'px';
      d.style.transform = 'translate(-50%, 0) rotate(' + (ly.rotate || 0) + 'deg)';
      d.style.fontFamily = FONT_MAP[ly.fontFamily] || FONT_MAP.marcellus;
      d.style.fontSize = (ly.fontSize || 24) + 'px';
      d.style.color = ly.color || '#2f3a2b';
      d.style.backgroundColor = ly.bgColor || 'transparent';
      d.style.textAlign = ly.align || 'center';
      d.style.fontWeight = ly.fontWeight || '400';
      d.style.fontStyle = ly.fontStyle || 'normal';
      d.style.letterSpacing = (ly.letterSpacing || 0) + 'px';
      d.style.borderRadius = (ly.radius || 0) + 'px';
      d.style.opacity = ly.opacity != null ? String(ly.opacity) : '1';
      d.style.zIndex = String(ly.zIndex || 15);
      d.textContent = ly.text || '';
      host.appendChild(d);
    });
  }

  function applyCanvas() {
    ensureStyles();
    tagEditableElements();
    var ovs = (state.canvas && state.canvas.overrides) || {};
    document.querySelectorAll('[data-ce]').forEach(function (el) {
      var key = el.getAttribute('data-ce');
      applyOverrideToEl(el, ovs[key] || null);
    });
    renderLayers();
    if (state.preview && state.editMode === 'canvas') updateSelectionBox();
  }

  function findSelectedEl() {
    if (!state.selectedKey) return null;
    if (state.selectedIsLayer) return document.querySelector('.ce-layer[data-layer-id="' + state.selectedKey + '"]');
    return document.querySelector('[data-ce="' + state.selectedKey + '"]');
  }

  function getSelectedProps() {
    var el = findSelectedEl();
    if (!el) return null;
    var cs = getComputedStyle(el);
    if (state.selectedIsLayer) {
      var ly = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
      if (!ly) return null;
      return {
        key: ly.id, isLayer: true, type: ly.type, text: ly.text,
        x: ly.x, y: ly.y, w: ly.w, fontSize: ly.fontSize, color: ly.color, bgColor: ly.bgColor,
        fontFamily: ly.fontFamily, align: ly.align, rotate: ly.rotate || 0,
        fontWeight: ly.fontWeight || '400', fontStyle: ly.fontStyle || 'normal',
        letterSpacing: ly.letterSpacing || 0, opacity: ly.opacity != null ? ly.opacity : 1
      };
    }
    var ov = (state.canvas.overrides || {})[state.selectedKey] || {};
    var rgb2hex = function (rgb) {
      var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb || '');
      if (!m) return '#2f3a2b';
      return '#' + [1, 2, 3].map(function (i) { return (+m[i]).toString(16).padStart(2, '0'); }).join('');
    };
    return {
      key: state.selectedKey, isLayer: false, type: 'element',
      text: el.textContent.trim().slice(0, 120),
      x: ov.x || 0, y: ov.y || 0,
      fontSize: ov.fontSize || Math.round(parseFloat(cs.fontSize) || 18),
      color: ov.color || rgb2hex(cs.color),
      bgColor: ov.bgColor || 'transparent',
      fontFamily: ov.fontFamily || '',
      align: ov.align || (cs.textAlign === 'left' || cs.textAlign === 'right' ? cs.textAlign : 'center'),
      rotate: ov.rotate || 0,
      fontWeight: ov.fontWeight || (parseInt(cs.fontWeight, 10) >= 600 ? '700' : '400'),
      fontStyle: ov.fontStyle || cs.fontStyle || 'normal',
      letterSpacing: ov.letterSpacing || 0,
      opacity: ov.opacity != null ? ov.opacity : 1
    };
  }

  function notifyParent(type, payload) {
    if (!state.preview) return;
    try { parent.postMessage(Object.assign({ type: type }, payload || {}), location.origin); } catch (e) {}
  }

  function updateSelectionBox() {
    if (!boxEl || !quickBar) return;
    var el = findSelectedEl();
    if (!el || state.editMode !== 'canvas') {
      boxEl.style.display = 'none';
      quickBar.style.display = 'none';
      return;
    }
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) { boxEl.style.display = 'none'; quickBar.style.display = 'none'; return; }
    boxEl.style.display = 'block';
    boxEl.style.left = (r.left - 4) + 'px';
    boxEl.style.top = (r.top - 4) + 'px';
    boxEl.style.width = (r.width + 8) + 'px';
    boxEl.style.height = (r.height + 8) + 'px';

    quickBar.style.display = 'flex';
    var qHtml = '<button type="button" data-q="edit">✎ Editar</button>';
    if (state.selectedIsLayer) {
      qHtml += '<button type="button" data-q="dup">⧉ Duplicar</button><button type="button" class="del" data-q="del">✕ Quitar</button>';
    } else {
      qHtml += '<button type="button" data-q="reset">↺ Restablecer</button>';
    }
    quickBar.innerHTML = qHtml;
    var qTop = Math.max(8, r.top - 46);
    var qLeft = Math.max(8, Math.min(window.innerWidth - 210, r.left + r.width / 2 - 90));
    quickBar.style.top = qTop + 'px';
    quickBar.style.left = qLeft + 'px';
  }

  function select(key, isLayer) {
    if (state.editingEl) finishInlineEdit();
    state.selectedKey = key;
    state.selectedIsLayer = !!isLayer;
    updateSelectionBox();
    notifyParent('studio-selected', { props: getSelectedProps() });
  }

  function deselect() {
    if (state.editingEl) finishInlineEdit();
    state.selectedKey = null;
    state.selectedIsLayer = false;
    updateSelectionBox();
    notifyParent('studio-selected', { props: null });
  }

  function emitCanvasChange(syncField) {
    notifyParent('studio-canvas-change', { canvas: state.canvas, selected: getSelectedProps(), syncField: syncField || null });
  }

  function startInlineEdit(el) {
    if (!el || state.editMode !== 'canvas') return;
    state.editingEl = el;
    el.classList.add('ce-editing');
    el.setAttribute('contenteditable', 'true');
    el.focus();
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function finishInlineEdit() {
    var el = state.editingEl;
    if (!el) return;
    state.editingEl = null;
    el.classList.remove('ce-editing');
    el.removeAttribute('contenteditable');
    var txt = el.innerText.trim();
    if (state.selectedIsLayer) {
      var ly = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
      if (ly) { ly.text = txt || 'Texto'; emitCanvasChange(); }
    } else if (state.selectedKey) {
      var ovs = state.canvas.overrides = state.canvas.overrides || {};
      var ov = ovs[state.selectedKey] = ovs[state.selectedKey] || {};
      ov.text = txt;
      el.dataset.ceTextApplied = '1';
      var syncField = state.selectedKey.indexOf('field:') === 0 ? { field: state.selectedKey.slice(6), value: txt } : null;
      emitCanvasChange(syncField);
    }
    updateSelectionBox();
  }

  /* ---------- Pointer Drag, Resize & Rotate ---------- */
  var drag = null;

  function showBadge(x, y, txt) {
    if (!badgeEl) return;
    badgeEl.textContent = txt;
    badgeEl.style.left = (x + 12) + 'px';
    badgeEl.style.top = (y - 26) + 'px';
    badgeEl.style.display = 'block';
  }
  function hideHelpers() {
    if (badgeEl) badgeEl.style.display = 'none';
    if (snapLine) snapLine.style.display = 'none';
  }

  function bindHandles() {
    boxEl.addEventListener('pointerdown', function (e) {
      var h = e.target.closest('.ce-handle');
      if (!h || !state.selectedKey) return;
      e.preventDefault(); e.stopPropagation();
      var el = findSelectedEl(); if (!el) return;
      var props = getSelectedProps();
      var r = el.getBoundingClientRect();
      drag = {
        mode: h.getAttribute('data-act'),
        sx: e.clientX, sy: e.clientY,
        cx: r.left + r.width / 2, cy: r.top + r.height / 2,
        startSize: props.fontSize || 18,
        startW: props.w || r.width,
        startRot: props.rotate || 0
      };
      h.setPointerCapture(e.pointerId);
    });
  }

  function bindCanvasEvents() {
    if (!state.preview) return;
    ensureEditorChrome();

    quickBar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var q = b.getAttribute('data-q');
      if (q === 'edit') { startInlineEdit(findSelectedEl()); }
      else if (q === 'reset' && !state.selectedIsLayer && state.selectedKey) {
        delete (state.canvas.overrides || {})[state.selectedKey];
        applyCanvas(); emitCanvasChange();
      } else if (q === 'del' && state.selectedIsLayer) {
        state.canvas.layers = (state.canvas.layers || []).filter(function (x) { return x.id !== state.selectedKey; });
        deselect(); applyCanvas(); emitCanvasChange();
      } else if (q === 'dup' && state.selectedIsLayer) {
        var orig = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
        if (orig && state.canvas.layers.length < 30) {
          var copy = JSON.parse(JSON.stringify(orig));
          copy.id = 'ly-' + Date.now().toString(36);
          copy.y = (copy.y || 120) + 36;
          state.canvas.layers.push(copy);
          applyCanvas(); select(copy.id, true); emitCanvasChange();
        }
      }
    });

    document.addEventListener('pointerdown', function (e) {
      if (state.editMode !== 'canvas') return;
      if (e.target.closest('.ce-qbar') || e.target.closest('.ce-box')) return;
      if (state.editingEl && state.editingEl.contains(e.target)) return;
      var lyEl = e.target.closest('.ce-layer');
      var ceEl = lyEl ? null : e.target.closest('[data-ce]');
      var target = lyEl || ceEl;
      if (!target) { deselect(); return; }
      e.preventDefault();
      var key = lyEl ? lyEl.getAttribute('data-layer-id') : ceEl.getAttribute('data-ce');
      select(key, !!lyEl);
      var props = getSelectedProps();
      var hostRect = (ensureLayerHost() || document.body).getBoundingClientRect();
      drag = {
        mode: 'move',
        sx: e.clientX, sy: e.clientY,
        startX: props.x || 0, startY: props.y || 0,
        hostW: hostRect.width || window.innerWidth,
        moved: false
      };
    });

    document.addEventListener('pointermove', function (e) {
      if (!drag || !state.selectedKey) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (drag.mode === 'move') {
        if (!drag.moved && Math.hypot(dx, dy) < 3) return;
        drag.moved = true;
        if (state.selectedIsLayer) {
          var ly = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
          if (!ly) return;
          var nx = drag.startX + (dx / drag.hostW) * 100;
          var snapped = Math.abs(nx - 50) < 2.2;
          if (snapped) nx = 50;
          ly.x = Math.max(5, Math.min(95, Number(nx.toFixed(1))));
          ly.y = Math.max(0, Math.round(drag.startY + dy));
          if (snapLine) snapLine.style.display = snapped ? 'block' : 'none';
          showBadge(e.clientX, e.clientY, 'X: ' + Math.round(ly.x) + '% · Y: ' + ly.y + 'px');
        } else {
          var ovs = state.canvas.overrides = state.canvas.overrides || {};
          var ov = ovs[state.selectedKey] = ovs[state.selectedKey] || {};
          var nx2 = Math.round(drag.startX + dx);
          var snapped2 = Math.abs(nx2) <= 6;
          if (snapped2) nx2 = 0;
          ov.x = nx2;
          ov.y = Math.round(drag.startY + dy);
          if (snapLine) snapLine.style.display = snapped2 ? 'block' : 'none';
          showBadge(e.clientX, e.clientY, 'X: ' + ov.x + ' · Y: ' + ov.y);
        }
        applyCanvas();
      } else if (drag.mode === 'resize') {
        var newSize = Math.max(10, Math.min(96, Math.round(drag.startSize + (dx + dy) * 0.25)));
        if (state.selectedIsLayer) {
          var ly2 = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
          if (ly2) { ly2.fontSize = newSize; ly2.w = Math.max(80, Math.min(360, Math.round(drag.startW + dx))); }
        } else {
          var ov2 = (state.canvas.overrides = state.canvas.overrides || {})[state.selectedKey] = state.canvas.overrides[state.selectedKey] || {};
          ov2.fontSize = newSize;
        }
        showBadge(e.clientX, e.clientY, newSize + 'px');
        applyCanvas();
      } else if (drag.mode === 'rotate') {
        var ang = Math.round(Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180 / Math.PI + 90);
        if (Math.abs(ang) <= 4) ang = 0;
        if (state.selectedIsLayer) {
          var ly3 = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
          if (ly3) ly3.rotate = ang;
        } else {
          var ov3 = (state.canvas.overrides = state.canvas.overrides || {})[state.selectedKey] = state.canvas.overrides[state.selectedKey] || {};
          ov3.rotate = ang;
        }
        showBadge(e.clientX, e.clientY, ang + '°');
        applyCanvas();
      }
    });

    document.addEventListener('pointerup', function () {
      if (!drag) return;
      var didMove = drag.moved || drag.mode !== 'move';
      drag = null;
      hideHelpers();
      if (didMove) emitCanvasChange();
    });

    document.addEventListener('dblclick', function (e) {
      if (state.editMode !== 'canvas') return;
      var target = e.target.closest('.ce-layer') || e.target.closest('[data-ce]');
      if (!target) return;
      e.preventDefault();
      var isLayer = target.classList.contains('ce-layer');
      select(isLayer ? target.getAttribute('data-layer-id') : target.getAttribute('data-ce'), isLayer);
      startInlineEdit(target);
    });

    document.addEventListener('keydown', function (e) {
      if (state.editMode !== 'canvas') return;
      if (state.editingEl) {
        if (e.key === 'Escape') { e.preventDefault(); finishInlineEdit(); }
        return;
      }
      if (!state.selectedKey) return;
      var step = e.shiftKey ? 10 : 2;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) >= 0) {
        e.preventDefault();
        var dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        var dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        if (state.selectedIsLayer) {
          var ly = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
          if (ly) { ly.x = Math.max(5, Math.min(95, Number((ly.x + dx * 0.3).toFixed(1)))); ly.y = Math.max(0, ly.y + dy); }
        } else {
          var ov = (state.canvas.overrides = state.canvas.overrides || {})[state.selectedKey] = state.canvas.overrides[state.selectedKey] || {};
          ov.x = (ov.x || 0) + dx; ov.y = (ov.y || 0) + dy;
        }
        applyCanvas(); emitCanvasChange();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedIsLayer) {
        e.preventDefault();
        state.canvas.layers = (state.canvas.layers || []).filter(function (x) { return x.id !== state.selectedKey; });
        deselect(); applyCanvas(); emitCanvasChange();
      }
    });

    document.addEventListener('focusout', function (e) {
      if (state.editingEl && e.target === state.editingEl) finishInlineEdit();
    });

    window.addEventListener('scroll', function () { if (state.selectedKey) updateSelectionBox(); }, { passive: true });
    window.addEventListener('resize', function () { if (state.selectedKey) updateSelectionBox(); });

    window.addEventListener('message', function (ev) {
      if (ev.origin !== location.origin || !ev.data) return;
      var m = ev.data;
      if (m.type === 'studio-mode') {
        state.editMode = m.mode === 'canvas' ? 'canvas' : 'form';
        document.body.classList.toggle('ce-active', state.editMode === 'canvas');
        if (state.editMode !== 'canvas') deselect();
        else applyCanvas();
      } else if (m.type === 'studio-canvas') {
        state.canvas = m.canvas || { overrides: {}, layers: [] };
        applyCanvas();
        if (state.selectedKey) notifyParent('studio-selected', { props: getSelectedProps() });
      } else if (m.type === 'studio-patch') {
        if (!state.selectedKey || !m.patch) return;
        if (state.selectedIsLayer) {
          var ly = (state.canvas.layers || []).filter(function (x) { return x.id === state.selectedKey; })[0];
          if (ly) Object.assign(ly, m.patch);
        } else {
          var ovs = state.canvas.overrides = state.canvas.overrides || {};
          ovs[state.selectedKey] = Object.assign(ovs[state.selectedKey] || {}, m.patch);
        }
        applyCanvas(); emitCanvasChange();
      } else if (m.type === 'studio-add-layer' && m.layer) {
        state.canvas.layers = state.canvas.layers || [];
        var lyNew = Object.assign({ y: Math.max(80, Math.round(window.scrollY + 180)) }, m.layer);
        state.canvas.layers.push(lyNew);
        applyCanvas(); select(lyNew.id, true); emitCanvasChange();
      } else if (m.type === 'studio-select-layer') {
        select(m.id, true);
        var target = findSelectedEl();
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (m.type === 'studio-reset-all') {
        state.canvas = { overrides: {}, layers: [] };
        deselect(); applyCanvas(); emitCanvasChange();
      }
    });
  }

  window.CanvasRuntime = {
    sync: function (canvas, preview) {
      state.canvas = canvas || { overrides: {}, layers: [] };
      if (preview && !state.preview) {
        state.preview = true;
        bindCanvasEvents();
      }
      applyCanvas();
    }
  };

  // Auto-init for exact templates (where window.__CANVAS_INIT__ is injected by lib/exact.js)
  if (window.__CANVAS_INIT__) {
    state.isExact = !!window.__CANVAS_INIT__.isExact;
    state.canvas = window.__CANVAS_INIT__.canvas || { overrides: {}, layers: [] };
    state.preview = !!window.__CANVAS_INIT__.preview;
    var boot = function () {
      if (state.preview) {
        bindCanvasEvents();
        notifyParent('ready');
      }
      applyCanvas();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
