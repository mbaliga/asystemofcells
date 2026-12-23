// Controls drawn on a canvas: the layer rail, the move scrubber, and the plate seen from above for
// browsers without 3D. Each has the keyboard and screen reader behaviour of a slider.
import { STRIDE } from './gcode.js'

const css = (el, v) => getComputedStyle(el).getPropertyValue(v).trim()
const fit = (c) => { const r = Math.min(devicePixelRatio || 1, 2.5), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r) } const x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); return [x, w, h] }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

function drag(el, on) {
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true }); on(e, true); e.preventDefault() })
  el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) on(e, false) })
}

const thumb = (x, a, b, body, rim) => { x.save(); x.shadowColor = 'rgb(0 0 0/.28)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fillStyle = body; x.beginPath(); x.arc(a, b, 13, 0, 7); x.fill(); x.restore(); x.strokeStyle = rim; x.lineWidth = 1; x.beginPath(); x.arc(a, b, 13, 0, 7); x.stroke() }

/** The rail: one bar per layer, as wide as the length printed in it. */
export function rail(canvas, onInput) {
  let path = null, cur = 0, len = []
  const draw = () => {
    if (!path || !canvas.clientHeight) return
    const [x, w, h] = fit(canvas), n = path.layers.length, top = path.layers[n - 1].z, vio = css(canvas, '--v'), ink = css(canvas, '--i'), Y = (z) => h - 14 - z / top * (h - 28)
    const max = Math.max(...len), zc = path.layers[cur].z
    for (let y = 14; y < h - 14; y += 2) { // one row per 2 px: the layers under it, averaged
      const z1 = (h - 14 - y) / (h - 28) * top, z0 = z1 - 2 / (h - 28) * top; let s = 0, c = 0
      for (let i = lower(path.layers, z0); i < n && path.layers[i].z <= z1 + 1e-6; i++) { s += len[i]; c++ }
      if (!c) { const i = Math.min(n - 1, lower(path.layers, z1)); s = len[i]; c = 1 }
      const bw = 5 + (w - 52) * Math.sqrt(s / c / max), done = z1 <= zc; x.globalAlpha = done ? 1 : 0.5; x.fillStyle = ink; x.fillRect(w - 32 - bw, y, bw, done ? 1.2 : 0.55)
    }
    x.globalAlpha = 1; const y = Y(zc); x.fillStyle = vio; x.fillRect(0, y - 1.5, w - 20, 3); thumb(x, w - 20, y, css(canvas, '--thumb'), css(canvas, '--rim'))
    canvas.setAttribute('aria-valuemin', 1); canvas.setAttribute('aria-valuemax', n); canvas.setAttribute('aria-valuenow', cur + 1); canvas.setAttribute('aria-valuetext', `Layer ${cur + 1} of ${n}, ${zc.toFixed(2)} mm`)
  }
  const set = (i, quiet) => { i = clamp(i, 0, path.layers.length - 1); cur = i; draw(); if (!quiet) onInput(i) }
  drag(canvas, (e) => { const r = canvas.getBoundingClientRect(), top = path.layers[path.layers.length - 1].z; set(lower(path.layers, clamp((r.bottom - 14 - e.clientY) / (r.height - 28), 0, 1) * top - 1e-6)) })
  canvas.addEventListener('wheel', (e) => { set(cur - Math.sign(e.deltaY)); e.preventDefault() }, { passive: false })
  canvas.addEventListener('keydown', (e) => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (k) { set(cur + k); e.preventDefault() } else if (e.key === 'Home') set(0); else if (e.key === 'End') set(path.layers.length - 1) })
  new ResizeObserver(draw).observe(canvas)
  return { set, draw, load(p) { path = p; cur = p.layers.length - 1; len = p.layers.map((l) => { let s = 0; for (let i = l.start; i < l.start + l.count; i++) { const o = i * STRIDE; s += Math.hypot(p.seg[o + 2] - p.seg[o], p.seg[o + 3] - p.seg[o + 1]) } return s }); draw() } }
}
const lower = (l, z) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].z < z) a = m + 1; else b = m } return Math.min(a, l.length - 1) }

/** Moves inside one layer: the line as it is laid, left to right, on the site's plain slider. */
export function scrub(box, onInput) {
  let t = 1; const fill = document.createElement('i'), thumb = document.createElement('i'), line = document.createElement('i')
  line.className = 'cf-rail'; fill.className = 'cf-fill'; thumb.className = 'cf-thumb'; box.classList.add('cf-track'); box.replaceChildren(line, fill, thumb)
  for (const [k, v] of [['role', 'slider'], ['tabindex', 0], ['aria-label', 'Within this layer'], ['aria-valuemin', 0], ['aria-valuemax', 100]]) box.setAttribute(k, v)
  const draw = () => { fill.style.width = t * 100 + '%'; thumb.style.left = `calc(13px + ${t} * (100% - 26px))`; box.setAttribute('aria-valuenow', Math.round(t * 100)) }
  const set = (v, quiet) => { t = clamp(v, 0, 1); draw(); if (!quiet) onInput(t) }
  drag(box, (e) => { const r = box.getBoundingClientRect(); set((e.clientX - r.left - 13) / (r.width - 26)) })
  box.addEventListener('keydown', (e) => { const k = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01 }[e.key]; if (k) { set(t + k); e.preventDefault() } })
  draw()
  return { set, draw, get value() { return t } }
}

/** Dimension strings over the plate: width and depth on the plate, height beside the model, with slashed ends and the
 *  figure in a clearing of paper. `to` turns a point in mm into px; from above there is no height. */
export function dims(canvas, { to, model, near = [-1, -1], up = true, ink, paper }) {
  const [x] = fit(canvas); if (!model) return
  const b = model.box, X = [b.min[0] + model.x, b.max[0] + model.x], Y = [b.min[1] + model.y, b.max[1] + model.y], Z = b.max[2], gap = 26
  const fx = near[0] < 0 ? 0 : 1, fy = near[1] < 0 ? 0 : 1, out = (v, k) => (k ? v + 1 : v - 1)
  const line = (p, q, away, value) => stroke(to(p), to(q), to(away[0]), to(away[1]), value) // away: the ends, one mm further out
  const stroke = (A, B, A1, B1, value) => {
    if (!A || !B || !A1 || !B1) return
    let u = [(A1[0] - A[0] + B1[0] - B[0]) / 2, (A1[1] - A[1] + B1[1] - B[1]) / 2]; const l = Math.hypot(...u) || 1; u = u.map((c) => c / l)
    const P = (Q, d) => [Q[0] + u[0] * d, Q[1] + u[1] * d], a = P(A, gap), c = P(B, gap), dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy); if (len < 26) return
    const seg = (m, n, w) => { x.lineWidth = w; x.beginPath(); x.moveTo(...m); x.lineTo(...n); x.stroke() }, tx = dx / len, ty = dy / len
    x.strokeStyle = ink; seg(P(A, 6), P(A, gap + 6), 0.55); seg(P(B, 6), P(B, gap + 6), 0.55); seg([a[0] - tx * 6, a[1] - ty * 6], [c[0] + tx * 6, c[1] + ty * 6], 0.8)
    for (const e of [a, c]) seg([e[0] - (tx - ty) * 5, e[1] - (ty + tx) * 5], [e[0] + (tx - ty) * 5, e[1] + (ty + tx) * 5], 2)
    const t = value.toFixed(1); x.font = '400 15px Poppins, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'
    const small = len < x.measureText(t).width + 22, m = small ? P([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], 20) : [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
    x.lineJoin = 'round'; x.strokeStyle = paper; x.lineWidth = 8; x.strokeText(t, ...m); x.fillStyle = ink; x.fillText(t, ...m)
  }
  const y0 = Y[fy], x0 = X[fx]
  line([X[0], y0, 0], [X[1], y0, 0], [[X[0], out(y0, fy), 0], [X[1], out(y0, fy), 0]], X[1] - X[0])
  line([x0, Y[0], 0], [x0, Y[1], 0], [[out(x0, fx), Y[0], 0], [out(x0, fx), Y[1], 0]], Y[1] - Y[0])
  if (up) { // on the outline, at whichever side corner stands further left
    const c = [[X[fx], Y[1 - fy], fx, 1 - fy], [X[1 - fx], Y[fy], 1 - fx, fy]].map((k) => [to([k[0], k[1], 0]), k]).filter((k) => k[0]).sort((p, q) => p[0][0] - q[0][0])[0]
    if (c) { const [px, py] = c[1], left = (z) => { const q = to([px, py, z]); return q && [q[0] - 1, q[1]] }; stroke(to([px, py, 0]), to([px, py, Z]), left(0), left(Z), Z) }
  }
}

/** The plate from above, in 2D: footprints before slicing, one layer after. */
export function flat(canvas, s) {
  const [x, w, h] = fit(canvas), B = s.bed, xs = B.map((p) => p[0]), ys = B.map((p) => p[1]), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)]
  const [top, bot, side = 0] = s.pad || [150, 230], k = Math.min((w - 40 - side) / (hi[0] - lo[0]), (h - top - bot) / (hi[1] - lo[1])), ox = (w - side - (hi[0] - lo[0]) * k) / 2 - lo[0] * k, oy = top + (h - top - bot + (hi[1] - lo[1]) * k) / 2 + lo[1] * k
  const P = (a, b) => [ox + a * k, oy - b * k], ring = (pts) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); x.closePath() }
  x.lineJoin = x.lineCap = 'round'; ring(B); x.fillStyle = s.look.bed; x.fill(); x.strokeStyle = s.look.ink; x.lineWidth = 2.4; x.stroke()
  x.save(); ring(B); x.clip(); x.strokeStyle = s.look.grid; x.lineWidth = 0.8; const st = Math.max(hi[0] - lo[0], hi[1] - lo[1]) > 260 ? 50 : 20
  for (let a = Math.ceil(lo[0] / st) * st; a < hi[0]; a += st) { x.beginPath(); x.moveTo(...P(a, lo[1])); x.lineTo(...P(a, hi[1])); x.stroke() } for (let b = Math.ceil(lo[1] / st) * st; b < hi[1]; b += st) { x.beginPath(); x.moveTo(...P(lo[0], b)); x.lineTo(...P(hi[0], b)); x.stroke() } x.restore()
  if (s.path) {
    const l = s.path.layers[s.layer]
    for (let i = l.start; i < l.start + l.count; i++) { const o = i * STRIDE, g = s.path.seg; if (g[o + 8] > s.order) break; x.beginPath(); x.moveTo(...P(g[o], g[o + 1])); x.lineTo(...P(g[o + 2], g[o + 3])); x.lineWidth = Math.max(0.6, g[o + 5] * k * 0.85); x.strokeStyle = s.tint[g[o + 7]]; x.stroke() }
  } else for (const m of s.models) { ring(m.hull.map((p) => [p[0] + m.x, p[1] + m.y])); x.fillStyle = m.inside ? s.colour : s.look.out; x.fill()
    if (!m.inside) { x.save(); x.clip(); x.strokeStyle = s.look.ink; x.lineWidth = 0.8; const r = m.hull.map((p) => P(p[0] + m.x, p[1] + m.y)), x0 = Math.min(...r.map((q) => q[0])), x1 = Math.max(...r.map((q) => q[0])), y0 = Math.min(...r.map((q) => q[1])), y1 = Math.max(...r.map((q) => q[1])); for (let d = x0 - (y1 - y0); d < x1; d += 8) { x.beginPath(); x.moveTo(d, y1); x.lineTo(d + y1 - y0, y0); x.stroke() } x.restore(); ring(m.hull.map((p) => [p[0] + m.x, p[1] + m.y])) }
    x.strokeStyle = s.look.ink; x.lineWidth = m === s.selected ? 3.4 : 2.4; x.stroke() }
  return { k, ox, oy }
}

/** The small picture a printer shows on its screen: the models from a corner, on a clear square. A data URL, or null. */
export function portrait(models, colour, size = 512) {
  try {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = size
    const T = [], rgb = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)), all = models.reduce((n, m) => n + m.pos.length / 9, 0), skip = Math.max(1, Math.ceil(all / 150000)); let lo = [1e9, 1e9], hi = [-1e9, -1e9]
    for (const m of models) for (let i = 0, q = m.pos; i < q.length; i += 9 * skip) {
      const p = []; let d = 0
      for (let k = 0; k < 9; k += 3) { const a = q[i + k] + m.x, b = q[i + k + 1] + m.y, z = q[i + k + 2], X = (a + b) * 0.7071, Y = (a - b) * 0.4082 - z * 0.8165; p.push(X, Y); d += a - b + z; if (X < lo[0]) lo[0] = X; if (X > hi[0]) hi[0] = X; if (Y < lo[1]) lo[1] = Y; if (Y > hi[1]) hi[1] = Y }
      const e = [q[i + 3] - q[i], q[i + 4] - q[i + 1], q[i + 5] - q[i + 2]], f = [q[i + 6] - q[i], q[i + 7] - q[i + 1], q[i + 8] - q[i + 2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n)
      if (l) T.push([d, p, clamp((n[0] * 0.3 - n[1] * 0.45 + n[2] * 0.84) / l * 0.42 + 0.58, 0.3, 1)])
    }
    const k = size * 0.84 / Math.max(hi[0] - lo[0], hi[1] - lo[1]), ox = size / 2 - (lo[0] + hi[0]) / 2 * k, oy = size / 2 - (lo[1] + hi[1]) / 2 * k
    for (const [, p, s] of T.sort((a, b) => a[0] - b[0])) { x.fillStyle = x.strokeStyle = `rgb(${rgb.map((v) => Math.round(v * s))})`; x.beginPath(); x.moveTo(ox + p[0] * k, oy + p[1] * k); x.lineTo(ox + p[2] * k, oy + p[3] * k); x.lineTo(ox + p[4] * k, oy + p[5] * k); x.closePath(); x.fill(); x.stroke() }
    return c.toDataURL('image/png')
  } catch { return null }
}
