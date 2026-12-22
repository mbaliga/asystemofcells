// A small solid kernel for Alloy Forge's own enclosure generator (templates/pcb-enclosure/generate.js runs on it unedited).
// Forge builds with Open CASCADE; that is not here, so this gives generate.js the same calls (box, cyl, polySection, loft, cut, fuse ...)
// on flat facets: exact for every flat face, arcs cut into short chords. Booleans walk a tree of planes.
const E = 1e-5, ARC = 7, CYL = 28;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** polygon: v = [[x, y, z, nx, ny, nz], ...] convex, counter-clockwise seen from outside; n, w = its plane */
function poly(v, plane) {
  if (plane) return { v, n: plane.n, w: plane.w };
  let n = [0, 0, 0]; for (let i = 0; i < v.length; i++) { const p = v[i], q = v[(i + 1) % v.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); }
  const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-9) return null; n = [n[0] / l, n[1] / l, n[2] / l];
  let w = 0; for (const p of v) w += dot(n, p); return { v, n, w: w / v.length };
}
/** clean ring + flat normals where none are given; a ring that is not flat is cut into triangles */
function face(out, pts, smooth) {
  const v = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = v[v.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-6) v.push(p); }
  while (v.length > 1 && Math.hypot(v[0][0] - v[v.length - 1][0], v[0][1] - v[v.length - 1][1], v[0][2] - v[v.length - 1][2]) <= 1e-6) v.pop();
  if (v.length < 3) return; const f = poly(v); if (!f) return;
  if (v.length > 3 && v.some((p) => Math.abs(dot(f.n, p) - f.w) > E * .5)) { for (let i = 1; i + 1 < v.length; i++) face(out, [v[0], v[i], v[i + 1]], smooth); return; }
  f.v = v.map((p) => (smooth && p.length > 3 ? p : [p[0], p[1], p[2], f.n[0], f.n[1], f.n[2]])); out.push(f);
}
const lerp = (a, b, t) => { const r = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6; i++) r[i] = a[i] + (b[i] - a[i]) * t; return r; };
/** split p by a plane into [front, back] pieces, or 0 when it lies in the plane */
function split(p, n, w) {
  let f = 0, b = 0; const v = p.v, d = new Array(v.length);
  for (let i = 0; i < v.length; i++) { const t = n[0] * v[i][0] + n[1] * v[i][1] + n[2] * v[i][2] - w; d[i] = t; if (t > E) f = 1; else if (t < -E) b = 1; }
  if (!f && !b) return 0; if (!b) return [p, null]; if (!f) return [null, p];
  const F = [], B = [];
  for (let i = 0; i < v.length; i++) { const j = (i + 1) % v.length, di = d[i], dj = d[j]; if (di >= -E) F.push(v[i]); if (di <= E) B.push(v[i]); if ((di > E && dj < -E) || (di < -E && dj > E)) { const c = lerp(v[i], v[j], di / (di - dj)); F.push(c); B.push(c); } }
  return [F.length > 2 ? poly(F, p) : null, B.length > 2 ? poly(B, p) : null];
}
function tree(list) {
  // iterative, so a long chain of planes (a rounded body) cannot run out of stack
  const root = {}, work = [[root, list]];
  while (work.length) {
    const [node, ps] = work.pop(); let best = ps[0];
    if (ps.length > 8) { let bs = 1e9; const step = Math.max(1, Math.floor(ps.length / 7)); for (let i = 0; i < ps.length; i += step) { const c = ps[i]; let f = 0, b = 0, s = 0; for (let j = 0; j < ps.length; j += Math.max(1, Math.floor(ps.length / 40))) { let lo = 1e9, hi = -1e9; for (const q of ps[j].v) { const t = dot(c.n, q) - c.w; if (t < lo) lo = t; if (t > hi) hi = t; } if (hi > E && lo < -E) s++; else if (hi > E) f++; else if (lo < -E) b++; } const sc = s * 3 + Math.abs(f - b); if (sc < bs) { bs = sc; best = c; } } }
    node.n = best.n; node.w = best.w; const F = [], B = [];
    for (const p of ps) { if (p === best) continue; const r = split(p, best.n, best.w); if (!r) continue; if (r[0]) F.push(r[0]); if (r[1]) B.push(r[1]); }
    if (F.length) { node.f = {}; work.push([node.f, F]); } if (B.length) { node.b = {}; work.push([node.b, B]); }
  }
  return root;
}
/** cb(piece, k): k = 1 inside, 0 outside, 2 on the skin with the same facing, 3 on the skin facing the other way */
function sort(p, node, cb) {
  let cur = node, q = p;
  for (;;) {
    const r = split(q, cur.n, cur.w);
    if (!r) {
      const a = cur, same = dot(a.n, q.n) > 0;
      const down = (pp, nx, dflt, then) => (nx ? sort(pp, nx, (x, k) => then(x, k === 1 || k === 2 || k === 3 ? (k === 1 ? 1 : 0) : 0)) : then(pp, dflt));
      down(q, a.f, 0, (x, fi) => down(x, a.b, 1, (y, bi) => cb(y, fi && bi ? 1 : !fi && !bi ? 0 : (bi ? same : !same) ? 2 : 3)));
      return;
    }
    if (r[0] && r[1]) { if (cur.f) sort(r[0], cur.f, cb); else cb(r[0], 0); if (!cur.b) { cb(r[1], 1); return; } q = r[1]; cur = cur.b; }
    else if (r[0]) { if (!cur.f) { cb(q, 0); return; } cur = cur.f; } else { if (!cur.b) { cb(q, 1); return; } cur = cur.b; }
  }
}
const boxOf = (ps) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const p of ps) for (const q of p.v) for (let k = 0; k < 3; k++) { if (q[k] < a[k]) a[k] = q[k]; if (q[k] > b[k]) b[k] = q[k]; } return { min: a, max: b }; };
const apart = (p, b) => { for (let k = 0; k < 3; k++) { let lo = 1e9, hi = -1e9; for (const q of p.v) { if (q[k] < lo) lo = q[k]; if (q[k] > hi) hi = q[k]; } if (lo > b.max[k] + E || hi < b.min[k] - E) return true; } return false; };
const flip = (p) => ({ v: p.v.slice().reverse().map((q) => [q[0], q[1], q[2], -q[3], -q[4], -q[5]]), n: [-p.n[0], -p.n[1], -p.n[2]], w: -p.w });
/** pieces of ps for which want[k] holds against solid s; a polygon that loses nothing is kept whole */
function pick(ps, s, want, out, turn) {
  const bb = s.box; let t = null;
  for (const p of ps) {
    if (apart(p, bb)) { if (want[0]) out.push(p); continue; }
    if (!t) t = s.tree; const keep = []; let lost = false;
    sort(p, t, (x, k) => { if (want[k]) keep.push(x); else lost = true; });
    if (!lost) out.push(turn ? flip(p) : p); else for (const x of keep) out.push(turn ? flip(x) : x);
  }
}
export class Solid {
  constructor(ps) { this.ps = ps; }
  get tree() { return this._t || (this._t = tree(this.ps)); }
  get box() { return this._b || (this._b = boxOf(this.ps)); }
  get solids() { return this.ps.length ? [this] : []; }
  cut(b) { if (!this.ps.length || !b.ps.length) return this; const o = []; pick(this.ps, b, [1, 0, 0, 1], o); pick(b.ps, this, [0, 1, 0, 0], o, true); return new Solid(o); }
  fuse(b) { if (!b.ps.length) return this; if (!this.ps.length) return b; const o = []; pick(this.ps, b, [1, 0, 1, 0], o); pick(b.ps, this, [1, 0, 0, 0], o); return new Solid(o); }
  intersect(b) { if (!this.ps.length || !b.ps.length) return new Solid([]); const o = []; pick(this.ps, b, [0, 1, 1, 0], o); pick(b.ps, this, [0, 1, 0, 0], o); return new Solid(o); }
  clone() { return this; }
  map(f, g) { return new Solid(this.ps.map((p) => { const v = p.v.map((q) => { const a = f(q), n = g ? g([q[3], q[4], q[5]]) : [q[3], q[4], q[5]]; return [a[0], a[1], a[2], n[0], n[1], n[2]]; }); return poly(v); }).filter(Boolean)); }
  translate(x, y, z) { return this.map((q) => [q[0] + x, q[1] + y, q[2] + z]); }
  /** degrees about x, y or z through the origin */
  rotate(deg, _o, ax) { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), k = ax.indexOf(1), i = (k + 1) % 3, j = (k + 2) % 3, R = (q) => { const r = [q[0], q[1], q[2]]; r[i] = q[i] * c - q[j] * s; r[j] = q[i] * s + q[j] * c; return r; }; return this.map(R, R); }
  get volume() { let v = 0; for (const p of this.ps) { const a = p.v[0]; for (let i = 1; i + 1 < p.v.length; i++) v += dot(a, crs(p.v[i], p.v[i + 1])); } return v / 6; }
}

/** a solid between rings with the same number of points; rings carry the outward direction in their own plane when they are round */
function skin(rings) {
  const out = [], N = rings[0].length, K = rings.length, C = (r) => { const c = [0, 0, 0]; for (const p of r) for (let k = 0; k < 3; k++) c[k] += p.p[k] / N; return c; }, ax = nrm(sub(C(rings[K - 1]), C(rings[0])));
  let ar = [0, 0, 0]; for (let j = 0; j < N; j++) { const c = crs(rings[0][j].p, rings[0][(j + 1) % N].p); ar = [ar[0] + c[0], ar[1] + c[1], ar[2] + c[2]]; } const R = dot(ar, ax) < 0 ? rings.map((r) => r.slice().reverse()) : rings;
  // normal of point j in span i, from the ruling line and the outward direction in the ring
  const sn = (i, j, o) => { const l = sub(R[i + 1][j].p, R[i][j].p), L = Math.hypot(...l), d = dot(l, o) / (L * L || 1); return nrm([o[0] - l[0] * d, o[1] - l[1] * d, o[2] - l[2] * d]); };
  const at = (i, j, span, o) => { let n = sn(span, j, o); const other = i === span ? span - 1 : span + 1; if (other >= 0 && other < K - 1) { const m = sn(other, j, R[i][j].o ? o : o); if (dot(n, m) > .819) n = nrm([n[0] + m[0], n[1] + m[1], n[2] + m[2]]); } return [...R[i][j].p, ...n]; };
  for (let i = 0; i + 1 < K; i++) for (let j = 0; j < N; j++) {
    const j2 = (j + 1) % N, a = R[i][j], b = R[i][j2], e = sub(b.p, a.p), le = Math.hypot(...e) > 1e-9 ? e : sub(R[i + 1][j2].p, R[i + 1][j].p), fl = nrm(crs(le, ax)), oa = a.o && dot(a.o, fl) > .819 ? a.o : fl, ob = b.o && dot(b.o, fl) > .819 ? b.o : fl;
    face(out, [at(i, j, i, oa), at(i, j2, i, ob), at(i + 1, j2, i, ob), at(i + 1, j, i, oa)], true);
  }
  face(out, R[0].map((q) => q.p).reverse()); face(out, R[K - 1].map((q) => q.p)); return new Solid(out);
}
const boxS = (x0, x1, y0, y1, z0, z1) => { const c = (x, y, z) => ({ p: [x, y, z] }), a = Math.min(x0, x1), b = Math.max(x0, x1), ya = Math.min(y0, y1), yb = Math.max(y0, y1), za = Math.min(z0, z1), zb = Math.max(z0, z1); return skin([[c(a, ya, za), c(a, yb, za), c(a, yb, zb), c(a, ya, zb)], [c(b, ya, za), c(b, yb, za), c(b, yb, zb), c(b, ya, zb)]]); };
const put = (axis, a, u, v) => (axis === 'x' ? [a, u, v] : axis === 'y' ? [u, a, v] : [u, v, a]);
const circle = (axis, a, r, u, v, n = CYL) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return { p: put(axis, a, u + r * c, v + r * s), o: put(axis, 0, c, s) }; });

export function makeOps() {
  const cyl = (axis, r, a0, a1, u = 0, v = 0) => skin([circle(axis, Math.min(a0, a1), r, u, v), circle(axis, Math.max(a0, a1), r, u, v)]);
  const cone = (axis, r0, r1, a0, a1, u = 0, v = 0) => skin([circle(axis, a0, r0, u, v), circle(axis, a1, r1, u, v)]);
  // the same trapezoid with filleted corner pairs as src/occt/ops.js polySection, arcs as chords
  function polySection(X, hb, ht, yb, yt, rb, rt, zc = 0) {
    const P = [[yb, -hb], [yb, hb], [yt, ht], [yt, -ht]], Rr = [rb, rb, rt, rt], ring = [];
    for (let i = 0; i < 4; i++) {
      const p = P[i], a = P[(i + 3) % 4], b = P[(i + 1) % 4]; let d1 = [a[0] - p[0], a[1] - p[1]], d2 = [b[0] - p[0], b[1] - p[1]]; const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2); d1 = d1.map((q) => q / l1); d2 = d2.map((q) => q / l2);
      const th = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))); let r = Rr[i]; const tm = Math.min(l1, l2) * .49; let t = r / Math.tan(th / 2); if (t > tm) { t = tm; r = t * Math.tan(th / 2); } r = Math.max(r, 1e-4); t = r / Math.tan(th / 2);
      let bi = [d1[0] + d2[0], d1[1] + d2[1]]; const bl = Math.hypot(...bi); bi = bi.map((q) => q / bl); const cd = r / Math.sin(th / 2), c = [p[0] + bi[0] * cd, p[1] + bi[1] * cd], t1 = [p[0] + d1[0] * t, p[1] + d1[1] * t], t2 = [p[0] + d2[0] * t, p[1] + d2[1] * t];
      const a1 = Math.atan2(t1[1] - c[1], t1[0] - c[0]); let da = Math.atan2(t2[1] - c[1], t2[0] - c[0]) - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 0; k <= ARC; k++) { const g = a1 + da * k / ARC, cu = Math.cos(g), sv = Math.sin(g); ring.push({ p: [X, c[0] + r * cu, c[1] + r * sv + zc], o: [0, cu, sv] }); }
    }
    ring.args = [X, hb, ht, yb, yt, rb, rt, zc]; return ring;
  }
  const loft = (rings) => { const s = skin(rings); s.rings = rings; return s; };
  const loftStations = (st) => loft(st.map((s) => polySection(s.x, s.hb, s.ht, s.yb, s.yt, s.rb, s.rt, s.zc || 0)));
  const prism = (axis, pts, a0, a1) => skin([Math.min(a0, a1), Math.max(a0, a1)].map((a) => pts.map((p) => ({ p: put(axis, a, p[0], p[1]) }))));
  const fuseAll = (l) => l.reduce((a, s) => (a ? a.fuse(s) : s), null), cutMany = (a, l) => l.reduce((x, t) => x.cut(t), a);
  /** the one use in generate.js: round the rear rim of the cap plate; done by stepping its last section inward along a quarter circle */
  function edgeTreat(s, r) {
    const g = s.rings && s.rings[s.rings.length - 1]; if (!g || !g.args) return s; const [X, hb, ht, yb, yt, rb, rt, zc] = g.args, sec = [s.rings[0]];
    for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2, d = r * (1 - Math.cos(a)); sec.push(polySection(X - r + r * Math.sin(a), hb - d, ht - d, yb + d, yt - d, Math.max(rb - d, .1), Math.max(rt - d, .1), zc)); }
    return loft(sec);
  }
  const R = { // the few sketch calls the cell pattern makes
    Vector: class { constructor(a) { this.a = a; } },
    makeLine: (a, b) => [a, b],
    makeThreePointArc: (a, m, b) => { const ax = b[0] - a[0], ay = b[1] - a[1], bx = m[0] - a[0], by = m[1] - a[1], D = 2 * (ax * by - ay * bx); if (Math.abs(D) < 1e-12) return [a, b]; const s = ax * ax + ay * ay, t = bx * bx + by * by, cx = a[0] + (by * s - ay * t) / D, cy = a[1] + (ax * t - bx * s) / D, r = Math.hypot(a[0] - cx, a[1] - cy), g = Math.atan2(a[1] - cy, a[0] - cx); let d = Math.atan2(b[1] - cy, b[0] - cx) - g; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; const n = Math.max(2, Math.ceil(Math.abs(d) / .45)); return Array.from({ length: n + 1 }, (_, i) => { const q = g + d * i / n; return [cx + r * Math.cos(q), cy + r * Math.sin(q), a[2], Math.cos(q), Math.sin(q)]; }); },
    assembleWire: (e) => e.flatMap((s) => (s[0].length > 3 ? s : [])), makeFace: (w) => w,
    basicFaceExtrusion: (w, v) => skin([0, 1].map((k) => w.map((p) => ({ p: [p[0], p[1], p[2] + v.a[2] * k], o: [p[3], p[4], 0] })))),
    makeCompound: (l) => new Solid(l.flatMap((s) => s.ps)),
  };
  return { R, box: boxS, cyl, cone, polySection, loft, loftStations, prism, fuseAll, cutMany, edgeTreat, volume: (s) => s.volume, bounds: (s) => s.box, isValid: (s) => s.volume > 0, circle, skin };
}

/** The Vents rows and any other slot cut of the document, as src/occt/session.js localSolid and placed make them. */
export function slotTools(k, f, num) {
  const vec = (v) => (v || ['0', '0', '0']).map(num), L = num(f.length), W = num(f.width), h = num(f.h), r = W / 2, c = Math.max(L / 2 - r, 0), z0 = f.anchor === 'center' ? -h / 2 : 0;
  const ring = (z) => { const o = []; for (const [s, a0] of [[1, -90], [-1, 90]]) for (let i = 0; i <= 8; i++) { const a = (a0 + 180 * i / 8) * Math.PI / 180; o.push({ p: [s * c + r * Math.cos(a), r * Math.sin(a), z], o: [Math.cos(a), Math.sin(a), 0] }); } return o; };
  let s = k.skin([ring(z0), ring(z0 + h)]); const a = vec(f.rot); if (a[0]) s = s.rotate(a[0], 0, [1, 0, 0]); if (a[1]) s = s.rotate(a[1], 0, [0, 1, 0]); if (a[2]) s = s.rotate(a[2], 0, [0, 0, 1]);
  const p = vec(f.pos); s = s.translate(p[0], p[1], p[2]); const n = f.pat === 'linear' ? Math.max(1, Math.round(num(f.patN))) : 1, d = vec(f.patD);
  return Array.from({ length: n }, (_, i) => (i ? s.translate(d[0] * i, d[1] * i, d[2] * i) : s));
}
