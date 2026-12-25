// Small drawings of five apps, painted with a theme's own files. They are drawings, not screenshots, and say so.
// Taken from asystemofcells.dev (pull request 72, apps/asoc-dev/src/lib/sketches.js). Once that is merged it can use this copy.
// Every colour is a CSS variable set on the <svg>, so a repaint is a style change and nothing is redrawn.
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const lum = (c) => { const [r, g, b] = rgb(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join('') }

const el = (n, a, kids = '') => `<${n} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}>${kids}</${n}>`
const W = 200, H = 420
const clip = (id) => `<defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="26"/></clipPath></defs>`
const wrap = (id, label, body) => `<svg class="sk" data-app="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="A drawing of ${label} in these colours">${clip('c-' + id)}<g clip-path="url(#c-${id})"><rect width="${W}" height="${H}" fill="var(--bg)" stroke="none"/>${body}</g><rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="25.4" fill="none" stroke="var(--edge)" stroke-width="1.5"/></svg>`
const words = (x, y, widths, h, fill, gap = 5, o = 1) => { let at = x; return widths.map((w) => { const r = el('rect', { x: at, y, width: w, height: h, rx: h / 2, fill, opacity: o }); at += w + gap; return r }).join('') }

function clackpad() {
  let k = '', letters = ''
  const rows = [['QWERTYUIOP', 0], ['ASDFGHJKL', 9.2], ['ZXCVBNM', 27.6]], u = 18.4, x0 = 8, y0 = 262
  const key = (x, y, w, fill = 'var(--face)') => el('rect', { x: x + 0.9, y, width: w - 1.8, height: 28, rx: 4.5, fill })
  rows.forEach(([r, shift], j) => [...r].forEach((ch, i) => {
    const x = x0 + shift + i * u, y = y0 + j * 34
    k += key(x, y, u); letters += el('text', { x: x + u / 2, y: y + 18, 'text-anchor': 'middle', 'font-size': 9.5, fill: 'var(--key)' }, ch)
  }))
  k += key(x0, y0 + 68, 27.6) + key(x0 + 156.4, y0 + 68, 27.6)
  ;[0, 1].forEach((j) => { k += el('rect', { x: x0, y: y0 + 29.4 + j * 34, width: W - 16, height: 3, rx: 1.5, fill: 'var(--fret)' }) })
  k += el('rect', { x: 52, y: y0 + 102, width: 96, height: 26, rx: 5, fill: 'var(--face)' }) + el('rect', { x: 8.9, y: y0 + 102, width: 40, height: 26, rx: 5, fill: 'var(--accent)' }) + el('text', { x: 29, y: y0 + 118.5, 'text-anchor': 'middle', 'font-size': 9.5, fill: 'var(--on)' }, '123') + el('rect', { x: 151, y: y0 + 102, width: 40, height: 26, rx: 5, fill: 'var(--face)' })
  // the glide for p, o, n, d
  const trail = el('path', { d: `M182.8 ${y0 + 14} C 176 ${y0 + 6} 168 ${y0 + 8} 164.4 ${y0 + 14} C 158 ${y0 + 30} 156 ${y0 + 78} 136.8 ${y0 + 82} C 116 ${y0 + 86} 88 ${y0 + 62} 63.2 ${y0 + 48}`, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.42 })
  return wrap('clackpad', 'Clackpad', words(20, 52, [58, 34, 44], 7, 'var(--ink)') + words(20, 70, [30, 66, 40], 7, 'var(--ink)') + words(20, 88, [48, 22], 7, 'var(--ink)') + el('rect', { x: 98, y: 82, width: 2, height: 18, fill: 'var(--accent)' }) + el('rect', { y: y0 - 14, width: W, height: H, fill: 'var(--sf)' }) + k + trail + letters)
}
function liftoff() {
  let s = el('rect', { width: W, height: H, fill: 'url(#lw)' })
  s += el('text', { x: 24, y: 96, 'font-size': 50, 'font-weight': 300, 'letter-spacing': -3, fill: 'var(--ink)' }, '9:41') + words(26, 112, [30, 48], 6, 'var(--ink)', 5, 0.7)
  // the arc drawer: letters on a curve, apps fanned beside it
  const cx = 214, cy = 300, r = 122
  s += el('circle', { cx, cy, r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2, opacity: 0.9 })
  'ABCDEFGHIJ'.split('').forEach((ch, i) => { const a = Math.PI * (0.62 + i * 0.083), x = cx + (r + 13) * Math.cos(a), y = cy - (r + 13) * Math.sin(a) * -1; s += el('text', { x, y: y + 3, 'text-anchor': 'middle', 'font-size': i === 5 ? 15 : 9, fill: i === 5 ? 'var(--accent)' : 'var(--ink)', opacity: i === 5 ? 1 : 0.75 }, ch) })
  ;[[0.8, 'sec'], [0.94, 'accent'], [1.08, 'ter'], [1.22, 'ink']].forEach(([a, c]) => { const x = cx + 82 * Math.cos(Math.PI * a), y = cy + 82 * Math.sin(Math.PI * a) * -1; s += el('circle', { cx: x, cy: y, r: 15, fill: `var(--${c})` }) })
  return wrap('liftoff', 'Liftoff', '<defs><linearGradient id="lw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--bg)"/><stop offset="1" stop-color="var(--wall)"/></linearGradient></defs>' + s)
}
function fotoz() {
  let s = el('text', { x: 18, y: 62, 'font-size': 21, 'letter-spacing': -0.8, fill: 'var(--ink)' }, 'December')
  const px = [[0, 0, 2, 2, 'sec'], [2, 0, 1, 1, 'ter'], [2, 1, 1, 1, 'accent'], [0, 2, 1, 1, 'sv'], [1, 2, 1, 2, 'accent'], [2, 2, 1, 1, 'sec'], [0, 3, 1, 1, 'ter'], [2, 3, 1, 1, 'sv'], [0, 4, 1, 1, 'accent'], [1, 4, 2, 2, 'ter'], [0, 5, 1, 1, 'sec']]
  px.forEach(([x, y, w, h, c], i) => {
    const X = x * 66 + 2, Y = 84 + y * 50, w1 = w * 66 - 2, h1 = h * 50 - 2
    s += el('rect', { x: X, y: Y, width: w1, height: h1, fill: `var(--${c})`, opacity: 0.55 + (i % 3) * 0.15 }) + el('path', { d: `M${X} ${Y + h1} L${X} ${Y + h1 * 0.7} Q${X + w1 * 0.3} ${Y + h1 * (0.35 + (i % 4) * 0.08)} ${X + w1 * 0.55} ${Y + h1 * 0.68} T${X + w1} ${Y + h1 * 0.55} L${X + w1} ${Y + h1} Z`, fill: 'var(--bg)', opacity: 0.38 }) + (i % 2 ? '' : el('circle', { cx: X + w1 * 0.7, cy: Y + h1 * 0.28, r: Math.min(w1, h1) * 0.11, fill: 'var(--bg)', opacity: 0.5 }))
  })
  s += el('rect', { x: 0, y: 366, width: W, height: 60, fill: 'var(--sf)' }) + el('rect', { x: 20, y: 379, width: 62, height: 26, rx: 13, fill: 'var(--accent)' }) + words(34, 389, [34], 6, 'var(--on)') + words(104, 389, [30], 6, 'var(--ink)', 0, 0.7) + words(152, 389, [28], 6, 'var(--ink)', 0, 0.7)
  return wrap('fotoz', 'Fotoz', s)
}
function fonebrew() {
  let s = words(20, 50, [36, 60], 7, 'var(--ink)') + words(20, 68, [24, 40, 30], 7, 'var(--quiet)')
  s += el('rect', { x: 14, y: 96, width: 172, height: 126, rx: 12, fill: 'var(--sf)' })
  ;[[30, 22, 44], [44, 60], [44, 34, 26], [30, 52], [30, 18, 40]].forEach((r, i) => { s += words(r[0], 116 + i * 19, r.slice(1), 6, i === 1 ? 'var(--accent)' : 'var(--ink)', 5, i === 1 ? 1 : 0.8) })
  ;[['var(--ok)', 58], ['var(--phone)', 40], ['var(--warn)', 74]].forEach(([c, w], i) => { const y = 252 + i * 28; s += (i === 0 ? el('path', { d: `M20 ${y + 1} l4 4 l7 -8`, fill: 'none', stroke: c, 'stroke-width': 2.4 }) : i === 1 ? el('circle', { cx: 25, cy: y + 1, r: 4.6, fill: c }) : el('path', { d: `M25 ${y - 5} l6 11 h-12 z`, fill: c })) + words(42, y - 2, [w, 26], 6, 'var(--ink)', 5, 0.85) })
  s += el('rect', { x: 14, y: 354, width: 172, height: 44, rx: 22, fill: 'var(--field)' }) + words(34, 373, [56], 6, 'var(--quiet)') + el('circle', { cx: 164, cy: 376, r: 15, fill: 'var(--accent)' }) + el('path', { d: 'M164 383 v-13 m-5 5 l5 -5 l5 5', fill: 'none', stroke: 'var(--on)', 'stroke-width': 2 })
  return wrap('fonebrew', 'Fonebrew', s)
}
function typewright() {
  let s = ''
  for (let i = 0; i <= 10; i++) s += el('path', { d: `M${i * 20} 0V${H}`, stroke: 'var(--quiet)', 'stroke-width': 0.6, opacity: 0.22 })
  for (let i = 0; i <= 21; i++) s += el('path', { d: `M0 ${i * 20}H${W}`, stroke: 'var(--quiet)', 'stroke-width': 0.6, opacity: 0.22 })
  ;[130, 290].forEach((y) => { s += el('path', { d: `M0 ${y}H${W}`, stroke: 'var(--quiet)', 'stroke-width': 1 }) })
  // a lower-case n: a real outline, corners square and curves round
  const d = 'M44 290 V136 H72 V160 C80 142 95 131 115 131 C144 131 158 150 158 182 V290 H130 V188 C130 166 122 156 105 156 C86 156 72 170 72 194 V290 Z'
  s += el('path', { d, fill: 'var(--ink)', opacity: 0.12 }) + el('path', { d, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.8 })
  s += el('path', { d: 'M80 131 H144 M158 150 V182', stroke: 'var(--quiet)', 'stroke-width': 1.1, fill: 'none' })
  ;[[44, 290], [44, 136], [72, 136], [72, 160], [158, 290], [130, 290], [72, 290]].forEach(([x, y]) => { s += el('rect', { x: x - 3.4, y: y - 3.4, width: 6.8, height: 6.8, fill: 'var(--ink)' }) })
  ;[[158, 182], [130, 188], [105, 156], [72, 194]].forEach(([x, y]) => { s += el('circle', { cx: x, cy: y, r: 3.8, fill: 'var(--ink)' }) })
  ;[[80, 131], [144, 131], [158, 150]].forEach(([x, y]) => { s += el('circle', { cx: x, cy: y, r: 3, fill: 'var(--bg)', stroke: 'var(--quiet)', 'stroke-width': 1.3 }) })
  s += el('circle', { cx: 115, cy: 131, r: 6.5, fill: 'var(--accent)' }) + el('path', { d: 'M115 131 V74 M107 82 h16 M115 66 v8', stroke: 'var(--snap)', 'stroke-width': 1.6, fill: 'none', 'stroke-dasharray': '3 3' }) + el('circle', { cx: 115, cy: 66, r: 5, fill: 'none', stroke: 'var(--snap)', 'stroke-width': 2 })
  s += el('text', { x: 20, y: 372, 'font-size': 30, 'letter-spacing': -1, fill: 'var(--ink)' }, 'nmhu') + words(20, 386, [40], 5, 'var(--quiet)')
  return wrap('typewright', 'Typewright', s)
}

export const DRAWINGS = { clackpad, liftoff, fotoz, fonebrew, typewright }
export const NAMES = { clackpad: 'Clackpad', liftoff: 'Liftoff', fotoz: 'Fotoz', fonebrew: 'Fonebrew', typewright: 'Typewright' }

// Clackpad's own key and fret colors, near enough for a drawing. A theme names them, and the app paints them.
const KEYS = { black: ['#1A1A1C', '#EDEBFA'], silver: ['#E4E6EA', '#1D1F24'], violet: { light: ['#D3CDF6', '#25223A'], dark: ['#4A3F86', '#FFFFFF'] }, forest: { light: ['#B9D6C1', '#1C241E'], dark: ['#17301C', '#DDEBDD'] }, red: ['#9C2318', '#FFF3E6'], chalk: ['#F5F3ED', '#26262A'] }
const FRET = { gold: '#D4AD48', silver: '#B9BCC4', violet: '#6A5BD0' }
const keysOf = (keys, mode) => { const k = KEYS[keys?.style === 'chalk' ? 'chalk' : keys?.colorway]; return k && (Array.isArray(k) ? k : k[mode]) }

const FIXED = { dark: { ok: '#5BBF7A', phone: '#CCEC75', warn: '#E0941A' }, light: { ok: '#17652F', phone: '#35600F', warn: '#7D5200' } }
export const on = (c) => (1.05 / (lum(c) + 0.05) >= 4.5 ? '#FFFFFF' : '#0B0B10')

/**
 * The variables each drawing needs, for one mode. `files` maps an app to its own theme file, already parsed, where there is one:
 * the drawing then shows what that app would really use, including any colour that had to move for it.
 */
export function paint(colors, mode, files = {}) {
  const c = colors[mode], out = {}
  const base = { bg: c.background, sf: c.surface, sv: c.surfaceVariant, ink: c.onBackground, accent: c.primary, on: on(c.primary), sec: c.secondary, ter: c.tertiary, edge: mix(c.background, c.onBackground, 0.22) }
  const k = files.clackpad?.palette, own = keysOf(files.clackpad?.keys, mode)
  out.clackpad = { ...base, sf: k?.surface ?? c.surface, ink: k?.ink ?? c.onSurface, accent: k?.accent ?? c.primary, on: k?.['accent-ink'] ?? base.on, face: own?.[0] ?? (mode === 'dark' ? '#1A1A1C' : '#F5F3ED'), key: own?.[1] ?? k?.ink ?? c.onSurface, fret: FRET[files.clackpad?.keys?.fret] ?? (mode === 'dark' ? '#3B3B40' : '#C9C6BE') }
  out.liftoff = { ...base, wall: c.surfaceVariant }
  // Fotoz keeps a black ground in light mode as well (GalleryContent.kt), so only the accents follow the theme there.
  out.fotoz = mode === 'light' ? { ...base, bg: '#000000', sf: '#111113', sv: '#26262A', ink: '#FFFFFF', edge: '#38383D' } : { ...base, bg: '#000000' }
  const f = files.fonebrew?.theme
  out.fonebrew = { ...base, field: c.surfaceVariant, quiet: mix(c.background, c.onBackground, 0.68), ...(f && { bg: f.colors.background, sf: f.colors.surface, field: f.colors.field, ink: f.colors.text, quiet: f.colors.quiet, accent: f.accent, on: on(f.accent), edge: f.colors.outline }), ...FIXED[mode] }
  const t = files.typewright?.colors
  out.typewright = { ...base, quiet: mix(c.background, c.onBackground, 0.62), snap: c.tertiary, ...(t && { bg: t.canvas, ink: t.ink, quiet: t.muted, accent: t.accent, snap: t.snapTarget }) }
  return out
}
export const css = (vars) => Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';')
