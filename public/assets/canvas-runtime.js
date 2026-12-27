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
    editingEl: null,
    slug: '',
    gifts: null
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
      '.ce-qbar button.del{color:#fda4af}',
      '.ce-gfab{position:fixed;left:16px;bottom:18px;z-index:880;display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:linear-gradient(135deg,#1e293b,#334155);color:#fff;font:600 13.5px/1 system-ui,sans-serif;box-shadow:0 10px 26px rgba(15,23,42,.32);cursor:pointer;transition:transform .15s}',
      '.ce-gfab:hover{transform:translateY(-2px)}',
      '.ce-gsec{margin:24px auto 30px;max-width:340px;padding:20px 18px;border-radius:18px;background:rgba(255,255,255,.94);border:1px solid rgba(184,137,45,.35);box-shadow:0 10px 30px rgba(15,23,42,.12);text-align:center;color:#1e293b;font-family:system-ui,sans-serif;position:relative;z-index:20}',
      '.ce-gsec h3{margin:0 0 6px;font-size:1.15rem;color:#0f172a}',
      '.ce-gsec p{margin:0 0 12px;font-size:.86rem;color:#475569;line-height:1.45}',
      '.ce-gsec button{padding:10px 20px;border-radius:999px;border:0;background:linear-gradient(135deg,#b8892d,#d4a442);color:#fff;font:600 13.5px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(184,137,45,.3)}',
      '.ce-gmod{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif}',
      '.ce-gmod-in{width:100%;max-width:420px;max-height:86vh;display:flex;flex-direction:column;background:#fff;color:#0f172a;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35)}',
      '.ce-gmod-hd{padding:14px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between}',
      '.ce-gmod-hd b{font-size:1rem}',
      '.ce-gmod-hd button{border:0;background:#f1f5f9;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:1rem}',
      '.ce-gmod-bd{padding:14px 16px;overflow-y:auto;flex:1}',
      '.ce-gcard{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:10px;background:#f8fafc}',
      '.ce-gcard img{width:54px;height:54px;border-radius:10px;object-fit:cover;flex-shrink:0;background:#e2e8f0}',
      '.ce-gcard .gi{flex:1;min-width:0;text-align:left}',
      '.ce-gcard .gi b{display:block;font-size:.9rem;color:#0f172a}',
      '.ce-gcard .gi small{display:block;font-size:.78rem;color:#64748b;margin-top:2px}',
      '.ce-gcard .gb{padding:7px 12px;border-radius:8px;border:0;background:#4f46e5;color:#fff;font-size:.78rem;font-weight:600;cursor:pointer;flex-shrink:0}'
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

  var BLOCK_SEL = 'img.couple, .count, .acts, .pl, .cal, .rib, .crest, .photo-wrap';
  function isBlockObj(el) { return !!(el && el.matches && el.matches(BLOCK_SEL)); }

  function tagEditableElements() {
    var root = getCardRoot();
    if (!root) return;
    var candidates = root.querySelectorAll(BLOCK_SEL + ', h1, h2, h3, p, .eyebrow, .kicker, .names, .invite, .quote, .thanks, .date, .fam-title, .label, .tx, .sc');
    var idx = 0;
    candidates.forEach(function (el) {
      if (el.closest('.ce-layer-host') || el.closest('.ce-gsec') || el.closest('.ce-gmod')) return;
      if (!isBlockObj(el) && (el.closest('button') || el.closest('form') || el.closest('a') || el.closest('.actions') || el.closest('.acts') || el.closest('.pl') || el.closest('.cal'))) return;
      if (el.closest('[data-ce]') && el.closest('[data-ce]') !== el) return;
      if (!isBlockObj(el) && (!el.textContent || !el.textContent.trim())) return;
      if (!el.getAttribute('data-ce')) {
        el.setAttribute('data-ce', 'el-' + idx);
      }
      idx++;
    });
  }

  function applyOverrideToEl(el, ov) {
    if (!ov) {
      el.style.display = '';
      el.style.translate = '';
      el.style.rotate = '';
      el.style.scale = '';
      el.style.fontSize = '';
      el.style.color = '';
      el.style.backgroundColor = '';
      el.style.fontFamily = '';
      el.style.textAlign = '';
      el.style.fontWeight = '';
      el.style.fontStyle = '';
      el.style.letterSpacing = '';
      el.style.opacity = '';
      if (el.dataset.cePosAdded === '1') { el.style.position = ''; delete el.dataset.cePosAdded; }
      if (el.dataset.ceZAdded === '1') { el.style.zIndex = ''; delete el.dataset.ceZAdded; }
      return;
    }
    if (ov.hidden) {
      el.style.display = 'none';
      return;
    }
    el.style.display = '';
    el.style.translate = (ov.x || ov.y) ? ((ov.x || 0) + 'px ' + (ov.y || 0) + 'px') : '';
    el.style.rotate = ov.rotate ? (ov.rotate + 'deg') : '';
    el.style.scale = (ov.scale && ov.scale !== 1) ? String(ov.scale) : '';
    if (ov.x || ov.y || ov.rotate) {
      if (getComputedStyle(el).position === 'static') {
        el.style.position = 'relative';
        el.dataset.cePosAdded = '1';
      }
      if (!el.style.zIndex) { el.style.zIndex = '12'; el.dataset.ceZAdded = '1'; }
    } else {
      if (el.dataset.cePosAdded === '1') { el.style.position = ''; delete el.dataset.cePosAdded; }
      if (el.dataset.ceZAdded === '1') { el.style.zIndex = ''; delete el.dataset.ceZAdded; }
    }
    el.style.fontSize = ov.fontSize ? ov.fontSize + 'px' : '';
    el.style.color = ov.color || '';
    el.style.backgroundColor = ov.bgColor || '';
    el.style.fontFamily = ov.fontFamily && FONT_MAP[ov.fontFamily] ? FONT_MAP[ov.fontFamily] : '';
    el.style.textAlign = ov.align || '';
    el.style.fontWeight = ov.fontWeight || '';
    el.style.fontStyle = ov.fontStyle || '';
    el.style.letterSpacing = ov.letterSpacing != null && ov.letterSpacing !== 0 ? ov.letterSpacing + 'px' : '';
    el.style.opacity = ov.opacity != null && ov.opacity < 1 ? String(ov.opacity) : '';
    if (typeof ov.text === 'string' && ov.text.length && state.editingEl !== el && !isBlockObj(el)) {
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
    var canEditTxt = state.selectedIsLayer || !isBlockObj(el);
    var qHtml = canEditTxt ? '<button type="button" data-q="edit">✎ Editar</button>' : '';
    if (state.selectedIsLayer) {
      qHtml += '<button type="button" data-q="dup">⧉ Duplicar</button><button type="button" class="del" data-q="del">✕ Eliminar</button>';
    } else {
      qHtml += '<button type="button" data-q="reset">↺ Restablecer</button><button type="button" class="del" data-q="hide">✕ Eliminar</button>';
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
      } else if (q === 'hide' && !state.selectedIsLayer && state.selectedKey) {
        var ovsH = state.canvas.overrides = state.canvas.overrides || {};
        ovsH[state.selectedKey] = Object.assign(ovsH[state.selectedKey] || {}, { hidden: true });
        deselect(); applyCanvas(); emitCanvasChange();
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
      if (isLayer || !isBlockObj(target)) startInlineEdit(target);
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
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (state.selectedIsLayer) {
          state.canvas.layers = (state.canvas.layers || []).filter(function (x) { return x.id !== state.selectedKey; });
        } else {
          var ovsK = state.canvas.overrides = state.canvas.overrides || {};
          ovsK[state.selectedKey] = Object.assign(ovsK[state.selectedKey] || {}, { hidden: true });
        }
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
      } else if (m.type === 'studio-gifts') {
        state.gifts = m.gifts || null;
        if (m.slug) state.slug = m.slug;
        renderGiftWidget();

      } else if (m.type === 'studio-reset-all') {
        state.canvas = { overrides: {}, layers: [] };
        deselect(); applyCanvas(); emitCanvasChange();
      }
    });
  }


  /* ---------- Módulo Universal Insertable: Mesa de Regalos ---------- */
  var giftFabEl = null, giftSecEl = null, giftModEl = null;
  function escH(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function openGiftModal() {
    if (giftModEl) giftModEl.remove();
    var g = state.gifts || {};
    giftModEl = document.createElement('div');
    giftModEl.className = 'ce-gmod';
    giftModEl.innerHTML = '<div class="ce-gmod-in"><div class="ce-gmod-hd"><b>🎁 ' + escH(g.widgetLabel || 'Mesa de regalos') + '</b><button type="button" id="ceGClose">✕</button></div><div class="ce-gmod-bd" id="ceGBody"><p style="color:#64748b;font-size:.86rem;text-align:center">Cargando regalos…</p></div></div>';
    document.body.appendChild(giftModEl);
    giftModEl.addEventListener('click', function (e) { if (e.target === giftModEl) { giftModEl.remove(); giftModEl = null; } });
    giftModEl.querySelector('#ceGClose').onclick = function () { giftModEl.remove(); giftModEl = null; };
    loadGiftList();
  }

  function loadGiftList() {
    var bd = giftModEl && giftModEl.querySelector('#ceGBody');
    if (!bd) return;
    var g = state.gifts || {};
    var topHtml = '';
    if (g.note) topHtml += '<p style="margin:0 0 12px;font-size:.86rem;color:#475569;text-align:center">' + escH(g.note) + '</p>';
    if (g.qrUrl) topHtml += '<div style="text-align:center;margin-bottom:14px;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px"><img src="' + escH(g.qrUrl) + '" alt="QR" style="width:150px;max-width:100%;border-radius:10px;display:block;margin:0 auto">' + (g.qrNote ? '<small style="display:block;margin-top:6px;color:#475569;font-size:.8rem">' + escH(g.qrNote) + '</small>' : '') + '</div>';
    if (!state.slug) { bd.innerHTML = topHtml + '<p style="text-align:center;color:#64748b;font-size:.85rem">Guarda la tarjeta para ver la lista de regalos.</p>'; return; }
    fetch('/api/gifts?c=' + encodeURIComponent(state.slug)).then(function (r) { return r.json(); }).then(function (d) {
      var list = (d && d.gifts) || [];
      if (!list.length) {
        bd.innerHTML = topHtml + '<p style="text-align:center;color:#64748b;font-size:.85rem;padding:12px 0">Aún no hay regalos en la lista. Agrégalos desde «Administrar lista de regalos» en el panel.</p>';
        return;
      }
      bd.innerHTML = topHtml + '<div id="ceGMsg" style="font-size:.84rem;margin-bottom:10px;text-align:center;font-weight:600"></div>' + list.map(function (it) {
        var img = it.image ? '<img src="' + escH(it.image) + '" alt="">' : '<div style="width:54px;height:54px;border-radius:10px;background:#eef2ff;display:grid;place-items:center;font-size:1.4rem;flex-shrink:0">🎁</div>';
        return '<div class="ce-gcard">' + img + '<div class="gi"><b>' + escH(it.title) + '</b>' + (it.note ? '<small>' + escH(it.note) + '</small>' : '') + (it.url ? '<a href="' + escH(it.url) + '" target="_blank" rel="noopener" style="font-size:.76rem;color:#4f46e5">Ver referencia ↗</a>' : '') + '</div><button type="button" class="gb" data-claim="' + it.id + '" data-title="' + escH(it.title) + '">Elegir</button></div>';
      }).join('');
      bd.querySelectorAll('[data-claim]').forEach(function (b) {
        b.onclick = function () {
          if (state.preview) { bd.querySelector('#ceGMsg').style.color = '#d97706'; bd.querySelector('#ceGMsg').textContent = 'Vista previa: los invitados confirmarán su regalo aquí.'; return; }
          var nm = prompt('Escribe tu nombre y apellido para apartar «' + b.getAttribute('data-title') + '»:');
          if (!nm || nm.trim().length < 2) return;
          b.disabled = true; b.textContent = '…';
          fetch('/api/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ c: state.slug, id: +b.getAttribute('data-claim'), name: nm.trim() }) })
            .then(function (r) { return r.json().then(function (x) { return { ok: r.ok, x: x }; }); })
            .then(function (res) {
              var msg = bd.querySelector('#ceGMsg');
              msg.style.color = res.ok ? '#059669' : '#e11d48';
              msg.textContent = res.ok ? '¡Gracias! Anotamos tu regalo: ' + b.getAttribute('data-title') : (res.x.error || 'No se pudo guardar');
              b.disabled = false; b.textContent = 'Elegir';
            }).catch(function () { b.disabled = false; b.textContent = 'Elegir'; });
        };
      });
    }).catch(function () { bd.innerHTML = topHtml + '<p style="text-align:center;color:#e11d48;font-size:.84rem">No se pudo cargar la mesa de regalos.</p>'; });
  }

  function renderGiftWidget() {
    if (giftFabEl) { giftFabEl.remove(); giftFabEl = null; }
    if (giftSecEl) { giftSecEl.remove(); giftSecEl = null; }
    var g = state.gifts;
    if (!g || !g.widget) return;
    ensureStyles();
    var lbl = g.widgetLabel || 'Mesa de regalos';
    if (g.widgetStyle === 'section') {
      var root = getCardRoot() || document.body;
      giftSecEl = document.createElement('div');
      giftSecEl.className = 'ce-gsec';
      giftSecEl.innerHTML = '<h3>🎁 ' + escH(lbl) + '</h3>' + (g.note ? '<p>' + escH(g.note) + '</p>' : '') +
        (g.qrUrl ? '<img src="' + escH(g.qrUrl) + '" alt="QR" style="width:120px;border-radius:10px;margin:0 auto 10px;display:block">' : '') +
        '<button type="button">Ver mesa de regalos</button>';
      giftSecEl.querySelector('button').onclick = openGiftModal;
      root.appendChild(giftSecEl);
    } else {
      giftFabEl = document.createElement('button');
      giftFabEl.type = 'button';
      giftFabEl.className = 'ce-gfab';
      giftFabEl.innerHTML = '<span>🎁</span><span>' + escH(lbl) + '</span>';
      giftFabEl.onclick = openGiftModal;
      document.body.appendChild(giftFabEl);
    }
  }

  window.CanvasRuntime = {
    sync: function (canvas, preview, extra) {
      state.canvas = canvas || { overrides: {}, layers: [] };
      if (extra) {
        if (extra.slug) state.slug = extra.slug;
        if (extra.gifts !== undefined) state.gifts = extra.gifts;
      }
      if (preview && !state.preview) {
        state.preview = true;
        bindCanvasEvents();
      }
      applyCanvas();
      renderGiftWidget();
    }
  };

  // Auto-init for exact templates (where window.__CANVAS_INIT__ is injected by lib/exact.js)
  if (window.__CANVAS_INIT__) {
    state.isExact = !!window.__CANVAS_INIT__.isExact;
    state.canvas = window.__CANVAS_INIT__.canvas || { overrides: {}, layers: [] };
    state.preview = !!window.__CANVAS_INIT__.preview;
    state.slug = window.__CANVAS_INIT__.slug || '';
    state.gifts = window.__CANVAS_INIT__.gifts || null;
    var boot = function () {
      if (state.preview) {
        bindCanvasEvents();
        notifyParent('ready');
      }
      applyCanvas();
      renderGiftWidget();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
