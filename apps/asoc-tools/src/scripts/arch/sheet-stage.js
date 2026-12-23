// sheet-stage.js: the working drawing as an architect draws it. The same hands as Stage, a different pen: weights that
// step from outline to edge to surface, shadows laid in solid, heat laid on as strokes that thicken with the amount,
// dimension strings with slashes, a north point, and in plan a real scale, a section line and a scale bar.
import { faces, corners, axes, settle, overlap } from './mass.js'
import { Stage, hull, shadow } from './stage.js'
import { PEN, HAND, nib, track, caps, scaleFor, pxAt, barFor, specks } from './pen.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export class SheetStage extends Stage {
  colours() {
    super.colours(); const s = getComputedStyle(this.c), v = (n, d) => (s.getPropertyValue(n) || '').trim() || d
    Object.assign(this.k, { heat: v('--ember', '#E2430F'), paper: v('--paper', '#fff'), dark: v('--night', '') === '1' }); this.tile = null
  }
  letters(px) { this.g.font = `400 ${px}px ${HAND}`; this.px = px }
  /** Lettering with a clearing of paper behind it, so it reads over any line. Each letter is placed by hand: not every
   *  browser can space letters on a canvas, and this keeps the font's own kerning. */
  say(t, x, y, { at = 'center', halo = 4, turn = 0, col = this.k.ink } = {}) {
    const g = this.g, gap = this.px * track(this.px), pen = nib(this.px); g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; t = [...caps(t)]
    const run = t.map((_, i) => g.measureText(t.slice(0, i + 1).join('')).width - g.measureText(t[i]).width + i * gap), wide = g.measureText(t.join('')).width + (t.length - 1) * gap, x0 = at === 'center' ? -wide / 2 : at === 'right' ? -wide : 0, y0 = this.px * 0.35
    const each = (f) => t.forEach((q, i) => q !== ' ' && f(q, x0 + run[i], y0))
    if (halo) { g.strokeStyle = this.k.paper; g.lineWidth = halo * 2; each((...q) => g.strokeText(...q)) }
    g.fillStyle = g.strokeStyle = col; each((...q) => g.fillText(...q)); if (pen) { g.lineWidth = pen; each((...q) => g.strokeText(...q)) } g.restore()
  }
  /** Shadow: solid and grainy by day, strokes on a dark sheet, where solid black would vanish. */
  shade() {
    if (this.tile) return this.tile
    const T = 120, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d')
    if (this.k.dark) { g.strokeStyle = this.k.mute; g.lineWidth = 1; for (let i = -T; i < T; i += 5) { g.beginPath(); g.moveTo(i, T); g.lineTo(i + T, 0); g.stroke() } } else { g.fillStyle = this.k.ink; g.fillRect(0, 0, T, T); g.fillStyle = this.k.paper; for (const [x, y, r] of specks(T, 300)) { g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.fill() } }
    return (this.tile = this.g.createPattern(c, 'repeat'))
  }
  cam() {
    const c = super.cam()
    if (!this.o.plan) { c.S *= 1.1; c.oy += c.S * this.R * 0.02; return c }
    // a plan sits in the middle of its paper, at the largest scale in use that holds the blocks and the sun's path
    const i = this.o.inset(), w = this.W - i.left - i.right, h = this.Hh - i.top - i.bottom, q = [...this.o.blocks().flatMap((b) => corners(b)), ...(this.o.sun()?.path || []).filter((s) => s.dir[2] > 0).map((s) => [s.dir[0] * this.R * 0.98, s.dir[1] * this.R * 0.98])]
    if (this.act && this.held) Object.assign(c, this.held)
    else if (q.length) { const f = (k) => [Math.min(...q.map((p) => p[k])), Math.max(...q.map((p) => p[k]))], [x0, x1] = f(0), [y0, y1] = f(1); this.scale = scaleFor(Math.min((w - 46) / (x1 - x0), (h - 56) / (y1 - y0))); c.S = pxAt(this.scale); c.ox = i.left + w / 2 - (x0 + x1) / 2 * c.S; c.oy = i.top + h / 2 + (y0 + y1) / 2 * c.S; this.held = { S: c.S, ox: c.ox, oy: c.oy } }
    return c
  }
  stroke(pts, w, col = this.k.ink, close = false) { this.poly(pts, close); this.g.lineWidth = w; this.g.strokeStyle = col; this.g.stroke() }

  paint() {
    if (!this.W) return
    const g = this.g, k = this.k, o = this.o, bs = settle(o.blocks()), c = (this.k3 = this.cam()), sun = o.sun(), sel = o.selected(), plan = o.plan
    g.setTransform(this.r, 0, 0, this.r, 0, 0); g.clearRect(0, 0, this.W, this.Hh); g.lineJoin = 'round'; g.lineCap = 'butt'; this.hot = []
    const up = sun?.now && sun.now[2] > 0.02
    // the shadows of a working day, laid over each other as outlines: where they gather, the ground is dark for longest
    for (const dir of sun?.range || []) for (const b of bs) { const s = shadow(b, dir); if (s) { this.poly(s.map((q) => { const d = Math.hypot(q[0], q[1]), m = this.R * 2.4; return this.p([...(d > m ? [q[0] * m / d, q[1] * m / d] : q), 0]) }), true); g.fillStyle = k.ink; g.globalAlpha = 0.09; g.fill(); g.globalAlpha = 1; g.lineWidth = PEN.hair; g.strokeStyle = k.ink; g.stroke() } }
    if (up) {
      g.save(); g.beginPath(); const far = this.R * 2.4, cut = (q) => { const d = Math.hypot(q[0], q[1]); return d > far ? [q[0] * far / d, q[1] * far / d] : q }
      for (const b of bs) { const s = shadow(b, sun.now); if (s) { s.map((q) => this.p([...cut(q), 0])).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath() } }
      g.fillStyle = this.shade(); g.fill('nonzero'); g.restore()
    }
    const Rs = this.R * 0.98, sky = (d) => this.p([d[0] * Rs, d[1] * Rs, d[2] * Rs]), front = (d) => plan || d[0] * c.cx + d[1] * c.cy > 0
    const arc = (want) => {
      if (!sun) return; let last = null; g.beginPath(); for (const s of sun.path) { if (s.dir[2] < 0) { last = null; continue } const q = sky(s.dir); if (last && front(s.dir) === want) { g.moveTo(...last); g.lineTo(...q) } last = q } g.strokeStyle = k.ink; g.lineWidth = PEN.line; g.stroke()
      this.letters(15); for (const s of sun.path) { if (s.min % 60 || s.dir[2] < 0.01 || front(s.dir) !== want) continue; const q = sky(s.dir), m = this.p([0, 0, 0]), L = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1, u = [(q[0] - m[0]) / L, (q[1] - m[1]) / L], big = s.min % 180 === 0; this.stroke([[q[0] - u[0] * (big ? 5 : 2.5), q[1] - u[1] * (big ? 5 : 2.5)], [q[0] + u[0] * (big ? 5 : 2.5), q[1] + u[1] * (big ? 5 : 2.5)]], big ? PEN.edge : PEN.line); const t = [q[0] + u[0] * 16, q[1] + u[1] * 14]; if (big && !this.bySun(t, sun)) this.say(String(s.min / 60), ...t) }
    }
    for (const q of sun?.others || []) { g.beginPath(); let last = null; for (const s of q.path) { if (s.dir[2] < 0) { last = null; continue } const e = sky(s.dir); if (last) { g.moveTo(...last); g.lineTo(...e) } last = e } g.setLineDash([7, 5]); g.lineWidth = PEN.hair; g.strokeStyle = k.ink; g.stroke(); g.setLineDash([]) }
    if (plan) arc(true); else { arc(false); this.north(this.p([0, this.R * 0.98, 0]), 17) }
    if (up && !front(sun.now)) this.sunMark(sky(sun.now), sun)
    for (const b of this.order(bs)) this.block(b, sun, sel === b.id)
    if (!plan) arc(true)
    const s = bs.find((b) => b.id === sel)
    if (plan) { this.marks(bs, s, c); if (up && s) { const q = sky(sun.now), e = this.p([s.x, s.y, 0]); g.setLineDash([9, 4, 2, 4]); this.stroke([q, e], PEN.line); g.setLineDash([]) } }
    if (s) { this.strings(s); if (!o.locked) this.handles(s) }
    if (up && front(sun.now)) this.sunMark(sky(sun.now), sun)
  }
  /** Is a point under the sun, or under the hour lettered beside it? */
  bySun(t, sun) {
    if (!sun || sun.now[2] <= 0) return false
    const R = this.R * 0.98, q = this.p(sun.now.map((v) => v * R)), dx = t[0] - q[0], dy = t[1] - q[1], w = this.o.plan || !sun.label ? 0 : 84
    return Math.abs(dy) < 25 && (q[0] > this.W - 100 ? dx < 26 && dx > -26 - w : dx > -26 && dx < 26 + w)
  }
  sunMark(q, sun) {
    const g = this.g, k = this.k, r = this.act?.kind === 'sun' ? 17 : this.o.plan ? 11 : 15
    g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fillStyle = k.sun; g.fill(); g.lineWidth = PEN.outline; g.strokeStyle = k.ink; g.stroke()
    if (sun.label && !this.o.plan) { this.letters(19); const left = q[0] > this.W - 100; this.say(sun.label, q[0] + (left ? -26 : 26), q[1], { at: left ? 'right' : 'left' }) }
    this.hot.push({ kind: 'sun', x: q[0], y: q[1], r: 26 })
  }
  /** A north point lying on the ground: half filled, as on a drawing. */
  north(q, r) {
    const g = this.g, k = this.k, c = this.k3, m = (e, n) => [q[0] + r * (e * c.r[0] + n * c.r[1]), q[1] - r * (e * c.u[0] + n * c.u[1])]
    this.poly(Array.from({ length: 40 }, (_, i) => m(Math.sin(i * Math.PI / 20), Math.cos(i * Math.PI / 20)))); g.lineWidth = PEN.edge; g.strokeStyle = k.ink; g.stroke()
    this.poly([m(0, 1.45), m(-0.42, -0.9), m(0, -0.5)]); g.fillStyle = k.ink; g.fill(); this.stroke([m(0, 1.45), m(0.42, -0.9), m(0, -0.5)], PEN.edge, k.ink, true)
    this.letters(17); this.say('N', ...m(0, 2.2))
  }
  block(b, sun, sel) {
    const g = this.g, k = this.k, c = this.k3, mass = b.kind === 'mass', st = this.o.storey?.() || 3, z = b.z || 0
    for (const f of faces(b)) {
      if (f.n[0] * c.cx * c.ct + f.n[1] * c.cy * c.ct + f.n[2] * c.st <= 0.002) continue
      const P = (s, t) => this.p([f.o[0] + f.a[0] * s + f.b[0] * t, f.o[1] + f.a[1] * s + f.b[1] * t, f.o[2] + f.a[2] * s + f.b[2] * t]), q = [P(0, 0), P(f.la, 0), P(f.la, f.lb), P(0, f.lb)]
      const lit = sun?.now && sun.now[2] > 0 ? Math.max(0, sun.now[0] * f.n[0] + sun.now[1] * f.n[1] + sun.now[2] * f.n[2]) : 0
      this.poly(q); g.fillStyle = k.paper; g.fill()
      const cells = mass && this.o.cells?.(b, f.side)
      if (cells) this.tissue(f, P, cells); else if (f.az != null && lit <= 0.02) this.engrave(f, P, () => 0.17, k.ink, 5.5)
      if (f.az != null && mass) {
        const n = Math.round(b.h / st), D = this.o.shade?.() || 0
        if (this.o.floors !== false && b.h / n * c.S * c.ct > 5) for (let i = 1; i < n; i++) this.stroke([P(0, i * b.h / n), P(f.la, i * b.h / n)], PEN.hair)
        if (D > 0.05 && b.h / n * c.S * c.ct > 7) for (let i = 1; i <= n; i++) { const t = i * b.h / n, O = (s) => this.p([f.o[0] + f.a[0] * s + f.n[0] * D, f.o[1] + f.a[1] * s + f.n[1] * D, f.o[2] + t]); this.poly([P(0, t), P(f.la, t), O(f.la), O(0)]); g.fillStyle = k.paper; g.fill(); g.lineWidth = PEN.line; g.strokeStyle = k.ink; g.stroke() }
      }
      this.stroke(q, PEN.edge, k.ink, true); this.hot.push({ kind: 'body', id: b.id, poly: q })
    }
    this.stroke(hull(corners(b).flatMap(([x, y]) => [this.p([x, y, z]), this.p([x, y, z + b.h])])), mass ? PEN.outline + (sel ? 0.6 : 0) : PEN.edge + 0.4, k.ink, true)
  }
  /** Heat as strokes across the skin: up the walls, along the roof. Ink covers as much of a place as the scale it reaches. */
  tissue(f, P, { nu, nv, patches, v, neg }) {
    const G = new Float32Array(nu * nv).fill(-9); patches.forEach((p, q) => { G[p.j * nu + p.i] = clamp(v[q], 0, 1) * (neg?.[q] ? -1 : 1) })
    const get = (i, j) => { const x = G[clamp(j, 0, nv - 1) * nu + clamp(i, 0, nu - 1)]; return x < -5 ? null : x }
    const at = (s, t) => { const x = s / f.la * nu - 0.5, y = t / f.lb * nv - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j; let a = 0, n = 0; for (const [p, q, e] of [[i, j, (1 - u) * (1 - w)], [i + 1, j, u * (1 - w)], [i, j + 1, (1 - u) * w], [i + 1, j + 1, u * w]]) { const z = get(p, q); if (z != null) { a += z * e; n += e } } return n > 0.01 ? a / n : 0 }
    const hot = this.o.ramp(), gap = this.W < 520 ? 3.6 : 4.4
    this.engrave(f, P, (s, t) => Math.max(0, at(s, t)), hot.hot, gap); if (neg && Array.prototype.some.call(neg, Boolean)) this.engrave(f, P, (s, t) => Math.max(0, -at(s, t)), hot.cold, gap)
  }
  engrave(f, P, at, col, gap) {
    const g = this.g, o = P(0, 0), a = P(f.la, 0), b = P(0, f.lb), A = [a[0] - o[0], a[1] - o[1]], B = [b[0] - o[0], b[1] - o[1]], area = Math.abs(A[0] * B[1] - A[1] * B[0]), wall = f.az != null
    const run = wall ? B : A, len = Math.hypot(...run) || 1, across = area / len, n = Math.max(2, Math.round(across / gap)), m = clamp(Math.round(len / 9), 2, 40), W = wall ? f.la : f.lb, H = wall ? f.lb : f.la, d = W / n, Q = (x, y) => (wall ? P(x, y) : P(y, x))
    g.beginPath()
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * d, w = Array.from({ length: m + 1 }, (_, j) => { const y = j / m * H, v = wall ? at(x, y) : at(y, x); return v < 0.012 ? 0 : v * d * 0.47 }); let from = -1
      for (let j = 0; j <= m + 1; j++) {
        const on = j <= m && w[j] > 0
        if (on && from < 0) from = j
        if (!on && from >= 0) { const to = j - 1, y = (q) => q / m * H; g.moveTo(...Q(x, y(Math.max(0, from - 0.5)))); for (let q = from; q <= to; q++) g.lineTo(...Q(x - w[q], y(q))); g.lineTo(...Q(x, y(Math.min(m, to + 0.5)))); for (let q = to; q >= from; q--) g.lineTo(...Q(x + w[q], y(q))); g.closePath(); from = -1 }
      }
    }
    g.fillStyle = col; g.fill()
  }
  /** Sizes of the chosen block, as strings with slashes. Metres. */
  strings(b) {
    const c = this.k3, z = b.z || 0, { u, v } = axes(b), cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => ({ s, t, q: [b.x + u[0] * s * b.w / 2 + v[0] * t * b.d / 2, b.y + u[1] * s * b.w / 2 + v[1] * t * b.d / 2] })), near = cs.reduce((a, p) => (p.q[0] * c.cx + p.q[1] * c.cy > a.q[0] * c.cx + a.q[1] * c.cy ? p : a))
    const other = (s, t) => cs.find((k) => k.s === s && k.t === t).q, off = (this.o.plan ? 20 : 26) / c.S, P = (q, d, e) => this.p([q[0] + d[0] * e, q[1] + d[1] * e, z])
    const run = (p, q, d, text) => {
      this.stroke([P(p, d, 5 / c.S), P(p, d, off + 6 / c.S)], PEN.hair); this.stroke([P(q, d, 5 / c.S), P(q, d, off + 6 / c.S)], PEN.hair)
      const A = P(p, d, off), B = P(q, d, off), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, e = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; this.stroke([[A[0] - e[0] * 6, A[1] - e[1] * 6], [B[0] + e[0] * 6, B[1] + e[1] * 6]], PEN.line)
      for (const q of [A, B]) this.stroke([[q[0] - 4, q[1] + 4], [q[0] + 4, q[1] - 4]], PEN.outline - 0.4)
      let r = Math.atan2(e[1], e[0]); if (r > Math.PI / 2 || r <= -Math.PI / 2) r += Math.PI; this.letters(16); this.say(text, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, { turn: r })
    }
    run(near.q, other(-near.s, near.t), [v[0] * near.t, v[1] * near.t], (+b.w).toFixed(1)); run(near.q, other(near.s, -near.t), [u[0] * near.s, u[1] * near.s], (+b.d).toFixed(1))
    if (this.o.plan) return
    // height, off whichever side of the block stands clear
    const flat = cs.map((k) => ({ ...k, x: this.p([...k.q, z])[0] })).sort((a, b2) => a.x - b2.x), side = this.p([b.x, b.y, 0])[0] > this.W * 0.42 ? flat[3] : flat[0], e = side === flat[3] ? 1 : -1, A = this.p([...side.q, z]), B = this.p([...side.q, z + b.h]), x = A[0] + e * 26
    this.stroke([[A[0] + e * 5, A[1]], [x + e * 6, A[1]]], PEN.hair); this.stroke([[B[0] + e * 5, B[1]], [x + e * 6, B[1]]], PEN.hair); this.stroke([[x, A[1] + 6], [x, B[1] - 6]], PEN.line)
    for (const q of [A[1], B[1]]) this.stroke([[x - 4, q + 4], [x + 4, q - 4]], PEN.outline - 0.4)
    this.letters(16); this.say(b.h.toFixed(1), x, (A[1] + B[1]) / 2, { turn: -Math.PI / 2 })
    if (b.kind === 'mass' && this.o.floors !== false) { const n = Math.round(b.h / (this.o.storey?.() || 3)); this.say(`${n} floor${n > 1 ? 's' : ''}`, x + e * 12, B[1] - 14, { at: e > 0 ? 'left' : 'right' }) }
  }
  handles(b) {
    const g = this.g, k = this.k, c = this.k3, plan = this.o.plan, z = b.z || 0
    const hot = (kind, side) => (this.act?.kind === kind && this.act?.side === side) || (this.over?.kind === kind && this.over?.side === side && this.over?.id === b.id)
    const grip = (q, dir, side) => {
      const L = Math.hypot(...dir) || 1, d = [dir[0] / L, dir[1] / L], n = [-d[1], d[0]], on = hot('pull', side), a = plan ? (on ? 5.5 : 4.2) : on ? 7 : 5.5, pt = (x, y) => [q[0] + d[0] * x + n[0] * y, q[1] + d[1] * x + n[1] * y]
      if (!plan || on) for (const s of [-1, 1]) { this.poly([pt(s * (a + 10), 0), pt(s * (a + 3.5), -4.5), pt(s * (a + 3.5), 4.5)]); g.lineWidth = 3; g.strokeStyle = k.paper; g.stroke(); g.fillStyle = k.vio; g.fill() }
      this.poly([pt(-a, -a), pt(a, -a), pt(a, a), pt(-a, a)]); g.lineWidth = 3; g.strokeStyle = k.paper; g.stroke(); g.fillStyle = k.vio; g.fill(); this.hot.push({ kind: 'pull', id: b.id, x: q[0], y: q[1], r: plan ? 14 : 24, side })
    }
    for (const f of faces(b)) {
      const see = f.n[0] * c.cx * c.ct + f.n[1] * c.cy * c.ct + f.n[2] * c.st; if (plan ? f.az == null : see <= 0.12) continue
      let at = [0.5, 0.5]
      if (f.side === 'top') { const on = this.o.blocks().filter((x) => x !== b && Math.abs((x.z || 0) - z - b.h) < 0.05); at = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.12], [0.12, 0.5], [0.88, 0.5], [0.5, 0.88]].find(([s, t]) => { const p = [f.o[0] + f.a[0] * f.la * s + f.b[0] * f.lb * t, f.o[1] + f.a[1] * f.la * s + f.b[1] * f.lb * t]; return !on.some((x) => overlap(x, { x: p[0], y: p[1], w: 0.4, d: 0.4, rot: 0 }, 0)) }) || at }
      const m = [0, 1, 2].map((i) => f.o[i] + f.a[i] * f.la * at[0] + f.b[i] * f.lb * at[1]), q = this.p(m), e = this.p([m[0] + f.n[0], m[1] + f.n[1], m[2] + f.n[2]]); grip(q, [e[0] - q[0], e[1] - q[1]], f.side)
    }
    const near = corners(b).reduce((a, p) => (p[0] * c.cx + p[1] * c.cy > a[0] * c.cx + a[1] * c.cy ? p : a)), out = Math.hypot(near[0] - b.x, near[1] - b.y), gap = (plan ? 24 : 34) / c.S, q = this.p([near[0] + (near[0] - b.x) / out * gap, near[1] + (near[1] - b.y) / out * gap, z]), on = hot('turn', 'turn')
    g.beginPath(); g.arc(q[0], q[1], on ? 10 : 8.5, -0.5, 4.6); g.lineWidth = 6; g.strokeStyle = k.paper; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = k.vio; g.stroke()
    { const r = on ? 10 : 8.5, a = -0.5, e = [q[0] + r * Math.cos(a), q[1] + r * Math.sin(a)]; this.poly([[e[0] - 5, e[1] + 1], [e[0] + 5.5, e[1] + 2], [e[0] + 1, e[1] - 6.5]]); g.fillStyle = k.vio; g.fill() }
    this.hot.push({ kind: 'turn', id: b.id, x: q[0], y: q[1], r: plan ? 16 : 22, side: 'turn' })
  }
  /** What a plan carries besides the plan: roof levels, the section line, north, and a bar to measure by. */
  marks(bs, s, c) {
    const g = this.g, k = this.k; this.letters(15)
    for (const b of bs) { if (Math.min(b.w, b.d) * c.S < (b === s ? 76 : 34) || (s && b !== s && Math.abs(s.x - b.x) < s.w / 2 + 7 && Math.abs(s.y - b.y) < s.d / 2 + 4) || bs.some((x) => x !== b && (x.z || 0) > (b.z || 0) && Math.abs(x.x - b.x) < x.w / 2 && Math.abs(x.y - b.y) < x.d / 2)) continue; const q = this.p([b.x, b.y, 0]); if (this.bySun(q, this.o.sun?.())) q[1] += 24; this.say(`+${((b.z || 0) + b.h).toFixed(1)}`, q[0], q[1]) }
    const y = this.o.cut?.(); if (y == null) return
    const a = this.p([0, y, 0]), x0 = 16, x1 = this.W - 16; g.setLineDash([22, 5, 4, 5]); this.stroke([[x0 + 10, a[1]], [x1 - 10, a[1]]], PEN.line); g.setLineDash([])
    for (const [x, e] of [[x0, 1], [x1, -1]]) { this.stroke([[x, a[1]], [x + e * 20, a[1]]], PEN.cut); this.stroke([[x, a[1] + 1.6], [x, a[1] - 15]], PEN.edge); this.poly([[x, a[1] - 22], [x - 4.5, a[1] - 13], [x + 4.5, a[1] - 13]]); g.fillStyle = k.ink; g.fill(); this.letters(17); this.say('A', x + e * 14, a[1] - 14) }
    this.north([24, this.Hh - 30], 14)
    const [step, n] = barFor(c.S, Math.min(170, this.W * 0.42)), L = step * n * c.S, bx = this.W - 14 - L, by = this.Hh - 16
    for (let i = 0; i < n; i++) { g.beginPath(); g.rect(bx + i * step * c.S, by, step * c.S, 5); g.fillStyle = i % 2 ? k.paper : k.ink; g.fill(); g.lineWidth = PEN.line; g.strokeStyle = k.ink; g.stroke() }
    this.letters(15); for (let i = 0; i <= n; i += 2) this.say(i === n ? `${i * step} m` : String(i * step), bx + i * step * c.S, by - 9)
  }
}
