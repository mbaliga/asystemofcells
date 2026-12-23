/* Choices drawn as plant cells: rounded, slightly irregular polygons that share their walls, with a thin even strip of ground between them.
   After asoc.tools' kit/cells-seg.js (same shapes, same fixed seeds, so nothing wobbles), but a choice may run over several rows and a
   cell may be filled with the color it stands for. Usage: <div class="cells"><button aria-pressed="true" data-fill="#6a4fd6">Violet</button>…</div> */
(function () {
  'use strict';
  var SEL = '.cells,.km-chips,.km-ops', NS = 'http://www.w3.org/2000/svg', GAP = 3;
  var seedOf = function (s) { var x = 2166136261; for (var i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
  var rng = function (a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  var on = function (b) { return ['aria-pressed', 'aria-checked', 'aria-current'].some(function (k) { return b.getAttribute(k) === 'true'; }); };

  function rounded(pts, radii) {
    var n = pts.length, seg = pts.map(function (v, i) {
      var a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - v[0], a[1] - v[1]) || 1, lb = Math.hypot(b[0] - v[0], b[1] - v[1]) || 1, r = Math.min(radii[i], la / 2, lb / 2);
      return [[v[0] + (a[0] - v[0]) * r / la, v[1] + (a[1] - v[1]) * r / la], v, [v[0] + (b[0] - v[0]) * r / lb, v[1] + (b[1] - v[1]) * r / lb]];
    }), f = function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }, d = 'M' + f(seg[0][2]);
    for (var i = 1; i <= n; i++) { var s = seg[i % n]; d += 'L' + f(s[0]) + 'Q' + f(s[1]) + ' ' + f(s[2]); }
    return d + 'Z';
  }
  // a gently uneven horizontal wall: a few knots with straight runs between them
  function wall(rand, W, amp) {
    var n = Math.max(2, Math.round(W / 74) + 1), k = [];
    for (var i = 0; i < n; i++) k.push([-10 + (W + 20) * i / (n - 1), (rand() * 2 - 1) * amp]);
    return { k: k, at: function (x) { for (var i = 1; i < k.length; i++) if (x <= k[i][0]) { var a = k[i - 1], b = k[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); } return k[k.length - 1][1]; } };
  }
  function edge(l, r, y, w, back) {
    var p = [[l, y + w.at(l)]]; w.k.forEach(function (q) { if (q[0] > l + 6 && q[0] < r - 6) p.push([q[0], y + q[1]]); }); p.push([r, y + w.at(r)]);
    return back ? p.reverse() : p;
  }

  function draw(g) {
    var items = [].filter.call(g.children, function (b) { return /^(BUTTON|LABEL)$/.test(b.tagName) && b.offsetWidth; }), svg = g.querySelector(':scope > svg.walls');
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'walls'); svg.setAttribute('aria-hidden', 'true'); g.prepend(svg); }
    if (!items.length) { svg.replaceChildren(); return; }
    var W = g.clientWidth, H = g.clientHeight; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var name = (g.getAttribute('aria-label') || '') + g.className.replace(/\s.*/, ''), rand = rng(seedOf(name)), rows = [];
    items.forEach(function (b) { var t = b.offsetTop, r = rows[rows.length - 1]; if (!r || Math.abs(r.t - t) > 6) rows.push(r = { t: t, b: t + b.offsetHeight, i: [] }); r.i.push(b); });
    // walls between rows are shared, so the rows fit into each other
    var hw = rows.map(function (r, i) { return wall(rng(seedOf(name + i)), W, i ? 2.2 : .7); }); hw.push(wall(rng(seedOf(name + 'z')), W, .7));
    var out = [];
    rows.forEach(function (r, i) {
      var y0 = i ? (rows[i - 1].b + r.t) / 2 + GAP / 2 : r.t + 1, y1 = i < rows.length - 1 ? (r.b + rows[i + 1].t) / 2 - GAP / 2 : r.b - 1, h = y1 - y0, w0 = hw[i], w1 = hw[i + 1];
      var end = r.i[r.i.length - 1], X0 = r.i[0].offsetLeft + 1, X1 = Math.min(W - 1, end.offsetLeft + end.offsetWidth - 1);
      var V = r.i.slice(1).map(function (b, k) {
        var a = r.i[k], x = (a.offsetLeft + a.offsetWidth + b.offsetLeft) / 2, span = Math.min(a.offsetWidth, b.offsetWidth);
        return { x: x, lean: (rand() * 2 - 1) * Math.min(h * .28, span * .16), bend: rand() < .5 ? [.35 + rand() * .3, (rand() * 2 - 1) * Math.min(h * .12, span * .07)] : null };
      });
      var side = function (v, off) { var a = [v.x + v.lean / 2 + off, y0 + w0.at(v.x)], b = [v.x - v.lean / 2 + off, y1 + w1.at(v.x)]; return v.bend ? [a, [v.x + v.lean / 2 - v.lean * v.bend[0] + v.bend[1] + off, y0 + h * v.bend[0]], b] : [a, b]; };
      r.i.forEach(function (b, k) {
        var L = k ? side(V[k - 1], GAP / 2) : [[X0, 0], [X0, 0]], R = k < V.length ? side(V[k], -GAP / 2) : [[X1, 0], [X1, 0]], pts = [], rad = [], add = function (p, q) { pts.push(p); rad.push(q); };
        var top = edge(L[0][0], R[0][0], y0, w0), bot = edge(L[L.length - 1][0], R[R.length - 1][0], y1, w1, 1);
        top.forEach(function (p, j) { add(p, j === 0 ? (k ? 7 : 13) : j === top.length - 1 ? (k < V.length ? 7 : 13) : 40); });
        if (R.length === 3) add(R[1], 12);
        bot.forEach(function (p, j) { add(p, j === 0 ? (k < V.length ? 7 : 13) : j === bot.length - 1 ? (k ? 7 : 13) : 40); });
        if (L.length === 3) add(L[1], 12);
        var p = document.createElementNS(NS, 'path'); p.setAttribute('d', rounded(pts, rad)); var c = [];
        if (on(b)) c.push('on'); if (b.disabled) c.push('off'); if (b.dataset.fill) { c.push('fill'); p.style.fill = b.dataset.fill; } if (b.matches('.err')) c.push('bad'); if (b.matches('.warn')) c.push('lost'); if (b.dataset.km === 'addlayer') c.push('open');
        p.setAttribute('class', c.join(' ')); b.__wall = p; out.push(p);
      });
    });
    // the chosen cell is drawn last, so its wall is whole
    out.sort(function (a, b) { return a.classList.contains('on') - b.classList.contains('on'); }); svg.replaceChildren.apply(svg, out);
  }

  var ro = new ResizeObserver(function (es) { es.forEach(function (e) { draw(e.target); }); });
  function prep(g) { if (g.__cells) return; g.__cells = 1; ro.observe(g); draw(g); }
  function scan(n) { if (n.nodeType !== 1) return; if (n.matches(SEL)) prep(n); n.querySelectorAll(SEL).forEach(prep); }
  ['pointerover', 'pointerout'].forEach(function (t) { document.addEventListener(t, function (e) { var b = e.target.closest && e.target.closest('button,label'); if (b && b.__wall) b.__wall.classList.toggle('hover', t === 'pointerover'); }); });
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) {
      var redo = new Set();
      ms.forEach(function (m) { if (m.type === 'childList') m.addedNodes.forEach(scan); else if (m.target.parentElement && m.target.parentElement.__cells) redo.add(m.target.parentElement); });
      redo.forEach(draw);
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-checked', 'aria-current', 'disabled', 'data-fill'] });
    if (document.fonts) document.fonts.ready.then(function () { document.querySelectorAll(SEL).forEach(draw); });
  }
  window.Cells = { draw: draw };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
