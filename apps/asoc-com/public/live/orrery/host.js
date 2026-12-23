// Between the page and Orrery's own code. The app's file (app.js) stays as it is.
// 1. The sample workspace was scanned on 6 October 2026, so the frame's calendar starts the next morning and runs on from there.
// 2. The public sample still had a few real branch and commit names in it; they are replaced before the app reads them.
// 3. The page around the frame can ask for a view, a lens, a place in it, or the whole app (onset below).
(function () {
  var R = Date, off = R.UTC(2026, 9, 7, 3, 10) - R.now();
  window.Date = class extends R { constructor() { if (arguments.length) super(...arguments); else super(R.now() + off); } static now() { return R.now() + off; } };
  var WORDS = /alloy|bocal|crocodyl|ebbflow|fonebrew|fylz|nooz|runout|typewright|gearvr|mw75|artstudio|csapp|madhav|baliga|clackpad|foto xplorr|android-ide[a-z-]*/gi, seen = {}, n = 0;
  function word(w) { w = w.toLowerCase(); return seen[w] || (seen[w] = 'x' + (++n)); }
  function clean(o) { if (typeof o === 'string') return o.replace(WORDS, word); if (Array.isArray(o)) return o.map(clean); if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { r[clean(k)] = clean(o[k]); }); return r; } return o; }
  var DID = ['Fix the build', 'Tidy the settings page', 'Add a test for the empty list', 'Update the notes', 'Move the shared part out', 'Make the first screen load faster'];
  function graph(g) {
    if (!g || !g.projects) return g; g = clean(g); var ps = g.projects;
    (g.moves || []).forEach(function (m, i) { m.ps = m.ps.map(function (_, k) { return ps[(k + i * 3) % 24].id; }); m.title = m.ps.length > 1 ? 'One change across ' + m.ps.length + ' projects' : 'A change in ' + ps[(i * 3) % 24].name; m.sub = DID[i % 6]; m.branch = 'work/' + (i + 1); });
    (g.recent || []).forEach(function (c, i) { c.s = DID[i % 6]; c.ref = 'work/' + (i % 9 + 1); }); return g;
  }
  var page = /[?&]page/.test(location.search), narrow = innerWidth < 760, G0, S0;
  Object.defineProperty(window, 'TRACKER_GRAPH', { configurable: true, get: function () { return G0; }, set: function (v) { G0 = graph(v); } });
  Object.defineProperty(window, 'TRACKER_SEED', { configurable: true, get: function () { return S0; }, set: function (v) { v = clean(v); if (v && v.notes) v.notes = page ? [] : narrow ? v.notes.slice(0, 2) : v.notes; S0 = v; } });
  if (page) document.documentElement.classList.add('bare');
  document.head.insertAdjacentHTML('beforeend', '<style>' +
    'html.bare :is(#top,.dock,.fab,.hud-bottom,.year-h,.year-f,#skyBar .sky-r,.sky-key,.torch,.toasts,.toast){display:none!important}' +
    'html.bare{overflow:hidden!important}html.bare body{overflow:visible!important}html.bare .canopy{top:0!important;bottom:0!important}html.bare #app{padding-top:0!important;min-height:0}' +
    'html.quiet :is(#skyBar,#skyCard){visibility:hidden}html.bare .deps-sum .hud-l{display:none}html.bare #app:not([data-view=canopy]){padding-top:1.4rem!important;padding-bottom:9rem!important}</style>');

  // ---- what the page asks for
  var want = null, u = 0, tick = 0, sfx = null, root = document.documentElement;
  function bare(on) {
    root.classList.toggle('bare', on); if (T.sfx && !sfx) sfx = T.sfx; if (sfx) T.sfx = on ? function () {} : sfx; if (!on) T.setUiScale(1);
    if (!on) { root.classList.remove('quiet'); if (T.isLeanBack()) T.leanIn(true); if (T.yearOpen()) T.closeYear(); T.setView('canopy'); }
    dispatchEvent(new Event('resize'));
  }
  function at(list) { return list[Math.min(list.length - 1, Math.floor(u * list.length))]; }
  function lens(id) { if ((T.S.lens || null) !== (id || null)) T.setLens(id || null); }
  function star(key) { var cv = document.getElementById('cvSky'), p = key && T.skyProbe().filter(function (x) { return x.key === key; })[0]; cv.dispatchEvent(p ? move(p.x, p.y) : new PointerEvent('pointerleave')); }
  function move(x, y) { return new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true }); }
  var lit = '', risen = false;
  // while the page is telling the story, nothing rises on its own (the sky's timer starts with the last scene)
  function quietly(on, f) { var st = window.setTimeout; if (on) window.setTimeout = function (g, ms) { return ms === 1600 || ms === 0 ? 0 : st.apply(window, arguments); }; try { f(); } finally { window.setTimeout = st; } }
  function apply() {
    var w = want; if (!w || !window.T || !T.setView) return;
    root.classList.toggle('quiet', !!w.quiet); if (w.scale && T.ui.scale !== w.scale) T.setUiScale(w.scale);
    if (w.sky) { if (T.yearOpen()) T.closeYear(); if (!T.isLeanBack()) { lit = ''; quietly(!!w.quiet, function () { T.leanBack(false); }); risen = !w.quiet; } else if (!w.quiet && !risen) { risen = true; T.skyNext(); } }
    else { if (T.isLeanBack()) T.leanIn(true); if (w.year) { if (!T.yearOpen()) T.openYear(); } else { if (T.yearOpen()) T.closeYear(); if (T.S.view !== w.view) T.setView(w.view, false); if (T.canopyDepth() !== !!w.depth) T.setDepth(!!w.depth); } if (!w.lens) lens(null); }
    part();
  }
  function part() {
    var w = want; if (!w) return;
    if (w.lens && !w.sky) lens(at(w.lens));
    if (w.sky) { var k = w.lit ? at(w.lit) : null; if (k !== lit) { lit = k; star(k); } }
    if (w.depth) { T.canopy.yawT = (w.turn || [0, 0])[0] + ((w.turn || [0, 0])[1] - (w.turn || [0, 0])[0]) * u; T.canopyRedraw(); }
    if (w.year) { var g = T.yearProbe().GE; if (g) { g.state.yaw = .4 + u * 2.4; lens(w.lens ? at(w.lens) : null); if (matchMedia('(prefers-reduced-motion: reduce)').matches) T.emit('plan'); } }
    if (w.view && w.view !== 'canopy') { var d = document.scrollingElement || root; var a = w.to && document.querySelector(w.to), y0 = a ? Math.max(0, a.getBoundingClientRect().top + d.scrollTop - 14) : 0; scrollTo(0, y0 + Math.max(0, Math.min(w.run || 1e5, d.scrollHeight - innerHeight - y0)) * u); }
    if (w.says) { var e = lens2(w); if (e !== tick) { tick = e; tell({ on: e }); } }
  }
  function lens2(w) { return at(w.says); }
  window.onset = function (o) {
    if (!window.T || !T.setView) return;
    if (o.view && !o.page) T.setView(o.view);              // the board asks for a view by name
    if (o.hands !== undefined) { if (o.hands) { want = null; bare(false); } else bare(true); }
    if (o.u !== undefined) u = o.u;
    if (o.scene) { want = o.scene; lit = ''; apply(); } else if (o.u !== undefined && want) part();
    // a pointer over the page's own layer still lights what is under it
    if (o.point) { var c = T.isLeanBack() ? 'cvSky' : T.yearOpen() ? 'cvYear' : 'cvNear', e = document.getElementById(c); if (e) { e.dispatchEvent(o.point[0] < 0 ? new PointerEvent('pointerleave') : move(o.point[0], o.point[1])); lit = 'hand'; } }
    if (o.tap && !T.isLeanBack() && !T.yearOpen() && T.S.view === 'canopy') { var h = T.canopyProbe().hit(o.tap[0], o.tap[1]); if (h && h.kind === 'node') T.setLens(h.id); }
  };
  if (page) addEventListener('load', function () { bare(true); });
})();
