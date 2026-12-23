// wind-draw.js: the drawings on the wind sheet: the rose with a plan standing in it, the share for every turn, and each
// wall cut through with the wind it faces.
import { svg, fmt } from './kit.js'
import { letter, arrow, dOf } from './pen.js'
import { start } from './sheet.js'

const D = Math.PI / 180
export const ROSE = { C: 360, R0: 136, R1: 304, HW: 84, HD: 54 }
export const TEX = ['w-1', 'w-2', 'w-3', 'k-solid']
const { C, R0, R1, HW, HD } = ROSE, at = (a, r) => [C + Math.sin(a * D) * r, C - Math.cos(a * D) * r], P = (q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`
/** One petal's piece between two radii, an arc at each end. */
const piece = (a, h, r0, r1) => `M${P(at(a - h, r0))}L${P(at(a - h, r1))}A${r1.toFixed(1)},${r1.toFixed(1)} 0 0 1 ${P(at(a + h, r1))}L${P(at(a + h, r0))}A${r0.toFixed(1)},${r0.toFixed(1)} 0 0 0 ${P(at(a - h, r0))}Z`
/** The rose. now: { totals, bands } in per cent of hours; way(degrees) names a direction. Returns the plan's group. */
export function rose(s, now, way) {
  s.replaceChildren(); const top = now ? Math.max(...now.totals) : 10, step = [1, 2, 5, 10, 20].find((v) => top / v <= 4.2) || 20, most = Math.ceil(top / step) * step, k = (R1 - R0) / most
  svg('circle', { cx: C, cy: C, r: R1, class: 'room' }, s)
  if (now) for (let v = step; v < most; v += step) svg('circle', { cx: C, cy: C, r: R0 + v * k, class: 'hid' }, s)
  let fine = '', bold = ''; for (let a = 0; a < 360; a += 5) { const big = a % 45 === 0, m = `M${P(at(a, R1))}L${P(at(a, R1 + (big ? 12 : a % 15 ? 4 : 7)))}`; if (big) bold += m; else fine += m } svg('path', { d: fine, class: 'dm' }, s); svg('path', { d: bold, class: 'edge' }, s)
  if (now) now.bands.forEach((row, i) => { const g = svg('g', { class: 'petal' }, s); let from = 0; row.forEach((v, b) => { if (v * k < 0.4) { from += v; return } svg('path', { d: piece(i * 22.5, 8.6, R0 + from * k, R0 + (from + v) * k), fill: `url(#${TEX[b]})`, class: 'bit' }, g); from += v }); svg('title', {}, g, `From the ${way(i * 22.5)}: ${fmt(now.totals[i], 1)}% of hours`) })
  else letter(s, C, C - R0 - 50, 'No wind on file for this place', { at: 'middle', c: 'm' })
  svg('circle', { cx: C, cy: C, r: R1, class: 'outl' }, s); svg('circle', { cx: C, cy: C, r: R0, class: 'edge' }, s)
  if (now) for (let v = step; v <= most; v += step) { const q = at(11.25, R0 + v * k - (v === most ? 12 : 0)); letter(s, q[0], q[1] + 5, `${v}%`, { at: 'middle', c: 's', halo: true }) }
  for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const q = at(a, R1 + (a ? 32 : 40)); letter(s, q[0], q[1] + 9, t, { at: 'middle', c: 'l' }) }
  svg('path', { d: `M${C},${C - R1 - 13}l-6,-1l6,-12l6,12Z`, class: 'ink' }, s)
  return svg('g', { class: 'wd-plan' }, s)
}
// drawn with the front towards the sheet's foot; seen so, `right` is the wall a quarter turn clockwise from the front
const WALL = { front: [[-HW, HD], [HW, HD]], right: [[HW, HD], [HW, -HD]], back: [[HW, -HD], [-HW, -HD]], left: [[-HW, -HD], [-HW, HD]] }, SIDE = { front: 'front', right: 'left', back: 'back', left: 'right' }, T = 11
/** The plan itself: walls cut solid, glass where a wall is open. from: the wind (degrees) that crosses it most, or null. */
export function plan(host, faces, rot, open, from) {
  host.replaceChildren(); const g = svg('g', { transform: `translate(${C} ${C}) rotate(${rot - 180})` }, host)
  svg('path', { d: `M${-HW},${-HD}H${HW}V${HD}H${-HW}Z`, class: 'floor', 'data-grip': 'plan' }, g)
  if (from != null) {
    const u = [-Math.sin(from * D), Math.cos(from * D)], n = [-u[1], u[0]], r = R0 - 9, a = svg('g', { transform: `rotate(${180 - rot})`, class: 'air' }, g)
    for (const o of [-26, 0, 26]) { const q = r - Math.abs(o) * 0.42, W = (t, w) => `${(u[0] * t + n[0] * (o + w)).toFixed(1)},${(u[1] * t + n[1] * (o + w)).toFixed(1)}`; svg('path', { d: `M${W(-q, 0)}C${W(-q * 0.5, 8)} ${W(-q * 0.2, -8)} ${W(q * 0.1, 0)}S${W(q * 0.7, 7)} ${W(q - 12, 0)}`, class: 'edge' }, a); svg('path', { d: `M${W(q, 0)}L${W(q - 14, -5)}L${W(q - 14, 5)}Z`, class: 'ink' }, a) }
  }
  for (const f of faces) {
    const [p, q] = WALL[SIDE[f]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], m = [e[1], -e[0]], on = open[f] // m points inwards
    const bar = (a, c, t0 = 0, t1 = T) => dOf([[a, t0], [c, t0], [c, t1], [a, t1]].map(([x, y]) => [p[0] + e[0] * x + m[0] * y, p[1] + e[1] * x + m[1] * y]))
    const b = svg('g', { role: 'button', tabindex: 0, class: 'wall', 'data-f': f, 'aria-pressed': String(on), 'aria-label': `${f} wall, ${on ? 'open' : 'closed'}` }, g)
    svg('path', { d: bar(-4, L + 4, -10, T + 8), class: 'hit' }, b)
    if (on) { svg('path', { d: bar(0, L * 0.22) + bar(L * 0.78, L), class: 'poche' }, b); svg('path', { d: bar(L * 0.22, L * 0.78), class: 'gap' }, b); svg('path', { d: [3.6, 7.4].map((t) => dOf([[L * 0.22, t], [L * 0.78, t]].map(([x, y]) => [p[0] + e[0] * x + m[0] * y, p[1] + e[1] * x + m[1] * y]), false)).join(''), class: 'edge' }, b) } else svg('path', { d: bar(0, L), class: 'poche' }, b)
  }
  const t = svg('g', { transform: `translate(0 ${HD - 27}) rotate(${180 - rot})` }, g); letter(t, 0, 5, 'Front', { at: 'middle', halo: true }); svg('path', { d: `M0,${HD + 7}l-9,13h18Z`, class: 'ink' }, g)
  // the grip that turns it
  const G = svg('g', { transform: `translate(${HW + 15} ${HD + 15})`, class: 'spin', 'data-grip': 'plan' }, g); svg('circle', { r: 17, class: 'hit' }, G); svg('path', { d: 'M7.8,-4.2A8.8,8.8 0 1 0 8.6,3', class: 'spin0' }, G); svg('path', { d: 'M7.8,-4.2A8.8,8.8 0 1 0 8.6,3', class: 'spin1' }, G); svg('path', { d: 'M3.2,-3.4L12.6,-2.2L8.6,-10.6Z', class: 'violet' }, G)
}
/** The share for every turn. c: { curve, m (bars), here, best } Bars are strokes, the turn you are on is violet. */
export function turns(s, W, H, c, names) {
  const B = H - 28, top = Math.max(10, ...c.curve) * 1.14, w = W / c.m, y = (v) => B - v / top * (B - 18); s.replaceChildren(); let d = ''
  for (let i = 0; i < c.m; i++) if (i !== c.here) d += `M${(i * w + w * 0.2).toFixed(1)},${B}V${y(c.curve[i]).toFixed(1)}h${(w * 0.6).toFixed(1)}V${B}Z`
  svg('path', { d, class: 'ink' }, s); svg('path', { d: `M${(c.here * w).toFixed(1)},${B}V${(y(c.curve[c.here]) - 2).toFixed(1)}h${w.toFixed(1)}V${B}Z`, class: 'violet' }, s); svg('path', { d: `M0,${B}H${W}`, class: 'outl' }, s)
  if (c.curve[c.best] > 0.5) { const x = Math.min(W - 26, Math.max(26, (c.best + 0.5) * w)); letter(s, x, y(c.curve[c.best]) - 8, `${fmt(c.curve[c.best])}%`, { at: 'middle', c: 'm', halo: true }) }
  for (const [t, a] of names) letter(s, Math.min(W - 6, Math.max(6, a / 5 * w)), H - 5, t, { at: 'middle' })
}
/** A wall cut through, 200 by 130, with the wind that comes at it: v from 0 to 1 is how wide the arrow is. */
export function wallCut(box, open, v, label) {
  const s = start(box, 200, 130, label); s.removeAttribute('width'); s.removeAttribute('height'); svg('path', { d: 'M0,112H200V130H0Z', class: 'ground' }, s); svg('path', { d: `M116,10H200V20H128V${open ? 38 : 112}H116ZM${open ? '116,84H128V112H116Z' : '116,20h0Z'}`, class: 'solid' }, s)
  if (v > 0.01) svg('path', { d: dOf(arrow([4, 61], [open ? 168 : 110, 61], Math.max(3, 40 * v))), class: 'flow air' }, s)
}
