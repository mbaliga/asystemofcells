/* What the phone normally does for the keyboard: keep the text, move the cursor, buzz, play the key sound. */
(function () {
  window.FORCE_PORT = !/mode=landport/.test(location.search);
  var T = 'No phone keyboard was good enough. So this one ', c = T.length, a = c, undo = [], clip = '';
  function say() { window.tell({ text: T, from: Math.min(a, c), to: Math.max(a, c), cur: c }); }
  function put(s) { undo.push([T, c]); if (undo.length > 80) undo.shift(); var i = Math.min(a, c), j = Math.max(a, c); T = T.slice(0, i) + s + T.slice(j); a = c = i + s.length; if (T.length > 220) { var k = T.length - 220; T = T.slice(k); c = a = Math.max(0, c - k); } say(); }
  function step(d, w) { d = d > 0 ? 1 : -1; if (!w) return Math.max(0, Math.min(T.length, c + d)); var i = c; if (d < 0) { while (i > 0 && T[i - 1] === ' ') i--; while (i > 0 && T[i - 1] !== ' ') i--; } else { while (i < T.length && T[i] === ' ') i++; while (i < T.length && T[i] !== ' ') i++; } return i; }
  function go(i, keep) { c = i; if (!keep) a = c; say(); }
  function big(g) { return g && g !== 'char'; }
  // key sounds are the app's own recordings
  var ac = null, bufs = {}, snd = 'thock';
  function unlock() { if (!ac) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); var S = window.CP_SOUNDS || {}; Object.keys(S).forEach(function (k) { var b = atob(S[k]), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, function (f) { bufs[k] = f; }, function () {}); }); } if (ac.state !== 'running') ac.resume(); }
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (e) { addEventListener(e, unlock, true); });
  function click(kind) { if (ac && bufs[snd]) { var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[snd]; s.playbackRate.value = (kind === 'del' ? .86 : 1) * (.97 + Math.random() * .06); g.gain.value = .55; s.connect(g).connect(ac.destination); s.start(); } try { navigator.vibrate && navigator.vibrate(kind === 'key' ? 9 : 14); } catch (e) {} }
  var B = {
    typeKey: put, commitText: put, commitPastedText: put, pressEnter: function () { put('\n'); }, insertGif: function () {}, insertSticker: function () {},
    deleteBack: function () { if (a === c) a = Math.max(0, c - 1); put(''); }, deleteForward: function () { if (a === c) a = Math.min(T.length, c + 1); put(''); }, deleteWord: function () { a = step(-1, 1); put(''); }, deleteLine: function () { a = 0; c = T.length; put(''); }, clearField: function () { a = 0; c = T.length; put(''); }, restoreChar: function (s) { put(s || ''); },
    moveCursor: function (d) { go(step(d)); }, moveCursorBy: function (g, d) { go(step(d, big(g))); }, wordJump: function (d) { go(step(d, 1)); }, moveCursorVert: function (d) { go(d > 0 ? Math.min(T.length, c + 24) : Math.max(0, c - 24)); }, moveCursorLine: function (d) { go(d > 0 ? T.length : 0); },
    selectStart: function () { a = c; }, selectExtend: function (d) { go(step(d), 1); }, extendSelection: function (g, d) { go(step(d, big(g)), 1); }, selectAll: function () { a = 0; c = T.length; say(); }, selectWord: function () { a = step(-1, 1); c = a; c = step(1, 1); say(); }, selectLine: function () { a = 0; c = T.length; say(); }, selectParagraph: function () { a = 0; c = T.length; say(); },
    keyCombo: function (k) { var s = T.slice(Math.min(a, c), Math.max(a, c)); if (k === 'c' || k === 'copy') clip = s; else if (k === 'x' || k === 'cut') { clip = s; put(''); } else if (k === 'v' || k === 'paste') put(clip); else if (k === 'z' || k === 'undo') { var u = undo.pop(); if (u) { T = u[0]; a = c = u[1]; say(); } } else if (k === 'a' || k === 'selectall') B.selectAll(); },
    copyToClipboard: function (s) { clip = String(s || ''); }, textBeforeCursor: function (n) { return T.slice(Math.max(0, c - (n || 50)), c); }, textAfterCursor: function (n) { return T.slice(c, c + (n || 50)); },
    vibrate: function (k) { click(k); }, pointerReady: function () { return false; }, clipHistory: function () { return '[]'; }, gifList: function () { return '[]'; }, stickerList: function () { return '[]'; }, recoveryHistory: function () { return '[]'; }, learnedWords: function () { return '{}'; }, lastLang: function () { return ''; }
  };
  window.AndroidBridge = new Proxy(B, { get: function (t, p) { return typeof p !== 'string' ? undefined : t[p] || function () { return ''; }; } });
  var cfg = { colorway: 'black', layoutGeometry: 'ortho', keySound: 'thock', vibrate: true, proUnlocked: true, autocap: false, keyStyle: 'soft', popup: true };
  window.onset = function (o) { if (o.sound !== undefined) { snd = o.sound; cfg.keySound = o.sound; } if (o.type !== undefined) { put(o.type); return; } if (o.back) { B.deleteBack(); return; } for (var k in o) if (k in cfg || k === 'keyLightEffect') cfg[k] = o[k]; window.applyConfig && window.applyConfig(cfg); size(); };
  function size() { var f = document.querySelector('.cpfit,.lport-fit'), k = f && f.querySelector('.cpkb,.lport-cv'); if (k && k.offsetWidth) window.tell({ h: Math.ceil(f.clientWidth * k.offsetHeight / k.offsetWidth) }); }
  // a computer's own keys type too, and the matching key goes down
  addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey) return; var k = e.key, n = k === ' ' ? 'space' : k === 'Backspace' ? 'backspace' : k === 'Enter' ? 'return' : k.length === 1 ? k.toUpperCase() : 0; if (!n) { if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); B.moveCursor(k === 'ArrowRight' ? 1 : -1); } return; } e.preventDefault(); if (k === 'Backspace') B.deleteBack(); else if (k === 'Enter') B.pressEnter(); else put(k); if (!e.repeat) click(k === 'Backspace' ? 'del' : 'key');
    [].forEach.call(document.querySelectorAll('button'), function (b) { if ((b.getAttribute('aria-label') || '').toLowerCase() !== n.toLowerCase()) return; b.classList.add('hit'); setTimeout(function () { b.classList.remove('hit'); }, 110); }); });
  addEventListener('load', function () { window.applyConfig(cfg); say(); setTimeout(size, 80); setTimeout(size, 500); addEventListener('resize', function () { setTimeout(size, 120); }); });
})();
