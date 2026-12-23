// massing-ui.js: the page around the drawing. State in, drawing and figures out.
import { zonedInstant } from './data.js'
import { $, el, svg, seg, place, months, put, clock, fmt, save, textures, MONTHS } from './kit.js'
import * as H from './heat.js'
import * as M from './mass.js'
import { Stage } from './stage.js'

textures()
const KEY = 'asoc.arch.massing.v1', mass = (o) => ({ id: M.uid(), kind: 'mass', x: 0, y: 0, w: 20, d: 12, h: 14.4, rot: 0, ...o })
const fresh = () => ({
  month: 4, kind: 'hot', hi: null, lo: null, min: 930, layer: 'heat', span: 'now', sel: 'tower',
  set: { wall: 'brick', roof: 'slab', glass: 'single', wwr: 0.3, wwrBy: {}, shade: 0, wallTone: 0.6, roofTone: 0.7, use: 'office', storey: 3.6, air: 1.2, setpoint: 25, openAir: 5 },
  blocks: [mass({ id: 'base', w: 36, d: 24, h: 7.2 }), mass({ id: 'tower', x: 8, y: 2, w: 16, d: 16, h: 28.8 }), mass({ id: 'west', kind: 'near', x: -38, y: 6, w: 18, d: 20, h: 21, rot: 10 }), mass({ id: 'north', kind: 'near', x: 22, y: 34, w: 14, d: 14, h: 15 })],
})
const good = (s) => s && Array.isArray(s.blocks) && s.blocks.length <= 24 && s.blocks.every((b) => ['x', 'y', 'w', 'd', 'h', 'rot'].every((k) => Number.isFinite(b[k])) && b.w > 0 && b.d > 0 && b.h > 0) && s.set && H.WALLS[s.set.wall] && H.ROOFS[s.set.roof] && H.GLASS[s.set.glass] && H.USES[s.set.use]
const read = (t) => { try { const s = JSON.parse(t); return good(s) ? { ...fresh(), ...s, set: { ...fresh().set, ...s.set } } : null } catch { return null } }
const unhash = () => { const m = /^#m=([\w-]+)$/.exec(location.hash); if (!m) return null; try { return read(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))) } catch { return null } }
let S = unhash() || (() => { try { return read(localStorage.getItem(KEY)) } catch { return null } })() || fresh()
let site = null, climate = null, sk = null, wx = null, res = null, kept = null, vals = new Map(), scale = null, year = null
const now = () => Math.min(H.N - 1, Math.floor(S.min / 30)), yr = new Date().getFullYear(), iso = (m) => `${yr}-${String(m + 1).padStart(2, '0')}-21`, at = (m) => (min) => zonedInstant(iso(m), min, site.tz)
const chosen = () => S.blocks.find((b) => b.id === S.sel)

// ---- working it out ------------------------------------------------------------------------------------------------
function weather(m, kind, hand = true) {
  const c = climate?.months[m], up = kind === 'hot' ? 3 : 0, hi = hand && S.hi != null ? S.hi : c ? c.tMax + up : 34, lo = hand && S.lo != null ? S.lo : c ? c.tMin + up : 24
  const w = H.humidity(c ? (c.tMax + c.tMin) / 2 : (hi + lo) / 2, c ? c.rhMean : 60)
  return { hi, lo: Math.min(lo, hi), To: H.airDay(Math.min(lo, hi), hi), w: new Float64Array(H.N).fill(w), sky: M.skyFor({ kind: kind === 'hot' || !site.solar ? 'clear' : 'mean', month: m, lat: site.lat, date: at(m)(720), solar: site.solar }) }
}
const sunOn = (m, sky) => M.sunDay({ lat: site.lat, lon: site.lon, at: at(m), sky })
function work(coarse) {
  if (!site) return
  wx = weather(S.month, S.kind); sk = M.skin(S.blocks, { most: coarse ? 600 : stage.W < 600 ? 1000 : 2200 }); M.shine(sk, sunOn(S.month, wx.sky)); heat(coarse)
}
function heat(coarse) {
  res = sk.mass.length ? M.heatDay(sk, S.set, wx) : null
  if (!coarse || !scale) gauge()
  colour(); say(); if (!coarse) later()
}
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * p >= v) * p }
/** One scale for the whole day, so scrubbing the hours shows heat come and go. */
function gauge() {
  if (!res) return
  const L = S.layer, all = (i) => sk.faces.flatMap((f) => [...M.paint(sk, f, L, i, S.set, wx.To)]), v = S.span === 'day' && L !== 'skin' ? all(null) : [18, 24, 30, 34].flatMap(all); v.sort((a, b) => a - b)
  const top = v[Math.floor(v.length * 0.985)] || 1
  scale = L === 'skin' ? { lo: Math.floor(Math.min(...wx.To) / 5) * 5, hi: Math.ceil(top / 5) * 5, unit: '°C' } : L === 'sun' && S.span === 'now' ? { lo: 0, hi: 1000, unit: 'W/m²' } : { lo: 0, hi: nice(Math.max(top, 1)), unit: L === 'sun' ? 'kWh/m² a day' : 'W/m²' }
}
function colour() {
  vals = new Map(); if (!res) { stage.draw(); return }
  const i = S.span === 'day' && S.layer !== 'skin' ? null : now()
  for (const f of sk.faces) { const v = M.paint(sk, f, S.layer, i, S.set, wx.To); vals.set(f.block.id + f.side, { nu: f.nu, nv: f.nv, patches: f.patches, v: Array.from(v, (x) => Math.abs(x - scale.lo) / (scale.hi - scale.lo)), neg: Array.from(v, (x) => x < scale.lo) }) }
  key(); stage.draw()
}
// the slower things, once the hand has stopped: the year, and what would help
let timer = 0
function later() { clearTimeout(timer); timer = setTimeout(() => { yearly(); help() }, 140) }
function yearly() {
  if (!climate || !res) { year = null; setMonth(S.month, null); return }
  const s2 = M.skin(S.blocks, { most: 420 }); year = climate.months.map((_, m) => { const w = weather(m, 'usual', false); M.shine(s2, sunOn(m, w.sky), 2); return M.heatDay(s2, S.set, w).cool.kWh })
  const top = Math.max(...year, 1); setMonth(S.month, year.map((v) => v / top), year.map((v) => `${fmt(v)} kWh of cooling on an average day`)); facts(res.measures)
}
function help() {
  const box = $('help'); box.replaceChildren(); if (!res) return
  const s = S.set, base = res.cool.peak, out = [], tryIt = (say, o) => { const r = M.heatDay(sk, { ...s, ...o }, wx); out.push({ say, gain: base - r.cool.peak, go: () => Object.assign(S.set, structuredClone(o)) }) }
  if (s.shade < 1) tryIt('Shade the glass by 1 m', { shade: 1 }); else if (s.shade < 2) tryIt('Shade the glass by 2 m', { shade: 2 })
  if (s.glass !== 'lowe') tryIt('Double, low-e glass', { glass: 'lowe' })
  if (s.roof === 'slab' || s.roof === 'phuska') tryIt('50 mm of insulation on the roof', { roof: 'insulated' })
  if (s.roofTone > 0.35) tryIt('A white roof', { roofTone: 0.3 }); if (s.wallTone > 0.45) tryIt('Pale walls', { wallTone: 0.35 })
  if (!['aac', 'insulated'].includes(s.wall)) tryIt('AAC block walls', { wall: 'aac' })
  const worst = res.list.filter((g) => g.kind === 'glass').sort((a, b) => Math.max(...b.heat) - Math.max(...a.heat))[0]
  if (worst) { const side = worst.name.replace(' glass', ''), w = s.wwrBy[side] ?? s.wwr; if (w > 0.12) tryIt(`Half the glass on the ${side.toLowerCase()}`, { wwrBy: { ...s.wwrBy, [side]: +(w / 2).toFixed(2) } }) }
  if (s.setpoint < 26) tryIt(`Keep it at ${s.setpoint + 2} °C`, { setpoint: s.setpoint + 2 })
  // turning the whole mass about its middle
  const mine = S.blocks.filter((b) => b.kind === 'mass'), cx = mine.reduce((t, b) => t + b.x, 0) / mine.length, cy = mine.reduce((t, b) => t + b.y, 0) / mine.length
  const turned = (a) => S.blocks.map((b) => { if (b.kind !== 'mass') return { ...b }; const r = a * Math.PI / 180, x = b.x - cx, y = b.y - cy; return { ...b, x: cx + x * Math.cos(r) + y * Math.sin(r), y: cy - x * Math.sin(r) + y * Math.cos(r), rot: (((b.rot + a) % 360) + 360) % 360 } })
  const peakOf = (bs) => { const q = M.shine(M.skin(bs, { most: 420 }), sk.sun); return M.heatDay(q, s, wx).cool.peak }, flat = peakOf(turned(0)); let best = { a: 0, p: flat }
  for (const a of [-60, -45, -30, -15, 15, 30, 45, 60, 90]) { const p = peakOf(turned(a)); if (p < best.p) best = { a, p } }
  if (best.a) out.push({ say: `Turn it ${Math.abs(best.a)}° ${best.a > 0 ? 'clockwise' : 'anticlockwise'}`, gain: (flat - best.p) / flat * base, go: () => { S.blocks = turned(best.a) } })
  const top = out.filter((x) => x.gain > base * 0.008).sort((a, b) => b.gain - a.gain).slice(0, 4), most = top[0]?.gain || 1
  if (!top.length) { el('li', 'at-small', box, 'Nothing on this list would change it by even one per cent.'); return }
  for (const x of top) { const li = el('li', '', box), b = el('button', 'mx-tip', li); b.type = 'button'; el('span', '', b, x.say); bar(el('span', 'mx-bar', b), x.gain / most, x.say); el('b', '', b, `−${fmt(x.gain / 1000, 1)} kW`); b.title = 'Try it'; b.addEventListener('click', () => { x.go(); change() }) }
}

// ---- saying it -----------------------------------------------------------------------------------------------------------
const PART = { glass: 'p-glass', roof: 'p-roof', wall: 'p-wall', air: 'p-air', inside: 'p-in' }, NAMES = { inside: 'People and equipment', air: 'Fresh air', wall: 'Walls', roof: 'Roof', glass: 'Glass' }
const kinds = () => { const o = {}; for (const k of Object.keys(NAMES)) o[k] = new Float64Array(H.N); for (const g of res.list) g.heat.forEach((v, i) => { o[g.kind][i] += v }); return o }
function bar(box, share, seed) {
  const W = 120, Hh = 12, n = 7, F = window.CellsField; if (!F) return
  const s = svg('svg', { viewBox: `0 0 ${W} ${Hh}`, 'aria-hidden': 'true' }, box), id = `br${F.seedOf(seed).toString(36)}`, c = svg('clipPath', { id }, s); svg('rect', { width: Math.max(2, W * Math.min(1, share)), height: Hh }, c)
  const a = svg('g', { class: 'b0' }, s), b = svg('g', { class: 'b1', 'clip-path': `url(#${id})` }, s); for (const d of F.tissue(W, Hh, n, F.seedOf(seed), false, 1.6)) { svg('path', { d }, a); svg('path', { d }, b) }
}
function say() {
  if (!res) { $('kw').textContent = '0'; $('tr').textContent = ''; $('when').textContent = 'Add a block to begin.'; $('parts').replaceChildren(); $('load').replaceChildren(); $('free').replaceChildren(); $('freeSay').textContent = ''; $('facts').replaceChildren(); return }
  const c = res.cool, m = res.measures, i = Math.round(c.peakAt * 2)
  $('kw').textContent = fmt(c.peak / 1000, c.peak < 1e5 ? 1 : 0); $('tr').textContent = `${fmt(c.peak / 3517, c.peak < 3.5e5 ? 1 : 0)} TR`
  $('when').textContent = `At ${clock(c.peakAt * 60)}, ${fmt(c.peak / m.floor)} W for each m² of floor. ${fmt(c.kWh)} kWh over the day.`
  const d = $('delta'); d.hidden = !kept; $('back').hidden = !kept
  if (kept) { const x = c.peak - kept.peak, p = Math.abs(x / kept.peak * 100); d.textContent = Math.abs(x) < 50 ? 'Level with the one you kept.' : `${fmt(Math.abs(x) / 1000, 1)} kW ${x < 0 ? 'less' : 'more'} than the one you kept (${fmt(p)}%).` }
  const list = [...res.list].map((g) => ({ ...g, v: g.heat[i] })).sort((a, b) => b.v - a.v), top = list.filter((g) => g.v > c.peak * 0.005).slice(0, 7), most = top[0]?.v || 1, ul = $('parts'); ul.replaceChildren()
  for (const g of top) { const li = el('li', '', ul), s = svg('svg', { viewBox: '0 0 18 18', class: 'sw', 'aria-hidden': 'true' }, li); svg('path', { d: 'M4.6 1.6 13.4 1.2Q16 1.4 16.6 4L17 12.6Q16.8 15.8 14 16.6L5 16.8Q2 16.4 1.4 13.6L1.2 5.2Q1.6 2 4.6 1.6Z', fill: `url(#${PART[g.kind]})`, class: 'sw-l' }, s); el('span', '', li, g.name); bar(el('span', 'mx-bar', li), g.v / most, g.name); el('b', '', li, `${fmt(g.v / 1000, 1)} kW`) }
  loadChart(); freeChart(); facts(m)
}
const W0 = (box) => Math.max(240, box.clientWidth || 320)
function axis(s, W, Hh, x) { for (const h of [0, 6, 12, 18, 24]) svg('text', { x: Math.min(W - 1, Math.max(1, x(h * 2))), y: Hh - 2, class: 'ax', 'text-anchor': h === 0 ? 'start' : h === 24 ? 'end' : 'middle' }, s, `${String(h).padStart(2, '0')}:00`) }
const pathOf = (x, y, v) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(q).toFixed(1)}`).join('')
function loadChart() {
  const box = $('load'), W = W0(box), Hh = 170, B = Hh - 20, k = kinds(), t = [...res.cool.total], top = Math.max(...t, ...(kept?.total || [0])) * 1.1, x = (i) => i / H.N * W, y = (v) => B - Math.max(0, v) / top * (B - 16)
  box.replaceChildren(); const s = svg('svg', { viewBox: `0 0 ${W} ${Hh}`, width: W, height: Hh, role: 'img', 'aria-label': `Heat to remove through the day, worst at ${clock(res.cool.peakAt * 60)}` }, box), base = new Array(H.N + 1).fill(0)
  for (const n of Object.keys(NAMES)) { const v = [...k[n], k[n][0]].map((q) => Math.max(0, q)), up = base.map((b, i) => b + v[i]); svg('path', { d: `${pathOf(x, y, up)}${[...base].map((q, i) => `L${x(H.N - i).toFixed(1)},${y(base[H.N - i]).toFixed(1)}`).join('')}Z`, fill: `url(#${PART[n]})`, class: 'layer' }, s); up.forEach((q, i) => { base[i] = q }) }
  if (kept) svg('path', { d: pathOf(x, y, [...kept.total, kept.total[0]]), class: 'ghost' }, s)
  svg('path', { d: pathOf(x, y, [...t, t[0]]), class: 'sum' }, s); axis(s, W, Hh, x); hand(s, box, W, B)
  const i = Math.round(res.cool.peakAt * 2); svg('text', { x: Math.min(W - 4, Math.max(40, x(i))), y: y(t[i]) - 7, class: 'pk', 'text-anchor': x(i) > W - 60 ? 'end' : 'middle' }, s, `${fmt(t[i] / 1000, 1)} kW`)
}
/** The hour line on a chart, which can be dragged. */
function hand(s, box, W, B) {
  const g = svg('line', { x1: S.min / 1440 * W, x2: S.min / 1440 * W, y1: 4, y2: B, class: 'hand' }, s); s.classList.add('live')
  const go = (e) => { const r = s.getBoundingClientRect(); setTime(Math.round((e.clientX - r.left) / r.width * 144) * 10) }; let on = false
  s.addEventListener('pointerdown', (e) => { on = true; box.setPointerCapture(e.pointerId); go(e) }); box.onpointermove = (e) => { if (box.hasPointerCapture(e.pointerId)) { const r = box.getBoundingClientRect(); setTime(Math.round((e.clientX - r.left) / r.width * 144) * 10) } }
  return g
}
function freeChart() {
  const box = $('free'), W = W0(box), Hh = 170, B = Hh - 20, T = [...res.free], To = [...wx.To], mean = To.reduce((a, b) => a + b, 0) / H.N, [c0, c1] = H.comfort(mean), lo = Math.floor(Math.min(...T, ...To, c0) - 1), hi = Math.ceil(Math.max(...T, ...To, c1) + 1), x = (i) => i / H.N * W, y = (v) => B - (v - lo) / (hi - lo) * (B - 10)
  box.replaceChildren(); const s = svg('svg', { viewBox: `0 0 ${W} ${Hh}`, width: W, height: Hh, role: 'img', 'aria-label': 'Air temperature inside and outside through the day' }, box)
  svg('rect', { x: 0, width: W, y: y(c1), height: y(c0) - y(c1), rx: 7, fill: 'url(#p-ease)' }, s); svg('text', { x: 6, y: y(c1) + 14, class: 'ax' }, s, `comfortable, ${fmt(c0)} to ${fmt(c1)} °C`)
  svg('path', { d: pathOf(x, y, [...To, To[0]]), class: 'out' }, s); svg('path', { d: pathOf(x, y, [...T, T[0]]), class: 'in' }, s)
  const io = To.indexOf(Math.max(...To)), it = T.indexOf(Math.max(...T)), up = y(To[io]) < y(T[it])
  svg('text', { x: x(io), y: Math.max(12, y(To[io]) + (up ? -6 : 16)), class: 'pk', 'text-anchor': 'middle' }, s, `outside ${fmt(To[io])}°`); svg('text', { x: Math.min(W - 4, x(it) + (Math.abs(x(it) - x(io)) < 90 ? 60 : 0)), y: Math.max(12, y(T[it]) + (up ? 16 : -6)), class: 'pk', 'text-anchor': x(it) > W - 70 ? 'end' : 'middle' }, s, `inside ${fmt(T[it])}°`)
  axis(s, W, Hh, x); hand(s, box, W, B)
  const ok = T.filter((t) => t >= c0 && t <= c1).length / 2, a = Math.min(...T), b = Math.max(...T)
  $('freeSay').textContent = `With the windows open and no cooling, it runs from ${fmt(a)} to ${fmt(b)} °C inside, ${ok === 24 ? 'comfortable all day' : ok === 0 ? 'never in the comfortable band' : `comfortable for ${fmt(ok, ok % 1 ? 1 : 0)} of 24 hours`}.`
}
function facts(m) {
  const skinA = res.wallArea + res.roofArea, rain = climate ? climate.months.reduce((s, x) => s + x.rain, 0) : null, f = $('facts'); f.replaceChildren()
  const cap = M.settle(S.blocks) && S.blocks.filter((b) => b.kind === 'mass').reduce((s, b) => s + b.w * b.d, 0) - S.blocks.filter((b) => b.kind === 'mass' && b.z > 0).reduce((s, b) => s + b.w * b.d, 0)
  const rows = [['Floor area', `${fmt(m.floor)} m²`], ['Height', `${fmt(m.height, 1)} m`], ['Walls', `${fmt(res.wallArea)} m²`], ['Roof', `${fmt(res.roofArea)} m²`], ['Skin for each m³', `${fmt(skinA / m.volume, 2)} m²`]]
  if (rain) rows.push(['Rain off the roofs', `${fmt(Math.round(cap * rain * 0.85 / 1000))} m³ a year`]); if (year) rows.push(['Cooling over the year', `${fmt(year.reduce((s, v, i) => s + v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], 0) / 1000)} MWh of heat`])
  for (const [a, b] of rows) { el('dt', '', f, a); el('dd', '', f, b) }
}
function key() {
  const box = $('key'); box.replaceChildren(); if (!scale) return
  const s = svg('svg', { viewBox: '0 0 132 24', width: 132, height: 24 }, box), R = ramp().hot; const F = window.CellsField
  for (let i = 0; i < 6; i++) { const v = i / 5, q = (0.16 + 0.78 * Math.sqrt(v)) * 9.5, x = 11 + i * 22; svg('path', { d: F ? F.roundPoly([[x - q, 12 - q * 0.94], [x + q * 0.9, 12 - q], [x + q, 12 + q * 0.92], [x - q * 0.93, 12 + q]], q * 0.55) : '', fill: R[Math.min(R.length - 1, Math.floor(v * R.length))] }, s) }
  const p = el('p', '', box); el('span', '', p, `${fmt(scale.lo)}`); el('span', '', p, `${fmt(scale.hi, scale.hi < 10 && scale.hi % 1 ? 1 : 0)} ${scale.unit}`)
}

// ---- the drawing -----------------------------------------------------------------------------------------------------------
const HOT = ['#F6B79A', '#F19A74', '#EA7A4E', '#E05A2D', '#CF3F14'], GOLD = ['#FBE0A0', '#F8CE6C', '#F4B93C', '#F0A41A', '#E28C00'], COLD = ['#B9B2FF', '#A29BFE', '#8E7BFF', '#7867E6', '#5B49D6']
const ramp = () => ({ hot: S.layer === 'sun' ? GOLD : HOT, cold: COLD })
let arcMonth = -1, arcKey = '', arc = []
const sunArc = () => { const k = `${S.month} ${site.lat} ${site.lon} ${site.tz}`; if (k !== arcKey) { arcKey = k; arcMonth = S.month; arc = Array.from({ length: 145 }, (_, i) => { const p = M.sunPosition({ lat: site.lat, lon: site.lon, date: at(S.month)(i * 10), refract: false }), e = p.elevation * Math.PI / 180, a = p.azimuth * Math.PI / 180; return { min: Math.min(1430, i * 10), dir: [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)] } }) } return arc }
let coarseAt = 0
const stage = new Stage($('view'), {
  blocks: () => S.blocks, selected: () => S.sel, storey: () => S.set.storey, shade: () => S.set.shade, cells: (b, side) => vals.get(b.id + side), ramp,
  sun: () => (site ? { path: sunArc(), now: sunArc()[Math.round(S.min / 10)].dir, label: clock(S.min) } : null),
  inset: () => (stage.W > 600 ? { top: 54, bottom: 46 } : { top: 6, bottom: 12 }),
  on: {
    select: (id) => { if (id !== S.sel) { S.sel = id; form() } },
    time: (min) => { if (min != null) setTime(min) },
    edit: (phase, b, moving) => {
      if (phase === 'start') { before(); if (moving) { const i = S.blocks.indexOf(b); S.blocks.splice(i, 1); S.blocks.push(b) } } // whatever you pick up lands on top
      else if (phase === 'drag') { const t = performance.now(); if (t - coarseAt > 24) { coarseAt = t; work(true) } fields() } else { work(false); after(); form() }
    },
  },
})
function setTime(min) { S.min = Math.min(1430, Math.max(0, min)); put('time', S.min); if (res && !(S.span === 'day' && S.layer !== 'skin')) colour(); else stage.draw(); if (res) { document.querySelectorAll('#load .hand,#free .hand').forEach((l) => { const W = Number(l.ownerSVGElement.getAttribute('width')), x = S.min / 1440 * W; l.setAttribute('x1', x); l.setAttribute('x2', x) }) } keepSoon() }

// ---- history and memory ----------------------------------------------------------------------------------------------------
let past = [], next = [], mark = JSON.stringify(S)
const slim = () => JSON.stringify({ ...S, blocks: S.blocks.map(({ z, ...b }) => b) })
function before() { mark = slim() }
function after() { const t = slim(); if (t !== mark) { past.push(mark); if (past.length > 80) past.shift(); next = []; mark = t } $('undo').disabled = !past.length; $('redo').disabled = !next.length; keepSoon() }
let saver = 0; const keepSoon = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, slim()) } catch { /* private mode */ } }, 400) }
const change = () => { work(false); form(); after(); stage.fit() }
function step(from, to) { if (!from.length) return; to.push(slim()); S = read(from.pop()); mark = slim(); work(false); form(); $('undo').disabled = !past.length; $('redo').disabled = !next.length; stage.fit(); keepSoon() }

// ---- controls ---------------------------------------------------------------------------------------------------------------
const setLayer = seg('layer', (v) => { S.layer = v; gauge(); colour(); after() }), setSpan = seg('span', (v) => { S.span = v; gauge(); colour(); after() })
const setKind = seg('kind', (v) => { S.kind = v; S.hi = S.lo = null; work(false); form(); after() })
const setMonth = months('months', (m) => { S.month = m; S.hi = S.lo = null; work(false); form(); after() })
for (const [id, set] of [['glass', H.GLASS], ['wall', H.WALLS], ['roof', H.ROOFS], ['use', H.USES]]) {
  $(id).replaceChildren(...Object.entries(set).map(([k, v]) => new Option(v.name, k)))
  $(id).addEventListener('change', () => { S.set[id] = $(id).value; if (id === 'use') { const u = H.USES[S.set.use], old = S.set.storey; S.set.air = u.air; S.set.storey = u.storey; for (const b of S.blocks) if (b.kind === 'mass') b.h = +(Math.max(1, Math.round(b.h / old)) * u.storey).toFixed(2) } work(false); form(); after() })
}
const slide = (id, fn, shape) => { const i = $(id); i.addEventListener('input', () => { fn(Number(i.value)); shape ? work(true) : heat(true) }); i.addEventListener('change', () => { shape ? work(false) : heat(false); after(); fields(id) }) }
slide('hi', (v) => { S.hi = v; if ((S.lo ?? wx.lo) > v) S.lo = v }, true); slide('lo', (v) => { S.lo = v; if ((S.hi ?? wx.hi) < v) S.hi = v }, true)
const onBlock = (fn) => (v) => { const b = chosen(); if (b) fn(b, v) }
slide('bw', onBlock((b, v) => { b.w = v }), true); slide('bd', onBlock((b, v) => { b.d = v }), true); slide('fl', onBlock((b, v) => { b.h = +(v * S.set.storey).toFixed(2) }), true); slide('bh', onBlock((b, v) => { b.h = v }), true); slide('rot', onBlock((b, v) => { b.rot = (v + 270) % 360 }), true)
slide('wwr', (v) => { S.set.wwr = v / 100; S.set.wwrBy = {} }); slide('shade', (v) => { S.set.shade = v }); slide('wallTone', (v) => { S.set.wallTone = v / 100 }); slide('roofTone', (v) => { S.set.roofTone = v / 100 })
slide('setpoint', (v) => { S.set.setpoint = v }); slide('air', (v) => { S.set.air = v }); slide('openAir', (v) => { S.set.openAir = v })
slide('storey', (v) => { const o = S.set.storey; S.set.storey = v; for (const b of S.blocks) if (b.kind === 'mass') b.h = +(Math.max(1, Math.round(b.h / o)) * v).toFixed(2) }, true)
for (const id of ['wallTone', 'roofTone']) $(id).cfNote = (v) => (v < 30 ? '% taken in, white' : v < 50 ? '% taken in, pale' : v < 70 ? '% taken in, mid' : '% taken in, dark')
$('rot').cfNote = (v) => { const P = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], a = Math.round(v / 45) % 8; return `° ${P[a]} to ${P[(a + 4) % 8]}` }
$('time').addEventListener('input', () => setTime(Number($('time').value)))

function sides() {
  const box = $('sides'), have = [...new Set((sk?.faces || []).filter((f) => f.az != null && f.open).map((f) => M.point8(f.az)))].sort((a, b) => M.POINTS8.indexOf(a) - M.POINTS8.indexOf(b)), k = have.join()
  if (box.dataset.k !== k) { box.dataset.k = k; box.replaceChildren(); for (const n of have) { const l = el('label', 'cf', box); el('span', 'cf-l', l, n); const i = el('input', '', l); Object.assign(i, { type: 'range', min: 0, max: 90, step: 1, id: `side-${n}` }); i.value = 30; i.dataset.cells = ''; i.dataset.unit = '%'; window.CellsField?.enhance(i); i.addEventListener('input', () => { S.set.wwrBy[n] = Number(i.value) / 100; heat(true) }); i.addEventListener('change', () => { heat(false); after() }) } }
  for (const n of have) put(`side-${n}`, Math.round((S.set.wwrBy[n] ?? S.set.wwr) * 100))
}
function fields(skip) {
  const b = chosen(), has = !!b, near = b?.kind === 'near', P = (id, v) => { if (id !== skip) put(id, v) }
  if (has) { P('bw', b.w); P('bd', b.d); near ? P('bh', b.h) : P('fl', Math.round(b.h / S.set.storey)); P('rot', (b.rot + 90) % 360) }
  if (wx) { P('hi', wx.hi); P('lo', wx.lo) }
}
function form() {
  const b = chosen(), s = S.set, n = S.blocks.filter((q) => q.kind === b?.kind).indexOf(b) + 1, U = (l, f) => { const t = H.lag(l, f); return `Passes ${fmt(H.Uvalue(l, f), 2)} W/m² for each degree, ${fmt(t.hours)} hours late.` }
  $('blockName').textContent = b ? `${b.kind === 'near' ? 'Neighbour' : 'Block'}${S.blocks.length > 1 ? ` ${n}` : ''}` : 'Pick a block to size it'
  for (const id of ['bw', 'bd', 'fl', 'bh', 'rot']) $(id).disabled = !b
  $('flRow').hidden = b?.kind === 'near'; $('bhRow').hidden = b?.kind !== 'near'; if (b?.kind === 'near' && b.h > 120) $('bh').max = b.h
  setLayer(S.layer); setSpan(S.span); setKind(S.kind); for (const id of ['glass', 'wall', 'roof', 'use']) $(id).value = s[id]
  put('time', S.min); put('wwr', Math.round(s.wwr * 100)); for (const id of ['shade', 'setpoint', 'air', 'openAir', 'storey']) put(id, s[id]); put('wallTone', Math.round(s.wallTone * 100)); put('roofTone', Math.round(s.roofTone * 100))
  $('wallSay').textContent = U(H.WALLS[s.wall].layers); $('roofSay').textContent = U(H.ROOFS[s.roof].layers, H.ROOF_FILMS)
  $('copy').disabled = $('drop').disabled = !b; $('view').setAttribute('aria-label', `The site, drawn in three dimensions. ${S.blocks.filter((q) => q.kind === 'mass').length} blocks and ${S.blocks.filter((q) => q.kind === 'near').length} neighbours.${b ? ` Chosen: ${$('blockName').textContent}, ${b.w} by ${b.d} metres, ${b.h} high.` : ''}`)
  fields(); requestAnimationFrame(() => document.querySelectorAll('input[data-cells]').forEach((i) => i.cf?.refresh())); if (sk) sides(); stage.draw()
}
function add(o) {
  before(); const b = mass({ ...o }); let r = 0
  for (let i = 0; i < 60; i++) { const a = i * 2.4; r = 6 + i * 1.6; b.x = Math.round(Math.sin(a) * r); b.y = Math.round(Math.cos(a) * r); if (!S.blocks.some((q) => M.overlap({ ...q, w: q.w + 4, d: q.d + 4 }, b))) break }
  S.blocks.push(b); S.sel = b.id; change(); $('view').focus({ preventScroll: true })
}
$('addMass').addEventListener('click', () => add({ h: 3 * S.set.storey })); $('addNear').addEventListener('click', () => add({ kind: 'near', w: 16, d: 16, h: 18 }))
$('copy').addEventListener('click', () => { const b = chosen(); if (b) add({ kind: b.kind, w: b.w, d: b.d, h: b.h, rot: b.rot }) })
const drop = () => { if (!chosen()) return; before(); S.blocks = S.blocks.filter((q) => q.id !== S.sel); S.sel = S.blocks.at(-1)?.id || null; change() }
$('drop').addEventListener('click', drop); $('undo').addEventListener('click', () => step(past, next)); $('redo').addEventListener('click', () => step(next, past))
$('keep').addEventListener('click', () => { if (!res) return; kept = { state: slim(), total: [...res.cool.total], peak: res.cool.peak }; $('keep').textContent = 'Keep this one instead'; say() })
$('back').addEventListener('click', () => { if (!kept) return; before(); S = read(kept.state); change() })
$('view').addEventListener('keydown', (e) => {
  const b = chosen(), k = e.key, d = e.shiftKey ? 5 : 1
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? step(next, past) : step(past, next); return }
  if (k.toLowerCase() === 'n') { const i = S.blocks.indexOf(b); S.sel = S.blocks[(i + 1) % S.blocks.length]?.id || null; form(); return }
  if (!b) return
  const go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, d], ArrowDown: [0, -d] }[k]; before()
  if (go) { b.x += go[0]; b.y += go[1] } else if (k === '+' || k === '=') b.h += b.kind === 'mass' ? S.set.storey : 1; else if (k === '-') b.h = Math.max(b.kind === 'mass' ? S.set.storey : 1, b.h - (b.kind === 'mass' ? S.set.storey : 1)); else if (k === ']') b.rot = (b.rot + 5) % 360; else if (k === '[') b.rot = (b.rot + 355) % 360; else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); drop(); return } else return
  e.preventDefault(); b.h = +b.h.toFixed(2); change()
})
const said = (t) => { $('said').textContent = t; setTimeout(() => { if ($('said').textContent === t) $('said').textContent = '' }, 5000) }
$('csv').addEventListener('click', () => { if (!res) return; const k = kinds(), n = Object.keys(NAMES); save(`massing-${MONTHS[S.month].toLowerCase()}.csv`, `hour,outside_C,inside_without_cooling_C,cooling_kW,${n.map((q) => `${q}_kW`).join()}\n${Array.from({ length: H.N }, (_, i) => [clock(i * 30), wx.To[i].toFixed(1), res.free[i].toFixed(1), (res.cool.total[i] / 1000).toFixed(2), ...n.map((q) => (k[q][i] / 1000).toFixed(2))].join()).join('\n')}\n`, 'text/csv') })
$('png').addEventListener('click', () => { const v = $('view'), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0); c.toBlob((b) => b && save('massing.png', b)) })
$('link').addEventListener('click', async () => { const h = `#m=${btoa(unescape(encodeURIComponent(slim()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; try { await navigator.clipboard.writeText(location.href.split('#')[0] + h); said('Link copied. It holds the whole massing, but not the place.') } catch { location.hash = h; said('The address above now holds this massing.') } })

let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (res) { loadChart(); freeChart() } }, 120) }).observe($('mx'))
place((s, c) => { const moved = site && s.lat !== site.lat; site = s; climate = c; if (moved) S.hi = S.lo = null; $('blockSet').dataset.on = ''; work(false); form(); after(); past = moved ? past : []; $('undo').disabled = !past.length; stage.fit(true) })
