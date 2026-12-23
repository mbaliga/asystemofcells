// massing-ui.js: the page around the drawing. State in, drawing and figures out.
import { zonedInstant } from './data.js'
import { $, el, svg, seg, place, put, clock, fmt, save, MONTHS, MON } from './kit.js'
import * as H from './heat.js'
import * as M from './mass.js'
import { SheetStage } from './sheet-stage.js'
import { patterns, caps, letter } from './pen.js'
import { section, inflow, buildup, sketch } from './massing-draw.js'

patterns()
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
  const s = S.set, base = res.cool.peak, out = [], tryIt = (say, o, pic) => { const r = M.heatDay(sk, { ...s, ...o }, wx); out.push({ say, pic, gain: base - r.cool.peak, go: () => Object.assign(S.set, structuredClone(o)) }) }
  if (s.shade < 1) tryIt('Shade the glass by 1 m', { shade: 1 }, 'shade'); else if (s.shade < 2) tryIt('Shade the glass by 2 m', { shade: 2 }, 'shade')
  if (s.glass !== 'lowe') tryIt('Double, low-e glass', { glass: 'lowe' }, 'glass')
  if (s.roof === 'slab' || s.roof === 'phuska') tryIt('50 mm of insulation on the roof', { roof: 'insulated' }, 'roof')
  if (s.roofTone > 0.35) tryIt('A white roof', { roofTone: 0.3 }, 'white'); if (s.wallTone > 0.45) tryIt('Pale walls', { wallTone: 0.35 }, 'pale')
  if (!['aac', 'insulated'].includes(s.wall)) tryIt('AAC block walls', { wall: 'aac' }, 'aac')
  const worst = res.list.filter((g) => g.kind === 'glass').sort((a, b) => Math.max(...b.heat) - Math.max(...a.heat))[0]
  if (worst) { const side = worst.name.replace(' glass', ''), w = s.wwrBy[side] ?? s.wwr; if (w > 0.12) tryIt(`Half the glass on the ${side.toLowerCase()}`, { wwrBy: { ...s.wwrBy, [side]: +(w / 2).toFixed(2) } }, 'half') }
  if (s.setpoint < 26) tryIt(`Keep it at ${s.setpoint + 2} °C`, { setpoint: s.setpoint + 2 }, 'warmer')
  // turning the whole mass about its middle
  const mine = S.blocks.filter((b) => b.kind === 'mass'), cx = mine.reduce((t, b) => t + b.x, 0) / mine.length, cy = mine.reduce((t, b) => t + b.y, 0) / mine.length
  const turned = (a) => S.blocks.map((b) => { if (b.kind !== 'mass') return { ...b }; const r = a * Math.PI / 180, x = b.x - cx, y = b.y - cy; return { ...b, x: cx + x * Math.cos(r) + y * Math.sin(r), y: cy - x * Math.sin(r) + y * Math.cos(r), rot: (((b.rot + a) % 360) + 360) % 360 } })
  const peakOf = (bs) => { const q = M.shine(M.skin(bs, { most: 420 }), sk.sun); return M.heatDay(q, s, wx).cool.peak }, flat = peakOf(turned(0)); let best = { a: 0, p: flat }
  for (const a of [-60, -45, -30, -15, 15, 30, 45, 60, 90]) { const p = peakOf(turned(a)); if (p < best.p) best = { a, p } }
  if (best.a) out.push({ say: `Turn it ${Math.abs(best.a)}° ${best.a > 0 ? 'clockwise' : 'anticlockwise'}`, pic: 'turn', gain: (flat - best.p) / flat * base, go: () => { S.blocks = turned(best.a) } })
  const top = out.filter((x) => x.gain > base * 0.008).sort((a, b) => b.gain - a.gain).slice(0, 4)
  if (!top.length) { el('li', 'sh-note', box, 'Nothing on this list would change it by even one per cent.'); return }
  for (const x of top) { const b = el('button', 'sh-move', el('li', '', box)); b.type = 'button'; sketch(el('span', 'pic', b), x.pic, x.say); el('b', '', b, caps(`−${fmt(x.gain / 1000, 1)} kW`)); el('span', '', b, caps(x.say)); b.title = 'Try it'; b.addEventListener('click', () => { x.go(); change() }) }
}

// ---- saying it -----------------------------------------------------------------------------------------------------------
const NAMES = { inside: 'People and equipment', air: 'Fresh air', wall: 'Walls', roof: 'Roof', glass: 'Glass' }
const kinds = () => { const o = {}; for (const k of Object.keys(NAMES)) o[k] = new Float64Array(H.N); for (const g of res.list) g.heat.forEach((v, i) => { o[g.kind][i] += v }); return o }
const note = (id, t) => { $(id).textContent = caps(t) }
function say() {
  if (!res) { $('kw').textContent = '0'; $('tr').textContent = ''; note('when', 'Add a block to begin.'); for (const id of ['inflow', 'load', 'free', 'facts']) $(id).replaceChildren(); $('freeSay').textContent = ''; return }
  const c = res.cool, m = res.measures
  $('kw').textContent = fmt(c.peak / 1000, c.peak < 1e5 ? 1 : 0); $('tr').textContent = `${fmt(c.peak / 3517, c.peak < 3.5e5 ? 1 : 0)} TR`
  note('when', `At ${clock(c.peakAt * 60)}, the worst hour. ${fmt(c.peak / m.floor)} W for each m² of floor, ${fmt(c.kWh)} kWh over the day.`)
  const d = $('delta'); d.hidden = !kept; $('back').hidden = !kept
  if (kept) { const x = c.peak - kept.peak, p = Math.abs(x / kept.peak * 100); note('delta', Math.abs(x) < 50 ? 'Level with the one you kept.' : `${fmt(Math.abs(x) / 1000, 1)} kW ${x < 0 ? 'less' : 'more'} than the one you kept (${fmt(p)}%).`) }
  flows(); loadChart(); freeChart(); facts(m)
}
/** The ways in at the hour shown, largest first, the smallest left out. */
function flows() { const i = now(), list = res.list.map((g) => ({ name: g.name, kind: g.kind, v: g.heat[i] })).sort((a, b) => b.v - a.v), all = list.reduce((t, g) => t + Math.max(0, g.v), 0); inflow($('inflow'), W0($('inflow')), list.filter((g) => g.v > all * 0.006).slice(0, 7), all); note('inflowAt', `At ${clock(now() * 30)}. An arrow is as wide as the heat it carries.`) }
const W0 = (box) => Math.max(240, box.clientWidth || 320)
function axis(s, W, Hh, x) { for (const h of [0, 6, 12, 18, 24]) svg('text', { x: Math.min(W - 1, Math.max(1, x(h * 2))), y: Hh - 2, class: 'lt s', 'text-anchor': h === 0 ? 'start' : h === 24 ? 'end' : 'middle' }, s, `${String(h).padStart(2, '0')}:00`) }
const pathOf = (x, y, v) => v.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(q).toFixed(1)}`).join('')
function loadChart() {
  const box = $('load'), W = W0(box), Hh = W > 560 ? 400 : 240, B = Hh - 24, k = kinds(), t = [...res.cool.total], top = Math.max(...t, ...(kept?.total || [0])) * 1.04, x = (i) => i / H.N * W, y = (v) => B - Math.max(0, v) / top * (B - 34)
  box.replaceChildren(); const s = svg('svg', { viewBox: `0 0 ${W} ${Hh}`, width: W, height: Hh, role: 'img', 'aria-label': `Heat to remove through the day, worst at ${clock(res.cool.peakAt * 60)}` }, box), base = new Array(H.N + 1).fill(0)
  for (const n of Object.keys(NAMES)) { const v = [...k[n], k[n][0]].map((q) => Math.max(0, q)), up = base.map((b, i) => b + v[i]); svg('path', { d: `${pathOf(x, y, up)}${[...base].map((q, i) => `L${x(H.N - i).toFixed(1)},${y(base[H.N - i]).toFixed(1)}`).join('')}Z`, fill: `url(#h-${n})`, class: 'layer' }, s); up.forEach((q, i) => { base[i] = q }) }
  if (kept) svg('path', { d: pathOf(x, y, [...kept.total, kept.total[0]]), class: 'ghost' }, s)
  svg('path', { d: pathOf(x, y, [...t, t[0]]), class: 'sum' }, s); axis(s, W, Hh, x); hand(s, box, W, B)
  const i = Math.round(res.cool.peakAt * 2); svg('text', { x: Math.min(W - 4, Math.max(40, x(i))), y: y(t[i]) - 11, class: 'lt m halo', 'text-anchor': x(i) > W - 60 ? 'end' : 'middle' }, s, caps(`${fmt(t[i] / 1000, 1)} kW`))
  // each band says its own name, where it is thickest
  { let under = new Array(H.N).fill(0); for (const n of Object.keys(NAMES)) { const v = [...k[n]].map((q) => Math.max(0, q)), at = v.reduce((m, q, i) => (i > 3 && i < H.N - 4 && q > v[m] ? i : m), 4), thick = y(0) - y(v[at]), mid = under[at] + v[at] / 2; if (thick > 19) letter(s, Math.min(W - 70, Math.max(70, x(at + 0.5))), y(mid) + 5, NAMES[n], { at: 'middle', halo: true }); under = under.map((q, i) => q + v[i]) } }
}
/** The hour line on a chart, which can be dragged. */
function hand(s, box, W, B) {
  const g = svg('line', { x1: S.min / 1440 * W, x2: S.min / 1440 * W, y1: 4, y2: B, class: 'hand' }, s); s.classList.add('live')
  const go = (e) => { const r = s.getBoundingClientRect(); setTime(Math.round((e.clientX - r.left) / r.width * 144) * 10) }; let on = false
  s.addEventListener('pointerdown', (e) => { on = true; box.setPointerCapture(e.pointerId); go(e) }); box.onpointermove = (e) => { if (box.hasPointerCapture(e.pointerId)) { const r = box.getBoundingClientRect(); setTime(Math.round((e.clientX - r.left) / r.width * 144) * 10) } }
  return g
}
function freeChart() {
  const box = $('free'), W = W0(box), Hh = W > 560 ? 330 : 240, B = Hh - 24, T = [...res.free], To = [...wx.To], mean = To.reduce((a, b) => a + b, 0) / H.N, [c0, c1] = H.comfort(mean), lo = Math.floor(Math.min(...T, ...To, c0) - 1), hi = Math.ceil(Math.max(...T, ...To, c1) + 1), x = (i) => i / H.N * W, y = (v) => B - (v - lo) / (hi - lo) * (B - 10)
  box.replaceChildren(); const s = svg('svg', { viewBox: `0 0 ${W} ${Hh}`, width: W, height: Hh, role: 'img', 'aria-label': 'Air temperature inside and outside through the day' }, box)
  svg('rect', { x: 0, width: W, y: y(c1), height: y(c0) - y(c1), class: 'ease' }, s); letter(s, 10, y(c1) + 20, `Comfortable, ${fmt(c0)} to ${fmt(c1)} °C`, { halo: true })
  svg('path', { d: pathOf(x, y, [...To, To[0]]), class: 'out' }, s); svg('path', { d: pathOf(x, y, [...T, T[0]]), class: 'in' }, s)
  const io = To.indexOf(Math.max(...To)), it = T.indexOf(Math.max(...T)), up = y(To[io]) < y(T[it])
  letter(s, Math.max(60, x(io)), Math.max(16, y(To[io]) + (up ? -10 : 22)), `Outside ${fmt(To[io])}°`, { at: 'middle', halo: true }); letter(s, Math.min(W - 4, x(it) + (Math.abs(x(it) - x(io)) < 120 ? 76 : 0)), Math.max(16, y(T[it]) + (up ? 24 : -10)), `Inside ${fmt(T[it])}°`, { at: x(it) > W - 90 ? 'end' : 'middle', halo: true })
  axis(s, W, Hh, x); hand(s, box, W, B)
  const ok = T.filter((t) => t >= c0 && t <= c1).length / 2, a = Math.min(...T), b = Math.max(...T)
  note('freeSay', `With the windows open and no cooling, it runs from ${fmt(a)} to ${fmt(b)} °C inside, ${ok === 24 ? 'comfortable all day' : ok === 0 ? 'never in the comfortable band' : `comfortable for ${fmt(ok, ok % 1 ? 1 : 0)} of 24 hours`}.`)
}
function facts(m) {
  const skinA = res.wallArea + res.roofArea, rain = climate ? climate.months.reduce((s, x) => s + x.rain, 0) : null, f = $('facts'); f.replaceChildren()
  const cap = M.settle(S.blocks) && S.blocks.filter((b) => b.kind === 'mass').reduce((s, b) => s + b.w * b.d, 0) - S.blocks.filter((b) => b.kind === 'mass' && b.z > 0).reduce((s, b) => s + b.w * b.d, 0)
  const rows = [['Floor area', `${fmt(m.floor)} m²`], ['Height', `${fmt(m.height, 1)} m`], ['Walls', `${fmt(res.wallArea)} m²`], ['Roof', `${fmt(res.roofArea)} m²`], ['Skin for each m³', `${fmt(skinA / m.volume, 2)} m²`]]
  if (rain) rows.push(['Rain off the roofs', `${fmt(Math.round(cap * rain * 0.85 / 1000))} m³ a year`]); if (year) rows.push(['Cooling over the year', `${fmt(year.reduce((s, v, i) => s + v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], 0) / 1000)} MWh of heat`])
  for (const [a, b] of rows) { el('dt', '', f, caps(a)); el('dd', '', f, caps(b)) }
}
function key() {
  const box = $('key'); box.replaceChildren(); if (!scale) return
  const s = svg('svg', { viewBox: '0 0 168 26', width: 168, height: 26, 'aria-hidden': 'true' }, box); let d = ''
  for (let x = 2; x < 168; x += 4) { const w = (x / 168) * 3.7; d += `M${(x - w / 2).toFixed(2)},0h${w.toFixed(2)}v26h${(-w).toFixed(2)}Z` } svg('path', { d, class: S.layer === 'sun' ? 'k-sun' : 'k-e0' }, s)
  const p = el('p', '', box); el('span', '', p, caps(fmt(scale.lo))); el('span', '', p, caps(`${fmt(scale.hi, scale.hi < 10 && scale.hi % 1 ? 1 : 0)} ${scale.unit.replace(' a day', '')}`))
  note('keySay', { heat: 'Strokes are heat coming through the skin.', sun: S.span === 'day' ? 'Strokes are the sun of the whole day.' : 'Strokes are sun landing on the skin.', skin: 'Strokes are how hot the skin is. Violet is cooler than the scale.' }[S.layer])
}
/** The chosen block's own section, cut through its middle and looking north. */
const cutAt = () => { const b = chosen() || S.blocks.filter((q) => q.kind === 'mass').sort((a, c) => c.h - a.h)[0]; return b ? b.y : null }
let sec = null
function cutting() {
  const y = cutAt(), box = $('section'); if (y == null || !wx || !site) { box.replaceChildren(); sec = null; return }
  const s = S.set, W = Math.max(300, box.clientWidth || 1000), side = (n) => { const b = chosen(), a = ((b?.rot || 0) + (n === 'E' ? 90 : 270)) % 360; return s.wwrBy[M.point8(a)] ?? s.wwr }
  sec = section(box, W, W > 900 ? 420 : W > 560 ? 360 : 300, { blocks: S.blocks, y, sel: S.sel, storey: s.storey, wwr: side, shade: s.shade, sun: sunArc()[Math.round(S.min / 10)].dir, min: S.min, inside: s.setpoint, outside: wx.To[now()] })
  if (sec.grip && chosen()) { const [x, t] = sec.grip, g = svg('g', { class: 'grip' }, sec.s); svg('path', { d: `M${x - 5.5},${t - 5.5}h11v11h-11ZM${x - 4.5},${t - 9}h9L${x},${t - 15}ZM${x - 4.5},${t + 9}h9L${x},${t + 15}Z` }, g) }
}
// ---- the drawing -----------------------------------------------------------------------------------------------------------
const ramp = () => ({ hot: S.layer === 'sun' ? stage.k.sun : stage.k.heat, cold: stage.k.vio })
let arcMonth = -1, arcKey = '', arc = []
const sunArc = () => { const k = `${S.month} ${site.lat} ${site.lon} ${site.tz}`; if (k !== arcKey) { arcKey = k; arcMonth = S.month; arc = Array.from({ length: 145 }, (_, i) => { const p = M.sunPosition({ lat: site.lat, lon: site.lon, date: at(S.month)(i * 10), refract: false }), e = p.elevation * Math.PI / 180, a = p.azimuth * Math.PI / 180; return { min: Math.min(1430, i * 10), dir: [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)] } }) } return arc }
let coarseAt = 0
const drawing = {
  blocks: () => S.blocks, selected: () => S.sel, storey: () => S.set.storey, shade: () => S.set.shade, cells: (b, side) => vals.get(b.id + side), ramp,
  sun: () => (site ? { path: sunArc(), now: sunArc()[Math.round(S.min / 10)].dir, label: clock(S.min), min: S.min } : null),
  on: {
    select: (id) => { if (id !== S.sel) { S.sel = id; form() } },
    time: (min) => { if (min != null) setTime(min) },
    edit: (phase, b, moving) => {
      if (phase === 'start') { before(); if (moving) { const i = S.blocks.indexOf(b); S.blocks.splice(i, 1); S.blocks.push(b) } } // whatever you pick up lands on top
      else if (phase === 'drag') { const t = performance.now(); if (t - coarseAt > 24) { coarseAt = t; work(true) } fields() } else { work(false); after(); form() }
    },
  },
}
// the same model twice: in the round, and in plan. A hand on either works both.
const axo = new SheetStage($('view'), { ...drawing, inset: () => (axo?.W > 600 ? { top: 44, bottom: 30 } : { top: 6, bottom: 8 }) })
const plan = new SheetStage($('plan'), { ...drawing, plan: true, cut: cutAt, inset: () => ({ top: 8, bottom: 34, left: 8, right: 8 }) })
let cutSoon = 0
const stage = { get W() { return axo.W }, get k() { return axo.k }, draw() { axo.draw(); plan.draw(); if (!cutSoon) cutSoon = requestAnimationFrame(() => { cutSoon = 0; cutting(); note('planScale', plan.scale ? `Scale 1:${plan.scale}` : '') }) }, fit(j) { axo.fit(j); plan.fit(j); setTimeout(() => stage.draw(), j ? 0 : 340) } }
document.fonts?.load('16px "Hyle Deco"', 'A1m').then(() => stage.draw())
function setTime(min) { const was = now(); S.min = Math.min(1430, Math.max(0, min)); put('time', S.min); if (res && now() !== was) flows(); if (res && !(S.span === 'day' && S.layer !== 'skin')) colour(); else stage.draw(); if (res) { document.querySelectorAll('#load .hand,#free .hand').forEach((l) => { const W = Number(l.ownerSVGElement.getAttribute('width')), x = S.min / 1440 * W; l.setAttribute('x1', x); l.setAttribute('x2', x) }) } keepSoon() }

// ---- history and memory ----------------------------------------------------------------------------------------------------
let past = [], next = [], mark = JSON.stringify(S)
const slim = () => JSON.stringify({ ...S, blocks: S.blocks.map(({ z, ...b }) => b) })
function before() { mark = slim() }
function after() { const t = slim(); if (t !== mark) { past.push(mark); if (past.length > 80) past.shift(); next = []; mark = t } $('undo').disabled = !past.length; $('redo').disabled = !next.length; keepSoon() }
let saver = 0; const keepSoon = () => { clearTimeout(saver); saver = setTimeout(() => { try { localStorage.setItem(KEY, slim()) } catch { /* private mode */ } }, 400) }
const change = () => { work(false); form(); after(); stage.fit() }
function step(from, to) { if (!from.length) return; to.push(slim()); S = read(from.pop()); mark = slim(); work(false); form(); $('undo').disabled = !past.length; $('redo').disabled = !next.length; stage.fit(); keepSoon() }

/** The year as twelve bars to pick from, each as tall as the cooling it needs. Same calls as the kit's months(). */
function year12(id, fn) {
  const box = $(id); box.classList.add('sh-year'); box.setAttribute('role', 'radiogroup'); let on = 0
  const all = MON.map((m, i) => { const b = el('button', '', box); b.type = 'button'; b.setAttribute('role', 'radio'); const bar = el('i', '', b); el('span', '', b, m.toUpperCase()); b.addEventListener('click', () => pick(i, true)); return { b, bar } })
  const pick = (i, tell) => { on = (i + 12) % 12; all.forEach(({ b }, k) => { b.setAttribute('aria-checked', String(k === on)); b.tabIndex = k === on ? 0 : -1 }); if (tell) { all[on].b.focus(); fn(on) } }
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); pick(on + d, true) } })
  return (m, levels, words) => { pick(m, false); all.forEach(({ b, bar }, i) => { bar.style.height = `${Math.max(2, (levels ? levels[i] : 0) * 100)}%`; b.setAttribute('aria-label', MONTHS[i] + (words ? `, ${words[i]}` : '')); b.title = words ? `${MONTHS[i]}: ${words[i]}` : MONTHS[i] }) }
}
// ---- controls ---------------------------------------------------------------------------------------------------------------
const setLayer = seg('layer', (v) => { S.layer = v; gauge(); colour(); after() }), setSpan = seg('span', (v) => { S.span = v; gauge(); colour(); after() })
const setKind = seg('kind', (v) => { S.kind = v; S.hi = S.lo = null; work(false); form(); after() })
const setMonth = year12('months', (m) => { S.month = m; S.hi = S.lo = null; work(false); form(); after() })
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
for (const id of ['wallTone', 'roofTone']) $(id).cfNote = (v) => (v < 30 ? '% TAKEN IN, WHITE' : v < 50 ? '% TAKEN IN, PALE' : v < 70 ? '% TAKEN IN, MID' : '% TAKEN IN, DARK')
$('rot').cfNote = (v) => { const P = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], a = Math.round(v / 45) % 8; return `° ${P[a]} TO ${P[(a + 4) % 8]}` }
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
  const b = chosen(), s = S.set, n = S.blocks.filter((q) => q.kind === b?.kind).indexOf(b) + 1, U = (l, f) => { const t = H.lag(l, f); return `U ${fmt(H.Uvalue(l, f), 2)} W/m²K. Heat arrives ${fmt(t.hours)} hours late.` }
  $('blockName').textContent = b ? `${b.kind === 'near' ? 'Neighbour' : 'Block'}${S.blocks.length > 1 ? ` ${n}` : ''}` : 'Pick a block to size it'
  for (const id of ['bw', 'bd', 'fl', 'bh', 'rot']) $(id).disabled = !b
  $('flRow').hidden = b?.kind === 'near'; $('bhRow').hidden = b?.kind !== 'near'; if (b?.kind === 'near' && b.h > 120) $('bh').max = b.h
  setLayer(S.layer); setSpan(S.span); setKind(S.kind); for (const id of ['glass', 'wall', 'roof', 'use']) $(id).value = s[id]
  put('time', S.min); put('wwr', Math.round(s.wwr * 100)); for (const id of ['shade', 'setpoint', 'air', 'openAir', 'storey']) put(id, s[id]); put('wallTone', Math.round(s.wallTone * 100)); put('roofTone', Math.round(s.roofTone * 100))
  note('wallSay', U(H.WALLS[s.wall].layers)); note('roofSay', U(H.ROOFS[s.roof].layers, H.ROOF_FILMS)); buildup($('wallCut'), W0($('wallCut')), H.WALLS[s.wall].layers, false); buildup($('roofCut'), W0($('roofCut')), H.ROOFS[s.roof].layers, true)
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
// the roof in the section can be pulled up and down
{ const box = $('section'); let h0 = null
  const at = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, near = (e) => sec?.grip && Math.hypot(at(e)[0] - sec.grip[0], at(e)[1] - sec.grip[1]) < 24
  box.addEventListener('touchstart', (e) => { if (near(e.touches[0])) e.preventDefault() }, { passive: false })
  box.addEventListener('pointerdown', (e) => { const b = chosen(); if (!b || e.button || !near(e)) return; before(); h0 = { y: e.clientY, h: b.h, px: sec.px }; box.setPointerCapture(e.pointerId); e.preventDefault() })
  box.addEventListener('pointermove', (e) => { if (!h0) { box.style.cursor = near(e) ? 'ns-resize' : ''; return } const b = chosen(), st = S.set.storey, h = h0.h + (h0.y - e.clientY) / h0.px; b.h = b.kind === 'mass' ? +(Math.min(100, Math.max(1, Math.round(h / st))) * st).toFixed(2) : Math.min(400, Math.max(1, Math.round(h))); work(true); fields() })
  const up = () => { if (!h0) return; h0 = null; work(false); after(); form(); stage.fit() }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up) }
$('png').addEventListener('click', () => { const v = $('view'), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d'); g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0); c.toBlob((b) => b && save('massing.png', b)) })
$('link').addEventListener('click', async () => { const h = `#m=${btoa(unescape(encodeURIComponent(slim()))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; try { await navigator.clipboard.writeText(location.href.split('#')[0] + h); said('Link copied. It holds the whole massing, but not the place.') } catch { location.hash = h; said('The address above now holds this massing.') } })

let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (res) { flows(); loadChart(); freeChart(); cutting(); form() } }, 120) }).observe($('mx'))
place((s, c) => { const moved = site && s.lat !== site.lat; site = s; climate = c; if (moved) S.hi = S.lo = null; $('blockSet').dataset.on = ''; work(false); form(); after(); past = moved ? past : []; $('undo').disabled = !past.length; stage.fit(true) })
