// Colour maths for the theme maker. Plain functions on "#RRGGBB" strings; runs in the browser and in Node.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const unlin = (v) => { const c = clamp(v, 0, 1); return clamp(Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255), 0, 255) }

export const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(...x.map((v, i) => v * (1 - t) + y[i] * t)) }

export function luminance(c) { const [r, g, b] = rgb(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** WCAG contrast ratio, 1 to 21. */
export function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

export function oklab(c) {
  const [r, g, b] = rgb(c).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
export function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return hex(unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), unlin(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s))
}
/** The same colour at another lightness (0 to 1), and optionally another hue turn (radians) and chroma. */
export function at(c, L, turn = 0, chroma = 1) {
  const [, a, b] = oklab(c), h = Math.atan2(b, a) + turn, k = Math.hypot(a, b) * chroma
  return fromOklab([clamp(L, 0, 1), k * Math.cos(h), k * Math.sin(h)])
}
export const lightnessGap = (a, b) => Math.abs(oklab(a)[0] - oklab(b)[0]) * 100

function lab(c) {
  const [r, g, b] = rgb(c).map(lin)
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047), y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b), z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
/** CIE76 distance. */
export function deltaE(a, b) { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) }

/** `c`, moved lighter or darker as little as possible until `ok(c)` holds; null when no lightness does. */
export function nudge(c, ok) {
  if (ok(c)) return c
  const L = oklab(c)[0]
  for (let d = 0.01; d <= 1; d += 0.01) for (const s of [L + d, L - d]) if (s >= -0.005 && s <= 1.005) { const n = at(c, s); if (ok(n)) return n }
  for (const n of ['#FFFFFF', '#000000']) if (ok(n)) return n
  return null
}
