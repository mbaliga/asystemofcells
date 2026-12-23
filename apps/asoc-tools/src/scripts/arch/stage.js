// stage.js: the drawing the massing and sun tools share. An axonometric site you work on directly: drag a block to
// place it, pull a face to stretch it, turn it by its corner, drag the sun along its path, drag the ground to look
// from another side. Plain canvas, so it draws the same with or without a graphics card.
import { faces, corners, axes, overlap, settle } from './mass.js'

const D2R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const inPoly = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c }
export const hull = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q) }
  return [...lo.slice(0, -1), ...up.slice(0, -1)]
}
/** The shadow a block throws on level ground, as plan points, or null when the sun is down. */
export function shadow(b, dir) {
  if (dir[2] < 0.02) return null
  const kx = -dir[0] / dir[2], ky = -dir[1] / dir[2], c = corners(b), z0 = b.z || 0, z1 = z0 + b.h
  return hull([...c.map(([x, y]) => [x + kx * z0, y + ky * z0]), ...c.map(([x, y]) => [x + kx * z1, y + ky * z1])])
}

/**
 * o: { blocks(), selected(), sun(): { path: [{ min, dir }], now: dir | null, min } | null, cells(face) -> { v: [0..1], neg: [bool] } | null,
 *      ramp() -> { hot: [colours], cold: [colours] }, storey(), shade(), floors (false: plain solids, any height), labels(), plan (true: a plan, north up), inset() -> { left, right, top, bottom } px,
 *      on: { select(id), edit(phase, block), time(min), view() } }
 */
export class Stage {
  constructor(canvas, o) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.o = o; this.view(); this.R = 40; this.hot = []; this.over = null; this.act = null; this.ptr = new Map(); this.dirty = true
    this.colours(); this.wire()
    new ResizeObserver(() => this.size()).observe(canvas); this.size()
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { this.colours(); this.draw() })
    const tick = () => { if (this.dirty) { this.dirty = false; this.paint() } requestAnimationFrame(tick) }; requestAnimationFrame(tick)
  }
  /** The starting view. A plan looks straight down with north up, and stays there. */
  view() { this.yaw = this.o.plan ? 180 : 205; this.tilt = this.o.plan ? 90 : 31; this.zoom = 1 }
  colours() { const s = getComputedStyle(this.c), v = (n, d) => (s.getPropertyValue(n) || '').trim() || d; this.k = { ink: v('--ink', '#07070A'), mute: v('--mute', '#55555E'), ground: v('--ground', '#fff'), site: v('--site', '#F6F6F8'), lit: v('--lit', '#FFFFFF'), dim: v('--dim', '#E9E9EF'), dim2: v('--dim2', '#DDDDE6'), shade: v('--cast', 'rgb(7 7 10/.13)'), vio: v('--cf-fill', '#7867E6'), sun: v('--sun', '#F2A20C'), mono: v('--mono', 'monospace') } }
  size() { const r = Math.min(window.devicePixelRatio || 1, 2.5), W = this.c.clientWidth, h = this.c.clientHeight; if (!W || !h) return; this.W = W; this.Hh = h; this.c.width = Math.round(W * r); this.c.height = Math.round(h * r); this.r = r; this.fit(true); this.draw() }
  draw() { this.dirty = true }
  /** Frames everything on the site. Eases there unless told to jump. */
  fit(jump = false) {
    const bs = this.o.blocks(); let g = 14, z = 6
    for (const b of bs) { for (const c of corners(b)) g = Math.max(g, Math.hypot(c[0], c[1])); z = Math.max(z, (b.z || 0) + b.h) }
    const R = Math.max(g * 1.12, z * 0.95) + 3
    if (jump || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.R = R; this.draw(); return }
    const from = this.R, t0 = performance.now(), id = (this.easing = {}); const go = (t) => { if (this.easing !== id) return; const u = clamp((t - t0) / 320, 0, 1), e = 1 - (1 - u) ** 3; this.R = from + (R - from) * e; this.draw(); if (u < 1) requestAnimationFrame(go) }; requestAnimationFrame(go)
  }
  cam() {
    const a = this.yaw * D2R, t = this.tilt * D2R, ct = Math.cos(t), st = Math.sin(t), cx = Math.sin(a), cy = Math.cos(a), i = this.o.inset?.() || {}, w = this.W - (i.left || 0) - (i.right || 0), h = this.Hh - (i.top || 0) - (i.bottom || 0)
    const f = Math.min(w / (2.1 * this.R), h / (this.R * (1 + st) * 1.03)), S = this.zoom * f, ox = (i.left || 0) + w / 2, tall = f * this.R * (1 + st), oy = (i.top || 0) + (h - tall) / 2 + f * this.R
    return { S, ox, oy, cx, cy, ct, st, r: [-cy, cx, 0], u: [-st * cx, -st * cy, ct] }
  }
  p(q) { const c = this.k3, z = q[2] || 0; return [c.ox + c.S * (q[0] * c.r[0] + q[1] * c.r[1]), c.oy - c.S * (q[0] * c.u[0] + q[1] * c.u[1] + z * c.u[2])] }
  /** The ground point under a screen point, at height z. */
  floor(sx, sy, z = 0) { const c = this.k3, A = (sx - c.ox) / c.S, B = (c.oy - sy) / c.S - z * c.u[2], d = c.r[0] * c.u[1] - c.r[1] * c.u[0]; return [(A * c.u[1] - c.r[1] * B) / d, (c.r[0] * B - A * c.u[0]) / d] }
  order(bs) {
    // back to front: for each pair, whichever side of a dividing plane faces the viewer is drawn later
    const c = this.k3, n = bs.length, after = bs.map(() => new Set())
    const first = (a, b) => {
      if ((a.z || 0) + a.h <= (b.z || 0) + 0.01) return true
      if ((b.z || 0) + b.h <= (a.z || 0) + 0.01) return false
      const A = corners(a), B = corners(b); let best = null
      for (const [q, P, Q, s] of [[a, A, B, 1], [b, B, A, -1]]) { const { u, v } = axes(q); for (const e of [u, v, [-u[0], -u[1]], [-v[0], -v[1]]]) { const gap = Math.min(...Q.map((p) => p[0] * e[0] + p[1] * e[1])) - Math.max(...P.map((p) => p[0] * e[0] + p[1] * e[1])); if (gap > -0.06 && (!best || gap > best.gap)) best = { gap, near: (e[0] * c.cx + e[1] * c.cy) * s } } }
      return best ? best.near > 0 : a.x * c.cx + a.y * c.cy < b.x * c.cx + b.y * c.cy
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) first(bs[i], bs[j]) ? after[j].add(i) : after[i].add(j)
    const out = [], left = new Set(bs.keys())
    while (left.size) { let pick = [...left].find((i) => ![...after[i]].some((j) => left.has(j))); if (pick == null) pick = [...left][0]; left.delete(pick); out.push(bs[pick]) }
    return out
  }
  poly(q, close = true) { const g = this.g; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath() }
  blob(q, r) { const g = this.g, n = q.length; g.beginPath(); for (let i = 0; i < n; i++) { const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, la / 2, lc / 2); const x0 = b[0] + (a[0] - b[0]) * k / la, y0 = b[1] + (a[1] - b[1]) * k / la; i ? g.lineTo(x0, y0) : g.moveTo(x0, y0); g.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc) } g.closePath() }

  paint() {
    if (!this.W) return
    const g = this.g, k = this.k, o = this.o, bs = settle(o.blocks()); this.k3 = this.cam(); const c = this.k3, sun = o.sun(), sel = o.selected()
    g.setTransform(this.r, 0, 0, this.r, 0, 0); g.clearRect(0, 0, this.W, this.Hh); g.lineJoin = 'round'; g.lineCap = 'round'; this.hot = []
    // the site: one soft disc, with the compass on its edge
    const ring = Array.from({ length: 72 }, (_, i) => this.p([Math.sin(i * 5 * D2R) * this.R, Math.cos(i * 5 * D2R) * this.R, 0]))
    this.poly(ring); g.fillStyle = k.site; g.fill()
    g.font = `400 12px ${k.mono}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const q = this.p([Math.sin(a * D2R) * this.R * 0.93, Math.cos(a * D2R) * this.R * 0.93, 0]); g.fillStyle = t === 'N' ? k.ink : k.mute; g.fillText(t, q[0], q[1]) }
    // shadows, as one shape so they never pile up
    if (sun?.now && sun.now[2] > 0.02) {
      g.save(); this.poly(ring); g.clip(); g.beginPath()
      for (const b of bs) { const s = shadow(b, sun.now); if (s) { s.map((q) => this.p([q[0], q[1], 0])).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath() } }
      g.fillStyle = k.shade; g.fill(); g.restore()
      if (sun.range) { g.save(); this.poly(ring); g.clip(); for (const d of sun.range) { g.beginPath(); for (const b of bs) { const s = shadow(b, d); if (s) { s.map((q) => this.p([q[0], q[1], 0])).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath() } } g.strokeStyle = k.mute; g.globalAlpha = 0.5; g.lineWidth = 0.8; g.stroke() } g.restore() }
    }
    const Rs = this.R * 0.98, sky = (d) => this.p([d[0] * Rs, d[1] * Rs, d[2] * Rs]), front = (d) => d[0] * c.cx + d[1] * c.cy > 0
    const arc = (want) => { if (!sun) return; for (const line of [...(sun.others || []), sun]) { const main = line === sun; g.strokeStyle = main ? k.sun : k.mute; g.lineWidth = main ? 2.2 : 1; g.globalAlpha = main ? 1 : 0.45; let last = null; g.beginPath(); for (const s of line.path) { if (s.dir[2] < 0) { last = null; continue } const q = sky(s.dir); if (last && front(s.dir) === want) { g.moveTo(last[0], last[1]); g.lineTo(q[0], q[1]) } last = q } g.stroke(); g.globalAlpha = 1 } }
    arc(false); if (sun?.now && sun.now[2] >= 0 && !front(sun.now)) this.sunMark(sky(sun.now), sun)
    for (const b of this.order(bs)) this.block(b, sun, sel === b.id)
    arc(true)
    const s = bs.find((b) => b.id === sel); if (s && !o.locked) this.handles(s)
    if (sun?.now && sun.now[2] >= 0 && front(sun.now)) this.sunMark(sky(sun.now), sun)
  }
  sunMark(q, sun) {
    const g = this.g, k = this.k, r = this.act?.kind === 'sun' ? 15 : 13, pts = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.25, v = r * (0.95 + hash(i, 3, 7) * 0.14); return [q[0] + Math.cos(a) * v, q[1] + Math.sin(a) * v] })
    this.blob(pts, 6); g.fillStyle = k.sun; g.fill(); g.lineWidth = 1.5; g.strokeStyle = k.ground; g.stroke()
    if (sun.label) { g.font = `400 12px ${k.mono}`; g.textAlign = q[0] > this.W - 80 ? 'right' : 'left'; g.fillStyle = k.ink; g.fillText(sun.label, q[0] + (q[0] > this.W - 80 ? -22 : 22), q[1]) }
    this.hot.push({ kind: 'sun', x: q[0], y: q[1], r: 26 })
  }
  block(b, sun, sel) {
    const g = this.g, k = this.k, c = this.k3, mass = b.kind === 'mass', st = this.o.storey?.() || 3
    for (const f of faces(b)) {
      if (f.n[0] * c.cx * c.ct + f.n[1] * c.cy * c.ct + f.n[2] * c.st <= 0.002) continue
      const P = (s, t) => this.p([f.o[0] + f.a[0] * s + f.b[0] * t, f.o[1] + f.a[1] * s + f.b[1] * t, f.o[2] + f.a[2] * s + f.b[2] * t]), q = [P(0, 0), P(f.la, 0), P(f.la, f.lb), P(0, f.lb)]
      const lit = sun?.now && sun.now[2] > 0 ? Math.max(0, sun.now[0] * f.n[0] + sun.now[1] * f.n[1] + sun.now[2] * f.n[2]) : 0
      this.poly(q); g.fillStyle = f.az == null ? k.lit : lit > 0.02 ? k.dim : k.dim2; g.fill()
      const cells = mass && this.o.cells?.(b, f.side)
      if (cells) this.tissue(f, P, cells)
      if (f.az != null && mass && this.o.floors !== false) { // floors, and the shades over the glass
        const n = Math.round(b.h / st), D = this.o.shade?.() || 0; g.strokeStyle = k.ink; g.globalAlpha = 0.2; g.lineWidth = 0.7
        if (b.h / n * c.S * c.ct > 5) for (let i = 1; i < n; i++) { const a = P(0, i * b.h / n), e = P(f.la, i * b.h / n); g.beginPath(); g.moveTo(...a); g.lineTo(...e); g.stroke() }
        g.globalAlpha = 1
        if (D > 0.05 && b.h / n * c.S * c.ct > 7) for (let i = 1; i <= n; i++) { const t = i * b.h / n, O = (s) => this.p([f.o[0] + f.a[0] * s + f.n[0] * D, f.o[1] + f.a[1] * s + f.n[1] * D, f.o[2] + t]); this.poly([P(0, t), P(f.la, t), O(f.la), O(0)]); g.fillStyle = k.lit; g.fill(); g.lineWidth = 0.7; g.strokeStyle = k.ink; g.stroke() }
      }
      this.poly(q); g.strokeStyle = mass ? k.ink : k.mute; g.lineWidth = sel ? 1.8 : mass ? 1.1 : 0.9; g.globalAlpha = mass ? 1 : 0.7; g.stroke(); g.globalAlpha = 1
      this.hot.push({ kind: 'body', id: b.id, poly: q })
    }
  }
  /** Each patch of skin as a cell: small where little happens, filling its place where much does. */
  tissue(f, P, { nu, nv, patches, v, neg }) {
    const g = this.g, ramp = this.o.ramp(), ds = f.la / nu, dt = f.lb / nv, e = f.az == null ? 5 : Math.round(f.az) + 11
    const J = (i, j) => [(i + (i > 0 && i < nu ? (hash(i, j, e) - 0.5) * 0.36 : 0)) * ds, (j + (j > 0 && j < nv ? (hash(j, i, e + 91) - 0.5) * 0.36 : 0)) * dt]
    const px = Math.hypot(P(ds, 0)[0] - P(0, 0)[0], P(ds, 0)[1] - P(0, 0)[1]), bins = new Map()
    patches.forEach((p, q) => { const x = clamp(v[q], 0, 1), set = neg?.[q] ? ramp.cold : ramp.hot, col = set[Math.min(set.length - 1, Math.floor(x * set.length))]; if (!bins.has(col)) bins.set(col, []); bins.get(col).push([p, 0.16 + 0.78 * Math.sqrt(x)]) })
    for (const [col, list] of bins) {
      g.beginPath()
      for (const [p, s] of list) {
        const w = [J(p.i, p.j), J(p.i + 1, p.j), J(p.i + 1, p.j + 1), J(p.i, p.j + 1)], m = [(w[0][0] + w[1][0] + w[2][0] + w[3][0]) / 4, (w[0][1] + w[1][1] + w[2][1] + w[3][1]) / 4], q = w.map((a) => P(m[0] + (a[0] - m[0]) * s, m[1] + (a[1] - m[1]) * s))
        if (px * s < 4) { g.moveTo(...q[0]); g.lineTo(...q[1]); g.lineTo(...q[2]); g.lineTo(...q[3]); g.closePath(); continue }
        for (let i = 0; i < 4; i++) { const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4], t = 0.3; const x0 = b[0] + (a[0] - b[0]) * t, y0 = b[1] + (a[1] - b[1]) * t; i ? g.lineTo(x0, y0) : g.moveTo(x0, y0); g.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t) }
        g.closePath()
      }
      g.fillStyle = col; g.fill()
    }
  }
  handles(b) {
    const g = this.g, k = this.k, c = this.k3, z = b.z || 0, st = this.o.storey?.() || 3, { u, v } = axes(b)
    const grip = (q, dir, kind, extra) => {
      const L = Math.hypot(dir[0], dir[1]) || 1, d = [dir[0] / L, dir[1] / L], n = [-d[1], d[0]], on = this.act?.kind === kind && this.act?.side === extra.side || this.over?.kind === kind && this.over?.side === extra.side, a = on ? 13 : 11.5, w = on ? 9.5 : 8.5
      const pt = (x, y) => [q[0] + d[0] * x + n[0] * y, q[1] + d[1] * x + n[1] * y]
      this.blob([pt(-a, -w + 1), pt(a - 1.5, -w), pt(a, w - 1), pt(-a + 1.5, w)], 5.5); g.fillStyle = on ? k.vio : k.ground; g.fill(); g.lineWidth = 1.5; g.strokeStyle = on ? k.vio : k.ink; g.stroke()
      g.strokeStyle = on ? k.ground : k.ink; g.lineWidth = 1.5; g.beginPath()
      if (kind === 'turn') { g.arc(q[0], q[1], 4.2, -2.5, 1.6); const e = [q[0] + 4.2 * Math.cos(1.6), q[1] + 4.2 * Math.sin(1.6)]; g.moveTo(e[0] + 3, e[1] - 2.6); g.lineTo(e[0], e[1]); g.lineTo(e[0] + 2.6, e[1] + 2.6) } else for (const s of [-1, 1]) { const t = pt(s * 5.5, 0), x = pt(s * 2.6, -3), y = pt(s * 2.6, 3); g.moveTo(...x); g.lineTo(...t); g.lineTo(...y) }
      g.stroke(); this.hot.push({ kind, id: b.id, x: q[0], y: q[1], r: 24, ...extra })
    }
    for (const f of faces(b)) {
      const see = f.n[0] * c.cx * c.ct + f.n[1] * c.cy * c.ct + f.n[2] * c.st; if (see <= 0.12) continue
      let at = [0.5, 0.5] // a roof with something standing on it is gripped where it is bare
      if (f.side === 'top') { const on = this.o.blocks().filter((x) => x !== b && Math.abs((x.z || 0) - z - b.h) < 0.05); at = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.12], [0.12, 0.5], [0.88, 0.5], [0.5, 0.88]].find(([s, t]) => { const p = [f.o[0] + f.a[0] * f.la * s + f.b[0] * f.lb * t, f.o[1] + f.a[1] * f.la * s + f.b[1] * f.lb * t]; return !on.some((x) => overlap(x, { x: p[0], y: p[1], w: 0.4, d: 0.4, rot: 0 }, 0)) }) || at }
      const m = [0, 1, 2].map((i) => f.o[i] + f.a[i] * f.la * at[0] + f.b[i] * f.lb * at[1]), q = this.p(m), e = this.p([m[0] + f.n[0], m[1] + f.n[1], m[2] + f.n[2]])
      grip(q, [e[0] - q[0], e[1] - q[1]], 'pull', { side: f.side })
    }
    // turn: at whichever ground corner is nearest the viewer
    const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [b.x + u[0] * s * b.w / 2 + v[0] * t * b.d / 2, b.y + u[1] * s * b.w / 2 + v[1] * t * b.d / 2]), near = cs.reduce((a, p) => (p[0] * c.cx + p[1] * c.cy > a[0] * c.cx + a[1] * c.cy ? p : a)), out = Math.hypot(near[0] - b.x, near[1] - b.y), gap = 26 / c.S
    this.turnAt = [near[0] + (near[0] - b.x) / out * gap, near[1] + (near[1] - b.y) / out * gap]; grip(this.p([...this.turnAt, z]), [1, 0], 'turn', { side: 'turn' })
    // sizes, on the two ground edges that meet at the near corner
    if (this.o.labels?.() !== false) {
      g.font = `400 12px ${k.mono}`; g.textAlign = 'center'; const say = (t, q) => { const w = g.measureText(t).width; g.globalAlpha = 0.88; g.fillStyle = k.ground; g.beginPath(); g.roundRect(q[0] - w / 2 - 5, q[1] - 9, w + 10, 18, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = k.ink; g.fillText(t, q[0], q[1] + 0.5) }
      const su = Math.sign((near[0] - b.x) * u[0] + (near[1] - b.y) * u[1]), sv = Math.sign((near[0] - b.x) * v[0] + (near[1] - b.y) * v[1]), off = 17 / c.S
      say(`${+b.w.toFixed(1)} m`, this.p([b.x + v[0] * sv * (b.d / 2 + off) - u[0] * su * b.w * 0.18, b.y + v[1] * sv * (b.d / 2 + off) - u[1] * su * b.w * 0.18, z]))
      say(`${+b.d.toFixed(1)} m`, this.p([b.x + u[0] * su * (b.w / 2 + off) - v[0] * sv * b.d * 0.18, b.y + u[1] * su * (b.w / 2 + off) - v[1] * sv * b.d * 0.18, z]))
      const top = this.p([b.x, b.y, z + b.h]); top[1] = Math.min(...corners(b).map((q) => this.p([q[0], q[1], z + b.h])[1])) + 14; say(b.kind === 'mass' && this.o.floors !== false ? `${Math.round(b.h / st)} floors, ${+b.h.toFixed(1)} m` : `${+b.h.toFixed(1)} m high`, [top[0], top[1] - 30])
    }
  }

  // ---- hands ---------------------------------------------------------------------------------------------------
  hit(x, y) {
    if (!this.k3) return null
    let best = null; for (const h of this.hot) if (h.x != null) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && (!best || d < best.d)) best = { ...h, d } }
    if (best) return best
    for (let i = this.hot.length - 1; i >= 0; i--) { const h = this.hot[i]; if (h.poly && inPoly([x, y], h.poly)) return h }
    return null
  }
  wire() {
    const c = this.c, o = this.o, at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    // on a phone a thumb on bare ground still scrolls the page; on a block, a grip or the sun it works the drawing
    c.addEventListener('touchstart', (e) => { const t = e.touches[0], h = e.touches.length > 1 || this.hit(...at(t)); if (h && !(h.kind === 'body' && o.locked)) e.preventDefault() }, { passive: false })
    c.addEventListener('pointerdown', (e) => {
      if (e.button) return
      const [x, y] = at(e); this.ptr.set(e.pointerId, [x, y]); c.setPointerCapture(e.pointerId); if (e.pointerType !== 'touch') c.focus({ preventScroll: true })
      if (this.ptr.size === 2 && !o.plan) { const [a, b] = [...this.ptr.values()]; this.finish(false); this.act = { kind: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: this.zoom }; return }
      const h = this.hit(x, y), b = h?.id && o.blocks().find((v) => v.id === h.id)
      if (h?.kind === 'sun') this.act = { kind: 'sun' }
      else if (b && !o.locked) {
        if (h.kind === 'body') { o.on.select?.(b.id); const z = b.z || 0, f = this.floor(x, y, z); this.act = { kind: 'move', id: b.id, dx: b.x - f[0], dy: b.y - f[1], z, x, y, was: { ...b }, moved: false } }
        else { const f = faces(b).find((v) => v.side === h.side); this.act = { kind: h.kind, side: h.side, id: b.id, x, y, n: f?.n, was: { ...b }, moved: true, a0: h.kind === 'turn' ? this.angle(b, x, y) : 0 }; o.on.edit?.('start', b) }
      } else this.act = { kind: 'orbit', x, y, yaw: this.yaw, tilt: this.tilt, moved: false, touch: e.pointerType === 'touch' }
      this.draw()
    })
    c.addEventListener('pointermove', (e) => {
      const [x, y] = at(e)
      if (!this.ptr.has(e.pointerId)) { const h = this.hit(x, y); const key = h && `${h.kind}${h.side || ''}${h.id || ''}`; c.style.cursor = !h ? 'grab' : h.kind === 'body' ? (o.locked ? 'grab' : 'move') : h.kind === 'sun' || h.kind === 'turn' ? 'grab' : 'ns-resize'; if (key !== this.overKey) { this.overKey = key; this.over = h; this.draw() } return }
      this.ptr.set(e.pointerId, [x, y]); const a = this.act; if (!a) return
      if (a.kind === 'pinch') { const [p, q] = [...this.ptr.values()]; if (q) { this.zoom = clamp(a.zoom * Math.hypot(p[0] - q[0], p[1] - q[1]) / a.d, 0.5, 4); this.draw() } return }
      if (a.kind === 'orbit' && o.plan) return
      if (a.kind === 'orbit') { a.moved = true; this.yaw = (((a.yaw + (x - a.x) * 0.45) % 360) + 360) % 360; if (!a.touch) this.tilt = clamp(a.tilt + (y - a.y) * 0.25, 12, 78); this.draw(); return }
      if (a.kind === 'sun') { this.dragSun(x, y); return }
      const b = o.blocks().find((v) => v.id === a.id); if (!b) return
      if (a.kind === 'move') {
        if (!a.moved) { if (Math.hypot(x - a.x, y - a.y) < 4) return; a.moved = true; o.on.edit?.('start', b, true) }
        const f = this.floor(x, y, a.z); b.x = Math.round((f[0] + a.dx) * 2) / 2; b.y = Math.round((f[1] + a.dy) * 2) / 2; if (!e.altKey) this.snap(b)
      } else if (a.kind === 'pull') this.pull(b, a, x, y, e.altKey)
      else if (a.kind === 'turn') { const t = a.was.rot + this.angle(b, x, y) - a.a0, s = e.shiftKey || e.altKey ? 1 : 5; b.rot = ((Math.round(t / s) * s % 360) + 360) % 360 }
      o.on.edit?.('drag', b); this.draw()
    })
    const up = (e) => { if (!this.ptr.delete(e.pointerId)) return; this.finish(true) }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('wheel', (e) => { if (o.plan || (!e.ctrlKey && !e.metaKey && document.activeElement !== c)) return; e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * 0.0016), 0.5, 4); this.draw() }, { passive: false })
    c.addEventListener('dblclick', (e) => { if (!this.hit(...at(e))) { this.view(); this.fit() } })
  }
  finish(ok) {
    const a = this.act; this.act = null; if (!a) return
    if (a.kind === 'orbit') { if (ok && !a.moved && !this.o.locked) this.o.on.select?.(null); this.o.on.view?.() }
    else if (a.kind === 'sun') this.o.on.time?.(null, true)
    else if (a.id && a.moved) { this.o.on.edit?.('end', this.o.blocks().find((v) => v.id === a.id)); this.fit() }
    this.draw()
  }
  angle(b, x, y) { const f = this.floor(x, y, b.z || 0); return Math.atan2(f[0] - b.x, f[1] - b.y) / D2R }
  dragSun(x, y) { const s = this.o.sun(), Rs = this.R * 0.98; let best = null; for (const p of s.path) { if (p.dir[2] < 0) continue; const q = this.p([p.dir[0] * Rs, p.dir[1] * Rs, p.dir[2] * Rs]), d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (!best || d < best.d) best = { d, min: p.min } } if (best) this.o.on.time?.(best.min) }
  pull(b, a, x, y, free) {
    const o0 = this.p([0, 0, 0]), o1 = this.p(a.n), s = [o1[0] - o0[0], o1[1] - o0[1]], t = ((x - a.x) * s[0] + (y - a.y) * s[1]) / (s[0] ** 2 + s[1] ** 2 || 1), st = this.o.storey?.() || 3, w = a.was, was = { ...b }
    if (a.side === 'top') { const h = w.h + t; b.h = free ? clamp(Math.round(h * 10) / 10, 1, 400) : b.kind === 'mass' && this.o.floors !== false ? clamp(Math.round(h / st), 1, 100) * st : clamp(Math.round(h), 1, 400); b.h = +b.h.toFixed(2); return }
    const key = a.side === 'left' || a.side === 'right' ? 'w' : 'd', step = free ? 0.1 : 0.5, size = clamp(Math.round((w[key] + t) / step) * step, 2, 300), m = (size - w[key]) / 2
    b[key] = +size.toFixed(2); b.x = w.x + a.n[0] * m; b.y = w.y + a.n[1] * m
    // a face stops at a neighbour standing on the same ground rather than running into it
    if (this.o.blocks().some((q) => q !== b && !overlap(q, { ...was }) && overlap(q, b) && (q.z || 0) < (b.z || 0) + b.h && (b.z || 0) < (q.z || 0) + q.h)) Object.assign(b, { w: was.w, d: was.d, x: was.x, y: was.y })
  }
  /** Close edges of blocks that stand square to each other meet. */
  snap(b) {
    let best = [1.01, 0, 0]; const near = []
    for (const q of this.o.blocks()) {
      if (q === b || Math.abs((((b.rot - q.rot) % 90) + 90) % 90) > 0.01) continue
      const { u, v } = axes(q), t = Math.round((((b.rot - q.rot) % 180) + 180) % 180) === 90, bw = t ? b.d : b.w, bd = t ? b.w : b.d, dx = b.x - q.x, dy = b.y - q.y, p = dx * u[0] + dy * u[1], r = dx * v[0] + dy * v[1]
      if (Math.abs(p) > (q.w + bw) / 2 + 1.5 || Math.abs(r) > (q.d + bd) / 2 + 1.5) continue
      for (const [val, set, e] of [[p, [(q.w + bw) / 2, -(q.w + bw) / 2, (q.w - bw) / 2, -(q.w - bw) / 2], u], [r, [(q.d + bd) / 2, -(q.d + bd) / 2, (q.d - bd) / 2, -(q.d - bd) / 2], v]]) { let m = [1.01, 0]; for (const s of set) if (Math.abs(s - val) < m[0]) m = [Math.abs(s - val), s - val]; if (m[0] <= 1) near.push([m[0], e[0] * m[1], e[1] * m[1]]) }
    }
    near.sort((a, c) => a[0] - c[0]); if (near[0]) { best = near[0]; b.x += best[1]; b.y += best[2]; const other = near.find((n) => Math.abs(n[1] * best[1] + n[2] * best[2]) < 1e-6 && n !== best && (n[1] || n[2])); if (other) { b.x += other[1]; b.y += other[2] } }
  }
}
