// sun-ui.js: one sun, shown twice. Drag it on the diagram or over the site, and the day, the hour and the shadows follow.
import { zonedInstant } from './data.js'
import { $, el, svg, seg, place, months, put, clock, fmt, save, saveSvg, drag, cell, MON, MONTHS } from './kit.js'
import * as M from './mass.js'
import * as Q from './solar.js'
import { Stage } from './stage.js'

const KEY = 'asoc.arch.sun.v1', MASS = 'asoc.arch.massing.v1', year = new Date().getFullYear(), N = 48
const box = (o) => ({ id: M.uid(), kind: 'mass', x: 0, y: 0, w: 12, d: 10, h: 9, rot: 0, ...o })
const fresh = () => ({ doy: 355, min: 930, show: 'plain', range: false, sel: 'a', blocks: [box({ id: 'a', w: 14, d: 10, h: 12, rot: 15 }), box({ id: 'b', x: 18, y: 12, w: 10, d: 10, h: 21 })] })
const good = (s) => s && Array.isArray(s.blocks) && s.blocks.length <= 24 && s.blocks.every((b) => ['x', 'y', 'w', 'd', 'h', 'rot'].every((k) => Number.isFinite(b[k])) && b.w > 0 && b.d > 0 && b.h > 0) && s.doy >= 1 && s.doy <= 366
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return good(s) ? { ...fresh(), ...s } : null } catch { return null } }
let S = load() || fresh(), site = null, sk = null, noon = 0, off = 0, arc = [], ends = []
const chosen = () => S.blocks.find((b) => b.id === S.sel)
const words = (d) => { const t = new Date(Date.UTC(year, 0, d)); return `${t.getUTCDate()} ${MON[t.getUTCMonth()]}` }
const at = (min) => new Date(noon + (min - 720) * 6e4)
// for the curves: any day of the year at today's clock, so summer time does not kink the hour lines
const onDay = (doy) => (min) => new Date(Date.UTC(year, 0, doy, 0, min) - off)
const pos = (date) => M.sunPosition({ lat: site.lat, lon: site.lon, date, refract: false })
const unit = (s) => { const e = s.elevation * Math.PI / 180, a = s.azimuth * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)] }
const P16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'], pt = (a) => P16[Math.round((((a % 360) + 360) % 360) / 22.5) % 16]

// ---- the day --------------------------------------------------------------------------------------------------------------
function setDay() {
  noon = zonedInstant(Q.iso(year, S.doy), 720, site.tz).getTime(); const was = off; off = Date.UTC(year, 0, S.doy, 12) - noon
  arc = Array.from({ length: 144 }, (_, i) => { const s = pos(at(i * 10)); return { min: i * 10, az: s.azimuth, el: s.elevation, dir: unit(s) } })
  if (was !== off || !ends.length) sky()
}
function shine(coarse) { sk = M.skin(S.blocks, { most: coarse ? 500 : 1500 }); M.shine(sk, M.sunDay({ lat: site.lat, lon: site.lon, at, sky: () => ({ beam: 1, diffuse: 0 }) })) }
function all(coarse) { setDay(); shine(coarse); tell(); if (!coarse) keepSoon() }
const now = () => arc[Math.min(143, Math.round(S.min / 10))]

// ---- the diagram: the sky, seen from below, north up ------------------------------------------------------------------------
const C = 166, R = 138, xy = (az, e) => { const [x, y] = Q.plot(az, e); return [C + x * R, C + y * R] }, line = (p) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('')
const rim = (p, q) => { const t = p.elevation / (p.elevation - q.elevation), d = ((q.azimuth - p.azimuth + 540) % 360) - 180; return p.azimuth + d * t }
const curve = (doy) => { const f = onDay(doy), out = []; let last = null; for (let m = 0; m <= 1440; m += 6) { const s = pos(f(m)); if (last && (last.elevation < 0) !== (s.elevation < 0)) out.push(xy(rim(last, s), 0)); if (s.elevation >= 0) out.push(xy(s.azimuth, s.elevation)); last = s } return out }
let live = null
function sky() {
  const d = $('dome'); d.replaceChildren(); svg('circle', { cx: C, cy: C, r: R, class: 'dm-sky' }, d)
  const DAYS = [355, 21, 52, 80, 110, 141, 172], HALF = [355, ...Array.from({ length: 22 }, (_, i) => 5 + i * 8 - (i === 21 ? 1 : 0))], J = curve(172), D = curve(355); ends = [355, 172].map((doy) => ({ path: Array.from({ length: 73 }, (_, i) => ({ min: i * 20, dir: unit(pos(onDay(doy)(i * 20))) })) }))
  if (J.length && D.length) svg('path', { d: `${line(J)}A${R},${R} 0 0 0 ${line(D.reverse()).slice(1)}A${R},${R} 0 0 0 ${J[0].map((v) => v.toFixed(1)).join()}Z`, class: 'dm-year' }, d)
  for (const e of [30, 60]) { const r = Math.tan((90 - e) * Math.PI / 360) * R; svg('circle', { cx: C, cy: C, r, class: 'dm-ring' }, d); svg('text', { x: C + 3, y: C - r - 3, class: 'ax' }, d, `${e}°`) }
  for (const doy of DAYS) { const c = curve(doy); if (c.length) svg('path', { d: line(c), class: doy === 355 || doy === 172 || doy === 80 ? 'dm-day m' : 'dm-day' }, d) }
  // hours: the same clock time through half a year
  for (let h = 0; h < 24; h++) { const p = HALF.map((doy) => pos(onDay(doy)(h * 60))).filter((s) => s.elevation >= 0); if (!p.length) continue; const q = p.map((s) => xy(s.azimuth, s.elevation)); if (q.length > 1) svg('path', { d: line(q), class: 'dm-hour' }, d); if (h % 3 === 0) { const e = site.lat >= 0 ? q[q.length - 1] : q[0], up = site.lat >= 0 ? -6 : 13; svg('text', { x: e[0], y: e[1] + up, class: 'ax', 'text-anchor': 'middle' }, d, String(h)) } }
  for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const q = [C + Math.sin(a * Math.PI / 180) * (R + 14), C - Math.cos(a * Math.PI / 180) * (R + 14)]; svg('text', { x: q[0], y: q[1] + 4, class: 'pk', 'text-anchor': 'middle' }, d, t) }
  live = { path: svg('path', { class: 'dm-now' }, d), sun: svg('path', { class: 'dm-sun', d: window.CellsField.roundPoly(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.25, r = 12 * (0.94 + (i * 37 % 10) / 70); return [Math.cos(a) * r, Math.sin(a) * r] }), 5.5) }, d) }
}
const sunAt = () => xy(now().az, Math.max(0, now().el))
drag($('dome'), (x, y) => {
  const { az, el: e } = Q.unplot((x - C) / R, (y - C) / R), b = Q.backwards(site.lat, az, e), doy = Q.dayFor(year, b.dec, S.doy)
  if (doy !== S.doy) { S.doy = doy; all(true) } S.min = Math.min(1430, Math.round(Q.minuteFor(site.lat, site.lon, at, b.ha) / 10) * 10); tell()
}, { grip: (x, y) => { const q = sunAt(); return Math.hypot(q[0] - x, q[1] - y) < 26 }, done: () => { all(false) } })

// ---- when each side gets the sun: one cell for each half hour, as large as the part of the side that is lit ---------------------
function sides() {
  const host = $('sides'), b = chosen() || S.blocks[0]; host.replaceChildren(); $('sidesHead').textContent = b && S.blocks.length > 1 ? `When each side of ${name(b).toLowerCase()} gets the sun` : 'When each side gets the sun'
  if (!b || !sk) { $('sidesSay').textContent = 'Add a block to see its sides.'; return }
  const F = sk.faces.filter((f) => f.block.id === b.id && f.patches.length).sort((p, q) => (p.az ?? 999) - (q.az ?? 999)), up = arc.filter((s) => s.el > 0); if (!up.length) { $('sidesSay').textContent = 'The sun does not rise on this day.'; return }
  const h0 = Math.floor(up[0].min / 60), h1 = Math.ceil((up.at(-1).min + 10) / 60), n = (h1 - h0) * 2, W = Math.max(280, host.clientWidth || 560), L = W < 460 ? 78 : 104, T = 60, rowH = 30, cw = (W - L - T) / n, H = F.length * rowH + 24
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'live', role: 'img', 'aria-label': F.map((f) => `${label(f)}: ${hours(f)} hours of sun`).join('. ') }, host), x = (m) => L + (m / 60 - h0) * 2 * cw
  F.forEach((f, r) => {
    const y = r * rowH + rowH / 2; svg('text', { x: 0, y: y + 4, class: 'pk' }, s, label(f))
    let empty = '', lit = ''
    for (let i = 0; i < n; i++) { const k = h0 * 2 + i, part = f.patches.reduce((t, p) => t + p.lit[k % N], 0) / f.patches.length, cx = L + (i + 0.5) * cw; if (part > 0.01) lit += cell(cx, y, cw, rowH - 4, 0.3 + 0.62 * Math.sqrt(part), r + 1); else empty += cell(cx, y, cw, rowH - 4, 0.24, r + 1) }
    svg('path', { d: empty, class: 'hr-0' }, s); svg('path', { d: lit, class: 'hr-1' }, s); svg('text', { x: W, y: y + 4, class: 'pk', 'text-anchor': 'end' }, s, `${hours(f)} h`)
  })
  for (let h = Math.ceil(h0 / 3) * 3; h <= h1; h += 3) svg('text', { x: Math.min(W - T, Math.max(L, x(h * 60))), y: H - 4, class: 'ax', 'text-anchor': 'middle' }, s, `${String(h).padStart(2, '0')}:00`)
  const hand = svg('line', { y1: 0, y2: H - 20, class: 'hand' }, s); host.hand = () => { const v = Math.min(x(h1 * 60), Math.max(L, x(S.min))); hand.setAttribute('x1', v); hand.setAttribute('x2', v) }; host.hand()
  drag(s, (px) => { S.min = Math.min(1430, Math.max(0, Math.round(((px - L) / cw / 2 + h0) * 6) * 10)); tell() }, { done: keepSoon })
  const best = [...F].filter((f) => f.az != null).sort((p, q) => hours(q) - hours(p)), low = best.at(-1)
  $('sidesSay').textContent = best.length ? `On ${words(S.doy)} the ${label(best[0]).toLowerCase()} side has the most sun, ${hours(best[0])} hours, and the ${label(low).toLowerCase()} side ${hours(low) ? `the least, ${hours(low)}` : 'none'}.` : ''
}
const label = (f) => (f.az == null ? 'Roof' : M.point8(f.az))
const hours = (f) => Math.round(f.patches.reduce((t, p) => t + p.lit.reduce((a, b) => a + b, 0), 0) / f.patches.length) / 2
const name = (b) => (S.blocks.length > 1 ? `Block ${S.blocks.slice().sort((p, q) => (p.id < q.id ? -1 : 1)).indexOf(b) + 1}` : 'Block')

// ---- saying it -----------------------------------------------------------------------------------------------------------------
function tell() {
  const s = now(), b = chosen(), up = s.el > 0; $('alt').textContent = fmt(Math.max(0, s.el)); $('from').textContent = up ? `${pt(s.az)}, ${fmt(s.az)}°` : ''
  $('nowSay').textContent = !up ? `At ${clock(S.min)} on ${words(S.doy)} the sun is down.` : `At ${clock(S.min)} on ${words(S.doy)}, ${b ? `a wall ${fmt(b.h, b.h % 1 ? 1 : 0)} m high` : 'a 1 m pole'} throws a shadow ${s.el < 1 ? 'hundreds of metres' : `${fmt((b?.h || 1) / Math.tan(s.el * Math.PI / 180), 1)} m`} towards the ${pt(s.az + 180)}.`
  const r = Q.sunriseSunset({ lat: site.lat, lon: site.lon, date: at(720) }), L = Q.dayLength(site.lat, site.lon, at(720)), m = (d) => (d.getTime() - noon) / 6e4 + 720, top = arc.reduce((a, q) => (q.el > a.el ? q : a)), box = $('day4'); box.replaceChildren()
  const rows = r.sunrise ? [['Sunrise', clock(m(r.sunrise))], ['Sunset', clock(m(r.sunset))]] : [['The sun', r.midnightSun ? 'does not set' : 'does not rise']]; rows.push(['Day length', `${Math.floor(L / 60)} h ${Math.round(L % 60)} min`], ...(top.el > 0 ? [['Highest', `${fmt(top.el)}° at ${clock(top.min)}`]] : []))
  for (const [a, c] of rows) { el('dt', '', box, a); el('dd', '', box, c) }
  if (live) { live.path.setAttribute('d', line(arc.filter((q) => q.el >= 0).sort((a, c) => a.min - c.min).map((q) => xy(q.az, q.el)))); const q = sunAt(); live.sun.setAttribute('transform', `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`); live.sun.classList.toggle('down', !up) }
  put('time', S.min); put('day', S.doy); const d = new Date(Date.UTC(year, 0, S.doy)); setMonth(d.getUTCMonth(), climb, climbSay); setJump(S.doy); $('sides').hand?.(); if (paintedDay !== `${S.doy}${S.sel}` || !$('sides').childElementCount) { paintedDay = `${S.doy}${S.sel}`; sides() }
  colour(); stage.draw()
}
let paintedDay = '', climb = null, climbSay = null, vals = new Map()
function yearly() { climb = MON.map((_, m) => 90 - Math.abs(site.lat - Q.solarParams(new Date(Date.UTC(year, m, 21, 12))).declination)); climbSay = climb.map((v) => `the noon sun climbs to ${fmt(v)}°`); climb = climb.map((v) => Math.max(0, v / 90)) }
function colour() {
  vals = new Map(); const on = S.show === 'hours' && sk; $('key').hidden = !on; if (!on) return
  const most = Math.max(1, arc.filter((s) => s.el > 0).length / 6)
  for (const f of sk.faces) vals.set(f.block.id + f.side, { nu: f.nu, nv: f.nv, patches: f.patches, v: f.patches.map((p) => p.lit.reduce((a, b) => a + b, 0) / 2 / most) })
  const k = $('key'); if (k.dataset.m === String(Math.round(most))) return; k.dataset.m = Math.round(most); k.replaceChildren()
  const s = svg('svg', { viewBox: '0 0 132 24', width: 132, height: 24 }, k); for (let i = 0; i < 6; i++) svg('path', { d: cell(11 + i * 22, 12, 20, 20, 0.16 + 0.78 * Math.sqrt(i / 5), i + 3), fill: GOLD[Math.min(4, i)] }, s)
  const p = el('p', '', k); el('span', '', p, '0'); el('span', '', p, `${Math.round(most)} hours`)
}

// ---- the site ---------------------------------------------------------------------------------------------------------------------
const GOLD = ['#FBE0A0', '#F8CE6C', '#F4B93C', '#F0A41A', '#E28C00']; let coarseAt = 0
const stage = new Stage($('view'), {
  blocks: () => S.blocks, selected: () => S.sel, storey: () => 3, shade: () => 0, cells: (b, side) => vals.get(b.id + side), ramp: () => ({ hot: GOLD, cold: GOLD }), floors: false,
  sun: () => (site ? { path: arc, others: ends, now: now().dir, label: clock(S.min), range: S.range ? [540, 600, 660, 720, 780, 840, 900].map((m) => arc[m / 10].dir) : null } : null),
  inset: () => (stage.W > 600 ? { top: 54, bottom: 46 } : { top: 6, bottom: 12 }),
  on: {
    select: (id) => { if (id !== S.sel) { S.sel = id; form(); tell() } }, time: (min, end) => { if (min != null) { S.min = Math.min(1430, min); tell() } else if (end) keepSoon() },
    edit: (phase, b, moving) => { if (phase === 'start') { before(); if (moving) { S.blocks.splice(S.blocks.indexOf(b), 1); S.blocks.push(b) } } else if (phase === 'drag') { const t = performance.now(); if (t - coarseAt > 24) { coarseAt = t; shine(true); paintedDay = ''; tell() } form() } else { shine(false); paintedDay = ''; tell(); form(); keepSoon() } },
  },
})
let past = [], saver = 0
const slim = () => JSON.stringify({ ...S, blocks: S.blocks.map(({ z, ...b }) => b) }), keepSoon = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, slim()) } catch { /* private mode */ } }, 400) }
function before() { past.push(slim()); if (past.length > 60) past.shift(); $('undo').disabled = false }
const change = () => { shine(false); paintedDay = ''; tell(); form(); stage.fit(); keepSoon() }
$('undo').disabled = true; $('undo').addEventListener('click', () => { if (!past.length) return; const o = JSON.parse(past.pop()); S.blocks = o.blocks; S.sel = o.sel; $('undo').disabled = !past.length; change() })
function form() { const b = chosen(); $('blockName').textContent = b ? name(b) : 'Pick a block to size it'; for (const id of ['bw', 'bd', 'bh', 'rot']) $(id).disabled = !b; if (b) { put('bw', b.w); put('bd', b.d); if (b.h > 120) $('bh').max = Math.ceil(b.h); put('bh', b.h); put('rot', (b.rot + 90) % 360) } $('copy').disabled = $('drop').disabled = !b; $('range').checked = S.range; setShow(S.show); $('view').setAttribute('aria-label', `The site, drawn in three dimensions, with ${S.blocks.length} ${S.blocks.length === 1 ? 'block' : 'blocks'}.${b ? ` Chosen: ${b.w} by ${b.d} metres, ${b.h} high.` : ''}`) }

// ---- controls ------------------------------------------------------------------------------------------------------------------------
const setShow = seg('show', (v) => { S.show = v; tell(); keepSoon() })
const jumps = seg('jump', (v) => { S.doy = v === 'now' ? Q.doyOf(year, new Date().getMonth(), new Date().getDate()) : +v; all(false) }), today = Q.doyOf(year, new Date().getMonth(), new Date().getDate()), setJump = (d) => jumps([172, 80, 355].includes(d) ? d : d === today ? 'now' : '')
const setMonth = months('months', (m) => { S.doy = Q.doyOf(year, m, 21); all(false) })
$('day').cfShow = (v) => words(Number(v)); $('day').cfRead = (t) => { const m = MON.findIndex((q) => new RegExp(q, 'i').test(t)), n = t.match(/\d+/g)?.map(Number) || []; return !n.length ? NaN : m >= 0 ? Q.doyOf(year, m, n[0]) : n.length > 1 && n[1] <= 12 ? Q.doyOf(year, n[1] - 1, n[0]) : NaN }; $('day').cf?.refresh()
$('day').addEventListener('input', () => { S.doy = Number($('day').value); all(true) }); $('day').addEventListener('change', () => all(false))
$('time').addEventListener('input', () => { S.min = Number($('time').value); tell() }); $('time').addEventListener('change', keepSoon)
$('range').addEventListener('change', () => { S.range = $('range').checked; stage.draw(); keepSoon() })
$('rot').cfNote = (v) => `° ${pt(v)} to ${pt(v + 180)}`
for (const [id, k] of [['bw', 'w'], ['bd', 'd'], ['bh', 'h'], ['rot', 'rot']]) { let begun = false; $(id).addEventListener('input', () => { const b = chosen(); if (!b) return; if (!begun) { begun = true; before() } b[k] = k === 'rot' ? (Number($(id).value) + 270) % 360 : Number($(id).value); shine(true); paintedDay = ''; tell() }); $(id).addEventListener('change', () => { begun = false; change() }) }
function add(o) { before(); const b = box(o); for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 6 + i * 1.4; b.x = Math.round(Math.sin(a) * r); b.y = Math.round(Math.cos(a) * r); if (!S.blocks.some((q) => M.overlap({ ...q, w: q.w + 3, d: q.d + 3 }, b))) break } S.blocks.push(b); S.sel = b.id; change(); $('view').focus({ preventScroll: true }) }
const drop = () => { if (!chosen()) return; before(); S.blocks = S.blocks.filter((q) => q.id !== S.sel); S.sel = S.blocks.at(-1)?.id || null; change() }
$('addMass').addEventListener('click', () => add({})); $('drop').addEventListener('click', drop); $('copy').addEventListener('click', () => { const b = chosen(); if (b) add({ w: b.w, d: b.d, h: b.h, rot: b.rot }) })
try { const m = JSON.parse(localStorage.getItem(MASS)); if (good({ doy: 1, ...m })) { $('bring').hidden = false; $('bring').addEventListener('click', () => { before(); S.blocks = m.blocks.map((b) => ({ ...b, kind: 'mass' })); S.sel = m.sel || S.blocks[0]?.id; change() }) } } catch { /* nothing kept there */ }
$('view').addEventListener('keydown', (e) => {
  const b = chosen(), k = e.key, d = e.shiftKey ? 5 : 1; if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); $('undo').click(); return }
  if (k.toLowerCase() === 'n' && S.blocks.length) { S.sel = S.blocks[(S.blocks.indexOf(b) + 1) % S.blocks.length].id; form(); tell(); return } if (!b) return
  const go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[k]
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); drop(); return } if (!go && !['+', '=', '-', '[', ']'].includes(k)) return
  e.preventDefault(); before(); if (go) { b.x += go[0]; b.y += go[1] } else if (k === '-') b.h = Math.max(1, b.h - 1); else if (k === ']') b.rot = (b.rot + 5) % 360; else if (k === '[') b.rot = (b.rot + 355) % 360; else b.h += 1; change()
})
$('csv').addEventListener('click', () => { const rows = []; for (let m = 0; m < 1440; m += 10) { const s = M.sunPosition({ lat: site.lat, lon: site.lon, date: at(m) }); if (s.elevation > 0) rows.push([clock(m), s.azimuth.toFixed(2), s.elevation.toFixed(2)].join()) } save(`sun-${Q.iso(year, S.doy)}.csv`, `time,azimuth_deg,elevation_deg\n${rows.join('\n')}\n`, 'text/csv') })
$('svgOut').addEventListener('click', () => saveSvg($('dome'), 'sun-path.svg'))
$('png').addEventListener('click', () => { const v = $('view'), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0); c.toBlob((b) => b && save('shadows.png', b)) })
let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (sk) sides() }, 120) }).observe($('sides'))
place((s) => { site = s; ends = []; paintedDay = ''; yearly(); all(false); form(); $('day').cf?.refresh() }, '')
