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

/** The rail: one bar per layer, as wide as the length printed in it. */
export function rail(canvas, onInput) {
  let path = null, cur = 0, len = []
  const draw = () => {
    if (!path || !canvas.clientHeight) return
    const [x, w, h] = fit(canvas), n = path.layers.length, top = path.layers[n - 1].z, vio = css(canvas, '--v'), mute = css(canvas, '--m'), Y = (z) => h - 6 - z / top * (h - 12)
    const max = Math.max(...len), zc = path.layers[cur].z
    for (let y = 6; y < h - 6; y += 2) { // one row per 2 px: the layers under it, averaged
      const z1 = (h - 6 - y) / (h - 12) * top, z0 = z1 - 2 / (h - 12) * top; let s = 0, c = 0
      for (let i = lower(path.layers, z0); i < n && path.layers[i].z <= z1 + 1e-6; i++) { s += len[i]; c++ }
      if (!c) { const i = Math.min(n - 1, lower(path.layers, z1)); s = len[i]; c = 1 }
      const bw = 5 + (w - 34) * Math.sqrt(s / c / max); x.globalAlpha = z1 <= zc ? 0.8 : 0.22; x.fillStyle = mute; x.fillRect(w - 14 - bw, y, bw, 1.2)
    }
    x.globalAlpha = 1; const y = Y(zc); x.fillStyle = vio; x.fillRect(0, y - 1, w - 12, 2); x.beginPath(); x.ellipse(w - 9, y, 8.5, 7.5, 0.4, 0, 7); x.fill()
    canvas.setAttribute('aria-valuemin', 1); canvas.setAttribute('aria-valuemax', n); canvas.setAttribute('aria-valuenow', cur + 1); canvas.setAttribute('aria-valuetext', `Layer ${cur + 1} of ${n}, ${zc.toFixed(2)} mm`)
  }
  const set = (i, quiet) => { i = clamp(i, 0, path.layers.length - 1); cur = i; draw(); if (!quiet) onInput(i) }
  drag(canvas, (e) => { const r = canvas.getBoundingClientRect(), top = path.layers[path.layers.length - 1].z; set(lower(path.layers, clamp((r.bottom - 6 - e.clientY) / (r.height - 12), 0, 1) * top - 1e-6)) })
  canvas.addEventListener('wheel', (e) => { set(cur - Math.sign(e.deltaY)); e.preventDefault() }, { passive: false })
  canvas.addEventListener('keydown', (e) => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (k) { set(cur + k); e.preventDefault() } else if (e.key === 'Home') set(0); else if (e.key === 'End') set(path.layers.length - 1) })
  new ResizeObserver(draw).observe(canvas)
  return { set, draw, load(p) { path = p; cur = p.layers.length - 1; len = p.layers.map((l) => { let s = 0; for (let i = l.start; i < l.start + l.count; i++) { const o = i * STRIDE; s += Math.hypot(p.seg[o + 2] - p.seg[o], p.seg[o + 3] - p.seg[o + 1]) } return s }); draw() } }
}
const lower = (l, z) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].z < z) a = m + 1; else b = m } return Math.min(a, l.length - 1) }

/** Moves inside one layer: the line as it is laid, left to right. */
export function scrub(canvas, onInput) {
  let t = 1
  canvas.setAttribute('role', 'slider'); canvas.tabIndex = 0; canvas.setAttribute('aria-label', 'Within this layer')
  const draw = () => { const [x, w, h] = fit(canvas), y = h / 2; x.fillStyle = css(canvas, '--h'); x.fillRect(8, y - 1, w - 16, 2); x.fillStyle = css(canvas, '--v'); x.fillRect(8, y - 1, (w - 16) * t, 2); x.beginPath(); x.ellipse(8 + (w - 16) * t, y, 8.5, 7.5, 0.4, 0, 7); x.fill(); canvas.setAttribute('aria-valuemin', 0); canvas.setAttribute('aria-valuemax', 100); canvas.setAttribute('aria-valuenow', Math.round(t * 100)) }
  const set = (v, quiet) => { t = clamp(v, 0, 1); draw(); if (!quiet) onInput(t) }
  drag(canvas, (e) => { const r = canvas.getBoundingClientRect(); set((e.clientX - r.left - 8) / (r.width - 16)) })
  canvas.addEventListener('keydown', (e) => { const k = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01 }[e.key]; if (k) { set(t + k); e.preventDefault() } })
  new ResizeObserver(draw).observe(canvas); draw()
  return { set, draw, get value() { return t } }
}

/** The plate from above, in 2D: footprints before slicing, one layer after. */
export function flat(canvas, s) {
  const [x, w, h] = fit(canvas), B = s.bed, xs = B.map((p) => p[0]), ys = B.map((p) => p[1]), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)]
  const top = 150, bot = 230, k = Math.min((w - 40) / (hi[0] - lo[0]), (h - top - bot) / (hi[1] - lo[1])), ox = (w - (hi[0] - lo[0]) * k) / 2 - lo[0] * k, oy = top + (h - top - bot + (hi[1] - lo[1]) * k) / 2 + lo[1] * k
  const P = (a, b) => [ox + a * k, oy - b * k], ring = (pts) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p[0], p[1]))); x.closePath() }
  x.lineJoin = x.lineCap = 'round'; ring(B); x.fillStyle = s.look.bed; x.fill(); x.strokeStyle = s.look.line; x.lineWidth = 1; x.stroke()
  if (s.path) {
    const l = s.path.layers[s.layer]
    for (let i = l.start; i < l.start + l.count; i++) { const o = i * STRIDE, g = s.path.seg; if (g[o + 8] > s.order) break; x.beginPath(); x.moveTo(...P(g[o], g[o + 1])); x.lineTo(...P(g[o + 2], g[o + 3])); x.lineWidth = Math.max(0.6, g[o + 5] * k * 0.85); x.strokeStyle = s.tint[g[o + 7]]; x.stroke() }
  } else for (const m of s.models) { ring(m.hull.map((p) => [p[0] + m.x, p[1] + m.y])); x.fillStyle = m.inside ? s.colour : s.look.out; x.fill(); x.strokeStyle = m === s.selected ? s.accent : s.look.line; x.lineWidth = m === s.selected ? 2 : 1; x.stroke() }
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
