// Colour maths for the house themes, on "#RRGGBB" strings. No dependencies.
const lin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const unlin = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)))
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()
/** `over` at `alpha` on `under`, as a screen mixes them. */
export const mix = (over, under, alpha) => { const a = rgb(over), b = rgb(under); return hex(a.map((v, i) => v * alpha + b[i] * (1 - alpha))) }
export const luminance = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
/** WCAG contrast ratio, 1 to 21. */
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const oklab = (h) => {
  const [r, g, b] = rgb(h).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
/** Distance between two colours in OKLab, times 100. About 2 is just noticeable side by side. */
export const apart = (a, b) => { const x = oklab(a), y = oklab(b); return 100 * Math.hypot(...x.map((v, i) => v - y[i])) }
// Machado, Oliveira and Fernandes 2009, full severity, applied to linear light.
const SIGHT = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
}
export const SIGHTS = ['ordinary', ...Object.keys(SIGHT)]
/** The colour as someone with that kind of sight would see it. */
export const seen = (h, sight) => {
  const m = SIGHT[sight]
  if (!m) return h
  const c = rgb(h).map(lin)
  return hex([0, 1, 2].map((r) => unlin(m[r * 3] * c[0] + m[r * 3 + 1] * c[1] + m[r * 3 + 2] * c[2])))
}
