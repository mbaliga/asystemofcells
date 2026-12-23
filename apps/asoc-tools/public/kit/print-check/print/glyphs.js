// The small drawings on the settings: each one shows the setting's real value, not an icon for it.
const CELL = 'M23 4C33 3 41 10 42 21C43 33 35 42 23 42C11 42 3 34 4 22C5 11 12 5 23 4Z' // one plant-like cell, 46 x 46
const svg = (inner, box = '0 0 46 46') => `<svg class="gl" viewBox="${box}" aria-hidden="true">${inner}</svg>`
let uid = 0

/** The printable volume, drawn to scale. k = mm per unit, or a size to fit. */
export function volume(p, { fit = 40, w = 46, h = 46, mm = null } = {}) {
  const [bw, bd] = p.size, H = Math.min(p.height, 700), c = 0.866, s = 0.42
  const W = (bw + bd) * c, T = (bw + bd) * s + H, k = mm || Math.min(fit / W, fit / T)
  const P = (x, y, z) => [w / 2 + (x - bw / 2 - (y - bd / 2)) * c * k, h / 2 + T * k / 2 - (bw / 2 + bd / 2) * s * k + ((bw / 2 - x) + (bd / 2 - y)) * -s * k - z * k].map((v) => v.toFixed(1)).join(' ')
  const poly = (pts) => 'M' + pts.join('L') + 'Z'
  if (p.round) { const e = (z) => { const o = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI; o.push(P(bw / 2 + Math.cos(a) * bw / 2, bd / 2 + Math.sin(a) * bd / 2, z)) } return poly(o) }; const l = [-Math.PI / 4, 3 * Math.PI / 4].map((a) => `M${P(bw / 2 + Math.cos(a) * bw / 2, bd / 2 + Math.sin(a) * bd / 2, 0)}L${P(bw / 2 + Math.cos(a) * bw / 2, bd / 2 + Math.sin(a) * bd / 2, H)}`).join(''); return svg(`<path class="fa" opacity=".16" d="${e(0)}"/><path class="q" d="${e(H)}${l}"/><path d="${e(0)}"/>`, `0 0 ${w} ${h}`) }
  const b = [P(0, 0, 0), P(bw, 0, 0), P(bw, bd, 0), P(0, bd, 0)], t = [P(0, 0, H), P(bw, 0, H), P(bw, bd, H), P(0, bd, H)]
  return svg(`<path class="fa" opacity=".16" d="${poly(b)}"/><path class="q" d="${poly(t)}${b.map((q, i) => `M${q}L${t[i]}`).join('')}"/><path d="${poly(b)}"/>`, `0 0 ${w} ${h}`)
}
export const spool = (colour) => svg(`<path d="${CELL}" fill="${colour}" stroke="currentColor" stroke-opacity=".35"/><path class="q" d="M23 10C31 10 36 15 36 23S31 36 23 36S10 31 10 23S15 10 23 10Z" stroke="#0006"/><circle cx="23" cy="23" r="5.5" fill="var(--g)" stroke="none"/>`)
export function layers(h) { const gap = 4 + h * 24, o = []; let y = 41, w = 0; while (y > 5) { o.push(`<path d="M${6 + w} ${y}H${40 - w}" stroke-width="${(gap * 0.66).toFixed(1)}"${o.length % 2 ? ' class="q"' : ''}/>`); y -= gap; w = Math.min(9, w + 0.8) } return svg(o.join('')) }
export function walls(n) { let o = ''; for (let i = 0; i < Math.min(n, 6); i++) { const s = 1 - i * 0.135; o += `<path d="${CELL}" transform="translate(${23 - 23 * s} ${23 - 23 * s}) scale(${s})"${i ? ' class="q"' : ''}/>` } return svg(o) }

/** Infill: the pattern at its real density for a 0.45 mm line, in a cell about 20 mm wide. */
export function infillPath(kind, pct, size = 46, mm = 20) {
  if (pct <= 0) return ''
  const u = size / mm, line = 0.45 * u, D = Math.max(0.02, pct / 100), o = []
  const lines = (a, gap, off = 0) => { const c = Math.cos(a), s = Math.sin(a), R = size; for (let d = -R + off; d < R; d += gap) o.push(`M${(size / 2 + c * d - s * R).toFixed(1)} ${(size / 2 + s * d + c * R).toFixed(1)}L${(size / 2 + c * d + s * R).toFixed(1)} ${(size / 2 + s * d - c * R).toFixed(1)}`) }
  if (kind === 'grid') for (const a of [Math.PI / 4, -Math.PI / 4]) lines(a, 2 * line / D)
  else if (kind === 'triangles') for (const a of [0, Math.PI / 3, -Math.PI / 3]) lines(a, 3 * line / D)
  else if (kind === 'line' || kind === 'rectilinear') lines(Math.PI / 4, line / D)
  else if (kind === 'crosshatch') for (const a of [0, Math.PI / 2]) lines(a, 2 * line / D)
  else if (kind === 'cubic') { const g = 3 * line / D; for (const a of [0, Math.PI / 3, -Math.PI / 3]) lines(a, g, g / 2) }
  else if (kind === 'lightning') o.push('M11 6L15 17L12 27L18 34M15 17L23 21L21 31M36 8L31 18L34 28L29 38M31 18L24 14')
  else if (kind === 'honeycomb') { const a = Math.max(2.4, 1.15 * line / D), H = a * Math.sqrt(3); for (let i = -1; i * 1.5 * a < size + 2 * a; i++) for (let j = -1; j * H < size + H; j++) { const x = i * 1.5 * a, y = j * H + (i & 1 ? H / 2 : 0), p = (k) => `${(x + a * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(y + a * Math.sin(k * Math.PI / 3)).toFixed(1)}`; o.push(`M${p(0)}L${p(1)}L${p(2)}L${p(3)}`) } }
  else { const g = 1.6 * line / D, A = g * 0.36, L = g * 2; for (let y = -g, r = 0; y < size + g; y += g, r++) { let d = ''; for (let x = -2; x <= size + 2; x += Math.max(1, L / 14)) d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + (y + A * Math.sin(x / L * 2 * Math.PI + r * Math.PI)).toFixed(1); o.push(d) } }
  return o.join('')
}
export function infill(kind, pct) { const id = 'gi' + (++uid); return svg(`<clipPath id="${id}"><path d="${CELL}"/></clipPath><g clip-path="url(#${id})"><path class="a" d="${infillPath(kind, pct)}" stroke-width="1.4"/></g><path d="${CELL}"/>`) }
export const supports = (mode) => svg(`<path d="M17 41V16H5V7H41V16H29V41Z"/>` + (mode === 'none' ? '' : mode === 'tree' ? `<path class="a" d="M11 41C11 33 8 29 7 19M11 33C12 28 14 25 14 19M35 41C35 33 38 29 39 19M35 33C34 28 32 25 32 19"/>` : `<path class="a" d="M7 41V19M10.500 41V19M14 41V19M32 41V19M35.500 41V19M39 41V19"/>`))
export const brim = (mm) => { const r = Math.min(11, mm * 1.3), k = (q) => { const s = (24 + q * 2) / 46; return `translate(${23 - 23 * s} ${23 - 23 * s}) scale(${s})` }; let o = `<path d="${CELL}" class="f" transform="${k(0)}" opacity=".85"/>`; for (let q = 2.4; q <= r; q += 2.4) o += `<path class="a" d="${CELL}" transform="${k(q)}" vector-effect="non-scaling-stroke"/>`; return svg(o) }
