// pen.js: how the architects' sheets are drawn and lettered. One set of line weights, one hand, one ground texture,
// and drawings that keep a real scale.
const NS = 'http://www.w3.org/2000/svg'
const svg = (t, a = {}, p, text) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; if (p) p.append(e); return e }

/** Line weights in px, heaviest where the drawing cuts, lightest on a surface. The order is what carries the depth. */
export const PEN = { cut: 3.4, outline: 2.4, edge: 1.2, line: 0.8, hair: 0.55 }
export const HAND = '"Hyle Deco",Poppins,system-ui,sans-serif'
/** Hyle Deco is drawn with one 44-unit stroke. Large, it is left exactly as drawn; small, the pen makes the stroke up to
 *  1 px and no more, the way a lettering pen doesn't get finer with the letter. */
export const nib = (px) => Math.max(0, 1 - 0.044 * px)
/** Space between letters, in em: open when small, as drawn when large. */
export const track = (px) => (px < 22 ? 0.04 : px < 60 ? 0.015 : 0)

// Sheets are lettered in capitals. Units keep their own case, since kW and m mean something else in capitals.
const UNIT = /^[(−+-]?[\d.,]*(?:[kM]?Wh?(?:\/m²K?)?|m[²³]?|mm|[kM]?Wh\/m²|m\/s)[.,)]*$/
export const caps = (t) => String(t).split(/(\s+)/).map((w) => (UNIT.test(w) ? w : w.toUpperCase())).join('')

/** Drawing scales in use, and the px one metre takes at each when a CSS px is 1/96 inch. */
export const SCALES = [50, 100, 200, 250, 400, 500, 800, 1000, 1250, 2000, 2500, 4000, 5000, 10000]
export const pxAt = (scale) => 96 / 0.0254 / scale
export const scaleFor = (most) => SCALES.find((s) => pxAt(s) <= most) || SCALES.at(-1)
/** Lengths for a scale bar about `want` px long: [step in metres, steps]. */
export const barFor = (px, want) => { const step = [1, 2, 5, 10, 20, 50, 100].find((m) => m * px * 4 >= want * 0.7) || 100; return [step, 4] }

const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
/** Specks for a T by T tile that repeats without a seam: [x, y, r]. */
export function specks(T, n, seed = 7) { const r = rng(seed); return Array.from({ length: n }, () => [1.4 + r() * (T - 2.8), 1.4 + r() * (T - 2.8), 0.35 + r() * r() * 0.85]) }

/** The same, but no two closer than `d`, across the seam too: an even tone with no clumps. */
export function spread(T, n, d, seed = 7) { const r = rng(seed), out = [], off = (a, b) => { const q = Math.abs(a - b); return Math.min(q, T - q) }; for (let i = 0; i < n * 60 && out.length < n; i++) { const x = 1.6 + r() * (T - 3.2), y = 1.6 + r() * (T - 3.2); if (out.every((p) => Math.hypot(off(p[0], x), off(p[1], y)) >= d)) out.push([x, y, 0.35 + r() * r() * 0.85]) } return out }

/** The patterns every sheet's SVG drawings are filled with. Materials follow drafting practice: brick in diagonals,
 *  concrete in stones and dots, plaster in fine dots, insulation in crosses, earth in short strokes. */
export function patterns() {
  if (document.getElementById('k-solid')) return
  const s = svg('svg', { width: 0, height: 0, style: 'position:absolute', 'aria-hidden': 'true' }, document.body), d = svg('defs', {}, s)
  const p = (id, w, h, turn, bg = 'k-g') => { const q = svg('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse', ...(turn ? { patternTransform: `rotate(${turn})` } : {}) }, d); svg('rect', { width: w, height: h, class: bg }, q); return q }
  const dots = (q, list, c = 'k-f') => list.forEach(([x, y, r]) => svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(2), class: c }, q))
  dots(p('k-solid', 90, 90, 0, 'k-f'), specks(90, 210), 'k-g')
  svg('path', { d: 'M0 2.5H5', class: 'k-l' }, p('k-hatch', 5, 5, -45))
  svg('path', { d: 'M0 4H8', class: 'k-l' }, p('k-brick', 8, 8, -45)); svg('path', { d: 'M0 1.6H8', class: 'k-l' }, document.getElementById('k-brick'))
  dots(p('k-plaster', 60, 60), spread(60, 170, 3.4, 3))
  { const q = p('k-rcc', 46, 46); dots(q, specks(46, 40, 11)); svg('path', { d: 'M7 9 13 7 11 13ZM28 5 35 8 29 11ZM18 24 25 22 22 29ZM36 27 42 31 35 33ZM6 35 12 38 6 42ZM26 38 32 37 30 43Z', class: 'k-l' }, q) }
  svg('path', { d: 'M0 0 9 9M9 0 0 9', class: 'k-l' }, p('k-xps', 9, 9))
  svg('path', { d: 'M2 5 8 3M13 11 19 9M6 16 11 17M17 2 21 4', class: 'k-l' }, p('k-phuska', 22, 20))
  dots(p('k-screed', 24, 24), specks(24, 16, 5))
  svg('path', { d: 'M0 .6H20M10 0V20', class: 'k-l' }, p('k-tile', 20, 20)); dots(p('k-aac', 26, 26), specks(26, 14, 9).map(([x, y]) => [x, y, 1.5]), 'k-o')
  // wind: the faster, the darker
  dots(p('w-1', 60, 60), spread(60, 64, 6, 31).map(([x, y]) => [x, y, 1])); svg('path', { d: 'M0 3.5H7', class: 'k-l' }, p('w-2', 7, 7, -45)); svg('path', { d: 'M0 2H4', class: 'k-l', 'stroke-width': 1.9 }, p('w-3', 4, 4, -45))
  // heat: glass in the heaviest strokes, then the roof, walls, air and what is inside
  svg('path', { d: 'M0 3H6', class: 'k-e', 'stroke-width': 3.6 }, p('h-glass', 6, 6, -45)); svg('path', { d: 'M0 3H6', class: 'k-e', 'stroke-width': 1.6 }, p('h-roof', 6, 6))
  svg('path', { d: 'M0 .6H14M0 5.6H14M4 .6V5.6M11 5.6V10', class: 'k-l' }, p('h-wall', 14, 10)); svg('path', { d: 'M0 4Q4 0 8 4T16 4', class: 'k-l' }, p('h-air', 16, 8)); dots(p('h-inside', 60, 60), spread(60, 120, 4, 21).map(([x, y, r]) => [x, y, r + 0.45]))
}

/** An arrow whose width is the amount, as points: from a to b, w px wide, with a head. */
export function arrow(a, b, w) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], h = Math.min(L * 0.6, 9 + w * 0.55), W = w / 2 + 6 + w * 0.16, at = (x, y) => [a[0] + u[0] * x + n[0] * y, a[1] + u[1] * x + n[1] * y]
  return [at(0, -w / 2), at(L - h, -w / 2), at(L - h, -W), at(L, 0), at(L - h, W), at(L - h, w / 2), at(0, w / 2)]
}
export const dOf = (pts, close = true) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('') + (close ? 'Z' : '')

// Hyle Deco has no raised 2 or 3 yet, so they are its own figures, set small and high.
const parts = (t) => caps(t).split(/([²³])/).filter(Boolean).map((q) => (q === '²' ? [1, '2'] : q === '³' ? [1, '3'] : [0, q]))
/** Lettering in the page itself: capitals, units in their own case, raised figures. */
export function write(e, t) { e.replaceChildren(...parts(t).map(([up, q]) => { if (!up) return q; const s = document.createElement('sup'); s.className = 'up'; s.textContent = q; return s })); return e }

/** Lettering in an SVG drawing. o: { at: 'start|middle|end', c: extra classes, halo }. A halo is a clearing of paper laid
 *  under the letters, so the letters themselves keep the same pen everywhere. */
export function letter(p, x, y, t, o = {}) {
  if (o.halo) { const h = raise(lettering(p, x, y, t, o), t); h.setAttribute('aria-hidden', 'true') }
  return raise(lettering(p, x, y, t, { ...o, halo: false }), t)
}
function raise(e, t) {
  if (!/[²³]/.test(t)) return e
  e.textContent = ''; let was = 0; for (const [up, q] of parts(t)) { svg('tspan', { class: up ? 'up' : null, dy: up === was ? null : up ? '-.42em' : '.273em' }, e, q); was = up } return e
}
const lettering = (p, x, y, t, o) => svg('text', { x: x.toFixed(1), y: y.toFixed(1), class: `lt ${o.c || ''}${o.halo ? ' halo' : ''}`.trim(), 'text-anchor': o.at || 'start', transform: o.turn ? `rotate(${o.turn} ${x.toFixed(1)} ${y.toFixed(1)})` : null }, p, caps(t))

/** A dimension string between two points, set off by `off` px to the left of the way from a to b: extension lines, the
 *  line, a slash at each end, and the figure sitting on it. */
export function dimension(p, a, b, off, text, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [u[1], -u[0]], s = Math.sign(off) || 1, at = (q, k) => [q[0] + n[0] * k, q[1] + n[1] * k], g = svg('g', { class: 'dim' }, p), A = at(a, off), B = at(b, off)
  svg('path', { d: `${dOf([at(a, s * 4), at(a, off + s * 5)], false)}${dOf([at(b, s * 4), at(b, off + s * 5)], false)}${dOf([[A[0] - u[0] * 5, A[1] - u[1] * 5], [B[0] + u[0] * 5, B[1] + u[1] * 5]], false)}`, class: 'dm' }, g)
  for (const q of [A, B]) { const v = [u[0] + n[0], u[1] + n[1]]; svg('path', { d: dOf([[q[0] - v[0] * 3.6, q[1] - v[1] * 3.6], [q[0] + v[0] * 3.6, q[1] + v[1] * 3.6]], false), class: 'dt' }, g) }
  const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let r = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (r > 90 || r <= -90) r += 180
  const up = Math.abs(r) > 89 ? [-1, 0] : [0, -1]; letter(g, m[0] + up[0] * 5, m[1] + up[1] * 5, text, { at: 'middle', turn: Math.round(r) || null, halo: true, c: o.c })
  return g
}
