
window.ORRERY_BUILD = {sample: true};
/* asoc cells — the mark of record is a cell, not a disc.
   A membrane that wobbles a little, seeded by what it stands for, so every mark is slightly different and always the
   same, with a nucleus for what is yours inside it. Canvas and SVG. No dependencies.
   API: hash(seed) → 0..1; pts(seed, n, wob); cell(ctx, x, y, r, seed, {fill, stroke, width, wob, n, nucleus:{r, fill}});
        d(seed, r, wob, n) → SVG path data centred at 0,0; mark(seed, {r, fill, stroke, width, wob, nucleus}) → SVG inner markup */
(function (root, factory) {
  var api = factory();
  root.ASOC = root.ASOC || {}; root.ASOC.cells = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var cache = {};
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function pts(seed, n, wob) {
    var key = seed + '|' + n + '|' + wob;
    if (cache[key]) return cache[key];
    var x = Math.floor(hash(seed) * 2147483646) + 1, rnd = function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; };
    var out = [];
    for (var i = 0; i < n; i++) out.push([i / n * Math.PI * 2 + (rnd() - 0.5) * 0.5 / n * Math.PI * 2, 1 + (rnd() - 0.5) * 2 * wob]);
    var na = rnd() * Math.PI * 2, nd = rnd() * 0.22;
    return (cache[key] = { pts: out, nx: Math.cos(na) * nd, ny: Math.sin(na) * nd });
  }
  function trace(move, curve, x, y, r, c) {
    var p = c.pts, n = p.length;
    function at(i) { var q = p[(i + n) % n]; return [x + Math.cos(q[0]) * q[1] * r, y + Math.sin(q[0]) * q[1] * r]; }
    var a = at(0), b = at(1);
    move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (var i = 1; i <= n; i++) { var q = at(i), q2 = at(i + 1); curve(q[0], q[1], (q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2); }
  }
  function cell(g, x, y, r, seed, o) {
    o = o || {};
    var c = pts(seed, o.n || 7, o.wob == null ? 0.14 : o.wob);
    g.beginPath();
    trace(function (mx, my) { g.moveTo(mx, my); }, function (cx, cy, px, py) { g.quadraticCurveTo(cx, cy, px, py); }, x, y, r, c);
    g.closePath();
    if (o.fill) { g.fillStyle = o.fill; g.fill(); }
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.width || 1; g.stroke(); }
    if (o.nucleus && o.nucleus.r > 0) {
      var nr = r * o.nucleus.r;
      g.fillStyle = o.nucleus.fill; g.beginPath(); g.arc(x + c.nx * r * (1 - o.nucleus.r), y + c.ny * r * (1 - o.nucleus.r), Math.max(0.8, nr), 0, Math.PI * 2); g.fill();
    }
  }
  function d(seed, r, wob, n) {
    var c = pts(seed, n || 7, wob == null ? 0.14 : wob), out = '';
    trace(function (mx, my) { out += 'M' + mx.toFixed(2) + ' ' + my.toFixed(2); }, function (cx, cy, px, py) { out += 'Q' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ' ' + px.toFixed(2) + ' ' + py.toFixed(2); }, 0, 0, r, c);
    return out + 'Z';
  }
  function mark(seed, o) {
    o = o || {};
    var r = o.r || 5, c = pts(seed, 7, o.wob == null ? 0.14 : o.wob), s = '<path d="' + d(seed, r, o.wob) + '"';
    s += o.fill ? ' fill="' + o.fill + '"' : ' fill="none"';
    if (o.stroke) s += ' stroke="' + o.stroke + '" stroke-width="' + (o.width || 1.2) + '"';
    s += '/>';
    if (o.nucleus) s += '<circle cx="' + (c.nx * r * 0.6).toFixed(2) + '" cy="' + (c.ny * r * 0.6).toFixed(2) + '" r="' + (r * 0.36).toFixed(2) + '" fill="' + o.nucleus + '"/>';
    return s;
  }
  return { hash: hash, pts: pts, cell: cell, d: d, mark: mark, version: '0.1.0' };
});

/* asoc sfx — the sounds of moving through an interface, made on the device.
   Square and triangle waves with fast envelopes, in the manner of a games console. Nothing is loaded.
   API: var s = ASOC.sfx.create({ store }) → s.play(kind), s.on(), s.setOn(v), s.vol(), s.setVol(0..100), s.define(kind, fn(note))
   Kinds: move, hover, tick, select, back, open, close, done, nope. `store` is { get(key, fallback), set(key, value) } or omitted. */
(function (root, factory) {
  var api = factory();
  root.ASOC = root.ASOC || {}; root.ASOC.sfx = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function create(opts) {
    opts = opts || {};
    var store = opts.store || { get: function (k, f) { return f; }, set: function () {} };
    var ctx = null, master = null, last = 0, lastKind = '';
    var on = store.get('sfx', true), vol = store.get('sfxVol', 40);
    function ensure() {
      if (ctx) return ctx;
      try {
        var AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return null;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = vol / 100 * 0.25; master.connect(ctx.destination);
      } catch (e) { ctx = null; }
      return ctx;
    }
    function note(type, f, at, len, level, slideTo) {
      var c = ensure(); if (!c) return;
      var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + len + 0.02);
    }
    var SOUNDS = {
      move: function () { note('square', 1480, 0, 0.045, 0.22); },
      hover: function () { note('square', 1760, 0, 0.03, 0.09); },
      tick: function () { note('triangle', 880, 0, 0.06, 0.4); },
      select: function () { note('square', 659, 0, 0.06, 0.3); note('square', 988, 0.06, 0.08, 0.3); },
      back: function () { note('square', 988, 0, 0.06, 0.26); note('square', 659, 0.06, 0.08, 0.26); },
      open: function () { note('triangle', 330, 0, 0.14, 0.35, 660); },
      close: function () { note('triangle', 660, 0, 0.12, 0.3, 330); },
      done: function () { note('square', 523, 0, 0.07, 0.3); note('square', 659, 0.07, 0.07, 0.3); note('square', 784, 0.14, 0.12, 0.34); },
      nope: function () { note('square', 110, 0, 0.09, 0.3); }
    };
    var GAP = { hover: 70, move: 40 };
    var api = {
      play: function (kind) {
        if (!on || !SOUNDS[kind]) return;
        var now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (now - last < (GAP[kind] || 30) && (kind === lastKind || kind === 'hover')) return;
        last = now; lastKind = kind;
        try { if (ctx && ctx.state === 'suspended') ctx.resume(); SOUNDS[kind](); } catch (e) { /* silence is fine */ }
      },
      on: function () { return on; },
      setOn: function (v) { on = !!v; store.set('sfx', on); if (on) api.play('select'); },
      vol: function () { return vol; },
      setVol: function (v) { vol = Math.max(0, Math.min(100, v)); store.set('sfxVol', vol); if (master) master.gain.value = vol / 100 * 0.25; api.play('tick'); },
      define: function (kind, fn) { SOUNDS[kind] = function () { fn(note); }; },
      ensure: ensure
    };
    if (typeof window !== 'undefined') ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { if (on) ensure(); }, { passive: true, once: true }); });
    return api;
  }
  return { create: create, version: '0.1.0' };
});

/* asoc ambience — background sound and prompt-made music from a few oscillators and shaped noise. No samples, no
   network, nothing fetched: everything here is synthesised on the device, so it is the same in every app and
   costs nothing to carry. Two parts:

   ASOC.ambience.create({ store })      → { set(kind), kind(), level(v), kinds }
     kinds: 'rain' 'storm' 'fire' 'wind' 'forest' 'sea' 'off'
     Filtered noise with slow modulation and random events (drops, pops, gusts, rumbles, birds, waves).

   ASOC.muse.create({ store })          → { play(prompt), stop(), playing(), level(v), describe(prompt) }
     A procedural composer: the prompt's words pick tempo, mode, instruments and patterns ("heroic questing",
     "fast techno race", "quiet rain piano", "menacing drone"). It is a rule-based engine, not a model — describe()
     returns the reading it made of the prompt so the host can show it. A model that writes music belongs to the
     routing engine, with the user's own key, later; this plays in the meantime and never phones anyone.

   Both honour the page's audio context lazily (created on first user gesture) and a stored level. */
(function (root) {
  'use strict';
  var ASOC = root.ASOC = root.ASOC || {};
  function ctxOf() { var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null; if (!ASOC._actx) ASOC._actx = new AC(); if (ASOC._actx.state === 'suspended') ASOC._actx.resume(); return ASOC._actx; }
  function noiseBuf(ac, colour) {
    var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      if (colour === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (colour === 'pink') { b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
      else d[i] = w;
    }
    return b;
  }
  function src(ac, colour) { var s = ac.createBufferSource(); s.buffer = noiseBuf(ac, colour); s.loop = true; return s; }
  function lfo(ac, hz, depth, target) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); return o; }

  // ---------------------------------------------------------------- ambience
  function createAmbience(cfg) {
    cfg = cfg || {};
    var store = cfg.store || { get: function (k, d) { return d; }, set: function () {} };
    var A = { kind: store.get('ambience', 'off'), level: store.get('ambienceLevel', 0.5), nodes: [], master: null, timers: [], ac: null };
    function stop() { A.timers.forEach(clearTimeout); A.timers = []; A.nodes.forEach(function (n) { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} }); A.nodes = []; if (A.master) { try { A.master.disconnect(); } catch (e) {} A.master = null; } }
    function later(fn, ms) { var t = setTimeout(fn, ms); A.timers.push(t); return t; }
    function master(ac) { var g = ac.createGain(); g.gain.value = 0; g.connect(ac.destination); g.gain.linearRampToValueAtTime(A.level * 0.6, ac.currentTime + 2.5); A.master = g; return g; }
    function band(ac, colour, type, hz, q, gain, out) { var s = src(ac, colour), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q || 0.7; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(out); s.start(); A.nodes.push(s, f, g); return { s: s, f: f, g: g }; }
    function blip(ac, out, hz, dur, gain, type) { var o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = hz; g.gain.value = 0; o.connect(g); g.connect(out); var t = ac.currentTime; g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.start(t); o.stop(t + dur + 0.02); }
    function burst(ac, out, colour, hz, dur, gain) { var s = src(ac, colour), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.2; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); var t = ac.currentTime; g.gain.linearRampToValueAtTime(gain, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t); s.stop(t + dur + 0.05); }
    var KINDS = {
      off: function () {},
      rain: function (ac, out) {
        var r = band(ac, 'pink', 'highpass', 900, 0.5, 0.35, out); lfo(ac, 0.07, 0.08, r.g.gain);
        band(ac, 'brown', 'lowpass', 300, 0.5, 0.25, out);
        (function drop() { blip(ac, out, 2400 + Math.random() * 3000, 0.03 + Math.random() * 0.05, 0.04 + Math.random() * 0.05, 'triangle'); later(drop, 40 + Math.random() * 180); })();
      },
      storm: function (ac, out) {
        KINDS.rain(ac, out);
        var w = band(ac, 'pink', 'bandpass', 420, 0.6, 0.3, out); lfo(ac, 0.05, 240, w.f.frequency); lfo(ac, 0.11, 0.12, w.g.gain);
        (function thunder() { burst(ac, out, 'brown', 70 + Math.random() * 60, 2.5 + Math.random() * 4, 0.9); later(thunder, 9000 + Math.random() * 25000); })();
      },
      fire: function (ac, out) {
        var h = band(ac, 'brown', 'lowpass', 220, 0.4, 0.5, out); lfo(ac, 0.19, 0.12, h.g.gain);
        band(ac, 'pink', 'bandpass', 1800, 0.8, 0.07, out);
        (function crackle() { var n = 1 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) later(function () { burst(ac, out, 'white', 2500 + Math.random() * 4000, 0.02 + Math.random() * 0.06, 0.25 + Math.random() * 0.3); }, Math.random() * 120); later(crackle, 120 + Math.random() * 900); })();
      },
      wind: function (ac, out) {
        var w = band(ac, 'pink', 'bandpass', 500, 0.9, 0.35, out); lfo(ac, 0.08, 320, w.f.frequency); lfo(ac, 0.13, 0.15, w.g.gain);
        var w2 = band(ac, 'pink', 'bandpass', 1200, 2.5, 0.08, out); lfo(ac, 0.21, 700, w2.f.frequency);
      },
      forest: function (ac, out) {
        var w = band(ac, 'pink', 'bandpass', 700, 0.8, 0.12, out); lfo(ac, 0.06, 300, w.f.frequency);
        (function bird() { var f0 = 1800 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 4); for (var i = 0; i < n; i++) later(function () { blip(ac, out, f0 * (0.9 + Math.random() * 0.25), 0.08 + Math.random() * 0.1, 0.05, 'sine'); }, i * (90 + Math.random() * 80)); later(bird, 1500 + Math.random() * 6000); })();
        (function leaves() { burst(ac, out, 'pink', 3000, 0.6 + Math.random() * 1.2, 0.1); later(leaves, 2000 + Math.random() * 7000); })();
      },
      sea: function (ac, out) {
        var w = band(ac, 'brown', 'lowpass', 500, 0.5, 0.0, out), s = band(ac, 'pink', 'highpass', 1500, 0.5, 0.0, out);
        (function wave() { var t = ac.currentTime, d = 5 + Math.random() * 4; w.g.gain.cancelScheduledValues(t); w.g.gain.setValueAtTime(0.05, t); w.g.gain.linearRampToValueAtTime(0.5, t + d * 0.45); w.g.gain.linearRampToValueAtTime(0.05, t + d); s.g.gain.cancelScheduledValues(t); s.g.gain.setValueAtTime(0.0, t); s.g.gain.linearRampToValueAtTime(0.18, t + d * 0.5); s.g.gain.linearRampToValueAtTime(0.0, t + d); later(wave, d * 1000 + Math.random() * 1500); })();
      }
    };
    function start() {
      stop(); if (A.kind === 'off') return;
      var ac = ctxOf(); if (!ac) return; A.ac = ac;
      KINDS[A.kind](ac, master(ac));
    }
    return {
      kinds: Object.keys(KINDS),
      kind: function () { return A.kind; },
      set: function (k) { A.kind = KINDS[k] ? k : 'off'; store.set('ambience', A.kind); start(); },
      level: function (v) { if (v == null) return A.level; A.level = Math.max(0, Math.min(1, v)); store.set('ambienceLevel', A.level); if (A.master) A.master.gain.linearRampToValueAtTime(A.level * 0.6, A.ac.currentTime + 0.2); return A.level; },
      stop: stop, resume: function () { if (A.kind !== 'off' && !A.master) start(); }
    };
  }

  // ---------------------------------------------------------------- muse: music from a prompt, by rule
  var MODES = { ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], pent: [0, 2, 4, 7, 9] };
  var WORDS = [
    // [regex, patch] — the first wins for each field; later ones fill what is still unset
    [/techno|rave|race|racing|fast|drive|chase|sprint|hurry|speed/, { bpm: 140, mode: 'phrygian', drums: 'four', bass: 'saw', lead: 'arp', pad: 'none', mood: 'fast techno' }],
    [/hero|heroic|quest|epic|adventure|march|brave|triumph/, { bpm: 92, mode: 'dorian', drums: 'march', bass: 'sub', lead: 'brass', pad: 'strings', mood: 'heroic questing' }],
    [/calm|rain|quiet|soft|sleep|lofi|lo-fi|study|focus|ambient|still/, { bpm: 68, mode: 'lydian', drums: 'brush', bass: 'none', lead: 'piano', pad: 'warm', mood: 'calm, for focus' }],
    [/dark|menac|dread|tense|horror|danger|drone|ominous/, { bpm: 60, mode: 'phrygian', drums: 'none', bass: 'drone', lead: 'none', pad: 'cold', mood: 'dark drone' }],
    [/happy|bright|sunny|play|joy|bounce|pop/, { bpm: 118, mode: 'ionian', drums: 'pop', bass: 'pluck', lead: 'arp', pad: 'warm', mood: 'bright and bouncy' }],
    [/sad|melanch|loss|grief|slow|blue/, { bpm: 64, mode: 'aeolian', drums: 'none', bass: 'sub', lead: 'piano', pad: 'strings', mood: 'slow and blue' }],
    [/space|cosmic|star|nebula|orbit|float/, { bpm: 76, mode: 'lydian', drums: 'none', bass: 'sub', lead: 'arp', pad: 'cold', mood: 'floating' }],
    [/jazz|swing|smoky|lounge/, { bpm: 104, mode: 'dorian', drums: 'brush', bass: 'walk', lead: 'piano', pad: 'none', mood: 'smoky swing' }],
    [/folk|village|tavern|pent|east|zen/, { bpm: 96, mode: 'pent', drums: 'hand', bass: 'pluck', lead: 'pluck', pad: 'none', mood: 'a village tune' }]
  ];
  function readPrompt(p) {
    var out = {}, s = String(p || '').toLowerCase(), hits = [];
    WORDS.forEach(function (w) { if (w[0].test(s)) { hits.push(w[1].mood); Object.keys(w[1]).forEach(function (k) { if (out[k] == null) out[k] = w[1][k]; }); } });
    var m = s.match(/(\d{2,3})\s*bpm/); if (m) out.bpm = +m[1];
    if (/minor/.test(s)) out.mode = 'aeolian'; if (/major/.test(s)) out.mode = 'ionian';
    if (/no drums|without drums|drumless/.test(s)) out.drums = 'none';
    var d = { bpm: 96, mode: 'dorian', drums: 'light', bass: 'sub', lead: 'arp', pad: 'warm', mood: 'a steady mood' };
    Object.keys(d).forEach(function (k) { if (out[k] == null) out[k] = d[k]; });
    out.read = hits.length ? hits.join(', ') : 'nothing I know a word for, so a steady default';
    return out;
  }
  function createMuse(cfg) {
    cfg = cfg || {};
    var store = cfg.store || { get: function (k, d) { return d; }, set: function () {} };
    var M = { on: false, level: store.get('museLevel', 0.5), ac: null, master: null, timer: 0, step: 0, plan: null, nodes: [] };
    function stop() { clearTimeout(M.timer); M.on = false; if (M.master) { try { M.master.gain.linearRampToValueAtTime(0, M.ac.currentTime + 0.6); } catch (e) {} var g = M.master; setTimeout(function () { try { g.disconnect(); } catch (e) {} }, 800); M.master = null; } M.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); M.nodes = []; }
    function voice(ac, out, type, hz, t, dur, gain, attack, filt) {
      var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = type; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.value = filt || 2400; f.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
    function drum(ac, out, kind, t) {
      if (kind === 'kick') { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); }
      else { var s = src(ac, kind === 'snare' ? 'pink' : 'white'), f = ac.createBiquadFilter(), g2 = ac.createGain(); f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800; g2.gain.setValueAtTime(kind === 'hat' ? 0.18 : 0.45, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.05 : 0.16)); s.connect(f); f.connect(g2); g2.connect(out); s.start(t); s.stop(t + 0.2); }
    }
    function hz(root, deg, oct, mode) { var sc = MODES[mode] || MODES.dorian, n = sc[((deg % sc.length) + sc.length) % sc.length] + 12 * (Math.floor(deg / sc.length) + oct); return root * Math.pow(2, n / 12); }
    function schedule() {
      if (!M.on) return;
      var ac = M.ac, P = M.plan, beat = 60 / P.bpm, t = M.next, step = M.step, out = M.master;
      var bar = Math.floor(step / 16), s16 = step % 16, chord = [0, 3, 4, 5][bar % 4] * 0;   // progression by degree: I, iv-ish, V-ish, vi-ish
      var prog = [0, 5, 3, 4], deg0 = prog[bar % 4];
      // drums
      if (P.drums === 'four') { if (s16 % 4 === 0) drum(ac, out, 'kick', t); if (s16 % 2 === 1) drum(ac, out, 'hat', t); if (s16 % 8 === 4) drum(ac, out, 'snare', t); }
      else if (P.drums === 'march') { if (s16 % 4 === 0 || s16 === 6 || s16 === 10) drum(ac, out, 'kick', t); if (s16 % 8 === 4) drum(ac, out, 'snare', t); if (s16 % 4 === 2) drum(ac, out, 'hat', t); }
      else if (P.drums === 'pop') { if (s16 === 0 || s16 === 8 || s16 === 11) drum(ac, out, 'kick', t); if (s16 % 8 === 4) drum(ac, out, 'snare', t); if (s16 % 2 === 0) drum(ac, out, 'hat', t); }
      else if (P.drums === 'brush' || P.drums === 'light' || P.drums === 'hand') { if (s16 % 8 === 0) drum(ac, out, 'kick', t); if (s16 % 4 === 2 && P.drums !== 'brush') drum(ac, out, 'hat', t); if (P.drums === 'hand' && s16 % 8 === 4) drum(ac, out, 'snare', t); }
      // bass
      var rootHz = 110 * Math.pow(2, (P.key || 0) / 12);
      if (P.bass === 'saw' && s16 % 2 === 0) voice(ac, out, 'sawtooth', hz(rootHz, deg0, -1, P.mode), t, beat * 0.45, 0.32, 0.005, 900);
      else if (P.bass === 'sub' && s16 % 8 === 0) voice(ac, out, 'sine', hz(rootHz, deg0, -1, P.mode), t, beat * 1.9, 0.5, 0.02, 400);
      else if (P.bass === 'pluck' && s16 % 4 === 0) voice(ac, out, 'triangle', hz(rootHz, deg0, 0, P.mode), t, beat * 0.6, 0.35, 0.005, 1400);
      else if (P.bass === 'walk' && s16 % 4 === 0) voice(ac, out, 'triangle', hz(rootHz, deg0 + [0, 2, 4, 5][(s16 / 4) | 0], 0, P.mode), t, beat * 0.8, 0.32, 0.01, 1200);
      else if (P.bass === 'drone' && s16 === 0) voice(ac, out, 'sawtooth', hz(rootHz, 0, -1, P.mode), t, beat * 16, 0.22, 2, 500);
      // pad: a chord held across the bar
      if (P.pad !== 'none' && s16 === 0) [0, 2, 4].forEach(function (d) { voice(ac, out, P.pad === 'cold' ? 'sine' : P.pad === 'strings' ? 'sawtooth' : 'triangle', hz(rootHz, deg0 + d, 1, P.mode), t, beat * 4 * 0.98, P.pad === 'strings' ? 0.07 : 0.12, beat * 1.2, P.pad === 'cold' ? 1600 : 1100); });
      // lead
      if (P.lead === 'arp' && s16 % 2 === 0) voice(ac, out, 'square', hz(rootHz, deg0 + [0, 2, 4, 7, 4, 2][(s16 / 2) % 6], 2, P.mode), t, beat * 0.4, 0.09, 0.005, 2600);
      else if (P.lead === 'brass' && (s16 === 0 || s16 === 6 || s16 === 12)) voice(ac, out, 'sawtooth', hz(rootHz, deg0 + [0, 4, 2][(s16 / 6) | 0], 2, P.mode), t, beat * 1.4, 0.1, 0.08, 1800);
      else if (P.lead === 'piano' && (s16 % 4 === 0 || (s16 % 8 === 6 && Math.random() < 0.6))) voice(ac, out, 'triangle', hz(rootHz, deg0 + [0, 2, 4, 6][Math.floor(Math.random() * 4)], 2, P.mode), t, beat * 1.6, 0.14, 0.004, 3000);
      else if (P.lead === 'pluck' && s16 % 2 === 0 && Math.random() < 0.7) voice(ac, out, 'triangle', hz(rootHz, deg0 + Math.floor(Math.random() * 5), 2, P.mode), t, beat * 0.5, 0.12, 0.003, 2500);
      M.step++; M.next += beat / 4;
      var ahead = (M.next - ac.currentTime) * 1000;
      M.timer = setTimeout(schedule, Math.max(10, ahead - 120));
    }
    return {
      describe: readPrompt,
      playing: function () { return M.on; },
      play: function (prompt) {
        stop(); var ac = ctxOf(); if (!ac) return null;
        M.ac = ac; M.plan = readPrompt(prompt); M.plan.key = Math.floor(Math.random() * 5) - 2; M.on = true; M.step = 0; M.next = ac.currentTime + 0.1;
        M.master = ac.createGain(); M.master.gain.value = 0; M.master.connect(ac.destination); M.master.gain.linearRampToValueAtTime(M.level * 0.5, ac.currentTime + 1.5);
        store.set('musePrompt', String(prompt || ''));
        schedule(); return M.plan;
      },
      stop: stop,
      level: function (v) { if (v == null) return M.level; M.level = Math.max(0, Math.min(1, v)); store.set('museLevel', M.level); if (M.master) M.master.gain.linearRampToValueAtTime(M.level * 0.5, M.ac.currentTime + 0.2); return M.level; }
    };
  }
  ASOC.ambience = { create: createAmbience, version: '0.1.0' };
  ASOC.muse = { create: createMuse, version: '0.1.0', read: readPrompt };
  if (typeof module !== 'undefined' && module.exports) module.exports = { ambience: ASOC.ambience, muse: ASOC.muse };
})(typeof window !== 'undefined' ? window : globalThis);

/* asoc rose — twenty-four hours as a rose. Series stack outward from a hub on one square-root scale, so area is count.
   API: ASOC.rose.draw(ctx, cx, cy, R, series, opts)
     series: [{ vals: number[24], col: 'r,g,b', a: alpha }], stacked in order
     opts: { rem, hour (lit hour), range: [h0, h1) lit, dots: [{h, col, a, r, row}], caption, sub, now: true,
             hub: fn(ctx, cx, cy, r0) to draw the hub (default a thin ring), ink: 'r,g,b', mono: font, sans: font, segs: [[h0,h1,name]], hotSeg: index }
   ASOC.rose.hit(cx, cy, R, x, y) → hour under a point, or null. */
(function (root, factory) {
  var api = factory();
  root.ASOC = root.ASOC || {}; root.ASOC.rose = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var TAU = Math.PI * 2;
  function rgba(c, a) { return 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function draw(g, cx, cy, R, series, o) {
    o = o || {};
    var INK = o.ink || '236,232,228', rem = o.rem || 16, mono = o.mono || 'ui-monospace, monospace', sans = o.sans || 'system-ui, sans-serif';
    var r0 = R * 0.3, span = R - r0 - rem * 0.9, max = 1, tot = [], h;
    for (h = 0; h < 24; h++) tot.push(0);
    series.forEach(function (s) { for (var i = 0; i < 24; i++) tot[i] += s.vals[i] || 0; });
    for (h = 0; h < 24; h++) max = Math.max(max, tot[h]);
    var hov = o.hour, range = o.range, now = new Date().getHours();
    function ang(hh) { return hh / 24 * TAU - Math.PI / 2; }
    function wedge(hh, ri, ro, col, a) {
      if (ro - ri < 0.4) return;
      g.beginPath(); g.arc(cx, cy, ro, ang(hh) + 0.02, ang(hh + 1) - 0.02); g.arc(cx, cy, ri, ang(hh + 1) - 0.02, ang(hh) + 0.02, true); g.closePath();
      g.fillStyle = rgba(col, a); g.fill();
    }
    if (o.hub) o.hub(g, cx, cy, r0); else { g.strokeStyle = rgba(INK, 0.24); g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r0, 0, TAU); g.stroke(); }
    g.font = '400 ' + Math.round(rem * 0.5) + 'px ' + mono; g.fillStyle = rgba(INK, 0.42); g.textAlign = 'center'; g.textBaseline = 'middle';
    [0, 6, 12, 18].forEach(function (hh) { var a = ang(hh), rr = R - rem * 0.38; g.fillText(pad(hh), cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); });
    for (h = 0; h < 24; h++) {
      var lit = hov == null ? (range ? (h >= range[0] && h < range[1]) : true) : h === hov, dim = lit ? 1 : 0.28, acc = 0;
      for (var si = 0; si < series.length; si++) {
        var v = series[si].vals[h] || 0; if (!v) continue;
        wedge(h, r0 + span * Math.sqrt(acc / max), r0 + span * Math.sqrt((acc + v) / max), series[si].col || INK, (series[si].a == null ? 0.7 : series[si].a) * dim);
        acc += v;
      }
      if (!tot[h]) { g.fillStyle = rgba(INK, 0.16 * dim); g.beginPath(); g.arc(cx + Math.cos(ang(h + 0.5)) * (r0 + 2.5), cy + Math.sin(ang(h + 0.5)) * (r0 + 2.5), 0.9, 0, TAU); g.fill(); }
    }
    if (o.now !== false) {
      g.strokeStyle = rgba(INK, 0.75); g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx + Math.cos(ang(now + 0.5)) * (r0 - rem * 0.25), cy + Math.sin(ang(now + 0.5)) * (r0 - rem * 0.25)); g.lineTo(cx + Math.cos(ang(now + 0.5)) * (R - rem * 0.75), cy + Math.sin(ang(now + 0.5)) * (R - rem * 0.75)); g.stroke();
    }
    (o.dots || []).forEach(function (d) {
      var a = ang(d.h + 0.5), rr = r0 - rem * 0.28 - (d.row || 0) * rem * 0.22;
      g.fillStyle = rgba(d.col || INK, d.a == null ? 0.7 : d.a); g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, d.r || 1.4, 0, TAU); g.fill();
    });
    if (o.segs) {
      var rr2 = R - rem * 0.08;
      o.segs.forEach(function (sg, i) {
        var a0 = sg[0] / 24 * TAU - Math.PI / 2 + 0.03, a1 = sg[1] / 24 * TAU - Math.PI / 2 - 0.03, on = i === o.hotSeg;
        g.beginPath(); g.arc(cx, cy, rr2, a0, a1); g.strokeStyle = rgba(INK, on ? 0.9 : 0.16); g.lineWidth = on ? 2 : 1; g.stroke();
        if (on && sg[2]) { var am = (a0 + a1) / 2; g.font = '400 ' + Math.round(rem * 0.46) + 'px ' + mono; g.fillStyle = rgba(INK, 0.8); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sg[2], cx + Math.cos(am) * (R + rem * 0.85), cy + Math.sin(am) * (R + rem * 0.85)); }
      });
    }
    if (o.caption) {
      g.font = '400 ' + Math.round(rem * 0.52) + 'px ' + sans; g.fillStyle = rgba(INK, 0.5); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(o.caption.length > 26 ? o.caption.slice(0, 25) + '…' : o.caption, cx, cy + R + rem * 0.85);
      if (o.sub) { g.font = '400 ' + Math.round(rem * 0.44) + 'px ' + mono; g.fillStyle = rgba(INK, 0.34); g.fillText(o.sub, cx, cy + R + rem * 1.55); }
    }
    return { cx: cx, cy: cy, R: R, r0: r0 };
  }
  function hit(cx, cy, R, x, y) {
    var dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy);
    if (r > R || r < R * 0.15) return null;
    return Math.floor((((Math.atan2(dy, dx) + Math.PI / 2) % TAU + TAU) % TAU) / TAU * 24) % 24;
  }
  return { draw: draw, hit: hit, version: '0.1.0' };
});

/* asoc brands — generated by tools/brands-from-simple-icons.js from simple-icons (CC0 paths; each mark belongs to its owner).
   Marks identify a language, library or platform; a host app shows them behind a setting. API: ASOC.brands.get(name) → {title, hex, on, path?}; ASOC.brands.svg(name, size, colour); ASOC.brands.draw(ctx, name, x, y, size, colour) */
(function (root, factory) { var api = factory(); root.ASOC = root.ASOC || {}; root.ASOC.brands = api; if (typeof module !== "undefined" && module.exports) module.exports = api; })(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var B = {"Kotlin":{"title":"Kotlin","hex":"7F52FF","on":"7F52FF","slug":"kotlin","path":"M24 24H0V0h24L12 12Z"},"JavaScript":{"title":"JavaScript","hex":"F7DF1E","on":"F7DF1E","slug":"javascript","path":"M0 0h24v24H0V0zm22.034 18.276c-.175-1.095-.888-2.015-3.003-2.873-.736-.345-1.554-.585-1.797-1.14-.091-.33-.105-.51-.046-.705.15-.646.915-.84 1.515-.66.39.12.75.42.976.9 1.034-.676 1.034-.676 1.755-1.125-.27-.42-.404-.601-.586-.78-.63-.705-1.469-1.065-2.834-1.034l-.705.089c-.676.165-1.32.525-1.71 1.005-1.14 1.291-.811 3.541.569 4.471 1.365 1.02 3.361 1.244 3.616 2.205.24 1.17-.87 1.545-1.966 1.41-.811-.18-1.26-.586-1.755-1.336l-1.83 1.051c.21.48.45.689.81 1.109 1.74 1.756 6.09 1.666 6.871-1.004.029-.09.24-.705.074-1.65l.046.067zm-8.983-7.245h-2.248c0 1.938-.009 3.864-.009 5.805 0 1.232.063 2.363-.138 2.711-.33.689-1.18.601-1.566.48-.396-.196-.597-.466-.83-.855-.063-.105-.11-.196-.127-.196l-1.825 1.125c.305.63.75 1.172 1.324 1.517.855.51 2.004.675 3.207.405.783-.226 1.458-.691 1.811-1.411.51-.93.402-2.07.397-3.346.012-2.054 0-4.109 0-6.179l.004-.056z"},"HTML and CSS":{"title":"HTML5","hex":"E34F26","on":"E34F26","slug":"html5","path":"M1.5 0h21l-1.91 21.563L11.977 24l-8.564-2.438L1.5 0zm7.031 9.75l-.232-2.718 10.059.003.23-2.622L5.412 4.41l.698 8.01h9.126l-.326 3.426-2.91.804-2.955-.81-.188-2.11H6.248l.33 4.171L12 19.351l5.379-1.443.744-8.157H8.531z"},"Python":{"title":"Python","hex":"3776AB","on":"3776AB","slug":"python","path":"M14.25.18l.9.2.73.26.59.3.45.32.34.34.25.34.16.33.1.3.04.26.02.2-.01.13V8.5l-.05.63-.13.55-.21.46-.26.38-.3.31-.33.25-.35.19-.35.14-.33.1-.3.07-.26.04-.21.02H8.77l-.69.05-.59.14-.5.22-.41.27-.33.32-.27.35-.2.36-.15.37-.1.35-.07.32-.04.27-.02.21v3.06H3.17l-.21-.03-.28-.07-.32-.12-.35-.18-.36-.26-.36-.36-.35-.46-.32-.59-.28-.73-.21-.88-.14-1.05-.05-1.23.06-1.22.16-1.04.24-.87.32-.71.36-.57.4-.44.42-.33.42-.24.4-.16.36-.1.32-.05.24-.01h.16l.06.01h8.16v-.83H6.18l-.01-2.75-.02-.37.05-.34.11-.31.17-.28.25-.26.31-.23.38-.2.44-.18.51-.15.58-.12.64-.1.71-.06.77-.04.84-.02 1.27.05zm-6.3 1.98l-.23.33-.08.41.08.41.23.34.33.22.41.09.41-.09.33-.22.23-.34.08-.41-.08-.41-.23-.33-.33-.22-.41-.09-.41.09zm13.09 3.95l.28.06.32.12.35.18.36.27.36.35.35.47.32.59.28.73.21.88.14 1.04.05 1.23-.06 1.23-.16 1.04-.24.86-.32.71-.36.57-.4.45-.42.33-.42.24-.4.16-.36.09-.32.05-.24.02-.16-.01h-8.22v.82h5.84l.01 2.76.02.36-.05.34-.11.31-.17.29-.25.25-.31.24-.38.2-.44.17-.51.15-.58.13-.64.09-.71.07-.77.04-.84.01-1.27-.04-1.07-.14-.9-.2-.73-.25-.59-.3-.45-.33-.34-.34-.25-.34-.16-.33-.1-.3-.04-.25-.02-.2.01-.13v-5.34l.05-.64.13-.54.21-.46.26-.38.3-.32.33-.24.35-.2.35-.14.33-.1.3-.06.26-.04.21-.02.13-.01h5.84l.69-.05.59-.14.5-.21.41-.28.33-.32.27-.35.2-.36.15-.36.1-.35.07-.32.04-.28.02-.21V6.07h2.09l.14.01zm-6.47 14.25l-.23.33-.08.41.08.41.23.33.33.23.41.08.41-.08.33-.23.23-.33.08-.41-.08-.41-.23-.33-.33-.23-.41-.08-.41.08z"},"Shell":{"title":"GNU Bash","hex":"4EAA25","on":"4EAA25","slug":"gnubash","path":"M21.038,4.9l-7.577-4.498C13.009,0.134,12.505,0,12,0c-0.505,0-1.009,0.134-1.462,0.403L2.961,4.9 C2.057,5.437,1.5,6.429,1.5,7.503v8.995c0,1.073,0.557,2.066,1.462,2.603l7.577,4.497C10.991,23.866,11.495,24,12,24 c0.505,0,1.009-0.134,1.461-0.402l7.577-4.497c0.904-0.537,1.462-1.529,1.462-2.603V7.503C22.5,6.429,21.943,5.437,21.038,4.9z M15.17,18.946l0.013,0.646c0.001,0.078-0.05,0.167-0.111,0.198l-0.383,0.22c-0.061,0.031-0.111-0.007-0.112-0.085L14.57,19.29 c-0.328,0.136-0.66,0.169-0.872,0.084c-0.04-0.016-0.057-0.075-0.041-0.142l0.139-0.584c0.011-0.046,0.036-0.092,0.069-0.121 c0.012-0.011,0.024-0.02,0.036-0.026c0.022-0.011,0.043-0.014,0.062-0.006c0.229,0.077,0.521,0.041,0.802-0.101 c0.357-0.181,0.596-0.545,0.592-0.907c-0.003-0.328-0.181-0.465-0.613-0.468c-0.55,0.001-1.064-0.107-1.072-0.917 c-0.007-0.667,0.34-1.361,0.889-1.8l-0.007-0.652c-0.001-0.08,0.048-0.168,0.111-0.2l0.37-0.236 c0.061-0.031,0.111,0.007,0.112,0.087l0.006,0.653c0.273-0.109,0.511-0.138,0.726-0.088c0.047,0.012,0.067,0.076,0.048,0.151 l-0.144,0.578c-0.011,0.044-0.036,0.088-0.065,0.116c-0.012,0.012-0.025,0.021-0.038,0.028c-0.019,0.01-0.038,0.013-0.057,0.009 c-0.098-0.022-0.332-0.073-0.699,0.113c-0.385,0.195-0.52,0.53-0.517,0.778c0.003,0.297,0.155,0.387,0.681,0.396 c0.7,0.012,1.003,0.318,1.01,1.023C16.105,17.747,15.736,18.491,15.17,18.946z M19.143,17.859c0,0.06-0.008,0.116-0.058,0.145 l-1.916,1.164c-0.05,0.029-0.09,0.004-0.09-0.056v-0.494c0-0.06,0.037-0.093,0.087-0.122l1.887-1.129 c0.05-0.029,0.09-0.004,0.09,0.056V17.859z M20.459,6.797l-7.168,4.427c-0.894,0.523-1.553,1.109-1.553,2.187v8.833 c0,0.645,0.26,1.063,0.66,1.184c-0.131,0.023-0.264,0.039-0.398,0.039c-0.42,0-0.833-0.114-1.197-0.33L3.226,18.64 c-0.741-0.44-1.201-1.261-1.201-2.142V7.503c0-0.881,0.46-1.702,1.201-2.142l7.577-4.498c0.363-0.216,0.777-0.33,1.197-0.33 c0.419,0,0.833,0.114,1.197,0.33l7.577,4.498c0.624,0.371,1.046,1.013,1.164,1.732C21.686,6.557,21.12,6.411,20.459,6.797z"},"TypeScript":{"title":"TypeScript","hex":"3178C6","on":"3178C6","slug":"typescript","path":"M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z"},"C and C++":{"title":"C++","hex":"00599C","on":"9EC0D9","slug":"cplusplus","path":"M22.394 6c-.167-.29-.398-.543-.652-.69L12.926.22c-.509-.294-1.34-.294-1.848 0L2.26 5.31c-.508.293-.923 1.013-.923 1.6v10.18c0 .294.104.62.271.91.167.29.398.543.652.69l8.816 5.09c.508.293 1.34.293 1.848 0l8.816-5.09c.254-.147.485-.4.652-.69.167-.29.27-.616.27-.91V6.91c.003-.294-.1-.62-.268-.91zM12 19.11c-3.92 0-7.109-3.19-7.109-7.11 0-3.92 3.19-7.11 7.11-7.11a7.133 7.133 0 016.156 3.553l-3.076 1.78a3.567 3.567 0 00-3.08-1.78A3.56 3.56 0 008.444 12 3.56 3.56 0 0012 15.555a3.57 3.57 0 003.08-1.778l3.078 1.78A7.135 7.135 0 0112 19.11zm7.11-6.715h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79zm2.962 0h-.79v.79h-.79v-.79h-.79v-.79h.79v-.79h.79v.79h.79z"},"GLSL":{"title":"OpenGL","hex":"5586A4","on":"5586A4","slug":"opengl","path":"M3.607 13.88c1.32 1.197 3.862 2.008 6.781 2.008 2.375 0 4.503-.481 5.923-1.325-1.555 1.413-4.328 2.41-7.495 2.41C3.947 16.972 0 14.745 0 11.999c0-2.747 3.948-4.973 8.818-4.972 3.179.001 5.96 1.001 7.511 2.425-1.421-.85-3.558-1.34-5.941-1.34-2.828 0-5.303.761-6.655 1.897.01-.004.019-.008.028-.013.253-.119.548-.179.885-.179.336 0 .631.06.885.179.253.12.465.28.635.48.171.201.298.431.383.691.086.26.128.531.128.812 0 .282-.042.553-.128.813-.085.26-.212.49-.383.691-.17.2-.382.359-.635.477-.254.117-.549.176-.885.176-.337 0-.632-.059-.885-.176a2.2 2.2 0 0 1-.154-.08m-.347-1.283c.056.203.143.385.262.547s.271.292.458.391q.279.147.666.147t.666-.147c.186-.099.339-.229.458-.391s.206-.344.261-.547a2.3 2.3 0 0 0 0-1.232c-.055-.203-.142-.385-.261-.547s-.272-.293-.458-.391-.408-.148-.666-.148-.48.05-.666.148c-.187.099-.339.229-.458.391s-.206.344-.262.547c-.055.202-.083.407-.083.616 0 .208.028.414.083.616m4.254-1.183v.356h.009c.073-.146.187-.252.344-.318.156-.066.328-.099.515-.099.208 0 .39.037.544.112.155.074.283.175.385.302.103.128.18.274.232.441.052.166.078.342.078.529s-.025.363-.075.529c-.051.167-.127.312-.229.435-.103.124-.231.222-.386.293-.154.071-.334.107-.539.107-.066 0-.139-.007-.221-.02a1.25 1.25 0 0 1-.242-.067.94.94 0 0 1-.227-.125.67.67 0 0 1-.179-.196h-.009v1.359h-.446v-3.638zm1.585.936c-.033-.117-.083-.222-.151-.313-.067-.092-.154-.165-.26-.219-.105-.054-.229-.081-.371-.081-.149 0-.275.028-.379.086a.76.76 0 0 0-.255.226c-.066.094-.113.2-.143.318-.029.119-.044.24-.044.362 0 .129.016.253.047.373.031.121.08.227.148.319.067.091.155.165.262.221q.162.084.39.084c.152 0 .28-.029.382-.087a.694.694 0 0 0 .246-.229c.063-.095.108-.203.135-.325.028-.122.042-.248.042-.377 0-.122-.016-.241-.049-.358m2.799 1.527c-.201.149-.455.224-.761.224q-.324 0-.561-.102c-.159-.068-.292-.163-.4-.285-.107-.122-.188-.268-.242-.438-.054-.169-.084-.354-.091-.554 0-.2.031-.384.094-.55.062-.166.15-.311.263-.433s.248-.217.402-.285c.155-.067.325-.101.51-.101.24 0 .439.048.598.145.158.097.285.22.381.37q.144.2235.198.489c.037.177.052.345.045.505h-2.018c-.004.115.01.224.041.328.032.103.082.195.151.274.07.08.158.143.266.191.108.047.234.071.38.071.187 0 .341-.043.461-.128q.1785-.1275.237-.387h.438c-.059.295-.19.517-.392.666m-.108-1.688c-.04-.092-.093-.171-.161-.237a.77.77 0 0 0-.239-.157c-.092-.039-.194-.059-.304-.059-.115 0-.218.02-.31.059a.71.71 0 0 0-.237.16.8.8 0 0 0-.156.236c-.038.09-.06.186-.067.287h1.545a.86.86 0 0 0-.071-.289m1.259-.775v.418h.009c.185-.32.478-.479.88-.479.178 0 .326.023.445.071s.215.114.288.199c.074.085.125.186.155.303.029.117.044.247.044.39v1.733h-.446v-1.783q0-.2445-.147-.387c-.097-.095-.231-.143-.402-.143-.136 0-.253.021-.353.062-.099.04-.182.098-.248.173a.75.75 0 0 0-.149.262c-.033.1-.049.21-.049.328v1.487h-.447v-2.634zm4.908 2.606c-.202.083-.406.125-.611.125-.324 0-.616-.056-.875-.166s-.477-.262-.655-.456c-.178-.193-.314-.42-.409-.682-.095-.261-.142-.542-.142-.844 0-.31.047-.597.142-.862.094-.265.23-.496.408-.694.177-.197.395-.352.654-.464.259-.113.55-.169.875-.169.217 0 .427.032.631.096.203.064.387.158.551.282.164.125.3.277.406.459.107.182.172.391.196.626h-.889c-.055-.231-.162-.405-.32-.521-.159-.116-.35-.174-.575-.174-.21 0-.388.04-.534.119s-.265.186-.356.319q-.1365.201-.198.456-.063.255-.063.528c0 .174.021.344.063.508.041.165.108.313.199.444.091.132.209.237.356.316.146.08.324.119.534.119.309 0 .547-.076.715-.228.169-.152.267-.372.294-.661h-.936v-.681h1.776v2.237h-.591l-.095-.47c-.166.209-.35.355-.551.438m2.746-4.107v3.368h2.063v.768h-2.992V9.913zM24 13.667c0 .07-.017.134-.052.194a.389.389 0 0 1-.336.194.389.389 0 0 1-.336-.194.39.39 0 0 1-.052-.194.389.389 0 0 1 .194-.336.39.39 0 0 1 .194-.052.389.389 0 0 1 .336.194c.035.06.052.125.052.194m-.075 0c0-.086-.031-.16-.092-.221a.302.302 0 0 0-.221-.092c-.086 0-.16.031-.221.092a.302.302 0 0 0-.092.221c0 .086.031.16.092.221s.135.092.221.092.16-.031.221-.092a.302.302 0 0 0 .092-.221m-.489-.207h.186c.052 0 .09.01.114.032.023.021.035.049.035.085q0 .0405-.027.072c-.018.02-.046.035-.085.044.016.006.028.013.035.019q.0165.015.033.042c.001.002.023.042.067.12h-.122c-.039-.079-.066-.126-.079-.141-.014-.016-.028-.023-.041-.023-.003 0-.007 0-.013.001v.163h-.103zm.103.176h.045q.045 0 .063-.015a.046.046 0 0 0 .018-.037.05.05 0 0 0-.017-.038c-.012-.009-.032-.014-.06-.014h-.049z"},"Swift":{"title":"Swift","hex":"F05138","on":"F05138","slug":"swift","path":"M7.508 0c-.287 0-.573 0-.86.002-.241.002-.483.003-.724.01-.132.003-.263.009-.395.015A9.154 9.154 0 0 0 4.348.15 5.492 5.492 0 0 0 2.85.645 5.04 5.04 0 0 0 .645 2.848c-.245.48-.4.972-.495 1.5-.093.52-.122 1.05-.136 1.576a35.2 35.2 0 0 0-.012.724C0 6.935 0 7.221 0 7.508v8.984c0 .287 0 .575.002.862.002.24.005.481.012.722.014.526.043 1.057.136 1.576.095.528.25 1.02.495 1.5a5.03 5.03 0 0 0 2.205 2.203c.48.244.97.4 1.498.495.52.093 1.05.124 1.576.138.241.007.483.009.724.01.287.002.573.002.86.002h8.984c.287 0 .573 0 .86-.002.241-.001.483-.003.724-.01a10.523 10.523 0 0 0 1.578-.138 5.322 5.322 0 0 0 1.498-.495 5.035 5.035 0 0 0 2.203-2.203c.245-.48.4-.972.495-1.5.093-.52.124-1.05.138-1.576.007-.241.009-.481.01-.722.002-.287.002-.575.002-.862V7.508c0-.287 0-.573-.002-.86a33.662 33.662 0 0 0-.01-.724 10.5 10.5 0 0 0-.138-1.576 5.328 5.328 0 0 0-.495-1.5A5.039 5.039 0 0 0 21.152.645 5.32 5.32 0 0 0 19.654.15a10.493 10.493 0 0 0-1.578-.138 34.98 34.98 0 0 0-.722-.01C17.067 0 16.779 0 16.492 0H7.508zm6.035 3.41c4.114 2.47 6.545 7.162 5.549 11.131-.024.093-.05.181-.076.272l.002.001c2.062 2.538 1.5 5.258 1.236 4.745-1.072-2.086-3.066-1.568-4.088-1.043a6.803 6.803 0 0 1-.281.158l-.02.012-.002.002c-2.115 1.123-4.957 1.205-7.812-.022a12.568 12.568 0 0 1-5.64-4.838c.649.48 1.35.902 2.097 1.252 3.019 1.414 6.051 1.311 8.197-.002C9.651 12.73 7.101 9.67 5.146 7.191a10.628 10.628 0 0 1-1.005-1.384c2.34 2.142 6.038 4.83 7.365 5.576C8.69 8.408 6.208 4.743 6.324 4.86c4.436 4.47 8.528 6.996 8.528 6.996.154.085.27.154.36.213.085-.215.16-.437.224-.668.708-2.588-.09-5.548-1.893-7.992z"},"Rust":{"title":"Rust","hex":"000000","on":"9E9E9E","slug":"rust","path":"M23.8346 11.7033l-1.0073-.6236a13.7268 13.7268 0 00-.0283-.2936l.8656-.8069a.3483.3483 0 00-.1154-.578l-1.1066-.414a8.4958 8.4958 0 00-.087-.2856l.6904-.9587a.3462.3462 0 00-.2257-.5446l-1.1663-.1894a9.3574 9.3574 0 00-.1407-.2622l.49-1.0761a.3437.3437 0 00-.0274-.3361.3486.3486 0 00-.3006-.154l-1.1845.0416a6.7444 6.7444 0 00-.1873-.2268l.2723-1.153a.3472.3472 0 00-.417-.4172l-1.1532.2724a14.0183 14.0183 0 00-.2278-.1873l.0415-1.1845a.3442.3442 0 00-.49-.328l-1.076.491c-.0872-.0476-.1742-.0952-.2623-.1407l-.1903-1.1673A.3483.3483 0 0016.256.955l-.9597.6905a8.4867 8.4867 0 00-.2855-.086l-.414-1.1066a.3483.3483 0 00-.5781-.1154l-.8069.8666a9.2936 9.2936 0 00-.2936-.0284L12.2946.1683a.3462.3462 0 00-.5892 0l-.6236 1.0073a13.7383 13.7383 0 00-.2936.0284L9.9803.3374a.3462.3462 0 00-.578.1154l-.4141 1.1065c-.0962.0274-.1903.0567-.2855.086L7.744.955a.3483.3483 0 00-.5447.2258L7.009 2.348a9.3574 9.3574 0 00-.2622.1407l-1.0762-.491a.3462.3462 0 00-.49.328l.0416 1.1845a7.9826 7.9826 0 00-.2278.1873L3.8413 3.425a.3472.3472 0 00-.4171.4171l.2713 1.1531c-.0628.075-.1255.1509-.1863.2268l-1.1845-.0415a.3462.3462 0 00-.328.49l.491 1.0761a9.167 9.167 0 00-.1407.2622l-1.1662.1894a.3483.3483 0 00-.2258.5446l.6904.9587a13.303 13.303 0 00-.087.2855l-1.1065.414a.3483.3483 0 00-.1155.5781l.8656.807a9.2936 9.2936 0 00-.0283.2935l-1.0073.6236a.3442.3442 0 000 .5892l1.0073.6236c.008.0982.0182.1964.0283.2936l-.8656.8079a.3462.3462 0 00.1155.578l1.1065.4141c.0273.0962.0567.1914.087.2855l-.6904.9587a.3452.3452 0 00.2268.5447l1.1662.1893c.0456.088.0922.1751.1408.2622l-.491 1.0762a.3462.3462 0 00.328.49l1.1834-.0415c.0618.0769.1235.1528.1873.2277l-.2713 1.1541a.3462.3462 0 00.4171.4161l1.153-.2713c.075.0638.151.1255.2279.1863l-.0415 1.1845a.3442.3442 0 00.49.327l1.0761-.49c.087.0486.1741.0951.2622.1407l.1903 1.1662a.3483.3483 0 00.5447.2268l.9587-.6904a9.299 9.299 0 00.2855.087l.414 1.1066a.3452.3452 0 00.5781.1154l.8079-.8656c.0972.0111.1954.0203.2936.0294l.6236 1.0073a.3472.3472 0 00.5892 0l.6236-1.0073c.0982-.0091.1964-.0183.2936-.0294l.8069.8656a.3483.3483 0 00.578-.1154l.4141-1.1066a8.4626 8.4626 0 00.2855-.087l.9587.6904a.3452.3452 0 00.5447-.2268l.1903-1.1662c.088-.0456.1751-.0931.2622-.1407l1.0762.49a.3472.3472 0 00.49-.327l-.0415-1.1845a6.7267 6.7267 0 00.2267-.1863l1.1531.2713a.3472.3472 0 00.4171-.416l-.2713-1.1542c.0628-.0749.1255-.1508.1863-.2278l1.1845.0415a.3442.3442 0 00.328-.49l-.49-1.076c.0475-.0872.0951-.1742.1407-.2623l1.1662-.1893a.3483.3483 0 00.2258-.5447l-.6904-.9587.087-.2855 1.1066-.414a.3462.3462 0 00.1154-.5781l-.8656-.8079c.0101-.0972.0202-.1954.0283-.2936l1.0073-.6236a.3442.3442 0 000-.5892zm-6.7413 8.3551a.7138.7138 0 01.2986-1.396.714.714 0 11-.2997 1.396zm-.3422-2.3142a.649.649 0 00-.7715.5l-.3573 1.6685c-1.1035.501-2.3285.7795-3.6193.7795a8.7368 8.7368 0 01-3.6951-.814l-.3574-1.6684a.648.648 0 00-.7714-.499l-1.473.3158a8.7216 8.7216 0 01-.7613-.898h7.1676c.081 0 .1356-.0141.1356-.088v-2.536c0-.074-.0536-.0881-.1356-.0881h-2.0966v-1.6077h2.2677c.2065 0 1.1065.0587 1.394 1.2088.0901.3533.2875 1.5044.4232 1.8729.1346.413.6833 1.2381 1.2685 1.2381h3.5716a.7492.7492 0 00.1296-.0131 8.7874 8.7874 0 01-.8119.9526zM6.8369 20.024a.714.714 0 11-.2997-1.396.714.714 0 01.2997 1.396zM4.1177 8.9972a.7137.7137 0 11-1.304.5791.7137.7137 0 011.304-.579zm-.8352 1.9813l1.5347-.6824a.65.65 0 00.33-.8585l-.3158-.7147h1.2432v5.6025H3.5669a8.7753 8.7753 0 01-.2834-3.348zm6.7343-.5437V8.7836h2.9601c.153 0 1.0792.1772 1.0792.8697 0 .575-.7107.7815-1.2948.7815zm10.7574 1.4862c0 .2187-.008.4363-.0243.651h-.9c-.09 0-.1265.0586-.1265.1477v.413c0 .973-.5487 1.1846-1.0296 1.2382-.4576.0517-.9648-.1913-1.0275-.4717-.2704-1.5186-.7198-1.8436-1.4305-2.4034.8817-.5599 1.799-1.386 1.799-2.4915 0-1.1936-.819-1.9458-1.3769-2.3153-.7825-.5163-1.6491-.6195-1.883-.6195H5.4682a8.7651 8.7651 0 014.907-2.7699l1.0974 1.151a.648.648 0 00.9182.0213l1.227-1.1743a8.7753 8.7753 0 016.0044 4.2762l-.8403 1.8982a.652.652 0 00.33.8585l1.6178.7188c.0283.2875.0425.577.0425.8717zm-9.3006-9.5993a.7128.7128 0 11.984 1.0316.7137.7137 0 01-.984-1.0316zm8.3389 6.71a.7107.7107 0 01.9395-.3625.7137.7137 0 11-.9405.3635z"},"Java":{"title":"OpenJDK","hex":"000000","on":"9E9E9E","slug":"openjdk","path":"M11.915 0 11.7.215C9.515 2.4 7.47 6.39 6.046 10.483c-1.064 1.024-3.633 2.81-3.711 3.551-.093.87 1.746 2.611 1.55 3.235-.198.625-1.304 1.408-1.014 1.939.1.188.823.011 1.277-.491a13.389 13.389 0 0 0-.017 2.14c.076.906.27 1.668.643 2.232.372.563.956.911 1.667.911.397 0 .727-.114 1.024-.264.298-.149.571-.33.91-.5.68-.34 1.634-.666 3.53-.604 1.903.062 2.872.39 3.559.704.687.314 1.15.664 1.925.664.767 0 1.395-.336 1.807-.9.412-.563.631-1.33.72-2.24.06-.623.055-1.32 0-2.066.454.45 1.117.604 1.213.424.29-.53-.816-1.314-1.013-1.937-.198-.624 1.642-2.366 1.549-3.236-.08-.748-2.707-2.568-3.748-3.586C16.428 6.374 14.308 2.394 12.13.215zm.175 6.038a2.95 2.95 0 0 1 2.943 2.942 2.95 2.95 0 0 1-2.943 2.943A2.95 2.95 0 0 1 9.148 8.98a2.95 2.95 0 0 1 2.942-2.942zM8.685 7.983a3.515 3.515 0 0 0-.145.997c0 1.951 1.6 3.55 3.55 3.55 1.95 0 3.55-1.598 3.55-3.55 0-.329-.046-.648-.132-.951.334.095.64.208.915.336a42.699 42.699 0 0 1 2.042 5.829c.678 2.545 1.01 4.92.846 6.607-.082.844-.29 1.51-.606 1.94-.315.431-.713.651-1.315.651-.593 0-.932-.27-1.673-.61-.741-.338-1.825-.694-3.792-.758-1.974-.064-3.073.293-3.821.669-.375.188-.659.373-.911.5s-.466.2-.752.2c-.53 0-.876-.209-1.16-.64-.285-.43-.474-1.101-.545-1.948-.141-1.693.176-4.069.823-6.614a43.155 43.155 0 0 1 1.934-5.783c.348-.167.749-.31 1.192-.425zm-3.382 4.362a.216.216 0 0 1 .13.031c-.166.56-.323 1.116-.463 1.665a33.849 33.849 0 0 0-.547 2.555 3.9 3.9 0 0 0-.2-.39c-.58-1.012-.914-1.642-1.16-2.08.315-.24 1.679-1.755 2.24-1.781zm13.394.01c.562.027 1.926 1.543 2.24 1.783-.246.438-.58 1.068-1.16 2.08a4.428 4.428 0 0 0-.163.309 32.354 32.354 0 0 0-.562-2.49 40.579 40.579 0 0 0-.482-1.652.216.216 0 0 1 .127-.03z"},"Jetpack Compose":{"title":"Jetpack Compose","hex":"4285F4","on":"4285F4","slug":"jetpackcompose","path":"M12.135.003a2.577 2.577 0 0 0-1.42.344L2.55 5.06a2.577 2.577 0 0 0-.953.967l3.957 2.17a1.765 1.765 0 0 1 .603-.588l4.951-2.86a1.761 1.761 0 0 1 1.76 0l4.951 2.86a1.753 1.753 0 0 1 .526.46l3.921-2.265a2.577 2.577 0 0 0-.816-.744L13.291.347a2.577 2.577 0 0 0-1.152-.34Zm-.145 4.912a1.36 1.36 0 0 0-.68.182L6.36 7.953a1.345 1.345 0 0 0-.454.435l1.92 1.055a1.05 1.05 0 0 1 .31-.275l3.34-1.928a1.054 1.054 0 0 1 1.051 0l3.336 1.928a1.066 1.066 0 0 1 .238.199l.018-.01-.002-.002 1.877-1.08a1.353 1.353 0 0 0-.373-.322l-4.95-2.86a1.357 1.357 0 0 0-.68-.178Zm10.432 1.149-3.92 2.26a1.757 1.757 0 0 1 .2.812v5.715c0 .627-.332 1.21-.88 1.528l-4.95 2.86a1.761 1.761 0 0 1-.64.214v4.524a2.577 2.577 0 0 0 1.059-.313l8.162-4.713a2.577 2.577 0 0 0 1.289-2.23V7.297a2.577 2.577 0 0 0-.318-1.228Zm-20.937.238a2.577 2.577 0 0 0-.227.99v9.43c0 .918.491 1.767 1.293 2.229l8.162 4.713a2.57 2.57 0 0 0 1.225.336v-4.531a1.761 1.761 0 0 1-.833-.235L6.156 16.38a1.765 1.765 0 0 1-.877-1.528V9.136a1.776 1.776 0 0 1 .131-.676Zm16.67 2.223-1.89 1.092a1.058 1.058 0 0 1 .124.46v3.856c0 .378-.2.72-.526.907l-3.336 1.93a1.04 1.04 0 0 1-.295.107v2.17c.152-.027.304-.078.44-.157l4.949-2.859a1.36 1.36 0 0 0 .68-1.18V9.136a1.36 1.36 0 0 0-.147-.607Zm-12.387.13a1.36 1.36 0 0 0-.088.481v5.715a1.36 1.36 0 0 0 .68 1.18l4.95 2.86c.194.112.412.166.627.177v-2.174a1.054 1.054 0 0 1-.46-.123L8.14 14.843a1.054 1.054 0 0 1-.532-.908v-3.853a.99.99 0 0 1 .077-.38l-.034-.013z"},"Vite":{"title":"Vite","hex":"9135FF","on":"9135FF","slug":"vite","path":"M13.056 23.238a.57.57 0 0 1-1.02-.355v-5.202c0-.63-.512-1.143-1.144-1.143H5.148a.57.57 0 0 1-.464-.903l3.777-5.29c.54-.753 0-1.804-.93-1.804H.57a.574.574 0 0 1-.543-.746.6.6 0 0 1 .08-.157L5.008.78a.57.57 0 0 1 .467-.24h14.589a.57.57 0 0 1 .466.903l-3.778 5.29c-.54.755 0 1.806.93 1.806h5.745c.238 0 .424.138.513.322a.56.56 0 0 1-.063.603z"},"React":{"title":"React","hex":"61DAFB","on":"61DAFB","slug":"react","path":"M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 5.043 4.03-.704 3.113-.39 5.588.988 6.38.32.187.69.275 1.102.275 1.345 0 3.107-.96 4.888-2.624 1.78 1.654 3.542 2.603 4.887 2.603.41 0 .783-.09 1.106-.275 1.374-.792 1.683-3.263.973-6.365C22.02 15.096 24 13.59 24 12.004c0-1.59-1.99-3.097-5.043-4.032.704-3.11.39-5.587-.988-6.38-.318-.184-.688-.277-1.092-.278zm-.005 1.09v.006c.225 0 .406.044.558.127.666.382.955 1.835.73 3.704-.054.46-.142.945-.25 1.44-.96-.236-2.006-.417-3.107-.534-.66-.905-1.345-1.727-2.035-2.447 1.592-1.48 3.087-2.292 4.105-2.295zm-9.77.02c1.012 0 2.514.808 4.11 2.28-.686.72-1.37 1.537-2.02 2.442-1.107.117-2.154.298-3.113.538-.112-.49-.195-.964-.254-1.42-.23-1.868.054-3.32.714-3.707.19-.09.4-.127.563-.132zm4.882 3.05c.455.468.91.992 1.36 1.564-.44-.02-.89-.034-1.345-.034-.46 0-.915.01-1.36.034.44-.572.895-1.096 1.345-1.565zM12 8.1c.74 0 1.477.034 2.202.093.406.582.802 1.203 1.183 1.86.372.64.71 1.29 1.018 1.946-.308.655-.646 1.31-1.013 1.95-.38.66-.773 1.288-1.18 1.87-.728.063-1.466.098-2.21.098-.74 0-1.477-.035-2.202-.093-.406-.582-.802-1.204-1.183-1.86-.372-.64-.71-1.29-1.018-1.946.303-.657.646-1.313 1.013-1.954.38-.66.773-1.286 1.18-1.868.728-.064 1.466-.098 2.21-.098zm-3.635.254c-.24.377-.48.763-.704 1.16-.225.39-.435.782-.635 1.174-.265-.656-.49-1.31-.676-1.947.64-.15 1.315-.283 2.015-.386zm7.26 0c.695.103 1.365.23 2.006.387-.18.632-.405 1.282-.66 1.933-.2-.39-.41-.783-.64-1.174-.225-.392-.465-.774-.705-1.146zm3.063.675c.484.15.944.317 1.375.498 1.732.74 2.852 1.708 2.852 2.476-.005.768-1.125 1.74-2.857 2.475-.42.18-.88.342-1.355.493-.28-.958-.646-1.956-1.1-2.98.45-1.017.81-2.01 1.085-2.964zm-13.395.004c.278.96.645 1.957 1.1 2.98-.45 1.017-.812 2.01-1.086 2.964-.484-.15-.944-.318-1.37-.5-1.732-.737-2.852-1.706-2.852-2.474 0-.768 1.12-1.742 2.852-2.476.42-.18.88-.342 1.356-.494zm11.678 4.28c.265.657.49 1.312.676 1.948-.64.157-1.316.29-2.016.39.24-.375.48-.762.705-1.158.225-.39.435-.788.636-1.18zm-9.945.02c.2.392.41.783.64 1.175.23.39.465.772.705 1.143-.695-.102-1.365-.23-2.006-.386.18-.63.406-1.282.66-1.933zM17.92 16.32c.112.493.2.968.254 1.423.23 1.868-.054 3.32-.714 3.708-.147.09-.338.128-.563.128-1.012 0-2.514-.807-4.11-2.28.686-.72 1.37-1.536 2.02-2.44 1.107-.118 2.154-.3 3.113-.54zm-11.83.01c.96.234 2.006.415 3.107.532.66.905 1.345 1.727 2.035 2.446-1.595 1.483-3.092 2.295-4.11 2.295-.22-.005-.406-.05-.553-.132-.666-.38-.955-1.834-.73-3.703.054-.46.142-.944.25-1.438zm4.56.64c.44.02.89.034 1.345.034.46 0 .915-.01 1.36-.034-.44.572-.895 1.095-1.345 1.565-.455-.47-.91-.993-1.36-1.565z"},"Three.js":{"title":"Three.js","hex":"000000","on":"9E9E9E","slug":"threedotjs","path":"M.38 0a.268.268 0 0 0-.256.332l2.894 11.716a.268.268 0 0 0 .01.04l2.89 11.708a.268.268 0 0 0 .447.128L23.802 7.15a.268.268 0 0 0-.112-.45l-5.784-1.667a.268.268 0 0 0-.123-.035L6.38 1.715a.268.268 0 0 0-.144-.04L.456.01A.268.268 0 0 0 .38 0zm.374.654L5.71 2.08 1.99 5.664zM6.61 2.34l4.864 1.4-3.65 3.515zm-.522.12l1.217 4.926-4.877-1.4zm6.28 1.538l4.878 1.404-3.662 3.53zm-.52.13l1.208 4.9-4.853-1.392zm6.3 1.534l4.947 1.424-3.715 3.574zm-.524.12l1.215 4.926-4.876-1.398zm-15.432.696l4.964 1.424-3.726 3.586zM8.047 8.15l4.877 1.4-3.66 3.527zm-.518.137l1.236 5.017-4.963-1.432zm6.274 1.535l4.965 1.425-3.73 3.586zm-.52.127l1.235 5.012-4.958-1.43zm-9.63 2.438l4.873 1.406-3.656 3.523zm5.854 1.687l4.863 1.403-3.648 3.51zm-.54.04l1.214 4.927-4.875-1.4zm-3.896 4.02l5.037 1.442-3.782 3.638z"},"D3":{"title":"D3","hex":"F9A03C","on":"F9A03C","slug":"d3","path":"M13.312 12C13.312 5.718 8.22.625 1.937.625H0v5h1.938c3.521 0 6.375 2.854 6.375 6.375s-2.854 6.375-6.375 6.375H0v5h1.938c6.281 0 11.374-5.093 11.374-11.375zM24 7.563C24 3.731 20.893.625 17.062.625h-8a13.4154 13.4154 0 0 1 4.686 5h3.314c1.069 0 1.938.868 1.938 1.938 0 1.07-.869 1.938-1.938 1.938h-1.938c.313 1.652.313 3.348 0 5h1.938c1.068 0 1.938.867 1.938 1.938s-.869 1.938-1.938 1.938h-3.314a13.4154 13.4154 0 0 1-4.686 5h8c1.621 0 3.191-.568 4.438-1.605 2.943-2.45 3.346-6.824.895-9.77A6.9459 6.9459 0 0 0 24 7.563z"},"Lit":{"title":"Lit","hex":"324FFF","on":"324FFF","slug":"lit","path":"M2.4 9.6l4.8 4.8V24l-4.8-4.8V9.6zm4.8-4.8v9.6L12 9.6V0L7.2 4.8zM12 9.6v9.6l4.8-4.8V4.8L12 9.6zm4.8 4.8V24l4.8-4.8V9.6l-4.8 4.8z"},"Astro":{"title":"Astro","hex":"BC52EE","on":"BC52EE","slug":"astro","path":"M8.358 20.162c-1.186-1.07-1.532-3.316-1.038-4.944.856 1.026 2.043 1.352 3.272 1.535 1.897.283 3.76.177 5.522-.678.202-.098.388-.229.608-.36.166.473.209.95.151 1.437-.14 1.185-.738 2.1-1.688 2.794-.38.277-.782.525-1.175.787-1.205.804-1.531 1.747-1.078 3.119l.044.148a3.158 3.158 0 0 1-1.407-1.188 3.31 3.31 0 0 1-.544-1.815c-.004-.32-.004-.642-.048-.958-.106-.769-.472-1.113-1.161-1.133-.707-.02-1.267.411-1.415 1.09-.012.053-.028.104-.045.165h.002zm-5.961-4.445s3.24-1.575 6.49-1.575l2.451-7.565c.092-.366.36-.614.662-.614.302 0 .57.248.662.614l2.45 7.565c3.85 0 6.491 1.575 6.491 1.575L16.088.727C15.93.285 15.663 0 15.303 0H8.697c-.36 0-.615.285-.784.727l-5.516 14.99z"},"Tauri":{"title":"Tauri","hex":"24C8D8","on":"24C8D8","slug":"tauri","path":"M13.912 0a8.72 8.72 0 0 0-8.308 6.139c1.05-.515 2.18-.845 3.342-.976 2.415-3.363 7.4-3.412 9.88-.097 2.48 3.315 1.025 8.084-2.883 9.45a6.131 6.131 0 0 1-.3 2.762 8.72 8.72 0 0 0 3.01-1.225A8.72 8.72 0 0 0 13.913 0zm.082 6.451a2.284 2.284 0 1 0-.15 4.566 2.284 2.284 0 0 0 .15-4.566zm-5.629.27a8.72 8.72 0 0 0-3.031 1.235 8.72 8.72 0 1 0 13.06 9.9131 10.173 10.174 0 0 1-3.343.965 6.125 6.125 0 1 1-7.028-9.343 6.114 6.115 0 0 1 .342-2.772zm1.713 6.27a2.284 2.284 0 0 0-2.284 2.283 2.284 2.284 0 0 0 2.284 2.284 2.284 2.284 0 0 0 2.284-2.284 2.284 2.284 0 0 0-2.284-2.284z"},"Capacitor":{"title":"Capacitor","hex":"119EFF","on":"119EFF","slug":"capacitor","path":"M24 3.7l-5.766 5.766 5.725 5.736-3.713 3.712L5.073 3.742 8.786.03l5.736 5.726L20.284 0 24 3.7zM.029 8.785l3.713-3.713 15.173 15.173-3.713 3.714-5.732-5.726L3.7 24 0 20.285l5.754-5.764L.029 8.785z"},"MediaPipe":{"title":"MediaPipe","hex":"0097A7","on":"0097A7","slug":"mediapipe","path":"M2.182 0C1 0 .037.94.002 2.114L0 2.182v6.545a2.182 2.182 0 0 0 4.364 0V2.182A2.182 2.182 0 0 0 2.182 0Zm6.545 0c-1.182 0-2.145.94-2.18 2.114l-.002.068v13.09a2.182 2.182 0 0 0 4.364 0V2.183A2.182 2.182 0 0 0 8.727 0Zm6.546 0a2.182 2.182 0 0 0-2.182 2.182 2.182 2.182 0 0 0 2.182 2.182 2.182 2.182 0 0 0 2.182-2.182A2.182 2.182 0 0 0 15.273 0Zm6.545 0c-1.182 0-2.145.94-2.18 2.114l-.002.068v19.636a2.182 2.182 0 0 0 4.364 0V2.182A2.182 2.182 0 0 0 21.818 0Zm-6.545 6.545c-1.183 0-2.145.94-2.181 2.114l-.001.068v13.091a2.182 2.182 0 0 0 4.364 0V8.728a2.182 2.182 0 0 0-2.182-2.183zM2.182 13.091c-1.182 0-2.145.94-2.18 2.114L0 15.273v6.545a2.182 2.182 0 0 0 4.364 0v-6.545a2.182 2.182 0 0 0-2.182-2.182zm6.545 6.545a2.182 2.182 0 0 0-2.182 2.182A2.182 2.182 0 0 0 8.727 24a2.182 2.182 0 0 0 2.182-2.182 2.182 2.182 0 0 0-2.182-2.182Z"},"ONNX Runtime":{"title":"ONNX","hex":"005CED","on":"005CED","slug":"onnx","path":"M23.0325 11.2963c-.0503 0-.1006 0-.1508.0126l-4.021-7.4387c.0754-.1383.1131-.289.1131-.4524 0-.5403-.4398-.9675-.9675-.9675-.2765 0-.5278.113-.7037.3015L9.286 1.156C9.2357.6785 8.821.3016 8.3184.3016c-.5277 0-.9675.4398-.9675.9675 0 .1634.0377.3141.113.4524l-6.245 8.9591c-.0753-.0251-.1633-.0377-.2513-.0377-.5403 0-.9675.4398-.9675.9676 0 .5403.4398.9675.9675.9675h.0377l3.3676 8.3309c-.0503.1257-.088.2639-.088.402 0 .5404.4398.9676.9676.9676.2764 0 .5277-.113.7036-.3015l10.1152.9926c.1005.4273.49.7288.9424.7288.5403 0 .9676-.4398.9676-.9675 0-.2388-.088-.465-.2262-.6283l5.1141-8.8712c.0503.0126.1005.0126.1634.0126.5403 0 .9675-.4398.9675-.9676 0-.5403-.4272-.98-.9675-.98zM17.2272 4.021c.1131.1508.2765.264.4524.3267l-1.533 11.5728c-.1005.0252-.1885.0503-.2764.1005L7.4513 8.708c.0251-.0754.0377-.1634.0377-.2514 0-.0628-.0126-.1256-.0126-.1884zm4.8754 8.5068l-5.177 3.556a1.105 1.105 0 0 0-.1256-.0753L18.3455 4.335h.0126l3.9456 7.288c-.1508.1759-.2388.3895-.2388.6408 0 .1005.0126.1885.0377.2638zM6.3832 7.5016c-.4649.0754-.8293.4775-.8293.955v.0628l-3.4555 2.0481 5.378-7.7026zm.3519 1.91c.1256-.0252.2513-.088.3518-.1634l8.356 7.2628c-.0377.113-.0628.2262-.0628.3518v.0503l-9.311 3.845c-.1382-.201-.3518-.3518-.6031-.402zm8.8963 8.1172c.1257.1382.3016.2513.5026.289l.465 4.046c-.201.1006-.3519.264-.4524.4524l-9.8136-.955zm1.1435.2136c.3267-.1633.5403-.49.5403-.867 0-.088-.0126-.1634-.0377-.2513l4.7372-3.2545-4.8 8.331zm.2513-14.3497l-9.889 4.31-.1131-.0755 1.2565-5.3906h.0377c.3393 0 .6409-.1759.8168-.4397l7.891 1.5706zM1.935 11.6105c0-.0629-.0126-.1257-.0126-.1885l3.9079-2.2995c.0754.0754.1633.1508.2638.201L4.8252 20.243l-3.2043-7.9036c.1885-.176.3142-.4398.3142-.7288Z"},"Canvas and WebGL":{"title":"OpenGL","hex":"5586A4","on":"5586A4","slug":"opengl","path":"M3.607 13.88c1.32 1.197 3.862 2.008 6.781 2.008 2.375 0 4.503-.481 5.923-1.325-1.555 1.413-4.328 2.41-7.495 2.41C3.947 16.972 0 14.745 0 11.999c0-2.747 3.948-4.973 8.818-4.972 3.179.001 5.96 1.001 7.511 2.425-1.421-.85-3.558-1.34-5.941-1.34-2.828 0-5.303.761-6.655 1.897.01-.004.019-.008.028-.013.253-.119.548-.179.885-.179.336 0 .631.06.885.179.253.12.465.28.635.48.171.201.298.431.383.691.086.26.128.531.128.812 0 .282-.042.553-.128.813-.085.26-.212.49-.383.691-.17.2-.382.359-.635.477-.254.117-.549.176-.885.176-.337 0-.632-.059-.885-.176a2.2 2.2 0 0 1-.154-.08m-.347-1.283c.056.203.143.385.262.547s.271.292.458.391q.279.147.666.147t.666-.147c.186-.099.339-.229.458-.391s.206-.344.261-.547a2.3 2.3 0 0 0 0-1.232c-.055-.203-.142-.385-.261-.547s-.272-.293-.458-.391-.408-.148-.666-.148-.48.05-.666.148c-.187.099-.339.229-.458.391s-.206.344-.262.547c-.055.202-.083.407-.083.616 0 .208.028.414.083.616m4.254-1.183v.356h.009c.073-.146.187-.252.344-.318.156-.066.328-.099.515-.099.208 0 .39.037.544.112.155.074.283.175.385.302.103.128.18.274.232.441.052.166.078.342.078.529s-.025.363-.075.529c-.051.167-.127.312-.229.435-.103.124-.231.222-.386.293-.154.071-.334.107-.539.107-.066 0-.139-.007-.221-.02a1.25 1.25 0 0 1-.242-.067.94.94 0 0 1-.227-.125.67.67 0 0 1-.179-.196h-.009v1.359h-.446v-3.638zm1.585.936c-.033-.117-.083-.222-.151-.313-.067-.092-.154-.165-.26-.219-.105-.054-.229-.081-.371-.081-.149 0-.275.028-.379.086a.76.76 0 0 0-.255.226c-.066.094-.113.2-.143.318-.029.119-.044.24-.044.362 0 .129.016.253.047.373.031.121.08.227.148.319.067.091.155.165.262.221q.162.084.39.084c.152 0 .28-.029.382-.087a.694.694 0 0 0 .246-.229c.063-.095.108-.203.135-.325.028-.122.042-.248.042-.377 0-.122-.016-.241-.049-.358m2.799 1.527c-.201.149-.455.224-.761.224q-.324 0-.561-.102c-.159-.068-.292-.163-.4-.285-.107-.122-.188-.268-.242-.438-.054-.169-.084-.354-.091-.554 0-.2.031-.384.094-.55.062-.166.15-.311.263-.433s.248-.217.402-.285c.155-.067.325-.101.51-.101.24 0 .439.048.598.145.158.097.285.22.381.37q.144.2235.198.489c.037.177.052.345.045.505h-2.018c-.004.115.01.224.041.328.032.103.082.195.151.274.07.08.158.143.266.191.108.047.234.071.38.071.187 0 .341-.043.461-.128q.1785-.1275.237-.387h.438c-.059.295-.19.517-.392.666m-.108-1.688c-.04-.092-.093-.171-.161-.237a.77.77 0 0 0-.239-.157c-.092-.039-.194-.059-.304-.059-.115 0-.218.02-.31.059a.71.71 0 0 0-.237.16.8.8 0 0 0-.156.236c-.038.09-.06.186-.067.287h1.545a.86.86 0 0 0-.071-.289m1.259-.775v.418h.009c.185-.32.478-.479.88-.479.178 0 .326.023.445.071s.215.114.288.199c.074.085.125.186.155.303.029.117.044.247.044.39v1.733h-.446v-1.783q0-.2445-.147-.387c-.097-.095-.231-.143-.402-.143-.136 0-.253.021-.353.062-.099.04-.182.098-.248.173a.75.75 0 0 0-.149.262c-.033.1-.049.21-.049.328v1.487h-.447v-2.634zm4.908 2.606c-.202.083-.406.125-.611.125-.324 0-.616-.056-.875-.166s-.477-.262-.655-.456c-.178-.193-.314-.42-.409-.682-.095-.261-.142-.542-.142-.844 0-.31.047-.597.142-.862.094-.265.23-.496.408-.694.177-.197.395-.352.654-.464.259-.113.55-.169.875-.169.217 0 .427.032.631.096.203.064.387.158.551.282.164.125.3.277.406.459.107.182.172.391.196.626h-.889c-.055-.231-.162-.405-.32-.521-.159-.116-.35-.174-.575-.174-.21 0-.388.04-.534.119s-.265.186-.356.319q-.1365.201-.198.456-.063.255-.063.528c0 .174.021.344.063.508.041.165.108.313.199.444.091.132.209.237.356.316.146.08.324.119.534.119.309 0 .547-.076.715-.228.169-.152.267-.372.294-.661h-.936v-.681h1.776v2.237h-.591l-.095-.47c-.166.209-.35.355-.551.438m2.746-4.107v3.368h2.063v.768h-2.992V9.913zM24 13.667c0 .07-.017.134-.052.194a.389.389 0 0 1-.336.194.389.389 0 0 1-.336-.194.39.39 0 0 1-.052-.194.389.389 0 0 1 .194-.336.39.39 0 0 1 .194-.052.389.389 0 0 1 .336.194c.035.06.052.125.052.194m-.075 0c0-.086-.031-.16-.092-.221a.302.302 0 0 0-.221-.092c-.086 0-.16.031-.221.092a.302.302 0 0 0-.092.221c0 .086.031.16.092.221s.135.092.221.092.16-.031.221-.092a.302.302 0 0 0 .092-.221m-.489-.207h.186c.052 0 .09.01.114.032.023.021.035.049.035.085q0 .0405-.027.072c-.018.02-.046.035-.085.044.016.006.028.013.035.019q.0165.015.033.042c.001.002.023.042.067.12h-.122c-.039-.079-.066-.126-.079-.141-.014-.016-.028-.023-.041-.023-.003 0-.007 0-.013.001v.163h-.103zm.103.176h.045q.045 0 .063-.015a.046.046 0 0 0 .018-.037.05.05 0 0 0-.017-.038c-.012-.009-.032-.014-.06-.014h-.049z"},"Connect IQ":{"title":"Garmin","hex":"000000","on":"9E9E9E","slug":"garmin","path":"M6.265 12.024a.289.289 0 0 0-.236-.146h-.182a.289.289 0 0 0-.234.146l-1.449 3.025c-.041.079.004.138.094.138h.335c.132 0 .193-.061.228-.134.037-.073.116-.234.13-.266.02-.045.083-.071.175-.071h1.559c.089 0 .148.016.175.071.018.035.098.179.136.256a.24.24 0 0 0 .234.142h.486c.089 0 .13-.069.098-.132-.034-.061-1.549-3.029-1.549-3.029zm-.914 2.224c-.089 0-.132-.067-.094-.148l.571-1.222c.039-.081.1-.081.136 0l.555 1.222c.037.081-.006.148-.096.148H5.351zm12.105-2.201v3.001c0 .083.073.138.163.138h.396c.089 0 .163-.057.163-.146v-2.998c0-.089-.059-.163-.148-.163h-.411c-.09-.001-.163.054-.163.168zm-6.631 1.88c-.051-.073-.022-.154.063-.181 0 0 .342-.102.506-.25.165-.146.246-.36.246-.636a1 1 0 0 0-.096-.457.787.787 0 0 0-.27-.303 1.276 1.276 0 0 0-.423-.171c-.165-.035-.386-.047-.386-.047a8.81 8.81 0 0 0-.325-.008H8.495a.164.164 0 0 0-.163.163v2.998c0 .089.073.146.163.146h.388c.089 0 .163-.057.163-.146v-1.193s.002 0 .002-.002l.738-.002c.089 0 .205.061.258.134l.766 1.077c.071.096.138.132.228.132h.508c.089 0 .104-.085.073-.128-.032-.038-.794-1.126-.794-1.126zm-.311-.61a1.57 1.57 0 0 1-.213.028 8.807 8.807 0 0 1-.325.006h-.763a.164.164 0 0 1-.163-.163v-.608c0-.089.073-.163.163-.163h.762c.089 0 .236.004.325.006 0 0 .114.004.213.028a.629.629 0 0 1 .24.098.358.358 0 0 1 .126.148.473.473 0 0 1 0 .374.352.352 0 0 1-.126.148.617.617 0 0 1-.239.098zm11.803-1.439c-.089 0-.163.059-.163.146v1.919c0 .089-.051.11-.114.047l-1.921-1.992a.376.376 0 0 0-.276-.118h-.362c-.114 0-.163.061-.163.122v3.068c0 .061.059.12.148.12h.362c.089 0 .152-.049.152-.132l.002-2.021c0-.089.051-.11.114-.045l2.004 2.082a.36.36 0 0 0 .279.116h.272a.164.164 0 0 0 .163-.163v-2.986a.164.164 0 0 0-.163-.163h-.334zm-7.835 1.87c-.043.079-.116.077-.159 0l-.939-1.724a.262.262 0 0 0-.236-.146h-.51a.164.164 0 0 0-.163.163v2.996c0 .089.059.15.163.15h.317c.089 0 .154-.057.154-.142 0-.041.002-2.179.004-2.179.004 0 1.173 2.177 1.173 2.177a.105.105 0 0 0 .189 0s1.179-2.173 1.181-2.173c.004 0 .002 2.11.002 2.173 0 .087.069.142.159.142h.364c.089 0 .163-.045.163-.163V12.04a.164.164 0 0 0-.163-.163h-.488a.265.265 0 0 0-.244.142l-.967 1.729zM0 13.529c0 1.616 1.653 1.697 1.984 1.697 1.098 0 1.561-.297 1.58-.309a.29.29 0 0 0 .152-.264v-1.116a.186.186 0 0 0-.187-.187H2.151c-.104 0-.171.083-.171.187v.116c0 .104.067.187.171.187h.797a.14.14 0 0 1 .14.14v.52c-.157.065-.874.274-1.451.136-.836-.199-.901-.89-.901-1.096 0-.173.053-1.043 1.079-1.13.831-.071 1.378.264 1.384.268.098.051.199.014.254-.089l.104-.209c.043-.085.028-.175-.077-.246-.006-.004-.59-.319-1.494-.319C.055 11.813 0 13.354 0 13.529zm22.134-2.478h-2.165c-.079 0-.148-.039-.187-.108s-.039-.146 0-.215l1.084-1.874a.21.21 0 0 1 .187-.108.21.21 0 0 1 .187.108l1.084 1.874a.203.203 0 0 1 0 .215.22.22 0 0 1-.19.108zm1.488 3.447c.207 0 .378.169.378.378a.379.379 0 0 1-.378.378.379.379 0 0 1-.378-.378.38.38 0 0 1 .378-.378zm.002.7c.173 0 .305-.14.305-.321s-.13-.321-.305-.321-.307.14-.307.321c0 .18.13.321.307.321zm-.146-.543h.169c.102 0 .152.041.152.124 0 .071-.045.122-.114.122l.126.195h-.077l-.124-.195h-.061v.195h-.073v-.441h.002zm.073.189h.085c.055 0 .091-.012.091-.069 0-.051-.045-.065-.091-.065h-.085v.134z"},"Android":{"title":"Android","hex":"3DDC84","on":"3DDC84","slug":"android","path":"M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z"},"Google Play":{"title":"Google Play","hex":"414141","on":"B7B7B7","slug":"googleplay","path":"M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z"},"Google Fonts":{"title":"Google Fonts","hex":"4285F4","on":"4285F4","slug":"googlefonts","path":"M4 2.8A3.6 3.6 0 1 0 4 10a3.6 3.6 0 0 0 0-7.2zm7.6 0v18.4h7.2a5.2 5.2 0 1 1 0-10.4 4 4 0 1 1 0-8zm7.2 0v8a4 4 0 1 0 0-8zm0 8v10.4A5.2 5.2 0 0 0 24 16a5.2 5.2 0 0 0-5.2-5.2zm-7.7-7.206L0 21.199h8.8l2.3-3.64Z"},"Figma":{"title":"Figma","hex":"F24E1E","on":"F24E1E","slug":"figma","path":"M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z"},"Vercel":{"title":"Vercel","hex":"000000","on":"9E9E9E","slug":"vercel","path":"m12 1.608 12 20.784H0Z"},"Cloudflare":{"title":"Cloudflare","hex":"F38020","on":"F38020","slug":"cloudflare","path":"M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727"},"GitHub Actions":{"title":"GitHub Actions","hex":"2088FF","on":"2088FF","slug":"githubactions","path":"M10.984 13.836a.5.5 0 0 1-.353-.146l-.745-.743a.5.5 0 1 1 .706-.708l.392.391 1.181-1.18a.5.5 0 0 1 .708.707l-1.535 1.533a.504.504 0 0 1-.354.146zm9.353-.147l1.534-1.532a.5.5 0 0 0-.707-.707l-1.181 1.18-.392-.391a.5.5 0 1 0-.706.708l.746.743a.497.497 0 0 0 .706-.001zM4.527 7.452l2.557-1.585A1 1 0 0 0 7.09 4.17L4.533 2.56A1 1 0 0 0 3 3.406v3.196a1.001 1.001 0 0 0 1.527.85zm2.03-2.436L4 6.602V3.406l2.557 1.61zM24 12.5c0 1.93-1.57 3.5-3.5 3.5a3.503 3.503 0 0 1-3.46-3h-2.08a3.503 3.503 0 0 1-3.46 3 3.502 3.502 0 0 1-3.46-3h-.558c-.972 0-1.85-.399-2.482-1.042V17c0 1.654 1.346 3 3 3h.04c.244-1.693 1.7-3 3.46-3 1.93 0 3.5 1.57 3.5 3.5S13.43 24 11.5 24a3.502 3.502 0 0 1-3.46-3H8c-2.206 0-4-1.794-4-4V9.899A5.008 5.008 0 0 1 0 5c0-2.757 2.243-5 5-5s5 2.243 5 5a5.005 5.005 0 0 1-4.952 4.998A2.482 2.482 0 0 0 7.482 12h.558c.244-1.693 1.7-3 3.46-3a3.502 3.502 0 0 1 3.46 3h2.08a3.503 3.503 0 0 1 3.46-3c1.93 0 3.5 1.57 3.5 3.5zm-15 8c0 1.378 1.122 2.5 2.5 2.5s2.5-1.122 2.5-2.5-1.122-2.5-2.5-2.5S9 19.122 9 20.5zM5 9c2.206 0 4-1.794 4-4S7.206 1 5 1 1 2.794 1 5s1.794 4 4 4zm9 3.5c0-1.378-1.122-2.5-2.5-2.5S9 11.122 9 12.5s1.122 2.5 2.5 2.5 2.5-1.122 2.5-2.5zm9 0c0-1.378-1.122-2.5-2.5-2.5S18 11.122 18 12.5s1.122 2.5 2.5 2.5 2.5-1.122 2.5-2.5zm-13 8a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0zm2 0a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0zm12 0c0 1.93-1.57 3.5-3.5 3.5a3.503 3.503 0 0 1-3.46-3.002c-.007.001-.013.005-.021.005l-.506.017h-.017a.5.5 0 0 1-.016-.999l.506-.017c.018-.002.035.006.052.007A3.503 3.503 0 0 1 20.5 17c1.93 0 3.5 1.57 3.5 3.5zm-1 0c0-1.378-1.122-2.5-2.5-2.5S18 19.122 18 20.5s1.122 2.5 2.5 2.5 2.5-1.122 2.5-2.5z"},"GitHub":{"title":"GitHub","hex":"181717","on":"A7A7A7","slug":"github","path":"M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"},"Garmin":{"title":"Garmin","hex":"000000","on":"9E9E9E","slug":"garmin","path":"M6.265 12.024a.289.289 0 0 0-.236-.146h-.182a.289.289 0 0 0-.234.146l-1.449 3.025c-.041.079.004.138.094.138h.335c.132 0 .193-.061.228-.134.037-.073.116-.234.13-.266.02-.045.083-.071.175-.071h1.559c.089 0 .148.016.175.071.018.035.098.179.136.256a.24.24 0 0 0 .234.142h.486c.089 0 .13-.069.098-.132-.034-.061-1.549-3.029-1.549-3.029zm-.914 2.224c-.089 0-.132-.067-.094-.148l.571-1.222c.039-.081.1-.081.136 0l.555 1.222c.037.081-.006.148-.096.148H5.351zm12.105-2.201v3.001c0 .083.073.138.163.138h.396c.089 0 .163-.057.163-.146v-2.998c0-.089-.059-.163-.148-.163h-.411c-.09-.001-.163.054-.163.168zm-6.631 1.88c-.051-.073-.022-.154.063-.181 0 0 .342-.102.506-.25.165-.146.246-.36.246-.636a1 1 0 0 0-.096-.457.787.787 0 0 0-.27-.303 1.276 1.276 0 0 0-.423-.171c-.165-.035-.386-.047-.386-.047a8.81 8.81 0 0 0-.325-.008H8.495a.164.164 0 0 0-.163.163v2.998c0 .089.073.146.163.146h.388c.089 0 .163-.057.163-.146v-1.193s.002 0 .002-.002l.738-.002c.089 0 .205.061.258.134l.766 1.077c.071.096.138.132.228.132h.508c.089 0 .104-.085.073-.128-.032-.038-.794-1.126-.794-1.126zm-.311-.61a1.57 1.57 0 0 1-.213.028 8.807 8.807 0 0 1-.325.006h-.763a.164.164 0 0 1-.163-.163v-.608c0-.089.073-.163.163-.163h.762c.089 0 .236.004.325.006 0 0 .114.004.213.028a.629.629 0 0 1 .24.098.358.358 0 0 1 .126.148.473.473 0 0 1 0 .374.352.352 0 0 1-.126.148.617.617 0 0 1-.239.098zm11.803-1.439c-.089 0-.163.059-.163.146v1.919c0 .089-.051.11-.114.047l-1.921-1.992a.376.376 0 0 0-.276-.118h-.362c-.114 0-.163.061-.163.122v3.068c0 .061.059.12.148.12h.362c.089 0 .152-.049.152-.132l.002-2.021c0-.089.051-.11.114-.045l2.004 2.082a.36.36 0 0 0 .279.116h.272a.164.164 0 0 0 .163-.163v-2.986a.164.164 0 0 0-.163-.163h-.334zm-7.835 1.87c-.043.079-.116.077-.159 0l-.939-1.724a.262.262 0 0 0-.236-.146h-.51a.164.164 0 0 0-.163.163v2.996c0 .089.059.15.163.15h.317c.089 0 .154-.057.154-.142 0-.041.002-2.179.004-2.179.004 0 1.173 2.177 1.173 2.177a.105.105 0 0 0 .189 0s1.179-2.173 1.181-2.173c.004 0 .002 2.11.002 2.173 0 .087.069.142.159.142h.364c.089 0 .163-.045.163-.163V12.04a.164.164 0 0 0-.163-.163h-.488a.265.265 0 0 0-.244.142l-.967 1.729zM0 13.529c0 1.616 1.653 1.697 1.984 1.697 1.098 0 1.561-.297 1.58-.309a.29.29 0 0 0 .152-.264v-1.116a.186.186 0 0 0-.187-.187H2.151c-.104 0-.171.083-.171.187v.116c0 .104.067.187.171.187h.797a.14.14 0 0 1 .14.14v.52c-.157.065-.874.274-1.451.136-.836-.199-.901-.89-.901-1.096 0-.173.053-1.043 1.079-1.13.831-.071 1.378.264 1.384.268.098.051.199.014.254-.089l.104-.209c.043-.085.028-.175-.077-.246-.006-.004-.59-.319-1.494-.319C.055 11.813 0 13.354 0 13.529zm22.134-2.478h-2.165c-.079 0-.148-.039-.187-.108s-.039-.146 0-.215l1.084-1.874a.21.21 0 0 1 .187-.108.21.21 0 0 1 .187.108l1.084 1.874a.203.203 0 0 1 0 .215.22.22 0 0 1-.19.108zm1.488 3.447c.207 0 .378.169.378.378a.379.379 0 0 1-.378.378.379.379 0 0 1-.378-.378.38.38 0 0 1 .378-.378zm.002.7c.173 0 .305-.14.305-.321s-.13-.321-.305-.321-.307.14-.307.321c0 .18.13.321.307.321zm-.146-.543h.169c.102 0 .152.041.152.124 0 .071-.045.122-.114.122l.126.195h-.077l-.124-.195h-.061v.195h-.073v-.441h.002zm.073.189h.085c.055 0 .091-.012.091-.069 0-.051-.045-.065-.091-.065h-.085v.134z"},"Wear OS":{"title":"Wear OS","hex":"4285F4","on":"4285F4","slug":"wearos","path":"M8.416 21.1346c-.9687 0-1.8938-.56-2.3135-1.5015L.2193 6.4198C-.3488 5.1432.2248 3.6472 1.5014 3.079c1.2767-.5681 2.7727.0055 3.3408 1.2821l5.8832 13.2133c.5681 1.2767-.0055 2.7727-1.2821 3.3408a2.5254 2.5254 0 01-1.0273.2194zm7.1952.0368c-.891 0-1.7412-.515-2.1268-1.3816L7.39 6.1024C6.867 4.9279 7.3955 3.5532 8.5686 3.03c1.173-.5218 2.5492.0054 3.0724 1.1785l6.0943 13.6888c.5232 1.1745-.0054 2.5492-1.1785 3.0724a2.3111 2.3111 0 01-.9456.2017zM24 5.195a2.3271 2.3271 0 01-2.3271 2.327 2.3271 2.3271 0 01-2.3271-2.327 2.3271 2.3271 0 012.327-2.3271A2.3271 2.3271 0 0124 5.1949zm-2.6119 5.116a2.4892 2.4892 0 01-2.4892 2.4893 2.4892 2.4892 0 01-2.4893-2.4892 2.4892 2.4892 0 012.4893-2.4893 2.4892 2.4892 0 012.4892 2.4893Z"},"Huawei":{"title":"Huawei","hex":"FF0000","on":"FF9E9E","slug":"huawei","path":"M3.67 6.14S1.82 7.91 1.72 9.78v.35c.08 1.51 1.22 2.4 1.22 2.4 1.83 1.79 6.26 4.04 7.3 4.55 0 0 .06.03.1-.01l.02-.04v-.04C7.52 10.8 3.67 6.14 3.67 6.14zM9.65 18.6c-.02-.08-.1-.08-.1-.08l-7.38.26c.8 1.43 2.15 2.53 3.56 2.2.96-.25 3.16-1.78 3.88-2.3.06-.05.04-.09.04-.09zm.08-.78C6.49 15.63.21 12.28.21 12.28c-.15.46-.2.9-.21 1.3v.07c0 1.07.4 1.82.4 1.82.8 1.69 2.34 2.2 2.34 2.2.7.3 1.4.31 1.4.31.12.02 4.4 0 5.54 0 .05 0 .08-.05.08-.05v-.06c0-.03-.03-.05-.03-.05zM9.06 3.19a3.42 3.42 0 00-2.57 3.15v.41c.03.6.16 1.05.16 1.05.66 2.9 3.86 7.65 4.55 8.65.05.05.1.03.1.03a.1.1 0 00.06-.1c1.06-10.6-1.11-13.42-1.11-13.42-.32.02-1.19.23-1.19.23zm8.299 2.27s-.49-1.8-2.44-2.28c0 0-.57-.14-1.17-.22 0 0-2.18 2.81-1.12 13.43.01.07.06.08.06.08.07.03.1-.03.1-.03.72-1.03 3.9-5.76 4.55-8.64 0 0 .36-1.4.02-2.34zm-2.92 13.07s-.07 0-.09.05c0 0-.01.07.03.1.7.51 2.85 2 3.88 2.3 0 0 .16.05.43.06h.14c.69-.02 1.9-.37 3-2.26l-7.4-.25zm7.83-8.41c.14-2.06-1.94-3.97-1.94-3.98 0 0-3.85 4.66-6.67 10.8 0 0-.03.08.02.13l.04.01h.06c1.06-.53 5.46-2.77 7.28-4.54 0 0 1.15-.93 1.21-2.42zm1.52 2.14s-6.28 3.37-9.52 5.55c0 0-.05.04-.03.11 0 0 .03.06.07.06 1.16 0 5.56 0 5.67-.02 0 0 .57-.02 1.27-.29 0 0 1.56-.5 2.37-2.27 0 0 .73-1.45.17-3.14z"},"GitLab":{"title":"GitLab","hex":"FC6D26","on":"FC6D26","slug":"gitlab","path":"m23.6004 9.5927-.0337-.0862L20.3.9814a.851.851 0 0 0-.3362-.405.8748.8748 0 0 0-.9997.0539.8748.8748 0 0 0-.29.4399l-2.2055 6.748H7.5375l-2.2057-6.748a.8573.8573 0 0 0-.29-.4412.8748.8748 0 0 0-.9997-.0537.8585.8585 0 0 0-.3362.4049L.4332 9.5015l-.0325.0862a6.0657 6.0657 0 0 0 2.0119 7.0105l.0113.0087.03.0213 4.976 3.7264 2.462 1.8633 1.4995 1.1321a1.0085 1.0085 0 0 0 1.2197 0l1.4995-1.1321 2.4619-1.8633 5.006-3.7489.0125-.01a6.0682 6.0682 0 0 0 2.0094-7.003z"},"F-Droid":{"title":"F-Droid","hex":"1976D2","on":"1976D2","slug":"fdroid","path":"M20.472,10.081H3.528c-0.877,0-1.589,0.711-1.589,1.589v10.59c0,0.877,0.711,1.589,1.589,1.589h16.944 c0.877,0,1.589-0.711,1.589-1.589V11.67C22.061,10.792,21.349,10.081,20.472,10.081z M12,22.525c-3.066,0-5.56-2.494-5.56-5.56 s2.494-5.56,5.56-5.56c3.066,0,5.56,2.494,5.56,5.56S15.066,22.525,12,22.525z M12,12.411c-2.511,0-4.554,2.043-4.554,4.554 S9.489,21.519,12,21.519s4.554-2.043,4.554-4.554S14.511,12.411,12,12.411z M12,20.274c-1.563,0-2.881-1.103-3.221-2.568h1.67 c0.275,0.581,0.859,0.979,1.551,0.979c0.96,0,1.721-0.761,1.721-1.721c0-0.96-0.761-1.721-1.721-1.721 c-0.649,0-1.2,0.352-1.493,0.874H8.805c0.378-1.412,1.669-2.462,3.195-2.462c1.818,0,3.309,1.491,3.309,3.309 C15.309,18.783,13.818,20.274,12,20.274z M23.849,0.396c-0.001,0.001-0.002,0.002-0.002,0.003 c-0.002-0.002-0.004-0.003-0.006-0.005c0.001-0.001,0.002-0.003,0.004-0.004c-0.116-0.137-0.279-0.231-0.519-0.238 c-0.202,0.005-0.391,0.097-0.512,0.259l-1.818,2.353c-0.164-0.058-0.339-0.095-0.523-0.095H3.528c-0.184,0-0.358,0.038-0.523,0.095 L1.187,0.41c-0.121-0.162-0.31-0.253-0.512-0.259c-0.24,0.006-0.403,0.1-0.519,0.238c0.001,0.001,0.002,0.003,0.004,0.004 C0.157,0.395,0.155,0.397,0.153,0.399C0.153,0.398,0.152,0.397,0.151,0.396C0.085,0.474-0.146,0.822,0.139,1.22l1.909,2.471 C1.981,3.867,1.94,4.057,1.94,4.257v3.707c0,0.877,0.711,1.589,1.589,1.589h16.944c0.877,0,1.589-0.711,1.589-1.589V4.257 c0-0.2-0.041-0.39-0.109-0.566l1.909-2.471C24.146,0.822,23.915,0.474,23.849,0.396z M6.904,8.228c-0.987,0-1.787-0.8-1.787-1.787 s0.8-1.787,1.787-1.787s1.787,0.8,1.787,1.787S7.891,8.228,6.904,8.228z M17.229,8.228c-0.987,0-1.787-0.8-1.787-1.787 s0.8-1.787,1.787-1.787c0.987,0,1.787,0.8,1.787,1.787S18.216,8.228,17.229,8.228z"},"Medium":{"title":"Medium","hex":"000000","on":"9E9E9E","slug":"medium","path":"M4.21 0A4.201 4.201 0 0 0 0 4.21v15.58A4.201 4.201 0 0 0 4.21 24h15.58A4.201 4.201 0 0 0 24 19.79v-1.093c-.137.013-.278.02-.422.02-2.577 0-4.027-2.146-4.09-4.832a7.592 7.592 0 0 1 .022-.708c.093-1.186.475-2.241 1.105-3.022a3.885 3.885 0 0 1 1.395-1.1c.468-.237 1.127-.367 1.664-.367h.023c.101 0 .202.004.303.01V4.211A4.201 4.201 0 0 0 19.79 0Zm.198 5.583h4.165l3.588 8.435 3.59-8.435h3.864v.146l-.019.004c-.705.16-1.063.397-1.063 1.254h-.003l.003 10.274c.06.676.424.885 1.063 1.03l.02.004v.145h-4.923v-.145l.019-.005c.639-.144.994-.353 1.054-1.03V7.267l-4.745 11.15h-.261L6.15 7.569v9.445c0 .857.358 1.094 1.063 1.253l.02.004v.147H4.405v-.147l.019-.004c.705-.16 1.065-.397 1.065-1.253V6.987c0-.857-.358-1.094-1.064-1.254l-.018-.004zm19.25 3.668c-1.086.023-1.733 1.323-1.813 3.124H24V9.298a1.378 1.378 0 0 0-.342-.047Zm-1.862 3.632c-.1 1.756.86 3.239 2.204 3.634v-3.634z"},"Stack Overflow":{"title":"Stack Overflow","hex":"F58025","on":"F58025","slug":"stackoverflow","path":"M15.725 0l-1.72 1.277 6.39 8.588 1.716-1.277L15.725 0zm-3.94 3.418l-1.369 1.644 8.225 6.85 1.369-1.644-8.225-6.85zm-3.15 4.465l-.905 1.94 9.702 4.517.904-1.94-9.701-4.517zm-1.85 4.86l-.44 2.093 10.473 2.201.44-2.092-10.473-2.203zM1.89 15.47V24h19.19v-8.53h-2.133v6.397H4.021v-6.396H1.89zm4.265 2.133v2.13h10.66v-2.13H6.154Z"},"arXiv":{"title":"arXiv","hex":"B31B1B","on":"E2A8A8","slug":"arxiv","path":"M3.8423 0a1.0037 1.0037 0 0 0-.922.6078c-.1536.3687-.0438.6275.2938 1.1113l6.9185 8.3597-1.0223 1.1058a1.0393 1.0393 0 0 0 .003 1.4229l1.2292 1.3135-5.4391 6.4444c-.2803.299-.4538.823-.2971 1.1986a1.0253 1.0253 0 0 0 .9585.635.9133.9133 0 0 0 .6891-.3405l5.783-6.126 7.4902 8.0051a.8527.8527 0 0 0 .6835.2597.9575.9575 0 0 0 .8777-.6138c.1577-.377-.017-.7502-.306-1.1407l-7.0518-8.3418 1.0632-1.13a.9626.9626 0 0 0 .0089-1.3165L4.6336.4639s-.3733-.4535-.768-.463zm0 .272h.0166c.2179.0052.4874.2715.5644.3639l.005.006.0052.0055 10.169 10.9905a.6915.6915 0 0 1-.0072.945l-1.0666 1.133-1.4982-1.7724-8.5994-10.39c-.3286-.472-.352-.6183-.2592-.841a.7307.7307 0 0 1 .6704-.4401Zm14.341 1.5701a.877.877 0 0 0-.6554.2418l-5.6962 6.1584 1.6944 1.8319 5.3089-6.5138c.3251-.4335.479-.6603.3247-1.0292a1.1205 1.1205 0 0 0-.9763-.689zm-7.6557 12.2823 1.3186 1.4135-5.7864 6.1295a.6494.6494 0 0 1-.4959.26.7516.7516 0 0 1-.706-.4669c-.1119-.2682.0359-.6864.2442-.9083l.0051-.0055.0047-.0055z"},"Apple":{"title":"Apple","hex":"000000","on":"9E9E9E","slug":"apple","path":"M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"},"App Store":{"title":"Apple","hex":"000000","on":"9E9E9E","slug":"apple","path":"M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"},"Linux":{"title":"Linux","hex":"FCC624","on":"FCC624","slug":"linux","path":"M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 00-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 01-.004-.021l-.004-.024a1.807 1.807 0 01-.15.706.953.953 0 01-.213.335.71.71 0 00-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 00-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 00-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 00-.205.334 1.18 1.18 0 00-.09.4v.019c.002.089.008.179.02.267-.193-.067-.438-.135-.607-.202a1.635 1.635 0 01-.018-.2v-.02a1.772 1.772 0 01.15-.768c.082-.22.232-.406.43-.533a.985.985 0 01.594-.2zm-2.962.059h.036c.142 0 .27.048.399.135.146.129.264.288.344.465.09.199.14.4.153.667v.004c.007.134.006.2-.002.266v.08c-.03.007-.056.018-.083.024-.152.055-.274.135-.393.2.012-.09.013-.18.003-.267v-.015c-.012-.133-.04-.2-.082-.333a.613.613 0 00-.166-.267.248.248 0 00-.183-.064h-.021c-.071.006-.13.04-.186.132a.552.552 0 00-.12.27.944.944 0 00-.023.33v.015c.012.135.037.2.08.334.046.134.098.2.166.268.01.009.02.018.034.024-.07.057-.117.07-.176.136a.304.304 0 01-.131.068 2.62 2.62 0 01-.275-.402 1.772 1.772 0 01-.155-.667 1.759 1.759 0 01.08-.668 1.43 1.43 0 01.283-.535c.128-.133.26-.2.418-.2zm1.37 1.706c.332 0 .733.065 1.216.399.293.2.523.269 1.052.468h.003c.255.136.405.266.478.399v-.131a.571.571 0 01.016.47c-.123.31-.516.643-1.063.842v.002c-.268.135-.501.333-.775.465-.276.135-.588.292-1.012.267a1.139 1.139 0 01-.448-.067 3.566 3.566 0 01-.322-.198c-.195-.135-.363-.332-.612-.465v-.005h-.005c-.4-.246-.616-.512-.686-.71-.07-.268-.005-.47.193-.6.224-.135.38-.271.483-.336.104-.074.143-.102.176-.131h.002v-.003c.169-.202.436-.47.839-.601.139-.036.294-.065.466-.065zm2.8 2.142c.358 1.417 1.196 3.475 1.735 4.473.286.534.855 1.659 1.102 3.024.156-.005.33.018.513.064.646-1.671-.546-3.467-1.089-3.966-.22-.2-.232-.335-.123-.335.59.534 1.365 1.572 1.646 2.757.13.535.16 1.104.021 1.67.067.028.135.06.205.067 1.032.534 1.413.938 1.23 1.537v-.043c-.06-.003-.12 0-.18 0h-.016c.151-.467-.182-.825-1.065-1.224-.915-.4-1.646-.336-1.77.465-.008.043-.013.066-.018.135-.068.023-.139.053-.209.064-.43.268-.662.669-.793 1.187-.13.533-.17 1.156-.205 1.869v.003c-.02.334-.17.838-.319 1.35-1.5 1.072-3.58 1.538-5.348.334a2.645 2.645 0 00-.402-.533 1.45 1.45 0 00-.275-.333c.182 0 .338-.03.465-.067a.615.615 0 00.314-.334c.108-.267 0-.697-.345-1.163-.345-.467-.931-.995-1.788-1.521-.63-.4-.986-.87-1.15-1.396-.165-.534-.143-1.085-.015-1.645.245-1.07.873-2.11 1.274-2.763.107-.065.037.135-.408.974-.396.751-1.14 2.497-.122 3.854a8.123 8.123 0 01.647-2.876c.564-1.278 1.743-3.504 1.836-5.268.048.036.217.135.289.202.218.133.38.333.59.465.21.201.477.335.876.335.039.003.075.006.11.006.412 0 .73-.134.997-.268.29-.134.52-.334.74-.4h.005c.467-.135.835-.402 1.044-.7zm2.185 8.958c.037.6.343 1.245.882 1.377.588.134 1.434-.333 1.791-.765l.211-.01c.315-.007.577.01.847.268l.003.003c.208.199.305.53.391.876.085.4.154.78.409 1.066.486.527.645.906.636 1.14l.003-.007v.018l-.003-.012c-.015.262-.185.396-.498.595-.63.401-1.746.712-2.457 1.57-.618.737-1.37 1.14-2.036 1.191-.664.053-1.237-.2-1.574-.898l-.005-.003c-.21-.4-.12-1.025.056-1.69.176-.668.428-1.344.463-1.897.037-.714.076-1.335.195-1.814.12-.465.308-.797.641-.984l.045-.022zm-10.814.049h.01c.053 0 .105.005.157.014.376.055.706.333 1.023.752l.91 1.664.003.003c.243.533.754 1.064 1.189 1.637.434.598.77 1.131.729 1.57v.006c-.057.744-.48 1.148-1.125 1.294-.645.135-1.52.002-2.395-.464-.968-.536-2.118-.469-2.857-.602-.369-.066-.61-.2-.723-.4-.11-.2-.113-.602.123-1.23v-.004l.002-.003c.117-.334.03-.752-.027-1.118-.055-.401-.083-.71.043-.94.16-.334.396-.4.69-.533.294-.135.64-.202.915-.47h.002v-.002c.256-.268.445-.601.668-.838.19-.201.38-.336.663-.336zm7.159-9.074c-.435.201-.945.535-1.488.535-.542 0-.97-.267-1.28-.466-.154-.134-.28-.268-.373-.335-.164-.134-.144-.333-.074-.333.109.016.129.134.199.2.096.066.215.2.36.333.292.2.68.467 1.167.467.485 0 1.053-.267 1.398-.466.195-.135.445-.334.648-.467.156-.136.149-.267.279-.267.128.016.034.134-.147.332a8.097 8.097 0 01-.69.468zm-1.082-1.583V5.64c-.006-.02.013-.042.029-.05.074-.043.18-.027.26.004.063 0 .16.067.15.135-.006.049-.085.066-.135.066-.055 0-.092-.043-.141-.068-.052-.018-.146-.008-.163-.065zm-.551 0c-.02.058-.113.049-.166.066-.047.025-.086.068-.14.068-.05 0-.13-.02-.136-.068-.01-.066.088-.133.15-.133.08-.031.184-.047.259-.005.019.009.036.03.03.05v.02h.003z"},"Ubuntu":{"title":"Ubuntu","hex":"E95420","on":"E95420","slug":"ubuntu","path":"M17.61.455a3.41 3.41 0 0 0-3.41 3.41 3.41 3.41 0 0 0 3.41 3.41 3.41 3.41 0 0 0 3.41-3.41 3.41 3.41 0 0 0-3.41-3.41zM12.92.8C8.923.777 5.137 2.941 3.148 6.451a4.5 4.5 0 0 1 .26-.007 4.92 4.92 0 0 1 2.585.737A8.316 8.316 0 0 1 12.688 3.6 4.944 4.944 0 0 1 13.723.834 11.008 11.008 0 0 0 12.92.8zm9.226 4.994a4.915 4.915 0 0 1-1.918 2.246 8.36 8.36 0 0 1-.273 8.303 4.89 4.89 0 0 1 1.632 2.54 11.156 11.156 0 0 0 .559-13.089zM3.41 7.932A3.41 3.41 0 0 0 0 11.342a3.41 3.41 0 0 0 3.41 3.409 3.41 3.41 0 0 0 3.41-3.41 3.41 3.41 0 0 0-3.41-3.41zm2.027 7.866a4.908 4.908 0 0 1-2.915.358 11.1 11.1 0 0 0 7.991 6.698 11.234 11.234 0 0 0 2.422.249 4.879 4.879 0 0 1-.999-2.85 8.484 8.484 0 0 1-.836-.136 8.304 8.304 0 0 1-5.663-4.32zm11.405.928a3.41 3.41 0 0 0-3.41 3.41 3.41 3.41 0 0 0 3.41 3.41 3.41 3.41 0 0 0 3.41-3.41 3.41 3.41 0 0 0-3.41-3.41z"},"Raspberry Pi":{"title":"Raspberry Pi","hex":"A22846","on":"DCADB9","slug":"raspberrypi","path":"m19.8955 10.8961-.1726-.3028c.0068-2.1746-1.0022-3.061-2.1788-3.7348.356-.0938.7237-.1711.8245-.6182.6118-.1566.7397-.4398.8011-.7398.16-.1066.6955-.4061.6394-.9211.2998-.2069.4669-.4725.3819-.8487.3222-.3515.407-.6419.2702-.9096.3868-.4805.2152-.7295.05-.9817.2897-.5254.0341-1.0887-.7758-.9944-.3221-.4733-1.0244-.3659-1.133-.3637-.1215-.1519-.2819-.2821-.7755-.219-.3197-.2851-.6771-.2364-1.0458-.0964-.4378-.3403-.7275-.0675-1.0584.0356-.53-.1706-.6513.0631-.9117.1583-.5781-.1203-.7538.1416-1.0309.4182l-.3224-.0063c-.8719.5061-1.305 1.5366-1.4585 2.0664-.1536-.5299-.5858-1.5604-1.4575-2.0664l-.3223.0063C9.942.5014 9.7663.2394 9.1883.3597 8.9279.2646 8.807.0309 8.2766.2015c-.2172-.0677-.417-.2084-.6522-.2012l.0004.0002C7.5017.0041 7.369.049 7.2185.166c-.3688-.1401-.7262-.1887-1.0459.0964-.4936-.0631-.654.0671-.7756.219C5.2887.4791 4.5862.3717 4.264.845c-.8096-.0943-1.0655.4691-.7756.9944-.1653.2521-.3366.5013.05.9819-.1367.2677-.0519.5581.2703.9096-.085.3763.0822.6418.3819.8487-.0561.515.4795.8144.6394.9211.0614.3001.1894.5832.8011.7398.1008.4472.4685.5244.8245.6183-1.1766.6737-2.1856 1.56-2.1788 3.7348l-.1724.3028c-1.3491.8082-2.5629 3.4056-.6648 5.5167.124.6609.3319 1.1355.5171 1.6609.2769 2.117 2.0841 3.1082 2.5608 3.2255.6984.524 1.4423 1.0212 2.449 1.3696.949.964 1.977 1.3314 3.0107 1.3308.0152 0 .0306.0002.0457 0 1.0337.0006 2.0618-.3668 3.0107-1.3308 1.0067-.3483 1.7506-.8456 2.4491-1.3696.4766-.1173 2.2838-1.1085 2.5607-3.2255.1851-.5253.3931-1 .517-1.6609 1.8981-2.1113.6843-4.7089-.6649-5.517zm-1.0386-.3715c-.0704.8759-4.6354-3.0504-3.8472-3.1808 2.1391-.3558 3.9191.896 3.8472 3.1808zm-2.0155 4.3649c-1.1481.7409-2.8025.2626-3.6953-1.0681-.8928-1.3306-.6858-3.0101.4623-3.7509 1.1481-.7409 2.8025-.2627 3.6953 1.068.8927 1.3307.6858 3.0101-.4623 3.751zM13.6591 1.3721c.0396.1967.0843.321.1354.3577.2537-.272.4611-.5506.7878-.8123.0011.1537-.0776.3205.1169.4425.1752-.2356.4119-.4459.7263-.6244-.1514.2611-.026.3404.0554.4486.24-.2059.4681-.4144.9109-.5759-.121.1474-.2902.2914-.1108.4607.2473-.1544.496-.3086 1.0833-.4183-.1323.1475-.4059.295-.2401.4426.3104-.1186.6539-.2047 1.034-.2546-.182.1496-.3337.2963-.1846.4122.3323-.1022.7899-.2398 1.2372-.1212l-.2832.2849c-.0314.0382.6623.0297 1.1202.0364-.167.2321-.3375.4562-.437.8548.0454.0459.2723.0204.4862 0-.2194.4618-.6004.5783-.6893.776.134.1015.32.075.5232.006-.158.3254-.4892.5484-.7509.8123.0662.047.1818.075.4555.0425-.2418.257-.5339.492-.8802.7032.0614.0708.2722.0681.4678.0727-.3136.3069-.7173.466-1.0955.6668.1885.1288.3234.0988.4678.097-.2676.2198-.7225.3342-1.1448.4668.0803.1249.1607.1589.3324.194-.447.2473-1.0873.1343-1.2679.2607.0435.1243.1665.2053.3139.2728-.7197.0418-2.6879-.0262-3.0652-1.5156.7367-.8094 2.0813-1.7593 4.394-2.934-1.7994.6022-3.4229 1.405-4.7817 2.5096-1.5978-.7436-.4965-2.6197.283-3.3645zm-1.6126 5.3718c1.1329-.0123 2.5356.8325 2.53 1.6286-.005.7027-.9851 1.2715-2.5213 1.2607-1.5043-.0177-2.5172-.7148-2.5137-1.3957.003-.5603 1.2282-1.5263 2.505-1.4936zm-5.7646-.6006c.1717-.0351.252-.0692.3323-.194-.4223-.1327-.8772-.247-1.1448-.4668.1444.0018.2792.0318.4678-.097-.3783-.2008-.782-.3599-1.0956-.6668.1955-.0048.4064-.002.4677-.0728-.3462-.2113-.6383-.4463-.8801-.7033.2738.0325.3893.0045.4555-.0425-.2617-.264-.593-.487-.7509-.8123.2032.069.3892.0954.5232-.006-.089-.1977-.47-.3142-.6894-.776.214.0204.4409.0459.4863 0-.0994-.3985-.2698-.6226-.4369-.8547.4579-.0067 1.1516.0018 1.1202-.0364l-.2831-.2849c.4472-.1186.9049.019 1.2371.1213.1492-.1159-.0026-.2626-.1847-.4123.3801.05.7236.1361 1.034.2547.1659-.1476-.1076-.2951-.24-.4426.5872.1097.8361.2639 1.0833.4183.1794-.1694.0103-.3133-.1108-.4607.4428.1615.6709.37.911.5759.0814-.1082.2068-.1875.0554-.4486.3143.1785.5511.3888.7263.6244.1945-.122.1159-.2888.1169-.4426.3267.2618.534.5404.7879.8124.0511-.0366.0959-.161.1354-.3577.7794.7448 1.8807 2.6208.2831 3.3646-1.3589-1.1039-2.9817-1.9064-4.78-2.5086 2.3115 1.174 3.6556 2.1239 4.392 2.9328-.3773 1.4895-2.3455 1.5575-3.0651 1.5157.1473-.0676.2703-.1485.3139-.2728-.1806-.1264-.8209-.0134-1.2679-.2607zm2.8175 1.1334c.7881.1304-3.7769 4.0567-3.8472 3.1809-.0719-2.2846 1.7079-3.5367 3.8472-3.1809zm-4.847 8.7567c-1.1094-.8789-1.4668-3.4529.5901-4.6097 1.2394-.3273.4184 5.051-.5901 4.6097zm4.2656 4.5989c-.6257.3719-2.1452.2187-3.2252-1.3095-.7283-1.2823-.6345-2.5872-.123-2.9705.7648-.4589 1.9464.1609 2.8559 1.2003.7923.9405 1.1536 2.5927.4923 3.0797zm-1.2415-5.6086c-1.1481-.7409-1.3551-2.4203-.4623-3.7511.8928-1.3307 2.5472-1.8089 3.6952-1.068 1.1481.7409 1.3551 2.4203.4623 3.7509-.8926 1.3308-2.5471 1.809-3.6952 1.0682zm4.7948 8.2279c-1.3763.0584-2.7258-1.1105-2.7081-1.5157-.0206-.594 1.6758-1.0578 2.782-1.0306 1.1131-.0479 2.6068.3531 2.6097.8851.0184.5166-1.3547 1.6838-2.6836 1.6612zm2.7584-5.8578c.0081 1.3899-1.226 2.5225-2.7562 2.5299-1.5302.0073-2.7773-1.1135-2.7854-2.5033v-.0265c-.008-1.3899 1.2259-2.5226 2.7562-2.5299 1.5302-.0073 2.7773 1.1134 2.7853 2.5033a.7794.7794 0 0 1 .0001.0265zm3.855 2.0029c-1.186 1.6208-2.7916 1.684-3.3896 1.2325-.6255-.5811-.148-2.3854.7094-3.3747v-.0003c.9812-1.0912 2.0302-1.8037 2.7609-1.2469.4919.4828.7805 2.3008-.0807 3.3894zm1.0724-3.4301c-1.0086.4413-1.8298-4.9372-.5901-4.61 2.0568 1.1569 1.6994 3.731.5901 4.61zm-.0256-8.3279h.2985v-.5304h.2986c.1502 0 .2053.0624.2262.2052.0152.1088.0113.2395.0477.3253h.2984c-.0533-.0763-.0515-.2358-.0571-.3213-.0097-.1373-.0513-.2796-.1977-.3176v-.0037c.1502-.061.2149-.1807.2149-.341 0-.2048-.1539-.3738-.3974-.3738h-.732v1.3573zm.2985-1.1255h.3269c.1333 0 .2054.0573.2054.188 0 .1369-.0721.1942-.2054.1942H20.03v-.3822zm-1.0337.4633c0 .7009.5682 1.2694 1.2695 1.2694s1.2695-.5684 1.2695-1.2694c0-.7013-.5683-1.2697-1.2695-1.2697-.7013 0-1.2695.5684-1.2695 1.2697zm2.3275 0c0 .5845-.4737 1.058-1.058 1.058s-1.058-.4735-1.058-1.058c0-.5849.4737-1.058 1.058-1.058s1.058.4731 1.058 1.058z"},"Arduino":{"title":"Arduino","hex":"00878F","on":"00878F","slug":"arduino","path":"M18.087 6.146c-.3 0-.607.017-.907.069-2.532.367-4.23 2.239-5.18 3.674-.95-1.435-2.648-3.307-5.18-3.674a6.49 6.49 0 0 0-.907-.069C2.648 6.146 0 8.77 0 12s2.656 5.854 5.913 5.854c.3 0 .607-.017.916-.069 2.531-.376 4.23-2.247 5.18-3.683.949 1.436 2.647 3.307 5.18 3.683.299.043.607.069.915.069C21.344 17.854 24 15.23 24 12s-2.656-5.854-5.913-5.854zM6.53 15.734a3.837 3.837 0 0 1-.625.043c-2.148 0-3.889-1.7-3.889-3.777 0-2.085 1.749-3.777 3.898-3.777.208 0 .416.017.624.043 2.39.35 3.847 2.768 4.347 3.734-.508.974-1.974 3.384-4.355 3.734zm11.558.043c-.208 0-.416-.017-.624-.043-2.39-.35-3.856-2.768-4.347-3.734.491-.966 1.957-3.384 4.347-3.734.208-.026.416-.043.624-.043 2.149 0 3.89 1.7 3.89 3.777 0 2.085-1.75 3.777-3.89 3.777zm1.65-4.404v1.134h-1.205v1.182h-1.156v-1.182H16.17v-1.134h1.206V10.19h1.156v1.183h1.206zM4.246 12.498H7.82v-1.125H4.245v1.125z"},"Espressif":{"title":"Espressif","hex":"E7352C","on":"E7352C","slug":"espressif","path":"M12.926 19.324a7.6 7.6 0 00-2.983-6.754 7.44 7.44 0 00-3.828-1.554.697.697 0 01-.606-.731.674.674 0 01.743-.617 8.97 8.97 0 018 9.805 7.828 7.828 0 01-.298 1.542l1.989.56a11.039 11.039 0 001.714-.651 12.159 12.159 0 00.217-2.343A12.57 12.57 0 007.212 6.171a5.53 5.53 0 00-2 0 4.354 4.354 0 00-2.16 1.337 4.274 4.274 0 001.909 6.856 9.896 9.896 0 001.074.195 4.011 4.011 0 013.337 3.954 3.965 3.965 0 01-.64 2.16l1.371.88a10.182 10.182 0 002.057.342 7.52 7.52 0 00.754-2.628m.16 4.73A13.073 13.073 0 01.001 10.983 12.982 12.982 0 013.83 1.737l.743.697a12.067 12.067 0 000 17.141 12.067 12.067 0 0017.141 0l.697.697a12.97 12.97 0 01-9.336 3.726M24 10.993A10.993 10.993 0 0012.949 0c-.389 0-.766 0-1.143.057l-.252.732a18.912 18.912 0 0111.588 11.576l.731-.263c0-.366.069-.732.069-1.143m-1.269 5.165A17.53 17.53 0 007.818 1.27a11.119 11.119 0 00-2.457 1.77v1.635A13.919 13.919 0 0119.268 18.57h1.634a11.713 11.713 0 001.771-2.446M7.92 17.884a1.691 1.691 0 11-1.69-1.691 1.691 1.691 0 011.69 1.691"},"Gradle":{"title":"Gradle","hex":"02303A","on":"9FB0B4","slug":"gradle","path":"M22.695 4.297a3.807 3.807 0 0 0-5.29-.09.368.368 0 0 0 0 .533l.46.47a.363.363 0 0 0 .474.032 2.182 2.182 0 0 1 2.86 3.291c-3.023 3.02-7.056-5.447-16.211-1.083a1.24 1.24 0 0 0-.534 1.745l1.571 2.713a1.238 1.238 0 0 0 1.681.461l.037-.02-.029.02.688-.384a16.083 16.083 0 0 0 2.193-1.635.384.384 0 0 1 .499-.016.357.357 0 0 1 .016.534 16.435 16.435 0 0 1-2.316 1.741H8.77l-.696.39a1.958 1.958 0 0 1-.963.25 1.987 1.987 0 0 1-1.726-.989L3.9 9.696C1.06 11.72-.686 15.603.26 20.522a.363.363 0 0 0 .354.296h1.675a.363.363 0 0 0 .37-.331 2.478 2.478 0 0 1 4.915 0 .36.36 0 0 0 .357.317h1.638a.363.363 0 0 0 .357-.317 2.478 2.478 0 0 1 4.914 0 .363.363 0 0 0 .358.317h1.627a.363.363 0 0 0 .363-.357c.037-2.294.656-4.93 2.42-6.25 6.108-4.57 4.502-8.486 3.088-9.9zm-6.229 6.901l-1.165-.584a.73.73 0 1 1 1.165.587z"},"SQLite":{"title":"SQLite","hex":"003B57","on":"9EB5BF","slug":"sqlite","path":"M21.678.521c-1.032-.92-2.28-.55-3.513.544a8.71 8.71 0 0 0-.547.535c-2.109 2.237-4.066 6.38-4.674 9.544.237.48.422 1.093.544 1.561a13.044 13.044 0 0 1 .164.703s-.019-.071-.096-.296l-.05-.146a1.689 1.689 0 0 0-.033-.08c-.138-.32-.518-.995-.686-1.289-.143.423-.27.818-.376 1.176.484.884.778 2.4.778 2.4s-.025-.099-.147-.442c-.107-.303-.644-1.244-.772-1.464-.217.804-.304 1.346-.226 1.478.152.256.296.698.422 1.186.286 1.1.485 2.44.485 2.44l.017.224a22.41 22.41 0 0 0 .056 2.748c.095 1.146.273 2.13.5 2.657l.155-.084c-.334-1.038-.47-2.399-.41-3.967.09-2.398.642-5.29 1.661-8.304 1.723-4.55 4.113-8.201 6.3-9.945-1.993 1.8-4.692 7.63-5.5 9.788-.904 2.416-1.545 4.684-1.931 6.857.666-2.037 2.821-2.912 2.821-2.912s1.057-1.304 2.292-3.166c-.74.169-1.955.458-2.362.629-.6.251-.762.337-.762.337s1.945-1.184 3.613-1.72C21.695 7.9 24.195 2.767 21.678.521m-18.573.543A1.842 1.842 0 0 0 1.27 2.9v16.608a1.84 1.84 0 0 0 1.835 1.834h9.418a22.953 22.953 0 0 1-.052-2.707c-.006-.062-.011-.141-.016-.2a27.01 27.01 0 0 0-.473-2.378c-.121-.47-.275-.898-.369-1.057-.116-.197-.098-.31-.097-.432 0-.12.015-.245.037-.386a9.98 9.98 0 0 1 .234-1.045l.217-.028c-.017-.035-.014-.065-.031-.097l-.041-.381a32.8 32.8 0 0 1 .382-1.194l.2-.019c-.008-.016-.01-.038-.018-.053l-.043-.316c.63-3.28 2.587-7.443 4.8-9.791.066-.069.133-.128.198-.194Z"},"Bluetooth":{"title":"Bluetooth","hex":"0082FC","on":"0082FC","slug":"bluetooth","path":"M12 0C6.76 0 3.1484 2.4895 3.1484 12S6.76 24 12 24c5.24 0 8.8516-2.4895 8.8516-12S17.24 0 12 0zm-.7773 1.6816l6.2148 6.2149L13.334 12l4.1035 4.1035-6.2148 6.2149V14.125l-3.418 3.42-1.2422-1.2442L10.8515 12l-4.289-4.3008 1.2422-1.2441 3.418 3.4199V1.6816zm1.748 4.2442v3.9687l1.9844-1.9843-1.9844-1.9844zm0 8.1816v3.9668l1.9844-1.9844-1.9844-1.9824Z"},"Git":{"title":"Git","hex":"F03C2E","on":"F03C2E","slug":"git","path":"M13.09 23.549a1.54 1.54 0 0 1-2.18 0L.451 13.089a1.54 1.54 0 0 1 0-2.179l7.191-7.19 2.733 2.733a1.85 1.85 0 0 0 .964 2.326v6.66a1.849 1.849 0 1 0 1.54 0V8.957l2.508 2.508a1.85 1.85 0 1 0 1.09-1.09l-2.634-2.634a1.85 1.85 0 0 0-2.378-2.377L8.73 2.63 10.91.451a1.54 1.54 0 0 1 2.179 0l10.459 10.46a1.54 1.54 0 0 1 0 2.179z"},"Monkey C":{"title":"Monkey C","hex":"6CC24A","on":"6CC24A"},"Room":{"title":"Room","hex":"3DDC84","on":"3DDC84"},"OkHttp":{"title":"OkHttp","hex":"3DDC84","on":"3DDC84"},"ML Kit":{"title":"ML Kit","hex":"4285F4","on":"4285F4"},"WorkManager":{"title":"WorkManager","hex":"3DDC84","on":"3DDC84"},"Coil":{"title":"Coil","hex":"3DDC84","on":"3DDC84"},"CameraX":{"title":"CameraX","hex":"3DDC84","on":"3DDC84"},"Media3":{"title":"Media3","hex":"3DDC84","on":"3DDC84"},"Play Billing":{"title":"Play Billing","hex":"414141","on":"B7B7B7"},"Ktor":{"title":"Ktor","hex":"087CFA","on":"087CFA"},"llama.cpp":{"title":"llama.cpp","hex":"FF7A00","on":"FF7A00"},"MapLibre":{"title":"MapLibre","hex":"295DAA","on":"295DAA"},"OrcaSlicer":{"title":"OrcaSlicer","hex":"00AE42","on":"00AE42"},"fontTools":{"title":"fontTools","hex":"3776AB","on":"3776AB"},"Lab Streaming Layer":{"title":"Lab Streaming Layer","hex":"5AB3E6","on":"5AB3E6"},"sshj and smbj":{"title":"sshj and smbj","hex":"A9A9A9","on":"A9A9A9"},"AntV G6":{"title":"AntV G6","hex":"6F4DE6","on":"6F4DE6"}};
  var paths = {};
  function get(name) { return B[name] || null; }
  function svg(name, size, colour) { var b = B[name]; if (!b || !b.path) return ""; return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-label="' + b.title + '"><path d="' + b.path + '" fill="' + (colour || ("#" + b.on)) + '"/></svg>'; }
  function draw(ctx, name, x, y, size, colour) { var b = B[name]; if (!b || !b.path || typeof Path2D === "undefined") return false; var p = paths[name] || (paths[name] = new Path2D(b.path)); ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24); ctx.fillStyle = colour || ("#" + b.on); ctx.fill(p); ctx.restore(); return true; }
  function colour(name, alpha) { var b = B[name]; if (!b) return null; var h = b.on, r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), bl = parseInt(h.slice(4, 6), 16); return alpha == null ? "rgb(" + r + "," + g + "," + bl + ")" : "rgba(" + r + "," + g + "," + bl + "," + alpha + ")"; }
  function rgb(name) { var b = B[name]; if (!b) return null; var h = b.on; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  return { get: get, svg: svg, draw: draw, colour: colour, rgb: rgb, names: Object.keys(B), version: "0.1.0" };
});

/* asoc graph — a force-directed graph you can turn, in three dimensions or two, with the interactions a graph
   library owes its users (the AntV G6 set, mapped in README.md). Canvas 2D, no dependencies.

   var g = ASOC.Graph.create({
     nodes: [{ id, group, size, pinned? }], links: [{ a, b, band?, w? }],
     mode: '3d' | '2d',
     draw: { node(ctx, n, s, st), link(ctx, l, sa, sb, st), label(n) → text|null },   // optional overrides
     on:   { select(ids), hover(id), focus(id), context(id, x, y, ev), link(aId, bId), change(kind), tooltip(id, x, y) },
     options: { wheel: 'zoom'|'scroll', fixSize: true, fisheye: false, edgeLens: false, grid: false, hull: true,
                snap: true, history: true, forceDrag: false, labels: true, minZoom: .4, maxZoom: 4,
                bounds: () → {x,y,w,h}, keep: .35 }   // the view never loses the graph: a share of it stays on the ground
   });
   g.layout(iterations); g.attach(canvas); g.frame(ctx, W, H); g.fit(); g.focus(id); g.select(ids); g.setMode(mode);
   g.collapse(group); g.expand(group); g.pin(id, on); g.undo(); g.redo(); g.hitAt(x, y); g.screen(id);
   g.hullOf(ids); g.drawMinimap(ctx, x, y, w, h); g.labelsFor(order, ctx); g.viewInfo(); g.constrain(); g.state; g.destroy()

   Screen positions come back as { x, y, k (scale), z (depth, 3D) }. The host draws; the engine lays out, projects,
   and turns pointer and key events into selection, focus, drags, brushes, lassos, collapses and history. */
(function (root, factory) {
  var api = factory();
  root.ASOC = root.ASOC || {}; root.ASOC.Graph = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { var x = Math.floor(seed * 2147483646) + 1; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }

  function create(cfg) {
    cfg = cfg || {};
    var O = Object.assign({ wheel: 'zoom', fixSize: true, fisheye: false, fisheyeR: 120, fisheyeK: 1.8, edgeLens: false, edgeLensR: 110, grid: false, hull: true,
      snap: true, history: true, forceDrag: false, labels: true, minZoom: 0.4, maxZoom: 4, D: 3.1, within: null, bounds: null, keep: 0.35 }, cfg.options || {});
    // within(x, y): when the canvas is shared with other things, the part of it that is the graph's
    var on = cfg.on || {}, drawCb = cfg.draw || {};
    var G = {
      mode: cfg.mode || '3d', nodes: [], links: [], byId: {}, groups: {}, collapsed: {},
      yaw: 0.4, pitch: -0.32, zoom: 1, px: 0, py: 0, W: 300, H: 300, cx: 150, cy: 150, R: 100,
      hover: null, selected: [], moving: false, drag: null, brush: null, lasso: null, pointer: null,
      hist: [], histAt: -1, anim: null, raf: 0, el: null, ctx: null
    };
    var self = { state: G, options: O };

    // ---------------------------------------------------------------- data
    function setData(nodes, links) {
      G.nodes = []; G.byId = {}; G.links = []; G.groups = {};
      (nodes || []).forEach(function (n) {
        var m = Object.assign({ deg: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, pinned: false }, n);
        G.nodes.push(m); G.byId[m.id] = m;
        if (m.group) (G.groups[m.group] = G.groups[m.group] || []).push(m.id);
      });
      var seen = {};
      (links || []).forEach(function (l) {
        var a = G.byId[l.a], b = G.byId[l.b], k = l.a + '|' + l.b;
        if (!a || !b || seen[k]) return;
        seen[k] = 1; a.deg++; b.deg++;
        G.links.push({ a: a, b: b, band: l.band || '', w: l.w == null ? 1 : l.w, hub: l.hub == null ? 1 : l.hub });
      });
    }
    self.setData = setData;
    setData(cfg.nodes, cfg.links);

    // ---------------------------------------------------------------- layout: springs, repulsion, a pull to the centre
    function seedPositions() {
      var r = rng(0.4141), keys = Object.keys(G.groups), gc = {};
      keys.forEach(function (k, i) { var t = i / Math.max(1, keys.length) * TAU; gc[k] = [Math.cos(t) * 0.7, (i % 2 ? 0.3 : -0.3), Math.sin(t) * 0.7]; });
      G.nodes.forEach(function (n) {
        if (n.placed) return;
        var c = n.group && gc[n.group] ? gc[n.group] : [0, 0, 0];
        n.x = c[0] + (r() - 0.5) * 0.6; n.y = c[1] + (r() - 0.5) * 0.6; n.z = G.mode === '2d' ? 0 : c[2] + (r() - 0.5) * 0.6;
        n.placed = true;
      });
    }
    function tick(cool, K, REST, SPRING, CENTRE) {
      var N = G.nodes, n2 = N.length, flat = G.mode === '2d', i, j, a, b, dx, dy, dz, d2, f, d;
      for (i = 0; i < n2; i++) {
        a = N[i];
        for (j = i + 1; j < n2; j++) {
          b = N[j]; dx = a.x - b.x; dy = a.y - b.y; dz = flat ? 0 : a.z - b.z; d2 = dx * dx + dy * dy + dz * dz + 0.004; f = K / d2;
          d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d;
          a.vx += dx * f; a.vy += dy * f; a.vz += dz * f; b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
        }
      }
      G.links.forEach(function (l) {
        var p = l.a, q = l.b, ddx = q.x - p.x, ddy = q.y - p.y, ddz = flat ? 0 : q.z - p.z, dd = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) + 1e-6;
        var k = SPRING * l.hub * (dd - REST) / dd, wa = 1 / Math.max(1, p.deg * 0.25), wb = 1 / Math.max(1, q.deg * 0.25);
        p.vx += ddx * k * wa; p.vy += ddy * k * wa; p.vz += ddz * k * wa; q.vx -= ddx * k * wb; q.vy -= ddy * k * wb; q.vz -= ddz * k * wb;
      });
      N.forEach(function (n) {
        n.vx -= n.x * CENTRE; n.vy -= n.y * CENTRE; n.vz -= n.z * CENTRE;
        if (!n.pinned && !(G.drag && G.drag.node === n)) { n.x += n.vx * cool; n.y += n.vy * cool; n.z += flat ? 0 : n.vz * cool; }
        n.vx *= 0.55; n.vy *= 0.55; n.vz *= 0.55;
        if (flat) n.z = 0;
      });
    }
    function normalise() {
      var N = G.nodes, n2 = N.length || 1, cx = 0, cy = 0, cz = 0;
      N.forEach(function (n) { cx += n.x; cy += n.y; cz += n.z; });
      cx /= n2; cy /= n2; cz /= n2;
      var ds = N.map(function (n) { n.x -= cx; n.y -= cy; n.z -= cz; return Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z); }).sort(function (a, b) { return a - b; });
      var far = ds[Math.floor(ds.length * 0.9)] || 1;
      N.forEach(function (n) {
        n.x /= far; n.y /= far; n.z /= far;
        var d = Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z);
        if (d > 1.06) { var k = (1.06 + (d - 1.06) * 0.15) / d; n.x *= k; n.y *= k; n.z *= k; }
      });
    }
    self.layout = function (iterations) {
      seedPositions();
      var it = iterations || 420;
      for (var i = 0; i < it; i++) tick(1 - i / it, 0.0062, 0.4, 0.028, 0.012);
      normalise();
      return self;
    };
    // a few steps while something is dragged, so the neighbourhood follows (DragElementForce)
    function settle(steps) { for (var i = 0; i < steps; i++) tick(0.5, 0.0062, 0.4, 0.028, 0.012); }

    // ---------------------------------------------------------------- projection and camera
    function project(n) {
      var s = projectRaw(n);
      if (O.fisheye && G.pointer && !G.moving) fisheye(s);
      n.sx = s.x; n.sy = s.y; n.sk = s.k; n.sz = s.z;
      return s;
    }
    function projectRaw(n) {
      var x, y, z, k;
      if (G.mode === '2d') { x = n.x; y = n.y; z = 0; k = 1; }
      else {
        var cy = Math.cos(G.yaw), sy = Math.sin(G.yaw), cp = Math.cos(G.pitch), sp = Math.sin(G.pitch);
        x = n.x * cy + n.z * sy; z = -n.x * sy + n.z * cy; y = n.y;
        var y2 = y * cp - z * sp, z2 = y * sp + z * cp;
        k = O.D / (O.D + z2); x *= k; y = y2 * k; z = z2;
      }
      return { x: G.cx + G.px + x * G.R * G.zoom, y: G.cy + G.py + y * G.R * G.zoom, k: k * G.zoom, z: z };
    }
    // the view can never lose the graph: the graph's box must keep a share of itself on the ground (`options.keep`,
    // a fraction of the smaller side), whatever the pan or zoom. The ground is the canvas, or `options.bounds()`.
    function bounds() { return O.bounds ? O.bounds() : { x: 0, y: 0, w: G.W, h: G.H }; }
    function box() {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
      G.nodes.forEach(function (n) { if (n.hidden) return; var s = projectRaw(n); any = true; x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y); });
      return any ? { x0: x0, y0: y0, x1: x1, y1: y1 } : null;
    }
    function overflow() {
      var b = box(), g = bounds(); if (!b) return { dx: 0, dy: 0 };
      var keep = Math.min(b.x1 - b.x0, b.y1 - b.y0, g.w, g.h) * (O.keep == null ? 0.35 : O.keep), dx = 0, dy = 0;
      // 1. the graph's box keeps a share of itself on the ground
      if (b.x1 < g.x + keep) dx = g.x + keep - b.x1; else if (b.x0 > g.x + g.w - keep) dx = g.x + g.w - keep - b.x0;
      if (b.y1 < g.y + keep) dy = g.y + keep - b.y1; else if (b.y0 > g.y + g.h - keep) dy = g.y + g.h - keep - b.y0;
      // 2. and at least one node is on it: zoomed into an empty stretch between nodes, the nearest one is brought in
      var gx = g.x + g.w / 2, gy = g.y + g.h / 2, inset = Math.min(g.w, g.h) * 0.2, near = null, nd = 1e18, any = false;
      G.nodes.forEach(function (n) {
        if (n.hidden) return;
        var s = projectRaw(n), x = s.x + dx, y = s.y + dy;
        if (x >= g.x + inset && x <= g.x + g.w - inset && y >= g.y + inset && y <= g.y + g.h - inset) any = true;
        var d = (x - gx) * (x - gx) + (y - gy) * (y - gy); if (d < nd) { nd = d; near = { x: x, y: y }; }
      });
      if (!any && near) {
        if (near.x < g.x + inset) dx += g.x + inset - near.x; else if (near.x > g.x + g.w - inset) dx += g.x + g.w - inset - near.x;
        if (near.y < g.y + inset) dy += g.y + inset - near.y; else if (near.y > g.y + g.h - inset) dy += g.y + g.h - inset - near.y;
      }
      return { dx: dx, dy: dy };
    }
    function constrain(now) {
      var o = overflow(); if (!o.dx && !o.dy) return false;
      if (now) { G.px += o.dx; G.py += o.dy; } else animate({ px: G.px + o.dx, py: G.py + o.dy }, 260);   // rubber-band back after a drag
      return true;
    }
    self.constrain = constrain;
    // what the view holds: the zoom, the graph's box, and how much of that box is on the ground (hosts show a minimap when it is not all there)
    self.viewInfo = function () {
      var b = box(), g = bounds(), n = 0, on = 0; if (!b) return { zoom: G.zoom, inside: 1, box: null };
      G.nodes.forEach(function (d) { if (d.hidden) return; n++; var s = projectRaw(d); if (s.x >= g.x && s.x <= g.x + g.w && s.y >= g.y && s.y <= g.y + g.h) on++; });
      return { zoom: G.zoom, box: b, inside: n ? on / n : 1 };
    };
    function fisheye(s) {
      var dx = s.x - G.pointer.x, dy = s.y - G.pointer.y, d = Math.sqrt(dx * dx + dy * dy), R = O.fisheyeR;
      if (d >= R || d === 0) return;
      var m = (O.fisheyeK + 1) * d / (O.fisheyeK * d / R + 1);   // Sarkar–Brown
      s.x = G.pointer.x + dx / d * m; s.y = G.pointer.y + dy / d * m; s.k *= 1 + (1 - d / R) * 0.6;
    }
    // the inverse for the plane: where a screen point lands in graph space (2D)
    function unproject2(x, y) { return [(x - G.cx - G.px) / (G.R * G.zoom), (y - G.cy - G.py) / (G.R * G.zoom)]; }
    self.project = function () { G.nodes.forEach(project); if (G.morph) { morphBlend(); kick(); } return G.nodes; };
    self.morphing = function () { return !!G.morph; };
    self.screen = function (id) { var n = G.byId[id]; return n ? project(n) : null; };
    self.size = function (W, H, cx, cy, R) { G.W = W; G.H = H; G.cx = cx == null ? W / 2 : cx; G.cy = cy == null ? H / 2 : cy; G.R = R || Math.min(W, H) * 0.42; };
    // the plane is laid out on its own terms: more room between nodes, and groups kept together, so every label fits
    function layout2d() {
      G.nodes.forEach(function (n) { n.z = 0; n.vx = n.vy = n.vz = 0; });
      for (var i = 0; i < 220; i++) tick(1 - i / 220, 0.011, 0.62, 0.03, 0.01);
      normalise();
    }
    function layout3d() {
      var r = rng(0.77);
      G.nodes.forEach(function (n) { n.z = (r() - 0.5) * 0.6; n.vx = n.vy = n.vz = 0; });
      for (var i = 0; i < 220; i++) tick(1 - i / 220, 0.0062, 0.4, 0.028, 0.012);
      normalise();
    }
    // mode changes morph: every node travels from where it was drawn to where it lands (the viewport animation)
    self.setMode = function (mode, quiet) {
      if (mode === G.mode) return;
      if (!quiet) push({ kind: 'mode', from: G.mode, to: mode });
      G.nodes.forEach(project);
      var from = G.nodes.map(function (n) { return { n: n, sx: n.sx, sy: n.sy, k: n.sk }; });
      G.mode = mode;
      if (mode === '2d') layout2d(); else layout3d();
      if (mode === '2d') { G.pitch = 0; } else { G.pitch = -0.32; }
      G.morph = { from: from, t0: performance.now(), ms: 520 };
      emit('change', 'mode');
      kick();
    };
    // morph: blend the drawn position between the old screen place and the new one
    function morphBlend() {
      var m = G.morph; if (!m) return false;
      var t = clamp((performance.now() - m.t0) / m.ms, 0, 1), e = 1 - Math.pow(1 - t, 3);
      m.from.forEach(function (f) { var n = f.n; n.sx = f.sx + (n.sx - f.sx) * e; n.sy = f.sy + (n.sy - f.sy) * e; n.sk = f.k + (n.sk - f.k) * e; });
      if (t >= 1) G.morph = null;
      return true;
    }

    // ---------------------------------------------------------------- selection, hover, focus
    function emit(ev, a, b, c, d) { if (on[ev]) on[ev](a, b, c, d); }
    self.select = function (ids, additive) {
      var next = additive ? G.selected.slice() : [];
      (ids || []).forEach(function (id) { var i = next.indexOf(id); if (i >= 0 && additive) next.splice(i, 1); else if (i < 0) next.push(id); });
      G.selected = next; emit('select', next.slice());
    };
    self.selected = function () { return G.selected.slice(); };
    self.isSelected = function (id) { return G.selected.indexOf(id) >= 0; };
    self.neighbours = function (id) { var out = []; G.links.forEach(function (l) { if (l.a.id === id) out.push(l.b.id); else if (l.b.id === id) out.push(l.a.id); }); return out; };
    self.setHover = function (id) { if (G.hover === id) return; G.hover = id; emit('hover', id); };
    // focus: bring a node to the centre, a little closer (FocusElement)
    self.focus = function (id, zoomTo) {
      var n = G.byId[id]; if (!n) return;
      var s = projectRaw(n), tz = zoomTo || Math.min(O.maxZoom, Math.max(G.zoom, 1.4)), f = tz / G.zoom, g = bounds(), gx = g.x + g.w / 2, gy = g.y + g.h / 2;
      animate({ px: (gx - G.cx) - (s.x - G.cx - G.px) * f, py: (gy - G.cy) - (s.y - G.cy - G.py) * f, zoom: tz }, 360);
      emit('focus', id);
    };
    self.fit = function () {
      G.nodes.forEach(project);
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      G.nodes.forEach(function (n) { x0 = Math.min(x0, n.sx); y0 = Math.min(y0, n.sy); x1 = Math.max(x1, n.sx); y1 = Math.max(y1, n.sy); });
      if (x1 <= x0 || y1 <= y0) return;
      var g = bounds(), gx = g.x + g.w / 2, gy = g.y + g.h / 2;
      var pad = Math.min(g.w, g.h) * 0.08, fx = (g.w - pad * 2) / (x1 - x0), fy = (g.h - pad * 2) / (y1 - y0), f = clamp(Math.min(fx, fy), 0.2, 6);
      var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, z2 = clamp(G.zoom * f, O.minZoom, O.maxZoom); f = z2 / G.zoom;
      animate({ zoom: z2, px: (gx - G.cx) - (mx - G.cx - G.px) * f, py: (gy - G.cy) - (my - G.cy - G.py) * f }, 360);
    };
    self.reset = function () { animate({ zoom: 1, px: 0, py: 0, yaw: 0.4, pitch: -0.32 }, 360); };
    function animate(to, ms) {
      var from = {}; Object.keys(to).forEach(function (k) { from[k] = G[k]; });
      var t0 = performance.now();
      G.anim = function (now) {
        var t = clamp((now - t0) / ms, 0, 1), e = 1 - Math.pow(1 - t, 3);
        Object.keys(to).forEach(function (k) { G[k] = from[k] + (to[k] - from[k]) * e; });
        if (t >= 1) G.anim = null;
      };
      kick();
    }

    // ---------------------------------------------------------------- collapse and expand groups (CollapseExpand)
    self.collapse = function (group) {
      var ids = G.groups[group]; if (!ids || G.collapsed[group]) return;
      var members = ids.map(function (id) { return G.byId[id]; }).filter(Boolean), cx = 0, cy = 0, cz = 0;
      members.forEach(function (m) { cx += m.x; cy += m.y; cz += m.z; m.hidden = true; });
      var sup = { id: 'group:' + group, group: group, superOf: ids, size: 1 + Math.sqrt(members.length) * 0.5, deg: 0, x: cx / members.length, y: cy / members.length, z: cz / members.length, vx: 0, vy: 0, vz: 0, placed: true, isGroup: true };
      G.nodes.push(sup); G.byId[sup.id] = sup;
      G.collapsed[group] = sup;
      // links that touched a member now touch the group
      G.links.forEach(function (l) {
        if (l.a.hidden && l.b.hidden) { l.hidden = true; return; }
        if (l.a.hidden) { l.a0 = l.a; l.a = sup; sup.deg++; }
        if (l.b.hidden) { l.b0 = l.b; l.b = sup; sup.deg++; }
      });
      push({ kind: 'collapse', group: group });
      emit('change', 'collapse');
    };
    self.expand = function (group) {
      var sup = G.collapsed[group]; if (!sup) return;
      sup.superOf.forEach(function (id) { var m = G.byId[id]; if (m) { m.hidden = false; m.x = sup.x + (Math.random() - 0.5) * 0.1; m.y = sup.y + (Math.random() - 0.5) * 0.1; } });
      G.links.forEach(function (l) { if (l.a === sup) { l.a = l.a0; delete l.a0; } if (l.b === sup) { l.b = l.b0; delete l.b0; } if (l.hidden && !l.a.hidden && !l.b.hidden) l.hidden = false; });
      G.nodes.splice(G.nodes.indexOf(sup), 1); delete G.byId[sup.id]; delete G.collapsed[group];
      settle(40);
      push({ kind: 'expand', group: group });
      emit('change', 'expand');
    };
    self.isCollapsed = function (group) { return !!G.collapsed[group]; };
    self.groupMembers = function (group) { return (G.groups[group] || []).filter(function (id) { var n = G.byId[id]; return n && !n.hidden; }); };
    // a smooth outline round a set of nodes (BubbleSets stand-in): the padded hull with rounded corners
    self.bubbleOf = function (ids, pad) {
      var h = self.hullOf(ids, pad == null ? 18 : pad); if (h.length < 3) return h;
      var out = [];
      for (var i = 0; i < h.length; i++) { var a = h[i], b = h[(i + 1) % h.length]; out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0], b[1]]); }
      return { mid: out, pts: h };
    };
    self.drawBubble = function (ctx, ids, fill, stroke, pad) {
      var b = self.bubbleOf(ids, pad); if (!b || !b.mid || b.mid.length < 3) return false;
      ctx.beginPath(); ctx.moveTo(b.mid[0][0], b.mid[0][1]);
      for (var i = 1; i <= b.mid.length; i++) { var q = b.mid[i % b.mid.length], c = b.mid[i - 1]; ctx.quadraticCurveTo(c[2], c[3], q[0], q[1]); }
      ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
      return true;
    };
    // cheap edge bundling: a link between two groups bends through the midpoint of the group centroids
    self.linkPath = function (l) {
      var a = l.a, b = l.b;
      if (!O.bundle || !a.group || !b.group || a.group === b.group) return null;
      var ca = centroid(a.group), cb = centroid(b.group);
      if (!ca || !cb) return null;
      return [(ca[0] + cb[0]) / 2 * 0.7 + (a.sx + b.sx) / 2 * 0.3, (ca[1] + cb[1]) / 2 * 0.7 + (a.sy + b.sy) / 2 * 0.3];
    };
    function centroid(group) { var ids = G.groups[group] || [], x = 0, y = 0, n = 0; ids.forEach(function (id) { var m = G.byId[id]; if (m && !m.hidden) { x += m.sx; y += m.sy; n++; } }); return n ? [x / n, y / n] : null; }

    // ---------------------------------------------------------------- pins and history (DragElement, History)
    self.pin = function (id, on2) { var n = G.byId[id]; if (!n) return; var was = n.pinned; n.pinned = on2 == null ? !n.pinned : !!on2; if (was !== n.pinned) push({ kind: 'pin', id: id, from: was, to: n.pinned, x: n.x, y: n.y, z: n.z }); };
    function push(h) { if (!O.history) return; G.hist = G.hist.slice(0, G.histAt + 1); G.hist.push(h); if (G.hist.length > 60) G.hist.shift(); G.histAt = G.hist.length - 1; }
    function apply(h, back) {
      if (h.kind === 'pin') { var n = G.byId[h.id]; if (n) { n.pinned = back ? h.from : h.to; if (back && h.x0 != null) { n.x = h.x0; n.y = h.y0; n.z = h.z0; } } }
      else if (h.kind === 'move') { var m = G.byId[h.id]; if (m) { var p = back ? h.from : h.to; m.x = p[0]; m.y = p[1]; m.z = p[2]; } }
      else if (h.kind === 'collapse') { O.history = false; if (back) self.expand(h.group); else self.collapse(h.group); O.history = true; }
      else if (h.kind === 'expand') { O.history = false; if (back) self.collapse(h.group); else self.expand(h.group); O.history = true; }
      else if (h.kind === 'mode') { var want = back ? h.from : h.to; if (G.mode !== want) { G.mode = want; settle(60); normalise(); } }
    }
    self.undo = function () { if (G.histAt < 0) return false; apply(G.hist[G.histAt], true); G.histAt--; emit('change', 'undo'); return true; };
    self.redo = function () { if (G.histAt >= G.hist.length - 1) return false; G.histAt++; apply(G.hist[G.histAt], false); emit('change', 'redo'); return true; };
    self.canUndo = function () { return G.histAt >= 0; };
    self.canRedo = function () { return G.histAt < G.hist.length - 1; };

    // ---------------------------------------------------------------- hits, hulls, labels
    self.labelBoxes = {};   // id -> [x0,y0,x1,y1], set by the host after it draws labels (InnerElementEvent)
    self.partAt = function (x, y) {
      var n = self.hitAt(x, y); if (n) return { node: n, part: 'body' };
      var ids = Object.keys(self.labelBoxes);
      for (var i = 0; i < ids.length; i++) { var b = self.labelBoxes[ids[i]]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return { node: G.byId[ids[i]], part: 'label' }; }
      return null;
    };
    self.hitAt = function (x, y) {
      var best = null, bd = 1e9;
      G.nodes.forEach(function (n) {
        if (n.hidden) return;
        var hr = (n.hitR || 8), d = Math.hypot(n.sx - x, n.sy - y);
        if (d < hr + 4 && d + (n.sz || 0) * 3 < bd) { bd = d + (n.sz || 0) * 3; best = n; }
      });
      return best;
    };
    // the convex hull of some nodes on screen, padded (Hull, BubbleSets stand-in)
    self.hullOf = function (ids, pad) {
      var pts = ids.map(function (id) { return G.byId[id]; }).filter(function (n) { return n && !n.hidden; }).map(function (n) { return [n.sx, n.sy]; });
      if (pts.length < 2) return pts;
      pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
      var lo = [], up = [], i;
      for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
      for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
      var hull = lo.slice(0, -1).concat(up.slice(0, -1)), cx = 0, cy = 0;
      hull.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= hull.length; cy /= hull.length;
      pad = pad == null ? 14 : pad;
      return hull.map(function (p) { var dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy) || 1; return [p[0] + dx / d * pad, p[1] + dy / d * pad]; });
    };
    // which labels fit without overlapping, in the order given (AutoAdaptLabel): returns the nodes to label
    self.labelsFor = function (order, measure, pad) {
      var placed = [], out = [];
      order.forEach(function (n) {
        var box = measure(n); if (!box) return;
        if (placed.some(function (q) { return box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]; })) return;
        placed.push(box); out.push(n);
      });
      return out;
    };
    // edges to draw: all, or only those near the pointer when the edge lens is on (EdgeFilterLens)
    self.visibleLinks = function () {
      if (!O.edgeLens || !G.pointer) return G.links.filter(function (l) { return !l.hidden; });
      var p = G.pointer, R = O.edgeLensR;
      return G.links.filter(function (l) { return !l.hidden && (Math.hypot(l.a.sx - p.x, l.a.sy - p.y) < R || Math.hypot(l.b.sx - p.x, l.b.sy - p.y) < R); });
    };

    // ---------------------------------------------------------------- the minimap (Minimap)
    self.drawMinimap = function (ctx, x, y, w, h, o) {
      o = o || {};
      var ink = o.ink || '236,232,228';
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      G.nodes.forEach(function (n) { if (n.hidden) return; x0 = Math.min(x0, n.sx); y0 = Math.min(y0, n.sy); x1 = Math.max(x1, n.sx); y1 = Math.max(y1, n.sy); });
      if (x1 <= x0) return null;
      var sx = (w - 8) / Math.max(x1 - x0, 1), sy = (h - 8) / Math.max(y1 - y0, 1), s = Math.min(sx, sy);
      var ox = x + 4 + ((w - 8) - (x1 - x0) * s) / 2, oy = y + 4 + ((h - 8) - (y1 - y0) * s) / 2;
      ctx.strokeStyle = 'rgba(' + ink + ',.2)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.fillStyle = 'rgba(' + ink + ',.55)';
      G.nodes.forEach(function (n) { if (n.hidden) return; ctx.fillRect(ox + (n.sx - x0) * s - 0.75, oy + (n.sy - y0) * s - 0.75, 1.5, 1.5); });
      // the viewport
      var vx = ox + (0 - x0) * s, vy = oy + (0 - y0) * s, vw = G.W * s, vh = G.H * s;
      ctx.strokeStyle = 'rgba(' + ink + ',.6)'; ctx.strokeRect(clamp(vx, x, x + w) + 0.5, clamp(vy, y, y + h) + 0.5, Math.min(vw, w), Math.min(vh, h));
      G.mini = { x: x, y: y, w: w, h: h, ox: ox, oy: oy, s: s, x0: x0, y0: y0 };
      return G.mini;
    };
    function miniHit(x, y) { var m = G.mini; return m && x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h ? m : null; }

    // ---------------------------------------------------------------- pointer and keys
    var el = null, moveT = 0;
    function local(ev) { var r = el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    function setMoving(v) { G.moving = v; }   // OptimizeViewportTransform: hosts draw cheaper while this is true
    function onMove(ev) {
      var p = local(ev), x = p[0], y = p[1];
      G.pointer = { x: x, y: y };
      var d = G.drag;
      if (d) {
        var dx = x - d.x, dy = y - d.y;
        if (!d.on && Math.abs(dx) + Math.abs(dy) > 3) d.on = true;
        if (!d.on) { kick(); return; }
        if (d.kind === 'node') {
          var n = d.node;
          if (G.mode === '2d') { var w = unproject2(x - d.gx, y - d.gy); n.x = w[0]; n.y = w[1]; if (O.snap) snapTo(n); }
          else { var k = n.sk || 1; n.x = d.nx + dx / (G.R * k) * (Math.cos(G.yaw)) - 0 * dy; n.y = d.ny + dy / (G.R * k) * Math.cos(G.pitch); n.z = d.nz - dx / (G.R * k) * Math.sin(G.yaw); }
          n.pinned = true;
          if (O.forceDrag) settle(2);
          var over = self.hitAt(x, y); if (over === n) over = null; d.over = over ? over.id : null;
          emit('hover', d.over);
        } else if (d.kind === 'brush') { G.brush = [d.x, d.y, x, y]; }
        else if (d.kind === 'lasso') { G.lasso.push([x, y]); }
        else if (d.kind === 'pan') { G.px = d.px + dx; G.py = d.py + dy; setMoving(true); }
        else if (d.kind === 'rotate') { G.yaw = d.yaw + dx / Math.max(120, G.R) * 1.6; G.pitch = clamp(d.pitch + dy / Math.max(120, G.R) * 1.6, -1.25, 1.25); setMoving(true); }
        else if (d.kind === 'mini') { navMini(x, y); }
        kick(); return;
      }
      if (O.within && !O.within(x, y)) { if (G.hover) { self.setHover(null); if (on.tooltip) on.tooltip(null); } G.pointer = null; kick(); return; }
      var h = self.hitAt(x, y);
      self.setHover(h ? h.id : null);
      if (h && on.tooltip) on.tooltip(h.id, ev.clientX, ev.clientY); else if (on.tooltip) on.tooltip(null);
      if (el) el.style.cursor = h ? 'pointer' : (G.mode === '2d' ? 'default' : 'grab');
      kick();
    }
    self.inside = function (x, y) { return !O.within || O.within(x, y); };
    function snapTo(n) {
      var best = null;
      G.nodes.forEach(function (m) { if (m === n || m.hidden) return; if (Math.abs(m.sx - n.sx) < 5) { var w = unproject2(m.sx, n.sy); n.x = w[0]; best = best || {}; best.x = m.sx; } if (Math.abs(m.sy - n.sy) < 5) { var w2 = unproject2(n.sx, m.sy); n.y = w2[1]; best = best || {}; best.y = m.sy; } });
      G.snap = best;
    }
    function navMini(x, y) { var m = G.mini; if (!m) return; var gx = (x - m.ox) / m.s + m.x0, gy = (y - m.oy) / m.s + m.y0; G.px += G.cx - gx; G.py += G.cy - gy; }
    function onDown(ev) {
      if (ev.button !== undefined && ev.button !== 0 && ev.button !== 1) return;
      var p = local(ev), x = p[0], y = p[1];
      if (O.within && !O.within(x, y) && !miniHit(x, y)) return;
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* fine */ }
      if (miniHit(x, y)) { G.drag = { kind: 'mini', x: x, y: y, on: true }; navMini(x, y); kick(); return; }
      var h = self.hitAt(x, y);
      if (h) {
        var s = project(h);
        G.drag = { kind: 'node', node: h, x: x, y: y, gx: x - s.x, gy: y - s.y, nx: h.x, ny: h.y, nz: h.z, from: [h.x, h.y, h.z], on: false, create: ev.shiftKey };
        if (el) el.style.cursor = 'grabbing';
      } else if (ev.shiftKey) { G.drag = { kind: 'brush', x: x, y: y, on: false }; G.brush = null; }
      else if (ev.altKey) { G.drag = { kind: 'lasso', x: x, y: y, on: false }; G.lasso = [[x, y]]; }
      else if (G.mode === '2d' || ev.button === 1 || ev.ctrlKey || ev.metaKey) { G.drag = { kind: 'pan', x: x, y: y, px: G.px, py: G.py, on: false }; }
      else { G.drag = { kind: 'rotate', x: x, y: y, yaw: G.yaw, pitch: G.pitch, on: false }; if (el) el.style.cursor = 'grabbing'; }
    }
    function onUp(ev) {
      var d = G.drag; G.drag = null; setMoving(false); G.snap = null;
      if (el) el.style.cursor = G.mode === '2d' ? 'default' : 'grab';
      if (!d) return;
      if (d.kind === 'pan' || d.kind === 'rotate') constrain(false);
      var p = local(ev), x = p[0], y = p[1];
      if (d.kind === 'node') {
        if (d.on) {
          if (d.create && d.over) { d.node.x = d.from[0]; d.node.y = d.from[1]; d.node.z = d.from[2]; d.node.pinned = false; emit('link', d.node.id, d.over); }
          else { push({ kind: 'move', id: d.node.id, from: d.from, to: [d.node.x, d.node.y, d.node.z] }); emit('change', 'move'); }
        } else self.select([d.node.id], ev.shiftKey || ev.ctrlKey || ev.metaKey);
      } else if (d.kind === 'brush' && d.on && G.brush) {
        var b = G.brush, x0 = Math.min(b[0], b[2]), x1 = Math.max(b[0], b[2]), y0 = Math.min(b[1], b[3]), y1 = Math.max(b[1], b[3]);
        self.select(G.nodes.filter(function (n) { return !n.hidden && n.sx >= x0 && n.sx <= x1 && n.sy >= y0 && n.sy <= y1; }).map(function (n) { return n.id; }), ev.ctrlKey || ev.metaKey);
        G.brush = null;
      } else if (d.kind === 'lasso' && d.on && G.lasso && G.lasso.length > 2) {
        var poly = G.lasso;
        self.select(G.nodes.filter(function (n) { return !n.hidden && inside(poly, n.sx, n.sy); }).map(function (n) { return n.id; }), ev.ctrlKey || ev.metaKey);
        G.lasso = null;
      } else if (!d.on && (d.kind === 'pan' || d.kind === 'rotate')) { G.brush = null; G.lasso = null; self.select([]); }
      G.brush = null; G.lasso = null;
      void x; void y;
      kick();
    }
    function inside(poly, x, y) {
      var c = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
      return c;
    }
    function onDbl(ev) {
      var p = local(ev), h = self.hitAt(p[0], p[1]);
      if (O.within && !O.within(p[0], p[1])) return;
      if (!h) { var pt = self.partAt(p[0], p[1]); if (pt && pt.part === 'label' && on.rename) { on.rename(pt.node.id, ev.clientX, ev.clientY); return; } }
      if (!h) { self.fit(); return; }
      if (h.isGroup) { self.expand(h.group); return; }
      if ((ev.shiftKey) && h.group) { self.collapse(h.group); return; }
      self.focus(h.id);
    }
    function onWheel(ev) {
      var p = local(ev);
      if (O.within && !O.within(p[0], p[1])) return;
      ev.preventDefault();
      var dy = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY, dx = ev.deltaMode === 1 ? ev.deltaX * 33 : ev.deltaX;
      var scroll = O.wheel === 'scroll' ? !ev.ctrlKey : ev.ctrlKey && false;
      if (O.wheel === 'scroll' && !ev.ctrlKey && !ev.metaKey) { G.px -= dx; G.py -= dy; constrain(true); kick(); return; }   // ScrollCanvas
      if (ev.shiftKey && !dx) { G.px -= dy; constrain(true); kick(); return; }
      var f = Math.exp(-dy * 0.0012), z2 = clamp(G.zoom * f, O.minZoom, O.maxZoom), k = z2 / G.zoom;
      // zoom about the pointer (ZoomCanvas)
      G.px = (G.px + G.cx - p[0]) * k + p[0] - G.cx; G.py = (G.py + G.cy - p[1]) * k + p[1] - G.cy; G.zoom = z2;
      void scroll;
      constrain(true);
      kick();
    }
    var pinch = null;
    function onTouchStart(ev) { if (ev.touches.length === 2) { pinch = { d: dist(ev), z: G.zoom }; G.drag = null; } }
    function onTouchMove(ev) { if (ev.touches.length === 2 && pinch) { ev.preventDefault(); G.zoom = clamp(pinch.z * dist(ev) / pinch.d, O.minZoom, O.maxZoom); constrain(true); kick(); } }
    function dist(ev) { var a = ev.touches[0], b = ev.touches[1]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    function onContext(ev) { if (!on.context) return; var p = local(ev); if (O.within && !O.within(p[0], p[1])) return; ev.preventDefault(); var h = self.hitAt(p[0], p[1]); on.context(h ? h.id : null, ev.clientX, ev.clientY, ev); }
    // keys: arrows walk the selection to the nearest node that way; Enter focuses; Escape clears; +/-; 0 fits; r resets; z/Z undo/redo; p pins
    self.key = function (ev) {
      var k = ev.key, sel = G.selected[0] && G.byId[G.selected[0]];
      if (k === 'Escape') { if (G.selected.length) { self.select([]); return true; } return false; }
      if (k === '+' || k === '=') { G.zoom = clamp(G.zoom * 1.15, O.minZoom, O.maxZoom); constrain(true); kick(); return true; }
      if (k === '-' || k === '_') { G.zoom = clamp(G.zoom / 1.15, O.minZoom, O.maxZoom); constrain(true); kick(); return true; }
      if (k === '0') { self.fit(); return true; }
      if (k === 'r' || k === 'R') { self.reset(); return true; }
      if ((k === 'z' || k === 'Z') && (ev.metaKey || ev.ctrlKey)) { if (ev.shiftKey) self.redo(); else self.undo(); kick(); return true; }
      if (k === 'Enter' && sel) { self.focus(sel.id); return true; }
      if ((k === 'p' || k === 'P') && sel) { self.pin(sel.id); kick(); return true; }
      if (/^Arrow/.test(k)) {
        if (!sel) { var first = G.nodes.filter(function (n) { return !n.hidden; })[0]; if (first) self.select([first.id]); return true; }
        var dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0, best = null, bd = 1e9;
        G.nodes.forEach(function (n) {
          if (n === sel || n.hidden) return;
          var ex = n.sx - sel.sx, ey = n.sy - sel.sy, along = ex * dx + ey * dy; if (along <= 0) return;
          var side = Math.abs(ex * dy - ey * dx), d = along + side * 2.2; if (d < bd) { bd = d; best = n; }
        });
        if (best) self.select([best.id]);
        return true;
      }
      return false;
    };
    self.attach = function (element) {
      el = element; G.el = el;
      el.addEventListener('pointermove', onMove); el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp);
      el.addEventListener('pointercancel', function () { G.drag = null; setMoving(false); });
      el.addEventListener('pointerleave', function () { if (!G.drag) { G.pointer = null; self.setHover(null); if (on.tooltip) on.tooltip(null); kick(); } });
      el.addEventListener('dblclick', onDbl);
      el.addEventListener('wheel', onWheel, { passive: false });
      el.addEventListener('touchstart', onTouchStart, { passive: true });
      el.addEventListener('touchmove', onTouchMove, { passive: false });
      el.addEventListener('contextmenu', onContext);
      return self;
    };
    self.destroy = function () {
      if (!el) return;
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp);
      el.removeEventListener('dblclick', onDbl); el.removeEventListener('wheel', onWheel); el.removeEventListener('contextmenu', onContext);
      el = null;
    };

    // ---------------------------------------------------------------- frames
    var onFrame = cfg.onFrame || null;
    function kick() { if (onFrame && !G.raf) G.raf = requestAnimationFrame(function (t) { G.raf = 0; if (G.anim) { G.anim(t); if (G.anim) kick(); } onFrame(t); }); }
    self.kick = kick;
    self.setOnFrame = function (fn) { onFrame = fn; };
    self.step = function (now) { var a = false; if (G.anim) { G.anim(now); a = !!G.anim; if (!G.anim && !G.drag) constrain(true); } return a || !!G.morph || G.selected.length > 0; };
    // the overlays the engine owns: a brush rectangle, a lasso, snap guides, a hull round the selection, the grid
    self.drawOverlays = function (ctx, ink) {
      ink = ink || '236,232,228';
      if (O.grid && G.mode === '2d') {
        var step = G.R * G.zoom * 0.25, ox = ((G.cx + G.px) % step + step) % step, oy = ((G.cy + G.py) % step + step) % step;
        ctx.strokeStyle = 'rgba(' + ink + ',.05)'; ctx.lineWidth = 1; ctx.beginPath();
        for (var gx = ox; gx < G.W; gx += step) { ctx.moveTo(gx, 0); ctx.lineTo(gx, G.H); }
        for (var gy = oy; gy < G.H; gy += step) { ctx.moveTo(0, gy); ctx.lineTo(G.W, gy); }
        ctx.stroke();
      }
      if (O.hull && G.selected.length > 1) {
        var hull = self.hullOf(G.selected, 16);
        if (hull.length > 2) { ctx.beginPath(); hull.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = 'rgba(' + ink + ',.04)'; ctx.fill(); ctx.strokeStyle = 'rgba(' + ink + ',.35)'; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]); }
      }
      if (G.brush) { var b = G.brush; ctx.strokeStyle = 'rgba(' + ink + ',.6)'; ctx.setLineDash([3, 3]); ctx.strokeRect(Math.min(b[0], b[2]) + 0.5, Math.min(b[1], b[3]) + 0.5, Math.abs(b[2] - b[0]), Math.abs(b[3] - b[1])); ctx.setLineDash([]); }
      if (G.lasso && G.lasso.length > 1) { ctx.beginPath(); G.lasso.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.strokeStyle = 'rgba(' + ink + ',.6)'; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]); }
      if (G.snap && G.drag) { ctx.strokeStyle = 'rgba(' + ink + ',.3)'; ctx.setLineDash([2, 4]); ctx.beginPath(); if (G.snap.x != null) { ctx.moveTo(G.snap.x, 0); ctx.lineTo(G.snap.x, G.H); } if (G.snap.y != null) { ctx.moveTo(0, G.snap.y); ctx.lineTo(G.W, G.snap.y); } ctx.stroke(); ctx.setLineDash([]); }
      if (O.fisheye && G.pointer && !G.moving) { ctx.strokeStyle = 'rgba(' + ink + ',.18)'; ctx.beginPath(); ctx.arc(G.pointer.x, G.pointer.y, O.fisheyeR, 0, TAU); ctx.stroke(); }
      if (O.edgeLens && G.pointer) { ctx.strokeStyle = 'rgba(' + ink + ',.14)'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(G.pointer.x, G.pointer.y, O.edgeLensR, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    };
    self.set = function (k, v) { O[k] = v; kick(); };
    self.pulse = function (now) { return 0.5 + 0.5 * Math.sin((now || performance.now()) / 420); };   // a slow breath for what is selected
    self.legend = function () { return Object.keys(G.groups).map(function (k) { return { group: k, n: G.groups[k].length, collapsed: !!G.collapsed[k] }; }); };
    return self;
  }
  return { create: create, version: '0.3.0' };
});

/* asoc gantt — days as columns, one row per dated thing, the work that leads to it as bars, hatched where it runs
   past the date; swimlanes by any grouping; a load row under everything. SVG, no dependencies.

   ASOC.gantt.render(host, {
     days: [{ k: 'yyyy-mm-dd', cap, used }],            // the columns; index 0 is today
     rows: [{ id, label, date: 'dd Mon', dueIdx, kind: 'hard'|'plan'|'send', vio, fits, late, unplaced, slots, group,
              items: [{ id, kind, title, runs: [{ a, b, slots }] }] }],
     groups: [{ key, label, collapsed }],               // optional swimlanes in order; rows carry group keys
     height,                                            // fill this height: row height adapts, then scrolls
     rem, ink, violet, cyan, field, mono, sans,
     fill: { task, gate, brief, review },               // bar colours by item kind
     maxDays, compact, loadLabel: 'load',
     onHover(rowId|null), onClick(id, ev), onBar(itemId, ev), onGroup(key),
     labels: { fits(row), late(row) }                   // verdict text per row (optional)
   }) → { svg, N, rowH } */
(function (root, factory) {
  var api = factory();
  root.ASOC = root.ASOC || {}; root.ASOC.gantt = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function f(n) { return Math.round(n * 100) / 100; }
  function sv(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { if (k != null) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return e;
  }
  function fromKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mark(kind, col) {
    if (kind === 'hard') return sv('path', { d: 'M0-5.2L5.2 0 0 5.2-5.2 0z', fill: col });
    if (kind === 'send') return sv('rect', { x: -3.6, y: -3.6, width: 7.2, height: 7.2, fill: 'none', stroke: col });
    return sv('circle', { r: 4.2, fill: 'none', stroke: col, 'stroke-width': 1.3 });
  }
  function plural(n, w) { return n + ' ' + (n === 1 ? w : w + 's'); }

  function render(host, o) {
    while (host.firstChild) host.removeChild(host.firstChild);
    var rem = o.rem || 16, INK = o.ink || 'rgba(236,232,228', VIO = o.violet || 'rgb(165,147,255)', days = o.days || [], rows = o.rows || [];
    var ink = function (a) { return INK + ',' + a + ')'; };
    var FILL = Object.assign({ task: ink(0.78), gate: VIO, brief: 'rgba(53,224,255,.55)', review: 'rgba(53,224,255,.85)', send: 'none' }, o.fill || {});
    var W = host.clientWidth || 600;
    if (!rows.length) { var p = document.createElement('p'); p.className = 'rw-empty'; p.textContent = o.emptyText || 'Nothing dated ahead.'; host.appendChild(p); return null; }
    var groups = o.groups || [], byGroup = {};
    groups.forEach(function (g) { byGroup[g.key] = g; });
    // lines: group headers interleaved with their rows (collapsed groups keep one summary line)
    var lines = [];
    if (groups.length) {
      groups.forEach(function (g) {
        var rs = rows.filter(function (r) { return r.group === g.key; }); if (!rs.length) return;
        lines.push({ head: g, n: rs.length, rows: rs });
        if (!g.collapsed) rs.forEach(function (r) { lines.push({ row: r }); });
      });
    } else rows.forEach(function (r) { lines.push({ row: r }); });
    var LW = Math.min(rem * 15, W * 0.34), RW = rem * 5.2, avail = W - LW - RW;
    var far = 0; rows.forEach(function (r) { far = Math.max(far, r.dueIdx, r.end == null ? 0 : r.end); });
    var N = Math.max(14, Math.min(days.length, far + 4, o.maxDays || 999)), dw = avail / N;
    if (dw < 7) { N = Math.max(14, Math.floor(avail / 7)); dw = avail / N; }
    var top = rem * 2.1, bottom = rem * 2.4;
    var rhMin = o.compact ? rem * 1.2 : rem * 1.5, rhMax = rem * 2.6;
    var rh = o.height ? Math.max(rhMin, Math.min(rhMax, (o.height - top - bottom - rem * 1.2) / Math.max(1, lines.length))) : (o.compact ? rem * 1.3 : rem * 1.55);
    var Hh = top + lines.length * rh + bottom + rem * 1.2;
    var root = sv('svg', { class: 'rw', width: W, height: f(Hh), viewBox: '0 0 ' + W + ' ' + f(Hh), role: 'img', 'aria-label': rows.length + ' rows over the next ' + N + ' days' });
    root.appendChild(sv('defs', null, [sv('pattern', { id: 'rwHatch', patternUnits: 'userSpaceOnUse', width: 5, height: 5, patternTransform: 'rotate(45)' }, [sv('rect', { width: 5, height: 5, fill: 'rgba(165,147,255,.12)' }), sv('line', { x1: 0, y1: 0, x2: 0, y2: 5, stroke: VIO, 'stroke-width': 1.2 })])]));
    function X(i) { return LW + i * dw; }
    root.appendChild(sv('rect', { x: f(X(0)), y: f(top - rem * 0.5), width: f(dw * 3), height: f(lines.length * rh + rem * 0.6), fill: ink(0.045) }));
    var ax = sv('g', { class: 'rw-ax' });
    for (var i = 0; i <= N; i++) {
      var d = fromKey(days[Math.min(i, days.length - 1)].k), x = X(i);
      if (i < N && d.getDate() === 1) ax.appendChild(sv('text', { x: f(x + 3), y: f(rem * 0.7), class: 'rw-mo' }, [MON[d.getMonth()]]));
      if (d.getDay() === 1 || i === 0) {
        ax.appendChild(sv('line', { x1: f(x), y1: f(rem * 0.95), x2: f(x), y2: f(top + lines.length * rh), class: i === 0 ? 'rw-now' : 'rw-wk' }));
        if (i < N && dw * 7 > rem * 2.2 && (i === 0 || i * dw > rem * 2.6)) ax.appendChild(sv('text', { x: f(x + 3), y: f(rem * 1.75), class: 'rw-dy' }, [i === 0 ? 'today' : String(d.getDate())]));
      } else if (dw >= 14 && i < N) ax.appendChild(sv('text', { x: f(x + dw / 2), y: f(rem * 1.75), class: 'rw-dy rw-dd', 'text-anchor': 'middle' }, [String(d.getDate())]));
    }
    root.appendChild(ax);
    var gr = sv('g');
    lines.forEach(function (ln, li) {
      var y = top + li * rh + rh / 2;
      if (ln.head) {
        var g = ln.head, hg = sv('g', { class: 'rw-g' + (g.collapsed ? ' closed' : ''), role: 'button', tabindex: 0, 'aria-label': g.label + ', ' + plural(ln.n, 'row') + (g.collapsed ? ', collapsed' : '') });
        hg.appendChild(sv('line', { x1: f(rem * 0.2), y1: f(y - rh / 2 + 1), x2: f(X(N) + RW), y2: f(y - rh / 2 + 1), class: 'rw-gl' }));
        hg.appendChild(sv('text', { x: f(rem * 0.2), y: f(y + rem * 0.22), class: 'rw-gt' }, [(g.collapsed ? '▸ ' : '▾ ') + g.label]));
        hg.appendChild(sv('text', { x: f(LW - rem * 0.7), y: f(y + rem * 0.22), class: 'rw-dt', 'text-anchor': 'end' }, [plural(ln.n, 'row')]));
        if (g.collapsed) {
          // the collapsed group's rows as one line of markers on their days
          ln.rows.forEach(function (r) { var m = sv('g', { transform: 'translate(' + f(X(Math.min(r.dueIdx, N) + 0.5)) + ' ' + f(y) + ')' }); m.appendChild(mark(r.kind, r.vio ? VIO : ink(0.7))); hg.appendChild(m); });
          var late = ln.rows.filter(function (r) { return !r.fits; }).length;
          hg.appendChild(sv('text', { x: f(X(N) + RW - rem * 0.2), y: f(y + rem * 0.22), class: 'rw-v' + (late ? ' late' : ''), 'text-anchor': 'end' }, [late ? late + ' over' : 'all fit']));
        }
        hg.addEventListener('click', function () { if (o.onGroup) o.onGroup(g.key); });
        hg.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && o.onGroup) o.onGroup(g.key); });
        gr.appendChild(hg);
        return;
      }
      var r = ln.row, vio = !!r.vio;
      var row = sv('g', { class: 'rw-r' + (r.fits ? '' : ' late'), 'data-k': r.dayKey || '', 'data-id': r.id, tabindex: 0, role: 'button', 'aria-label': r.label + ', ' + r.date + (r.fits ? ', runway fits' : ', runs ' + plural(r.late || 0, 'day') + ' past its date') });
      var xd = X(Math.min(r.dueIdx, N) + 0.5);
      row.appendChild(sv('line', { x1: f(X(0)), y1: f(y), x2: f(xd), y2: f(y), class: 'rw-ln' }));
      var title = r.label, maxCh = Math.max(8, Math.floor((LW - rem * 4.2) / (rem * 0.46)));
      if (title.length > maxCh) title = title.slice(0, maxCh - 1) + '…';
      row.appendChild(sv('text', { x: f(rem * 0.2), y: f(y + rem * 0.22), class: 'rw-dt' }, [r.date]));
      row.appendChild(sv('text', { x: f(LW - rem * 0.7), y: f(y + rem * 0.22), class: 'rw-t' + (vio ? ' vio' : ''), 'text-anchor': 'end' }, [title]));
      (r.items || []).forEach(function (it) {
        (it.runs || []).forEach(function (run) {
          var x0 = X(Math.min(run.a, N)), x1 = X(Math.min(run.b + 1, N)), h = Math.min(rh * 0.42, rem * 0.7), over = run.b > r.dueIdx;
          var bar = sv('rect', { x: f(x0 + 1), y: f(y - h / 2), width: f(Math.max(2, x1 - x0 - 2)), height: f(h), rx: 1.5, fill: it.kind === 'send' ? 'none' : (FILL[it.kind] || FILL.task), stroke: it.kind === 'send' ? ink(0.8) : 'none', class: 'rw-b k-' + it.kind });
          bar.appendChild(sv('title', null, [(it.prefix || '') + it.title + ' — ' + run.slots + (run.slots === 1 ? ' slot' : ' slots') + (run.a === run.b ? '' : ', ' + (run.b - run.a + 1) + ' days') + (over ? ', past the date' : '')]));
          bar.addEventListener('click', function (ev) { ev.stopPropagation(); if (o.onBar) o.onBar(it.id, ev); });
          row.appendChild(bar);
          if (over) { var hx0 = Math.max(x0, X(Math.min(r.dueIdx + 1, N))); row.appendChild(sv('rect', { x: f(hx0), y: f(y - h / 2 - 2), width: f(Math.max(2, x1 - hx0)), height: f(h + 4), fill: 'url(#rwHatch)', class: 'rw-ov' })); }
        });
      });
      if (r.unplaced) row.appendChild(sv('text', { x: f(X(N) + 4), y: f(y + rem * 0.22), class: 'rw-dy' }, ['→ ' + r.unplaced + ' more']));
      var m = sv('g', { transform: 'translate(' + f(xd) + ' ' + f(y) + ')' });
      m.appendChild(sv('rect', { x: -6, y: -6, width: 12, height: 12, fill: o.field || '#000' })); m.appendChild(mark(r.kind, vio ? VIO : ink(0.92))); row.appendChild(m);
      var v = r.verdict != null ? r.verdict : (r.fits ? (r.slots ? r.slots + (r.slots === 1 ? ' slot' : ' slots') : '') : 'over ' + (r.unplaced ? 'the horizon' : plural(r.late || 0, 'day')));
      if (v) row.appendChild(sv('text', { x: f(X(N) + RW - rem * 0.2), y: f(y + rem * 0.22), class: 'rw-v' + (r.fits ? '' : ' late'), 'text-anchor': 'end' }, [v]));
      row.addEventListener('pointerenter', function () { if (o.onHover) o.onHover(r.id, r); });
      row.addEventListener('pointerleave', function () { if (o.onHover) o.onHover(null); });
      row.addEventListener('click', function (ev) { if (ev.target.classList && ev.target.classList.contains('rw-b')) return; if (o.onClick) o.onClick(r.id, ev); });
      row.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && o.onClick) o.onClick(r.id, ev); });
      gr.appendChild(row);
    });
    root.appendChild(gr);
    // the load: how full each day is
    var ly = top + lines.length * rh + rem * 0.9, lh = rem * 1.1, gl = sv('g', { class: 'rw-load' });
    gl.appendChild(sv('text', { x: f(LW - rem * 0.7), y: f(ly + lh), class: 'rw-dt', 'text-anchor': 'end' }, [o.loadLabel || 'load']));
    for (var j = 0; j < N; j++) {
      var dd = days[j]; if (!dd) break;
      var frac = dd.cap ? Math.min(1.4, dd.used / dd.cap) : (dd.used ? 1.4 : 0);
      var bar2 = sv('rect', { x: f(X(j) + 1), y: f(ly + lh - lh * Math.min(1, frac)), width: f(Math.max(1, dw - 2)), height: f(Math.max(0, lh * Math.min(1, frac))), fill: frac > 1 ? VIO : ink((0.28 + 0.5 * frac).toFixed(2)) });
      bar2.appendChild(sv('title', null, [dd.k + ': ' + dd.used + ' planned on ' + dd.cap + ' slots']));
      gl.appendChild(bar2);
      if (!dd.cap) gl.appendChild(sv('line', { x1: f(X(j) + 1), y1: f(ly + lh), x2: f(X(j) + dw - 1), y2: f(ly + lh), stroke: ink(0.25) }));
    }
    root.appendChild(gl);
    host.appendChild(root);
    return { svg: root, N: N, rowH: rh, lines: lines.length };
  }
  return { render: render, version: '0.1.0' };
});

// Sample scan, derived from a real workspace with every name replaced (scan/sample.js). Shapes and numbers are real.
window.TRACKER_GRAPH = {"scanned_at":"2026-10-06T17:45:18Z","since":"2026-05-01","clusters":[["g1","Group A"],["g2","Group B"],["g3","Group C"],["g4","Group D"],["g5","Group E"],["g6","Group F"],["g7","Group G"],["g8","Group H"]],"projects":[{"id":"p1","name":"Alder","repo":"alder","cluster":"g1","state":"active","vis":"public","src":"scan","branch":"main","branches":23,"files":1427,"commits":339,"last":"2026-10-06","source_files":818,"hours":{"you":[1,1,52,0,2,0,0,0,0,2,1,0,1,0,2,1,1,0,2,0,1,2,2,2],"ag":[14,22,19,16,35,10,5,6,2,1,3,8,12,10,12,10,14,18,4,12,3,13,4,13]},"wdays":{"you":[2,0,8,49,5,4,5],"ag":[37,35,32,24,75,29,34]},"weeks":{"2026-06-29":{"claude":32,"person":1},"2026-07-06":{"claude":9,"person":4},"2026-07-13":{"claude":21,"person":1},"2026-07-20":{"claude":17,"person":1},"2026-07-27":{"claude":54,"person":2},"2026-08-03":{"claude":31,"person":2},"2026-08-10":{"claude":14},"2026-08-17":{"claude":18},"2026-08-24":{"claude":32,"codex":3},"2026-08-31":{"claude":17,"person":2},"2026-09-07":{"person":2},"2026-09-14":{"person":3,"claude":16},"2026-09-21":{"person":55},"2026-10-05":{"claude":2}},"prs":22,"prs_open":8,"prs_merged":9,"langs":{"Kotlin":0.987},"tech":["Jetpack Compose","ML Kit","OkHttp","Room","SQLDelight","llama.cpp","sshj and smbj","stable-diffusion.cpp"],"shared":["mod-1","mod-4","mod-8","mod-11","mod-13"],"agents":{"claude-other":82,"you":73,"claude-fable":70,"claude-sonnet":58,"claude-opus":53,"codex":3}},{"id":"p2","name":"Birch","repo":"birch","cluster":"g1","state":"stalled","vis":"private","src":"notes","commits":22,"last":"2026-09-16","source_files":0,"langs":{"Kotlin":1},"tech":["Jetpack Compose","OkHttp","Room","llama.cpp"],"shared":["mod-4","mod-6","mod-8"],"agents":{},"branch":"main"},{"id":"p3","name":"Cedar","repo":"cedar","cluster":"g1","state":"active","vis":"public","src":"scan","branch":"main","branches":6,"files":1119,"commits":75,"last":"2026-10-06","source_files":706,"hours":{"you":[0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,3,0,1],"ag":[1,2,6,0,0,0,0,0,1,0,0,1,2,5,3,0,0,6,6,1,4,11,17,2]},"wdays":{"you":[3,0,2,0,0,2,0],"ag":[0,9,56,1,0,1,1]},"weeks":{"2026-07-06":{"claude":10},"2026-07-13":{"person":1},"2026-08-24":{"claude":1},"2026-08-31":{"person":3},"2026-09-07":{"person":2,"claude":1},"2026-09-14":{"person":1,"claude":8},"2026-09-28":{"claude":36,"named":11},"2026-10-05":{"claude":1}},"prs":5,"prs_open":3,"prs_merged":0,"langs":{"Kotlin":0.7,"Swift":0.112,"Python":0.072,"Shell":0.068},"tech":["JNA","Jetpack Compose","Ktor","OkHttp","Room","WorkManager"],"shared":[],"agents":{"claude-sonnet":35,"claude-opus":19,"you":7,"named":11,"claude-fable":2,"claude-other":1}},{"id":"p4","name":"Damson","repo":"damson","cluster":"g1","state":"active","vis":"public","src":"scan","branch":"main","branches":8,"files":91,"commits":176,"last":"2026-10-06","source_files":45,"hours":{"you":[0,2,8,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[58,6,16,7,0,6,0,0,0,0,0,0,0,0,1,0,0,0,0,0,27,15,1,26]},"wdays":{"you":[2,0,4,4,0,2,1],"ag":[64,96,0,1,0,2,0]},"weeks":{"2026-07-27":{"person":1},"2026-08-03":{"claude":7,"codex":150},"2026-08-24":{"claude":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-14":{"claude":3},"2026-09-21":{"person":8},"2026-10-05":{"claude":1}},"prs":6,"prs_open":5,"prs_merged":1,"langs":{"Kotlin":0.956,"Shell":0.044},"tech":[],"shared":[],"agents":{"codex":150,"you":13,"claude-other":6,"claude-fable":5,"claude-sonnet":1,"claude-opus":1}},{"id":"p5","name":"Elder","repo":"elder","cluster":"g1","state":"active","vis":"public","src":"scan","branch":"main","branches":11,"files":91,"commits":127,"last":"2026-10-06","source_files":70,"hours":{"you":[0,2,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,2,0,1],"ag":[26,12,1,0,0,19,0,0,4,0,0,0,3,0,1,0,0,0,0,0,0,0,11,42]},"wdays":{"you":[3,1,1,0,0,2,1],"ag":[26,49,1,1,0,1,41]},"weeks":{"2026-07-27":{"codex":58,"person":1},"2026-08-03":{"person":2,"claude":9,"codex":45},"2026-08-24":{"claude":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-14":{"person":1,"claude":4},"2026-10-05":{"claude":1}},"prs":10,"prs_open":3,"prs_merged":3,"langs":{"Kotlin":1},"tech":["Jetpack Compose","OkHttp","Room","WorkManager"],"shared":["mod-4","mod-6"],"agents":{"codex":103,"you":8,"claude-other":8,"claude-fable":5,"claude-opus":2,"claude-sonnet":1}},{"id":"p6","name":"Fig","repo":"fig","cluster":"g1","state":"seeded","vis":"public","src":"scan","branch":"main","branches":3,"files":3,"commits":6,"last":"2026-10-06","source_files":0,"hours":{"you":[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,2,0,1],"ag":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]},"wdays":{"you":[2,0,0,0,0,3,0],"ag":[0,1,0,0,0,0,0]},"weeks":{"2026-07-13":{"person":1},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-10-05":{"claude":1}},"prs":2,"prs_open":1,"prs_merged":1,"langs":{},"tech":[],"shared":["mod-6"],"agents":{"you":5,"claude-sonnet":1}},{"id":"p7","name":"Ginkgo","repo":"ginkgo","cluster":"g1","state":"parked","vis":"private","src":"notes","commits":4,"last":"2026-09-12","source_files":0,"langs":{"Kotlin":1},"tech":[],"shared":[],"agents":{},"branch":"main"},{"id":"p8","name":"Hazel","repo":"hazel","cluster":"g2","state":"active","vis":"public","src":"scan","branch":"main","branches":15,"files":680,"commits":607,"last":"2026-10-06","source_files":376,"hours":{"you":[0,1,7,1,0,0,0,0,0,0,0,0,0,0,0,0,0,7,1,3,0,2,2,1],"ag":[45,18,145,14,15,23,7,10,50,8,10,7,9,2,15,4,2,3,9,6,17,41,68,52]},"wdays":{"you":[3,1,6,2,4,2,7],"ag":[131,212,51,22,51,24,89]},"weeks":{"2026-07-27":{"codex":115,"bot":2,"person":7},"2026-08-03":{"claude":29,"person":3,"codex":251},"2026-08-10":{"claude":10},"2026-08-17":{"claude":36},"2026-08-24":{"claude":3,"person":2},"2026-08-31":{"claude":12,"person":2},"2026-09-07":{"person":2,"claude":4},"2026-09-14":{"claude":14},"2026-09-21":{"claude":99,"person":9},"2026-09-28":{"claude":5},"2026-10-05":{"claude":2}},"prs":18,"prs_open":7,"prs_merged":4,"langs":{"Kotlin":1},"tech":["Coil","Jetpack Compose","ML Kit","Media3","OkHttp","Robolectric","WorkManager","sshj and smbj","zip4j"],"shared":["mod-3","mod-4","mod-8","mod-13"],"agents":{"codex":366,"claude-sonnet":96,"claude-other":39,"claude-fable":49,"claude-opus":30,"you":25}},{"id":"p9","name":"Ilex","repo":"ilex","cluster":"g2","state":"active","vis":"public","src":"scan","branch":"main","branches":43,"files":512,"commits":430,"last":"2026-10-06","source_files":442,"hours":{"you":[0,1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,1,1,1,4,0,1],"ag":[24,18,18,81,21,45,10,2,2,6,6,5,5,6,11,30,16,8,2,6,16,27,27,26]},"wdays":{"you":[3,2,1,1,1,2,2],"ag":[141,131,61,49,15,17,4]},"weeks":{"2026-07-27":{"codex":50,"person":2},"2026-08-03":{"claude":21,"person":3,"codex":186},"2026-08-10":{"claude":30},"2026-08-17":{"claude":30,"named":7},"2026-08-24":{"claude":6},"2026-08-31":{"claude":8,"person":2},"2026-09-07":{"person":3,"claude":3},"2026-09-14":{"claude":25,"person":1},"2026-09-21":{"claude":48,"person":1},"2026-09-28":{"claude":3},"2026-10-05":{"claude":1}},"prs":15,"prs_open":3,"prs_merged":6,"langs":{"Kotlin":0.991},"tech":["Coil","Jetpack Compose","ML Kit","MapLibre","MediaPipe","OkHttp","Robolectric","Roborazzi","Room"],"shared":["mod-3","mod-4","mod-8","mod-13"],"agents":{"codex":236,"claude-sonnet":76,"claude-other":47,"claude-opus":26,"claude-fable":26,"you":12,"named":7}},{"id":"p10","name":"Juniper","repo":"juniper","cluster":"g2","state":"shipping","vis":"private","src":"notes","commits":46,"last":"2026-09-30","source_files":0,"langs":{"Kotlin":0.55,"JavaScript":0.3,"HTML and CSS":0.15},"tech":["ML Kit","MediaPipe","Play Billing","WebView bridge"],"shared":["mod-1","mod-4","mod-5"],"agents":{},"branch":"main"},{"id":"p11","name":"Katsura","repo":"katsura","cluster":"g2","state":"shipping","vis":"public","src":"scan","branch":"main","branches":6,"files":451,"commits":139,"last":"2026-10-06","source_files":254,"hours":{"you":[1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,3,2,1],"ag":[7,3,6,0,3,7,8,2,0,3,10,4,17,10,7,6,1,7,9,1,0,3,2,12]},"wdays":{"you":[4,0,0,0,3,4,0],"ag":[7,37,43,5,4,27,5]},"weeks":{"2026-07-06":{"claude":36,"named":29},"2026-07-20":{"named":2,"claude":4,"person":6},"2026-07-27":{"named":8},"2026-08-03":{"named":5},"2026-08-10":{"claude":2},"2026-08-17":{"claude":4},"2026-08-24":{"claude":1},"2026-08-31":{"claude":31,"person":3},"2026-09-07":{"person":2},"2026-09-14":{"claude":4},"2026-10-05":{"claude":2}},"prs":14,"prs_open":2,"prs_merged":9,"langs":{"Kotlin":0.827,"JavaScript":0.142},"tech":["Coil","Jetpack Compose","ONNX Runtime","Playwright","Readability","Robolectric","Room","WorkManager"],"shared":["mod-1"],"agents":{"named":44,"claude-opus":66,"you":11,"claude-sonnet":11,"claude-other":6,"claude-fable":1}},{"id":"p12","name":"Larch","repo":"larch","cluster":"g2","state":"stalled","vis":"public","src":"scan","branch":"main","branches":5,"files":65,"commits":19,"last":"2026-10-06","source_files":38,"hours":{"you":[0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[4,1,0,1,0,0,0,0,0,0,0,0,0,1,0,1,3,1,0,0,0,0,0,2]},"wdays":{"you":[2,0,0,0,0,2,1],"ag":[3,7,1,1,0,0,2]},"weeks":{"2026-06-22":{"claude":2},"2026-06-29":{"claude":9,"person":1},"2026-08-24":{"claude":1},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-14":{"claude":1},"2026-10-05":{"claude":1}},"prs":6,"prs_open":3,"prs_merged":2,"langs":{"Kotlin":0.974},"tech":["Jetpack Compose"],"shared":["mod-4"],"agents":{"claude-opus":8,"you":5,"claude-other":5,"claude-sonnet":1}},{"id":"p13","name":"Maple","repo":"maple","cluster":"g2","state":"parked","vis":"public","src":"scan","branch":"main","branches":5,"files":13,"commits":16,"last":"2026-10-06","source_files":8,"hours":{"you":[0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[3,3,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,3,0,0,1,0]},"wdays":{"you":[2,0,0,0,0,2,1],"ag":[6,1,0,1,0,0,3]},"weeks":{"2026-06-15":{"claude":4},"2026-06-29":{"person":1,"claude":1},"2026-07-20":{"claude":5},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-10-05":{"claude":1}},"prs":5,"prs_open":2,"prs_merged":2,"langs":{"Shell":1},"tech":[],"shared":[],"agents":{"claude-other":6,"you":5,"claude-opus":4,"claude-sonnet":1}},{"id":"p14","name":"Nutmeg","repo":"nutmeg","cluster":"g3","state":"active","vis":"public","src":"scan","branch":"main","branches":12,"files":52722,"commits":274,"last":"2026-10-06","source_files":28900,"hours":{"you":[42,1,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,10,0,2],"ag":[13,4,27,9,0,14,24,19,10,8,0,1,0,0,5,7,20,9,2,11,1,17,16,0]},"wdays":{"you":[44,2,0,0,0,2,9],"ag":[47,81,37,29,13,10,0]},"weeks":{"2026-08-17":{"person":51},"2026-08-24":{"codex":1,"person":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-21":{"codex":157},"2026-09-28":{"codex":58},"2026-10-05":{"claude":1}},"prs":8,"prs_open":6,"prs_merged":1,"langs":{"C and C++":0.994},"tech":["OrcaSlicer"],"shared":[],"agents":{"codex":216,"you":57,"claude-sonnet":1}},{"id":"p15","name":"Olive","repo":"olive","cluster":"g3","state":"active","vis":"public","src":"scan","branch":"main","branches":3,"files":727,"commits":69,"last":"2026-10-06","source_files":581,"hours":{"you":[0,1,0,1,0,0,0,0,0,0,2,0,0,0,0,0,0,0,0,0,0,0,0,0],"ag":[4,8,5,3,1,1,0,0,0,0,7,2,2,3,1,2,2,2,3,4,4,3,6,2]},"wdays":{"you":[0,0,1,0,2,1,0],"ag":[0,1,1,35,21,7,0]},"weeks":{"2026-09-21":{"person":4,"claude":64},"2026-10-05":{"claude":1}},"prs":4,"prs_open":1,"prs_merged":3,"langs":{"Kotlin":0.976},"tech":["Compose Multiplatform","Skiko","fontTools"],"shared":["mod-9"],"agents":{"claude-sonnet":55,"claude-opus":9,"you":4,"claude-fable":1}},{"id":"p16","name":"Pine","repo":"pine","cluster":"g3","state":"active","vis":"public","src":"scan","branch":"main","branches":7,"files":113,"commits":48,"last":"2026-10-06","source_files":86,"hours":{"you":[0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0],"ag":[4,4,3,3,3,2,2,0,1,0,1,2,0,5,0,2,2,6,2,0,0,0,1,1]},"wdays":{"you":[2,0,0,0,0,1,1],"ag":[5,10,20,5,0,1,3]},"weeks":{"2026-06-22":{"claude":24},"2026-06-29":{"claude":4,"person":1},"2026-07-06":{"claude":12},"2026-07-27":{"claude":2},"2026-08-24":{"claude":1},"2026-08-31":{"person":2},"2026-09-07":{"person":1},"2026-10-05":{"claude":1}},"prs":8,"prs_open":5,"prs_merged":2,"langs":{"Kotlin":1},"tech":[],"shared":["mod-4"],"agents":{"claude-opus":20,"claude-sonnet":20,"you":4,"claude-other":4}},{"id":"p17","name":"Quince","repo":"quince","cluster":"g3","state":"seeded","vis":"private","src":"notes","commits":6,"last":"2026-09-12","source_files":0,"langs":{"TypeScript":1},"tech":["Figma Plugin API"],"shared":["mod-8","mod-14"],"agents":{},"branch":"main"},{"id":"p18","name":"Rowan","repo":"rowan","cluster":"g4","state":"parked","vis":"private","src":"notes","commits":6,"last":"2026-09-16","source_files":0,"langs":{"Kotlin":1},"tech":[],"shared":["mod-7","mod-12"],"agents":{},"branch":"main"},{"id":"p19","name":"Sorbus","repo":"sorbus","cluster":"g4","state":"active","vis":"public","src":"scan","branch":"main","branches":6,"files":62,"commits":21,"last":"2026-10-06","source_files":25,"hours":{"you":[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,3,0,1],"ag":[1,1,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,2,0,1,3,4,1]},"wdays":{"you":[2,1,1,0,0,2,0],"ag":[3,2,6,1,0,0,3]},"weeks":{"2026-05-18":{"claude":2},"2026-05-25":{"claude":2},"2026-06-01":{"claude":5,"person":1},"2026-07-06":{"claude":1},"2026-08-24":{"claude":1},"2026-08-31":{"claude":1,"person":3,"codex":1},"2026-09-07":{"person":2},"2026-09-14":{"claude":1},"2026-10-05":{"claude":1}},"prs":4,"prs_open":2,"prs_merged":2,"langs":{"Kotlin":1},"tech":["Jetpack Compose","Room"],"shared":["mod-2","mod-7","mod-12"],"agents":{"claude-other":10,"you":6,"claude-opus":3,"claude-sonnet":1,"codex":1}},{"id":"p20","name":"Tamarind","repo":"tamarind","cluster":"g4","state":"parked","vis":"public","src":"scan","branch":"main","branches":6,"files":65,"commits":11,"last":"2026-10-06","source_files":34,"hours":{"you":[0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,4,1,0]},"wdays":{"you":[2,0,0,0,0,2,1],"ag":[2,1,0,1,0,0,2]},"weeks":{"2026-05-18":{"claude":2},"2026-06-29":{"person":1,"claude":1},"2026-07-06":{"claude":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-10-05":{"claude":1}},"prs":5,"prs_open":3,"prs_merged":2,"langs":{"Python":0.882,"HTML and CSS":0.118},"tech":["Lab Streaming Layer","bleak"],"shared":[],"agents":{"you":5,"claude-opus":3,"claude-other":2,"claude-sonnet":1}},{"id":"p21","name":"Umbrella","repo":"umbrella","cluster":"g4","state":"active","vis":"public","src":"scan","branch":"main","branches":20,"files":236,"commits":171,"last":"2026-10-06","source_files":199,"hours":{"you":[0,1,8,17,10,0,0,0,1,2,2,0,0,0,1,1,0,0,0,2,3,2,1,6],"ag":[4,3,3,3,3,13,0,0,4,28,8,5,4,3,0,8,0,4,0,1,0,10,1,0]},"wdays":{"you":[2,3,2,37,4,8,1],"ag":[3,13,31,32,17,7,2]},"weeks":{"2026-06-29":{"person":1,"claude":24},"2026-07-06":{"claude":9},"2026-08-03":{"claude":1},"2026-08-10":{"claude":10,"codex":33},"2026-08-24":{"claude":1},"2026-08-31":{"person":5,"codex":1,"claude":12},"2026-09-07":{"person":14,"claude":10},"2026-09-14":{"claude":3,"person":37,"bot":9},"2026-10-05":{"claude":1}},"prs":13,"prs_open":3,"prs_merged":1,"langs":{"Kotlin":1},"tech":["CameraX","Hilt","Jetpack Compose","MediaPipe","Robolectric","Room","Tink"],"shared":["mod-2","mod-4","mod-7","mod-8"],"agents":{"you":57,"codex":34,"claude-opus":51,"claude-sonnet":11,"claude-fable":8,"claude-other":1}},{"id":"p22","name":"Vine","repo":"vine","cluster":"g4","state":"active","vis":"public","src":"scan","branch":"main","branches":17,"files":424,"commits":214,"last":"2026-10-06","source_files":192,"hours":{"you":[0,1,9,30,9,4,0,0,0,1,0,1,0,0,0,0,0,0,0,1,1,2,0,1],"ag":[9,3,0,5,8,11,0,1,1,16,15,5,0,0,1,15,3,4,24,10,3,0,1,9]},"wdays":{"you":[3,1,4,46,4,2,0],"ag":[24,5,24,3,75,7,6]},"weeks":{"2026-08-10":{"claude":9,"person":1},"2026-08-17":{"claude":9},"2026-08-24":{"claude":6,"bot":2,"codex":22,"person":1},"2026-08-31":{"claude":35,"person":5,"codex":1},"2026-09-07":{"person":3,"claude":16},"2026-09-14":{"person":50,"bot":7,"claude":45},"2026-09-21":{"bot":1},"2026-10-05":{"claude":1}},"prs":20,"prs_open":6,"prs_merged":9,"langs":{"TypeScript":0.443,"JavaScript":0.297,"HTML and CSS":0.089,"Kotlin":0.073,"Shell":0.068},"tech":["Cloudflare Workers","Drizzle","Jetpack Compose","Next.js","Playwright","React","Tailwind","Three.js","Vite"],"shared":["mod-10"],"agents":{"you":60,"claude-other":53,"claude-sonnet":35,"claude-fable":32,"codex":23,"claude-opus":1}},{"id":"p23","name":"Walnut","repo":"walnut","cluster":"g5","state":"shipping","vis":"private","src":"notes","commits":34,"last":"2026-09-28","source_files":0,"langs":{"Kotlin":0.5,"JavaScript":0.4,"Rust":0.1},"tech":["Canvas and WebGL","Play Billing","Tauri"],"shared":["mod-4"],"agents":{},"branch":"main"},{"id":"p24","name":"Yew","repo":"yew","cluster":"g5","state":"active","vis":"private","src":"notes","commits":30,"last":"2026-09-29","source_files":0,"langs":{"JavaScript":0.7,"GLSL":0.2,"HTML and CSS":0.1},"tech":["Canvas and WebGL"],"shared":[],"agents":{},"branch":"main"},{"id":"p25","name":"Zelkova","repo":"zelkova","cluster":"g5","state":"active","vis":"private","src":"notes","commits":14,"last":"2026-09-16","source_files":0,"langs":{},"tech":[],"shared":[],"agents":{},"branch":"main"},{"id":"p26","name":"Aspen","repo":"aspen","cluster":"g5","state":"active","vis":"private","src":"notes","commits":10,"last":"2026-09-12","source_files":0,"langs":{"Monkey C":0.4,"JavaScript":0.35,"Python":0.15,"HTML and CSS":0.1},"tech":["Canvas and WebGL","Connect IQ","Wear OS WFF"],"shared":[],"agents":{},"branch":"main"},{"id":"p27","name":"Beech","repo":"beech","cluster":"g5","state":"seeded","vis":"public","src":"scan","branch":"main","branches":6,"files":25,"commits":30,"last":"2026-10-06","source_files":17,"hours":{"you":[0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[4,0,2,0,2,0,2,0,2,0,0,1,1,0,0,0,0,1,1,0,6,1,0,2]},"wdays":{"you":[2,0,0,0,0,2,1],"ag":[2,6,6,2,0,7,2]},"weeks":{"2026-06-22":{"claude":16},"2026-06-29":{"person":1,"claude":5},"2026-08-24":{"claude":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-28":{"claude":1},"2026-10-05":{"claude":1}},"prs":6,"prs_open":3,"prs_merged":2,"langs":{"JavaScript":0.882,"HTML and CSS":0.059,"Python":0.059},"tech":["Capacitor"],"shared":[],"agents":{"claude-sonnet":18,"you":5,"claude-opus":6,"claude-other":1}},{"id":"p28","name":"Cypress","repo":"cypress","cluster":"g5","state":"active","vis":"private","src":"notes","commits":40,"last":"2026-10-01","source_files":0,"langs":{"JavaScript":0.8,"HTML and CSS":0.2},"tech":["AntV G6","Canvas and WebGL"],"shared":[],"agents":{},"branch":"main"},{"id":"p29","name":"Alder 2","repo":"alder-2","cluster":"g5","state":"parked","vis":"public","src":"scan","branch":"main","branches":3,"files":30,"commits":32,"last":"2026-10-06","source_files":10,"hours":{"you":[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"ag":[2,0,1,1,1,2,0,0,0,0,0,0,0,0,0,1,5,5,3,3,0,0,3,4]},"wdays":{"you":[0,0,0,0,0,0,1],"ag":[17,6,4,0,0,0,4]},"weeks":{"2026-06-01":{"claude":2,"person":1},"2026-06-15":{"claude":3},"2026-06-22":{"claude":25},"2026-10-05":{"claude":1}},"prs":2,"prs_open":2,"prs_merged":0,"langs":{"Shell":0.5,"Java":0.4,"Python":0.1},"tech":[],"shared":[],"agents":{"claude-other":30,"claude-sonnet":1,"you":1}},{"id":"p30","name":"Birch 2","repo":"birch-2","cluster":"g6","state":"active","vis":"private","src":"notes","commits":3,"last":"2026-05-23","source_files":0,"langs":{"JavaScript":0.6,"Python":0.4},"tech":["D3"],"shared":[],"agents":{},"branch":"main"},{"id":"p31","name":"Cedar 2","repo":"cedar-2","cluster":"g7","state":"active","vis":"public","src":"scan","branch":"main","branches":17,"files":3120,"commits":98,"last":"2026-10-06","source_files":114,"hours":{"you":[0,1,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,2,1,1],"ag":[4,3,6,11,10,4,3,1,2,2,0,0,3,3,6,7,0,3,4,3,1,7,3,4]},"wdays":{"you":[2,0,1,1,2,2,0],"ag":[11,7,16,9,13,19,15]},"weeks":{"2026-06-29":{"claude":27,"codex":4},"2026-07-06":{"claude":3},"2026-07-13":{"claude":2},"2026-07-20":{"claude":14,"codex":2},"2026-07-27":{"claude":9,"person":1,"codex":1},"2026-08-03":{"claude":7,"person":1},"2026-08-10":{"claude":3,"person":1},"2026-08-17":{"claude":8,"codex":1},"2026-08-24":{"claude":2,"codex":3},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-14":{"person":1,"claude":2},"2026-10-05":{"claude":2}},"prs":22,"prs_open":9,"prs_merged":7,"langs":{"TypeScript":0.623,"Kotlin":0.228,"HTML and CSS":0.096},"tech":["Jetpack Compose","Lit","Storybook","Style Dictionary","Vite","iwanthue"],"shared":["mod-9"],"agents":{"claude-opus":47,"claude-fable":14,"claude-other":13,"codex":11,"you":8,"claude-sonnet":5}},{"id":"p32","name":"Damson 2","repo":"damson-2","cluster":"g7","state":"active","vis":"public","src":"scan","branch":"main","branches":4,"files":356,"commits":19,"last":"2026-10-06","source_files":1,"hours":{"you":[0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[2,1,0,0,0,3,1,0,0,0,3,3,0,0,1,0,0,0,0,0,0,0,1,0]},"wdays":{"you":[2,0,0,0,0,2,0],"ag":[0,1,2,6,0,4,2]},"weeks":{"2026-07-06":{"claude":13},"2026-08-24":{"claude":1},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-10-05":{"claude":1}},"prs":3,"prs_open":2,"prs_merged":1,"langs":{"HTML and CSS":1},"tech":[],"shared":[],"agents":{"claude-opus":11,"you":4,"claude-other":3,"claude-sonnet":1}},{"id":"p33","name":"Elder 2","repo":"elder-2","cluster":"g7","state":"active","vis":"public","src":"scan","branch":"main","branches":15,"files":502,"commits":83,"last":"2026-10-06","source_files":118,"hours":{"you":[4,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,5,0,3,0,1],"ag":[6,2,4,5,4,3,1,1,0,4,1,0,5,3,4,0,8,1,1,3,6,2,3,2]},"wdays":{"you":[6,1,1,0,0,2,4],"ag":[5,17,16,1,2,16,12]},"weeks":{"2026-07-27":{"person":5},"2026-08-03":{"claude":12,"person":1},"2026-08-10":{"claude":7},"2026-08-17":{"claude":17,"person":3},"2026-08-24":{"claude":6,"named":1},"2026-08-31":{"claude":4,"person":3,"codex":2},"2026-09-07":{"person":2},"2026-09-14":{"claude":10},"2026-09-21":{"codex":7},"2026-09-28":{"codex":1},"2026-10-05":{"claude":2}},"prs":14,"prs_open":8,"prs_merged":2,"langs":{"Kotlin":0.941,"Python":0.042},"tech":["Jetpack Compose"],"shared":[],"agents":{"claude-other":21,"claude-fable":21,"you":14,"codex":10,"claude-opus":12,"claude-sonnet":4,"named":1}},{"id":"p34","name":"Fig 2","repo":"fig-2","cluster":"g7","state":"seeded","vis":"public","src":"scan","branch":"main","branches":4,"files":26,"commits":9,"last":"2026-10-06","source_files":1,"hours":{"you":[0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,1],"ag":[0,0,0,0,0,0,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0]},"wdays":{"you":[2,0,0,1,0,2,0],"ag":[0,1,0,3,0,0,0]},"weeks":{"2026-06-29":{"person":1,"claude":3},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-10-05":{"claude":1}},"prs":3,"prs_open":1,"prs_merged":2,"langs":{"Python":1},"tech":["Trusted Web Activity"],"shared":[],"agents":{"you":5,"claude-opus":3,"claude-sonnet":1}},{"id":"p35","name":"Ginkgo 2","repo":"ginkgo-2","cluster":"g7","state":"active","vis":"private","src":"notes","commits":12,"last":"2026-10-06","source_files":0,"langs":{"Shell":1},"tech":["GitHub Actions"],"shared":[],"agents":{},"branch":"main"},{"id":"p36","name":"Hazel 2","repo":"hazel-2","cluster":"g8","state":"shipping","vis":"public","src":"scan","branch":"main","branches":28,"files":141,"commits":68,"last":"2026-10-06","source_files":94,"hours":{"you":[3,3,3,1,2,0,0,1,2,0,0,0,0,0,3,0,0,1,0,1,1,3,3,2],"ag":[6,4,5,1,2,0,1,0,1,0,0,0,0,1,3,0,0,1,0,3,1,3,6,1]},"wdays":{"you":[9,4,3,3,6,4,0],"ag":[10,9,4,2,5,3,6]},"weeks":{"2026-07-20":{"person":14,"claude":10},"2026-07-27":{"claude":13,"person":5},"2026-08-03":{"person":1,"claude":1},"2026-08-17":{"claude":3,"person":4,"named":2},"2026-08-31":{"person":2},"2026-09-07":{"person":2},"2026-09-14":{"claude":4},"2026-09-21":{"claude":5},"2026-09-28":{"person":1},"2026-10-05":{"claude":1}},"prs":29,"prs_open":5,"prs_merged":21,"langs":{"JavaScript":0.851,"HTML and CSS":0.128},"tech":["Astro","Readability","Vercel"],"shared":[],"agents":{"you":29,"claude-other":17,"claude-fable":7,"claude-sonnet":6,"claude-opus":7,"named":2}},{"id":"p37","name":"Ilex 2","repo":"ilex-2","cluster":"g8","state":"shipping","vis":"private","src":"notes","commits":8,"last":"2026-09-12","source_files":0,"langs":{"JavaScript":0.9,"HTML and CSS":0.1},"tech":["React","Three.js","Vercel","Vite"],"shared":[],"agents":{},"branch":"main"},{"id":"p38","name":"Juniper 2","repo":"juniper-2","cluster":"g8","state":"seeded","vis":"public","src":"scan","branch":"main","branches":3,"files":5,"commits":4,"last":"2026-10-06","source_files":2,"hours":{"you":[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"ag":[2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1]},"wdays":{"you":[0,0,1,0,0,0,0],"ag":[0,1,2,0,0,0,0]},"weeks":{"2026-08-31":{"claude":2,"person":1},"2026-10-05":{"claude":1}},"prs":2,"prs_open":2,"prs_merged":0,"langs":{"HTML and CSS":1},"tech":[],"shared":[],"agents":{"claude-sonnet":2,"claude-fable":1,"you":1}}],"langs":["Kotlin","JavaScript","HTML and CSS","Python","Shell","TypeScript","C and C++","Monkey C","Java","GLSL","Swift","Rust"],"tech":["Jetpack Compose","Room","OkHttp","ML Kit","WorkManager","Canvas and WebGL","Coil","MediaPipe","Vite","llama.cpp","sshj and smbj","Play Billing","React","Three.js","Ktor","Media3","MapLibre","ONNX Runtime","OrcaSlicer","fontTools","Lab Streaming Layer","CameraX","Tauri","Connect IQ","Capacitor","AntV G6","D3","Lit","Astro"],"tech_folded":["Cloudflare Workers","Compose Multiplatform","Drizzle","Figma Plugin API","GitHub Actions","Hilt","JNA","Next.js","Playwright","Readability","Robolectric","Roborazzi","SQLDelight","Skiko","Storybook","Style Dictionary","Tailwind","Tink","Trusted Web Activity","Vercel","Wear OS WFF","WebView bridge","bleak","iwanthue","stable-diffusion.cpp","zip4j"],"shared":[{"id":"mod-1","name":"module-1","home":"p3","users":[]},{"id":"mod-2","name":"module-2","home":"p18","users":[]},{"id":"mod-3","name":"module-3","home":"p33","users":[]},{"id":"mod-4","name":"module-4","home":"p33","users":[]},{"id":"mod-5","name":"module-5","home":"p33","users":[]},{"id":"mod-6","name":"module-6","home":"p4","users":[]},{"id":"mod-7","name":"module-7","home":"p33","users":[]},{"id":"mod-8","name":"module-8","home":"p31","users":[]},{"id":"mod-9","name":"module-9","home":"p32","users":[]},{"id":"mod-10","name":"module-10","home":"p33","users":[]},{"id":"mod-11","name":"module-11","home":"p11","users":[]},{"id":"mod-12","name":"module-12","home":"p20","users":[]},{"id":"mod-13","name":"module-13","home":"p33","users":[]},{"id":"mod-14","name":"module-14","home":"p34","users":[]}],"agents":[{"id":"you","name":"You","kind":"person","commits":424},{"id":"claude-sonnet","name":"Claude Sonnet","kind":"cloud","commits":443},{"id":"claude-opus","name":"Claude Opus","kind":"cloud","commits":382},{"id":"claude-fable","name":"Claude Fable","kind":"cloud","commits":242},{"id":"claude-other","name":"Claude, model not recorded","kind":"cloud","commits":355},{"id":"codex","name":"Codex","kind":"cloud","commits":1153},{"id":"named","name":"Named build agents","kind":"cloud","commits":65}],"lanes":[["build","Build"],["docs","Plans and docs"],["ci","CI and tooling"],["test","Test and evidence"],["fix","Fix"],["design","Design"],["release","Release"]],"lane_share":{"fonebrew":{"ci":0.125,"docs":0.176,"build":0.521,"fix":0.095,"design":0.054},"asom":{"docs":0.054,"test":0.284,"ci":0.189,"build":0.392},"assay":{"docs":0.119,"test":0.205,"build":0.409,"ci":0.131,"design":0.074},"csapp":{"ci":0.165,"build":0.701,"test":0.071},"orrery":{"docs":0.167,"build":0.5,"ci":0.333},"fylz":{"ci":0.055,"docs":0.106,"build":0.608,"design":0.05,"test":0.096,"fix":0.064},"fotoz":{"docs":0.047,"build":0.592,"design":0.056,"ci":0.11,"test":0.105,"fix":0.077},"nooz":{"ci":0.058,"docs":0.079,"build":0.496,"release":0.058,"test":0.072,"design":0.101,"fix":0.137},"bos":{"docs":0.263,"fix":0.158,"build":0.263,"ci":0.211,"release":0.053,"design":0.053},"edge":{"docs":0.333,"build":0.467,"ci":0.133,"fix":0.067},"alloy":{"docs":0.146,"test":0.142,"build":0.588,"ci":0.04,"release":0.051},"typewright":{"docs":0.072,"build":0.623,"fix":0.043,"design":0.101,"ci":0.072,"test":0.087},"hafx":{"docs":0.125,"build":0.458,"ci":0.104,"test":0.083,"design":0.167,"fix":0.042},"ebbflow":{"docs":0.316,"fix":0.053,"build":0.368,"ci":0.211,"release":0.053},"mw75":{"docs":0.182,"build":0.545,"ci":0.182,"fix":0.091},"crocodyl":{"docs":0.099,"ci":0.149,"fix":0.224,"test":0.075,"build":0.398,"design":0.05},"bocal":{"docs":0.103,"test":0.113,"build":0.49,"design":0.067,"fix":0.124,"ci":0.072},"runout":{"docs":0.233,"design":0.133,"build":0.167,"ci":0.133,"release":0.1,"fix":0.2},"gearvr":{"docs":0.219,"build":0.5,"test":0.062,"fix":0.188},"hyle":{"ci":0.095,"docs":0.074,"design":0.2,"build":0.411,"fix":0.211},"hyledeco":{"docs":0.105,"build":0.421,"ci":0.105,"design":0.158,"fix":0.211},"shared":{"ci":0.187,"docs":0.08,"fix":0.187,"build":0.373,"design":0.067,"test":0.093},"twa":{"docs":0.111,"build":0.556,"ci":0.333},"asoc":{"build":0.721,"fix":0.191,"design":0.044},"artstudio":{"docs":0.25,"test":0.25,"build":0.5}},"days":[["2026-06-17",0,0,0,0],["2026-06-18",0,0,0,0],["2026-06-19",0,0,0,0],["2026-06-20",0,0,0,0],["2026-06-21",0,7,0,0],["2026-06-22",0,22,0,0],["2026-06-23",0,22,0,0],["2026-06-24",0,7,0,0],["2026-06-25",0,4,0,0],["2026-06-26",0,0,0,0],["2026-06-27",0,8,0,0],["2026-06-28",0,4,0,0],["2026-06-29",0,4,0,0],["2026-06-30",0,45,0,0],["2026-07-01",0,9,0,0],["2026-07-02",1,10,0,0],["2026-07-03",0,9,0,0],["2026-07-04",0,15,0,0],["2026-07-05",7,14,4,0],["2026-07-06",0,8,0,0],["2026-07-07",0,13,0,2],["2026-07-08",0,33,0,11],["2026-07-09",0,6,0,1],["2026-07-10",0,5,0,3],["2026-07-11",1,20,0,11],["2026-07-12",3,10,0,1],["2026-07-13",0,0,0,0],["2026-07-14",0,0,0,0],["2026-07-15",2,0,0,0],["2026-07-16",0,3,0,0],["2026-07-17",0,7,0,0],["2026-07-18",1,2,0,0],["2026-07-19",0,11,0,0],["2026-07-20",0,0,0,0],["2026-07-21",0,0,0,0],["2026-07-22",1,2,0,0],["2026-07-23",3,5,1,0],["2026-07-24",6,16,1,0],["2026-07-25",4,8,0,0],["2026-07-26",0,17,0,2],["2026-07-27",8,29,0,3],["2026-07-28",3,5,0,1],["2026-07-29",1,8,0,4],["2026-07-30",2,24,1,0],["2026-07-31",0,3,0,0],["2026-08-01",1,7,0,0],["2026-08-02",12,4,185,0],["2026-08-03",4,30,625,1],["2026-08-04",3,32,45,0],["2026-08-05",4,9,0,4],["2026-08-06",0,4,0,0],["2026-08-07",2,23,0,0],["2026-08-08",0,5,0,0],["2026-08-09",1,15,0,0],["2026-08-10",3,0,0,0],["2026-08-11",0,15,0,0],["2026-08-12",1,18,5,0],["2026-08-13",0,15,28,0],["2026-08-14",1,21,0,0],["2026-08-15",0,16,0,0],["2026-08-16",0,0,0,0],["2026-08-17",0,6,1,0],["2026-08-18",0,26,0,7],["2026-08-19",0,2,0,0],["2026-08-20",0,19,0,0],["2026-08-21",4,31,0,2],["2026-08-22",0,16,0,0],["2026-08-23",12,25,0,0],["2026-08-24",42,0,0,0],["2026-08-25",3,0,0,0],["2026-08-26",0,3,0,0],["2026-08-27",0,6,0,0],["2026-08-28",2,26,27,0],["2026-08-29",0,15,2,1],["2026-08-30",0,18,0,0],["2026-08-31",46,10,1,0],["2026-09-01",5,50,4,0],["2026-09-02",4,29,0,0],["2026-09-03",0,0,0,0],["2026-09-04",0,1,0,0],["2026-09-05",0,3,0,0],["2026-09-06",0,29,0,0],["2026-09-07",1,23,0,0],["2026-09-08",0,0,0,0],["2026-09-09",0,10,0,0],["2026-09-10",3,0,0,0],["2026-09-11",4,1,0,0],["2026-09-12",49,0,0,0],["2026-09-13",0,0,0,0],["2026-09-14",0,0,0,0],["2026-09-15",1,49,0,0],["2026-09-16",6,39,0,0],["2026-09-17",82,11,0,0],["2026-09-18",5,37,0,0],["2026-09-19",0,0,0,0],["2026-09-20",0,4,0,0],["2026-09-21",0,5,77,0],["2026-09-22",0,1,76,0],["2026-09-23",16,50,11,0],["2026-09-24",53,85,0,0],["2026-09-25",7,66,0,0],["2026-09-26",1,9,0,0],["2026-09-27",0,0,0,0],["2026-09-28",0,0,0,0],["2026-09-29",1,0,0,0],["2026-09-30",0,45,8,11],["2026-10-01",0,0,28,0],["2026-10-02",0,0,21,0],["2026-10-03",0,0,2,0],["2026-10-04",0,0,0,0],["2026-10-05",0,0,0,0],["2026-10-06",0,30,0,0]],"work_hours":{"2026-07-05":0.6,"2026-07-11":0.5,"2026-07-12":1.5,"2026-07-15":1,"2026-07-24":4.4,"2026-07-30":0.6,"2026-08-01":0.5,"2026-08-07":1,"2026-08-09":0.5,"2026-08-31":0.9,"2026-09-12":2.2,"2026-09-16":0.5,"2026-09-17":3.4,"2026-09-23":1.8,"2026-09-24":1.3,"2026-09-25":2.5,"2026-08-02":2.2,"2026-08-04":0.5,"2026-08-10":0.5,"2026-07-18":0.5,"2026-08-05":1,"2026-08-28":0.5,"2026-09-11":0.8,"2026-09-15":0.5,"2026-07-25":0.9,"2026-07-27":5.5,"2026-08-23":1.7,"2026-08-24":1.4,"2026-08-25":0.9,"2026-09-26":0.5,"2026-06-03":0.5,"2026-09-01":1.1,"2026-09-10":1.1,"2026-09-18":2.2,"2026-08-12":0.5,"2026-09-02":1.6,"2026-09-07":0.5,"2026-06-07":0.5,"2026-08-14":0.5,"2026-08-03":0.7,"2026-07-02":0.5,"2026-07-22":0.5,"2026-07-23":1.2,"2026-07-28":1.6,"2026-07-29":0.5,"2026-08-21":1.4,"2026-09-29":0.5},"agent_hours":{"2026-06-30":{"claude":14},"2026-07-01":{"claude":1.5},"2026-07-02":{"claude":2.2},"2026-07-05":{"claude":2.8,"codex":1.1},"2026-07-06":{"claude":1.6},"2026-07-11":{"claude":5.1},"2026-07-12":{"claude":5.9},"2026-07-16":{"claude":0.8},"2026-07-17":{"claude":2},"2026-07-18":{"claude":0.3},"2026-07-19":{"claude":3.3},"2026-07-24":{"claude":5.6,"codex":0.2},"2026-07-25":{"claude":1.9},"2026-07-26":{"claude":6.8},"2026-07-27":{"claude":14.3},"2026-07-28":{"claude":1.2},"2026-07-29":{"claude":2.6},"2026-07-30":{"claude":3.7,"codex":0.2},"2026-07-31":{"claude":0.9},"2026-08-01":{"claude":2.5},"2026-08-04":{"claude":11.3,"codex":1.6},"2026-08-07":{"claude":4.7},"2026-08-08":{"claude":1.2},"2026-08-09":{"claude":5.4},"2026-08-12":{"claude":7.1,"codex":0.6},"2026-08-13":{"claude":4.6,"codex":0.6},"2026-08-18":{"claude":10.9},"2026-08-19":{"claude":0.5},"2026-08-20":{"claude":6.8},"2026-08-21":{"claude":11.2},"2026-08-22":{"claude":4.3},"2026-08-27":{"claude":1},"2026-08-28":{"claude":6.6,"codex":1.7},"2026-08-29":{"claude":4,"codex":0.8},"2026-08-30":{"claude":2.3},"2026-08-31":{"claude":1.4,"codex":0.2},"2026-09-01":{"claude":12.4,"codex":0.8},"2026-09-06":{"claude":5.5},"2026-09-15":{"claude":11.3},"2026-10-06":{"claude":6.5},"2026-07-07":{"claude":5},"2026-07-08":{"claude":9.5},"2026-09-11":{"claude":0.2},"2026-09-30":{"claude":8.6,"codex":1.2},"2026-08-03":{"codex":29.1,"claude":4},"2026-08-06":{"claude":1},"2026-08-02":{"codex":6.8,"claude":1},"2026-08-05":{"claude":6.2},"2026-08-11":{"claude":3.1},"2026-08-14":{"claude":4.1},"2026-08-17":{"claude":1.5,"codex":0.2},"2026-08-23":{"claude":8.5},"2026-09-02":{"claude":3.8},"2026-09-07":{"claude":2.8},"2026-09-16":{"claude":3.4},"2026-09-23":{"claude":23.4,"codex":2.6},"2026-09-24":{"claude":28.6},"2026-09-25":{"claude":14.8},"2026-09-26":{"claude":4.5},"2026-08-15":{"claude":3.1},"2026-07-09":{"claude":1.2},"2026-07-10":{"claude":2},"2026-07-22":{"claude":0.5},"2026-09-04":{"claude":0.2},"2026-06-23":{"claude":7.1},"2026-06-21":{"claude":1.8},"2026-09-21":{"codex":11.6,"claude":2},"2026-09-22":{"codex":11.1,"claude":0.2},"2026-10-01":{"codex":5.1},"2026-10-02":{"codex":2.8},"2026-10-03":{"codex":0.3},"2026-06-22":{"claude":5.6},"2026-06-24":{"claude":2.1},"2026-06-25":{"claude":0.9},"2026-06-27":{"claude":2.1},"2026-06-28":{"claude":1},"2026-06-29":{"claude":1.1},"2026-05-24":{"claude":0.8},"2026-05-25":{"claude":0.3},"2026-06-03":{"claude":1},"2026-07-03":{"claude":3.2},"2026-07-04":{"claude":2.8},"2026-09-09":{"claude":0.6},"2026-09-18":{"claude":3.5},"2026-08-26":{"claude":0.3},"2026-09-17":{"claude":1},"2026-06-06":{"claude":0.5},"2026-07-23":{"claude":1.1,"codex":0.2},"2026-09-05":{"claude":0.5},"2026-09-20":{"claude":2.2}},"hours_ist":[53,27,87,54,28,5,0,2,3,8,6,3,1,2,7,2,2,8,5,15,7,59,11,29],"hours_ag":[243,118,267,161,108,163,66,43,82,76,64,44,64,52,71,93,76,79,72,67,90,160,178,203],"wdays":{"you":[104,16,36,144,31,57,36],"ag":[544,739,414,234,291,182,236]},"recent":[{"t":"2026-10-06T17:40Z","p":"p11","s":"Port CI fix: setup-android v4 with packages pinned to platform-tools","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:39Z","p":"p5","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:39Z","p":"p31","s":"Port CI fix: setup-android v4 with explicit packages (legacy 'tools' removed upstream)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:38Z","p":"p11","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:38Z","p":"p15","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:38Z","p":"p16","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:38Z","p":"p22","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:37Z","p":"p1","s":"Port CI fix: setup-android v4 with packages pinned to platform-tools","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:37Z","p":"p27","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:36Z","p":"p3","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:36Z","p":"p31","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:35Z","p":"p8","s":"Port CI fix: pin setup-android's package list (legacy 'tools' removed upstream)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:34Z","p":"p6","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:34Z","p":"p12","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:32Z","p":"p1","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:32Z","p":"p33","s":"Port CI fix: setup-android v4 with explicit packages (legacy 'tools' removed upstream)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:30Z","p":"p8","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:30Z","p":"p38","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:29Z","p":"p20","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:29Z","p":"p33","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:28Z","p":"p9","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-fable","who":"Claude Fable 5.1","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:28Z","p":"p19","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:28Z","p":"p21","s":"Add multi-platform porting plan (UT → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:27Z","p":"p29","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:27Z","p":"p32","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:26Z","p":"p13","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:26Z","p":"p14","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:24Z","p":"p4","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:22Z","p":"p36","s":"Add multi-platform porting plan (Ubuntu Touch → Linux → iOS → macOS → Windows)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-06T17:21Z","p":"p34","s":"Add multi-platform porting plan: UT → Linux → iOS → macOS → Windows","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/multi-platform-porting-plan-nnvjug"},{"t":"2026-10-02T18:36Z","p":"p14","s":"Run native G3 evidence script with Bash","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T18:34Z","p":"p14","s":"Validate capability safety at runtime","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:32Z","p":"p14","s":"Clarify aggregate filament estimate scope","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:28Z","p":"p14","s":"Keep offline support style truthful","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:27Z","p":"p14","s":"Label aggregate support filament estimates honestly","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:25Z","p":"p14","s":"Clarify that auto-arrange does not auto-orient","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:22Z","p":"p14","s":"Record material and profile regression evidence","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:20Z","p":"p14","s":"Trigger native verification for all instrumentation tests","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T15:17Z","p":"p14","s":"Align P1S planning height with pinned profile","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:43Z","p":"p14","s":"Harden Bambu material and spool capability records","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:37Z","p":"p14","s":"Verify all supported Bambu planning profiles","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:30Z","p":"p14","s":"Record local ARM64 recipe evidence","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:26Z","p":"p14","s":"Keep native recipe contract source-bounded","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:05Z","p":"p14","s":"Cover native recipe projection without JNI","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-02T08:02Z","p":"p14","s":"Preserve native test failure evidence","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T21:15Z","p":"p14","s":"Preserve active native evidence builds","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:58Z","p":"p14","s":"Run Android acceptance on accelerated macOS hosts","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:54Z","p":"p14","s":"Stabilize hosted Android emulator acceptance","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:40Z","p":"p14","s":"Use cropped Alloy mark in immersive views","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:35Z","p":"p14","s":"Diagnose native recipe contract drift","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:26Z","p":"p14","s":"Keep workshop profile callouts in sync","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T20:25Z","p":"p33","s":"merge published evidence schema into local transport","a":"codex","who":"Codex (by branch)","ref":"codex/evidence-schema-v1"},{"t":"2026-10-01T20:24Z","p":"p14","s":"Pack multi-model plates to selected profile width","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T11:52Z","p":"p14","s":"Respect selected printer bounds in workbench","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-10-01T11:41Z","p":"p14","s":"Record Android libnoise notice evidence","a":"codex","who":"Codex (by branch)","ref":"codex/alloy-phone-first-mvp"},{"t":"2026-09-30T17:30Z","p":"p3","s":"Lab: retry a conformance request whose response head was lost to a reset socket, on a fresh server","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/asom-v1-build-brief-vw83oh"},{"t":"2026-09-30T17:17Z","p":"p3","s":"PROGRESS: record the hosted CI state of the mesh program at aa060c4","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/asom-v1-build-brief-vw83oh"},{"t":"2026-09-30T17:07Z","p":"p3","s":"UT: read a click's manifest from its control area for the tree check","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/asom-v1-build-brief-vw83oh"},{"t":"2026-09-30T17:06Z","p":"p3","s":"Re-pin lab, desktop and Ubuntu Touch isolation bases to the one-row-per-request test fix","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/asom-v1-build-brief-vw83oh"},{"t":"2026-09-30T17:06Z","p":"p3","s":"Fix a ledger-read race in the one-row-per-request test (wait for the rows like the stream tests)","a":"claude-sonnet","who":"Claude Sonnet 5.5","ref":"claude/asom-v1-build-brief-vw83oh"}],"totals":{"repos_scanned":27,"projects":38,"commits":3085,"by_agent":{"claude-other":355,"you":424,"claude-fable":242,"claude-sonnet":443,"claude-opus":382,"codex":1153,"named":65},"by_model":{"Claude Sonnet 5":368,"Claude":347,"Claude Opus 4.8":204,"Claude Opus 5":169,"Claude Fable 5":156,"Claude Fable 5.1":86,"Claude Sonnet 5.5":53,"Claude Sonnet 4.6":22,"Claude Opus 5.5":9,"Claude Haiku 4.5":8},"named":{"river build":46,"Foto Xplorr build":7,"orch":6,"builder":5,"Clackpad Agent":1},"branches":276,"source_files":33131,"prs":246,"prs_open":95,"prs_merged":92,"pr_age":{"quarter":39,"week":29,"month":21,"older":6},"kinds":{"ci":296,"docs":321,"build":1621,"fix":269,"design":178,"test":282,"release":67}},"changes":[{"id":"c:claude-multi-platform-porting-plan-nnvjug","branch":"claude/multi-platform-porting-plan-nnvjug","title":"A change in p14","agent":"claude-sonnet","who":["Claude Fable 5.1","Claude Sonnet 5.5"],"repos":[["p14",8,1],["p38",2,1],["p36",29,1],["p3",5,1],["p4",6,1],["p22",20,1],["p12",6,1],["p21",13,1],["p5",13,2],["p19",4,1],["p13",5,1],["p1",22,2],["p9",15,1],["p8",20,2],["p29",2,1],["p16",8,1],["p31",22,2],["p32",3,1],["p20",5,1],["p11",15,2],["p6",2,1],["p27",6,1],["p33",14,2],["p34",3,1],["p15",4,1]],"last":"2026-10-06T17:42Z","first":"2026-10-06T17:21Z","commits":31,"sub":"Port CI fix: setup-android v4 with packages pinned to platform-tools"},{"id":"c:claude-asom-v1-build-brief-vw83oh","branch":"claude/asom-v1-build-brief-vw83oh","title":"A change in p3","agent":"claude-sonnet","who":["Claude Sonnet 5.5"],"repos":[["p3",1,0]],"last":"2026-09-30T17:30Z","first":"2026-09-30T17:30Z","commits":0,"sub":"Lab: retry a conformance request whose response head was lost to a reset socket, on a fresh server"},{"id":"c:claude-fylz-fotoz-complete-y60pfw","branch":"claude/fylz-fotoz-complete-y60pfw","title":"A change in p8","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p8",19,104],["p27",5,1]],"last":"2026-09-30T05:10Z","first":"2026-09-23T10:41Z","commits":105,"sub":"Fix CI: exclude fylz-ffi-qt from the core workspace"},{"id":"c:claude-fotoz-p1-foundation","branch":"claude/fotoz-p1-foundation","title":"A change in p9","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p9",14,26]],"last":"2026-09-30T03:58Z","first":"2026-09-24T05:44Z","commits":26,"sub":"WP8.1: :ut:bridge -- Kotlin/Native C API over the core (libfotozcore.so)"},{"id":"c:feat-execution-fabric","branch":"feat/execution-fabric","title":"A change in p1","agent":"you","who":["Madhav Baliga"],"repos":[["p1",21,55]],"last":"2026-09-25T17:13Z","first":"2026-09-22T21:06Z","commits":55,"sub":"Fix execution fabric CI failures"},{"id":"c:feat-fonebrew-workspace-contract","branch":"feat/fonebrew-workspace-contract","title":"A change in p8","agent":"you","who":["Madhav Baliga"],"repos":[["p8",18,9]],"last":"2026-09-25T17:03Z","first":"2026-09-22T21:06Z","commits":9,"sub":"Extend Fylz operation contract for resumable staging"},{"id":"c:feat-fonebrew-execution-contract","branch":"feat/fonebrew-execution-contract","title":"A change in p4","agent":"you","who":["Madhav Baliga"],"repos":[["p4",5,158]],"last":"2026-09-23T20:48Z","first":"2026-08-03T09:33Z","commits":158,"sub":"Fix acceptance task list newline"},{"id":"c:dependabot-bocal","branch":"dependabot/npm_and_yarn/web-source/react-runtime-55408ebac4","title":"A change in p22","agent":"bot","who":["dependabot[bot]"],"repos":[["p22",14,1],["p22",15,1],["p22",12,1],["p22",13,1],["p22",16,1]],"last":"2026-09-23T07:24Z","first":"2026-09-17T23:50Z","commits":5,"sub":"Bump the react-runtime group across 1 directory with 3 updates"},{"id":"c:claude-crocodyl-status-bqg31u","branch":"claude/crocodyl-status-bqg31u","title":"A change in p21","agent":"claude-opus","who":["Claude Opus 5"],"repos":[["p21",10,11]],"last":"2026-09-18T10:28Z","first":"2026-09-09T15:55Z","commits":11,"sub":"Merge main into the trunk branch"},{"id":"c:feat-immersive-visuals","branch":"feat/immersive-visuals","title":"A change in p21","agent":"you","who":["Madhav Baliga"],"repos":[["p21",11,55]],"last":"2026-09-16T22:55Z","first":"2026-09-10T05:06Z","commits":55,"sub":"docs(arrow-library): retain successful browser verification record"},{"id":"c:claude-default-store-listings-u991hc","branch":"claude/default-store-listings-u991hc","title":"A change in p3","agent":"claude-opus","who":["Claude Opus 5"],"repos":[["p3",3,1],["p12",4,2],["p5",11,1],["p19",1,3],["p1",19,2],["p8",16,1],["p16",6,1],["p32",1,1],["p11",13,1],["p27",3,2]],"last":"2026-09-16T21:52Z","first":"2026-08-29T18:53Z","commits":15,"sub":"Correct the permissions and data-safety sections: both features are real"},{"id":"c:claude-fotoz-ui-interactions-bxvgbw","branch":"claude/fotoz-ui-interactions-bxvgbw","title":"A change in p9","agent":"claude-sonnet","who":["Claude Fable 5","Claude Sonnet 5"],"repos":[["p9",12,25],["p31",19,1]],"last":"2026-09-16T21:47Z","first":"2026-08-20T20:29Z","commits":26,"sub":"Add Play/F-Droid store listing metadata"},{"id":"c:claude-fylz-ui-interactions-93gf87","branch":"claude/fylz-ui-interactions-93gf87","title":"A change in p8","agent":"claude-other","who":["Claude","Claude Sonnet 5"],"repos":[["p8",14,64],["p31",18,1],["p33",10,2]],"last":"2026-09-16T09:40Z","first":"2026-08-09T23:06Z","commits":67,"sub":"Migrate deprecated icon/AI-proposal APIs; add a tap entry to the actions room"},{"id":"c:claude-pending-work-audit-5v1iuz","branch":"claude/pending-work-audit-5v1iuz","title":"A change in p33","agent":"claude-fable","who":["Claude Fable 5"],"repos":[["p33",13,26]],"last":"2026-09-16T03:54Z","first":"2026-08-08T10:34Z","commits":26,"sub":"Fresh audit: record the 2026-09-16 consolidation checkpoint"},{"id":"c:claude-fonebrew-development-clzu43","branch":"claude/fonebrew-development-clzu43","title":"A change in p4","agent":"claude-fable","who":["Claude Fable 5"],"repos":[["p4",3,155],["p5",10,5],["p1",17,146],["p31",16,37],["p33",3,8]],"last":"2026-09-15T18:42Z","first":"2026-07-05T19:18Z","commits":351,"sub":"Pin TaskStore.createFrom notes persistence in tests"},{"id":"c:claude-handoff-pr7-lc9jb1","branch":"claude/handoff-pr7-lc9jb1","title":"A change in p33","agent":"claude-fable","who":["Claude Fable 5.1"],"repos":[["p33",9,8]],"last":"2026-09-06T23:07Z","first":"2026-08-23T10:48Z","commits":8,"sub":"stickers: unify scale, remove neighbour fragments, rebuild Fauna die-cuts, richer manifest keywords"},{"id":"c:claude-fylz-continue","branch":"claude/fylz-continue","title":"A change in p8","agent":"claude-other","who":["Claude"],"repos":[["p8",15,52]],"last":"2026-09-01T19:11Z","first":"2026-08-09T23:06Z","commits":52,"sub":"Merge claude/fylz-ui-interactions-93gf87 into claude/fylz-continue"},{"id":"c:claude-artist-enterprise-setup-7rji4f","branch":"claude/artist-enterprise-setup-7rji4f","title":"A change in p38","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p38",1,2]],"last":"2026-09-01T19:11Z","first":"2026-09-01T19:03Z","commits":2,"sub":"Fix inaccuracies in the setup guides found by verification pass"},{"id":"c:stage1-foundation","branch":"stage1-foundation","title":"A change in p14","agent":"you","who":["Madhav Baliga"],"repos":[["p14",1,17]],"last":"2026-08-24T22:27Z","first":"2026-08-23T16:09Z","commits":17,"sub":"Fix Codex handoff wording"},{"id":"c:stage1-path-b-prusa-runtime","branch":"stage1-path-b-prusa-runtime","title":"A change in p14","agent":"you","who":["Madhav Baliga"],"repos":[["p14",5,42]],"last":"2026-08-23T19:27Z","first":"2026-08-23T16:09Z","commits":42,"sub":"Install AppImage OpenGL runtime and continue to Prusa slicing"},{"id":"c:stage1-runtime-parity","branch":"stage1-runtime-parity","title":"A change in p14","agent":"you","who":["Madhav Baliga"],"repos":[["p14",4,42]],"last":"2026-08-23T19:26Z","first":"2026-08-23T16:09Z","commits":42,"sub":"Install AppImage OpenGL runtime and continue to slicing"},{"id":"c:stage1-gates-prep","branch":"stage1-gates-prep","title":"A change in p14","agent":"you","who":["Madhav Baliga"],"repos":[["p14",2,32]],"last":"2026-08-23T19:22Z","first":"2026-08-23T16:09Z","commits":32,"sub":"Add pinned A1 Mini profile compatibility audit"},{"id":"c:stage1-path-b-g1-lean","branch":"stage1-path-b-g1-lean","title":"A change in p14","agent":"you","who":["Madhav Baliga"],"repos":[["p14",6,33]],"last":"2026-08-23T19:20Z","first":"2026-08-23T16:09Z","commits":33,"sub":"Add lean Path B source build without STEP or OCCT"},{"id":"c:odyssey-asoc-com-launch-pages","branch":"odyssey/asoc-com-launch-pages","title":"A change in p36","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p36",26,1]],"last":"2026-08-22T20:54Z","first":"2026-08-22T20:54Z","commits":1,"sub":"Add Odyssey's privacy page and mark it beta on the roster"},{"id":"c:claude-crash-recovery-relaunch-and-salvage","branch":"claude/crash-recovery-relaunch-and-salvage","title":"A change in p33","agent":"claude-opus","who":["Claude Opus 4.8"],"repos":[["p33",7,2]],"last":"2026-08-21T23:02Z","first":"2026-08-21T22:52Z","commits":2,"sub":"crash-recovery: non-destructive reset with quarantine + salvage"},{"id":"c:claude-diagnostics-to-main","branch":"claude/diagnostics-to-main","title":"A change in p33","agent":"claude-other","who":["Claude"],"repos":[["p33",5,6]],"last":"2026-08-15T07:28Z","first":"2026-08-08T10:34Z","commits":6,"sub":"diagnostics: reconcile README/spec to current main, bump 0.2.0 -> 0.3.0"},{"id":"c:claude-repo-status-overview-2c0rgm","branch":"claude/repo-status-overview-2c0rgm","title":"A change in p4","agent":"claude-opus","who":["Claude Opus 5"],"repos":[["p4",2,156],["p1",15,3],["p31",15,1]],"last":"2026-08-06T18:18Z","first":"2026-08-03T09:33Z","commits":160,"sub":"docs: add the orientation map over Assay's thirteen existing documents"},{"id":"c:agent-assay-v1-foundation","branch":"agent/assay-v1-foundation","title":"A change in p4","agent":"codex","who":["Codex (by branch)"],"repos":[["p4",1,150]],"last":"2026-08-03T18:27Z","first":"2026-08-03T09:33Z","commits":150,"sub":"Make verification records non-self-referential"},{"id":"c:claude-asoc-foundations","branch":"claude/asoc-foundations","title":"A change in p36","agent":"claude-opus","who":["Claude Opus 5"],"repos":[["p36",19,6]],"last":"2026-08-02T22:35Z","first":"2026-07-29T08:05Z","commits":6,"sub":"Clackpad: crop the art to the keyboard so the product is legible"},{"id":"c:claude-cross-repo-work-log-kqd0ub","branch":"claude/cross-repo-work-log-kqd0ub","title":"A change in p33","agent":"you","who":["Madhav Baliga"],"repos":[["p33",1,4]],"last":"2026-08-02T19:28Z","first":"2026-08-02T19:16Z","commits":4,"sub":"Fix CI: add the missing CrashRecoveryActivity.kt"},{"id":"c:agent-fylz-foundation","branch":"agent/fylz-foundation","title":"A change in p8","agent":"codex","who":["Codex (by branch)"],"repos":[["p8",3,20]],"last":"2026-08-02T11:54Z","first":"2026-08-02T11:35Z","commits":20,"sub":"Build through the validated Gradle wrapper"},{"id":"c:fix-scrub-main-pricing-leak","branch":"fix/scrub-main-pricing-leak","title":"A change in p1","agent":"claude-other","who":["Claude"],"repos":[["p1",12,1]],"last":"2026-07-30T16:15Z","first":"2026-07-30T16:15Z","commits":1,"sub":"Scrub Studio pricing/vendor detail leaked in this public repo's docs"},{"id":"c:claude-fonebrew-branding-launch-wjweq3","branch":"claude/fonebrew-branding-launch-wjweq3","title":"A change in p36","agent":"claude-other","who":["Claude","Madhav Baliga"],"repos":[["p36",15,2],["p1",9,48],["p31",10,18]],"last":"2026-07-30T16:14Z","first":"2026-07-05T19:18Z","commits":68,"sub":"Scrub Studio pricing/vendor/rollout detail from HANDOFF-CURRENT.md"},{"id":"c:claude-hnm-playground-analysis-x8j29v","branch":"claude/hnm-playground-analysis-x8j29v","title":"A change in p16","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p16",5,2]],"last":"2026-07-30T11:24Z","first":"2026-07-27T19:26Z","commits":2,"sub":"Add manual on-device verification checklist for the Clackpad hand-off"},{"id":"c:security-scrub-monetization-refs","branch":"security/scrub-monetization-refs","title":"A change in p36","agent":"claude-other","who":["Claude"],"repos":[["p36",16,1]],"last":"2026-07-27T19:30Z","first":"2026-07-27T19:30Z","commits":1,"sub":"Security: scrub business/licensing strategy from public site content"},{"id":"c:security-scrub-monetization-docs","branch":"security/scrub-monetization-docs","title":"A change in p1","agent":"claude-other","who":["Claude"],"repos":[["p1",10,1]],"last":"2026-07-27T19:27Z","first":"2026-07-27T19:27Z","commits":1,"sub":"Scrub business/monetization content from public docs"},{"id":"c:claude-termux-linux-desktop-phase1-1o7het","branch":"claude/termux-linux-desktop-phase1-1o7het","title":"A change in p13","agent":"claude-other","who":["Claude"],"repos":[["p13",3,4]],"last":"2026-07-26T20:28Z","first":"2026-07-26T18:30Z","commits":4,"sub":"Record on-device confirmation: Clackpad works as designed, non-Shizuku"},{"id":"c:claude-portfolio-detail-pages-yy21tz","branch":"claude/portfolio-detail-pages-yy21tz","title":"A change in p31","agent":"claude-other","who":["Claude"],"repos":[["p31",11,1]],"last":"2026-07-25T16:17Z","first":"2026-07-25T16:17Z","commits":1,"sub":"Add terminal as a first-class surface finish"},{"id":"c:claude-hyle-wallpaper-demo-77c2yr","branch":"claude/hyle-wallpaper-demo-77c2yr","title":"A change in p31","agent":"claude-fable","who":["Claude Fable 5"],"repos":[["p31",7,2]],"last":"2026-07-16T12:35Z","first":"2026-07-16T07:32Z","commits":2,"sub":"Form-World: eight surrealist-nightscape scenes + frost-fleck grit treatment"},{"id":"c:claude-haptics-audio-workbench-lgmpsf","branch":"claude/haptics-audio-workbench-lgmpsf","title":"A change in p16","agent":"claude-sonnet","who":["Claude Sonnet 5"],"repos":[["p16",4,12]],"last":"2026-07-08T13:22Z","first":"2026-07-08T04:46Z","commits":12,"sub":"Device tab: Preferences section (interface feel, workspace mode, replay)"},{"id":"c:claude-cool-galileo-6ax0j","branch":"claude/cool-galileo-6AX0j","title":"A change in p20","agent":"claude-opus","who":["Claude Opus 4.8"],"repos":[["p20",1,3]],"last":"2026-07-06T15:44Z","first":"2026-05-24T15:33Z","commits":3,"sub":"docs(linux): first-class Raspberry Pi setup section"},{"id":"c:claude-mw75-windows-rfcomm","branch":"claude/mw75-windows-rfcomm","title":"A change in p20","agent":"claude-opus","who":["Claude Opus 4.8"],"repos":[["p20",3,3]],"last":"2026-07-06T15:39Z","first":"2026-05-24T15:33Z","commits":3,"sub":"Add Windows support (Winsock AF_BTH RFCOMM), stacked on the Linux port"},{"id":"c:claude-meta-trunk-normalization-2y198w","branch":"claude/meta-trunk-normalization-2y198w","title":"A change in p12","agent":"claude-opus","who":["Claude Opus 4.8"],"repos":[["p12",3,4],["p16",3,3],["p31",6,1]],"last":"2026-07-05T22:03Z","first":"2026-07-05T07:38Z","commits":8,"sub":"fix: bump AGP 8.7.3 → 8.9.1 to match the hyle-design-system includeBuild"},{"id":"c:claude-gear-vr-android-compat-djqjx","branch":"claude/gear-vr-android-compat-DJQjX","title":"A change in p29","agent":"claude-other","who":["Claude"],"repos":[["p29",1,30]],"last":"2026-06-24T00:02Z","first":"2026-06-06T18:53Z","commits":30,"sub":"Document RedMagic DP-hold limitation (phone-side, likely power); Phase 1 solid"}],"merged":[{"p":"p36","pr":28,"title":"A change in p36","date":"2026-09-29T01:37Z","agent":"you"},{"p":"p15","pr":3,"title":"A change in p15","date":"2026-09-25T22:06Z","agent":"you"},{"p":"p15","pr":2,"title":"A change in p15","date":"2026-09-25T05:18Z","agent":"you"},{"p":"p15","pr":1,"title":"A change in p15","date":"2026-09-25T04:39Z","agent":"you"},{"p":"p9","pr":13,"title":"A change in p9","date":"2026-09-24T05:41Z","agent":"you"},{"p":"p22","pr":19,"title":"A change in p22","date":"2026-09-18T14:33Z","agent":"claude-fable"},{"p":"p22","pr":18,"title":"A change in p22","date":"2026-09-18T14:19Z","agent":"claude-other"},{"p":"p22","pr":17,"title":"A change in p22","date":"2026-09-18T00:18Z","agent":"claude-sonnet"},{"p":"p22","pr":11,"title":"A change in p22","date":"2026-09-17T23:49Z","agent":"claude-sonnet"},{"p":"p9","pr":8,"title":"A change in p9","date":"2026-09-15T07:52Z","agent":"you"},{"p":"p22","pr":8,"title":"A change in p22","date":"2026-09-07T03:57Z","agent":"claude-fable"}],"moves":[{"id":"m:claude-multi-platform-porting-plan-nnvjug","branch":"claude/multi-platform-porting-plan-nnvjug","title":"A change in ","agent":"claude-sonnet","agents":["claude-sonnet","claude-fable"],"ps":["alloy","artstudio","asoc","asom","assay","bocal","bos","crocodyl","csapp","ebbflow","edge","fonebrew","fotoz","fylz","gearvr","hafx","hyle","hyledeco","mw75","nooz","orrery","runout","shared","twa","typewright"],"n":30,"last":"2026-10-06T17:40Z","first":"2026-10-06T17:21Z","sub":"Port CI fix: setup-android v4 with packages pinned to platform-tools","prs":25,"trunk":false,"kind":"docs"},{"id":"m:codex-alloy-phone-first-mvp","branch":"codex/alloy-phone-first-mvp","title":"A change in ","agent":"codex","agents":["codex"],"ps":["alloy"],"n":58,"last":"2026-10-02T18:36Z","first":"2026-09-30T00:13Z","sub":"Run native G3 evidence script with Bash","prs":0,"trunk":false,"kind":"build"},{"id":"m:codex-evidence-schema-v1","branch":"codex/evidence-schema-v1","title":"A change in ","agent":"codex","agents":["codex"],"ps":["shared"],"n":1,"last":"2026-10-01T20:25Z","first":"2026-10-01T20:25Z","sub":"merge published evidence schema into local transport","prs":0,"trunk":false,"kind":"release"},{"id":"m:claude-asom-v1-build-brief-vw83oh","branch":"claude/asom-v1-build-brief-vw83oh","title":"A change in ","agent":"claude-sonnet","agents":["claude-sonnet","named","claude-other","claude-fable"],"ps":["asom"],"n":47,"last":"2026-09-30T17:30Z","first":"2026-09-30T03:12Z","sub":"Lab: retry a conformance request whose response head was lost to a reset socket, on a fresh server","prs":1,"trunk":false,"kind":"build"},{"id":"m:claude-fylz-fotoz-complete-y60pfw","branch":"claude/fylz-fotoz-complete-y60pfw","title":"A change in ","agent":"claude-sonnet","agents":["claude-sonnet"],"ps":["fylz","runout"],"n":6,"last":"2026-09-30T05:10Z","first":"2026-09-30T01:33Z","sub":"Fix CI: exclude fylz-ffi-qt from the core workspace","prs":2,"trunk":false,"kind":"design"},{"id":"m:claude-fotoz-p1-foundation","branch":"claude/fotoz-p1-foundation","title":"A change in ","agent":"claude-sonnet","agents":["claude-sonnet"],"ps":["fotoz"],"n":3,"last":"2026-09-30T03:58Z","first":"2026-09-30T01:15Z","sub":"WP8.1: :ut:bridge -- Kotlin/Native C API over the core (libfotozcore.so)","prs":1,"trunk":false,"kind":"design"},{"id":"m:main","branch":"main","title":"A change in ","agent":"you","agents":["you"],"ps":["asoc"],"n":1,"last":"2026-09-29T01:37Z","first":"2026-09-29T01:37Z","sub":"Rebuild the homepage as a stepped conveyor (desktop) and auto-advancing reel (mobile) (#28)","prs":0,"trunk":true,"kind":"build"}],"digest_since":"2026-10-04T18:30Z","agent_last":{"claude-opus":"2026-09-25","you":"2026-09-29","claude-other":"2026-09-30","claude-sonnet":"2026-10-06","claude-fable":"2026-10-06","codex":"2026-10-03","named":"2026-09-30"}};

// Sample content, derived from a real workspace with every name replaced (scan/sample.js).
window.TRACKER_SEED = {
 "tracks": [
  [
   "build",
   "Build"
  ],
  [
   "design",
   "Design"
  ],
  [
   "research",
   "Research"
  ],
  [
   "release",
   "Release"
  ],
  [
   "publish",
   "Publish"
  ],
  [
   "admin",
   "Admin and IP"
  ]
 ],
 "tasks": [
  {
   "id": "g-spec",
   "kind": "gate",
   "title": "Fix the build for Alder",
   "p": "p1",
   "lane": "release",
   "status": "ready",
   "agent": "you",
   "owner": "you",
   "plan": true
  },
  {
   "id": "g-porting",
   "kind": "gate",
   "title": "Review the draft for Elder 2",
   "p": "p33",
   "lane": "admin",
   "status": "ready",
   "agent": "you",
   "owner": "you",
   "real": true,
   "also": [
    "p1",
    "p8",
    "p9",
    "p14",
    "p3",
    "p31"
   ]
  },
  {
   "id": "g-crash",
   "kind": "gate",
   "title": "Ship the beta for Elder 2",
   "p": "p33",
   "lane": "release",
   "status": "ready",
   "agent": "you",
   "owner": "you",
   "real": true,
   "stalled": "13 wk",
   "also": [
    "p12",
    "p10"
   ]
  },
  {
   "id": "g-privacy",
   "kind": "gate",
   "title": "Measure the baseline for Juniper",
   "p": "p10",
   "lane": "admin",
   "status": "ready",
   "agent": "you",
   "owner": "you",
   "plan": true
  },
  {
   "id": "g-endorse",
   "kind": "gate",
   "title": "Answer the reviewers for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "ready",
   "agent": "you",
   "owner": "you",
   "plan": true
  },
  {
   "id": "g-a1",
   "kind": "gate",
   "title": "Record the demo for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "doing",
   "agent": "you",
   "owner": "you",
   "real": true
  },
  {
   "id": "g-wear",
   "kind": "gate",
   "title": "Carve out the module for Aspen",
   "p": "p26",
   "lane": "release",
   "status": "doing",
   "agent": "you",
   "owner": "testers",
   "plan": true
  },
  {
   "id": "g-glyphs",
   "kind": "gate",
   "title": "Port the screen for Damson 2",
   "p": "p32",
   "lane": "design",
   "status": "doing",
   "agent": "you",
   "owner": "you",
   "real": true
  },
  {
   "id": "g-refs",
   "kind": "gate",
   "title": "Tune the model for Birch 2",
   "p": "p30",
   "lane": "admin",
   "status": "ready",
   "agent": "you",
   "owner": "you"
  },
  {
   "id": "g-pay",
   "kind": "gate",
   "title": "Write the brief for Birch",
   "p": "p2",
   "lane": "admin",
   "status": "backlog",
   "agent": "you",
   "owner": "you"
  },
  {
   "id": "g-aarso",
   "kind": "gate",
   "title": "Fix the build for Ginkgo",
   "p": "p7",
   "lane": "research",
   "status": "backlog",
   "agent": "you",
   "owner": "you",
   "stalled": "11 wk",
   "real": true
  },
  {
   "id": "g-mw75",
   "kind": "gate",
   "title": "Review the draft for Tamarind",
   "p": "p20",
   "lane": "build",
   "status": "backlog",
   "agent": "you",
   "owner": "you",
   "real": true
  },
  {
   "id": "t-ci",
   "title": "Ship the beta for Alder",
   "p": "p1",
   "lane": "build",
   "status": "review",
   "agent": "claude-fable",
   "real": true,
   "also": [
    "p8",
    "p33",
    "p31"
   ]
  },
  {
   "id": "t-merge",
   "title": "Measure the baseline for Alder",
   "p": "p1",
   "lane": "build",
   "status": "backlog",
   "agent": "claude-opus",
   "by": [
    "t-ci"
   ]
  },
  {
   "id": "t-reveal",
   "title": "Answer the reviewers for Alder",
   "p": "p1",
   "lane": "publish",
   "status": "ready",
   "agent": "you",
   "plan": true
  },
  {
   "id": "t-fapp",
   "title": "Record the demo for Hazel 2",
   "p": "p36",
   "lane": "publish",
   "status": "ready",
   "agent": "claude-sonnet",
   "plan": true
  },
  {
   "id": "t-fdev",
   "title": "Carve out the module for Hazel 2",
   "p": "p36",
   "lane": "publish",
   "status": "backlog",
   "agent": "claude-sonnet",
   "plan": true,
   "by": [
    "g-spec"
   ]
  },
  {
   "id": "t-asocdev",
   "title": "Port the screen for Hazel 2",
   "p": "p36",
   "lane": "publish",
   "status": "backlog",
   "agent": "claude-sonnet",
   "plan": true
  },
  {
   "id": "t-smoke",
   "title": "Tune the model for Alder",
   "p": "p1",
   "lane": "release",
   "status": "backlog",
   "agent": "you",
   "by": [
    "t-merge"
   ]
  },
  {
   "id": "t-carve",
   "title": "Write the brief for Birch",
   "p": "p2",
   "lane": "build",
   "status": "backlog",
   "agent": "claude-opus",
   "by": [
    "t-merge"
   ],
   "stalled": "9 wk"
  },
  {
   "id": "t-unlock",
   "title": "Fix the build for Birch",
   "p": "p2",
   "lane": "release",
   "status": "backlog",
   "agent": "claude-sonnet",
   "by": [
    "g-pay",
    "t-carve"
   ]
  },
  {
   "id": "t-inrts",
   "title": "Review the draft for Zelkova",
   "p": "p25",
   "lane": "build",
   "status": "backlog",
   "agent": "codex",
   "by": [
    "t-smoke"
   ]
  },
  {
   "id": "t-fylz-qml",
   "title": "Ship the beta for Hazel",
   "p": "p8",
   "lane": "build",
   "status": "doing",
   "agent": "claude-sonnet",
   "real": true
  },
  {
   "id": "t-fotoz-ut",
   "title": "Measure the baseline for Ilex",
   "p": "p9",
   "lane": "build",
   "status": "doing",
   "agent": "claude-sonnet",
   "real": true
  },
  {
   "id": "t-alloy",
   "title": "Answer the reviewers for Nutmeg",
   "p": "p14",
   "lane": "build",
   "status": "doing",
   "agent": "codex",
   "real": true
  },
  {
   "id": "t-asom",
   "title": "Record the demo for Cedar",
   "p": "p3",
   "lane": "build",
   "status": "doing",
   "agent": "claude-sonnet",
   "real": true
  },
  {
   "id": "t-devpass",
   "title": "Carve out the module for Hazel",
   "p": "p8",
   "lane": "release",
   "status": "backlog",
   "agent": "you",
   "by": [
    "t-fylz-qml",
    "t-fotoz-ut"
   ],
   "also": [
    "p9"
   ]
  },
  {
   "id": "t-tw-p12",
   "title": "Port the screen for Olive",
   "p": "p15",
   "lane": "build",
   "status": "ready",
   "agent": "claude-sonnet"
  },
  {
   "id": "t-ebbflow",
   "title": "Tune the model for Sorbus",
   "p": "p19",
   "lane": "build",
   "status": "backlog",
   "agent": "claude-opus",
   "by": [
    "g-mw75"
   ]
  },
  {
   "id": "t-signal",
   "title": "Write the brief for Ginkgo 2",
   "p": "p35",
   "lane": "build",
   "status": "backlog",
   "agent": "claude-sonnet",
   "by": [
    "g-mw75"
   ]
  },
  {
   "id": "t-eegpath",
   "title": "Fix the build for Rowan",
   "p": "p18",
   "lane": "research",
   "status": "ready",
   "agent": "you",
   "stalled": "5 wk",
   "real": true
  },
  {
   "id": "t-index",
   "title": "Review the draft for Ginkgo 2",
   "p": "p35",
   "lane": "build",
   "status": "doing",
   "agent": "claude-opus"
  },
  {
   "id": "t-projects",
   "title": "Ship the beta for Ginkgo 2",
   "p": "p35",
   "lane": "build",
   "status": "ready",
   "agent": "claude-sonnet"
  },
  {
   "id": "t-nudge",
   "title": "Measure the baseline for Ginkgo 2",
   "p": "p35",
   "lane": "build",
   "status": "backlog",
   "agent": "claude-sonnet",
   "by": [
    "t-projects"
   ]
  },
  {
   "id": "t-chakra",
   "title": "Answer the reviewers for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you",
   "by": [
    "g-a1"
   ],
   "slipped": "from August",
   "real": true
  },
  {
   "id": "t-preprint",
   "title": "Record the demo for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you",
   "by": [
    "t-chakra",
    "g-endorse"
   ],
   "plan": true
  },
  {
   "id": "t-noema",
   "title": "Carve out the module for Birch 2",
   "p": "p30",
   "lane": "publish",
   "status": "backlog",
   "agent": "you",
   "by": [
    "g-a1"
   ],
   "plan": true
  },
  {
   "id": "t-pudding",
   "title": "Port the screen for Birch 2",
   "p": "p30",
   "lane": "publish",
   "status": "backlog",
   "agent": "you",
   "plan": true
  },
  {
   "id": "t-oii-prop",
   "title": "Tune the model for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "ready",
   "agent": "you"
  },
  {
   "id": "t-oii-ps",
   "title": "Write the brief for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you"
  },
  {
   "id": "t-oii-work",
   "title": "Fix the build for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you"
  },
  {
   "id": "t-dis",
   "title": "Review the draft for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you",
   "plan": true
  },
  {
   "id": "t-chi",
   "title": "Ship the beta for Birch 2",
   "p": "p30",
   "lane": "research",
   "status": "backlog",
   "agent": "you",
   "by": [
    "t-preprint"
   ],
   "plan": true
  },
  {
   "id": "t-so1",
   "title": "Measure the baseline for Walnut",
   "p": "p23",
   "lane": "publish",
   "status": "review",
   "agent": "you",
   "plan": true
  },
  {
   "id": "t-m1",
   "title": "Answer the reviewers for Walnut",
   "p": "p23",
   "lane": "publish",
   "status": "ready",
   "agent": "you",
   "plan": true
  },
  {
   "id": "t-deco",
   "title": "Record the demo for Damson 2",
   "p": "p32",
   "lane": "release",
   "status": "backlog",
   "agent": "you",
   "by": [
    "g-glyphs"
   ]
  },
  {
   "id": "t-watch-prod",
   "title": "Carve out the module for Aspen",
   "p": "p26",
   "lane": "release",
   "status": "backlog",
   "agent": "you",
   "by": [
    "g-wear"
   ],
   "plan": true
  },
  {
   "id": "d-asoc",
   "title": "Port the screen for Hazel 2",
   "p": "p36",
   "lane": "publish",
   "status": "done",
   "agent": "you",
   "real": true,
   "at": "2026-09-29"
  },
  {
   "id": "d-tw",
   "title": "Tune the model for Olive",
   "p": "p15",
   "lane": "build",
   "status": "done",
   "agent": "you",
   "real": true,
   "at": "2026-09-26"
  },
  {
   "id": "d-fotoz",
   "title": "Write the brief for Ilex",
   "p": "p9",
   "lane": "build",
   "status": "done",
   "agent": "you",
   "real": true,
   "at": "2026-09-24"
  },
  {
   "id": "d-fylz-ops",
   "title": "Fix the build for Hazel",
   "p": "p8",
   "lane": "build",
   "status": "done",
   "agent": "claude-sonnet",
   "real": true,
   "at": "2026-09-30"
  },
  {
   "id": "d-fotoz-c",
   "title": "Review the draft for Ilex",
   "p": "p9",
   "lane": "build",
   "status": "done",
   "agent": "claude-sonnet",
   "real": true,
   "at": "2026-09-30"
  },
  {
   "id": "d-launch",
   "title": "Ship the beta for Walnut",
   "p": "p23",
   "lane": "release",
   "status": "done",
   "agent": "you",
   "real": true,
   "at": "2026-10-05",
   "also": [
    "p10",
    "p11"
   ]
  }
 ],
 "schedule": [
  {
   "id": "s-oii",
   "title": "Deadline 1",
   "lane": "research",
   "at": "2027-01-07T12:00:00Z",
   "hard": true,
   "committed": true,
   "p": "p30",
   "where": "Somewhere",
   "ladder": [
    42,
    28,
    14,
    7,
    3,
    2,
    1
   ],
   "early": 2,
   "plan": true,
   "send": [
    [
     "Research proposal, 2,500 words",
     "t-oii-prop"
    ],
    [
     "Personal statement, 500 words",
     "t-oii-ps"
    ],
    [
     "Written work, 2,000 words",
     "t-oii-work"
    ],
    [
     "Three referees confirmed",
     "g-refs"
    ],
    [
     "Official transcripts",
     null
    ],
    [
     "Fee, £20",
     null
    ]
   ],
   "by": [
    "t-oii-prop",
    "t-oii-ps",
    "t-oii-work",
    "g-refs"
   ],
   "note": "What this date is for."
  },
  {
   "id": "s-dis-a",
   "title": "Deadline 2",
   "lane": "research",
   "at": "2027-01-12T11:59:00Z",
   "hard": true,
   "committed": true,
   "p": "p30",
   "where": "Somewhere",
   "ladder": [
    21,
    7,
    2
   ],
   "plan": true,
   "send": [
    [
     "Title and abstract",
     "t-dis"
    ]
   ],
   "by": [
    "t-dis"
   ]
  },
  {
   "id": "s-dis-f",
   "title": "Deadline 3",
   "lane": "research",
   "at": "2027-01-19T11:59:00Z",
   "hard": true,
   "committed": true,
   "p": "p30",
   "where": "Somewhere",
   "ladder": [
    7,
    2
   ],
   "plan": true,
   "send": [
    [
     "Pictorial, 12 pages at most",
     "t-dis"
    ]
   ],
   "by": [
    "s-dis-a"
   ]
  },
  {
   "id": "s-chi",
   "title": "Deadline 4",
   "lane": "research",
   "at": "2027-01-22T11:59:00Z",
   "hard": true,
   "committed": true,
   "p": "p30",
   "where": "Somewhere",
   "ladder": [
    14,
    7,
    2
   ],
   "plan": true,
   "send": [
    [
     "Poster paper, 4 pages",
     "t-chi"
    ]
   ],
   "by": [
    "t-chi"
   ]
  },
  {
   "id": "s-iui",
   "title": "Deadline 5",
   "lane": "research",
   "at": "2026-11-10T11:59:00Z",
   "hard": true,
   "committed": false,
   "p": "p1",
   "where": "Somewhere",
   "ladder": [
    7
   ],
   "plan": true
  },
  {
   "id": "s-chakra",
   "title": "Milestone 6",
   "lane": "research",
   "at": "2026-10-23T12:30:00Z",
   "p": "p30",
   "ladder": [
    7,
    2
   ],
   "plan": true,
   "by": [
    "t-chakra"
   ]
  },
  {
   "id": "s-preprint",
   "title": "Milestone 7",
   "lane": "research",
   "at": "2026-11-19T12:30:00Z",
   "p": "p30",
   "ladder": [
    7,
    2
   ],
   "plan": true,
   "by": [
    "t-preprint"
   ],
   "note": "What this date is for."
  },
  {
   "id": "s-reveal",
   "title": "Milestone 8",
   "lane": "publish",
   "at": "2026-10-12T02:30:00Z",
   "p": "p1",
   "ladder": [
    2,
    1
   ],
   "plan": true,
   "send": [
    [
     "Code and spec public and findable",
     "g-spec"
    ],
    [
     "The post, link in the first comment",
     "t-reveal"
    ]
   ],
   "by": [
    "g-spec",
    "t-reveal"
   ]
  },
  {
   "id": "s-noema",
   "title": "Milestone 9",
   "lane": "publish",
   "at": "2026-11-30T04:30:00Z",
   "p": "p30",
   "ladder": [
    14,
    7,
    2
   ],
   "plan": true,
   "where": "Somewhere",
   "send": [
    [
     "Full draft, about 3,500 words",
     "t-noema"
    ]
   ],
   "by": [
    "t-noema"
   ]
  },
  {
   "id": "s-pudding",
   "title": "Milestone 10",
   "lane": "publish",
   "at": "2026-10-30T04:30:00Z",
   "p": "p30",
   "ladder": [
    2
   ],
   "plan": true,
   "by": [
    "t-pudding"
   ]
  },
  {
   "id": "r-so1",
   "title": "Milestone 11",
   "lane": "publish",
   "at": "2026-10-08T04:30:00Z",
   "p": "p23",
   "minor": "S",
   "plan": true,
   "by": [
    "t-so1"
   ],
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m1",
   "title": "Milestone 12",
   "lane": "publish",
   "at": "2026-10-13T04:30:00Z",
   "p": "p23",
   "minor": "M",
   "plan": true,
   "by": [
    "t-m1"
   ],
   "ladder": [
    1
   ]
  },
  {
   "id": "r-so2",
   "title": "Milestone 13",
   "lane": "publish",
   "at": "2026-10-22T04:30:00Z",
   "p": "p1",
   "minor": "S",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m2",
   "title": "Milestone 14",
   "lane": "publish",
   "at": "2026-10-27T04:30:00Z",
   "p": "p2",
   "minor": "M",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-n1",
   "title": "Milestone 15",
   "lane": "publish",
   "at": "2026-10-29T02:30:00Z",
   "p": "p30",
   "minor": "N",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-so3",
   "title": "Milestone 16",
   "lane": "publish",
   "at": "2026-11-05T04:30:00Z",
   "p": "p10",
   "minor": "S",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m3",
   "title": "Milestone 17",
   "lane": "publish",
   "at": "2026-11-10T04:30:00Z",
   "p": "p32",
   "minor": "M",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-so4",
   "title": "Milestone 18",
   "lane": "publish",
   "at": "2026-11-19T04:30:00Z",
   "p": "p1",
   "minor": "S",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m4",
   "title": "Milestone 19",
   "lane": "publish",
   "at": "2026-11-24T04:30:00Z",
   "p": "p1",
   "minor": "M",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-n2",
   "title": "Milestone 20",
   "lane": "publish",
   "at": "2026-11-26T02:30:00Z",
   "p": "p8",
   "minor": "N",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-so5",
   "title": "Milestone 21",
   "lane": "publish",
   "at": "2026-12-03T04:30:00Z",
   "p": "p3",
   "minor": "S",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m5",
   "title": "Milestone 22",
   "lane": "publish",
   "at": "2026-12-08T04:30:00Z",
   "p": "p23",
   "minor": "M",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-so6",
   "title": "Milestone 23",
   "lane": "publish",
   "at": "2026-12-17T04:30:00Z",
   "p": "p35",
   "minor": "S",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-n3",
   "title": "Milestone 24",
   "lane": "publish",
   "at": "2026-12-17T02:30:00Z",
   "p": "p35",
   "minor": "N",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "r-m6",
   "title": "Milestone 25",
   "lane": "publish",
   "at": "2026-12-22T04:30:00Z",
   "p": "p35",
   "minor": "M",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "s-featuring",
   "title": "Milestone 26",
   "lane": "release",
   "at": "2026-10-09T06:30:00Z",
   "p": "p23",
   "plan": true,
   "ladder": [
    1
   ]
  },
  {
   "id": "s-fapp",
   "title": "Milestone 27",
   "lane": "release",
   "at": "2026-10-16T12:30:00Z",
   "p": "p36",
   "plan": true,
   "ladder": [
    3
   ],
   "by": [
    "t-fapp"
   ]
  },
  {
   "id": "s-wear-track",
   "title": "Milestone 28",
   "lane": "release",
   "at": "2026-10-15T06:30:00Z",
   "p": "p26",
   "plan": true,
   "ladder": [
    2
   ],
   "by": [
    "g-wear"
   ]
  },
  {
   "id": "s-fdev",
   "title": "Milestone 29",
   "lane": "release",
   "at": "2026-10-23T12:30:00Z",
   "p": "p36",
   "plan": true,
   "ladder": [
    3
   ],
   "by": [
    "t-fdev"
   ]
  },
  {
   "id": "s-wear-prod",
   "title": "Milestone 30",
   "lane": "release",
   "at": "2026-10-30T06:30:00Z",
   "p": "p26",
   "plan": true,
   "ladder": [
    7,
    1
   ],
   "note": "What this date is for.",
   "by": [
    "s-wear-track",
    "t-watch-prod"
   ]
  },
  {
   "id": "s-asocdev",
   "title": "Milestone 31",
   "lane": "release",
   "at": "2026-10-30T12:30:00Z",
   "p": "p36",
   "plan": true,
   "ladder": [
    3
   ],
   "by": [
    "t-asocdev"
   ]
  },
  {
   "id": "s-deco",
   "title": "Milestone 32",
   "lane": "release",
   "at": "2026-12-15T12:30:00Z",
   "p": "p32",
   "ladder": [
    7
   ],
   "by": [
    "t-deco"
   ]
  }
 ],
 "pulse": {
  "days": [
   1,
   3,
   5
  ],
  "hourIst": 8,
  "from": "2026-10-07",
  "to": "2026-12-21",
  "off": [
   "2026-11-06"
  ],
  "lightFrom": "2026-12-21"
 },
 "undated": [
  [
   "A launch on its own clock",
   "Undated on purpose.",
   "p1"
  ]
 ],
 "sprint": {
  "from": "2026-10-06",
  "to": "2026-12-31",
  "label": "A sprint, about twelve hours a week"
 },
 "pages": {},
 "repoOwner": "",
 "aliases": {},
 "ambitions": {
  "p1": "What Alder is for, in a sentence or two, as the owner wrote it.",
  "p2": "What Birch is for, in a sentence or two, as the owner wrote it.",
  "p3": "What Cedar is for, in a sentence or two, as the owner wrote it.",
  "p4": "What Damson is for, in a sentence or two, as the owner wrote it.",
  "p5": "What Elder is for, in a sentence or two, as the owner wrote it.",
  "p6": "What Fig is for, in a sentence or two, as the owner wrote it.",
  "p8": "What Hazel is for, in a sentence or two, as the owner wrote it.",
  "p9": "What Ilex is for, in a sentence or two, as the owner wrote it.",
  "p10": "What Juniper is for, in a sentence or two, as the owner wrote it.",
  "p11": "What Katsura is for, in a sentence or two, as the owner wrote it.",
  "p12": "What Larch is for, in a sentence or two, as the owner wrote it.",
  "p14": "What Nutmeg is for, in a sentence or two, as the owner wrote it.",
  "p15": "What Olive is for, in a sentence or two, as the owner wrote it.",
  "p16": "What Pine is for, in a sentence or two, as the owner wrote it.",
  "p17": "What Quince is for, in a sentence or two, as the owner wrote it.",
  "p18": "What Rowan is for, in a sentence or two, as the owner wrote it.",
  "p19": "What Sorbus is for, in a sentence or two, as the owner wrote it.",
  "p20": "What Tamarind is for, in a sentence or two, as the owner wrote it.",
  "p21": "What Umbrella is for, in a sentence or two, as the owner wrote it.",
  "p22": "What Vine is for, in a sentence or two, as the owner wrote it.",
  "p23": "What Walnut is for, in a sentence or two, as the owner wrote it.",
  "p24": "What Yew is for, in a sentence or two, as the owner wrote it.",
  "p26": "What Aspen is for, in a sentence or two, as the owner wrote it.",
  "p27": "What Beech is for, in a sentence or two, as the owner wrote it.",
  "p28": "What Cypress is for, in a sentence or two, as the owner wrote it.",
  "p30": "What Birch 2 is for, in a sentence or two, as the owner wrote it.",
  "p31": "What Cedar 2 is for, in a sentence or two, as the owner wrote it.",
  "p32": "What Damson 2 is for, in a sentence or two, as the owner wrote it.",
  "p33": "What Elder 2 is for, in a sentence or two, as the owner wrote it.",
  "p35": "What Ginkgo 2 is for, in a sentence or two, as the owner wrote it.",
  "p36": "What Hazel 2 is for, in a sentence or two, as the owner wrote it.",
  "p37": "What Ilex 2 is for, in a sentence or two, as the owner wrote it.",
  "p7": "What Ginkgo is for, in a sentence or two, as the owner wrote it."
 },
 "earlier": "Three apps went live earlier this year",
 "chains": [
  "s-reveal",
  "s-oii",
  "s-chi",
  "s-wear-prod",
  "t-unlock",
  "t-inrts",
  "t-signal",
  "s-deco",
  "t-ebbflow",
  "t-preprint"
 ],
 "notes": [
  {
   "id": "n1",
   "text": "A thought about , kept at the hour it came.",
   "tag": "protocol",
   "pin": true,
   "at": "2026-09-28"
  },
  {
   "id": "n2",
   "text": "A thought about , kept at the hour it came.",
   "tag": "hyle",
   "pin": true,
   "at": "2026-10-05"
  },
  {
   "id": "n3",
   "text": "A thought about , kept at the hour it came.",
   "tag": "camera",
   "pin": true,
   "at": "2026-09-24"
  },
  {
   "id": "n4",
   "text": "A thought about , kept at the hour it came.",
   "tag": "hyle",
   "at": "2026-10-06"
  },
  {
   "id": "n5",
   "text": "A thought about , kept at the hour it came.",
   "tag": "idea",
   "at": "2026-09-21"
  },
  {
   "id": "n6",
   "text": "A thought about , kept at the hour it came.",
   "tag": "car",
   "at": "2026-09-27"
  },
  {
   "id": "n7",
   "text": "A thought about , kept at the hour it came.",
   "tag": "runout",
   "at": "2026-08-09"
  },
  {
   "id": "n8",
   "text": "A thought about , kept at the hour it came.",
   "tag": "wallpapers",
   "at": "2026-09-06"
  },
  {
   "id": "n9",
   "text": "A thought about , kept at the hour it came.",
   "tag": "idea",
   "at": "2026-07-02"
  }
 ],
 "completion": [
  {
   "p": "p1",
   "label": "Launch checklist",
   "v": 0.74
  },
  {
   "p": "p15",
   "label": "Phase 11 of 16",
   "v": 0.69
  },
  {
   "p": "p8",
   "label": "Milestone 13 of 19",
   "v": 0.68
  },
  {
   "p": "p9",
   "label": "Work package 8 of 13",
   "v": 0.61
  },
  {
   "p": "p14",
   "label": "MVP",
   "v": 0.46
  },
  {
   "p": "p30",
   "label": "Sprint 4 of 9",
   "v": 0.44
  }
 ],
 "throughput": {
  "opened": [
   9,
   12,
   7,
   14,
   11,
   16,
   9,
   12
  ],
  "closed": [
   6,
   9,
   8,
   11,
   12,
   13,
   10,
   11
  ],
  "cycleDays": 3.4
 },
 "sounds": [
  {
   "id": "brown",
   "name": "A sound",
   "kind": "gen",
   "median": 41,
   "n": 9
  },
  {
   "id": "rain",
   "name": "A sound",
   "kind": "gen",
   "median": 36,
   "n": 6
  },
  {
   "id": "drone",
   "name": "A sound",
   "kind": "gen",
   "median": 33,
   "n": 5
  },
  {
   "id": "pink",
   "name": "A sound",
   "kind": "gen",
   "median": 30,
   "n": 4
  },
  {
   "id": "none",
   "name": "A sound",
   "kind": "none",
   "median": 27,
   "n": 8
  }
 ],
 "blocks": [
  [
   9.6,
   46
  ],
  [
   11.2,
   52
  ],
  [
   14.4,
   38
  ],
  [
   20.9,
   48
  ],
  [
   22,
   44
  ]
 ],
 "agentRoles": {
  "you": "design, decisions, device checks",
  "claude-sonnet": "builder",
  "claude-opus": "architect, builder",
  "claude-fable": "builder, reviewer",
  "claude-other": "builder",
  "codex": "builder",
  "named": "orch, builder, river build"
 }
};

/* Your workspace, loaded before the page reads its data. If you have loaded your own scan (and, optionally, your own content)
   under Settings > Data, or from the first-run sheet, it is kept in this browser (localStorage) and used in place of what the
   page was built with. Nothing is sent anywhere; "Back to the built-in data" removes it. The page only ever parses JSON from
   a file you load; it does not run it. */
(function () {
  'use strict';
  try {
    var raw = localStorage.getItem('tracker.userdata');
    if (!raw) return;
    var u = JSON.parse(raw);
    if (u && u.graph && Array.isArray(u.graph.projects) && Array.isArray(u.graph.clusters)) {
      window.TRACKER_GRAPH = u.graph;
      if (u.seed && typeof u.seed === 'object') window.TRACKER_SEED = u.seed;
      window.ORRERY_USER = { at: u.at || '', files: u.files || [] };
    }
  } catch (e) { /* storage can be blocked; the built-in data stands */ }
})();

/* core: helpers, state, the entity graph, the lens */
(function () {
  'use strict';
  var G = window.TRACKER_GRAPH, SEED = window.TRACKER_SEED;
  var T = window.T = { G: G, SEED: SEED };

  // ---------------------------------------------------------------- dom
  T.$ = function (s, r) { return (r || document).querySelector(s); };
  T.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function add(parent, kid) {
    if (kid == null || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { add(parent, k); }); return; }
    parent.appendChild(typeof kid === 'object' ? kid : document.createTextNode(String(kid)));
  }
  function apply(e, attrs, ns) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') { if (ns) e.setAttribute('class', v); else e.className = v; }
      else if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;            // only ever our own markup
      else if (k === 'on') Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
      else if (k === 'data') Object.keys(v).forEach(function (d) { e.setAttribute('data-' + d, v[d]); });
      else if (k === 'style') Object.keys(v).forEach(function (p) { e.style.setProperty(p, v[p]); });
      else e.setAttribute(k, v === true ? '' : v);
    });
  }
  // canvas pixel ratio: the screen's own, never below 1.5 so a 1x screen is drawn at 1.5x and scaled down smooth, never above 3
  T.pxr = function () { return Math.min(3, Math.max(1.5, window.devicePixelRatio || 1)); };
  T.el = function (tag, attrs) {
    var e = document.createElement(tag);
    apply(e, attrs, false);
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  };
  T.sv = function (tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    apply(e, attrs, true);
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  };
  T.clear = function (n) { while (n.firstChild) n.removeChild(n.firstChild); return n; };

  // ---------------------------------------------------------------- format
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  T.MON = MON; T.DAY = DAY; T.MONL = MONL;
  T.int = function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  T.pct = function (x) { return Math.round(x * 100) + '%'; };
  T.dm = function (d) { d = new Date(d); return d.getDate() + ' ' + MON[d.getMonth()]; };
  T.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  T.hm = function (d) { d = new Date(d); return T.pad(d.getHours()) + ':' + T.pad(d.getMinutes()); };
  T.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
  T.list = function (arr, max) {
    if (arr.length <= max) return arr.join(', ');
    return arr.slice(0, max).join(', ') + ' and ' + (arr.length - max) + ' more';
  };
  // countdown parts for a target time
  T.left = function (at) {
    var ms = new Date(at).getTime() - Date.now(), late = ms < 0;
    ms = Math.abs(ms);
    var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return { late: late, d: d, h: h, m: m, s: s, ms: ms };
  };
  // how long ago, short: 40m, 5h, 3d, 6w
  T.ago = function (at) {
    var ms = Date.now() - new Date(at).getTime(), m = Math.max(1, Math.round(ms / 6e4));
    if (m < 60) return m + 'm';
    var h = Math.round(m / 60);
    if (h < 36) return h + 'h';
    var d = Math.round(h / 24);
    return d < 21 ? d + 'd' : Math.round(d / 7) + 'w';
  };
  T.dayTime = function (at) { var d = new Date(at); return DAY[d.getDay()].slice(0, 3) + ' ' + T.dm(d) + ', ' + T.hm(d); };
  T.leftShort = function (at) {
    var c = T.left(at);
    var t = c.d >= 2 ? c.d + 'd' : c.d === 1 ? '1d ' + c.h + 'h' : c.h >= 1 ? c.h + 'h ' + c.m + 'm' : c.m + 'm';
    return c.late ? t + ' ago' : 'in ' + t;
  };
  // a ticking countdown element: 92d 15:37:21
  T.countdown = function (at) {
    var e = T.el('span', { class: 'cd', data: { at: at } });
    T.tick(e);
    return e;
  };
  T.tick = function (e) {
    var c = T.left(e.getAttribute('data-at'));
    T.clear(e);
    if (c.late) { e.appendChild(T.el('i', null, 'passed ')); }
    e.appendChild(T.el('b', null, String(c.d)));
    e.appendChild(T.el('i', null, 'd '));
    e.appendChild(T.el('b', null, T.pad(c.h) + ':' + T.pad(c.m) + ':' + T.pad(c.s)));
  };

  // ---------------------------------------------------------------- state
  var S = T.S = {
    mode: 'pano', view: 'today', lens: null, hover: null,
    layers: { n: true, a: true, f: true, l: true, t: true, s: true },
    sizeBy: 'activity', liveDerived: false
  };
  var subs = {};
  T.on = function (ev, fn) { (subs[ev] = subs[ev] || []).push(fn); };
  T.emit = function (ev, arg) { (subs[ev] || []).forEach(function (fn) { fn(arg); }); };
  T.store = {
    get: function (k, fb) { try { var v = localStorage.getItem('tracker.' + k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set: function (k, v) { try { localStorage.setItem('tracker.' + k, JSON.stringify(v)); } catch (e) { /* storage is a convenience only */ } },
    del: function (k) { try { localStorage.removeItem('tracker.' + k); } catch (e) { /* ignore */ } }
  };

  // ---------------------------------------------------------------- entities and links
  var E = T.E = new Map();
  var P = T.P = new Map();
  var BAND = T.BAND = { p: 'Projects', n: 'Kinds of work', a: 'Agents', f: 'Platforms', l: 'Languages', t: 'Libraries and tools', s: 'Shared' };
  var clusterName = {};
  G.clusters.forEach(function (c) { clusterName[c[0]] = c[1]; E.set('c:' + c[0], { id: 'c:' + c[0], band: 'c', name: c[1], key: c[0] }); });
  T.clusterName = clusterName;
  G.projects.forEach(function (p) { P.set(p.id, p); E.set('p:' + p.id, { id: 'p:' + p.id, band: 'p', name: p.name, p: p }); });
  G.lanes.forEach(function (l) { E.set('n:' + l[0], { id: 'n:' + l[0], band: 'n', name: l[1], key: l[0] }); });
  G.agents.forEach(function (a) { E.set('a:' + a.id, { id: 'a:' + a.id, band: 'a', name: a.name, kind: a.kind, key: a.id, commits: a.commits }); });
  G.langs.forEach(function (l) { E.set('l:' + l, { id: 'l:' + l, band: 'l', name: l }); });
  G.tech.forEach(function (t) { E.set('t:' + t, { id: 't:' + t, band: 't', name: t }); });
  G.shared.forEach(function (s) { E.set('s:' + s.id, { id: 's:' + s.id, band: 's', name: s.name, home: s.home, key: s.id }); });

  // ---------------------------------------------------------------- platforms: where each project runs or ships
  // Read from what each project is built with, so the scan decides, not a list kept by hand. A release recorded on
  // the board counts too: an app that went live on Play is on Play. Each kind has a plain icon; a company's own mark
  // can replace it in the build, from a file in the repo.
  function uses(p, names) { return (p.tech || []).some(function (t) { return names.indexOf(t) >= 0; }); }
  function onlyWeb(p) {
    var ls = Object.keys(p.langs || {});
    return ls.length > 0 && ls.every(function (l) { return /^(JavaScript|TypeScript|HTML and CSS|GLSL)$/.test(l); });
  }
  var released = {};
  (SEED.tasks || []).forEach(function (t) {
    var m = /\blive on (Play)\b/i.exec(t.title || '');
    if (m && t.status === 'done') [t.p].concat(t.also || []).forEach(function (id) { (released[id] = released[id] || []).push('play'); });
  });
  var LIVE_WALLPAPER = /wallpaper/i;
  var PLATFORMS = T.PLATFORMS = [
    { id: 'android', name: 'Android', by: 'Google', icon: 'phone', rule: 'mostly Kotlin, or Jetpack Compose, Room, WorkManager, CameraX, ML Kit, Media3, Coil, Hilt, Play Billing, a WebView bridge, Capacitor or a Trusted Web Activity, or declared by you',
      test: function (p) { return uses(p, ['Jetpack Compose', 'Room', 'WorkManager', 'CameraX', 'ML Kit', 'Media3', 'Coil', 'Hilt', 'Play Billing', 'WebView bridge', 'Capacitor', 'Trusted Web Activity']) || LIVE_WALLPAPER.test(p.repo || '') || (p.langs || {}).Kotlin >= 0.5; } },
    { id: 'wearos', name: 'Wear OS', by: 'Google', icon: 'watch', rule: 'Watch Face Format', test: function (p) { return uses(p, ['Wear OS WFF']); } },
    { id: 'garmin', name: 'Garmin', by: 'Garmin', icon: 'watch', rule: 'Connect IQ, in Monkey C', test: function (p) { return uses(p, ['Connect IQ']) || !!(p.langs || {})['Monkey C']; } },
    { id: 'web', name: 'The web', by: '', icon: 'browser', rule: 'Vite, React, Astro, Next.js, Lit, Three.js, D3 or AntV G6, or nothing but web languages',
      test: function (p) { return uses(p, ['Vite', 'React', 'Astro', 'Next.js', 'Lit', 'Three.js', 'D3', 'AntV G6']) || (onlyWeb(p) && !LIVE_WALLPAPER.test(p.repo || '') && !uses(p, ['Figma Plugin API'])); } },
    { id: 'desktop', name: 'Desktop', by: '', icon: 'desktop', rule: 'Tauri, Compose Multiplatform, OrcaSlicer, or Bluetooth streaming with bleak',
      test: function (p) { return uses(p, ['Tauri', 'Compose Multiplatform', 'OrcaSlicer', 'bleak']); } },
    { id: 'play', name: 'Google Play', by: 'Google', icon: 'store', rule: 'Play Billing, or a release to Play recorded on the board',
      test: function (p) { return uses(p, ['Play Billing']) || (released[p.id] || []).indexOf('play') >= 0; } },
    { id: 'gfonts', name: 'Google Fonts', by: 'Google', icon: 'font', rule: 'a font made for the Google Fonts library (declared: a scan cannot tell)', test: function () { return false; } },
    { id: 'figma', name: 'Figma', by: 'Figma', icon: 'design', rule: 'the Figma Plugin API', test: function (p) { return uses(p, ['Figma Plugin API']); } },
    { id: 'vercel', name: 'Vercel', by: 'Vercel', icon: 'cloud', rule: 'a site deployed on Vercel', test: function (p) { return uses(p, ['Vercel']); } },
    { id: 'cloudflare', name: 'Cloudflare', by: 'Cloudflare', icon: 'cloud', rule: 'Cloudflare Workers', test: function (p) { return uses(p, ['Cloudflare Workers']); } },
    { id: 'actions', name: 'GitHub Actions', by: 'GitHub', icon: 'gear', rule: 'a workflow that runs on GitHub Actions', test: function (p) { return uses(p, ['GitHub Actions']); } }
  ];
  // where a scan cannot see it, the data says: SEED.platforms adds, SEED.platformsNot takes away; and what you set under
  // Settings, "Where each project runs" (T.store 'platforms'), is the last word and replaces the project's list
  var PLAT_KNOWN = SEED.platforms || {}, PLAT_NOT = SEED.platformsNot || {}, PLAT_SET = T.store.get('platforms', {}) || {};
  T.platformsInferred = {};
  G.projects.forEach(function (p) {
    var inferred = PLATFORMS.filter(function (f) { return (f.test(p) || (PLAT_KNOWN[p.id] || []).indexOf(f.id) >= 0) && (PLAT_NOT[p.id] || []).indexOf(f.id) < 0; }).map(function (f) { return f.id; });
    T.platformsInferred[p.id] = inferred;
    p.platforms = Array.isArray(PLAT_SET[p.id]) ? PLAT_SET[p.id].filter(function (id) { return PLATFORMS.some(function (f) { return f.id === id; }); }) : inferred;
  });
  PLATFORMS.forEach(function (f) {
    if (G.projects.some(function (p) { return p.platforms.indexOf(f.id) >= 0; }))
      E.set('f:' + f.id, { id: 'f:' + f.id, band: 'f', name: f.name, key: f.id, icon: f.icon, by: f.by, rule: f.rule });
  });

  var links = T.links = [];
  G.projects.forEach(function (p) {
    var a = 'p:' + p.id;
    Object.keys(p.langs).forEach(function (l) { links.push({ a: a, b: 'l:' + l, band: 'l', w: p.langs[l] }); });
    p.tech.forEach(function (t) { if (E.has('t:' + t)) links.push({ a: a, b: 't:' + t, band: 't', w: 1 }); });
    p.shared.forEach(function (s) { if (E.has('s:' + s)) links.push({ a: a, b: 's:' + s, band: 's', w: 1 }); });
    p.platforms.forEach(function (f) { if (E.has('f:' + f)) links.push({ a: a, b: 'f:' + f, band: 'f', w: 1 }); });
    Object.keys(p.agents).forEach(function (g) { if (E.has('a:' + g)) links.push({ a: a, b: 'a:' + g, band: 'a', w: p.agents[g] }); });
    var ls = G.lane_share[p.id] || {};
    Object.keys(ls).forEach(function (n) { links.push({ a: a, b: 'n:' + n, band: 'n', w: ls[n] }); });
  });
  var adj = T.adj = new Map();
  links.forEach(function (l) {
    if (!adj.has(l.a)) adj.set(l.a, []);
    if (!adj.has(l.b)) adj.set(l.b, []);
    adj.get(l.a).push(l); adj.get(l.b).push(l);
  });
  T.neighbours = function (id) {
    return (adj.get(id) || []).map(function (l) { return l.a === id ? l.b : l.a; });
  };

  // ---------------------------------------------------------------- lens
  // The lens is one entity. Everything on the page narrows to the projects that touch it.
  var lensSet = null;
  function computeLens() {
    var e = S.lens && E.get(S.lens);
    if (!e) { lensSet = null; return; }
    if (e.band === 'p') lensSet = new Set([e.p.id]);
    else if (e.band === 'c') lensSet = new Set(G.projects.filter(function (p) { return p.cluster === e.key; }).map(function (p) { return p.id; }));
    else lensSet = new Set(T.neighbours(e.id).map(function (id) { return id.slice(2); }));
  }
  T.lensProjects = function () { return lensSet; };
  T.inLens = function (pid) { return !lensSet || lensSet.has(pid); };
  T.taskInLens = function (t) {
    var e = S.lens && E.get(S.lens);
    if (!e) return true;
    if (e.band === 'a') return t.agent === e.key;
    return lensSet.has(t.p) || (t.also || []).some(function (p) { return lensSet.has(p); });
  };
  T.changeInLens = function (c) {
    var e = S.lens && E.get(S.lens);
    if (!e) return true;
    if (e.band === 'a') return c.agent === e.key;
    return c.repos.some(function (r) { return lensSet.has(r[0]); });
  };
  T.setLens = function (id) {
    S.lens = (id && S.lens !== id) ? id : null;
    computeLens();
    T.emit('lens');
  };
  T.setHover = function (id) {
    if (S.hover === id) return;
    S.hover = id;
    T.emit('hover');
  };

  // ---------------------------------------------------------------- descriptions (nucleus, tooltip, inspector)
  var totalCommits = G.totals.commits;
  T.describe = function (id) {
    var e = id && E.get(id), out = { title: '', kind: '', sub: '', rows: [] };
    if (!e) {
      out.title = 'All work';
      out.sub = G.projects.length + ' projects, ' + T.int(totalCommits) + ' commits';
      return out;
    }
    // every link of a non-project entity ends at a project
    function names() {
      var ls = (adj.get(id) || []).slice();
      ls.sort(function (x, y) { return y.w - x.w; });
      return ls.map(function (l) { return { e: E.get(l.a === id ? l.b : l.a), w: l.w }; });
    }
    out.title = e.name;
    if (e.band === 'p') {
      var p = e.p;
      out.kind = clusterName[p.cluster] + ', ' + p.state + ', ' + p.vis;
      out.sub = p.src === 'scan' ? T.int(p.commits) + ' commits since May' : 'from notes, not scanned';
      if (p.src === 'scan') out.rows.push(['Repo', p.repo + ', ' + T.plural(p.branches, 'branch', 'branches') + ', last commit ' + T.dm(p.last)]);
      if (p.src === 'scan' && T.recentCommits) out.rows.push(['Last four weeks', T.plural(T.recentCommits(p.id), 'commit')]);
      else out.rows.push(['Repo', p.repo + ', private. Shown as an outline until it is scanned.']);
      var lg = Object.keys(p.langs).map(function (l) { return l + ' ' + T.pct(p.langs[l]); });
      if (lg.length) out.rows.push(['Languages', lg.join(', ')]);
      if (p.tech.length) out.rows.push(['Libraries and tools', T.list(p.tech, 9)]);
      if (p.shared.length) out.rows.push(['Shared', p.shared.map(function (s) { var x = E.get('s:' + s); return x ? x.name : s; }).join(', ')]);
      if (p.platforms && p.platforms.length) out.rows.push(['Runs on', p.platforms.map(function (f) { var x = E.get('f:' + f); return x ? x.name : f; }).join(', ')]);
      var tot = 0; Object.keys(p.agents).forEach(function (a) { tot += p.agents[a]; });
      var ag = Object.keys(p.agents).sort(function (a, b) { return p.agents[b] - p.agents[a]; })
        .map(function (a) { return E.get('a:' + a).name + ' ' + T.pct(p.agents[a] / tot); });
      if (ag.length) out.rows.push(['Who committed', T.list(ag, 5)]);
      if (p.prs) out.rows.push(['Pull requests', p.prs + ', ' + p.prs_open + ' open']);
    } else if (e.band === 'c') {
      var ps = G.projects.filter(function (p) { return p.cluster === e.key; });
      out.kind = 'Group of projects';
      out.sub = T.plural(ps.length, 'project');
      out.rows.push(['Projects', ps.map(function (p) { return p.name; }).join(', ')]);
    } else if (e.band === 'a') {
      out.kind = e.kind === 'person' ? 'You' : 'Cloud agent';
      out.sub = T.int(e.commits) + ' commits, ' + T.pct(e.commits / totalCommits) + ' of all';
      out.rows.push(['Does', SEED.agentRoles[e.key] || '']);
      out.rows.push(['Most active in', T.list(names('p').slice(0, 8).map(function (x) { return x.e.name + ' ' + T.int(x.w); }), 8)]);
      if (e.key === 'codex') out.rows.push(['How it is known', 'Commits on codex/, agent/ and batch/ branches. Inferred from the branch name.']);
      if (e.key === 'named') out.rows.push(['Identities', Object.keys(G.totals.named).join(', ')]);
    } else {
      var pr = names('p');
      out.kind = e.band === 'l' ? 'Language' : e.band === 't' ? 'Library or tool' : e.band === 's' ? 'Shared across projects' : e.band === 'f' ? 'Platform' + (e.by ? ', from ' + e.by : '') : e.band === 'h' ? 'Hours of the day, from your commits' : 'Kind of work, read from commit messages';
      out.sub = e.band === 'f' ? T.plural(pr.length, 'project') + ' run or ship here' : e.band === 'h' ? T.int(e.you) + ' of your commits, ' + T.pct(e.you / Math.max(1, G.hours_ist.reduce(function (a, b) { return a + b; }, 0))) + '; ' + T.int(e.ag) + ' by agents' : 'used by ' + T.plural(pr.length, 'project');
      if (e.band === 'h') { out.rows.push(['Projects then', T.list(pr.map(function (x) { return x.e.name + ' ' + T.int(x.w); }), 8)]); out.rows.push(['How it is read', 'Each of your commits falls in one three-hour stretch of the day, by its author time in IST. Agents are not linked here; their band already says who.']); return out; }
      if (e.band === 's' && e.home && P.get(e.home)) out.rows.push(['Lives in', P.get(e.home).name]);
      out.rows.push(['Projects', T.list(pr.map(function (x) { return x.e.name; }), 14)]);
      if (e.band === 'f') out.rows.push(['How it is read', 'From ' + e.rule + '.']);
    }
    return out;
  };
  T.describeNode = function (id) {
    var d = T.describe(id), box = document.createDocumentFragment();
    box.appendChild(T.el('b', null, d.title));
    if (d.kind) box.appendChild(T.el('span', { class: 'v' }, d.kind));
    if (d.sub) box.appendChild(T.el('span', { class: 'v' }, T.el('strong', null, d.sub)));
    d.rows.forEach(function (r) {
      box.appendChild(T.el('span', { class: 'k' }, r[0]));
      box.appendChild(T.el('span', { class: 'v' }, r[1]));
    });
    return box;
  };

  // ---------------------------------------------------------------- tooltip and toast
  var tipEl;
  T.tip = {
    show: function (content, x, y) {
      tipEl = tipEl || T.$('#tip');
      T.clear(tipEl).appendChild(content);
      tipEl.hidden = false;
      var r = tipEl.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
      var left = x + 18, top = y + 18;
      if (left + r.width > vw - 12) left = x - r.width - 18;
      if (top + r.height > vh - 12) top = Math.max(12, y - r.height - 18);
      tipEl.style.left = Math.max(12, left) + 'px';
      tipEl.style.top = top + 'px';
    },
    hide: function () { if (tipEl) tipEl.hidden = true; }
  };
  var toastTimer;
  T.toast = function (text) {
    var t = T.$('#toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  };

  // ---------------------------------------------------------------- cells, from the shared kit (ASOC.cells)
  T.hash = ASOC.cells.hash; T.cellPts = ASOC.cells.pts; T.cell = ASOC.cells.cell; T.cellD = ASOC.cells.d; T.cellMark = ASOC.cells.mark;
  // an info mark: the explanation waits behind it, on hover or a tap
  T.info = function (text, label) {
    var b = T.el('button', { class: 'info', type: 'button', 'aria-label': label || 'About this', title: '' });
    b.appendChild(T.el('span', { 'aria-hidden': 'true' }, 'i'));
    function frag() { var f = document.createDocumentFragment(); f.appendChild(T.el('span', { class: 'v', style: { 'white-space': 'normal', 'max-width': '28rem', display: 'block' } }, text)); return f; }
    b.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') T.tip.show(frag(), ev.clientX, ev.clientY); });
    b.addEventListener('pointerleave', function () { T.tip.hide(); });
    b.addEventListener('focus', function () { var r = b.getBoundingClientRect(); T.tip.show(frag(), r.left, r.bottom); });
    b.addEventListener('blur', function () { T.tip.hide(); });
    b.addEventListener('click', function (ev) { ev.stopPropagation(); T.tip.hide(); if (T.openPop) T.openPop(b, function (pop) { pop.appendChild(T.el('p', { style: { margin: 0, color: 'var(--ink-2)', 'max-width': '26rem' } }, text)); }); if (T.sfx) T.sfx('tick'); });
    return b;
  };

  // glyphs
  T.agentGlyph = function (agentId, live) {
    var a = E.get('a:' + agentId), k = !a ? 'cloud' : a.kind === 'person' ? 'native' : a.key === 'named' ? 'named' : 'cloud';
    return T.el('i', { class: 'g ' + k + (live ? ' live' : ''), title: a ? a.name : agentId });
  };
  T.projectName = function (pid) { var p = P.get(pid); return p ? p.name : pid; };
})();

/* sfx: the interface tones, from the shared kit (ASOC.sfx), with this page's store */
(function () {
  'use strict';
  var T = window.T, s = ASOC.sfx.create({ store: T.store });
  T.sfx = s.play; T.sfxOn = s.on; T.setSfx = s.setOn; T.sfxVol = s.vol; T.setSfxVol = s.setVol; T.sfxSynth = s;
  // the room's sound: rain, a storm, a fire, wind, a forest, the sea — synthesised here, never fetched; and the muse,
  // music made from a prompt by rule (a model that writes music is the routing engine's, later, with your own key)
  T.ambience = ASOC.ambience.create({ store: T.store });
  T.muse = ASOC.muse.create({ store: T.store });
  // browsers only let sound start on a gesture: the room resumes on the first one
  var once = function () { T.ambience.resume(); window.removeEventListener('pointerdown', once); window.removeEventListener('keydown', once); };
  window.addEventListener('pointerdown', once); window.addEventListener('keydown', once);
})();

/* rhythm: when work happens.
   Eight three-hour stretches of the day join the chord as a band, When, linked from each project by your own commits
   in that stretch, so a ribbon says when a project gets your hands. The clock draws the same record as a rose of
   twenty-four hours, yours inside and the agents' outside, and breaks it out for whatever the lens or the pointer is
   on: a project, a group, an agent, one stretch of the day. Check-ins, mood and energy, are the first signal here
   that is not a commit; the planner reads the latest one. Everything written here stays in this browser; the build
   keeps it in the workspace's local/ folder, which is never pushed unless you say so. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, E = T.E;
  var TAU = Math.PI * 2;
  var INK = '236,232,228', RAD = '199,239,158', CYAN = '53,224,255', VIOH = '165,147,255';
  function rgba(c, a) { return 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function sum(arr, a, b) { var n = 0; for (var i = a; i < b; i++) n += arr[i] || 0; return n; }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  G.hours_ag = G.hours_ag || zeros(24);

  // ---------------------------------------------------------------- the band: eight stretches of the day
  var SEGS = T.SEGS = [];
  for (var i = 0; i < 8; i++) SEGS.push({ id: 'h:' + i, i: i, h0: i * 3, h1: i * 3 + 3, name: T.pad(i * 3) + '–' + T.pad(i * 3 + 3) });
  T.BAND.h = 'When';
  if (S.layers.h == null) S.layers.h = true;
  SEGS.forEach(function (s) {
    s.you = sum(G.hours_ist, s.h0, s.h1); s.ag = sum(G.hours_ag, s.h0, s.h1);
    E.set(s.id, { id: s.id, band: 'h', name: s.name, key: s.i, h0: s.h0, h1: s.h1, you: s.you, ag: s.ag });
  });
  // links from projects: your commits in each stretch. Agents are not linked here; the agents band already says who.
  G.projects.forEach(function (p) {
    if (!p.hours) return;
    SEGS.forEach(function (s) {
      var n = sum(p.hours.you, s.h0, s.h1);
      if (n <= 0) return;
      var l = { a: 'p:' + p.id, b: s.id, band: 'h', w: n };
      T.links.push(l);
      if (!T.adj.has(l.a)) T.adj.set(l.a, []);
      if (!T.adj.has(l.b)) T.adj.set(l.b, []);
      T.adj.get(l.a).push(l); T.adj.get(l.b).push(l);
    });
  });
  T.segOf = function (h) { return SEGS[Math.floor(((h % 24) + 24) % 24 / 3)]; };

  // ---------------------------------------------------------------- the record by hour, overall or for one thing
  function hoursFor(id) {
    var e = id && E.get(id), you = zeros(24), ag = zeros(24), what = 'all work';
    function addP(p) { if (!p.hours) return; for (var h = 0; h < 24; h++) { you[h] += p.hours.you[h]; ag[h] += p.hours.ag[h]; } }
    if (!e) { you = G.hours_ist.slice(); ag = G.hours_ag.slice(); }
    else if (e.band === 'p') { addP(e.p); what = e.name; }
    else if (e.band === 'c') { G.projects.forEach(function (p) { if (p.cluster === e.key) addP(p); }); what = e.name; }
    else if (e.band === 'a') { if (e.kind === 'person') you = G.hours_ist.slice(); else ag = G.hours_ag.slice(); what = e.kind === 'person' ? 'your commits' : 'all agents (the scan keeps one clock for them)'; }
    else if (e.band === 'h') { you = G.hours_ist.slice(); ag = G.hours_ag.slice(); what = e.name; }
    else { T.neighbours(id).forEach(function (pid) { if (pid.indexOf('p:') === 0) addP(E.get(pid).p); }); what = e.name; }
    return { you: you, ag: ag, e: e, what: what };
  }
  T.hoursFor = hoursFor;

  // ---------------------------------------------------------------- the clock
  // A rose: each hour a wedge, midnight at the top. Your commits fill from the hub outward, the agents' continue
  // from where yours end, both on one square-root scale so that area reads as count. Notes and check-ins, when there
  // are any, sit as dots on the hub ring at the hour they were made.
  var drawn = [];   // where clocks were last drawn, per canvas, for pointing
  T.drawRose = function (g, cx, cy, R, series, o) {
    o = o || {};
    var geo = ASOC.rose.draw(g, cx, cy, R, series, Object.assign({ ink: INK, mono: T.MONO, sans: T.SANS, hub: function (ctx, x, y, r0) { T.cell(ctx, x, y, r0, 'hub', { stroke: rgba(INK, 0.26), wob: 0.05, n: 9 }); } }, o));
    geo.g = g;
    for (var k = 0; k < drawn.length; k++) if (drawn[k].g === g) { drawn[k] = geo; return; }
    drawn.push(geo);
  };
  // the commits clock: yours inside, the agents' outside; notes and check-ins as dots on the hub
  T.drawClock = function (g, cx, cy, R, o) {
    o = o || {};
    var rec = hoursFor(o.focus), seg = rec.e && rec.e.band === 'h' ? rec.e : null, dots = [];
    (T.notes || []).forEach(function (n) { if (n.hour != null) dots.push({ h: n.hour, col: INK, a: 0.75, r: 1.3 }); });
    T.checkins.forEach(function (c) { dots.push({ h: new Date(c.at).getHours(), col: c.energy >= 4 ? RAD : c.energy <= 2 ? VIOH : INK, a: 0.8, r: 1.3, row: 1 }); });
    T.drawRose(g, cx, cy, R, [{ vals: rec.you, col: RAD, a: 0.92 }, { vals: rec.ag, col: CYAN, a: 0.62 }],
      { rem: o.rem, hour: o.hour, range: seg ? [seg.h0, seg.h1] : null, dots: dots, caption: o.caption === false ? null : (o.focus ? rec.what : 'When'), sub: o.focus ? null : 'yours inside, agents’ outside',
        segs: o.segs ? SEGS.map(function (sg) { return [sg.h0, sg.h1, sg.name]; }) : null, hotSeg: seg ? seg.key : (o.hour != null ? T.segOf(o.hour).i : -1) });
    return rec;
  };
  // which hour sits under a point on a canvas the clock was drawn on; null if none
  T.clockHit = function (g, x, y) {
    for (var k = 0; k < drawn.length; k++) {
      var d = drawn[k]; if (d.g !== g) continue;
      var h = ASOC.rose.hit(d.cx, d.cy, d.R, x, y);
      return h == null ? null : { hour: h, seg: T.segOf(h) };
    }
    return null;
  };
  T.clockTip = function (hit) {
    var h = hit.hour, rec = hoursFor(S.lens), box = document.createDocumentFragment();
    box.appendChild(T.el('b', null, T.pad(h) + ':00 to ' + T.pad(h + 1) + ':00'));
    box.appendChild(T.el('span', { class: 'v' }, (S.lens && rec.e ? rec.what : 'All work') + ', since May'));
    box.appendChild(T.el('span', { class: 'k' }, 'Commits'));
    box.appendChild(T.el('span', { class: 'v' }, rec.you[h] + ' yours, ' + rec.ag[h] + ' by agents'));
    // which projects most, at this hour
    var top = G.projects.filter(function (p) { return p.hours && (p.hours.you[h] + p.hours.ag[h]) > 0 && T.inLens(p.id); })
      .sort(function (a, b) { return (b.hours.you[h] + b.hours.ag[h]) - (a.hours.you[h] + a.hours.ag[h]); }).slice(0, 4);
    if (top.length) { box.appendChild(T.el('span', { class: 'k' }, 'Mostly')); box.appendChild(T.el('span', { class: 'v' }, top.map(function (p) { return p.name + ' ' + (p.hours.you[h] + p.hours.ag[h]); }).join(', '))); }
    box.appendChild(T.el('span', { class: 'k' }, 'Stretch'));
    box.appendChild(T.el('span', { class: 'v' }, hit.seg.name + ' on the chord, ' + hit.seg.you + ' of your commits'));
    return box;
  };

  // ---------------------------------------------------------------- check-ins: mood and energy, a few words
  T.MOOD = [[-2, 'low'], [-1, 'flat'], [0, 'even'], [1, 'good'], [2, 'bright']];
  T.ENERGY = [[1, 'spent'], [2, 'low'], [3, 'steady'], [4, 'fresh'], [5, 'full']];
  T.checkins = T.store.get('checkins', []);
  function dkey(d) { d = new Date(d); return d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()); }
  T.checkIn = function (mood, energy, note) {
    var c = { at: new Date().toISOString(), mood: mood, energy: energy };
    if (note) c.note = note;
    T.checkins.push(c);
    if (T.checkins.length > 400) T.checkins = T.checkins.slice(-400);
    T.store.set('checkins', T.checkins);
    T.emit('checkin', c);
    return c;
  };
  T.lastCheckin = function (day) {
    var k = day || dkey(new Date()), last = null;
    T.checkins.forEach(function (c) { if (dkey(c.at) === k) last = c; });
    return last;
  };
  // the energy multiplier the planner applies to a day's capacity: spent halves it, full adds a fifth
  T.energyMult = function (energy) { return energy == null ? 1 : [0.5, 0.75, 1, 1.1, 1.2][Math.max(1, Math.min(5, energy)) - 1]; };
  T.moodWord = function (m) { for (var i = 0; i < T.MOOD.length; i++) if (T.MOOD[i][0] === m) return T.MOOD[i][1]; return ''; };
  T.energyWord = function (e) { for (var i = 0; i < T.ENERGY.length; i++) if (T.ENERGY[i][0] === e) return T.ENERGY[i][1]; return ''; };

  // two rows of five marks; the latest check-in of the day is filled, earlier ones leave a small tick
  T.renderCheckin = function (host, compact) {
    var el = T.el, today = dkey(new Date()), last = T.lastCheckin(today);
    var box = el('div', { class: 'ck' + (compact ? ' ck-c' : '') });
    function row(label, scale, key) {
      var r = el('div', { class: 'ck-r' }, el('span', { class: 'ck-l' }, label));
      scale.forEach(function (s) {
        var on = last && last[key] === s[0];
        var earlier = T.checkins.some(function (c) { return c !== last && dkey(c.at) === today && c[key] === s[0]; });
        r.appendChild(el('button', { class: 'ck-b' + (on ? ' on' : '') + (earlier ? ' was' : ''), title: s[1], 'aria-label': label + ': ' + s[1], 'aria-pressed': String(!!on),
          html: '<svg viewBox="-7 -7 14 14" aria-hidden="true">' + T.cellMark(key + s[0], on ? { r: 5.2, fill: 'rgb(236,232,228)', nucleus: 'rgba(0,0,0,.55)' } : { r: 5, stroke: 'rgba(236,232,228,.5)', width: 1.1 }) + '</svg>',
          on: { pointerenter: function () { if (T.sfx) T.sfx('hover'); }, click: function () {
            if (T.sfx) T.sfx('tick');
            var m = key === 'mood' ? s[0] : (last ? last.mood : 0), e = key === 'energy' ? s[0] : (last ? last.energy : 3);
            T.checkIn(m, e);
            T.toast('Noted: ' + T.moodWord(m) + ', ' + T.energyWord(e) + '. Today’s plan is adjusted.');
          } } }));
      });
      r.appendChild(el('span', { class: 'ck-w' }, last ? (key === 'mood' ? T.moodWord(last.mood) : T.energyWord(last.energy)) : ''));
      return r;
    }
    box.appendChild(row('Mood', T.MOOD, 'mood'));
    box.appendChild(row('Energy', T.ENERGY, 'energy'));
    var n = T.checkins.filter(function (c) { return dkey(c.at) === today; }).length;
    box.appendChild(el('span', { class: 'ck-t' }, last ? 'at ' + T.hm(last.at) + (n > 1 ? ', ' + n + ' today' : '') : '', T.info('One tap for mood, one for energy, as often as you like. Energy bends today’s slots: spent halves them, full adds a fifth; a low mood puts the short wins first. Check-ins stay in this browser.', 'About check-ins')));
    host.appendChild(box);
    return box;
  };

  // ---------------------------------------------------------------- the rhythm, in words
  var WDN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  T.rhythm = function () {
    var you = G.hours_ist, tot = sum(you, 0, 24) || 1, best = SEGS.slice().sort(function (a, b) { return b.you - a.you; });
    var night = sum(you, 21, 24) + sum(you, 0, 5), wd = (G.wdays && G.wdays.you) || zeros(7), wtot = sum(wd, 0, 7) || 1;
    var wbest = [0, 1, 2, 3, 4, 5, 6].sort(function (a, b) { return wd[b] - wd[a]; });
    var out = { total: tot, segs: best, night: night / tot, weekdays: wbest.map(function (i) { return { i: i, name: WDN[i], n: wd[i], share: wd[i] / wtot }; }) };
    // notes by hour, from the compiler's stamps
    var nh = zeros(24), nn = 0;
    (T.notes || []).forEach(function (n) { if (n.hour != null) { nh[n.hour]++; nn++; } });
    out.notesByHour = nh; out.notesStamped = nn;
    // check-ins: the hours you felt best, if you have said
    var ck = T.checkins, byH = {};
    ck.forEach(function (c) { var h = new Date(c.at).getHours(); (byH[h] = byH[h] || []).push(c.energy); });
    var bestH = Object.keys(byH).map(function (h) { var a = byH[h]; return { h: +h, e: a.reduce(function (x, y) { return x + y; }, 0) / a.length, n: a.length }; }).sort(function (a, b) { return b.e - a.e; });
    out.checkins = ck.length; out.bestHours = bestH.slice(0, 3);
    var lines = [];
    lines.push('By your commits since May, ' + T.int(tot) + ' of them: ' + best[0].name + ' carries ' + T.pct(best[0].you / tot) + ', then ' + best[1].name + ' with ' + T.pct(best[1].you / tot) + '. ' + T.pct(out.night) + ' of your commits land between 21:00 and 05:00.');
    lines.push('By weekday: ' + out.weekdays[0].name + ' ' + T.pct(out.weekdays[0].share) + ', ' + out.weekdays[1].name + ' ' + T.pct(out.weekdays[1].share) + '; ' + out.weekdays[6].name + ' is the quietest at ' + T.pct(out.weekdays[6].share) + '.');
    if (nn) { var top = nh.indexOf(Math.max.apply(null, nh)); lines.push(T.plural(nn, 'note') + ' carry an hour; most were written around ' + T.pad(top) + ':00.'); }
    if (ck.length) lines.push(T.plural(ck.length, 'check-in') + ' so far' + (bestH.length ? '; energy ran highest around ' + T.pad(bestH[0].h) + ':00 (' + bestH[0].e.toFixed(1) + ' of 5)' : '') + '.');
    else lines.push('No check-ins yet, so commits are the only record of when you work. Mood and energy check-ins add the hours you felt best; Baseline adds the signal itself once it is connected.');
    out.lines = lines;
    return out;
  };
})();

/* tasks: the model shared by the board, the today column, the ideapad and the dependency chains */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, el = T.el;
  var STATUS = T.STATUS = [['backlog', 'Backlog'], ['ready', 'Ready'], ['doing', 'In progress'], ['review', 'In review'], ['done', 'Done']];
  var WIP = 5;

  // ---- model (local to this browser in the prototype; GitHub is the store in the build)
  var saved = T.store.get('tasks', null);
  T.tasks = SEED.tasks.map(function (t) { var c = {}; Object.keys(t).forEach(function (k) { c[k] = t[k]; }); return c; });
  if (saved) {
    T.tasks.forEach(function (t) { if (saved.status && saved.status[t.id]) t.status = saved.status[t.id]; });
    (saved.added || []).forEach(function (t) { T.tasks.push(t); });
  }
  T.notes = T.store.get('notes', null) || SEED.notes.map(function (n) { var c = {}; Object.keys(n).forEach(function (k) { c[k] = n[k]; }); return c; });
  function persist() {
    var status = {}, added = [];
    T.tasks.forEach(function (t) { if (t.added) added.push(t); else status[t.id] = t.status; });
    T.store.set('tasks', { status: status, added: added });
    T.store.set('notes', T.notes);
  }
  T.resetLocal = function () { T.store.del('tasks'); T.store.del('notes'); };

  var byId = T.taskById = function (id) { for (var i = 0; i < T.tasks.length; i++) if (T.tasks[i].id === id) return T.tasks[i]; return null; };
  var sched = T.schedById = function (id) { for (var i = 0; i < SEED.schedule.length; i++) if (SEED.schedule[i].id === id) return SEED.schedule[i]; return null; };
  T.node = function (id) { return byId(id) || sched(id); };
  T.isDone = function (id) {
    var t = byId(id);
    if (t) return t.status === 'done';
    var s = sched(id);
    return !!s && new Date(s.at).getTime() < Date.now() && T.openBlockers(s).length === 0;
  };
  T.openBlockers = function (n) { return (n.by || []).filter(function (b) { return !T.isDone(b); }); };
  // everything upstream that is still open, and the open gates among it
  T.upstream = function (id) {
    var seen = {}, out = [];
    (function walk(x) { var n = T.node(x); if (!n) return; (n.by || []).forEach(function (b) { if (!seen[b]) { seen[b] = 1; out.push(b); walk(b); } }); })(id);
    return out;
  };
  T.openGates = function (id) {
    return T.upstream(id).filter(function (b) { var t = byId(b); return t && t.kind === 'gate' && t.status !== 'done'; });
  };
  // how many open things sit downstream of a node
  T.frees = function (id) {
    var seen = {}, n = 0;
    (function walk(x) {
      T.tasks.concat(SEED.schedule).forEach(function (t) {
        if ((t.by || []).indexOf(x) >= 0 && !seen[t.id]) { seen[t.id] = 1; if (!T.isDone(t.id)) n++; walk(t.id); }
      });
    })(id);
    return n;
  };

  // ---- board
  var popEl;
  function closePop() { if (popEl) { popEl.remove(); popEl = null; document.removeEventListener('pointerdown', outside, true); } }
  function outside(ev) { if (popEl && !popEl.contains(ev.target)) closePop(); }
  T.closePop = closePop;
  T.openPop = function (anchor, build) {
    closePop();
    popEl = el('div', { class: 'pop', role: 'dialog' });
    build(popEl);
    document.body.appendChild(popEl);
    var r = anchor.getBoundingClientRect(), pr = popEl.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.min(Math.max(16, r.left), vw - pr.width - 16), top = r.bottom + 8;
    if (top + pr.height > vh - 16) top = Math.max(16, r.top - pr.height - 8);
    popEl.style.left = left + 'px'; popEl.style.top = top + 'px';
    setTimeout(function () { document.addEventListener('pointerdown', outside, true); }, 0);
    return popEl;
  };

  T.moveTask = function (id, status) {
    var t = byId(id);
    if (!t || t.status === status) return;
    t.status = status;
    if (T.sfx) T.sfx(status === 'done' ? 'done' : 'tick');
    if (status === 'done' && T.logDone) T.logDone(id);
    persist();
    T.emit('tasks');
    var name = STATUS.filter(function (s) { return s[0] === status; })[0][1];
    T.toast('Moved to ' + name + '. In the build this sets Status on GitHub.');
  };

  T.openTask = function (id, anchor) {
    var t = T.node(id);
    if (!t) return;
    T.openPop(anchor, function (pop) {
      var isTask = !!byId(id);
      pop.appendChild(el('b', { style: { display: 'block', 'font-size': 'var(--fs-sm)', 'font-weight': '500', color: 'var(--ink)', 'margin-bottom': '.3rem' } }, t.title));
      var meta = [T.projectName(t.p)];
      if (isTask) { meta.push(T.trackName(t.lane)); meta.push(T.E.get('a:' + t.agent).name); }
      else meta.push(T.dm(t.at) + ' ' + new Date(t.at).getFullYear() + (t.where ? ', ' + t.where : ''));
      pop.appendChild(el('span', { class: 'row-s', style: { 'white-space': 'normal' } }, meta.join(', ')));
      if (t.real) pop.appendChild(el('span', { class: 'row-s' }, 'Real: from your repos or the registry'));
      else if (t.plan) pop.appendChild(el('span', { class: 'row-s' }, 'From your publishing calendar or the venue\u2019s page'));
      else pop.appendChild(el('span', { class: 'row-s' }, 'Example'));
      if (t.stalled) pop.appendChild(el('span', { class: 'row-s' }, 'No movement for ' + t.stalled));
      if (t.slipped) pop.appendChild(el('span', { class: 'row-s' }, 'Slipped ' + t.slipped));
      if (t.note) pop.appendChild(el('p', { style: { margin: '.6rem 0 0', color: 'var(--ink-2)' } }, t.note));
      if (t.send && t.send.length) {
        var ready = t.send.filter(function (x) { return x[1] && T.isDone(x[1]); }).length;
        pop.appendChild(el('span', { class: 'mod-t' }, 'To send, ' + ready + ' of ' + t.send.length + ' ready'));
        t.send.forEach(function (x) {
          var done = x[1] && T.isDone(x[1]);
          pop.appendChild(el('span', { class: 'row-s', style: { color: 'var(--ink-2)', 'white-space': 'normal', display: 'flex', gap: '.5rem', 'align-items': 'baseline' } },
            done ? el('i', { class: 'tick' }) : el('i', { class: 'dot-o' }), x[0]));
        });
      }
      if (!isTask && t.at) {
        var nz = T.nudgesFor(t);
        if (nz.length) {
          pop.appendChild(el('span', { class: 'mod-t' }, 'Nudges'));
          pop.appendChild(el('span', { class: 'row-s', style: { 'white-space': 'normal', color: 'var(--ink-2)' } },
            nz.map(function (n) { return n.label + ', ' + T.DAY[n.when.getDay()].slice(0, 3) + ' ' + T.dm(n.when); }).join('; ')));
        }
      }
      var ob = T.openBlockers(t);
      if (ob.length) {
        pop.appendChild(el('span', { class: 'mod-t' }, 'Held by'));
        ob.forEach(function (b) {
          var n = T.node(b);
          pop.appendChild(el('span', { class: 'row-s', style: { color: 'var(--ink-2)', 'white-space': 'normal', display: 'flex', gap: '.5rem', 'align-items': 'baseline' } },
            n.kind === 'gate' ? el('i', { class: 'dia' }) : el('i', { class: 'dot-o' }), n.title));
        });
      }
      var f = T.frees(id);
      if (f) pop.appendChild(el('span', { class: 'row-s', style: { 'margin-top': '.5rem' } }, 'Clearing this frees ' + T.plural(f, 'item') + ' downstream.'));
      if (isTask) {
        pop.appendChild(el('span', { class: 'mod-t' }, 'Move to'));
        var seg = el('div', { class: 'seg' });
        STATUS.forEach(function (s) {
          seg.appendChild(el('button', { class: 'chip', 'aria-pressed': String(t.status === s[0]), on: { click: function () { closePop(); T.moveTask(id, s[0]); } } }, s[1]));
        });
        pop.appendChild(seg);
      }
      pop.appendChild(el('div', { class: 'seg', style: { 'margin-top': '.9rem' } },
        el('button', { class: 'chip', on: { click: function () { closePop(); T.setLens('p:' + t.p); } } }, 'Lens on ' + T.projectName(t.p))));
    });
  };

  T.trackName = function (k) { var x = SEED.tracks.filter(function (l) { return l[0] === k; })[0]; return x ? x[1] : k; };

  // ---- change sets: open pull requests grouped by branch name, read from git
  T.openChange = function (c, anchor) {
    T.openPop(anchor, function (pop) {
      pop.appendChild(el('b', { style: { display: 'block', 'font-size': 'var(--fs-sm)', 'font-weight': '500', color: 'var(--ink)', 'margin-bottom': '.3rem' } }, c.title));
      pop.appendChild(el('span', { class: 'row-s', style: { 'white-space': 'normal' } },
        T.plural(c.repos.length, 'pull request') + ', last commit ' + T.ago(c.last) + ' ago by ' + c.who.join(', ')));
      pop.appendChild(el('span', { class: 'row-s', style: { 'white-space': 'normal' } }, 'Branch ' + (c.branch || 'none') + '. Real: read from git.'));
      if (c.sub) pop.appendChild(el('p', { style: { margin: '.6rem 0 0', color: 'var(--ink-2)' } }, c.sub));
      pop.appendChild(el('span', { class: 'mod-t' }, 'Open on GitHub'));
      var list = el('div', { class: 'links' });
      c.repos.forEach(function (r) {
        var p = T.P.get(r[0]);
        list.appendChild(el('a', { href: T.repoOwner() ? 'https://github.com/' + T.repoOwner() + '/' + p.repo + '/pull/' + r[1] : null, target: '_blank', rel: 'noopener' },
          el('span', null, p.name), el('span', { class: 'mono' }, '#' + r[1] + (r[2] ? ', ' + r[2] + ' ahead' : ''))));
      });
      pop.appendChild(list);
      pop.appendChild(el('p', { class: 'cap', style: { 'margin-top': '.8rem' } }, 'In the build, Approve and Merge act here and on GitHub at once.'));
    });
  };
  function changeCard(c) {
    var stale = (Date.now() - new Date(c.last).getTime()) / 864e5 > 21;
    var b = el('button', { class: 'kcard pr' + (stale ? ' stale' : ''), data: { s: 'review', cid: c.id }, 'aria-label': c.title + ', pull request' });
    b.appendChild(el('span', { class: 'kcard-t' }, c.title));
    var where = c.repos.length > 1 ? c.repos.length + ' repos' : T.projectName(c.repos[0][0]);
    var r = el('span', { class: 'r' }, el('span', { class: 'mono' }, T.ago(c.last)), T.agentGlyph(c.agent));
    b.appendChild(el('span', { class: 'kcard-m' }, el('i', { class: 'prg', title: 'Pull request' }), el('span', { class: 'p' }, where), r));
    b.addEventListener('click', function (ev) { ev.stopPropagation(); T.openChange(c, b); });
    return b;
  }

  function card(t) {
    var held = T.openBlockers(t).length, done = t.status === 'done';
    var c = el('button', { class: 'kcard' + (held && !done ? ' held' : '') + (t.kind === 'gate' ? ' gate' : ''), data: { id: t.id, s: t.status },
      'aria-label': t.title + (held && !done ? ', held by ' + T.plural(held, 'item') : '') });
    c.appendChild(el('span', { class: 'kcard-t' }, t.title));
    if (t.status !== 'backlog') {
      var r = el('span', { class: 'r' });
      if (held && !done) r.appendChild(el('span', { title: 'Held by ' + held }, 'held ' + held));
      if (t.stalled && !done) r.appendChild(el('span', { title: 'No movement' }, t.stalled));
      if (t.kind === 'gate' && !done) r.appendChild(el('i', { class: 'dia', title: 'Needs you' }));
      if (done) r.appendChild(el('i', { class: 'tick' }));
      r.appendChild(T.agentGlyph(t.agent));
      c.appendChild(el('span', { class: 'kcard-m' }, el('span', { class: 'p' }, T.projectName(t.p)), r));
    } else if (t.kind === 'gate') {
      c.firstChild.insertBefore(el('i', { class: 'dia', style: { 'margin-right': '.45em' } }), c.firstChild.firstChild);
    }
    return c;
  }

  T.renderBoard = function () {
    var box = T.$('#cols');
    T.clear(box);
    var tasks = T.tasks.filter(T.taskInLens), n = 0;
    STATUS.forEach(function (s) {
      var list = tasks.filter(function (t) { return t.status === s[0]; });
      if (s[0] === 'done') list.sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); });
      if (s[0] === 'backlog') list.sort(function (a, b) { return (a.kind === 'gate' ? 0 : 1) - (b.kind === 'gate' ? 0 : 1); });
      n += list.length;
      var head = el('div', { class: 'kcol-h' }, el('span', { class: 'kcol-t' }, s[1]), el('span', { class: 'kcol-n' }, String(list.length)));
      if (s[0] === 'doing') {
        var pips = el('span', { class: 'pips', title: 'Work in progress limit of ' + WIP });
        for (var i = 0; i < WIP; i++) pips.appendChild(el('i', { class: i < list.length ? 'on' : '' }));
        head.appendChild(pips);
      }
      var body = el('div', { class: 'kcol-b' });
      list.forEach(function (t) { body.appendChild(card(t)); });
      if (s[0] === 'review') {
        var cs = G.changes.filter(function (c) { return T.changeInLens(c) && c.agent !== 'bot'; });
        cs.forEach(function (c) { body.appendChild(changeCard(c)); });
        n += cs.length;
        head.querySelector('.kcol-n').textContent = String(list.length + cs.length);
        head.appendChild(el('span', { class: 'src', title: 'Open pull requests, grouped by branch' }, 'git'));
      }
      if (!list.length) body.appendChild(el('span', { class: 'kmore' }, s[0] === 'done' ? 'Nothing closed yet' : 'Empty'));
      box.appendChild(el('div', { class: 'kcol', data: { s: s[0] } }, head, body));
    });
    T.$('#boardN').textContent = String(n);
    if (S.mode === 'pano') T.$$('.kcol-b', box).forEach(fit);
  };
  // on the ultrawide nothing scrolls: trim each column to what fits and say how many are left
  function fit(body) {
    var hidden = 0, max = body.parentNode.clientHeight - body.offsetTop + body.parentNode.offsetTop;
    if (max <= 0) return;
    var more = null;
    while (body.scrollHeight > max + 1 && body.children.length > 1) {
      var last = body.children[body.children.length - (more ? 2 : 1)];
      if (!last || last === more) break;
      body.removeChild(last); hidden++;
      if (!more) { more = el('span', { class: 'kmore' }); body.appendChild(more); }
      more.textContent = '+ ' + hidden + ' more';
    }
  }
  T.fitList = fit;

  // drag with the mouse, tap for a menu on touch
  var drag = null;
  function onDown(ev) {
    var c = ev.target.closest && ev.target.closest('.kcard');
    if (!c || ev.button !== 0 || c.hasAttribute('data-cid')) return;
    drag = { card: c, id: c.getAttribute('data-id'), x: ev.clientX, y: ev.clientY, on: false, mouse: ev.pointerType === 'mouse', ghost: null, over: null };
  }
  function onMove(ev) {
    if (!drag || !drag.mouse) return;
    var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) + Math.abs(dy) < 6 || drag.card.getAttribute('data-s') === 'done' && false) return;
      drag.on = true;
      var r = drag.card.getBoundingClientRect();
      drag.ox = drag.x - r.left; drag.oy = drag.y - r.top;
      drag.ghost = drag.card.cloneNode(true);
      drag.ghost.classList.add('ghost');
      drag.ghost.style.width = r.width + 'px';
      document.body.appendChild(drag.ghost);
      drag.card.classList.add('drag');
      closePop();
    }
    drag.ghost.style.left = (ev.clientX - drag.ox) + 'px';
    drag.ghost.style.top = (ev.clientY - drag.oy) + 'px';
    var under = document.elementFromPoint(ev.clientX, ev.clientY), col = under && under.closest && under.closest('.kcol');
    if (drag.over && drag.over !== col) drag.over.classList.remove('over');
    if (col) col.classList.add('over');
    drag.over = col;
  }
  function onUp() {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.on) {
      d.ghost.remove(); d.card.classList.remove('drag');
      if (d.over) { d.over.classList.remove('over'); T.moveTask(d.id, d.over.getAttribute('data-s')); }
      d.card.addEventListener('click', function stop(e) { e.stopPropagation(); e.preventDefault(); d.card.removeEventListener('click', stop, true); }, true);
    }
  }
  T.initBoard = function () {
    var box = T.$('#cols');
    box.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    box.addEventListener('click', function (ev) {
      var c = ev.target.closest('.kcard');
      if (c) T.openTask(c.getAttribute('data-id'), c);
    });
  };

  // ---- reminders: each dated item carries a ladder of days before; the day itself, and an early send for hard dates
  T.nudgesFor = function (s) {
    var at = new Date(s.at).getTime(), out = [];
    (s.ladder || []).forEach(function (d) { out.push({ when: new Date(at - d * 864e5), item: s, days: d, label: d + 'd before' }); });
    if (s.early) out.push({ when: new Date(at - s.early * 864e5), item: s, days: s.early, label: 'send early', send: true });
    out.push({ when: new Date(at - (s.minor ? 0 : 3 * 36e5)), item: s, days: 0, label: s.minor ? 'send now' : 'on the day', send: true });
    out.sort(function (a, b) { return a.when - b.when; });
    return out;
  };
  T.upcomingNudges = function (max, inLensOnly) {
    var now = Date.now(), all = [];
    SEED.schedule.forEach(function (s) {
      if (inLensOnly && !T.inLens(s.p)) return;
      T.nudgesFor(s).forEach(function (n) { if (n.when.getTime() > now) all.push(n); });
    });
    all.sort(function (a, b) { return a.when - b.when; });
    return all.slice(0, max);
  };
  T.nextNudge = function () { return T.upcomingNudges(1)[0] || null; };

  // ---- today: what moved, what needs you, what goes out this week
  T.renderToday = function () {
    var now = new Date();
    T.$('#dayD').textContent = T.DAY[now.getDay()] + ' ' + now.getDate() + ' ' + T.MONL[now.getMonth()];

    var dg = T.$('#digest'); T.clear(dg);
    var week = Date.now() - 7 * 864e5;
    var moves = G.moves.filter(function (m) {
      return new Date(m.last).getTime() > week && m.ps.some(function (p) { return T.inLens(p); }) && T.changeInLens({ agent: m.agent, repos: m.ps.map(function (p) { return [p]; }) });
    });
    var since = new Date(G.digest_since), fresh = moves.filter(function (m) { return new Date(m.last) >= since; });
    var sum = T.$('#sinceSum'); T.clear(sum);
    if (fresh.length) {
      var c = 0, rs = {}; fresh.forEach(function (m) { c += m.n; m.ps.forEach(function (p) { rs[p] = 1; }); });
      sum.appendChild(el('b', null, T.plural(c, 'commit')));
      sum.appendChild(document.createTextNode(' since yesterday across ' + T.plural(Object.keys(rs).length, 'repo') + '.'));
    } else sum.appendChild(document.createTextNode('Nothing moved since yesterday.'));
    var merged = G.merged.filter(function (m) { return new Date(m.date).getTime() > week && T.inLens(m.p); });
    sum.appendChild(document.createTextNode(merged.length ? ' ' + T.plural(merged.length, 'merge') + ' this week.' : ' No merges this week; the last was ' + (G.merged[0] ? T.dm(G.merged[0].date) : 'not seen') + '.'));
    moves.forEach(function (m) {
      var glyphs = el('span', { style: { display: 'flex', gap: '.18rem' } });
      m.agents.slice(0, 2).forEach(function (a) { glyphs.appendChild(T.agentGlyph(a, new Date(m.last).getTime() > Date.now() - 3 * 36e5)); });
      var where = m.ps.length > 1 ? T.plural(m.ps.length, 'repo') : T.projectName(m.ps[0]);
      dg.appendChild(el('button', { class: 'row', on: { click: function () { if (m.ps.length === 1) T.setLens('p:' + m.ps[0]); else T.setLens('a:' + m.agent); } } }, glyphs,
        el('span', null, el('span', { class: 'row-t' }, m.title), el('span', { class: 'row-s' }, where + ', ' + T.plural(m.n, 'commit') + (m.prs ? ', ' + T.plural(m.prs, 'pull request') + ' open' : ''))),
        el('span', { class: 'row-r' }, T.ago(m.last))));
    });
    if (!moves.length) dg.appendChild(el('li', { class: 'empty' }, 'Nothing moved in this lens this week.'));
    if (S.mode === 'pano') trimRows(dg, 5);

    // needs you: open gates, the one that frees the most first
    var nd = T.$('#needs'); T.clear(nd);
    var gates = T.tasks.filter(function (t) { return t.kind === 'gate' && t.status !== 'done' && t.owner === 'you' && T.taskInLens(t); });
    gates.forEach(function (g) { g._f = T.frees(g.id); g._soon = soonestDownstream(g.id); });
    gates.sort(function (a, b) { return (a._soon || 9e15) - (b._soon || 9e15) || b._f - a._f; });
    gates.forEach(function (g) {
      var right = g._soon ? 'by ' + T.dm(g._soon) : g._f ? 'frees ' + g._f : '';
      nd.appendChild(el('button', { class: 'row', data: { id: g.id }, on: { click: function (ev) { T.openTask(g.id, ev.currentTarget); } } }, el('i', { class: 'dia' }),
        el('span', null, el('span', { class: 'row-t' }, g.title), el('span', { class: 'row-s' }, T.projectName(g.p) + (g._f ? ', frees ' + g._f : '') + (g.stalled ? ', waiting ' + g.stalled : ''))),
        el('span', { class: 'row-r' }, right)));
    });
    T.$('#needsN').textContent = String(gates.length);
    if (S.mode === 'pano') trimRows(nd, 6);

    // this week: what goes out in the next seven days
    var due = T.$('#due'); T.clear(due);
    var horizon = Date.now() + 7 * 864e5;
    var items = SEED.schedule.filter(function (s) { var t = new Date(s.at).getTime(); return t > Date.now() && t < horizon && T.inLens(s.p); })
      .sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    items.forEach(function (s) {
      var g = T.openGates(s.id).length, ob = T.openBlockers(s).length;
      due.appendChild(el('button', { class: 'row', on: { click: function (ev) { T.openTask(s.id, ev.currentTarget); } } },
        el('i', { class: s.hard ? (s.committed ? 'dia s' : 'dia o') : s.minor ? 'mk-l' : 'dot-o', text: s.minor ? s.minor : null }),
        el('span', null, el('span', { class: 'row-t' }, s.title), el('span', { class: 'row-s' }, T.dayTime(s.at) + (ob ? ', ' + T.plural(ob, 'thing') + ' still open' : ', ready') + (g ? ', ' + T.plural(g, 'gate') : ''))),
        el('span', { class: 'row-r' }, T.leftShort(s.at).replace('in ', ''))));
    });
    if (!items.length) due.appendChild(el('li', { class: 'empty' }, 'Nothing goes out in the next seven days in this lens.'));
    if (S.mode === 'pano') trimRows(due, 4);
    var nx = T.upcomingNudges(1, true)[0];
    var ng = T.$('#nudge'); T.clear(ng);
    if (nx) {
      ng.appendChild(document.createTextNode('Next nudge '));
      ng.appendChild(el('b', null, T.dayTime(nx.when)));
      ng.appendChild(document.createTextNode(nx.item.title + ', ' + nx.label));
    }
  };
  // the date of the nearest dated item that waits on this gate
  function soonestDownstream(id) {
    var best = 0, seen = {};
    (function walk(x) {
      SEED.schedule.concat(T.tasks).forEach(function (t) {
        if ((t.by || []).indexOf(x) >= 0 && !seen[t.id]) {
          seen[t.id] = 1;
          if (t.at && !t.status) { var w = new Date(t.at).getTime(); if (w > Date.now() && (!best || w < best)) best = w; }
          walk(t.id);
        }
      });
    })(id);
    return best ? new Date(best) : null;
  }
  function trimRows(ul, max) {
    var extra = ul.children.length - max;
    if (extra <= 0) return;
    while (ul.children.length > max) ul.removeChild(ul.lastChild);
    ul.appendChild(el('li', { class: 'more' }, '+ ' + extra + ' more'));
  }

  // ---- notes: each one has a place in the canopy. Free notes keep their spot in front of you;
  // a note tied to a project rides above it on the ring and turns with it.
  // sample notes start in the clear air around the ring: two pinned ones close, the rest further off
  var PLACE = {
    n1: { x: -1.99, y: 1.14, z: 7.4 }, n3: { x: 1.58, y: 1.09, z: 7.2 }, n5: { x: -3.0, y: -0.17, z: 10.4 },
    n6: { x: 2.24, y: -0.28, z: 11 }, n9: { x: -2.65, y: 0.14, z: 13 },
    n2: { att: 'hyle', lift: 0 }, n4: { att: 'hyle', lift: 0.4 }, n7: { att: 'runout', lift: 0 }, n8: { att: 'animalcules', lift: 0 }
  };
  T.notes.forEach(function (n, i) {
    if (n.x != null || n.att) return;
    var d = PLACE[n.id];
    if (d) Object.keys(d).forEach(function (k) { n[k] = d[k]; });
    else { n.x = ((i % 5) - 2) * 1.1; n.y = 0.2 + (i % 3) * 0.45; n.z = 8 + (i % 4) * 1.4; }
  });
  T.saveNotes = function () { persist(); T.renderNotes(); T.emit('notes'); };

  // the same notes as a list, for screen readers and keyboards
  T.renderNotes = function () {
    var box = T.$('#notesSr');
    if (!box) return;
    T.clear(box);
    T.notes.slice().sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.at || '').localeCompare(a.at || ''); }).forEach(function (n) {
      box.appendChild(el('li', null, el('button', { on: { click: function () { T.noteTools(n, null); } } },
        n.text + '. ' + (n.tag || 'idea') + (n.att ? ', tied to ' + T.projectName(n.att) : '') + (n.pin ? ', pinned' : ''))));
    });
  };

  function hideTools() {
    var b = T.$('#noteTools');
    document.removeEventListener('pointerdown', outsideTools, true);
    if (b && !b.hidden) { b.hidden = true; if (T.canopyNoteActive) T.canopyNoteActive(null); return true; }
    return false;
  }
  function outsideTools(ev) { if (!T.$('#noteTools').contains(ev.target)) hideTools(); }
  var form = null;
  function hideForm() {
    var f = T.$('#noteNew');
    form = null;
    if (f && !f.hidden) { f.hidden = true; return true; }
    return false;
  }
  T.closeNoteUi = function () { var a = hideTools(), b = hideForm(); return a || b; };

  // what you can do to a note: pin it, rewrite it, move it in depth, untie it, make it a task, let it go
  T.noteTools = function (n, r) {
    hideForm(); hideTools();
    var box = T.$('#noteTools'); T.clear(box);
    var host = T.$('#canopy').getBoundingClientRect();
    if (!r) { var c = T.noteScreen(n); r = c || { x0: host.width / 2 - 80, y0: host.height / 2 - 20, x1: host.width / 2 + 80, y1: host.height / 2 + 20 }; }
    function act(label, fn, cls, title) {
      box.appendChild(el('button', { class: 'hud-l' + (cls ? ' ' + cls : ''), title: title || null, on: { click: function (ev) { ev.stopPropagation(); hideTools(); fn(); } } }, label));
    }
    // on a phone the note shows one line in space; its tools carry the whole of it
    var full = T.canopyCompact && T.canopyCompact();
    box.classList.toggle('has-text', !!full);
    if (full) box.appendChild(el('p', { class: 'nt-x' }, n.text, el('span', { class: 'nt-m' }, (n.tag || 'idea') + (n.att ? ', on ' + T.projectName(n.att) : '') + (n.at ? ', ' + T.dm(n.at) : ''))));
    // what the compiler tied it to, by its words and its hour
    var lk = T.noteLinks ? T.noteLinks(n) : [];
    if (lk.length) box.appendChild(el('p', { class: 'nt-l' }, 'Linked: ' + T.list(lk.map(function (l) { return l.band === 'h' ? 'written ' + l.name : l.name; }), 5) + (n.ctx && n.ctx.energy ? '; you were ' + T.energyWord(n.ctx.energy) : '')));
    act(n.pin ? 'Unpin' : 'Pin', function () { n.pin = !n.pin; T.saveNotes(); });
    act(n.bd ? 'Off the desk' : 'To the desk', function () { if (n.bd) { delete n.bd; T.saveNotes(); } else { T.pinToDesk(n); T.toast('Pinned. Press H to clear the windows and see the desk.'); } });
    act('Edit', function () { openForm(n, host.left + r.x0 + 4, host.top + (r.y0 + r.y1) / 2, null); });
    act('Closer', function () { T.noteDepth(n, 0.72); }, null, T.canopyDepth && !T.canopyDepth() ? 'Up a shelf: larger and brighter' : 'Pull it toward you');
    act('Further', function () { T.noteDepth(n, 1.38); }, null, T.canopyDepth && !T.canopyDepth() ? 'Down a shelf: smaller and quieter' : 'Push it away');
    if (n.att) act('Untie', function () { T.noteFree(n); T.saveNotes(); T.toast('Untied. It stays where it is.'); });
    act('To task', function () { toTask(n); });
    act('Delete', function () { var i = T.notes.indexOf(n); if (i >= 0) T.notes.splice(i, 1); T.saveNotes(); T.toast('Note deleted.'); }, 'warn');
    box.hidden = false;
    if (T.canopyNoteActive) T.canopyNoteActive(n);
    var bw = box.offsetWidth, bh = box.offsetHeight;
    var left = Math.min(Math.max(12, host.left + r.x0), window.innerWidth - bw - 12);
    var top = host.top + r.y1 + 10;
    if (top + bh > window.innerHeight - 12) top = Math.max(12, host.top + r.y0 - bh - 10);
    box.style.left = left + 'px'; box.style.top = top + 'px';
    setTimeout(function () { document.addEventListener('pointerdown', outsideTools, true); }, 0);
  };

  // a new note opens exactly where you asked for it; Enter places it there
  function openForm(n, x, y, w) {
    hideTools();
    var f = T.$('#noteNew'), i = T.$('#noteIn');
    form = { note: n, w: w };
    i.value = n ? n.text + (n.tag && n.tag !== 'idea' && !n.att ? ' #' + n.tag : '') : '';
    i.placeholder = n ? 'Rewrite the note' : 'A thought, #tag it';
    f.hidden = false;
    var fw = f.offsetWidth, fh = f.offsetHeight;
    f.style.left = Math.min(Math.max(12, x - 6), window.innerWidth - fw - 12) + 'px';
    f.style.top = Math.min(Math.max(12, y - fh / 2), window.innerHeight - fh - 12) + 'px';
    setTimeout(function () { i.focus(); }, 20);
  }
  // pos: where the note goes, both on the glass (fx, fy, shelf) and in depth (x, y, z)
  T.newNoteAt = function (pos, sx, sy) {
    var host = T.$('#canopy').getBoundingClientRect();
    openForm(null, host.left + sx, host.top + sy, pos);
  };
  // a note from anywhere: #words tag it, the lens's project if there is one; with no place given it lines up with the others
  T.addNote = function (text, pos, fromAsk) {
    var m = text.match(/#([\w-]+)/), body = text.replace(/\s*#[\w-]+/g, '').trim() || text;
    var lens = S.lens && T.E.get(S.lens), d = new Date(), i = T.notes.length;
    var note = { id: 'n-' + Date.now(), text: body, tag: m ? m[1].toLowerCase() : (lens && lens.band === 'p' ? lens.p.id : 'idea'),
      at: d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()), fresh: Date.now() };
    if (pos) Object.keys(pos).forEach(function (k) { note[k] = pos[k]; });
    else { note.shelf = 0; note.x = ((i % 5) - 2) * 1.1; note.y = 0.2 + (i % 3) * 0.45; note.z = 8 + (i % 4) * 1.4; }
    if (T.compileNote) T.compileNote(note, true);
    T.notes.push(note);
    T.saveNotes();
    var linked = T.noteLinks ? T.noteLinks(note).filter(function (l) { return l.band !== 'h'; }) : [];
    if (fromAsk) T.toast('Noted' + (m ? ', tagged ' + m[1].toLowerCase() : '') + (linked.length ? '; linked to ' + T.list(linked.map(function (l) { return l.name; }), 3) : '') + '. It waits with your other notes on the canopy.');
    else {
      var depth = T.canopyDepth && T.canopyDepth();
      T.toast(S.mode === 'pano' ? (depth ? 'Placed. Drag it, scroll on it to push it away, drop it on a project to tie it there.' : 'Placed. Drag it anywhere, scroll on it to change its shelf, drop it on a project to tie it there.')
        : 'Placed. Drag it anywhere, or onto a project to tie it there.');
    }
    return note;
  };
  T.addTask = function (title, pid) {
    T.tasks.push({ id: 'x-' + Date.now(), title: title.length > 90 ? title.slice(0, 88) + '\u2026' : title, p: pid, lane: 'design', status: 'ready', agent: 'you', added: true });
    persist();
    T.emit('tasks');
    T.toast('Added to Ready under ' + T.projectName(pid) + '. In the build it opens an issue there.');
  };
  function submitForm(ev) {
    if (ev) ev.preventDefault();
    var st = form, i = T.$('#noteIn'), text = i.value.trim();
    hideForm();
    if (!st || !text) return;
    if (st.note) {
      var m = text.match(/#([\w-]+)/);
      st.note.text = text.replace(/\s*#[\w-]+/g, '').trim() || text;
      if (m) st.note.tag = m[1].toLowerCase();
      if (T.compileNote) T.compileNote(st.note, false);
      T.saveNotes();
      return;
    }
    T.addNote(text, st.w || {}, false);
  }
  T.initNotes = function () {
    T.$('#noteNew').addEventListener('submit', submitForm);
    T.$('#noteIn').addEventListener('blur', function () {
      // leaving the field with words in it keeps them; leaving it empty lets the note go
      setTimeout(function () { if (form && document.activeElement !== T.$('#noteIn')) submitForm(null); }, 160);
    });
  };

  function toTask(n) {
    var lens = S.lens && T.E.get(S.lens);
    var pid = n.att && T.P.has(n.att) ? n.att : lens && lens.band === 'p' ? lens.p.id : (T.P.has(n.tag) ? n.tag : 'tracker');
    T.notes.splice(T.notes.indexOf(n), 1);
    T.addTask(n.text, pid);
    T.saveNotes();
  }

  // a dated item from the canopy: the same card as everywhere else, opened where you clicked
  T.openTaskAt = function (id, x, y) {
    var a = el('span', { style: { position: 'fixed', left: x + 'px', top: y + 'px', width: '1px', height: '1px' } });
    document.body.appendChild(a);
    T.openTask(id, a);
    a.remove();
  };
})();

/* plan: a rolling sprint of three days over the open work, and the runway to each dated thing.
   Capacity is counted in slots, one block of attention, fifty minutes unless you say otherwise. A weekday's slots
   are read from your own commit record and can be overruled in Settings; today's bend with your latest check-in;
   and the whole plan is scaled by what you finished against what was planned over the last two weeks. Items are
   placed earliest deadline first, after whatever blocks them, never beyond a day's slots, so each dated thing gets a
   runway of days that either reaches it or runs past it. A task moved, a check-in, a session logged: each replans.
   Your day does not start at midnight: it starts after your quietest hours, which the record puts around nine. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, el = T.el;
  var DAY = 864e5, H = 16 * 7;
  function dkey(d) { d = new Date(d); return d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()); }
  function fromKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(k, n) { var d = fromKey(k); return dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); }
  function sum(a) { var n = 0; for (var i = 0; i < a.length; i++) n += a[i] || 0; return n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---------------------------------------------------------------- routine: how much attention a day has
  var WDN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  T.WDN = WDN;
  function derivedCap() {
    var w = (G.wdays && G.wdays.you) || [], tot = sum(w);
    if (!tot) return [2, 2, 2, 2, 2, 1, 1];
    var mean = tot / 7;
    return w.map(function (n) { return n > mean * 1.5 ? 3 : n < mean * 0.5 ? 1 : 2; });
  }
  // the day starts where your quietest three hours between 03:00 and 11:00 end
  function derivedStart() {
    var h = G.hours_ist || [], best = 9, bn = 1e9;
    for (var s = 3; s <= 9; s++) { var n = (h[s] || 0) + (h[s + 1] || 0) + (h[s + 2] || 0); if (n < bn) { bn = n; best = s + 3; } }
    return best;
  }
  // the nine hours that hold most of your commits, allowed to wrap past midnight
  function derivedWindow() {
    var h = G.hours_ist || [], best = 20, bn = -1;
    for (var s = 0; s < 24; s++) { var n = 0; for (var i = 0; i < 9; i++) n += h[(s + i) % 24] || 0; if (n > bn) { bn = n; best = s; } }
    return [best, (best + 9) % 24];
  }
  var DEF = { slotMin: 50, cap: derivedCap(), dayStart: derivedStart(), window: derivedWindow(), fixed: [], capSource: 'commits' };
  var savedR = T.store.get('routine', null) || {};
  var R = T.routine = {};
  Object.keys(DEF).forEach(function (k) { R[k] = savedR[k] != null ? savedR[k] : DEF[k]; });
  T.routineDefault = function (k) { return DEF[k]; };
  T.setRoutine = function (patch) {
    Object.keys(patch).forEach(function (k) { R[k] = patch[k]; savedR[k] = patch[k]; });
    if (patch.cap) { R.capSource = 'you'; savedR.capSource = 'you'; }
    T.store.set('routine', savedR);
    invalidate(); T.emit('routine');
  };
  T.resetRoutine = function () { savedR = {}; T.store.del('routine'); Object.keys(DEF).forEach(function (k) { R[k] = DEF[k]; }); invalidate(); T.emit('routine'); };
  // the planner's day for a moment: anything before the day starts belongs to the day before
  T.planDay = function (d) { d = new Date(d || Date.now()); return dkey(new Date(d.getTime() - R.dayStart * 36e5)); };

  // ---------------------------------------------------------------- what was planned and what got done, per day
  var planlog = T.store.get('planlog', {}), donelog = T.store.get('donelog', {});
  T.logDone = function (id) {
    var t = T.taskById(id); if (!t) return;
    var k = T.planDay(), size = t.agent === 'you' ? sizeOf(t) : 0.5;
    donelog[k] = (donelog[k] || 0) + size;
    T.store.set('donelog', donelog);
  };
  T.velocity = function () {
    var today = T.planDay(), keys = Object.keys(planlog).filter(function (k) { return k < today && k >= addDays(today, -14) && planlog[k] > 0; }).sort();
    var planned = 0, done = 0;
    keys.forEach(function (k) { planned += planlog[k]; done += donelog[k] || 0; });
    var scale = keys.length >= 3 && planned > 0 ? clamp(done / planned, 0.5, 1.25) : 1;
    return { scale: scale, days: keys.length, planned: planned, done: done,
      basis: keys.length >= 3 ? 'the last ' + keys.length + ' planned days finished ' + done + ' of ' + planned + ' slots' : keys.length ? 'only ' + T.plural(keys.length, 'planned day') + ' on record; three are needed before the plan scales itself' : 'no planned days on record yet; the plan runs at your stated capacity' };
  };

  // ---------------------------------------------------------------- teams and sprints: the organisation's shape, when there is one
  // A team is a file in the workspace (teams/<id>.md: name, members, projects); a sprint is another (sprints/<id>.md: name,
  // from, to, team). With neither, a project's group stands in for its team and the publishing sprint is the one sprint.
  var TEAMS = SEED.teams || [], SPRINTS = SEED.sprints || (SEED.sprint ? [{ id: 'sprint-1', name: SEED.sprint.label.split(',')[0], from: SEED.sprint.from, to: SEED.sprint.to }] : []);
  T.TEAMS = TEAMS; T.SPRINTS = SPRINTS;
  T.teamOf = function (pid) { for (var i = 0; i < TEAMS.length; i++) if ((TEAMS[i].projects || []).indexOf(pid) >= 0) return TEAMS[i].id; var p = T.P.get(pid); return p ? 'c:' + p.cluster : 'none'; };
  T.teamName = function (id) { for (var i = 0; i < TEAMS.length; i++) if (TEAMS[i].id === id) return TEAMS[i].name; if (id && id.indexOf('c:') === 0) return (T.clusterName[id.slice(2)] || id.slice(2)) + ' (group, no team file)'; return 'No team'; };
  T.sprintOf = function (at) { var k = T.planDay(at); for (var i = 0; i < SPRINTS.length; i++) if (k >= SPRINTS[i].from && k <= SPRINTS[i].to) return SPRINTS[i].id; return k < (SPRINTS[0] ? SPRINTS[0].from : '9999') ? 'before' : 'beyond'; };
  T.sprintName = function (id) { for (var i = 0; i < SPRINTS.length; i++) if (SPRINTS[i].id === id) return SPRINTS[i].name + ', ' + T.dm(fromKey(SPRINTS[i].from)) + ' to ' + T.dm(fromKey(SPRINTS[i].to)); return id === 'before' ? 'Before the sprint' : 'Beyond the sprint'; };

  // ---------------------------------------------------------------- items: everything that wants a slot of yours
  function sizeOf(t) {
    if (t.size) return t.size;
    var m = /(\d[\d,]*)\s*words/i.exec(t.title || '');
    if (m) { var w = +m[1].replace(/,/g, ''); return w >= 3000 ? 4 : w >= 1500 ? 3 : w >= 400 ? 2 : 1; }
    if (/full draft|write-up|explorable|pictorial|poster|skeleton|v1\b/i.test(t.title || '')) return 3;
    if (/smoke pass|device pass|verify|redraw|review the/i.test(t.title || '')) return 2;
    return 1;
  }
  T.sizeOf = sizeOf;
  var KIND = T.PLAN_KIND = { task: 'your work', gate: 'a gate only you can clear', brief: 'brief an agent', review: 'review what came back', send: 'send on the day', post: 'post', fixed: 'in the routine', session: 'training', break: 'a break', done: 'done' };
  function items() {
    var out = [];
    T.tasks.forEach(function (t) {
      if (t.status === 'done') return;
      var mine = t.agent === 'you', kind, size;
      if (t.kind === 'gate') { kind = 'gate'; size = 0.5; }
      else if (mine) { kind = 'task'; size = sizeOf(t); if (t.status === 'doing') size = Math.max(0.5, Math.round(size)); if (t.status === 'review') size = 0.5; }
      else if (t.status === 'review') { kind = 'review'; size = 0.5; }
      else if (t.status === 'doing') return;        // an agent has it; nothing from you until it comes back
      else { kind = 'brief'; size = 0.5; }
      out.push({ id: t.id, t: t, title: t.title, p: t.p, kind: kind, size: size, by: (t.by || []).slice(), status: t.status, mine: mine });
    });
    SEED.schedule.forEach(function (s) {
      if (T.isDone(s.id) || new Date(s.at).getTime() < Date.now() - DAY) return;
      (s.send || []).forEach(function (x, i) {
        if (x[1]) return;      // tied to a task, which carries it
        out.push({ id: 'send:' + s.id + ':' + i, title: x[0], p: s.p, kind: 'send', size: 0.5, by: [], due: s.at, sched: s, onDay: true });
      });
    });
    return out;
  }
  // the earliest dated thing downstream of a node, by the by-edges
  function deadlines(its) {
    var byId = {}; its.forEach(function (it) { byId[it.id] = it; });
    var memo = {};
    var all = T.tasks.concat(SEED.schedule);
    function dl(id, seen) {
      if (memo[id] !== undefined) return memo[id];
      seen = seen || {}; if (seen[id]) return null; seen[id] = 1;
      var best = null;
      all.forEach(function (n) {
        if ((n.by || []).indexOf(id) < 0) return;
        var d = n.at && !T.taskById(n.id) ? { at: n.at, id: n.id } : dl(n.id, seen);
        if (d && (!best || d.at < best.at)) best = d;
      });
      memo[id] = best;
      return best;
    }
    its.forEach(function (it) { if (it.due) { it.dueId = it.sched.id; return; } var d = dl(it.id); it.due = d ? d.at : null; it.dueId = d ? d.id : null; });
  }

  // ---------------------------------------------------------------- capacity, day by day
  function fixedOn(k) {
    var wd = (fromKey(k).getDay() + 6) % 7;
    return (R.fixed || []).filter(function (f) { return f.day ? f.day === k : f.wd === wd; });
  }
  function capacity(k, i, vel, today) {
    var wd = (fromKey(k).getDay() + 6) % 7, base = R.cap[wd] || 0, notes = [];
    var cap = base * vel.scale;
    if (vel.scale !== 1) notes.push('×' + vel.scale.toFixed(2) + ', ' + vel.basis);
    if (k === today) {
      var ck = T.lastCheckin(dkey(new Date()));
      if (ck) { var m = T.energyMult(ck.energy); if (m !== 1) { cap *= m; notes.push('energy ' + T.energyWord(ck.energy) + ', ×' + m); } }
    }
    fixedOn(k).forEach(function (f) { var slots = Math.round((f.to - f.from) * 60 / R.slotMin * 2) / 2; if (slots > 0) { cap -= slots; notes.push(f.label + ' takes ' + slots); } });
    (T.sessionsOn ? T.sessionsOn(k) : []).forEach(function (s) { if (s.hard >= 30 && k >= today) { cap -= 1; notes.push('recovery after ' + s.kind + ', −1'); } });
    cap = Math.max(0, Math.round(cap * 2) / 2);
    return { k: k, i: i, wd: wd, base: base, cap: cap, used: 0, items: [], notes: notes };
  }

  // ---------------------------------------------------------------- placement
  var cache = null;
  function invalidate() { cache = null; }
  T.plan = function () {
    if (cache && cache.today === T.planDay() && Date.now() - cache.at < 60000) return cache;
    var today = T.planDay(), vel = T.velocity(), days = [], idx = {};
    for (var i = 0; i < H; i++) { var k = addDays(today, i); days.push(capacity(k, i, vel, today)); idx[k] = i; }
    var its = items(); deadlines(its);
    var byId = {}; its.forEach(function (it) { byId[it.id] = it; });
    var ck = T.lastCheckin(dkey(new Date())), lowMood = ck && ck.mood <= -1;
    function rank(it) { return it.kind === 'send' ? 0 : it.status === 'doing' ? 1 : it.status === 'review' ? 2 : it.status === 'ready' ? 3 : 4; }
    its.forEach(function (it) { it.frees = T.frees(it.id); });
    its.sort(function (a, b) {
      var da = a.due || '9999', db = b.due || '9999';
      if (da.slice(0, 10) !== db.slice(0, 10)) return da < db ? -1 : 1;
      if (lowMood && a.size !== b.size) return a.size - b.size;             // a low day: the short wins first
      return rank(a) - rank(b) || b.frees - a.frees || a.size - b.size;
    });
    function dayIndexOf(at) { var k = T.planDay(at); return idx[k] != null ? idx[k] : (k < today ? 0 : H - 1); }
    var placed = {};
    function place(it, depth) {
      if (placed[it.id]) return placed[it.id];
      placed[it.id] = it; it.parts = [];
      var earliest = 0;
      it.by.forEach(function (b) {
        if (T.isDone(b)) return;
        var bi = byId[b];
        if (bi) { if (depth < 40) place(bi, depth + 1); if (bi.end != null) earliest = Math.max(earliest, bi.size >= 1 ? bi.end + 1 : bi.end); if (bi.unplaced) it.heldBy = (it.heldBy || []).concat([b]); }
        else {
          var n = T.node(b);
          if (!n) return;
          if (n.at && !T.taskById(b)) earliest = Math.max(earliest, dayIndexOf(n.at));               // a dated thing: not before its day
          else { earliest = Math.max(earliest, 1); it.waits = (it.waits || []).concat([n.agent ? T.E.get('a:' + n.agent).name : 'someone']); }   // an agent has it: tomorrow at the earliest
        }
      });
      var left = it.size, i2 = earliest;
      if (it.onDay) {
        i2 = clamp(dayIndexOf(it.due), 0, H - 1);
        days[i2].items.push({ it: it, slots: it.size }); days[i2].used += it.size; it.parts.push([i2, it.size]);
        it.start = it.end = i2; left = 0;
      }
      while (left > 0 && i2 < H) {
        var d = days[i2], free = d.cap - d.used;
        if (free > 0) { var take = Math.min(free, left); d.items.push({ it: it, slots: take }); d.used += take; it.parts.push([i2, take]); if (it.start == null) it.start = i2; it.end = i2; left -= take; }
        i2++;
      }
      if (left > 0) { it.unplaced = left; }
      if (it.due) { var di = dayIndexOf(it.due); it.dueIdx = di; it.late = it.end != null && it.end > di ? it.end - di : (it.unplaced ? H - di : 0); }
      return it;
    }
    its.forEach(function (it) { place(it, 0); });
    // the runway to each dated thing ahead
    var runways = [];
    SEED.schedule.forEach(function (s) {
      var t = new Date(s.at).getTime(); if (t < Date.now() - DAY || T.isDone(s.id)) return;
      var up = T.upstream(s.id).map(function (id) { return byId[id]; }).filter(Boolean);
      its.forEach(function (it) { if (it.sched === s) up.push(it); });
      var seen = {}; up = up.filter(function (it) { if (seen[it.id]) return false; seen[it.id] = 1; return true; });
      var allUp = T.upstream(s.id), doneUp = allUp.filter(function (id) { return T.isDone(id); }).length;
      var di = dayIndexOf(s.at), start = null, end = null, slots = 0, late = 0, unplaced = 0;
      up.forEach(function (it) { slots += it.size; if (it.start != null) { start = start == null ? it.start : Math.min(start, it.start); end = end == null ? it.end : Math.max(end, it.end); } if (it.unplaced) unplaced += it.unplaced; });
      if (end != null && end > di) late = end - di;
      if (unplaced) late = Math.max(late, H - di);
      runways.push({ s: s, id: s.id, at: s.at, dueIdx: di, items: up, start: start, end: end, slots: slots, late: late, unplaced: unplaced, fits: !late && !unplaced, doneUp: doneUp, allUp: allUp.length, gates: T.openGates(s.id).length });
    });
    runways.sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    // write today's planned slots down once, so velocity has something to compare against later
    if (planlog[today] == null) { planlog[today] = days[0].used; T.store.set('planlog', planlog); }
    cache = { today: today, at: Date.now(), days: days, items: its, byId: byId, runways: runways, vel: vel, idx: idx, lowMood: !!lowMood, checkin: ck };
    return cache;
  };
  T.planInvalidate = invalidate;
  ['tasks', 'checkin', 'routine', 'activity', 'body', 'notes'].forEach(function (ev) { T.on(ev, function () { invalidate(); T.emit('plan'); }); });

  // ---------------------------------------------------------------- what a day holds, beyond its slots
  // the steady posts, routine events, logged sessions and suggested breaks sit in the day too, as marks, not slots
  T.dayExtras = function (k, i) {
    var out = [], d = fromKey(k), pu = SEED.pulse;
    if (pu && k >= pu.from && k <= pu.to && pu.days.indexOf(d.getDay()) >= 0 && pu.off.indexOf(k) < 0) out.push({ kind: 'post', title: 'LinkedIn post', at: T.pad(pu.hourIst) + ':00', p: 'chakravyuha' });
    fixedOn(k).forEach(function (f) { out.push({ kind: 'fixed', title: f.label, at: T.pad(f.from) + ':00–' + T.pad(f.to) + ':00' }); });
    (T.sessionsOn ? T.sessionsOn(k) : []).forEach(function (s) { out.push({ kind: 'session', title: s.label, at: s.at ? T.hm(s.at) : '', session: s }); });
    if (i === 0 && T.breaksToday) T.breaksToday().forEach(function (b) { out.push({ kind: 'break', title: b.title, at: b.when, brk: b }); });
    return out;
  };

  // ---------------------------------------------------------------- one day, drawn as a column
  var MARK = {
    gate: '<path d="M0-5.2L5.2 0 0 5.2-5.2 0z" fill="rgb(165,147,255)"/>',
    send: '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke="rgb(236,232,228)"/>',
    post: '<circle r="2" fill="rgb(236,232,228)" fill-opacity=".7"/>',
    fixed: '<rect x="-4.5" y="-2.2" width="9" height="4.4" fill="none" stroke="rgba(236,232,228,.7)"/>',
    session: '<path d="M-5 3L0-4 5 3z" fill="none" stroke="rgb(236,232,228)" stroke-width="1.2"/>',
    break: '<path d="M-5 0h10M0-5v10" stroke="rgba(236,232,228,.75)" stroke-width="1.2"/>',
    done: '<path d="M-4.5 0.5l3 3 6-7" fill="none" stroke="rgb(199,239,158)" stroke-width="1.5"/>'
  };
  // your work is a cell; an agent's is a cell in their colour, hollow while it waits for your brief
  function cellFor(kind, seed) {
    if (kind === 'task') return T.cellMark(seed, { r: 4.8, fill: 'rgb(236,232,228)' });
    if (kind === 'brief') return T.cellMark(seed, { r: 4.6, stroke: 'rgb(53,224,255)', width: 1.3 });
    if (kind === 'review') return T.cellMark(seed, { r: 4.8, fill: 'rgba(53,224,255,.85)' });
    return null;
  }
  T.planMark = function (kind, seed) { return '<svg viewBox="-7 -7 14 14" aria-hidden="true">' + (MARK[kind] || cellFor(kind, seed || kind) || cellFor('task', seed || kind)) + '</svg>'; };
  function dueWord(it, plan) {
    if (!it.due) return '';
    var s = it.dueId && T.schedById(it.dueId), name = s ? s.title : T.dm(it.due), passed = T.planDay(it.due) < plan.today, d = it.dueIdx != null ? it.dueIdx : 0;
    // a send whose dated thing carries the same words says only when
    function core(t) { return String(t || '').replace(/^[^:]{1,22}:\s*/, '').toLowerCase().slice(0, 24); }
    if (s && (s.title === it.title || core(s.title) === core(it.title))) return passed ? 'was due ' + T.dm(it.due) : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : 'due in ' + d + 'd';
    return '→ ' + name + (passed ? ', was due ' + T.dm(it.due) : d === 0 ? ', today' : d === 1 ? ', tomorrow' : ', ' + d + 'd');
  }
  // host: where to draw; i: 0 today, 1 tomorrow, 2 the day after; opts.compact for small screens
  T.renderDay = function (host, i, opts) {
    opts = opts || {};
    var plan = T.plan(), d = plan.days[i], date = fromKey(d.k), today = i === 0;
    var col = el('section', { class: 'pd' + (today ? ' pd-today' : ''), 'aria-label': (today ? 'Today' : i === 1 ? 'Tomorrow' : 'The day after') + ', ' + T.dm(date) });
    var head = el('header', { class: 'pd-h' },
      el('span', { class: 'pd-k' }, today ? 'Today' : i === 1 ? 'Tomorrow' : 'Day after'),
      el('span', { class: 'pd-d' }, T.DAY[date.getDay()].slice(0, 3) + ' ' + T.dm(date)));
    col.appendChild(head);
    // the day's slots: filled where planned, hollow where free; the stroke counts what the routine or your energy took away
    var meter = el('div', { class: 'pd-m', title: d.cap + ' of ' + d.base + ' slots' + (d.notes.length ? ': ' + d.notes.join('; ') : '') + '. One slot is ' + R.slotMin + ' minutes.' });
    var full = Math.max(d.base, d.cap, Math.ceil(d.used)), used = d.used;
    for (var s = 0; s < full; s++) {
      var cls = 'pd-s';
      if (s + 1 <= used) cls += ' on'; else if (s < used) cls += ' half';
      if (s >= d.cap) cls += ' off';
      meter.appendChild(el('i', { class: cls }));
    }
    var cnt = el('span', { class: 'pd-c' }, d.used % 1 ? d.used.toFixed(1) : d.used, el('span', { class: 'of' }, ' / ' + d.cap + (d.cap !== d.base ? ' of ' + d.base : '')));
    col.appendChild(el('div', { class: 'pd-mr' }, meter, cnt));
    if (d.notes.length) col.appendChild(el('p', { class: 'pd-n' }, d.notes.join('; ')));
    if (today) {
      T.renderCheckin(col, !!opts.compact);
      if (plan.lowMood) col.appendChild(el('p', { class: 'pd-n' }, 'A low day: the short wins come first.'));
    }
    var list = el('ol', { class: 'pd-l' });
    var extras = T.dayExtras(d.k, i);
    extras.filter(function (x) { return x.kind === 'fixed' || x.kind === 'session' || x.kind === 'post'; }).forEach(function (x) { list.appendChild(extraRow(x)); });
    d.items.forEach(function (part) {
      var it = part.it, row = el('li', { class: 'pd-i k-' + it.kind, role: 'button', tabindex: '0',
        on: { click: function (ev) { if (it.t) T.openTask(it.id, ev.currentTarget); else if (it.sched) T.openTask(it.sched.id, ev.currentTarget); } } });
      row.appendChild(el('span', { class: 'mk', html: T.planMark(it.kind, it.id) }));
      var body = el('span', { class: 'pd-b' });
      body.appendChild(el('span', { class: 'pd-t' }, (it.kind === 'brief' ? 'Brief ' + T.E.get('a:' + it.t.agent).name + ': ' : it.kind === 'review' ? 'Review: ' : '') + it.title));
      var sub = [T.projectName(it.p)];
      if (part.slots !== it.size) sub.push(part.slots + ' of ' + it.size + ' slots' + (it.parts[0][0] === i ? ', starts here' : it.parts[it.parts.length - 1][0] === i ? ', finishes here' : ''));
      else if (it.size !== 1) sub.push(it.size + ' slots');
      if (it.waits) sub.push('after ' + it.waits.join(' and '));
      var dw = dueWord(it, plan); if (dw) sub.push(dw);
      if (it.late && !(it.due && T.planDay(it.due) < plan.today)) sub.push('late by ' + T.plural(it.late, 'day'));
      body.appendChild(el('span', { class: 'pd-s2' + (it.late ? ' late' : '') }, sub.join(' · ')));
      row.appendChild(body);
      if (it.t && today) row.appendChild(el('button', { class: 'pd-done', title: 'Done', 'aria-label': 'Mark done', on: { click: function (ev) { ev.stopPropagation(); T.moveTask(it.id, 'done'); } } }, '✓'));
      list.appendChild(row);
    });
    extras.filter(function (x) { return x.kind === 'break'; }).forEach(function (x) { list.appendChild(extraRow(x)); });
    if (!d.items.length) list.appendChild(el('li', { class: 'pd-e' }, d.cap ? 'Nothing planned here yet; the runway has room.' : 'No slots this day.'));
    col.appendChild(list);
    host.appendChild(col);
    return col;
  };
  function extraRow(x) {
    var row = el('li', { class: 'pd-i x k-' + x.kind, role: x.brk || x.session ? 'button' : null, tabindex: x.brk || x.session ? '0' : null,
      on: { click: function () { if (x.brk && T.openBody) T.openBody(x.brk.region); else if (x.session && T.openBody) T.openBody(); } } });
    row.appendChild(el('span', { class: 'mk', html: T.planMark(x.kind, x.title) }));
    var body = el('span', { class: 'pd-b' }, el('span', { class: 'pd-t' }, x.title));
    var sub = [KIND[x.kind]]; if (x.at) sub.unshift(x.at);
    if (x.session && x.session.segs) sub.push(x.session.segs.map(function (s) { return s.k + ' ' + s.min; }).join(', '));
    if (x.brk) sub.push(x.brk.why);
    body.appendChild(el('span', { class: 'pd-s2' }, sub.join(' · ')));
    row.appendChild(body);
    return row;
  }

  // ---------------------------------------------------------------- one day as a calendar column
  // Twenty-four hours from the day's start, your working window shaded, every block placed on the clock: fixed events
  // and sessions where they are, posts at their hour, and the plan's slots laid into the window from its start, one
  // after another with a short break between, stepping round whatever is already there.
  function hourOf(at) { var d = new Date(at); return d.getHours() + d.getMinutes() / 60; }
  function off(h) { return ((h - R.dayStart) % 24 + 24) % 24; }   // hours since the day began
  function layoutDay(plan, i) {
    var d = plan.days[i], blocks = [], busy = [];
    function add(b) { blocks.push(b); if (b.hard) busy.push([b.t0, b.t1]); }
    T.dayExtras(d.k, i).forEach(function (x) {
      if (x.kind === 'fixed') { var f = (R.fixed || []).filter(function (q) { return q.label === x.title; })[0]; if (f) add({ kind: 'fixed', title: x.title, t0: off(f.from), t1: off(f.to), hard: true }); }
      else if (x.kind === 'session' && x.session) { var t0 = off(hourOf(x.session.at)); add({ kind: 'session', title: x.title, t0: t0, t1: t0 + (x.session.min || 60) / 60, hard: true, session: x.session, sub: (x.session.segs || []).map(function (g) { return g.k + ' ' + g.min; }).join(', ') }); }
      else if (x.kind === 'post') { var tp = off(SEED.pulse.hourIst); add({ kind: 'post', title: x.title, t0: tp, t1: tp + 0.25, hard: false }); }
    });
    var slot = R.slotMin / 60, gap = 10 / 60, t = off(R.window[0]), end = t + 24;
    function free(a, b) { return !busy.some(function (q) { return a < q[1] && b > q[0]; }); }
    var breaks = i === 0 && T.breaksToday ? T.breaksToday().filter(function (b) { return b.region || b.when === 'now'; }) : [], bi = 0;
    d.items.forEach(function (part) {
      var len = part.slots * slot + Math.max(0, Math.ceil(part.slots) - 1) * gap;
      while (!free(t, t + len) && t < end) t += 0.25;
      if (t >= end) return;
      add({ kind: part.it.kind, title: part.it.title, t0: t, t1: t + len, it: part.it, part: part, hard: false });
      t += len;
      if (breaks.length && bi < breaks.length && part.slots >= 1) { add({ kind: 'break', title: breaks[bi].title, sub: breaks[bi].why, t0: t, t1: t + gap, brk: breaks[bi], hard: false }); bi++; }
      t += gap;
    });
    return blocks;
  }
  T.renderDayCal = function (host, i, opts) {
    opts = opts || {};
    var plan = T.plan(), d = plan.days[i], date = fromKey(d.k), today = i === 0, blocks = layoutDay(plan, i);
    var col = el('section', { class: 'pd pd-cal' + (today ? ' pd-today' : ''), 'aria-label': (today ? 'Today' : i === 1 ? 'Tomorrow' : 'The day after') + ', ' + T.dm(date) });
    var top = el('div', { class: 'pd-top' }); col.appendChild(top);
    top.appendChild(el('header', { class: 'pd-h' }, el('span', { class: 'pd-k' }, today ? 'Today' : i === 1 ? 'Tomorrow' : 'Day after'), el('span', { class: 'pd-d' }, T.DAY[date.getDay()].slice(0, 3) + ' ' + T.dm(date))));
    var meter = el('div', { class: 'pd-m', title: d.cap + ' of ' + d.base + ' slots' + (d.notes.length ? ': ' + d.notes.join('; ') : '') + '. One slot is ' + R.slotMin + ' minutes.' });
    var full = Math.max(d.base, d.cap, Math.ceil(d.used));
    for (var sI = 0; sI < full; sI++) { var cls = 'pd-s'; if (sI + 1 <= d.used) cls += ' on'; else if (sI < d.used) cls += ' half'; if (sI >= d.cap) cls += ' off'; meter.appendChild(el('i', { class: cls })); }
    top.appendChild(el('div', { class: 'pd-mr' }, meter, el('span', { class: 'pd-c' }, d.used % 1 ? d.used.toFixed(1) : d.used, el('span', { class: 'of' }, ' / ' + d.cap + (d.cap !== d.base ? ' of ' + d.base : '')))));
    if (d.notes.length) top.appendChild(el('p', { class: 'pd-n' }, d.notes.join('; ')));
    if (today) { T.renderCheckin(top, true); if (plan.lowMood) top.appendChild(el('p', { class: 'pd-n' }, 'A low day: the short wins come first.')); }
    var cal = el('div', { class: 'cal', role: 'list' });
    var ws = off(R.window[0]), we = off(R.window[1]); if (we <= ws) we += 24;
    cal.appendChild(el('i', { class: 'cal-win', style: { top: (ws / 24 * 100) + '%', height: (Math.min(24, we) - ws) / 24 * 100 + '%' } }));
    if (we > 24) cal.appendChild(el('i', { class: 'cal-win', style: { top: '0%', height: ((we - 24) / 24 * 100) + '%' } }));
    for (var h = 0; h < 24; h += 3) {
      var hh = (R.dayStart + h) % 24;
      cal.appendChild(el('span', { class: 'cal-h', style: { top: (h / 24 * 100) + '%' } }, T.pad(hh)));
      cal.appendChild(el('i', { class: 'cal-l', style: { top: (h / 24 * 100) + '%' } }));
    }
    if (today) { var nowH = off(hourOf(Date.now())); cal.appendChild(el('i', { class: 'cal-now', style: { top: (nowH / 24 * 100) + '%' } })); }
    blocks.forEach(function (b) {
      var top = b.t0 / 24 * 100, hgt = Math.max(0.6, (b.t1 - b.t0) / 24 * 100), tall = (b.t1 - b.t0) >= 0.6;
      var it = b.it, title = (b.kind === 'brief' && it ? 'Brief ' + T.E.get('a:' + it.t.agent).name + ': ' : b.kind === 'review' ? 'Review: ' : '') + b.title;
      var blk = el('div', { class: 'cal-b k-' + b.kind + (tall ? '' : ' thin') + (it && it.late && !(it.due && T.planDay(it.due) < plan.today) ? ' late' : ''), role: 'listitem', tabindex: '0', style: { top: top + '%', height: hgt + '%' },
        title: title + (b.sub ? ' — ' + b.sub : '') + (it && it.due ? ' ' + dueWord(it, plan) : ''),
        on: { click: function (ev) { if (it && it.t) T.openTask(it.id, ev.currentTarget); else if (it && it.sched) T.openTask(it.sched.id, ev.currentTarget); else if ((b.brk || b.session) && T.openBody) T.openBody(b.brk ? b.brk.region : null); },
          keydown: function (ev) { if (ev.key === 'Enter') ev.currentTarget.click(); } } });
      blk.appendChild(el('span', { class: 'mk', html: T.planMark(b.kind, it ? it.id : b.title) }));
      var body = el('span', { class: 'cal-t' }, el('b', null, title));
      var sub = [];
      if (it) { sub.push(T.projectName(it.p)); if (b.part && b.part.slots !== it.size) sub.push(b.part.slots + ' of ' + it.size); var dw = dueWord(it, plan); if (dw) sub.push(dw); }
      if (b.sub) sub.push(b.sub);
      if (sub.length && tall) body.appendChild(el('span', { class: 'cal-s' }, sub.join(' · ')));
      blk.appendChild(body);
      if (it && it.t && today) blk.appendChild(el('button', { class: 'pd-done', title: 'Done', 'aria-label': 'Mark done', on: { click: function (ev) { ev.stopPropagation(); T.moveTask(it.id, 'done'); } } }, '✓'));
      cal.appendChild(blk);
    });
    if (!blocks.length) cal.appendChild(el('p', { class: 'pd-e cal-e' }, d.cap ? 'Nothing planned here yet; the runway has room.' : 'No slots this day.'));
    col.appendChild(cal);
    host.appendChild(col);
    return col;
  };

  // the three days, side by side or stacked, as clock faces unless a list is asked for
  T.renderSprint = function (host, opts) {
    T.clear(host);
    var plan = T.plan();
    var head = el('p', { class: 'pd-hd' }, el('span', { class: 'yf-ah' }, 'Next three days'),
      el('span', { class: 'pd-hs' }, 'Slots of ' + R.slotMin + ' min; the day starts ' + T.pad(R.dayStart) + ':00' + (plan.vel.scale !== 1 ? '; planned at ×' + plan.vel.scale.toFixed(2) : '')));
    host.appendChild(head);
    var wrap = el('div', { class: 'pd-w' });
    for (var i = 0; i < 3; i++) (opts && opts.list ? T.renderDay : T.renderDayCal)(wrap, i, opts);
    host.appendChild(wrap);
  };

  // ---------------------------------------------------------------- the plan, in words, for Ask
  T.planSummary = function () {
    var plan = T.plan(), d = plan.days[0], lines = [];
    lines.push('Today, ' + T.dm(fromKey(d.k)) + ': ' + d.used + ' of ' + d.cap + ' slots planned' + (d.notes.length ? ' (' + d.notes.join('; ') + ')' : '') + '.');
    d.items.slice(0, 6).forEach(function (p) { lines.push('• ' + (p.it.kind === 'brief' ? 'Brief: ' : p.it.kind === 'review' ? 'Review: ' : p.it.kind === 'gate' ? 'Gate: ' : '') + p.it.title + (p.it.due ? ' → ' + T.dm(p.it.due) : '')); });
    var late = plan.runways.filter(function (r) { return !r.fits; });
    lines.push(late.length ? late.length + ' of ' + plan.runways.length + ' runways run past their date: ' + late.slice(0, 3).map(function (r) { return r.s.title + (r.late ? ' by ' + T.plural(r.late, 'day') : ''); }).join('; ') + '.' : 'Every runway reaches its date at this capacity.');
    lines.push('Capacity: ' + plan.vel.basis + '.');
    return lines;
  };
})();

/* dependencies: one tree per goal. Read left to right: what must clear first, then what it frees.
   Line style is the relation: solid = depends on, dashed = delayed by, dotted = stalled at a gate. */
(function () {
  'use strict';
  var T = window.T, S = T.S, SEED = T.SEED, el = T.el, sv = T.sv;

  function chainOf(goalId, maxLevel) {
    var level = {}, order = [goalId], cut = {};
    level[goalId] = 0;
    // longest distance to the goal decides the column
    for (var i = 0; i < order.length; i++) {
      var n = T.node(order[i]);
      if (!n) continue;
      (n.by || []).forEach(function (b) {
        if (!T.node(b)) return;
        var d = level[order[i]] + 1;
        if (d > maxLevel) { cut[order[i]] = T.upstream(order[i]).length; return; }
        if (level[b] == null) { level[b] = d; order.push(b); }
        else if (d > level[b]) { level[b] = d; order.push(b); }
      });
    }
    var ids = Object.keys(level), max = 0;
    ids.forEach(function (id) { max = Math.max(max, level[id]); });
    var cols = [];
    for (var c = 0; c <= max; c++) cols.push([]);
    ids.forEach(function (id) { cols[max - level[id]].push(id); });
    var edges = [];
    ids.forEach(function (id) { (T.node(id).by || []).forEach(function (b) { if (level[b] != null) edges.push([b, id]); }); });
    // order each column by where its dependants sit, right to left
    var row = {};
    row[goalId] = 0;
    for (var k = cols.length - 2; k >= 0; k--) {
      cols[k].forEach(function (id) {
        var t = edges.filter(function (e) { return e[0] === id && row[e[1]] != null; }).map(function (e) { return row[e[1]]; });
        row['_' + id] = t.length ? t.reduce(function (a, b) { return a + b; }, 0) / t.length : 0;
      });
      cols[k].sort(function (a, b) { return row['_' + a] - row['_' + b]; });
      cols[k].forEach(function (id, i) { row[id] = i; });
    }
    return { goal: goalId, cols: cols, edges: edges, ids: ids, cut: cut };
  }

  function stateOf(n) {
    if (T.isDone(n.id)) return 'done';
    if (n.kind === 'gate') return 'gate';
    if (!T.taskById(n.id)) return 'goal';
    if (T.openBlockers(n).length) return 'held';
    return n.status === 'doing' || n.status === 'review' ? 'doing' : 'open';
  }
  function glyph(st) {
    if (st === 'done') return el('i', { class: 'tick gl' });
    if (st === 'gate') return el('i', { class: 'dia gl' });
    if (st === 'goal') return el('i', { class: 'dia o gl' });
    if (st === 'doing') return el('i', { class: 'half gl' });
    return el('i', { class: 'dot-o gl' });
  }
  function sub(n, st) {
    if (st === 'gate') return (n.owner === 'you' ? 'yours' : n.owner) + (n.stalled ? ', ' + n.stalled : '');
    if (st === 'goal') return T.leftShort(n.at);
    if (st === 'done') return 'done';
    var b = [T.projectName(n.p)];
    if (n.slipped) b.push('slipped');
    else if (n.stalled) b.push(n.stalled);
    return b.join(', ');
  }

  function drawChain(ch, width, rem) {
    var nc = ch.cols.length, gapX = rem * 1.7, gapY = rem * 0.42, pano = S.mode === 'pano';
    var w = Math.min(rem * (pano ? 15 : 13), (width - gapX * (nc - 1)) / nc), h = Math.max(38, rem * (pano ? 3.2 : 2.95));
    var rows = 0;
    ch.cols.forEach(function (c) { rows = Math.max(rows, c.length); });
    var height = rows * h + (rows - 1) * gapY, pos = {};
    var total = nc * w + (nc - 1) * gapX, x0 = width - total;       // the goal sits at the right edge
    var box = el('div', { class: 'chain-g', style: { height: height + 'px' } });
    var svg = sv('svg', { 'aria-hidden': 'true' });
    box.appendChild(svg);
    var els = {}, edgeEls = [];
    ch.cols.forEach(function (col, ci) {
      var off = (height - (col.length * h + (col.length - 1) * gapY)) / 2;
      col.forEach(function (id, ri) {
        var n = T.node(id), st = stateOf(n), x = x0 + ci * (w + gapX), y = off + ri * (h + gapY);
        pos[id] = { x: x, y: y };
        var d = el('button', { class: 'dn ' + st, data: { id: id }, style: { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' },
          'aria-label': n.title }, glyph(st), el('span', { class: 'dn-x' }, n.title,
          el('span', { class: 'dn-s' }, ch.cut[id] ? ch.cut[id] + ' more upstream' : sub(n, st))));
        d.addEventListener('click', function (ev) { ev.stopPropagation(); T.openTask(id, d); });
        d.addEventListener('pointerenter', function () { light(id); });
        d.addEventListener('pointerleave', function () { light(null); });
        d.addEventListener('focus', function () { light(id); });
        d.addEventListener('blur', function () { light(null); });
        els[id] = d; box.appendChild(d);
      });
    });
    ch.edges.forEach(function (e) {
      var a = pos[e[0]], b = pos[e[1]], from = T.node(e[0]);
      var x1 = a.x + w, y1 = a.y + h / 2, x2 = b.x, y2 = b.y + h / 2, mx = (x1 + x2) / 2;
      var cls = 'edge' + (T.isDone(e[0]) ? ' done' : from.kind === 'gate' ? ' gate' : from.slipped ? ' slip' : '');
      var p = sv('path', { class: cls, d: 'M' + x1 + ' ' + y1 + 'C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + (x2 - 4) + ' ' + y2 });
      var head = sv('path', { class: 'edge' + (T.isDone(e[0]) ? ' done' : ''), d: 'M' + (x2 - 5) + ' ' + (y2 - 3) + 'L' + (x2 - 1) + ' ' + y2 + 'L' + (x2 - 5) + ' ' + (y2 + 3) });
      svg.appendChild(p); svg.appendChild(head);
      edgeEls.push({ e: e, p: p, h: head });
    });
    function light(id) {
      var wrapEl = box.parentNode;
      if (!wrapEl) return;
      wrapEl.classList.toggle('hl', !!id);
      var on = {};
      if (id) {
        on[id] = 1;
        (function up(x) { ch.edges.forEach(function (e) { if (e[1] === x && !on[e[0]]) { on[e[0]] = 1; up(e[0]); } }); })(id);
        (function down(x) { ch.edges.forEach(function (e) { if (e[0] === x && !on[e[1]]) { on[e[1]] = 1; down(e[1]); } }); })(id);
      }
      Object.keys(els).forEach(function (k) { els[k].classList.toggle('on', !!on[k]); });
      edgeEls.forEach(function (x) { var o = !!(on[x.e[0]] && on[x.e[1]]); x.p.classList.toggle('on', o); x.h.classList.toggle('on', o); });
    }
    return box;
  }

  T.renderDeps = function () {
    var host = T.$('#chains'), sum = T.$('#depsSum'), top = T.$('#depsTop');
    // drawn only when it can be seen: on the ultrawide it is a sheet that opens over the canopy
    if (!T.shown || !T.shown(T.$('#m-deps'))) return;
    T.clear(host); T.clear(sum); T.clear(top);
    var gates = T.tasks.filter(function (t) { return t.kind === 'gate' && t.status !== 'done'; });
    var held = T.tasks.filter(function (t) { return t.status !== 'done' && T.openBlockers(t).length; });
    var yours = gates.filter(function (g) { return g.owner === 'you'; }).length;
    sum.appendChild(el('b', null, T.plural(gates.length, 'open gate')));
    sum.appendChild(document.createTextNode(' hold ' + T.plural(held.length, 'task') + '. ' + yours + ' of them are yours to clear.'));
    T.$('#depsN').textContent = String(held.length);

    gates.forEach(function (g) { g._f = T.frees(g.id); });
    gates.slice().sort(function (a, b) { return b._f - a._f; }).slice(0, 3).forEach(function (g) {
      top.appendChild(el('button', { class: 'row', on: { click: function (ev) { T.openTask(g.id, ev.currentTarget); } } }, el('i', { class: 'dia' }),
        el('span', { class: 'row-t' }, g.title), el('span', { class: 'row-r' }, 'frees ' + g._f)));
    });

    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var depth = S.mode === 'pano' ? 3 : 4;
    var chains = SEED.chains.map(function (id) { return chainOf(id, depth); });
    function touches(ch) { return ch.ids.some(function (id) { var n = T.node(id); return T.taskById(id) ? T.taskInLens(n) : T.inLens(n.p); }); }
    function when(ch) { var g = T.node(ch.goal); return g.at ? new Date(g.at).getTime() : 9e15; }
    chains.sort(function (a, b) { return (touches(b) ? 1 : 0) - (touches(a) ? 1 : 0) || when(a) - when(b); });
    var shown = 0, width = 0;
    chains.forEach(function (ch) {
      var g = T.node(ch.goal), open = ch.ids.filter(function (id) { var n = T.node(id); return n.kind === 'gate' && !T.isDone(id); }).length;
      var wrap = el('div', { class: 'chain' + (S.lens && !touches(ch) ? ' dim' : '') });
      var head = el('div', { class: 'chain-h' }, el('span', { class: 'chain-t' }, g.title),
        el('span', { class: 'chain-d' }, (g.at ? T.dm(g.at) + ', ' + T.leftShort(g.at) + (open ? ', ' : '') : '') + (open ? T.plural(open, 'gate') + ' open' : '')));
      wrap.appendChild(head);
      host.appendChild(wrap);
      width = wrap.clientWidth || host.clientWidth;
      wrap.appendChild(drawChain(ch, width, rem));
      shown++;
      if (S.mode === 'pano' && host.scrollHeight > host.clientHeight + 1 && shown > 1) { host.removeChild(wrap); shown--; }
    });
    var more = chains.length - shown;
    T.$('#depsMore').textContent = more > 0 ? '+ ' + T.plural(more, 'more chain') + '. Set a lens to bring one forward.' : '';
  };
})();

/* time, as words: the clocks counting down, the nudges in the order they will arrive, the agenda for a phone, and the
   readouts on the glass over the flight path. The flight path itself is drawn in the canopy (space.js). */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, el = T.el, sv = T.sv;
  var LANES = [['release', 'Release'], ['research', 'Research'], ['publish', 'Publish']];
  var DAYMS = 864e5;
  var MINOR = { S: 'Stack Overflow', M: 'Medium', N: 'Newsletter' };

  function marker(s) {
    if (s.hard && s.committed) return el('i', { class: 'dia s mk' });
    if (s.hard) return el('i', { class: 'dia o mk' });
    return el('i', { class: 'dot-o mk' });
  }
  function itemTip(s) {
    var f = document.createDocumentFragment(), d = new Date(s.at);
    f.appendChild(el('b', null, s.title));
    f.appendChild(el('span', { class: 'v' }, T.DAY[d.getDay()] + ' ' + T.dm(d) + ' ' + d.getFullYear() + ', ' + T.hm(d) + ' your time' + (s.where ? ' (' + s.where + ')' : '')));
    f.appendChild(el('span', { class: 'v' }, el('strong', null, T.leftShort(s.at)), s.hard ? (s.committed ? ', fixed date' : ', fixed date, not committed') : s.minor ? ', ' + MINOR[s.minor] : ', your target'));
    if (s.send) {
      var ready = s.send.filter(function (x) { return x[1] && T.isDone(x[1]); }).length;
      f.appendChild(el('span', { class: 'k' }, 'To send, ' + ready + ' of ' + s.send.length + ' ready'));
      f.appendChild(el('span', { class: 'v' }, s.send.map(function (x) { return x[0]; }).join('; ')));
    }
    var nz = T.nudgesFor(s).filter(function (n) { return n.when.getTime() > Date.now(); });
    if (nz.length) {
      f.appendChild(el('span', { class: 'k' }, 'Nudges ahead'));
      f.appendChild(el('span', { class: 'v' }, nz.map(function (n) { return T.dm(n.when) + ' ' + n.label; }).join(', ')));
    }
    var og = T.openGates(s.id);
    if (og.length) {
      f.appendChild(el('span', { class: 'k' }, 'Open gates upstream'));
      f.appendChild(el('span', { class: 'v' }, og.map(function (b) { return T.node(b).title; }).join('; ')));
    }
    if (s.note) { f.appendChild(el('span', { class: 'k' }, 'Note')); f.appendChild(el('span', { class: 'v' }, s.note)); }
    return f;
  }

  T.itemTip = itemTip;
  T.renderHorizon = function () {
    renderSide();
    renderAgenda();
  };

  // ---- on the glass over the flight path: the fixed dates counting down, the next nudge, the next things to send
  function byAt(a, b) { return new Date(a.at) - new Date(b.at); }
  function readout(s, sub, send) {
    var b = el('button', { class: 'ro' + (send ? ' send' : ''), 'aria-label': s.title + ', ' + T.leftShort(s.at) },
      el('span', { class: 'ro-t' }, s.hard && s.committed ? el('i', { class: 'dia s' }) : null, s.title), T.countdown(s.at), el('span', { class: 'ro-s' }, sub));
    b.addEventListener('click', function () { T.tip.hide(); T.openTask(s.id, b); });
    b.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') T.tip.show(itemTip(s), ev.clientX, ev.clientY); });
    b.addEventListener('pointerleave', T.tip.hide);
    return b;
  }
  T.renderHud = function () {
    var L = T.$('#hudL'), R = T.$('#hudR'), N = T.$('#hudN');
    if (!L) return;
    T.clear(L); T.clear(R); T.clear(N);
    var now = Date.now(), pano = S.mode === 'pano';
    SEED.schedule.filter(function (s) { return s.hard && s.committed && new Date(s.at).getTime() > now && T.inLens(s.p); })
      .sort(byAt).slice(0, pano ? 3 : 1).forEach(function (s) {
        var ready = s.send ? s.send.filter(function (x) { return x[1] && T.isDone(x[1]); }).length : null;
        L.appendChild(readout(s, T.DAY[new Date(s.at).getDay()].slice(0, 3) + ' ' + T.dm(s.at) + (s.where ? ', ' + s.where : '') +
          (ready != null ? ', ' + ready + ' of ' + s.send.length + ' ready' : ''), false));
      });
    SEED.schedule.filter(function (s) { return !(s.hard && s.committed) && new Date(s.at).getTime() > now && T.inLens(s.p); })
      .sort(byAt).slice(0, pano ? 2 : 1).forEach(function (s) {
        R.appendChild(readout(s, (s.minor ? MINOR[s.minor] : s.hard ? 'fixed date' : 'your target') + ', ' + T.dayTime(s.at), true));
      });
    var nx = T.upcomingNudges(1, true)[0];
    if (!L.children.length && !R.children.length && !nx) {
      N.appendChild(el('span', null, 'Nothing dated in this lens. Esc for all work.'));
      return;
    }
    if (nx) {
      var b = el('button', { class: 'hud-nb' }, el('span', null, el('i', { class: 'bell' + (nx.send ? ' s' : '') }), 'Next nudge, ' + T.DAY[nx.when.getDay()].slice(0, 3) + ' ' + T.hm(nx.when)),
        el('b', null, nx.item.title + ', ' + nx.label));
      b.addEventListener('click', function () { T.openTask(nx.item.id, b); });
      N.appendChild(b);
    }
  };

  // ---- the clocks: committed fixed dates, then the next send, then the nudges in order
  function renderSide() {
    var cd = T.$('#clocks'), nz = T.$('#nudges');
    if (!cd) return;
    T.clear(cd); T.clear(nz);
    var now = Date.now();
    var hard = SEED.schedule.filter(function (s) { return s.hard && s.committed && new Date(s.at).getTime() > now && T.inLens(s.p); })
      .sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    var next = SEED.schedule.filter(function (s) { return !s.hard && new Date(s.at).getTime() > now && T.inLens(s.p); })
      .sort(function (a, b) { return new Date(a.at) - new Date(b.at); })[0];
    var rows = (next ? [next] : []).concat(hard).slice(0, S.mode === 'pano' ? 4 : 6);
    rows.forEach(function (s, i) {
      var ready = s.send ? s.send.filter(function (x) { return x[1] && T.isDone(x[1]); }).length : null;
      var sub = s === next ? 'Next send, ' + T.dayTime(s.at) : T.DAY[new Date(s.at).getDay()].slice(0, 3) + ' ' + T.dm(s.at) + ', ' + (s.where || T.hm(s.at));
      if (ready != null) sub += ', ' + ready + ' of ' + s.send.length + ' ready';
      cd.appendChild(el('button', { class: 'clock-r' + (i === 0 ? ' first' : ''), on: { click: function (ev) { T.openTask(s.id, ev.currentTarget); } } },
        el('span', { class: 'row-t' }, s.title), T.countdown(s.at), el('span', { class: 'row-s' }, sub)));
    });
    if (!rows.length) cd.appendChild(el('p', { class: 'empty' }, 'No dates in this lens.'));
    T.upcomingNudges(S.mode === 'pano' ? 5 : 8, true).forEach(function (n) {
      nz.appendChild(el('button', { class: 'row', on: { click: function (ev) { T.openTask(n.item.id, ev.currentTarget); } } },
        el('i', { class: n.send ? 'bell s' : 'bell' }),
        el('span', null, el('span', { class: 'row-t' }, n.item.title), el('span', { class: 'row-s' }, n.label + (n.send ? ', push and calendar' : ', push'))),
        el('span', { class: 'row-r' }, T.DAY[n.when.getDay()].slice(0, 3) + ' ' + T.dm(n.when))));
    });
  }

  // phone: the same schedule as a list
  function renderAgenda() {
    var host = T.$('#agenda');
    if (!host) return;
    T.clear(host);
    var now = Date.now();
    var items = SEED.schedule.filter(function (s) { return new Date(s.at).getTime() > now - DAYMS; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); }), month = null, box = null;
    items.forEach(function (s) {
      var d = new Date(s.at), key = T.MONL[d.getMonth()] + ' ' + d.getFullYear();
      if (key !== month) { month = key; box = el('div', { class: 'ag-day' }, el('div', { class: 'ag-m' }, key)); host.appendChild(box); }
      var gates = T.openGates(s.id).length;
      var subt = T.DAY[d.getDay()].slice(0, 3) + ' ' + T.dm(d) + ', ' + T.hm(d) + (s.hard ? (s.committed ? ', fixed' : ', fixed, not committed') : s.minor ? ', ' + MINOR[s.minor] : ', target') +
        (gates ? ', ' + T.plural(gates, 'gate') + ' open' : '');
      var right = s.hard && s.committed ? T.countdown(s.at) : el('span', { class: 'row-r' }, T.leftShort(s.at).replace('in ', ''));
      box.appendChild(el('button', { class: 'row' + (T.inLens(s.p) ? '' : ' dim') + (s.minor ? ' minor' : ''), on: { click: function (ev) { T.openTask(s.id, ev.currentTarget); } } },
        s.minor ? el('i', { class: 'mk-l' }, s.minor) : el('i', { class: s.hard ? (s.committed ? 'dia s' : 'dia o') : 'dot-o' }),
        el('span', null, el('span', { class: 'row-t', style: { 'white-space': 'normal' } }, s.title), el('span', { class: 'row-s', style: { 'white-space': 'normal' } }, subt)),
        right));
    });
  }
})();

/* agents, vitals, signal and focus. Signal and focus are written as widgets: an id, the channels
   they read, and a render function. More widgets register the same way. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, el = T.el, sv = T.sv;

  function lensProjects() { return G.projects.filter(function (p) { return T.inLens(p.id); }); }

  // ------------------------------------------------------------ agents
  T.renderAgents = function () {
    var box = T.$('#agentRows'); T.clear(box);
    var ps = lensProjects(), tot = {}, sum = 0, max = 1;
    ps.forEach(function (p) { Object.keys(p.agents).forEach(function (a) { tot[a] = (tot[a] || 0) + p.agents[a]; sum += p.agents[a]; }); });
    G.agents.forEach(function (a) { max = Math.max(max, tot[a.id] || 0); });
    G.agents.forEach(function (a) {
      var n = tot[a.id] || 0;
      var row = el('button', { class: 'ag' + (S.lens === 'a:' + a.id ? ' sel' : '') + (n ? '' : ' dim'), on: { click: function () { T.setLens('a:' + a.id); } } },
        T.agentGlyph(a.id), el('span', { class: 'ag-n' }, a.name),
        el('span', { class: 'ag-b' }, el('i', { style: { width: (n / max * 100).toFixed(1) + '%' } })),
        el('span', { class: 'ag-p' }, sum ? T.pct(n / sum) : '0%'),
        el('span', { class: 'ag-r' }, SEED.agentRoles[a.id] || ''),
        el('span', { class: 'ag-l' }, T.int(n) + ', last ' + (G.agent_last[a.id] ? T.dm(G.agent_last[a.id]) : 'none')));
      box.appendChild(row);
    });
    T.$('#agentsN').textContent = T.int(sum);

    // commits a week by who made them
    var weeks = {}, order = [];
    ps.forEach(function (p) {
      Object.keys(p.weeks || {}).forEach(function (w) {
        var c = p.weeks[w], x = weeks[w] = weeks[w] || [0, 0, 0];
        x[0] += c.person || 0; x[1] += (c.claude || 0) + (c.named || 0); x[2] += c.codex || 0;
      });
    });
    var start = new Date('2026-05-04T00:00:00'), end = new Date(G.scanned_at);
    for (var d = new Date(start); d <= end; d = new Date(d.getTime() + 7 * 864e5)) {
      order.push(d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()));
    }
    var host = T.$('#agentWeeks'); T.clear(host);
    var W = host.clientWidth || 300, H = Math.max(54, Math.min(110, W * 0.26)), top = 12, bot = 14, mx = 1;
    order.forEach(function (w) { var x = weeks[w]; if (x) mx = Math.max(mx, x[0] + x[1] + x[2]); });
    var svg = sv('svg', { class: 'mini', viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': 'Commits a week by you, Claude and Codex' });
    var slot = W / order.length, bw = Math.min(14, slot * 0.62);
    svg.appendChild(sv('line', { x1: 0, x2: W, y1: H - bot, y2: H - bot, stroke: 'rgba(255,255,255,.14)' }));
    svg.appendChild(sv('text', { x: 0, y: 9, 'font-size': 9 }, 'peak ' + T.int(mx) + ' a week'));
    order.forEach(function (w, i) {
      var x = weeks[w] || [0, 0, 0], bx = i * slot + (slot - bw) / 2, y = H - bot - 1, dd = new Date(w + 'T00:00:00');
      [['bar-you', x[0]], ['bar-claude', x[1]], ['bar-codex', x[2]]].forEach(function (s) {
        if (!s[1]) return;
        var h = Math.max(2, s[1] / mx * (H - top - bot - 2));
        y -= h;
        svg.appendChild(sv('rect', { class: s[0], x: bx.toFixed(1), y: y.toFixed(1), width: bw.toFixed(1), height: Math.max(1, h - 1.5).toFixed(1), rx: 1.5 }));
      });
      if (dd.getDate() <= 7) svg.appendChild(sv('text', { x: bx.toFixed(1), y: H - 3, 'font-size': 9 }, T.MON[dd.getMonth()]));
      var hit = sv('rect', { x: (i * slot).toFixed(1), y: 0, width: slot.toFixed(1), height: H, fill: 'transparent' });
      hit.addEventListener('pointerenter', function (ev) {
        var f = document.createDocumentFragment();
        f.appendChild(el('b', null, 'Week of ' + T.dm(dd)));
        f.appendChild(el('span', { class: 'v' }, el('strong', null, T.int(x[0] + x[1] + x[2])), ' commits'));
        f.appendChild(el('span', { class: 'v' }, 'You ' + x[0] + ', Claude ' + x[1] + ', Codex ' + x[2]));
        T.tip.show(f, ev.clientX, ev.clientY);
      });
      hit.addEventListener('pointerleave', T.tip.hide);
      svg.appendChild(hit);
    });
    host.appendChild(svg);

    // the loop: where work is sitting right now
    var tasks = T.tasks.filter(T.taskInLens), loop = T.$('#loop'); T.clear(loop);
    var c = function (f) { return tasks.filter(f).length; };
    [['Briefed', c(function (t) { return t.kind !== 'gate' && (t.status === 'ready' || t.status === 'backlog'); })],
      ['Building', c(function (t) { return t.kind !== 'gate' && t.status === 'doing'; })],
      ['In review', c(function (t) { return t.status === 'review'; })],
      ['Waiting on you', c(function (t) { return t.kind === 'gate' && t.status !== 'done'; }), true],
      ['Done', c(function (t) { return t.status === 'done'; })]].forEach(function (s) {
      loop.appendChild(el('div', { class: s[2] ? 'stuck' : '' }, el('b', null, String(s[1])), el('span', null, s[0])));
    });

    // open work: pull requests waiting, grouped by branch, newest first
    var ow = T.$('#openWork'); T.clear(ow);
    var cs = G.changes.filter(function (c) { return T.changeInLens(c) && c.agent !== 'bot'; });
    var waiting = 0; cs.forEach(function (c) { waiting += c.repos.length; });
    T.$('#openN').textContent = waiting ? T.plural(waiting, 'pull request') + ' open' : '';
    cs.slice(0, S.mode === 'pano' ? 4 : 10).forEach(function (c) {
      var where = c.repos.length > 1 ? T.plural(c.repos.length, 'repo') : T.projectName(c.repos[0][0]);
      var b = el('button', { class: 'row' }, T.agentGlyph(c.agent, Date.now() - new Date(c.last).getTime() < 3 * 36e5),
        el('span', null, el('span', { class: 'row-t' }, c.title), el('span', { class: 'row-s' }, where + ', ' + c.who.slice(0, 2).join(', '))),
        el('span', { class: 'row-r' }, T.ago(c.last)));
      b.addEventListener('click', function () { T.openChange(c, b); });
      ow.appendChild(b);
    });
    if (cs.length > (S.mode === 'pano' ? 4 : 10)) ow.appendChild(el('li', { class: 'more' }, '+ ' + (cs.length - (S.mode === 'pano' ? 4 : 10)) + ' more on the board'));
    // on the ultrawide nothing scrolls: keep the rows that fit and count the rest
    if (S.mode === 'pano') {
      var mod = T.$('#m-agents'), rows = T.$$('#openWork > button'), cut = 0;
      while (rows.length && mod.scrollHeight > mod.clientHeight + 1) { rows.pop().remove(); cut++; }
      if (cut) {
        var more = ow.querySelector('.more'), left = cs.length - rows.length;
        if (!more) { more = el('li', { class: 'more' }); ow.appendChild(more); }
        more.textContent = left ? '+ ' + left + ' more on the board' : '';
        if (!rows.length) more.textContent = 'All ' + cs.length + ' are on the board, under In review.';
      }
    }
  };

  // ------------------------------------------------------------ vitals
  T.renderVitals = function () {
    var ps = lensProjects(), scan = ps.filter(function (p) { return p.src === 'scan'; });
    var commits = 0, you = 0, branches = 0;
    scan.forEach(function (p) { commits += p.commits; you += p.agents.you || 0; branches += p.branches || 0; });
    // leverage: agent hours for each hour of yours, from commit times, last four weeks that have data
    var keys = Object.keys(G.agent_hours).concat(Object.keys(G.work_hours)).filter(function (k) { return k >= '2026-09-08'; });
    var ah = 0, yh = 0;
    keys.filter(function (k, i, a) { return a.indexOf(k) === i; }).forEach(function (k) {
      var a = G.agent_hours[k] || {}; ah += (a.claude || 0) + (a.codex || 0); yh += G.work_hours[k] || 0;
    });
    var st = T.$('#stats'); T.clear(st);
    function stat(v, label, off) { st.appendChild(el('div', { class: 'stat' + (off ? ' off' : '') }, el('b', null, v), el('span', null, label))); }
    stat(T.int(commits), 'commits since May');
    stat(commits ? T.pct(you / commits) : '0%', 'made by you');
    stat(yh ? Math.round(ah / yh) + '×' : '0', 'agent hours per hour of yours');
    var prs = 0, open = 0; scan.forEach(function (p) { prs += p.prs || 0; open += p.prs_open || 0; });
    stat(T.int(prs), 'pull requests, ' + open + ' open');
    stat(T.int(branches), 'branches');
    stat('\u2013', 'stars and forks, need a token', true);

    // your commits, sixteen weeks, one cell a day
    var heat = T.$('#heat'); T.clear(heat);
    var first = new Date(G.days[0][0] + 'T00:00:00'), lead = (first.getDay() + 6) % 7, i;
    for (i = 0; i < lead; i++) heat.appendChild(el('i', { style: { visibility: 'hidden' } }));
    G.days.forEach(function (r) {
      var n = r[1], l = n === 0 ? 0 : n < 3 ? 1 : n < 10 ? 2 : n < 30 ? 3 : 4;
      heat.appendChild(el('i', { data: { l: l }, title: T.dm(r[0]) + ': ' + T.plural(n, 'commit') }));
    });
    // when you commit
    var hh = T.$('#hours'); T.clear(hh);
    var W = hh.clientWidth || 200, H = Math.max(44, Math.min(74, W * 0.3)), mx = Math.max.apply(null, G.hours_ist), slot = W / 24;
    var svg = sv('svg', { class: 'mini', viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': 'Your commits by hour of day, India time' });
    svg.appendChild(sv('line', { x1: 0, x2: W, y1: H - 12, y2: H - 12, stroke: 'rgba(255,255,255,.14)' }));
    G.hours_ist.forEach(function (n, h) {
      var bh = n ? Math.max(2, n / mx * (H - 16)) : 0, bw = Math.min(10, slot * 0.62);
      if (bh) svg.appendChild(sv('rect', { x: (h * slot + (slot - bw) / 2).toFixed(1), y: (H - 12 - bh).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), rx: 1.5, fill: 'rgba(199,239,158,.78)' },
        sv('title', null, T.pad(h) + ':00, ' + T.plural(n, 'commit'))));
      if (h % 6 === 0) svg.appendChild(sv('text', { x: (h * slot).toFixed(1), y: H - 2, 'font-size': 9 }, T.pad(h)));
    });
    hh.appendChild(svg);

    var pr = T.$('#progress'); T.clear(pr);
    SEED.completion.filter(function (c) { return T.inLens(c.p); }).slice(0, S.mode === 'pano' ? 4 : 6).forEach(function (c) {
      pr.appendChild(el('button', { class: 'prog', on: { click: function () { T.setLens('p:' + c.p); } } },
        el('span', { class: 'prog-n' }, T.projectName(c.p), el('span', null, c.label)), el('span', { class: 'prog-v' }, T.pct(c.v)),
        el('span', { class: 'prog-b' }, el('i', { style: { width: (c.v * 100) + '%' } }))));
    });
    if (!pr.children.length) pr.appendChild(el('span', { class: 'empty' }, 'No milestone in this lens.'));
    var tp = SEED.throughput, o = 0, c2 = 0;
    tp.opened.forEach(function (v) { o += v; }); tp.closed.forEach(function (v) { c2 += v; });
    var th = T.$('#through'); T.clear(th);
    th.appendChild(el('b', null, T.pct(c2 / o)));
    th.appendChild(document.createTextNode(' of tasks opened in 8 weeks are closed. Median ' + tp.cycleDays + ' days from start to done.'));
  };

  // ------------------------------------------------------------ signal: the panel is Concentration (concentration.js); no simulated EEG is drawn
  T.renderSignal = function () { if (T.renderConcentration) T.renderConcentration(); };
  // the sample blocks, newest first, for Ask's honest "in the sample trace" answer only; the panel no longer shows them
  T.blockSamples = function () {
    var names = {}; SEED.sounds.forEach(function (s) { names[s.id] = s.name.toLowerCase(); });
    var plan = ['brown', 'rain', 'brown', 'none', 'drone'];
    return SEED.blocks.map(function (b, i) {
      var h = Math.floor(b[0]), m = Math.round((b[0] - h) * 60), snd = plan[i % plan.length];
      return { at: T.pad(h) + ':' + T.pad(m), min: b[1], sound: snd === 'none' ? 'silence' : names[snd],
        focus: 0.56 + ((Math.round(b[0] * 10) * 37) % 25) / 100, calm: 0.38 + ((Math.round(b[0] * 10) * 53) % 29) / 100 };
    }).reverse();
  };

  // ------------------------------------------------------------ focus: a session clock and sound made on the device
  var fo = { running: false, start: 0, elapsed: 0, target: 50 * 60, sound: 'none', vol: 0.5, ctx: null, gain: null, nodes: [], lock: null };
  function noiseBuffer(ctx, kind) {
    var len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
        else if (kind === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else d[i] = w * 0.5;
      }
    }
    return buf;
  }
  function stopSound() {
    if (own.el) { try { own.el.pause(); } catch (e) { /* not playing */ } }
    fo.nodes.forEach(function (n) { try { n.stop ? n.stop() : n.disconnect(); } catch (e) { /* already stopped */ } });
    fo.nodes = [];
  }
  function startSound(id) {
    stopSound();
    if (id === 'none') return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { T.toast('This browser cannot make sound here.'); return false; }
    try {
      fo.ctx = fo.ctx || new AC();
      if (fo.ctx.state === 'suspended') fo.ctx.resume();
      if (!fo.gain) { fo.gain = fo.ctx.createGain(); fo.gain.connect(fo.ctx.destination); }
      fo.gain.gain.value = fo.vol * fo.vol;
      var ctx = fo.ctx, src, f, f2, lfo, lg;
      if (id === 'brown' || id === 'pink') {
        src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, id); src.loop = true; src.connect(fo.gain); src.start(); fo.nodes.push(src);
      } else if (id === 'rain') {
        src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 'white'); src.loop = true;
        f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900;
        f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = 7000;
        lg = ctx.createGain(); lg.gain.value = 0.5;
        lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; var la = ctx.createGain(); la.gain.value = 0.16; lfo.connect(la); la.connect(lg.gain);
        src.connect(f); f.connect(f2); f2.connect(lg); lg.connect(fo.gain); src.start(); lfo.start();
        var low = ctx.createBufferSource(); low.buffer = noiseBuffer(ctx, 'brown'); low.loop = true; var lg2 = ctx.createGain(); lg2.gain.value = 0.35;
        low.connect(lg2); lg2.connect(fo.gain); low.start();
        fo.nodes.push(src, lfo, low);
      } else if (id === 'drone') {
        f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; f.connect(fo.gain);
        [55, 82.41, 110, 164.81].forEach(function (hz, i) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = hz; o.detune.value = (i - 1.5) * 4; g.gain.value = 0.16 / (i * 0.5 + 1);
          o.connect(g); g.connect(f); o.start(); fo.nodes.push(o);
        });
        lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; lg = ctx.createGain(); lg.gain.value = 160; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); fo.nodes.push(lfo);
      }
      return true;
    } catch (e) { T.toast('Sound did not start. Tap once more.'); return false; }
  }
  function fmtClock(sec) { return T.pad(Math.floor(sec / 60)) + ':' + T.pad(Math.floor(sec % 60)); }
  function paintFocus() {
    var el2 = fo.running ? fo.elapsed + (Date.now() - fo.start) / 1000 : fo.elapsed;
    T.$('#foT').textContent = fmtClock(el2);
    T.$('#foS').textContent = fo.running ? 'In a block of ' + Math.round(fo.target / 60) + ' minutes' : el2 > 0 ? 'Paused' : 'Start a ' + Math.round(fo.target / 60) + ' minute block';
    var b = T.$('#foPlay');
    b.setAttribute('aria-pressed', String(fo.running));
    b.setAttribute('aria-label', fo.running ? 'Pause the block' : 'Start a focus block');
    T.$('#foIcon').setAttribute('d', fo.running ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z');
    if (T.nucleusRing) T.nucleusRing(el2 / fo.target);
  }
  T.focusRunning = function () { return fo.running; };
  T.toggleFocus = function () {
    if (fo.running) { fo.elapsed += (Date.now() - fo.start) / 1000; fo.running = false; stopSound(); if (fo.lock) { try { fo.lock.release(); } catch (e) { /* gone */ } fo.lock = null; } }
    else {
      fo.running = true; fo.start = Date.now();
      if (fo.sound === 'own' && own.el) { var pp = own.el.play(); if (pp && pp.catch) pp.catch(function () { /* needs a tap */ }); }
      else if (fo.sound !== 'none') startSound(fo.sound);
      if (navigator.wakeLock && navigator.wakeLock.request) navigator.wakeLock.request('screen').then(function (l) { fo.lock = l; }).catch(function () { /* optional */ });
    }
    paintFocus();
  };
  // the day as a dial: midnight at the top, now as a hand. Outer ring: focus blocks. Inner ticks: when you commit.
  // Diamonds: today's nudges. The ring around the chord's nucleus shows the block in progress.
  T.renderDial = function () {
    var host = T.$('#dial');
    if (!host) return;
    T.clear(host);
    var R = 100, now = new Date(), nowH = now.getHours() + now.getMinutes() / 60;
    function ang(h) { return (h / 24) * 2 * Math.PI - Math.PI / 2; }
    function pt(r, h) { var a = ang(h); return [r * Math.cos(a), r * Math.sin(a)]; }
    function arc(r, h0, h1) {
      var p0 = pt(r, h0), p1 = pt(r, h1), big = (h1 - h0) > 12 ? 1 : 0;
      return 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2);
    }
    var svg = sv('svg', { viewBox: '-122 -122 244 244', role: 'img', 'aria-label': 'Today as a 24 hour dial: focus blocks, your usual commit hours and the nudges due today' });
    svg.appendChild(sv('circle', { class: 'dl-track', r: R }));
    for (var h = 0; h < 24; h++) {
      var a = pt(R + 5, h), b = pt(R + (h % 6 ? 8 : 12), h);
      svg.appendChild(sv('line', { class: 'dl-hour', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }));
      if (h % 6 === 0) { var tp = pt(R + 19, h); svg.appendChild(sv('text', { class: 'dl-t', x: tp[0], y: tp[1], dy: '.35em' }, T.pad(h))); }
    }
    // your commit hours, real, as radial ticks inside the ring
    var mx = Math.max.apply(null, G.hours_ist);
    G.hours_ist.forEach(function (n, hh) {
      if (!n) return;
      var len = 6 + 34 * n / mx, p0 = pt(R - 10, hh + 0.5), p1 = pt(R - 10 - len, hh + 0.5);
      svg.appendChild(sv('line', { class: 'dl-commit', x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1] }, sv('title', null, T.pad(hh) + ':00, ' + T.plural(n, 'commit') + ' since May')));
    });
    // focus blocks in the last day (sample until the headset is connected)
    var tot = 0, longest = 0;
    SEED.blocks.forEach(function (bk) {
      // a block belongs to the last 24 hours, so a block from yesterday evening still shows after midnight
      var ago = ((nowH - bk[0]) % 24 + 24) % 24, h0 = bk[0], h1 = bk[0] + Math.min(bk[1] / 60, ago);
      if (h1 <= h0) return;
      tot += bk[1]; longest = Math.max(longest, bk[1]);
      svg.appendChild(sv('path', { class: 'dl-block', d: arc(R, h0, h1) }, sv('title', null, T.pad(Math.floor(h0)) + ':' + T.pad(Math.round(h0 % 1 * 60)) + ', ' + bk[1] + ' minutes')));
    });
    // today's nudges
    var end = new Date(now); end.setHours(23, 59, 59, 999);
    var start = new Date(now); start.setHours(0, 0, 0, 0);
    T.upcomingNudges(40).concat([]).forEach(function (n) {
      if (n.when > end) return;
      var hh = n.when.getHours() + n.when.getMinutes() / 60, p = pt(R, hh);
      svg.appendChild(sv('rect', { class: 'dl-nudge', x: p[0] - 3.4, y: p[1] - 3.4, width: 6.8, height: 6.8, transform: 'rotate(45 ' + p[0] + ' ' + p[1] + ')' }, sv('title', null, T.hm(n.when) + ', ' + n.item.title)));
    });
    // now
    var hn = pt(R + 3, nowH);
    svg.appendChild(sv('line', { class: 'dl-now', x1: 0, y1: 0, x2: hn[0], y2: hn[1] }));
    svg.appendChild(sv('circle', { class: 'dl-hub', r: 3 }));
    host.appendChild(svg);
    void start;
    T.$('#dialCap').textContent = SEED.blocks.length + ' focus blocks in the last 24 hours, ' + Math.floor(tot / 60) + ' h ' + (tot % 60) + ' min, longest ' + longest + '. Ticks inside are your usual commit hours.';
  };

  var own = { url: null, el: null, name: '' };
  function playOwn(file) {
    try {
      if (own.url) URL.revokeObjectURL(own.url);
      own.url = URL.createObjectURL(file); own.name = file.name;
      own.el = own.el || new Audio();
      own.el.src = own.url; own.el.loop = true; own.el.volume = fo.vol;
      stopSound();
      fo.sound = 'own';
      T.$$('#sounds .snd').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-id') === 'own')); });
      T.$('#ownName').textContent = file.name;
      var pr = own.el.play();
      if (pr && pr.catch) pr.catch(function () { T.toast('Tap play to start ' + file.name + '.'); });
      if (!fo.running) T.toggleFocus();
    } catch (e) { T.toast('That file did not play here.'); }
  }

  T.renderFocus = function () {
    var list = T.$('#sounds');
    T.renderDial();
    if (!list.children.length) {
      var mx = 0; SEED.sounds.forEach(function (s) { mx = Math.max(mx, s.median); });
      SEED.sounds.forEach(function (s) {
        var b = el('button', { class: 'snd', 'aria-pressed': String(fo.sound === s.id), data: { id: s.id } }, el('i', { class: 'snd-o' }), el('span', { class: 'snd-n' }, s.name),
          el('span', { class: 'snd-b' }, el('i', { style: { width: (s.median / mx * 100) + '%' } })), el('span', { class: 'snd-v' }, s.median + ' min, n ' + s.n));
        b.addEventListener('click', function () {
          fo.sound = s.id;
          T.$$('#sounds .snd').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-id') === s.id)); });
          if (startSound(s.id) && s.id !== 'none') T.toast(s.name + ', made on this device.');
        });
        list.appendChild(b);
      });
      var ownB = el('button', { class: 'snd', 'aria-pressed': 'false', data: { id: 'own' } }, el('i', { class: 'snd-o' }), el('span', { class: 'snd-n' }, 'Your own file'),
        el('span', { class: 'snd-own', id: 'ownName' }, 'from this device, stays here'), el('span', { class: 'snd-v' }, 'open'));
      var fin = el('input', { type: 'file', accept: 'audio/*', id: 'ownFile', class: 'sr', 'aria-label': 'Choose an audio file' });
      fin.addEventListener('change', function () { if (fin.files && fin.files[0]) playOwn(fin.files[0]); });
      ownB.addEventListener('click', function () { if (own.url && fo.sound !== 'own') { stopSound(); fo.sound = 'own'; T.$$('#sounds .snd').forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-id') === 'own')); }); if (fo.running) own.el.play(); } else fin.click(); });
      list.appendChild(ownB); list.appendChild(fin);
      T.$('#foPlay').addEventListener('click', T.toggleFocus);
      var v = T.$('#vol');
      v.addEventListener('input', function () { fo.vol = v.value / 100; if (fo.gain) fo.gain.gain.value = fo.vol * fo.vol; if (own.el) own.el.volume = fo.vol; });
      setInterval(paintFocus, 1000);
    }
    paintFocus();
  };

  T.widgets = [
    { id: 'signal', title: 'Concentration', reads: ['commits.weeks'], render: function () { return T.renderSignal(); } },
    { id: 'focus', title: 'Focus', reads: ['focus.session', 'focus.blocks', 'schedule.nudges', 'git.hours'], render: T.renderFocus }
  ];
})();

/* Concentration — whole or fragmented, read from what was actually committed.
   Each column is one week. Its blocks are the projects that week, tallest first, so a week spent in one project is a single
   tall block and a week spread over many is a column of slivers. Nothing here is simulated: it is the scan's commit counts
   per project per week (yours, your agents', all of them), filtered by the lens. The pure core is exported for node tests. */
(function () {
  'use strict';

  // weeks: { 'YYYY-MM-DD': { projectId: commits } } → [{ week, total, parts: [{id, n, share}], top, eff, kind }]
  function analyse(weeks, count, until) {
    // a week still open when the scan ran would read as a sliver of a week: leave it out
    var keys = Object.keys(weeks).sort().filter(function (w) { return !until || Date.parse(w + 'T00:00:00Z') + 7 * 864e5 <= Date.parse(until); }).slice(-(count || 12)), out = [];
    keys.forEach(function (w) {
      var m = weeks[w], total = 0, parts = [];
      Object.keys(m).forEach(function (id) { if (m[id] > 0) { total += m[id]; parts.push({ id: id, n: m[id] }); } });
      parts.sort(function (a, b) { return b.n - a.n; });
      var hhi = 0;
      parts.forEach(function (p) { p.share = p.n / total; hhi += p.share * p.share; });
      var top = parts.length ? parts[0].share : 0;
      out.push({ week: w, total: total, parts: parts, top: top, eff: hhi ? 1 / hhi : 0, kind: !total ? 'none' : top > 0.5 ? 'whole' : top < 0.3 ? 'fragmented' : 'split' });
    });
    return out;
  }

  // the week's own commit counts, per project, summed over whoever made them
  function collect(projects) {
    var weeks = {};
    projects.forEach(function (p) {
      Object.keys(p.weeks || {}).forEach(function (w) {
        var x = p.weeks[w], n = 0; Object.keys(x).forEach(function (k) { n += x[k] || 0; });
        if (n > 0) { (weeks[w] = weeks[w] || {})[p.id] = n; }
      });
    });
    return weeks;
  }

  function summary(cols) {
    var live = cols.filter(function (c) { return c.total > 0; }), s = { whole: 0, split: 0, fragmented: 0 };
    live.forEach(function (c) { s[c.kind]++; });
    return { weeks: live.length, whole: s.whole, split: s.split, fragmented: s.fragmented };
  }

  var core = { analyse: analyse, collect: collect, summary: summary };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  var T = window.T, G = T.G, el = T.el;
  var NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, kids) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function wk(w) { var d = new Date(w + 'T00:00:00'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  var WORD = { whole: 'whole', split: 'split in two or three', fragmented: 'in pieces', none: 'quiet' };

  T.renderConcentration = function () {
    var host = T.$('#czHost'); if (!host) return;
    var ps = G.projects.filter(function (p) { return T.inLens(p.id); });
    var names = {}; G.projects.forEach(function (p) { names[p.id] = p.name; });
    var cols = analyse(collect(ps), 12, G.scanned_at), sm = summary(cols);
    T.clear(host);
    var last = null; cols.forEach(function (c) { if (c.total > 0) last = c; });
    if (!last) { host.appendChild(el('p', { class: 'cap' }, 'No commits in this lens yet. Pick a wider lens, or scan a repo.')); return; }

    // the headline: the latest week, in words and in one number
    var lead = last.parts[0];
    host.appendChild(el('div', { class: 'cz-head' },
      el('b', { class: 'cz-big' }, Math.round(last.top * 100) + '%'),
      el('span', { class: 'cz-lead' }, 'of the week of ' + wk(last.week) + ' went to ' + (names[lead.id] || lead.id)),
      el('span', { class: 'cz-sub' }, last.eff.toFixed(1) + ' projects at once · ' + WORD[last.kind])));

    // the columns
    var CW = 17, GAP = 7, H = 104, PADY = 4, W = cols.length * (CW + GAP) - GAP, VH = H + PADY * 2 + 16;
    var root = svg('svg', { viewBox: '0 0 ' + W + ' ' + VH, class: 'cz-svg', role: 'img', preserveAspectRatio: 'xMidYMid meet',
      'aria-label': 'Weekly concentration, ' + sm.weeks + ' weeks: ' + sm.whole + ' whole, ' + sm.split + ' split, ' + sm.fragmented + ' in pieces.' });
    cols.forEach(function (c, i) {
      var x = i * (CW + GAP), g = svg('g', { class: 'cz-col ' + c.kind + (i === cols.length - 1 ? ' now' : '') });
      var tip = wk(c.week) + ': ' + c.total + ' commits, ' + WORD[c.kind] + ', ' + Math.round(c.top * 100) + '% in ' + (c.parts.length ? (names[c.parts[0].id] || c.parts[0].id) : 'nothing');
      g.appendChild(svg('title', {}, [document.createTextNode(tip)]));
      var y = PADY + H, dust = 0;
      c.parts.forEach(function (p, k) {
        if (p.share < 0.045) { dust += p.n; return; }
        var h = Math.max(2.4, p.share * H - 1.6);
        y -= h;
        // a fill is the biggest part, a lighter fill the second, an outline every other: state never rests on hue alone
        g.appendChild(svg('rect', { x: x, y: y.toFixed(2), width: CW, height: h.toFixed(2), rx: 2, class: 'cz-b ' + (k === 0 ? 'b0' : k === 1 ? 'b1' : 'b2') }));
        y -= 1.6;
      });
      if (dust) {   // everything under 4.5% each: a line of dots, the dust of the week
        var dots = Math.min(5, Math.max(1, Math.round(dust / c.total * 20)));
        for (var d = 0; d < dots; d++) g.appendChild(svg('circle', { cx: x + CW / 2 + (d % 2 ? 3 : -3), cy: (y - 3 - d * 4.2).toFixed(2), r: 1.1, class: 'cz-dust' }));
      }
      if (i % 3 === cols.length % 3 || i === cols.length - 1) {
        var t = svg('text', { x: x + CW / 2, y: VH - 2, 'text-anchor': 'middle', class: 'cz-wk' }); t.textContent = wk(c.week); g.appendChild(t);
      }
      root.appendChild(g);
    });
    host.appendChild(el('div', { class: 'cz-plot' }, root));

    // a plain reading of all of it, and the key
    host.appendChild(el('p', { class: 'cz-read' }, sm.weeks + ' weeks: ' + sm.whole + ' whole, ' + sm.split + ' split, ' + sm.fragmented + ' in pieces.'));
    host.appendChild(el('div', { class: 'cz-key', 'aria-hidden': 'true' },
      el('span', null, el('i', { class: 'k0' }), 'most of the week'), el('span', null, el('i', { class: 'k1' }), 'next most'),
      el('span', null, el('i', { class: 'k2' }), 'the rest'), el('span', null, el('i', { class: 'kd' }), 'dust')));
    host.appendChild(el('p', { class: 'cap cz-note' }, 'From commit counts per project per week, closed weeks only. Whole is more than half in one project; in pieces is under 30% in any one.'));
  };
})();

/* canopy: the one space behind the glass.
   Flat, the default: the chord face on, with a bar outside each project for its last four weeks of commits,
   a time strip under it on the ultrawide, and notes on the glass on one of three shelves.
   Depth, if you want it: the orrery (what everything is made of, and who made it) and the flight path (time,
   coming toward you), with notes placed by hand in depth.

   Projection, in Depth. On a curved 32:9 panel the scene is drawn for a cylinder. The Odyssey OLED G9 (G93SD) is
   1800R and about 1.2 m wide, and you sit far nearer than 1.8 m, so every ray from your eye is traced to where it
   meets the curved panel. Drawn that way, straight lines stay straight to the eye and sizes stay true out to the
   edges, which is what lets depth read. Flat screens get ordinary planar perspective. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, E = T.E;
  var DEG = Math.PI / 180, DAY = 864e5;
  var ORDER = ['p', 'n', 'a', 'h', 'f', 'l', 't', 's'];
  var INK = '236,232,228', RAD = '199,239,158', CYAN = '53,224,255', CYAN2 = '31,138,160', VIO = '142,123,255', VIOH = '165,147,255';
  // ---- colour: the field is mostly ink, but what has a known identity can wear it. Three schemes: brands (a language,
  // library or platform in its own colour, with its mark), bands (one hue per kind of thing), mono (ink only).
  var LOOK = T.look = { colour: T.store.get('colour', 'brands'), logos: T.store.get('logos', true) };
  var BAND_HUE = { n: '240,180,80', h: '200,160,255', f: '120,210,160', l: '255,130,120', t: '110,190,255', s: '230,200,120' };
  T.setColourScheme = function (v) { LOOK.colour = v; T.store.set('colour', v); C.dirty = true; C.starsDirty = true; T.emit('look'); };
  T.setLogos = function (v) { LOOK.logos = !!v; T.store.set('logos', LOOK.logos); C.dirty = true; T.emit('look'); };
  // the colour an entity wears, as 'r,g,b'; ink when the scheme or the entity has none
  T.tint = function (e) {
    if (!e || e.band === 'p' || e.band === 'a' || e.band === 'c') return INK;
    if (LOOK.colour === 'brands') { var b = (e.band === 'l' || e.band === 't' || e.band === 'f') && ASOC.brands.rgb(e.name); return b ? b.join(',') : INK; }
    if (LOOK.colour === 'bands') return BAND_HUE[e.band] || INK;
    return INK;
  };
  // the mark an entity wears beside its name, when marks are on and it has one
  T.brandOf = function (e) { return LOOK.logos && e && (e.band === 'l' || e.band === 't' || e.band === 'f') && ASOC.brands.get(e.name) && ASOC.brands.get(e.name).path ? e.name : null; };
  var G9_WIDTH_M = 1.1976;          // 49 inch, 32:9, measured along the curve
  var EYE_M = 0.8;                  // where most people sit from a 49 inch panel; set yours in Settings, under Display
  var REF_HALF = 0.2994;            // half the canopy's angle that the sample notes were placed for
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- state
  var saved = T.store.get('canopy', null) || {};
  var C = T.canopy = {
    host: null, stars: null, far: null, near: null, sx: null, fx: null, nx: null,
    W: 0, H: 0, dpr: 1, cx: 0, cy: 0, x0: 0, x1: 0,
    proj: 'cyl', R: 1, D: 1, ppm: 4275, F: 1200, off: 0,
    curve: saved.curve || 'auto', eye: saved.eye || 0,
    yaw: 0, yawT: 0, tilt: 0.22, tiltT: 0.22, tilt0: 0.22, zoom: 1, zoomT: 1,
    px: 0, py: 0, pxT: 0, pyT: 0, focus: 0, focusT: 0, nk: 1, on: false, flat: saved.depth !== true, wheelAcc: 0,
    hover: null, drag: null, dirty: true, starsDirty: true, last: 0, drift: !reduce && saved.drift !== false, idleAt: Date.now()
  };
  var RING = { r: 4.0, zc: 17, yc: 1.7 };
  var FLOOR = { y: -1.0, z0: 7.4, k: 0.62, days: 116, lanes: { release: -1.9, research: 0, publish: 1.9 }, half: 2.75 };

  function rgba(c, a) { return 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ---------------------------------------------------------------- projection
  // camera space: eye at the origin, +x right, +y up, +z ahead
  var P = { x: 0, y: 0, s: 0, d: 0, v: false };
  function project(x, y, z) {
    x -= C.px; y -= C.py;
    if (C.proj === 'cyl') {
      var dh = Math.sqrt(x * x + z * z), a = Math.atan2(x, z);
      if (dh < 0.05 || Math.abs(a) > 1.5) { P.v = false; return P; }
      var t, beta;
      if (!C.off) { t = C.R; beta = a; }
      else {
        var e = C.off, ca = Math.cos(a), sa = Math.sin(a);
        t = -e * ca + Math.sqrt(Math.max(0, e * e * ca * ca - e * e + C.R * C.R));
        beta = Math.atan2(t * sa, e + t * ca);
      }
      P.s = t * C.ppm / dh;
      P.x = C.cx + beta * C.R * C.ppm;
      P.y = C.cy - y * P.s;
      P.d = Math.sqrt(dh * dh + y * y);
      P.v = true;
    } else {
      if (z < 0.2) { P.v = false; return P; }
      P.s = C.F / z; P.x = C.cx + x * P.s; P.y = C.cy - y * P.s; P.d = Math.sqrt(x * x + y * y + z * z); P.v = true;
    }
    return P;
  }
  function cp(o) { return { x: o.x, y: o.y, s: o.s, d: o.d, v: o.v }; }
  function arcOf(a) {
    var e = C.off, ca = Math.cos(a), sa = Math.sin(a), t = -e * ca + Math.sqrt(Math.max(0, e * e * ca * ca - e * e + C.R * C.R));
    return Math.atan2(t * sa, e + t * ca);
  }
  // the angle at your eye of the ray that meets the panel at arc angle beta: the inverse of the mapping above
  function rayAngle(beta) {
    if (!C.off) return beta;
    var a = beta * C.R / C.D;
    for (var i = 0; i < 8; i++) a += (beta - arcOf(a)) * C.R / C.D;
    return a;
  }
  // On a tall screen one camera cannot fit both the ring and the flight path, so the floor gets its own:
  // a lower horizon, the same perspective, and lanes drawn closer together.
  function fp(x, y, z) {
    var f = C.fc;
    if (!f) return project(x * C.fxs, y, z);
    if (z < 0.2) { P.v = false; return P; }
    P.s = f.F / z; P.x = f.cx + x * f.xs * P.s; P.y = f.cy - y * P.s; P.d = Math.sqrt(x * x + y * y + z * z); P.v = true;
    return P;
  }
  var PJ = project;
  // distance haze: far things are dimmer, which is half of reading depth
  function haze(d) { return clamp(1.3 - d / 42, 0.38, 1); }

  // ---------------------------------------------------------------- the orrery: layout on the ring
  var nodes = [], byId = {}, ribs = [], arches = [];
  function projWeight(p) { return Math.sqrt(p.commits + 2); }
  function layout() {
    var bands = ORDER.filter(function (b) { return b === 'p' || S.layers[b]; });
    var lists = { p: [], n: [], a: [], h: [], f: [], l: [], t: [], s: [] };
    E.forEach(function (e) { if (lists[e.band]) lists[e.band].push(e.id); });
    var pw = {}, vis = {};
    G.projects.forEach(function (p) { pw['p:' + p.id] = projWeight(p); });
    bands.forEach(function (b) { vis[b] = true; });
    var live = T.links.filter(function (l) { return vis[l.band]; });
    var perProj = {};
    live.forEach(function (l) { (perProj[l.a] = perProj[l.a] || {}); (perProj[l.a][l.band] = perProj[l.a][l.band] || []).push(l); });
    var weight = {};
    Object.keys(pw).forEach(function (a) { weight[a] = pw[a]; });
    live.forEach(function (l) {
      var groups = perProj[l.a], nb = Object.keys(groups).length, sum = 0;
      groups[l.band].forEach(function (x) { sum += x.w; });
      l.shareA = (l.w / sum) / nb;
      l.c = pw[l.a] * l.shareA;
      weight[l.b] = (weight[l.b] || 0) + l.c;
    });
    var count = 0;
    bands.forEach(function (b) { count += lists[b].length; });
    var GAP = 3.2, CGAP = 0.9, nClusters = G.clusters.length;
    var avail = 360 - GAP * bands.length - CGAP * (nClusters - 1);
    var base = Math.min(2.7, avail * 0.8 / count), spare = avail - base * count, others = count - lists.p.length;
    var bandAngle = {};
    bands.forEach(function (b) {
      var n = lists[b].length;
      bandAngle[b] = base * n + (b === 'p' ? spare * (others ? 0.6 : 1) : spare * 0.4 * n / Math.max(1, others));
    });
    // projects are centred on the front of the ring, the side nearest you
    var a = -(bandAngle.p + CGAP * (nClusters - 1)) / 2;
    nodes = []; byId = {};
    bands.forEach(function (b) {
      var ids = lists[b], tw = 0, extra = bandAngle[b] - base * ids.length, last = null;
      ids.forEach(function (id) { tw += (weight[id] || 0.0001); });
      ids.forEach(function (id) {
        var e = E.get(id);
        if (b === 'p') { if (last && e.p.cluster !== last) a += CGAP; last = e.p.cluster; }
        var span = base + extra * (weight[id] || 0.0001) / tw;
        var n = { id: id, e: e, band: b, a0: a, a1: a + span, mid: a + span / 2, w: weight[id] || 0 };
        nodes.push(n); byId[id] = n; a += span;
      });
      a += GAP;
    });
    // where each link leaves and lands along its arcs, ordered so neighbours do not cross
    var PAD = 0.3;
    nodes.forEach(function (n) {
      var ls = live.filter(function (l) { return l.a === n.id || l.b === n.id; }), isP = n.band === 'p', tot = 0;
      ls.forEach(function (l) { var o = byId[l.a === n.id ? l.b : l.a]; l._off = ((o.mid - n.mid) % 360 + 360) % 360; });
      ls.sort(function (x, y) { return y._off - x._off; });
      ls.forEach(function (l) { tot += isP ? l.shareA : l.c; });
      var span = n.a1 - n.a0 - PAD, cur = n.a0 + PAD / 2;
      ls.forEach(function (l) {
        var w = span * (isP ? l.shareA : l.c) / (tot || 1);
        if (isP) { l.pm = cur + w / 2; l.pw = w; } else { l.rm = cur + w / 2; l.rw = w; }
        cur += w;
      });
    });
    ribs = live;
    // arches: each link as a quadratic arc that rises out of the ring plane, leaning in toward the centre
    var max = 0; ribs.forEach(function (l) { max = Math.max(max, l.w); });
    arches = ribs.map(function (l) {
      var A = local(l.pm * DEG, RING.r * 0.985, 0), B = local(l.rm * DEG, RING.r * 0.985, 0);
      var dx = A[0] - B[0], dz = A[2] - B[2], c = Math.sqrt(dx * dx + dz * dz);
      var M = [(A[0] + B[0]) / 2 * 0.5, 0.2 * c, (A[2] + B[2]) / 2 * 0.5];
      var pts = new Float32Array(17 * 3);
      for (var i = 0; i <= 16; i++) {
        var t = i / 16, u = 1 - t;
        pts[i * 3] = u * u * A[0] + 2 * t * u * M[0] + t * t * B[0];
        pts[i * 3 + 1] = u * u * A[1] + 2 * t * u * M[1] + t * t * B[1];
        pts[i * 3 + 2] = u * u * A[2] + 2 * t * u * M[2] + t * t * B[2];
      }
      var ag = l.band === 'a' ? E.get(l.b) : null;
      return { l: l, pts: pts, col: ag ? (ag.kind === 'person' ? RAD : CYAN) : INK, w: l.band === 'a' ? 0.5 + 0.9 * Math.sqrt(l.w / max) : 0.7 };
    });
    C.dirty = true;
  }
  T.canopyLayout = layout;

  // ring-local point at angle phi (radians, 0 = the front), radius r, height h above the ring plane
  function local(phi, r, h) { return [r * Math.sin(phi), h, -r * Math.cos(phi)]; }
  // ring-local to camera space: turn, tilt the front down toward you, then place. Zoom flies you toward the
  // ring's centre along your line of sight, so the ring grows and its centre stays where you are looking.
  var Wt = [0, 0, 0];
  function world(lx, ly, lz) {
    var cy = Math.cos(C.yaw), sy = Math.sin(C.yaw);
    var x = lx * cy + lz * sy, z = -lx * sy + lz * cy, y = ly;
    var ct = Math.cos(C.tilt), st = Math.sin(C.tilt);
    Wt[0] = x; Wt[1] = RING.yc / C.zoom + y * ct + z * st; Wt[2] = RING.zc / C.zoom - y * st + z * ct;
    return Wt;
  }
  function pw(lx, ly, lz) { var w = world(lx, ly, lz); return project(w[0], w[1], w[2]); }

  // ---------------------------------------------------------------- what is lit
  function focusSet() {
    if (C.hover && C.hover.kind === 'note' && C.hover.n && C.hover.n.links && C.hover.n.links.length) {
      var ls = C.hover.n.links.filter(function (id) { return E.has(id); });
      if (ls.length) return new Set(ls);
    }
    var id = (C.hover && C.hover.kind === 'node') ? C.hover.id : (S.hover || S.lens);
    var e = id && E.get(id);
    if (!e) return null;
    var src = new Set();
    if (e.band === 'c') G.projects.forEach(function (p) { if (p.cluster === e.key) src.add('p:' + p.id); });
    else src.add(id);
    return src;
  }

  // ---------------------------------------------------------------- the far layer
  var hits = [], snap = null, fadeAt = 0, litKey = '';
  function drawFar() {
    var g = C.fx, W = C.W, H = C.H, now = performance.now();
    var key = (S.hover || '') + '|' + (S.lens || '') + '|' + C.flat + '|' + C.far.width;
    if (litKey && key !== litKey && !reduce) {
      // keep what was on the glass, and fade it out over the new state
      snap = snap || document.createElement('canvas');
      if (snap.width !== C.far.width || snap.height !== C.far.height) { snap.width = C.far.width; snap.height = C.far.height; }
      var sg = snap.getContext('2d');
      sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, snap.width, snap.height); sg.drawImage(C.far, 0, 0);
      fadeAt = now;
    }
    litKey = key;
    g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    hits = [];
    var labels = [];
    if (C.flat) { drawStrip(g, labels); drawChord(g, labels); drawClockOn(g); }
    else { drawFloor(g, labels); drawOrrery(g, labels); }
    placeLabels(g, labels);
    var t = (now - fadeAt) / 220;
    if (snap && t < 1 && snap.width === C.far.width) {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = (1 - t) * (1 - t); g.drawImage(snap, 0, 0); g.restore();
      C.dirty = true;
    }
  }

  // ---- time: the flight path. Now is at your feet; every day ahead is further away.
  function zOf(days) { return FLOOR.z0 + FLOOR.k * days; }
  function daysFrom(t) { return (new Date(t).getTime() - Date.now()) / DAY; }
  function line3(g, pts, col, a, w, dash) {
    g.beginPath();
    var on = false;
    for (var i = 0; i < pts.length; i += 3) {
      var p = PJ(pts[i], pts[i + 1], pts[i + 2]);
      if (!p.v) { on = false; continue; }
      if (on) g.lineTo(p.x, p.y); else { g.moveTo(p.x, p.y); on = true; }
    }
    g.strokeStyle = rgba(col, a); g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  }
  function floorLine(x0, x1, z, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) { pts.push(x0 + (x1 - x0) * i / n, FLOOR.y, z); }
    return pts;
  }
  var LANES = [['release', 'Release'], ['research', 'Research'], ['publish', 'Publish']];
  function drawFloor(g, labels) {
    PJ = fp;
    try { floor(g, labels); } finally { PJ = project; }
  }
  function floor(g, labels) {
    var rem = C.rem, dimLens = !!S.lens;
    var zEnd = zOf(FLOOR.days);
    // the lanes, converging on the far future
    LANES.forEach(function (l) {
      var x = FLOOR.lanes[l[0]], pts = [];
      for (var i = 0; i <= 40; i++) { var z = FLOOR.z0 + (zEnd - FLOOR.z0) * i / 40; pts.push(x, FLOOR.y, z); }
      line3(g, pts, INK, 0.11, 1);
      var p = fp(x - 0.55, FLOOR.y, FLOOR.z0 + 0.9);
      if (p.v) labels.push({ x: p.x, y: p.y, text: l[1], size: rem * 0.62, col: INK, a: 0.42, track: true, pri: 100, align: 'left', fixed: true });
    });
    // weeks: a line every Monday, a brighter one each month
    var d = new Date(); d.setHours(0, 0, 0, 0);
    for (var i = 1; i <= FLOOR.days; i++) {
      var day = new Date(d.getTime() + i * DAY), z = zOf(daysFrom(day));
      var first = day.getDate() === 1;
      if (day.getDay() !== 1 && !first) continue;
      line3(g, floorLine(-FLOOR.half, FLOOR.half, z, 24), INK, first ? 0.17 : 0.07, 1);
      var lp = fp(-FLOOR.half - 0.12, FLOOR.y, z);
      if (lp.v && (first || lp.s > 90)) {
        labels.push({ x: C.fc ? C.x0 + 6 : lp.x, y: lp.y, text: first ? T.MONL[day.getMonth()] + (day.getMonth() === 0 ? ' ' + day.getFullYear() : '') : String(day.getDate()),
          size: first ? rem * 0.7 : rem * 0.56, col: INK, a: first ? 0.6 : 0.38, mono: !first, align: C.fc ? 'left' : 'right', pri: first ? 90 : 20, fixed: !C.fc });
      }
    }
    // now, at your feet
    line3(g, floorLine(-FLOOR.half, FLOOR.half, FLOOR.z0, 30), INK, 0.55, 1.2);
    // the publishing pulse: LinkedIn, Monday Wednesday Friday, as centre-line lights on the publish lane
    var pu = SEED.pulse, pd = new Date(pu.from + 'T00:00:00'), end = new Date(pu.to + 'T23:59:00');
    for (; pd <= end; pd = new Date(pd.getTime() + DAY)) {
      if (pu.days.indexOf(pd.getDay()) < 0) continue;
      var key = pd.getFullYear() + '-' + T.pad(pd.getMonth() + 1) + '-' + T.pad(pd.getDate());
      if (pu.off.indexOf(key) >= 0) continue;
      var at = new Date(pd); at.setHours(pu.hourIst, 0, 0, 0);
      var dd = daysFrom(at);
      if (dd < 0) continue;
      var pp = fp(FLOOR.lanes.publish, FLOOR.y, zOf(dd));
      if (!pp.v) continue;
      g.fillStyle = rgba(INK, 0.4 * haze(pp.d) * (dimLens && !T.inLens('chakravyuha') ? 0.4 : 1));
      g.beginPath(); g.arc(pp.x, pp.y, clamp(0.012 * pp.s, 1, 3.2), 0, 6.283); g.fill();
    }
    // what is due, lane by lane
    var next = T.nextNudge();
    LANES.forEach(function (l) {
      var items = SEED.schedule.filter(function (s) { return s.lane === l[0]; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
      var lastD = -99, side = 1;
      items.forEach(function (s) {
        var days = daysFrom(s.at);
        if (days < -0.2 || days > FLOOR.days) return;
        if (days - lastD < 1.6) side = -side; else side = 1;
        var x = FLOOR.lanes[l[0]] + (days - lastD < 1.6 ? side * 0.42 : 0);
        lastD = days;
        var z = zOf(Math.max(0, days)), p = fp(x, FLOOR.y, z);
        if (!p.v) return;
        var on = T.inLens(s.p), a = (on ? 1 : 0.22) * haze(p.d);
        var px = p.x, py = p.y, s0 = p.s;
        // approach lights: the nudge ladder, leading up to fixed dates
        if (s.hard) (s.ladder || []).forEach(function (L) {
          var dl = days - L;
          if (dl < 0) return;
          var big = next && next.item === s && next.days === L;
          [-0.5, 0.5].forEach(function (o) {
            var q = fp(x + o, FLOOR.y, zOf(dl));
            if (!q.v) return;
            g.fillStyle = rgba(big ? VIOH : INK, (big ? 0.95 : 0.5) * a);
            g.beginPath(); g.arc(q.x, q.y, clamp((big ? 0.05 : 0.032) * q.s, 1.1, big ? 5 : 3.2), 0, 6.283); g.fill();
          });
        });
        var r = clamp(0.1 * s0, 3, 9);
        if (s.minor) {
          var m = clamp(0.12 * s0, 6, 12);
          g.strokeStyle = rgba(INK, 0.6 * a); g.lineWidth = 1;
          g.strokeRect(px - m / 2, py - m / 2, m, m);
          g.fillStyle = rgba(INK, 0.75 * a); g.font = '500 ' + Math.round(m * 0.72) + 'px ' + T.MONO; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(s.minor, px, py + 0.5);
          hits.push({ kind: 'way', id: s.id, x0: px - m, y0: py - m, x1: px + m, y1: py + m, pri: 2 });
          if (days < 7.5) labels.push({ x: px, y: py - m * 0.9, text: s.title, sub: T.leftShort(s.at).replace('in ', ''), size: clamp(0.1 * s0, 10, 14), col: INK, a: 0.62 * a, pri: 40 - days, way: s.id, stem: true });
          return;
        }
        if (s.hard && s.committed) {
          // a gate to fly through
          var hgt = 0.62, w2 = 0.42;
          var pts = [x - w2, FLOOR.y, z, x - w2, FLOOR.y + hgt, z, x + w2, FLOOR.y + hgt, z, x + w2, FLOOR.y, z];
          line3(g, pts, INK, 0.75 * a, clamp(0.03 * s0, 1, 2));
          var top = fp(x, FLOOR.y + hgt, z);
          diamond(g, px, py, r, rgba(INK, 0.95 * a), true);
          hits.push({ kind: 'way', id: s.id, x0: px - (w2 * s0 + 4), y0: top.y - 6, x1: px + (w2 * s0 + 4), y1: py + 6, pri: 3 });
          labels.push({ x: top.x, y: top.y - 4, text: s.title, sub: T.leftShort(s.at).replace('in ', ''), gates: T.openGates(s.id).length, size: clamp(0.12 * s0, 11, 16), col: INK, a: 0.95 * a, pri: 200 - days * 0.2, way: s.id });
          return;
        }
        if (s.hard) diamond(g, px, py, r, rgba(INK, 0.8 * a), false);
        else { g.strokeStyle = rgba(INK, 0.8 * a); g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, r * 0.8, 0, 6.283); g.stroke(); }
        hits.push({ kind: 'way', id: s.id, x0: px - r - 4, y0: py - r - 4, x1: px + r + 4, y1: py + r + 4, pri: 2 });
        if (!C.fc || days < 21) labels.push({ x: px, y: py - r - 3, text: s.title, sub: T.leftShort(s.at).replace('in ', ''), gates: T.openGates(s.id).length, size: clamp(0.11 * s0, 10.5, 15), col: INK, a: (s.hard ? 0.8 : 0.85) * a, pri: 120 - days, way: s.id, stem: true });
      });
    });
    // undated on purpose: it sits at the vanishing point
    SEED.undated.forEach(function (u) {
      var p = fp(0, FLOOR.y, 4000);
      if (!p.v) return;
      g.strokeStyle = rgba(INK, 0.45); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, 3, 0, 6.283); g.stroke();
      labels.push({ x: p.x, y: p.y + rem * 1.1, text: u[0] + ', no date by rule', size: rem * 0.6, col: INK, a: T.inLens(u[2]) ? 0.55 : 0.2, pri: 160, below: true });
    });
  }
  function diamond(g, x, y, r, col, fill) {
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
    if (fill) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); }
  }

  // ---- structure: the orrery
  var ringScreen = { x: 0, y: 0 };
  function drawOrrery(g, labels) {
    if (!nodes.length) layout();
    var src = focusSet(), lit = null;
    if (src) {
      lit = new Set();
      ribs.forEach(function (l) { if (src.has(l.a) || src.has(l.b)) { lit.add(l.a); lit.add(l.b); } });
      src.forEach(function (id) { lit.add(id); });
    }
    var sel = null, le = S.lens && E.get(S.lens);
    if (le) { sel = new Set(); if (le.band === 'c') G.projects.forEach(function (p) { if (p.cluster === le.key) sel.add('p:' + p.id); }); else sel.add(S.lens); }
    var r = RING.r;
    // the ecliptic: the ring itself, and its shadow on the floor
    var ring = [], shadow = [];
    for (var i = 0; i <= 120; i++) {
      var L = local(i / 120 * 6.2832, r, 0), w = world(L[0], L[1], L[2]);
      ring.push(w[0], w[1], w[2]);
      shadow.push(w[0] * 0.98, FLOOR.y, w[2]);
    }
    if (!C.fc) line3(g, shadow, INK, 0.035, 1);
    line3(g, ring, INK, 0.13, 1);
    // arches, the quiet ones first, lit ones over them
    var quiet = {}, loud = [];
    arches.forEach(function (ar) {
      var on = src && (src.has(ar.l.a) || src.has(ar.l.b));
      if (on) { loud.push(ar); return; }
      var k = ar.col + '|' + ar.w.toFixed(1);
      (quiet[k] = quiet[k] || []).push(ar);
    });
    Object.keys(quiet).forEach(function (k) {
      var list = quiet[k], col = list[0].col;
      g.beginPath();
      list.forEach(function (ar) { trace(g, ar.pts); });
      g.strokeStyle = rgba(col, src ? 0.022 : (col === INK ? 0.06 : 0.1)); g.lineWidth = list[0].w; g.stroke();
    });
    loud.forEach(function (ar) {
      g.beginPath(); trace(g, ar.pts);
      g.strokeStyle = rgba(ar.col, ar.col === INK ? 0.5 : 0.7); g.lineWidth = ar.w + 0.5; g.stroke();
    });
    // the bodies: an arc on the ring for each thing, its length its share of the work
    var c0 = cp(pw(0, 0, 0)); ringScreen.x = c0.x; ringScreen.y = c0.y;
    nodes.forEach(function (n) {
      var e = n.e, isP = n.band === 'p', pts = [], pad = 0.16;
      for (var a = n.a0 + pad; a <= n.a1 - pad + 0.001; a += Math.max(0.4, (n.a1 - n.a0) / 8)) {
        var L = local(a * DEG, r, 0), w = world(L[0], L[1], L[2]); pts.push(w[0], w[1], w[2]);
      }
      if (pts.length < 6) { var L2 = local((n.a1 - pad) * DEG, r, 0), w2 = world(L2[0], L2[1], L2[2]); pts.push(w2[0], w2[1], w2[2]); }
      var mid = pw.apply(null, local(n.mid * DEG, r, 0));
      var mx = mid.x, my = mid.y, ms = mid.s, md = mid.d;
      var on = lit ? lit.has(n.id) : true, s = sel && sel.has(n.id);
      var col = n.band === 'a' ? (e.kind === 'person' ? RAD : CYAN) : INK;
      var base = isP ? 0.8 : n.band === 'a' ? 0.9 : 0.5;
      var alpha = (lit ? (on ? 1 : 0.13) : base) * haze(md);
      var lw = clamp((isP ? 0.085 : 0.06) * ms, 1.5, isP ? 7 : 5);
      line3(g, pts, s ? VIO : col, s ? 1 : alpha, lw, isP && e.p.src === 'notes' ? [2, 3] : null);
      // hit polyline in screen space
      var poly = [];
      for (var k = 0; k < pts.length; k += 3) { var q = project(pts[k], pts[k + 1], pts[k + 2]); if (q.v) poly.push(q.x, q.y); }
      hits.push({ kind: 'node', id: n.id, poly: poly, pri: 1 });
      // label, set along the ring's outward normal like the marks on a dial
      var La = local(n.mid * DEG, r + 0.3, 0), Lb = local((n.mid + 0.6) * DEG, r + 0.3, 0);
      var pa = cp(pw(La[0], La[1], La[2])), ax = pa.x, ay = pa.y, as = pa.s;
      var pb = pw(Lb[0], Lb[1], Lb[2]);
      var tx = pb.x - ax, ty = pb.y - ay, tl = Math.sqrt(tx * tx + ty * ty) || 1;
      var nx = ty / tl, ny = -tx / tl;
      if ((ax - c0.x) * nx + (ay - c0.y) * ny < 0) { nx = -nx; ny = -ny; }
      var size = clamp((isP ? 0.052 : 0.044) * as, C.rem * (isP ? 0.6 : 0.55), C.rem * (isP ? 0.86 : 0.74));
      labels.push({ x: ax, y: ay, nx: nx, ny: ny, text: e.name, size: size, col: s ? VIOH : (n.band === 'a' ? col : INK),
        a: (lit ? (on ? 1 : 0.16) : (isP ? 0.9 : 0.62)) * haze(pa.d), radial: true, pri: (lit && on ? 1000 : 0) + (isP ? 300 : 100) + n.w, node: n.id, bold: s, icon: T.brandOf(e) ? null : e.icon, brand: T.brandOf(e), markCol: T.tint(e) !== INK ? T.tint(e) : null });
    });
    // the nucleus: what the lens is on
    var d = T.describe(S.hover || S.lens);
    C.nucleus = { x: c0.x, y: c0.y, title: d.title, sub: d.sub, k: S.hover ? 'Looking at' : S.lens ? 'Lens' : '' };
    var grad = g.createRadialGradient(c0.x, c0.y, 0, c0.x, c0.y, 0.9 * c0.s);
    grad.addColorStop(0, FA(0.72)); grad.addColorStop(1, FA(0));
    g.fillStyle = grad; g.beginPath(); g.arc(c0.x, c0.y, 0.9 * c0.s, 0, 6.283); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (C.nucleus.k) { g.font = '500 ' + Math.round(C.rem * 0.56) + 'px ' + T.SANS; g.fillStyle = rgba(INK, 0.45); g.fillText(C.nucleus.k.toUpperCase().split('').join(' '), c0.x, c0.y - C.rem * 1.35); }
    g.font = '300 ' + Math.round(C.rem * 1.3) + 'px ' + T.SANS; g.fillStyle = rgba(INK, 0.95);
    g.fillText(d.title, c0.x, c0.y);
    g.font = '400 ' + Math.round(C.rem * 0.62) + 'px ' + T.MONO; g.fillStyle = rgba(INK, 0.55);
    g.fillText(d.sub || '', c0.x, c0.y + C.rem * 1.1);
    hits.push({ kind: 'nucleus', x0: c0.x - 120, y0: c0.y - 30, x1: c0.x + 120, y1: c0.y + 24, pri: 4 });
  }

  // ---------------------------------------------------------------- flat: the chord, face on
  // Everything a chord says lives in its plane: arc length is share, ribbon width is how strongly two things connect,
  // place on the circle is grouping. So the default view draws it flat. The bars outside each project add a second
  // facet, the depth of work: commits in the last four weeks.
  var F2 = { cx: 0, cy: 0, r: 100, th: 8, bar: 40, lr: 160, strip: null, field: { x0: 0, x1: 1, y0: 0, y1: 1 } };
  var RECENT = (function () {
    var since = new Date(new Date(G.scanned_at).getTime() - 28 * DAY).toISOString().slice(0, 10), out = {}, max = 1;
    G.projects.forEach(function (p) {
      var n = 0;
      Object.keys(p.weeks || {}).forEach(function (w) {
        if (w < since) return;
        var c = p.weeks[w]; n += (c.person || 0) + (c.claude || 0) + (c.codex || 0) + (c.named || 0);
      });
      out['p:' + p.id] = n; max = Math.max(max, n);
    });
    out._max = max;
    return out;
  })();
  T.recentCommits = function (pid) { return RECENT['p:' + pid] || 0; };
  T.canopyProbe = function () { return { F2: F2, hit: function (x, y) { return hitAt(x, y); } }; };   // for tests
  function ang2(deg) { return (deg - 90) * DEG + C.yaw; }                 // projects sit on the left
  function pt2(deg, r) { var a = ang2(deg); return [F2.cx + r * Math.sin(a), F2.cy - r * Math.cos(a)]; }
  function ca(deg) { return ang2(deg) - Math.PI / 2; }                    // the same angle as canvas arcs count it
  function colOf(l) { var e = l.band === 'a' ? E.get(l.b) : null; if (e) return e.kind === 'person' ? RAD : CYAN; var o = E.get(l.b); return o ? T.tint(o) : INK; }
  var BANDS = { p: 'Projects', n: 'Kinds of work', a: 'Agents', h: 'When', f: 'Platforms', l: 'Languages', t: 'Libraries', s: 'Shared' };
  function drawChord(g, labels) {
    if (!nodes.length) layout();
    var src = focusSet(), lit = null;
    if (src) {
      lit = new Set();
      ribs.forEach(function (l) { if (src.has(l.a) || src.has(l.b)) { lit.add(l.a); lit.add(l.b); } });
      src.forEach(function (id) { lit.add(id); });
    }
    var sel = null, le = S.lens && E.get(S.lens);
    if (le) { sel = new Set(); if (le.band === 'c') G.projects.forEach(function (p) { if (p.cluster === le.key) sel.add('p:' + p.id); }); else sel.add(S.lens); }
    var R = F2.r, cx = F2.cx, cy = F2.cy, rem = C.rem;
    function ribbon(l) {
      var a0 = l.pm - l.pw / 2, a1 = l.pm + l.pw / 2, b0 = l.rm - l.rw / 2, b1 = l.rm + l.rw / 2, A = pt2(a0, R), B = pt2(b0, R);
      g.moveTo(A[0], A[1]);
      g.arc(cx, cy, R, ca(a0), ca(a1));
      g.quadraticCurveTo(cx, cy, B[0], B[1]);
      g.arc(cx, cy, R, ca(b0), ca(b1));
      g.quadraticCurveTo(cx, cy, A[0], A[1]);
      g.closePath();
    }
    // ribbons: the quiet ones in one pass per colour, the lit ones over them
    var groups = {}, loud = [];
    ribs.forEach(function (l) {
      if (!l.pw || !l.rw) return;
      if (src && (src.has(l.a) || src.has(l.b))) { loud.push(l); return; }
      var c = colOf(l); (groups[c] = groups[c] || []).push(l);
    });
    Object.keys(groups).forEach(function (c) {
      g.beginPath(); groups[c].forEach(ribbon);
      g.fillStyle = rgba(c, src ? 0.025 : (c === INK ? 0.085 : 0.16)); g.fill();
    });
    loud.forEach(function (l) { var c = colOf(l); g.beginPath(); ribbon(l); g.fillStyle = rgba(c, c === INK ? 0.4 : 0.55); g.fill(); });
    // arcs, bars and labels
    var spans = {}, order = [];
    nodes.forEach(function (n) {
      var e = n.e, isP = n.band === 'p', on = lit ? lit.has(n.id) : true, s = sel && sel.has(n.id);
      var col = n.band === 'a' ? (e.kind === 'person' ? RAD : CYAN) : T.tint(e), tinted = col !== INK;
      var th = isP ? F2.th : F2.th * 0.62, pad = Math.min(0.2, (n.a1 - n.a0) * 0.18), r0 = R + 2;
      var key = isP ? 'c:' + e.p.cluster : n.band;
      if (!spans[key]) { spans[key] = [n.a0, n.a1]; order.push(key); }
      spans[key][0] = Math.min(spans[key][0], n.a0); spans[key][1] = Math.max(spans[key][1], n.a1);
      g.beginPath(); g.arc(cx, cy, r0 + th / 2, ca(n.a0 + pad), ca(Math.max(n.a0 + pad + 0.05, n.a1 - pad)));
      g.lineWidth = th; g.lineCap = 'butt';
      g.strokeStyle = rgba(s ? VIO : col, s ? 1 : lit ? (on ? 1 : 0.14) : (isP ? 0.85 : n.band === 'a' ? 0.9 : tinted ? 0.78 : 0.5));
      g.setLineDash(isP && e.p.src === 'notes' ? [2, 2] : []); g.stroke(); g.setLineDash([]);
      // the second facet: how much happened here in the last four weeks
      if (isP) {
        var len = F2.bar * Math.sqrt((RECENT[n.id] || 0) / RECENT._max);
        if (len > 0.6) {
          var b0 = r0 + th + 3, b1 = b0 + len;
          g.beginPath(); g.arc(cx, cy, b1, ca(n.a0 + pad), ca(n.a1 - pad)); g.arc(cx, cy, b0, ca(n.a1 - pad), ca(n.a0 + pad), true); g.closePath();
          g.fillStyle = rgba(s ? VIO : INK, lit ? (on ? 0.8 : 0.08) : 0.42); g.fill();
        }
      }
      var a = ang2(n.mid), r1 = isP ? F2.lr : F2.lr0, lp = pt2(n.mid, r1);
      var brand = T.brandOf(e);
      labels.push({ x: lp[0], y: lp[1], nx: Math.sin(a), ny: -Math.cos(a), r0: r1, max: F2.label + F2.lr - r1, text: e.name, size: isP ? F2.fs : F2.fs2,
        col: s ? VIOH : (n.band === 'a' ? col : INK), a: lit ? (on ? 1 : 0.18) : (isP ? 0.92 : 0.66), radial: true, markCol: tinted ? col : null,
        pri: (lit && on ? 1000 : 0) + (isP ? 300 : 100) + Math.min(90, n.w), node: n.id, bold: s, icon: brand ? null : e.icon, brand: brand });
    });
    // what each stretch of the circle holds, written just inside it: groups of projects on the left, kinds of thing on the right
    if (R >= 170) order.forEach(function (k) {
      var sp = spans[k], m = (sp[0] + sp[1]) / 2, isC = k.indexOf('c:') === 0, ce = isC ? E.get(k) : null;
      var p = pt2(m, R * 0.86), nx = Math.sin(ang2(m)), on = !src || (isC && sel && le && le.id === k);
      labels.push({ x: p[0], y: p[1] + rem * 0.18, text: isC ? (ce ? ce.name : k.slice(2)) : BANDS[k], size: rem * 0.48, col: on && src ? VIOH : INK,
        a: src ? (on ? 0.8 : 0.16) : 0.4, track: true, pri: 250, align: nx < -0.45 ? 'left' : nx > 0.45 ? 'right' : null, node: isC ? k : null, inner: true });
    });
    // the nucleus: what the lens is on
    var d = T.describe(S.hover || S.lens);
    C.nucleus = { x: cx, y: cy, w: R * 0.5, title: d.title, sub: d.sub, k: S.hover ? 'Looking at' : S.lens ? 'Lens' : '' };
    var rg = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62);
    rg.addColorStop(0, FA(0.82)); rg.addColorStop(1, FA(0));
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 0.62, 0, 6.283); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    var big = Math.round(clamp(R * 0.17, rem * 0.9, rem * 1.3)), small = Math.round(clamp(R * 0.068, rem * 0.5, rem * 0.56)), tw = Math.max(R * 1.4, rem * 9.5);
    if (C.nucleus.k) { g.font = '500 ' + small + 'px ' + T.SANS; g.fillStyle = rgba(INK, 0.45); g.fillText(C.nucleus.k.toUpperCase().split('').join(' '), cx, cy - big * 1.15); }
    g.font = '300 ' + big + 'px ' + T.SANS; g.fillStyle = rgba(INK, 0.95); g.fillText(clip(g, d.title, tw), cx, cy);
    g.font = '400 ' + small + 'px ' + T.MONO; g.fillStyle = rgba(INK, 0.55); g.fillText(clip(g, d.sub || '', tw), cx, cy + big * 0.95);
    if (!C.nucleus.k) { g.fillStyle = rgba(INK, 0.32); g.fillText(clip(g, 'bars: commits, last four weeks', tw), cx, cy + big * 0.95 + small * 1.7); }
    hits.push({ kind: 'nucleus', x0: cx - R * 0.5, y0: cy - big * 1.6, x1: cx + R * 0.5, y1: cy + big * 1.6, pri: 4 });
  }
  // flat: which arc is under the pointer, by angle, anywhere from the ribbons' edge out to the end of the labels
  function hitFlatNode(x, y) {
    var dx = x - F2.cx, dy = y - F2.cy, r = Math.sqrt(dx * dx + dy * dy);
    if (r < F2.r - 6 || r > F2.out + 6) return null;
    var ca0 = Math.atan2(dy, dx), lens = r > F2.lr0 - 4 ? torchLens() : null;
    if (lens) ca0 = unfish(lens, ca0);
    var deg = (ca0 + Math.PI / 2 - C.yaw) / DEG + 90;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i], d = ((deg - n.a0) % 360 + 360) % 360;
      if (d <= n.a1 - n.a0) return { kind: 'node', id: n.id, pri: 1 };
    }
    return null;
  }

  // ---- flat geometry: the chord as large as the canopy allows, with room outside it for the bars and the labels.
  // Wide canopies keep a column for notes on either side; tall or square ones put the chord at the top and the
  // notes in a tray under it.
  var measured = {};
  function textW(font, text) {
    var k = font + '|' + text;
    if (measured[k] == null) { C.fx.font = font; measured[k] = C.fx.measureText(text).width; }
    return measured[k];
  }
  function labelRoom(cap) {
    if (!nodes.length) layout();
    var ws = nodes.map(function (n) { return textW('400 ' + Math.round(n.band === 'p' ? F2.fs : F2.fs2) + 'px ' + T.SANS, n.e.name); });
    ws.sort(function (a, b) { return a - b; });
    return clamp((ws.length ? ws[Math.floor(ws.length * 0.92)] : cap) + 4, C.rem * 3.4, cap);
  }
  function flatGeom(W, H, reserve) {
    var rem = C.rem, pano = S.mode === 'pano', x0 = C.x0, x1 = C.x1;
    var top = pano ? rem * 4.4 : rem * 0.9, bottom = H - reserve;
    F2.strip = null;
    if (pano) {
      var sy1 = bottom - rem * 0.6;
      F2.strip = { x0: x0 + rem * 7, x1: x1 - rem * 2.4, y0: sy1 - rem * 11.4, y1: sy1 };
      bottom = F2.strip.y0 - rem * 1.2;
    }
    var rw = x1 - x0, rh = Math.max(80, bottom - top), small = Math.min(rw, rh) < 620;
    F2.side = pano || rw >= rh * 1.45;
    F2.fs = rem * (small ? 0.64 : 0.7); F2.fs2 = F2.fs * 0.86;
    F2.th = rem * (small ? 0.38 : 0.5);
    F2.bar = rem * (small ? 1 : pano ? 2.6 : 2.2);
    F2.label = labelRoom(Math.min(rem * (pano ? 8.5 : small ? 5.4 : 8), Math.min(rw, rh) * 0.2));
    var ring = 2 + F2.th + 3 + F2.bar + 6, outer;
    F2.cx = (x0 + x1) / 2;
    if (F2.side) {
      outer = Math.min(rh / 2, rw / 2 - rem * 14);
      F2.cy = top + rh / 2;
      F2.field = { x0: x0 + rem * 1.4, x1: x1 - rem * 1.4, y0: top + rem * 0.2, y1: bottom };
      F2.cols = 1;
    } else {
      // the tray ends above the readouts, or above the new-note button on a phone
      var fy1 = S.mode === 'stack' ? H - rem * 4.4 : bottom - rem * 0.4;
      F2.cols = Math.max(1, Math.floor((rw - rem * 2) / (rem * 11)));
      var rows = Math.ceil(Math.max(1, T.notes.length) / F2.cols);
      var tray = clamp(rows * rem * 1.9 + rem * 1.6, rem * 6, (fy1 - top) * 0.42);
      outer = Math.min(rw / 2 - rem * 0.4, (fy1 - top - tray) / 2);
      F2.cy = top + outer;
      F2.field = { x0: x0 + rem, x1: x1 - rem, y0: top + outer * 2 + rem * 0.9, y1: fy1 };
    }
    F2.out = Math.max(60, outer);
    F2.r = Math.max(24, F2.out - F2.label - ring);
    F2.lr = F2.r + ring;                      // a project's label starts past its bar
    F2.lr0 = F2.r + 2 + F2.th * 0.62 + 6;     // every other label starts at its arc
  }

  // ---- when, flat: the hours clock takes the empty lower-left corner beside the chord. No lines cross the chart:
  // the band and the clock answer each other by light, a stretch lit on one lights its hours on the other.
  function clockPlace() {
    var rem = C.rem, out = F2.out, fld = F2.field;
    if (!F2.side) return null;
    var R = clamp(out * 0.25, rem * 2.6, rem * 5.6);
    if (R < rem * 2.2) return null;
    // just outside the labels, down and to the left; higher when the field ends sooner, so the caption still fits
    var d = out + R + rem * 0.9, maxDown = fld.y1 - rem * 2 - R - F2.cy;
    var sin = clamp(maxDown / d, 0.18, 0.72), cos = Math.sqrt(1 - sin * sin);
    var cx = F2.cx - d * cos, cy = F2.cy + d * sin;
    if (cx - R < fld.x0 + rem * 0.4) cx = fld.x0 + rem * 0.4 + R;
    return { cx: cx, cy: cy, R: R };
  }
  function drawClockOn(g) {
    if (!T.drawClock || S.mode === 'stack') return;
    var pl = clockPlace(); if (!pl) return;
    var focus = (C.hover && C.hover.kind === 'node' && C.hover.hour == null) ? C.hover.id : (S.hover || S.lens);
    T.drawClock(g, pl.cx, pl.cy, pl.R, { rem: C.rem, focus: focus, hour: C.hourHover, segs: true });
  }

  // ---- time, flat: a strip under the chord on the ultrawide, now at the left and four months ahead to the right
  function drawStrip(g, labels) {
    var st = F2.strip;
    if (!st) return;
    var rem = C.rem, x0 = st.x0, x1 = st.x1, yt = st.y0 + rem * 1.7, y1 = st.y1, dimLens = !!S.lens;
    var now = Date.now(), t0 = now - 2 * DAY, t1 = now + FLOOR.days * DAY;
    var X = function (t) { return x0 + (t - t0) / (t1 - t0) * (x1 - x0); };
    var laneH = (y1 - yt) / 3, laneY = function (i) { return yt + laneH * (i + 0.6); };
    // months, and a tick each Monday
    var d = new Date(t0); d.setHours(0, 0, 0, 0);
    g.lineWidth = 1;
    for (; d.getTime() <= t1; d = new Date(d.getTime() + DAY)) {
      var xx = X(d.getTime());
      if (xx < x0) continue;
      if (d.getDate() === 1) {
        g.strokeStyle = rgba(INK, 0.12); g.beginPath(); g.moveTo(xx, st.y0 + rem * 1.1); g.lineTo(xx, y1); g.stroke();
        labels.push({ x: xx + 5, y: st.y0 + rem * 0.95, text: T.MONL[d.getMonth()] + (d.getMonth() === 0 ? ' ' + d.getFullYear() : ''), size: rem * 0.66, col: INK, a: 0.6, align: 'left', pri: 2000, fixed: true });
      } else if (d.getDay() === 1) {
        g.strokeStyle = rgba(INK, 0.22); g.beginPath(); g.moveTo(xx, st.y0 + rem * 1.1); g.lineTo(xx, st.y0 + rem * 1.45); g.stroke();
      }
    }
    LANES.forEach(function (l, i) {
      var y = laneY(i);
      g.strokeStyle = rgba(INK, 0.1); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      labels.push({ x: x0 - rem * 0.8, y: y + rem * 0.2, text: l[1], size: rem * 0.54, col: INK, a: 0.44, track: true, pri: 2000, align: 'right', fixed: true });
    });
    // now
    var xn = X(now);
    g.strokeStyle = rgba(INK, 0.6); g.beginPath(); g.moveTo(xn, st.y0 + rem * 1.1); g.lineTo(xn, y1); g.stroke();
    labels.push({ x: xn + 4, y: y1 + rem * 0.15, text: 'now', size: rem * 0.56, col: INK, a: 0.7, mono: true, align: 'left', pri: 2000, fixed: true });
    // the publishing pulse: LinkedIn, Monday Wednesday Friday, small lights under the publish lane
    var pu = SEED.pulse, pd = new Date(pu.from + 'T00:00:00'), end = new Date(pu.to + 'T23:59:00');
    for (; pd <= end; pd = new Date(pd.getTime() + DAY)) {
      if (pu.days.indexOf(pd.getDay()) < 0) continue;
      var key = pd.getFullYear() + '-' + T.pad(pd.getMonth() + 1) + '-' + T.pad(pd.getDate());
      if (pu.off.indexOf(key) >= 0) continue;
      var at = new Date(pd); at.setHours(pu.hourIst, 0, 0, 0);
      if (at.getTime() < t0 || at.getTime() > t1) continue;
      g.fillStyle = rgba(INK, (at.getTime() < now ? 0.15 : 0.45) * (dimLens && !T.inLens('chakravyuha') ? 0.4 : 1));
      g.beginPath(); g.arc(X(at.getTime()), laneY(2) + rem * 0.55, 1.6, 0, 6.283); g.fill();
    }
    // what is due, lane by lane
    var next = T.nextNudge();
    LANES.forEach(function (l, i) {
      var y = laneY(i);
      SEED.schedule.filter(function (s) { return s.lane === l[0]; }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); }).forEach(function (s) {
        var t = new Date(s.at).getTime(), days = (t - now) / DAY;
        if (t < t0 || t > t1) return;
        var x = X(t), on = T.inLens(s.p), a = on ? 1 : 0.22, r = rem * 0.36;
        if (s.hard) (s.ladder || []).forEach(function (L) {
          var tl = t - L * DAY;
          if (tl < now) return;
          var big = next && next.item === s && next.days === L, xl = X(tl);
          g.strokeStyle = rgba(big ? VIOH : INK, (big ? 0.95 : 0.45) * a); g.lineWidth = big ? 2 : 1;
          g.beginPath(); g.moveTo(xl, y - (big ? 7 : 4)); g.lineTo(xl, y + (big ? 7 : 4)); g.stroke(); g.lineWidth = 1;
        });
        var sub = days < 0 ? 'passed' : T.leftShort(s.at).replace('in ', '');
        if (s.minor) {
          var m = rem * 0.78;
          g.fillStyle = FA(1); g.fillRect(x - m / 2, y - m / 2, m, m);
          g.strokeStyle = rgba(INK, 0.6 * a); g.strokeRect(x - m / 2, y - m / 2, m, m);
          g.fillStyle = rgba(INK, 0.75 * a); g.font = '500 ' + Math.round(m * 0.66) + 'px ' + T.MONO; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(s.minor, x, y + 0.5);
          hits.push({ kind: 'way', id: s.id, x0: x - m, y0: y - m, x1: x + m, y1: y + m, pri: 2 });
          if (days < 10) labels.push({ x: x - 2, y: y - m * 0.9, text: s.title, sub: sub, size: rem * 0.62, col: INK, a: 0.62 * a, pri: 40 - days, way: s.id, stem: true, align: 'left', lo: st.x0 - 4, up: true });
          return;
        }
        if (s.hard) diamond(g, x, y, r * 1.15, rgba(INK, 0.95 * a), !!s.committed);
        else { g.fillStyle = FA(1); g.beginPath(); g.arc(x, y, r * 0.8, 0, 6.283); g.fill(); g.strokeStyle = rgba(INK, 0.85 * a); g.lineWidth = 1.2; g.stroke(); g.lineWidth = 1; }
        hits.push({ kind: 'way', id: s.id, x0: x - r - 5, y0: y - r - 5, x1: x + r + 5, y1: y + r + 5, pri: 3 });
        labels.push({ x: x - 2, y: y - r - 4, text: s.title, sub: sub, gates: T.openGates(s.id).length, size: rem * (s.hard && s.committed ? 0.74 : 0.68),
          col: INK, a: (s.hard ? 0.95 : 0.85) * a, pri: (s.hard && s.committed ? 200 : 120) - days * 0.3, way: s.id, stem: true, align: 'left', lo: st.x0 - 4, up: true });
      });
    });
    // undated on purpose: at the far end of the research lane
    SEED.undated.forEach(function (u) {
      var y = laneY(1);
      g.strokeStyle = rgba(INK, 0.45); g.beginPath(); g.arc(x1, y, 3, 0, 6.283); g.stroke();
      labels.push({ x: x1, y: y + rem * 1.1, text: u[0] + ', no date by rule', size: rem * 0.58, col: INK, a: T.inLens(u[2]) ? 0.55 : 0.2, align: 'right', pri: 150, fixed: true });
    });
  }

  function trace(g, pts) {
    var on = false;
    for (var i = 0; i < pts.length; i += 3) {
      var w = world(pts[i], pts[i + 1], pts[i + 2]), p = project(w[0], w[1], w[2]);
      if (!p.v) { on = false; continue; }
      if (on) g.lineTo(p.x, p.y); else { g.moveTo(p.x, p.y); on = true; }
    }
  }

  // ---- the colour everything sits on, for fills that have to match it
  function FA(a) { return T.fieldA ? T.fieldA(a) : 'rgba(0,0,0,' + a + ')'; }

  // ---- plain icons for where work runs, drawn as outlines the size of the words beside them
  function rrect(g, x0, y0, w, h, r) {
    g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
    g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath();
  }
  function glyph(g, kind, x, y, s, col) {
    var h = s / 2;
    g.save(); g.translate(x, y);
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1, s * 0.085); g.lineJoin = 'round'; g.lineCap = 'round';
    if (kind === 'phone') { rrect(g, -h * 0.58, -h, h * 1.16, s, h * 0.24); g.stroke(); g.beginPath(); g.moveTo(-h * 0.16, h * 0.7); g.lineTo(h * 0.16, h * 0.7); g.stroke(); }
    else if (kind === 'watch') {
      g.beginPath(); g.arc(0, 0, h * 0.6, 0, 6.283); g.stroke();
      g.beginPath(); g.moveTo(-h * 0.32, -h * 0.5); g.lineTo(-h * 0.26, -h); g.lineTo(h * 0.26, -h); g.lineTo(h * 0.32, -h * 0.5);
      g.moveTo(-h * 0.32, h * 0.5); g.lineTo(-h * 0.26, h); g.lineTo(h * 0.26, h); g.lineTo(h * 0.32, h * 0.5); g.stroke();
    } else if (kind === 'browser') { rrect(g, -h, -h * 0.78, s, h * 1.56, h * 0.18); g.stroke(); g.beginPath(); g.moveTo(-h, -h * 0.3); g.lineTo(h, -h * 0.3); g.stroke(); }
    else if (kind === 'desktop') { rrect(g, -h, -h * 0.86, s, h * 1.22, h * 0.12); g.stroke(); g.beginPath(); g.moveTo(0, h * 0.38); g.lineTo(0, h * 0.82); g.moveTo(-h * 0.42, h * 0.86); g.lineTo(h * 0.42, h * 0.86); g.stroke(); }
    else if (kind === 'store') { g.beginPath(); g.moveTo(-h * 0.78, -h * 0.3); g.lineTo(h * 0.78, -h * 0.3); g.lineTo(h * 0.66, h * 0.9); g.lineTo(-h * 0.66, h * 0.9); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, -h * 0.3, h * 0.36, Math.PI, 0); g.stroke(); }
    else if (kind === 'font') { g.font = '500 ' + Math.round(s * 0.92) + 'px ' + T.SANS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Aa', 0, h * 0.06); }
    else if (kind === 'design') {
      g.beginPath(); g.moveTo(-h * 0.78, h * 0.66); g.bezierCurveTo(-h * 0.25, -h * 0.95, h * 0.25, h * 0.95, h * 0.78, -h * 0.66); g.stroke();
      [[-h * 0.78, h * 0.66], [h * 0.78, -h * 0.66]].forEach(function (q) { g.fillRect(q[0] - h * 0.17, q[1] - h * 0.17, h * 0.34, h * 0.34); });
    } else if (kind === 'cloud') {
      g.beginPath(); g.moveTo(-h * 0.5, h * 0.55); g.lineTo(h * 0.55, h * 0.55);
      g.arc(h * 0.52, h * 0.16, h * 0.39, Math.PI * 0.5, -Math.PI * 0.5, true);
      g.arc(h * 0.02, -h * 0.12, h * 0.52, -Math.PI * 0.08, -Math.PI * 0.95, true);
      g.arc(-h * 0.52, h * 0.2, h * 0.35, -Math.PI * 0.55, Math.PI * 0.5, true);
      g.stroke();
    } else if (kind === 'gear') {
      g.beginPath(); g.arc(0, 0, h * 0.4, 0, 6.283); g.stroke();
      g.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; g.moveTo(Math.cos(a) * h * 0.58, Math.sin(a) * h * 0.58); g.lineTo(Math.cos(a) * h * 0.9, Math.sin(a) * h * 0.9); } g.stroke();
    }
    g.restore();
  }
  T.drawGlyph = glyph;

  // ---- the torch: the names under the light win their space, and on the flat chord they spread apart like a
  // loupe on the ring, magnified where the pointer is and squeezed at the edge of the light
  function angDiff(a, b) { return ((a - b) % 6.2832 + 9.4248) % 6.2832 - 3.1416; }
  function torchLens() {
    var t = T.torch;
    if (!t || !C.flat || !C.hostRect || S.lean === 'back') return null;
    var x = t.x - C.hostRect.left, y = t.y - C.hostRect.top, dx = x - F2.cx, dy = y - F2.cy, d = Math.sqrt(dx * dx + dy * dy);
    var off = d < F2.lr0 ? F2.lr0 - d : d > F2.out ? d - F2.out : 0, k = clamp(1 - off / (t.r * 0.8), 0, 1);
    if (k <= 0) return null;
    var mid = Math.max(t.r, (F2.lr0 + F2.out) / 2);
    return { x: x, y: y, r: t.r, ang: Math.atan2(dy, dx), W: Math.min(1.1, 1.5 * Math.asin(Math.min(1, t.r / mid))), d: 2.6 * k, k: k };
  }
  function fish(L, a) {
    var dd = angDiff(a, L.ang), m = Math.abs(dd);
    if (m >= L.W || !L.d) return a;
    var x = m / L.W;
    return L.ang + (dd < 0 ? -1 : 1) * (L.d + 1) * x / (L.d * x + 1) * L.W;
  }
  function unfish(L, a) {
    var dd = angDiff(a, L.ang), m = Math.abs(dd);
    if (m >= L.W || !L.d) return a;
    var y = m / L.W;
    return L.ang + (dd < 0 ? -1 : 1) * y / (L.d + 1 - L.d * y) * L.W;
  }
  var torchWas = false;
  T.canopyTorch = function () {
    if (!C.host || S.lean === 'back') return;
    var on = !!T.torch;
    if (C.flat) { var l = on && torchLens(); if (l || torchWas) C.dirty = true; torchWas = !!l; return; }
    if (on || torchWas) C.dirty = true;
    torchWas = on;
  };

  // ---- labels: placed in order of importance; the rest wait for the pointer
  var placed = [];
  function overlaps(r) {
    for (var i = 0; i < placed.length; i++) {
      var q = placed[i];
      if (r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) return true;
    }
    return false;
  }
  function placeLabels(g, labels) {
    placed = [];
    var fans = [];
    // the nucleus and the HUD keep their space
    if (C.nucleus) { var nw = C.nucleus.w || 150; placed.push([C.nucleus.x - nw, C.nucleus.y - C.rem * 2, C.nucleus.x + nw, C.nucleus.y + C.rem * 1.5]); }
    // under the torch, the nearest names win
    var lens = torchLens(), tt = T.torch && C.hostRect && S.lean !== 'back' ? { x: T.torch.x - C.hostRect.left, y: T.torch.y - C.hostRect.top, r: T.torch.r } : null;
    if (tt) labels.forEach(function (L) {
      if (L.fixed) return;
      var near;
      if (L.radial && lens) near = 1 - Math.abs(angDiff(Math.atan2(L.ny, L.nx), lens.ang)) / lens.W;
      else { var ddx = L.x - tt.x, ddy = L.y - tt.y; near = 1 - Math.sqrt(ddx * ddx + ddy * ddy) / tt.r; }
      if (near > 0) L.pri += 640 * near * (lens && L.radial ? lens.k : 1);
    });
    labels.sort(function (a, b) { return b.pri - a.pri; });
    labels.forEach(function (L) {
      if (L.a < 0.02) return;
      var font = (L.bold ? '600 ' : L.track ? '500 ' : '400 ') + Math.round(L.size) + 'px ' + (L.mono ? T.MONO : T.SANS);
      g.font = font;
      var text = L.track ? L.text.toUpperCase().split('').join(' ') : L.text;
      var w = g.measureText(text).width, sw = 0, sub = L.sub ? '  ' + L.sub : '';
      if (L.radial) {
        var ang0 = Math.atan2(L.ny, L.nx), ang = ang0, lx = L.x, ly = L.y, lnx = L.nx, lny = L.ny, lead = 0;
        if (lens && C.flat) {
          ang = fish(lens, ang0);
          var shift = Math.abs(angDiff(ang, ang0));
          if (shift > 0.0012) {
            lead = Math.min(C.rem * 0.85, shift * L.r0 * 0.75);
            lnx = Math.cos(ang); lny = Math.sin(ang);
            lx = F2.cx + lnx * (L.r0 + lead); ly = F2.cy + lny * (L.r0 + lead);
          }
        }
        var flip = lnx < -0.001, ic = (L.icon || L.brand) ? L.size * 1.15 : 0, icGap = ic ? ic + L.size * 0.45 : 0;
        var maxLen = (L.max || C.labelMax || C.rem * 9.5) - lead - icGap;
        while (w > maxLen && text.length > 4) { text = text.slice(0, -2); w = g.measureText(text + '…').width; }
        if (text !== L.text) text += '…';
        var x0 = lx, y0 = ly, x1 = lx + lnx * (w + icGap), y1 = ly + lny * (w + icGap);
        var h = L.size * 0.55;
        var box = [Math.min(x0, x1) - h, Math.min(y0, y1) - h, Math.max(x0, x1) + h, Math.max(y0, y1) + h];
        if (C.flat) {
          // face on, every label points away from one centre: two collide only when their angles are too close
          var half = L.size * 0.54 / (L.r0 || 100);
          if (fans.some(function (q) { return Math.abs(((ang - q[0]) % 6.2832 + 9.4248) % 6.2832 - 3.1416) < half + q[1]; })) return;
          fans.push([ang, half]);
        } else {
          if (L.pri < 1000 && overlaps(box)) { if (L.node) hits.push({ kind: 'node', id: L.node, x0: box[0], y0: box[1], x1: box[2], y1: box[3], pri: 0, hidden: true }); return; }
          placed.push(box);
        }
        if (lead) {   // a fine line from the arc to the name the loupe moved
          g.strokeStyle = rgba(L.col, L.a * 0.4); g.lineWidth = 1; g.beginPath();
          g.moveTo(L.x - L.nx * 2, L.y - L.ny * 2); g.lineTo(lx - lnx * 2, ly - lny * 2); g.stroke();
        }
        if (ic && L.brand) ASOC.brands.draw(g, L.brand, lx + lnx * ic * 0.55, ly + lny * ic * 0.55, ic, rgba(L.markCol || L.col, Math.min(1, L.a * 1.05)));
        else if (ic) glyph(g, L.icon, lx + lnx * ic * 0.55, ly + lny * ic * 0.55, ic, rgba(L.markCol || L.col, Math.min(1, L.a * 1.05)));
        g.save(); g.translate(lx + lnx * icGap, ly + lny * icGap); g.rotate(flip ? ang + Math.PI : ang);
        g.textAlign = flip ? 'right' : 'left'; g.textBaseline = 'middle';
        g.fillStyle = rgba(L.col, L.a); g.fillText(text, 0, 0);
        g.restore();
        if (L.node && !C.flat) hits.push({ kind: 'node', id: L.node, x0: box[0], y0: box[1], x1: box[2], y1: box[3], pri: 1 });
        return;
      }
      g.font = '400 ' + Math.round(L.size * 0.82) + 'px ' + T.MONO;
      if (sub) sw = g.measureText(sub).width;
      var gw = L.gates ? L.size * 1.6 : 0;
      // labels stay on the canopy: shortened if they cannot fit, slid inward if they would run under a wing
      var lo = L.lo != null ? L.lo : C.x0 + 8, hi = C.x1 - 8, room = hi - lo - sw - gw;
      if (w > room && room > 40) {
        g.font = font;
        while (w > room && text.length > 4) { text = text.slice(0, -2); w = g.measureText(text + '…').width; }
        text += '…'; w = g.measureText(text).width;
      }
      var tw = w + sw + gw, x = L.align === 'left' ? L.x : L.align === 'right' ? L.x - tw : L.x - tw / 2, y = L.y;
      if (!L.fixed) { if (x + tw > hi) x = hi - tw; if (x < lo) x = lo; }
      var tries = L.fixed ? [0] : L.up ? [0, -1, -2, -3] : [0, -1, -2, 1];
      for (var i = 0; i < tries.length; i++) {
        var yy = L.below ? y + tries[i] * L.size * 1.3 : y + tries[i] * L.size * 1.35;
        var rect = [x - 3, yy - L.size, x + tw + 3, yy + L.size * 0.3];
        if (!L.fixed && overlaps(rect)) continue;
        placed.push(rect);
        if (L.stem && tries[i] !== 0) { g.strokeStyle = rgba(INK, L.a * 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(L.x, L.y + 2); g.lineTo(L.x, yy + 2); g.stroke(); }
        g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        g.font = font; g.fillStyle = rgba(L.col, L.a); g.fillText(text, x, yy);
        if (sub) { g.font = '400 ' + Math.round(L.size * 0.82) + 'px ' + T.MONO; g.fillStyle = rgba(INK, L.a * 0.55); g.fillText(sub, x + w, yy); }
        if (L.gates) { diamond(g, x + w + sw + L.size * 0.7, yy - L.size * 0.32, L.size * 0.28, rgba(VIO, Math.min(1, L.a + 0.2)), true); }
        if (L.way) hits.push({ kind: 'way', id: L.way, x0: rect[0], y0: rect[1], x1: rect[2], y1: rect[3], pri: 2 });
        if (L.node) hits.push({ kind: 'node', id: L.node, x0: rect[0], y0: rect[1], x1: rect[2], y1: rect[3], pri: 2 });
        return;
      }
    });
  }

  // ---------------------------------------------------------------- the stars: one for each commit in sixteen weeks
  function rnd(seed) { var x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }
  function drawStars() {
    var g = C.sx, W = C.W, H = C.H;
    g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    var le = S.lens && E.get(S.lens), only = le && le.band === 'a' ? le.key : null;
    var n = 0, today = Date.now();
    // the ceiling: on a starlit night the stars come up a little; under cloud they dim; by day they are faint
    var ceil = T.ceiling ? T.ceiling() : null, skyK = !ceil ? 1 : ceil.kind === 'stars' ? 1.35 : ceil.kind === 'moon' ? 1.1 : ceil.kind === 'overcast' ? 0.55 : 0.85;
    G.days.forEach(function (row, di) {
      var age = (today - new Date(row[0] + 'T12:00:00').getTime()) / DAY;
      [[1, RAD, 'you'], [2, CYAN, 'claude'], [3, CYAN2, 'codex'], [4, CYAN, 'named']].forEach(function (k) {
        for (var j = 0; j < row[k[0]]; j++) {
          n++;
          var a = (0.1 + 0.62 * Math.exp(-age / 9)) * skyK, p;
          if (C.flat) {
            // face on there is no horizon: the stars fill the glass, thinly where the chord and the strip are
            p = { x: C.x0 + rnd(n + di * 0.13) * (C.x1 - C.x0), y: rnd(n * 1.7 + 3) * H, v: true };
            var sdx = p.x - F2.cx, sdy = p.y - F2.cy, st = F2.strip;
            if (sdx * sdx + sdy * sdy < F2.out * F2.out) a *= 0.16;
            else if (st && p.y > st.y0 - 6 && p.y < st.y1 + 6 && p.x > st.x0 - C.rem * 7 && p.x < st.x1 + 6) a *= 0.3;
          } else {
            var az = (rnd(n + di * 0.13) - 0.5) * 1.25, el = 0.008 + Math.pow(rnd(n * 1.7 + 3), 1.3) * 0.2;
            // a star at infinity: direction only
            var x = Math.sin(az), z = Math.cos(az), y = Math.tan(el);
            var save = [C.px, C.py]; C.px = 0; C.py = 0;
            p = project(x * 1000, y * 1000, z * 1000);
            C.px = save[0]; C.py = save[1];
            if (!p.v || p.y > C.cy - 2 || p.y < 0) continue;
          }
          if (only) a *= (only === 'you' ? k[2] === 'you' : k[2] !== 'you') ? 1.4 : 0.25;
          // the wings are solid: stars fade behind them
          var edge = p.x < C.x0 ? clamp(1 - (C.x0 - p.x) / 260, 0.12, 1) : p.x > C.x1 ? clamp(1 - (p.x - C.x1) / 260, 0.12, 1) : 1;
          g.fillStyle = rgba(k[1], a * edge);
          var sz = age < 1.5 ? 1.7 : 1.1;
          g.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
        }
      });
    });
    C.starCount = n;
  }

  // ---------------------------------------------------------------- the near layer: notes in depth
  var noteRects = [];
  // where a note is, in camera space. A note tied to a project rides above it on the ring.
  // Free notes keep their place in front of you; on a narrower screen the same places draw in toward the middle.
  function notePos(n) {
    if (n.att && byId['p:' + n.att]) {
      var b = byId['p:' + n.att], L = local(b.mid * DEG, RING.r * 0.9, 0.42 + (n.lift || 0)), w = world(L[0], L[1], L[2]);
      return [w[0] + (n.ox || 0), w[1] + (n.oy || 0), w[2]];
    }
    return [n.x * C.nk, n.y * C.nk, n.z];
  }
  function setFree(n, w) { n.att = null; n.ox = 0; n.oy = 0; n.x = w[0] / C.nk; n.y = w[1] / C.nk; n.z = w[2]; }
  function wrap(g, text, max) {
    var words = text.split(/\s+/), lines = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function clip(g, text, max) {
    if (g.measureText(text).width <= max) return text;
    while (text.length > 4 && g.measureText(text + '…').width > max) text = text.slice(0, -1);
    return text.replace(/[\s,.;:]+$/, '') + '…';
  }
  function drawNear() {
    var g = C.nx, W = C.W, H = C.H;
    g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    noteRects = [];
    if (C.flat) { drawNearFlat(g); return; }
    var near = C.focus, set = T.lensProjects(), compact = C.W < 700, list = [];
    T.notes.forEach(function (n) {
      var q = notePos(n), p = cp(project(q[0], q[1], q[2]));
      if (!p.v) return;
      var it = { n: n, q: q, p: p, d: Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) };
      it.size = clamp(0.04 * p.s, C.rem * 0.68, C.rem * (compact ? 1 : 1.3));
      it.hot = !!((C.hover && C.hover.kind === 'note' && C.hover.id === n.id) || (C.drag && C.drag.note === n) || C.toolsFor === n);
      g.font = '400 ' + it.size.toFixed(1) + 'px ' + T.SANS;
      it.lines = compact && !it.hot ? [clip(g, n.text, it.size * 9)] : wrap(g, n.text, it.size * 13);
      var w = 0;
      it.lines.forEach(function (l) { w = Math.max(w, g.measureText(l).width); });
      it.r = Math.max(2.2, it.size * 0.24); it.tx = p.x + it.r * 2.4; it.ty = p.y + it.size * 0.36; it.lh = it.size * 1.28;
      it.meta = !compact || it.hot;
      if (it.tx + w > C.x1 - 6 && p.x - it.r * 2.4 - w > C.x0 + 6) { it.tx = p.x - it.r * 2.4 - w; it.left = true; }
      var bottom = it.ty + (it.lines.length - 1) * it.lh + (it.meta ? it.size * 1.05 : it.size * 0.3);
      it.box = it.left ? [it.tx - 6, p.y - it.size, p.x + it.r + 6, bottom + 4] : [p.x - it.r - 6, p.y - it.size, it.tx + w + 6, bottom + 4];
      list.push(it);
    });
    // nearest first: a note whose words would cover a nearer note's words shows only its cell until you look at it
    list.sort(function (a, b) { return a.d - b.d; });
    var taken = [];
    list.forEach(function (it) {
      var b = it.box;
      it.quiet = !it.hot && taken.some(function (t) { return b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]; });
      if (!it.quiet) taken.push(b);
    });
    // then from far to near, with the note you are holding or looking at drawn last, on top
    list.sort(function (a, b) { return (a.hot ? 1 : 0) - (b.hot ? 1 : 0) || b.d - a.d; });
    list.forEach(function (it) { drawNote(g, it, near, set); });
  }
  function drawNote(g, it, near, set) {
    var n = it.n, p = it.p, size = it.size, r = it.r, off = set && !(set.has(n.att) || set.has(n.tag));
    var a = (off ? 0.3 : 1) * (it.hot ? 1 : (0.62 + 0.38 * near) * (n.pin ? 1 : 0.9)) * clamp(1.2 - it.d / 40, 0.55, 1);
    if (it.quiet) a *= 0.75;
    // depth cues when you are working with notes: a stem to the floor and a shadow on it
    if (!C.fc && !it.quiet && (near > 0.3 || it.hot)) {
      var f = project(it.q[0], FLOOR.y, it.q[2]);
      if (f.v) {
        var k = Math.max(near, it.hot ? 1 : 0);
        g.strokeStyle = rgba(INK, 0.14 * k * a); g.lineWidth = 1; g.setLineDash([1, 4]);
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(f.x, f.y); g.stroke(); g.setLineDash([]);
        // a soft shadow where it would land: a radial falloff, squashed onto the floor
        var rx = Math.max(2, 0.12 * f.s), ry = Math.max(1, 0.03 * f.s);
        g.save(); g.translate(f.x, f.y); g.scale(1, ry / rx);
        var sg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        sg.addColorStop(0, rgba(INK, 0.09 * k * a)); sg.addColorStop(1, rgba(INK, 0));
        g.fillStyle = sg; g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore();
      }
    }
    // tied to a project: a tether to its body on the ring
    if (n.att && byId['p:' + n.att]) {
      var b = byId['p:' + n.att], q = pw.apply(null, local(b.mid * DEG, RING.r, 0));
      if (q.v) { g.strokeStyle = rgba(INK, 0.22 * a); g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
    }
    // the cell: a lit body with its highlight up and to the left, like everything in Hyle
    var cg = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
    cg.addColorStop(0, rgba(n.pin ? VIOH : INK, a)); cg.addColorStop(1, rgba(n.pin ? VIO : INK, a * 0.35));
    g.fillStyle = cg; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill();
    if (it.hot) { g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, r + 3, 0, 6.283); g.stroke(); }
    // a note just placed sends out one ring, so you can see where it landed
    if (n.fresh) {
      var age = (Date.now() - n.fresh) / 1600;
      if (age < 1) { g.strokeStyle = rgba(INK, 0.7 * (1 - age)); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, r + 4 + age * size * 2.2, 0, 6.283); g.stroke(); C.dirty = true; }
      else delete n.fresh;
    }
    if (it.quiet) {
      noteRects.push({ n: n, x0: p.x - r - 9, y0: p.y - r - 9, x1: p.x + r + 9, y1: p.y + r + 9, quiet: true });
      return;
    }
    // a dark halo keeps a note legible wherever it floats
    g.shadowColor = FA(0.92); g.shadowBlur = Math.max(5, size * 0.55);
    g.font = '400 ' + size.toFixed(1) + 'px ' + T.SANS;
    g.fillStyle = rgba(INK, 0.94 * a); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    it.lines.forEach(function (l, i) { g.fillText(l, it.tx, it.ty + i * it.lh); });
    if (it.meta) {
      g.font = '400 ' + Math.round(size * 0.62) + 'px ' + T.MONO; g.fillStyle = rgba(INK, 0.52 * a);
      var meta = (n.tag || 'idea') + (n.att ? ', on ' + T.projectName(n.att) : '') + (n.at ? ', ' + T.dm(n.at) : '');
      g.fillText(meta, it.tx, it.ty + it.lines.length * it.lh + size * 0.1);
    }
    g.shadowBlur = 0; g.shadowColor = 'transparent';
    noteRects.push({ n: n, x0: it.box[0], y0: it.box[1], x1: it.box[2], y1: it.box[3] });
  }

  // ---------------------------------------------------------------- notes, flat: on the glass, each on one of three shelves
  // Near notes are larger and brighter; far ones recede. A note you have placed keeps its place; the rest line up
  // beside the chord (or in a tray under it), pinned first. A note tied to a project hangs just past its label.
  var SHELF = [1, 0.84, 0.7], SHELF_A = [1, 0.82, 0.62], SHELF_N = ['near', 'middle', 'far'];
  function shelfOf(n) { return n.shelf != null ? n.shelf : n.z == null ? 0 : n.z < 9 ? 0 : n.z < 12.5 ? 1 : 2; }
  function fieldXY(fx, fy) { var f = F2.field; return [f.x0 + fx * (f.x1 - f.x0), f.y0 + fy * (f.y1 - f.y0)]; }
  function fieldOf(x, y) { var f = F2.field; return [clamp((x - f.x0) / Math.max(1, f.x1 - f.x0), 0, 1), clamp((y - f.y0) / Math.max(1, f.y1 - f.y0), 0, 1)]; }
  function notesCompact() { return C.W < 700 || (C.flat && !F2.side); }
  function setFlat(n, x, y) { var q = fieldOf(x, y); n.att = null; n.ox = 0; n.oy = 0; n.fx = +q[0].toFixed(4); n.fy = +q[1].toFixed(4); }
  function shelfStep(n, d) {
    var s0 = shelfOf(n), s1 = clamp(s0 + d, 0, 2);
    if (s1 === s0) return false;
    n.shelf = s1; C.focusT = 1; C.lookAway = performance.now(); C.dirty = true;
    return true;
  }
  function drawNearFlat(g) {
    var compact = notesCompact(), set = T.lensProjects(), f = F2.field, rem = C.rem, list = [], auto = [], tied = {};
    var colW = compact ? (f.x1 - f.x0) / F2.cols - rem * 1.2 : 0;
    var sideX = Math.min(F2.cx + F2.out + rem * 1.4, f.x1 - rem * 8), sideW = f.x1 - sideX - rem;
    var tieX = Math.max(f.x0 + rem * 8, F2.cx - F2.out - rem * 1.4), tieW = tieX - f.x0 - rem * 0.6;
    T.notes.forEach(function (n) {
      var sh = shelfOf(n), it = { n: n, sh: sh, size: rem * SHELF[sh] * (compact ? 0.92 : 1) };
      it.hot = !!((C.hover && C.hover.kind === 'note' && C.hover.id === n.id) || (C.drag && C.drag.note === n) || C.toolsFor === n);
      g.font = '400 ' + it.size.toFixed(1) + 'px ' + T.SANS;
      it.r = Math.max(2.2, it.size * 0.24); it.lh = it.size * 1.28;
      var isTied = F2.side && n.att && byId['p:' + n.att], lined = F2.side && n.fx == null && !isTied;
      var room = isTied ? tieW : lined ? sideW : 1e9;
      it.lines = compact && !it.hot ? [clip(g, n.text, Math.max(60, colW - it.r * 3))] : wrap(g, n.text, Math.max(it.size * 7, Math.min(it.size * 13, room - it.r * 3)));
      it.w = 0; it.lines.forEach(function (l) { it.w = Math.max(it.w, g.measureText(l).width); });
      it.meta = !compact || it.hot;
      it.h = it.size * 0.9 + (it.lines.length - 1) * it.lh + (it.meta ? it.size * 1.05 : 0) + it.size * (compact ? 0.75 : 1.1);
      list.push(it);
      if (n.att && byId['p:' + n.att] && F2.side) (tied[n.att] = tied[n.att] || []).push(it);
      else if (n.fx != null) { var q = fieldXY(n.fx, n.fy); it.x = q[0]; it.y = q[1]; }
      else auto.push(it);
    });
    // tied: in a column on the left of the chord, each at its project's height, with a leader to the end of its label
    var tl = [];
    Object.keys(tied).forEach(function (pid) {
      var b = byId['p:' + pid], a = ang2(b.mid);
      var rho = F2.lr + Math.min(F2.label, textW('400 ' + Math.round(F2.fs) + 'px ' + T.SANS, b.e.name)) + rem * 0.4;
      tied[pid].sort(function (p, q) { return (p.n.lift || 0) - (q.n.lift || 0); }).forEach(function (it) {
        it.lead = [F2.cx + rho * Math.sin(a), F2.cy - rho * Math.cos(a)]; tl.push(it);
      });
    });
    tl.sort(function (p, q) { return p.lead[1] - q.lead[1]; });
    var yNext = f.y0 + rem * 0.8;
    tl.forEach(function (it) {
      it.x = tieX - it.r; it.y = Math.max(it.lead[1], yNext); it.left = true;
      yNext = it.y + it.h;
    });
    // the rest in order: pinned first, then nearer shelves, then newest
    auto.sort(function (p, q) { return (q.n.pin ? 1 : 0) - (p.n.pin ? 1 : 0) || p.sh - q.sh || String(q.n.at || '').localeCompare(String(p.n.at || '')); });
    if (F2.side) {
      var cols = [{ x: sideX, y: f.y0 + rem * 0.8 }, { x: f.x0, y: f.y0 + rem * 0.8 }], ci = 0;
      auto.forEach(function (it) {
        if (cols[ci].y + it.h > f.y1 && ci < cols.length - 1) ci++;
        it.x = cols[ci].x + it.r; it.y = cols[ci].y + it.size * 0.4; cols[ci].y += it.h;
      });
    } else {
      var cw = (f.x1 - f.x0) / F2.cols, rowH = rem * 1.9;
      var per = Math.max(1, Math.min(Math.floor((f.y1 - f.y0) / rowH), Math.ceil(auto.length / F2.cols)));
      auto.forEach(function (it, i) {
        var c = Math.floor(i / per) % F2.cols, r = i % per + Math.floor(i / (per * F2.cols)) * 0.5;
        it.x = f.x0 + c * cw + it.r; it.y = f.y0 + rem * 0.5 + r * rowH;
      });
    }
    // text beside the dot, flipped to the left where it would run off the glass
    list.forEach(function (it) {
      if (it.x == null) return;
      var off = it.r * 2.4;
      if (!it.left && it.x + off + it.w > C.x1 - 6 && it.x - off - it.w > C.x0 + 6) it.left = true;
      if (it.left && it.x - off - it.w < C.x0 + 6) it.left = false;
      it.tx = it.left ? it.x - off - it.w : it.x + off;
      it.ty = it.y + it.size * 0.36;
      var bottom = it.ty + (it.lines.length - 1) * it.lh + (it.meta ? it.size * 1.05 : it.size * 0.3);
      it.box = it.left ? [it.tx - 6, it.y - it.size, it.x + it.r + 6, bottom + 4] : [it.x - it.r - 6, it.y - it.size, it.tx + it.w + 6, bottom + 4];
    });
    list = list.filter(function (it) { return it.x != null; });
    // nearest shelf first: a note whose words would cover a nearer note's words shows only its dot until you look at it
    list.sort(function (a, b) { return a.sh - b.sh || (b.n.pin ? 1 : 0) - (a.n.pin ? 1 : 0); });
    var taken = [];
    list.forEach(function (it) {
      var b = it.box;
      it.quiet = !it.hot && taken.some(function (t) { return b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]; });
      if (!it.quiet) taken.push(b);
    });
    list.sort(function (a, b) { return (a.hot ? 1 : 0) - (b.hot ? 1 : 0) || b.sh - a.sh; });
    list.forEach(function (it) {
      var n = it.n, size = it.size, r = it.r, p = { x: it.x, y: it.y };
      var off = set && !(set.has(n.att) || set.has(n.tag));
      var a = (off ? 0.3 : 1) * (it.hot ? 1 : SHELF_A[it.sh]) * (it.quiet ? 0.75 : 1);
      if (it.lead) {
        g.strokeStyle = rgba(INK, (it.hot ? 0.5 : 0.14) * a); g.lineWidth = 1; g.setLineDash(it.hot ? [] : [2, 3]);
        g.beginPath(); g.moveTo(p.x + r + 3, p.y); g.lineTo(it.lead[0], it.lead[1]); g.stroke(); g.setLineDash([]);
      }
      var cg = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      cg.addColorStop(0, rgba(n.pin ? VIOH : INK, a)); cg.addColorStop(1, rgba(n.pin ? VIO : INK, a * 0.35));
      g.fillStyle = cg; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.283); g.fill();
      if (it.hot) { g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, r + 3, 0, 6.283); g.stroke(); }
      if (n.fresh) {
        var age = (Date.now() - n.fresh) / 1600;
        if (age < 1) { g.strokeStyle = rgba(INK, 0.7 * (1 - age)); g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, r + 4 + age * size * 2.2, 0, 6.283); g.stroke(); C.dirty = true; }
        else delete n.fresh;
      }
      if (it.quiet) { noteRects.push({ n: n, px: p.x, py: p.y, x0: p.x - r - 9, y0: p.y - r - 9, x1: p.x + r + 9, y1: p.y + r + 9, quiet: true }); return; }
      g.shadowColor = FA(0.92); g.shadowBlur = Math.max(5, size * 0.55);
      g.font = '400 ' + size.toFixed(1) + 'px ' + T.SANS;
      g.fillStyle = rgba(INK, 0.94 * a); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      it.lines.forEach(function (l, i) { g.fillText(l, it.tx, it.ty + i * it.lh); });
      if (it.meta) {
        g.font = '400 ' + Math.round(size * 0.62) + 'px ' + T.MONO; g.fillStyle = rgba(INK, 0.52 * a);
        var meta = (n.tag || 'idea') + (n.att ? ', on ' + T.projectName(n.att) : '') + (n.at ? ', ' + T.dm(n.at) : '') + (it.hot ? ', ' + SHELF_N[it.sh] : '');
        g.fillText(meta, it.tx, it.ty + it.lines.length * it.lh + size * 0.1);
      }
      g.shadowBlur = 0; g.shadowColor = 'transparent';
      noteRects.push({ n: n, px: p.x, py: p.y, x0: it.box[0], y0: it.box[1], x1: it.box[2], y1: it.box[3] });
    });
  }

  // ---------------------------------------------------------------- frame loop
  function ease() {
    var k = reduce ? 1 : 0.16, m = false;
    function to(a, b) { var v = C[a] + (C[b] - C[a]) * k; if (Math.abs(C[b] - v) < 1e-4) v = C[b]; else m = true; C[a] = v; }
    to('yaw', 'yawT'); to('tilt', 'tiltT'); to('zoom', 'zoomT'); to('px', 'pxT'); to('py', 'pyT');
    var f = C.focus + (C.focusT - C.focus) * (reduce ? 1 : 0.22);
    if (Math.abs(C.focusT - f) < 0.01) f = C.focusT; else m = true;
    if (f !== C.focus) { C.focus = f; C.host.style.setProperty('--near', f.toFixed(3)); }
    return m;
  }
  var driftPhase = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!C.host || document.hidden || !C.on || S.lean === 'back') return;
    var moving = ease();
    // the eye returns to the far scene a moment after it leaves the notes
    if (C.focusT > 0 && !C.drag && C.lookAway && now - C.lookAway > 1400) { C.focusT = 0; C.lookAway = 0; }
    // a slow sway: parallax that keeps the depth alive, and pixels that never sit still on an OLED panel
    // it steps only when the ring's edge would move about half a pixel, so an idle screen redraws a few times a second at most
    if (C.drift && !C.drag && now - C.last > 250) {
      var t = now / 1000;
      var sway = 0.03 * Math.sin(t * 2 * Math.PI / 240), step = 0.5 / Math.max(200, C.flat ? F2.out : RING.r * C.k / RING.zc);
      if (Math.abs(sway - driftPhase) > step) { C.yaw += sway - driftPhase; C.yawT += sway - driftPhase; driftPhase = sway; C.dirty = true; }
    }
    if (C.starsDirty) { drawStars(); C.starsDirty = false; }
    if (!C.dirty && !moving) return;
    C.last = now; C.dirty = false;
    drawFar(); drawNear();
  }

  // ---------------------------------------------------------------- sizing and projection choice
  function size() {
    var r = C.host.getBoundingClientRect();
    C.hostRect = { left: r.left, top: r.top };
    var W = Math.max(1, Math.round(r.width)), H = Math.max(1, Math.round(r.height));
    var dpr = T.pxr();
    if (W * H * dpr * dpr > 9e6) dpr = Math.max(1, Math.sqrt(9e6 / (W * H)));
    C.W = W; C.H = H; C.dpr = dpr;
    [C.stars, C.far, C.near].forEach(function (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); });
    C.on = r.width > 2 && r.height > 2;
    C.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var wide = W / H >= 2.5 && S.mode === 'pano', portrait = H > W * 1.1;
    var curve = C.curve === 'auto' ? (wide ? '1800' : 'flat') : C.curve;
    C.cx = W / 2;
    // the canopy proper: between the wings on the ultrawide, the whole width elsewhere
    var wl = T.$('#wingL'), wr = T.$('#wingR');
    C.x0 = S.mode === 'pano' && wl ? wl.getBoundingClientRect().right : 0;
    C.x1 = S.mode === 'pano' && wr ? wr.getBoundingClientRect().left : W;
    var label = C.rem * (portrait ? 5.2 : 9);                       // room kept outside the ring for its labels
    // the near edge of the flight path sits just above the readouts on the glass
    var reserve = S.mode === 'pano' ? C.rem * 6.6 : S.mode === 'split' ? C.rem * 6 : C.rem * 1.4;
    C.fc = null;
    if (curve !== 'flat') {
      C.proj = 'cyl';
      C.R = curve === '1000' ? 1.0 : 1.8;
      C.ppm = W / (wide ? G9_WIDTH_M : W / 3800);
      C.D = C.eye || EYE_M; C.off = Math.abs(C.R - C.D) < 0.005 ? 0 : C.R - C.D;
      C.cy = H * 0.58;
      C.tilt0 = 0.26;
      C.k = C.D * C.ppm;
      C.half = Math.tan(Math.min(1.2, rayAngle(((C.x1 - C.x0) / 2) / (C.R * C.ppm))));
      // the ring fills about three quarters of the canopy, however near you sit
      C.zoom0 = RING.zc * Math.tan(0.775 * Math.atan(C.half)) / RING.r;
    } else {
      C.proj = 'flat';
      var half = (C.x1 - C.x0) / 2;
      C.F = Math.min((half - label) * RING.zc / RING.r, portrait ? 1e9 : H * 3.1);
      C.k = C.F;
      C.half = half / C.F;
      C.zoom0 = 1;
      if (portrait) {
        // the ring in the upper half, the flight path below it under its own horizon
        var hz = H * 0.58, nearPx = Math.max(60, H - reserve - hz);
        C.fc = { cx: W / 2, cy: hz, F: nearPx * 4.5, xs: (W * 0.36) / (1.9 * nearPx) };
        C.cy = hz * 0.5 + RING.yc * C.F / RING.zc;
        C.tilt0 = 0.62;
      } else {
        C.cy = H * 0.5;
        C.tilt0 = 0.3;
      }
    }
    // free notes keep their place within the canopy's frame, however wide its angle
    C.nk = clamp(C.half / Math.tan(REF_HALF), 0.35, 1.35);
    C.labelMax = clamp(C.proj === 'flat' ? label : (C.x1 - C.x0) / 2 * 0.225 - C.rem, C.rem * 4.5, C.rem * 9.5);
    flatGeom(W, H, reserve);
    if (C.flat) C.labelMax = F2.label;
    C.host.setAttribute('data-flat', C.flat ? '1' : '0');
    C.far.setAttribute('aria-label', C.flat
      ? 'The chord: every project on the left of a circle, linked by ribbons to its kinds of work, agents, languages, libraries and shared modules on the right. Bars outside each project are its commits in the last four weeks.' + (F2.strip ? ' Under it, the time strip: everything dated over the next four months.' : '')
      : 'The orrery: every project on a ring, linked by arches to its languages, libraries, shared modules, agents and kinds of work. Below it the flight path: everything dated, coming toward you.');
    var key = C.proj + (portrait ? 'p' : 'l');
    if (C.poseKey !== key) { C.posed = false; C.poseKey = key; }
    FLOOR.z0 = C.fc ? 4.5 : clamp(C.k * -FLOOR.y / Math.max(40, H - reserve - C.cy), 4.5, 14);
    // the outer lanes sit about a third of the canopy out from the middle at your feet, on any screen
    C.fxs = C.fc || C.proj === 'cyl' ? 1 : Math.min(1, 0.36 * (C.x1 - C.x0) / (1.9 * C.k / FLOOR.z0));
    if (!C.posed) { C.tilt = C.tiltT = C.tilt0; C.zoom = C.zoomT = C.zoom0; C.posed = true; }
    C.dirty = true; C.starsDirty = true;
  }
  C.fxs = 1;
  T.canopySize = function () { if (C.host) { size(); } };

  // ---------------------------------------------------------------- pointer: look, turn, place
  function local2(ev) { var r = C.host.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
    var x = ax + t * dx - px, y = ay + t * dy - py; return Math.sqrt(x * x + y * y);
  }
  function hitAt(x, y, past) {
    // past: the note in your hand, which is always under the pointer and never its own target
    if (!past) for (var i = noteRects.length - 1; i >= 0; i--) { var r = noteRects[i]; if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return { kind: 'note', id: r.n.id, n: r.n, r: r }; }
    var ch = C.flat && T.clockHit ? T.clockHit(C.fx, x, y) : null;
    if (ch) return { kind: 'node', id: ch.seg.id, hour: ch.hour, seg: ch.seg, pri: 5 };
    var best = null, bd = 1e9;
    hits.forEach(function (h) {
      if (h.poly) {
        for (var k = 0; k + 3 < h.poly.length; k += 2) {
          var d = segDist(x, y, h.poly[k], h.poly[k + 1], h.poly[k + 2], h.poly[k + 3]);
          if (d < 9 && d < bd) { bd = d; best = h; }
        }
      } else if (x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1) {
        var d2 = 4 - (h.pri || 0) * 0.5;
        if (d2 < bd) { bd = d2; best = h; }
      }
    });
    if (!best && C.flat) best = hitFlatNode(x, y);
    return best;
  }
  function setHover(h) {
    var key = h ? h.kind + ':' + (h.id || '') + ':' + (h.hour == null ? '' : h.hour) : '';
    if (key === (C.hover ? C.hover.kind + ':' + (C.hover.id || '') + ':' + (C.hover.hour == null ? '' : C.hover.hour) : '')) return;
    C.hover = h;
    if (h && T.sfx) T.sfx('hover');
    C.hourHover = h && h.hour != null ? h.hour : null;
    C.host.style.cursor = h ? (h.kind === 'note' ? 'grab' : 'pointer') : 'default';
    if (h && h.kind === 'node') T.setHover(h.id);
    else if (h && h.kind === 'note' && h.n.att && E.get('p:' + h.n.att)) T.setHover('p:' + h.n.att);
    else T.setHover(null);
    C.dirty = true;
  }
  function screenToWorldAtDepth(x, y, z) {
    // invert the projection for a point at depth z (camera space), near the centre where cylinder and plane agree closely
    if (C.proj === 'cyl') {
      var a = rayAngle((x - C.cx) / (C.R * C.ppm));
      var X = Math.tan(a) * z, dh = Math.sqrt(X * X + z * z);
      var ca2 = Math.cos(a), t2 = C.off ? -C.off * ca2 + Math.sqrt(Math.max(0, C.off * C.off * ca2 * ca2 - C.off * C.off + C.R * C.R)) : C.R;
      var s = t2 * C.ppm / dh;
      return [X + C.px, (C.cy - y) / s + C.py, z];
    }
    var s2 = C.F / z;
    return [(x - C.cx) / s2 + C.px, (C.cy - y) / s2 + C.py, z];
  }
  function onMove(ev) {
    var q = local2(ev), x = q[0], y = q[1];
    if (ev.pointerType === 'mouse' && S.mode === 'pano' && !C.flat) {
      // the eye follows the pointer a few centimetres: near things move against far ones
      C.pxT = (x - C.cx) / C.W * 0.16; C.pyT = -(y - C.cy) / C.H * 0.07; C.dirty = true;
    }
    if (C.drag) {
      var d = C.drag, dx = x - d.x, dy = y - d.y;
      if (!d.on && Math.abs(dx) + Math.abs(dy) > (ev.pointerType === 'mouse' ? 4 : 9)) { d.on = true; clearTimeout(C.press); if (d.note) { C.focusT = 1; C.lookAway = 0; } T.tip.hide(); }
      if (!d.on) return;
      if (d.note) {
        var n = d.note;
        if (C.flat) setFlat(n, clamp(x - d.gx, C.x0 + 10, C.x1 - C.rem * 4), y - d.gy);
        else {
          var w = screenToWorldAtDepth(clamp(x - d.gx, C.x0 + 14, C.x1 - C.rem * 6), clamp(y - d.gy, C.rem * 4, C.H - C.rem * 2), d.z);
          w[1] = clamp(w[1], FLOOR.y + 0.15, 4.5); w[2] = d.z;
          setFree(n, w);
        }
        // over a project body? show where it would tie on
        var h = hitAt(x, y, true);
        d.target = h && h.kind === 'node' && h.id.indexOf('p:') === 0 ? h.id.slice(2) : null;
        setHover(d.target ? { kind: 'node', id: 'p:' + d.target } : null);
        C.dirty = true;
      } else if (!C.flat) {
        C.yawT = d.yaw - dx * 0.0042;
        C.tiltT = clamp(d.tilt + dy * 0.003, 0.06, 1.3);
        C.dirty = true;
      }
      return;
    }
    var h = hitAt(x, y);
    setHover(h);
    if (h && h.kind === 'note') { C.focusT = 1; C.lookAway = 0; }
    else if (h) { C.focusT = 0; C.lookAway = 0; }
    else if (C.focusT > 0 && !C.lookAway) C.lookAway = performance.now();
    if (h && ev.pointerType === 'mouse') {
      if (h.kind === 'node') T.tip.show(h.hour != null ? T.clockTip(h) : T.describeNode(h.id), ev.clientX, ev.clientY);
      else if (h.kind === 'way' && T.itemTip) T.tip.show(T.itemTip(T.node(h.id)), ev.clientX, ev.clientY);
      else T.tip.hide();
    } else T.tip.hide();
  }
  function onDown(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    var q = local2(ev), x = q[0], y = q[1];
    var h = hitAt(x, y);
    try { C.near.setPointerCapture(ev.pointerId); } catch (e) { /* not supported */ }
    clearTimeout(C.press);
    if (h && h.kind === 'note' && C.flat) {
      C.drag = { note: h.n, x: x, y: y, gx: x - h.r.px, gy: y - h.r.py, on: false, hit: h };
      C.host.style.cursor = 'grabbing';
    } else if (h && h.kind === 'note') {
      var p = notePos(h.n), pr = project(p[0], p[1], p[2]);
      C.drag = { note: h.n, x: x, y: y, gx: x - pr.x, gy: y - pr.y, z: p[2], on: false, hit: h };
      C.host.style.cursor = 'grabbing';
    } else {
      C.drag = { x: x, y: y, yaw: C.yawT, tilt: C.tiltT, on: false, hit: h };
      // on glass without a mouse, press and hold on empty space for a new note
      if (!h && ev.pointerType !== 'mouse') {
        C.press = setTimeout(function () {
          if (C.drag && !C.drag.on && !C.drag.hit) { C.drag = null; newNoteAtScreen(x, y); }
        }, 620);
      }
    }
  }
  function onUp(ev) {
    clearTimeout(C.press);
    var d = C.drag; C.drag = null;
    if (!d) return;
    C.host.style.cursor = C.hover ? (C.hover.kind === 'note' ? 'grab' : 'pointer') : 'default';
    if (d.on) {
      if (d.note) {
        if (d.target) {
          d.note.att = d.target; d.note.ox = 0; d.note.oy = 0; delete d.note.fx; delete d.note.fy;
          d.note.lift = (T.notes.filter(function (o) { return o.att === d.target && o !== d.note; }).length) * 0.4;
          T.toast('Tied to ' + T.projectName(d.target) + '. It moves with it now.');
        }
        T.saveNotes(); setHover(null); C.dirty = true;
      }
      return;
    }
    // a click
    var h = d.hit;
    if (!h) return;
    if (h.kind === 'node') {
      T.tip.hide();
      T.setLens(h.id);
      var n = byId[h.id];
      if (n && S.lens === h.id && !C.flat) {
        var eff = ((n.mid * DEG - C.yawT) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
        if (Math.abs(eff) > 1.0) C.yawT += eff;
      }
    } else if (h.kind === 'way') {
      T.tip.hide();
      T.openTaskAt(h.id, ev.clientX, ev.clientY);
    } else if (h.kind === 'nucleus') {
      if (S.lens) T.setLens(null); else T.openLensPicker();
    } else if (h.kind === 'note') {
      T.tip.hide();
      T.noteTools(h.n, h.r);
    }
  }
  // push a note away from you or pull it close, keeping it under the same point on the glass
  function noteDepth(n, factor) {
    var p = notePos(n), pr = cp(project(p[0], p[1], p[2]));
    if (!pr.v) return;
    var z = clamp(p[2] * factor, 3.5, 26), w = screenToWorldAtDepth(pr.x, pr.y, z);
    w[1] = clamp(w[1], FLOOR.y + 0.15, 6);
    setFree(n, w);
    if (C.drag && C.drag.note === n) C.drag.z = z;
    C.focusT = 1; C.lookAway = performance.now(); C.dirty = true;
  }
  function onWheel(ev) {
    var q = local2(ev), h = C.drag && C.drag.note ? { kind: 'note', n: C.drag.note } : hitAt(q[0], q[1]);
    if (C.flat) {
      if (!h || h.kind !== 'note') return;
      ev.preventDefault();
      var now = performance.now(), dy = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY;
      if (now - (C.wheelAt || 0) > 500) C.wheelAcc = 0;
      C.wheelAt = now; C.wheelAcc += dy;
      if (Math.abs(C.wheelAcc) >= 80) {
        if (shelfStep(h.n, C.wheelAcc > 0 ? 1 : -1)) { clearTimeout(onWheel.t); onWheel.t = setTimeout(T.saveNotes, 400); }
        C.wheelAcc = 0;
      }
      return;
    }
    ev.preventDefault();
    if (h && h.kind === 'note') {
      noteDepth(h.n, Math.exp(ev.deltaY * 0.0016));
      clearTimeout(onWheel.t); onWheel.t = setTimeout(T.saveNotes, 400);
      return;
    }
    C.zoomT = clamp(C.zoomT * Math.exp(-ev.deltaY * 0.0011), 0.72, 2.3);
    C.dirty = true;
  }
  function newNoteAtScreen(x, y, lineUp) {
    // a new note, exactly where you asked for it: on the glass face on, at arm's length in depth
    var w = screenToWorldAtDepth(x, y, 8);
    w[1] = clamp(w[1], FLOOR.y + 0.15, 4.5);
    var pos = { x: w[0] / C.nk, y: w[1] / C.nk, z: 8 };
    if (C.flat) {
      pos.shelf = 0;
      if (lineUp) {
        // from a key or a button: it joins the others in order, and the form opens where it will land
        var f = F2.field;
        x = F2.side ? Math.min(F2.cx + F2.out + C.rem * 1.4, f.x1 - C.rem * 8) : f.x0;
        y = f.y0 + C.rem * 1.2;
      } else { var q = fieldOf(x, y); pos.fx = +q[0].toFixed(4); pos.fy = +q[1].toFixed(4); }
    }
    T.newNoteAt(pos, x, y);
  }
  function onDbl(ev) {
    var q = local2(ev), h = hitAt(q[0], q[1]);
    if (h) return;
    newNoteAtScreen(q[0], q[1]);
  }
  // touch: two fingers pinch to fly closer
  var pts = {};
  function onTouchStart(ev) { if (ev.touches.length === 2 && !C.flat) { pts.d = dist2(ev); pts.z = C.zoomT; clearTimeout(C.press); } }
  function onTouchMove(ev) {
    if (ev.touches.length === 2 && pts.d && !C.flat) { ev.preventDefault(); C.zoomT = clamp(pts.z * dist2(ev) / pts.d, 0.72, 2.3); C.drag = null; C.dirty = true; }
  }
  function dist2(ev) { var a = ev.touches[0], b = ev.touches[1]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }

  // ---------------------------------------------------------------- public
  T.canopyHome = function () { C.yawT = 0; C.tiltT = C.tilt0; C.zoomT = C.zoom0 || 1; C.dirty = true; };
  T.canopyRedraw = function () { C.dirty = true; };
  T.canopyStars = function () { C.starsDirty = true; };
  T.canopyStarsAlpha = function (a) { if (C.stars) C.stars.style.opacity = a >= 1 ? '' : String(0.75 + 0.25 * a); };
  T.canopyFocus = function (v) { C.focusT = v; C.dirty = true; };
  T.canopySet = function (k, v) {
    if (k === 'depth') { C.flat = !v; C.pxT = C.pyT = 0; C.hover = null; }
    else C[k] = v;
    saved[k] = v; T.store.set('canopy', saved); size();
    if (k === 'depth') T.emit('depth', !!v);
  };
  T.canopyDepth = function () { return !C.flat; };
  T.notePosition = notePos;
  T.canopyNoteActive = function (n) { C.toolsFor = n || null; C.focusT = n ? 1 : 0; C.lookAway = 0; C.dirty = true; };
  T.canopyCompact = notesCompact;
  T.newNoteAtScreen = newNoteAtScreen;
  T.noteDepth = function (n, f) {
    if (C.flat) { if (!shelfStep(n, f > 1 ? 1 : -1)) T.toast(f > 1 ? 'Already on the far shelf.' : 'Already on the near shelf.'); }
    else noteDepth(n, f);
    T.saveNotes();
  };
  T.noteFree = function (n) {
    if (C.flat) { var r = T.noteScreen(n); if (r) setFlat(n, r.px, r.py); else n.att = null; return; }
    var p = notePos(n); setFree(n, [p[0], p[1], p[2]]);
  };
  T.noteScreen = function (n) {
    for (var i = 0; i < noteRects.length; i++) if (noteRects[i].n === n) return noteRects[i];
    return null;
  };
  T.renderChord = function () { C.dirty = true; };
  T.paintChord = function () { C.dirty = true; };
  T.renderInspector = function () { /* the nucleus is the inspector */ };
  T.nucleusRing = function () { /* the focus session shows on the dial */ };

  T.initCanopy = function () {
    C.host = T.$('#canopy');
    C.stars = T.$('#cvStars'); C.far = T.$('#cvFar'); C.near = T.$('#cvNear');
    C.sx = C.stars.getContext('2d'); C.fx = C.far.getContext('2d'); C.nx = C.near.getContext('2d');
    T.SANS = '"Archivo", ui-sans-serif, system-ui, sans-serif';
    T.MONO = '"JetBrains Mono", ui-monospace, monospace';
    layout(); size();
    var top = C.near;
    top.addEventListener('pointermove', onMove);
    top.addEventListener('pointerdown', onDown);
    top.addEventListener('pointerup', onUp);
    top.addEventListener('pointercancel', function () { C.drag = null; clearTimeout(C.press); });
    top.addEventListener('pointerleave', function () { if (!C.drag) { setHover(null); T.tip.hide(); C.pxT = 0; C.pyT = 0; } });
    top.addEventListener('wheel', onWheel, { passive: false });
    top.addEventListener('dblclick', onDbl);
    top.addEventListener('touchstart', onTouchStart, { passive: true });
    top.addEventListener('touchmove', onTouchMove, { passive: false });
    T.on('lens', function () { C.dirty = true; C.starsDirty = true; });
    T.on('hover', function () { C.dirty = true; });
    T.on('tasks', function () { C.dirty = true; });
    T.on('notes', function () { C.dirty = true; });
    requestAnimationFrame(frame);
  };
})();

/* Ask Orrery: one input for anything, from anywhere. Find any project, group, library, agent, task, date or note;
   note a thought or add a task; move a card; switch views; or ask a question and get an answer from your own data.
   Speak to it where the browser allows a microphone. Nothing leaves the device: what it cannot answer from the data
   can go to an on-device model when one is present (the browser's built-in model here; ASOM in the build). */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, E = T.E, el = T.el;
  var DAY = 864e5;
  var A = { open: false, rows: [], sel: 0, model: 'unknown', session: null, rec: null, listening: false, asked: 0 };
  var box, input, list, ans, foot, mic;

  // ---------------------------------------------------------------- matching
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[‘’']/g, '').replace(/[^a-z0-9#+@.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function score(q, text) {
    var t = norm(text);
    if (!q || !t) return 0;
    if (t === q) return 120;
    if (t.indexOf(q) === 0) return 100 - Math.min(30, t.length - q.length) * 0.4;
    var i = t.indexOf(' ' + q);
    if (i >= 0) return 84 - Math.min(20, i * 0.1);
    i = t.indexOf(q);
    if (i >= 0 && q.length >= 3) return 60 - Math.min(20, i * 0.1);
    var qw = q.split(' '), tw = t.split(' ');
    if (qw.length > 1 && qw.every(function (w) { return tw.some(function (x) { return x.indexOf(w) === 0; }); })) return 72;
    if (q.length < 3) return 0;
    // the letters in order, with few gaps: "fbstudio" finds Fonebrew Studio
    var j = 0, gaps = 0, last = -1;
    for (var k = 0; k < t.length && j < q.length; k++) {
      if (t[k] === q[j]) { if (last >= 0 && k - last > 1) gaps++; last = k; j++; }
    }
    return j === q.length ? Math.max(4, 34 - gaps * 5) : 0;
  }
  function best(q, pool, key) {
    var b = null, bs = 0;
    pool.forEach(function (x) { var s = score(norm(q), key(x)); if (s > bs) { bs = s; b = x; } });
    return bs >= 30 ? b : null;
  }
  function entities() { var a = []; E.forEach(function (e) { a.push(e); }); return a; }
  function bestEntity(q) { return best(q.replace(/^(the|my)\s+/i, ''), entities(), function (e) { return e.name; }); }
  function bestDated(q) { return best(q.replace(/^(the|my)\s+/i, '').replace(/\s+(deadline|date|due)$/i, ''), SEED.schedule, function (s) { return s.title; }); }
  function bestTask(q) { return best(q, T.tasks, function (t) { return t.title; }); }

  // ---------------------------------------------------------------- what Ask can do
  var BANDN = { p: 'Project', c: 'Group', a: 'Agent', f: 'Platform', n: 'Kind of work', l: 'Language', t: 'Library', s: 'Shared' };
  var STATUS = { backlog: 'backlog', ready: 'ready', doing: 'doing', 'in progress': 'doing', progress: 'doing', started: 'doing',
    review: 'review', 'in review': 'review', done: 'done', finished: 'done', complete: 'done', completed: 'done' };
  function statusName(s) { var x = (T.STATUS || []).filter(function (r) { return r[0] === s; })[0]; return x ? x[1] : s; }
  function byAt(a, b) { return new Date(a.at) - new Date(b.at); }

  function leanIn() { if (T.isLeanBack && T.isLeanBack()) T.leanIn(); }
  function centre() { return [window.innerWidth / 2, window.innerHeight * 0.3]; }
  function openItem(id) {
    leanIn();
    setTimeout(function () { var c = centre(); T.openTaskAt(id, c[0], c[1]); }, 60);
  }
  function showNote(n) {
    leanIn();
    if (S.mode !== 'pano' && S.view !== 'canopy') T.setView('canopy');
    setTimeout(function () { T.noteTools(n, T.noteScreen(n)); }, 120);
  }
  function lens(e) {
    leanIn();
    if (S.mode !== 'pano' && S.view !== 'canopy') T.setView('canopy');
    T.setLens(e.id);
  }

  function lensRow(e, why) {
    var d = T.describe(e.id);
    return { k: BANDN[e.band] || 'Lens', title: e.name, sub: why || d.sub || d.kind, run: function () { lens(e); } };
  }
  function noteRow(text, strong) {
    var t = text.trim();
    return { k: 'Note', title: strong ? t : 'Keep as a note', sub: strong ? 'Keep as a note' + tagHint(t) : t, strong: strong,
      run: function () { T.addNote(t, null, true); } };
  }
  function tagHint(t) { var m = t.match(/#([\w-]+)/); return m ? ', tagged ' + m[1].toLowerCase() : ''; }
  function taskRow(text) {
    var t = text.trim(), pid = null, m = t.match(/\s+(?:in|for|on|under)\s+([\w .-]+)$/i), hash = t.match(/#([\w-]+)/);
    if (m) { var e = best(m[1], G.projects.map(function (p) { return E.get('p:' + p.id); }), function (x) { return x.name; }); if (e) { pid = e.p.id; t = t.slice(0, m.index); } }
    if (!pid && hash && T.P.has(hash[1].toLowerCase())) { pid = hash[1].toLowerCase(); }
    t = t.replace(/\s*#[\w-]+/g, '').trim();
    var le = S.lens && E.get(S.lens);
    if (!pid) pid = le && le.band === 'p' ? le.p.id : 'tracker';
    return { k: 'Task', title: t, sub: 'Add to Ready under ' + T.projectName(pid), strong: true, run: function () { T.addTask(t, pid); } };
  }
  function moveRow(what, to) {
    var t = bestTask(what), st = STATUS[to.toLowerCase()];
    if (!t || !st) return null;
    return { k: 'Move', title: t.title, sub: statusName(t.status) + ' to ' + statusName(st), strong: true, run: function () { T.moveTask(t.id, st); } };
  }
  function viewRow(v, name) {
    return { k: 'View', title: name, sub: S.mode === 'pano' && v !== 'chains' ? 'Already on the cockpit' : 'Go to ' + name,
      run: function () { leanIn(); if (v === 'chains') T.openChains(true); else T.setView(v); } };
  }
  function commands() {
    var out = [], back = T.isLeanBack && T.isLeanBack();
    out.push(back ? { k: 'Do', title: 'Lean in', sub: 'Back to the cockpit', run: leanIn }
      : { k: 'Do', title: 'Lean back', sub: 'The sky: your work as constellations, one thing at a time', run: function () { T.leanBack(false); } });
    out.push({ k: 'Do', title: T.canopyDepth() ? 'Flat' : 'Depth', sub: T.canopyDepth() ? 'The chord, face on' : 'The orrery and the flight path in 3D',
      run: function () { leanIn(); T.canopySet('depth', !T.canopyDepth()); } });
    out.push({ k: 'Do', title: T.focusRunning && T.focusRunning() ? 'Stop the focus block' : 'Start a focus block', sub: 'Sound made on this device', run: function () { T.toggleFocus(); } });
    if (S.lens) out.push({ k: 'Do', title: 'Clear the lens', sub: 'Back to all work', run: function () { T.setLens(null); } });
    out.push({ k: 'Do', title: 'Resume', sub: 'Where you were: in flight, dropped, and what to pick up', run: function () { leanIn(); T.openSheet('resume'); } });
    out.push({ k: 'Do', title: 'Releases', sub: 'How finished each thing is, against what it ships to', run: function () { leanIn(); T.openSheet('releases'); } });
    out.push({ k: 'Do', title: 'The year', sub: 'Every day around a circle; the next three days and the runways beside it', run: function () { leanIn(); if (T.openYear) T.openYear(); } });
    out.push({ k: 'Do', title: 'Body', sub: 'Sessions as their segments, sore regions, sitting', run: function () { leanIn(); if (T.openBody) T.openBody(); } });
    out.push({ k: 'Do', title: 'Check in', sub: 'Mood and energy, one tap each; today\u2019s capacity follows', run: function () { leanIn(); if (T.openYear) T.openYear(); } });
    out.push({ k: 'Do', title: 'Settings', sub: 'Background, sunbeam, torch, connectors, your own name and logo', run: function () { leanIn(); if (T.openSettings) T.openSettings(); } });
    out.push({ k: 'Do', title: 'What a visitor sees', sub: 'The free view: your apps as one sky, read-only', run: function () { if (T.visitorView) T.visitorView(true); } });
    out.push({ k: 'Do', title: 'How ' + (T.brandName ? T.brandName() : 'Orrery') + ' is wired', sub: 'Design notes and keys', run: function () { leanIn(); T.$('#blueprint').hidden = false; } });
    return out;
  }

  // ---------------------------------------------------------------- answers, from the data on this page
  function endOfDay(plus) { var d = new Date(); d.setHours(23, 59, 59, 0); return d.getTime() + plus * DAY; }
  function when(at) {
    var d = new Date(at), today = new Date(); today.setHours(0, 0, 0, 0);
    var days = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / DAY);
    var day = days === 0 ? 'today' : days === 1 ? 'tomorrow' : T.DAY[d.getDay()].slice(0, 3) + ' ' + T.dm(d);
    return day + ' at ' + T.hm(d);
  }
  function datedRow(s) {
    var ob = T.openBlockers(s).length;
    return { k: s.hard ? 'Deadline' : s.minor ? 'Send' : 'Date', title: s.title, sub: when(s.at) + ', ' + T.leftShort(s.at) + (ob ? ', ' + T.plural(ob, 'thing') + ' open' : ''),
      run: function () { openItem(s.id); } };
  }
  function dueAnswer(q) {
    var now = Date.now(), lim = /\btoday\b/.test(q) ? endOfDay(0) : /\btomorrow\b/.test(q) ? endOfDay(1) : /\bweek\b/.test(q) ? now + 7 * DAY : /\bmonth\b/.test(q) ? now + 31 * DAY : 0;
    var items = SEED.schedule.filter(function (s) { var t = new Date(s.at).getTime(); return t > now && (!lim || t < lim) && T.inLens(s.p); }).sort(byAt);
    if (/\bdeadlines?\b|\bhard\b/.test(q)) items = items.filter(function (s) { return s.hard; });
    if (/\bsend|post|publish/.test(q)) items = items.filter(function (s) { return s.lane === 'publish'; });
    var span = /\btoday\b/.test(q) ? 'today' : /\btomorrow\b/.test(q) ? 'by the end of tomorrow' : /\bweek\b/.test(q) ? 'in the next seven days' : /\bmonth\b/.test(q) ? 'in the next month' : '';
    if (!items.length) return { text: span ? 'Nothing is due ' + span + (S.lens ? ' in this lens' : '') + '.' : 'Nothing dated is coming up' + (S.lens ? ' in this lens' : '') + '.' };
    var f = items[0], text;
    if (span) text = T.plural(items.length, 'thing') + ' due ' + span + '. First: ' + f.title + ', ' + when(f.at) + '.';
    else {
      text = 'Next: ' + f.title + ', ' + when(f.at) + '.';
      if (items[1]) text += ' Then ' + items[1].title + ', ' + when(items[1].at) + '.';
    }
    return { text: text, rows: items.slice(0, 6).map(datedRow) };
  }
  function whenAnswer(x) {
    var s = bestDated(x);
    if (!s) return null;
    var ready = s.send ? s.send.filter(function (y) { return y[1] && T.isDone(y[1]); }).length : 0, past = new Date(s.at) < new Date();
    var text = s.title + (past ? ' was ' : ' is ') + when(s.at) + (s.where ? ' (' + s.where + ')' : '') + (past ? '.' : ', ' + T.leftShort(s.at) + '.');
    if (s.send && s.send.length && !past) text += ' ' + ready + ' of ' + s.send.length + ' ready.';
    var g = T.openGates(s.id).length;
    if (g && !past) text += ' ' + T.plural(g, 'gate') + ' still open upstream.';
    var nz = T.nudgesFor(s).filter(function (n) { return n.when > new Date(); })[0];
    if (nz) text += ' Next reminder ' + when(nz.when) + '.';
    return { text: text, rows: [datedRow(s)] };
  }
  function nudgeAnswer() {
    var nz = T.upcomingNudges(4, true);
    if (!nz.length) return { text: 'No reminders are waiting.' };
    return { text: 'Next reminder ' + when(nz[0].when) + ': ' + nz[0].item.title + ', ' + nz[0].label + '.',
      rows: nz.map(function (n) { return { k: 'Reminder', title: n.item.title, sub: when(n.when) + ', ' + n.label, run: function () { openItem(n.item.id); } }; }) };
  }
  function gatesOnYou() {
    var gs = T.tasks.filter(function (t) { return t.kind === 'gate' && t.status !== 'done' && t.owner === 'you' && T.taskInLens(t); });
    gs.forEach(function (g) { g._f = T.frees(g.id); });
    gs.sort(function (a, b) { return b._f - a._f; });
    return gs;
  }
  function needsAnswer() {
    var gs = gatesOnYou();
    if (!gs.length) return { text: 'Nothing waits on you' + (S.lens ? ' in this lens' : '') + '.' };
    var f = gs[0];
    return { text: T.plural(gs.length, 'thing') + ' wait on you. Start with ' + f.title + (f._f ? ': it frees ' + f._f + ' downstream.' : '.'),
      rows: gs.slice(0, 6).map(function (g) { return { k: 'Gate', title: g.title, sub: T.projectName(g.p) + (g._f ? ', frees ' + g._f : '') + (g.stalled ? ', waiting ' + g.stalled : ''), run: function () { openItem(g.id); } }; }) };
  }
  function movedAnswer() {
    var since = new Date(G.digest_since), fresh = G.moves.filter(function (m) { return new Date(m.last) >= since; });
    var week = Date.now() - 7 * DAY, merged = G.merged.filter(function (m) { return new Date(m.date).getTime() > week; });
    if (!fresh.length) return { text: 'Nothing moved since yesterday.' + (G.moves[0] ? ' The last was ' + G.moves[0].title + ', ' + T.ago(G.moves[0].last) + '.' : '') };
    var c = 0, rs = {}; fresh.forEach(function (m) { c += m.n; m.ps.forEach(function (p) { rs[p] = 1; }); });
    fresh.sort(function (a, b) { return b.n - a.n; });
    var top = fresh[0], who = top.agents.map(function (a) { var e = E.get('a:' + a); return e ? e.name : a; });
    var text = T.plural(c, 'commit') + ' since yesterday across ' + T.plural(Object.keys(rs).length, 'repo') + '. Most of it: ' + top.title + ', by ' + T.list(who, 3) + '.';
    text += merged.length ? ' ' + T.plural(merged.length, 'merge') + ' this week.' : ' No merges this week.';
    return { text: text, rows: fresh.slice(0, 5).map(function (m) {
      var where = m.ps.length > 1 ? T.plural(m.ps.length, 'repo') : T.projectName(m.ps[0]);
      return { k: 'Moved', title: m.title, sub: where + ', ' + T.plural(m.n, 'commit') + ', ' + T.ago(m.last),
        run: function () { if (m.ps.length === 1) lens(E.get('p:' + m.ps[0])); else lens(E.get('a:' + m.agent)); } };
    }) };
  }
  function crewAnswer() {
    var last = G.agent_last || {}, ids = Object.keys(last).sort(function (a, b) { return last[b].localeCompare(last[a]); });
    if (!ids.length) return null;
    var name = function (id) { var e = E.get('a:' + id); return e ? e.name : id; };
    var day = function (d) { var t = new Date(d + 'T12:00:00'), n = new Date(); return t.toDateString() === n.toDateString() ? 'today' : T.dm(t); };
    var first = ids.filter(function (id) { return last[id] === last[ids[0]]; });
    var text = 'Most recently: ' + T.list(first.map(name), 4) + ', ' + day(last[ids[0]]) + '.';
    var rest = ids.slice(first.length, first.length + 3);
    if (rest.length) text += ' Before that: ' + rest.map(function (id) { return name(id) + ' ' + day(last[id]); }).join(', ') + '.';
    return { text: text, rows: ids.map(function (id) {
      var e = E.get('a:' + id);
      return { k: 'Agent', title: name(id), sub: 'last commit ' + day(last[id]) + (e ? ', ' + T.int(e.commits) + ' in all' : ''), run: function () { if (e) lens(e); } };
    }) };
  }
  function entityAnswer(e) {
    var d = T.describe(e.id), text = d.title + (d.kind ? ': ' + d.kind.charAt(0).toLowerCase() + d.kind.slice(1) : '') + '. ' + (d.sub ? d.sub.charAt(0).toUpperCase() + d.sub.slice(1) + '.' : '');
    var rows = d.rows.slice(0, 5).map(function (r) { return { k: r[0], title: r[1], sub: '', plain: true }; });
    rows.unshift(lensRow(e, 'Make it the lens'));
    return { text: text, rows: rows };
  }
  function commitsAnswer(q) {
    var e = null;
    q.replace(/\b(?:on|in|for|to)\s+([\w .-]+)$/, function (_, x) { e = bestEntity(x); });
    if (e && e.band === 'p') {
      var p = e.p;
      return { text: p.name + ': ' + T.int(p.commits) + ' commits since May, ' + T.plural(T.recentCommits(p.id), 'commit') + ' in the last four weeks.', rows: [lensRow(e)] };
    }
    var by = G.totals.by_agent, ids = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    return { text: T.int(G.totals.commits) + ' commits since May across ' + G.projects.length + ' projects. ' +
      ids.slice(0, 3).map(function (id) { var x = E.get('a:' + id); return (x ? x.name : id) + ' ' + T.int(by[id]); }).join(', ') + '.' };
  }
  function stateAnswer() {
    var b = T.blockSamples ? T.blockSamples() : [], last = b[0];
    var text = 'I can\u2019t tell how you feel from here.';
    if (last) text += ' In the sample trace, your last block ran ' + last.min + ' minutes with ' + last.sound + ': focus ' + last.focus.toFixed(2) + ', calm ' + last.calm.toFixed(2) + '.';
    text += ' With your MW75 connected, Baseline answers this from your own signal, on this device.';
    return { text: text, rows: b.slice(0, 3).map(function (x) { return { k: 'Sample', title: x.at + ', ' + x.min + ' min, ' + x.sound, sub: 'focus ' + x.focus.toFixed(2) + ', calm ' + x.calm.toFixed(2), plain: true }; }) };
  }
  function answer(raw) {
    var q = norm(raw), m, e;
    var asking = /^(what|whats|when|whens|who|whos|how|hows|which|where|is|are|do|does|did|any|anything|tell me|show me|list|give me)\b/.test(q) || /\?\s*$/.test(raw);
    if ((m = q.match(/^(?:when is|whens|when does|when do|how long until|how long till|how many days until|how many days till|days until|days to)\s+(.+)/))) { var w = whenAnswer(m[1]); if (w) return w; }
    if ((m = q.match(/^(?:what is|whats|tell me about|about|describe|how is|hows|show me)\s+(.+)/))) {
      var rest = m[1].replace(/\s*\?$/, '');
      if (!/\b(next|due|up|moved|changed|happening|new|waiting)\b/.test(rest)) { e = bestEntity(rest); if (e) return entityAnswer(e); }
    }
    if (/^(?:catch me up(?: on)?|what happened (?:in|to|with)|bring me up to speed(?: on)?)\s+(.+)/.test(q)) { var cm = q.match(/^(?:catch me up(?: on)?|what happened (?:in|to|with)|bring me up to speed(?: on)?)\s+(.+)/); var ce = bestEntity(cm[1].replace(/\?$/, '')); if (ce && ce.band === 'p') return { text: T.catchUp(ce.p.id), rows: [lensRow(ce, 'Make it the lens')] }; }
    if (/\b(where was i|where did i leave|what was i doing|catch me up|pick (?:it |things )?back up|resume|left off|been away)\b/.test(q)) return { text: T.resumeSummary(), rows: commands().filter(function (c) { return c.title === 'Resume'; }) };
    if (/\b(how finished|how far along|how ready|release readiness|ready to ship|how close to (?:shipping|done|launch))\b/.test(q)) { var fm = q.match(/\b(?:is|are)\s+(.+?)\s*\??$/), fe = fm ? bestEntity(fm[1]) : null; if (fe && fe.band === 'p') return { text: T.releaseSummary(fe.p.id), rows: commands().filter(function (c) { return c.title === 'Releases'; }) }; return { text: 'Which project? Say “how finished is Fylz”, or open Releases for all of them.', rows: commands().filter(function (c) { return c.title === 'Releases'; }) }; }
    if ((m = q.match(/^(?:check ?in|i feel|feeling|i am|im)\s*:?\s*(.+)/)) && T.checkIn) {
      var words = m[1], mood = null, energy = null;
      T.MOOD.forEach(function (x) { if (new RegExp('\\b' + x[1] + '\\b').test(words)) mood = x[0]; });
      T.ENERGY.forEach(function (x) { if (new RegExp('\\b' + x[1] + '\\b').test(words)) energy = x[0]; });
      if (/\b(tired|exhausted|drained|wiped)\b/.test(words)) energy = energy == null ? 2 : energy;
      if (/\b(great|strong|sharp|energetic)\b/.test(words)) energy = energy == null ? 4 : energy;
      if (/\b(down|sad|heavy|low)\b/.test(words)) mood = mood == null ? -1 : mood;
      if (/\b(happy|up|good|fine|ok|okay)\b/.test(words)) mood = mood == null ? 1 : mood;
      if (mood != null || energy != null) {
        var last = T.lastCheckin(), c = T.checkIn(mood == null ? (last ? last.mood : 0) : mood, energy == null ? (last ? last.energy : 3) : energy);
        return { text: ['Noted: mood ' + T.moodWord(c.mood) + ', energy ' + T.energyWord(c.energy) + ', at ' + T.hm(c.at) + '.'].concat(T.planSummary().slice(0, 1)), rows: commands().filter(function (x) { return x.title === 'The year'; }) };
      }
      return { text: ['Say it in these words: mood ' + T.MOOD.map(function (x) { return x[1]; }).join(', ') + '; energy ' + T.ENERGY.map(function (x) { return x[1]; }).join(', ') + '. Or tap the marks under Today in the year.'], rows: commands().filter(function (x) { return x.title === 'The year'; }) };
    }
    if ((m = q.match(/^(?:log|i did|i had|just had|finished)\s+(?:a |an |my )?(fencing|archery|run|running|gym|walk|mobility)(?: class| session| practice)?(?:,? (\d+)\s*min(?:utes)?)?/)) && T.logSession) {
      var kind = { run: 'running', running: 'running' }[m[1]] || m[1], ss = T.logSession({ kind: kind });
      if (m[2]) { var tot = +m[2], base = ss.min || 1; ss.segs.forEach(function (g) { g.min = Math.round(g.min * tot / base); }); ss.min = ss.segs.reduce(function (n, g) { return n + g.min; }, 0); T.store.set('sessions', T.sessions); T.emit('activity'); }
      return { text: ['Logged ' + ss.label + ', ' + ss.min + ' min as ' + ss.segs.map(function (g) { return g.k + ' ' + g.min; }).join(', ') + '. Change the segments in Body; the plan takes a recovery slot off that day.'], rows: commands().filter(function (x) { return x.title === 'Body'; }) };
    }
    if (/\b(duplicat|redundan|repeat(s|ed|ing)? (work|itself)|overlap|same work|plan of action|efficient plan|where (does|is) work|what connects|connected ideas|audit)\b/.test(q) && T.auditSummary) return { text: T.auditSummary(), rows: commands().filter(function (x) { return x.title === 'Resume'; }) };
    if (/\b(productive|most productive|best hours|when do i work|when am i|my rhythm|rhythm|what time do i)\b/.test(q) && T.rhythm) return { text: T.rhythm().lines.concat(T.ideasSummary ? T.ideasSummary().slice(0, 1) : []), rows: [] };
    if (/\b(plan|todays plan|today's plan|sprint|what should i do|whats on today|what do i do|slots|capacity|runway|runways)\b/.test(q) && T.planSummary) return { text: T.planSummary(), rows: commands().filter(function (x) { return x.title === 'The year'; }) };
    if (/\b(body|sore|soreness|sitting|sat|stretch|break|fencing|archery|training|session|workout)\b/.test(q) && T.soreList) {
      var sore = T.soreList(), sit = T.sitting(), lines = [];
      lines.push(sore.length ? 'Sore: ' + sore.map(function (r) { return r.name.toLowerCase() + ' (' + r.word + ')'; }).join(', ') + '.' : 'Nothing marked sore.');
      if (sit) lines.push(sit.stale ? 'No movement logged today.' : 'Last moved ' + T.ago(sit.since) + ' ago' + (sit.long ? '; time to stand.' : '.'));
      T.breaksToday().slice(0, 3).forEach(function (b) { lines.push('\u2022 ' + b.title + ' \u2014 ' + b.why); });
      var last = T.sessions.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; })[0];
      if (last) lines.push('Last session: ' + last.label + ', ' + T.dayTime(last.at) + ', ' + last.segs.map(function (g) { return g.k + ' ' + g.min; }).join(', ') + (last.sample ? ' (a sample)' : '') + '.');
      return { text: lines, rows: commands().filter(function (x) { return x.title === 'Body'; }) };
    }
    if (/\b(nudges?|reminders?|remind)\b/.test(q)) return nudgeAnswer();
    if (/\b(needs? me|need me|waiting on me|waits? on me|blocked|blocking|on me|my turn|gates?|my move)\b/.test(q)) return needsAnswer();
    if (/\b(moved|changed|happened|since yesterday|shipped|merged|merges)\b/.test(q)) return movedAnswer();
    if (asking && /\b(feel|feeling|focused|focus|calm|stress|stressed|tired|energy|mood|brain|eeg|headset|signal|baseline)\b/.test(q)) return stateAnswer();
    if (/\b(who|agents?|crew|working|busy)\b/.test(q)) { var c = crewAnswer(); if (c) return c; }
    if (/\b(next|upcoming|due|deadlines?|coming up|schedule|scheduled|sends?|posts?|going out|goes out)\b/.test(q) ||
      (/\b(today|tomorrow|this week|this month)\b/.test(q) && /^(what|whats|anything|any|is there|is anything)\b/.test(q))) return dueAnswer(q);
    if (/\bcommits?\b/.test(q)) return commitsAnswer(q);
    if (asking) return { none: true };
    return null;
  }

  // ---------------------------------------------------------------- the on-device model, where there is one
  function probeModel() {
    if (A.model !== 'unknown') return;
    A.model = 'none';
    try {
      if (typeof self.LanguageModel === 'undefined' || !self.LanguageModel.availability) return;
      self.LanguageModel.availability().then(function (s) { A.model = s === 'available' ? 'ready' : 'none'; paintFoot(); }, function () { A.model = 'none'; });
    } catch (err) { A.model = 'none'; }
  }
  function brief() {
    var now = Date.now(), lines = ['Today is ' + new Date().toString().slice(0, 21) + '.'];
    lines.push('Coming up: ' + SEED.schedule.filter(function (s) { return new Date(s.at).getTime() > now; }).sort(byAt).slice(0, 8)
      .map(function (s) { return s.title + ' (' + T.dm(s.at) + (s.hard ? ', fixed' : '') + ')'; }).join('; ') + '.');
    lines.push('Waiting on the user: ' + gatesOnYou().slice(0, 6).map(function (g) { return g.title; }).join('; ') + '.');
    lines.push('Busiest projects in the last four weeks: ' + G.projects.slice().sort(function (a, b) { return T.recentCommits(b.id) - T.recentCommits(a.id); }).slice(0, 6)
      .map(function (p) { return p.name + ' ' + T.recentCommits(p.id); }).join(', ') + '.');
    lines.push('Notes: ' + T.notes.slice(0, 10).map(function (n) { return n.text; }).join(' | '));
    return lines.join('\n');
  }
  function askModel(q) {
    paintAnswer({ text: 'Thinking, on this device…', thinking: true });
    var go = A.session ? Promise.resolve(A.session) : self.LanguageModel.create({ initialPrompts: [{ role: 'system',
      content: 'You answer questions about one person\'s work in at most three short sentences, plainly, from the facts given. If the facts do not say, say so.\n' + brief() }] });
    go.then(function (s) { A.session = s; return s.prompt(q); }).then(function (r) {
      paintAnswer({ text: String(r).trim(), rows: [], from: 'From the on-device model' });
    }, function () { paintAnswer({ text: 'The on-device model could not answer just now.', rows: [noteRow(q, false)] }); });
  }

  // ---------------------------------------------------------------- a model you attached (Settings → Data → Models)
  var SYSTEM = 'You answer questions about one person\'s own work, plainly, in at most four short sentences, using only the facts given. Name where a fact came from in brackets, for instance [Task] or [Note]. If the facts do not say, say so. Never invent a date, a name or a number.';
  function factsFor(q) {
    var res = results(q), lines = [];
    (res.rows || []).filter(function (r) { return r.k !== 'Ask' && r.k !== 'Command'; }).slice(0, 8).forEach(function (r) { lines.push('- [' + r.k + '] ' + r.title + (r.sub ? ' — ' + r.sub : '')); });
    if (T.search) T.search(q, 6).forEach(function (h) { var l = '- [' + h.kind + '] ' + h.text.slice(0, 220); if (lines.indexOf(l) < 0) lines.push(l); });
    return lines.join('\n') + '\n\nThe state of the workspace:\n' + brief();
  }
  function modelName(id) { return T.llm.list().filter(function (p) { return p.id === id; })[0]; }
  function askLLM(id, q) {
    if (!q || !T.llm.ready(id)) return;
    var p = modelName(id), user = 'Question: ' + q + '\n\nFacts from the person\'s own workspace:\n' + factsFor(q), pv = T.llm.preview(id, SYSTEM, user);
    function send() {
      paintAnswer({ text: (p.watched ? 'Asking ' + p.name + '…' : 'Thinking, on your own server…'), thinking: true });
      T.llm.chat(id, SYSTEM, user).then(function (r) {
        var u = r.usage; paintAnswer({ text: r.text || 'It answered with nothing.', rows: [noteRow(q, false)], from: p.name + ' (' + (r.model || T.llm.cfg(id).model) + ')' + (p.watched ? ', a watched object' : ', your own server') + ' — sent ' + T.int(pv.chars) + ' characters, ' + T.int(u.in + u.cr) + ' tokens in, ' + T.int(u.out) + ' out; counted in Usage' });
      }, function (e) { paintAnswer({ text: e.message, rows: [noteRow(q, false)] }); });
    }
    if (!p.watched || !T.llm.confirm()) { send(); return; }
    T.clear(ans); ans.hidden = false;
    ans.appendChild(el('p', { class: 'ask-a' }, 'This leaves the device, to ' + p.name + ' — a watched object. Exactly this is sent, and no key appears in it.'));
    ans.appendChild(el('pre', { class: 'ask-pv' }, pv.text));
    ans.appendChild(el('div', { class: 'ask-ch' }, el('button', { class: 'chip', type: 'button', on: { click: send } }, 'Send to ' + p.name), el('button', { class: 'chip', type: 'button', on: { click: function () { update(); } } }, 'Keep it here')));
  }
  function modelChips(q) {
    var ids = T.llm.configured(); if (!ids.length) return null;
    var w = el('div', { class: 'ask-ch' });
    ids.forEach(function (id) { var p = modelName(id); w.appendChild(el('button', { class: 'chip', type: 'button', title: p.watched ? 'A watched object: you will see what is sent first' : 'Your own server', on: { click: function () { askLLM(id, input.value.trim()); } } }, 'Ask ' + p.name + (p.watched ? ' ↗' : ''))); });
    return w;
  }

  // ---------------------------------------------------------------- results
  function results(raw) {
    var q = raw.trim(), lq = norm(q), rows = [], m;
    if (!q) return { rows: suggestions() };
    // things you said to do
    if ((m = q.match(/^(?:note|idea|remember|jot|thought)\s*[:,\-]?\s+([\s\S]+)/i)) || (m = q.match(/^\+\s*([\s\S]+)/))) rows.push(noteRow(m[1], true));
    if ((m = q.match(/^(?:task|todo|to do|add task|add a task|new task)\s*[:,\-]?\s+([\s\S]+)/i))) rows.push(taskRow(m[1]));
    if ((m = q.match(/^(?:move|mark|set|put)\s+(.+?)\s+(?:to|as|in|into)\s+(backlog|ready|doing|in progress|progress|started|review|in review|done|finished|complete|completed)\.?$/i))) { var mv = moveRow(m[1], m[2]); if (mv) rows.push(mv); }
    if ((m = q.match(/^(?:lens|lens on|only|filter|filter to|focus on|zoom to)\s+(.+)/i))) { var le = bestEntity(m[1]); if (le) { var lr = lensRow(le, 'Make it the lens'); lr.strong = true; rows.push(lr); } }
    if (/^(?:start\s+|begin\s+)?(?:a\s+)?(?:focus|deep work)(?:\s+block)?(?:\s+\d+\s*(?:m|min|minutes)?)?$/i.test(q)) rows.push(commands().filter(function (c) { return /focus block/.test(c.title); })[0]);
    if (/^(?:lean\s*back|sky|night|calm|ambient|stars?)$/i.test(q) && !(T.isLeanBack && T.isLeanBack())) rows.push(commands()[0]);
    if (/^(?:lean\s*in|cockpit|back)$/i.test(q) && T.isLeanBack && T.isLeanBack()) rows.push(commands()[0]);
    // an answer, if it was a question
    var a = answer(q);
    // everything that matches
    var pool = [];
    entities().forEach(function (e) { var s = score(lq, e.name); if (s) pool.push({ s: s * (e.band === 'p' ? 1.08 : e.band === 'c' ? 1.04 : 0.95), r: lensRow(e) }); });
    T.tasks.forEach(function (t) { var s = score(lq, t.title); if (s) pool.push({ s: s * (t.status === 'done' ? 0.8 : 1), r: { k: t.kind === 'gate' ? 'Gate' : 'Task', title: t.title, sub: T.projectName(t.p) + ', ' + statusName(t.status), run: function () { openItem(t.id); } } }); });
    SEED.schedule.forEach(function (s0) { var s = score(lq, s0.title); if (s) pool.push({ s: s * (new Date(s0.at) < new Date() ? 0.7 : 1.05), r: datedRow(s0) }); });
    T.notes.forEach(function (n) { var s = score(lq, n.text + ' ' + (n.tag || '')); if (s) pool.push({ s: s * 0.95, r: { k: 'Note', title: n.text, sub: (n.tag || 'idea') + (n.att ? ', on ' + T.projectName(n.att) : '') + (n.at ? ', ' + T.dm(n.at) : ''), run: function () { showNote(n); } } }); });
    [['canopy', 'Canopy'], ['today', 'Today'], ['board', 'Board'], ['crew', 'Crew'], ['time', 'Time'], ['chains', 'Chains']].forEach(function (v) { var s = score(lq, v[1]); if (s) pool.push({ s: s * 1.15, r: viewRow(v[0], v[1]) }); });
    commands().forEach(function (c) { var s = Math.max(score(lq, c.title), score(lq, c.sub) * 0.6); if (s) pool.push({ s: s * 1.1, r: c }); });
    pool = pool.filter(function (x) { return x.s >= 20; });
    pool.sort(function (x, y) { return y.s - x.s; });
    var seen = {};
    rows.forEach(function (r) { seen[r.k + '|' + r.title] = 1; });
    pool.forEach(function (x) { var key = x.r.k + '|' + x.r.title; if (!seen[key] && rows.length < 9) { seen[key] = 1; rows.push(x.r); } });
    if (/^(?:desk|the desk|board|hide windows|clear (?:the )?(?:windows|screen)|show (?:the )?(?:desk|board|notes))$/i.test(q)) rows.push({ k: 'Command', title: T.deskOpen() ? 'Bring the windows back' : 'Hide the windows, show the desk', sub: 'H', strong: true, run: function () { T.desk(); } });
    var pm = q.match(/^(?:pin|pin to desk|pin to board)\s*[:,\-]?\s+([\s\S]+)/i); if (pm) rows.push({ k: 'Note', title: pm[1].trim(), sub: 'Keep as a note, pinned to the desk', strong: true, run: function () { var tt = T.toast; T.toast = function () {}; var n = T.addNote(pm[1].trim(), null, true); T.toast = tt; T.pinToDesk(n); T.toast('Pinned. Press H to see the desk.'); } });
    var hm = q.match(/^(?:hand ?off|send to fonebrew|to fonebrew|fonebrew)\s*[:,\-]?\s+(.+)/i); if (hm && T.search) T.search(hm[1], 4, ['Task']).forEach(function (h) { rows.push({ k: 'Hand off', title: h.title, sub: 'Save the task with its notes and files for Fonebrew, and copy the prompt', strong: true, run: function () { T.handoffSave(h.id); } }); });
    // an idea you have had before, and anything else the index knows
    if (T.similarNotes && q.length >= 12 && !/^(?:note|idea|remember|jot|thought|task|todo|move|mark|set|put|lens|only|focus)\b/i.test(q)) T.similarNotes(q.replace(/^\+\s*/, ''), 2).forEach(function (h) { rows.push({ k: 'Before', title: (h.note ? h.note.text : h.text).slice(0, 110), sub: (h.same ? 'You wrote this' : 'Close to this') + (h.at ? ', ' + h.at : '') + (h.note ? ' — add it as a line there' : ''), strong: h.same, run: h.note ? function () { T.foldNote(h.id, q.replace(/^\+\s*/, '')); } : function () { T.toast(h.text); } }); });
    if (T.search && q.length >= 3) T.search(q, 8).filter(function (h) { return ['Session', 'File', 'Vault', 'Commit', 'Note'].indexOf(h.kind) >= 0; }).slice(0, 4).forEach(function (h) { var key = h.kind + '|' + h.text.slice(0, 40); if (!seen[key] && rows.length < 9) { seen[key] = 1; rows.push({ k: h.kind, title: (h.title || h.text).slice(0, 100), sub: (h.at || '') + (h.kind === 'Commit' || h.kind === 'Session' || h.kind === 'File' ? '' : ''), run: function () { T.toast(h.text.slice(0, 280)); } }); } });
    // anything at all can be kept
    if (!rows.some(function (r) { return r.k === 'Note' && r.strong; }) && !(a && a.text && !a.none) && q.length > 2) rows.push(noteRow(q, false));
    return { rows: rows, answer: a };
  }
  function suggestions() {
    var s = [['What is next?', 'Dates, in order'], ['What needs me?', 'Gates that wait on you'], ['What moved since yesterday?', 'Commits and merges'], ['Who is working?', 'The crew, most recent first']];
    var out = s.map(function (x) { return { k: 'Ask', title: x[0], sub: x[1], run: function () { input.value = x[0]; update(); } }; });
    return out.concat(commands().slice(0, 2));
  }

  // ---------------------------------------------------------------- the panel
  function paintAnswer(a) {
    T.clear(ans);
    ans.hidden = !a;
    if (!a) return;
    if (a.none) {
      ans.appendChild(el('p', { class: 'ask-a' }, 'I can’t answer that from what this page knows.'));
      var mc = modelChips(input.value.trim());
      if (A.model === 'ready') ans.appendChild(el('button', { class: 'chip', on: { click: function () { askModel(input.value.trim()); } } }, 'Ask the on-device model'));
      if (mc) ans.appendChild(mc);
      if (!mc && A.model !== 'ready') ans.appendChild(el('p', { class: 'ask-s' }, 'Attach a model — Llama on your own server, or Claude, ChatGPT, DeepSeek or Grok with your own key — under Settings → Models, and a question like this goes to it, from your own notes and tasks.'));
      return;
    }
    ans.appendChild(el('p', { class: 'ask-a' + (a.thinking ? ' wait' : '') + (Array.isArray(a.text) ? ' lines' : '') }, Array.isArray(a.text) ? a.text.join('\n') : a.text));
    if (!a.thinking && T.voice) T.voice.speak(Array.isArray(a.text) ? a.text.join(' ') : a.text);
    if (a.from) ans.appendChild(el('p', { class: 'ask-s' }, a.from));
    else if (!a.thinking) { var mc2 = modelChips(input.value.trim()); if (mc2 && input.value.trim().length > 3) ans.appendChild(mc2); }
  }
  function paintRows(rows, answerRows) {
    T.clear(list);
    A.rows = (answerRows || []).concat(rows).filter(Boolean);
    A.sel = Math.min(A.sel, Math.max(0, A.rows.length - 1));
    var firstRun = A.rows.findIndex(function (r) { return !!r.run; });
    if (A.sel < firstRun) A.sel = Math.max(0, firstRun);
    A.rows.forEach(function (r, i) {
      var li = el('li', { role: 'option', id: 'askO' + i, 'aria-selected': String(i === A.sel), class: 'ask-r' + (r.plain ? ' plain' : '') + (r.strong ? ' strong' : '') + (i === (answerRows || []).length && i ? ' gap' : ''),
        on: { click: function () { run(i); }, pointermove: function () { if (A.sel !== i && r.run) { A.sel = i; mark(); } } } },
        el('span', { class: 'ask-k' }, r.k), el('span', { class: 'ask-t' }, el('span', { class: 'ask-tt' }, r.title), r.sub ? el('span', { class: 'ask-ts' }, r.sub) : null));
      list.appendChild(li);
    });
    mark();
  }
  var lastSel = -1;
  function mark() {
    if (A.sel !== lastSel) { if (lastSel >= 0 && T.sfx) T.sfx('move'); lastSel = A.sel; }
    T.$$('#askList .ask-r').forEach(function (li, i) { li.setAttribute('aria-selected', String(i === A.sel)); });
    input.setAttribute('aria-activedescendant', A.rows.length ? 'askO' + A.sel : '');
    var cur = T.$('#askO' + A.sel);
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  function update() {
    var r = results(input.value);
    A.sel = 0;
    paintAnswer(r.answer && !r.answer.thinking ? r.answer : null);
    paintRows(r.rows, r.answer && r.answer.rows);
  }
  function run(i) {
    var r = A.rows[i];
    if (!r || !r.run) return;
    if (T.sfx) T.sfx('select');
    close();
    r.run();
  }
  function paintFoot() {
    if (!foot) return;
    foot.textContent = A.model === 'ready' ? 'Answers come from your data on this device. The on-device model is ready for anything else.'
      : 'Answers come from your data, on this device. Say note, task, move, lens, focus, or just ask.';
  }

  // ---------------------------------------------------------------- voice
  function listen() {
    var R = self.SpeechRecognition || self.webkitSpeechRecognition;
    if (!R) { paintAnswer({ text: 'Voice is not available in this browser. In the app, Orrery uses the device’s own speech recognition.' }); return; }
    if (A.listening) { try { A.rec.stop(); } catch (e) { /* already stopped */ } return; }
    var rec = A.rec = new R();
    rec.lang = navigator.language || 'en-GB'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onstart = function () { A.listening = true; box.classList.add('listening'); mic.setAttribute('aria-pressed', 'true'); input.placeholder = 'Listening…'; };
    rec.onresult = function (ev) {
      var t = '';
      for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript;
      input.value = t; update();
    };
    rec.onerror = function (ev) {
      var why = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'The microphone is not allowed here. Opened in its own tab, or in the app, Orrery can listen.'
        : ev.error === 'no-speech' ? 'I didn’t hear anything.' : 'Voice stopped: ' + ev.error + '.';
      paintAnswer({ text: why });
    };
    rec.onend = function () { A.listening = false; box.classList.remove('listening'); mic.setAttribute('aria-pressed', 'false'); input.placeholder = 'Ask, find, or note anything'; input.focus(); };
    try { rec.start(); } catch (e) { paintAnswer({ text: 'Voice could not start here.' }); }
  }

  // ---------------------------------------------------------------- open and close
  function open(prefill) {
    if (!box) return;
    if (T.closePop) T.closePop();
    if (T.closeNoteUi) T.closeNoteUi();
    probeModel();
    A.open = true;
    box.hidden = false;
    document.documentElement.classList.add('asking');
    input.value = prefill || '';
    paintFoot();
    update();
    setTimeout(function () { input.focus(); if (prefill) input.setSelectionRange(prefill.length, prefill.length); }, 20);
  }
  function close() {
    if (!A.open) return;
    A.open = false;
    box.hidden = true;
    document.documentElement.classList.remove('asking');
    if (A.listening && A.rec) { try { A.rec.stop(); } catch (e) { /* stopped */ } }
    input.blur();
  }
  T.openAsk = open;
  T.closeAsk = close;
  T.askOpen = function () { return A.open; };

  T.initAsk = function () {
    box = T.$('#ask'); input = T.$('#askIn'); list = T.$('#askList'); ans = T.$('#askAns'); foot = T.$('#askFoot'); mic = T.$('#askMic');
    input.addEventListener('input', update);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        var d = ev.key === 'ArrowDown' ? 1 : -1, n = A.rows.length, i = A.sel;
        for (var k = 0; k < n; k++) { i = (i + d + n) % n; if (A.rows[i].run) break; }
        A.sel = i; mark();
      } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey) && T.llm && T.llm.def()) {
        ev.preventDefault(); askLLM(T.llm.def(), input.value.trim());
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        var a = results(input.value).answer;
        if (a && a.none && A.model === 'ready' && !A.rows.some(function (r) { return r.strong; })) { askModel(input.value.trim()); return; }
        run(A.sel);
      } else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
    });
    mic.addEventListener('click', listen);
    box.addEventListener('pointerdown', function (ev) { if (ev.target === box) close(); });
  };
})();

/* lean back: the sky, drawn from what your work is made of. Nothing in it is decoration.
   A star is a module: one of your shared modules (a four-point star) or a library (a dot), sized by how many projects
   use it, and shared by every one of them. A project is a glowing star of its own, brighter for more commits in the
   last four weeks and tinted radium where you made them, cyan where agents did; a hollow ring is a project that lives
   in notes and has not been scanned. A project's constellation is the shortest set of lines that joins it to every
   module it uses or provides, so projects that share modules share stars, and the busiest modules are where the
   lines gather. Where things sit comes from what is built together: modules used by the same projects drift
   together, and projects in one group sit near each other. Each grain of dust is a commit from the last sixteen weeks.
   One thing that matters rises at a time and lights its constellation. Nothing blinks; nothing is red. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, E = T.E, el = T.el;
  var DAY = 864e5, TAU = Math.PI * 2;
  var INK = [236, 232, 228], RAD = [199, 239, 158], CYAN = [53, 224, 255], VIO = [165, 147, 255];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = { on: false, auto: false, visitor: false, W: 0, H: 0, dpr: 1, rem: 16, nodes: [], edges: [], projects: [], byId: {}, dust: null, t0: 0, raf: 0, last: 0,
    q: [], qi: -1, shown: null, shownAt: 0, timer: 0, born: 0, hover: null, sel: null, bar: 0, aspect: 0 };
  var host, cv, g, card, timeEl, dateEl, hint, keyEl, visEl;
  // the free view shows an app once its repo is public or it is live; the rest wait until you announce them
  function visible(p) { return p.vis === 'public' || p.state === 'shipping' || (p.platforms || []).indexOf('play') >= 0; }
  function pageOf(p) {
    var pg = (SEED.pages || {})[p.id];
    if (pg) return pg;
    return p.vis === 'public' && p.src === 'scan' && T.repoOwner() ? 'https://github.com/' + T.repoOwner() + '/' + p.repo : null;
  }
  var HOLD = 11000, FADE = 1400;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { var x = Math.floor(seed * 2147483646) + 1; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

  // ---------------------------------------------------------------- the model: modules are stars, projects are constellations
  function build() {
    var N = [], byKey = {}, edges = [], end = new Date(G.scanned_at).getTime(), since = new Date(end - 28 * DAY).toISOString().slice(0, 10);
    function node(key, o) { if (!byKey[key]) { o.key = key; o.users = []; o.mods = []; o.i = N.length; N.push(o); byKey[key] = o; } return byKey[key]; }
    function link(pn, m, provides) {
      if (m.users.indexOf(pn) >= 0) return;
      m.users.push(pn); pn.mods.push(m); edges.push([pn, m, provides ? 1.3 : 1]);
      if (provides) m.home = pn;
    }
    var maxRecent = 1;
    G.projects.forEach(function (p) { maxRecent = Math.max(maxRecent, T.recentCommits(p.id)); });
    G.projects.forEach(function (p) {
      if (K.visitor && !visible(p)) return;
      // who made the commits: the last four weeks if there were any, else all sixteen
      var you = 0, ag = 0, you16 = 0, ag16 = 0;
      Object.keys(p.weeks || {}).forEach(function (w) {
        var c = p.weeks[w], a = (c.claude || 0) + (c.codex || 0) + (c.named || 0);
        you16 += c.person || 0; ag16 += a;
        if (w >= since) { you += c.person || 0; ag += a; }
      });
      if (you + ag === 0) { you = you16; ag = ag16; }
      var share = you + ag ? you / (you + ag) : 0.5, recent = T.recentCommits(p.id);
      // a visitor sees the apps and how they are made, not how much anyone worked on them
      if (K.visitor) node('p:' + p.id, { kind: 'p', id: p.id, name: p.name, p: p, cluster: p.cluster, recent: 0, act: 0.45, notes: false, you: 0.5, tint: INK, url: pageOf(p) });
      else node('p:' + p.id, { kind: 'p', id: p.id, name: p.name, p: p, cluster: p.cluster, recent: recent, act: Math.sqrt(recent / maxRecent),
        notes: p.src === 'notes', you: share,
        tint: share >= 0.5 ? mix(INK, RAD, 0.15 + 0.55 * (share - 0.5) * 2) : mix(INK, CYAN, 0.12 + 0.5 * (0.5 - share) * 2) });
    });
    G.shared.forEach(function (s) { node('s:' + s.id, { kind: 's', id: s.id, name: s.name }); });
    G.projects.forEach(function (p) {
      var pn = byKey['p:' + p.id];
      if (!pn) return;
      (p.shared || []).forEach(function (s) { if (byKey['s:' + s]) link(pn, byKey['s:' + s]); });
      (p.tech || []).forEach(function (t) { link(pn, node('t:' + t, { kind: 't', id: t, name: t })); });
    });
    // a shared module also belongs to the project it lives in
    G.shared.forEach(function (s) { var m = byKey['s:' + s.id], h = byKey['p:' + s.home]; if (m && h) link(h, m, true); });
    // a module none of the shown apps uses has no place in this sky
    if (K.visitor) { N = N.filter(function (x) { return x.kind === 'p' || x.users.length; }); N.forEach(function (x, i) { x.i = i; }); }
    var r = rng(0.2323), lastAt = {};
    (G.recent || []).forEach(function (c) { var t = new Date(c.t).getTime(); if (!lastAt[c.p] || t > lastAt[c.p]) lastAt[c.p] = t; });
    N.forEach(function (x) { x.ph = r() * TAU; x.n = x.kind === 'p' ? 0 : x.users.length; if (x.kind === 'p') x.lastAt = lastAt[x.id] || 0; });
    K.nodes = N; K.edges = edges; K.byKey = byKey;
    K.projects = N.filter(function (x) { return x.kind === 'p'; });
    K.byId = {};
    K.projects.forEach(function (x) { K.byId[x.id] = x; });
  }

  // where things sit: a force layout over what is built together, run in the shape of the screen, the same every time
  function layout(A) {
    var N = K.nodes, n = N.length, r = rng(0.5151), order = G.clusters.map(function (c) { return c[0]; });
    var ps = K.projects.slice().sort(function (a, b) { return order.indexOf(a.cluster) - order.indexOf(b.cluster) || a.id.localeCompare(b.id); });
    // projects start around an ellipse in their groups, as they sit on the chord; modules start among their users
    ps.forEach(function (x, i) { var a = i / ps.length * TAU; x.x = Math.cos(a) * A * 0.75; x.y = Math.sin(a) * 0.75; });
    N.forEach(function (x) {
      if (x.kind === 'p') return;
      var sx = 0, sy = 0;
      x.users.forEach(function (u) { sx += u.x; sy += u.y; });
      x.x = sx / x.users.length + (r() - 0.5) * 0.12; x.y = sy / x.users.length + (r() - 0.5) * 0.12;
    });
    var ties = K.edges.slice();
    ps.forEach(function (a, i) { ps.forEach(function (b, j) { if (j > i && a.cluster === b.cluster) ties.push([a, b, 0.1]); }); });
    // a module only one project uses pushes others less, so it settles beside that project
    var push = N.map(function (x) { return x.kind !== 'p' && x.users.length < 2 ? 0.35 : 1; });
    var k = Math.sqrt(4 * A / n) * 0.62, k2 = k * k, fx = new Float64Array(n), fy = new Float64Array(n), STEPS = 520;
    for (var it = 0; it < STEPS; it++) {
      var temp = 0.12 * Math.pow(1 - it / STEPS, 1.6) + 0.0015;
      fx.fill(0); fy.fill(0);
      for (var i = 0; i < n; i++) {
        var a = N[i];
        for (var j = i + 1; j < n; j++) {
          var b = N[j], ex = a.x - b.x, ey = a.y - b.y, d2 = ex * ex + ey * ey + 1e-4, f = k2 / d2 * push[i] * push[j];
          fx[i] += ex * f; fy[i] += ey * f; fx[j] -= ex * f; fy[j] -= ey * f;
        }
      }
      for (var e = 0; e < ties.length; e++) {
        var t = ties[e], p = t[0], q = t[1], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy) + 1e-6, fa = d / k * t[2];
        fx[p.i] -= dx * fa; fy[p.i] -= dy * fa; fx[q.i] += dx * fa; fy[q.i] += dy * fa;
      }
      for (i = 0; i < n; i++) {
        // a gentle pull to the middle, shaped like the screen, and a soft edge instead of a wall
        fx[i] -= N[i].x * 0.16 / A; fy[i] -= N[i].y * 0.16;
        var ox = Math.abs(N[i].x) - A * 0.9, oy = Math.abs(N[i].y) - 0.9;
        if (ox > 0) fx[i] -= Math.sign(N[i].x) * ox * 2; if (oy > 0) fy[i] -= Math.sign(N[i].y) * oy * 2;
        var m = Math.sqrt(fx[i] * fx[i] + fy[i] * fy[i]) + 1e-9, sc = Math.min(m, temp) / m;
        N[i].x += fx[i] * sc; N[i].y += fy[i] * sc;
      }
    }
  }

  // fit the layout to the glass, then draw each constellation as the shortest tree from the project through its modules
  function place() {
    K.wide = K.W >= 900 && K.W > K.H;
    var top = K.rem * (K.visitor ? (K.W < 760 ? 7.4 : 5.6) : 3.2), bot = K.H - Math.max(K.bar, K.rem * 5.5) - K.rem * (K.wide ? 4.2 : 8.6), x0 = K.rem * 2.6, x1 = K.W - K.rem * 2.6;
    var w = x1 - x0, h = Math.max(120, bot - top), A = w / h;
    if (Math.abs(A - K.aspect) > 0.02) { layout(A); K.aspect = A; }
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    K.nodes.forEach(function (x) { minX = Math.min(minX, x.x); maxX = Math.max(maxX, x.x); minY = Math.min(minY, x.y); maxY = Math.max(maxY, x.y); });
    var sc = Math.min(w / Math.max(1e-6, maxX - minX), h / Math.max(1e-6, maxY - minY));
    var sx = Math.min(w / Math.max(1e-6, maxX - minX), sc * 1.5), sy = sc;
    var ox = x0 + (w - (maxX - minX) * sx) / 2, oy = top + (h - (maxY - minY) * sy) / 2;
    K.nodes.forEach(function (x) { x.X = ox + (x.x - minX) * sx; x.Y = oy + (x.y - minY) * sy; });
    K.projects.forEach(function (p) {
      var set = [p].concat(p.mods), inTree = [true], best = [], from = [], tree = [];
      for (var i = 1; i < set.length; i++) { inTree.push(false); best.push(1e18); from.push(0); }
      best.unshift(0); from.unshift(-1);
      for (var i2 = 1; i2 < set.length; i2++) best[i2] = Math.hypot(set[i2].X - p.X, set[i2].Y - p.Y);
      for (var added = 1; added < set.length; added++) {
        var bi = -1, bd = 1e18;
        for (var j = 1; j < set.length; j++) if (!inTree[j] && best[j] < bd) { bd = best[j]; bi = j; }
        inTree[bi] = true; tree.push([set[from[bi]], set[bi], added]);
        for (var k2 = 1; k2 < set.length; k2++) if (!inTree[k2]) {
          var dd = Math.hypot(set[k2].X - set[bi].X, set[k2].Y - set[bi].Y);
          if (dd < best[k2]) { best[k2] = dd; from[k2] = bi; }
        }
      }
      p.tree = tree;
    });
    placeLabels();
  }

  // names: projects first, the busiest first, then your modules; none covers another
  function placeLabels() {
    var taken = [], f1 = Math.round(K.rem * (K.wide ? 0.62 : 0.56)), f2 = Math.round(K.rem * (K.wide ? 0.58 : 0.54));
    g.font = '500 ' + f1 + 'px "Archivo", ui-sans-serif, system-ui, sans-serif';
    function fits(b) { return !taken.some(function (t) { return b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]; }); }
    function put(x, txt, size, font) {
      g.font = font;
      var w = g.measureText(txt).width, rr = x.kind === 'p' ? x.R + 4 : x.R + 3;
      var tries = [[x.X - w / 2, x.Y + rr + 2], [x.X + rr + 4, x.Y - size / 2], [x.X - w - rr - 4, x.Y - size / 2], [x.X - w / 2, x.Y - rr - size - 3],
        [x.X + rr + 2, x.Y + rr], [x.X - w - rr - 2, x.Y + rr], [x.X + rr + 2, x.Y - rr - size], [x.X - w - rr - 2, x.Y - rr - size]];
      for (var i = 0; i < tries.length; i++) {
        var b = [tries[i][0] - 2, tries[i][1] - 1, tries[i][0] + w + 2, tries[i][1] + size + 2];
        if (b[0] < 4 || b[2] > K.W - 4 || b[1] < 4 || b[3] > K.H - K.bar) continue;
        if (fits(b)) { taken.push(b); return { x: tries[i][0], y: tries[i][1], w: w, box: b }; }
      }
      return null;
    }
    // the stars themselves are not to be covered, nor the place where things rise to the surface
    K.nodes.forEach(function (x) { x.R = radius(x); taken.push([x.X - x.R - 1, x.Y - x.R - 1, x.X + x.R + 1, x.Y + x.R + 1]); });
    if (K.wide) taken.push([K.W / 2 - K.rem * 15, K.H - K.bar - K.rem * 3.2, K.W / 2 + K.rem * 15, K.H]);
    K.nodes.forEach(function (x) { x.text = x.kind === 'p' ? x.name.toUpperCase().split('').join(' ') : x.name; x.label = null; });
    var cap = K.wide ? 99 : 14, mono = '400 ' + f2 + 'px "JetBrains Mono", ui-monospace, monospace';
    K.projects.slice().sort(function (a, b) { return b.recent - a.recent || b.mods.length - a.mods.length; }).forEach(function (p, i) {
      if (i >= cap && !p.recent) return;
      p.label = put(p, p.text, f1, '500 ' + f1 + 'px "Archivo", ui-sans-serif, system-ui, sans-serif');
    });
    // your modules, then the libraries that three or more projects lean on
    K.nodes.filter(function (x) { return x.kind === 's'; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (m) {
      if (K.wide || m.n > 2) m.label = put(m, m.text, f2, mono);
    });
    if (K.wide) K.nodes.filter(function (x) { return x.kind === 't' && x.n >= 3; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (m) { m.label = put(m, m.text, f2, mono); });
    K.f1 = f1; K.f2 = f2; K.taken = taken; K.put = put; K.litKey = null;
  }
  function radius(x) {
    var dot = K.rem / (S.mode === 'pano' ? 13 : 16);
    if (x.kind === 'p') return x.notes ? 2.4 * dot : (1.5 + 2.6 * x.act) * dot;
    if (x.kind === 's') return (1.3 + 1.05 * Math.sqrt(x.n)) * dot;
    return (0.75 + 0.5 * Math.sqrt(x.n)) * dot;
  }

  // one faint grain for each commit in sixteen weeks, laid once
  function dust() {
    if (K.visitor) { K.dust = null; return; }   // the grains are commits, which a visitor does not see
    var d = document.createElement('canvas');
    d.width = Math.round(K.W * K.dpr); d.height = Math.round(K.H * K.dpr);
    var x = d.getContext('2d'), r = rng(0.1717), today = Date.now();
    x.setTransform(K.dpr, 0, 0, K.dpr, 0, 0);
    G.days.forEach(function (row) {
      var age = (today - new Date(row[0] + 'T12:00:00').getTime()) / DAY;
      [[1, RAD], [2, CYAN], [3, CYAN], [4, CYAN]].forEach(function (k) {
        for (var j = 0; j < row[k[0]]; j++) {
          var a = (0.04 + 0.16 * Math.exp(-age / 12)) * (0.6 + r() * 0.4);
          x.fillStyle = rgba(mix(INK, k[1], 0.35), a);
          x.fillRect(r() * K.W, r() * (K.H - K.bar * 0.6), 1, 1);
        }
      });
    });
    K.dust = d;
  }

  // ---------------------------------------------------------------- what rises to the surface
  function byAt(a, b) { return new Date(a.at) - new Date(b.at); }
  function when(at) {
    var d = new Date(at), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var days = Math.round((new Date(d).setHours(0, 0, 0, 0) - t0.getTime()) / DAY);
    return (days === 0 ? 'today' : days === 1 ? 'tomorrow' : T.DAY[d.getDay()].slice(0, 3) + ' ' + T.dm(d)) + ', ' + T.hm(d);
  }
  function appItem(x) {
    var p = x.p, plats = (p.platforms || []).map(function (f) { var e = E.get('f:' + f); return e ? e.name : f; });
    var mods = x.mods.filter(function (m) { return m.kind === 's'; }), peers = {};
    x.mods.forEach(function (m) { m.users.forEach(function (u) { if (u !== x) peers[u.id] = 1; }); });
    var np = Object.keys(peers).length;
    return { key: 'v' + x.id, k: T.clusterName[p.cluster] || 'App', title: x.name, p: x.id, url: x.url,
      sub: (plats.length ? plats.join(', ') : 'In the works') + '. ' + (mods.length ? T.plural(mods.length, 'shared module') + ', ' : '') + (np ? 'parts in common with ' + T.plural(np, 'other app') + '.' : 'nothing in common yet.') };
  }
  function moduleItem(m) {
    return { key: 'm' + m.key, k: m.kind === 's' ? 'Shared module' : 'Library', title: m.name, mod: m.key,
      sub: 'in ' + T.list(m.users.map(function (u) { return u.name; }), 5) };
  }
  function queue() {
    // a visitor is walked through the apps, the most connected first
    if (K.visitor) return K.projects.slice().sort(function (a, b) { return b.mods.length - a.mods.length || a.name.localeCompare(b.name); }).map(appItem);
    var now = Date.now(), q = [], seen = {};
    function add(x) { var k = x && (x.open || x.key); if (x && !seen[k]) { seen[k] = 1; q.push(x); } }
    // due within two days
    SEED.schedule.filter(function (s) { var t = new Date(s.at).getTime(); return t > now && t - now < 2.2 * DAY; }).sort(byAt).forEach(function (s) {
      add({ key: 'd' + s.id, k: s.lane === 'publish' ? 'Goes out' : 'Due', title: s.title, sub: when(s.at) + ', ' + T.leftShort(s.at), p: s.p, violet: true, open: s.id });
    });
    // the next reminder
    var nz = T.nextNudge();
    if (nz && nz.when.getTime() - now < 3 * DAY) add({ key: 'n' + nz.item.id, k: 'Reminder', title: nz.item.title, sub: when(nz.when) + ', ' + nz.label, p: nz.item.p, violet: true, open: nz.item.id });
    // what waits on you
    var gs = T.tasks.filter(function (t) { return t.kind === 'gate' && t.status !== 'done' && t.owner === 'you'; });
    gs.forEach(function (x) { x._f = T.frees(x.id); });
    gs.sort(function (a, b) { return b._f - a._f; }).slice(0, 2).forEach(function (x) {
      add({ key: 'g' + x.id, k: 'Waits on you', title: x.title, sub: T.projectName(x.p) + (x._f ? ', frees ' + x._f : '') + (x.stalled ? ', waiting ' + x.stalled : ''), p: x.p, violet: true, open: x.id });
    });
    // what moved since yesterday
    var since = new Date(G.digest_since), fresh = G.moves.filter(function (m) { return new Date(m.last) >= since; });
    if (fresh.length) {
      var c = 0, per = {};
      fresh.forEach(function (m) { c += m.n; m.ps.forEach(function (p) { per[p] = (per[p] || 0) + 1; }); });
      var busiest = Object.keys(per).sort(function (a, b) { return T.recentCommits(b) - T.recentCommits(a); })[0];
      fresh.sort(function (a, b) { return b.n - a.n; });
      add({ key: 'moved', k: 'Moved', title: T.plural(c, 'commit') + ' since yesterday', sub: fresh[0].title + ', ' + T.ago(fresh[0].last), p: busiest || fresh[0].ps[0], lens: 'a:' + fresh[0].agent });
    }
    // the nearest fixed deadline
    var hard = SEED.schedule.filter(function (s) { return s.hard && s.committed && new Date(s.at).getTime() > now; }).sort(byAt)[0];
    if (hard) {
      var ready = hard.send ? hard.send.filter(function (y) { return y[1] && T.isDone(y[1]); }).length : 0;
      add({ key: 'h' + hard.id, k: 'Deadline', title: hard.title, sub: T.leftShort(hard.at) + ', ' + T.dm(hard.at) + (hard.send ? ', ' + ready + ' of ' + hard.send.length + ' ready' : ''), p: hard.p, violet: true, open: hard.id });
    }
    // the module the most projects lean on: what a fix there would reach
    var hub = K.nodes.filter(function (x) { return x.kind === 's'; }).sort(function (a, b) { return b.n - a.n; })[0];
    if (hub) {
      var users = hub.users.filter(function (u) { return u !== hub.home; });
      add({ key: 'hub', k: 'Most shared', title: hub.name, sub: 'used by ' + T.plural(users.length, 'project') + (hub.home ? ', lives in ' + hub.home.name : ''), mod: hub.key, lens: hub.key });
    }
    // the busiest project of the month, as a quiet good thing
    var top = K.projects.slice().sort(function (a, b) { return b.recent - a.recent; })[0];
    if (top && top.recent) add({ key: 'busy', k: 'Busiest this month', title: top.name, sub: T.plural(top.recent, 'commit') + ' in four weeks', p: top.id, lens: 'p:' + top.id });
    return q;
  }
  function next() {
    if (!K.on) return;
    if (!K.q.length || K.qi >= K.q.length - 1) { K.q = queue(); K.qi = -1; }
    K.qi++;
    show(K.q[K.qi] || null);
    clearTimeout(K.timer);
    K.timer = setTimeout(next, HOLD);
  }
  function show(it) {
    K.shown = it; K.shownAt = performance.now();
    if (!it) { card.hidden = true; return; }
    card.classList.remove('in');
    T.clear(card);
    card.appendChild(el('span', { class: 'sk-k' }, it.k));
    card.appendChild(el('span', { class: 'sk-t' }, it.title));
    card.appendChild(el('span', { class: 'sk-s' }, it.sub));
    if (K.visitor && it.url) card.appendChild(el('span', { class: 'sk-u' }, it.url.replace(/^https:\/\//, '') + ' ↗'));
    card.hidden = false;
    card.classList.toggle('calm', !it.violet);
    card.setAttribute('aria-label', it.k + ': ' + it.title + ', ' + it.sub);
    // always in the same place, the surface: in the bar between the clock and Ask on a wide screen, just above it on a phone
    var bar = T.$('#skyBar').getBoundingClientRect(), cw = card.offsetWidth, chh = card.offsetHeight, x, y;
    if (K.wide) { x = (K.W - cw) / 2; y = bar.bottom - chh - K.rem * 1.15; }
    else { x = Math.max(K.rem * 1.6, parseFloat(getComputedStyle(T.$('#skyBar')).paddingLeft) || 0); y = bar.top - chh - K.rem * 0.6; }
    card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px';
    card.classList.toggle('wide', K.wide);
    K.cardAt = [K.wide ? x + cw / 2 : x + K.rem * 0.4, y - K.rem * 0.5];
    requestAnimationFrame(function () { card.classList.add('in'); });
  }
  function rise(now) {
    // how far the current item's light has come up, and gone down again before the next
    if (!K.shown) return 0;
    var t = now - K.shownAt;
    if (reduce) return 1;
    return clamp(t / FADE, 0, 1) * clamp((HOLD - t) / FADE, 0, 1);
  }

  // ---------------------------------------------------------------- drawing
  function size() {
    K.W = window.innerWidth; K.H = window.innerHeight;
    K.dpr = T.pxr();
    if (K.W * K.H * K.dpr * K.dpr > 9e6) K.dpr = Math.max(1, Math.sqrt(9e6 / (K.W * K.H)));
    K.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    cv.width = Math.round(K.W * K.dpr); cv.height = Math.round(K.H * K.dpr);
    var bar = T.$('#skyBar');
    K.bar = bar ? bar.offsetHeight : K.rem * 5;
    host.setAttribute('data-mode', S.mode);
    g.setTransform(K.dpr, 0, 0, K.dpr, 0, 0);
    place(); dust();
    if (K.shown) show(K.shown);
  }
  function frame(now) {
    if (!K.on) return;
    K.raf = requestAnimationFrame(frame);
    if (document.hidden || now - K.last < (reduce ? 900 : 33)) return;
    K.last = now;
    draw(now);
  }
  // what is lit right now: the item that rose, a project or module under the pointer, or one tapped on glass
  function litSet(now) {
    var it = K.shown, L0 = rise(now), f = K.hover || K.sel, lit = {}, any = 0, violet = false;
    function light(p, v) { lit[p.key] = Math.max(lit[p.key] || 0, v); any = Math.max(any, v); }
    if (it && L0 > 0) {
      if (it.p && K.byId[it.p]) { light(K.byId[it.p], L0); violet = !!it.violet; }
      if (it.mod && K.byKey[it.mod]) K.byKey[it.mod].users.forEach(function (u) { light(u, L0); });
    }
    if (f) { violet = false; if (f.kind === 'p') light(f, 1); else f.users.forEach(function (u) { light(u, 1); }); }
    return { lit: lit, any: any, violet: violet, focus: f || (it && it.mod && K.byKey[it.mod]) || null };
  }
  function star4(x, y, r) {
    g.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.36 : r;
      if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
  }
  function draw(now) {
    var t = (now - K.t0) / 1000, grow = reduce ? 1 : clamp((now - K.born) / 2400, 0, 1);
    g.setTransform(K.dpr, 0, 0, K.dpr, 0, 0);
    g.clearRect(0, 0, K.W, K.H);
    // the whole sky drifts a few pixels over minutes: nothing on the panel stays put
    var dx = reduce ? 0 : Math.sin(t * TAU / 300) * 3, dy = reduce ? 0 : Math.cos(t * TAU / 420) * 2;
    if (K.dust) g.drawImage(K.dust, dx * 0.5, dy * 0.5, K.W, K.H);
    g.translate(dx, dy);
    var LS = litSet(now), lit = LS.lit, dim = 1 - 0.5 * LS.any, lw = Math.max(0.8, K.rem / 18);
    var litMods = {};
    // the constellations: each project's lines, bright with its recent work, tinted by who did it
    K.projects.forEach(function (p) {
      var L = lit[p.key] || 0, col = L && LS.violet ? mix(p.tint, VIO, L) : p.tint;
      var a = p.notes ? 0.07 : 0.06 + 0.3 * p.act;
      a = L ? a + (0.72 - a) * L : a * dim;
      g.strokeStyle = rgba(col, a); g.lineWidth = lw * (1 + 0.5 * L);
      g.setLineDash(p.notes ? [2, 4] : []);
      g.beginPath();
      p.tree.forEach(function (e) {
        var k = clamp(grow * 1.5 - e[2] * 0.05, 0, 1);
        if (k <= 0) return;
        g.moveTo(e[0].X, e[0].Y); g.lineTo(e[0].X + (e[1].X - e[0].X) * k, e[0].Y + (e[1].Y - e[0].Y) * k);
        if (L) litMods[e[1].key] = Math.max(litMods[e[1].key] || 0, L);
      });
      g.stroke();
    });
    g.setLineDash([]);
    if (LS.focus && LS.focus.kind !== 'p') litMods[LS.focus.key] = 1;
    // the modules: yours as four-point stars, libraries as dots, both sized by how many projects use them
    K.nodes.forEach(function (x) {
      if (x.kind === 'p') return;
      var L = litMods[x.key] || 0;
      var base = x.kind === 's' ? 0.9 : 0.5, a = (L ? base + (1 - base) * L : base * (0.55 + 0.45 * dim)) * clamp(grow * 2, 0, 1);
      g.fillStyle = rgba(L && LS.violet ? mix(INK, VIO, L * 0.6) : INK, a);
      if (x.kind === 's') {
        star4(x.X, x.Y, x.R * 1.7); g.fill();
        g.beginPath(); g.arc(x.X, x.Y, x.R * 0.55, 0, TAU); g.fill();
      } else { g.beginPath(); g.arc(x.X, x.Y, x.R, 0, TAU); g.fill(); }
    });
    // the projects: glowing with their last four weeks; a ring when they live in notes
    K.projects.forEach(function (p) {
      var L = lit[p.key] || 0, col = L && LS.violet ? mix(p.tint, VIO, L) : p.tint, gr = clamp(grow * 2, 0, 1);
      if (p.notes) {
        g.strokeStyle = rgba(INK, (0.32 + 0.5 * L) * gr); g.lineWidth = 1;
        g.beginPath(); g.arc(p.X, p.Y, p.R, 0, TAU); g.stroke();
        return;
      }
      if (p.recent) {
        var live = Date.now() - p.lastAt < 3 * 36e5, br = reduce || !live ? 1 : 0.8 + 0.2 * Math.sin(t * TAU / 5 + p.ph), rr = p.R * (2.6 + 1.4 * L) * br;
        var hg = g.createRadialGradient(p.X, p.Y, 0, p.X, p.Y, rr);
        hg.addColorStop(0, rgba(col, (0.24 + 0.3 * p.act + 0.2 * L) * gr * (T.breath ? T.breath(now) : 1))); hg.addColorStop(1, rgba(col, 0));
        g.fillStyle = hg; g.beginPath(); g.arc(p.X, p.Y, rr, 0, TAU); g.fill();
      }
      g.fillStyle = rgba(col, (p.recent ? 0.62 + 0.38 * p.act : 0.42) * (L ? 1 : 0.7 + 0.3 * dim) * gr);
      g.beginPath(); g.arc(p.X, p.Y, p.R, 0, TAU); g.fill();
    });
    // names: the ones placed for good, then the lit ones around them
    var gl = clamp((grow - 0.4) / 0.6, 0, 1);
    litLabels(lit, litMods, LS.focus);
    g.textBaseline = 'top'; g.textAlign = 'left';
    K.projects.forEach(function (p) {
      var L = lit[p.key] || 0;
      var lb = p.label || (L ? p.lit : null);
      if (!lb) return;
      var a = L ? 0.55 + 0.4 * L : (p.notes ? 0.2 : 0.24 + 0.46 * p.act) * (0.5 + 0.5 * dim);
      g.font = '500 ' + K.f1 + 'px "Archivo", ui-sans-serif, system-ui, sans-serif';
      g.fillStyle = rgba(L && LS.violet ? VIO : INK, a * gl);
      g.fillText(p.text, lb.x, lb.y);
    });
    K.nodes.forEach(function (x) {
      if (x.kind === 'p') return;
      var L = litMods[x.key] || 0;
      var lb = x.label || (L || LS.focus === x ? x.lit : null);
      if (!lb) return;
      var a = L ? 0.5 + 0.4 * L : 0.36 * (0.5 + 0.5 * dim);
      g.font = '400 ' + K.f2 + 'px "JetBrains Mono", ui-monospace, monospace';
      g.fillStyle = rgba(INK, a * gl);
      g.fillText(x.text, lb.x, lb.y);
      if (LS.focus === x) { g.fillStyle = rgba(INK, 0.62 * gl); g.fillText(counted(x).trim(), lb.x, lb.y + K.f2 * 1.3); }
    });
    // a thread from what rose to the surface up to its project
    var it = K.shown, L0 = rise(now), tgt = it && (it.p && K.byId[it.p] || it.mod && K.byKey[it.mod]);
    if (tgt && K.cardAt && L0 > 0.02) {
      var ex = K.cardAt[0] - dx, ey = K.cardAt[1] - dy, ang = Math.atan2(ey - tgt.Y, ex - tgt.X);
      var sx = tgt.X + Math.cos(ang) * (tgt.R + K.rem * 0.6), sy = tgt.Y + Math.sin(ang) * (tgt.R + K.rem * 0.6);
      var lg = g.createLinearGradient(sx, sy, ex, ey), vc = it.violet ? VIO : INK;
      lg.addColorStop(0, rgba(vc, 0.42 * L0)); lg.addColorStop(0.55, rgba(vc, 0.08 * L0)); lg.addColorStop(1, rgba(vc, 0));
      g.strokeStyle = lg; g.lineWidth = lw; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    }
  }
  // lit names that had no settled place: placed once each time what is lit changes, around everything already named
  function litLabels(lit, litMods, focus) {
    var key = Object.keys(lit).sort().join(',') + '|' + Object.keys(litMods).sort().join(',') + '|' + (focus ? focus.key : '');
    if (key === K.litKey) return;
    K.litKey = key;
    var saved = K.taken.length, sans = '500 ' + K.f1 + 'px "Archivo", ui-sans-serif, system-ui, sans-serif', mono = '400 ' + K.f2 + 'px "JetBrains Mono", ui-monospace, monospace';
    K.nodes.forEach(function (x) { x.lit = null; });
    var want = [];
    if (focus && !focus.label) want.push(focus);
    K.projects.forEach(function (p) { if (lit[p.key] && !p.label) want.push(p); });
    K.nodes.forEach(function (x) { if (x.kind !== 'p' && litMods[x.key] && !x.label && x !== focus) want.push(x); });
    want.sort(function (a, b) { return (a === focus ? -1 : 0) - (b === focus ? -1 : 0) || (a.kind === 'p' ? 0 : a.kind === 's' ? 1 : 2) - (b.kind === 'p' ? 0 : b.kind === 's' ? 1 : 2) || b.n - a.n; });
    want.forEach(function (x) { x.lit = K.put(x, x.text, x.kind === 'p' ? K.f1 : K.f2, x.kind === 'p' ? sans : mono); });
    K.taken.length = saved;
  }
  function counted(x) {
    var home = x.home, used = x.users.filter(function (u) { return u !== home; }).length;
    return '  used by ' + used + (home ? ', lives in ' + home.name : '');
  }
  function tick() {
    if (!K.on) return;
    var d = new Date();
    timeEl.textContent = T.hm(d);
    dateEl.textContent = T.DAY[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + T.MONL[d.getMonth()];
  }

  // ---------------------------------------------------------------- touching the sky
  function hitAt(x, y) {
    var best = null, bd = 1e9;
    K.nodes.forEach(function (n) {
      var d = Math.hypot(x - n.X, y - n.Y) - n.R;
      if (d < K.rem * 0.9 && d < bd) { bd = d; best = n; }
    });
    if (best) return best;
    K.projects.forEach(function (p) { var b = p.label && p.label.box; if (b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) best = p; });
    return best;
  }
  function lensFor(n) {
    if (n.kind === 'p') return 'p:' + n.id;
    var key = n.key;
    if (E.get(key)) return key;
    var u = n.users.slice().sort(function (a, b) { return b.recent - a.recent; })[0];
    return u ? 'p:' + u.id : null;
  }
  function leanInOn(n) {
    T.leanIn();
    var id = lensFor(n);
    if (!id) return;
    if (S.mode !== 'pano' && S.view !== 'canopy') T.setView('canopy');
    T.setLens(id);
    if (n.kind === 't' && !E.get(n.key)) T.toast(n.name + ' is used by ' + T.list(n.users.map(function (u) { return u.name; }), 4) + '.');
  }

  T.leanBack = function (auto) {
    if (K.on) return;
    if (T.closeAsk) T.closeAsk();
    if (T.closePop) T.closePop();
    if (T.closeNoteUi) T.closeNoteUi();
    K.on = true; K.auto = !!auto; K.born = performance.now(); K.t0 = K.t0 || K.born; K.sel = null; K.hover = null;
    S.lean = 'back';
    host.hidden = false;
    document.documentElement.classList.add('lean-back');
    if (!K.nodes.length) build();
    size();
    requestAnimationFrame(function () { host.classList.add('on'); });
    tick(); K.clock = setInterval(tick, 10000);
    K.q = []; K.qi = -1;
    clearTimeout(K.timer); K.timer = setTimeout(next, reduce ? 0 : 1600);
    K.raf = requestAnimationFrame(frame);
    if (!auto && !K.visitor) T.store.set('lean', 'back');
    if (!T.store.get('skyKey', false) && !K.visitor) { keyEl.hidden = false; T.store.set('skyKey', true); }
    host.classList.toggle('visitor', K.visitor);
    visEl.hidden = !K.visitor;
    if (K.visitor) { keyEl.hidden = true; T.$('#skyVisT').textContent = T.plural(K.projects.length, 'app') + ', each joined to the others through the modules it shares. Read-only.'; }
    T.emit('lean', 'back');
  };
  T.leanIn = function (quiet) {
    if (!K.on) return;
    K.on = false;
    S.lean = 'in';
    cancelAnimationFrame(K.raf); clearTimeout(K.timer); clearInterval(K.clock);
    host.classList.remove('on');
    document.documentElement.classList.remove('lean-back');
    setTimeout(function () { if (!K.on) { host.hidden = true; card.hidden = true; K.shown = null; } }, reduce ? 0 : 420);
    if (!K.auto && !quiet && !K.visitor) T.store.set('lean', 'in');
    K.auto = false;
    // leaving the free view puts your own sky back for next time
    if (K.visitor) { K.visitor = false; K.nodes = []; K.aspect = 0; K.dust = null; setTimeout(function () { if (!K.on) { host.classList.remove('visitor'); visEl.hidden = true; } }, reduce ? 0 : 420); }
    T.emit('lean', 'in');
    if (T.canopySize) T.canopySize();
  };
  T.isLeanBack = function () { return K.on; };
  T.isVisitor = function () { return K.on && K.visitor; };
  T.visitorView = function (on) {
    if (!on) { if (K.visitor) T.leanIn(); return; }
    if (K.on) T.leanIn(true);
    var go = function () { K.visitor = true; K.nodes = []; K.aspect = 0; K.dust = null; T.leanBack(false); };
    if (host.hidden) go(); else setTimeout(go, reduce ? 0 : 440);
  };
  T.leanBackAuto = function () { return K.on && K.auto; };
  T.skyNext = function () { next(); };   // for tests: move to the next item now
  T.skyProbe = function () { return K.nodes.map(function (x) { return { key: x.key, kind: x.kind, x: x.X, y: x.Y, R: x.R, n: x.n, users: x.users.length, mods: x.mods.length }; }); };

  T.initSky = function () {
    host = T.$('#sky'); cv = T.$('#cvSky'); g = cv.getContext('2d'); card = T.$('#skyCard'); timeEl = T.$('#skyT'); dateEl = T.$('#skyD'); visEl = T.$('#skyVis');
    T.$('#skyVisX').addEventListener('click', function () { T.leanIn(); });
    if ((location.hash || '') === '#visitor') setTimeout(function () { T.visitorView(true); }, 80);
    hint = T.$('#skyHint'); keyEl = T.$('#skyKeyBox');
    cv.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse') return;
      var n = hitAt(ev.clientX, ev.clientY);
      if (n !== K.hover) { K.hover = n; cv.style.cursor = n ? 'pointer' : 'default'; }
    });
    cv.addEventListener('pointerleave', function () { K.hover = null; });
    cv.addEventListener('click', function (ev) {
      var n = hitAt(ev.clientX, ev.clientY);
      // a visitor stays in the sky: a star brings its app, or its module, to the surface
      if (K.visitor) {
        if (n) { K.sel = n; show(n.kind === 'p' ? appItem(n) : moduleItem(n)); clearTimeout(K.timer); K.timer = setTimeout(next, HOLD * 1.6); }
        else K.sel = null;
        return;
      }
      // with a mouse the pointer already lit it, so a click goes in; on glass the first tap lights it and the second goes in
      if (n && (ev.pointerType === 'mouse' || K.sel === n)) { K.sel = null; leanInOn(n); return; }
      if (n) { K.sel = n; return; }
      if (K.sel) { K.sel = null; return; }
      T.leanIn();
    });
    card.addEventListener('click', function () {
      var it = K.shown;
      if (K.visitor) { if (it && it.url) window.open(it.url, '_blank', 'noopener'); return; }
      T.leanIn();
      if (!it) return;
      if (it.open) setTimeout(function () { T.openTaskAt(it.open, window.innerWidth / 2, window.innerHeight * 0.3); }, 60);
      else if (it.lens) T.setLens(it.lens);
    });
    T.$('#skyIn').addEventListener('click', function () { T.leanIn(); });
    T.$('#skyAsk').addEventListener('click', function () { T.openAsk(''); });
    T.$('#skyKey').addEventListener('click', function () { keyEl.hidden = !keyEl.hidden; });
    T.$('#skyKeyX').addEventListener('click', function () { keyEl.hidden = true; });
    window.addEventListener('resize', function () { if (K.on) size(); });
  };
})();

/* look: the colour everything sits on, the sunbeam, the torch, and your own name and logo.
   The sunbeam is light through a window that follows the sun across your day: from the left in the morning,
   overhead at noon, from the right in the evening, gone at night. Each mote of dust in it is a commit from the last
   seven days of the scan, tinted radium for yours and cyan for an agent's. The torch is a soft light around the
   pointer; names the chord had no room for show inside it. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, el = T.el;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) { var x = Math.floor(seed * 2147483646) + 1; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }

  // ---------------------------------------------------------------- the field
  T.FIELDS = [
    ['#000000', 'Black', 'True black. On an OLED panel these pixels are off: the deepest contrast, and the least power.'],
    ['#06090f', 'Ink', 'A blue-black, like a clear night.'],
    ['#0f1012', 'Graphite', 'A neutral dark grey, for LCD panels, where black shows as grey anyway.'],
    ['#110b14', 'Aubergine', 'A violet-black that sits with the violet of what needs you.'],
    ['#070f0c', 'Forest', 'A green-black.'],
    ['#120d09', 'Umber', 'A warm brown-black, easy in the evening.']
  ];
  function hexRgb(h) { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbHex(c) { return '#' + c.map(function (v) { return ('0' + clamp(Math.round(v), 0, 255).toString(16)).slice(-2); }).join(''); }
  function lift(c, k) { return c.map(function (v) { return v + (255 - v) * k; }); }
  // the ink is light, so the field stays dark: a colour lighter than 14% is darkened, keeping its hue
  function keepDark(c) {
    var mx = Math.max(c[0], c[1], c[2]) / 255, mn = Math.min(c[0], c[1], c[2]) / 255, l = (mx + mn) / 2;
    return l <= 0.14 ? { c: c, clamped: false } : { c: c.map(function (v) { return v * 0.14 / l; }), clamped: true };
  }
  T.field = [0, 0, 0];
  T.fieldA = function (a) { return 'rgba(' + T.field.map(Math.round).join(',') + ',' + a + ')'; };
  T.fieldHex = function () { return rgbHex(T.field); };
  T.setField = function (hex, quiet) {
    var kd = keepDark(hexRgb(hex)), c = kd.c;
    T.field = c;
    root.style.setProperty('--field', rgbHex(c));
    root.style.setProperty('--field-rgb', c.map(Math.round).join(','));
    root.style.setProperty('--panel-rgb', lift(c, 0.028).map(Math.round).join(','));
    root.style.setProperty('--raised', rgbHex(lift(c, 0.045)));
    root.style.setProperty('--lift', rgbHex(lift(c, 0.075)));
    root.style.setProperty('--lift-2', rgbHex(lift(c, 0.105)));
    if (!quiet) { T.store.set('field', rgbHex(c)); if (T.canopyRedraw) T.canopyRedraw(); T.emit('field', rgbHex(c)); }
    return kd.clamped;
  };

  // ---------------------------------------------------------------- the sunbeam
  var B = { on: false, cv: null, g: null, motes: [], raf: 0, last: 0, W: 0, H: 0, dpr: 1, sprite: null, beam: null, beamAt: 0 };
  // ---------------------------------------------------------------- the ceiling: where the sun and the moon are
  // The room is not a black box: the light tells you, without saying so, whether the sun is up, the moon is out or
  // the sky is only stars — and, when you let it ask, what the weather is. From your clock alone the sun is placed
  // by the hour; with a place set (Settings → Display → Weather) the sun and moon are placed by the real sky.
  var WX = { on: false, lat: null, lon: null, place: '', last: null, timer: 0 };
  (function () { var w = T.store.get('wx', null); if (w) { WX.on = !!w.on; WX.lat = w.lat; WX.lon = w.lon; WX.place = w.place || ''; } WX.last = T.store.get('wxLast', null); })();
  function sunAlt(d) {
    if (WX.lat == null) { var h = d.getHours() + d.getMinutes() / 60, t = (h - 6) / 12.5; return { t: t < 0 || t > 1 ? null : t, alt: Math.sin(Math.PI * Math.max(-0.5, Math.min(1.5, t))), fromClock: true }; }
    // the standard low-precision solar position: declination from the day of the year, the hour angle from UTC and longitude
    var J = (d.getTime() / 864e5) - 10957.5, g = (357.529 + 0.98560028 * J) * Math.PI / 180, q = 280.459 + 0.98564736 * J;
    var L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180, e = (23.439 - 0.00000036 * J) * Math.PI / 180;
    var dec = Math.asin(Math.sin(e) * Math.sin(L)), RA = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    var GMST = (18.697374558 + 24.06570982441908 * J) % 24, lst = ((GMST + WX.lon / 15) % 24 + 24) % 24, H = (lst * 15 * Math.PI / 180) - RA;
    var lat = WX.lat * Math.PI / 180, alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
    // t: where in the arc of the day, 0 rising and 1 setting, from the hour angle
    var hh = ((H + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;   // -π..π, 0 at noon
    return { t: alt > 0 ? 0.5 + hh / Math.PI * 0.5 : null, alt: Math.sin(alt), H: hh, fromClock: false };
  }
  function moonNow(d, sun) {
    // phase from a known new moon; where it stands, from the sun's hour angle: the moon trails the sun by its age
    var age = ((d.getTime() - 947182440000) / 864e5) % 29.530588853, phase = age / 29.530588853;
    var illum = (1 - Math.cos(2 * Math.PI * phase)) / 2;
    var sH = sun.H != null ? sun.H : (d.getHours() + d.getMinutes() / 60 - 12) / 12 * Math.PI;
    var mH = sH - phase * 2 * Math.PI; mH = ((mH + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    return { phase: phase, illum: illum, alt: Math.cos(mH), up: Math.abs(mH) < Math.PI / 2, t: 0.5 + mH / Math.PI * 0.5 };
  }
  T.ceiling = function () {
    var d = new Date(), sun = sunAlt(d), moon = moonNow(d, sun), w = WX.on && WX.last && Date.now() - WX.last.at < 3 * 3600e3 ? WX.last : null;
    var clouds = w ? (w.clouds || 0) / 100 : 0, wet = w && w.code >= 51;
    var kind = sun.alt > 0 ? (clouds > 0.8 ? 'overcast' : 'sun') : moon.up && moon.illum > 0.08 ? (clouds > 0.8 ? 'overcast' : 'moon') : 'stars';
    return { sun: sun, moon: moon, clouds: clouds, wet: !!wet, weather: w, kind: kind, night: sun.alt <= 0 };
  };
  function sunNow() { var c = T.ceiling(); return c.sun.t; }
  T.sunNow = sunNow;
  // weather: asked of open-meteo.com with your place only, no key, no account — a watched object, off unless you turn it on
  var WXK = { 0: ['clear', 'Clear'], 1: ['clear', 'Mostly clear'], 2: ['part', 'Partly cloudy'], 3: ['cloud', 'Overcast'], 45: ['fog', 'Fog'], 48: ['fog', 'Rime fog'], 51: ['drizzle', 'Drizzle'], 53: ['drizzle', 'Drizzle'], 55: ['drizzle', 'Heavy drizzle'],
    56: ['drizzle', 'Freezing drizzle'], 57: ['drizzle', 'Freezing drizzle'], 61: ['rain', 'Light rain'], 63: ['rain', 'Rain'], 65: ['rain', 'Heavy rain'], 66: ['rain', 'Freezing rain'], 67: ['rain', 'Freezing rain'], 71: ['snow', 'Light snow'], 73: ['snow', 'Snow'], 75: ['snow', 'Heavy snow'], 77: ['snow', 'Snow grains'],
    80: ['rain', 'Showers'], 81: ['rain', 'Showers'], 82: ['rain', 'Violent showers'], 85: ['snow', 'Snow showers'], 86: ['snow', 'Snow showers'], 95: ['storm', 'Thunderstorm'], 96: ['storm', 'Thunderstorm, hail'], 99: ['storm', 'Thunderstorm, hail'] };
  var GLYPH = {
    sun: '<circle cx="12" cy="12" r="3.6"/><path d="M12 3v2.4M12 18.6V21M21 12h-2.4M5.4 12H3M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7M18.4 18.4l-1.7-1.7M7.3 7.3L5.6 5.6"/>',
    moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4 7 7 0 0 1-5-15.4z"/>',
    part: '<circle cx="8.5" cy="9" r="3"/><path d="M8.5 3.5v1.6M3 9h1.6M4.6 5.1l1.1 1.1"/><path d="M9 19.5h8.6a3.2 3.2 0 0 0 .4-6.4 4.6 4.6 0 0 0-8.8-1.2A3.8 3.8 0 0 0 9 19.5z"/>',
    cloud: '<path d="M7 18.5h10.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6-1.3A4.1 4.1 0 0 0 7 18.5z"/>',
    fog: '<path d="M4 10h16M6 14h12M8 18h8"/>',
    drizzle: '<path d="M7 14.5h10.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6-1.3A4.1 4.1 0 0 0 7 14.5z"/><path d="M9 17.5v1.5M12.5 17.5v1.5M16 17.5v1.5"/>',
    rain: '<path d="M7 14h10.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6-1.3A4.1 4.1 0 0 0 7 14z"/><path d="M9.5 16.5l-1 3.5M13 16.5l-1 3.5M16.5 16.5l-1 3.5"/>',
    snow: '<path d="M7 14h10.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6-1.3A4.1 4.1 0 0 0 7 14z"/><path d="M9 17.5h.01M12.5 19.5h.01M16 17.5h.01M12.5 16.5h.01" stroke-width="2"/>',
    storm: '<path d="M7 13.5h10.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6-1.3A4.1 4.1 0 0 0 7 13.5z"/><path d="M12.5 13.5l-2 4h3l-2 4"/>'
  };
  T.wxGlyph = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (GLYPH[k] || GLYPH.cloud) + '</svg>'; };
  function wxSave() { T.store.set('wx', { on: WX.on, lat: WX.lat, lon: WX.lon, place: WX.place }); }
  function wxPaint() {
    var host = T.$('#wx'); if (!host) return;
    var w = WX.on && WX.last ? WX.last : null;
    host.hidden = !w;
    if (!w) return;
    var k = WXK[w.code] || ['cloud', 'Cloud'], glyph = k[0] === 'clear' ? (w.isDay ? 'sun' : 'moon') : k[0];
    host.innerHTML = T.wxGlyph(glyph) + '<b>' + Math.round(w.temp) + '°</b>';
    host.title = k[1] + ', ' + Math.round(w.temp) + '°C, ' + w.clouds + '% cloud, at ' + (WX.place || 'your place') + ' — asked of open-meteo.com ' + T.ago(w.at) + ' ago';
    if (B.on) drawBeamImage();
    if (T.canopyStars) T.canopyStars();
  }
  function wxFetch() {
    if (!WX.on || WX.lat == null || typeof fetch !== 'function') return;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + WX.lat + '&longitude=' + WX.lon + '&current=temperature_2m,weather_code,cloud_cover,is_day&timezone=auto')
      .then(function (r) { return r.json(); }).then(function (j) {
        var c = j && j.current; if (!c) return;
        WX.last = { at: Date.now(), temp: c.temperature_2m, code: c.weather_code, clouds: c.cloud_cover, isDay: c.is_day === 1 };
        T.store.set('wxLast', WX.last); wxPaint();
      }).catch(function () {});
  }
  function wxSchedule() { clearInterval(WX.timer); WX.timer = 0; if (WX.on && WX.lat != null) { wxFetch(); WX.timer = setInterval(wxFetch, 30 * 60 * 1000); } }
  T.weather = function () { return { on: WX.on, place: WX.place, lat: WX.lat, lon: WX.lon, last: WX.last }; };
  T.setWeather = function (on) { WX.on = !!on; wxSave(); wxSchedule(); wxPaint(); };
  // a place name becomes a latitude and longitude once, through open-meteo's geocoder; only the coordinates are kept
  T.setWeatherPlace = function (name) {
    WX.place = String(name || '').trim(); wxSave();
    clearTimeout(WX.geo);
    if (!WX.place || typeof fetch !== 'function') { WX.lat = WX.lon = null; wxSave(); wxPaint(); return; }
    WX.geo = setTimeout(function () {
      fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(WX.place) + '&count=1&language=en&format=json')
        .then(function (r) { return r.json(); }).then(function (j) {
          var hit = j && j.results && j.results[0]; if (!hit) return;
          WX.lat = hit.latitude; WX.lon = hit.longitude; WX.place = hit.name + (hit.country_code ? ', ' + hit.country_code : ''); wxSave(); wxSchedule(); T.emit('weather');
        }).catch(function () {});
    }, 700);
  };
  T.initWeather = function () { wxPaint(); wxSchedule(); };
  function sprite() {
    var s = document.createElement('canvas'), n = 32, x = s.getContext('2d');
    s.width = s.height = n;
    var gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, n, n);
    return s;
  }
  function seed() {
    // the last seven days of the scan, one mote a commit, the newest nine hundred at most
    var r = rng(0.3131), list = [];
    G.days.slice(-7).forEach(function (row) {
      for (var i = 0; i < row[1]; i++) list.push(true);
      for (var j = 0; j < row[2] + row[3] + row[4]; j++) list.push(false);
    });
    B.count = list.length;
    B.motes = list.slice(-900).map(function (you) {
      return { x: r(), y: r(), vx: (r() - 0.5) * 0.004, vy: (r() - 0.5) * 0.004, s: 0.6 + r() * 1.1, you: you, ph: r() * 6.283 };
    });
  }
  function beamGeom() {
    var c = T.ceiling(), W = B.W, H = B.H, t, col, a, gain = T.store.get('beamGain', 1) || 1, base = (S.mode === 'pano' ? 0.035 : 0.07) * gain;
    if (c.kind === 'sun' || (c.kind === 'overcast' && !c.night)) {
      t = c.sun.t; if (t == null) return null;
      var low = 1 - Math.sin(Math.PI * t);                                   // the lower the sun, the warmer the light
      col = [255, 236 - 46 * low, 214 - 96 * low]; a = base * (0.75 + 0.25 * low);
    } else if (c.kind === 'moon' || (c.kind === 'overcast' && c.moon.up)) {
      t = c.moon.t; col = [196, 212, 255]; a = base * 0.5 * (0.3 + 0.7 * c.moon.illum);   // moonlight: cool, and as bright as the moon is full
    } else return null;                                                      // stars only: no shafts, the motes drift unlit
    var ang = (0.5 - t) * 1.25;                                              // slanting right in the morning, left in the evening
    var cx = W * (0.5 - 0.22 * Math.sin(ang)), cy = H * 0.5, dx = Math.sin(ang), dy = Math.cos(ang), w = Math.max(W, H) * 0.16;
    // cloud takes the shafts apart: under an overcast sky what is left is a faint, even glow
    return { t: t, ang: ang, col: col, cx: cx, cy: cy, dx: dx, dy: dy, w: w, a: a * (1 - 0.8 * c.clouds), clouds: c.clouds, kind: c.kind, moon: c.kind === 'moon' };
  }
  // the light is several layers of shafts, each drawn once and then moved on its own: one layer sways while another
  // brightens, a gap opens here as one closes there, the way foliage never moves as one piece
  function drawBeamImage() {
    var bm = B.beam = beamGeom();
    B.beamAt = Date.now(); B.layers = [];
    if (!bm) { B.beamImg = null; return; }
    var L = Math.hypot(B.W, B.H) * 1.6, nx = -bm.dy, ny = bm.dx, cs = bm.col.join(',');
    var r = rng(0.17 + (new Date().getDate() % 7) * 0.11), span = bm.w * 4.2, loose = bm.moon ? 1.6 : 1;
    if (bm.kind === 'overcast') {
      var c0 = document.createElement('canvas'); c0.width = Math.round(B.W * B.dpr); c0.height = Math.round(B.H * B.dpr);
      var x0 = c0.getContext('2d'); x0.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
      var go = x0.createLinearGradient(bm.cx - nx * bm.w * 3, bm.cy - ny * bm.w * 3, bm.cx + nx * bm.w * 3, bm.cy + ny * bm.w * 3);
      go.addColorStop(0, 'rgba(' + cs + ',0)'); go.addColorStop(0.5, 'rgba(' + cs + ',' + (bm.a * 1.5) + ')'); go.addColorStop(1, 'rgba(' + cs + ',0)');
      x0.fillStyle = go; x0.fillRect(0, 0, B.W, B.H);
      B.pad = 0; B.layers.push({ img: c0, ph: 0, sp: 0.02, swing: 0, amp: 0.3 }); return;
    }
    var NL = 4, groups = []; for (var k = 0; k < NL; k++) groups.push([]);
    var cur = -span, i = 0;
    while (cur < span) {
      var w = bm.w * (0.06 + r() * 0.4), gap = bm.w * (0.1 + r() * 0.6) * loose;
      groups[i++ % NL].push({ o: cur + w, w: w, a: bm.a * (0.5 + r() * 0.9), lean: (r() - 0.5) * 0.05 });
      cur += w * 2 + gap;
    }
    groups.forEach(function (shafts, gi) {
      var PAD = B.pad = Math.round(Math.max(B.W, B.H) * 0.14);
      var c = document.createElement('canvas'); c.width = Math.round((B.W + PAD * 2) * B.dpr); c.height = Math.round((B.H + PAD * 2) * B.dpr);
      var x = c.getContext('2d'); x.setTransform(B.dpr, 0, 0, B.dpr, PAD * B.dpr, PAD * B.dpr);
      shafts.forEach(function (sh) {
        var ox = bm.cx + nx * sh.o, oy = bm.cy + ny * sh.o, dx = bm.dx + nx * sh.lean, dy = bm.dy + ny * sh.lean;
        var gx = x.createLinearGradient(ox - nx * sh.w, oy - ny * sh.w, ox + nx * sh.w, oy + ny * sh.w);
        gx.addColorStop(0, 'rgba(' + cs + ',0)'); gx.addColorStop(0.3, 'rgba(' + cs + ',' + sh.a + ')'); gx.addColorStop(0.5, 'rgba(' + cs + ',' + (sh.a * 1.3) + ')');
        gx.addColorStop(0.7, 'rgba(' + cs + ',' + sh.a + ')'); gx.addColorStop(1, 'rgba(' + cs + ',0)');
        x.fillStyle = gx; x.beginPath();
        x.moveTo(ox - dx * L - nx * sh.w, oy - dy * L - ny * sh.w); x.lineTo(ox - dx * L + nx * sh.w, oy - dy * L + ny * sh.w);
        x.lineTo(ox + dx * L + nx * sh.w * 1.5, oy + dy * L + ny * sh.w * 1.5); x.lineTo(ox + dx * L - nx * sh.w * 1.5, oy + dy * L - ny * sh.w * 1.5);
        x.closePath(); x.fill();
      });
      // brightest where the light comes in, fading across the room
      x.globalCompositeOperation = 'destination-in';
      var ga = x.createLinearGradient(bm.cx - bm.dx * B.H * 0.7, bm.cy - bm.dy * B.H * 0.7, bm.cx + bm.dx * B.H * 0.7, bm.cy + bm.dy * B.H * 0.7);
      ga.addColorStop(0, 'rgba(0,0,0,1)'); ga.addColorStop(1, 'rgba(0,0,0,.2)');
      x.fillStyle = ga; x.fillRect(-PAD, -PAD, B.W + PAD * 2, B.H + PAD * 2);
      // this layer's own leaves
      x.globalCompositeOperation = 'destination-out';
      for (var j = 0; j < 9; j++) {
        var px = -PAD + r() * (B.W + PAD * 2), py = -PAD + r() * (B.H + PAD * 2), rr = Math.max(B.W, B.H) * (0.03 + r() * 0.09);
        var gl = x.createRadialGradient(px, py, 0, px, py, rr);
        gl.addColorStop(0, 'rgba(0,0,0,' + (0.55 + r() * 0.4) + ')'); gl.addColorStop(0.6, 'rgba(0,0,0,' + (0.2 + r() * 0.3) + ')'); gl.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = gl; x.beginPath(); x.ellipse(px, py, rr * (0.6 + r() * 0.8), rr, r() * 3.14, 0, 6.283); x.fill();
      }
      // each layer has its own tempo: how fast it sways, how far, how much it flickers and how it breathes in size
      B.layers.push({ img: c, ph: r() * 6.283, sp: 0.05 + r() * 0.09, swing: bm.w * (0.1 + r() * 0.25) * (gi % 2 ? 1 : -1), amp: 0.25 + r() * 0.35, fl: 0.6 + r() * 1.4, grow: 0.01 + r() * 0.025 });
    });
    B.beamImg = B.layers.length ? true : null;
  }
  function beamSize() {
    if (!B.cv) return;
    B.W = Math.max(1, window.innerWidth); B.H = Math.max(1, window.innerHeight);
    B.dpr = Math.min(2, window.devicePixelRatio || 1);
    if (B.W * B.H * B.dpr * B.dpr > 6e6) B.dpr = Math.max(1, Math.sqrt(6e6 / (B.W * B.H)));
    B.cv.width = Math.round(B.W * B.dpr); B.cv.height = Math.round(B.H * B.dpr);
    drawBeamImage();
  }
  function beamFrame(now) {
    if (!B.on) return;
    B.raf = requestAnimationFrame(beamFrame);
    if (document.hidden || S.lean === 'back' || (S.mode !== 'pano' && S.view !== 'canopy') || now - B.last < (reduce ? 1000 : 33)) return;
    var dt = Math.min(0.1, (now - (B.last || now)) / 1000) || 0.033;
    B.last = now;
    if (Date.now() - B.beamAt > 60000) drawBeamImage();          // the sun and the moon move: redraw the light once a minute
    var g = B.g, W = B.W, H = B.H, bm = B.beam;
    g.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (B.layers && B.layers.length) {
      // the light is alive: each layer sways on its own tempo, flickers as leaves cross it, swells and thins; the
      // whole may breathe at a resting pace, six to the minute
      var t = now / 1000, move = T.store.get('beamMove', true) && !reduce, breathe = T.breath(now);
      var nx0 = bm ? -bm.dy : 0, ny0 = bm ? bm.dx : 0, cxp = B.W * B.dpr / 2, cyp = B.H * B.dpr / 2;
      B.layers.forEach(function (ly) {
        var sway = move ? Math.sin(t * ly.sp + ly.ph) * ly.swing + Math.sin(t * ly.sp * 0.37 + ly.ph * 2) * ly.swing * 0.5 : 0;
        // brightness: a slow swell with a quicker, smaller shimmer on top, never dropping out entirely
        var bright = move ? 1 - ly.amp * (0.5 + 0.5 * Math.sin(t * ly.sp * 1.7 + ly.ph)) - 0.08 * Math.sin(t * ly.fl * 2.1 + ly.ph) * Math.sin(t * ly.fl * 0.9) : 1;
        var grow = move ? 1 + ly.grow * Math.sin(t * ly.sp * 0.8 + ly.ph + 1) : 1;
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.max(0, Math.min(1, bright * breathe));
        g.translate(cxp + nx0 * sway * B.dpr, cyp + ny0 * sway * B.dpr); g.rotate(move ? Math.sin(t * ly.sp * 0.5 + ly.ph) * 0.01 : 0); g.scale(grow, grow); g.translate(-cxp, -cyp);
        g.drawImage(ly.img, -(B.pad || 0) * B.dpr, -(B.pad || 0) * B.dpr); g.restore();
      });
      g.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
    }
    g.globalCompositeOperation = 'lighter';
    var nx = bm ? -bm.dy : 0, ny = bm ? bm.dx : 0;
    B.motes.forEach(function (m) {
      if (!reduce) {
        m.vx += (Math.random() - 0.5) * 0.0009 * dt * 30; m.vy += (Math.random() - 0.5) * 0.0009 * dt * 30 - 0.00004;   // drift, and warm air rising
        m.vx *= 0.985; m.vy *= 0.985;
        m.x += m.vx * dt; m.y += m.vy * dt;
        if (m.x < -0.02) m.x += 1.04; if (m.x > 1.02) m.x -= 1.04; if (m.y < -0.02) m.y += 1.04; if (m.y > 1.02) m.y -= 1.04;
      }
      var px = m.x * W, py = m.y * H, lit = 0.06;
      if (bm) { var d = ((px - bm.cx) * nx + (py - bm.cy) * ny) / bm.w; lit = 0.06 + Math.exp(-d * d * 3.2); }   // a mote shows when it crosses the light
      var a = clamp(lit * (S.mode === 'pano' ? 0.55 : 0.75), 0, 1), sz = m.s * 3.2 * (B.W > 3000 ? 1.4 : 1);
      g.globalAlpha = a;
      g.drawImage(m.you ? B.spriteYou : B.spriteAgent, px - sz, py - sz, sz * 2, sz * 2);
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function tinted(col) {
    var s = sprite(), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = s.width;
    x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgb(' + col.join(',') + ')'; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  T.setBeam = function (on, quiet) {
    B.on = !!on;
    if (!quiet) T.store.set('beam', B.on);
    if (!B.cv) return;
    B.cv.hidden = !B.on;
    cancelAnimationFrame(B.raf);
    if (B.on) {
      if (!B.motes.length) seed();
      if (!B.spriteYou) { B.spriteYou = tinted([214, 244, 186]); B.spriteAgent = tinted([186, 238, 255]); }
      beamSize(); B.last = 0; B.raf = requestAnimationFrame(beamFrame);
    }
  };
  T.beamOn = function () { return B.on; };
  // the breath: one slow swell every ten seconds — six to the minute, a resting rate — that every glow on the page
  // shares when it is on: the light, the stars, the sky's halos, the marks that glow in the wings
  var BR = { on: T.store.get('beamBreathe', false), raf: 0, last: 0 };
  T.breath = function (now) { if (!BR.on || reduce) return 1; var t = (now || performance.now()) / 1000; return 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI / 10)); };
  function breathFrame(now) {
    if (!BR.on) return;
    BR.raf = requestAnimationFrame(breathFrame);
    if (document.hidden || now - BR.last < 100) return;
    BR.last = now;
    document.documentElement.style.setProperty('--breath', T.breath(now).toFixed(3));
    if (T.canopyStarsAlpha) T.canopyStarsAlpha(T.breath(now));
  }
  T.setBreathe = function (on) {
    BR.on = !!on; T.store.set('beamBreathe', BR.on); cancelAnimationFrame(BR.raf);
    if (BR.on) BR.raf = requestAnimationFrame(breathFrame); else { document.documentElement.style.removeProperty('--breath'); if (T.canopyStarsAlpha) T.canopyStarsAlpha(1); }
  };
  T.setBeamGain = function (v) { T.store.set('beamGain', Math.max(0.25, Math.min(4, +v || 1))); if (B.on) drawBeamImage(); };
  T.beamResize = function () { if (B.on) beamSize(); };
  T.beamInfo = function () {
    var n = 0;
    G.days.slice(-7).forEach(function (row) { n += row[1] + row[2] + row[3] + row[4]; });
    return { count: n, shown: Math.min(n, 900), sun: sunNow() };
  };

  // ---------------------------------------------------------------- the torch
  var TO = { on: true, el: null, x: 0, y: 0, tx: 0, ty: 0, raf: 0, shown: false, r: 0 };
  function torchStep() {
    TO.raf = 0;
    var k = reduce ? 1 : 0.24;
    TO.x += (TO.tx - TO.x) * k; TO.y += (TO.ty - TO.y) * k;
    TO.el.style.transform = 'translate3d(' + TO.x.toFixed(1) + 'px,' + TO.y.toFixed(1) + 'px,0)';
    T.torch = TO.shown && TO.on ? { x: TO.x, y: TO.y, r: TO.r } : null;
    if (T.canopyTorch) T.canopyTorch();
    if (Math.abs(TO.tx - TO.x) + Math.abs(TO.ty - TO.y) > 0.6) TO.raf = requestAnimationFrame(torchStep);
  }
  function torchMove(ev) {
    if (!TO.on || ev.pointerType !== 'mouse') return;
    TO.tx = ev.clientX; TO.ty = ev.clientY;
    if (!TO.shown) { TO.x = TO.tx; TO.y = TO.ty; TO.shown = true; TO.el.classList.add('on'); }
    if (!TO.raf) TO.raf = requestAnimationFrame(torchStep);
  }
  function torchHide() { TO.shown = false; T.torch = null; if (TO.el) TO.el.classList.remove('on'); if (T.canopyTorch) T.canopyTorch(); }
  T.setTorch = function (on, quiet) {
    TO.on = !!on;
    if (!quiet) T.store.set('torch', TO.on);
    if (!TO.on) torchHide();
  };
  T.torchOn = function () { return TO.on; };

  // ---------------------------------------------------------------- your own name and logo
  T.brand = T.store.get('brand', null) || { name: '', logo: '' };
  T.brandName = function () { return String(T.brand.name || '').trim() || 'Orrery'; };
  T.applyBrand = function () {
    var name = T.brandName(), host = T.$('#top .brand'), svg = host && host.querySelector('svg'), img = host && host.querySelector('img.brand-logo');
    T.$$('.wm').forEach(function (n) { n.textContent = name; });
    if (host) {
      if (T.brand.logo) {
        if (!img) { img = el('img', { class: 'brand-logo', alt: '' }); host.insertBefore(img, host.firstChild); }
        img.src = T.brand.logo;
        if (svg) svg.style.display = 'none';
      } else { if (img) img.remove(); if (svg) svg.style.display = ''; }
    }
    document.title = name;
    T.$$('[data-brand]').forEach(function (n) {
      var tpl = n.getAttribute('data-brand');
      if (n.hasAttribute('data-brand-attr')) n.setAttribute(n.getAttribute('data-brand-attr'), tpl.replace('{name}', name));
      else n.textContent = tpl.replace('{name}', name);
    });
    T.emit('brand', name);
  };
  T.setBrand = function (b) {
    T.brand = { name: b.name != null ? String(b.name).slice(0, 40) : T.brand.name, logo: b.logo != null ? b.logo : T.brand.logo };
    T.store.set('brand', T.brand);
    T.applyBrand();
  };

  T.initLook = function () {
    T.setField(T.store.get('field', '#000000'), true);
    B.cv = T.$('#cvBeam');
    if (B.cv) { B.g = B.cv.getContext('2d'); window.addEventListener('resize', function () { if (B.on) beamSize(); }); }
    T.setBeam(T.store.get('beam', false), true);
    T.initWeather();
    if (BR.on) T.setBreathe(true);
    TO.el = T.$('#torch');
    TO.r = (parseFloat(getComputedStyle(root).fontSize) || 16) * 9;
    window.addEventListener('pointermove', torchMove, { passive: true });
    document.addEventListener('pointerleave', torchHide);
    window.addEventListener('blur', torchHide);
    document.documentElement.addEventListener('mouseleave', torchHide);
    T.setTorch(T.store.get('torch', true), true);
    T.on('mode', function () { TO.r = (parseFloat(getComputedStyle(root).fontSize) || 16) * 9; if (B.on) beamSize(); });
    T.applyBrand();
  };
})();

/* settings: one place for everything you can change, moved through like a console menu.
   Arrows or a controller's pad move between rows, left and right change a value, Enter or A acts, Escape or B goes
   back, Q and E or the bumpers change section. A mouse and touch work as you would expect. */
(function () {
  'use strict';
  var T = window.T, S = T.S, el = T.el;
  var X = { open: false, tab: 0, focus: 0, rows: [], ret: null, pad: { raf: 0, held: {}, next: {}, on: false } };
  var box, tabsEl, listEl, sideEl, bodyEl, hiEl, padHint;

  function C() { return T.canopy; }
  function store(k, d) { return T.store.get(k, d); }
  function modelStatus() { return typeof self.LanguageModel === 'undefined' ? 'Not in this browser' : 'Present in this browser'; }

  var TABS = [
    { id: 'display', name: 'Display', rows: function () {
      return [
        { id: 'view', label: 'View', kind: 'choice', options: [['flat', 'Flat'], ['depth', 'Depth']],
          get: function () { return T.canopyDepth() ? 'depth' : 'flat'; }, set: function (v) { T.setDepth(v === 'depth'); },
          about: 'Flat draws the chord face on, with the time strip under it on the ultrawide. Depth is the orrery and the flight path in three dimensions, drawn for your curve. D switches between them anywhere.' },
        { id: 'field', label: 'Background', kind: 'swatch',
          get: function () { return T.fieldHex(); }, set: function (v) { var c = T.setField(v); if (c) T.toast('Kept darker, so the writing stays readable.'); },
          about: function () {
            var f = T.FIELDS.filter(function (x) { return x[0] === T.fieldHex(); })[0];
            return (f ? f[1] + '. ' + f[2] : 'Your own colour.') + ' Any colour you pick is kept dark enough for the light writing to read; a light theme is a separate design.';
          } },
        { id: 'beam', label: 'Sunbeam', kind: 'toggle', get: function () { return T.beamOn(); }, set: function (v) { T.setBeam(v); },
          about: function () {
            var i = T.beamInfo(), t = i.sun;
            var c = T.ceiling();
            return 'Light through leaves, across the whole page, that follows the sky: the sun by day, from the left in the morning and the right in the evening; the moon by night, cool and as bright as it is full; on a moonless night only the stars, which come up a little. Cloud, when the weather is on, takes the shafts apart. The pattern of shafts and shadows is set by the day. Right now: ' + (c.kind === 'sun' ? 'the sun is up' : c.kind === 'moon' ? 'the moon is out, ' + Math.round(c.moon.illum * 100) + '% lit' : c.kind === 'overcast' ? 'overcast' : 'a starlit sky') + (c.sun.fromClock ? ', placed by the clock; set a place under Weather to place it by the sky' : '') + '. Each mote of dust in it is a commit from the last seven days of the scan, ' + T.int(i.count) + (i.count > i.shown ? ', the newest ' + T.int(i.shown) + ' drawn' : '') + ', radium for yours and cyan for an agent’s. ' +
              (t == null ? '' : ' It comes from the ' + (t < 0.4 ? 'left' : t > 0.6 ? 'right' : 'top') + '.') + ' Kept faint on the OLED panel, an aesthetic touch that never competes with the writing; it costs about a millisecond a frame.';
          } },
        { id: 'wx', label: 'Weather', kind: 'toggle', get: function () { return T.weather().on; }, set: function (v) { T.setWeather(v); },
          about: function () { var w = T.weather(); return 'A glyph and the temperature beside the clock, and the ceiling follows it: cloud takes the light apart, an overcast sky leaves an even glow. Asked of open-meteo.com every half hour with your place’s coordinates only — no key, no account, nothing else sent. A watched object: it is the one thing on this page that talks to a server, and it is off until you turn it on.' + (w.on && !w.place ? ' Set a place below.' : '') + (w.last ? ' Last asked ' + T.ago(w.last.at) + ' ago.' : ''); } },
        { id: 'wxPlace', label: 'Place', kind: 'text', placeholder: 'A town or city', get: function () { return T.weather().place; }, set: function (v) { T.setWeatherPlace(v); },
          about: 'A town or city. It is looked up once through open-meteo’s geocoder and only the coordinates are kept, which also place the sun and the moon by the real sky instead of by the clock.' },
        { id: 'beamMove', label: 'Light moves', kind: 'toggle', get: function () { return T.store.get('beamMove', true); }, set: function (v) { T.store.set('beamMove', !!v); },
          about: 'Four layers of shafts, each on its own tempo: they sway, brighten and thin, a gap opens here as one closes there, as foliage moves in a breeze. Off, the light holds still and only turns with the sun. Honours a reduced-motion setting either way.' },
        { id: 'beamBreathe', label: 'Light breathes', kind: 'toggle', get: function () { return T.store.get('beamBreathe', false); }, set: function (v) { T.setBreathe(v); },
          about: 'Every glow on the page — the light, the stars, the halos in the sky, the marks that glow in the wings — swells and fades together at a resting breath, six to the minute: something to breathe with when the room is still. Calm computing, not a notification.' },
        { id: 'beamGain', label: 'Sunbeam strength', kind: 'range', min: 25, max: 400, step: 25, unit: '%', get: function () { return Math.round((T.store.get('beamGain', 1) || 1) * 100); }, set: function (v) { T.setBeamGain(v / 100); },
          about: 'How bright the light is. The default is kept faint for an OLED panel; raise it on a bright room’s monitor.' },
        { id: 'torch', label: 'Torch', kind: 'toggle', get: function () { return T.torchOn(); }, set: function (v) { T.setTorch(v); },
          about: 'A soft light around the pointer. Names the chord had no room for appear inside it, so you can sweep it across to read everything. Only with a mouse.' },
        { id: 'colour', label: 'Colour', kind: 'choice', options: [['brands', 'Brands'], ['bands', 'By kind'], ['mono', 'Ink only']],
          get: function () { return T.look.colour; }, set: function (v) { T.setColourScheme(v); },
          about: 'Brands: a language, library or platform wears its own colour, so Python, Kotlin or React read at a glance. By kind: one hue for each band of the chord. Ink only: the monochrome field. Projects and agents keep their colours in every scheme.' },
        { id: 'logos', label: 'Brand marks', kind: 'toggle', get: function () { return T.look.logos; }, set: function (v) { T.setLogos(v); },
          about: 'The marks of languages, libraries and platforms beside their names, drawn from the simple-icons set (CC0 paths; each mark belongs to its owner). They are here to identify, never as ornament; off hides them everywhere.' },
        { id: 'scale', label: 'Interface scale', kind: 'range', min: 60, max: 180, step: 5, unit: '%', get: function () { return Math.round(T.ui.scale * 100); }, set: function (v) { T.setUiScale(v / 100); },
          about: 'Everything grows or shrinks together: type, marks, spacing, the chord. On the ultrawide the base size already follows the panel; this multiplies it. Keys: + and − anywhere, shift-0 resets.' },
        { id: 'text', label: 'Text size', kind: 'range', min: 75, max: 150, step: 5, unit: '%', get: function () { return Math.round(T.ui.text * 100); }, set: function (v) { T.setTextScale(v / 100); },
          about: 'Only the words, without moving the layout: labels, captions, the rows. Use it when the marks are right but the type is small.' },
        { id: 'sfx', label: 'Sounds', kind: 'toggle', get: function () { return T.sfxOn(); }, set: function (v) { T.setSfx(v); },
          about: 'Short tones made on this device as you move through menus, choose, open and finish things: a blip for a move, two notes up for a choice, a short rising figure when something is done. Nothing is loaded; a few oscillators make them.' },
        { id: 'sfxVol', label: 'Sound level', kind: 'range', min: 0, max: 100, step: 5, unit: '%', get: function () { return T.sfxVol(); }, set: function (v) { T.setSfxVol(v); },
          about: 'How loud the interface tones are. The focus sounds have their own volume in the Focus module.' },
        { id: 'room', label: 'The room', kind: 'choice', options: [['off', 'Quiet'], ['rain', 'Rain'], ['storm', 'Storm'], ['fire', 'Fire'], ['wind', 'Wind'], ['forest', 'Forest'], ['sea', 'Sea']],
          get: function () { return T.ambience.kind(); }, set: function (v) { T.ambience.set(v); },
          about: 'A background sound for the room: rain, a storm with thunder, a fire that crackles, wind, a forest with birds, the sea. All of it is shaped noise and a few oscillators made on this device — nothing is fetched or recorded. Plays only while the page is open.' },
        { id: 'roomLevel', label: 'Room level', kind: 'range', min: 0, max: 100, step: 5, unit: '%', get: function () { return Math.round(T.ambience.level() * 100); }, set: function (v) { T.ambience.level(v / 100); },
          about: 'How loud the room is.' },
        { id: 'muse', label: 'Music from a prompt', kind: 'text', placeholder: 'heroic questing music', get: function () { return T.store.get('musePrompt', ''); }, set: function (v) { T.store.set('musePrompt', v); },
          about: function () { var p = T.store.get('musePrompt', ''); var r = p ? ASOC.muse.read(p) : null; return 'Write what you want to hear — “heroic questing music”, “fast techno for a race”, “quiet rain piano”, “dark drone, no drums”, “120 bpm bright pop” — and press Play. A rule-based composer on this device reads the words and picks tempo, mode, instruments and patterns; it is not a model, so it will not surprise you, and it never phones anyone. A model that writes music belongs to the routing engine, with your own key, later.' + (r ? ' This prompt reads as: ' + r.read + ' — ' + r.bpm + ' bpm, ' + r.mode + ', drums ' + r.drums + ', bass ' + r.bass + ', lead ' + r.lead + ', pad ' + r.pad + '.' : ''); } },
        { id: 'musePlay', label: 'Play / stop', kind: 'action', get: function () { return T.muse.playing(); }, run: function () { if (T.muse.playing()) T.muse.stop(); else T.muse.play(T.store.get('musePrompt', '') || 'a steady mood'); },
          about: 'Starts or stops the music made from the prompt above.' },
        { id: 'museLevel', label: 'Music level', kind: 'range', min: 0, max: 100, step: 5, unit: '%', get: function () { return Math.round(T.muse.level() * 100); }, set: function (v) { T.muse.level(v / 100); },
          about: 'How loud the music is.' },
        { id: 'motion', label: 'Motion', kind: 'choice', options: [['on', 'Sway'], ['off', 'Still']],
          get: function () { return C().drift ? 'on' : 'off'; }, set: function (v) { T.canopySet('drift', v === 'on'); if (T.pixelShift) T.pixelShift(true); },
          about: 'Sway turns the chord about two degrees over four minutes and shifts the view a pixel or two every few minutes, so nothing bright sits still on an OLED panel. Still keeps everything in place.' },
        { id: 'curve', label: 'Curve, in Depth', kind: 'choice', options: [['auto', 'Auto'], ['1000', '1000R'], ['1800', '1800R'], ['flat', 'Flat']],
          get: function () { return C().curve; }, set: function (v) { T.canopySet('curve', v); },
          about: 'Depth traces every ray from your eye to where it meets a curved panel. Your G9 is 1800R; Auto uses 1800R on an ultrawide and plain perspective elsewhere.' },
        { id: 'eye', label: 'Your eyes to the screen', kind: 'range', min: 500, max: 2000, step: 50, unit: ' mm',
          get: function () { return Math.round((C().eye || 0.8) * 1000); }, set: function (v) { T.canopySet('eye', v / 1000); },
          about: 'How far you sit from the panel, for Depth on a curve. 800 mm is where most people sit from a 49-inch screen.' }
      ];
    } },
    { id: 'lean', name: 'Lean back', rows: function () {
      return [
        { id: 'away', label: 'When you step away', kind: 'choice', options: [['sky', 'Lean back'], ['dim', 'Dim']],
          get: function () { return store('away', 'sky'); }, set: function (v) { T.store.set('away', v); },
          about: 'On the ultrawide, after five minutes without you, the cockpit becomes the sky, or the instruments just dim. Any touch of the mouse or a key brings it back.' },
        { id: 'leanNow', label: 'Lean back now', kind: 'action', run: function () { close(); T.leanBack(false); },
          about: 'The sky: every project a constellation through the modules it uses, and one thing at a time rising to the surface. L does the same.' }
      ];
    } },
    { id: 'rhythm', name: 'Rhythm', rows: function () {
      var R = T.routine, WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], rows = [];
      rows.push({ id: 'slot', label: 'One slot', kind: 'range', min: 25, max: 90, step: 5, unit: ' min', get: function () { return R.slotMin; }, set: function (v) { T.setRoutine({ slotMin: v }); },
        about: 'A slot is one block of attention; the plan counts days in slots, not hours.' });
      rows.push({ id: 'start', label: 'The day starts', kind: 'range', min: 0, max: 12, step: 1, unit: ':00', get: function () { return R.dayStart; }, set: function (v) { T.setRoutine({ dayStart: v }); },
        about: 'Work before this hour belongs to the day before. The record put your quietest hours before ' + T.pad(T.routineDefault('dayStart')) + ':00, so that is the default.' });
      WD.forEach(function (d, i) {
        rows.push({ id: 'cap' + i, label: d, kind: 'range', min: 0, max: 6, step: 0.5, unit: ' slots', get: function () { return R.cap[i]; },
          set: function (v) { var c = R.cap.slice(); c[i] = v; T.setRoutine({ cap: c }); },
          about: i === 0 ? (R.capSource === 'commits' ? 'Read from your own commits by weekday since May: three slots on your two heaviest days, one on the lightest, two elsewhere. Move any slider to overrule it.' : 'Set by you. "Back to the record" below restores what your commits say.') : null });
      });
      rows.push({ id: 'vel', label: 'Planned against done', kind: 'info', value: function () { return T.velocity().basis; },
        about: 'Each day the plan writes down how many slots it laid out; each task you finish adds its size. After three such days the plan scales itself to the ratio, between a half and one and a quarter.' });
      rows.push({ id: 'rreset', label: 'Back to the record', kind: 'action', run: function () { T.resetRoutine(); paint(); T.toast('Routine read from your commits again.'); },
        about: 'Drops your changes and reads the slots, the day start and the window from the commit record again.' });
      return rows;
    } },
    { id: 'body', name: 'Body', rows: function () {
      return [
        { id: 'nupright', label: 'Sit upright, every', kind: 'range', min: 0, max: 90, step: 5, unit: ' min', get: function () { return T.nudges().upright; }, set: function (v) { T.setNudges({ upright: v }); },
          about: 'A reminder to sit upright — chin back, shoulders down, feet flat — every so many minutes of sitting, as a toast and a tone. Zero turns it off. Sitting is counted while the page is in front of you and nothing has moved you; a session or a break logged in Body ends the stretch.' },
        { id: 'nstand', label: 'Stand and walk, every', kind: 'range', min: 0, max: 120, step: 5, unit: ' min', get: function () { return T.nudges().stand; }, set: function (v) { T.setNudges({ stand: v }); },
          about: 'The longer nudge: after this many minutes seated, stand and walk for five. Zero turns it off.' },
        { id: 'neyes', label: 'Rest the eyes, every', kind: 'range', min: 0, max: 60, step: 5, unit: ' min', get: function () { return T.nudges().eyes; }, set: function (v) { T.setNudges({ eyes: v }); },
          about: 'Twenty seconds on something twenty feet away. Off by default; twenty is the usual figure.' },
        { id: 'nsys', label: 'System notifications', kind: 'toggle', get: function () { return !!T.nudges().system; }, set: function (v) { T.setNudges({ system: v }); },
          about: function () { var p = ('Notification' in window) ? Notification.permission : 'unsupported'; return 'When the page is in another tab or window, a nudge may also come as a system notification, silent, through the browser — nothing leaves the device. The browser asks once. Right now: ' + p + '.'; } },
        { id: 'widgets', label: 'Widgets', kind: 'text', placeholder: 'steps, energy_kcal, sitting_min, sleep_min', get: function () { return T.widgetList().join(', '); }, set: function (v) { T.setWidgets(v.split(/[\s,]+/).filter(Boolean)); },
          about: 'Which measures the Day widgets show, in order: ' + Object.keys(T.METRICS).join(', ') + '. Each is fourteen days of cells and today’s number, with its source.' },
        { id: 'bopen', label: 'Open Body', kind: 'action', run: function () { close(); if (T.openBody) T.openBody(); },
          about: 'Sessions as their segments, the body map, sitting, and the breaks that answer it. B does the same.' },
        { id: 'bsore', label: 'Clear every sore region', kind: 'action', run: function () { Object.keys(T.body).forEach(function (k) { delete T.body[k]; }); T.store.set('body', T.body); T.emit('body'); T.toast('Cleared.'); },
          about: 'Each region clears on its own after you tap it round to nothing; this clears them all at once.' },
        { id: 'bsample', label: 'Remove the sample session', kind: 'action', run: function () { T.sessions = T.sessions.filter(function (x) { return !x.sample; }); T.store.set('sessions', T.sessions); T.emit('activity'); T.toast('Removed. Log your own in Body.'); },
          about: 'One fencing class is shown as a sample until you log a session of your own.' },
        { id: 'bwhere', label: 'Where it is kept', kind: 'info', value: 'This device only',
          about: 'Check-ins, sessions and the body map never leave this browser. In the build they live in the workspace\u2019s local/ folder, ignored by git, and sync only if you turn that on, encrypted to your own key. Mobility ideas are general, not medical advice.' }
      ];
    } },
    { id: 'connect', name: 'Connectors', rows: function () {
      return [
        { id: 'github', label: 'GitHub', kind: 'connector', status: 'A scan, no token',
          about: 'The board, issues and pull requests, read and written with one fine-grained token that you hold. This page reads a scan of 27 repos, taken on 6 October.' },
        { id: 'gitea', label: 'Gitea or Forgejo', kind: 'connector', status: 'Not set up',
          about: 'Your own git server on one of the laptops: the art direction boards, and anything that should stay off GitHub. A read-only token is enough.' },
        { id: 'asom', label: 'ASOM', kind: 'connector', status: 'In the build',
          about: 'Your on-device model router, at 127.0.0.1:11435. Ask sends it what it cannot answer from your data. Nothing leaves the device.' },
        { id: 'chromeai', label: 'Browser model', kind: 'connector', status: modelStatus(),
          about: 'Chrome’s built-in model, which Ask uses when ASOM is not running. On the desktop it needs 22 GB free and a GPU with more than 4 GB, or 16 GB of memory.' },
        { id: 'mw75', label: 'MW75 Neuro', kind: 'connector', status: 'Sample data',
          about: 'The headset bridge runs on the phone and streams to Baseline on your network. Until it is connected, the signal and the after-block numbers are samples.' },
        { id: 'ntfy', label: 'Reminders', kind: 'connector', status: 'In the build',
          about: 'Each rung of the nudge ladder sent to your phone with ntfy, from your own server, with nothing open.' },
        { id: 'cal', label: 'Calendar', kind: 'connector', status: 'In the build',
          about: 'Dates from a calendar feed join the strip and the year.' },
        { id: 'play', label: 'Play Console', kind: 'connector', status: function () { return T.CONNECTORS.play.on ? 'Connected' : 'Not connected'; },
          about: 'Fills the Google Play steps in Releases: tracks and their release status, the listing’s fields and images, per app. ' + T.CONNECTORS.play.how },
        { id: 'asc', label: 'App Store Connect', kind: 'connector', status: function () { return T.CONNECTORS.asc.on ? 'Connected' : 'Not connected'; },
          about: 'Fills the App Store steps in Releases: each version’s state, builds and TestFlight. ' + T.CONNECTORS.asc.how },
        { id: 'gitlab', label: 'F-Droid', kind: 'connector', status: function () { return T.CONNECTORS.gitlab.on ? 'Connected' : 'Not connected'; },
          about: T.CONNECTORS.gitlab.how },
        { id: 'ghrel', label: 'GitHub releases and fonts', kind: 'connector', status: function () { return T.CONNECTORS.github.on ? 'Connected' : 'Not connected'; },
          about: T.CONNECTORS.github.how }
      ];
    } },
    { id: 'ask', name: 'Ask', rows: function () {
      return [
        { id: 'voice', label: 'Voice', kind: 'toggle', get: function () { return store('voice', true); }, set: function (v) { T.store.set('voice', v); T.emit('voice', v); },
          about: 'The microphone in Ask, where the browser allows one. The words are turned into text by the device’s own speech recognition.' },
        { id: 'keep', label: 'Keep what Ask cannot place', kind: 'toggle', get: function () { return store('askKeep', true); }, set: function (v) { T.store.set('askKeep', v); },
          about: 'Anything you type that matches nothing is offered as a note, so a passing thought is never lost.' },
        { id: 'model', label: 'On-device model', kind: 'info', value: modelStatus(),
          about: 'Questions Ask cannot answer from your data go to ASOM, or to the browser’s own model. Nothing goes to a server.' }
      ];
    } },
    { id: 'brand', name: 'Make it yours', rows: function () {
      return [
        { id: 'bname', label: 'Name', kind: 'text', placeholder: 'Orrery', get: function () { return T.brand.name || ''; }, set: function (v) { T.setBrand({ name: v }); },
          about: 'Your name where Orrery’s is: in the corner, the window title, Ask and the notes on how it is wired.' },
        { id: 'blogo', label: 'Logo', kind: 'file', accept: 'image/svg+xml,image/png,image/webp,image/jpeg', get: function () { return T.brand.logo; },
          set: function (v) { T.setBrand({ logo: v }); },
          about: 'An SVG or a PNG, square, up to 300 KB. It sits where the orrery mark is, at the size of the name beside it. It is kept on this device.' },
        { id: 'breset', label: 'Back to Orrery', kind: 'action', run: function () { T.setBrand({ name: '', logo: '' }); paint(); T.toast('Back to Orrery.'); },
          about: 'Clears your name and logo.' },
        { id: 'friends', label: 'Friends of asoc', kind: 'info', value: 'In the release',
          about: 'In the public release, keeping your own name and logo is a thank-you for joining Friends of asoc, by a donation or a yearly membership. The key arrives by email and is checked on this device. Anyone who forks the code can rename it anyway; the membership is support, not a lock.' }
      ];
    } },
    { id: 'models', name: 'Models', rows: function () {
      return [
        { id: 'mpass', label: 'Passphrase for keys', kind: 'secret', placeholder: 'unlock / set', has: function () { return !T.llm.locked() && T.llm.hasKey('claude'); }, set: function (v) { T.llm.unlock(v).then(paint); },
          about: function () { return (T.llm.locked() ? 'Locked. ' : '') + 'Encrypts the keys below on this device (AES-GCM, a key derived from this passphrase). The passphrase itself is never stored; type it again after a reload to open the keys. With none, a key is held for this session only.'; } },
        { id: 'mllama', label: 'Llama endpoint', kind: 'text', maxlength: 120, placeholder: 'http://localhost:11434/v1', get: function () { return T.llm.cfg('llama').base; }, set: function (v) { T.llm.setBase('llama', v); },
          about: 'Any OpenAI-compatible server you run: Ollama (http://localhost:11434/v1), llama.cpp (http://localhost:8080/v1), Fonebrew’s local server, or one on your network. Nothing leaves your network, and it is the default. The server must allow this page’s origin (Ollama: OLLAMA_ORIGINS).' },
        { id: 'mllamam', label: 'Llama model', kind: 'text', maxlength: 80, get: function () { return T.llm.cfg('llama').model; }, set: function (v) { T.llm.setModel('llama', v); }, about: 'The model name your server has, for instance llama3.2.' },
        { id: 'mclaude', label: 'Claude key', kind: 'secret', has: function () { return T.llm.hasKey('claude'); }, set: function (v) { T.llm.setKey('claude', v).then(paint); },
          about: function () { return 'A watched object: a question sent here leaves this device, to Anthropic, after you have seen exactly what is sent. The key is kept encrypted and goes nowhere else.' + (T.llm.sessionOnly('claude') ? ' Held for this session only.' : ''); } },
        { id: 'mclaudem', label: 'Claude model', kind: 'text', maxlength: 80, placeholder: 'claude-sonnet-5-5', get: function () { return T.llm.cfg('claude').model; }, set: function (v) { T.llm.setModel('claude', v); }, about: 'The model name, as your account lists it. “Test the models” lists what the key can see.' },
        { id: 'mchatgpt', label: 'ChatGPT key', kind: 'secret', has: function () { return T.llm.hasKey('chatgpt'); }, set: function (v) { T.llm.setKey('chatgpt', v).then(paint); },
          about: function () { return 'A watched object: a question sent here leaves this device, to OpenAI, after you have seen exactly what is sent. The key is kept encrypted and goes nowhere else.' + (T.llm.sessionOnly('chatgpt') ? ' Held for this session only.' : ''); } },
        { id: 'mchatgptm', label: 'ChatGPT model', kind: 'text', maxlength: 80, placeholder: 'name from your account', get: function () { return T.llm.cfg('chatgpt').model; }, set: function (v) { T.llm.setModel('chatgpt', v); }, about: 'The model name, as your account lists it. “Test the models” lists what the key can see.' },
        { id: 'mdeepseek', label: 'DeepSeek key', kind: 'secret', has: function () { return T.llm.hasKey('deepseek'); }, set: function (v) { T.llm.setKey('deepseek', v).then(paint); },
          about: function () { return 'A watched object: a question sent here leaves this device, to DeepSeek, after you have seen exactly what is sent. The key is kept encrypted and goes nowhere else.' + (T.llm.sessionOnly('deepseek') ? ' Held for this session only.' : ''); } },
        { id: 'mdeepseekm', label: 'DeepSeek model', kind: 'text', maxlength: 80, placeholder: 'deepseek-chat', get: function () { return T.llm.cfg('deepseek').model; }, set: function (v) { T.llm.setModel('deepseek', v); }, about: 'The model name, as your account lists it. “Test the models” lists what the key can see.' },
        { id: 'mgrok', label: 'Grok key', kind: 'secret', has: function () { return T.llm.hasKey('grok'); }, set: function (v) { T.llm.setKey('grok', v).then(paint); },
          about: function () { return 'A watched object: a question sent here leaves this device, to xAI, after you have seen exactly what is sent. The key is kept encrypted and goes nowhere else.' + (T.llm.sessionOnly('grok') ? ' Held for this session only.' : ''); } },
        { id: 'mgrokm', label: 'Grok model', kind: 'text', maxlength: 80, placeholder: 'name from your account', get: function () { return T.llm.cfg('grok').model; }, set: function (v) { T.llm.setModel('grok', v); }, about: 'The model name, as your account lists it. “Test the models” lists what the key can see.' },
        { id: 'mtest', label: 'Test the models', kind: 'action', run: function () { var ids = T.llm.configured(); if (!ids.length) { T.toast('Nothing attached yet.'); return; } ids.forEach(function (id) { T.llm.test(id).then(function (r) { T.toast(T.llm.list().filter(function (p) { return p.id === id; })[0].name + ': ' + r.names.length + ' models visible' + (r.has ? '.' : '; the model name set here is not among them.')); }, function (e) { T.toast(e.message); }); }); }, about: 'Asks each attached provider which models the key can see, which checks the key and the name.' },
        { id: 'mdef', label: 'Default model', kind: 'text', maxlength: 12, placeholder: 'llama', get: function () { return T.llm.def(); }, set: function (v) { v = String(v).toLowerCase().trim(); if (T.llm.list().some(function (p) { return p.id === v; })) T.llm.setDefault(v); else T.toast('One of llama, claude, chatgpt, deepseek, grok.'); }, about: 'The one Ask reaches first with Ctrl/⌘ + Enter. Local first unless you say otherwise.' },
        { id: 'mconf', label: 'Show what is sent first', kind: 'toggle', get: function () { return T.llm.confirm(); }, set: function (v) { T.llm.setConfirm(v); }, about: 'Before a question goes to a hosted model, a sheet shows the exact words and facts that will leave this device, with a Send and a Cancel. On by default; a local Llama never asks.' },
        { id: 'mforget', label: 'Forget all keys', kind: 'action', danger: true, cid: 'mreset', run: function () { if (X.confirm === 'mreset') { T.llm.forgetAll(); X.confirm = null; T.toast('Every key is gone from this device.'); } else X.confirm = 'mreset'; }, about: 'Press twice.' },
      ];
    } },
    { id: 'data', name: 'Data', rows: function () {
      return [
        { id: 'visitor', label: 'What a visitor sees', kind: 'action', run: function () { close(); if (T.visitorView) T.visitorView(true); },
          about: 'The free view, for anyone who opens it without paying: your apps as one constellation, each joined to the others through the modules they share, and each opening its own page. It is read-only, needs no sign-in and counts nothing, so it shows no commits, tasks, notes or dates. An app appears once its repo is public or it is live; the rest stay out until you announce them.' },
        { id: 'wload', label: 'Load my workspace', kind: 'file', multiple: true, accept: '.js,.json,application/json', get: function () { return ''; }, set: function () {},
          file: function (f, all) { T.userDataLoad(all || [f], '', function (e) { if (e) T.toast(e); }); },
          about: function () { return (T.userDataActive() ? 'Reading your own files (' + ((window.ORRERY_USER.files || []).join(', ') || 'a scan') + '). ' : 'Showing what this page was built with. ') + 'Pick the graph.js that scan/build_data.py writes, and a seed.json for your tasks and notes if you have one. They stay in this browser, and nothing is sent anywhere.'; } },
        { id: 'wsetup', label: 'Show the welcome sheet', kind: 'action', run: function () { close(); T.openWelcome(); }, about: 'How to bring your own repos, in three steps.' },
        { id: 'wruns', label: 'Where each project runs', kind: 'action', run: function () { close(); T.openRunsOn(); }, about: 'Tick the platforms each project ships to where a scan could not tell. Your choice wins over the scan.' },
        { id: 'wback', label: 'Back to the built-in data', kind: 'action', danger: true, cid: 'wreset', run: function () { if (X.confirm === 'wreset') { X.confirm = null; T.userDataClear(); } else { X.confirm = 'wreset'; } }, about: 'Forgets the workspace files and the platform choices kept in this browser, then reloads.' },
        { id: 'ximport', label: 'Import a day file', kind: 'file', accept: '.csv,.xml,.json,text/csv,application/json,text/xml', get: function () { return ''; }, set: function () {},
          file: function (f) { T.importMetricsFile(f, function (n) { T.toast(n < 0 ? 'That file could not be read.' : n ? n + ' readings taken in.' : 'Nothing in that file looked like a day’s measures.'); paint(); }); },
          about: function () { var s = T.metricSources(), ks = Object.keys(s); return 'Steps, energy burned, distance, active minutes, sleep, resting heart rate, floors — from the export of whatever already counts them: Google Fit’s Takeout (“Daily activity metrics.csv”), Apple Health (“export.xml”), Garmin, Samsung Health or Fitbit CSVs, or any CSV with a date column and columns named for the measures. Read here, kept on this device, one record a day with its source; a measured source outranks the page’s own sitting estimate. Live sources — Health Connect through Crocodyl, the watch — write the same records in the build.' + (ks.length ? ' So far: ' + ks.map(function (k) { return s[k] + ' from ' + k.replace('import:', ''); }).join(', ') + '.' : ''); } },
        { id: 'xmetrics', label: 'Export the day measures', kind: 'action', run: function () { var blob = new Blob([T.exportMetrics()], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(blob), download: 'metrics.json' }); a.click(); }, about: 'Every day’s measures as one JSON file, by day and measure, each with its source.' },
        { id: 'xmclear', label: 'Forget the day measures', kind: 'action', danger: true, run: function () { if (X.confirm === 'reset') { T.metricsClear(); X.confirm = null; T.toast('The day measures are gone from this device.'); } else X.confirm = 'reset'; }, about: 'Removes every imported and counted measure from this device. Press twice.' },
        { id: 'vimport', label: 'Open an Obsidian vault', kind: 'file', multiple: true, directory: true, accept: '.md,.markdown,.canvas', get: function () { return ''; }, set: function () {},
          file: function (f, all) { T.vaultImport(all || [f], function (n) { T.toast(n ? n + ' notes read from the vault.' : 'No Markdown notes in that folder.'); paint(); }); },
          about: function () { var v = T.vaultInfo(); return (v.notes.length ? 'Reading “' + v.name + '”: ' + v.notes.length + ' notes in the index and on the Map' + (v.cut ? ' (the newest 800 of ' + (v.notes.length + v.cut) + ')' : '') + (v.tasks ? ', ' + v.tasks + ' open checkboxes' : '') + '. ' : '') + 'Choose the vault’s folder. Its notes, #tags and [[links]] are read on this device and searched with everything else; the vault is never changed. Orrery speaks the files, not Obsidian’s plugins, which need Obsidian itself.'; } },
        { id: 'vexport', label: 'Send my notes to a vault', kind: 'action', run: function () { T.toast(T.vaultExport() + ' notes in orrery-notes.zip. Unzip it into your vault.'); }, about: 'Every note as a plain Markdown file with front matter (id, date, tag, its place on the desk) and links to what it is tied to as [[wikilinks]], in one zip.' },
        { id: 'vforget', label: 'Forget the vault', kind: 'action', danger: true, cid: 'vreset', run: function () { if (X.confirm === 'vreset') { T.vaultForget(); X.confirm = null; T.toast('The vault is out of the index.'); } else X.confirm = 'vreset'; }, about: 'Press twice. Removes only Orrery’s copy of the excerpts.' },
        { id: 'bimport', label: 'Import Baseline check-ins', kind: 'file', accept: '.json,application/json', get: function () { return ''; }, set: function () {},
          file: function (f) { f.text().then(function (t) { var n = T.baselineImport(t); T.toast(n < 0 ? 'That file could not be read.' : n ? n + ' check-ins kept beside the notes written near them.' : 'No checkin/1 records (at, deviation 0 to 1) in that file.'); paint(); }); },
          about: function () { return 'Baseline’s phrase check-in: how far a phrase’s delivery sat from your own baseline, 0 to 1, with the time. Orrery draws it (the Map’s breath) and keeps it with the note written nearest in time; it does not compute it. ' + (T.baselineList().length ? T.baselineList().length + ' kept.' : ''); } },
        { id: 'vsay', label: 'Read answers aloud', kind: 'toggle', get: function () { return T.voice.out(); }, set: function (v) { T.voice.setOut(v); }, about: 'Ask’s answers are spoken in this device’s own voice. Speaking to Ask uses the browser’s recogniser (the mic in Ask), which in Chrome is an online service; on Android in the build it is on-device.' },
        { id: 'uimport', label: 'Import usage', kind: 'file', multiple: true, accept: '.jsonl,.json,application/json', get: function () { return ''; }, set: function () {},
          file: function (f, all) { T.usageImport(all || [f], function (n) { T.toast(n ? n + ' sessions counted.' : 'Nothing in those files looked like a transcript or a Claude.ai export.'); paint(); }); },
          about: 'Claude Code keeps every request in ~/.claude/projects/<project>/<session>.jsonl, with the tokens the API reported. Pick several at once (all of them for a week). Claude.ai’s data export (conversations.json) works too, estimated from length. They are read on this device; only totals are kept.' },
        { id: 'umult', label: 'Model weights', kind: 'text', get: function () { return T.usageMultText(); }, set: function (v) { T.setUsageMult(v); },
          about: 'How much one token of each model weighs against Sonnet, as a ratio of price. The defaults are a guess for the larger models; set what your plan seems to charge, for instance “opus 1.7, fable 5”.' },
        { id: 'uexport', label: 'Export the usage ledger', kind: 'action', run: function () { var blob = new Blob([T.usageExport()], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(blob), download: 'usage.json' }); a.click(); }, about: 'Totals by session, as a JSON file. No prompts, no replies.' },
        { id: 'uclear', label: 'Forget the usage ledger', kind: 'action', danger: true, cid: 'ureset', run: function () { if (X.confirm === 'ureset') { T.usageClear(); X.confirm = null; T.toast('The usage ledger is gone from this device.'); } else X.confirm = 'ureset'; }, about: 'Press twice.' },
        { id: 'export', label: 'Export your notes', kind: 'action', run: exportNotes, about: 'Your notes as a JSON file, with their places, shelves, ties and the links the compiler made.' },
        { id: 'exportr', label: 'Export check-ins, sessions and the body map', kind: 'action', run: function () {
            var blob = new Blob([JSON.stringify({ checkins: T.checkins, sessions: T.sessions, body: T.body, routine: T.routine }, null, 2)], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(blob), download: 'rhythm.json' });
            document.body.appendChild(a); a.click(); a.remove();
          }, about: 'Everything the rhythm knows about you, as one JSON file. Nothing of it is sent anywhere.' },
        { id: 'where', label: 'What is kept where', kind: 'info', value: 'This device',
          about: 'Notes, the board’s moves and every setting here are kept in this browser. In the build, tasks live in GitHub, and nothing else leaves your devices.' },
        { id: 'reset', label: 'Reset the board and notes', kind: 'action', danger: true, run: function () {
          if (X.confirm !== 'reset') { X.confirm = 'reset'; paintSide(); T.toast('Press again to reset the board and notes on this device.'); return; }
          X.confirm = null; T.resetLocal(); T.toast('Reset. Reload the page to see the sample board and notes again.');
        }, about: 'Puts the sample board and notes back on this device. Press twice.' }
      ];
    } },
    { id: 'about', name: 'About', rows: function () {
      return [
        { id: 'wiring', label: 'How it is wired', kind: 'action', run: function () { close(); T.$('#blueprint').hidden = false; T.$('#bpClose').focus(); },
          about: 'The design notes: what each part shows, how data moves, the product, the build order and the decisions that are yours.' },
        { id: 'keys', label: 'Keys', kind: 'info', value: '⌘K  /  L  Y  V  B  R  P  D  N  C  F  H  ,  + −',
          about: 'Ask with ⌘K or /. L leans back, Y opens the year, R opens Resume, P opens Releases, D switches Depth, N makes a note, C opens the chains, F starts a focus block, H goes home, and the comma key opens these settings.' },
        { id: 'pad', label: 'Controller', kind: 'info', value: function () { return X.pad.on ? 'Connected' : 'None'; },
          about: 'With a controller, Start opens these settings, the pad moves, A acts, B goes back and the bumpers change section.' }
      ];
    } }
  ];

  // ---------------------------------------------------------------- drawing the menu
  function val(r) { var v = r.get ? r.get() : r.value; return typeof v === 'function' ? v() : v; }
  function about(r) { return typeof r.about === 'function' ? r.about() : r.about || ''; }
  function optName(r, v) { var o = (r.options || []).filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
  function paintTabs() {
    T.clear(tabsEl);
    TABS.forEach(function (t, i) {
      tabsEl.appendChild(el('button', { class: 'x-tab', role: 'tab', 'aria-selected': String(i === X.tab), on: { click: function () { go(i); } } }, t.name));
    });
    // where the sections scroll sideways, keep the one you are in on screen
    var cur = tabsEl.children[X.tab];
    if (cur && tabsEl.scrollWidth > tabsEl.clientWidth) {
      var l = cur.offsetLeft - tabsEl.offsetLeft, r = l + cur.offsetWidth;
      if (l < tabsEl.scrollLeft) tabsEl.scrollLeft = Math.max(0, l - 16);
      else if (r > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollLeft = r - tabsEl.clientWidth + 16;
    }
  }
  function valueNode(r, i) {
    var v = val(r);
    if (r.kind === 'choice') return el('span', { class: 'x-v x-choice' }, el('i', { class: 'x-ar', 'aria-hidden': 'true' }, '‹'), el('b', null, optName(r, v)), el('i', { class: 'x-ar', 'aria-hidden': 'true' }, '›'));
    if (r.kind === 'toggle') return el('span', { class: 'x-v x-toggle', 'data-on': v ? '1' : '0' }, el('b', null, v ? 'On' : 'Off'),
      el('i', { class: 'x-sw', 'aria-hidden': 'true' }, el('i', { class: 'x-sw-t' }), el('i', { class: 'x-sw-f' }), el('i', { class: 'x-sw-k', html: '<svg viewBox="-7 -7 14 14">' + T.cellMark(r.id, { fill: 'currentColor', wob: 0.08 }) + '</svg>' })));
    if (r.kind === 'range') {
      var k = (v - r.min) / (r.max - r.min);
      var bar = el('span', { class: 'x-bar', on: { pointerdown: function (ev) { rangeDrag(ev, r, i); } } },
        el('i', { class: 'x-end', html: '<svg viewBox="-7 -7 14 14">' + T.cellMark(r.id + 'a', { fill: 'currentColor', wob: 0.2 }) + '</svg>' }),
        el('i', { class: 'x-fill', style: { width: (k * 100).toFixed(1) + '%' } }),
        el('i', { class: 'x-end r', html: '<svg viewBox="-7 -7 14 14">' + T.cellMark(r.id + 'b', { fill: 'currentColor', wob: 0.2 }) + '</svg>' }),
        el('i', { class: 'x-th', style: { left: (k * 100).toFixed(1) + '%' }, html: '<svg viewBox="-7 -7 14 14">' + T.cellMark(r.id, { fill: 'currentColor', wob: 0.12 }) + '</svg>' }));
      return el('span', { class: 'x-v x-range' }, bar, el('b', null, v + (r.unit || '')));
    }
    if (r.kind === 'swatch') {
      var wrap = el('span', { class: 'x-v x-sws' });
      T.FIELDS.forEach(function (f) {
        wrap.appendChild(el('button', { class: 'x-sw-c', title: f[1], 'aria-label': f[1], 'aria-pressed': String(f[0] === v), style: { background: f[0] },
          on: { click: function (ev) { ev.stopPropagation(); X.focus = i; r.set(f[0]); paint(); } } }));
      });
      var custom = !T.FIELDS.some(function (f) { return f[0] === v; });
      var pick = el('input', { type: 'color', value: v, 'aria-label': 'Your own colour', class: 'x-pick', on: { input: function (ev) { r.set(ev.target.value); paintSide(); }, change: function () { paint(); } } });
      wrap.appendChild(el('label', { class: 'x-sw-c x-sw-own', title: 'Your own', 'aria-pressed': String(custom), style: custom ? { background: v } : null }, pick, custom ? null : el('span', null, '+')));
      return wrap;
    }
    if (r.kind === 'text') {
      var inp = el('input', { type: 'text', class: 'x-text', value: v || '', placeholder: r.placeholder || '', maxlength: r.maxlength || 40, 'aria-label': r.label,
        on: { input: function (ev) { r.set(ev.target.value); paintSide(); }, focus: function () { X.focus = i; mark(); }, keydown: function (ev) { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ev.target.blur(); } } } });
      return el('span', { class: 'x-v' }, inp);
    }
    if (r.kind === 'secret') {
      var sec = el('input', { type: 'password', class: 'x-text', autocomplete: 'off', spellcheck: 'false', maxlength: 400, placeholder: r.placeholder || (r.has && r.has() ? '•••••••• kept' : 'paste here'), 'aria-label': r.label,
        on: { change: function (ev) { var val = ev.target.value; ev.target.value = ''; r.set(val); }, focus: function () { X.focus = i; mark(); }, keydown: function (ev) { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); ev.target.blur(); } } } });
      return el('span', { class: 'x-v' }, sec);
    }
    if (r.kind === 'file') {
      var f = el('input', { type: 'file', accept: r.accept, multiple: !!r.multiple, webkitdirectory: r.directory ? '' : null, class: 'x-file', 'aria-label': r.label, on: { change: function (ev) { r._all = Array.prototype.slice.call(ev.target.files); readFile(ev.target.files[0], r); } } });
      return el('span', { class: 'x-v x-filev' }, v ? el('img', { src: v, alt: '' }) : null, el('b', null, v ? 'Replace' : 'Choose'), f);
    }
    if (r.kind === 'connector') return el('span', { class: 'x-v x-status', 'data-live': r.live ? '1' : '0' }, el('b', null, typeof r.status === 'function' ? r.status() : r.status));
    if (r.kind === 'action') return el('span', { class: 'x-v x-go' + (r.danger ? ' warn' : '') }, el('b', null, r.danger && X.confirm && X.confirm === (r.cid || 'reset') ? 'Press again' : (r.get ? (r.get() ? 'Playing' : '') : '')), el('i', { 'aria-hidden': 'true' }, r.get && r.get() ? '■' : '›'));
    return el('span', { class: 'x-v' }, el('b', null, v || ''));
  }
  function paint() {
    X.rows = TABS[X.tab].rows();
    X.focus = clamp(X.focus, 0, X.rows.length - 1);
    T.clear(listEl);
    listEl.appendChild(hiEl);
    X.rows.forEach(function (r, i) {
      var row = el('div', { class: 'x-row' + (r.kind === 'info' ? ' info' : ''), role: 'option', 'data-i': i, style: { 'animation-delay': (i * 28) + 'ms' },
        on: {
          pointerenter: function (ev) { if (ev.pointerType === 'mouse') { X.focus = i; mark(); } },
          click: function (ev) { X.focus = i; mark(); if (ev.target.closest('input,button.x-sw-c,label.x-sw-own')) return; act(1, true); }
        } },
        el('span', { class: 'x-l' }, r.label), valueNode(r, i));
      listEl.appendChild(row);
    });
    paintTabs();
    mark();
  }
  var lastFocus = -1;
  function mark() {
    var rows = T.$$('.x-row', listEl), cur = rows[X.focus];
    if (X.focus !== lastFocus) { if (lastFocus >= 0 && T.sfx) T.sfx('move'); lastFocus = X.focus; }
    rows.forEach(function (r, i) { r.classList.toggle('on', i === X.focus); r.setAttribute('aria-selected', String(i === X.focus)); });
    // on a phone the notes on a setting open under it; elsewhere they sit beside the list
    var narrow = window.innerWidth < 760;
    if (narrow && cur) { if (cur.nextSibling !== sideEl) listEl.insertBefore(sideEl, cur.nextSibling); sideEl.classList.add('inline'); }
    else if (!narrow && sideEl.parentNode !== bodyEl) { bodyEl.appendChild(sideEl); sideEl.classList.remove('inline'); }
    if (cur) {
      hiEl.style.transform = 'translateY(' + cur.offsetTop + 'px)';
      hiEl.style.height = cur.offsetHeight + 'px';
      hiEl.style.opacity = '1';
      if (cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    }
    paintSide();
  }
  function paintSide() {
    var r = X.rows[X.focus];
    T.clear(sideEl);
    if (!r) return;
    sideEl.appendChild(el('p', { class: 'x-sk' }, TABS[X.tab].name));
    sideEl.appendChild(el('h3', { class: 'x-sh' }, r.label));
    sideEl.appendChild(el('p', { class: 'x-sa' }, about(r)));
    if (r.id === 'field') {
      var d = T.describe(null);
      sideEl.appendChild(el('div', { class: 'x-prev x-prev-field' }, el('span', { class: 'x-prev-ink' }, d.title), el('span', { class: 'x-prev-sub' }, d.sub),
        el('span', { class: 'x-prev-dots' }, el('span', null, el('i', { style: { background: 'var(--native)' } }), 'you'), el('span', null, el('i', { style: { 'box-shadow': 'inset 0 0 0 2px var(--cloud)' } }), 'agents'),
          el('span', null, el('i', { style: { background: 'var(--violet)' } }), 'needs you'))));
    }
    if (TABS[X.tab].id === 'brand') {
      var pv = el('div', { class: 'x-prev x-prev-brand' });
      pv.appendChild(T.brand.logo ? el('img', { src: T.brand.logo, alt: '' }) : el('span', { class: 'x-prev-mark', html: T.$('#top .brand svg') ? T.$('#top .brand svg').outerHTML : '' }));
      pv.appendChild(el('span', { class: 'x-prev-wm' }, T.brandName()));
      sideEl.appendChild(pv);
    }
  }

  // ---------------------------------------------------------------- acting
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // drag a slider's thumb, or tap anywhere on its rail; the value snaps to the row's step and ticks as it crosses one
  function rangeDrag(ev, r, i) {
    ev.preventDefault(); ev.stopPropagation(); X.focus = i; mark();
    var bar = ev.currentTarget, rect = bar.getBoundingClientRect(), last = val(r);
    function at(x) { var k = clamp((x - rect.left) / rect.width, 0, 1), v = r.min + Math.round(k * (r.max - r.min) / r.step) * r.step; v = +clamp(v, r.min, r.max).toFixed(3); if (v !== last) { last = v; r.set(v); if (T.sfx) T.sfx('tick'); paint(); } }
    at(ev.clientX);
    function mv(e) { at(e.clientX); } function up() { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }
  function go(i) { X.tab = (i + TABS.length) % TABS.length; X.focus = 0; X.confirm = null; lastFocus = -1; if (T.sfx) T.sfx('select'); paint(); }
  function move(d) { X.focus = clamp(X.focus + d, 0, X.rows.length - 1); mark(); }
  function act(d, enter) {
    var r = X.rows[X.focus];
    if (!r) return;
    if (T.sfx && r.kind !== 'info') T.sfx('tick');
    if (r.kind === 'choice') {
      var o = r.options, i = o.map(function (x) { return x[0]; }).indexOf(val(r));
      r.set(o[(i + d + o.length) % o.length][0]); paint(); return;
    }
    if (r.kind === 'toggle') { if (enter || (d > 0) !== !!val(r)) r.set(!val(r)); paint(); return; }
    if (r.kind === 'range') { if (enter) return; r.set(clamp(val(r) + d * r.step, r.min, r.max)); paint(); return; }
    if (r.kind === 'swatch') {
      if (enter) { var own = T.$('.x-row.on .x-pick', listEl); if (own) own.click(); return; }
      var ids = T.FIELDS.map(function (f) { return f[0]; }), k = ids.indexOf(val(r));
      r.set(ids[((k < 0 ? 0 : k) + d + ids.length) % ids.length]); paint(); return;
    }
    if (!enter) return;
    if (r.kind === 'text') { var inp = T.$('.x-row.on .x-text', listEl); if (inp) inp.focus(); return; }
    if (r.kind === 'file') { var f = T.$('.x-row.on .x-file', listEl); if (f) f.click(); return; }
    if (r.kind === 'action' && r.run) { r.run(); if (X.open) paint(); return; }
    if (r.kind === 'connector') { T.toast(r.label + ': ' + (typeof r.status === 'function' ? r.status() : r.status) + '. Connecting happens in the build; this page reads a scan.'); return; }
  }
  function readFile(file, r) {
    if (!file) return;
    if (r.file) { r.file(file, r._all); return; }
    if (file.size > 300 * 1024) { T.toast('That file is over 300 KB. A smaller SVG or PNG keeps the page quick.'); return; }
    var fr = new FileReader();
    fr.onload = function () { r.set(String(fr.result)); paint(); T.toast('Your logo is in place.'); };
    fr.readAsDataURL(file);
  }
  function exportNotes() {
    var blob = new Blob([JSON.stringify(T.notes, null, 2)], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(blob), download: 'notes.json' });
    document.body.appendChild(a); a.click(); a.remove();
    T.toast('Notes exported.');
  }

  // ---------------------------------------------------------------- open and close
  function open(tabId) {
    if (T.closeAsk) T.closeAsk();
    if (T.closePop) T.closePop();
    if (T.closeNoteUi) T.closeNoteUi();
    X.ret = document.activeElement;
    X.open = true; box.hidden = false;
    document.documentElement.classList.add('setting');
    if (tabId) { var i = TABS.map(function (t) { return t.id; }).indexOf(tabId); if (i >= 0) { X.tab = i; X.focus = 0; } }
    paint();
    requestAnimationFrame(function () { box.classList.add('in'); mark(); });
    setTimeout(function () { var t = T.$('.x-tab[aria-selected="true"]', tabsEl); if (t) t.focus({ preventScroll: true }); }, 30);
  }
  function close() {
    if (!X.open) return;
    X.open = false; box.classList.remove('in'); box.hidden = true; X.confirm = null;
    document.documentElement.classList.remove('setting');
    if (X.ret && X.ret.focus) try { X.ret.focus({ preventScroll: true }); } catch (e) { /* gone */ }
  }
  T.openSettings = open;
  T.closeSettings = close;
  T.settingsOpen = function () { return X.open; };

  function onKey(ev) {
    if (!X.open) return;
    var tag = (ev.target.tagName || '').toLowerCase(), typing = tag === 'input' && ev.target.type === 'text';
    if (typing && ev.key !== 'Escape' && ev.key !== 'Tab') { ev.stopPropagation(); return; }
    var k = ev.key;
    if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (typing) ev.target.blur(); else close(); return; }
    if (k === 'ArrowDown' || (k === 'Tab' && !ev.shiftKey)) { ev.preventDefault(); move(1); return; }
    if (k === 'ArrowUp' || (k === 'Tab' && ev.shiftKey)) { ev.preventDefault(); move(-1); return; }
    if (k === 'ArrowRight') { ev.preventDefault(); act(1); return; }
    if (k === 'ArrowLeft') { ev.preventDefault(); act(-1); return; }
    if (k === 'Enter' || k === ' ') { ev.preventDefault(); act(1, true); return; }
    if (k === 'q' || k === 'Q' || k === '[' || k === 'PageUp') { ev.preventDefault(); go(X.tab - 1); return; }
    if (k === 'e' || k === 'E' || k === ']' || k === 'PageDown') { ev.preventDefault(); go(X.tab + 1); return; }
    ev.stopPropagation();
  }

  // ---------------------------------------------------------------- a controller
  var MAP = { 0: 'a', 1: 'b', 4: 'lb', 5: 'rb', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
  function poll(now) {
    X.pad.raf = requestAnimationFrame(poll);
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], p = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    if (!p) return;
    var press = {};
    Object.keys(MAP).forEach(function (b) { if (p.buttons[b] && p.buttons[b].pressed) press[MAP[b]] = true; });
    var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ay < -0.55) press.up = true; if (ay > 0.55) press.down = true; if (ax < -0.55) press.left = true; if (ax > 0.55) press.right = true;
    Object.keys(press).concat(Object.keys(X.pad.held)).forEach(function (k) {
      var on = !!press[k], was = X.pad.held[k];
      if (on && !was) { X.pad.held[k] = now; X.pad.next[k] = now + 320; fire(k); }
      else if (on && was && /up|down|left|right/.test(k) && now > X.pad.next[k]) { X.pad.next[k] = now + 110; fire(k); }
      else if (!on && was) delete X.pad.held[k];
    });
  }
  function fire(k) {
    if (k === 'start') { if (X.open) close(); else open(); return; }
    if (!X.open) return;
    if (k === 'up') move(-1); else if (k === 'down') move(1); else if (k === 'left') act(-1); else if (k === 'right') act(1);
    else if (k === 'a') act(1, true); else if (k === 'b') close(); else if (k === 'lb') go(X.tab - 1); else if (k === 'rb') go(X.tab + 1);
  }

  T.initSettings = function () {
    box = T.$('#settings'); tabsEl = T.$('#xTabs'); listEl = T.$('#xList'); sideEl = T.$('#xSide'); padHint = T.$('#xPad'); bodyEl = T.$('.x-body', box);
    hiEl = el('div', { class: 'x-hi', 'aria-hidden': 'true' });
    T.$('#xClose').addEventListener('click', close);
    box.addEventListener('pointerdown', function (ev) { if (ev.target === box) close(); });
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('gamepadconnected', function () {
      X.pad.on = true; box.classList.add('pad');
      if (!X.pad.raf) X.pad.raf = requestAnimationFrame(poll);
      T.toast('Controller connected. Start opens the settings.');
    });
    window.addEventListener('gamepaddisconnected', function () { X.pad.on = false; box.classList.remove('pad'); });
    window.addEventListener('resize', function () { if (X.open) mark(); });
  };
})();

/* year: twelve months around a circle, today at the top, and your work in the middle as a graph you can turn.
   Each month is a small calendar page: the days of the week run clockwise and its weeks run inward. A day's mark is
   its commits: the radium core is yours and the cyan around it is the agents', by area. What is dated sits on its
   day: a fixed deadline is a diamond, a planned date a ring, something to send a square, and violet is what waits
   on you. Inside the ring, the publishing sprint and each month's total. In the middle, every project with what it
   is made of, who made it and where it runs, pulled together by what is built with what. Point at a project and the
   weeks it moved light up around the year; point at a day and that week's projects light up in the middle. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, E = T.E, SEED = T.SEED, el = T.el;
  var DAY = 864e5, TAU = Math.PI * 2;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INK = [236, 232, 228], RAD = [199, 239, 158], CYAN = [53, 224, 255], VIO = [142, 123, 255], VIOH = [165, 147, 255];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rng(seed) { var x = Math.floor(seed * 2147483646) + 1; return function () { x = x * 16807 % 2147483647; return (x - 1) / 2147483646; }; }
  function dkey(d) { return d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()); }
  function fromKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dkey(x); }
  var WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  var Y = { open: false, W: 0, H: 0, dpr: 1, rem: 16, cx: 0, cy: 0, R0: 0, R1: 0, rowH: 0, gap: 0.011, rot: 0, months: [],
    hover: null, pin: null, lit: null, cache: null, cacheKey: '', raf: 0, last: 0, today: '',
    yaw: 0.4, pitch: -0.32, spin: true, over: false, drag: null, nodes: [], links: [], byId: {}, gR: 0, gmode: T.store.get('yearMode', '3d'), mini: null };   // mini: null = by itself when part of the graph is out of view
  var GE = null;   // the graph engine, from the shared kit
  var host, cv, g, cardEl, keyEl, legendEl, rangeEl, sprintEl, runEl, leftEl, sideEl, lay = 'side';

  // ---------------------------------------------------------------- the record, by day
  var daily = {}, maxDay = 1;
  G.days.forEach(function (r) { var you = r[1], ag = r[2] + r[3] + r[4]; daily[r[0]] = { you: you, ag: ag }; maxDay = Math.max(maxDay, you + ag); });
  var recFrom = G.days[0][0], recTo = G.days[G.days.length - 1][0];
  // what is dated, by day: the schedule ahead, and what already shipped
  var RANK = { hard: 4, plan: 3, send: 2, done: 1 };
  var dated = {};
  function addDated(k, it) { (dated[k] = dated[k] || []).push(it); }
  SEED.schedule.forEach(function (s) { addDated(dkey(new Date(s.at)), { kind: s.hard ? 'hard' : s.minor ? 'send' : 'plan', s: s, title: s.title, ps: [s.p] }); });
  (SEED.tasks || []).forEach(function (t) { if (t.status === 'done' && t.at && t.real) addDated(t.at.slice(0, 10), { kind: 'done', s: t, title: t.title, ps: [t.p].concat(t.also || []) }); });
  Object.keys(dated).forEach(function (k) { dated[k].sort(function (a, b) { return RANK[b.kind] - RANK[a.kind]; }); });
  // the publishing pulse: posts on set days through the sprint
  var pulse = {};
  (function () {
    var pu = SEED.pulse; if (!pu) return;
    for (var d = fromKey(pu.from), end = fromKey(pu.to); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      var k = dkey(d);
      if (pu.days.indexOf(d.getDay()) >= 0 && pu.off.indexOf(k) < 0) pulse[k] = true;
    }
  })();
  // each project's weeks, Monday by Monday
  function weeksOf(pid) { var p = T.P.get(pid); return p && p.weeks ? Object.keys(p.weeks).filter(function (w) { var c = p.weeks[w]; return Object.keys(c).some(function (k) { return c[k] > 0; }); }) : []; }
  function weekTotal(pid, w) { var p = T.P.get(pid), c = p && p.weeks && p.weeks[w]; if (!c) return 0; var n = 0; Object.keys(c).forEach(function (k) { n += c[k]; }); return n; }
  function gatesOpen(s) { try { return T.openGates(s.id).length; } catch (e) { return 0; } }

  // ---------------------------------------------------------------- the months, laid around the circle
  function months(now) {
    var start = new Date(now.getFullYear(), now.getMonth() - 5, 1), out = [], total = 0;
    for (var i = 0; i < 12; i++) {
      var m0 = new Date(start.getFullYear(), start.getMonth() + i, 1), m1 = new Date(start.getFullYear(), start.getMonth() + i + 1, 1);
      var days = Math.round((m1 - m0) / DAY), lead = (m0.getDay() + 6) % 7;
      out.push({ y: m0.getFullYear(), m: m0.getMonth(), d0: m0, days: days, lead: lead, rows: Math.ceil((lead + days) / 7) });
      total += days;
    }
    var a = 0;
    out.forEach(function (m) { m.a0 = a; m.span = m.days / total * TAU; a += m.span; m.colW = (m.span - Y.gap) / 7; });
    return out;
  }
  function cellAng(m, d) { var i = m.lead + d - 1; return Y.rot + m.a0 + Y.gap / 2 + (i % 7 + 0.5) * m.colW; }
  function cellRad(m, d) { var i = m.lead + d - 1; return Y.R1 - (Math.floor(i / 7) + 0.5) * Y.rowH; }
  // inside the ring, time runs evenly through each month, for the sprint and the totals
  function linAng(d) {
    for (var i = 0; i < Y.months.length; i++) {
      var m = Y.months[i];
      if (d.getFullYear() === m.y && d.getMonth() === m.m) return Y.rot + m.a0 + Y.gap / 2 + ((d.getDate() - 1) + d.getHours() / 24) / m.days * (m.span - Y.gap);
    }
    return null;
  }
  function monthOf(d) { for (var i = 0; i < Y.months.length; i++) { var m = Y.months[i]; if (d.getFullYear() === m.y && d.getMonth() === m.m) return m; } return null; }

  // ---------------------------------------------------------------- the graph in the middle
  function buildGraph() {
    var N = [], byId = {}, L = [], seen = {};
    function node(id) {
      if (byId[id]) return byId[id];
      var e = E.get(id); if (!e) return null;
      var n = { id: id, e: e, band: e.band, deg: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, i: N.length };
      N.push(n); byId[id] = n; return n;
    }
    G.projects.forEach(function (p) { node('p:' + p.id); });
    T.links.forEach(function (l) {
      var a = node(l.a), b = node(l.b), k = l.a + '|' + l.b;
      if (!a || !b || seen[k]) return;
      seen[k] = 1; a.deg++; b.deg++;
      L.push({ a: a, b: b, band: l.band });
    });
    // notes sit beside what they are about, by the links the compiler made
    (T.notes || []).forEach(function (q) {
      var ls = (q.links || []).filter(function (id) { return E.has(id) && byId[id]; });
      if (!ls.length) return;
      var n = { id: 'q:' + q.id, e: { name: q.text.length > 44 ? q.text.slice(0, 43) + '\u2026' : q.text, band: 'q' }, q: q, band: 'q', deg: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, i: N.length };
      N.push(n); byId[n.id] = n;
      ls.forEach(function (id) { var b = byId[id]; n.deg++; b.deg++; L.push({ a: n, b: b, band: 'q' }); });
    });
    var maxC = 1;
    N.forEach(function (n) { if (n.band === 'p') maxC = Math.max(maxC, n.e.p.commits || 0); });
    N.forEach(function (n) {
      if (n.band === 'p') {
        var p = n.e.p, you = 0, ag = 0;
        Object.keys(p.weeks || {}).forEach(function (w) { var c = p.weeks[w]; you += c.person || 0; ag += (c.claude || 0) + (c.codex || 0) + (c.named || 0); });
        var share = you + ag ? you / (you + ag) : 0.5;
        n.size = 0.5 + 1.5 * Math.sqrt((p.commits || 0) / maxC);
        n.col = p.src === 'notes' ? INK : share >= 0.5 ? mix(INK, RAD, 0.3 + 0.6 * (share - 0.5) * 2) : mix(INK, CYAN, 0.25 + 0.6 * (0.5 - share) * 2);
        n.notes = p.src === 'notes';
      } else if (n.band === 'q') { n.size = 0.5; n.col = INK; }
      else {
        n.size = 0.32 + 0.16 * Math.sqrt(n.deg);
        var tn = T.tint ? T.tint(n.e) : null;
        n.col = n.band === 'a' ? (n.e.kind === 'person' ? RAD : CYAN) : (tn && tn !== '236,232,228' ? tn.split(',').map(Number) : INK);
      }
    });
    // the shared engine lays it out, projects it and owns the interactions; the drawing stays here
    if (GE) GE.destroy();
    GE = ASOC.Graph.create({
      nodes: N.map(function (n) { n.group = n.band === 'p' ? n.e.p.cluster : null; return n; }),
      links: L.map(function (l) { return { a: l.a.id, b: l.b.id, band: l.band, hub: l.band === 'a' || l.band === 'n' || l.band === 'h' ? 0.1 : l.band === 'l' ? 0.4 : l.band === 'q' ? 1.6 : 1 }; }),
      mode: Y.gmode,
      options: { hull: true, snap: true, history: true, forceDrag: true, fixSize: true, minZoom: 0.5, maxZoom: 3.2,
        within: function (x, y) { var dx = x - Y.cx, dy = y - Y.cy; return Math.sqrt(dx * dx + dy * dy) < Y.R0 - Y.rem * 0.6; },
        bounds: function () { var r = Y.gR * 0.92; return { x: Y.cx - r, y: Y.cy - r, w: r * 2, h: r * 2 }; }, keep: 0.4 },
      on: {
        hover: function (id) { var h = id ? { kind: 'node', id: id } : null; if (!same(h, Y.hover)) { Y.hover = h; if (h && T.sfx) T.sfx('hover'); setLit(); } Y.over = !!id; kick(); },
        select: function (ids) { Y.pin = ids.length === 1 ? { kind: 'node', id: ids[0] } : null; Y.sel = ids; if (ids.length && T.sfx) T.sfx('select'); setLit(); kick(); },
        focus: function (id) { Y.spin = false; if (T.sfx) T.sfx('open'); },
        change: function (kind) { if (kind === 'collapse' || kind === 'expand' || kind === 'mode') { Y.spin = false; paintLegend(); } kick(); },
        tooltip: function (id, x, y) { if (id && id.indexOf('q:') !== 0 && E.get(id) && x != null) T.tip.show(T.describeNode(id), x, y); else T.tip.hide(); },
        context: function (id, x, y) { contextMenu(id, x, y); },
        link: function (a, b) { noteLink(a, b); },
        rename: function (id) { var n = Y.byId[id]; if (n && n.q) T.noteTools(n.q, null); }
      },
      onFrame: function () { kick(); }
    });
    GE.state.yaw = Y.yaw; GE.state.pitch = Y.pitch;
    GE.layout(420);
    if (Y.gmode === '2d') { GE.state.mode = '3d'; GE.setMode('2d', true); GE.state.morph = null; }
    GE.attach(cv);
    paintTools(); paintLegend();
    Y.nodes = GE.state.nodes; Y.links = GE.state.links; Y.byId = GE.state.byId;
  }
  function project(n) { /* the engine projects every node each frame */ void n; }
  // a note dragged onto something with shift ties the two (CreateEdge)
  function noteLink(a, b) {
    var qa = a.indexOf('q:') === 0 ? Y.byId[a] : null, qb = b.indexOf('q:') === 0 ? Y.byId[b] : null;
    var q = qa ? qa.q : qb ? qb.q : null, target = qa ? b : qb ? a : null;
    if (!q || !target || !E.has(target)) { T.toast('Drag a note onto a project, a module or a platform to tie them.'); return; }
    if ((q.links || []).indexOf(target) < 0) { q.links = (q.links || []).concat([target]); q.why = q.why || {}; q.why[target] = 'you'; T.saveNotes(); T.toast('Tied the note to ' + E.get(target).name + '.'); if (T.sfx) T.sfx('done'); }
  }
  // right-click: what you can do to a node
  function contextMenu(id, x, y) {
    var n = id && Y.byId[id];
    T.openPop({ getBoundingClientRect: function () { return { left: x, right: x, top: y, bottom: y, width: 0, height: 0 }; } }, function (pop) {
      function act(label, fn) { pop.appendChild(el('button', { class: 'hud-l', style: { display: 'block', margin: '.3rem 0' }, on: { click: function () { T.closePop(); fn(); } } }, label)); }
      if (n) {
        pop.appendChild(el('b', { style: { display: 'block', 'margin-bottom': '.4rem' } }, n.e ? n.e.name : id));
        if (E.has(id)) act(S.lens === id ? 'Clear the lens' : 'Make it the lens', function () { T.setLens(id); });
        act('Focus', function () { GE.focus(id); });
        act(n.pinned ? 'Unpin' : 'Pin where it is', function () { GE.pin(id); kick(); });
        if (n.group) act(GE.isCollapsed(n.group) ? 'Expand ' + T.clusterName[n.group] : 'Collapse ' + T.clusterName[n.group], function () { if (GE.isCollapsed(n.group)) GE.expand(n.group); else GE.collapse(n.group); });
        if (n.isGroup) act('Expand', function () { GE.expand(n.group); });
      } else {
        act('Fit everything', function () { GE.fit(); });
        act('Reset the view', function () { GE.reset(); });
        act(Y.gmode === '3d' ? 'Flat (2D)' : 'Depth (3D)', function () { setGraphMode(Y.gmode === '3d' ? '2d' : '3d'); });
        act(Y.mini === true ? 'Minimap: hide' : Y.mini === false ? 'Minimap: by itself when you are lost' : 'Minimap: keep it shown', cycleMini);
        act(GE.options.fisheye ? 'Fisheye off' : 'Fisheye', function () { GE.set('fisheye', !GE.options.fisheye); });
        act(GE.options.edgeLens ? 'Edge lens off' : 'Edge lens', function () { GE.set('edgeLens', !GE.options.edgeLens); });
        act(GE.options.grid ? 'Grid off' : 'Grid (2D)', function () { GE.set('grid', !GE.options.grid); });
        if (GE.canUndo()) act('Undo', function () { GE.undo(); kick(); });
        if (GE.canRedo()) act('Redo', function () { GE.redo(); kick(); });
      }
    });
  }
  function setGraphMode(mode) {
    Y.gmode = mode; T.store.set('yearMode', mode);
    if (GE) GE.setMode(mode);
    Y.spin = mode === '3d';
    paintTools();
    if (T.sfx) T.sfx('select');
    kick();
  }
  T.yearGraphMode = setGraphMode;
  // the toolbar under the title: what the graph can do, in words
  function paintTools() {
    var tb = T.$('#yearTools'); if (!tb || !GE) return;
    T.clear(tb);
    function btn(label, on, fn, title) { tb.appendChild(el('button', { class: 'hud-l' + (on ? ' on' : ''), 'aria-pressed': on == null ? null : String(!!on), title: title || null, on: { click: function () { fn(); paintTools(); kick(); } } }, label)); }
    btn(Y.gmode === '3d' ? '3D' : '2D', Y.gmode === '3d', function () { setGraphMode(Y.gmode === '3d' ? '2d' : '3d'); }, 'Depth or flat (V)');
    btn('fit', null, function () { GE.fit(); }, 'Fit everything (0)');
    btn('reset', null, function () { GE.reset(); Y.spin = Y.gmode === '3d'; }, 'Back to the first view (R)');
    btn('map', Y.mini == null ? showMini() : Y.mini, cycleMini, Y.mini == null ? 'Minimap: appears by itself when part of the graph is out of view (M cycles: keep, hide, by itself)' : Y.mini ? 'Minimap: kept shown (M)' : 'Minimap: hidden (M)');
    btn('magnify', GE.options.fisheye, function () { GE.set('fisheye', !GE.options.fisheye); }, 'Fisheye under the pointer');
    btn('edge lens', GE.options.edgeLens, function () { GE.set('edgeLens', !GE.options.edgeLens); }, 'Only the links near the pointer');
    btn('bundle', GE.options.bundle, function () { GE.set('bundle', !GE.options.bundle); }, 'Bend links between groups together');
    btn('bubbles', Y.bubbles !== false, function () { Y.bubbles = Y.bubbles === false; }, 'Outline each group (flat)');
    btn('grid', GE.options.grid, function () { GE.set('grid', !GE.options.grid); }, 'A grid behind the plane (flat)');
    btn('undo', null, function () { GE.undo(); }, 'Undo (⌘Z)');
    btn('redo', null, function () { GE.redo(); }, 'Redo (⇧⌘Z)');
  }
  // the legend: the groups, with their counts; a click folds or unfolds one
  function paintLegend() {
    if (!legendEl || !GE) return;
    T.clear(legendEl);
    GE.legend().forEach(function (gl) {
      legendEl.appendChild(el('button', { class: 'chip' + (gl.collapsed ? ' off' : ''), 'aria-pressed': String(!gl.collapsed), title: gl.collapsed ? 'Unfold' : 'Fold into one node',
        on: { click: function () { if (gl.collapsed) GE.expand(gl.group); else GE.collapse(gl.group); paintLegend(); kick(); },
          pointerenter: function () { Y.hover = { kind: 'node', id: 'c:' + gl.group }; setLit(); kick(); }, pointerleave: function () { if (Y.hover && Y.hover.id === 'c:' + gl.group) { Y.hover = null; setLit(); kick(); } } } },
        (T.clusterName[gl.group] || gl.group) + ' ', el('span', { class: 'n' }, String(gl.n))));
    });
  }

  // ---------------------------------------------------------------- what is lit
  function litFor(h) {
    if (!h) return null;
    var nodes = new Set(), weeks = new Set(), days = new Set();
    function addProject(pid) {
      nodes.add('p:' + pid);
      weeksOf(pid).forEach(function (w) { weeks.add(w); });
      Object.keys(dated).forEach(function (k) { if (dated[k].some(function (it) { return it.ps.indexOf(pid) >= 0; })) days.add(k); });
    }
    if (h.kind === 'node') {
      if (h.id.indexOf('q:') === 0) {
        var qn = Y.byId[h.id]; if (!qn) return null;
        nodes.add(h.id);
        (qn.q.links || []).forEach(function (id) { if (E.has(id)) { nodes.add(id); if (id.indexOf('p:') === 0) addProject(id.slice(2)); } });
        return { nodes: nodes, weeks: weeks, days: days, from: h };
      }
      var e = E.get(h.id);
      if (!e) return null;
      nodes.add(h.id);
      if (e.band === 'p') { addProject(e.p.id); T.neighbours(h.id).forEach(function (id) { nodes.add(id); }); }
      else if (e.band === 'c') G.projects.forEach(function (p) { if (p.cluster === e.key) addProject(p.id); });
      else T.neighbours(h.id).forEach(function (id) { if (id.indexOf('p:') === 0) addProject(id.slice(2)); });
      (T.notes || []).forEach(function (q) { if ((q.links || []).indexOf(h.id) >= 0 && Y.byId['q:' + q.id]) nodes.add('q:' + q.id); });
      return { nodes: nodes, weeks: weeks, days: days, from: h };
    }
    if (h.kind === 'day') {
      var w = mondayOf(fromKey(h.k));
      weeks.add(w); days.add(h.k);
      G.projects.forEach(function (p) { if (weekTotal(p.id, w) > 0) nodes.add('p:' + p.id); });
      (dated[h.k] || []).forEach(function (it) { it.ps.forEach(function (pid) { nodes.add('p:' + pid); }); });
      return { nodes: nodes, weeks: weeks, days: days, from: h };
    }
    return null;
  }
  function setLit() {
    var h = Y.pin || Y.hover;
    if (!h && S.lens && E.get(S.lens)) h = { kind: 'node', id: S.lens, lens: true };
    Y.lit = litFor(h);
    paintCard(h);
    var d = Y.pin || Y.hover;
    if (runEl) T.$$('.rw-r', runEl).forEach(function (r) { r.classList.toggle('on', !!d && d.kind === 'day' && d.k === r.getAttribute('data-k')); });
  }

  // ---------------------------------------------------------------- drawing: the calendar, kept as an image
  function diamond(x, y, r, col, fill) {
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
    if (fill) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); }
  }
  function drawCalendar(c) {
    var rem = Y.rem, now = new Date(), todayK = dkey(now), lit = Y.lit, R1 = Y.R1, R0 = Y.R0;
    c.setTransform(Y.dpr, 0, 0, Y.dpr, 0, 0);
    c.clearRect(0, 0, Y.W, Y.H);
    var gsave = g; g = c;
    var small = Y.rowH < 15, tiny = Y.rowH < 11;
    Y.months.forEach(function (m) {
      var cur = m.y === now.getFullYear() && m.m === now.getMonth(), mid = Y.rot + m.a0 + m.span / 2;
      // the month's name outside, written along the circle and turned to read upright
      var lr = R1 + rem * (small ? 0.85 : 1.5), lx = Y.cx + Math.cos(mid) * lr, ly = Y.cy + Math.sin(mid) * lr, up = Math.sin(mid) > 0.05;
      c.save(); c.translate(lx, ly); c.rotate(up ? mid - Math.PI / 2 : mid + Math.PI / 2);
      c.font = '500 ' + Math.round(rem * (small ? 0.56 : 0.66)) + 'px ' + T.SANS; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = rgba(INK, cur ? 0.95 : 0.5);
      var name = (small ? T.MON[m.m] : T.MONL[m.m]).toUpperCase() + (m.m === 0 || m === Y.months[0] ? ' ' + m.y : '');
      c.fillText(name.split('').join(String.fromCharCode(8202)), 0, 0);
      c.restore();
      // the days of the week over this month's page, for the month you are in
      if (cur && !small) {
        c.font = '400 ' + Math.round(rem * 0.44) + 'px ' + T.MONO; c.fillStyle = rgba(INK, 0.42); c.textAlign = 'center'; c.textBaseline = 'middle';
        for (var w = 0; w < 7; w++) {
          var a = Y.rot + m.a0 + Y.gap / 2 + (w + 0.5) * m.colW, rr = R1 + rem * 0.85;
          c.fillText(WD[w], Y.cx + Math.cos(a) * rr, Y.cy + Math.sin(a) * rr);
        }
      }
      for (var d = 1; d <= m.days; d++) {
        var dt = new Date(m.y, m.m, d), k = dkey(dt), a2 = cellAng(m, d), r = cellRad(m, d);
        var x = Y.cx + Math.cos(a2) * r, y = Y.cy + Math.sin(a2) * r;
        var cw = m.colW * r, maxR = Math.max(1.5, Math.min(Y.rowH, cw) * 0.47);
        var on = !lit || lit.weeks.has(mondayOf(dt)) || lit.days.has(k), dim = on ? 1 : 0.2;
        var rec = daily[k], future = k > todayK;
        if (rec && rec.you + rec.ag > 0) {
          // the day as a cell: the agents' commits are the membrane, yours the nucleus
          var tot = rec.you + rec.ag, rt = Math.max(1.3, maxR * Math.sqrt(tot / maxDay)), ry = rec.you ? Math.max(0.9, maxR * Math.sqrt(rec.you / maxDay)) : 0;
          if (rt < 2.2) { c.fillStyle = rgba(rec.ag ? CYAN : RAD, 0.8 * dim); c.beginPath(); c.arc(x, y, rt, 0, TAU); c.fill(); }
          else if (!rec.ag) T.cell(c, x, y, rt, 'd' + k, { fill: rgba(RAD, 0.95 * dim), wob: 0.13 });
          else T.cell(c, x, y, rt, 'd' + k, { fill: rgba(CYAN, 0.72 * dim), wob: 0.13, nucleus: ry ? { r: Math.min(ry, rt * 0.82) / rt, fill: rgba(RAD, 0.95 * dim) } : null });
        } else if (rec) {
          c.fillStyle = rgba(INK, 0.26 * dim); c.beginPath(); c.arc(x, y, 1, 0, TAU); c.fill();
        } else if (!future) {
          c.strokeStyle = rgba(INK, (on && lit ? 0.5 : 0.2) * (on ? 1 : 0.6)); c.lineWidth = 1; c.beginPath(); c.arc(x, y, Math.max(1.4, maxR * 0.16), 0, TAU); c.stroke();
        } else {
          c.fillStyle = rgba(INK, (pulse[k] ? 0.42 : 0.17) * dim); c.beginPath(); c.arc(x, y, pulse[k] ? 1.25 : 0.95, 0, TAU); c.fill();
        }
        var its = dated[k];
        if (its) {
          var top = its[0], mk = Math.max(3.2, maxR * 0.62), vio = its.some(function (it) { return it.kind !== 'done' && gatesOpen(it.s) > 0; });
          var col = vio ? VIOH : INK, al = (top.kind === 'done' ? 0.62 : 0.95) * dim;
          if (top.kind === 'hard') { diamond(x, y, mk * 1.08, Y.field, true); diamond(x, y, mk * 1.08, rgba(col, al), !!top.s.committed); }
          else if (top.kind === 'plan') { c.fillStyle = Y.field; c.beginPath(); c.arc(x, y, mk * 0.8, 0, TAU); c.fill(); c.strokeStyle = rgba(col, al); c.lineWidth = 1.2; c.stroke(); }
          else if (top.kind === 'send') { var q = mk * 0.68; c.fillStyle = Y.field; c.fillRect(x - q, y - q, q * 2, q * 2); c.strokeStyle = rgba(col, al * 0.8); c.lineWidth = 1; c.strokeRect(x - q, y - q, q * 2, q * 2); }
          else { var rr2 = (rec && rec.you + rec.ag > 0 ? Math.max(1.3, maxR * Math.sqrt((rec.you + rec.ag) / maxDay)) : 1.5) + 2.6; c.strokeStyle = rgba(INK, al); c.lineWidth = 1; c.beginPath(); c.arc(x, y, rr2, 0, TAU); c.stroke(); }
          if (its.length > 1 && !small) { c.font = '400 ' + Math.round(rem * 0.4) + 'px ' + T.MONO; c.fillStyle = rgba(INK, 0.6 * dim); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('+' + (its.length - 1), x + mk * 1.1, y - mk * 0.9); }
        }
        if (k === todayK) { var hl = c.createRadialGradient(x, y, 0, x, y, maxR * 1.9 + 4); hl.addColorStop(0, rgba(INK, 0.3)); hl.addColorStop(1, rgba(INK, 0)); c.fillStyle = hl; c.beginPath(); c.arc(x, y, maxR * 1.9 + 4, 0, TAU); c.fill(); }
        var pin = Y.pin && Y.pin.kind === 'day' && Y.pin.k === k, hov = Y.hover && Y.hover.kind === 'day' && Y.hover.k === k;
        if (pin || hov) { c.strokeStyle = rgba(INK, pin ? 0.85 : 0.5); c.lineWidth = 1; c.beginPath(); c.arc(x, y, maxR + 2.5, 0, TAU); c.stroke(); }
      }
      // the month's total, just inside the ring
      var tr = R0 - rem * (small ? 1.05 : 1.3), tx = Y.cx + Math.cos(mid) * tr, ty = Y.cy + Math.sin(mid) * tr;
      var sum = 0, recDays = 0, ahead = 0;
      for (var d2 = 1; d2 <= m.days; d2++) {
        var k2 = dkey(new Date(m.y, m.m, d2)), r2 = daily[k2];
        if (r2) { sum += r2.you + r2.ag; recDays++; }
        if (k2 > todayK && dated[k2]) ahead += dated[k2].filter(function (it) { return it.kind !== 'done'; }).length;
      }
      var txt = recDays ? T.int(sum) : ahead ? T.plural(ahead, 'date') : '';
      if (txt && !tiny) {
        c.save(); c.translate(tx, ty); c.rotate(Math.sin(mid) > 0.05 ? mid - Math.PI / 2 : mid + Math.PI / 2);
        c.font = '400 ' + Math.round(rem * (small ? 0.46 : 0.52)) + 'px ' + T.MONO; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = rgba(INK, recDays ? 0.55 : 0.4); c.fillText(txt, 0, 0);
        c.restore();
      }
    });
    // the publishing sprint, as a line inside the ring; each post on it a dot
    var sp = SEED.sprint, rs = R0 - rem * (small ? 0.42 : 0.55);
    if (sp) {
      var a0 = linAng(fromKey(sp.from)), a1 = linAng(new Date(fromKey(sp.to).getTime() + DAY - 1));
      if (a0 != null && a1 != null) {
        if (a1 < a0) a1 += TAU;
        c.strokeStyle = rgba(INK, 0.3); c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath(); c.arc(Y.cx, Y.cy, rs, a0, a1); c.stroke(); c.lineCap = 'butt';
        Object.keys(pulse).forEach(function (k) {
          var a = linAng(new Date(fromKey(k).getTime() + DAY / 3)); if (a == null) return;
          c.fillStyle = rgba(INK, k > todayK ? 0.62 : 0.3); c.beginPath(); c.arc(Y.cx + Math.cos(a) * rs, Y.cy + Math.sin(a) * rs, 1.3, 0, TAU); c.fill();
        });
      }
    }
    // today: a mark outside the ring, at the top
    var tm = monthOf(now);
    if (tm) {
      var at = cellAng(tm, now.getDate()), r3 = R1 + rem * 0.08, s3 = rem * (small ? 0.2 : 0.24);
      c.fillStyle = rgba(INK, 0.95); c.beginPath();
      c.moveTo(Y.cx + Math.cos(at) * r3, Y.cy + Math.sin(at) * r3);
      c.lineTo(Y.cx + Math.cos(at) * (r3 + s3 * 1.6) + Math.cos(at + Math.PI / 2) * s3, Y.cy + Math.sin(at) * (r3 + s3 * 1.6) + Math.sin(at + Math.PI / 2) * s3);
      c.lineTo(Y.cx + Math.cos(at) * (r3 + s3 * 1.6) - Math.cos(at + Math.PI / 2) * s3, Y.cy + Math.sin(at) * (r3 + s3 * 1.6) - Math.sin(at + Math.PI / 2) * s3);
      c.closePath(); c.fill();
    }
    g = gsave;
  }

  // ---------------------------------------------------------------- drawing: the graph, every frame it moves
  function star4(x, y, r, col) {
    g.fillStyle = col; g.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.3 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }
  function drawGraph() {
    var lit = Y.lit, ln = lit ? lit.nodes : null, rem = Y.rem, unit = Math.max(2.2, Y.gR * 0.016);
    if (!GE) return;
    GE.size(Y.W, Y.H, Y.cx, Y.cy, Y.gR);
    GE.project();
    var moving = GE.state.moving, sel = new Set(GE.selected()), flat2 = Y.gmode === '2d', pulse = GE.pulse();
    // the graph never leaves its ground: everything inside the ring is clipped to it
    g.save(); g.beginPath(); g.arc(Y.cx, Y.cy, Y.R0 - rem * 0.5, 0, TAU); g.clip();
    // flat: each group outlined as a soft bubble, so the groups read as combos
    if (flat2 && Y.bubbles !== false) G.clusters.forEach(function (c) {
      var ids = GE.groupMembers(c[0]); if (ids.length < 2) return;
      var hot = lit && lit.from && lit.from.id === 'c:' + c[0];
      GE.drawBubble(g, ids, rgba(INK, hot ? 0.07 : 0.03), rgba(INK, hot ? 0.4 : 0.12), rem * 1.1);
    });
    // links first, faint; the lit ones brighter
    g.lineWidth = 1;
    GE.visibleLinks().forEach(function (l) {
      if (moving && !(ln && ln.has(l.a.id) && ln.has(l.b.id)) && Math.random() > 0.5) return;   // a cheaper frame while the view moves
      var on = ln && ln.has(l.a.id) && ln.has(l.b.id), fog = 0.35 + 0.65 * clamp((1 - (l.a.sz + l.b.sz) / 2) / 2, 0, 1);
      var a = ln ? (on ? 0.42 : 0.025) : 0.075;
      if (a * fog < 0.012) return;
      g.strokeStyle = rgba(l.band === 'a' ? (l.b.col || INK) : INK, a * fog);
      var cp = GE.linkPath(l);
      g.beginPath(); g.moveTo(l.a.sx, l.a.sy); if (cp) g.quadraticCurveTo(cp[0], cp[1], l.b.sx, l.b.sy); else g.lineTo(l.b.sx, l.b.sy); g.stroke();
    });
    var order = Y.nodes.filter(function (n) { return !n.hidden; }).sort(function (a, b) { return b.sz - a.sz; });
    order.forEach(function (n) {
      // nodes keep their size under zoom (grow only a little), so zooming spreads the graph rather than swelling it
      var fog = 0.3 + 0.7 * clamp((1 - n.sz) / 2, 0, 1), on = !ln || ln.has(n.id), a = (on ? 1 : 0.16) * fog, r = n.size * unit * n.sk / Math.pow(GE.state.zoom, 0.7);
      if (n.isGroup) {
        // a folded group: a cell the size of its members, named
        T.cell(g, n.sx, n.sy, Math.max(6, r * 1.6), n.id, { fill: rgba(INK, 0.12 * a), stroke: rgba(INK, 0.7 * a), wob: 0.1, n: 9 });
        n.e = n.e || { name: T.clusterName[n.group] || n.group, band: 'c' };
        n.hitR = Math.max(8, r * 1.8);
        return;
      }
      if (sel.has(n.id)) { g.strokeStyle = rgba(VIOH, 0.55 + 0.45 * pulse); g.lineWidth = 1.2; g.beginPath(); g.arc(n.sx, n.sy, Math.max(5, r * 1.5) + pulse * 2, 0, TAU); g.stroke(); g.lineWidth = 1; }
      if (n.pinned) { g.fillStyle = rgba(INK, 0.6); g.fillRect(n.sx - 1, n.sy - Math.max(5, r * 1.5) - 4, 2, 3); }
      if (n.band === 'p') {
        if (n.notes) { g.strokeStyle = rgba(n.col, 0.75 * a); g.lineWidth = 1; g.beginPath(); g.arc(n.sx, n.sy, Math.max(1.8, r * 0.7), 0, TAU); g.stroke(); }
        else {
          var gl = g.createRadialGradient(n.sx, n.sy, 0, n.sx, n.sy, r * 2.4);
          gl.addColorStop(0, rgba(n.col, 0.95 * a)); gl.addColorStop(0.32, rgba(n.col, 0.5 * a)); gl.addColorStop(1, rgba(n.col, 0));
          g.fillStyle = gl; g.beginPath(); g.arc(n.sx, n.sy, r * 2.4, 0, TAU); g.fill();
        }
      } else if (n.band === 's') star4(n.sx, n.sy, Math.max(2.4, r * 1.25), rgba(INK, 0.85 * a));
      else if (n.band === 'q') { g.strokeStyle = rgba(INK, 0.7 * a); g.lineWidth = 1; g.beginPath(); g.arc(n.sx, n.sy, Math.max(2, r * 0.9), 0, TAU); g.stroke(); g.fillStyle = rgba(INK, 0.5 * a); g.beginPath(); g.arc(n.sx, n.sy, 0.9, 0, TAU); g.fill(); }
      else if (T.brandOf && T.brandOf(n.e) && ASOC.brands.draw(g, n.e.name, n.sx, n.sy, Math.max(7, r * 2.6), rgba(n.col, 0.9 * a))) { /* the brand's own mark */ }
      else if (n.band === 'f' && T.drawGlyph) T.drawGlyph(g, n.e.icon, n.sx, n.sy, Math.max(7, r * 2.6), rgba(n.col, 0.8 * a));
      else { g.fillStyle = rgba(n.col, (n.band === 'a' ? 0.9 : n.col !== INK ? 0.85 : 0.55) * a); g.beginPath(); g.arc(n.sx, n.sy, Math.max(1, r * 0.55), 0, TAU); g.fill(); }
      n.hitR = Math.max(6, r * 1.6);
    });
    // names: what is lit, what you point at, and otherwise the largest projects
    var placed = [], fs = Math.round(clamp(Y.gR * 0.04, rem * 0.5, rem * 0.72));
    g.font = '400 ' + fs + 'px ' + T.SANS; g.textBaseline = 'middle';
    var fromP = !!(lit && lit.from && lit.from.kind === 'node' && String(lit.from.id).indexOf('p:') === 0);
    if (moving) { drawExtras(); g.restore(); drawHint(); return; }
    GE.labelBoxes = {};
    var want = order.slice().reverse().filter(function (n) {
      if (n.isGroup || sel.has(n.id)) return true;
      if (Y.hover && Y.hover.kind === 'node' && Y.hover.id === n.id) return true;
      if (flat2 && !ln) return true;   // flat, everything that fits gets its name
      if (ln) return ln.has(n.id) && (n.band === 'p' || n.band === 'q' || fromP || n.id === lit.from.id);
      return n.band === 'p' && n.size > 1.15;
    });
    want.sort(function (a, b) {
      var ha = Y.hover && Y.hover.id === a.id ? 1 : 0, hb = Y.hover && Y.hover.id === b.id ? 1 : 0;
      return hb - ha || (b.band === 'p') - (a.band === 'p') || b.size - a.size;
    });
    want.forEach(function (n) {
      var t = n.e.name;
      g.font = (n.band === 'p' ? '400 ' + fs : '400 ' + Math.round(fs * 0.86)) + 'px ' + T.SANS;
      var zk = n.sk / Math.pow(GE.state.zoom, 0.7), w = g.measureText(t).width, x = n.sx + (n.band === 'f' ? Math.max(7, n.size * unit * zk * 2.6) * 0.6 : n.size * unit * zk) + 4, y = n.sy;
      var box = [x - 2, y - fs * 0.7, x + w + 2, y + fs * 0.7];
      if (placed.some(function (q) { return box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]; })) return;
      placed.push(box); GE.labelBoxes[n.id] = box;
      var fog = 0.4 + 0.6 * clamp((1 - n.sz) / 2, 0, 1), hot = Y.hover && Y.hover.id === n.id;
      g.fillStyle = rgba(INK, (hot ? 1 : ln ? (n.band === 'p' ? 0.85 : 0.6) : 0.5) * fog); g.textAlign = 'left'; g.fillText(t, x, y);
    });
    drawExtras();
    g.restore();
    drawHint();
  }
  // the engine's overlays (brush, lasso, hull, snap guides, lenses) and, when asked, the minimap in the ring's lower part
  function cycleMini() { Y.mini = Y.mini == null ? true : Y.mini ? false : null; paintTools(); kick(); }
  // the minimap shows itself when any of the graph has left the ground, or past a zoom where you may not know where you are
  function showMini() { if (Y.mini != null) return Y.mini; var v = GE.viewInfo(); return v.inside < 0.9 || v.zoom >= 1.6; }
  function drawExtras() {
    GE.drawOverlays(g, INK);
    if (showMini()) GE.drawMinimap(g, Y.cx - Y.rem * 4, Y.cy + Y.gR - Y.rem * 3.4, Y.rem * 8, Y.rem * 4.2, { ink: INK });
  }
  function drawHint() {
    if (Y.gmode === '2d' || !Y.spin) {
      // a small legend of what the keys do, only while the graph is being worked
      g.font = '400 ' + Math.round(Y.rem * 0.42) + 'px ' + T.MONO; g.fillStyle = rgba(INK, 0.3); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText((Y.gmode === '2d' ? 'drag pans' : 'drag turns') + ' · wheel zooms · shift-drag brushes · alt-drag lassos · double-click focuses · right-click for more', Y.cx, Y.cy + Y.R0 - Y.rem * 0.9);
    }
  }

  // ---------------------------------------------------------------- frame
  function frame(now) {
    Y.raf = 0;
    if (!Y.open) return;
    var dt = Math.min(0.1, (now - (Y.last || now)) / 1000); Y.last = now;
    var turning = Y.gmode === '3d' && Y.spin && !Y.over && !Y.drag && !(GE && GE.state.drag) && !reduce && T.canopy && T.canopy.drift;
    if (turning && GE) GE.state.yaw += dt * TAU / 150;
    var animating = GE && GE.step(now);
    if (GE) {
      var want = clamp((GE.state.zoom - 1) / 1.6, 0, 1);
      if (Math.abs(want - (Y.expand || 0)) > 0.02) { Y.expand = want; size(); clearTimeout(Y.replanT); Y.replanT = setTimeout(paintPlan, 260); }
    }
    var key = Y.W + 'x' + Y.H + '|' + Y.today + '|' + (Y.lit ? (Y.lit.from.kind + ':' + (Y.lit.from.id || Y.lit.from.k)) : '') + '|' + (Y.pin ? Y.pin.k || Y.pin.id : '') + '|' + (Y.hover && Y.hover.kind === 'day' ? Y.hover.k : '') + '|' + Y.field;
    if (key !== Y.cacheKey) { drawCalendar(Y.cache.getContext('2d')); Y.cacheKey = key; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(Y.cache, 0, 0);
    g.setTransform(Y.dpr, 0, 0, Y.dpr, 0, 0);
    drawGraph();
    if (turning || Y.drag || animating || (GE && GE.state.drag)) Y.raf = requestAnimationFrame(frame);
  }
  function kick() { if (!Y.raf && Y.open) Y.raf = requestAnimationFrame(frame); }

  // ---------------------------------------------------------------- size
  function size() {
    var W = window.innerWidth, H = window.innerHeight, rem = Y.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var dpr = T.pxr();
    if (W * H * dpr * dpr > 9e6) dpr = Math.max(1, Math.sqrt(9e6 / (W * H)));
    Y.W = W; Y.H = H; Y.dpr = dpr;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    Y.cache.width = cv.width; Y.cache.height = cv.height;
    var head = rem * 3.4, label = rem * (W < 760 ? 1.2 : 1.8), R1, lay;
    var full = (H - head - rem * 1.2) / 2 - label, side = (W - 2 * (full + label)) / 2;
    lay = side >= rem * 26 ? 'side' : W > H * 1.15 ? 'foot' : 'under';
    // zooming the graph asks for room: the ring moves outward into the sides and its band thins (Y.expand 0..1)
    var ex = Y.expand || 0;
    if (lay === 'side' && ex > 0) full += Math.min(side - rem * 26, side * 0.45) * ex;
    host.setAttribute('data-lay', lay);
    // the three days stand side by side when the past side is wide enough for them
    host.setAttribute('data-cols', lay === 'side' && (W - 2 * (full + label)) / 2 >= rem * 58 ? '3' : '1');
    // under the ring, the ring gives way to what is written there
    var fh = lay === 'side' ? 0 : Math.min(T.$('#yearF').offsetHeight, H * (lay === 'foot' ? 0.4 : 0.55));
    if (lay === 'side') R1 = full;
    else if (lay === 'foot') R1 = Math.min(W / 2 - label - rem, (H - head - fh - rem * 1.8) / 2 - label);
    else R1 = Math.min(W / 2 - label - 8, (H - head - fh - rem * 1.4) / 2 - label);
    Y.cx = W / 2; Y.cy = head + label + Math.max(80, R1);
    Y.R1 = Math.max(80, R1);
    host.style.setProperty('--ring-l', Math.round(Y.cx - Y.R1 - label) + 'px');
    host.style.setProperty('--ring-r', Math.round(Y.cx + Y.R1 + label) + 'px');
    host.style.setProperty('--foot-top', Math.round(Y.cy + Y.R1 + label + rem * 0.4) + 'px');
    var base0 = Y.R1 < 220 ? 0.6 : 0.64;
    Y.R0 = Y.R1 * (base0 + (0.9 - base0) * ex);
    Y.rowH = (Y.R1 - Y.R0) / 6;
    Y.gR = Y.R0 - rem * (Y.rowH < 15 ? 1.9 : 2.5);
    Y.field = T.fieldA ? T.fieldA(1) : '#000';
    Y.months = months(new Date());
    var now = new Date(), tm = monthOf(now);
    Y.rot = 0;
    if (tm) Y.rot = -Math.PI / 2 - (cellAng(tm, now.getDate()));
    Y.today = dkey(now);
    var first = Y.months[0], last = Y.months[11], nm = W < 760 ? T.MON : T.MONL;
    rangeEl.textContent = nm[first.m] + ' ' + first.y + ' to ' + nm[last.m] + ' ' + last.y + (W < 760 ? '' : ', today at the top');
    Y.cacheKey = '';
  }

  // ---------------------------------------------------------------- the card under the year
  function paintCard(h) {
    T.clear(cardEl);
    var k = '', t = '', s = '', vio = false;
    if (!h) {
      k = 'The year';
      t = '';
      s = 'Point at a project in the middle to see the weeks it moved, or at a day to see that week’s projects.';
    } else if (h.kind === 'day') {
      var d = fromKey(h.k), rec = daily[h.k], its = dated[h.k] || [], todayK = dkey(new Date());
      k = T.DAY[d.getDay()] + (h.k === todayK ? ', today' : '');
      t = d.getDate() + ' ' + T.MONL[d.getMonth()] + ' ' + d.getFullYear();
      var bits = [];
      if (rec) bits.push(rec.you + rec.ag ? T.plural(rec.you + rec.ag, 'commit') + ': ' + rec.you + ' yours, ' + rec.ag + ' by agents' : 'no commits');
      else if (h.k < recFrom) bits.push('before the daily record, which starts ' + T.dm(fromKey(recFrom)));
      else if (h.k <= todayK) bits.push('not in the scan yet, which ends ' + T.dm(fromKey(recTo)));
      if (pulse[h.k]) bits.push('a post goes out');
      its.forEach(function (it) {
        var gk = it.kind !== 'done' ? gatesOpen(it.s) : 0;
        if (gk) vio = true;
        bits.push((it.kind === 'hard' ? 'Deadline: ' : it.kind === 'plan' ? 'Planned: ' : it.kind === 'send' ? 'To send: ' : 'Shipped: ') + it.title + (gk ? ' (' + T.plural(gk, 'gate') + ' wait on you)' : ''));
      });
      var lit = Y.lit, ps = lit ? Array.from(lit.nodes).filter(function (id) { return id.indexOf('p:') === 0; }).map(function (id) { return E.get(id).name; }) : [];
      if (ps.length) bits.push('That week: ' + T.list(ps, 6));
      s = bits.join('\n');
    } else if (h.id.indexOf('q:') === 0) {
      var qn = Y.byId[h.id], q = qn && qn.q;
      if (!q) return;
      k = 'Note' + (q.pin ? ', pinned' : '');
      t = q.text;
      var lk = T.noteLinks ? T.noteLinks(q) : [];
      s = (q.at ? 'Written ' + T.dm(q.at) + (q.hour != null ? ' around ' + T.pad(q.hour) + ':00' : '') : '') + (lk.length ? '\nLinked to ' + T.list(lk.map(function (l) { return l.band === 'h' ? 'the ' + l.name + ' stretch' : l.name; }), 5) + '.' : '');
      if (q.ctx && q.ctx.energy) s += '\nYou were ' + T.energyWord(q.ctx.energy) + ', ' + T.moodWord(q.ctx.mood) + '.';
    } else {
      var e = E.get(h.id), dsc = T.describe(h.id);
      k = (h.lens ? 'Lens, ' : '') + (e.band === 'p' ? 'Project' : dsc.kind.split(',')[0]);
      t = e.name;
      if (e.band === 'p') {
        var ws = weeksOf(e.p.id), best = null, bn = 0;
        ws.forEach(function (w) { var n = weekTotal(e.p.id, w); if (n > bn) { bn = n; best = w; } });
        s = e.p.src === 'scan' ? T.int(e.p.commits) + ' commits since May, in ' + T.plural(ws.length, 'week') + (best ? '. Busiest: the week of ' + T.dm(fromKey(best)) + ', ' + bn + '.' : '.') : 'From notes, not scanned yet.';
        var up = Object.keys(dated).filter(function (dk) { return dk >= dkey(new Date()) && dated[dk].some(function (it) { return it.ps.indexOf(e.p.id) >= 0 && it.kind !== 'done'; }); }).sort();
        if (up.length) s += '\nNext dated: ' + dated[up[0]].filter(function (it) { return it.ps.indexOf(e.p.id) >= 0; })[0].title + ', ' + T.dm(fromKey(up[0])) + '.';
      } else s = dsc.sub + '. Their weeks are lit around the year.';
    }
    cardEl.appendChild(el('span', { class: 'yf-k' + (vio ? ' vio' : '') }, k));
    if (t) cardEl.appendChild(el('span', { class: 'yf-t' }, t));
    s.split('\n').forEach(function (line) { if (line) cardEl.appendChild(el('span', { class: 'yf-s' }, line)); });
  }
  function mark(kind, vio) {
    var c = vio ? 'rgb(165,147,255)' : 'rgba(236,232,228,.9)';
    if (kind === 'hard') return '<path d="M0-5.5L5.5 0 0 5.5-5.5 0z" fill="' + c + '"/>';
    if (kind === 'plan') return '<circle r="4.4" fill="none" stroke="' + c + '" stroke-width="1.3"/>';
    return '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke="' + c + '"/>';
  }
  // the plan on both sides: the next three days on the left, the runways to what is dated on the right
  var runHead, runHost;
  function paintPlan() {
    if (!T.renderSprint || !T.renderRunways) return;
    var compact = lay !== 'side';
    T.renderSprint(sprintEl, { compact: compact, list: lay === 'foot' });   // under the ring on a laptop there is no height for a clock face
    if (!runHead) {
      runHead = el('div', { class: 'yf-run-h' }, el('span', { class: 'yf-ah', style: { margin: 0 } }, 'Runways'));
      runHost = el('div', { class: 'rw-host' });
      runEl.appendChild(runHead); runEl.appendChild(runHost);
      var chips = el('span', { class: 'yf-run-g' }); runHead.appendChild(chips); T.renderGanttGroups(chips);
    } else T.renderGanttGroups(T.$('.yf-run-g', runHead));
    var h = lay === 'side' ? Math.max(200, runEl.clientHeight - runHead.offsetHeight - keyEl.offsetHeight - Y.rem * 2.2) : null;
    T.renderRunways(runHost, { compact: compact, rows: lay === 'side' ? 60 : lay === 'foot' ? 9 : 12, height: h,
      onDay: function (k) { Y.hover = k ? { kind: 'day', k: k } : null; setLit(); kick(); } });
  }
  function paintKey() {
    function svg(inner) { return el('span', { html: '<svg viewBox="-8 -8 16 16" aria-hidden="true">' + inner + '</svg>' }); }
    T.clear(keyEl);
    [[T.cellMark('key', { r: 6.5, fill: 'rgba(53,224,255,.72)', nucleus: 'rgb(199,239,158)' }), 'a day’s commits: the agents’ the membrane, yours the nucleus'],
     ['<circle r="2.2" fill="none" stroke="rgba(236,232,228,.5)"/>', 'before the daily record'],
     ['<path d="M0-6L6 0 0 6-6 0z" fill="rgba(236,232,228,.95)"/>', 'fixed deadline'],
     ['<circle r="4.8" fill="none" stroke="rgba(236,232,228,.9)" stroke-width="1.3"/>', 'planned'],
     ['<rect x="-4.2" y="-4.2" width="8.4" height="8.4" fill="none" stroke="rgba(236,232,228,.75)"/>', 'to send'],
     ['<path d="M0-6L6 0 0 6-6 0z" fill="rgb(165,147,255)"/>', 'waits on you'],
     ['<path d="M-7 3A9 9 0 0 1 7 3" fill="none" stroke="rgba(236,232,228,.45)" stroke-width="1.4"/><circle cx="0" cy="-1.2" r="1.4" fill="rgba(236,232,228,.7)"/>', 'publishing sprint, a dot a post'],
     ['<rect x="-7" y="-3" width="14" height="6" rx="1.5" fill="rgba(236,232,228,.78)"/>', 'a slot of your work on the runway'],
     ['<rect x="-7" y="-3" width="14" height="6" rx="1.5" fill="rgba(53,224,255,.6)"/>', 'briefing or reviewing an agent'],
     ['<rect x="-7" y="-3" width="14" height="6" rx="1.5" fill="rgba(165,147,255,.15)" stroke="rgb(165,147,255)" stroke-dasharray="2 2"/>', 'past the date at this capacity']
    ].forEach(function (k) { var s = svg(k[0]); s.appendChild(document.createTextNode(k[1])); keyEl.appendChild(s); });
  }

  // ---------------------------------------------------------------- pointing
  function local(ev) { return [ev.clientX, ev.clientY]; }
  function hitAt(x, y) {
    var dx = x - Y.cx, dy = y - Y.cy, r = Math.sqrt(dx * dx + dy * dy);
    if (r < Y.R0 - Y.rem * 0.6) return { kind: 'centre' };   // the engine's ground
    if (r > Y.R1 + 2 || r < Y.R0 - 2) return null;
    var a = Math.atan2(dy, dx) - Y.rot;
    a = ((a % TAU) + TAU) % TAU;
    for (var i = 0; i < Y.months.length; i++) {
      var m = Y.months[i];
      if (a >= m.a0 && a < m.a0 + m.span) {
        var col = Math.floor((a - m.a0 - Y.gap / 2) / m.colW), row = Math.floor((Y.R1 - r) / Y.rowH);
        if (col < 0 || col > 6 || row < 0 || row > 5) return null;
        var d = row * 7 + col - m.lead + 1;
        if (d < 1 || d > m.days) return null;
        return { kind: 'day', k: dkey(new Date(m.y, m.m, d)) };
      }
    }
    return null;
  }
  function same(a, b) { return (!a && !b) || (a && b && a.kind === b.kind && a.k === b.k && a.id === b.id); }
  // the ring's own pointer: days. Inside the ring the engine has the pointer.
  function onMove(ev) {
    var p = local(ev), h = hitAt(p[0], p[1]);
    if (h && h.kind === 'centre') { Y.over = true; if (Y.hover && Y.hover.kind === 'day') { Y.hover = null; setLit(); } kick(); return; }
    Y.over = false;
    if (!(GE && GE.state.drag)) cv.style.cursor = h ? 'pointer' : 'default';
    if (!same(h, Y.hover) && !(Y.hover && Y.hover.kind === 'node' && !h)) { Y.hover = h; if (h && T.sfx) T.sfx('hover'); setLit(); kick(); }
    else if (!h && Y.hover && Y.hover.kind === 'node' && !(GE && GE.state.hover)) { Y.hover = null; setLit(); kick(); }
    else if (!Y.raf) kick();
  }
  function onDown(ev) {
    var p = local(ev), h = hitAt(p[0], p[1]);
    if (h && h.kind === 'centre') { Y.spin = false; return; }
    Y.drag = { x: p[0], y: p[1], moved: false, h: h, ring: true };
  }
  function onUp(ev) {
    var d = Y.drag; Y.drag = null;
    if (!d) return;
    var h = d.h && d.h.kind === 'day' ? d.h : null;
    if (!h) return;
    Y.pin = !same(h, Y.pin) ? h : null;
    if (ev.pointerType !== 'mouse') Y.hover = null;
    if (T.sfx) T.sfx(Y.pin ? 'select' : 'back');
    setLit(); kick();
  }
  function onLeave() { if (Y.drag) return; Y.over = false; if (Y.hover) { Y.hover = null; setLit(); } kick(); }
  function step(days) {
    var base = Y.pin && Y.pin.kind === 'day' ? fromKey(Y.pin.k) : new Date();
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
    if (!monthOf(d)) return;
    Y.pin = { kind: 'day', k: dkey(d) }; if (T.sfx) T.sfx('move'); setLit(); kick();
  }
  function onKey(ev) {
    if (!Y.open || (T.askOpen && T.askOpen()) || (T.settingsOpen && T.settingsOpen())) return;
    var k = ev.key;
    if ((ev.metaKey || ev.ctrlKey) && (k === 'z' || k === 'Z') && GE) { ev.preventDefault(); GE.key(ev); return; }
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (k === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (GE && GE.selected().length) { GE.select([]); return; } if (Y.pin) { Y.pin = null; setLit(); kick(); } else close(); return; }
    if (k === 'y' || k === 'Y') { ev.preventDefault(); ev.stopPropagation(); close(); return; }
    if (k === 'v' || k === 'V') { ev.preventDefault(); setGraphMode(Y.gmode === '3d' ? '2d' : '3d'); return; }
    if (k === 'm' || k === 'M') { ev.preventDefault(); cycleMini(); return; }
    // the graph's own keys when it holds the selection, or for zoom and fit
    if (GE && (GE.selected().length || /^[+=\-_0rR]$/.test(k)) && GE.key(ev)) { ev.preventDefault(); return; }
    if (k === 'ArrowRight') { ev.preventDefault(); step(1); } else if (k === 'ArrowLeft') { ev.preventDefault(); step(-1); }
    else if (k === 'ArrowDown') { ev.preventDefault(); step(7); } else if (k === 'ArrowUp') { ev.preventDefault(); step(-7); }
  }

  // ---------------------------------------------------------------- open and close
  function open() {
    if (Y.open) return;
    if (T.isLeanBack && T.isLeanBack()) T.leanIn();
    if (T.closeAsk) T.closeAsk();
    if (!Y.nodes.length) buildGraph();
    Y.open = true; host.hidden = false;
    if (T.sfx) T.sfx('open');
    document.documentElement.classList.add('yearing');
    Y.hover = null; Y.pin = null; Y.spin = Y.gmode === '3d';
    paintTools(); paintLegend();
    paintKey(); setLit(); size(); paintPlan(); var l0 = lay; size(); if (lay !== l0) paintPlan();
    requestAnimationFrame(function () { host.classList.add('on'); });
    Y.last = 0; kick();
    T.$('#yearBtn').setAttribute('aria-pressed', 'true');
  }
  function close() {
    if (!Y.open) return;
    Y.open = false; host.classList.remove('on');
    if (T.sfx) T.sfx('close');
    document.documentElement.classList.remove('yearing');
    T.$('#yearBtn').setAttribute('aria-pressed', 'false');
    setTimeout(function () { if (!Y.open) host.hidden = true; }, reduce ? 0 : 420);
  }
  T.openYear = open;
  T.closeYear = close;
  T.yearOpen = function () { return Y.open; };
  T.yearProbe = function () { return { Y: Y, GE: GE, hitAt: hitAt, cellAng: cellAng, cellRad: cellRad, monthOf: monthOf, dkey: dkey }; };   // for tests

  T.initYear = function () {
    host = T.$('#year'); cv = T.$('#cvYear'); g = cv.getContext('2d'); cardEl = el('div', { class: 'yf-card', 'aria-live': 'polite' }); keyEl = el('div', { class: 'yf-key' });
    sprintEl = el('div', { class: 'yf-sprint' }); runEl = el('div', { class: 'yf-run' }); legendEl = el('div', { class: 'yf-legend' });
    leftEl = el('div', { class: 'yf-l' }, cardEl, sprintEl); sideEl = el('div', { class: 'yf-r' }, runEl, legendEl, keyEl);
    rangeEl = T.$('#yearR');
    T.$('#yearF').appendChild(leftEl); T.$('#yearF').appendChild(sideEl);
    T.on('plan', function () { if (Y.open) { paintPlan(); kick(); } });
    T.on('notes', function () { Y.nodes = []; if (Y.open) { buildGraph(); setLit(); kick(); } });
    T.on('look', function () { Y.nodes = []; if (Y.open) { buildGraph(); setLit(); kick(); } });
    Y.cache = document.createElement('canvas');
    T.$('#yearX').addEventListener('click', close);

    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', function () { Y.drag = null; });
    cv.addEventListener('pointerleave', onLeave);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', function () { if (Y.open) { var l0 = lay; size(); if (lay !== l0) { paintPlan(); size(); } else paintPlan(); kick(); } });
    T.on('field', function () { if (Y.open) { Y.field = T.fieldA(1); Y.cacheKey = ''; kick(); } });
    T.on('lens', function () { if (Y.open) { setLit(); kick(); } });
    if ((location.hash || '') === '#year') setTimeout(open, 60);
  };
})();

/* runways: the plan's dated things as rows on the shared gantt (ASOC.gantt), grouped any way the lens of work
   demands: by group of projects, project, lane, owner, team or sprint, each group a swimlane that folds. */
(function () {
  'use strict';
  var T = window.T, el = T.el;
  var GROUPS = T.GANTT_GROUPS = [['none', 'No grouping'], ['cluster', 'Group of projects'], ['project', 'Project'], ['lane', 'Lane'], ['owner', 'Owner'], ['team', 'Team'], ['sprint', 'Sprint']];
  var groupBy = T.store.get('ganttGroup', 'none'), folded = T.store.get('ganttFolded', {});
  T.ganttGroup = function () { return groupBy; };
  T.setGanttGroup = function (g) { groupBy = g; T.store.set('ganttGroup', g); T.emit('plan'); };
  function keyOf(r) {
    var s = r.s, p = T.P.get(s.p);
    if (groupBy === 'cluster') return p ? p.cluster : 'other';
    if (groupBy === 'project') return s.p;
    if (groupBy === 'lane') return s.lane || 'other';
    if (groupBy === 'owner') { var owners = {}; r.items.forEach(function (it) { owners[it.t ? it.t.agent : 'you'] = 1; }); var ks = Object.keys(owners); return ks.length === 1 ? ks[0] : ks.length ? 'several' : 'you'; }
    if (groupBy === 'team') return s.team || T.teamOf(s.p);
    if (groupBy === 'sprint') return T.sprintOf(s.at);
    return 'all';
  }
  function labelOf(k) {
    if (groupBy === 'cluster') return T.clusterName[k] || k;
    if (groupBy === 'project') return T.projectName(k);
    if (groupBy === 'lane') return T.trackName ? T.trackName(k) : k;
    if (groupBy === 'owner') return k === 'several' ? 'Several owners' : (T.E.get('a:' + k) ? T.E.get('a:' + k).name : k);
    if (groupBy === 'team') return T.teamName(k);
    if (groupBy === 'sprint') return T.sprintName(k);
    return 'All';
  }
  T.renderRunways = function (host, opts) {
    opts = opts || {};
    var plan = T.plan(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var only = opts.only || null;
    var rows = plan.runways.filter(function (r) { if (!only) return true; var pid = r.s.p || (r.items[0] && r.items[0].p); return !pid || only.has(pid) || r.items.some(function (it) { return only.has(it.p); }); }).slice(0, opts.rows || 60).map(function (r) {
      return { id: r.id, label: r.s.title, date: T.dm(r.at), dueIdx: r.dueIdx, end: r.end, kind: r.s.hard ? 'hard' : r.s.minor ? 'send' : 'plan', vio: r.gates > 0,
        fits: r.fits, late: r.late, unplaced: r.unplaced, slots: r.slots, dayKey: T.planDay(r.at), group: keyOf(r),
        verdict: r.fits ? (r.slots ? r.slots + (r.slots === 1 ? ' slot' : ' slots') : (r.allUp ? 'all done' : '')) : null,
        items: r.items.map(function (it) {
          var runs = [], cur = null;
          (it.parts || []).forEach(function (p) { if (cur && p[0] === cur.b + 1) { cur.b = p[0]; cur.slots += p[1]; } else { cur = { a: p[0], b: p[0], slots: p[1] }; runs.push(cur); } });
          return { id: it.t ? it.id : (it.sched ? it.sched.id : it.id), kind: it.kind, title: it.title, prefix: it.kind === 'brief' ? 'Brief: ' : it.kind === 'review' ? 'Review: ' : it.kind === 'gate' ? 'Gate: ' : '', runs: runs };
        }) };
    });
    var groups = null;
    if (groupBy !== 'none') {
      var seen = {}, order = [];
      rows.forEach(function (r) { if (!seen[r.group]) { seen[r.group] = 1; order.push(r.group); } });
      groups = order.map(function (k) { return { key: k, label: labelOf(k), collapsed: !!folded[groupBy + ':' + k] }; });
    }
    var out = ASOC.gantt.render(host, {
      days: plan.days, rows: rows, groups: groups, height: opts.height, rem: rem, compact: opts.compact, field: T.fieldA ? T.fieldA(1) : '#000',
      onHover: function (id, r) { if (opts.onDay) opts.onDay(r ? r.dayKey : null); },
      onClick: function (id, ev) { T.openTaskAt(id, ev.clientX || 300, ev.clientY || 300); },
      onBar: function (id, ev) { T.openTaskAt(id, ev.clientX, ev.clientY); },
      onGroup: function (k) { var key = groupBy + ':' + k; if (folded[key]) delete folded[key]; else folded[key] = 1; T.store.set('ganttFolded', folded); if (T.sfx) T.sfx(folded[key] ? 'back' : 'select'); T.renderRunways(host, opts); }
    });
    if (plan.runways.length > rows.length) host.appendChild(el('p', { class: 'yf-s' }, 'And ' + (plan.runways.length - rows.length) + ' more, further out.'));
    return out;
  };
  // the grouping control: a row of chips
  T.renderGanttGroups = function (host) {
    T.clear(host);
    GROUPS.forEach(function (g) {
      host.appendChild(el('button', { class: 'chip' + (g[0] === groupBy ? ' on' : ''), 'aria-pressed': String(g[0] === groupBy), on: { click: function () { T.setGanttGroup(g[0]); } } }, g[1]));
    });
  };
})();

/* dial: the phone's camera. Two rings share one centre on the canvas. The near ring (bottom in portrait, right in
   landscape) is the lens: turn it and what you are looking at changes — all work, a project, a group, an agent, a
   module. The far ring (top, or left) is how close: now, today, three days, the month, the year. What the two rings
   frame is drawn between them. Turn a ring by dragging along it, tap a stop to go there, or roll a wheel; a tick
   sounds at each stop. The watch companion has the same two controls on its bezel. */
(function () {
  'use strict';
  var T = window.T, S = T.S, E = T.E, G = T.G, el = T.el;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var LEVELS = [['now', 'Now', 'What is in front of you this slot, and what comes after it'], ['today', 'Today', 'The day as planned, slot by slot'], ['days', '3 days', 'The rolling three-day sprint'],
    ['month', 'Month', 'The runways to what is dated in the next four months'], ['year', 'Year', 'The last fourteen weeks of commits and everything dated ahead']];
  var D = { host: null, cv: null, g: null, body: null, W: 0, H: 0, rem: 16, cx: 0, cy: 0, R: 0, items: [], rot: 0, lrot: 1, drag: null, raf: 0, dpr: 1, on: false, land: false,
    lvl: T.store.get('dialLevel', 'today'), anim: null };

  function items() {
    var out = [{ id: null, name: 'All work', col: null }], seen = {};
    function add(id) { if (seen[id]) return; var e = E.get(id); if (!e) return; seen[id] = 1; var c = T.tint ? T.tint(e) : null; out.push({ id: id, name: e.name, e: e, col: c ? (/^(#|rgb|hsl)/.test(c) ? c : 'rgb(' + c + ')') : null }); }
    var order = (G.clusters || []).map(function (c) { return c[0]; });
    order.forEach(function (ck) {
      add('c:' + ck);
      G.projects.filter(function (p) { return p.cluster === ck; }).forEach(function (p) { add('p:' + p.id); });
    });
    G.projects.forEach(function (p) { add('p:' + p.id); });
    E.forEach(function (e, id) { if (e.band === 'a') add(id); });
    E.forEach(function (e, id) { if (e.band === 's') add(id); });
    return out;
  }
  function indexOf(id) { for (var i = 0; i < D.items.length; i++) if (D.items[i].id === id) return i; return 0; }
  function levelIndex() { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i][0] === D.lvl) return i; return 1; }

  // ---------------------------------------------------------------- geometry: one centre, two rings
  function size() {
    if (!D.host) return;
    var r = D.host.getBoundingClientRect();
    D.W = Math.max(1, Math.round(r.width)); D.H = Math.max(1, Math.round(r.height));
    D.on = D.W > 2 && D.H > 2;
    D.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    D.dpr = T.pxr();
    D.cv.width = Math.round(D.W * D.dpr); D.cv.height = Math.round(D.H * D.dpr);
    D.land = D.W > D.H * 1.1;
    D.cx = D.W / 2; D.cy = D.H / 2;
    // the rings stand just inside the long edges; their centre is the canvas's own
    D.R = (D.land ? D.W / 2 : D.H / 2) - D.rem * 1.1;
    var across = (D.land ? D.H / 2 : D.W / 2) - D.rem * 0.6;
    D.span = Math.asin(Math.min(1, across / D.R));          // half the visible arc, in radians
    D.base = D.land ? 0 : Math.PI / 2;                       // where the lens ring's stop sits: right, or bottom
    D.lbase = D.land ? Math.PI : -Math.PI / 2;               // the level ring's stop: left, or top
    D.pitch = (D.rem * 7.2) / D.R;                           // one lens stop to the next
    D.lpitch = (D.span * 1.7) / (LEVELS.length - 1);         // the levels fill most of the far ring
    // the body between the rings
    var pad = D.rem * 4.2;
    if (D.land) { D.body.style.left = pad + 'px'; D.body.style.right = pad + 'px'; D.body.style.top = D.rem * 0.6 + 'px'; D.body.style.bottom = D.rem * 0.6 + 'px'; }
    else { D.body.style.top = pad + 'px'; D.body.style.bottom = pad + 'px'; D.body.style.left = D.rem * 0.9 + 'px'; D.body.style.right = D.rem * 0.9 + 'px'; }
    kick();
  }
  function angOf(x, y) { return Math.atan2(y - D.cy, x - D.cx); }
  function adiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }

  // ---------------------------------------------------------------- drawing
  function kick() { if (!D.raf) D.raf = requestAnimationFrame(frame); }
  function frame(now) {
    D.raf = 0;
    if (!D.on || S.view !== 'dial') return;
    var busy = false;
    if (D.anim) { busy = !D.anim(now); if (!busy) D.anim = null; }
    draw();
    if (busy) kick();
  }
  function ink(a) { return 'rgba(' + (T.INK_RGB || '236,232,228') + ',' + a + ')'; }
  function draw() {
    var g = D.g, rem = D.rem;
    g.setTransform(D.dpr, 0, 0, D.dpr, 0, 0);
    g.clearRect(0, 0, D.W, D.H);
    ring(g, D.base, D.span, D.R, D.items, D.rot, D.pitch, true);
    ring(g, D.lbase, D.span, D.R, LEVELS.map(function (l) { return { id: l[0], name: l[1] }; }), D.lrot, D.lpitch, false);
    void rem;
  }
  // a ring: a hairline arc, its stops set along the inside as marks on a lens barrel, the one at the base upright and lit
  function ring(g, base, span, R, list, rot, pitch, lens) {
    var rem = D.rem;
    g.strokeStyle = ink(0.16); g.lineWidth = 1;
    g.beginPath(); g.arc(D.cx, D.cy, R, base - span, base + span); g.stroke();
    // the pointer at the base: a short radial mark just outside the ring
    g.strokeStyle = lens ? ink(0.7) : 'rgba(168,160,255,.85)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(D.cx + Math.cos(base) * (R + rem * 0.2), D.cy + Math.sin(base) * (R + rem * 0.2)); g.lineTo(D.cx + Math.cos(base) * (R + rem * 0.75), D.cy + Math.sin(base) * (R + rem * 0.75)); g.stroke();
    var fs = lens ? rem * 0.86 : rem * 0.72;
    g.font = (lens ? '400 ' : '500 ') + fs + 'px ' + (getComputedStyle(document.documentElement).getPropertyValue('--sans') || 'system-ui, sans-serif');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (var i = 0; i < list.length; i++) {
      var d = (i - rot) * pitch, a = base + d;   // unwrapped: a long barrel, never a wheel that comes round again
      if (Math.abs(d) > span + pitch) continue;
      var near = clamp(1 - Math.abs(d) / span, 0, 1), sel = Math.abs(i - rot) < 0.5, it = list[i];
      var tx = D.cx + Math.cos(a) * (R - rem * 1.05), ty = D.cy + Math.sin(a) * (R - rem * 1.05);
      // the tick on the ring
      g.strokeStyle = ink(0.12 + 0.3 * near); g.lineWidth = 1;
      g.beginPath(); g.moveTo(D.cx + Math.cos(a) * (R - rem * 0.28), D.cy + Math.sin(a) * (R - rem * 0.28)); g.lineTo(D.cx + Math.cos(a) * R, D.cy + Math.sin(a) * R); g.stroke();
      g.save(); g.translate(tx, ty);
      // text set along the ring, reading the right way up at the base
      g.rotate(a - base - (D.land ? Math.PI / 2 : 0));
      // far from the stop a name would only crowd its neighbours: the ring shows ticks there, names near the base
      if (lens && near < 0.35 && !sel) { g.restore(); continue; }
      var col = sel ? (lens ? (it.col || ink(1)) : 'rgba(168,160,255,1)') : ink(lens ? 0.2 + 0.55 * (near - 0.35) / 0.65 : 0.3 + 0.4 * near);
      g.fillStyle = col;
      var name = it.name.length > 13 ? it.name.slice(0, 12) + '…' : it.name;
      g.fillText(name, 0, 0);
      if (lens && it.id && it.col) { var w = g.measureText(name).width; T.cell(g, -w / 2 - rem * 0.55, 0, rem * 0.22, it.id, { fill: it.col, alpha: sel ? 1 : 0.3 + 0.5 * near }); }
      g.restore();
    }
  }

  // ---------------------------------------------------------------- turning
  function whichRing(x, y) {
    var r = Math.hypot(x - D.cx, y - D.cy); if (r < D.R - D.rem * 2.6) return null;
    var a = angOf(x, y);
    return Math.abs(adiff(a, D.base)) < Math.abs(adiff(a, D.lbase)) ? 'lens' : 'level';
  }
  function settle(ring) {
    var isL = ring === 'lens', n = isL ? D.items.length : LEVELS.length, cur = isL ? D.rot : D.lrot;
    var to = clamp(Math.round(cur), 0, n - 1), from = cur, t0 = performance.now();
    D.anim = function (now) { var t = clamp((now - t0) / 220, 0, 1), e = 1 - Math.pow(1 - t, 3); var v = from + (to - from) * e; if (isL) D.rot = v; else D.lrot = v; return t >= 1; };
    kick();
    if (isL) { var it = D.items[to]; if ((S.lens || null) !== it.id) { T.setLens(it.id); } }
    else { var lv = LEVELS[to][0]; if (lv !== D.lvl) { D.lvl = lv; T.store.set('dialLevel', lv); if (T.sfx) T.sfx('select'); renderBody(); } }
  }
  function onDown(ev) {
    var p = local(ev), ring = whichRing(p[0], p[1]); if (!ring) return;
    ev.preventDefault();
    D.anim = null;
    D.drag = { ring: ring, a0: angOf(p[0], p[1]), rot0: ring === 'lens' ? D.rot : D.lrot, last: Math.round(ring === 'lens' ? D.rot : D.lrot), moved: false, t: Date.now() };
    D.cv.setPointerCapture && D.cv.setPointerCapture(ev.pointerId);
  }
  function onMove(ev) {
    var d = D.drag; if (!d) return;
    var p = local(ev), a = angOf(p[0], p[1]), da = adiff(a, d.a0);
    // the stops follow the finger round the ring, both ways: pulling the far side of a bottom ring still turns it
    var pitch = d.ring === 'lens' ? D.pitch : D.lpitch, n = d.ring === 'lens' ? D.items.length : LEVELS.length;
    var v = d.rot0 - da / pitch; if (Math.abs(da) > 0.02) d.moved = true;
    v = v < 0 ? v * 0.35 : v > n - 1 ? (n - 1) + (v - (n - 1)) * 0.35 : v;   // soft ends
    if (d.ring === 'lens') D.rot = v; else D.lrot = v;
    var at = Math.round(clamp(v, 0, n - 1)); if (at !== d.last) { d.last = at; if (T.sfx) T.sfx('tick'); }
    kick();
  }
  function onUp(ev) {
    var d = D.drag; if (!d) return; D.drag = null;
    if (!d.moved) {   // a tap: go to the stop under the finger
      var p = local(ev), a = angOf(p[0], p[1]), isL = d.ring === 'lens', base = isL ? D.base : D.lbase, pitch = isL ? D.pitch : D.lpitch;
      var i = Math.round((isL ? D.rot : D.lrot) + adiff(a, base) / pitch);
      if (isL) D.rot = clamp(i, 0, D.items.length - 1) + 0.01; else D.lrot = clamp(i, 0, LEVELS.length - 1) + 0.01;
    }
    settle(d.ring);
  }
  function onWheel(ev) {
    var p = local(ev), ring = whichRing(p[0], p[1]) || 'lens';
    ev.preventDefault();
    var dv = (ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY) / 80, n = ring === 'lens' ? D.items.length : LEVELS.length;
    if (ring === 'lens') D.rot = clamp(D.rot + dv, 0, n - 1); else D.lrot = clamp(D.lrot + dv, 0, n - 1);
    clearTimeout(D.wt); D.wt = setTimeout(function () { settle(ring); }, 140);
    kick();
  }
  function local(ev) { var r = D.cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }

  // ---------------------------------------------------------------- what the rings frame
  function inLens(pid) { return T.inLens(pid); }
  function row(it, part, i) {
    var r = el('li', { class: 'pd-i k-' + it.kind, role: 'button', tabindex: '0', on: { click: function (ev) { if (it.t) T.openTask(it.id, ev.currentTarget); else if (it.sched) T.openTask(it.sched.id, ev.currentTarget); } } });
    r.appendChild(el('span', { class: 'mk', html: T.planMark(it.kind, it.id) }));
    var sub = [T.projectName(it.p)];
    if (part && part.slots !== it.size) sub.push(part.slots + ' of ' + it.size + ' slots'); else if (it.size > 1) sub.push(it.size + ' slots');
    if (it.due) sub.push('by ' + T.dm(new Date(it.due)));
    r.appendChild(el('span', { class: 'pd-b' }, el('span', { class: 'pd-t' }, (it.kind === 'brief' ? 'Brief: ' : it.kind === 'review' ? 'Review: ' : '') + it.title), el('span', { class: 'pd-s2' }, sub.join(' · '))));
    void i;
    return r;
  }
  function dayList(host, i, limit) {
    var plan = T.plan(), d = plan.days[i], list = el('ol', { class: 'pd-l' }), n = 0;
    (T.dayExtras(d.k, i) || []).filter(function (x) { return x.kind === 'fixed' || x.kind === 'session'; }).forEach(function (x) {
      if (limit && n >= limit) return; n++;
      list.appendChild(el('li', { class: 'pd-i k-fixed' }, el('span', { class: 'mk', html: T.planMark('fixed', x.title || 'fixed') }), el('span', { class: 'pd-b' }, el('span', { class: 'pd-t' }, x.title), el('span', { class: 'pd-s2' }, x.sub || (x.at ? T.pad(x.at.getHours()) + ':' + T.pad(x.at.getMinutes()) : '')))));
    });
    d.items.forEach(function (part) { if (!inLens(part.it.p) || (limit && n >= limit)) return; n++; list.appendChild(row(part.it, part, i)); });
    if (!n) list.appendChild(el('li', { class: 'pd-e' }, 'Nothing planned here' + (S.lens ? ' for this lens' : '') + '.'));
    host.appendChild(list);
    return n;
  }
  function head(host, k, t, s) {
    host.appendChild(el('header', { class: 'dl-h' }, el('span', { class: 'dl-k' }, k), el('h2', { class: 'dl-t' }, t), s ? el('p', { class: 'dl-s' }, s) : null));
  }
  function renderBody() {
    var host = D.body; if (!host) return;
    T.clear(host);
    var d = T.describe(S.lens), lv = D.lvl, plan = T.plan();
    head(host, LEVELS[levelIndex()][1] + (S.lens ? ' · lens' : ''), d.title, d.sub);
    if (lv === 'now') {
      var day = plan.days[0], now = new Date(), cur = null, next = [];
      day.items.forEach(function (part) { if (!inLens(part.it.p)) return; if (!cur) cur = part; else if (next.length < 3) next.push(part); });
      var card = el('section', { class: 'dl-now' });
      if (cur) {
        card.appendChild(el('span', { class: 'dl-k' }, 'In front of you'));
        card.appendChild(el('p', { class: 'dl-big', on: { click: function (ev) { if (cur.it.t) T.openTask(cur.it.id, ev.currentTarget); } } }, cur.it.title));
        card.appendChild(el('p', { class: 'dl-s' }, T.projectName(cur.it.p) + ' · ' + cur.slots + (cur.slots === 1 ? ' slot' : ' slots') + (cur.it.due ? ' · by ' + T.dm(new Date(cur.it.due)) : '')));
      } else card.appendChild(el('p', { class: 'dl-s' }, 'Nothing planned for this slot' + (S.lens ? ' in this lens' : '') + '. ' + T.pad(now.getHours()) + ':' + T.pad(now.getMinutes()) + '.'));
      host.appendChild(card);
      if (next.length) { host.appendChild(el('span', { class: 'dl-k' }, 'Then')); var ol = el('ol', { class: 'pd-l' }); next.forEach(function (p) { ol.appendChild(row(p.it, p, 0)); }); host.appendChild(ol); }
      if (T.renderCheckin) T.renderCheckin(host, true);
    } else if (lv === 'today') {
      var d0 = plan.days[0];
      host.appendChild(el('p', { class: 'dl-s' }, d0.used + ' of ' + d0.cap + ' slots planned' + (d0.notes.length ? ' · ' + d0.notes.join('; ') : '')));
      dayList(host, 0);
    } else if (lv === 'days') {
      for (var i = 0; i < 3; i++) {
        var dd = plan.days[i], date = new Date(dd.k + 'T12:00:00');
        host.appendChild(el('span', { class: 'dl-k' }, (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : 'Day after') + ' · ' + T.DAY[date.getDay()].slice(0, 3) + ' ' + T.dm(date) + ' · ' + dd.used + '/' + dd.cap));
        dayList(host, i, 6);
      }
    } else if (lv === 'month') {
      var wrap = el('div', { class: 'dl-gantt' });
      host.appendChild(wrap);
      T.renderRunways(wrap, { rows: 14, height: D.rem * 18, only: T.lensProjects() });
    } else if (lv === 'year') {
      // the last fourteen weeks of commits, for the lens: one cell a week
      var weeks = {}, set = T.lensProjects();
      G.projects.forEach(function (p) { if (set && !set.has(p.id)) return; Object.keys(p.weeks || {}).forEach(function (w) { var v = p.weeks[w], n = typeof v === 'number' ? v : Object.keys(v || {}).reduce(function (a, k) { return a + (v[k] || 0); }, 0); weeks[w] = (weeks[w] || 0) + n; }); });
      var keys = Object.keys(weeks).sort().slice(-14), max = 1; keys.forEach(function (k) { max = Math.max(max, weeks[k]); });
      var strip = el('div', { class: 'dl-weeks', 'aria-label': 'Commits a week, the last fourteen weeks' });
      keys.forEach(function (k) { var v = weeks[k]; strip.appendChild(el('span', { class: 'dl-wk', title: k + ': ' + v + ' commits', html: '<svg viewBox="-7 -7 14 14" aria-hidden="true">' + T.cellMark(k, { fill: v ? 'rgba(214,244,186,' + (0.25 + 0.75 * v / max) + ')' : 'rgba(236,232,228,.12)' }) + '</svg>' })); });
      host.appendChild(el('span', { class: 'dl-k' }, 'Fourteen weeks of commits')); host.appendChild(strip);
      host.appendChild(el('span', { class: 'dl-k' }, 'Dated, ahead'));
      var ol = el('ol', { class: 'pd-l' }), n = 0;
      plan.runways.forEach(function (r) {
        var pid = r.s.p || (r.items[0] && r.items[0].p); if (set && pid && !set.has(pid)) return; if (n >= 12) return; n++;
        ol.appendChild(el('li', { class: 'pd-i k-' + (r.s.hard ? 'hard' : 'plan'), role: 'button', tabindex: '0', on: { click: function (ev) { T.openTask(r.id, ev.currentTarget); } } },
          el('span', { class: 'mk', html: T.planMark(r.s.hard ? 'hard' : 'plan', r.id) }),
          el('span', { class: 'pd-b' }, el('span', { class: 'pd-t' }, r.s.title), el('span', { class: 'pd-s2' }, T.dm(r.at) + (r.slots ? ' · ' + r.slots + ' slots' : '') + (r.late ? ' · ' + r.late + 'd late' : '')))));
      });
      if (!n) ol.appendChild(el('li', { class: 'pd-e' }, 'Nothing dated ahead' + (S.lens ? ' in this lens' : '') + '.'));
      host.appendChild(ol);
    }
    host.appendChild(el('p', { class: 'dl-hint' }, T.info ? T.info('Two rings, one centre. The near ring is the lens: turn it to look at all work, a project, a group, an agent or a module. The far ring is how close: now, today, three days, the month, the year. Drag along a ring, tap a stop, or roll a wheel. The watch companion has the same two rings on its bezel.', 'About the dial') : null, el('span', { class: 'dl-ht' }, LEVELS[levelIndex()][2])));
  }
  T.dialProbe = function () { return D; };
  T.renderCamera = function () { if (!D.host) return; if (S.view !== 'dial') return; size(); renderBody(); };

  // ---------------------------------------------------------------- init
  T.initDial = function () {
    D.host = T.$('#m-dial'); if (!D.host) return;
    D.cv = T.$('#cvDial'); D.g = D.cv.getContext('2d'); D.body = T.$('#dialBody');
    D.items = items();
    D.rot = indexOf(S.lens); D.lrot = levelIndex();
    D.cv.addEventListener('pointerdown', onDown); D.cv.addEventListener('pointermove', onMove); D.cv.addEventListener('pointerup', onUp); D.cv.addEventListener('pointercancel', onUp);
    D.cv.addEventListener('wheel', onWheel, { passive: false });
    T.on('lens', function () { if (!D.drag && !D.anim) D.rot = indexOf(S.lens); if (S.view === 'dial') { renderBody(); kick(); } });
    ['tasks', 'plan', 'routine', 'checkin', 'notes'].forEach(function (ev) { T.on(ev, function () { if (S.view === 'dial') renderBody(); }); });
    window.addEventListener('resize', function () { if (S.view === 'dial') size(); });
    T.on('view', function () { if (S.view === 'dial') { size(); renderBody(); } });
  };
})();

/* body: training as it was, not as a watch sums it, and what it leaves behind.
   A session is a kind and its segments: a fencing class is warm-up, footwork, drills and some bouts, and only the
   bouts are fencing. The segments are what Crocodyl and the watch companion will write; here you log them by hand.
   The body map keeps where you are sore, by region and degree; the planner takes a recovery slot off a hard day
   and puts short breaks into today, matched to the sore regions. Sitting is counted from the last thing that moved
   you. All of it stays in this browser (local/ in the build, never pushed unless you say so). Mobility ideas here
   are general, not medical advice. */
(function () {
  'use strict';
  var T = window.T, S = T.S, SEED = T.SEED, el = T.el, sv = T.sv;
  var INK = '236,232,228';
  function rgba(c, a) { return 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function iso(d) { return new Date(d).toISOString(); }

  // ---------------------------------------------------------------- kinds of session and their usual shape
  var SPORTS = T.SPORTS = {
    fencing: { label: 'Fencing class', segs: [['warmup', 15], ['footwork', 15], ['drills', 35], ['bouts', 20]], load: ['thigh-r', 'thigh-l', 'calf-r', 'hip', 'lower-back', 'forearm-r', 'shoulder-r'] },
    archery: { label: 'Archery', segs: [['warmup', 10], ['form', 20], ['ends', 50]], load: ['shoulder-l', 'shoulder-r', 'upper-back', 'forearm-r'] },
    running: { label: 'Run', segs: [['warmup', 8], ['steady', 25], ['intervals', 10], ['cooldown', 7]], load: ['calf-l', 'calf-r', 'knee-l', 'knee-r', 'thigh-l', 'thigh-r'] },
    gym: { label: 'Gym', segs: [['warmup', 10], ['sets', 40], ['core', 10]], load: ['chest', 'upper-back', 'glutes'] },
    walk: { label: 'Walk', segs: [['steady', 30]], load: [] },
    mobility: { label: 'Mobility', segs: [['flow', 20]], load: [] }
  };
  var HARD = T.HARD_SEGS = ['drills', 'bouts', 'intervals', 'sets', 'ends', 'footwork'];
  var SEG_A = { warmup: 0.3, cooldown: 0.3, flow: 0.4, steady: 0.5, core: 0.5, form: 0.55, footwork: 0.6, drills: 0.7, ends: 0.7, sets: 0.8, intervals: 0.9, bouts: 0.95 };
  T.segAlpha = function (k) { return SEG_A[k] || 0.5; };

  // ---------------------------------------------------------------- sessions
  var SAMPLE = [{ id: 'ss-sample', kind: 'fencing', label: 'Fencing class', at: (function () { var d = new Date(); d.setDate(d.getDate() - 2); d.setHours(18, 30, 0, 0); return d.toISOString(); })(), min: 85,
    segs: [{ k: 'warmup', min: 15 }, { k: 'footwork', min: 15 }, { k: 'drills', min: 35 }, { k: 'bouts', min: 20 }], load: SPORTS.fencing.load, sample: true }];
  T.sessions = T.store.get('sessions', null) || SAMPLE;
  function saveSessions() { T.store.set('sessions', T.sessions); T.emit('activity'); }
  function hard(s) { var n = 0; (s.segs || []).forEach(function (g) { if (HARD.indexOf(g.k) >= 0) n += g.min; }); return n; }
  T.sessionsOn = function (k) {
    return T.sessions.filter(function (s) { return T.planDay(s.at) === k; }).map(function (s) { s.hard = hard(s); return s; });
  };
  T.logSession = function (o) {
    var sp = SPORTS[o.kind] || {}, s = { id: 'ss-' + Date.now(), kind: o.kind, label: o.label || sp.label || o.kind, at: o.at || iso(Date.now()), segs: o.segs || (sp.segs || []).map(function (g) { return { k: g[0], min: g[1] }; }), load: o.load || sp.load || [] };
    s.min = s.segs.reduce(function (n, g) { return n + (+g.min || 0); }, 0);
    T.sessions = T.sessions.filter(function (x) { return !x.sample; });
    T.sessions.push(s);
    T.sessions.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    if (T.sessions.length > 300) T.sessions = T.sessions.slice(-300);
    moved = s.at > (moved || '') ? new Date(new Date(s.at).getTime() + s.min * 6e4).toISOString() : moved;
    T.store.set('moved', moved);
    saveSessions();
    return s;
  };
  T.deleteSession = function (id) { T.sessions = T.sessions.filter(function (s) { return s.id !== id; }); saveSessions(); };
  // minutes of each segment kind by hour of the day, across all sessions, for the clock
  T.segmentsByHour = function () {
    var out = {};
    T.sessions.forEach(function (s) {
      var t = new Date(s.at).getTime();
      (s.segs || []).forEach(function (g) {
        var left = +g.min || 0, arr = out[g.k] = out[g.k] || new Array(24).fill(0);
        while (left > 0) {
          var d = new Date(t), h = d.getHours(), toNext = 60 - d.getMinutes(), take = Math.min(left, toNext);
          arr[h] += take; left -= take; t += take * 6e4;
        }
      });
    });
    return out;
  };

  // ---------------------------------------------------------------- the body map
  // regions, each with a view (front or back), a place on a 100 by 230 figure, and a name; sides are yours, so
  // "right" is your right
  var REGIONS = T.REGIONS = [
    ['neck', 'Neck', 'f', 43, 28, 14, 10], ['shoulder-r', 'Right shoulder', 'f', 18, 38, 16, 12], ['shoulder-l', 'Left shoulder', 'f', 66, 38, 16, 12],
    ['chest', 'Chest', 'f', 36, 40, 28, 24], ['abdomen', 'Abdomen', 'f', 38, 66, 24, 24], ['hip', 'Hips', 'f', 34, 92, 32, 14],
    ['arm-r', 'Right upper arm', 'f', 14, 52, 12, 26], ['arm-l', 'Left upper arm', 'f', 74, 52, 12, 26],
    ['forearm-r', 'Right forearm', 'f', 10, 80, 12, 26], ['forearm-l', 'Left forearm', 'f', 78, 80, 12, 26],
    ['wrist-r', 'Right wrist and hand', 'f', 8, 108, 12, 16], ['wrist-l', 'Left wrist and hand', 'f', 80, 108, 12, 16],
    ['thigh-r', 'Right thigh', 'f', 34, 108, 14, 40], ['thigh-l', 'Left thigh', 'f', 52, 108, 14, 40],
    ['knee-r', 'Right knee', 'f', 34, 150, 14, 12], ['knee-l', 'Left knee', 'f', 52, 150, 14, 12],
    ['shin-r', 'Right shin', 'f', 34, 164, 14, 38], ['shin-l', 'Left shin', 'f', 52, 164, 14, 38],
    ['foot-r', 'Right foot and ankle', 'f', 32, 204, 16, 12], ['foot-l', 'Left foot and ankle', 'f', 52, 204, 16, 12],
    ['upper-back', 'Upper back', 'b', 36, 40, 28, 26], ['lower-back', 'Lower back', 'b', 38, 68, 24, 22], ['glutes', 'Glutes', 'b', 34, 92, 32, 16],
    ['hamstring-r', 'Right hamstring', 'b', 52, 110, 14, 38], ['hamstring-l', 'Left hamstring', 'b', 34, 110, 14, 38],
    ['calf-r', 'Right calf', 'b', 52, 162, 14, 40], ['calf-l', 'Left calf', 'b', 34, 162, 14, 40]
  ];
  var byRegion = {}; REGIONS.forEach(function (r) { byRegion[r[0]] = { id: r[0], name: r[1], view: r[2], x: r[3], y: r[4], w: r[5], h: r[6] }; });
  T.regionName = function (id) { return byRegion[id] ? byRegion[id].name : id; };
  var LEVEL = ['', 'mild', 'sore', 'sharp'];
  T.body = T.store.get('body', {});          // region id -> { lvl, at }
  T.setSore = function (id, lvl) {
    if (!lvl) delete T.body[id]; else T.body[id] = { lvl: lvl, at: iso(Date.now()) };
    T.store.set('body', T.body); T.emit('body');
  };
  T.soreList = function () {
    return Object.keys(T.body).map(function (id) { return { id: id, name: T.regionName(id), lvl: T.body[id].lvl, word: LEVEL[T.body[id].lvl], at: T.body[id].at }; })
      .sort(function (a, b) { return b.lvl - a.lvl || a.name.localeCompare(b.name); });
  };

  // ---------------------------------------------------------------- sitting, and the breaks that answer it
  var moved = T.store.get('moved', null);
  T.moved = function () { moved = iso(Date.now()); T.store.set('moved', moved); T.emit('body'); };
  // minutes since anything moved you, counted only inside your working window
  T.sitting = function () {
    var lastSession = null;
    T.sessions.forEach(function (s) { var end = new Date(new Date(s.at).getTime() + (s.min || 0) * 6e4).toISOString(); if (!lastSession || end > lastSession) lastSession = end; });
    var last = [moved, lastSession].filter(Boolean).sort().pop();
    if (!last) return null;
    var mins = Math.round((Date.now() - new Date(last).getTime()) / 6e4);
    // older than a day: the record simply has nothing for today
    if (mins > 24 * 60) return { since: last, mins: mins, long: false, stale: true };
    return { since: last, mins: mins, long: mins >= 90 };
  };
  var EX = {
    neck: ['Chin tucks, ten slow', 'Look over each shoulder, hold five breaths'], shoulder: ['Wall slides, two minutes', 'Arm circles, both ways, slow'],
    chest: ['Doorway stretch, thirty seconds a side'], 'upper-back': ['Thoracic extension over the chair back, ten', 'Cat and cow, ten'],
    'lower-back': ['Hip hinges, ten slow', 'A five-minute walk'], abdomen: ['A five-minute walk'], hip: ['Ninety-ninety switches, two minutes', 'Couch stretch, forty-five seconds a side'],
    glutes: ['Glute bridges, twelve', 'Figure-four stretch, a minute a side'], arm: ['Shake out, then slow curls with no weight, ten'], forearm: ['Wrist flexor and extensor stretch, thirty seconds each', 'Open and close the hands, twenty'],
    wrist: ['Wrist circles, both ways', 'Prayer stretch, thirty seconds'], thigh: ['Quad stretch, forty-five seconds a side', 'Walk the stairs once'], hamstring: ['Hinge stretch, a minute a side'],
    knee: ['Quarter squats, slow, ten', 'Walk on flat ground, five minutes'], shin: ['Heel walks, a minute'], calf: ['Calf raises on a step, fifteen', 'Wall calf stretch, thirty seconds a side'], foot: ['Ankle circles, toe spreads, a minute']
  };
  function exFor(id, i) { var k = id.replace(/-[lr]$/, ''), list = EX[k] || EX.abdomen; return list[(i || 0) % list.length]; }
  T.breaksToday = function () {
    var out = [], sore = T.soreList(), sit = T.sitting();
    sore.slice(0, 3).forEach(function (r, i) { out.push({ title: exFor(r.id, i), why: r.name.toLowerCase() + ', ' + r.word, when: 'between slots', region: r.id }); });
    if (sit && sit.long) out.unshift({ title: 'Stand and walk five minutes', why: 'sitting ' + (sit.mins >= 60 ? Math.floor(sit.mins / 60) + 'h ' + (sit.mins % 60) + 'm' : sit.mins + 'm'), when: 'now', region: null });
    else if (!sore.length) out.push({ title: 'Move for five minutes each slot', why: sit && !sit.stale ? 'nothing sore; keep it that way' : 'no movement logged today', when: 'between slots', region: null });
    return out;
  };

  // ---------------------------------------------------------------- the sheet
  var host, figEl, listEl, formEl, clockEl, sitEl;
  function figure(view) {
    var w = 100, h = 230, root = sv('svg', { class: 'bm', viewBox: '0 0 ' + w + ' ' + h, role: 'group', 'aria-label': view === 'f' ? 'Front of the body' : 'Back of the body' });
    // the outline: head, trunk, limbs, as plain shapes
    root.appendChild(sv('circle', { cx: 50, cy: 15, r: 11, class: 'bm-o' }));
    root.appendChild(sv('path', { class: 'bm-o', d: 'M34 40 Q50 34 66 40 L68 92 Q50 100 32 92 Z' }));
    root.appendChild(sv('path', { class: 'bm-o', d: 'M34 42 L18 40 Q10 60 8 108 L8 124 L20 124 L22 110 Q26 84 30 60 Z' }));
    root.appendChild(sv('path', { class: 'bm-o', d: 'M66 42 L82 40 Q90 60 92 108 L92 124 L80 124 L78 110 Q74 84 70 60 Z' }));
    root.appendChild(sv('path', { class: 'bm-o', d: 'M34 100 L48 100 L48 216 L32 216 Q30 160 34 100 Z' }));
    root.appendChild(sv('path', { class: 'bm-o', d: 'M52 100 L66 100 Q70 160 68 216 L52 216 Z' }));
    REGIONS.filter(function (r) { return r[2] === view; }).forEach(function (r) {
      var id = r[0], b = T.body[id], lvl = b ? b.lvl : 0;
      var rect = sv('rect', { x: r[3], y: r[4], width: r[5], height: r[6], rx: 4, class: 'bm-r l' + lvl, tabindex: 0, role: 'button',
        'aria-label': r[1] + (lvl ? ', ' + LEVEL[lvl] : ''), 'aria-pressed': String(!!lvl) });
      rect.appendChild(sv('title', null, r[1] + (lvl ? ': ' + LEVEL[lvl] + ', since ' + T.dm(b.at) : ': tap to mark')));
      function cycle() { if (T.sfx) T.sfx(lvl === 3 ? 'back' : 'tick'); T.setSore(id, (lvl + 1) % 4); }
      rect.addEventListener('click', cycle);
      rect.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cycle(); } });
      root.appendChild(rect);
    });
    root.appendChild(sv('text', { x: 50, y: 228, class: 'bm-t', 'text-anchor': 'middle' }, view === 'f' ? 'front' : 'back'));
    return root;
  }
  function paintFigures() {
    T.clear(figEl);
    figEl.appendChild(figure('f')); figEl.appendChild(figure('b'));
    var sore = T.soreList(), chips = el('div', { class: 'bm-c' });
    if (!sore.length) chips.appendChild(el('span', { class: 'row-s' }, 'Nothing marked.'));
    sore.forEach(function (r) {
      chips.appendChild(el('button', { class: 'chip l' + r.lvl, title: 'since ' + T.dm(r.at) + '; tap to clear', on: { click: function () { T.setSore(r.id, 0); } } }, r.name + ' · ' + r.word));
    });
    figEl.appendChild(chips);
  }
  function segBar(s) {
    var bar = el('span', { class: 'ss-bar', title: s.segs.map(function (g) { return g.k + ' ' + g.min + ' min'; }).join(', ') });
    s.segs.forEach(function (g) { bar.appendChild(el('i', { style: { flex: String(g.min), opacity: String(T.segAlpha(g.k)) }, title: g.k + ' ' + g.min + ' min' })); });
    return bar;
  }
  function paintSessions() {
    T.clear(listEl);
    listEl.appendChild(el('p', { class: 'mod-t' }, 'Sessions'));
    var recent = T.sessions.slice().sort(function (a, b) { return a.at < b.at ? 1 : -1; }).slice(0, 8);
    if (!recent.length) listEl.appendChild(el('p', { class: 'row-s' }, 'None logged.'));
    recent.forEach(function (s) {
      var hd = hard(s), row = el('div', { class: 'ss' },
        el('span', { class: 'ss-h' }, el('b', null, s.label), el('span', { class: 'row-s' }, T.dayTime(s.at) + ', ' + s.min + ' min' + (s.sample ? ', a sample' : ''))),
        segBar(s),
        el('span', { class: 'ss-s' }, s.segs.map(function (g) { return g.k + ' ' + g.min; }).join(' · ') + (hd ? ' · ' + Math.round(hd / s.min * 100) + '% hard' : '')));
      if (s.load && s.load.length) row.appendChild(el('span', { class: 'row-s' }, 'Loads ' + s.load.map(T.regionName).map(function (n) { return n.toLowerCase(); }).join(', ')));
      row.appendChild(el('button', { class: 'hud-l warn ss-x', on: { click: function () { T.deleteSession(s.id); } } }, 'remove'));
      listEl.appendChild(row);
    });
  }
  function paintForm() {
    T.clear(formEl);
    formEl.appendChild(el('p', { class: 'mod-t' }, 'Log a session'));
    var kind = el('select', { class: 'in', 'aria-label': 'Kind of session' });
    Object.keys(SPORTS).forEach(function (k) { kind.appendChild(el('option', { value: k }, SPORTS[k].label)); });
    var segs = el('div', { class: 'ss-f' });
    function fill() {
      T.clear(segs);
      (SPORTS[kind.value].segs).forEach(function (g) {
        segs.appendChild(el('label', { class: 'ss-fl' }, el('span', null, g[0]), el('input', { class: 'in', type: 'number', min: '0', max: '300', value: String(g[1]), 'data-k': g[0], 'aria-label': g[0] + ' minutes' })));
      });
    }
    kind.addEventListener('change', fill); fill();
    var when = el('input', { class: 'in', type: 'datetime-local', 'aria-label': 'When', value: (function () { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); })() });
    var save = el('button', { class: 'hud-l on', on: { click: function () {
      var sg = T.$$('input[data-k]', segs).map(function (i) { return { k: i.getAttribute('data-k'), min: +i.value || 0 }; }).filter(function (g) { return g.min > 0; });
      if (!sg.length) { T.toast('Give at least one segment some minutes.'); return; }
      var s = T.logSession({ kind: kind.value, segs: sg, at: when.value ? new Date(when.value).toISOString() : null });
      T.toast('Logged ' + s.label + ', ' + s.min + ' min. The plan takes a recovery slot off that day.');
    } } }, 'Save');
    formEl.appendChild(el('div', { class: 'ss-row' }, kind, when));
    formEl.appendChild(segs);
    formEl.appendChild(save);
  }
  function paintSitting() {
    T.clear(sitEl);
    var sit = T.sitting();
    sitEl.appendChild(el('p', { class: 'mod-t' }, 'Sitting'));
    sitEl.appendChild(el('p', { class: 'row-s', style: { 'white-space': 'normal' } }, !sit ? 'Nothing has moved you yet, by this record.' : sit.stale ? 'No movement logged today; the last was ' + T.ago(sit.since) + ' ago.' : ('Last moved ' + T.ago(sit.since) + ' ago' + (sit.long ? '; time to stand.' : '.'))));
    sitEl.appendChild(el('button', { class: 'hud-l', on: { click: function () { T.moved(); T.toast('Noted. Sitting starts again from now.'); } } }, 'I moved'));
    var br = T.breaksToday();
    if (br.length) {
      sitEl.appendChild(el('p', { class: 'mod-t', style: { 'margin-top': '.9rem' } }, 'Breaks today'));
      br.forEach(function (b) { sitEl.appendChild(el('p', { class: 'row-s', style: { 'white-space': 'normal' } }, b.title + ' — ' + b.why)); });
    }
    sitEl.appendChild(el('p', { class: 'row-s', style: { 'margin-top': '.9rem', color: 'var(--ink-3)', 'white-space': 'normal' } }, 'General mobility ideas, not medical advice. Stop with pain.'));
  }
  function paintClock() {
    var cv = clockEl, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var W = cv.clientWidth || 240, Hh = W + rem * 2.4, dpr = T.pxr();
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh);
    var by = T.segmentsByHour(), keys = Object.keys(by).sort(function (a, b) { return T.segAlpha(a) - T.segAlpha(b); });
    var series = keys.map(function (k) { return { vals: by[k], col: INK, a: T.segAlpha(k), name: k }; });
    T.drawRose(g, W / 2, W / 2, W / 2 - rem * 0.4, series, { rem: rem, caption: 'Training by hour', sub: series.length ? 'lighter is easier, bouts darkest' : 'no sessions yet' });
  }
  function paintAll() { if (!host || host.hidden) return; paintFigures(); paintSessions(); paintSitting(); paintClock(); }

  T.renderBody = function () { paintAll(); };
  T.bodyOpen = function () { return !!host && !host.hidden; };
  T.openBody = function (region) {
    if (!host) return;
    if (T.closeAsk) T.closeAsk();
    host.hidden = false; document.documentElement.classList.add('bodying');
    if (T.sfx) T.sfx('open');
    paintAll();
    if (region) { var r = T.$('.bm-r[aria-label^="' + T.regionName(region) + '"]', host); if (r) r.focus(); }
  };
  T.closeBody = function () { if (!host || host.hidden) return; host.hidden = true; document.documentElement.classList.remove('bodying'); if (T.sfx) T.sfx('close'); };
  T.initBody = function () {
    host = T.$('#m-body'); if (!host) return;
    figEl = T.$('#bodyFig'); listEl = T.$('#bodyList'); formEl = T.$('#bodyForm'); clockEl = T.$('#cvBody'); sitEl = T.$('#bodySit');
    paintForm();
    T.on('body', paintAll); T.on('activity', paintAll);
    T.$('#bodyX').addEventListener('click', T.closeBody);
    window.addEventListener('resize', function () { if (!host.hidden) paintClock(); });
    if ((location.hash || '') === '#body') setTimeout(T.openBody, 60);
  };
})();

/* widgets: the day's measures from other sources, and the nudges that answer them.
   Steps, energy burned, distance, sleep, resting heart rate, floors — read from the exports of whatever already
   counts them (Google Fit's Takeout, Apple Health's export, Garmin, Samsung Health, a plain CSV with a date column),
   and the sitting time the page itself can see. Each measure is one record a day with its source named, kept on the
   device (the repo's `local/metrics/<yyyy-mm>.jsonl` once the workspace exists); a widget is a reading of one
   measure, fourteen days of cells and today's number. Nothing here talks to a service: the exports come in as
   files; live sources (Health Connect through Crocodyl, the watch) write the same records later. Nudges — sit
   upright, stand, rest the eyes — fire from the sitting clock and the routine, as a toast, a tone and, if you let
   the browser, a system notification. */
(function () {
  'use strict';
  var T = window.T, S = T.S, el = T.el;
  var METRICS = {
    steps: { name: 'Steps', unit: '', fmt: function (v) { return T.int(Math.round(v)); }, goal: 8000 },
    energy_kcal: { name: 'Energy burned', unit: ' kcal', fmt: function (v) { return T.int(Math.round(v)); } },
    distance_m: { name: 'Distance', unit: ' km', fmt: function (v) { return (v / 1000).toFixed(1); } },
    sitting_min: { name: 'Sitting', unit: '', fmt: function (v) { return v >= 60 ? Math.floor(v / 60) + 'h ' + Math.round(v % 60) + 'm' : Math.round(v) + 'm'; }, low: true },
    sleep_min: { name: 'Sleep', unit: '', fmt: function (v) { return Math.floor(v / 60) + 'h ' + Math.round(v % 60) + 'm'; } },
    hr_rest: { name: 'Resting heart rate', unit: ' bpm', fmt: function (v) { return Math.round(v); }, low: true },
    floors: { name: 'Floors', unit: '', fmt: function (v) { return Math.round(v); } },
    active_min: { name: 'Active minutes', unit: ' min', fmt: function (v) { return Math.round(v); } }
  };
  T.METRICS = METRICS;
  var M = T.store.get('metrics', {});   // { 'yyyy-mm-dd': { steps: { v, src, at } } }
  function save() { T.store.set('metrics', M); T.emit('metrics'); }
  function dkey(d) { d = d || new Date(); return d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()); }
  T.metricSet = function (day, key, v, src, quiet) {
    if (!METRICS[key] || !(v >= 0)) return;
    var d = M[day] || (M[day] = {}), cur = d[key];
    // a measured source outranks the page's own estimate; between measured sources the latest import wins
    if (cur && cur.src !== src && cur.src !== 'orrery' && src === 'orrery') return;
    d[key] = { v: +v, src: src, at: new Date().toISOString() };
    if (!quiet) save();
  };
  T.metricGet = function (day, key) { var d = M[day]; return d && d[key] ? d[key] : null; };
  T.metricSeries = function (key, n) {
    var out = [], d = new Date(); d.setHours(12, 0, 0, 0);
    for (var i = n - 1; i >= 0; i--) { var k = dkey(new Date(d.getTime() - i * 864e5)), r = T.metricGet(k, key); out.push({ day: k, v: r ? r.v : null, src: r ? r.src : null }); }
    return out;
  };
  T.metricSources = function () { var s = {}; Object.keys(M).forEach(function (d) { Object.keys(M[d]).forEach(function (k) { var r = M[d][k]; s[r.src] = (s[r.src] || 0) + 1; }); }); return s; };
  T.metricsClear = function (src) { Object.keys(M).forEach(function (d) { Object.keys(M[d]).forEach(function (k) { if (!src || M[d][k].src === src) delete M[d][k]; }); if (!Object.keys(M[d]).length) delete M[d]; }); save(); };

  // ---------------------------------------------------------------- importers: files from the counters you already have
  function num(s) { var v = parseFloat(String(s == null ? '' : s).replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : null; }
  function csv(text) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (cell !== '' || row.length) { row.push(cell); rows.push(row); } row = []; cell = ''; if (c === '\r' && text[i + 1] === '\n') i++; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function dayOf(s) { var m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + '-' + m[2] + '-' + m[3]; var d = new Date(s); return isNaN(d) ? null : dkey(d); }
  // column names each export uses for each measure; matched case-insensitively, first hit wins
  var COLS = {
    steps: [/^step count$/i, /^steps$/i, /^totalsteps$/i, /step/i],
    energy_kcal: [/^calories \(kcal\)$/i, /^calories$/i, /active energy/i, /kcal/i, /calor/i],
    distance_m: [/^distance \(m\)$/i, /^distance$/i, /distance/i],
    active_min: [/^move minutes count$/i, /active minutes/i, /minutes active/i, /move minutes/i],
    sleep_min: [/sleep duration/i, /sleep \(min\)/i, /^sleep$/i],
    hr_rest: [/resting heart rate/i, /rhr/i],
    floors: [/floors/i]
  };
  function importCsv(text, src) {
    var rows = csv(text); if (rows.length < 2) return 0;
    var head = rows[0].map(function (h) { return h.trim(); }), di = head.findIndex(function (h) { return /^date$|^day$|^calendar date$|^start/i.test(h); });
    if (di < 0) di = 0;
    var map = {};
    Object.keys(COLS).forEach(function (k) { for (var p = 0; p < COLS[k].length && map[k] == null; p++) { var ci = head.findIndex(function (h) { return COLS[k][p].test(h); }); if (ci >= 0) map[k] = ci; } });
    // units: Google Fit's distance is metres, Garmin's km; sleep may be hours
    var n = 0;
    rows.slice(1).forEach(function (r) {
      var day = dayOf(r[di]); if (!day) return;
      Object.keys(map).forEach(function (k) {
        var v = num(r[map[k]]); if (v == null) return;
        if (k === 'distance_m' && /km/i.test(head[map[k]])) v *= 1000;
        if (k === 'sleep_min' && /hour|\(h\)/i.test(head[map[k]])) v *= 60;
        T.metricSet(day, k, v, src, true); n++;
      });
    });
    return n;
  }
  // Apple Health: export.xml, one <Record type=… startDate=… value=…/> per sample; summed by day for quantities
  var APPLE = { HKQuantityTypeIdentifierStepCount: 'steps', HKQuantityTypeIdentifierActiveEnergyBurned: 'energy_kcal', HKQuantityTypeIdentifierDistanceWalkingRunning: 'distance_m', HKQuantityTypeIdentifierFlightsClimbed: 'floors', HKQuantityTypeIdentifierRestingHeartRate: 'hr_rest', HKQuantityTypeIdentifierAppleExerciseTime: 'active_min' };
  function importApple(text) {
    // attributes come in Apple's own order (type, sourceName, …, unit, creationDate, startDate, endDate, value); read them by name
    var re = /<Record\b([^>]*)\/?>/g, m, sum = {}, n = 0;
    function attr(a, k) { var x = a.match(new RegExp('\\b' + k + '="([^"]*)"')); return x ? x[1] : null; }
    while ((m = re.exec(text))) {
      var a = m[1], type = attr(a, 'type'); if (!type) continue;
      if (type === 'HKCategoryTypeIdentifierSleepAnalysis') {
        if (!/Asleep/i.test(attr(a, 'value') || '')) continue;
        var d1 = new Date(attr(a, 'endDate')), d0 = new Date(attr(a, 'startDate')), mins = (d1 - d0) / 6e4;
        if (mins > 0 && mins < 1440) { var day2 = dkey(d1), s2 = sum[day2] || (sum[day2] = {}); s2.sleep_min = (s2.sleep_min || 0) + mins; n++; }
        continue;
      }
      var k = APPLE[type]; if (!k) continue;
      var day = dayOf(attr(a, 'startDate')), v = num(attr(a, 'value')), unit = attr(a, 'unit') || ''; if (!day || v == null) continue;
      if (k === 'distance_m' && /km/i.test(unit)) v *= 1000; if (k === 'distance_m' && /^mi/i.test(unit)) v *= 1609.34;
      if (k === 'energy_kcal' && /kJ/i.test(unit)) v /= 4.184;
      var s = sum[day] || (sum[day] = {}); if (k === 'hr_rest') s[k] = v; else s[k] = (s[k] || 0) + v; n++;
    }
    Object.keys(sum).forEach(function (day) { Object.keys(sum[day]).forEach(function (k) { T.metricSet(day, k, sum[day][k], 'import:apple-health', true); }); });
    return n;
  }
  // the page's own export, and any JSON of the same shape: { 'yyyy-mm-dd': { steps: { v, src } } } or [{ day, key, v, src }]
  function importJson(text) {
    var j = JSON.parse(text), n = 0;
    if (Array.isArray(j)) j.forEach(function (r) { if (r.day && METRICS[r.key]) { T.metricSet(r.day, r.key, r.v, r.src || 'import:json', true); n++; } });
    else Object.keys(j).forEach(function (day) { Object.keys(j[day] || {}).forEach(function (k) { if (METRICS[k]) { var r = j[day][k]; T.metricSet(day, k, typeof r === 'object' ? r.v : r, (r && r.src) || 'import:json', true); n++; } }); });
    return n;
  }
  T.importMetricsText = function (text, name) {
    var n = 0, src = 'import:csv', low = String(name || '').toLowerCase();
    if (/<HealthData|<Record /.test(text.slice(0, 4000)) || /export\.xml$/.test(low)) n = importApple(text);
    else if (/^\s*[\[{]/.test(text)) n = importJson(text);
    else {
      if (/daily activity metrics|fit/.test(low) || /Move Minutes count/i.test(text.slice(0, 600))) src = 'import:google-fit';
      else if (/garmin/.test(low)) src = 'import:garmin'; else if (/samsung|shealth/.test(low)) src = 'import:samsung-health'; else if (/fitbit/.test(low)) src = 'import:fitbit';
      n = importCsv(text, src);
    }
    save();
    return n;
  };
  T.importMetricsFile = function (file, done) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () { var n = 0; try { n = T.importMetricsText(String(fr.result), file.name); } catch (e) { n = -1; } if (done) done(n); };
    fr.readAsText(file);
  };
  T.exportMetrics = function () { return JSON.stringify(M, null, 1); };

  // ---------------------------------------------------------------- the sitting clock: what the page itself can see
  // While the page is open and in front of you, and nothing has moved you, the minutes count as sitting. A break
  // logged in Body, or a session, ends the stretch. Only an estimate — a watch's own count replaces it.
  var SIT = { tick: 0, lastMin: 0 };
  function sitTick() {
    if (document.hidden) return;
    var sit = T.sitting && T.sitting(); if (!sit || sit.stale) return;
    if (T.activeSession && T.activeSession()) return;
    var day = dkey(), cur = T.metricGet(day, 'sitting_min');
    if (cur && cur.src !== 'orrery') return;
    T.metricSet(day, 'sitting_min', (cur ? cur.v : 0) + 1, 'orrery', true);
    if (SIT.tick++ % 5 === 0) save();
    nudgeTick(sit);
  }

  // ---------------------------------------------------------------- nudges
  var NUD = T.store.get('nudges', { upright: 30, stand: 50, eyes: 0, system: false });
  T.nudges = function () { return NUD; };
  T.setNudges = function (patch) { Object.keys(patch).forEach(function (k) { NUD[k] = patch[k]; }); T.store.set('nudges', NUD); if (NUD.system && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); };
  var lastFired = {};
  function fire(kind, text) {
    var now = Date.now(); if (lastFired[kind] && now - lastFired[kind] < 5 * 60e3) return; lastFired[kind] = now;
    T.toast(text); if (T.sfx) T.sfx('open');
    if (NUD.system && 'Notification' in window && Notification.permission === 'granted' && document.hidden) { try { new Notification('Orrery', { body: text, silent: true }); } catch (e) {} }
    T.emit('nudge', { kind: kind, text: text });
  }
  function nudgeTick(sit) {
    var m = sit.mins;
    if (NUD.stand && m > 0 && m % NUD.stand === 0) fire('stand', 'Sitting ' + m + ' minutes. Stand, walk for five.');
    else if (NUD.upright && m > 0 && m % NUD.upright === 0) fire('upright', 'Sit upright: chin back, shoulders down, feet flat.');
    if (NUD.eyes && m > 0 && m % NUD.eyes === 0) fire('eyes', 'Look at something twenty feet away for twenty seconds.');
  }

  // ---------------------------------------------------------------- the widgets
  // Each widget is one measure: fourteen days as cells, today's number, the source. The same reading will come
  // from an app's own widget.html under the widget contract (D-AC) on the channel `metrics.day`.
  var WIDGETS = T.store.get('widgets', ['steps', 'energy_kcal', 'sitting_min', 'sleep_min']);
  T.widgetList = function () { return WIDGETS.slice(); };
  T.setWidgets = function (list) { WIDGETS = list.filter(function (k) { return METRICS[k]; }); T.store.set('widgets', WIDGETS); T.renderWidgets(); };
  function srcName(s) { return !s ? '' : s === 'orrery' ? 'this page' : s.replace('import:', '').replace(/-/g, ' '); }
  T.renderWidgets = function () {
    var host = T.$('#widgets'); if (!host) return;
    T.clear(host);
    var any = false;
    WIDGETS.forEach(function (key) {
      var mt = METRICS[key], ser = T.metricSeries(key, 14), today = ser[ser.length - 1], max = 1, have = ser.filter(function (d) { return d.v != null; });
      have.forEach(function (d) { max = Math.max(max, d.v); });
      if (have.length) any = true;
      var w = el('div', { class: 'wg', 'data-k': key });
      w.appendChild(el('span', { class: 'wg-k' }, mt.name));
      w.appendChild(el('b', { class: 'wg-v' }, today.v != null ? mt.fmt(today.v) + mt.unit : '—'));
      var cells = el('div', { class: 'wg-c', 'aria-label': 'The last fourteen days' });
      ser.forEach(function (d) {
        var k = d.v == null ? 0 : mt.low ? 0.25 + 0.75 * (d.v / max) : 0.25 + 0.75 * (d.v / max);
        var fill = d.v == null ? 'rgba(236,232,228,.1)' : (key === 'sitting_min' ? 'rgba(165,147,255,' + k.toFixed(2) + ')' : 'rgba(199,239,158,' + k.toFixed(2) + ')');
        cells.appendChild(el('span', { class: 'wg-d' + (d === today ? ' now' : ''), title: d.day + (d.v != null ? ': ' + mt.fmt(d.v) + mt.unit + ' (' + srcName(d.src) + ')' : ': nothing'), html: '<svg viewBox="-7 -7 14 14">' + T.cellMark(key + d.day, { fill: fill }) + '</svg>' }));
      });
      w.appendChild(cells);
      var sub = [];
      if (today.src) sub.push('from ' + srcName(today.src));
      if (mt.goal && today.v != null) sub.push(Math.round(today.v / mt.goal * 100) + '% of ' + T.int(mt.goal));
      if (have.length > 1) { var avg = have.reduce(function (a, d) { return a + d.v; }, 0) / have.length; sub.push('fourteen-day mean ' + mt.fmt(avg) + mt.unit); }
      w.appendChild(el('span', { class: 'wg-s' }, sub.join(' · ') || 'nothing yet'));
      host.appendChild(w);
    });
    var sit = T.sitting && T.sitting();
    T.$('#widgetsNote').textContent = any ? '' : 'Nothing measured yet. Bring a file from the counter you already have — Settings → Data → Import a day file — or log a session in Body. Sitting is counted here while the page is in front of you' + (sit && !sit.stale ? ' (' + sit.mins + ' min since anything moved you)' : '') + '.';
  };

  T.initWidgets = function () {
    T.renderWidgets();
    ['metrics', 'body', 'lens'].forEach(function (ev) { T.on(ev, T.renderWidgets); });
    setInterval(sitTick, 60e3);
  };
})();

/* usage: where the model usage goes, and where it leaks.
   Claude Code writes every request it makes to a transcript (~/.claude/projects/<project>/<session>.jsonl) with the
   token counts the API reported. This reads those files — in the browser, on this device, nothing sent — and
   attributes each request to a project, a model, a day, a session and the tool it was spent on. A plan's quota is
   not published in tokens, so the numbers here are *weighted units*: tokens times the relative price of each kind
   (fresh input 1, cache write 1.25 or 2, cache read 0.1, output 5) times a per-model multiplier you can edit.
   They rank where the usage went; they are not a reading of your quota. Only totals are kept — never a prompt,
   never a reply. Claude.ai's own data export (conversations.json) carries no token counts, so it is estimated
   from length and said to be.
   The pure core `analyse(texts, opts)` runs in node too (scan/usagetest.js). */
(function (root) {
  'use strict';
  var KIND_W = { fresh: 1, cw5: 1.25, cw1: 2, cr: 0.1, out: 5 };
  var DEFAULT_MULT = { haiku: 0.33, sonnet: 1, opus: 1.67, fable: 5, mythos: 5, gpt: 1, deepseek: 0.1, grok: 1, llama: 0, other: 1 };
  var MECH = { Read: 1, Edit: 1, Write: 1, Bash: 1, Grep: 1, Glob: 1, MultiEdit: 1, NotebookEdit: 1, TaskCreate: 1, TaskUpdate: 1, TaskList: 1, TaskGet: 1, TodoWrite: 1 };

  function tier(model) { model = String(model || '').toLowerCase(); return /haiku/.test(model) ? 'haiku' : /sonnet/.test(model) ? 'sonnet' : /opus/.test(model) ? 'opus' : /fable/.test(model) ? 'fable' : /mythos/.test(model) ? 'mythos' : /gpt|^o\d|chatgpt/.test(model) ? 'gpt' : /deepseek/.test(model) ? 'deepseek' : /grok/.test(model) ? 'grok' : /llama/.test(model) ? 'llama' : 'other'; }
  function mult(model, mults) { var t = tier(model), m = mults || DEFAULT_MULT; return m[t] != null ? m[t] : 1; }
  function dayOf(ts) { var d = new Date(ts); if (isNaN(d)) return null; return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function base(p) { p = String(p || ''); var s = p.replace(/\/+$/, '').split('/'); return s[s.length - 1] || p || '(unknown)'; }
  function textLen(c) {
    if (c == null) return 0; if (typeof c === 'string') return c.length;
    if (Array.isArray(c)) return c.reduce(function (a, x) { return a + (x && x.type === 'image' ? 6400 : textLen(x && (x.text != null ? x.text : x.content))); }, 0);
    return 0;
  }

  // one request's weight in units, from its usage block
  function weigh(u, model, mults) {
    var cw = u.cache_creation || {}, cw5 = cw.ephemeral_5m_input_tokens, cw1 = cw.ephemeral_1h_input_tokens, tot = u.cache_creation_input_tokens || 0;
    if (cw5 == null && cw1 == null) { cw5 = tot; cw1 = 0; }
    var k = { fresh: u.input_tokens || 0, cw5: cw5 || 0, cw1: cw1 || 0, cr: u.cache_read_input_tokens || 0, out: u.output_tokens || 0 }, m = mult(model, mults), w = {};
    var total = 0; for (var n in k) { w[n] = k[n] * KIND_W[n] * m / 1e6 * 1e3; total += w[n]; }   // milli-units per million → "units" = weighted thousands of tokens
    return { tok: k, w: w, total: total };
  }

  function analyse(texts, opts) {
    opts = opts || {}; var mults = opts.mults || DEFAULT_MULT, S = {};
    texts.forEach(function (text) {
      String(text).split('\n').forEach(function (line) {
        if (!line || line.charAt(0) !== '{') return;
        var d; try { d = JSON.parse(line); } catch (e) { return; }
        var sid = d.sessionId; if (!sid) return;
        var s = S[sid] || (S[sid] = { id: sid, reqs: {}, tools: {}, uses: {}, results: {}, cwd: d.cwd, entry: d.entrypoint, first: d.timestamp, last: d.timestamp });
        if (d.timestamp) { if (!s.first || d.timestamp < s.first) s.first = d.timestamp; if (!s.last || d.timestamp > s.last) s.last = d.timestamp; }
        if (d.cwd) s.cwd = d.cwd;
        var m = d.message; if (!m || typeof m !== 'object') return;
        if (d.type === 'assistant' && m.usage) {
          var key = d.requestId || m.id || d.uuid, r = s.reqs[key];
          if (!r) r = s.reqs[key] = { t: d.timestamp, model: m.model || d.requestedModel, side: !!d.isSidechain, effort: d.effort || d.perTurnEffort || '', u: {}, tools: [], stop: null };
          var u = m.usage; ['input_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'output_tokens'].forEach(function (f) { if ((u[f] || 0) > (r.u[f] || 0)) r.u[f] = u[f]; });
          if (u.cache_creation) r.u.cache_creation = u.cache_creation;
          if (m.stop_reason) r.stop = m.stop_reason;
          if (Array.isArray(m.content)) m.content.forEach(function (c) {
            if (c && c.type === 'tool_use') { r.tools.push(c.name); s.uses[c.id] = { name: c.name, path: c.input && (c.input.file_path || c.input.path || c.input.notebook_path || '') }; }
          });
        } else if (d.type === 'user' && Array.isArray(m.content)) {
          m.content.forEach(function (c) { if (c && c.type === 'tool_result') s.results[c.tool_use_id] = c.len != null ? c.len : textLen(c.content); });
        }
      });
    });

    var out = {};
    Object.keys(S).forEach(function (sid) {
      var s = S[sid], rs = Object.keys(s.reqs).map(function (k) { return s.reqs[k]; }).filter(function (r) { return r.t; }).sort(function (a, b) { return a.t < b.t ? -1 : 1; });
      if (!rs.length) return;
      var o = { id: sid, project: base(s.cwd), entry: s.entry || '', first: rs[0].t, last: rs[rs.length - 1].t, turns: rs.length, units: 0, kinds: { fresh: 0, cache_write: 0, cache_read: 0, out: 0 }, models: {}, days: {}, side: 0, peak: 0, ctx: [], toolLoop: {}, idle: { n: 0, units: 0 }, effort: {}, tools: {}, big: { n: 0, chars: 0 }, rereads: [], top: 0 }, prev = null, reads = {};
      rs.forEach(function (r, i) {
        var wt = weigh(r.u, r.model, mults), ctx = wt.tok.fresh + wt.tok.cw5 + wt.tok.cw1 + wt.tok.cr, ti = tier(r.model);
        o.units += wt.total; o.kinds.fresh += wt.w.fresh; o.kinds.cache_write += wt.w.cw5 + wt.w.cw1; o.kinds.cache_read += wt.w.cr; o.kinds.out += wt.w.out;
        var mo = o.models[ti] || (o.models[ti] = { turns: 0, units: 0, out: 0, tool: 0, mech: 0, names: {} }); mo.turns++; mo.units += wt.total; mo.out += wt.tok.out; mo.names[r.model || ''] = 1;
        if (r.stop === 'tool_use') { mo.tool += wt.total; if (r.tools.length && r.tools.every(function (t) { return MECH[t]; })) mo.mech += wt.total; }
        var dk = dayOf(r.t); if (dk) o.days[dk] = (o.days[dk] || 0) + wt.total;
        if (r.side) o.side += wt.total;
        if (ctx > o.peak) o.peak = ctx;
        o.ctx.push(ctx);
        var gap = prev ? (new Date(r.t) - new Date(prev.t)) / 1000 : 0;
        if (prev && gap > 300 && wt.tok.cw5 + wt.tok.cw1 > 30000 && ctx > 0) { o.idle.n++; o.idle.units += (wt.w.cw5 + wt.w.cw1) - (wt.tok.cw5 + wt.tok.cw1) * KIND_W.cr * mult(r.model, mults) / 1e3; }
        if (r.effort) { var ef = o.effort[r.effort] || (o.effort[r.effort] = { turns: 0, units: 0 }); ef.turns++; ef.units += wt.total; }
        r.tools.forEach(function (t) { var tt = o.tools[t] || (o.tools[t] = { calls: 0, chars: 0 }); tt.calls++; });
        prev = r;
      });
      Object.keys(s.results).forEach(function (id) {
        var u = s.uses[id]; if (!u) return; var n = s.results[id], tt = o.tools[u.name] || (o.tools[u.name] = { calls: 0, chars: 0 });
        tt.chars += n; if (n > 20000) { o.big.n++; o.big.chars += n; }
        if (u.name === 'Read' && u.path) reads[u.path] = (reads[u.path] || 0) + 1;
      });
      o.rereads = Object.keys(reads).filter(function (p) { return reads[p] >= 3; }).sort(function (a, b) { return reads[b] - reads[a]; }).slice(0, 6).map(function (p) { return [p.split('/').slice(-2).join('/'), reads[p]]; });
      // downsample the context curve to at most 40 points
      if (o.ctx.length > 40) { var step = o.ctx.length / 40, c2 = []; for (var j = 0; j < 40; j++) c2.push(o.ctx[Math.floor(j * step)]); o.ctx = c2; }
      var all = rs.map(function (r) { var t = weigh(r.u, r.model, mults).tok; return t.fresh + t.cw5 + t.cw1 + t.cr; });
      o.over200 = all.filter(function (c) { return c > 200000; }).length;
      o.over100 = all.filter(function (c) { return c > 100000; }).length;
      out[sid] = o;
    });
    return out;
  }

  // Claude.ai's data export: no token counts, so estimated from length (3.5 characters a token), and said to be
  function analyseChats(json, opts) {
    var arr; try { arr = JSON.parse(json); } catch (e) { return {}; } if (!Array.isArray(arr)) return {};
    var out = {};
    arr.forEach(function (c) {
      var ms = c.chat_messages; if (!Array.isArray(ms) || !ms.length) return;
      var ctx = 0, o = { id: 'chat-' + (c.uuid || c.name), project: (c.name || 'a chat').slice(0, 60), entry: 'claude.ai (estimated)', first: ms[0].created_at, last: ms[ms.length - 1].created_at, turns: 0, units: 0, kinds: { fresh: 0, cache_write: 0, cache_read: 0, out: 0 }, models: {}, days: {}, side: 0, peak: 0, ctx: [], toolLoop: {}, idle: { n: 0, units: 0 }, effort: {}, tools: {}, big: { n: 0, chars: 0 }, rereads: [], over200: 0, over100: 0, est: true };
      ms.forEach(function (m) {
        var n = (m.text || '').length + (m.content || []).reduce(function (a, x) { return a + ((x && x.text) || '').length; }, 0) + (m.files || []).length * 4000 + (m.attachments || []).reduce(function (a, x) { return a + ((x && x.extracted_content) || '').length; }, 0), tk = n / 3.5;
        if (m.sender === 'human') { ctx += tk; return; }
        var wt = weigh({ input_tokens: ctx, output_tokens: tk }, 'sonnet', opts && opts.mults);
        o.turns++; o.units += wt.total; o.kinds.fresh += wt.w.fresh; o.kinds.out += wt.w.out; ctx += tk; if (ctx > o.peak) o.peak = ctx;
        var dk = dayOf(m.created_at); if (dk) o.days[dk] = (o.days[dk] || 0) + wt.total;
        var mo = o.models.sonnet || (o.models.sonnet = { turns: 0, units: 0, out: 0, tool: 0, mech: 0, names: { 'claude.ai': 1 } }); mo.turns++; mo.units += wt.total; mo.out += tk;
      });
      if (o.turns) { o.over100 = o.peak > 100000 ? 1 : 0; out[o.id] = o; }
    });
    return out;
  }

  // what the stored sessions say: totals and findings, most to least at stake
  function report(sessions, opts) {
    opts = opts || {}; var mults = opts.mults || DEFAULT_MULT, ss = Object.keys(sessions).map(function (k) { return sessions[k]; });
    var R = { units: 0, turns: 0, sessions: ss.length, kinds: { fresh: 0, cache_write: 0, cache_read: 0, out: 0 }, models: {}, projects: {}, days: {}, side: 0, finds: [], from: null, to: null, est: 0 };
    ss.forEach(function (s) {
      R.units += s.units; R.turns += s.turns; R.side += s.side || 0; if (s.est) R.est += s.units;
      for (var k in s.kinds) R.kinds[k] += s.kinds[k];
      for (var t in s.models) { var m = R.models[t] || (R.models[t] = { turns: 0, units: 0, out: 0, tool: 0, mech: 0 }); ['turns', 'units', 'out', 'tool', 'mech'].forEach(function (f) { m[f] += s.models[t][f] || 0; }); }
      R.projects[s.project] = (R.projects[s.project] || 0) + s.units;
      for (var d in s.days) { R.days[d] = (R.days[d] || 0) + s.days[d]; if (!R.from || d < R.from) R.from = d; if (!R.to || d > R.to) R.to = d; }
    });
    var U = R.units || 1, F = function (x) { return Math.round(x / U * 100) + '%'; }, f = R.finds;
    var big = ss.filter(function (s) { return !s.est; });

    // 1. the same context, read again every turn
    var longs = big.filter(function (s) { return s.over100 > 0; }), longU = longs.reduce(function (a, s) { return a + s.units; }, 0), over200 = big.reduce(function (a, s) { return a + (s.over200 || 0); }, 0);
    if (R.kinds.cache_read / U > 0.4 && longs.length) f.push({ id: 'context', at: R.kinds.cache_read, title: 'Long threads re-read themselves every turn', evidence: F(R.kinds.cache_read) + ' of the weighted use is cache reads — the earlier conversation sent again on each turn. ' + longs.length + ' session' + (longs.length > 1 ? 's' : '') + ' carried over 100k tokens of context' + (over200 ? '; ' + over200 + ' turns ran above 200k' : '') + ', and those sessions hold ' + F(longU) + ' of the total.', do: 'One session per task. Write what must survive into the repo (STATE.md, CLAUDE.md) and start fresh instead of continuing; compact near 100–150k rather than after 400k. The same work in a short thread costs a fraction.' });

    // 2. top-tier models on tool-loop work
    var top = ['opus', 'fable', 'mythos'].reduce(function (a, t) { var m = R.models[t]; if (m) { a.u += m.units; a.tool += m.tool; a.mech += m.mech; a.turns += m.turns; } return a; }, { u: 0, tool: 0, mech: 0, turns: 0 });
    if (top.u / U > 0.3) {
      f.push({ id: 'tier', at: top.mech || top.tool, title: 'The largest model is doing the reading and editing', evidence: F(top.u) + ' of the weighted use is on the top tiers (' + top.turns + ' turns). ' + F(top.tool) + ' of the total went to turns that ended in a tool call, ' + F(top.mech) + ' of it turns that only read, searched, edited or ran commands.', do: 'Default to Sonnet for repo work that iterates (read, edit, run, repeat); keep the large model for the design, the architecture and the plan. Switching in the same session keeps the context but pays the cache write once; starting the build session on Sonnet does not.' });
    }

    // 3. idle rebuilds of the cache
    var idle = big.reduce(function (a, s) { a.n += s.idle.n; a.u += s.idle.units; return a; }, { n: 0, u: 0 });
    if (idle.n >= 3 && idle.u / U > 0.03) f.push({ id: 'idle', at: idle.u, title: 'Coming back after a pause rebuilds the cache', evidence: idle.n + ' times a session resumed after more than five minutes and wrote a large context from scratch again, costing about ' + F(idle.u) + ' of the total over reading it from cache.', do: 'Batch your questions, answer while the thread is warm, and when you know you will be away, finish the step and leave rather than letting a long thread sit and be rebuilt. A shorter thread rebuilds for less.' });

    // 4. subagents
    if (R.side / U > 0.2) f.push({ id: 'side', at: R.side, title: 'Subagents are a fifth or more of the use', evidence: F(R.side) + ' of the weighted use ran in subagents (sidechains), each with its own context built from scratch.', do: 'Send a subagent for a search that would read many files and return a short answer; do not fan out for work the main thread could do in three calls. Name the model for a worker (Sonnet) in the prompt.' });

    // 5. big tool results
    var bg = big.reduce(function (a, s) { a.n += s.big.n; a.c += s.big.chars; return a; }, { n: 0, c: 0 });
    if (bg.n >= 5) f.push({ id: 'big', at: bg.c / 3.5 * 0.1 * 1e-3 * 20, title: 'Large tool outputs stay in the context', evidence: bg.n + ' tool results were over 20,000 characters (about ' + Math.round(bg.c / 3.5 / 1000) + 'k tokens in all), and each one is carried and re-read on every later turn of its session.', do: 'Read a range, not the file; pipe command output through head, tail or grep; ask for a count before a listing; keep screenshots to the one that decides.' });

    // 6. the same file read again
    var rr = {}; big.forEach(function (s) { (s.rereads || []).forEach(function (r) { rr[r[0]] = (rr[r[0]] || 0) + r[1]; }); });
    var rk = Object.keys(rr).sort(function (a, b) { return rr[b] - rr[a]; }).slice(0, 4);
    if (rk.length) f.push({ id: 'reread', at: 0, title: 'The same files are read again and again', evidence: rk.map(function (k) { return k + ' ×' + rr[k]; }).join(', ') + '.', do: 'Name the lines in the prompt, or keep a short map of the repo in CLAUDE.md so each session does not rediscover it.' });

    // 7. very long sessions
    var marathons = big.filter(function (s) { return s.turns > 250; });
    if (marathons.length) f.push({ id: 'long', at: marathons.reduce(function (a, s) { return a + s.units; }, 0) * 0.3, title: 'Marathon sessions', evidence: marathons.length + ' session' + (marathons.length > 1 ? 's' : '') + ' ran over 250 requests (' + marathons.map(function (s) { return s.project + ' ' + s.turns; }).slice(0, 3).join(', ') + ').', do: 'Close a thread when a deliverable lands. The summary you write at the end is cheaper than the thread you carry on.' });

    // 8. effort
    var hi = 0; big.forEach(function (s) { ['high', 'xhigh', 'max'].forEach(function (e) { if (s.effort && s.effort[e]) hi += s.effort[e].units; }); });
    if (hi / U > 0.4) f.push({ id: 'effort', at: hi * 0.3, title: 'High effort is the default', evidence: F(hi) + ' of the weighted use ran at high effort or above.', do: 'Set effort to medium or low for edits and renames; raise it for design and debugging where the reasoning is the work.' });

    f.sort(function (a, b) { return b.at - a.at; });
    return R;
  }

  var API = { analyse: analyse, analyseChats: analyseChats, report: report, tier: tier, DEFAULT_MULT: DEFAULT_MULT, KIND_W: KIND_W, weigh: weigh };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // -------------------------------------------------------------------------------- the page
  var T = root.T, el = T.el;
  var SESS = T.store.get('usage', {}), MULT = T.store.get('usageMult', {}), ASKS = T.store.get('usageAsks', []);
  // the page's own calls to a model, counted like any other request
  T.usageNote = function (o) { ASKS.push({ t: new Date().toISOString(), model: o.model || o.provider, u: o.usage }); if (ASKS.length > 2000) ASKS = ASKS.slice(-2000); T.store.set('usageAsks', ASKS); T.emit('usage'); };
  function askSessions() {
    var by = {}; ASKS.forEach(function (a) { var d = dayOf(a.t); (by[d] = by[d] || []).push(a); });
    var lines = []; Object.keys(by).forEach(function (d) { by[d].forEach(function (a, i) { lines.push(JSON.stringify({ type: 'assistant', sessionId: 'orrery-ask-' + d, cwd: 'Orrery (Ask)', timestamp: a.t, requestId: d + i, message: { model: a.model, stop_reason: 'end_turn', usage: { input_tokens: a.u.in || 0, output_tokens: a.u.out || 0, cache_read_input_tokens: a.u.cr || 0, cache_creation_input_tokens: a.u.cw || 0 } } })); }); });
    return lines.length ? analyse([lines.join('\n')], { mults: mults() }) : {};
  }
  function ALL() { return Object.assign({}, SESS, askSessions()); }
  function mults() { var m = {}; for (var k in DEFAULT_MULT) m[k] = MULT[k] != null ? MULT[k] : DEFAULT_MULT[k]; return m; }
  function save() { try { T.store.set('usage', SESS); } catch (e) { T.toast('The usage record is too large to keep on this device; forget the oldest and import again.'); } T.emit('usage'); }
  T.usageAPI = API;
  T.usageMult = function () { return mults(); };
  T.setUsageMult = function (text) {
    var m = {}; String(text || '').split(/[,;\n]+/).forEach(function (p) { var q = p.trim().match(/^([a-z]+)\s*[=:]?\s*([\d.]+)$/i); if (q) m[q[1].toLowerCase()] = +q[2]; });
    MULT = m; T.store.set('usageMult', MULT); T.emit('usage');
  };
  T.usageMultText = function () { var m = mults(); return ['haiku', 'sonnet', 'opus', 'fable', 'gpt', 'deepseek', 'grok', 'llama'].map(function (k) { return k + ' ' + m[k]; }).join(', '); };
  T.usageImport = function (files, done) {
    var list = Array.prototype.slice.call(files), texts = [], chats = [], left = list.length;
    if (!left) { done(0); return; }
    list.forEach(function (f) {
      var fr = new FileReader();
      fr.onload = function () {
        var t = String(fr.result), head = t.slice(0, 400).trim();
        if (head.charAt(0) === '[') chats.push(t); else texts.push(t);
        if (!--left) finish();
      };
      fr.onerror = function () { if (!--left) finish(); };
      fr.readAsText(f);
    });
    function finish() {
      var got = analyse(texts, { mults: mults() }), n = 0, k;
      chats.forEach(function (c) { var g = analyseChats(c, { mults: mults() }); for (k in g) got[k] = g[k]; });
      for (k in got) { SESS[k] = got[k]; n++; }
      if (n) save(); done(n);
    }
  };
  T.usageSessionList = function () { return Object.keys(SESS).map(function (k) { return SESS[k]; }); };
  T.usageClear = function () { SESS = {}; ASKS = []; T.store.set('usage', SESS); T.store.set('usageAsks', ASKS); T.emit('usage'); };
  T.usageExport = function () {
    var all = ALL(), r = report(all, { mults: mults() });
    return JSON.stringify({ schema: 'usage/1', at: new Date().toISOString(), note: 'weighted units, not quota; totals only', mults: mults(), report: r, sessions: all }, null, 1);
  };
  T.usageReport = function () { return report(ALL(), { mults: mults() }); };

  function u(x) { return x >= 1000 ? (x / 1000).toFixed(x >= 10000 ? 0 : 1) + 'M' : Math.round(x) + 'k'; }
  function pct(x, tot) { return tot ? Math.round(x / tot * 100) + '%' : '0%'; }
  var TIER_COL = { haiku: '199,239,158', sonnet: '142,123,255', opus: '120,214,236', fable: '255,196,120', mythos: '255,196,120', other: '236,232,228' };
  var KIND_COL = { cache_read: '142,123,255', cache_write: '120,214,236', fresh: '199,239,158', out: '255,196,120' };
  var KIND_NAME = { cache_read: 'earlier thread read again', cache_write: 'context written', fresh: 'new input', out: 'what it wrote' };

  function strip(label, parts, total) {
    var w = el('div', { class: 'us-row' }); w.appendChild(el('span', { class: 'wg-k' }, label));
    var bar = el('div', { class: 'us-bar', role: 'img', 'aria-label': label });
    parts.forEach(function (p) { if (p.v <= 0) return; bar.appendChild(el('span', { class: 'us-seg', style: { flex: String(p.v), background: 'rgba(' + p.c + ',.78)' }, title: p.n + ': ' + u(p.v) + ' (' + pct(p.v, total) + ')' })); });
    w.appendChild(bar);
    w.appendChild(el('span', { class: 'wg-s' }, parts.filter(function (p) { return p.v > 0; }).map(function (p) { return p.n + ' ' + pct(p.v, total); }).join(' · ')));
    return w;
  }

  T.renderUsage = function () {
    var host = T.$('#usage'); if (!host) return; T.clear(host);
    var R = report(ALL(), { mults: mults() }), note = T.$('#usageNote');
    if (!R.sessions) { note.textContent = 'Nothing counted yet. Settings → Data → Import usage takes Claude Code transcripts (the .jsonl files in ~/.claude/projects, several at once) or Claude.ai’s conversations.json. They are read here and only totals are kept.'; return; }
    note.textContent = 'Weighted units (thousands of tokens at relative price), ' + R.from + ' to ' + R.to + ', ' + T.plural(R.sessions, 'session') + (R.est ? '; ' + pct(R.est, R.units) + ' of it estimated from length' : '') + '. Not a reading of your quota.';
    var head = el('div', { class: 'wg' }); head.appendChild(el('span', { class: 'wg-k' }, 'Used')); head.appendChild(el('b', { class: 'wg-v' }, u(R.units))); head.appendChild(el('span', { class: 'wg-s' }, T.int(R.turns) + ' requests')); host.appendChild(head);
    // days as cells
    var days = Object.keys(R.days).sort().slice(-14), mx = 1; days.forEach(function (d) { mx = Math.max(mx, R.days[d]); });
    var c = el('div', { class: 'wg-c', 'aria-label': 'Use by day' }); days.forEach(function (d) { c.appendChild(el('span', { class: 'wg-d', title: d + ': ' + u(R.days[d]), html: '<svg viewBox="-7 -7 14 14">' + T.cellMark('use' + d, { fill: 'rgba(165,147,255,' + (0.25 + 0.75 * R.days[d] / mx).toFixed(2) + ')' }) + '</svg>' })); });
    head.appendChild(c);
    host.appendChild(strip('Where the units went', Object.keys(KIND_NAME).map(function (k) { return { n: KIND_NAME[k], v: R.kinds[k], c: KIND_COL[k] }; }), R.units));
    host.appendChild(strip('By model', Object.keys(R.models).sort(function (a, b) { return R.models[b].units - R.models[a].units; }).map(function (t) { return { n: t, v: R.models[t].units, c: TIER_COL[t] || TIER_COL.other }; }), R.units));
    var ps = Object.keys(R.projects).sort(function (a, b) { return R.projects[b] - R.projects[a]; }), shown = ps.slice(0, 6), rest = ps.slice(6).reduce(function (a, p) { return a + R.projects[p]; }, 0), pal = ['142,123,255', '120,214,236', '199,239,158', '255,196,120', '255,140,160', '190,170,255'];
    var parts = shown.map(function (p, i) { return { n: p, v: R.projects[p], c: pal[i] }; }); if (rest) parts.push({ n: 'the rest', v: rest, c: '236,232,228' });
    host.appendChild(strip('By project', parts, R.units));
    var fl = el('div', { class: 'us-finds' });
    R.finds.forEach(function (x) {
      var d = el('div', { class: 'us-find' });
      d.appendChild(el('b', {}, x.title)); d.appendChild(el('p', {}, x.evidence)); d.appendChild(el('p', { class: 'us-do' }, x.do)); fl.appendChild(d);
    });
    if (!R.finds.length) fl.appendChild(el('p', { class: 'cap' }, 'No leak stands out in what has been counted.'));
    host.appendChild(fl);
  };
  T.initUsage = function () { T.renderUsage(); T.on('usage', T.renderUsage); };
})(typeof window !== 'undefined' ? window : this);

/* providers: bring your own key.
   Orrery has no model of its own and holds nobody's key. A model is a thing you attach: Claude, ChatGPT, DeepSeek or
   Grok through the key you own, or Llama through an endpoint you run (Ollama, llama.cpp, Fonebrew's local server — on
   this device or this network). Four rules, the same as Aarso's:
     1. Local is the default. A hosted model is opt-in per use, and every hosted provider is a *watched object*: the
        page says so wherever it is named, and shows exactly what will be sent before it is.
     2. A key is encrypted at rest (AES-GCM, a key derived from a passphrase that is kept in memory only) and is sent
        nowhere but to the provider it belongs to. It is never logged, exported or written into a note.
     3. The model answers from facts the page retrieved from your own graph and says which; it is not asked to know you.
     4. Every call is counted in the usage ledger.
   The pure core (request builders, reply readers, the vault) runs in node too (scan/providertest.js). */
(function (root) {
  'use strict';
  var P = {
    claude:   { name: 'Claude',  kind: 'anthropic', base: 'https://api.anthropic.com/v1',  model: 'claude-sonnet-5-5', host: 'api.anthropic.com', watched: true,  needsKey: true },
    chatgpt:  { name: 'ChatGPT', kind: 'openai',    base: 'https://api.openai.com/v1',     model: '',                  host: 'api.openai.com',    watched: true,  needsKey: true,  hint: 'a model name from your OpenAI account' },
    deepseek: { name: 'DeepSeek', kind: 'openai',   base: 'https://api.deepseek.com',      model: 'deepseek-chat',     host: 'api.deepseek.com',  watched: true,  needsKey: true },
    grok:     { name: 'Grok',    kind: 'openai',    base: 'https://api.x.ai/v1',           model: '',                  host: 'api.x.ai',          watched: true,  needsKey: true,  hint: 'a model name from your xAI account' },
    llama:    { name: 'Llama',   kind: 'openai',    base: 'http://localhost:11434/v1',     model: 'llama3.2',          host: 'your endpoint',     watched: false, needsKey: false, endpoint: true }
  };
  var ORDER = ['llama', 'claude', 'chatgpt', 'deepseek', 'grok'];   // local first

  // ---------------------------------------------------------------- the request and the reply
  function build(id, cfg, system, user) {
    var p = P[id], base = String(cfg.base || p.base).replace(/\/+$/, ''), model = cfg.model || p.model;
    if (p.kind === 'anthropic') return { url: base + '/messages', headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: { model: model, max_tokens: 700, system: system, messages: [{ role: 'user', content: user }] } };
    var h = { 'content-type': 'application/json' }; if (cfg.key) h.authorization = 'Bearer ' + cfg.key;
    return { url: base + '/chat/completions', headers: h, body: { model: model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] } };
  }
  function read(id, j) {
    var p = P[id], u = j && j.usage || {}, text = '';
    if (p.kind === 'anthropic') { text = (j.content || []).map(function (c) { return c.text || ''; }).join(''); return { text: text.trim(), model: j.model, usage: { in: u.input_tokens || 0, out: u.output_tokens || 0, cr: u.cache_read_input_tokens || 0, cw: u.cache_creation_input_tokens || 0 } }; }
    var ch = j.choices && j.choices[0]; text = ch && ch.message && ch.message.content || '';
    var cr = u.prompt_cache_hit_tokens || (u.prompt_tokens_details && u.prompt_tokens_details.cached_tokens) || 0;
    return { text: String(text).trim(), model: j.model, usage: { in: Math.max(0, (u.prompt_tokens || 0) - cr), out: u.completion_tokens || 0, cr: cr, cw: 0 } };
  }
  function modelsReq(id, cfg) {
    var p = P[id], base = String(cfg.base || p.base).replace(/\/+$/, '');
    return { url: base + '/models', headers: p.kind === 'anthropic' ? { 'x-api-key': cfg.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } : (cfg.key ? { authorization: 'Bearer ' + cfg.key } : {}) };
  }
  function modelNames(j) { var a = (j && (j.data || j.models)) || []; return a.map(function (m) { return m.id || m.name; }).filter(Boolean); }
  function describeError(id, status, text) {
    var p = P[id], msg = ''; try { var j = JSON.parse(text); msg = (j.error && (j.error.message || j.error)) || j.message || ''; } catch (e) {}
    if (status === 401 || status === 403) return p.name + ' did not accept the key' + (msg ? ' (' + String(msg).slice(0, 120) + ')' : '') + '.';
    if (status === 404) return p.name + ' does not know that model name. Test the key to list the names it has.';
    if (status === 429) return p.name + ' says you are over its rate or spend limit just now.';
    return p.name + ' answered ' + status + (msg ? ': ' + String(msg).slice(0, 140) : '') + '.';
  }

  // ---------------------------------------------------------------- the vault: AES-GCM under a passphrase kept in memory
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  var subtle = function () { return (root.crypto || require('crypto').webcrypto).subtle; };
  var rnd = function (n) { var a = new Uint8Array(n); (root.crypto || require('crypto').webcrypto).getRandomValues(a); return a; };
  function derive(pass, salt) {
    var te = new TextEncoder();
    return subtle().importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return subtle().deriveKey({ name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function enc(key, text) { var iv = rnd(12); return subtle().encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(text)).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; }); }
  function dec(key, o) { return subtle().decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct)).then(function (pt) { return new TextDecoder().decode(pt); }); }

  var API = { PROVIDERS: P, ORDER: ORDER, build: build, read: read, modelsReq: modelsReq, modelNames: modelNames, describeError: describeError, derive: derive, enc: enc, dec: dec, b64: b64, unb64: unb64 };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------------------------------------------------------------- the page
  var T = root.T;
  var V = T.store.get('keyvault', { salt: null, check: null, keys: {} });      // ciphertext only
  var CFG = T.store.get('llm', { models: {}, bases: {}, def: '', confirm: true });
  var MEM = { pass: null, aes: null, keys: {} };                                // in memory only; gone on reload
  function saveV() { T.store.set('keyvault', V); }
  function saveC() { T.store.set('llm', CFG); T.emit('llm'); }

  T.llm = {
    list: function () { return ORDER.map(function (id) { return Object.assign({ id: id }, P[id]); }); },
    cfg: function (id) { return { model: CFG.models[id] || P[id].model, base: CFG.bases[id] || P[id].base }; },
    hasKey: function (id) { return !!(MEM.keys[id] || V.keys[id]); },
    locked: function () { return !!(V.check && !MEM.aes); },
    sessionOnly: function (id) { return !!MEM.keys[id] && !V.keys[id]; },
    ready: function (id) { var p = P[id]; if (p.needsKey) return T.llm.hasKey(id) && !(V.keys[id] && !MEM.keys[id] && T.llm.locked()); return !!(CFG.bases[id] || CFG.models[id]); },
    configured: function () { return ORDER.filter(T.llm.ready); },
    def: function () { var c = T.llm.configured(); return c.indexOf(CFG.def) >= 0 ? CFG.def : c[0] || ''; },
    setDefault: function (id) { CFG.def = id; saveC(); },
    confirm: function () { return CFG.confirm !== false; },
    setConfirm: function (v) { CFG.confirm = !!v; saveC(); },
    setModel: function (id, v) { CFG.models[id] = String(v || '').trim(); saveC(); },
    setBase: function (id, v) { v = String(v || '').trim(); if (v && !/^https?:\/\//.test(v)) { T.toast('An endpoint starts with http:// or https://'); return; } CFG.bases[id] = v; saveC(); },
    // the passphrase: derives the key; nothing of it is kept but the key, in memory
    unlock: function (pass) {
      pass = String(pass || ''); if (pass.length < 6) { T.toast('A passphrase of at least six characters.'); return Promise.resolve(false); }
      var salt = V.salt ? unb64(V.salt) : rnd(16);
      return derive(pass, salt).then(function (k) {
        if (V.check) return dec(k, V.check).then(function (t) { if (t !== 'orrery') throw 0; return k; });
        return enc(k, 'orrery').then(function (c) { V.salt = b64(salt); V.check = c; return k; });
      }).then(function (k) {
        MEM.aes = k; MEM.pass = true; saveV();
        var ids = Object.keys(V.keys);
        return Promise.all(ids.map(function (id) { return dec(k, V.keys[id]).then(function (t) { MEM.keys[id] = t; }, function () {}); }));
      }).then(function () { T.toast('Unlocked for this session.'); T.emit('llm'); return true; }, function () { T.toast('That passphrase does not open the keys.'); return false; });
    },
    lock: function () { MEM = { pass: null, aes: null, keys: {} }; T.emit('llm'); },
    setKey: function (id, key) {
      key = String(key || '').trim(); if (!key) return Promise.resolve();
      MEM.keys[id] = key;
      if (!MEM.aes) { T.toast(P[id].name + ' key held for this session only. Set a passphrase to keep it, encrypted, on this device.'); T.emit('llm'); return Promise.resolve(); }
      return enc(MEM.aes, key).then(function (c) { V.keys[id] = c; saveV(); T.toast(P[id].name + ' key kept, encrypted.'); T.emit('llm'); });
    },
    forget: function (id) { delete MEM.keys[id]; delete V.keys[id]; saveV(); T.emit('llm'); },
    forgetAll: function () { MEM = { pass: null, aes: null, keys: {} }; V = { salt: null, check: null, keys: {} }; saveV(); T.emit('llm'); },
    // a test: list the models the key can see
    test: function (id) {
      var c = T.llm.cfg(id), r = modelsReq(id, { base: c.base, key: MEM.keys[id] });
      return fetch(r.url, { headers: r.headers }).then(function (res) { return res.text().then(function (t) {
        if (!res.ok) throw new Error(describeError(id, res.status, t));
        var names = modelNames(JSON.parse(t)); return { names: names, has: !c.model || names.indexOf(c.model) >= 0 };
      }); });
    },
    // the exact request, as text, for the sheet — the key is never in it
    preview: function (id, system, user) {
      var c = T.llm.cfg(id), r = build(id, { base: c.base, model: c.model, key: '•••' }, system, user);
      return { to: r.url, model: r.body.model, text: 'To ' + r.url + '\nModel ' + r.body.model + '\n\n[system]\n' + system + '\n\n[question and facts]\n' + user, chars: system.length + user.length };
    },
    chat: function (id, system, user) {
      var c = T.llm.cfg(id), r = build(id, { base: c.base, model: c.model, key: MEM.keys[id] }, system, user), ac = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { ac && ac.abort(); }, 90000);
      return fetch(r.url, { method: 'POST', headers: r.headers, body: JSON.stringify(r.body), signal: ac && ac.signal }).then(function (res) { return res.text().then(function (t) {
        clearTimeout(to);
        if (!res.ok) throw new Error(describeError(id, res.status, t));
        var out = read(id, JSON.parse(t)); if (T.usageNote) T.usageNote({ provider: id, model: out.model || c.model, usage: out.usage });
        return out;
      }); }, function (e) { clearTimeout(to); throw new Error(P[id].name + ' could not be reached' + (id === 'llama' ? ' at ' + c.base + '. Is it running, and does it allow this page’s origin (Ollama: OLLAMA_ORIGINS)?' : ' (' + (e && e.name === 'AbortError' ? 'it took too long' : 'blocked or offline') + ').')); });
    }
  };
})(typeof window !== 'undefined' ? window : this);

/* compile: every note joins the graph on its own.
   When a note is written or rewritten, its words are read against everything the page knows by name: projects and
   their aliases, agents, platforms, languages, libraries, shared modules, tasks and dated things by their titles, and
   the hour it was written. What matches becomes a link, so the note sits in the Year graph beside what it is about
   and lights those arcs on the chord. The note also keeps the moment: the hour, the weekday, what view and lens you
   were in, your latest check-in, and what was in progress, so that later the record can say when ideas come and
   what they come out of. The matching here is by words; the build swaps in the on-device embedder for meaning. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, E = T.E;
  var STOP = {};
  'the a an and or of to in on for with from by at as is are was be this that it its into over under about after before your you my me we our one two new all any more most less than then'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function words(s) { return String(s || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9#+]+/).filter(function (w) { return w.length >= 3 && !STOP[w]; }); }
  function norm(s) { return ' ' + String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }

  // ---------------------------------------------------------------- what can be named
  var names = [];     // { id, text (normalised, padded), w (how specific) }
  function addName(id, text, w) { var t = norm(text); if (t.trim().length >= 3) names.push({ id: id, text: t, w: w || 1 }); }
  function index() {
    names = [];
    var AL = SEED.aliases || {};
    G.projects.forEach(function (p) {
      addName('p:' + p.id, p.name, 2); addName('p:' + p.id, p.id, 2);
      if (p.repo && p.repo.length >= 4) addName('p:' + p.id, p.repo.replace(/[-_]/g, ' '), 2);
      (AL[p.id] || []).forEach(function (a) { addName('p:' + p.id, a, 1.5); });
    });
    G.agents.forEach(function (a) { if (a.kind !== 'person') addName('a:' + a.id, a.name, 1.5); });
    addName('a:codex', 'codex', 1.5); addName('a:claude-sonnet', 'sonnet', 1.5); addName('a:claude-opus', 'opus', 1.5); addName('a:claude-fable', 'fable', 1.5);
    E.forEach(function (e) {
      if (e.band === 'f' || e.band === 'l' || e.band === 't' || e.band === 's') addName(e.id, e.name, e.band === 'l' ? 0.8 : 1);
      if (e.band === 'c') addName(e.id, e.name, 1);
    });
    addName('f:play', 'play store', 1); addName('f:web', 'website', 0.8); addName('f:wearos', 'watch', 0.8); addName('f:garmin', 'garmin', 1);
  }
  // tasks and dated things match on the words of their titles
  function titled() {
    var out = [];
    T.tasks.forEach(function (t) { out.push({ id: t.id, ws: words(t.title), t: t }); });
    SEED.schedule.forEach(function (s) { out.push({ id: s.id, ws: words(s.title), s: s }); });
    return out;
  }

  // ---------------------------------------------------------------- compile one note
  T.compileNote = function (n, fresh) {
    if (!names.length) index();
    var text = norm(n.text + ' ' + (n.tag || '')), ws = words(n.text), links = [], why = {};
    function link(id, reason) { if (!E.has(id) && !T.node(id)) return; if (links.indexOf(id) < 0) { links.push(id); why[id] = reason; } }
    // by name
    names.forEach(function (nm) { if (text.indexOf(nm.text) >= 0) link(nm.id, 'named'); });
    // the tag, when it names a project
    if (n.tag && T.P.has(n.tag)) link('p:' + n.tag, 'tag');
    if (n.att && T.P.has(n.att)) link('p:' + n.att, 'tied');
    // by title: two shared telling words, or half the title
    if (ws.length) titled().forEach(function (x) {
      if (!x.ws.length) return;
      var shared = x.ws.filter(function (w) { return ws.indexOf(w) >= 0; }).length;
      if ((shared >= 2 && shared / x.ws.length >= 0.34) || shared / x.ws.length >= 0.6) link(x.id, 'title');
    });
    // the moment
    var at = n.fresh ? new Date(n.fresh) : (n.hour != null ? null : null);
    if (fresh || (n.fresh && n.hour == null)) {
      var d = n.fresh ? new Date(n.fresh) : new Date();
      n.hour = d.getHours(); n.wd = (d.getDay() + 6) % 7;
      var ck = T.lastCheckin && T.lastCheckin();
      n.ctx = { view: S.view, mode: S.mode, lens: S.lens || null, lean: S.lean || 'in',
        doing: T.tasks.filter(function (t) { return t.status === 'doing' && t.agent === 'you'; }).map(function (t) { return t.id; }) };
      if (ck) n.ctx.mood = ck.mood, n.ctx.energy = ck.energy;
    }
    if (n.hour != null) link(T.segOf(n.hour).id, 'hour');
    void at;
    n.links = links; n.why = why;
    return links;
  };
  // every note carries its links; older ones are read once here
  T.compileAll = function () { (T.notes || []).forEach(function (n) { if (!n.links) T.compileNote(n, false); }); };
  T.noteLinks = function (n) {
    return (n.links || []).map(function (id) { var e = E.get(id); if (e) return { id: id, name: e.name, band: e.band, why: n.why && n.why[id] }; var x = T.node(id); return x ? { id: id, name: x.title, band: 'task', why: n.why && n.why[id] } : null; }).filter(Boolean);
  };
  // the notes that touch an entity or a task
  T.notesFor = function (id) { return (T.notes || []).filter(function (n) { return (n.links || []).indexOf(id) >= 0; }); };

  // ---------------------------------------------------------------- the record of ideas, in words
  T.ideasSummary = function () {
    var ns = T.notes || [], stamped = ns.filter(function (n) { return n.hour != null; }), lines = [];
    var byHour = {}, byP = {};
    stamped.forEach(function (n) { byHour[n.hour] = (byHour[n.hour] || 0) + 1; });
    ns.forEach(function (n) { (n.links || []).forEach(function (id) { if (id.indexOf('p:') === 0) byP[id] = (byP[id] || 0) + 1; }); });
    var topP = Object.keys(byP).sort(function (a, b) { return byP[b] - byP[a]; }).slice(0, 3);
    lines.push(T.plural(ns.length, 'note') + ', ' + ns.filter(function (n) { return (n.links || []).length; }).length + ' linked to something by their words.');
    if (topP.length) lines.push('Most notes touch ' + topP.map(function (id) { return E.get(id).name + ' (' + byP[id] + ')'; }).join(', ') + '.');
    if (stamped.length) { var h = Object.keys(byHour).sort(function (a, b) { return byHour[b] - byHour[a]; })[0]; lines.push(T.plural(stamped.length, 'note') + ' carry the hour they were written; most around ' + T.pad(+h) + ':00.'); }
    else lines.push('None carry an hour yet: notes written from now on do, with the view, the lens and your last check-in.');
    return lines;
  };
  T.compileAll();
})();

/* recall: everything put in is findable the moment it is put in, and an idea you have had before says so.
   One index over what the page holds — notes (and the lines folded into them), tasks, projects, dated things,
   commits, shared modules, and, when you have imported them, Claude Code sessions and the files they kept re-reading
   and an Obsidian vault. Words first: a small BM25 on the device, rebuilt as things change, with no model and no
   network. Meaning (embeddings) is a seam, `T.embedder`, that does nothing until a model is attached; nothing here
   claims more than words can do. Two jobs: `T.search(q, n)` for Ask and the models' context, and
   `T.similarNotes(text)` for the moment you are about to write something you wrote before: it shows the earlier note
   and offers to fold the new words into it as another line, append-only, never replacing. `[[Title]]` in a note makes
   a link to the note, task or thing of that name; the compiler's own word-matching is unchanged, so nobody has to learn
   the syntax to be linked. */
(function (root) {
  'use strict';
  var STOP = {}; 'a an and are as at be but by for from has have i if in into is it its me my of on or so that the their then there they this to was we were what when which with you your not no do does did can could should would will just about than too very also'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function stem(w) { return w.length > 5 && /ing$/.test(w) ? w.slice(0, -3) : w.length > 4 && /ed$/.test(w) ? w.slice(0, -2) : w.length > 4 && /es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; }
  function tokens(text) { return String(text || '').toLowerCase().replace(/[^a-z0-9#\s\-_]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !STOP[w]; }).map(stem); }
  function grams(ts) { var o = ts.slice(); for (var i = 0; i + 1 < ts.length; i++) o.push(ts[i] + '_' + ts[i + 1]); return o; }

  // the engine: docs in, scored hits out
  function Index() { this.docs = []; this.df = {}; this.avg = 1; }
  Index.prototype.build = function (docs) {
    var df = {}, tot = 0; this.docs = docs.map(function (d) {
      var ts = grams(tokens(d.title + ' ' + d.text)), tf = {}; ts.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; }); tot += ts.length; return Object.assign({}, d, { tf: tf, len: ts.length });
    }); this.df = df; this.avg = tot / Math.max(1, this.docs.length); return this;
  };
  Index.prototype.idf = function (t) { var n = this.docs.length, d = this.df[t] || 0; return Math.log(1 + (n - d + 0.5) / (d + 0.5)); };
  Index.prototype.search = function (q, n, kinds) {
    var qs = grams(tokens(q)), self = this, k1 = 1.2, b = 0.75, out = [];
    if (!qs.length) return out;
    this.docs.forEach(function (d) {
      if (kinds && kinds.indexOf(d.kind) < 0) return;
      var s = 0; qs.forEach(function (t) { var f = d.tf[t]; if (f) s += self.idf(t) * f * (k1 + 1) / (f + k1 * (1 - b + b * d.len / self.avg)); });
      if (s > 0) out.push({ doc: d, score: s });
    });
    out.sort(function (a, b2) { return b2.score - a.score; }); return out.slice(0, n || 8);
  };
  // closeness of two texts, 0..1: cosine over idf-weighted words and word pairs
  Index.prototype.similar = function (text, n, kinds, skip) {
    var qs = grams(tokens(text)), qtf = {}, self = this, out = []; qs.forEach(function (t) { qtf[t] = (qtf[t] || 0) + 1; });
    var qn = 0; Object.keys(qtf).forEach(function (t) { var w = qtf[t] * self.idf(t); qn += w * w; }); qn = Math.sqrt(qn); if (!qn) return out;
    this.docs.forEach(function (d) {
      if ((kinds && kinds.indexOf(d.kind) < 0) || d.id === skip) return;
      var dot = 0, dn = 0; Object.keys(d.tf).forEach(function (t) { var w = d.tf[t] * self.idf(t); dn += w * w; if (qtf[t]) dot += w * qtf[t] * self.idf(t); });
      dn = Math.sqrt(dn); var c = dn ? dot / (qn * dn) : 0; if (c > 0.12) out.push({ doc: d, score: c });
    });
    out.sort(function (a, b2) { return b2.score - a.score; }); return out.slice(0, n || 3);
  };
  var API = { Index: Index, tokens: tokens };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------------------------------------------------------------- the page
  var T = root.T, el = T.el, G = T.G, SEED = T.SEED, IX = new Index(), dirty = true;
  function docs() {
    var out = [], pn = function (id) { var e = T.E.get('p:' + id); return e ? e.name : id; };
    (T.notes || []).forEach(function (n) { out.push({ id: n.id, kind: 'Note', title: '', text: n.text + ' ' + (n.lines || []).map(function (l) { return l.text; }).join(' ') + ' ' + (n.tag || ''), at: n.at, p: T.P.has(n.tag) ? n.tag : (n.att || null), w: 1 + (n.links || []).length + (n.lines || []).length, src: 'own', mood: n.ctx && typeof n.ctx.dev === 'number' ? n.ctx.dev : (n.ctx && typeof n.ctx.energy === 'number' ? 1 - Math.min(1, n.ctx.energy / 5) : null) }); });
    (T.tasks || []).forEach(function (t) { out.push({ id: t.id, kind: 'Task', title: t.title, text: [t.note, t.why, pn(t.p), t.status].filter(Boolean).join(' '), at: t.added, p: t.p, w: 1, done: t.status === 'done', src: t.agent === 'you' ? 'own' : 'model' }); });
    G.projects.forEach(function (p) { out.push({ id: 'p:' + p.id, kind: 'Project', title: p.name, text: (SEED.ambitions || {})[p.id] || '', p: p.id, w: T.recentCommits ? T.recentCommits(p.id) : 1, src: 'own' }); });
    (SEED.schedule || []).forEach(function (s, i) { out.push({ id: 's' + i, kind: 'Date', title: s.title, text: (s.note || '') + ' ' + pn(s.p || ''), at: s.at, p: s.p }); });
    (G.recent || []).slice(0, 400).forEach(function (c, i) { out.push({ id: 'c' + i, kind: 'Commit', title: c.s || '', text: pn(c.p) + ' ' + (c.who || ''), at: String(c.t || '').slice(0, 10), p: c.p, w: 1, src: /claude|agent|bot/i.test(c.a || '') ? 'model' : 'own' }); });
    (G.shared || []).forEach(function (m) { out.push({ id: 'm:' + m.id, kind: 'Module', title: m.name, text: (m.users || []).map(pn).join(' '), p: m.home, w: (m.users || []).length + 1, src: 'borrowed' }); });
    (T.usageSessionList ? T.usageSessionList() : []).forEach(function (s) {
      out.push({ id: 'u:' + s.id, kind: 'Session', title: s.project + ' — ' + String(s.first || '').slice(0, 10), text: Object.keys(s.tools || {}).slice(0, 8).join(' ') + ' ' + s.entry, at: String(s.last || '').slice(0, 10), w: Math.round(s.units || 1), src: 'model' });
      (s.rereads || []).forEach(function (r) { out.push({ id: 'f:' + s.id + r[0], kind: 'File', title: r[0], text: s.project, at: String(s.last || '').slice(0, 10), w: r[1], src: 'model' }); });
    });
    (T.vaultNotes ? T.vaultNotes() : []).forEach(function (v) { out.push({ id: 'v:' + v.path, kind: 'Vault', title: v.title, text: v.body, at: v.at, w: 1, src: 'own' }); });
    return out;
  }
  T.indexDocs = function () { return docs(); };
  function ix() { if (dirty) { IX.build(docs()); dirty = false; } return IX; }
  T.reindex = function () { dirty = true; };
  T.search = function (q, n, kinds) { return ix().search(q, n, kinds).map(function (h) { return { id: h.doc.id, kind: h.doc.kind, title: h.doc.title, text: (h.doc.title ? h.doc.title + ' — ' : '') + h.doc.text, at: h.doc.at, score: h.score }; }); };
  T.indexSize = function () { return ix().docs.length; };
  T.indexKinds = function () { var o = {}; ix().docs.forEach(function (d) { o[d.kind] = (o[d.kind] || 0) + 1; }); return o; };
  // earlier notes close to these words; the new text is never in the index yet
  T.similarNotes = function (text, n, skip) {
    if (tokens(text).length < 3) return [];
    return ix().similar(text, n || 2, ['Note', 'Vault'], skip).filter(function (h) { return h.score >= 0.34; }).map(function (h) { var note = (T.notes || []).filter(function (x) { return x.id === h.doc.id; })[0]; return { id: h.doc.id, kind: h.doc.kind, note: note, text: note ? note.text : h.doc.title, at: h.doc.at, score: h.score, same: h.score >= 0.55 }; });
  };
  // fold new words into an earlier note as another line: appended, dated, never replacing
  T.foldNote = function (id, text) {
    var n = (T.notes || []).filter(function (x) { return x.id === id; })[0]; if (!n) return false;
    var d = new Date(); n.lines = (n.lines || []).concat([{ at: d.getFullYear() + '-' + T.pad(d.getMonth() + 1) + '-' + T.pad(d.getDate()), text: String(text).trim() }]);
    if (T.compileNote) T.compileNote(n, false); T.saveNotes(); dirty = true; T.toast('Added to the note you wrote on ' + n.at + ', not kept twice.'); return true;
  };
  // [[Title]] → the note, task, or thing of that name
  function refs(n) {
    var out = [], re = /\[\[([^\]]+)\]\]/g, m; n.refs = [];
    while ((m = re.exec(n.text))) {
      var t = m[1].trim(), hit = ix().search(t, 1, ['Note', 'Task', 'Project', 'Module', 'Vault'])[0];
      if (hit && hit.doc.id !== n.id) { n.refs.push(hit.doc.id); if (/^(p:|m:)/.test(hit.doc.id) || hit.doc.kind === 'Task') { n.links = n.links || []; if (n.links.indexOf(hit.doc.id) < 0) n.links.push(hit.doc.id); } }
    }
    return n.refs;
  }
  T.noteRefs = function (n) { return (n.refs || []).map(function (id) { return ix().docs.filter(function (d) { return d.id === id; })[0]; }).filter(Boolean); };
  T.backlinks = function (id) { return (T.notes || []).filter(function (n) { return (n.refs || []).indexOf(id) >= 0; }); };

  T.initRecall = function () {
    var cn = T.compileNote; T.compileNote = function (n, fresh) { var r = cn.call(T, n, fresh); dirty = true; refs(n); return r; };
    ['notes', 'tasks', 'usage', 'vault'].forEach(function (ev) { T.on(ev, T.reindex); });
    var sv = T.saveNotes; T.saveNotes = function () { dirty = true; return sv.apply(T, arguments); };
    var at = T.addTask; T.addTask = function () { var r2 = at.apply(T, arguments); dirty = true; return r2; };
    // as you type a note: have you had this before
    var inp = T.$('#noteIn'), box = T.$('#noteSim'); if (!inp || !box) return;
    function show() {
      T.clear(box); var hits = T.similarNotes(inp.value, 1); box.hidden = !hits.length; if (!hits.length) return;
      var h = hits[0]; box.appendChild(el('span', { class: 'ns-k' }, h.same ? 'You wrote this' : 'Close to'));
      box.appendChild(el('span', { class: 'ns-t' }, (h.note ? h.note.text : h.text).slice(0, 140) + (h.at ? ' · ' + h.at : '')));
      if (h.note) box.appendChild(el('button', { type: 'button', class: 'chip', on: { pointerdown: function (ev) { ev.preventDefault(); T.foldNote(h.id, inp.value); inp.value = ''; box.hidden = true; inp.blur(); } } }, 'Add as a line'));
    }
    inp.addEventListener('input', show); inp.addEventListener('blur', function () { setTimeout(function () { box.hidden = true; }, 200); });
  };
})(typeof window !== 'undefined' ? window : this);

/* desk: notes with a place, and a key that clears the windows away.
   A desk is a flat board behind everything: a note pinned to it keeps its place — as a fraction of the window, so it
   is in the same place on the G9, the iPad and the phone — whatever else is on screen. `H` (or the Desk button, or
   "hide windows" in Ask) fades the modules, the wings and the docks away and brings the desk forward; press again,
   or Escape, and they return. There is one desk for each project (the lens decides which) and one for everything.
   On the desk: drag a note to move it; double-click empty space for a new one; double-click a note to rewrite it;
   Shift-drag from one note to another to tie them with a line (again to untie); the dot cycles its colour, always
   with the tag written beside it so no state is colour alone; × lets it off the desk (the note stays a note).
   Drop a note on another to stack it; the + on the top one fans the stack out, and dragging one out unstacks it.
   The desk is an arrangement of the same notes, so they are indexed, linked and exported as before. */
(function () {
  'use strict';
  var T = window.T, S = T.S, el = T.el, host, svg, on = false, drag = null, tieFrom = null;
  var COL = [['142,123,255', 'violet'], ['120,214,236', 'cyan'], ['199,239,158', 'green'], ['255,196,120', 'amber'], ['236,232,228', 'plain']];
  function board() { var e = S.lens && T.E.get(S.lens); return e && e.band === 'p' ? e.p.id : 'all'; }
  function pinned() { var b = board(); return (T.notes || []).filter(function (n) { return n.bd && n.bd.b === b; }); }
  function slot(b) { var i = (T.notes || []).filter(function (n) { return n.bd && n.bd.b === b; }).length; return { x: 8 + (i % 5) * 17 + (Math.floor(i / 20) * 3), y: 12 + (Math.floor(i / 5) % 4) * 20 }; }
  T.pinToDesk = function (n, x, y) {
    var b = board(), s = slot(b); n.bd = { b: b, x: x != null ? x : s.x, y: y != null ? y : s.y, c: (n.bd && n.bd.c) || 4, tie: (n.bd && n.bd.tie) || [] };
    T.saveNotes(); return n;
  };
  T.deskOpen = function () { return on; };
  T.desk = function (v) {
    on = v == null ? !on : !!v; var app = T.$('#app'); app.classList.toggle('clear', on);
    var b = T.$('#deskBtn'); if (b) b.setAttribute('aria-pressed', String(on));
    if (on) paint(); else if (document.activeElement && host.contains(document.activeElement)) document.activeElement.blur();
    if (T.sfx) T.sfx(on ? 'open' : 'close'); T.emit('desk', on);
  };
  function save() { T.saveNotes(); }
  function mk(n) {
    var c = COL[n.bd.c || 0] || COL[4], d = el('div', { class: 'bn', tabindex: '0', 'data-id': n.id, style: { left: n.bd.x + '%', top: n.bd.y + '%', '--bnc': c[0] }, role: 'group', 'aria-label': 'Pinned note: ' + n.text });
    var txt = el('div', { class: 'bn-t' }, n.text);
    var tag = el('span', { class: 'bn-g' }, (n.tag || 'idea') + ' · ' + c[1]);
    var dot = el('button', { class: 'bn-d', type: 'button', 'aria-label': 'Change colour', title: 'Colour: ' + c[1], on: { pointerdown: function (e) { e.stopPropagation(); }, click: function (e) { e.stopPropagation(); n.bd.c = ((n.bd.c || 0) + 1) % COL.length; save(); paint(); } } });
    var x = el('button', { class: 'bn-x', type: 'button', 'aria-label': 'Take off the desk', title: 'Take off the desk', on: { pointerdown: function (e) { e.stopPropagation(); }, click: function (e) { e.stopPropagation(); delete n.bd; T.notes.forEach(function (m) { if (m.bd && m.bd.tie) m.bd.tie = m.bd.tie.filter(function (id) { return id !== n.id; }); }); save(); paint(); } } }, '×');
    var lines = (n.lines || []).map(function (l) { return el('div', { class: 'bn-l' }, '+ ' + l.text); });
    d.appendChild(el('div', { class: 'bn-h' }, tag, dot, x)); d.appendChild(txt); lines.forEach(function (l) { d.appendChild(l); });
    d.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.isContentEditable) return;
      var r = host.getBoundingClientRect(); d.setPointerCapture(e.pointerId);
      drag = { n: n, el: d, sx: e.clientX, sy: e.clientY, ox: n.bd.x, oy: n.bd.y, r: r, tie: e.shiftKey, moved: false };
      if (e.shiftKey) { tieFrom = n; }
    });
    d.addEventListener('pointermove', function (e) {
      if (!drag || drag.n !== n) return; var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true; if (!drag.moved) return;
      if (drag.tie) { ties(e.clientX - drag.r.left, e.clientY - drag.r.top); return; }
      n.bd.x = Math.max(0, Math.min(92, drag.ox + dx / drag.r.width * 100)); n.bd.y = Math.max(0, Math.min(90, drag.oy + dy / drag.r.height * 100));
      d.style.left = n.bd.x + '%'; d.style.top = n.bd.y + '%'; ties();
    });
    d.addEventListener('pointerup', function (e) {
      if (!drag || drag.n !== n) return; var was = drag; drag = null; tieFrom = null;
      if (was.tie && was.moved) { var t = document.elementFromPoint(e.clientX, e.clientY), tn = t && t.closest && t.closest('.bn'); if (tn && tn.dataset.id !== n.id) { var other = tn.dataset.id; n.bd.tie = n.bd.tie || []; var i = n.bd.tie.indexOf(other); if (i >= 0) n.bd.tie.splice(i, 1); else n.bd.tie.push(other); save(); } ties(); return; }
      if (was.moved) {
        d.style.pointerEvents = 'none'; var under = document.elementFromPoint(e.clientX, e.clientY); d.style.pointerEvents = ''; var tb = under && under.closest && under.closest('.bn');
        if (tb && tb.dataset.id !== n.id && !tb.classList.contains('fanned')) { var base = pinned().filter(function (m) { return m.id === tb.dataset.id; })[0]; if (base && base.bd.on !== n.id) { var mine = pinned().filter(function (m) { return m.bd.on === n.id; }); n.bd.on = base.id; mine.forEach(function (m) { m.bd.on = base.id; }); n.bd.x = base.bd.x; n.bd.y = base.bd.y; save(); paint(); T.toast('Stacked under that note. The + shows how many; it fans them out.'); return; } }
        else if (n.bd.on) { delete n.bd.on; }
        save(); paint();
      }
    });
    d.addEventListener('dblclick', function (e) { e.stopPropagation(); edit(n, txt); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target === d) { e.preventDefault(); edit(n, txt); } else if ((e.key === 'Delete' || e.key === 'Backspace') && e.target === d) { delete n.bd; save(); paint(); } });
    return d;
  }
  function edit(n, txt) {
    txt.contentEditable = 'true'; txt.focus(); var r = document.createRange(); r.selectNodeContents(txt); var s = getSelection(); s.removeAllRanges(); s.addRange(r);
    txt.onblur = function () { txt.contentEditable = 'false'; var v = txt.textContent.trim(); if (!v) { delete n.bd; var i = T.notes.indexOf(n); if (i >= 0 && n.fresh && Date.now() - n.fresh < 60000 && n.text === '…') T.notes.splice(i, 1); } else if (v !== n.text) { n.text = v; if (T.compileNote) T.compileNote(n, false); } save(); paint(); };
    txt.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); txt.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); txt.textContent = n.text; txt.blur(); } };
  }
  function ties(px, py) {
    if (!svg) return; var r = host.getBoundingClientRect(); svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height); T.clear(svg);
    function ctr(id) { var e = host.querySelector('.bn[data-id="' + id + '"]'); if (!e) return null; var b = e.getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 }; }
    pinned().forEach(function (n) { (n.bd.tie || []).forEach(function (id) { var a = ctr(n.id), b = ctr(id); if (a && b) svg.appendChild(T.sv('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'bd-tie' })); }); });
    if (tieFrom && px != null) { var a2 = ctr(tieFrom.id); if (a2) svg.appendChild(T.sv('line', { x1: a2.x, y1: a2.y, x2: px, y2: py, class: 'bd-tie live' })); }
  }
  function paint() {
    if (!host) return; Array.prototype.slice.call(host.querySelectorAll('.bn')).forEach(function (n) { n.remove(); });
    var ns = pinned(), ids = {}; ns.forEach(function (n) { ids[n.id] = n; });
    var kids = {}; ns.forEach(function (n) { if (n.bd.on && ids[n.bd.on] && n.bd.on !== n.id) (kids[n.bd.on] = kids[n.bd.on] || []).push(n); else if (n.bd.on) delete n.bd.on; });
    ns.forEach(function (n) {
      if (n.bd.on && ids[n.bd.on]) return;
      var d0 = mk(n), ks = kids[n.id] || [];
      if (ks.length) { d0.classList.add('stacked'); d0.appendChild(el('button', { type: 'button', class: 'bn-s', 'aria-label': (n.bd.fan ? 'Fold' : 'Fan out') + ' the ' + ks.length + ' notes under this one', title: n.bd.fan ? 'Fold the stack' : 'Fan out the stack', on: { pointerdown: function (e) { e.stopPropagation(); }, click: function (e) { e.stopPropagation(); n.bd.fan = !n.bd.fan; save(); paint(); } } }, (n.bd.fan ? '− ' : '+ ') + ks.length)); }
      host.appendChild(d0);
      if (ks.length && n.bd.fan) ks.forEach(function (k, i) { var dk = mk(k); dk.style.left = n.bd.x + '%'; dk.style.top = n.bd.y + '%'; dk.style.marginTop = ((i + 1) * 3.9) + 'rem'; dk.classList.add('fanned'); host.appendChild(dk); });
    });
    var hint = host.querySelector('.bd-hint'); hint.hidden = ns.length > 0; hint.textContent = ns.length ? '' : (board() === 'all' ? 'Nothing pinned here yet. Double-click for a note; any note can be sent here from its tools.' : 'Nothing pinned to this project yet. Double-click for a note.');
    var lab = host.querySelector('.bd-lab'); lab.textContent = board() === 'all' ? 'Desk' : 'Desk · ' + T.projectName(board());
    ties();
  }
  T.initDesk = function () {
    host = T.$('#board'); svg = host.querySelector('svg');
    host.addEventListener('dblclick', function (e) {
      if (e.target !== host && !e.target.classList.contains('bd-hint') && e.target !== svg) return;
      var r = host.getBoundingClientRect(), tt = T.toast; T.toast = function () {};
      var n = T.addNote('…', { shelf: 0, x: 0, y: 0.4, z: 8 }, true); T.toast = tt;
      T.pinToDesk(n, Math.max(0, Math.min(86, (e.clientX - r.left) / r.width * 100 - 3)), Math.max(0, Math.min(84, (e.clientY - r.top) / r.height * 100 - 3)));
      paint(); var d = host.querySelector('.bn[data-id="' + n.id + '"]'); if (d) edit(n, d.querySelector('.bn-t'));
    });
    var btn = T.$('#deskBtn'); if (btn) btn.addEventListener('click', function () { T.desk(); });
    ['#deskFab', '#deskBack'].forEach(function (id) { var b2 = T.$(id); if (b2) b2.addEventListener('click', function () { T.desk(); }); });
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target, tag = (t.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
      if (T.askOpen && T.askOpen()) return; if (T.settingsOpen && T.settingsOpen()) return;
      if ((e.key === 'h' || e.key === 'H')) { e.preventDefault(); T.desk(); } else if (e.key === 'Escape' && on) { e.preventDefault(); T.desk(false); }
    });
    ['lens', 'notes'].forEach(function (ev) { T.on(ev, function () { if (on) paint(); }); });
    window.addEventListener('resize', function () { if (on) ties(); });
  };
})();

/* map: everything you have, in one graph, read by its marks.
   Notes, tasks, projects, dates, commits, shared modules, Claude Code sessions, the files they kept returning to, and
   an Obsidian vault if one is open — one graph, laid out by what is tied to what (a wikilink, the compiler's link, a
   tie on the desk, a task's project, a session's project). The point of it is the marks. Each facet of the data is
   given one property of the mark, and you can change which: kind → shape, project → hue, age → brightness, weight →
   size, source → edge, status → fill, how connected → rings, mood when written → how it breathes. Hue is never alone:
   a project is also its name in the legend and on hover. Lenses are saved mappings ("by project", "by age", "by
   source"). Type in the search field and the graph lights what the index finds and what is tied to it. */
(function () {
  'use strict';
  var T = window.T, el = T.el, host, cv, g, GE = null, M = { open: false, raf: 0, nodes: [], W: 0, H: 0, dpr: 1, hover: null, sel: null, lit: null, q: '' };
  var TAU = Math.PI * 2, PAL = ['142,123,255', '53,224,255', '199,239,158', '255,196,120', '255,140,170', '170,190,255', '120,230,190', '230,170,255', '255,230,140'], INK = '236,232,228';
  var FACETS = [['kind', 'Kind'], ['project', 'Project'], ['age', 'Age'], ['weight', 'Weight'], ['source', 'Source'], ['status', 'Status'], ['links', 'How tied'], ['mood', 'Mood when written']];
  var CHANNELS = [['shape', 'shape'], ['hue', 'hue'], ['brightness', 'brightness'], ['size', 'size'], ['edge', 'edge'], ['fill', 'fill'], ['rings', 'rings'], ['motion', 'breath'], ['none', 'nothing']];
  var DEF = { kind: 'shape', project: 'hue', age: 'brightness', weight: 'size', source: 'edge', status: 'fill', links: 'rings', mood: 'motion' };
  var PRESETS = [['Default', DEF], ['By project', { kind: 'shape', project: 'hue', age: 'none', weight: 'size', source: 'none', status: 'none', links: 'none', mood: 'none' }], ['By kind', { kind: 'hue', project: 'none', age: 'brightness', weight: 'size', source: 'edge', status: 'none', links: 'none', mood: 'none' }],
    ['By age', { kind: 'shape', project: 'none', age: 'hue', weight: 'size', source: 'none', status: 'fill', links: 'none', mood: 'none' }], ['By source', { kind: 'shape', project: 'none', age: 'brightness', weight: 'size', source: 'hue', status: 'none', links: 'rings', mood: 'none' }]];
  var CFG = T.store.get('mapcfg', { map: Object.assign({}, DEF), lenses: [] });
  var SHAPE = { Note: 'circle', Vault: 'circle', Task: 'square', Project: 'star', Session: 'diamond', File: 'tri', Module: 'hex', Commit: 'dot', Date: 'bar' };
  function rgba(c, a) { return 'rgba(' + c + ',' + a.toFixed(3) + ')'; }
  function hash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function chan(f) { return CFG.map[f] || 'none'; }
  function daysAgo(at) { if (!at) return 90; var d = (Date.now() - new Date(at).getTime()) / 864e5; return isFinite(d) ? Math.max(0, d) : 90; }

  // ---------------------------------------------------------------- the data
  function build() {
    var docs = T.indexDocs ? T.indexDocs() : [], nodes = [], byId = {}, links = [], pid = {};
    (T.G.projects || []).forEach(function (p) { pid[p.name.toLowerCase()] = p.id; });
    var caps = { Task: 120, Commit: 80, Date: 24, Module: 40, Project: 80 }, seen = {};
    docs.forEach(function (d) {
      if (caps[d.kind] != null) { seen[d.kind] = (seen[d.kind] || 0) + 1; if (seen[d.kind] > caps[d.kind]) return; }
      if (d.kind === 'Task' && d.done) return;
      var n = { id: d.id, kind: d.kind, name: (d.title || d.text || '').slice(0, 70), text: d.text, at: d.at, p: d.p || null, w: d.w || 1, src: d.src || 'own', done: !!d.done, mood: d.mood || null, group: d.p && T.P.has(d.p) ? T.E.has('p:' + d.p) && T.E.get('p:' + d.p).p.cluster : null, size: 1 };
      nodes.push(n); byId[n.id] = n;
    });
    function ln(a, b, band) { if (byId[a] && byId[b] && a !== b) links.push({ a: a, b: b, band: band || '', hub: 1 }); }
    nodes.forEach(function (n) {
      if (n.kind === 'Task' || n.kind === 'Commit' || n.kind === 'Date' || n.kind === 'Module') if (n.p) ln(n.id, 'p:' + n.p);
      if (n.kind === 'Session') { var q = pid[String(n.name.split(' — ')[0]).toLowerCase()]; if (q) { n.p = q; ln(n.id, 'p:' + q); } }
      if (n.kind === 'File') { var sid = n.id.replace(/^f:/, ''); Object.keys(byId).forEach(function (k) { if (k.indexOf('u:') === 0 && sid.indexOf(k.slice(2)) === 0) ln(n.id, k); }); }
    });
    (T.notes || []).forEach(function (q) {
      (q.links || []).forEach(function (id) { if (!/^h:|^seg:/.test(id)) ln(q.id, id, 'l'); });
      (q.refs || []).forEach(function (id) { ln(q.id, id, 'r'); });
      if (q.bd) (q.bd.tie || []).forEach(function (id) { ln(q.id, id, 't'); });
    });
    nodes.forEach(function (n) { n.deg = 0; });
    links.forEach(function (l) { byId[l.a].deg++; byId[l.b].deg++; });
    M.nodes = nodes; M.links = links; M.by = byId;
    nodes.forEach(function (n) { n.size = n.kind === 'Project' ? 1.6 : 1; });
    return { nodes: nodes.map(function (n) { return { id: n.id, group: n.group, size: n.size }; }), links: links };
  }
  function mount() {
    var data = build(); if (GE) GE.destroy();
    GE = ASOC.Graph.create({ nodes: data.nodes, links: data.links, mode: '2d',
      options: { hull: false, snap: true, history: true, forceDrag: true, fixSize: true, minZoom: 0.4, maxZoom: 4, keep: 0.35 },
      on: { hover: function (id) { M.hover = id; tip(id); kick(); }, select: function (ids) { M.sel = ids.length === 1 ? ids[0] : null; lit(); card(); kick(); }, change: function () { kick(); }, context: function () {} },
      onFrame: kick });
    GE.layout(360); GE.attach(cv); sizeUp();
    M.eng = GE.state.byId;
  }
  // ---------------------------------------------------------------- reading a node by its marks
  function marks(n) {
    var m = { shape: SHAPE[n.kind] || 'circle', hue: INK, br: 0.85, size: 1, edge: 'solid', fill: 1, rings: 0, motion: 0, hueDone: false }, cfg = CFG.map;
    function val(f) {
      switch (f) {
        case 'kind': return KIND_IDX[n.kind] != null ? KIND_IDX[n.kind] : 0;
        case 'project': return n.p ? hash(n.p) : -1;
        case 'age': return Math.min(1, daysAgo(n.at) / 90);
        case 'weight': return Math.min(1, Math.log(1 + n.w) / Math.log(40));
        case 'source': return n.src === 'own' ? 0 : n.src === 'model' ? 1 : 2;
        case 'status': return n.done ? 1 : 0;
        case 'links': return Math.min(3, n.deg);
        case 'mood': return n.mood == null ? -1 : n.mood;
      } return 0;
    }
    FACETS.forEach(function (f) {
      var c = cfg[f[0]], v = val(f[0]); if (!c || c === 'none') return;
      if (c === 'shape') m.shape = ['circle', 'square', 'tri', 'diamond', 'hex', 'star', 'dot'][Math.abs(f[0] === 'kind' ? v : Math.round(v * 6)) % 7];
      else if (c === 'hue') { m.hue = v < 0 ? INK : f[0] === 'age' ? PAL[Math.min(PAL.length - 1, Math.floor(v * PAL.length))] : f[0] === 'source' ? PAL[[2, 0, 3][v]] : PAL[Math.abs(v) % PAL.length]; }
      else if (c === 'brightness') m.br = f[0] === 'age' ? 0.95 - 0.7 * v : 0.35 + 0.6 * v;
      else if (c === 'size') m.size = 0.7 + 1.5 * v;
      else if (c === 'edge') m.edge = ['solid', 'dashed', 'double'][Math.round(v)] || 'solid';
      else if (c === 'fill') m.fill = f[0] === 'status' ? (v ? 1 : 0) : v;
      else if (c === 'rings') m.rings = Math.round(v);
      else if (c === 'motion') m.motion = v < 0 ? 0 : 0.5 + v;
    });
    return m;
  }
  var KIND_IDX = { Note: 0, Vault: 0, Task: 1, Project: 2, Session: 3, File: 4, Module: 5, Commit: 6, Date: 6 };
  function shapePath(c, s, x, y, r) {
    c.beginPath();
    if (s === 'circle') c.arc(x, y, r, 0, TAU);
    else if (s === 'square') c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else if (s === 'tri') { c.moveTo(x, y - r * 1.1); c.lineTo(x + r, y + r * 0.8); c.lineTo(x - r, y + r * 0.8); c.closePath(); }
    else if (s === 'diamond') { c.moveTo(x, y - r * 1.15); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r, y); c.closePath(); }
    else if (s === 'hex') { for (var i = 0; i < 6; i++) { var a = i * TAU / 6; c.lineTo(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05); } c.closePath(); }
    else if (s === 'star') { for (var j = 0; j < 8; j++) { var b = j * Math.PI / 4 - Math.PI / 2, rr = j % 2 ? r * 0.38 : r * 1.25; c.lineTo(x + Math.cos(b) * rr, y + Math.sin(b) * rr); } c.closePath(); }
    else c.arc(x, y, r * 0.55, 0, TAU);
  }
  function draw(t) {
    if (!GE) return; g.setTransform(M.dpr, 0, 0, M.dpr, 0, 0); g.clearRect(0, 0, M.W, M.H);
    GE.size(M.W, M.H, M.cx, M.cy, M.R); GE.project();
    var breath = 0.5 + 0.5 * Math.sin(t / 1600), unit = Math.max(3.2, M.R * 0.012), ln = M.lit, sel = M.sel;
    g.lineWidth = 1;
    GE.visibleLinks().forEach(function (l) {
      var on = ln && ln.has(l.a.id) && ln.has(l.b.id), a = ln ? (on ? 0.5 : 0.03) : 0.1;
      g.strokeStyle = l.band === 't' ? rgba('255,196,120', a * 1.8) : l.band === 'r' ? rgba('142,123,255', a * 1.8) : rgba(INK, a);
      g.setLineDash(l.band === 't' ? [2, 4] : []); g.beginPath(); g.moveTo(l.a.sx, l.a.sy); g.lineTo(l.b.sx, l.b.sy); g.stroke();
    }); g.setLineDash([]);
    var order = GE.state.nodes.slice().sort(function (a, b) { return b.sz - a.sz; });
    order.forEach(function (e) {
      var n = M.by[e.id]; if (!n || e.hidden) return; var m = marks(n), dim = ln && !ln.has(n.id), a = (dim ? 0.12 : 1) * m.br, r = unit * m.size * (e.sk || 1) / Math.pow(GE.state.zoom, 0.6), x = e.sx, y = e.sy;
      if (m.motion) r *= 1 + 0.12 * m.motion * Math.sin(t / (900 / m.motion));
      e.hitR = Math.max(7, r * 1.6);
      if (sel === n.id || M.hover === n.id) { g.strokeStyle = rgba('142,123,255', 0.5 + 0.5 * breath); shapePath(g, 'circle', x, y, r * 1.9 + 2); g.stroke(); }
      for (var k = 1; k <= m.rings; k++) { g.strokeStyle = rgba(m.hue, a * 0.35); shapePath(g, 'circle', x, y, r * (1.5 + k * 0.55)); g.stroke(); }
      var grd = g.createRadialGradient(x, y, 0, x, y, r * 2.6); grd.addColorStop(0, rgba(m.hue, a * 0.28)); grd.addColorStop(1, rgba(m.hue, 0)); g.fillStyle = grd; g.beginPath(); g.arc(x, y, r * 2.6, 0, TAU); g.fill();
      shapePath(g, m.shape, x, y, r);
      if (m.fill > 0.02) { g.fillStyle = rgba(m.hue, a * (0.25 + 0.7 * m.fill)); g.fill(); }
      g.strokeStyle = rgba(m.hue, a); g.lineWidth = m.edge === 'double' ? 1.6 : 1.1; g.setLineDash(m.edge === 'dashed' ? [3, 2.5] : []); g.stroke();
      if (m.edge === 'double') { shapePath(g, m.shape, x, y, r * 1.28); g.lineWidth = 0.8; g.stroke(); } g.setLineDash([]); g.lineWidth = 1;
    });
    // names: what you point at, what is selected, the projects, and whatever is lit
    g.font = '400 ' + Math.round(Math.max(10, M.R * 0.016)) + 'px ' + T.SANS; g.textBaseline = 'middle'; var placed = [];
    order.slice().reverse().forEach(function (e) {
      var n = M.by[e.id]; if (!n) return; var hot = M.hover === n.id || sel === n.id, want = hot || (n.kind === 'Project' && !ln && n.w > 1) || (ln && ln.has(n.id) && (n.kind === 'Note' || n.kind === 'Project' || n.kind === 'Session') );
      if (!want) return; var txt = n.name, w = g.measureText(txt).width, x = e.sx + 10, yy = e.sy, box = [x - 2, yy - 8, x + w + 2, yy + 8];
      if (!hot && placed.some(function (q) { return box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]; })) return; placed.push(box);
      g.fillStyle = rgba(INK, hot ? 1 : 0.7); g.textAlign = 'left'; g.fillText(txt, x, yy);
    });
    GE.drawOverlays(g, INK);
    if (GE.viewInfo().inside < 0.9 || GE.state.zoom >= 1.6) GE.drawMinimap(g, M.W - 190, M.H - 130, 170, 110, { ink: INK });
    if (GE.state.moving || M.hover) M.raf = requestAnimationFrame(draw); else M.raf = 0;
  }
  function kick() { if (!M.raf && M.open) M.raf = requestAnimationFrame(draw); }
  function sizeUp() {
    var W = window.innerWidth, H = window.innerHeight, dpr = T.pxr(), side = W > 900 ? 330 : 0;
    M.dpr = dpr; M.W = W; M.H = H; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    M.cx = (W - side) / 2; M.cy = H / 2 + 20; M.R = Math.min(W - side, H) * 0.46; if (GE) { GE.options.bounds = function () { return { x: 0, y: 40, w: W - side, h: H - 40 }; }; GE.size(W, H, M.cx, M.cy, M.R); }
    kick();
  }
  // ---------------------------------------------------------------- lit set from the search field and the selection
  function lit() {
    var set = new Set();
    if (M.q.length > 1) { T.search(M.q, 25).forEach(function (h) { set.add(h.id); }); }
    else if (M.sel) set.add(M.sel);
    if (set.size) { var seed = Array.from(set); GE.state.links.forEach(function (l) { if (seed.indexOf(l.a.id) >= 0) set.add(l.b.id); if (seed.indexOf(l.b.id) >= 0) set.add(l.a.id); }); }
    M.lit = set.size ? set : null; kick();
  }
  function tip(id) { var n = id && M.by[id]; if (!n) { T.tip.hide(); return; } var e = GE.state.byId[id]; T.tip.show(n.kind + ' · ' + n.name + (n.at ? ' · ' + n.at : ''), e.sx, e.sy); }
  // ---------------------------------------------------------------- the panel
  function card() {
    var c = T.$('#mapCard'); T.clear(c); var n = M.sel && M.by[M.sel]; if (!n) { c.appendChild(el('p', { class: 'cap' }, 'Point at a mark for its name. Click one to see what it is tied to; type above to light everything the index finds.')); return; }
    c.appendChild(el('b', { class: 'mp-h' }, n.kind + (n.at ? ' · ' + n.at : ''))); c.appendChild(el('p', { class: 'mp-t' }, n.text || n.name));
    var tied = GE.state.links.filter(function (l) { return l.a.id === n.id || l.b.id === n.id; }).map(function (l) { var o = M.by[l.a.id === n.id ? l.b.id : l.a.id]; return o && (o.kind + ': ' + o.name.slice(0, 40)); }).filter(Boolean).slice(0, 8);
    if (tied.length) c.appendChild(el('p', { class: 'cap' }, 'Tied to ' + tied.join(' · ')));
  }
  function panel() {
    var p = T.$('#mapPanel'); T.clear(p);
    p.appendChild(el('b', { class: 'mp-h' }, 'Reading the marks'));
    FACETS.forEach(function (f) {
      var sel = el('select', { 'aria-label': f[1] + ' is shown by', on: { change: function (ev) { var v = ev.target.value; Object.keys(CFG.map).forEach(function (k) { if (k !== f[0] && v !== 'none' && CFG.map[k] === v) CFG.map[k] = CFG.map[f[0]]; }); CFG.map[f[0]] = v; save(); panel(); kick(); } } });
      CHANNELS.forEach(function (c) { var o = el('option', { value: c[0] }, c[1]); if (CFG.map[f[0]] === c[0]) o.selected = true; sel.appendChild(o); });
      p.appendChild(el('label', { class: 'mp-r' }, el('span', null, f[1]), sel));
    });
    var pr = el('div', { class: 'mp-ch' });
    PRESETS.concat(CFG.lenses.map(function (l) { return [l.name, l.map]; })).forEach(function (l) { pr.appendChild(el('button', { class: 'chip', type: 'button', on: { click: function () { CFG.map = Object.assign({}, l[1]); save(); panel(); kick(); } } }, l[0])); });
    p.appendChild(el('b', { class: 'mp-h' }, 'Lenses')); p.appendChild(pr);
    var nm = el('input', { type: 'text', class: 'mp-in', placeholder: 'name this arrangement', maxlength: 24, 'aria-label': 'Lens name' });
    p.appendChild(el('div', { class: 'mp-ch' }, nm, el('button', { class: 'chip', type: 'button', on: { click: function () { var v = nm.value.trim(); if (!v) return; CFG.lenses = CFG.lenses.filter(function (l) { return l.name !== v; }).concat([{ name: v, map: Object.assign({}, CFG.map) }]); save(); panel(); } } }, 'Save lens')));
    // legend: kinds as shapes, projects as names
    var kinds = {}; M.nodes.forEach(function (n) { kinds[n.kind] = (kinds[n.kind] || 0) + 1; });
    var GL = { circle: '●', square: '■', tri: '▲', diamond: '◆', hex: '⬢', star: '✦', dot: '•', bar: '▬' };
    p.appendChild(el('b', { class: 'mp-h' }, 'In this map')); p.appendChild(el('p', { class: 'cap' }, Object.keys(kinds).map(function (k) { return (chan('kind') === 'shape' ? GL[marks({ kind: k, deg: 0, w: 1 }).shape] + ' ' : '') + k + ' ' + kinds[k]; }).join(' · ')));
    if (chan('project') === 'hue') { var ps = {}; M.nodes.forEach(function (n) { if (n.p) ps[n.p] = (ps[n.p] || 0) + 1; }); var top = Object.keys(ps).sort(function (a, b) { return ps[b] - ps[a]; }).slice(0, 9);
      p.appendChild(el('div', { class: 'mp-lg' }, top.map(function (id) { return el('span', null, el('i', { style: { background: 'rgb(' + PAL[hash(id) % PAL.length] + ')' } }), T.projectName(id)); }))); }
  }
  function save() { T.store.set('mapcfg', CFG); }
  T.mapOpen = function () { return M.open; };
  T.openMap = function () {
    if (M.open) return; if (T.isLeanBack && T.isLeanBack()) T.leanIn(); if (T.closeAsk) T.closeAsk();
    M.open = true; host.hidden = false; document.documentElement.classList.add('yearing'); if (T.reindex) T.reindex();
    mount(); panel(); card(); requestAnimationFrame(function () { host.classList.add('on'); }); T.$('#mapBtn').setAttribute('aria-pressed', 'true'); kick();
  };
  T.closeMap = function () { if (!M.open) return; M.open = false; host.classList.remove('on'); document.documentElement.classList.remove('yearing'); T.$('#mapBtn').setAttribute('aria-pressed', 'false'); T.tip.hide(); setTimeout(function () { if (!M.open) host.hidden = true; }, 420); };
  T.mapProbe = function () { return { M: M, GE: GE, marks: marks, nodes: M.nodes, cfg: CFG }; };
  T.initMap = function () {
    host = T.$('#map'); cv = T.$('#cvMap'); g = cv.getContext('2d');
    T.$('#mapBtn').addEventListener('click', function () { M.open ? T.closeMap() : T.openMap(); }); T.$('#mapX').addEventListener('click', T.closeMap);
    T.$('#mapQ').addEventListener('input', function (ev) { M.q = ev.target.value.trim(); lit(); });
    window.addEventListener('resize', function () { if (M.open) sizeUp(); });
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return; var t = e.target, tag = (t.tagName || '').toLowerCase();
      if (M.open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (tag === 'input') t.blur(); else T.closeMap(); return; }
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return; if (T.askOpen && T.askOpen()) return; if (T.settingsOpen && T.settingsOpen()) return;
      if (e.key === 'm' || e.key === 'M') { e.preventDefault(); M.open ? T.closeMap() : T.openMap(); }
    }, true);
  };
})();

/* bridge: the doors in and out.
   Obsidian — a vault is a folder of Markdown with front matter, [[wikilinks]], #tags and checkboxes, and that is the
   whole interface: open one and its notes join the index and the map as `Vault` nodes; send a note out and it is a
   plain .md file with front matter a vault understands. Orrery does not run Obsidian's plugins (they need Obsidian's
   own API); it speaks the files, which are open.
   Baseline — a check-in file (`checkin/1`: at, deviation 0..1) is drawn, never computed here: how far a phrase's
   delivery sat from your own baseline, kept beside the note written nearest in time.
   Fonebrew — a task leaves as `handoff/1`: the task, its project and repo, the notes and files the graph says are tied
   to it, as a file Fonebrew's Agent (or any model) can be given. The other direction, Fonebrew's own usage ledger, is
   `usage/1`, the same shape the Usage module reads and writes.
   Voice — answers can be read aloud with the device's own voice; speech in is the browser's recogniser, an online
   service in Chrome, and is said to be. The pure parsers and the zip writer run in node too (scan/bridgetest.js). */
(function (root) {
  'use strict';
  // ---------------------------------------------------------------- Markdown the way a vault writes it
  function parseMd(text, path) {
    var fm = {}, body = String(text || '');
    var m = body.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (m) { body = body.slice(m[0].length); m[1].split(/\r?\n/).forEach(function (l) { var q = l.match(/^([\w-]+):\s*(.*)$/); if (q) fm[q[1]] = q[2].replace(/^["']|["']$/g, '').replace(/^\[|\]$/g, ''); }); }
    var links = [], tags = {}, tasks = [], re = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g, t;
    while ((t = re.exec(body))) if (links.indexOf(t[1].trim()) < 0) links.push(t[1].trim());
    (body.match(/(?:^|\s)#([A-Za-z][\w\/-]*)/g) || []).forEach(function (x) { tags[x.trim().slice(1).toLowerCase()] = 1; });
    (fm.tags || '').split(/[,\s]+/).filter(Boolean).forEach(function (x) { tags[x.replace(/^#/, '').toLowerCase()] = 1; });
    body.split(/\r?\n/).forEach(function (l) { var k = l.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/); if (k) { var due = k[2].match(/(?:📅|due:?)\s*(\d{4}-\d{2}-\d{2})/); tasks.push({ done: k[1] !== ' ', text: k[2].replace(/(?:📅|⏳|🛫|✅)\s*\d{4}-\d{2}-\d{2}/g, '').trim(), due: due ? due[1] : null }); } });
    var h1 = body.match(/^#\s+(.+)$/m), name = String(path || '').split('/').pop().replace(/\.md$/i, '');
    return { title: (fm.title || (h1 && h1[1]) || name).trim(), path: path || name, fm: fm, body: body.trim(), links: links, tags: Object.keys(tags), tasks: tasks };
  }
  function canvasText(json, path) {
    var c; try { c = JSON.parse(json); } catch (e) { return null; }
    var nodes = (c.nodes || []).filter(function (n) { return n.type === 'text' && n.text; }).map(function (n) { return n.text; });
    return nodes.length ? { title: String(path || '').split('/').pop().replace(/\.canvas$/i, '') + ' (canvas)', path: path, fm: {}, body: nodes.join('\n\n'), links: [], tags: [], tasks: [] } : null;
  }
  function slug(s) { return String(s || 'note').replace(/[\\/:*?"<>|#^\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70) || 'note'; }
  function noteToMd(n, name) {
    var fm = ['---', 'title: "' + String(n.text).replace(/"/g, "'").slice(0, 80) + '"', 'orrery_id: ' + n.id, 'created: ' + (n.at || ''), 'tags: [' + [n.tag || 'idea'].join(', ') + ']'];
    if (n.bd) fm.push('desk: { x: ' + n.bd.x.toFixed(1) + ', y: ' + n.bd.y.toFixed(1) + ' }');
    fm.push('---', '', n.text, '');
    (n.lines || []).forEach(function (l) { fm.push('- ' + l.at + ': ' + l.text); });
    var ln = name ? name(n) : []; if (ln.length) { fm.push('', 'Tied to: ' + ln.map(function (x) { return '[[' + x + ']]'; }).join(' ')); }
    return fm.join('\n') + '\n';
  }
  // ---------------------------------------------------------------- a zip, stored (no compression): enough for a folder of notes
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function u16(n) { return [n & 255, (n >>> 8) & 255]; } function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
  function zip(files) {
    var enc = new TextEncoder(), out = [], cen = [], off = 0, d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)), dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data);
      var h = [0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(dt), u16(dd), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0));
      out.push(Uint8Array.from(h), nm, data);
      cen.push(Uint8Array.from([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(dt), u16(dd), u32(crc), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += h.length + nm.length + data.length;
    });
    var csz = cen.reduce(function (a, x) { return a + x.length; }, 0), end = Uint8Array.from([0x50, 0x4b, 5, 6, 0, 0, 0, 0].concat(u16(files.length), u16(files.length), u32(csz), u32(off), u16(0)));
    var all = out.concat(cen, [end]), tot = all.reduce(function (a, x) { return a + x.length; }, 0), res = new Uint8Array(tot), p = 0; all.forEach(function (x) { res.set(x, p); p += x.length; }); return res;
  }
  var API = { parseMd: parseMd, canvasText: canvasText, noteToMd: noteToMd, zip: zip, crc32: crc32, slug: slug };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  // ---------------------------------------------------------------- the page
  var T = root.T, el = T.el;
  var VAULT = T.store.get('vault', { name: '', notes: [], at: null, tasks: 0, cut: 0 });
  T.vaultNotes = function () { return VAULT.notes; };
  T.vaultInfo = function () { return VAULT; };
  T.vaultImport = function (files, done) {
    var list = Array.prototype.slice.call(files).filter(function (f) { return /\.(md|markdown|canvas)$/i.test(f.name) && !/(^|\/)\.(obsidian|trash)\//.test(f.webkitRelativePath || ''); }), notes = [], left = list.length, tasks = 0, cut = 0;
    if (!left) { done(0); return; }
    var root0 = (list[0].webkitRelativePath || '').split('/')[0];
    list.forEach(function (f) {
      f.text().then(function (txt) {
        var rel = f.webkitRelativePath || f.name, p = /\.canvas$/i.test(f.name) ? canvasText(txt, rel) : parseMd(txt, rel);
        if (p) { tasks += p.tasks.filter(function (x) { return !x.done; }).length; notes.push({ path: p.path, title: p.title, body: p.body.slice(0, 1500), at: f.lastModified ? new Date(f.lastModified).toISOString().slice(0, 10) : '', tags: p.tags, links: p.links, open: p.tasks.filter(function (x) { return !x.done; }).length }); }
      }).catch(function () {}).then(function () { if (!--left) fin(); });
    });
    function fin() {
      notes.sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); }); if (notes.length > 800) { cut = notes.length - 800; notes = notes.slice(0, 800); }
      VAULT = { name: root0 || 'a vault', notes: notes, at: new Date().toISOString(), tasks: tasks, cut: cut };
      try { T.store.set('vault', VAULT); } catch (e) { VAULT.notes = VAULT.notes.slice(0, 300); VAULT.cut += 500; try { T.store.set('vault', VAULT); } catch (e2) {} }
      T.emit('vault'); done(notes.length);
    }
  };
  T.vaultForget = function () { VAULT = { name: '', notes: [], at: null, tasks: 0, cut: 0 }; T.store.set('vault', VAULT); T.emit('vault'); };
  function download(name, data, type) { var a = el('a', { href: URL.createObjectURL(new Blob([data], { type: type })), download: name }); document.body.appendChild(a); a.click(); a.remove(); }
  // every note as a file a vault reads, in one zip; the names it is tied to become [[wikilinks]]
  T.vaultExport = function () {
    var used = {}, files = (T.notes || []).map(function (n) {
      var nm = slug(n.text.split(/[.!?\n]/)[0]), i = 1, base = nm; while (used[nm]) nm = base + ' ' + (++i); used[nm] = 1;
      return { name: 'Orrery/' + nm + '.md', text: noteToMd(n, function (x) { return T.noteLinks ? T.noteLinks(x).filter(function (l) { return l.band !== 'h'; }).map(function (l) { return l.name; }) : []; }) };
    });
    files.push({ name: 'Orrery/README.md', text: '# Orrery\n\nNotes sent from Orrery on ' + new Date().toISOString().slice(0, 10) + '. Each has front matter (`orrery_id`, `created`, `tags`, and `desk` for its place on the desk) and links to what it is tied to as wikilinks. Edit freely; Orrery reads vaults, it does not own them.\n' });
    download('orrery-notes.zip', zip(files), 'application/zip'); return files.length - 1;
  };
  // ---------------------------------------------------------------- Baseline: check-ins from the engine, drawn, never computed
  var BL = T.store.get('baseline', []);
  T.baselineImport = function (text) {
    var j; try { j = JSON.parse(text); } catch (e) { return -1; } var arr = Array.isArray(j) ? j : j && (j.records || j.checkins) || []; var n = 0;
    arr.forEach(function (r) { if (r && r.at && typeof r.deviation === 'number' && r.deviation >= 0 && r.deviation <= 1 && !isNaN(new Date(r.at))) { BL.push({ at: new Date(r.at).toISOString(), dev: r.deviation, src: r.src || 'baseline' }); n++; } });
    BL.sort(function (a, b) { return a.at < b.at ? -1 : 1; }); var seen = {}; BL = BL.filter(function (r) { if (seen[r.at]) return false; seen[r.at] = 1; return true; }).slice(-2000); T.store.set('baseline', BL); tie(); T.emit('baseline'); return n;
  };
  T.baselineList = function () { return BL; };
  function nearest(ms) { var best = null, bd = 3 * 3600e3; BL.forEach(function (r) { var d = Math.abs(new Date(r.at).getTime() - ms); if (d < bd) { bd = d; best = r; } }); return best; }
  function tie() { var ch = false; (T.notes || []).forEach(function (n) { var ms = n.fresh || (n.at ? new Date(n.at).getTime() : 0); if (!ms || !n.fresh) return; var r = nearest(ms); if (r) { n.ctx = n.ctx || {}; if (n.ctx.dev !== r.dev) { n.ctx.dev = r.dev; ch = true; } } }); if (ch) T.saveNotes(); }
  // ---------------------------------------------------------------- Fonebrew: a task, with what the graph ties to it, as a file
  T.handoff = function (taskId) {
    var t = (T.tasks || []).filter(function (x) { return x.id === taskId; })[0]; if (!t) return null;
    var p = T.G.projects.filter(function (x) { return x.id === t.p; })[0] || {}, notes = (T.notesFor ? T.notesFor(t.id).concat(T.notesFor('p:' + t.p)) : []).filter(function (n, i, a) { return a.indexOf(n) === i; }).slice(0, 12);
    var q = [t.title, t.note, t.why].filter(Boolean).join(' '), files = (T.search ? T.search(q, 12, ['File']) : []).map(function (h) { return h.title; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 8);
    var prior = (T.search ? T.search(q, 8, ['Session']) : []).map(function (h) { return h.title; });
    return { schema: 'handoff/1', at: new Date().toISOString(), task: { id: t.id, title: t.title, note: t.note || '', why: t.why || '', status: t.status }, project: { id: t.p, name: p.name || t.p, repo: p.repo || null, branch: p.branch || null },
      context: { notes: notes.map(function (n) { return { at: n.at, text: n.text + (n.lines ? ' ' + n.lines.map(function (l) { return l.text; }).join(' ') : '') }; }), files: files, earlier_sessions: prior },
      ask: 'Plan before code; propose a ChangeSet for per-hunk review; do not commit without review.', note: 'Files and notes are what the graph ties to the task, not a guarantee they are the right ones.' };
  };
  T.handoffPrompt = function (h) { return 'Task: ' + h.task.title + (h.task.note ? '\n' + h.task.note : '') + (h.task.why ? '\nWhy: ' + h.task.why : '') + '\nProject: ' + h.project.name + (h.project.repo ? ' (' + h.project.repo + ')' : '') + (h.context.notes.length ? '\n\nNotes tied to it:\n' + h.context.notes.map(function (n) { return '- ' + n.text; }).join('\n') : '') + (h.context.files.length ? '\n\nFiles earlier sessions kept returning to:\n' + h.context.files.map(function (f) { return '- ' + f; }).join('\n') : '') + '\n\n' + h.ask; };
  T.handoffSave = function (taskId) { var h = T.handoff(taskId); if (!h) return false; download('handoff-' + taskId + '.json', JSON.stringify(h, null, 1), 'application/json'); if (navigator.clipboard) navigator.clipboard.writeText(T.handoffPrompt(h)).then(function () { T.toast('Handoff saved, and the prompt copied.'); }, function () { T.toast('Handoff saved.'); }); else T.toast('Handoff saved.'); return true; };
  // ---------------------------------------------------------------- voice out
  var VOICE = T.store.get('voice', { out: false });
  T.voice = { out: function () { return !!VOICE.out; }, setOut: function (v) { VOICE.out = !!v; T.store.set('voice', VOICE); if (!v && root.speechSynthesis) root.speechSynthesis.cancel(); },
    speak: function (text) { if (!VOICE.out || !root.speechSynthesis || !text) return; try { root.speechSynthesis.cancel(); var u = new root.SpeechSynthesisUtterance(String(text).replace(/\[[^\]]+\]/g, '').slice(0, 600)); u.rate = 1.02; root.speechSynthesis.speak(u); } catch (e) {} } };
  T.initBridge = function () { T.on('notes', function () { if (BL.length) tie(); }); };
})(typeof window !== 'undefined' ? window : this);

/* targets: what each place you ship to asks for. Stores, font libraries, venues and publications, as data, never code.
   Every target names when it was researched and where; a step the research did not cover is marked so, not guessed.
   A step's `evidence` says how it gets ticked: a task or date on the board, a fact read from a repo, a store's API
   once its connector is on, or your own mark. Prompts are the hand-off to Ask: one sentence that gets the work started. */
(function () {
  'use strict';
  var T = window.T;
  var PLAY_SRC = ['https://support.google.com/googleplay/android-developer/answer/9866151', 'https://support.google.com/googleplay/android-developer/answer/14151465', 'https://support.google.com/googleplay/android-developer/answer/11926878', 'https://developers.google.com/android-publisher/api-ref/rest/v3/edits.tracks'];
  // the four bands the readiness meter counts, in the order they are met
  T.BANDS = [['account', 'Account'], ['fields', 'Listing'], ['assets', 'Assets'], ['gates', 'Gates'], ['build', 'Build']];

  var PLAY_STEPS = [
    { id: 'dev-account', band: 'account', label: 'Play developer account, verified', evidence: 'manual', link: 'https://play.google.com/console' },
    { id: 'app-created', band: 'account', label: 'App created in the Console, enrolled in Play App Signing', evidence: 'api', hint: 'The API sees the app once it exists.' },
    { id: 'title', band: 'fields', label: 'Title, 30 characters', unit: 'chars', max: 30, evidence: 'api',
      prompt: 'Write the Play title for {project} in 30 characters or fewer: the name, and only if room is left, what it does.' },
    { id: 'short', band: 'fields', label: 'Short description, 80 characters', unit: 'chars', max: 80, evidence: 'api',
      prompt: 'Write the Play short description for {project} in 80 characters or fewer, no trailing period, from its README.' },
    { id: 'full', band: 'fields', label: 'Full description, 4,000 characters', unit: 'chars', max: 4000, evidence: 'api',
      prompt: 'Write the Play full description for {project} under 4,000 characters: what it is, what it never does with your data, and three highlights. Plain words, no superlatives.' },
    { id: 'category', band: 'fields', label: 'Category, contact email, privacy policy URL', evidence: 'api' },
    { id: 'icon', band: 'assets', label: 'Icon, 512 × 512 PNG, 32-bit, under 1 MB', evidence: 'api' },
    { id: 'feature', band: 'assets', label: 'Feature graphic, 1024 × 500, no alpha', evidence: 'api' },
    { id: 'shots', band: 'assets', label: 'Phone screenshots, 2 to 8, taken on the device', evidence: 'api',
      hint: 'JPEG or 24-bit PNG, 320 to 3,840 px, the long side at most twice the short. Four at 1080 px or more for featuring.' },
    { id: 'data-safety', band: 'gates', label: 'Data safety form', evidence: 'repo', fact: 'data-safety',
      prompt: 'Draft the Play Data safety answers for {project} from its dependency list and network calls. Say No to collection unless a dependency proves otherwise, and list every network call with who starts it.' },
    { id: 'rating', band: 'gates', label: 'Content rating questionnaire', evidence: 'repo', fact: 'content-rating',
      prompt: 'Draft the IARC content rating answers for {project}: what it generates, what users can import, and how output is flagged.' },
    { id: 'privacy', band: 'gates', label: 'Privacy policy page, live at a stable URL', evidence: 'repo', fact: 'privacy-policy',
      prompt: 'Write a one-page privacy policy for {project}: no collection, no telemetry, no backend, and the only network calls it makes, each with who starts it.' },
    { id: 'target-api', band: 'gates', label: 'Targets API 36 for new apps and updates from 31 August 2026', evidence: 'manual',
      hint: 'Wear OS and Automotive: API 35 from the same date. Extensions to 1 November 2026 can be requested.' },
    { id: 'closed-test', band: 'gates', label: 'Closed test: 12 testers opted in for 14 continuous days', evidence: 'task',
      hint: 'For personal accounts created after 13 November 2023. Then Apply for production; review usually takes seven days or less.',
      prompt: 'Write the tester invitation for {project}: what to try, how to opt in, and the fourteen-day ask, in under 120 words.' },
    { id: 'aab', band: 'build', label: 'Signed AAB from CI, version code bumped', evidence: 'manual',
      prompt: 'List the release steps for {project}: bump versionCode and versionName, run the JVM gate, build the Play bundle, upload to the right track.' },
    { id: 'track', band: 'build', label: 'Release on a track: internal, closed, open or production', evidence: 'api', hint: 'Release status from the API: draft, inProgress, halted or completed.' }
  ];

  T.TARGETS = [
    { id: 'play', name: 'Google Play', kind: 'store', api: 'play', platform: 'android', researchedAt: '2026-10-17', sources: PLAY_SRC,
      states: ['none', 'draft', 'closed testing', 'open testing', 'production'], steps: PLAY_STEPS },
    { id: 'play-wear', name: 'Google Play, Wear OS', kind: 'store', api: 'play', platform: 'wearos', researchedAt: '2026-10-17', sources: PLAY_SRC,
      states: ['none', 'draft', 'closed testing', 'open testing', 'production'],
      steps: PLAY_STEPS.filter(function (s) { return s.id !== 'shots'; }).concat([
        { id: 'wear-shot', band: 'assets', label: 'Wear OS screenshot, at least one, 1:1, 384 × 384 or larger', evidence: 'api' },
        { id: 'wear-track', band: 'build', label: 'Release on the wear:production track', evidence: 'api' }
      ]) },
    { id: 'f-droid', name: 'F-Droid', kind: 'store', api: 'gitlab', platform: 'android', researchedAt: '2026-10-17',
      sources: ['https://f-droid.org/docs/Inclusion_Policy/'], states: ['none', 'requested', 'in review', 'listed'],
      steps: [
        { id: 'floss', band: 'gates', label: 'Everything FLOSS: code, assets, fonts; no proprietary build tools', evidence: 'repo', fact: 'floss' },
        { id: 'no-tracking', band: 'gates', label: 'No Play Services, Firebase, analytics or ads', evidence: 'repo', fact: 'no-tracking' },
        { id: 'reproducible', band: 'build', label: 'Builds from public source on F-Droid’s own servers', evidence: 'manual',
          prompt: 'Write the fdroiddata build recipe for {project}: the repo, the tag pattern, the Gradle flavor and module, and any prebuilt dependency with its source.' },
        { id: 'anti-features', band: 'gates', label: 'Anti-features declared where they apply', evidence: 'manual' },
        { id: 'fastlane', band: 'fields', label: 'fastlane metadata: title, short description under 80, full description, changelogs', evidence: 'repo', fact: 'fastlane',
          prompt: 'Write the fastlane metadata for {project}: title under 50, short_description under 80 with no trailing period, full_description, and a changelog under 500 characters for the current versionCode.' },
        { id: 'rfp', band: 'account', label: 'Request for packaging, or a merge request to fdroiddata', evidence: 'api', hint: 'The GitLab API shows the request once it exists.' }
      ] },
    { id: 'google-fonts', name: 'Google Fonts', kind: 'library', api: 'github', platform: 'gfonts', researchedAt: '2026-10-17',
      sources: ['https://googlefonts.github.io/gf-guide/onboarding.html'], states: ['none', 'issue open', 'in review', 'rejected', 'live'],
      steps: [
        { id: 'issue', band: 'account', label: 'Submission issue on the Google Fonts tracker, with the new OFL font template', evidence: 'api' },
        { id: 'ofl', band: 'gates', label: 'Every style under the OFL 1.1, no Reserved Font Names, CLA signed by every copyright holder', evidence: 'repo', fact: 'ofl' },
        { id: 'name', band: 'fields', label: 'Family name: simple, unique, ASCII, no designer names', evidence: 'manual' },
        { id: 'sources', band: 'assets', label: 'Sources in a supported editor format, built with fontmake, TTFs available', evidence: 'repo', fact: 'font-sources' },
        { id: 'glyphs', band: 'assets', label: 'GF Latin Core glyph set and the outline quality guide', evidence: 'task' },
        { id: 'fontbakery', band: 'build', label: 'Passes FontBakery, googlefonts profile', evidence: 'manual',
          prompt: 'Run FontBakery with the googlefonts profile on {project} and list every FAIL with the fix, grouped by glyph, metadata and metrics.' },
        { id: 'description', band: 'fields', label: 'Description for the specimen page', evidence: 'manual',
          prompt: 'Write the DESCRIPTION.en_us.html for {project}: the family’s story, the designer credit, and what makes it distinct, in under 150 words.' }
      ] },
    { id: 'connectiq', name: 'Garmin Connect IQ', kind: 'store', api: null, platform: 'garmin', researchedAt: '2026-10-17', partial: true,
      sources: ['https://developer.garmin.com/connect-iq/submit-an-app/'], states: ['none', 'uploaded', 'in review', 'live'],
      steps: [
        { id: 'program', band: 'account', label: 'Connect IQ developer program', evidence: 'manual', undocumented: 'Garmin’s page does not state account requirements.' },
        { id: 'manifest', band: 'build', label: 'Manifest lists every device the app supports', evidence: 'repo', fact: 'ciq-manifest' },
        { id: 'iq', band: 'build', label: '.iq file exported with the Monkey C extension', evidence: 'manual' },
        { id: 'description', band: 'fields', label: 'Description, very specific, and screenshots', evidence: 'manual', undocumented: 'Sizes and counts are not on Garmin’s submission page.',
          prompt: 'Write the Connect IQ store description for {project}: what the face shows, which data fields, and which devices, very specifically.' },
        { id: 'review', band: 'gates', label: 'Garmin review, then the listing appears', evidence: 'manual', undocumented: 'No review time is published.' }
      ] },
    { id: 'figma-community', name: 'Figma Community', kind: 'store', api: null, platform: 'figma', researchedAt: null, research: 'required', states: ['none', 'submitted', 'live'], steps: [] },
    { id: 'app-store', name: 'App Store', kind: 'store', api: 'asc', platform: 'ios', researchedAt: null, research: 'required',
      sources: ['https://developer.apple.com/documentation/appstoreconnectapi/appstoreversionstate'],
      hint: 'Needs the paid Apple Developer Program. The App Store Connect API reports each version’s state once the connector is on.',
      states: ['none', 'prepare for submission', 'waiting for review', 'in review', 'ready for sale'], steps: [] },
    { id: 'github-releases', name: 'GitHub Releases', kind: 'channel', api: 'github', platform: 'desktop', researchedAt: '2026-10-17', sources: ['https://docs.github.com/en/rest/releases/releases'],
      states: ['none', 'draft', 'pre-release', 'released'],
      steps: [
        { id: 'tag', band: 'build', label: 'A tag and a release with the built artifacts attached', evidence: 'api' },
        { id: 'notes', band: 'fields', label: 'Release notes', evidence: 'api', prompt: 'Write the release notes for {project} from the commits since the last tag: what changed for someone using it, then what changed underneath.' },
        { id: 'license', band: 'gates', label: 'LICENSE file in the repo', evidence: 'repo', fact: 'license' }
      ] },
    { id: 'web', name: 'The web', kind: 'host', api: null, platform: 'web', researchedAt: '2026-10-17', sources: [],
      states: ['none', 'preview', 'live'],
      steps: [
        { id: 'domain', band: 'account', label: 'Domain and HTTPS', evidence: 'manual' },
        { id: 'privacy', band: 'gates', label: 'Privacy page: what the site keeps, which is nothing', evidence: 'manual' },
        { id: 'deploy', band: 'build', label: 'Deploys from main', evidence: 'manual' }
      ] },


    // venues, publications and anything else of your own come from your data (SEED.targets), in this same shape
  ];
  T.TARGETS = T.TARGETS.concat((window.TRACKER_SEED && window.TRACKER_SEED.targets) || []);
  T.targetById = function (id) { for (var i = 0; i < T.TARGETS.length; i++) if (T.TARGETS[i].id === id) return T.TARGETS[i]; return null; };

  // which store each platform ships through
  T.PLATFORM_TARGET = { android: 'play', wearos: 'play-wear', garmin: 'connectiq', gfonts: 'google-fonts', figma: 'figma-community', web: 'web', desktop: 'github-releases' };

  // facts read from the repos: yours, from your data (SEED.facts: { projectId: { stepFact: { ok, where } } }); the scanner writes these in the build
  T.FACTS = (window.TRACKER_SEED && window.TRACKER_SEED.facts) || {};
})();

/* releases: how finished each thing is, against what the place it ships to asks for.
   One row per project, one meter per target: five bands, each filled by the steps that are met, hatched where nothing
   here can know yet. Every tick has a source: a task or date on the board, a fact read from a repo, a store's API once
   its connector is on, or your own mark. Nothing is ticked on a guess. Apps, fonts, sites, papers and posts all read
   the same way, because a venue's call for papers is a store spec by another name. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, E = T.E, el = T.el;
  var DAY = 864e5;

  // connectors that could tick the api steps; none is connected in this build
  T.CONNECTORS = {
    play: { name: 'Play Console', on: false, how: 'A service account you make in Google Cloud and invite in the Console. The nightly Action reads tracks, listings and images; nothing is written.' },
    asc: { name: 'App Store Connect', on: false, how: 'A team API key. Needs the paid Apple Developer Program.' },
    gitlab: { name: 'F-Droid (GitLab)', on: false, how: 'Polls your fdroiddata merge request with your own token, a few times an hour.' },
    github: { name: 'GitHub', on: false, how: 'Releases, the google/fonts pull request, and your repos’ LICENSE files, with the token you already hold.' }
  };

  // ---------------------------------------------------------------- which targets a project has
  function datedFor(pid) { return SEED.schedule.filter(function (s) { return s.p === pid; }); }
  function targetsFor(p) {
    var out = [], seen = {};
    function add(t, extra) { if (!t || seen[t.id]) return; seen[t.id] = 1; out.push(Object.assign({ t: t }, extra || {})); }
    (p.platforms || []).forEach(function (f) { var id = T.PLATFORM_TARGET[f]; if (id) add(T.targetById(id), { why: 'platform' }); });
    // an open Android app can also go to F-Droid
    if ((p.platforms || []).indexOf('android') >= 0 && p.vis === 'public') add(T.targetById('f-droid'), { why: 'open' });
    datedFor(p.id).forEach(function (s) {
      var t = T.TARGETS.filter(function (x) { return x.dated === s.id; })[0];
      if (t) add(t, { why: 'dated', dated: s });
      else if (s.minor) {
        var m = T.TARGETS.filter(function (x) { return x.minor === s.minor; })[0];
        if (!m) return;
        if (!seen[m.id]) add(m, { why: 'rhythm', items: [] });
        out.filter(function (x) { return x.t === m; })[0].items.push(s);
      }
    });
    return out;
  }

  // ---------------------------------------------------------------- what is known
  function markKey(pid, tid, sid) { return 'rel.' + pid + '.' + tid + '.' + sid; }
  function liveOn(pid, t) {
    // a store that lists the app has everything the listing needs; the record of going live is on the board
    if (t.id === 'play') return T.tasks.some(function (x) { return x.status === 'done' && /live on Play/i.test(x.title) && (x.p === pid || (x.also || []).indexOf(pid) >= 0); });
    return false;
  }
  function stateOf(pid, t, x) {
    if (t.kind === 'venue' || t.kind === 'publication') {
      var items = x.items || (x.dated ? [x.dated] : []);
      if (!items.length) return { word: t.states[0], n: 0 };
      var passed = items.filter(function (s) { return new Date(s.at).getTime() < Date.now(); });
      var sent = passed.filter(function (s) { return T.isDone(s.id); });
      if (x.items) return { word: sent.length + ' of ' + items.length + ' out', n: sent.length / items.length, late: passed.length - sent.length };
      var d = x.dated;
      if (T.isDone(d.id)) return { word: t.states[t.states.length - 1], n: 1 };
      var open = (d.by || []).filter(function (b) { var n = T.node(b); return n && !T.isDone(b); });
      var doing = open.some(function (b) { var n = T.node(b); return n && (n.status === 'doing' || n.status === 'review'); });
      return { word: doing ? 'drafting' : t.states[0] === 'skip' ? 'skip, by default' : 'not started', n: doing ? 0.3 : 0, due: d };
    }
    if (liveOn(pid, t)) return { word: 'production', n: 1, live: true };
    if (t.id === 'play-wear') {
      var tr = SEED.schedule.filter(function (s) { return s.p === pid && /closed track/i.test(s.title); })[0];
      if (tr) return { word: new Date(tr.at) < new Date() ? 'closed testing, if the track opened' : 'closed testing planned', n: 0.4, due: tr, unsure: true };
    }
    if (t.id === 'google-fonts') {
      var re = SEED.schedule.filter(function (s) { return s.p === pid && /resubmit/i.test(s.title); })[0];
      if (re) return { word: 'rejected once, resubmitting', n: 0.5, due: re };
    }
    if (t.id === 'web') { var pg = (SEED.pages || {})[pid]; if (pg) return { word: 'live', n: 1, live: true, url: pg }; }
    if (t.research === 'required') return { word: 'spec research required', n: 0, stub: true };
    return { word: T.CONNECTORS[t.api] ? 'no record; ' + T.CONNECTORS[t.api].name + ' not connected' : 'no record', n: 0, unknown: true };
  }
  function stepState(pid, t, step, x, st) {
    var manual = T.store.get(markKey(pid, t.id, step.id), null);
    if (manual != null) return { done: !!manual, src: 'your mark', manual: true };
    if (step.evidence === 'task') {
      var tid = step.task || (x.dated && (x.dated.by || []).filter(function (b) { var n = T.taskById(b); return n && !T.isDone(b); })[0]);
      if (step.id === 'closed-test' || step.id === 'glyphs') {
        var g = T.tasks.filter(function (k) { return k.p === pid && (step.id === 'closed-test' ? /tester|closed test|closed track/i.test(k.title) : /glyph/i.test(k.title)); })[0];
        if (g) return { done: T.isDone(g.id), src: g.kind === 'gate' ? 'a gate on the board' : 'a task on the board', task: g };
        return st.live ? { done: true, src: 'live on the store' } : { done: null, src: 'no task on the board' };
      }
      if (x.items) { var dr = x.items.filter(function (s) { return (s.by || []).length; }); return { done: dr.length ? dr.every(function (s) { return (s.by || []).every(T.isDone); }) : null, src: dr.length ? 'tasks on the board' : 'no draft task yet' }; }
      if (tid) { var tk = T.node(tid); return { done: T.isDone(tid), src: tk && tk.kind === 'gate' ? 'a gate on the board' : 'a task on the board', task: tk }; }
      return { done: null, src: 'no task on the board' };
    }
    if (step.evidence === 'date') {
      var items = x.items || (x.dated ? [x.dated] : []);
      if (!items.length) return { done: null, src: 'no date' };
      var passed = items.filter(function (s) { return new Date(s.at).getTime() < Date.now(); });
      return { done: passed.length ? passed.every(function (s) { return T.isDone(s.id); }) : false, src: passed.length ? 'the date, and its sends' : 'not due yet' };
    }
    if (step.evidence === 'repo') {
      var f = (T.FACTS[pid] || {})[step.fact];
      if (f) return { done: f.ok, src: 'read from ' + f.where };
      return { done: null, src: 'not read from the repo yet' };
    }
    if (step.evidence === 'api') {
      if (st.live) return { done: true, src: 'listed, so complete' };
      var c = T.CONNECTORS[t.api];
      return { done: null, src: c ? c.name + ' not connected' : 'no connector' };
    }
    return { done: null, src: 'yours to mark' };
  }
  function readiness(pid, t, x) {
    var st = stateOf(pid, t, x), bands = {}, done = 0, total = 0, unknown = 0, rows = [];
    T.BANDS.forEach(function (b) { bands[b[0]] = { done: 0, total: 0, unknown: 0 }; });
    t.steps.forEach(function (s) {
      var r = stepState(pid, t, s, x, st), b = bands[s.band];
      b.total++; total++;
      if (r.done === true) { b.done++; done++; } else if (r.done == null) { b.unknown++; unknown++; }
      rows.push({ step: s, r: r });
    });
    return { st: st, bands: bands, done: done, total: total, unknown: unknown, rows: rows, k: total ? done / total : st.n };
  }
  T.releaseOf = function (pid, tid) {
    var p = T.P.get(pid), t = T.targetById(tid);
    if (!p || !t) return null;
    var x = targetsFor(p).filter(function (y) { return y.t === t; })[0];
    return x ? readiness(pid, t, x) : null;
  };
  T.releasesFor = function (pid) {
    var p = T.P.get(pid);
    return p ? targetsFor(p).map(function (x) { var r = readiness(pid, x.t, x); r.t = x.t; r.x = x; return r; }) : [];
  };
  // one line, for Ask
  T.releaseSummary = function (pid) {
    var rs = T.releasesFor(pid);
    if (!rs.length) return T.projectName(pid) + ' ships nowhere yet: no platform in its scan and no date on the board.';
    return rs.map(function (r) { return r.t.name + ': ' + r.st.word + (r.total ? ', ' + r.done + ' of ' + r.total + ' steps met' + (r.unknown ? ', ' + r.unknown + ' unknown' : '') : ''); }).join('. ') + '.';
  };

  // ---------------------------------------------------------------- the view
  var open = {};   // pid|tid → expanded
  function meter(r) {
    var m = el('span', { class: 'rm', 'aria-hidden': 'true' });
    T.BANDS.forEach(function (b) {
      var x = r.bands[b[0]];
      if (!x.total) return;
      var seg = el('i', { class: 'rm-s' + (x.unknown === x.total ? ' rm-u' : ''), title: b[1] + ': ' + x.done + ' of ' + x.total + (x.unknown ? ', ' + x.unknown + ' unknown' : '') });
      seg.appendChild(el('b', { style: { width: (x.total ? x.done / x.total * 100 : 0).toFixed(0) + '%' } }));
      m.appendChild(seg);
    });
    return m;
  }
  function glyphFor(row) {
    if (row.r.done === true) return el('i', { class: 'tick gl' });
    if (row.r.done == null) return el('i', { class: 'unk gl', 'aria-label': 'unknown' });
    return el('i', { class: (row.step.band === 'gates' ? 'dia o' : 'dot-o') + ' gl' });
  }
  function detail(pid, t, r, host) {
    T.clear(host);
    var p = T.P.get(pid), name = p.name;
    if (t.research === 'required') {
      host.appendChild(el('p', { class: 'rel-note' }, 'This target’s requirements have not been researched yet, so nothing here is guessed. ' + (t.hint || '')));
    }
    if (t.partial) host.appendChild(el('p', { class: 'rel-note' }, 'Partly documented: Garmin’s own page says little, and the gaps are marked.'));
    if (t.verify) host.appendChild(el('p', { class: 'rel-note' }, t.verify));
    T.BANDS.forEach(function (b) {
      var rows = r.rows.filter(function (x) { return x.step.band === b[0]; });
      if (!rows.length) return;
      var sec = el('div', { class: 'rel-band' });
      sec.appendChild(el('h4', { class: 'mod-t' }, b[1], el('span', { class: 'n' }, r.bands[b[0]].done + '/' + r.bands[b[0]].total)));
      rows.forEach(function (row) {
        var s = row.step, line = el('div', { class: 'rel-step' + (row.r.done === true ? ' done' : row.r.done == null ? ' unknown' : '') });
        line.appendChild(glyphFor(row));
        var txt = el('span', { class: 'rel-x' }, el('span', { class: 'rel-l' }, s.label), el('span', { class: 'rel-src' }, row.r.src + (s.undocumented ? ' · ' + s.undocumented : '') + (s.hint && row.r.done !== true ? ' · ' + s.hint : '')));
        line.appendChild(txt);
        var acts = el('span', { class: 'rel-acts' });
        if (row.r.task) acts.appendChild(el('button', { class: 'hud-l', on: { click: function (ev) { T.openTask(row.r.task.id, ev.currentTarget); } } }, 'open'));
        if (s.prompt && row.r.done !== true) acts.appendChild(el('button', { class: 'hud-l ask-c', title: s.prompt.replace(/\{project\}/g, name), on: { click: function () { T.openAsk(s.prompt.replace(/\{project\}/g, name)); } } }, 'ask'));
        if (s.link) acts.appendChild(el('a', { class: 'hud-l', href: s.link, target: '_blank', rel: 'noopener' }, 'open ↗'));
        if (s.evidence === 'manual' || row.r.manual || row.r.done == null) {
          acts.appendChild(el('button', { class: 'hud-l', on: { click: function () {
            var k = markKey(pid, t.id, s.id), cur = T.store.get(k, null);
            if (cur === true) T.store.del(k); else T.store.set(k, true);
            T.renderReleases();
          } } }, row.r.done === true && row.r.manual ? 'unmark' : 'mark done'));
        }
        line.appendChild(acts);
        sec.appendChild(line);
      });
      host.appendChild(sec);
    });
    var foot = el('p', { class: 'rel-foot' });
    if (t.researchedAt) foot.appendChild(document.createTextNode('Requirements researched ' + T.dm(t.researchedAt) + ' ' + new Date(t.researchedAt).getFullYear() + '. Specs drift: check the official page before you submit. '));
    (t.sources || []).forEach(function (u, i) { foot.appendChild(el('a', { href: u, target: '_blank', rel: 'noopener' }, 'source ' + (i + 1))); foot.appendChild(document.createTextNode(' ')); });
    host.appendChild(foot);
  }
  function urgency(rs) {
    var next = null;
    rs.forEach(function (r) {
      var items = r.x.items || (r.x.dated ? [r.x.dated] : []), due = r.st.due ? [r.st.due] : [];
      items.concat(due).forEach(function (s) { var tt = new Date(s.at).getTime(); if (tt > Date.now() && (!next || tt < next)) next = tt; });
    });
    return next;
  }
  T.renderReleases = function () {
    var host = T.$('#relRows'), sum = T.$('#relSum');
    if (!host || !T.shown(host)) return;
    T.clear(host);
    var rows = [], live = 0, mid = 0, none = 0, waiting = 0;
    G.projects.forEach(function (p) {
      if (!T.inLens(p.id)) return;
      var rs = T.releasesFor(p.id);
      if (!rs.length) return;
      rs.forEach(function (r) {
        if (r.st.live || r.st.n === 1) live++; else if (r.st.n > 0) mid++; else none++;
        r.rows.forEach(function (x) { if (x.r.task && x.r.task.kind === 'gate' && x.r.done === false && x.r.task.owner === 'you') waiting++; });
      });
      rows.push({ p: p, rs: rs, next: urgency(rs), k: rs.reduce(function (a, r) { return a + r.k; }, 0) / rs.length });
    });
    rows.sort(function (a, b) { return (a.next || 9e15) - (b.next || 9e15) || b.k - a.k; });
    var off = Object.keys(T.CONNECTORS).filter(function (k) { return !T.CONNECTORS[k].on; }).map(function (k) { return T.CONNECTORS[k].name; });
    T.clear(sum);
    sum.appendChild(el('b', null, T.plural(live, 'thing') + ' live'));
    sum.appendChild(document.createTextNode(', ' + mid + ' part way, ' + none + ' not started' + (waiting ? ', ' + T.plural(waiting, 'gate') + ' on you' : '') + '. '));
    sum.appendChild(document.createTextNode(off.length ? 'Not connected: ' + T.list(off, 4) + ', so what the stores know is marked unknown, not assumed. ' : ''));
    sum.appendChild(el('button', { class: 'hud-l', on: { click: function () { T.openSettings('connect'); } } }, 'connectors'));
    T.$('#relN').textContent = String(rows.length);
    var byCluster = {};
    rows.forEach(function (r) { (byCluster[r.p.cluster] = byCluster[r.p.cluster] || []).push(r); });
    G.clusters.forEach(function (c) {
      var list = byCluster[c[0]];
      if (!list) return;
      var g = el('section', { class: 'rel-group' });
      g.appendChild(el('h3', { class: 'mod-t' }, c[1]));
      list.forEach(function (row) {
        var pr = el('div', { class: 'rel-row' });
        pr.appendChild(el('button', { class: 'rel-p', on: { click: function () { T.setLens('p:' + row.p.id); } } }, row.p.name,
          row.next ? el('span', { class: 'rel-due' }, 'next ' + T.dm(row.next)) : null));
        var ts = el('div', { class: 'rel-ts' });
        row.rs.forEach(function (r) {
          var key = row.p.id + '|' + r.t.id, isOpen = !!open[key];
          var b = el('button', { class: 'rel-t' + (isOpen ? ' on' : '') + (r.st.live ? ' live' : ''), 'aria-expanded': String(isOpen), on: { click: function () { open[key] = !open[key]; T.renderReleases(); } } },
            el('span', { class: 'rel-tn' }, r.t.name), meter(r),
            el('span', { class: 'rel-k' }, r.total ? r.done + '/' + r.total : ''), el('span', { class: 'rel-st' + (r.st.unknown || r.st.stub ? ' quiet' : '') }, r.st.word + (r.st.late ? ', ' + r.st.late + ' late' : '')));
          ts.appendChild(b);
          if (isOpen) { var d = el('div', { class: 'rel-detail' }); detail(row.p.id, r.t, r, d); ts.appendChild(d); }
        });
        pr.appendChild(ts);
        g.appendChild(pr);
      });
      host.appendChild(g);
    });
    if (!rows.length) host.appendChild(el('p', { class: 'empty' }, 'Nothing in this lens ships anywhere yet.'));
  };
})();

/* audit: where work repeats, and what connects.
   Read deterministically from the scan, the board and the notes: projects that share a stack but no shared module
   (a module waiting to be carved out), tasks whose titles say the same thing in two places, purposes that overlap,
   notes that tie several projects together. Every finding names its evidence and the move it suggests, so the plan
   of action is a list you can act on, not a mood. The model, on the device or in the cloud with your own key, reads
   these findings and the repos themselves in the build (spec §5) and writes the narrative; here Ask reads them out. */
(function () {
  'use strict';
  var T = window.T, G = T.G, SEED = T.SEED, E = T.E, el = T.el;
  var STOP = {};
  'the a an and or of to in on for with from by at as is are was be this that it its into over under about after before your you my me we our one two new all any more most less than then v1 v2 app apps'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function words(s) { return String(s || '').toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(function (w) { return w.length >= 4 && !STOP[w]; }); }
  function jaccard(a, b) { var A = {}, n = 0, u = 0; a.forEach(function (w) { A[w] = 1; }); b.forEach(function (w) { if (A[w]) n++; else u++; }); return (n / (Object.keys(A).length + u)) || 0; }
  var cache = null;
  T.redundancies = function () {
    if (cache) return cache;
    var out = [];
    var ps = G.projects.filter(function (p) { return p.src === 'scan'; });
    // 1. the same stack, no shared module between them: a module waiting to be carved out
    for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) {
      var a = ps[i], b = ps[j], common = a.tech.filter(function (t) { return b.tech.indexOf(t) >= 0; });
      var sharedBoth = a.shared.filter(function (s) { return b.shared.indexOf(s) >= 0; });
      if (common.length >= 4 && sharedBoth.length === 0) out.push({ kind: 'stack', strength: common.length / 4, ps: [a.id, b.id], title: a.name + ' and ' + b.name + ' build on the same ' + common.length + ' libraries and share no module',
        evidence: common.join(', '), move: 'Carve the common layer into Shared-Libraries-asoc, or record why the two stay apart.' });
    }
    // 2. a shared module that only its home uses while others carry the same libraries
    (G.shared || []).forEach(function (s) {
      var users = ps.filter(function (p) { return p.shared.indexOf(s.id) >= 0; });
      if (users.length === 1 && users[0].id === s.home) {
        var home = users[0], others = ps.filter(function (p) { return p.id !== home.id && p.tech.filter(function (t) { return home.tech.indexOf(t) >= 0; }).length >= 3; });
        if (others.length) out.push({ kind: 'lonely', strength: 0.8, ps: [home.id].concat(others.slice(0, 3).map(function (p) { return p.id; })), title: s.name + ' is used only by ' + home.name + ' while ' + T.list(others.map(function (p) { return p.name; }), 3) + ' share its stack',
          evidence: 'module ' + s.id + ', home ' + home.name, move: 'Adopt the module where the stack matches, or fold it back into ' + home.name + '.' });
      }
    });
    // 3. tasks that say the same thing in two projects
    var ts = T.tasks.filter(function (t) { return t.status !== 'done'; });
    for (var x = 0; x < ts.length; x++) for (var y = x + 1; y < ts.length; y++) {
      var ta = ts[x], tb = ts[y]; if (ta.p === tb.p) continue;
      var sim = jaccard(words(ta.title), words(tb.title));
      if (sim >= 0.4) out.push({ kind: 'task', strength: sim, ps: [ta.p, tb.p], title: '“' + ta.title + '” and “' + tb.title + '” read as the same work', evidence: Math.round(sim * 100) + '% of their words in common', move: 'Do it once, in the shared place, and point both projects at it.', tasks: [ta.id, tb.id] });
    }
    // 4. purposes that overlap, by the registry's own words
    var amb = SEED.ambitions || {}, ids = Object.keys(amb);
    for (var m = 0; m < ids.length; m++) for (var n = m + 1; n < ids.length; n++) {
      var sm = jaccard(words(amb[ids[m]]), words(amb[ids[n]]));
      if (sm >= 0.18) out.push({ kind: 'purpose', strength: sm, ps: [ids[m], ids[n]], title: T.projectName(ids[m]) + ' and ' + T.projectName(ids[n]) + ' are described in overlapping words', evidence: words(amb[ids[m]]).filter(function (w) { return words(amb[ids[n]]).indexOf(w) >= 0; }).join(', '), move: 'Say in one line how they differ, or merge the ambitions.' });
    }
    // 5. notes that tie projects together: connected ideas
    (T.notes || []).forEach(function (q) {
      var lp = (q.links || []).filter(function (id) { return id.indexOf('p:') === 0; });
      if (lp.length >= 2) out.push({ kind: 'idea', strength: 0.5 + lp.length * 0.1, ps: lp.map(function (id) { return id.slice(2); }), title: 'A note connects ' + T.list(lp.map(function (id) { return E.get(id).name; }), 4) + ': “' + q.text.slice(0, 60) + (q.text.length > 60 ? '…' : '') + '”', evidence: 'the compiler’s links', move: 'If it is one idea, make it one task under one project.' });
    });
    // 6. a repo quiet for long while its purpose is live elsewhere: the registry's stalled projects
    G.projects.forEach(function (p) { if (p.state === 'stalled') out.push({ kind: 'stalled', strength: 0.4, ps: [p.id], title: p.name + ' is stalled' + (p.last ? '; last commit ' + T.dm(p.last) : ''), evidence: 'registry state', move: 'Decide: continue, fold into a neighbour, or archive with a note.' }); });
    out.sort(function (a, b) { return b.strength - a.strength; });
    cache = out;
    return out;
  };
  ['tasks', 'notes'].forEach(function (ev) { T.on(ev, function () { cache = null; }); });
  var KIND = { stack: 'Same stack, no shared module', lonely: 'A module only its home uses', task: 'The same work in two places', purpose: 'Overlapping purposes', idea: 'An idea across projects', stalled: 'Stalled' };
  T.auditSummary = function () {
    var r = T.redundancies(), lines = [], by = {};
    r.forEach(function (f) { by[f.kind] = (by[f.kind] || 0) + 1; });
    lines.push(T.plural(r.length, 'finding') + ': ' + Object.keys(by).map(function (k) { return by[k] + ' ' + KIND[k].toLowerCase(); }).join('; ') + '.');
    r.slice(0, 6).forEach(function (f) { lines.push('• ' + f.title + '. ' + f.move); });
    lines.push('Read from the scan, the board and the notes, by words and shared libraries; in the build the model reads the repos themselves and writes the plan, with your own key or on the device.');
    return lines;
  };
  T.renderAudit = function (host) {
    var r = T.redundancies();
    var sec = el('section', { class: 'rs-sec' });
    sec.appendChild(el('h3', { class: 'mod-t' }, 'Where work repeats ', el('span', { class: 'n' }, String(r.length)), T.info('Found by words and shared libraries across the scan, the board and the notes: the same stack with no shared module, the same task in two projects, overlapping purposes, notes that tie projects together, stalled repos. In the build the on-device or cloud model reads the repos themselves and writes the plan of action from these findings.', 'About the audit')));
    if (!r.length) sec.appendChild(el('p', { class: 'rs-p' }, 'Nothing repeats, by this reading.'));
    r.slice(0, 12).forEach(function (f) {
      var row = el('div', { class: 'au' });
      row.appendChild(el('span', { class: 'au-k' }, KIND[f.kind]));
      row.appendChild(el('p', { class: 'au-t' }, f.title + '.'));
      row.appendChild(el('p', { class: 'au-s' }, f.evidence + ' — ' + f.move));
      var chips = el('div', { class: 'au-c' });
      f.ps.slice(0, 4).forEach(function (pid) { if (T.P.has(pid)) chips.appendChild(el('button', { class: 'chip', on: { click: function () { T.setLens('p:' + pid); } } }, T.projectName(pid))); });
      if (f.tasks) f.tasks.forEach(function (id) { chips.appendChild(el('button', { class: 'chip', on: { click: function (ev) { T.openTask(id, ev.currentTarget); } } }, 'open task')); });
      row.appendChild(chips);
      sec.appendChild(row);
    });
    host.appendChild(sec);
  };
})();

/* resume: where you were. For coming back after time away, when the memory of what was in flight, and of why,
   has gone soft. Everything here is read from the scan and the board: when you last committed, what moved while you
   were away, what was half done, what was dropped, what each thing is for, and the three smallest moves that pick the
   work back up. Nothing is a verdict on you; it is a map of the loose ends. */
(function () {
  'use strict';
  var T = window.T, G = T.G, S = T.S, SEED = T.SEED, el = T.el;
  var DAY = 864e5;

  function lastOwnDay() { for (var i = G.days.length - 1; i >= 0; i--) if (G.days[i][1] > 0) return G.days[i][0]; return null; }
  function since(dateStr) { return new Date(dateStr + 'T00:00:00').getTime(); }
  function days(ms) { return Math.round(ms / DAY); }
  function catchUp(pid) {
    var cs = (G.recent || []).filter(function (c) { return c.p === pid; }).sort(function (a, b) { return new Date(b.t) - new Date(a.t); });
    var br = (G.changes || []).filter(function (c) { return (c.repos || []).some(function (r) { return r[0] === pid; }); });
    var p = T.P.get(pid), lines = [];
    if (p && p.last) lines.push('Last commit ' + T.dm(p.last) + '.');
    if (cs.length) lines.push(T.plural(cs.length, 'recent commit') + ' in the scan: ' + T.list(cs.slice(0, 3).map(function (c) { return '“' + c.s + '” by ' + c.who; }), 3) + '.');
    if (br.length) lines.push('Working branches: ' + T.list(br.slice(0, 3).map(function (b) { return b.title; }), 3) + '.');
    var open = T.tasks.filter(function (t) { return (t.p === pid || (t.also || []).indexOf(pid) >= 0) && t.status !== 'done'; });
    if (open.length) lines.push('On the board: ' + T.list(open.slice(0, 4).map(function (t) { return t.title + ' (' + t.status + ')'; }), 4) + '.');
    var amb = (SEED.ambitions || {})[pid];
    if (amb) lines.push('Why it exists: ' + amb);
    return lines.join(' ');
  }
  T.catchUp = catchUp;

  function model() {
    var now = Date.now(), lastDay = lastOwnDay(), scanAt = new Date(G.scanned_at).getTime();
    var away = lastDay ? days(now - since(lastDay)) : null, scanAge = days(now - scanAt);
    var agentCommits = 0, reposTouched = {};
    G.days.forEach(function (r) { if (lastDay && r[0] > lastDay) agentCommits += r[2] + r[3] + r[4]; });
    (G.recent || []).forEach(function (c) { if (!lastDay || c.t.slice(0, 10) > lastDay) reposTouched[c.p] = 1; });
    var merged = (G.merged || []).filter(function (m) { return !lastDay || m.date.slice(0, 10) > lastDay; });
    var inFlight = T.tasks.filter(function (t) { return t.status === 'doing' || t.status === 'review'; }).sort(function (a, b) { return (b.status === 'review') - (a.status === 'review') || (b.real ? 1 : 0) - (a.real ? 1 : 0); });
    var branches = (G.changes || []).slice().sort(function (a, b) { return sumC(b) - sumC(a); }).slice(0, 5);
    var prs = G.projects.filter(function (p) { return p.prs_open > 0; }).sort(function (a, b) { return b.prs_open - a.prs_open; }).slice(0, 6);
    var stalled = T.tasks.filter(function (t) { return t.stalled && t.status !== 'done'; });
    var slipped = T.tasks.filter(function (t) { return t.slipped && t.status !== 'done'; });
    var passed = SEED.schedule.filter(function (s) { return new Date(s.at).getTime() < now && !T.isDone(s.id) && (s.send || s.by); }).sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    var pinned = T.notes.filter(function (n) { return n.pin; }).sort(function (a, b) { return new Date(a.at || 0) - new Date(b.at || 0); });
    // the smallest moves that pick things back up
    var picks = [];
    var gates = T.tasks.filter(function (t) { return t.kind === 'gate' && t.owner === 'you' && t.status !== 'done'; });
    gates.forEach(function (g) { g._f = T.frees(g.id); });
    gates.sort(function (a, b) { return b._f - a._f || (b.stalled ? 1 : 0) - (a._f ? 1 : 0); });
    if (gates[0]) picks.push({ k: 'A gate only you can clear', t: gates[0].title, s: T.projectName(gates[0].p) + (gates[0]._f ? ', frees ' + T.plural(gates[0]._f, 'thing') : '') + (gates[0].stalled ? ', waiting ' + gates[0].stalled : ''), id: gates[0].id, p: gates[0].p });
    var upcoming = SEED.schedule.filter(function (s) { return new Date(s.at).getTime() > now && s.send && s.send.some(function (y) { return !y[1] || !T.isDone(y[1]); }); }).sort(function (a, b) { return new Date(a.at) - new Date(b.at); })[0];
    if (upcoming) { var ready = upcoming.send.filter(function (y) { return y[1] && T.isDone(y[1]); }).length; picks.push({ k: 'The nearest date with sends open', t: upcoming.title, s: T.leftShort(upcoming.at) + ', ' + ready + ' of ' + upcoming.send.length + ' ready', id: upcoming.id, p: upcoming.p }); }
    var nearDone = inFlight.filter(function (t) { return t.status === 'review'; })[0] || inFlight[0];
    if (nearDone) picks.push({ k: nearDone.status === 'review' ? 'Closest to done' : 'Was in your hands', t: nearDone.title, s: T.projectName(nearDone.p) + ', ' + nearDone.status + (nearDone.agent && nearDone.agent !== 'you' ? ', by ' + (T.E.get('a:' + nearDone.agent) || {}).name : ''), id: nearDone.id, p: nearDone.p });
    return { lastDay: lastDay, away: away, scanAge: scanAge, scanAt: scanAt, agentCommits: agentCommits, repos: Object.keys(reposTouched).length, merged: merged, inFlight: inFlight, branches: branches, prs: prs,
      stalled: stalled, slipped: slipped, passed: passed, pinned: pinned, picks: picks };
  }
  function sumC(ch) { return (ch.repos || []).reduce(function (a, r) { return a + (r[1] || 0); }, 0); }
  T.resumeModel = model;
  T.resumeSummary = function () {
    var m = model();
    return (m.lastDay ? 'Your last commit in the scan was on ' + T.dm(m.lastDay) + ', ' + T.plural(m.away, 'day') + ' ago. ' : '') +
      'Since then agents made ' + T.plural(m.agentCommits, 'commit') + ' across ' + T.plural(m.repos, 'repo') + ' and ' + T.plural(m.merged.length, 'pull request') + ' merged. ' +
      T.plural(m.inFlight.length, 'task') + ' in flight, ' + T.plural(m.stalled.length, 'gate') + ' stalled, ' + T.plural(m.passed.length, 'date') + ' passed with sends open. ' +
      (m.picks[0] ? 'Start with: ' + m.picks[0].t + '.' : '') + (m.scanAge > 2 ? ' The scan is ' + T.plural(m.scanAge, 'day') + ' old.' : '');
  };

  function row(title, sub, onOpen, right) {
    var b = el('button', { class: 'row', on: { click: onOpen } }, el('i', { class: 'dot-o' }), el('span', null, el('span', { class: 'row-t' }, title), sub ? el('span', { class: 'row-s' }, sub) : null), el('span', { class: 'row-r' }, right || ''));
    return b;
  }
  T.renderResume = function () {
    var host = T.$('#resumeBody');
    if (!host || !T.shown(host)) return;
    var m = model();
    T.clear(host);
    // away
    var away = el('section', { class: 'rs-sec' });
    away.appendChild(el('h3', { class: 'mod-t' }, 'While you were away'));
    var big = el('p', { class: 'rs-big' });
    if (m.lastDay) { big.appendChild(el('b', null, T.plural(m.away, 'day'))); big.appendChild(document.createTextNode(' since your last commit, on ' + T.DAY[new Date(m.lastDay + 'T12:00:00').getDay()] + ' ' + T.dm(m.lastDay) + '.')); }
    else big.appendChild(document.createTextNode('No commit of yours in the scan.'));
    away.appendChild(big);
    away.appendChild(el('p', { class: 'rs-p' }, 'Agents made ' + T.plural(m.agentCommits, 'commit') + ' across ' + T.plural(m.repos, 'repo') + '; ' + T.plural(m.merged.length, 'pull request') + ' merged' +
      (m.merged.length ? ', the last “' + m.merged[0].title + '” in ' + T.projectName(m.merged[0].p) : '') + '. ' +
      'The scan itself is from ' + T.dm(m.scanAt) + (m.scanAge > 2 ? ', ' + T.plural(m.scanAge, 'day') + ' ago; what happened after it is not here yet.' : '.')));
    host.appendChild(away);
    // pick up here
    var pk = el('section', { class: 'rs-sec' });
    pk.appendChild(el('h3', { class: 'mod-t' }, 'Pick up here'));
    m.picks.forEach(function (p) {
      var r = el('div', { class: 'rs-pick' });
      r.appendChild(el('span', { class: 'rs-k' }, p.k));
      r.appendChild(el('button', { class: 'rs-t', on: { click: function (ev) { T.openTask(p.id, ev.currentTarget); } } }, p.t));
      r.appendChild(el('span', { class: 'rs-s' }, p.s));
      r.appendChild(el('button', { class: 'hud-l ask-c', on: { click: function () { T.openAsk('Catch me up on ' + T.projectName(p.p)); } } }, 'catch me up'));
      pk.appendChild(r);
    });
    host.appendChild(pk);
    // in flight
    var fl = el('section', { class: 'rs-sec' });
    fl.appendChild(el('h3', { class: 'mod-t' }, 'In flight', el('span', { class: 'n' }, String(m.inFlight.length))));
    var ul = el('div', { class: 'rows' });
    m.inFlight.forEach(function (t) {
      var who = t.agent === 'you' ? 'you' : (T.E.get('a:' + t.agent) || {}).name || t.agent;
      ul.appendChild(row(t.title, T.projectName(t.p) + ', ' + t.status + ', ' + who + (t.real ? '' : ', example'), function (ev) { T.openTask(t.id, ev.currentTarget); }, t.status));
    });
    fl.appendChild(ul);
    if (m.branches.length) {
      fl.appendChild(el('h4', { class: 'mod-t sub-t' }, 'Working branches', el('span', { class: 'n' }, String((G.changes || []).length))));
      var bl = el('div', { class: 'rows' });
      m.branches.forEach(function (b) {
        bl.appendChild(row(b.title, T.list((b.who || []).slice(0, 2), 2) + ', ' + T.plural((b.repos || []).length, 'repo'), function () { T.setLens('a:' + b.agent); }, T.plural(sumC(b), 'commit')));
      });
      fl.appendChild(bl);
    }
    if (m.prs.length) fl.appendChild(el('p', { class: 'rs-p' }, 'Open pull requests: ' + T.list(m.prs.map(function (p) { return p.name + ' ' + p.prs_open; }), 6) + '.'));
    host.appendChild(fl);
    // dropped
    var dr = el('section', { class: 'rs-sec' });
    dr.appendChild(el('h3', { class: 'mod-t' }, 'Dropped threads', el('span', { class: 'n' }, String(m.stalled.length + m.slipped.length + m.passed.length))));
    var dl = el('div', { class: 'rows' });
    m.passed.forEach(function (s) {
      var ready = (s.send || []).filter(function (y) { return y[1] && T.isDone(y[1]); }).length;
      dl.appendChild(row(s.title, 'passed ' + T.dm(s.at) + (s.send ? ', ' + ready + ' of ' + s.send.length + ' sent' : ''), function (ev) { T.openTask(s.id, ev.currentTarget); }, 'passed'));
    });
    m.stalled.forEach(function (t) { dl.appendChild(row(t.title, T.projectName(t.p) + ', ' + (t.kind === 'gate' ? 'a gate, ' + (t.owner === 'you' ? 'yours' : t.owner) : t.status), function (ev) { T.openTask(t.id, ev.currentTarget); }, t.stalled)); });
    m.slipped.forEach(function (t) { dl.appendChild(row(t.title, T.projectName(t.p) + ', slipped ' + t.slipped, function (ev) { T.openTask(t.id, ev.currentTarget); }, t.status)); });
    dr.appendChild(dl);
    if (m.pinned.length) {
      dr.appendChild(el('h4', { class: 'mod-t sub-t' }, 'Pinned notes'));
      var nl = el('div', { class: 'rows' });
      m.pinned.forEach(function (n) { nl.appendChild(row(n.text, (n.tag || 'idea') + (n.at ? ', written ' + T.dm(n.at) : ''), function () { if (S.mode !== 'pano') T.setView('canopy'); setTimeout(function () { T.noteTools(n, T.noteScreen(n)); }, 120); }, n.at ? T.plural(days(Date.now() - new Date(n.at).getTime()), 'day') : '')); });
      dr.appendChild(nl);
    }
    host.appendChild(dr);
    // why
    var why = el('section', { class: 'rs-sec' });
    why.appendChild(el('h3', { class: 'mod-t' }, 'What each thing is for'));
    var touched = {};
    m.inFlight.concat(m.stalled, m.slipped).forEach(function (t) { touched[t.p] = 1; (t.also || []).forEach(function (p) { touched[p] = 1; }); });
    m.passed.forEach(function (s) { touched[s.p] = 1; });
    var wl = el('div', { class: 'rs-why' });
    G.projects.forEach(function (p) {
      var a = (SEED.ambitions || {})[p.id];
      if (!a || !(touched[p.id] || p.state === 'active' && T.recentCommits(p.id) > 0)) return;
      wl.appendChild(el('button', { class: 'rs-w', on: { click: function () { T.setLens('p:' + p.id); } } }, el('b', null, p.name), el('span', null, a)));
    });
    why.appendChild(wl);
    why.appendChild(el('p', { class: 'rs-p quiet' }, 'From the constellation registry, in your own words. Everything else that is yours to pick up is on the board and in Releases.'));
    host.appendChild(why);
    if (T.renderAudit) T.renderAudit(host);
  };
})();

/* Making the page yours: the first-run sheet (load your own scan and content, name your GitHub account), "Where each project
   runs" (a platform editor that overrides what a scan can infer), and going back to the built-in data. Pure helpers are
   exported for node. */
(function () {
  'use strict';

  // a graph file is `window.TRACKER_GRAPH = {...};` (build_data.py) or plain JSON
  function parseGraph(text) {
    var t = String(text).replace(/^\s*(?:window\.TRACKER_GRAPH\s*=\s*)?/, '').replace(/;\s*$/, '');
    try { var g = JSON.parse(t); } catch (e) { return { err: 'That file is not JSON, or a graph.js from scan/build_data.py.' }; }
    if (!g || !Array.isArray(g.projects) || !Array.isArray(g.clusters)) return { err: 'That does not look like a graph: it has no projects and clusters.' };
    return { graph: g };
  }
  function parseSeed(text) {
    if (/^\s*(?:\/\/|window\.|var |const )/.test(text)) return { err: 'That is a seed.js, which is code. Turn it into JSON first: node scan/tojson.js seed.js > seed.json' };
    try { var s = JSON.parse(text); } catch (e) { return { err: 'That file is not JSON.' }; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { err: 'That does not look like a seed.' };
    return { seed: s };
  }
  // the content of a workspace that has a scan but no notes of its own: the built-in seed's shape, with none of its content
  function emptySeed(seed) {
    var s = JSON.parse(JSON.stringify(seed || {}));
    ['tasks', 'schedule', 'undated', 'notes', 'chains', 'completion', 'blocks', 'targets'].forEach(function (k) { s[k] = []; });
    ['ambitions', 'aliases', 'pages', 'facts', 'platforms', 'platformsNot'].forEach(function (k) { s[k] = {}; });
    s.throughput = { opened: [], closed: [], cycle: (seed && seed.throughput && seed.throughput.cycle) || 0 };
    s.sounds = (s.sounds || []).map(function (x) { x.n = 0; x.median = 0; return x; });
    s.earlier = ''; s.repoOwner = '';
    return s;
  }
  var core = { parseGraph: parseGraph, parseSeed: parseSeed, emptySeed: emptySeed };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  var T = window.T, el = T.el, G = T.G, SEED = T.SEED, BUILD = window.ORRERY_BUILD || {};
  var sheet = null;

  T.sheetOpen = function () { return !!sheet; };
  T.repoOwner = function () { return T.store.get('repoOwner', '') || (SEED && SEED.repoOwner) || ''; };

  function closeSheet(done) {
    if (!sheet) return;
    var s = sheet; sheet = null; s.remove(); document.documentElement.classList.remove('setting');
    if (done) done();
  }
  function openSheet(title, kids, onClose) {
    closeSheet();
    var box = el('div', { class: 'sheet ws', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    var inn = el('div', { class: 'sheet-in ws-in' });
    kids.forEach(function (k) { inn.appendChild(k); });
    box.appendChild(inn); document.body.appendChild(box); sheet = box;
    box.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); closeSheet(onClose); } });
    box.addEventListener('mousedown', function (ev) { if (ev.target === box) closeSheet(onClose); });
    var f = box.querySelector('button, input'); if (f) f.focus();
    return box;
  }
  function readText(file) { return file.text ? file.text() : new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsText(file); }); }

  T.userDataActive = function () { return !!window.ORRERY_USER; };
  T.userDataClear = function () { T.store.del('userdata'); location.reload(); };
  // files: a graph (required) and optionally a seed; owner: the GitHub account the links point at
  T.userDataLoad = function (files, owner, cb) {
    var list = Array.prototype.slice.call(files || []), graph = null, seed = null, names = [], err = '';
    Promise.all(list.map(function (f) { return readText(f).then(function (t) {
      var g = parseGraph(t);
      if (g.graph && !graph) { graph = g.graph; names.push(f.name); return; }
      var s = parseSeed(t);
      if (s.seed && s.seed.tasks && !seed) { seed = s.seed; names.push(f.name); return; }
      err = err || (g.err && s.err ? (/graph|projects/.test(f.name) ? g.err : s.err) : '') || g.err;
    }); })).then(function () {
      if (!graph) return cb(err || 'No graph in those files. It is the graph.js that scan/build_data.py writes.');
      var finalSeed = seed || emptySeed(SEED);
      if (owner) finalSeed.repoOwner = owner;
      try { localStorage.setItem('tracker.userdata', JSON.stringify({ graph: graph, seed: finalSeed, at: new Date().toISOString(), files: names })); }
      catch (e) { return cb('This browser would not keep that much (its storage is full or blocked).'); }
      if (owner) T.store.set('repoOwner', owner);
      cb(null); location.reload();
    });
  };

  // ------------------------------------------------------------------ the first-run sheet
  function welcome() {
    var g = null, s = null, msg = el('p', { class: 'ws-msg', role: 'status' });
    var gIn = el('input', { type: 'file', accept: '.js,.json,application/json', multiple: true, 'aria-label': 'Your graph.js, and optionally your seed.json' });
    var owner = el('input', { type: 'text', class: 'ws-text', placeholder: 'your-github-name', 'aria-label': 'Your GitHub account name', value: T.repoOwner() });
    var go = el('button', { class: 'ws-btn ws-main', type: 'button', on: { click: function () {
      if (!gIn.files.length) { msg.textContent = 'Choose your graph.js first.'; return; }
      msg.textContent = 'Reading…';
      T.userDataLoad(gIn.files, owner.value.trim().replace(/[^A-Za-z0-9-]/g, ''), function (e) { if (e) msg.textContent = e; });
    } } }, 'Use my workspace');
    var step = function (n, head, body) { return el('li', null, el('b', null, head), body); };
    var code = function (t) { return el('code', { class: 'ws-code' }, t); };
    openSheet('Welcome to Orrery', [
      el('h2', null, 'This is a sample workspace'),
      el('p', null, 'Every name here is made up; the numbers and shapes are real. Orrery shows your own repos, tasks and notes the same way, and it does it all in this browser: nothing is uploaded, and nothing phones home. Load yours in a few minutes, no rebuild needed.'),
      el('h3', null, 'Bring your own'),
      el('ol', { class: 'ws-steps' },
        step(1, 'Scan your repos', el('span', null, ' with git alone, no token: ', code('python3 scan/scan.py cache scan.json owner/repo owner/repo'), ' then ', code('python3 scan/prs.py cache scan.json prs.json'), ' then ', code('python3 scan/build_data.py scan.json prs.json graph.js'), '. Set ', code('ORRERY_ME'), ' to your name or email so your commits count as yours.')),
        step(2, 'Your notes and tasks (optional)', el('span', null, ' start empty, or turn a seed.js into JSON with ', code('node scan/tojson.js seed.js > seed.json'), '.')),
        step(3, 'Load them here', el('span', null, ' graph.js, and seed.json if you have one. They stay in this browser until you choose “Back to the built-in data” in Settings.'))),
      el('div', { class: 'ws-form' },
        el('label', { class: 'ws-l' }, 'Your files', gIn),
        el('label', { class: 'ws-l' }, 'Your GitHub name, for links', owner),
        el('div', { class: 'ws-row' }, go, el('button', { class: 'ws-btn', type: 'button', on: { click: function () { T.store.set('welcomeSeen', true); closeSheet(); } } }, 'Keep exploring the sample'))),
      msg,
      el('p', { class: 'cap' }, 'Reopen this from Settings > Data > Load my workspace.')
    ], function () { T.store.set('welcomeSeen', true); });
  }
  T.openWelcome = welcome;

  // ------------------------------------------------------------------ where each project runs
  T.openRunsOn = function () {
    var dirty = false, set = T.store.get('platforms', {}) || {}, list = el('div', { class: 'ws-list' });
    function paint() {
      T.clear(list);
      G.projects.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (p) {
        var inferred = (T.platformsInferred || {})[p.id] || [], cur = Array.isArray(set[p.id]) ? set[p.id] : inferred;
        var row = el('div', { class: 'ws-prow' }, el('b', { class: 'ws-pn' }, p.name), el('span', { class: 'ws-ps cap' }, p.repo || ''));
        var chips = el('div', { class: 'ws-chips', role: 'group', 'aria-label': 'Where ' + p.name + ' runs' });
        T.PLATFORMS.forEach(function (f) {
          var on = cur.indexOf(f.id) >= 0, read = inferred.indexOf(f.id) >= 0;
          chips.appendChild(el('button', { type: 'button', class: 'ws-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', title: f.rule,
            on: { click: function () {
              var next = cur.filter(function (x) { return x !== f.id; }); if (!on) next.push(f.id);
              var same = next.length === inferred.length && next.every(function (x) { return inferred.indexOf(x) >= 0; });
              if (same) delete set[p.id]; else set[p.id] = next;
              T.store.set('platforms', set); dirty = true; paint();
            } } }, (on ? '✓ ' : '') + f.name + (read ? ' · read' : on ? ' · yours' : '')));
        });
        row.appendChild(chips); list.appendChild(row);
      });
    }
    paint();
    var done = function () { closeSheet(function () { if (dirty) { T.toast('Saved. Redrawing the ring.'); setTimeout(function () { location.reload(); }, 400); } }); };
    openSheet('Where each project runs', [
      el('h2', null, 'Where each project runs'),
      el('p', null, 'Orrery reads this from what each repo is built with. A scan cannot see everything: a Kotlin-free repo that still ships to an Android phone, a tool for one device. Tick what is true. “read” marks what the scan found; “yours” is what you added or kept. Your choice wins over the scan and is kept in this browser.'),
      list,
      el('div', { class: 'ws-row' }, el('button', { class: 'ws-btn ws-main', type: 'button', on: { click: done } }, 'Done'),
        el('button', { class: 'ws-btn', type: 'button', on: { click: function () { set = {}; T.store.set('platforms', set); dirty = true; paint(); } } }, 'Back to what the scan read'))
    ], function () { if (dirty) setTimeout(function () { location.reload(); }, 200); });
  };

  T.initWorkspace = function () {
    if (BUILD.sample && !T.userDataActive() && !T.store.get('welcomeSeen', false) && !T.isVisitor()) setTimeout(welcome, 600);
  };
})();

/* app: layout mode, views, the lens picker, keys, the clock, and care for the OLED panel. Settings live in settings.js. */
(function () {
  'use strict';
  var T = window.T, S = T.S, E = T.E, el = T.el;
  var app = T.$('#app');
  var VIEWS = [['canopy', 'Canopy'], ['dial', 'Dial'], ['resume', 'Resume'], ['today', 'Today'], ['board', 'Board'], ['crew', 'Crew'], ['time', 'Time'], ['chains', 'Chains'], ['releases', 'Releases']];
  var SHEETS = { chains: ['#m-deps', '#chainsBtn'], releases: ['#m-rel', '#relBtn'], resume: ['#m-resume', '#resumeBtn'] };
  var LAYERS = [['n', 'Kinds of work'], ['a', 'Agents'], ['h', 'When'], ['f', 'Platforms'], ['l', 'Languages'], ['t', 'Libraries'], ['s', 'Shared']];
  function known(v) { return VIEWS.some(function (x) { return x[0] === v; }); }
  function shown(node) { return !!node && node.getClientRects().length > 0; }
  T.shown = shown;

  // ---- layout mode: the ultrawide is a cockpit with everything at once; everything else gets one view at a time
  // the whole interface scales with one number, the type with another; both yours, both quick (keys and Settings)
  var UI = T.ui = { scale: T.store.get('uiScale', 1), text: T.store.get('textScale', 1) };
  T.setUiScale = function (v) { UI.scale = Math.max(0.6, Math.min(1.8, Math.round(v * 20) / 20)); T.store.set('uiScale', UI.scale); setMode(); measureTop(); renderSized(); T.emit('scale'); if (T.sfx) T.sfx('tick'); };
  T.setTextScale = function (v) { UI.text = Math.max(0.75, Math.min(1.5, Math.round(v * 20) / 20)); T.store.set('textScale', UI.text); document.documentElement.style.setProperty('--tx', String(UI.text)); measureTop(); renderSized(); T.emit('scale'); if (T.sfx) T.sfx('tick'); };
  function setMode() {
    var w = window.innerWidth, h = window.innerHeight;
    // the panorama holds from the full G9 down to a window still wide enough for both wings beside the chord
    var mode = ((w / h >= 2.5 && w >= 1900) || (w >= 2300 && w / h >= 1.85)) ? 'pano' : (w >= 760 ? 'split' : 'stack');
    var root = document.documentElement;
    root.style.setProperty('--tx', String(UI.text));
    if (mode === 'pano') {
      // the wings take what the chord does not need: the ring is sized by height, so a narrower panorama gives the wings more
      var ring = Math.min(h * 1.05, w * 0.4), wing = Math.max(0.25, Math.min(0.34, (w - ring) / 2 / w));
      root.style.setProperty('--wing', (wing * 100).toFixed(1) + 'vw');
      root.style.fontSize = (Math.max(11, Math.min(w / 274, h / 77)) * UI.scale).toFixed(2) + 'px';
      document.body.style.overflow = 'hidden';
    } else {
      root.style.fontSize = UI.scale === 1 ? '' : (16 * UI.scale).toFixed(2) + 'px';
      document.body.style.overflow = '';
      app.style.transform = '';
      app.classList.remove('idle');
    }
    var changed = mode !== S.mode;
    S.mode = mode;
    app.setAttribute('data-mode', mode);
    if (changed) T.emit('mode', mode);
    return changed;
  }
  // on tablet and phone the canopy fills the screen under the top strip
  function measureTop() {
    if (S.mode === 'pano') { app.style.removeProperty('--top-h'); return; }
    // the header's bottom edge, which already sits below a phone's safe-area inset
    app.style.setProperty('--top-h', Math.round(T.$('#top').getBoundingClientRect().bottom) + 'px');
  }
  function setView(v, quiet) {
    if (!known(v)) v = 'canopy';
    if (S.mode === 'pano' && SHEETS[v]) { openSheet(v, true); return; }
    if (S.view !== v && T.sfx && !quiet) T.sfx('select');
    S.view = v;
    app.setAttribute('data-view', v);
    T.$$('#tabs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); });
    T.$$('#dock button').forEach(function (b) { b.setAttribute('aria-current', String(b.getAttribute('data-v') === v)); });
    T.store.set('view', v);
    T.emit('view', v);
    if (!quiet) { window.scrollTo(0, 0); measureTop(); renderSized(); }
  }
  T.setView = setView;

  function renderSized() {
    T.canopySize(); if (T.beamResize) T.beamResize(); T.renderToday(); T.renderBoard(); T.renderDeps(); T.renderHorizon(); T.renderHud();
    T.renderAgents(); T.renderVitals(); T.renderSignal(); T.renderDial(); T.renderReleases(); T.renderResume(); if (T.renderCamera) T.renderCamera();
  }
  function renderAll() {
    T.renderToday(); T.renderNotes(); T.renderBoard(); T.renderDeps(); T.renderHorizon(); T.renderHud();
    T.renderAgents(); T.renderVitals(); T.renderSignal(); T.renderFocus(); T.renderReleases(); T.renderResume();
  }

  // ---- the sheets: chains, releases and resume lie over the canopy on the ultrawide, and are views elsewhere
  function openSheet(name, open) {
    if (S.mode !== 'pano') { setView(name); return; }
    var d = T.$(SHEETS[name][0]);
    if (open == null) open = d.getAttribute('data-open') !== '1';
    Object.keys(SHEETS).forEach(function (k) { if (k !== name) { T.$(SHEETS[k][0]).setAttribute('data-open', '0'); T.$(SHEETS[k][1]).setAttribute('aria-pressed', 'false'); } });
    d.setAttribute('data-open', open ? '1' : '0');
    T.$(SHEETS[name][1]).setAttribute('aria-pressed', String(open));
    if (T.sfx) T.sfx(open ? 'open' : 'close');
    if (open) { if (name === 'chains') T.renderDeps(); if (name === 'releases') T.renderReleases(); if (name === 'resume') T.renderResume(); }
  }
  function sheetOpen() { return Object.keys(SHEETS).filter(function (k) { return T.$(SHEETS[k][0]).getAttribute('data-open') === '1'; })[0] || null; }
  function openChains(open) { openSheet('chains', open); }
  T.openChains = openChains;
  T.openSheet = openSheet;

  // ---- controls along the top
  function buildControls() {
    var tabs = T.$('#tabs'), dock = T.$('#dock'), ly = T.$('#layers');
    VIEWS.forEach(function (v) {
      tabs.appendChild(el('button', { data: { v: v[0] }, 'aria-pressed': 'false', on: { click: function () { setView(v[0]); } } }, v[1]));
      dock.appendChild(el('button', { data: { v: v[0] }, on: { click: function () { setView(v[0]); } } }, v[1]));
    });
    LAYERS.forEach(function (o) {
      ly.appendChild(el('button', { 'aria-pressed': String(!!S.layers[o[0]]), title: 'Show ' + o[1].toLowerCase() + ' on the chord', on: { click: function (ev) {
        S.layers[o[0]] = !S.layers[o[0]];
        ev.currentTarget.setAttribute('aria-pressed', String(S.layers[o[0]]));
        var le = S.lens && E.get(S.lens);
        if (le && le.band === o[0] && !S.layers[o[0]]) T.setLens(null);
        T.store.set('layers', S.layers);
        T.canopyLayout();
      } } }, o[1]));
    });
  }

  // ---- lens readout and picker
  function paintLens() {
    var e = S.lens && E.get(S.lens), btn = T.$('#lensBtn');
    T.$('#lensV').textContent = e ? e.name : 'All work';
    btn.setAttribute('data-on', e ? '1' : '0');
    T.$('#lensX').hidden = !e;
  }
  function openPicker() {
    T.openPop(T.$('#lensBtn'), function (pop) {
      var input = el('input', { type: 'text', placeholder: 'Find a project, library, agent', 'aria-label': 'Find a lens', id: 'lensFind' });
      pop.appendChild(input);
      var body = el('div');
      pop.appendChild(body);
      function draw(q) {
        T.clear(body);
        q = (q || '').toLowerCase();
        var groups = [['Groups', 'c'], ['Projects', 'p'], ['Agents', 'a'], ['Platforms', 'f'], ['Kinds of work', 'n'], ['Languages', 'l'], ['Libraries and tools', 't'], ['Shared', 's']];
        groups.forEach(function (g) {
          var seg = el('div', { class: 'seg' }), n = 0;
          E.forEach(function (e) {
            if (e.band !== g[1] || (q && e.name.toLowerCase().indexOf(q) < 0)) return;
            n++;
            seg.appendChild(el('button', { class: 'chip', 'aria-pressed': String(S.lens === e.id), on: { click: function () { T.closePop(); T.setLens(e.id); } } }, e.name));
          });
          if (n) { body.appendChild(el('span', { class: 'mod-t' }, g[0])); body.appendChild(seg); }
        });
        if (!body.children.length) body.appendChild(el('p', { class: 'empty' }, 'Nothing matches.'));
      }
      draw('');
      input.addEventListener('input', function () { draw(input.value); });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { var first = body.querySelector('.chip'); if (first) first.click(); }
        if (ev.key === 'Escape') T.closePop();
      });
      if (S.mode !== 'stack') setTimeout(function () { input.focus(); }, 30);
    });
  }
  T.openLensPicker = openPicker;

  // ---- flat or in depth: the same canopy, face on by default
  function setDepth(on) {
    T.canopySet('depth', on);
    paintDepth();
  }
  function paintDepth() { T.$('#depthBtn').setAttribute('aria-pressed', String(T.canopyDepth())); }
  T.setDepth = setDepth;

  // ---- the OLED panel: nothing bright sits still, and the instruments rest when you do
  var SHIFT = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], shiftI = 0;
  function pixelShift(reset) {
    if (reset === true || S.mode !== 'pano' || !T.canopy.drift) { shiftI = 0; app.style.transform = ''; return; }
    shiftI = (shiftI + 1) % SHIFT.length;
    app.style.transform = 'translate(' + SHIFT[shiftI][0] * 2 + 'px,' + SHIFT[shiftI][1] * 2 + 'px)';
  }
  T.pixelShift = pixelShift;
  var idleT = 0, lastWake = 0;
  // stepping away from the ultrawide: it leans back into the sky, or only dims, as you chose in Settings
  function wake() {
    var now = Date.now();
    if (app.classList.contains('idle')) app.classList.remove('idle');
    if (T.leanBackAuto && T.leanBackAuto()) T.leanIn(true);
    if (now - lastWake < 1000) return;
    lastWake = now;
    clearTimeout(idleT);
    idleT = setTimeout(function () {
      if (S.mode !== 'pano' || (T.settingsOpen && T.settingsOpen())) return;
      if (T.store.get('away', 'sky') === 'sky' && !T.isLeanBack() && !T.askOpen()) { if (T.yearOpen && T.yearOpen()) T.closeYear(); T.leanBack(true); }
      else app.classList.add('idle');
    }, 5 * 60 * 1000);
  }

  // ---- clock: one timer drives every countdown on the page
  function tickClock() {
    var d = new Date();
    T.$('#clock').textContent = T.DAY[d.getDay()].slice(0, 3) + ' ' + T.dm(d) + '  ' + T.hm(d);
    T.$('#dayT').textContent = T.hm(d) + ' your time';
    T.$$('.cd[data-at]').forEach(function (e) { if (shown(e)) T.tick(e); });
  }

  function newNoteCentre() {
    if (S.mode !== 'pano' && S.view !== 'canopy') setView('canopy');
    var r = T.$('#canopy').getBoundingClientRect();
    T.newNoteAtScreen(r.width / 2, r.height * 0.4, true);
  }

  // ---- wiring
  function init() {
    var sl = T.store.get('layers', null);
    if (sl) Object.keys(S.layers).forEach(function (k) { if (k in sl) S.layers[k] = !!sl[k]; });
    setMode();
    buildControls();
    T.initBoard();
    T.initNotes();
    var hash = (location.hash || '').replace('#', ''), saved = T.store.get('view', 'canopy');
    setView(known(hash) ? hash : known(saved) ? saved : 'canopy', true);
    measureTop();
    T.initLook();
    T.initCanopy();
    T.initAsk();
    T.initSky();
    T.initYear();
    if (T.initDial) T.initDial();
    if (T.initWidgets) T.initWidgets();
    if (T.initUsage) T.initUsage();
    if (T.initRecall) T.initRecall();
    if (T.initDesk) T.initDesk();
    if (T.initMap) T.initMap();
    if (T.initBridge) T.initBridge();
    if (T.initWorkspace) T.initWorkspace();
    T.initBody();
    T.initSettings();
    // the explanations that wait behind an info mark
    T.$$('.info-at[data-info]').forEach(function (at) { at.parentNode.replaceChild(T.info(at.getAttribute('data-info'), at.getAttribute('data-label')), at); });
    renderAll();
    paintLens();
    // a phone opens on the sky the first time; after that, wherever you left it
    if (!known(hash) && T.store.get('lean', S.mode === 'stack' ? 'back' : 'in') === 'back') T.leanBack(false);
    tickClock();
    setInterval(tickClock, 1000);
    setInterval(function () { T.renderToday(); T.renderHorizon(); T.renderHud(); T.renderDial(); T.renderAgents(); T.canopyRedraw(); }, 5 * 60 * 1000);
    setInterval(pixelShift, 3 * 60 * 1000);

    T.on('lens', function () { if (T.sfx) T.sfx(S.lens ? 'select' : 'back'); paintLens(); T.renderToday(); T.renderBoard(); T.renderDeps(); T.renderHorizon(); T.renderHud(); T.renderAgents(); T.renderVitals(); T.renderNotes(); });
    T.on('tasks', function () { T.renderBoard(); T.renderToday(); T.renderDeps(); T.renderHorizon(); T.renderHud(); T.renderAgents(); });
    T.on('checkin', function () { if (T.sfx) T.sfx('tick'); });
    T.on('activity', function () { if (T.sfx) T.sfx('done'); });

    T.$('#lensBtn').addEventListener('click', openPicker);
    T.$('#lensX').addEventListener('click', function () { T.setLens(null); });
    T.$('#chainsBtn').addEventListener('click', function () { openChains(); });
    T.$('#relBtn').addEventListener('click', function () { openSheet('releases'); });
    T.$('#resumeBtn').addEventListener('click', function () { openSheet('resume'); });
    T.$('#relX').addEventListener('click', function () { openSheet('releases', false); });
    T.$('#resumeX').addEventListener('click', function () { openSheet('resume', false); });
    T.$('#depthBtn').addEventListener('click', function () { setDepth(!T.canopyDepth()); });
    paintDepth();
    T.$('#depsX').addEventListener('click', function () { openChains(false); });
    T.$('#fab').addEventListener('click', function () { T.openAsk(''); });
    T.$('#askBtn').addEventListener('click', function () { T.openAsk(''); });
    T.$('#leanBtn').addEventListener('click', function () { T.leanBack(false); });
    T.$('#setBtn').addEventListener('click', function () { T.openSettings(); });
    T.$('#yearBtn').addEventListener('click', function () { if (T.yearOpen()) T.closeYear(); else T.openYear(); });
    T.$('#bpClose').addEventListener('click', function () { T.$('#blueprint').hidden = true; });
    T.$('#blueprint').addEventListener('click', function (ev) { if (ev.target.id === 'blueprint') ev.currentTarget.hidden = true; });
    T.$('#fsBtn').addEventListener('click', function () {
      var d = document, r = d.documentElement;
      try {
        if (d.fullscreenElement) d.exitFullscreen();
        else if (r.requestFullscreen) r.requestFullscreen().catch(function () { T.toast('Full screen is not available here. Open the page in its own tab.'); });
        else T.toast('Full screen is not available here.');
      } catch (e) { T.toast('Full screen is not available here.'); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.target && ev.target.isContentEditable) return;
      var tag = (ev.target.tagName || '').toLowerCase();
      // ask, from anywhere
      if (T.settingsOpen() || (T.sheetOpen && T.sheetOpen())) return;
      if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && (ev.key === 'k' || ev.key === 'K')) { if (T.isVisitor()) return; ev.preventDefault(); if (T.askOpen()) T.closeAsk(); else T.openAsk(''); return; }
      if (T.bodyOpen && T.bodyOpen()) { if (ev.key === 'Escape' || ev.key === 'b' || ev.key === 'B') { ev.preventDefault(); T.closeBody(); } return; }
      if (T.askOpen() || T.yearOpen() || (T.mapOpen && T.mapOpen())) return;
      // leaning back: start typing to ask; Escape or Enter leans in
      if (T.isLeanBack()) {
        if (T.leanBackAuto()) { T.leanIn(true); return; }
        if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
        if (T.isVisitor()) { if (ev.key === 'Escape') { ev.preventDefault(); T.leanIn(); } return; }   // a visitor has nothing to ask
        if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); T.leanIn(); return; }
        if (ev.key === ' ') { ev.preventDefault(); T.openAsk(''); return; }
        if (ev.key.length === 1) { ev.preventDefault(); T.openAsk(ev.key); }
        return;
      }
      if (ev.key === 'Escape') {
        if (!T.$('#blueprint').hidden) { T.$('#blueprint').hidden = true; return; }
        if (T.closeNoteUi()) return;
        T.closePop();
        if (tag === 'input') { ev.target.blur(); return; }
        if (S.mode === 'pano' && sheetOpen()) { openSheet(sheetOpen(), false); return; }
        if (S.lens) T.setLens(null);
        return;
      }
      if (tag === 'input' || tag === 'textarea' || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
      if (k === '/') { ev.preventDefault(); T.openAsk(''); }
      else if (k === 'l') { T.leanBack(false); }
      else if (k === 'n') { ev.preventDefault(); newNoteCentre(); }
      else if (k === 'f') { T.toggleFocus(); }
      else if (k === 'c') { openChains(); }
      else if (k === 'p') { openSheet('releases'); }
      else if (k === 'r') { openSheet('resume'); }
      else if (k === 'h') { T.canopyHome(); }
      else if (k === 'd') { setDepth(!T.canopyDepth()); T.toast(T.canopyDepth() ? 'Depth: the orrery and the flight path. D again for flat.' : 'Flat: the chord, face on.'); }
      else if (k === 'y') { T.openYear(); }
      else if (k === 'b') { T.openBody(); }
      else if (k === '=' || k === '+') { T.setUiScale(UI.scale + 0.05); T.toast('Scale ' + Math.round(UI.scale * 100) + '%'); }
      else if (k === '-' || k === '_') { T.setUiScale(UI.scale - 0.05); T.toast('Scale ' + Math.round(UI.scale * 100) + '%'); }
      else if (k === '0' && ev.shiftKey) { T.setUiScale(1); T.setTextScale(1); T.toast('Scale and text back to 100%'); }
      else if (k === ',') { ev.preventDefault(); T.openSettings(); }
    });
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (e) { window.addEventListener(e, wake, { passive: true }); });
    wake();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { setMode(); measureTop(); renderSized(); }, 140);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureTop(); T.canopySize(); T.renderDeps(); T.renderBoard(); });
  }
  init();
})();

