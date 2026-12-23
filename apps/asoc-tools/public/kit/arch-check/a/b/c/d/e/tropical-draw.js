// tropical-draw.js: the drawings on the tropical sheet: the year in ranges and rain, a small section for each thing the
// year asks for, the window cut through and seen from above, and the hours the sun is on it.
import { svg, fmt, clock, MON } from './kit.js'
import { letter, arrow, dOf, dimension, pxAt } from './pen.js'
import { start } from './sheet.js'

const D = Math.PI / 180, F1 = (v) => v.toFixed(1)
export const TOP = 26, FOOT = 268, RAIN = 76, HIGH = 392
/** The year. rows: the method's months with their comfort limits. Returns the scales, so the same drawing can be pulled. */
export function year(host, W, L, M, rows) {
  const lo = Math.min(10, ...M.map((m) => m.tMin)) - 2, hi = Math.max(42, ...M.map((m) => m.tMax)) + 2, y = (t) => FOOT - (t - lo) / (hi - lo) * (FOOT - TOP), wet = Math.max(200, ...M.map((m) => m.rain)), cw = (W - L) / 12, base = HIGH - 20, s = start(host, W, HIGH, 'Highs, lows, comfort limits and rain through the year. The figures below can be typed.', 'tr-chart')
  // the comfortable band steps from month to month, by day in strokes and by night in dots
  const step = (k) => { const a = [], b = []; rows.forEach((r, i) => { const [p, q] = r.limits[k]; a.push([L + i * cw, y(q)], [L + (i + 1) * cw, y(q)]); b.push([L + i * cw, y(p)], [L + (i + 1) * cw, y(p)]) }); return dOf([...a, ...b.reverse()]) }
  svg('path', { d: step('night'), class: 'ease2' }, s); svg('path', { d: step('day'), class: 'ease' }, s)
  if (L) { const r = rows[0].limits; letter(s, 0, (y(r.day[0]) + y(r.day[1])) / 2 + 5, 'Comfort by day', { c: 's' }); letter(s, 0, (y(r.night[0]) + y(r.night[1])) / 2 + 11, 'By night', { c: 's' }); letter(s, 0, base - 6, 'Rain', { c: 's' }) }
  const w = Math.min(cw * 0.56, 52)
  M.forEach((m, i) => {
    const cx = L + (i + 0.5) * cw, x = cx - w / 2, day = rows[i].limits.day, night = rows[i].limits.night, a = y(m.tMax), b = Math.max(a + 5, y(m.tMin)); svg('rect', { x, y: a, width: w, height: b - a, class: 'room' }, s)
    if (m.tMax > day[1]) svg('rect', { x, y: a, width: w, height: Math.max(1, Math.min(b, y(day[1])) - a), fill: 'url(#h-glass)' }, s)
    if (m.tMin < night[0]) { const c = Math.max(a, y(night[0])); svg('rect', { x, y: c, width: w, height: Math.max(1, b - c), fill: 'url(#k-solid)' }, s) }
    svg('rect', { x, y: a, width: w, height: b - a, class: 'outl' }, s)
    if (cw > 40) { letter(s, cx, a - 9, fmt(m.tMax), { at: 'middle', halo: true }); letter(s, cx, b + 20, fmt(m.tMin), { at: 'middle', halo: true }) }
    const h = m.rain > 0 ? Math.max(2.5, m.rain / wet * RAIN) : 0; if (h) svg('rect', { x, y: base - h, width: w, height: h, class: 'flow air' }, s)
    if (!L) letter(s, cx, HIGH - 1, MON[i][0], { at: 'middle', c: 's' })
  })
  svg('path', { d: `M${L},${base}H${W}`, class: 'cutl' }, s)
  return { s, lo, hi, wet, cw, base, y, t: (py) => lo + (FOOT - py) / (FOOT - TOP) * (hi - lo), mm: (py) => (base - py) / RAIN * wet }
}

// ---- what the year asks for, each as a small section, 240 by 150 ------------------------------------------------------------
const G = 126, man = (x, y = G, k = 1) => `M${F1(x - 2.6 * k)},${y}v${-10 * k}h${-1.4 * k}v${-9 * k}h${8 * k}v${9 * k}h${-1.4 * k}v${10 * k}ZM${F1(x)},${F1(y - 23.4 * k)}m${-2.7 * k},0a${2.7 * k},${2.7 * k} 0 1 0 ${5.4 * k},0a${2.7 * k},${2.7 * k} 0 1 0 ${-5.4 * k},0Z`
const wind = (s, pts, w = 1.2) => { const q = pts.at(-1), p = pts.at(-2), a = Math.atan2(q[1] - p[1], q[0] - p[0]), c = (r, n) => `${F1(q[0] - Math.cos(a) * r - Math.sin(a) * n)},${F1(q[1] - Math.sin(a) * r + Math.cos(a) * n)}`; svg('path', { d: `M${pts[0].join()}C${pts.slice(1).map((v) => v.join()).join(' ')}`, class: 'edge', 'stroke-width': w }, s); svg('path', { d: `M${q.join()}L${c(12, -4.5)}L${c(12, 4.5)}Z`, class: 'ink' }, s) }
const ART = {
  // one room deep, open on both sides, the breeze straight through
  H1(s) { svg('path', { d: `M62,34H178V46H62ZM68,46H78V62H68ZM68,104H78V${G}H68ZM162,46H172V62H162ZM162,104H172V${G}H162Z`, class: 'ground' }, s); svg('path', { d: dOf(arrow([4, 82], [236, 82], 26)), class: 'flow air' }, s); svg('path', { d: man(120), class: 'ink' }, s) },
  // a window that can be swung to meet a breeze
  H2(s) { svg('path', { d: `M50,34H190V46H50ZM56,46H66V58H56ZM56,100H66V${G}H56ZM174,46H184V${G}H174ZM116,46H122V${G}H116Z`, class: 'ground' }, s); svg('path', { d: 'M58,59L28,82', class: 'cutl' }, s); wind(s, [[4, 104], [40, 100], [66, 70], [100, 84]]); wind(s, [[4, 116], [44, 116], [74, 88], [98, 106]]); svg('path', { d: man(150), class: 'ink' }, s) },
  // eaves deep enough to leave the window open in the rain
  H3(s) { let d = ''; for (let i = -1; i < 15; i++) for (let j = 0; j < 7; j++) { const x = i * 17 + (j % 2) * 8 + 8, y = j * 19 + 2 + (i % 3) * 3; d += `M${x},${y}l-4,12` } svg('path', { d, class: 'edge' }, s); svg('path', { d: `M12,60L120,12L228,60L216,69V${G}H24V69Z`, class: 'room' }, s); svg('path', { d: `M120,12L228,60L223,69L120,24L17,69L12,60ZM78,40L88,36V74H78ZM78,106H88V${G}H78ZM152,36L162,40V74H152ZM152,106H162V${G}H152Z`, class: 'ground' }, s); svg('path', { d: man(120), class: 'ink' }, s) },
  // heavy walls and roof, that hold the day's heat until night
  A1(s) { svg('path', { d: `M52,24H188V52H52ZM52,52H84V${G}H52ZM156,52H188V72H156ZM156,96H188V${G}H156Z`, fill: 'url(#k-brick)', class: 'cut' }, s); svg('path', { d: `M52,52H60V${G}H52Z`, fill: 'url(#h-glass)' }, s); svg('path', { d: `M52,24V${G}M84,52V${G}`, class: 'cutl' }, s); svg('circle', { cx: 18, cy: 38, r: 10, class: 'sun' }, s); for (const y of [0, 18, 36]) svg('path', { d: `M14,${62 + y}L46,${76 + y}`, class: 'ray' }, s); svg('path', { d: man(120), class: 'ink' }, s) },
  // a bed on the roof, under the sky
  A2(s) { svg('path', { d: `M46,78H194V90H46ZM46,64H54V78H46ZM186,64H194V78H186ZM52,90H62V${G}H52ZM178,90H188V${G}H178Z`, class: 'ground' }, s); svg('path', { d: 'M92,68H150M96,68V78M146,68V78', class: 'outl' }, s); svg('path', { d: 'M104,66v-5.6h34q3,0 3,5.6ZM98.500,62.400m-3.400,0a3.400,3.400 0 1 0 6.800,0a3.400,3.400 0 1 0 -6.800,0', class: 'ink' }, s); svg('path', { d: 'M205,12a13,13 0 1 0 11,20a11,11 0 0 1 -11,-20Z', class: 'ink' }, s); for (const [x, y] of [[24, 20], [66, 38], [92, 14], [132, 30], [168, 16], [226, 56]]) svg('path', { d: `M${x - 4},${y}h8M${x},${y - 4}v8`, class: 'edge' }, s) },
  // low sun let in as far as the floor, the wall shut on the other side
  A3(s) { svg('path', { d: `M66,34H190V46H66ZM72,46H82V52H72ZM72,112H82V${G}H72ZM174,46H184V${G}H174Z`, class: 'ground' }, s); for (let i = 0; i < 5; i++) { const y = 56 + i * 12, x1 = 82 + (G - y) * 1.32; svg('path', { d: `M${F1(82 - 74)},${F1(y - 74 / 1.32)}L${F1(Math.min(172, x1))},${F1(Math.min(G, y + (172 - 82) / 1.32))}`, class: 'ray' }, s) } svg('path', { d: `M82,${G}H172`, class: 'today' }, s); svg('path', { d: man(140), class: 'ink' }, s) },
}
export function sketch(box, id, label) { const s = start(box, 240, 150, label); s.removeAttribute('width'); s.removeAttribute('height'); ART[id](s); svg('path', { d: `M0,${G}H240V150H0Z`, class: 'ground' }, s); return s }
/** Twelve months in a row, solid where one asks for it. */
export function strip(box, on, label) { const s = start(box, 240, 40, label); s.removeAttribute('width'); s.removeAttribute('height'); on.forEach((v, i) => { svg('rect', { x: i * 20 + 1, y: 1, width: 18, height: 18, class: v ? 'ground' : 'hid0' }, s); letter(s, i * 20 + 10, 37, MON[i][0], { at: 'middle', c: v ? 's' : 's dim' }) }) }

// ---- the window ---------------------------------------------------------------------------------------------------------------
const WALL = 0.23, SC = [10, 20, 25, 50, 100, 200], pick = (most) => SC.find((v) => pxAt(v) <= most) || 200
/** The scale the window is drawn at in a sheet W wide: one for both drawings. */
export function windowScale(W, w) { const [a, b, h] = W > 640 ? [W * 0.52 - 70, W * 0.44 - 60, 330] : [W - 84, W - 90, 300]; return pick(Math.min(a / Math.max(1.4, w.out + WALL + 0.5), b / (w.w + 0.7), h / (w.h + 1.1), (h - 40) / Math.max(1, w.fin + WALL + 0.5))) }
/** The window cut through, and the same window from above, with the chosen hour's sun. c: that hour. */
export function windowCut(s, W, w, c, now, scale) {
  const side = W > 640, k = pxAt(scale), X = side ? W * 0.52 : W - 20 - WALL * k, wall = WALL * k, top = 96, foot = top + w.h * k, base = side ? 392 : Math.max(foot + 64, 250), P = side ? 150 : base + 104, H = side ? 430 : P + Math.max(w.fin, w.out) * k + 150, lit = c.lit, t = 0.1 * k, tip = X - w.out * k, end = X + wall; s.replaceChildren()
  for (const [q, v] of Object.entries({ viewBox: `0 0 ${W} ${H}`, width: W, height: H })) s.setAttribute(q, v)
  const defs = svg('defs', {}, s), clip = (id, a) => svg('rect', a, svg('clipPath', { id }, defs)); clip('wc-a', { x: 0, y: 44, width: X, height: base - 44 })
  // the sun's rays, all that reach the wall below the overhang
  if (lit) {
    const g = svg('g', { 'clip-path': 'url(#wc-a)' }, s), a = c.vsa * D, u = [Math.cos(a), Math.sin(a)], drop = w.out * Math.tan(a) * k, gap = 15 / Math.max(0.24, u[0]); let d = '', e = ''
    const T = 900; for (let y = top - t + gap * 0.5 - Math.ceil(240 / gap) * gap; y < base + 700; y += gap) { let x1 = X, y1 = y; const at = (x) => y - (X - x) * Math.tan(a); if (w.out && at(tip) < top - t) { x1 = Math.max(tip, X - (y - (top - t)) / Math.tan(a)); y1 = at(x1); if (x1 > X) { x1 = X; y1 = y } } if (y1 < 0) continue; const q = `M${F1(x1 - u[0] * T)},${F1(y1 - u[1] * T)}L${F1(x1)},${F1(y1)}`; if (y1 > top && y1 < foot && x1 === X) e += q; else d += q }
    svg('path', { d, class: 'ray dimray' }, g); svg('path', { d: e, class: 'ray' }, g); if (drop < w.h * k - 1) svg('path', { d: `M${X + wall * 0.5},${F1(top + Math.max(0, drop))}V${foot}`, class: 'today' }, s)
  }
  // the wall is cut, so it is solid
  svg('path', { d: `M${F1(tip)},${F1(top - t)}H${X}V44H${F1(end)}V${top}H${F1(tip)}Z`, class: 'ground' }, s); svg('path', { d: `M${X},${foot}H${F1(end)}V${base}H${X}Z`, class: 'ground' }, s)
  const zig = (y) => `M${X - 9},${y}H${F1(X + wall * 0.36)}l4,-7l${F1(wall * 0.14)},14l4,-7H${F1(end + 9)}`; svg('path', { d: zig(44) + zig(base), class: 'edge' }, s)
  const gl = X + wall * 0.5; svg('path', { d: `M${F1(gl - 2.5)},${top}V${foot}M${F1(gl + 2.5)},${top}V${foot}`, class: 'edge' }, s)
  svg('path', { d: `M${X - 7},${foot}H${F1(end)}`, class: 'outl' }, s)
  if (w.out > 0.02) dimension(s, [tip, top - t], [X, top - t], 24, fmt(w.out, 2)); dimension(s, side ? [end, top] : [X, top], side ? [end, foot] : [X, foot], side ? 26 : -22, fmt(w.h, 2))
  letter(s, 0, 15, `${MON[now.m]}, ${clock(now.h * 60 + 30)}`, { c: 'm' }); letter(s, 0, 36, c.el <= 0 ? 'Sun down' : !lit ? 'Sun behind the wall' : c.share <= 0.02 ? 'Glass in shade' : `${fmt(c.share * 100)}% of the glass in sun`)
  letter(s, 0, side ? H - 6 : base + 24, `Section, 1:${scale}`, { c: 's' })
  // from above: the outside is at the foot, as in the section it is at the left
  const cx = side ? W * 0.79 : W / 2, a0 = cx - w.w * k / 2, b0 = cx + w.w * k / 2, far = Math.min(0.42 * k, a0 - (side ? X + wall + 66 : 4)), h2 = c.hsa * D, run = 230, fin = 0.08 * k
  if (lit) {
    clip('wc-b', { x: side ? X + wall + 62 : 0, y: P, width: W, height: run }); const g = svg('g', { 'clip-path': 'url(#wc-b)' }, s), cut = Math.min(w.w, w.fin * Math.abs(Math.tan(h2))) * k, from = c.hsa > 0 ? [a0, b0 - cut] : [a0 + cut, b0], u = [Math.sin(h2), Math.cos(h2)]; let d = ''
    if (c.share > 0.02) { for (let x = from[0] + 6; x < from[1] - 2; x += 15 / Math.max(0.2, u[1])) d += `M${F1(x)},${P}l${F1(u[0] * 400)},${F1(u[1] * 400)}`; svg('path', { d, class: 'ray' }, g); if (from[1] - from[0] > 1) svg('path', { d: `M${F1(from[0])},${F1(P - wall / 2)}H${F1(from[1])}`, class: 'today' }, s) }
  }
  svg('path', { d: `M${F1(a0 - far)},${P - wall}H${F1(a0)}V${P}H${F1(a0 - far)}ZM${F1(b0)},${P - wall}H${F1(b0 + far)}V${P}H${F1(b0)}Z`, class: 'ground' }, s); svg('path', { d: `M${F1(a0)},${F1(P - wall / 2 - 2.5)}H${F1(b0)}M${F1(a0)},${F1(P - wall / 2 + 2.5)}H${F1(b0)}`, class: 'edge' }, s)
  if (w.out > 0.02) svg('path', { d: `M${F1(a0 - far)},${F1(P + w.out * k)}H${F1(b0 + far)}`, class: 'hid', 'clip-path': null }, s)
  for (const [x, n] of [[a0, -1], [b0, 1]]) if (w.fin > 0.02) svg('path', { d: `M${F1(x)},${P}h${F1(n * fin)}v${F1(w.fin * k)}h${F1(-n * fin)}Z`, class: 'ground' }, s)
  dimension(s, [a0, P - wall], [b0, P - wall], 20, fmt(w.w, 2)); if (w.fin > 0.02) dimension(s, [b0 + fin, P], [b0 + fin, P + w.fin * k], 24, fmt(w.fin, 2))
  letter(s, side ? cx : 0, H - 6, 'From above', { c: 's', at: side ? 'middle' : 'start' })
  // what a hand can move: arrows along the way they go
  const grip = (x, y, turn) => { const g = svg('g', { transform: `translate(${F1(x)} ${F1(y)}) rotate(${turn})`, class: 'grip grab' }, s); svg('circle', { r: 20, class: 'hit' }, g); svg('path', { d: 'M-5,-5H5V5H-5ZM-15,0L-8,-5V5ZM15,0L8,-5V5Z' }, g) }
  const o = [tip - (w.out < 0.1 ? 16 : 0), top - t / 2], f = [b0 + fin / 2, P + w.fin * k + (w.fin < 0.1 ? 18 : 0)]; grip(...o, 0); grip(...f, 90)
  return { o, f, X, P, k, split: side ? null : base + 20, sx: side ? X + wall + 50 : null }
}

/** Hours across, months down. Every cell is the window at that hour: solid from the top as far as the shade comes down,
 *  red strokes where hot sun gets in, yellow where the day is not hot. */
export function hours(host, W, grid, HOURS) {
  const L = W < 520 ? 40 : 60, cw = (W - L) / HOURS.length, R = W < 520 ? 30 : 34, h = R - 9, H = R * 12 + 26, s = start(host, W, H, 'Sun on the window, months down and hours across. Arrow keys move the chosen hour.', 'tr-m12'); let shut = '', warm = '', hot = '', dots = '', edge = ''
  grid.forEach((row, m) => {
    const y = m * R + 4; letter(s, 0, y + h / 2 + 6, MON[m]); let from = null
    row.forEach((c, i) => { const x = L + i * cw, e = c.share * h, r = (yy, hh) => `M${F1(x)},${F1(yy)}h${F1(cw + 0.3)}v${F1(hh)}h${F1(-cw - 0.3)}Z`; if (c.lit) { if (from == null) from = x; if (h - e > 0.5) shut += r(y, h - e); if (e > 0.5) { if (c.hot) hot += r(y + h - e, e); else warm += r(y + h - e, e) } } else if (c.el > 0) dots += `M${F1(x + cw / 2 - 1.6)},${F1(y + h / 2)}a1.6,1.6 0 1 0 3.2,0a1.6,1.6 0 1 0 -3.2,0`; if (from != null && (!c.lit || i === row.length - 1)) { const to = c.lit ? x + cw : x; edge += `M${F1(from)},${y}H${F1(to)}V${y + h}H${F1(from)}Z`; from = null } })
  })
  svg('path', { d: shut, class: 'ground' }, s); svg('path', { d: warm, class: 'k-sun' }, s); svg('path', { d: hot, fill: 'url(#h-glass)' }, s); svg('path', { d: dots, class: 'ink' }, s); svg('path', { d: edge, class: 'edge' }, s)
  HOURS.forEach((q, i) => { if (q % 3 === 0) { const x = L + i * cw; svg('path', { d: `M${F1(x)},${H - 24}v6`, class: 'dm' }, s); letter(s, x, H - 1, `${String(q).padStart(2, '0')}:00`, { at: 'middle', c: 's' }) } })
  const pick = svg('rect', { width: F1(cw + 4), height: h + 6, class: 'pane2' }, s)
  return { s, L, cw, R, move: (n) => { pick.setAttribute('x', F1(L + (n.h - HOURS[0]) * cw - 2)); pick.setAttribute('y', n.m * R + 1) } }
}
export const KEY = [['h-glass', 'hot sun comes in'], ['sun', 'sun comes in, not hot'], ['k-solid', 'shaded'], ['dot', 'sun behind the wall']]
