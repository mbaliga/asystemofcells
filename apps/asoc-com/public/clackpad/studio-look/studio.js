/* The asystemofcells look for Clackpad Studio and the list of every setting. Loaded after each page's own script, it replaces the
   functions that draw controls and leaves alone the ones that keep, open and save settings. A setting the Clackpad repo adds later
   turns up here by itself, with the name it was given there. Styles: studio.css. Put in place by scripts/clackpad-studio-look.mjs. */
(function () {
  'use strict';
  var D = document, W = window, STUDIO = typeof W.renderActivePanel === 'function';
  var q = function (s, r) { return (r || D).querySelector(s); }, qq = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  function mk(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text) { var b = mk('button', cls, text); b.type = 'button'; return b; }
  var lum = function (h) { var n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  var hex = function (v) { return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : ''; };

  /* ---------- the i that holds the small print ---------- */
  function info(label, text) { var s = mk('span', 'i'), b = btn('', 'i'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', label); s.append(b, mk('span', '', text)); return s; }
  function shut(but) { qq('.i>button[aria-expanded=true]').forEach(function (b) { if (b !== but) b.setAttribute('aria-expanded', 'false'); }); }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.i>button'); shut(b); if (!b) return;
    var open = b.getAttribute('aria-expanded') !== 'true', t = b.nextElementSibling; b.setAttribute('aria-expanded', open); if (!open) return;
    t.style.marginLeft = ''; var r = t.getBoundingClientRect(), w = D.documentElement.clientWidth, d = r.left < 12 ? 12 - r.left : r.right > w - 12 ? w - 12 - r.right : 0; if (d) t.style.marginLeft = 2 * d + 'px'; // centered on the i, so a nudge counts half
    t.classList.toggle('under', r.top < 8);
  });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });

  /* ---------- controls: each gets the setting's own value and a function that keeps a new one ---------- */
  // small drawings, so a choice shows what it does
  var CAP = '<b class="mini">A</b>';
  var grid = function (off) { var s = ''; [0, 1, 2].forEach(function (r) { for (var c = 0; c < 5; c++) s += '<rect x="' + (2 + c * 9 + off[r]) + '" y="' + (2 + r * 9) + '" width="7" height="7" rx="1.6"/>'; }); return '<svg class="mini-g" viewBox="0 0 54 30" aria-hidden="true">' + s + '</svg>'; };
  var MINI = {
    layout_geometry: { staggered: grid([0, 3, 6]), ortho: grid([3, 3, 3]), custom: '<svg class="mini-g" viewBox="0 0 54 30" aria-hidden="true"><rect x="5" y="2" width="7" height="7" rx="1.6"/><rect x="14" y="2" width="7" height="7" rx="1.6"/><rect x="32" y="2" width="7" height="7" rx="1.6"/><rect x="41" y="2" width="7" height="7" rx="1.6"/><rect x="5" y="11" width="7" height="7" rx="1.6"/><rect x="41" y="11" width="7" height="7" rx="1.6"/><path d="M27 14v12M21 20h12"/></svg>' },
    key_style: function (v) { return '<b class="mini s-' + v + '">A</b>'; },
    legend_style: { printed: CAP, blank: '<b class="mini"></b>', braille: '<b class="mini dots"></b>', stealth: '<b class="mini faint">A</b>' }
  };
  var WORDS = { 'H-Scroll': 'Sideways', 'V-Scroll': 'Up and down', 'H-Fixed': 'Fixed', 'Icon + Text': 'Both', 'Icon Only': 'Pictures', 'Text Only': 'Words' };

  /** One of a few: cells that share their walls. opts [{value,label,swatch?}] */
  function choice(name, opts, get, set, key) {
    var g = mk('div', 'cells'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); var m = MINI[key];
    opts.forEach(function (o) {
      var b = btn('', ''), pic = typeof m === 'function' ? m(o.value) : m && m[o.value]; b.dataset.v = o.value;
      if (pic) { b.innerHTML = pic; b.classList.add('pic'); }
      b.append(mk('span', '', WORDS[o.label] || o.label));
      if (hex(o.swatch)) { b.dataset.fill = o.swatch; b.classList.add('dye'); b.style.color = lum(o.swatch) > .55 ? '#0F1013' : '#fff'; }
      b.addEventListener('click', function () { set(o.value); paint(); }); g.append(b);
    });
    function paint() { qq('button', g).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === String(get()))); }); }
    paint(); return g;
  }
  /** A color: cells of the color itself, and one that opens the full picker. */
  function color(name, opts, get, set) {
    var w = mk('div', 'dyes'), g = mk('div', 'cells'), now = mk('span', 'now'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
    opts.forEach(function (o) {
      var b = btn('dye', ''), h = hex(o.value); b.dataset.v = o.value; b.title = o.label; b.setAttribute('aria-label', o.label);
      if (h) { b.dataset.fill = h; b.style.color = lum(h) > .55 ? '#0F1013' : '#fff'; } else b.append(mk('span', '', /follow/i.test(o.label) ? 'Same as glow' : o.label));
      if (h) b.append(mk('i', 'nuc')); b.addEventListener('click', function () { set(o.value); paint(); }); g.append(b);
    });
    var l = mk('label', 'dye own'), inp = mk('input'), plus = mk('i', 'nuc'); inp.type = 'color'; inp.setAttribute('aria-label', name + ', your own color'); l.title = 'Your own color'; l.append(plus, inp); g.append(l);
    inp.addEventListener('input', function () { set(inp.value); paint(); });
    function paint() {
      var v = String(get() || ''), hit = opts.filter(function (o) { return String(o.value).toLowerCase() === v.toLowerCase(); })[0], own = !hit && hex(v);
      qq('button', g).forEach(function (b) { b.setAttribute('aria-pressed', String(!!hit && b.dataset.v === hit.value)); });
      if (hex(v)) inp.value = v.toLowerCase(); if (own) { l.dataset.fill = own; l.style.color = lum(own) > .55 ? '#0F1013' : '#fff'; } else { delete l.dataset.fill; l.style.color = ''; }
      l.classList.toggle('mine', !!own); l.setAttribute('aria-current', String(!!own)); now.textContent = hit ? (/follow/i.test(hit.label) ? 'Same as glow' : hit.label) : own ? own.toUpperCase() : '';
    }
    paint(); w.append(g, now); return w;
  }
  function onoff(get, set) { var l = mk('label', 'switch'), i = mk('input'), t = mk('span', 'track'); i.type = 'checkbox'; i.checked = !!get(); t.append(mk('span', 'knob')); l.append(i, t); i.addEventListener('change', function () { set(i.checked); }); return l; }
  /** The plain Hyle slider; field.js draws it and adds the number you can drag or type. */
  function slider(get, set, min, max, step) {
    var l = mk('label', 'cf'), i = mk('input'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = get(); i.dataset.cells = '';
    i.addEventListener('input', function () { set(parseFloat(i.value)); }); l.append(mk('span', 'cf-l'), i); return l;
  }
  function named(row, ctl, text) { // the control says its own name
    if (ctl.matches('.cf')) { q('.cf-l', ctl).textContent = text; row.classList.add('bare'); return; }
    var i = q('.switch input', ctl.matches('.switch') ? ctl.parentNode || ctl : ctl) || (ctl.matches('.switch') ? q('input', ctl) : null); if (i) i.setAttribute('aria-label', text);
  }

  /* number boxes: press and drag sideways, as in Figma */
  function scrub(root) { qq('input[type=number]:not([data-scrub])', root).forEach(function (i) { i.dataset.scrub = ''; if (W.CellsField) W.CellsField.box(i); }); }

  if (!STUDIO) return list();

  /* ================= Studio ================= */
  var HEAD = {
    'Case Colorway': ['Case'], 'Fret Colorway': ['Frets', 'The metal bars between the rows of keys.'], 'Glyph Colors': ['What is printed on the keys'],
    'Grid Geometry': ['How the keys line up'], 'Grid Editor (Custom)': ['Draw your own grid', 'Set the number of rows and columns. Tap a letter, then the place where it goes. Tap a placed letter to pick it up again. The grid can be used once all 26 letters have a place.'],
    'Key Style': ['Key shape'], 'Legend Style': ['Letters on the keys'], 'Shape & Size': ['Size'], 'Board Lighting': ['Backlight'], 'Space Bar Animation': ['Space bar'],
    'Primary Glyph Effect': ['Letter effect'], 'Alt Glyph Effect': ['Corner symbol effect'], 'Reduced Motion': ['Motion'],
    'Chin': ['Chin', 'The strip under the keys.'], 'Chin Text': ['Words on the chin'], 'Chin Background / Wallpaper': ['Picture on the chin', 'Only the chin can hold a picture today, not the whole keyboard.'], 'Chin Stickers': ['Stickers', 'Drag a sticker along the chin, or change its numbers. Across and down go from 0 to 1.'],
    'Function Row': ['Top row', 'The row of small keys above the letters. Tap one to move it or take it off. Fn is drawn by the installed app, so the keyboard above leaves a gap for it.'], 'Tools Panel Nav': ['Tools menu'],
    'Text Snippets': ['Snippets', 'Type the short form and Clackpad writes out the long one. A snippet is kept once both sides are filled in.'],
    'App Profiles (Per-App Glow Colour)': ['A glow for each app', 'The keyboard glows in this color while that app is open. Part of the app’s package name is enough: whatsapp finds com.whatsapp. The keyboard above cannot show it.'],
    'Profiles': ['Your keyboards', 'Each one is a full set of settings, kept in this browser. The one in use is the one you see, change and save.'], 'Layers': ['Layers']
  };
  var NAME = {
    colorway: '', fret_colorway: '', layout_geometry: '', key_style: '', legend_style: '', space_anim: '', primary_effect: '', alt_effect: '', reduced_motion: 'Keep animations still',
    primary_color: 'Letters', glow_color: 'Glow', alt_color: 'Corner symbols', glyph_bright: 'Brightness', key_h: 'Key height', cap_size: 'Key size', row_gap: 'Space between rows, without frets', fret_h: 'Fret height', caps_on_keys: 'Capital letters', rails_on: 'Side rails',
    key_light_effect: 'Effect', key_light_color: 'Color', chin_on: 'Show the chin', chin_mode: 'What it shows', chin_h: 'Height', nav_label_mode: 'Labels', nav_bar_layout: 'How it scrolls'
  };
  var say = function (key) { return NAME[key] || (HEAD[SECT[key]] || [])[0] || key; }, SECT = { colorway: 'Case Colorway', fret_colorway: 'Fret Colorway', layout_geometry: 'Grid Geometry', key_style: 'Key Style', legend_style: 'Legend Style', space_anim: 'Space Bar Animation', primary_effect: 'Primary Glyph Effect', alt_effect: 'Alt Glyph Effect' };
  var bind = function (key) { return [function () { return val(key); }, function (v) { setVal(key, v); }]; };

  W.pickerRow = function (key, opts, more) { var b = bind(key); return choice(say(key), opts, b[0], function (v) { b[1](v); if (more && more.onPick) more.onPick(v); }, key); };
  W.colorSwatchRow = function (key, opts) { var b = bind(key); return color(say(key), opts, b[0], b[1]); };
  W.toggleRow = function (key) { var b = bind(key); return onoff(b[0], b[1]); };
  W.sliderRow = function (key, min, max, step) { var b = bind(key); return slider(b[0], b[1], min, max, step); };
  W.fieldRow = function (label, key, ctl) {
    var text = key in NAME ? NAME[key] : label, r = mk('div', 'row'); r.dataset.key = key || ''; if (text && !ctl.matches('.cf')) r.append(mk('div', 'lbl', text)); var c = mk('div', 'ctl'); c.append(ctl); r.append(c);
    named(r, ctl, text || label); if (ctl.matches('.switch')) r.classList.add('flip'); return r;
  };
  W.section = function (title, kids) {
    var h = HEAD[title] || [title], s = mk('section', 'section'), head = mk('div', 'section-head'), t = mk('h2', '', h[0]), body = mk('div', 'section-body'), note = h[1];
    kids.forEach(function (k) { if (k.matches && k.matches('p.field-note')) { note = note || k.textContent; return; } body.append(k); });
    head.append(t); if (note) t.append(info('About: ' + h[0], note)); s.setAttribute('aria-label', h[0]); s.dataset.title = title;
    if (title === 'Grid Editor (Custom)') { // out of the way until it is wanted
      var d = mk('details', 'fold'), sum = mk('summary', '', h[0]); d.open = val('layout_geometry') === 'custom'; d.append(sum, body); var tip = mk('p', 'hint', h[1]); body.prepend(tip); s.append(d); s.classList.add('wide'); return s;
    }
    s.append(head, body); if (/Layers|Function Row|Snippets|App Profiles|Profiles|Stickers/.test(title)) s.classList.add('wide'); return s;
  };

  /* ---------- the top row: tap a key, then move it or take it off ---------- */
  var KEYS = { shift: '⇧', sym: '?123', emoji: '☺', tools: 'tools', clip: 'clip', hand: 'one hand', punct: '. ,', ctrl: 'ctrl', alt: 'alt', collapse: 'hide', pad: 'trackpad', blank: '', fn: 'Fn' },
    SAID = { shift: 'Shift', sym: 'Symbols', emoji: 'Emoji', tools: 'Tools', clip: 'Clipboard', hand: 'One hand', punct: 'Punctuation', ctrl: 'Ctrl', alt: 'Alt', collapse: 'Hide the keyboard', pad: 'Trackpad', blank: 'Empty space', fn: 'Fn keys',
      gif: 'GIFs', ai: 'AI', xform: 'Transform', macro: 'Macros', sticker: 'Stickers', voice: 'Dictation', sign: 'Signature', pwgen: 'Password maker', define: 'Dictionary', jot: 'Notes' };
  // the app draws more keys than Studio's own list has: those above are known, and Fn, which is there from the start, can be put back
  var KNOWN = ROW_ITEM_TOKENS.concat(Object.keys(SAID)), OFFER = ROW_ITEM_TOKENS.concat('fn');
  W.buildRowItemsEditor = function () {
    var w = mk('div', 'toprow'), strip = mk('div', 'strip'), acts = mk('div', 'acts'), add = mk('div', 'caps'), warn = mk('p', 'hint warn'), sel = -1, from = -1;
    var said = function (t) { return SAID[t] || t; }, list = function () { return String(val('row_items') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); };
    var keep = function (a) { setVal('row_items', ClackpadFieldMap.SPECIAL_CODECS.rowItems.cfgToPref(a)); };
    strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Top row, left to right'); warn.setAttribute('role', 'status');
    function move(a, b) { var l = list(); if (b < 0 || b >= l.length) return; l.splice(b, 0, l.splice(a, 1)[0]); sel = b; keep(l); paint(b); }
    function paint(focus) {
      var l = list(), bad = l.filter(function (t) { return KNOWN.indexOf(t) < 0; }); if (sel >= l.length) sel = l.length - 1;
      strip.replaceChildren(); l.forEach(function (t, i) {
        var known = KNOWN.indexOf(t) >= 0, b = btn('tk' + (known ? '' : ' bad'), t in KEYS ? KEYS[t] : (SAID[t] || t).toLowerCase()); b.setAttribute('aria-label', said(t) + ', ' + (i + 1) + ' of ' + l.length + (known ? '' : ', not a key Clackpad knows')); b.setAttribute('aria-pressed', String(i === sel)); b.title = said(t); b.draggable = true;
        b.addEventListener('click', function () { sel = sel === i ? -1 : i; paint(i); });
        b.addEventListener('keydown', function (e) { if (!/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault(); var n = i + (e.key === 'ArrowRight' ? 1 : -1); if (e.altKey || e.shiftKey) move(i, n); else if (strip.children[n]) strip.children[n].focus(); });
        b.addEventListener('dragstart', function (e) { from = i; if (e.dataTransfer) e.dataTransfer.setData('text/plain', t); b.classList.add('drag'); }); b.addEventListener('dragend', function () { b.classList.remove('drag'); from = -1; });
        b.addEventListener('dragover', function (e) { if (from >= 0) e.preventDefault(); }); b.addEventListener('drop', function (e) { e.preventDefault(); if (from >= 0 && from !== i) move(from, i); });
        strip.append(b);
      });
      acts.replaceChildren(); var a = function (text, off, fn) { var b = btn('btn', text); b.disabled = off; b.addEventListener('click', fn); acts.append(b); };
      if (sel >= 0) { acts.append(mk('span', 'who', said(l[sel]))); a('Move left', sel === 0, function () { move(sel, sel - 1); }); a('Move right', sel === l.length - 1, function () { move(sel, sel + 1); }); a('Take it off', false, function () { var i = sel; l.splice(i, 1); sel = -1; keep(l); paint(Math.min(i, l.length - 1)); }); }
      else acts.append(mk('span', 'who quiet', 'Tap a key to move it.'));
      add.replaceChildren(mk('span', 'lbl', 'Add')); OFFER.forEach(function (t) { if (t !== 'blank' && l.indexOf(t) >= 0) return; var b = btn('cap2', said(t)); b.setAttribute('aria-label', 'Add ' + said(t)); b.addEventListener('click', function () { var n = list(); n.push(t); sel = n.length - 1; keep(n); paint(sel); }); add.append(b); });
      warn.textContent = bad.length ? 'Clackpad does not know ' + bad.join(', ') + ' and will skip ' + (bad.length > 1 ? 'them' : 'it') + '. Tap to take ' + (bad.length > 1 ? 'them' : 'it') + ' off.' : ''; warn.hidden = !bad.length;
      if (focus != null && strip.children[focus]) strip.children[focus].focus({ preventScroll: true });
    }
    paint(); w.append(strip, acts, warn, add); return w;
  };

  /* ---------- Ctrl: the keyboard itself, each letter with its job written on it ---------- */
  var JOB = { none: 'Nothing', selectall: 'Select all', copy: 'Copy', paste: 'Paste', cut: 'Cut', undo: 'Undo', redo: 'Redo', hidekb: 'Hide the keyboard', emoji: 'Emoji', tools: 'Tools', onehand: 'One hand' }, SHORT = { selectall: 'all', hidekb: 'hide', onehand: 'hand' };
  var ctrl = { tier: 0, sel: 'c' };
  W.buildCtrlMapsPanel = function () {
    var T = [['ctrl_combos', 'ctrlCombos', CTRL_ACTIONS, 'Ctrl'], ['ctrl_shift_combos', 'ctrlShiftCombos', CTRL_SHIFT_ACTIONS, 'Ctrl and Shift']], w = mk('div', 'ctrl'), deck = mk('div', 'deck'), pick = mk('div', 'job');
    var map = function () { return ClackpadFieldMap.SPECIAL_CODECS[T[ctrl.tier][1]].prefToCfg(val(T[ctrl.tier][0])) || {}; };
    var tier = choice('Held key', T.map(function (t, i) { return { value: String(i), label: t[3] }; }), function () { return String(ctrl.tier); }, function (v) { ctrl.tier = +v; paint(); });
    deck.setAttribute('role', 'group');
    function paint(focus) {
      var m = map(), t = T[ctrl.tier]; deck.replaceChildren(); deck.setAttribute('aria-label', 'Letters with ' + t[3]);
      ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].forEach(function (row, r) {
        row.split('').forEach(function (ch, c) {
          var a = m[ch] || 'none', b = btn('kcap' + (c >= row.length / 2 ? ' r' : '') + (a === 'none' ? ' idle' : ' set') + (ctrl.sel === ch ? ' sel' : '')); b.style.gridRow = r + 1; b.style.gridColumn = [1, 2, 4][r] + c * 2 + ' / span 2';
          b.append(mk('span', 'km-main', ch.toUpperCase()), mk('span', 'km-cap', a === 'none' ? '' : SHORT[a] || (JOB[a] || a).toLowerCase())); b.dataset.k = ch; b.tabIndex = ctrl.sel === ch ? 0 : -1; b.setAttribute('aria-pressed', String(ctrl.sel === ch)); b.setAttribute('aria-label', ch.toUpperCase() + ': ' + (JOB[a] || a));
          b.addEventListener('click', function () { ctrl.sel = ch; paint(1); }); deck.append(b);
        });
      });
      var acts = t[2].slice(); if (m[ctrl.sel] && acts.indexOf(m[ctrl.sel]) < 0) acts.push(m[ctrl.sel]);
      pick.replaceChildren(mk('h3', '', t[3] + ' and ' + ctrl.sel.toUpperCase()), choice('What ' + t[3] + ' and ' + ctrl.sel.toUpperCase() + ' does', acts.map(function (a) { return { value: a, label: JOB[a] || a }; }), function () { return map()[ctrl.sel] || 'none'; }, function (a) { var n = map(); if (a === 'none') delete n[ctrl.sel]; else n[ctrl.sel] = a; setVal(t[0], ClackpadFieldMap.SPECIAL_CODECS[t[1]].cfgToPref(n)); label(a); }));
      if (focus) { var f = q('[data-k=' + ctrl.sel + ']', deck); if (f) f.focus({ preventScroll: true }); }
    }
    function label(a) { var b = q('[data-k=' + ctrl.sel + ']', deck); b.classList.toggle('idle', a === 'none'); b.classList.toggle('set', a !== 'none'); q('.km-cap', b).textContent = a === 'none' ? '' : SHORT[a] || (JOB[a] || a).toLowerCase(); b.setAttribute('aria-label', ctrl.sel.toUpperCase() + ': ' + (JOB[a] || a)); }
    deck.addEventListener('keydown', function (e) { // arrows walk the board, a letter jumps to its key
      var k = e.key.toLowerCase(), all = 'qwertyuiopasdfghjklzxcvbnm', i = all.indexOf(ctrl.sel), to = ''; if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === 'arrowright') to = all[i + 1]; else if (k === 'arrowleft') to = all[i - 1]; else if (k === 'arrowdown') to = i < 10 ? all[Math.min(18, i + 10)] : i < 19 ? all[Math.min(25, Math.max(19, i + 8))] : ''; else if (k === 'arrowup') to = i > 18 ? all[i - 8] : i > 9 ? all[i - 10] : ''; else if (/^[a-z]$/.test(k)) to = k; else return;
      e.preventDefault(); if (to) { ctrl.sel = to; paint(1); }
    });
    paint(); w.append(tier, deck, pick); var s = section('Ctrl', [w]); s.classList.add('wide'); return [s];
  };
  HEAD.Ctrl = ['Shortcuts', 'While Ctrl is held, or tapped once, a letter does the job written on it. Ctrl with Shift is a second set, empty until you fill it.'];

  /* ---------- sections, in three groups ---------- */
  var GROUPS = [['Look', ['colors', 'keys', 'lighting', 'chin', 'appprofiles']], ['Type', ['layers', 'toollayers', 'ctrlmaps', 'snippets']], ['Keep', ['profiles']]];
  var TAB = { colors: 'Color', keys: 'Keys', lighting: 'Light', chin: 'Chin', appprofiles: 'Apps', layers: 'Layers', toollayers: 'Top row', ctrlmaps: 'Ctrl', snippets: 'Snippets', profiles: 'Profiles' };
  var order = function () { var known = [].concat.apply([], GROUPS.map(function (g) { return g[1]; })), ids = TABS.map(function (t) { return t.id; }); GROUPS[1][1] = GROUPS[1][1].concat(ids.filter(function (i) { return known.indexOf(i) < 0; })); return [].concat.apply([], GROUPS.map(function (g) { return g[1]; })).filter(function (i) { return ids.indexOf(i) >= 0; }); };
  var IDS = order();
  function go(id, focus) { activeTab = id; try { history.replaceState(null, '', '#' + id); } catch (e) { /* a sandboxed page */ } renderTabs(); renderActivePanel(); if (focus) { var t = q('#tab-' + id); if (t) t.focus({ preventScroll: true }); } }
  W.renderTabs = function () {
    var bar = q('#tabbar'), had = bar.contains(D.activeElement); bar.replaceChildren(); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Studio sections');
    GROUPS.forEach(function (g) {
      var row = mk('div', 'grp'), h = mk('span', 'grp-h', g[0]); h.setAttribute('aria-hidden', 'true'); row.setAttribute('role', 'presentation'); row.append(h);
      g[1].forEach(function (id) {
        if (IDS.indexOf(id) < 0) return; var on = id === activeTab, b = btn('tabbtn' + (on ? ' on' : ''), TAB[id] || TABS.filter(function (t) { return t.id === id; })[0].label); b.id = 'tab-' + id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(on)); b.setAttribute('aria-controls', 'tabpanels'); b.tabIndex = on ? 0 : -1;
        b.addEventListener('click', function () { go(id); }); row.append(b); if (on && had) requestAnimationFrame(function () { b.focus({ preventScroll: true }); });
      }); bar.append(row);
    });
  };
  q('#tabbar').addEventListener('keydown', function (e) {
    var i = IDS.indexOf(activeTab), n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: IDS.length - 1 }[e.key]; if (n === undefined) return;
    e.preventDefault(); go(IDS[(n + IDS.length) % IDS.length], 1);
  });
  var panel = W.renderActivePanel, host = q('#tabpanels'), last = '';
  W.renderActivePanel = function () {
    panel(); host.setAttribute('role', 'tabpanel'); host.setAttribute('aria-labelledby', 'tab-' + activeTab); host.tabIndex = -1; D.body.dataset.tab = activeTab; dress();
    if (last && last !== activeTab) { var top = q('.work').getBoundingClientRect().top; if (top < 0 && window.scrollBy) scrollBy(0, top); } last = activeTab;
  };

  /* ---------- whatever a panel draws later is dressed as it appears ---------- */
  var CELL = [['Across', .01], ['Down', .01], ['Size', .1], ['Turn', 1]];
  var REWORD = [[/^Grid Geometry is set to Custom, but.*/, 'Nothing is saved yet, so the keyboard still uses the staggered rows. Save this grid to use it.'], [/^Not active yet.*/, 'Not in use. Save it to use it.'], [/^This grid is the ACTIVE layout\.?$/, 'This grid is in use.'],
    [/^No custom grid saved yet.*/, 'Draw your grid below and save it. Until then the rows stay staggered.'], [/^Holding "(.)" . click a cell to drop it\.$/, 'Now tap the place for $1.'], [/^No stickers yet.*/, 'No stickers yet.'], [/^No per-app glow colours yet\.$/, 'No apps yet.'], [/^Config downloaded\.$/, 'Saved. Open it on your phone under Settings, Backup & Restore, Load configuration from file.'], [/^Not a Clackpad config file\.$/, 'That is not a Clackpad settings file.']];
  function reword(t) { REWORD.some(function (r) { return r[0].test(t) && ((t = t.replace(r[0], r[1])), true); }); return t; }
  var toast = W.showToast; W.showToast = function (m, c) { toast(reword(String(m)), c); };
  function dress() {
    qq('.gridstate,p.field-note', host).forEach(function (e) { if (e.childElementCount) return; var n = reword(e.textContent); if (n !== e.textContent) e.textContent = n; });
    var own = !!q('.km-grid,.deck', host); if (own !== D.body.classList.contains('own-board')) { D.body.classList.toggle('own-board', own); if (!own) fit(); }
    qq('.sticker-row:not(.done)', host).forEach(function (r) { r.classList.add('done'); qq('input[type=number]', r).forEach(function (i, n) { var l = mk('label', 'nf'); i.before(l); l.append(mk('span', 'cf-l', CELL[n][0]), i); }); var x = q('.btn', r); if (x) { x.textContent = 'Remove'; } });
    qq('.gridsize-row label', host).forEach(function (l) { l.classList.add('nf'); });
    qq('.uploadbox:not([tabindex])', host).forEach(function (b) { b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Choose a picture for the chin'); b.addEventListener('keydown', function (e) { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } }); if (!b.classList.contains('has-image') && b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = 'Choose a picture'; });
    [['.snippet-row', ['Short form', 'What it writes']], ['.appprofile-row', ['Part of the app’s package name', 'Glow color']]].forEach(function (p) { qq(p[0], host).forEach(function (r) { qq('input', r).forEach(function (i, n) { if (!i.hasAttribute('aria-label')) i.setAttribute('aria-label', p[1][n]); }); }); });
    qq('.profile-item input[type=text]', host).forEach(function (i) { i.setAttribute('aria-label', 'Name of this keyboard'); });
    qq('.gridwrap>.field-note,.section[data-title="Chin Stickers"] .section-body>div>.field-note:first-child', host).forEach(function (p) { p.remove(); }); // their words are behind the i now
    qq('.lbl>.key', host).forEach(function (k) { var l = k.parentNode, r = l.parentNode, i = q('input', r); k.remove(); if (i && !i.hasAttribute('aria-label')) i.setAttribute('aria-label', l.textContent); if (r.parentNode.childElementCount === 1) l.remove(); }); // a row written by hand
    scrub(host);
  }
  new MutationObserver(dress).observe(host, { childList: true, subtree: true });

  /* ---------- the keyboard fills its place: as wide as the page allows, exactly as tall as it is ---------- */
  var work = q('.work');
  function fit() {
    try { var k = q('.cpfit .cpkb', kbFrame.contentDocument); if (!k || !k.offsetWidth || !k.offsetHeight) return; var r = (k.offsetHeight / k.offsetWidth).toFixed(4); if (work.style.getPropertyValue('--r') !== r) { work.style.setProperty('--r', r); setTimeout(function () { kbFrame.contentWindow.dispatchEvent(new Event('resize')); }, 60); } } catch (e) { /* still loading */ }
  }
  var push = W.pushConfigToPreview; W.pushConfigToPreview = function () { push(); setTimeout(fit, 50); setTimeout(fit, 420); };
  var tries = 0, wait = setInterval(function () { fit(); if (W.kbReady && ++tries > 3) { clearInterval(wait); try { ['click', 'touchend'].forEach(function (n) { kbFrame.contentWindow.addEventListener(n, function () { setTimeout(fit, 200); }, true); }); } catch (e) { /* no matter */ } } }, 300);
  addEventListener('resize', function () { setTimeout(fit, 80); });

  /* a link can open one section: …/layout-designer/#layers */
  var hash = function () { var id = location.hash.slice(1); if (IDS.indexOf(id) >= 0 && id !== activeTab) go(id); };
  if (IDS.indexOf(location.hash.slice(1)) >= 0) activeTab = location.hash.slice(1); addEventListener('hashchange', hash);
  q('.others a').addEventListener('click', function () { ClackpadProfiles.saveStore(); });
  renderApp();

  /* ================= the list of every setting ================= */
  function list() {
    W.buildRowControl = function (s, value, change) {
      var c = mk('div', 'ctl'), now = value, get = function () { return now; }, set = function (v) { now = v; change(v); }, e;
      if (s.kind === 'bool') { e = onoff(get, set); q('input', e).setAttribute('aria-label', s.label); }
      else if (s.kind === 'float') { e = slider(get, set, s.min, s.max, s.step); q('.cf-l', e).textContent = s.label; }
      else if (s.kind === 'color') e = color(s.label, s.opts || [], get, set);
      else { e = mk('select'); e.setAttribute('aria-label', s.label); (s.opts || []).forEach(function (o) { var p = mk('option', '', o.label); p.value = o.value; p.selected = o.value === value; e.append(p); }); e.addEventListener('change', function () { set(e.value); }); }
      c.dataset.kind = s.kind; c.append(e); return c;
    };
    new MutationObserver(tidy).observe(q('#sections'), { childList: true });
    function tidy() {
      qq('#sections h2,#sections .lbl,#sections option').forEach(function (e) { [].forEach.call(e.childNodes, function (n) { if (n.nodeType === 3 && /colour/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/olour/g, 'olor'); }); });
      qq('.row').forEach(function (r) { var k = q('.key', r), c = q('.ctl', r); if (k) { r.title = k.textContent; k.remove(); } if (c) { r.dataset.kind = c.dataset.kind; if (c.dataset.kind === 'bool') r.classList.add('flip'); if (c.dataset.kind === 'float') r.classList.add('bare'); } });
      qq('.section-head').forEach(function (h) { if (h.tabIndex !== 0) { h.tabIndex = 0; h.setAttribute('role', 'button'); h.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } }); h.addEventListener('click', function () { setTimeout(mark, 0); }); } });
      mark();
    }
    function mark() { qq('.section-head').forEach(function (h) { h.setAttribute('aria-expanded', String(!h.parentNode.classList.contains('collapsed'))); }); }
    renderAll(); tidy();
  }
})();
