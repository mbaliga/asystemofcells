import { clamp, lerp, sm } from './lib.js';
/* The phone as a body of long grain. Everything on the page parts it: words, the lanes at the points, the model that lives inside, and the question passing through. */
const PI = Math.PI, hash = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const C = { body: '#0D0A18', air: '#ECE8F6', grain: '#4C417E', soft: '#352C59', cyan: '#35E0FF', violet: '#5A3BE0', vi: '#A797FF', ink: '#EAE5FA' };
/** g: { W, knots:[{a,b,y0,y1}], rings:[{x,y,R}], gaps:[{y0,y1,to}], lanes:{y0,y1,x:[],on:[]}|null, route:[[y,x]] }  all in page pixels */
const sr = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * v * (v * (v * 6 - 15) + 10); };
export function Grain(g) {
  const bump = (y, a, b, f = .42) => { const h = b - a; return Math.min(sr(a, a + h * f, y), 1 - sr(b - h * f, b, y)); }, FULL = g.W + 2;
  const edge = (y) => { let e = FULL; for (const q of g.gaps) if (y > q.y0 && y < q.y1) e = Math.min(e, lerp(FULL, q.to, bump(y, q.y0, q.y1) * q.open)); return e; };
  const side = new Int8Array(g.knots.length + g.rings.length); let flip = false;
  /* where the free space is at this height, once the words and knots have taken theirs */
  const warp = (y, E, road) => { let f = null;
    for (let id = 0; id < g.knots.length; id++) { const k = g.knots[id], b0 = Math.min(k.b, E - 8), a0 = Math.min(k.a, b0 - 10), c = E * a0 / Math.max(1, a0 + E - b0), S = clamp(Math.max(c - a0, b0 - c) * .5, 90, 330); if (y < k.y0 - S || y > k.y1 + S) continue; const o = Math.min(sr(k.y0 - S, k.y0, y), 1 - sr(k.y1, k.y1 + S, y)); if (o > 0) f = [f, [c, a0, b0, o, id]]; }
    if (!road) for (let id = 0; id < g.rings.length; id++) { const k = g.rings[id], d = Math.abs(y - k.y) / k.R; if (d > 2.4) continue; const h = k.R * 1.04 * Math.exp(-1.02 * d ** 3.4) + k.R * .1 * Math.exp(-d * 1.4); if (h > 1) f = [f, [k.x, k.x - h, k.x + h, 1, g.knots.length + id]]; }
    return f; };
  const put = (x, E, f) => { if (!f || x >= E) return x; if (f[0]) x = put(x, E, f[0]); const [c, a, b, o, id] = f[1], q = x < c ? 1 : 2; if (side[id] && side[id] !== q) flip = true; side[id] = q; return x < c ? x * lerp(1, a / c, o) : E - (E - x) * lerp(1, (E - b) / Math.max(1, E - c), o); };
  /* the road: a smooth change of lane between one point and the next */
  const road = (y) => { const r = g.route; if (y <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (y <= r[i][0]) return lerp(r[i - 1][1], r[i][1], sm(r[i - 1][0], r[i][0], y)); return r[r.length - 1][1]; };
  const at = (y) => { const E = edge(y), x = road(y); return { x: x < E ? put(x, E, warp(y, E, 1)) : x, E, out: x > E }; };
  const u = []; const N = Math.round(clamp(g.W / 13, 34, 104)); for (let i = 0; i < N; i++) u.push((i + .5 + (hash(i) - .5) * .5) / N);
  function draw(c, top, H, bead, passed, t) {
    const step = g.W < 760 ? 10 : 12, y0 = Math.floor((top - 30) / step) * step, n = Math.ceil((H + 60) / step) + 1, Es = [], Xs = [], Ws = [];
    for (let j = 0; j < n; j++) { const y = y0 + j * step, E = edge(y), f = warp(y, E), x = road(y); Es.push(E); Ws.push(f); Xs.push(x < E ? put(x, E, g.rings.length ? warp(y, E, 1) : f) : x); }
    /* the air outside, then the body with its edge */
    let open = false; for (const E of Es) if (E < g.W) open = true; c.fillStyle = C.body; c.fillRect(0, 0, g.W, H);
    if (open) { c.fillStyle = C.air; c.beginPath(); c.moveTo(g.W + 4, -40); for (let j = 0; j < n; j++) c.lineTo(Math.min(g.W + 4, Es[j]), y0 + j * step - top); c.lineTo(g.W + 4, H + 40); c.closePath(); c.fill(); }
    const L = g.lanes, w = g.W, pts = new Float32Array(n);
    for (let pass = 0; pass < 2; pass++) { c.beginPath(); c.lineWidth = pass ? 1.5 : 1; c.strokeStyle = pass ? C.grain : C.soft;
      for (let i = pass; i < N; i += 2) { let pen = false, rs = 0; const U = u[i]; side.fill(0);
        for (let j = 0; j < n; j++) { const y = y0 + j * step, E = Es[j]; let x = U * E + w * (.012 * Math.sin(y * .0021 + U * 5) + .005 * Math.sin(y * .0057 + U * 11)), dead = false;
          if (L && y > L.y0 && y < L.y1) { const o = bump(y, L.y0, L.y1, .3); let b = 0, bd = 1e9; for (let k = 0; k < L.x.length; k++) { const d = Math.abs(U * w - L.x[k]); if (d < bd) { bd = d; b = k; } } x = lerp(x, L.x[b] + (x - L.x[b]) * .34, o); if (!L.on[b] && o > .55 && (y - L.y0) / (L.y1 - L.y0) > .42) dead = true; }
          flip = false; x = put(x, E, Ws[j]); const d = x - Xs[j], ds = d < 0 ? 1 : 2; if (rs && rs !== ds) flip = true; rs = ds; if (flip) pen = false; const near = Math.exp(-(((y - bead) / 150) ** 2)), G = 4 + 11 * near; if (Xs[j] < E) x += (d < 0 ? -1 : 1) * G * Math.exp(-Math.abs(d) / (G * 2.6));
          if (dead || x > E - 3) { pen = false; continue; } const Y = y - top; pen ? c.lineTo(x, Y) : c.moveTo(x, Y); pen = true; } }
      c.stroke(); }
    /* the road ahead is faint, the road behind stays lit: cyan on the phone, violet once it is outside */
    const line = (from, to, a, lw) => { let was = null; c.lineWidth = lw; c.globalAlpha = a; c.lineCap = 'round'; for (let j = 0; j < n; j++) { const y = y0 + j * step; if (y < from - step || y > to) continue; const yy = clamp(y, from, to), q = y === yy ? { x: Xs[j], E: Es[j] } : at(yy), out = q.x > q.E; if (was !== out) { if (was !== null) { c.lineTo(q.x, yy - top); c.stroke(); } c.beginPath(); c.strokeStyle = out ? C.violet : C.cyan; c.moveTo(q.x, yy - top); was = out; } else c.lineTo(q.x, yy - top); } if (was !== null) { if (to < y0 + n * step) { const q = at(to); c.lineTo(q.x, to - top); } c.stroke(); } c.globalAlpha = 1; };
    line(bead, g.route[g.route.length - 1][0], .22, 1.4); line(g.route[0][0], bead, 1, 3);
  }
  return { draw, at, edge };
}
/** End grain: a model is a trunk cut across. The slower it is, the more rings to get through. */
export function rings(c, x, y, R, ms, col, lit, closed) {
  const n = Math.round(clamp(ms / 46, 3, 20)); c.strokeStyle = col; for (let i = 0; i < n; i++) { const u = (i + 1) / n, r = R * u ** .82; c.globalAlpha = lit ? 1 : .55; c.lineWidth = (i % 4 === 3 ? 2.2 : 1.1) + (closed && i === n - 1 ? 3 : 0); c.beginPath(); c.ellipse(x + R * .10 * (1 - u), y - R * .07 * (1 - u), r, r * .965, .3, 0, PI * 2); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); c.arc(x + R * .1, y - R * .07, closed ? R * .16 : 5, 0, PI * 2); c.fill();
}
export function key(c, x, y, a, col) {
  c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(-6, 0, 8.5, 0, PI * 2); c.moveTo(3, 0); c.lineTo(24, 0); c.moveTo(16, 0); c.lineTo(16, 8); c.moveTo(23, 0); c.lineTo(23, 7); c.stroke(); c.restore();
}
