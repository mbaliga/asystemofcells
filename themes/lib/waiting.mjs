// Writers for the two apps whose own theme formats are still in drafts: Fonebrew and Typewright (becoming Candlepunch).
// Copied from the theme maker in pull request 72 (apps/asoc-dev/src/lib/theme-maker.js and color.js), with their rules unchanged.
// When that is merged, delete this file and import `fonebrew` and `typewright` from there.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const unlin = (v) => { const c = clamp(v, 0, 1); return clamp(Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255), 0, 255) }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(...x.map((v, i) => v * (1 - t) + y[i] * t)) }

function luminance(c) { const [r, g, b] = rgb(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** WCAG contrast ratio, 1 to 21. */
function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

function oklab(c) {
  const [r, g, b] = rgb(c).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return hex(unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s))
}
/** The same colour at another lightness (0 to 1), and optionally another hue turn (radians) and chroma. */
function at(c, L, turn = 0, chroma = 1) {
  const [, a, b] = oklab(c), h = Math.atan2(b, a) + turn, k = Math.hypot(a, b) * chroma
  return fromOklab([clamp(L, 0, 1), k * Math.cos(h), k * Math.sin(h)])
}
const lightnessGap = (a, b) => Math.abs(oklab(a)[0] - oklab(b)[0]) * 100

function lab(c) {
  const [r, g, b] = rgb(c).map(lin)
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047), y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b), z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
/** CIE76 distance. */
function deltaE(a, b) { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }

/** `c`, moved lighter or darker as little as possible until `ok(c)` holds; null when no lightness does. */
function nudge(c, ok) {
  if (ok(c)) return c
  const L = oklab(c)[0]
  for (let d = 0.01; d <= 1; d += 0.01) for (const s of [L + d, L - d]) if (s >= -0.005 && s <= 1.005) { const n = at(c, s); if (ok(n)) return n }
  for (const n of ['#FFFFFF', '#000000']) if (ok(n)) return n
  return null
}
const MARGIN = 0.02 // so a rounding step in an app never turns a pass into a refusal

const slug = (s) => String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36).replace(/-+$/, '') || 'theme'
const clean = (s, max) => String(s ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim()
const json = (o) => JSON.stringify(o, null, 2) + '\n'
const up = (c) => c.toUpperCase()

const moved = (notes, what, from, to) => { if (up(from) !== up(to)) notes.push(`${what} moved from ${up(from)} to ${up(to)} so it can be read.`) }

// Fonebrew: what the app says with colour. A theme can't change these, so its grounds must carry them (docs/format/theme.md).
const SAYS = { dark: ['#CCEC75', '#3ED4FF', '#E0941A', '#F0786E', '#5BBF7A'], light: ['#35600F', '#00786A', '#7D5200', '#B3261E', '#17652F'] }
const EDGE = { dark: '#6F737B', light: '#80848C' }

export function fonebrew(t, mode) {
  const c = t.colors[mode], notes = [], end = mode === 'dark' ? '#000000' : '#FFFFFF'
  const ground = (g) => {
    for (let k = 0; k <= 1.0001; k += 0.04) { const x = mix(g, end, Math.min(1, k)); if (SAYS[mode].every((s) => contrast(s, x) >= 4.5 + MARGIN) && contrast(EDGE[mode], x) >= 3 + MARGIN) return x }
    return end
  }
  const background = ground(c.background), surface = ground(c.surface), field = ground(c.surfaceVariant)
  for (const [what, a, b] of [['The background', c.background, background], ['The surface', c.surface, surface], ['The field', c.surfaceVariant, field]]) if (up(a) !== up(b)) notes.push(`${what} moved from ${up(a)} to ${up(b)} so warnings and the "on this phone" mark still show.`)
  const all = [background, surface, field], reads = (x) => all.every((g) => contrast(x, g) >= 4.5 + MARGIN)
  const text = nudge(c.onBackground, reads)
  const quiet = text && nudge(mix(text, background, 0.35), reads)
  const accent = nudge(c.primary, (x) => contrast(x, background) >= 3 + MARGIN && contrast(x, surface) >= 3 + MARGIN)
  if (!text || !quiet || !accent) return { problem: 'No text colour reads on all three grounds. Bring the background, surface and raised surface closer together.' }
  moved(notes, 'Text', c.onBackground, text); moved(notes, 'The accent', c.primary, accent)
  const id = `theme.${slug(t.author || 'mine').replace(/^(\d)/, 'a$1')}.${slug(t.name).replace(/^(\d)/, 't$1')}-${mode}`
  return {
    file: `${slug(t.name)}-${mode}.theme.json`, notes,
    text: json({ format: 'fonebrew-extension', formatVersion: 1, id, name: clean(t.name, 50) + (mode === 'dark' ? ' dark' : ' light'), version: '1.0.0', kind: 'theme', author: clean(t.author, 80) || 'Not stated', license: clean(t.license, 60) || 'NOASSERTION', description: '', capabilities: ['appearance.write'], theme: { mode: mode.toUpperCase(), accent: up(accent), texture: 0.15, colors: { background: up(background), surface: up(surface), field: up(field), outline: up(mix(field, text, 0.16)), line: up(mix(background, text, 0.12)), text: up(text), quiet: up(quiet) } } }),
  }
}

// Typewright: ink and muted 4.5 to 1 on the canvas and every line 3 to 1; accent, snap target and nodes plainly different from
// each other; nothing near the close button's red.
const RED = { dark: '#FF5A4E', light: '#D0342C' }
const MEANING = { dark: { snap: '#08FED5', c1: '#FFB300', c2: '#FF5FD2' }, light: { snap: '#0A9D8E', c1: '#B57A00', c2: '#B8248F' } }

export function typewright(t, mode) {
  const c = t.colors[mode], notes = [], red = RED[mode], m = MEANING[mode]
  const clear = (x) => deltaE(x, red) >= 20.5
  const apart = (x, y) => lightnessGap(x, y) >= 25.2 || deltaE(x, y) >= 30.3
  const find = (from, ok) => {
    let best = null, cost = Infinity
    for (const f of from) {
      const L = oklab(f)[0]
      for (const turn of [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2, 2, -2, 3.1]) for (let d = -0.6; d <= 0.6001; d += 0.03) for (const ch of [1, 0.7, 1.3]) {
        if (L + d < 0 || L + d > 1) continue
        const x = d === 0 && turn === 0 && ch === 1 ? up(f) : at(f, L + d, turn, ch)
        const k = deltaE(x, f)
        if (k < cost && ok(x)) { best = x; cost = k }
      }
      if (best) return best
    }
    return null
  }
  const canvas = clear(c.background) ? up(c.background) : find([c.background], clear)
  const line = (x) => clear(x) && contrast(x, canvas) >= 3 + MARGIN
  const text = (x) => clear(x) && contrast(x, canvas) >= 4.5 + MARGIN
  const ink = canvas && nudge(c.onBackground, text)
  // muted: as quiet as the rules allow, so the accent has room to differ from it
  const muted = ink && nudge(mix(ink, canvas, 0.4), text)
  if (!muted) return { problem: 'This background sits in the middle of the scale, where no text reads well. Make it lighter or darker.' }
  const nodes = [ink, muted]
  const accent = find([c.primary, c.secondary, c.tertiary], (x) => line(x) && nodes.every((n) => apart(x, n)))
  const snapTarget = accent && find([c.tertiary, m.snap, c.secondary], (x) => line(x) && apart(x, accent) && nodes.every((n) => apart(x, n)))
  const comparison1 = snapTarget && find([m.c1, c.secondary], line), comparison2 = comparison1 && find([m.c2, c.tertiary], line)
  if (!comparison2) return { problem: 'No accent stands apart from the text on this background. Make the background lighter or darker.' }
  moved(notes, 'The background', c.background, canvas); moved(notes, 'Ink', c.onBackground, ink); moved(notes, 'The accent', c.primary, accent)
  return {
    file: `${slug(t.name)}-${mode}.typewright.json`, notes,
    text: json({ format: 'typewright-theme', version: 1, id: `${slug(t.name)}-${mode}`, name: clean(t.name, 50) || 'My theme', dark: mode === 'dark', grain: 0.1, gridOpacity: 0.09, colors: { canvas, ink, muted, accent, cornerNode: ink, smoothNode: ink, offCurve: muted, handleLine: muted, selectedNode: accent, snapTarget, metricLines: muted, guides: muted, constructionLines: muted, gridLines: muted, comparison1, comparison2, comparison3: ink, comparison4: muted } }),
  }
}
