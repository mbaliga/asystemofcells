// Flat things with thick sides, turned in space and drawn on a plain canvas. Seen from far away, so a face stays a flat
// drawing at an angle, and its side is that face pushed back. Three tones, one hard shadow, a grain of short dashes.
const T = () => window.siteTheme, tint = (c) => (c[0] === '=' ? c.slice(1) : T()?.tint(c) ?? c);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), cache = new Map();
/** A color with some of another in it. Both are written as #rrggbb; a leading = keeps the site's theme off it. */
export function mix(a, b, k) { const key = a + b + k; let v = cache.get(key); if (v) return v; const x = rgb(tint(a)), y = rgb(tint(b)); v = `rgb(${x.map((n, i) => Math.round(n + (y[i] - n) * k)).join(' ')})`; cache.set(key, v); return v; }
export const plain = (c) => mix(c, c, 0);
export const forget = () => cache.clear();
const DEEP = '#1A0A12';

/* ---- outlines, in units of about a hundredth of a thing ---- */
export const P = (...n) => { const o = []; for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]); return o; };
export const rect = (x, y, w, h) => P(x, y, x + w, y, x + w, y + h, x, y + h);
export const round = (x, y, w, h, r, n = 5) => { const o = []; for (const [cx, cy, a] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) for (let i = 0; i <= n; i++) { const t = (a + 90 * i / n) * Math.PI / 180; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return o; };
export const disc = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r]);
export const cell = (x, y, r, k = 0) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 6.2832, d = 1 + .06 * Math.cos(2 * a + k) + .05 * Math.cos(3 * a + k * 1.7); return [x + Math.cos(a) * r * d, y + Math.sin(a) * r * d]; });
const area = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0);
/** A line with a width, its corners cut to a point: how the letters here are made. */
export function bar(pts, w) {
  const side = (s) => pts.map(([x, y], i) => { const a = pts[i - 1], b = pts[i + 1], n = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; }; const m = a && b ? (() => { const u = n(a, [x, y]), v = n([x, y], b), k = 1 + u[0] * v[0] + u[1] * v[1]; return [(u[0] + v[0]) / k, (u[1] + v[1]) / k]; })() : a ? n(a, [x, y]) : n([x, y], b); return [x + m[0] * s, y + m[1] * s]; });
  return [...side(w / 2), ...side(-w / 2).reverse()];
}
const slab = (o) => { const rings = Array.isArray(o.shape[0][0]) ? o.shape : [o.shape]; return { z: 0, h: 10, ...o, rings: rings.map((r, i) => (area(r) > 0) === (i === 0) ? r : [...r].reverse()) }; };

let grains = null;
function grain(x) { if (grains) return grains; const make = (c) => { const g = document.createElement('canvas'); g.width = g.height = 96; const q = g.getContext('2d'); q.fillStyle = c; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 150; i++) q.fillRect(r() * 96 | 0, (r() * 32 | 0) * 3, 2 + r() * 5, 1.1); return x.createPattern(g, 'repeat'); }; return (grains = { dark: make('#1A0A12'), light: make('#FFFFFF') }); }

export class Solid {
  /** make(solid) gives its slabs, back to front. It is asked again whenever something about the thing changes. */
  constructor(name, make, opts = {}) { this.name = name; this.make = make; this.o = { spin: [0, 0], shadow: 1, ...opts }; this.p = null; this.v = {}; this.turn = [0, 0]; this.spinv = [0, 0]; this.redo(); }
  redo() { this.parts = this.make(this).map(slab); this.moved = true; }
  /** Where a point of the thing falls on the screen. */
  pt(x, y, z = 0) { const m = this.m; return [m[4] + m[0] * x + m[2] * y + m[5] * z, m[7] + m[1] * x + m[3] * y + m[6] * z]; }
  place(px, py, k) {
    const p = this.p, e = this.eye ?? [0, 0], a = (p.yaw + this.turn[0] + e[0]) * Math.PI / 180, b = (p.pitch + this.turn[1] + e[1]) * Math.PI / 180, c = p.roll * Math.PI / 180, s = p.s * k, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    const r = [ca, sb * sa, 0, cb, sa, -sb * ca], spun = (x, y) => [(x * cc - y * sc) * s, (x * sc + y * cc) * s], X = spun(r[0], r[1]), Y = spun(r[2], r[3]), Z = spun(r[4], r[5]); this.m = [X[0], X[1], Y[0], Y[1], px, Z[0], Z[1], py]; this.k = s;
  }
  /** The outline on the screen, pushed along the ground. One flat color, so overlaps don't show. */
  shadow(x, dx, dy) {
    if (!this.o.shadow) return; const len = this.o.shadow; dx *= len; dy *= len; x.beginPath();
    for (const q of this.parts) { if (q.flat || q.noshade) continue; const ring = q.rings[0]; for (const [z, k] of [[q.z, 1], [q.z + q.h, 1]]) { const pts = ring.map(([a, b]) => this.pt(a, b, z)); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((b[0] - a[0]) * dy - (b[1] - a[1]) * dx < 0) { x.moveTo(a[0], a[1]); x.lineTo(a[0] + dx, a[1] + dy); x.lineTo(b[0] + dx, b[1] + dy); x.lineTo(b[0], b[1]); } else { x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(b[0] + dx, b[1] + dy); x.lineTo(a[0] + dx, a[1] + dy); } x.closePath(); } trace(x, pts, dx * k, dy * k); } }
    x.fill('nonzero');
  }
  draw(x) {
    const m = this.m, g = grain(x), zx = m[5], zy = m[6];
    for (const q of this.parts) {
      const c = q.c ?? '#FFF3E6', side = q.s ?? mix(c, DEEP, .3), dark = q.d ?? mix(c, DEEP, .52), z0 = q.z, z1 = q.z + q.h;
      if (!q.flat && q.h) {
        const seen = []; for (const ring of q.rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], nx = b[1] - a[1], ny = a[0] - b[0], sx = m[0] * nx + m[2] * ny, sy = m[1] * nx + m[3] * ny; const A = this.pt(a[0], a[1], z1), B = this.pt(b[0], b[1], z1); if ((B[0] - A[0]) * zy - (B[1] - A[1]) * zx <= 0) continue; seen.push([A, B, sx * .55 + sy * .83, (A[1] + B[1]) / 2]); }
        const dx = -zx * q.h, dy = -zy * q.h; seen.sort((u, v) => (u[3] - v[3]) * (dy >= 0 ? 1 : -1));
        for (const [A, B, l] of seen) { x.fillStyle = l > 0 ? dark : side; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.lineTo(B[0] + dx, B[1] + dy); x.lineTo(A[0] + dx, A[1] + dy); x.closePath(); x.fill(); x.strokeStyle = x.fillStyle; x.lineWidth = .7; x.stroke(); }
      }
      x.save(); x.transform(m[0], m[1], m[2], m[3], m[4] + zx * z1, m[7] + zy * z1); x.beginPath(); for (const r of q.rings) trace(x, r); x.fillStyle = plain(c); x.fill('evenodd');
      if (q.face || q.grain !== 0) { x.clip('evenodd'); q.face?.(x, this); if (q.grain !== 0) { x.globalAlpha = q.grain ?? .13; x.fillStyle = q.light ? g.light : g.dark; const u = 1 / this.k * 1.1; x.scale(u, u); x.fillRect(-900 / 1, -900, 1800, 1800); } }
      x.restore(); q.after?.(x, this);
    }
  }
}
function trace(x, r, dx = 0, dy = 0) { x.moveTo(r[0][0] + dx, r[0][1] + dy); for (let i = 1; i < r.length; i++) x.lineTo(r[i][0] + dx, r[i][1] + dy); x.closePath(); }

const KEYS = ['x', 'y', 's', 'yaw', 'pitch', 'roll'];
/** The things, the ground under them, and what moves them. */
export class Stage {
  constructor(back, front) { this.cv = [back, front]; this.x = this.cv.map((c) => c.getContext('2d')); this.solids = []; this.W = this.H = 1; this.scene = 0; this.aim = [0, 0]; this.eye = [0, 0]; this.wipe = null; this.still = false; this.cables = []; this.awake = true; }
  add(s, poses) { s.poses = poses; this.solids.push(s); return s; }
  size() { const d = Math.min(2, devicePixelRatio || 1), r = this.cv[0].getBoundingClientRect(); this.W = r.width || 1; this.H = r.height || 1; for (let i = 0; i < 2; i++) { this.cv[i].width = this.W * d; this.cv[i].height = this.H * d; this.x[i].setTransform(d, 0, 0, d, 0, 0); } grains = null; this.awake = true; }
  get narrow() { return this.W < 900; }
  get unit() { return this.narrow ? Math.min(this.W / 390, 1.5) : Math.min(this.H / 800, this.W / 1300); }
  /** On a narrow screen a part opens on its picture: the thing stands between the words and a lowered phone. y runs from 0 at the words to 1 at the phone. */
  strip(p) { const [a, z] = this.gap ?? [250, 520], tall = z - a; return { ...p, y: (a + p.y * tall) / this.H, s: p.s * Math.max(.6, tall / 268) / this.unit }; }
  /** Where a thing wants to be: its place in this scene, or out of sight past the nearest edge. */
  want(s, scene = this.scene) {
    let p = s.poses[scene]; if (typeof p === 'function') p = p(s); p = p && (this.narrow ? this.big && p.b ? this.strip({ ...p, front: false, ...p.b }) : p.n && { ...p, ...p.n } : p); if (p) return { yaw: 0, pitch: 0, roll: 0, front: false, ...p, here: true };
    const l = s.last ?? { x: .5, y: 1.2, s: 1, yaw: 0, pitch: 0, roll: 0 }, out = l.out ?? [l.x < .5 ? -.7 : .7, l.y < .5 ? -.8 : .9]; return { ...l, x: l.x + out[0], y: l.y + out[1], roll: l.roll + out[0] * 60, here: false };
  }
  step(dt) {
    let busy = false; for (let i = 0; i < 2; i++) { const d = this.aim[i] - this.eye[i]; this.eye[i] += d * Math.min(1, dt * 7); if (Math.abs(d) > .05) busy = true; }
    for (const s of this.solids) {
      const w = this.want(s); if (w.here) s.last = w; if (!s.p) { s.p = {}; const from = w.here && !this.still && this.scene === 0 ? { ...w, y: w.y + .9, roll: w.roll - 50 } : w; KEYS.forEach((k) => { s.p[k] = from[k]; s.v[k] = 0; }); }
      const stiff = s.o.stiff ?? 46, damp = s.o.damp ?? 11; for (const k of KEYS) { if (this.still) { s.p[k] = w[k]; continue; } const f = (w[k] - s.p[k]) * stiff - s.v[k] * damp; s.v[k] += f * dt; s.p[k] += s.v[k] * dt; const e = k === 'x' || k === 'y' ? .0004 : k === 's' ? .002 : .05; if (Math.abs(s.v[k]) > e || Math.abs(w[k] - s.p[k]) > e) busy = true; }
      s.front = w.front; s.out = !w.here; for (let i = 0; i < 2; i++) { if (!s.held) { s.spinv[i] += -s.turn[i] * 30 * dt - s.spinv[i] * 6 * dt; s.turn[i] += s.spinv[i] * dt; if (Math.abs(s.turn[i]) > .05 || Math.abs(s.spinv[i]) > .05) busy = true; } }
      if (s.live?.(dt)) busy = true; if (s.moved) { s.moved = false; busy = true; }
    }
    return busy;
  }
  render(ground, next, edge) {
    const { W, H } = this, [b, f] = this.x, u = this.unit, sh = [34 * u, 46 * u]; b.clearRect(0, 0, W, H); f.clearRect(0, 0, W, H);
    const seen = this.solids.filter((s) => { s.eye = this.eye; s.place(s.p.x * W, s.p.y * H, u); const r = 190 * s.k; return s.m[4] > -r && s.m[4] < W + r && s.m[7] > -r && s.m[7] < H + r; }), flat = (g) => { b.fillStyle = plain(g); b.fillRect(0, 0, W, H); b.fillStyle = mix(g, DEEP, .24); for (const s of seen) if (!s.front) s.shadow(b, sh[0], sh[1]); this.phone?.(b, sh); };
    flat(ground); if (next && edge) { b.save(); b.beginPath(); trace(b, edge.lip); b.fillStyle = mix(next, DEEP, .45); b.fill(); b.beginPath(); trace(b, edge.sheet); b.clip(); flat(next); b.restore(); }
    for (const c of this.cables) c(b, 'back'); for (const s of seen) if (!s.front) s.draw(b); for (const c of this.cables) c(f, 'front'); for (const s of seen) if (s.front) { f.fillStyle = 'rgb(26 10 18/.34)'; f.save(); s.shadow(f, sh[0] * .35, sh[1] * .35); f.restore(); s.draw(f); }
  }
  /** The nearest thing under a finger, to be turned by hand. */
  hit(px, py) { return this.solids.filter((s) => s.m && !s.out && Math.hypot(px - s.m[4], py - s.m[7]) < (s.o.reach ?? 85) * s.k).sort((a, b) => Math.hypot(px - a.m[4], py - a.m[7]) - Math.hypot(px - b.m[4], py - b.m[7]))[0]; }
}
/** A cable from one place to another, hanging a little. */
export function cable(x, a, b, w, color, sag = 60, bend = 0) { const p = () => { x.beginPath(); x.moveTo(a[0], a[1]); x.bezierCurveTo(a[0] + (a[2] ?? 0), a[1] + (a[3] ?? sag), b[0] + (b[2] ?? 0), b[1] + (b[3] ?? sag), b[0], b[1]); }; x.lineCap = 'butt'; x.lineJoin = 'round'; x.save(); x.translate(w * .32, w * .42); x.strokeStyle = mix(color, DEEP, .5); x.lineWidth = w; p(); x.stroke(); x.restore(); x.strokeStyle = plain(color); x.lineWidth = w; p(); x.stroke(); x.strokeStyle = mix(color, '#FFFFFF', .22); x.lineWidth = w * .2; x.setLineDash([w * .9, w * .7]); p(); x.stroke(); x.setLineDash([]); }
/** A thing on a shelf: one picture that stands still in the page and turns a little as it goes by. */
export function shelf(cv, solid, [x, y, s, yaw, pitch, roll], tall = 285) {
  const c = cv.getContext('2d'); solid.p = { x, y, s, yaw, pitch, roll };
  return () => {
    const r = cv.getBoundingClientRect(); if (!r.width || r.bottom < -60 || r.top > innerHeight + 60) return; const d = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height); solid.eye = [((r.top + r.height / 2) / innerHeight - .5) * -34, 0]; const k = r.height / tall; solid.place(x * r.width, y * r.height, k); c.fillStyle = 'rgb(26 10 18/.24)'; solid.shadow(c, 24 * k, 32 * k); solid.draw(c);
  };
}
