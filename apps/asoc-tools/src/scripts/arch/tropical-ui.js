// tropical-ui.js: one year in twelve columns that line up all the way down: the climate, its figures, what it asks for;
// then a window, and the hours the sun is on it.
import { zonedInstant } from './data.js'
import { $, el, svg, place, put, fmt, save, saveSvg, drag, MON, MONTHS } from './kit.js'
import { patterns, write } from './pen.js'
import * as Draw from './tropical-draw.js'
import { mahoney } from '../../../../asoc-com/src/scripts/arch/tropical.js'
import * as Q from './shade.js'

patterns()
const ROWS = [['tMax', 'Highest, °C', 0.1, -20, 55], ['tMin', 'Lowest, °C', 0.1, -30, 45], ['rhMean', 'Humidity, %', 1, 0, 100], ['rain', 'Rain, mm', 1, 0, 3000]]
const INDS = [['H1', 'Air movement essential', 'Rooms one deep, with wide openings to the breeze.'], ['H2', 'Air movement desirable', 'Openings that can catch a breeze when it comes.'], ['H3', 'Rain protection', 'Deep eaves, and openings that can stay open in the rain.'], ['A1', 'Thermal capacity', 'Heavy walls and roof, to hold the heat of the day until night.'], ['A2', 'Sleeping outdoors', 'A terrace or court to sleep in.'], ['A3', 'Protection from cold', 'Sun let in, and draughts kept out.']]
const blank = () => Array.from({ length: 12 }, () => ({ tMax: 32, tMin: 22, rhMean: 60, rain: 60 })), year0 = new Date().getFullYear(), F = () => window.CellsField
let aim = true, site = null, own = blank(), M = blank(), r = null, now = { m: 3, h: 15 }, grid = null, at = null, months = []

// ---- the climate: a day's range for each month, that can be pulled ---------------------------------------------------------------
const left = (W) => (W > 760 ? 150 : 0)
function chart() {
  const host = $('chart'), W = Math.max(300, host.clientWidth || 1000), L = left(W), c = Draw.year(host, W, L, M, r.rows)
  // pull a top or a foot, or the rain
  let hold = null; const find = (px, py) => { const i = Math.floor((px - L) / c.cw); if (i < 0 || i > 11) return null; const m = M[i]; if (py > c.base - Draw.RAIN - 14 && py > c.y(m.tMin) + 26) return { i, k: 'rain' }; return { i, k: Math.abs(py - c.y(m.tMax)) <= Math.abs(py - c.y(m.tMin)) ? 'tMax' : 'tMin' } }
  drag(c.s, (px, py, e, first) => { if (first) hold = find(px, py); if (!hold) return; const m = M[hold.i]; if (hold.k === 'rain') m.rain = Math.round(Math.max(0, c.mm(py)) / 5) * 5; else { const t = Math.round(c.t(py) * 2) / 2; m[hold.k] = hold.k === 'tMax' ? Math.min(55, Math.max(m.tMin, t)) : Math.max(-30, Math.min(m.tMax, t)) } edited(hold, c, L) }, { grip: (px, py) => { const f = find(px, py); return f && f.k !== 'rain' && Math.abs(py - c.y(M[f.i][f.k])) < 20 }, done: () => { hold = null; compute() } })
}
// while a column is being pulled the drawing must keep its listeners, so a violet line follows the hand instead
let soft = 0
function edited(h, c, L) { const i = document.querySelector(`#nums [data-k="${h.k}"][data-i="${h.i}"]`); if (i) i.value = M[h.i][h.k]; cancelAnimationFrame(soft); soft = requestAnimationFrame(() => { r = mahoney(M); ghost(h, c, L); inds(); shading() }); $('reset').hidden = false }
function ghost(h, c, L) { const s = c.s, x = L + h.i * c.cw, v = M[h.i][h.k], y = h.k === 'rain' ? c.base - v / c.wet * Draw.RAIN : c.y(v); let g = s.querySelector('.tr-live'); if (!g) { g = svg('g', { class: 'tr-live' }, s); svg('path', { class: 'violet2' }, g); svg('text', { class: 'lt m vt halo', 'text-anchor': 'middle' }, g); svg('text', { class: 'lt m vt', 'text-anchor': 'middle' }, g) } g.children[0].setAttribute('d', `M${x + c.cw * 0.12},${y}h${c.cw * 0.76}`); for (const t of [g.children[1], g.children[2]]) { t.setAttribute('x', Math.max(24, x + c.cw / 2)); t.setAttribute('y', y - 12); t.textContent = h.k === 'rain' ? `${v} mm` : `${v}°` } }

function nums() {
  const box = $('nums'); box.replaceChildren(); el('span', 'tr-h', box, ''); for (const [, t] of ROWS) write(el('span', 'tr-h', box), t)
  M.forEach((m, i) => { el('span', 'tr-m', box, MON[i].toUpperCase()); for (const [k, t, step, min, max] of ROWS) { const n = el('input', '', box); Object.assign(n, { type: 'number', min, max, step, value: k === 'rain' || k === 'rhMean' ? Math.round(m[k]) : m[k] }); n.dataset.k = k; n.dataset.i = i; n.dataset.scrub = k === 'rain' ? 5 : k === 'rhMean' ? 1 : 0.5; n.setAttribute('aria-label', `${MONTHS[i]}, ${t}`); n.addEventListener('input', () => { if (n.value === '' || !Number.isFinite(+n.value)) return; m[k] = +n.value; if (k === 'tMax' && m.tMin > m.tMax) m.tMin = m.tMax; if (k === 'tMin' && m.tMax < m.tMin) m.tMax = m.tMin; $('reset').hidden = false; compute(n) }); F()?.box(n) } })
}
const sync = (skip) => document.querySelectorAll('#nums input').forEach((n) => { if (n !== skip && document.activeElement !== n) { const v = M[n.dataset.i][n.dataset.k]; n.value = n.dataset.k === 'rain' || n.dataset.k === 'rhMean' ? Math.round(v) : v } })

// ---- what it asks for --------------------------------------------------------------------------------------------------------------
let made = null
function inds() {
  const ul = $('inds'); write($('amt'), fmt(r.amt, 1))
  if (!made) made = INDS.map(([id, name, note]) => { const li = el('li', '', ul); Draw.sketch(el('span', 'pic', li), id, name); const b = el('b', 'sh-tag', li), l = el('p', 'tr-name', li); write(el('span', 'sh-tag', l), name); el('span', '', l, note); return { li, b, bar: el('span', 'pic', li) } })
  INDS.forEach(([id, name], j) => { const n = r.totals[id], q = made[j]; q.li.classList.toggle('none', !n); q.b.textContent = (n ? `${n} ${n === 1 ? 'month' : 'months'}` : 'No month').toUpperCase(); Draw.strip(q.bar, r.rows.map((x) => !!x.indicators[id]), `${name}: ${r.rows.map((x, i) => (x.indicators[id] ? MONTHS[i] : '')).filter(Boolean).join(', ') || 'no month'}`) })
}

// ---- a window --------------------------------------------------------------------------------------------------------------------------
const win = () => ({ w: Number($('winw').value) || 1.5, h: Number($('winh').value) || 1.2, out: Number($('out').value), fin: Number($('fin').value) }), POINT = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], look = (a) => POINT[Math.round((((a % 360) + 360) % 360) / 45) % 8]
const force = (c) => (c.share + 0.01) * Math.cos(c.el * Math.PI / 180) * Math.cos(c.hsa * Math.PI / 180) * Math.min(1, c.el / 25) // how hard the sun presses on the glass
function shading() {
  if (!site) return
  const w = win(), wall = Number($('wall').value); months = r.rows.map((x, i) => (x.day === 'H' ? i : -1)).filter((i) => i >= 0)
  grid = Q.yearOf({ lat: site.lat, lon: site.lon, at, wall, win: w, climate: M, limit: r.rows.map((x) => x.limits.day[1]) })
  if (aim || !grid[now.m][now.h - Q.HOURS[0]].lit) { aim = false; const b = grid.flat().filter((c) => c.lit).sort((p, q) => (q.hot - p.hot) || force(q) - force(p))[0]; if (b) now = { m: b.month, h: b.hour } } // look at the worst hour, not an empty one
  const t = Q.tally(grid), kept = t.hot ? 100 * (1 - t.let / t.hot) : 100, n = months.length ? Q.neededDepth({ lat: site.lat, lon: site.lon, at, wall, h: w.h, months }) : null
  $('kept').textContent = `${fmt(kept)}%`; const b = $('use'); b.hidden = true
  if (!t.hot) $('winSay').textContent = `The sun is never on a wall facing ${look(wall)} while it is hot, so this window needs no shade.`
  else { const d = n ? Math.ceil(n.depth * 20) / 20 : 0; $('winSay').textContent = `The sun is on this wall for ${t.hot} of the hot hours below, and reaches the glass for ${fmt(t.let)}.${n ? d <= 3 ? (w.out > d - 0.03 ? ' This overhang shades it from 9 to 15 in every hot month.' : ` An overhang of ${fmt(d, 2)} m shades it from 9 to 15 in every hot month.`) : ` The sun comes in too low here for an overhang alone: it would take ${fmt(d, 1)} m. Fins or a screen do more.` : ''}`; if (n && d <= 3 && d - w.out > 0.03) { b.hidden = false; write(b, `Use ${fmt(d, 2)} m`); b.onclick = () => { put('out', d); shading() } } }
  matrix(); section()
}
function matrix() {
  const host = $('matrix'), g = Draw.hours(host, Math.max(300, host.clientWidth || 900), grid, Q.HOURS), clampH = (h) => Math.min(Q.HOURS.at(-1), Math.max(Q.HOURS[0], h)); g.s.setAttribute('tabindex', 0); g.s.setAttribute('role', 'application'); g.move(now)
  drag(g.s, (x, y) => { now = { m: Math.min(11, Math.max(0, Math.floor(y / g.R))), h: clampH(Q.HOURS[0] + Math.floor((x - g.L) / g.cw)) }; g.move(now); section() })
  g.s.addEventListener('keydown', (e) => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); now = { m: (now.m + d[0] + 12) % 12, h: clampH(now.h + d[1]) }; g.move(now); section() })
  const k = $('mkey'); if (!k.childElementCount) for (const [c, t] of Draw.KEY) { const p = el('span', 'sh-tag', k), q = svg('svg', { viewBox: '0 0 44 22', width: 44, height: 22, 'aria-hidden': 'true' }, p); if (c === 'dot') svg('circle', { cx: 22, cy: 11, r: 2, class: 'ink' }, q); else svg('rect', { x: 0.8, y: 0.8, width: 42.4, height: 20.4, fill: c === 'sun' ? 'var(--sun)' : `url(#${c})`, class: 'bit' }, q); write(el('span', '', p), t) }
}
/** The window cut through, and seen from above, with the chosen hour's sun. The overhang and the fins can be pulled. */
let pull = null, scale = 0, held = null
function section() { const s = $('sect'), W = Math.max(280, Math.floor(s.parentNode.clientWidth) || 800), w = win(); if (!held) scale = Draw.windowScale(W, w); pull = Draw.windowCut(s, W, w, grid[now.m][now.h - Q.HOURS[0]], now, scale) }
drag($('sect'), (x, y, e, first) => { if (first) held = Math.hypot(x - pull.f[0], y - pull.f[1]) < 40 ? 'fin' : (pull.split ? y < pull.split : x < pull.sx) ? 'out' : null; if (!held) return; if (held === 'out') put('out', Math.min(3, Math.max(0, Math.round((pull.X - x) / pull.k * 20) / 20))); else put('fin', Math.min(2, Math.max(0, Math.round((y - pull.P) / pull.k * 20) / 20))); shading() }, { grip: (x, y) => pull && (Math.hypot(x - pull.o[0], y - pull.o[1]) < 30 || Math.hypot(x - pull.f[0], y - pull.f[1]) < 30), done: () => { held = null; section() } })

// ---- the page ------------------------------------------------------------------------------------------------------------------------------
function compute(skip) { r = mahoney(M); chart(); sync(skip); inds(); shading() }
for (const id of ['wall', 'out', 'fin', 'winh', 'winw']) $(id).addEventListener('input', () => shading())
$('reset').addEventListener('click', () => { M = own.map((m) => ({ ...m })); $('reset').hidden = true; compute() })
$('print').addEventListener('click', () => print()); $('svgOut').addEventListener('click', () => saveSvg($('sect'), 'window.svg'))
$('csv').addEventListener('click', () => save('climate.csv', `month,high_C,low_C,humidity_pct,rain_mm,${INDS.map((i) => i[0]).join()}\n${M.map((m, i) => [MONTHS[i], m.tMax, m.tMin, m.rhMean, m.rain, ...INDS.map(([id]) => (r.rows[i].indicators[id] ? 1 : 0))].join()).join('\n')}\n`, 'text/csv'))
let ro = 0, seen = 0; new ResizeObserver(() => { const w = $('chart').clientWidth; if (w === seen) return; seen = w; clearTimeout(ro); ro = setTimeout(() => { if (r) { chart(); if (grid) { matrix(); section() } } }, 120) }).observe($('tr'))
place((s, c) => { site = s; aim = true; const base = Array.from({ length: 12 }, (_, m) => zonedInstant(`${year0}-${String(m + 1).padStart(2, '0')}-21`, 720, s.tz).getTime()); at = (m, min) => new Date(base[m] + (min - 720) * 6e4); if (c) { own = c.months.map((m) => ({ ...m })) } M = own.map((m) => ({ ...m })); $('reset').hidden = true; nums(); compute() }, 'No climate on file near here. Pull the year into shape, or type the figures.')
