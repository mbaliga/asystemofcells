// sun-draw.js: the drawings on the sun sheet: the sky dome in plan, four shadow plans of the day, and the hours each
// side of a block stands in the sun.
import { svg, clock } from './kit.js'
import { corners, settle } from './mass.js'
import { shadow } from './stage.js'
import { letter, dOf, scaleFor, pxAt, barFor } from './pen.js'
import { start } from './sheet.js'

/** The sky, seen from below, north up. d: { paths: [{ doy, pts }], hours: [{ h, pts }], year: closed points, lat }.
 *  Points are on a unit disc. Returns { path, sun, at(x, y) -> px } for what moves. */
export const DOME = { C: 230, R: 176 }
export function dome(box, d) {
  const { C, R } = DOME, X = (p) => [C + p[0] * R, C + p[1] * R], run = (l) => dOf(l.map(X), false), s = box; s.replaceChildren(); svg('circle', { cx: C, cy: C, r: R, class: 'room' }, s)
  if (d.year) svg('path', { d: `${run(d.year[0])}A${R},${R} 0 0 0 ${run([...d.year[1]].reverse()).slice(1)}A${R},${R} 0 0 0 ${X(d.year[0][0]).map((v) => v.toFixed(1)).join()}Z`, fill: 'url(#k-plaster)' }, s)
  // bearings on the rim, every ten degrees, as on a protractor
  let fine = '', bold = ''; for (let a = 0; a < 360; a += 10) { const q = a * Math.PI / 180, u = [Math.sin(q), -Math.cos(q)], big = a % 30 === 0, L = big ? 11 : 6, m = `M${(C + u[0] * R).toFixed(1)},${(C + u[1] * R).toFixed(1)}L${(C + u[0] * (R + L)).toFixed(1)},${(C + u[1] * (R + L)).toFixed(1)}`; if (big) bold += m; else fine += m; if (big && a % 90) letter(s, C + u[0] * (R + 26), C + u[1] * (R + 26) + 5, String(a), { at: 'middle', c: 's' }) }
  svg('path', { d: fine, class: 'dm' }, s); svg('path', { d: bold, class: 'edge' }, s)
  for (const e of [30, 60]) { const r = Math.tan((90 - e) * Math.PI / 360) * R; svg('circle', { cx: C, cy: C, r, class: 'hid' }, s); letter(s, C + 5, C + r - 5, `${e}°`, { c: 's', halo: true }) }
  for (const p of d.paths) if (p.pts.length) svg('path', { d: run(p.pts), class: p.main ? 'edge' : 'hair' }, s)
  for (const h of d.hours) if (h.pts.length > 1) svg('path', { d: run(h.pts), class: 'hair' }, s)
  svg('circle', { cx: C, cy: C, r: R, class: 'outl' }, s); svg('path', { d: `M${C - 5},${C}h10M${C},${C - 5}v10`, class: 'edge' }, s)
  for (const h of d.hours) if (h.h % 3 === 0 && h.pts.length) { const e = X(d.lat >= 0 ? h.pts.at(-1) : h.pts[0]); letter(s, e[0], e[1] + (d.lat >= 0 ? -7 : 17), String(h.h), { at: 'middle', c: 's', halo: true }) }
  for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const q = a * Math.PI / 180; letter(s, C + Math.sin(q) * (R + 30), C - Math.cos(q) * (R + 30) + 9, t, { at: 'middle', c: 'l' }) }
  svg('path', { d: `M${C},${C - R - 11}l-6,-1l6,-12l6,12Z`, class: 'ink' }, s)
  return { path: svg('path', { class: 'today' }, s), sun: svg('circle', { r: 13, class: 'sun grab' }, s), run }
}

/** The site from above at four hours, one scale for all, shadows solid. press(min) when one is chosen. */
export function study(box, blocks, hours, now, press) {
  const n = hours.length, wide = box.clientWidth || 1200, cols = wide > 820 ? n : 2, gap = wide > 820 ? 36 : 18, W = Math.max(130, (wide - gap * (cols - 1)) / cols), H = Math.min(W * 0.82, 300), bs = settle(blocks.map((b) => ({ ...b }))); box.replaceChildren(); box.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; box.style.columnGap = `${gap}px`
  const all = bs.flatMap((b) => corners(b)), throws = hours.map((h) => (h.dir[2] > 0.02 ? bs.map((b) => shadow(b, h.dir)) : [])), far = throws.flat(2)
  const span = (i, l) => [Math.min(...l.map((p) => p[i])), Math.max(...l.map((p) => p[i]))], [a0, a1] = span(0, all.length ? all : [[-10, -10], [10, 10]]), [b0, b1] = span(1, all.length ? all : [[-10, -10], [10, 10]]), room = 1.1 * Math.max(a1 - a0, b1 - b0, 12)
  // hold the shadows too, up to about a block's length beyond the site; the longest run off the sheet
  const lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), xs = far.map((p) => lim(p[0], a0 - room, a1 + room)), ys = far.map((p) => lim(p[1], b0 - room, b1 + room)), x0 = Math.min(a0, ...xs), x1 = Math.max(a1, ...xs), y0 = Math.min(b0, ...ys), y1 = Math.max(b1, ...ys)
  const scale = scaleFor(Math.min((W - 20) / (x1 - x0), (H - 20) / (y1 - y0))), k = pxAt(scale), X = (p) => [W / 2 + (p[0] - (x0 + x1) / 2) * k, H / 2 - (p[1] - (y0 + y1) / 2) * k]
  hours.forEach((h, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sh-frame'; b.setAttribute('aria-pressed', String(h.min === now)); b.title = `Go to ${clock(h.min)}`; box.append(b); b.addEventListener('click', () => press(h.min)); const pic = document.createElement('span'); pic.className = 'pic'; b.append(pic)
    const s = start(pic, W, H, h.dir[2] > 0.02 ? `Shadows at ${clock(h.min)}` : `The sun is down at ${clock(h.min)}`); for (const t of throws[i]) if (t) svg('path', { d: dOf(t.map(X)), class: 'ground' }, s)
    for (const q of bs) svg('path', { d: dOf(corners(q).map(X)), class: 'roofs' }, s)
    if (h.dir[2] <= 0.02) letter(s, W / 2, 24, 'Sun down', { at: 'middle', halo: true })
    const t = document.createElement('b'); t.className = 'sh-tag'; t.textContent = clock(h.min); b.append(t)
  })
  return { scale, bar: barFor(k, 120), k }
}
/** Each side of a block against the clock: yellow while the sun is on it, solid black while the block shades itself.
 *  rows: [{ name, az, hours, lit: [share per half hour from h0] }]. Returns the px of a minute, and back. */
export function sides(box, W, rows, h0, h1, says) {
  const L = W < 460 ? 104 : 132, T = W < 460 ? 48 : 64, R = 44, n = (h1 - h0) * 2, cw = (W - L - T) / n, H = rows.length * R + 30, s = start(box, W, H, says, 'live'), x = (min) => L + (min / 60 - h0) * 2 * cw
  rows.forEach((r, j) => {
    const y = j * R + 6, h = R - 14; letter(s, 0, y + h / 2 + 6, r.name); let lit = '', dark = ''
    r.lit.forEach((v, i) => { const a = L + i * cw, e = v * h; if (v < 0.995) dark += `M${a.toFixed(1)},${y}h${(cw + 0.2).toFixed(1)}v${(h - e).toFixed(1)}h${(-cw - 0.2).toFixed(1)}Z`; if (v > 0.005) lit += `M${a.toFixed(1)},${(y + h - e).toFixed(1)}h${(cw + 0.2).toFixed(1)}V${y + h}h${(-cw - 0.2).toFixed(1)}Z` })
    svg('path', { d: dark, class: 'ground' }, s); svg('path', { d: lit, class: 'k-sun' }, s); svg('rect', { x: L, y, width: n * cw, height: h, class: 'edge' }, s); letter(s, W, y + h / 2 + 7, `${r.hours} h`, { at: 'end', c: 'm' })
  })
  let t = ''; for (let h = h0; h <= h1; h++) t += `M${x(h * 60).toFixed(1)},${H - 26}v${h % 3 ? 4 : 8}`; svg('path', { d: t, class: 'dm' }, s)
  for (let h = Math.ceil(h0 / 3) * 3; h <= h1; h += 3) letter(s, Math.min(W - T, Math.max(L, x(h * 60))), H - 3, `${String(h).padStart(2, '0')}:00`, { at: 'middle', c: 's' })
  const hand = svg('path', { class: 'mover' }, s); return { s, move: (m) => { const v = Math.min(x(h1 * 60), Math.max(L, x(m))).toFixed(1); hand.setAttribute('d', `M${v},0V${H - 26}M${v},0l-5,-6h10Z`) }, min: (px) => ((px - L) / cw / 2 + h0) * 60 }
}
