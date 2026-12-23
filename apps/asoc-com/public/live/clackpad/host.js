/* What the phone normally does for the keyboard: keep the text, move the cursor, buzz, play the key sound. */
(function () {
  window.FORCE_PORT = !/mode=landport/.test(location.search); var PAGE = /[?&]page/.test(location.search), LAND = !window.FORCE_PORT;
  var busy = 0, T = PAGE ? '' : 'A more intuitive keyboard, with natural gestures. ', c = T.length, a = c, undo = [], redo = [], clip = '', clips = '[]';
  function say() { window.tell({ text: T, from: Math.min(a, c), to: Math.max(a, c), cur: c }); }
  function put(s) { undo.push([T, c]); redo = []; if (undo.length > 80) undo.shift(); var i = Math.min(a, c), j = Math.max(a, c); T = T.slice(0, i) + s + T.slice(j); a = c = i + s.length; if (T.length > 220 && !busy) { var k = T.length - 220; T = T.slice(k); c = a = Math.max(0, c - k); } say(); }
  function step(d, w) { d = d > 0 ? 1 : -1; if (!w) return Math.max(0, Math.min(T.length, c + d)); var i = c; if (d < 0) { while (i > 0 && T[i - 1] === ' ') i--; while (i > 0 && T[i - 1] !== ' ') i--; } else { while (i < T.length && T[i] === ' ') i++; while (i < T.length && T[i] !== ' ') i++; } return i; }
  function go(i, keep) { c = i; if (!keep) a = c; say(); }
  function big(g) { return g && g !== 'char'; }
  // key sounds are the app's own recordings
  var ac = null, bufs = {}, snd = 'thock';
  function unlock() { if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); var S = window.CP_SOUNDS || {}; Object.keys(S).forEach(function (k) { var b = atob(S[k]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, function (f) { bufs[k] = f; }, function () {}); }); } if (ac.state !== 'running') ac.resume(); }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (e) { addEventListener(e, unlock, true); });
  function click(kind) { if (busy) return; if (ac && bufs[snd]) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[snd]; s.playbackRate.value = (kind === 'del' ? .86 : 1) * (.97 + Math.random() * .06); g.gain.value = .55; s.connect(g).connect(ac.destination); s.start(); } try { navigator.vibrate && navigator.vibrate(kind === 'key' ? 9 : 14); } catch (e) {} }
  var B = {
    typeKey: put, commitText: put, commitPastedText: put, pressEnter: function () { put('\n'); }, insertGif: function (n) { window.tell({ gif: n }); }, insertSticker: function (n) { window.tell({ sticker: n }); }, volumeAdjust: function (d) { window.tell({ vol: d }); },
    deleteBack: function () { if (a === c) a = Math.max(0, c - 1); put(''); }, deleteForward: function () { if (a === c) a = Math.min(T.length, c + 1); put(''); }, deleteWord: function () { a = step(-1, 1); put(''); }, deleteLine: function () { a = 0; c = T.length; put(''); }, clearField: function () { a = 0; c = T.length; put(''); }, restoreChar: function (s) { put(s || ''); },
    moveCursor: function (d) { go(Math.abs(d) > 1 ? Math.max(0, Math.min(T.length, c + d)) : step(d)); }, moveCursorBy: function (g, d) { go(step(d, big(g))); }, wordJump: function (d) { go(step(d, 1)); }, moveCursorVert: function (d) { go(d > 0 ? Math.min(T.length, c + 24) : Math.max(0, c - 24)); }, moveCursorLine: function (d) { go(d > 0 ? T.length : 0); },
    selectStart: function () { a = c; }, selectExtend: function (d) { go(step(d), 1); }, extendSelection: function (g, d) { go(step(d, big(g)), 1); }, selectAll: function () { a = 0; c = T.length; say(); }, selectWord: function () { a = step(-1, 1); c = a; c = step(1, 1); say(); }, selectLine: function () { a = 0; c = T.length; say(); }, selectParagraph: function () { a = 0; c = T.length; say(); },
    keyCombo: function (k) { var s = T.slice(Math.min(a, c), Math.max(a, c)); if (k === 'c' || k === 'copy') clip = s; else if (k === 'x' || k === 'cut') { clip = s; put(''); } else if (k === 'v' || k === 'paste') put(clip); else if (k === 'z' || k === 'undo') { var u = undo.pop(); if (u) { redo.push([T, c]); T = u[0]; a = c = u[1]; say(); } } else if (k === 'y' || k === 'redo') { var f = redo.pop(); if (f) { undo.push([T, c]); T = f[0]; a = c = f[1]; say(); } } else if (k === 'a' || k === 'selectall') B.selectAll(); },
    copyToClipboard: function (s) { clip = String(s || ''); }, textBeforeCursor: function (n) { return T.slice(Math.max(0, c - (n || 50)), c); }, textAfterCursor: function (n) { return T.slice(c, c + (n || 50)); },
    vibrate: function (k) { click(k); }, pointerReady: function () { return false; }, clipHistory: function () { return clips; }, gifList: function () { return JSON.stringify(window.GIFS || []); }, stickerList: function () { return JSON.stringify(window.STK || []); }, recoveryHistory: function () { return '[]'; }, learnedWords: function () { return '{}'; }, lastLang: function () { return ''; }
  };
  window.AndroidBridge = new Proxy(B, { get: function (t, p) { return typeof p !== 'string' ? undefined : t[p] || function () { return ''; }; } });
  var cfg = window.CPCFG = { colorway: 'black', layoutGeometry: 'staggered', swipeAcross: 'glide', keySound: 'thock', vibrate: true, proUnlocked: true, autocap: false, keyStyle: 'soft', popup: true, dictPacks: 'slang', localProofread: false, noCorrect: 'afaik,byee,deadass,gr8,gtg,hbd,heyy,hmu,hru,iykyk,ilu,l8r,lmk,okayy,omw,oml,ootd,otw,plzz,rizz,tmr,tmrw,tysm,thanx,ttyl,wassup,wbu,whatsup,wya,yesss,nooo,sooo,yaar,bhaiya,habibi,paneer', snippets: [{ k: '/log', v: 'console.log({cursor})' }, { k: '/today', v: '{date}' }] };
  window.onset = function (o) { if (PAGE && window.pageSet(o)) return; if (o.sound !== undefined) { snd = o.sound; cfg.keySound = o.sound; } if (o.type !== undefined) { put(o.type); return; } if (o.back) { B.deleteBack(); return; } for (var k in o) if (k in cfg || k === 'keyLightEffect') cfg[k] = o[k]; window.applyConfig && window.applyConfig(cfg); size(); };
  function size() { var f = document.querySelector('.cpfit,.lport-fit'), k = f && f.querySelector('.cpkb,.lport-cv'); if (k && k.offsetWidth) window.tell({ h: Math.ceil(f.clientWidth * k.offsetHeight / k.offsetWidth) }); }
  // a computer's own keys type too, and the matching key goes down
  addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey) return; var k = e.key, n = k === ' ' ? 'space' : k === 'Backspace' ? 'backspace' : k === 'Enter' ? 'return' : k.length === 1 ? k.toUpperCase() : 0; if (!n) { if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); B.moveCursor(k === 'ArrowRight' ? 1 : -1); } return; } e.preventDefault(); if (PAGE) return window.pageKey(k); if (k === 'Backspace') B.deleteBack(); else if (k === 'Enter') B.pressEnter(); else put(k); if (!e.repeat) click(k === 'Backspace' ? 'del' : 'key');
    [].forEach.call(document.querySelectorAll('button'), function (b) { if ((b.getAttribute('aria-label') || '').toLowerCase() !== n.toLowerCase()) return; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 110); }); });
  addEventListener('load', function () { window.applyConfig(cfg); if (PAGE) window.pageReady(); say(); setTimeout(size, 80); setTimeout(size, 500); addEventListener('resize', function () { setTimeout(size, 120); }); });

  window.gifUrl = function (n) { return '../../clackpad/gifs/' + n.replace('.gif', '') + (matchMedia('(prefers-reduced-motion:reduce)').matches && !/phone/.test(n) ? '-still' : '') + '.webp'; };
  window.stkUrl = function (n) { return '../../clackpad/bao/' + n + '.webp'; };
  // the app's full word list sits beside this file, so gliding knows the same words here
  var net = window.fetch; window.fetch = function (u, o) { u = String(u); if (/full_en\.txt$/.test(u)) return net.call(window, 'words.txt', o); var d = u.match(/dicts\/((?:lang|pack)_[a-z]+\.json)$/); if (d) return net.call(window, 'dicts/' + d[1], o); return new Promise(function () {}); };
  addEventListener('load', function () { setTimeout(function () { try { loadFullDict().then(function () { applyDict(); }).catch(function () {}); } catch (e) {} }, 400); });
  // each word drawn in one stroke is told to the page, shape and all
  var shape = null, before = '';
  addEventListener('touchend', function (e) { shape = null; try { if (glideActive && glidePath.length > 3) { shape = glidePath.map(function (p) { return [Math.round(p.x), Math.round(p.y)]; }); before = T; } } catch (x) {} if (!shape) return; var s = shape; setTimeout(function () { var w = T.slice(0, before.length) === before ? T.slice(before.length).trim() : T.trim().split(/\s+/).pop(); if (w && T !== before) window.tell({ stroke: w, path: s, mine: busy ? 1 : 0 }); }, 0); }, true);
  // the keyboard listens for fingers, so a mouse on a key is handed over as one finger
  function finger(type, el, x, y) { var t = { identifier: 7, clientX: x, clientY: y, target: el }, e = new Event(type, { bubbles: true, cancelable: true }); e.changedTouches = [t]; e.touches = e.targetTouches = type === 'touchend' ? [] : [t]; el.dispatchEvent(e); }
  if (!LAND) {
    var m = null;
    addEventListener('mousedown', function (e) { if (!e.isTrusted || e.button) return; var k = e.target.closest && e.target.closest('.cpk'); if (!k || k.classList.contains('fnk')) return; e.stopImmediatePropagation(); e.preventDefault(); m = k; finger('touchstart', k, e.clientX, e.clientY); }, true);
    addEventListener('mousemove', function (e) { if (m && e.isTrusted) { e.stopImmediatePropagation(); finger('touchmove', m, e.clientX, e.clientY); } }, true);
    addEventListener('mouseup', function (e) { if (m && e.isTrusted) { e.stopImmediatePropagation(); var k = m; m = null; finger('touchend', k, e.clientX, e.clientY); } }, true);
    document.addEventListener('mouseleave', function () { if (m) { var k = m, r = k.getBoundingClientRect(); m = null; finger('touchend', k, r.left, r.top); } });
  }


  if (!PAGE) return;

  /* ===== Clackpad's own page. The story asks for a scene: a text, a look, and how to put the text there. ===== */
  var st = document.createElement('style');
  st.textContent = '.cprbn{background:#050506!important;-webkit-mask:none!important;mask:none!important}.cpk>span{transition:rotate .16s ease-in,opacity .16s}.cpk.flip>span{rotate:x 90deg;opacity:0}.cpk.fnk span{font-size:38px;font-weight:600;letter-spacing:.02em}.cpk.fnk.on{filter:brightness(1.5)}.cpk.fnk.on span{color:#a99bff;text-shadow:0 0 18px #8e7bff}.cpk.hi>span:first-child{font-family:"Noto Sans Devanagari","Kohinoor Devanagari","Nirmala UI",Inter,sans-serif}.cpk.lay .cpka{display:none!important}.cpk.sm>span:first-child{font-size:60px}.thumb{position:fixed;left:0;top:0;z-index:9999;pointer-events:none;border-radius:50% 50% 47% 47%/46% 46% 54% 54%;background:radial-gradient(60% 55% at 50% 40%,#ffffff5c,#a99bff42 60%,#a99bff14);box-shadow:0 0 0 1.5px #ffffff59,0 0 34px #a99bff70;opacity:0;transition:opacity .22s}.thumb.on{opacity:1}.trail{display:none}';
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
  window.pageKey = function (k) { hand(); if (engine) { press(k === 'Backspace' ? '\b' : k === 'Enter' ? '\n' : k); dip(keyEl(k === 'Backspace' ? '\b' : k === 'Enter' ? '\n' : k)); click(k === 'Backspace' ? 'del' : 'key'); return; } var ch = k === 'Backspace' ? '\b' : k === 'Enter' ? '\n' : k; if (L.on && k.length === 1 && L.map[k.toUpperCase()]) { put(L.map[k.toUpperCase()]); after(); dip(keyEl(ch)); click('key'); return; } if (k === 'Backspace') B.deleteBack(); else if (k === 'Enter') { if (!(CFG.codeMode && window.handleAutoIndent())) B.pressEnter(); } else if (k.length === 1 && !(CFG.codeMode && window.autoPairHandle(k))) put(k); dip(keyEl(ch)); click(k === 'Backspace' ? 'del' : 'key'); sync(); };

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

  // ---- the page's own hands
  function speed() { return matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1; }
  async function type(s, ms, code) {
    for (var i = 0; i < s.length; i++) { var ch = s[i]; if (code) { if (ch === '\n') { if (!window.handleAutoIndent()) B.pressEnter(); } else if (!window.autoPairHandle(ch)) put(ch); } else put(ch); dip(keyEl(ch), 80); sync(); await wait((ms || 42) * (.7 + Math.random() * .7) + (ch === ' ' ? 26 : 0) + (ch === '\n' ? 160 : 0)); }
  }
  async function wipe() { while (T.length) { a = c = T.length; a = Math.max(0, c - Math.max(1, Math.ceil(T.length / 7))); put(''); await wait(22); } }
  async function glide(words) {
    for (var w = 0; w < words.length; w++) {
      if (words[w].length === 1) { put(words[w] + ' '); dip(keyEl(words[w]), 90); await wait(160); continue; }
      var at = {}; letters().forEach(function (k) { var r = k.el.getBoundingClientRect(); at[k.p.toLowerCase()] = [r.left + r.width / 2, r.top + r.height / 2, k.el]; });
      var P = words[w].split('').map(function (l) { return at[l]; }), first = P[0][2], n = Math.max(12, P.length * 9), was = T.length; finger('touchstart', first, P[0][0], P[0][1]);
      for (var i = 1; i <= n; i++) { var u = i / n * (P.length - 1), j = Math.min(P.length - 2, Math.floor(u)), f = u - j, s = f * f * (3 - 2 * f); finger('touchmove', first, P[j][0] + (P[j + 1][0] - P[j][0]) * s, P[j][1] + (P[j + 1][1] - P[j][1]) * s); await wait(15); }
      var e = P[P.length - 1]; finger('touchend', first, e[0], e[1]); await wait(230);
      if (T.length === was) put(words[w] + ' '); await wait(60);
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
  // ---- the app's typing engine, key by key: what it corrects, learns, expands and works out is its own doing
  var engine = 0;
  function press(ch) {
    if (ch === ' ') return onFn('space'); if (ch === '\b') return onFn(BKSP); if (ch === '\n') return onFn(ENTER);
    if (/[a-z]/i.test(ch)) { var k = letters().find(function (z) { return z.p.toLowerCase() === ch.toLowerCase(); }); if (k) return pressKey(k, ch !== ch.toLowerCase()); }
    pressKey({ p: ch, isPunc: 1 });
  }
  async function real(s, ms) { for (var i = 0; i < s.length; i++) { press(s[i]); dip(keyEl(s[i]), 80); await wait((ms || 62) * (.7 + Math.random() * .7) + (s[i] === ' ' ? 40 : 0)); } }
  // every word the app counts is told to the page, with how often it has seen it
  addEventListener('load', function () { var was = window.vernObserve; window.vernObserve = function (w, p) { was(w, p); if (!w) return; var l = String(w).toLowerCase(); window.tell({ learnt: l, n: LEARNED.get(l) || 0 }); }; });

  // ---- thumbs, drawn where they touch
  var skin = null, trail = null;
  function print(i) { if (!skin) { skin = [0, 1].map(function () { var d = document.createElement('div'); d.className = 'thumb'; document.body.append(d); return d; }); trail = document.createElement('canvas'); trail.className = 'trail'; document.body.append(trail); } return skin[i]; }
  function lay(i, x, y, down) { var d = print(i), w = innerWidth * (innerWidth < 600 ? .15 : .1); d.style.width = w + 'px'; d.style.height = w * 1.24 + 'px'; d.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - w * .52) + 'px) scale(' + (down ? 1 : 1.25) + ')'; d.classList.toggle('on', !!down); }
  function lift() { if (skin) skin.forEach(function (d) { d.classList.remove('on'); }); }
  // moves one or two thumbs along a line and calls back at each step
  async function slide(from, to, ms, each, two) {
    var n = Math.max(8, Math.round(ms / 16)); lay(0, from[0], from[1], 1); if (two) lay(1, from[0] + two, from[1] + 6, 1); await wait(170);
    for (var i = 1; i <= n; i++) { var u = i / n, e = u * u * (3 - 2 * u), x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e; lay(0, x, y, 1); if (two) lay(1, x + two, y + 6, 1); if (each) each(x, y, e); await wait(16); }
  }
  function cellOf(n) { return document.querySelectorAll('.cpgif-cell')[(window.GIFS || []).indexOf(n)]; }
  function mid(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }
  function rowBtn(ch) { return ch === 'emoji' ? emojiBtn : ch === 'ctrl' ? ctrlBtn : null; }
  async function pull(dx) { var el = keyEl(' '), p = mid(el), d = p[2] * .62 * dx; finger('touchstart', el, p[0], p[1]); dip(el, 420); await slide(p, [p[0] + d, p[1]], 420, function (x, y) { finger('touchmove', el, x, y); }); finger('touchend', el, p[0] + d, p[1]); lift(); await wait(420); }
  var ACT = {
    // the space bar goes sideways
    comma: async function () { await type('Right for a comma'); await wait(260); await pull(1); if (T.slice(-1) !== ' ') put(' '); await type('left for a period'); await wait(260); await pull(-1); },
    jump: async function () { await type('Two thumbs, one word at a time', 30); await wait(300); var g = mid(letters().find(function (k) { return k.p === 'D'; }).el), w = innerWidth * .42, last = 0; await slide([g[0] + w * .3, g[1]], [g[0] - w * .1, g[1]], 1500, function (x, y, e) { var s = Math.floor(e * 4.99); if (s > last) { last = s; B.wordJump(-1); } }, w); lift(); await wait(500); last = 0; await slide([g[0] - w * .1, g[1]], [g[0] + w * .3, g[1]], 1200, function (x, y, e) { var s = Math.floor(e * 4.99); if (s > last) { last = s; B.wordJump(1); } }, w); lift(); },
    volume: async function () { await type('Louder', 60); await wait(300); var g = mid(letters().find(function (k) { return k.p === 'X'; }).el), h = innerHeight * .5, w = innerWidth * .42, last = 0; await slide(g, [g[0], g[1] - h], 1500, function (x, y, e) { var s = Math.floor(e * 6.99); if (s > last) { last = s; B.volumeAdjust(1); } }, w); await wait(500); last = 0; await slide([g[0], g[1] - h], g, 1300, function (x, y, e) { var s = Math.floor(e * 6.99); if (s > last) { last = s; B.volumeAdjust(-1); } }, w); lift(); },
    sweep: async function () { await type('Slide back further than you meant to', 30); await wait(300); var el = keyEl('\b'), g = mid(el), last = 0; el.classList.add('pressed'); await slide(g, [g[0] - innerWidth * .5, g[1] + 2], 1500, function (x, y, e) { var s = Math.floor(e * 19.99); while (last < s) { last++; B.deleteBack(); } }); el.classList.remove('pressed'); lift(); },
    pick: async function () { await type('Pull down, let go ', 36); await wait(300); var el = emojiBtn, g = mid(el), h = innerHeight * .62, ev = function (n, x, y) { el.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true })); }; ev('pointerdown', g[0], g[1]); try { await slide(g, [g[0] + 6, g[1] + h], 2300, function (x, y) { ev('pointermove', x, y); }); await wait(420); } finally { ev('pointerup', g[0] + 6, g[1] + h); } lift(); },
    // Ctrl, and one letter after it
    ctrl: async function (v) { setCtrl(true); click('fn'); await wait(430); var k = letters().find(function (z) { return z.p.toLowerCase() === v; }); if (k) { dip(k.el, 150); pressKey(k, false); click('key'); } await wait(120); setCtrl(false); },
    ctrls: async function () { await type('Undo is where you expect it.'); for (var v of ['a', 'x', 'z']) { await wait(620); await ACT.ctrl(v); } await wait(300); go(T.length); },
    // a word it has never met, three times
    teach: async function (w) { engine = 1; for (var i = 0; i < 3; i++) { await real(w + ' ', 74); await wait(480); } },
    talk: async function (v) { engine = 1; oneTongue(); if (v[0] !== 'slang') { cfg._lastLang2 = v[0]; CFG._lastLang2 = v[0]; if ((CFG.lang2 || 'off') === 'off') { var el = keyEl(' '), p = mid(el); finger('touchstart', el, p[0], p[1]); await slide(p, [p[0], p[1] + p[3] * .8], 380, function (x, y) { finger('touchmove', el, x, y); }); finger('touchend', el, p[0], p[1] + Math.max(40, p[3] * .8)); lift(); await wait(700); } } await real(v[1], 54); },
    say: async function (v) { await type(v, 56); },
    // the GIF tab, opened and tapped
    gif: async function (n) { panel('gif'); var el = cellOf(n); if (!el) return; await wait(420); var im = el.querySelector('img'), i = 0; while (!im.complete && i++ < 40) await wait(80); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); await wait(500); var p = mid(el); lay(0, p[0], p[1], 1); await wait(260); el.click(); lift(); },
    gifs: async function (v) { await type(v, 60); await wait(500); await ACT.gif('scrolling-phone.gif'); await wait(1900); await ACT.gif('cheers-at-the-bar.gif'); await wait(1500); panel('gif'); },
    pairs: async function (v) { await type(v, 62, 1); },
    snip: async function () { engine = 1; await real('/log', 90); await wait(420); await real(' '); await wait(520); await type('"it works"', 46); },
    sums: async function () { engine = 1; await real('(84*3)+19', 90); await wait(420); await real('='); await wait(1100); await wipe(); sync(); await real('26 mi to km', 80); await wait(420); await real('='); },
    macro: async function () { panel('macro'); await wait(1500); shutPanels(); playMacro('try and catch'); await wait(200); sync(); }
  };
  try { localStorage.setItem('clackpad_macros', JSON.stringify({ 'try and catch': [{ m: 'commitText', a: ['try {\n  '] }, { m: 'commitText', a: ['\n} catch (e) {}'] }, { m: 'moveCursor', a: [-15] }] })); } catch (e) {}
  async function act(n, v) {
    var me = ++run; busy = 1; engine = 0; shutPanels(); lift(); try { if (T) await wipe(); undo = []; redo = []; sync(); await ACT[n](v); } catch (e) { if (e) console.warn(e); } finally { if (me === run) { busy = 0; lift(); sync(); window.tell({ done: n }); } }
  }

  function shutPanels() { try { if (typeof hideClipboard === 'function') hideClipboard(); else if (clipPanelEl) clipPanelEl.classList.remove('show'); } catch (e) {} }
  var look = '';
  function oneTongue() { if ((CFG.lang2 || 'off') !== 'off') { CFG.lang2 = 'off'; loadLang2('off'); applyDict(); } }
  window.pageSet = function (o) {
    if (o.scene) {
      var s = o.scene; run++; busy = 0; shutPanels(); lift(); oneTongue(); if (ctrlOn) setCtrl(false); if (s.clips) clips = JSON.stringify(s.clips);
      Object.assign(cfg, s.cfg || {}); if (cfg.sound) { snd = cfg.sound; cfg.keySound = snd; } dress(!!s.layer);
      if (s.layer) { L.rows = s.layer.rows; L.kind = s.layer.kind; cells(); }
      if (s.stk) window.STK = s.stk; if (s.gifs) window.GIFS = s.gifs; engine = 0;
      if (s.panel) { setTimeout(function () { panel(s.panel); }, 60); }
      if (s.act && speed() && !s.still) { undo = []; act(s.act[0], s.act[1]); } else play(s);
      if (s.engine) engine = 1; return 1;
    }
    if (o.layer) { if (o.layer.rows) L.rows = o.layer.rows; if (o.layer.kind) L.kind = o.layer.kind; var was = L.on; if (was) layer(0, 1); cells(); if (was || o.layer.show) layer(1); return 1; }
    if (o.act) { act(o.act[0], o.act[1]); return 1; }
    if (o.combo) { hand(); ACT.ctrl(o.combo).catch(function () { setCtrl(false); }); return 1; }
    if (o.shut) { shutPanels(); return 1; }
    if (o.gif) { hand(); lift(); if (speed()) ACT.gif(o.gif).catch(lift); else B.insertGif(o.gif); return 1; }
    if (o.sticker) { stkCat = o.sticker; panel('sticker'); return 1; }
    if (o.draw) { openStickerEditor(o.draw); return 1; }
    if (o.panel) { panel(o.panel); return 1; }
    if (o.key) { window.pageKey(o.key); return 1; }
    if (o.arrow) { hand(); B.moveCursor(o.arrow); return 1; }
    if (o.look) { Object.assign(cfg, o.look); if (o.look.sound) { snd = o.look.sound; cfg.keySound = snd; } dress(!!L.el); if (o.try) { var ks = letters(); ks.forEach(function (k, i) { if (k.row === 2) setTimeout(function () { dip(k.el, 90); if (i % 3 === 0) click('key'); }, i * 26); }); } return 1; }
    return 0;
  };
  function panel(t) { try { panelTab = t; window.showClipboard(); } catch (e) { console.warn(e); } }
  function dress(fn) { var now = JSON.stringify(cfg) + (fn ? 'fn' : ''); if (now !== look ) { look = now; L.on = 0; L.el = null; window.applyConfig(cfg); size(); try { window.setShift(false); } catch (e) {} if (fn) fnKey(); } }
  window.pageReady = function () { field(''); };
})();
