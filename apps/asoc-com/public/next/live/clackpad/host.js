/* What the phone normally does for the keyboard: keep the text, move the cursor, buzz, play the key sound. */
(function () {
  window.FORCE_PORT = !/mode=landport/.test(location.search); var PAGE = /[?&]page/.test(location.search), LAND = !window.FORCE_PORT;
  var busy = 0, T = PAGE ? '' : 'A more intuitive keyboard, with natural gestures. ', c = T.length, a = c, undo = [], clip = '', clips = '[]';
  function say() { window.tell({ text: T, from: Math.min(a, c), to: Math.max(a, c), cur: c }); }
  function put(s) { undo.push([T, c]); if (undo.length > 80) undo.shift(); var i = Math.min(a, c), j = Math.max(a, c); T = T.slice(0, i) + s + T.slice(j); a = c = i + s.length; if (T.length > 220 && !busy) { var k = T.length - 220; T = T.slice(k); c = a = Math.max(0, c - k); } say(); }
  function step(d, w) { d = d > 0 ? 1 : -1; if (!w) return Math.max(0, Math.min(T.length, c + d)); var i = c; if (d < 0) { while (i > 0 && T[i - 1] === ' ') i--; while (i > 0 && T[i - 1] !== ' ') i--; } else { while (i < T.length && T[i] === ' ') i++; while (i < T.length && T[i] !== ' ') i++; } return i; }
  function go(i, keep) { c = i; if (!keep) a = c; say(); }
  function big(g) { return g && g !== 'char'; }
  // key sounds are the app's own recordings
  var ac = null, bufs = {}, snd = 'thock';
  function unlock() { if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); var S = window.CP_SOUNDS || {}; Object.keys(S).forEach(function (k) { var b = atob(S[k]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, function (f) { bufs[k] = f; }, function () {}); }); } if (ac.state !== 'running') ac.resume(); }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (e) { addEventListener(e, unlock, true); });
  function click(kind) { if (busy) return; if (ac && bufs[snd]) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[snd]; s.playbackRate.value = (kind === 'del' ? .86 : 1) * (.97 + Math.random() * .06); g.gain.value = .55; s.connect(g).connect(ac.destination); s.start(); } try { navigator.vibrate && navigator.vibrate(kind === 'key' ? 9 : 14); } catch (e) {} }
  var B = {
    typeKey: put, commitText: put, commitPastedText: put, pressEnter: function () { put('\n'); }, insertGif: function () {}, insertSticker: function () {},
    deleteBack: function () { if (a === c) a = Math.max(0, c - 1); put(''); }, deleteForward: function () { if (a === c) a = Math.min(T.length, c + 1); put(''); }, deleteWord: function () { a = step(-1, 1); put(''); }, deleteLine: function () { a = 0; c = T.length; put(''); }, clearField: function () { a = 0; c = T.length; put(''); }, restoreChar: function (s) { put(s || ''); },
    moveCursor: function (d) { go(step(d)); }, moveCursorBy: function (g, d) { go(step(d, big(g))); }, wordJump: function (d) { go(step(d, 1)); }, moveCursorVert: function (d) { go(d > 0 ? Math.min(T.length, c + 24) : Math.max(0, c - 24)); }, moveCursorLine: function (d) { go(d > 0 ? T.length : 0); },
    selectStart: function () { a = c; }, selectExtend: function (d) { go(step(d), 1); }, extendSelection: function (g, d) { go(step(d, big(g)), 1); }, selectAll: function () { a = 0; c = T.length; say(); }, selectWord: function () { a = step(-1, 1); c = a; c = step(1, 1); say(); }, selectLine: function () { a = 0; c = T.length; say(); }, selectParagraph: function () { a = 0; c = T.length; say(); },
    keyCombo: function (k) { var s = T.slice(Math.min(a, c), Math.max(a, c)); if (k === 'c' || k === 'copy') clip = s; else if (k === 'x' || k === 'cut') { clip = s; put(''); } else if (k === 'v' || k === 'paste') put(clip); else if (k === 'z' || k === 'undo') { var u = undo.pop(); if (u) { T = u[0]; a = c = u[1]; say(); } } else if (k === 'a' || k === 'selectall') B.selectAll(); },
    copyToClipboard: function (s) { clip = String(s || ''); }, textBeforeCursor: function (n) { return T.slice(Math.max(0, c - (n || 50)), c); }, textAfterCursor: function (n) { return T.slice(c, c + (n || 50)); },
    vibrate: function (k) { click(k); }, pointerReady: function () { return false; }, clipHistory: function () { return clips; }, gifList: function () { return '[]'; }, stickerList: function () { return '[]'; }, recoveryHistory: function () { return '[]'; }, learnedWords: function () { return '{}'; }, lastLang: function () { return ''; }
  };
  window.AndroidBridge = new Proxy(B, { get: function (t, p) { return typeof p !== 'string' ? undefined : t[p] || function () { return ''; }; } });
  var cfg = window.CPCFG = { colorway: 'black', layoutGeometry: 'ortho', keySound: 'thock', vibrate: true, proUnlocked: true, autocap: false, keyStyle: 'soft', popup: true };
  window.onset = function (o) { if (PAGE && window.pageSet(o)) return; if (o.sound !== undefined) { snd = o.sound; cfg.keySound = o.sound; } if (o.type !== undefined) { put(o.type); return; } if (o.back) { B.deleteBack(); return; } for (var k in o) if (k in cfg || k === 'keyLightEffect') cfg[k] = o[k]; window.applyConfig && window.applyConfig(cfg); size(); };
  function size() { var f = document.querySelector('.cpfit,.lport-fit'), k = f && f.querySelector('.cpkb,.lport-cv'); if (k && k.offsetWidth) window.tell({ h: Math.ceil(f.clientWidth * k.offsetHeight / k.offsetWidth) }); }
  // a computer's own keys type too, and the matching key goes down
  addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey) return; var k = e.key, n = k === ' ' ? 'space' : k === 'Backspace' ? 'backspace' : k === 'Enter' ? 'return' : k.length === 1 ? k.toUpperCase() : 0; if (!n) { if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); B.moveCursor(k === 'ArrowRight' ? 1 : -1); } return; } e.preventDefault(); if (PAGE) return window.pageKey(k); if (k === 'Backspace') B.deleteBack(); else if (k === 'Enter') B.pressEnter(); else put(k); if (!e.repeat) click(k === 'Backspace' ? 'del' : 'key');
    [].forEach.call(document.querySelectorAll('button'), function (b) { if ((b.getAttribute('aria-label') || '').toLowerCase() !== n.toLowerCase()) return; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 110); }); });
  addEventListener('load', function () { window.applyConfig(cfg); if (PAGE) window.pageReady(); say(); setTimeout(size, 80); setTimeout(size, 500); addEventListener('resize', function () { setTimeout(size, 120); }); });

  if (!PAGE) return;

  /* ===== Clackpad's own page. The story asks for a scene: a text, a look, and how to put the text there. ===== */
  var st = document.createElement('style');
  st.textContent = '.cprbn{background:#050506!important;-webkit-mask:none!important;mask:none!important}.cpk>span{transition:rotate .16s ease-in,opacity .16s}.cpk.flip>span{rotate:x 90deg;opacity:0}.cpk.fnk span{font-size:38px;font-weight:600;letter-spacing:.02em}.cpk.fnk.on{filter:brightness(1.5)}.cpk.fnk.on span{color:#a99bff;text-shadow:0 0 18px #8e7bff}.cpk.hi>span:first-child{font-family:"Noto Sans Devanagari","Kohinoor Devanagari","Nirmala UI",Inter,sans-serif}.cpk.lay .cpka{display:none!important}.cpk.sm>span:first-child{font-size:60px}';
  document.head.append(st);
  var run = 0, wait = function (ms) { var r = run; return new Promise(function (ok, no) { setTimeout(function () { r === run ? ok() : no(0); }, ms); }); };
  var q = function (s) { return document.querySelector(s); };
  function sync() { try { window.onCursorContext(T.slice(Math.max(0, c - 80), c)); } catch (e) {} if (L && L.on) letters().forEach(function (k) { if (k.lay) paint(k, 1); }); }
  function keyEl(ch) { if (ch === ' ') return q('.cpspace') || q('[aria-label=space]'); if (ch === '\n') return q('.cpenter'); if (ch === '\b') return q('.cpbksp'); var u = ch.toUpperCase(); for (var i = 0; i < keyReg.length; i++) { var k = keyReg[i]; if ((k.p || '').toUpperCase() === u || k.a === ch) return k.el; } }
  function dip(el, ms) { if (!el) return; var auto = busy; el.classList.add('pressed'); setTimeout(function () { el.classList.remove('pressed'); }, ms || 90); if (!auto) ring(el); }
  function ring(el) { var r = el.getBoundingClientRect(); window.tell({ ring: [r.left, r.top, r.width, r.height], mine: busy ? 1 : 0 }); }
  // every touch the visitor makes ends whatever the page was typing
  function hand() { if (busy) { run++; busy = 0; sync(); } window.tell({ hand: 1 }); }
  ['pointerdown', 'touchstart'].forEach(function (n) { addEventListener(n, function (e) { if (!e.isTrusted) return; hand(); var k = e.target.closest && e.target.closest('.cpk,.lport-key,.fi'); if (k && n === 'pointerdown') ring(k); }, { capture: true, passive: true }); });
  window.pageKey = function (k) { hand(); var ch = k === 'Backspace' ? '\b' : k === 'Enter' ? '\n' : k; if (L.on && k.length === 1 && L.map[k.toUpperCase()]) { put(L.map[k.toUpperCase()]); after(); dip(keyEl(ch)); click('key'); return; } if (k === 'Backspace') B.deleteBack(); else if (k === 'Enter') { if (!(CFG.codeMode && window.handleAutoIndent())) B.pressEnter(); } else if (k.length === 1 && !(CFG.codeMode && window.autoPairHandle(k))) put(k); dip(keyEl(ch)); click(k === 'Backspace' ? 'del' : 'key'); sync(); };

  // the keyboard listens for fingers, so a mouse on a key is handed over as one finger
  function finger(type, el, x, y) { var t = { identifier: 7, clientX: x, clientY: y, target: el }, e = new Event(type, { bubbles: true, cancelable: true }); e.changedTouches = [t]; e.touches = e.targetTouches = type === 'touchend' ? [] : [t]; el.dispatchEvent(e); }
  if (!LAND) {
    var m = null;
    addEventListener('mousedown', function (e) { if (!e.isTrusted || e.button) return; var k = e.target.closest && e.target.closest('.cpk'); if (!k || k.classList.contains('fnk')) return; e.stopImmediatePropagation(); e.preventDefault(); m = k; finger('touchstart', k, e.clientX, e.clientY); }, true);
    addEventListener('mousemove', function (e) { if (m && e.isTrusted) { e.stopImmediatePropagation(); finger('touchmove', m, e.clientX, e.clientY); } }, true);
    addEventListener('mouseup', function (e) { if (m && e.isTrusted) { e.stopImmediatePropagation(); var k = m; m = null; finger('touchend', k, e.clientX, e.clientY); } }, true);
    document.addEventListener('mouseleave', function () { if (m) { var k = m, r = k.getBoundingClientRect(); m = null; finger('touchend', k, r.left, r.top); } });
  }

  // ---- layers: the same rules the app reads, one key held, toggled, or good for one press
  var L = { on: 0, map: {}, rows: null, kind: 'mo', el: null };
  function letters() { return keyReg.filter(function (k) { return !k.isPunc && !k.isSym; }).sort(function (a, b) { return a.row - b.row || a.col - b.col; }); }
  function cells() { L.map = {}; var by = [0, 0, 0]; letters().forEach(function (k) { var r = k.row - 1, g = L.rows && L.rows[r] && L.rows[r][by[r]++]; if (g) L.map[k.p.toUpperCase()] = g; k.lay = g; }); }
  function paint(k, on) { var s = k.el.querySelector('span'); k.el.classList.toggle('lay', on); k.el.classList.toggle('hi', on && /[\u0900-\u097f]/.test(k.lay || '')); if (on) { s.textContent = k.lay; k.el.setAttribute('aria-label', k.lay); } else k.paintFaces(); }
  function layer(on, still) {
    on = on ? 1 : 0; if (!L.el || L.on === on) return; L.on = on; L.el.classList.toggle('on', !!on); L.el.setAttribute('aria-pressed', !!on); var f = L.el.offsetLeft, g = L.el.offsetTop, calm = still || matchMedia('(prefers-reduced-motion:reduce)').matches;
    letters().forEach(function (k) { clearTimeout(k.t1); clearTimeout(k.t2); if (calm) return paint(k, L.on); k.t1 = setTimeout(function () { k.el.classList.add('flip'); k.t2 = setTimeout(function () { paint(k, L.on); k.el.classList.remove('flip'); }, 110); }, Math.hypot(k.x - f, k.y - g) * .12); });
    window.tell({ layer: on });
  }
  function after() { sync(); if (L.kind === 'osl') layer(0); }
  function fnKey() {
    var sp = q('.cpspace'); if (!sp || LAND) return; var x = COL_X_CUR[7], w = KEY_W_CUR, right = SP_X + SP_W, k = document.createElement('button');
    k.className = 'cpk letterkey r fnk'; k.type = 'button'; k.innerHTML = '<span>fn</span>'; k.setAttribute('aria-label', 'fn, changes the layer'); k.setAttribute('aria-pressed', 'false');
    k.style.cssText = 'left:' + x + 'px;top:' + R3_Y + 'px;width:' + w + 'px;height:' + R3H_CUR + 'px'; sp.style.left = COL_X_CUR[8] + 'px'; sp.style.width = (right - COL_X_CUR[8]) + 'px'; var cap = q('.cpcaps'); if (cap) cap.style.display = 'none'; q('.cpkb').append(k); L.el = k;
    k.addEventListener('pointerdown', function (e) { e.preventDefault(); if (e.isTrusted) hand(); k.classList.add('pressed'); click('fn'); L.kind === 'mo' ? layer(1) : layer(!L.on); try { k.setPointerCapture(e.pointerId); } catch (x) {} });
    ['pointerup', 'pointercancel'].forEach(function (n) { k.addEventListener(n, function () { k.classList.remove('pressed'); if (L.kind === 'mo') layer(0); }); });
    k.addEventListener('click', function (e) { if (e.detail === 0) layer(!L.on); });
    cells();
  }
  ['touchstart', 'mousedown'].forEach(function (n) { addEventListener(n, function (e) { if (!L.on) return; var el = e.target.closest && e.target.closest('.cpk.letterkey'); if (!el || el === L.el) return; var k = keyReg.find(function (r) { return r.el === el; }); if (!k || !k.lay) return; e.stopImmediatePropagation(); e.preventDefault(); m = null; dip(el, 110); put(k.lay); click('key'); after(); }, { capture: true, passive: false }); });

  // ---- columns: 0 is the leaning, four row board every phone has, 1 is this one
  var M = null;
  function morphOn() {
    var kb = q('.cpkb'); if (!kb || LAND) { M = null; return; } var pitch = COL_X_CUR[1] - COL_X_CUR[0], rh = R2_Y - R1_Y, up = -rh, list = [];
    letters().forEach(function (k) { list.push([k.el, k.row === 2 ? pitch * .5 : k.row === 3 ? pitch * 1.5 : 0, up, k.row]); });
    var bk = q('.cpbksp'), en = q('.cpenter'), sp = q('.cpspace'), cap = q('.cpcaps');
    list.push([bk, 0, up + rh, 3], [en, 0, 0, 4], [sp, -(SP_X - COL_X_CUR[2]) , 0, 4, SP_W, COL_X_CUR[7] + KEY_W_CUR - COL_X_CUR[2]]);
    M = { list: list, rows: [].filter.call(kb.children, function (e) { return e.matches('.cprbn,.cpfstrip') || (e.offsetTop < R1_Y - 60 && !e.matches('.cpcasebg,.padbloom,canvas,.cpk')); }), fr: [].slice.call(kb.querySelectorAll('.cpfret,.cpfret-top')), cap: cap, bg: q('.cpcasebg'), up: up, kb: kb };
    sp.style.top = (R3_Y + 4) + 'px';
  }
  function morph(p) {
    if (!M) return; var ez = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lean = function (r) { return ez(p * 2 - (r - 1) * .22); }, drop = ez(p * 2 - 1);
    M.list.forEach(function (a) { var el = a[0]; if (!el) return; var x = 1 - lean(a[3]), d = 1 - drop, r = a[3], dy = r === 4 ? 0 : a[2] * d; el.style.translate = p >= 1 ? '' : a[1] * (r === 4 ? d : x) + 'px ' + dy + 'px'; if (a[4]) el.style.width = (a[4] + (a[5] - a[4]) * d) + 'px'; });
    M.rows.forEach(function (e) { e.style.opacity = p >= 1 ? '' : Math.max(0, drop * 1.6 - .6); e.style.pointerEvents = p >= 1 ? '' : 'none'; });
    M.fr.forEach(function (e, i) { e.style.opacity = p >= 1 ? '' : drop; e.style.translate = p >= 1 ? '' : '0 ' + M.up * (1 - drop) + 'px'; });
    if (M.cap) M.cap.style.opacity = drop; var t = (R1_Y - 40 + M.up) * (1 - drop); M.kb.style.clipPath = p >= 1 ? '' : 'inset(' + t + 'px 0 0 0 round 34px 34px 0 0)';
  }

  // ---- the page's own hands
  function speed() { return matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1; }
  async function type(s, ms, code) {
    for (var i = 0; i < s.length; i++) { var ch = s[i]; if (code) { if (ch === '\n') { if (!window.handleAutoIndent()) B.pressEnter(); } else if (!window.autoPairHandle(ch)) put(ch); } else put(ch); dip(keyEl(ch), 80); sync(); await wait((ms || 42) * (.7 + Math.random() * .7) + (ch === ' ' ? 26 : 0) + (ch === '\n' ? 160 : 0)); }
  }
  async function wipe() { while (T.length) { a = c = T.length; a = Math.max(0, c - Math.max(1, Math.ceil(T.length / 7))); put(''); await wait(22); } }
  async function glide(words) {
    for (var w = 0; w < words.length; w++) {
      var at = {}; letters().forEach(function (k) { var r = k.el.getBoundingClientRect(); at[k.p.toLowerCase()] = [r.left + r.width / 2, r.top + r.height / 2, k.el]; });
      var P = words[w].split('').map(function (l) { return at[l]; }), first = P[0][2], n = Math.max(12, P.length * 9), was = T.length; finger('touchstart', first, P[0][0], P[0][1]);
      for (var i = 1; i <= n; i++) { var u = i / n * (P.length - 1), j = Math.min(P.length - 2, Math.floor(u)), f = u - j, s = f * f * (3 - 2 * f); finger('touchmove', first, P[j][0] + (P[j + 1][0] - P[j][0]) * s, P[j][1] + (P[j + 1][1] - P[j][1]) * s); await wait(15); }
      var e = P[P.length - 1]; finger('touchend', first, e[0], e[1]); await wait(230);
      if (T.length === was) put(words[w] + ' ');
    }
  }
  function padEvent(n, x, y) { var p = q('.cporbpad'); p && p.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true })); }
  async function slideTo(i) { var p = q('.cporbpad'); if (!p) return; var r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, d = i < c ? -1 : 1, n = 0; padEvent('pointerdown', x, y); await wait(200); while (c !== i && n++ < 900) { x += d * 2.4; padEvent('pointermove', x, y); if ((c - i) * d > 0) break; await wait(14); } padEvent('pointerup', x, y); if (c !== i) go(i); }
  function field(s) { T = s; a = c = s.length; undo = []; say(); sync(); }

  async function play(s) {
    var me = ++run; busy = 1;
    try {
      if (!speed() || s.still) { field(s.done || s.text); return; }
      if (T) await wipe(); undo = [];
      if (s.how === 'glide') { await wait(260); window.setShift && window.setShift(true); await glide(s.text.toLowerCase().replace(/[^a-z ]/g, '').split(' ')); a = c = T.length; B.deleteBack(); put('.'); }
      else await type(s.text, s.ms, s.how === 'code');
      if (s.fix) { sync(); busy = 0; await wait(5200); busy = 1; await slideTo(s.fix[0]); await wait(360); for (var i = 0; i < s.fix[1]; i++) { B.deleteBack(); dip(keyEl('\b')); await wait(150); } await type(s.fix[2], 120); }
      if (s.hold) { await wait(500); layer(1); await wait(900); put(' '); for (var w of s.hold) { var k = letters().find(function (z) { return z.lay === w; }); if (k) { dip(k.el, 110); put(w); } await wait(190); } await wait(700); layer(0); }
    } catch (e) { if (e) console.warn(e); } finally { if (me === run) { busy = 0; sync(); window.tell({ done: s.id }); } }
  }
  function shutPanels() { try { if (typeof hideClipboard === 'function') hideClipboard(); else if (clipPanelEl) clipPanelEl.classList.remove('show'); } catch (e) {} }
  var look = '';
  window.pageSet = function (o) {
    if (o.scene) {
      var s = o.scene; run++; busy = 0; shutPanels(); if (s.clips) clips = JSON.stringify(s.clips);
      Object.assign(cfg, s.cfg || {}); if (cfg.sound) { snd = cfg.sound; cfg.keySound = snd; } dress(!!s.layer, s.morph !== undefined);
      if (s.layer) { L.rows = s.layer.rows; L.kind = s.layer.kind; cells(); }
      if (s.morph !== undefined) { morphOn(); morph(s.morph); }
      if (s.panel) { setTimeout(function () { panel(s.panel); }, 60); }
      play(s); return 1;
    }
    if (o.morph !== undefined) { morph(o.morph); return 1; }
    if (o.layer) { if (o.layer.rows) L.rows = o.layer.rows; if (o.layer.kind) L.kind = o.layer.kind; var was = L.on; if (was) layer(0, 1); cells(); if (was || o.layer.show) layer(1); return 1; }
    if (o.panel) { panel(o.panel); return 1; }
    if (o.key) { window.pageKey(o.key); return 1; }
    if (o.arrow) { hand(); B.moveCursor(o.arrow); return 1; }
    if (o.look) { Object.assign(cfg, o.look); if (o.look.sound) { snd = o.look.sound; cfg.keySound = snd; } dress(!!L.el); if (o.try) { var ks = letters(); ks.forEach(function (k, i) { if (k.row === 2) setTimeout(function () { dip(k.el, 90); if (i % 3 === 0) click('key'); }, i * 26); }); } return 1; }
    return 0;
  };
  function panel(t) { try { panelTab = t; window.showClipboard(); } catch (e) { console.warn(e); } }
  function dress(fn, force) { var now = JSON.stringify(cfg) + (fn ? 'fn' : ''); if (now !== look || force || M) { look = now; M = null; L.on = 0; L.el = null; window.applyConfig(cfg); size(); try { window.setShift(false); } catch (e) {} if (fn) fnKey(); } }
  window.pageReady = function () { field(''); };
})();
