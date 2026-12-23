// tropical-ui.js: one year in twelve columns that line up all the way down: the climate, its figures, what it asks for.
import { zonedInstant } from './data.js'
import { $, el, svg, place, put, clock, fmt, save, saveSvg, drag, cell, textures, MON, MONTHS } from './kit.js'
import { mahoney } from '../../../../asoc-com/src/scripts/arch/tropical.js'
import * as Q from './shade.js'

textures()
const ROWS = [['tMax', 'Highest, °C', 0.1, -20, 55], ['tMin', 'Lowest, °C', 0.1, -30, 45], ['rhMean', 'Humidity, %', 1, 0, 100], ['rain', 'Rain, mm', 1, 0, 3000]]
const INDS = [['H1', 'Air movement essential', 'Rooms one deep, with wide openings to the breeze.'], ['H2', 'Air movement desirable', 'Openings that can catch a breeze when it comes.'], ['H3', 'Rain protection', 'Deep eaves, and openings that can stay open in the rain.'], ['A1', 'Thermal capacity', 'Heavy walls and roof, to hold the heat of the day until night.'], ['A2', 'Sleeping outdoors', 'A terrace or court to sleep in.'], ['A3', 'Protection from cold', 'Sun let in, and draughts kept out.']]
const blank = () => Array.from({ length: 12 }, () => ({ tMax: 32, tMin: 22, rhMean: 60, rain: 60 })), year0 = new Date().getFullYear(), F = () => window.CellsField
let aim = true, site = null, own = blank(), M = blank(), r = null, now = { m: 3, h: 15 }, grid = null, at = null, months = []

// ---- the climate: a day's range for each month, that can be pulled ---------------------------------------------------------------
const head = (W) => (W > 760 ? 176 : 0)
function chart() {
  const host = $('chart'), W = Math.max(300, host.clientWidth || 1000), L = head(W), H = 330, T0 = 14, T1 = 238, R0 = H - 14, cw = (W - L) / 12; host.replaceChildren()
  const lo = Math.min(10, ...M.map((m) => m.tMin)) - 2, hi = Math.max(42, ...M.map((m) => m.tMax)) + 2, y = (t) => T1 - (t - lo) / (hi - lo) * (T1 - T0), wet = Math.max(200, ...M.map((m) => m.rain)), rainH = 62
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'tr-chart', role: 'img', 'aria-label': 'Highs, lows, comfort limits and rain through the year. The figures below can be typed.' }, host)
  if (L) { svg('text', { x: 0, y: y(hi - 4), class: 'pk' }, s, 'Day and night, °C'); svg('text', { x: 0, y: y(hi - 4) + 18, class: 'ax' }, s, 'pull the tops and feet'); svg('text', { x: 0, y: R0 - 20, class: 'pk' }, s, 'Rain') }
  M.forEach((m, i) => {
    const x = L + i * cw, k = r.rows[i], w = Math.min(cw * 0.5, 46), cx = x + cw / 2, day = k.limits.day, night = k.limits.night
    svg('path', { d: cell(cx, (y(day[0]) + y(day[1])) / 2, cw - 4, y(day[0]) - y(day[1]), 1, i + 1), class: 'tr-day' }, s); svg('path', { d: cell(cx, (y(night[0]) + y(night[1])) / 2, cw - 4, y(night[0]) - y(night[1]), 1, i + 31), class: 'tr-night' }, s)
    const id = `tc${i}`, clip = svg('clipPath', { id }, s), body = cell(cx, (y(m.tMax) + y(m.tMin)) / 2, w, Math.max(6, y(m.tMin) - y(m.tMax)), 1, i + 61); svg('path', { d: body }, clip)
    svg('path', { d: body, class: 'tr-bar' }, s); const g = svg('g', { 'clip-path': `url(#${id})` }, s)
    if (m.tMax > day[1]) svg('rect', { x: cx - w, width: w * 2, y: y(m.tMax) - 3, height: y(Math.max(day[1], m.tMin)) - y(m.tMax) + 3, fill: 'url(#p-glass)' }, g)
    if (m.tMin < night[0]) svg('rect', { x: cx - w, width: w * 2, y: y(Math.min(night[0], m.tMax)), height: y(m.tMin) - y(Math.min(night[0], m.tMax)) + 3, fill: 'url(#p-w3)' }, g)
    svg('path', { d: body, class: 'tr-edge' }, s); if (cw > 44) { svg('text', { x: cx, y: y(m.tMax) - 6, class: 'pk', 'text-anchor': 'middle' }, s, fmt(m.tMax)); svg('text', { x: cx, y: y(m.tMin) + 15, class: 'pk', 'text-anchor': 'middle' }, s, fmt(m.tMin)) }
    const h = Math.max(m.rain > 0 ? 3 : 0, m.rain / wet * rainH); if (h) svg('path', { d: cell(cx, R0 - h / 2, w, h, 1, i + 91), fill: 'url(#p-w2)', class: 'wd-cell' }, s)
    if (!L) svg('text', { x: cx, y: H - 1, class: 'ax', 'text-anchor': 'middle' }, s, MON[i][0])
  })
  // pull a top or a foot, or the rain
  let hold = null; const find = (px, py) => { const i = Math.floor((px - L) / cw); if (i < 0 || i > 11) return null; const m = M[i]; if (py > T1 + 14) return { i, k: 'rain' }; return { i, k: Math.abs(py - y(m.tMax)) <= Math.abs(py - y(m.tMin)) ? 'tMax' : 'tMin' } }
  drag(s, (px, py, e, first) => { if (first) hold = find(px, py); if (!hold) return; const m = M[hold.i]; if (hold.k === 'rain') m.rain = Math.round(Math.max(0, (R0 - py) / rainH * wet) / 5) * 5; else { const t = Math.round((lo + (T1 - py) / (T1 - T0) * (hi - lo)) * 2) / 2; m[hold.k] = hold.k === 'tMax' ? Math.min(55, Math.max(m.tMin, t)) : Math.max(-30, Math.min(m.tMax, t)) } edited(hold) }, { grip: (px, py) => { const f = find(px, py); return f && f.k !== 'rain' && Math.abs(py - y(M[f.i][f.k])) < 20 }, done: () => { hold = null; compute() } })
}
// while a column is being pulled the drawing must keep its listeners, so only the figures and the rest follow
let soft = 0
function edited(h) { const i = document.querySelector(`#nums [data-k="${h.k}"][data-i="${h.i}"]`); if (i) i.value = M[h.i][h.k]; cancelAnimationFrame(soft); soft = requestAnimationFrame(() => { r = mahoney(M); ghost(h); inds(); shading() }); $('reset').hidden = false }
function ghost(h) { const s = $('chart').firstElementChild, W = Number(s.getAttribute('width')), L = head(W), cw = (W - L) / 12; let t = s.querySelector('.tr-live'); if (!t) t = svg('text', { class: 'tr-live', 'text-anchor': 'middle' }, s); t.setAttribute('x', L + (h.i + 0.5) * cw); t.setAttribute('y', h.k === 'rain' ? 262 : 12); t.textContent = h.k === 'rain' ? `${M[h.i].rain} mm` : `${M[h.i][h.k]}°` }

function nums() {
  const box = $('nums'); box.replaceChildren(); el('span', 'tr-h', box, ''); for (const [, t] of ROWS) el('span', 'tr-h', box, t)
  M.forEach((m, i) => { el('span', 'tr-m', box, MON[i]); for (const [k, t, step, min, max] of ROWS) { const n = el('input', '', box); Object.assign(n, { type: 'number', min, max, step, value: k === 'rain' || k === 'rhMean' ? Math.round(m[k]) : m[k] }); n.dataset.k = k; n.dataset.i = i; n.dataset.scrub = k === 'rain' ? 5 : k === 'rhMean' ? 1 : 0.5; n.setAttribute('aria-label', `${MONTHS[i]}, ${t}`); n.addEventListener('input', () => { if (n.value === '' || !Number.isFinite(+n.value)) return; m[k] = +n.value; if (k === 'tMax' && m.tMin > m.tMax) m.tMin = m.tMax; if (k === 'tMin' && m.tMax < m.tMin) m.tMax = m.tMin; $('reset').hidden = false; compute(n) }); F()?.box(n) } })
}
const sync = (skip) => document.querySelectorAll('#nums input').forEach((n) => { if (n !== skip && document.activeElement !== n) { const v = M[n.dataset.i][n.dataset.k]; n.value = n.dataset.k === 'rain' || n.dataset.k === 'rhMean' ? Math.round(v) : v } })

// ---- what it asks for --------------------------------------------------------------------------------------------------------------
function inds() {
  const box = $('inds'); box.replaceChildren(); $('amt').textContent = `The year averages ${fmt(r.amt, 1)} °C`
  INDS.forEach(([id, name, note], j) => {
    const n = r.totals[id], row = el('div', `tr-row${n ? '' : ' none'}`, box), l = el('p', 'tr-name', row); el('b', '', l, name); if (n) el('span', '', l, note)
    const c = el('div', 'tr-cells', row); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${name}: ${n ? r.rows.map((q, i) => (q.indicators[id] ? MONTHS[i] : '')).filter(Boolean).join(', ') : 'no month'}`)
    const s = svg('svg', { viewBox: '0 0 720 44', preserveAspectRatio: 'none' }, c); let on = '', off = ''; r.rows.forEach((q, i) => { if (q.indicators[id]) on += cell(i * 60 + 30, 22, 54, 38, 1, j * 13 + i + 1); else off += cell(i * 60 + 30, 22, 54, 38, 0.2, j * 13 + i + 1) }); svg('path', { d: off, class: 'hr-0' }, s); svg('path', { d: on, class: `tr-on ${id[0]}` }, s)
    el('p', 'tr-n', row, n ? `${n} ${n === 1 ? 'month' : 'months'}` : 'none')
  })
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
  $('kept').textContent = fmt(kept); const b = $('use'); b.hidden = true
  if (!t.hot) $('winSay').textContent = `The sun is never on a wall facing ${look(wall)} while it is hot, so this window needs no shade.`
  else { const d = n ? Math.ceil(n.depth * 20) / 20 : 0; $('winSay').textContent = `The sun is on this wall for ${t.hot} of the hot hours below, and reaches the glass for ${fmt(t.let)}.${n ? d <= 3 ? ` An overhang of ${fmt(d, 2)} m shades it from 9 to 15 in every hot month.` : ` The sun comes in too low here for an overhang alone: it would take ${fmt(d, 1)} m. Fins or a screen do more.` : ''}`; if (n && d <= 3 && Math.abs(d - w.out) > 0.03) { b.hidden = false; b.textContent = `Use ${fmt(d, 2)} m`; b.onclick = () => { put('out', d); shading() } } }
  matrix(); section()
}
function matrix() {
  const host = $('matrix'), W = Math.max(300, host.clientWidth || 900), L = 40, cw = (W - L) / Q.HOURS.length, rh = Math.min(30, Math.max(24, cw * 0.62)), H = rh * 12 + 22; host.replaceChildren()
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'tr-m12', tabindex: 0, role: 'application', 'aria-label': 'Sun on the window, months down and hours across. Arrow keys move the chosen hour.' }, host); let none = '', shut = '', warm = '', hot = ''
  grid.forEach((row, m) => { svg('text', { x: 0, y: (m + 0.5) * rh + 4, class: 'ax' }, s, MON[m]); row.forEach((c, i) => { const x = L + (i + 0.5) * cw, y = (m + 0.5) * rh, k = m * 17 + i + 1; if (!c.lit) { if (c.el > 0) none += cell(x, y, 10, 10, 0.42, k); return } shut += cell(x, y, cw - 3, rh - 3, 1, k); if (c.share > 0.02) { const d = cell(x, y, cw - 3, rh - 3, 0.25 + 0.7 * Math.sqrt(c.share), k); if (c.hot) hot += d; else warm += d } }) })
  svg('path', { d: none, class: 'hr-0' }, s); svg('path', { d: shut, class: 'mo-wall' }, s); svg('path', { d: warm, class: 'tr-warm' }, s); svg('path', { d: hot, class: 'tr-hot' }, s)
  Q.HOURS.forEach((h, i) => { if (i % (cw < 30 ? 3 : 2) === 1 || cw >= 60) svg('text', { x: L + (i + 0.5) * cw, y: H - 4, class: 'ax', 'text-anchor': 'middle' }, s, `${String(h).padStart(2, '0')}:30`) })
  const pick = svg('rect', { width: cw, height: rh, rx: 8, class: 'tr-pick' }, s); host.pick = () => { pick.setAttribute('x', L + (now.h - Q.HOURS[0]) * cw); pick.setAttribute('y', now.m * rh) }; host.pick()
  drag(s, (x, y) => { now = { m: Math.min(11, Math.max(0, Math.floor(y / rh))), h: Q.HOURS[Math.min(Q.HOURS.length - 1, Math.max(0, Math.floor((x - L) / cw)))] }; host.pick(); section() })
  s.addEventListener('keydown', (e) => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return; e.preventDefault(); now = { m: (now.m + d[0] + 12) % 12, h: Math.min(Q.HOURS.at(-1), Math.max(Q.HOURS[0], now.h + d[1])) }; host.pick(); section() })
  const k = $('mkey'); if (!k.childElementCount) for (const [c, t] of [['tr-hot', 'sun in while it is hot'], ['tr-warm', 'sun in while it is not'], ['mo-wall', 'shaded'], ['hr-0', 'sun behind the wall']]) { const p = el('span', '', k), q = svg('svg', { viewBox: '0 0 24 18', width: 24, height: 18, 'aria-hidden': 'true' }, p); svg('path', { d: cell(12, 9, 22, 16, c === 'hr-0' ? 0.25 : 0.95, 5), class: c }, q); el('span', '', p, t) }
}
/** The window cut through, and seen from above, with the chosen hour's sun. The overhang and the fins can be pulled. */
let pull = null
function section() {
  const s = $('sect'), w = win(), c = grid[now.m][now.h - Q.HOURS[0]], k = Math.min(210 / Math.max(2.2, w.out + 0.4, 1.2), 190 / Math.max(w.h + 0.5, 1.6)), X = 300, Y = 44, D = Math.PI / 180, lit = c.lit, top = Y + 16, foot = top + w.h * k; s.replaceChildren()
  const drop = lit ? Math.min(w.h, w.out * Math.tan(c.vsa * D)) * k : 0
  svg('path', { d: `M${X},8H${X + 26}V${top}H${X}ZM${X},${foot}H${X + 26}V${foot + 34}H438V${foot + 42}H${X}Z`, class: 'sc-wall' }, s)
  svg('path', { d: `M${X + 13},${top}V${foot}`, class: 'sc-glass' }, s)
  if (lit) { const ang = c.vsa * D, dx = Math.cos(ang), dy = Math.sin(ang), tip = [X - w.out * k, top], ray = (px, py) => { const t = Math.min(150, (px - 8) / Math.max(0.05, dx), (py - 6) / Math.max(0.05, dy) > 0 ? (py - 6) / Math.max(0.05, dy) : 0); return `M${(px - dx * t).toFixed(1)},${(py - dy * t).toFixed(1)}L${px},${py}` }
    if (drop < w.h * k - 1) { const y1 = top + drop, up = (py) => [X - 1, py]; svg('path', { d: `M${up(y1).join()}L${(X - dx * 130).toFixed(1)},${(y1 - dy * 130).toFixed(1)}L${(X - dx * 130).toFixed(1)},${(foot - dy * 130).toFixed(1)}L${up(foot).join()}Z`, class: 'sc-beam' }, s); svg('path', { d: `M${X + 13},${y1}V${foot}`, class: 'sc-sun' }, s) }
    svg('path', { d: ray(w.out ? tip[0] : X, w.out ? tip[1] : top), class: 'sc-ray' }, s) }
  svg('path', { d: F().roundPoly([[X - Math.max(0, w.out * k), top - 11], [X + 2, top - 11], [X + 2, top], [X - Math.max(0, w.out * k), top]], 3), class: 'sc-over' }, s)
  // plan, below
  const P = 330, kw = Math.min(k, 230 / (w.w + 0.6)), x0 = X - 40 - w.w * kw / 2, a = x0 - w.w * kw / 2, b = x0 + w.w * kw / 2, h2 = c.hsa * D
  svg('path', { d: `M${a - 44},${P}H${a}V${P - 16}H${a - 44}ZM${b},${P}H${b + 44}V${P - 16}H${b}Z`, class: 'sc-wall' }, s); svg('path', { d: `M${a},${P - 8}H${b}`, class: 'sc-glass' }, s)
  if (lit) { const cut = Math.min(w.w, w.fin * Math.abs(Math.tan(h2))) * kw, from = c.hsa > 0 ? [a, b - cut] : [a + cut, b], e = [Math.sin(h2) * 60, Math.cos(h2) * 60]; if (from[1] - from[0] > 1 && c.share > 0.02) { svg('path', { d: `M${from[0]},${P + 1}L${from[0] + e[0]},${P + e[1]}L${from[1] + e[0]},${P + e[1]}L${from[1]},${P + 1}Z`, class: 'sc-beam' }, s); svg('path', { d: `M${from[0]},${P - 8}H${from[1]}`, class: 'sc-sun' }, s) } }
  for (const [x, n] of [[a, -1], [b, 1]]) svg('path', { d: F().roundPoly([[x, P - 2], [x + n * 9, P - 2], [x + n * 9, P + Math.max(1, w.fin * kw)], [x, P + Math.max(1, w.fin * kw)]], 3), class: 'sc-over' }, s)
  // grips
  const grip = (x, y, turn) => { const g = svg('g', { transform: `translate(${x} ${y}) rotate(${turn})`, class: 'sc-grip' }, s); svg('path', { d: F().roundPoly([[-13, -8], [12, -9], [13, 8], [-12, 9]], 5.5) }, g); svg('path', { d: 'M-3,-3.4L-6.4,0L-3,3.4M3,-3.4L6.4,0L3,3.4', class: 'l' }, g) }
  const o = [X - w.out * k - (w.out < 0.1 ? 14 : 0), top - 5.5], f = [b + 4.5, P + w.fin * kw + (w.fin < 0.1 ? 14 : 0)]; grip(...o, 0); grip(...f, 90); pull = { o, f, X, P, k, kw }
  svg('text', { x: o[0], y: o[1] - 16, class: 'pk', 'text-anchor': 'middle' }, s, `${fmt(w.out, 2)} m`); svg('text', { x: f[0] + 18, y: f[1] + 4, class: 'pk' }, s, `${fmt(w.fin, 2)} m`); svg('text', { x: X + 38, y: top + w.h * k / 2 + 4, class: 'ax' }, s, `${fmt(w.h, 2)} m`); svg('text', { x: x0, y: P - 24, class: 'ax', 'text-anchor': 'middle' }, s, `${fmt(w.w, 2)} m, from above`)
  svg('text', { x: 6, y: 20, class: 'pk' }, s, `${MON[now.m]}, ${clock(now.h * 60 + 30)}`); svg('text', { x: 6, y: 37, class: 'ax' }, s, c.el <= 0 ? 'sun down' : !lit ? 'sun behind the wall' : c.share <= 0.02 ? 'glass in shade' : `${fmt(c.share * 100)}% of the glass in sun`)
}
{ let k = null; drag($('sect'), (x, y, e, first) => { if (first) k = Math.hypot(x - pull.f[0], y - pull.f[1]) < 34 ? { id: 'fin' } : y < 250 ? { id: 'out', X: pull.X, k: pull.k } : null; if (!k) return; if (k.id === 'out') put('out', Math.min(3, Math.max(0, Math.round((k.X - x) / k.k * 20) / 20))); else put('fin', Math.min(2, Math.max(0, Math.round((y - pull.P) / pull.kw * 20) / 20))); shading() }, { grip: (x, y) => pull && (Math.hypot(x - pull.o[0], y - pull.o[1]) < 28 || Math.hypot(x - pull.f[0], y - pull.f[1]) < 28) }) }

// ---- the page ------------------------------------------------------------------------------------------------------------------------------
function compute(skip) { r = mahoney(M); chart(); sync(skip); inds(); shading() }
for (const id of ['wall', 'out', 'fin', 'winh', 'winw']) $(id).addEventListener('input', () => shading())
$('reset').addEventListener('click', () => { M = own.map((m) => ({ ...m })); $('reset').hidden = true; compute() })
$('print').addEventListener('click', () => print()); $('svgOut').addEventListener('click', () => saveSvg($('sect'), 'window.svg'))
$('csv').addEventListener('click', () => save('climate.csv', `month,high_C,low_C,humidity_pct,rain_mm,${INDS.map((i) => i[0]).join()}\n${M.map((m, i) => [MONTHS[i], m.tMax, m.tMin, m.rhMean, m.rain, ...INDS.map(([id]) => (r.rows[i].indicators[id] ? 1 : 0))].join()).join('\n')}\n`, 'text/csv'))
let ro = 0, seen = 0; new ResizeObserver(() => { const w = $('chart').clientWidth; if (w === seen) return; seen = w; clearTimeout(ro); ro = setTimeout(() => { if (r) { chart(); if (grid) matrix() } }, 120) }).observe($('tr'))
place((s, c) => { site = s; aim = true; const base = Array.from({ length: 12 }, (_, m) => zonedInstant(`${year0}-${String(m + 1).padStart(2, '0')}-21`, 720, s.tz).getTime()); at = (m, min) => new Date(base[m] + (min - 720) * 6e4); if (c) { own = c.months.map((m) => ({ ...m })) } M = own.map((m) => ({ ...m })); $('reset').hidden = true; nums(); compute() }, 'No climate on file near here. Pull the year into shape, or type the figures.')
