// vastu-ui.js: the mandala as a grid you paint rooms onto. While a room is in the hand, the grid shows where the
// tradition places it and where it does not.
import { getSite, setSite } from './data.js'
import { $, el, svg, put, cell, saveSvg, textures } from './kit.js'
import { zoneOf, zoneName, FUNCTIONS, entrance, isCenter, DISCLAIMER, data } from '../../../../asoc-com/src/scripts/arch/vaastu.js'
import { EDGE, edgeCell } from './padas.js'
import { read } from './mandala.js'

textures()
const KEY = 'asoc.arch.vastu.v1', ROOMS = FUNCTIONS.filter((f) => f !== 'entrance'), X = 95, C = 510 / 9, F = () => window.CellsField, cap = (s) => s[0].toUpperCase() + s.slice(1)
let S = { tags: {}, room: 'kitchen', ent: null }, north = getSite().northDeg || 0, cur = { r: 0, c: 8 }, img = null, past = []
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.tags && ROOMS.includes(s.room)) S = { ...S, ...s, tags: Object.fromEntries(Object.entries(s.tags).filter(([k, v]) => /^[0-8],[0-8]$/.test(k) && ROOMS.includes(v))) } } catch { /* first visit */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode */ } }, snap = () => { past.push(JSON.stringify(S)); if (past.length > 60) past.shift(); $('undo').disabled = false }
const zone = (r, c) => zoneOf(r, c, north), at = (c) => X + (c + 0.5) * C
$('disclaimer').textContent = DISCLAIMER

// ---- the grid ------------------------------------------------------------------------------------------------------------------
let layer = {}
function frame() {
  const s = $('grid'); s.replaceChildren(); layer = {}
  layer.img = svg('g', {}, s); layer.cells = svg('g', {}, s); layer.names = svg('g', { class: 'vs-names' }, s); layer.doors = svg('g', {}, s); layer.rooms = svg('g', { class: 'vs-tags' }, s); svg('rect', { x: X, y: X, width: C * 9, height: C * 9, class: 'vs-hand' }, s); layer.cur = svg('rect', { width: C - 2, height: C - 2, rx: 14, class: 'vs-cur' }, s)
}
function draw() {
  layer.img.replaceChildren(); if (img) svg('image', { href: img, x: X, y: X, width: C * 9, height: C * 9, preserveAspectRatio: 'xMidYMid meet', opacity: Number($('fade').value) / 100 }, layer.img)
  layer.cells.replaceChildren(); layer.cells.classList.toggle('over', !!img)
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const t = S.tags[`${r},${c}`], j = read(t || S.room, r, c, north).v, d = cell(at(c), at(r), C - 4, C - 4, 1, r * 9 + c + 1)
    svg('path', { d, class: `vs-c${isCenter(r, c) ? ' mid' : ''}${t ? ` set ${j}` : ''}` }, layer.cells)
    if (!t && j !== 'neutral') svg('path', { d: cell(at(c), at(r), C - 4, C - 4, { recommended: 0.78, mixed: 0.56, avoided: 0.36 }[j], r * 9 + c + 1), class: `vs-m ${j}` }, layer.cells)
    // cells of one room grow together
    if (t) for (const [a, b] of [[r, c + 1], [r + 1, c]]) if (S.tags[`${a},${b}`] === t && read(t, a, b, north).v === j) { const e = 7, side = b > c; svg('rect', side ? { x: at(c), width: C, y: at(r) - C / 2 + e, height: C - 2 * e } : { x: at(c) - C / 2 + e, width: C - 2 * e, y: at(r), height: C }, layer.cells).setAttribute('class', `vs-c set ${j}`) }
    if (t && [[r, c + 1], [r + 1, c], [r + 1, c + 1]].every(([a, b]) => S.tags[`${a},${b}`] === t && read(t, a, b, north).v === j)) svg('rect', { x: at(c) + 10, y: at(r) + 10, width: C - 20, height: C - 20, class: `vs-c set ${j}` }, layer.cells)
  }
  // the eight directions, turned with north
  layer.names.replaceChildren(); for (const [i, id] of ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].entries()) {
    const a = (i * 45 + north) * Math.PI / 180, z = data.zones8.find((q) => q.id === id), k = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), R = 255 + 46, x = 350 + Math.sin(a) * R * k, y = 350 - Math.cos(a) * R * k, side = Math.abs(Math.sin(a)) > 0.93, g = svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})${side ? ` rotate(${Math.sin(a) > 0 ? 90 : -90})` : ''}` }, layer.names)
    svg('text', { y: 5, 'text-anchor': 'middle', class: 'pk' }, g, `${id}  ${z.name}`)
  }
  doors(); rooms(); cursor()
}
function doors() {
  layer.doors.replaceChildren()
  for (const e of EDGE) {
    const { row, col, face } = edgeCell(e.side, e.index, north), v = [[0, -1], [1, 0], [0, 1], [-1, 0]][face], q = entrance(e.side, e.index), on = S.ent && S.ent.side === e.side && S.ent.index === e.index, x = at(col) + v[0] * (C / 2 + 11), y = at(row) + v[1] * (C / 2 + 11), wide = face % 2 === 0
    const g = svg('g', { class: `vs-door${on ? ' on' : ''}${q.favoured ? ' good' : ''}`, 'data-door': `${e.side}${e.index}` }, layer.doors); svg('path', { d: cell(x, y, wide ? C - 8 : 13, wide ? 13 : C - 8, 1, e.index + face * 9), class: 'd' }, g); svg('rect', { x: x - (wide ? C / 2 : 13), y: y - (wide ? 13 : C / 2), width: wide ? C : 26, height: wide ? 26 : C, class: 'wd-hit' }, g); svg('title', {}, g, `Entrance on ${q.pada}, ${e.side}${e.index}`)
    if (on) { const w = 10, p = [x - v[0] * 13, y - v[1] * 13]; svg('path', { d: `M${p[0] + v[1] * w + v[0] * -2},${p[1] - v[0] * w - v[1] * 2}L${p[0] - v[0] * 14},${p[1] - v[1] * 14}L${p[0] - v[1] * w - v[0] * 2},${p[1] + v[0] * w - v[1] * 2}`, class: 'vs-in' }, g) }
  }
}
/** Each run of touching cells with the same room carries its name once, in the middle. */
function groups() {
  const seen = new Set(), out = []
  for (const k of Object.keys(S.tags)) { if (seen.has(k)) continue; const f = S.tags[k], list = [], todo = [k]; seen.add(k); while (todo.length) { const [r, c] = todo.pop().split(',').map(Number); list.push([r, c]); for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) { const q = `${a},${b}`; if (S.tags[q] === f && !seen.has(q)) { seen.add(q); todo.push(q) } } } out.push({ f, list }) }
  return out
}
function rooms() { layer.rooms.replaceChildren(); for (const { f, list } of groups()) { const my = list.reduce((s, q) => s + q[0], 0) / list.length, mx = list.reduce((s, q) => s + q[1], 0) / list.length, n = list.reduce((a, q) => (Math.hypot(q[0] - my, q[1] - mx) < Math.hypot(a[0] - my, a[1] - mx) ? q : a)), row = list.filter((q) => q[0] === n[0]).map((q) => q[1]), wide = Math.max(...row) - Math.min(...row), x = wide ? X + ((Math.max(...row) + Math.min(...row)) / 2 + 0.5) * C : at(n[1]), w = cap(f).split(' '), lines = !wide && w.length > 1 ? w : [w.join(' ')]; lines.forEach((t, i) => svg('text', { x, y: at(n[0]) + 5 + (i - (lines.length - 1) / 2) * 14, 'text-anchor': 'middle', style: wide ? null : `font-size:${Math.min(13, 92 / t.length)}px` }, layer.rooms, t)) } }
function cursor() { layer.cur.setAttribute('x', X + cur.c * C + 1); layer.cur.setAttribute('y', X + cur.r * C + 1); const z = zone(cur.r, cur.c), q = z.zone8 || data.center, t = S.tags[`${cur.r},${cur.c}`]; $('here').textContent = `${zoneName(z)}${q.element ? `, ${q.element}` : ''}.${t ? ` ${cap(t)} here.` : ''} The tradition places ${list(q.recommend)} here, and keeps out ${list(q.avoid)}.` }
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0])

// ---- painting --------------------------------------------------------------------------------------------------------------------
const paint = (r, c, on) => { const k = `${r},${c}`; if (on ? S.tags[k] === S.room : !S.tags[k]) return false; if (on) S.tags[k] = S.room; else delete S.tags[k]; return true }
{ const s = $('grid'); let on = null, last = null, wait = null
  const xy = (e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 700, (e.clientY - b.top) / b.height * 700] }, over = (e) => { const [x, y] = xy(e), c = Math.floor((x - X) / C), r = Math.floor((y - X) / C); return r >= 0 && r < 9 && c >= 0 && c < 9 ? { r, c } : null }
  const go = (h) => { cur = h; if (paint(h.r, h.c, on)) { draw(); report() } else cursor() }
  const begin = (e, h) => { snap(); on = S.tags[`${h.r},${h.c}`] !== S.room; last = h; try { s.setPointerCapture(e.pointerId) } catch { /* over already */ } go(h) }
  s.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; const d = e.target.closest?.('[data-door]'); if (d) { const [side, ...n] = d.dataset.door, index = Number(n.join('')); snap(); S.ent = S.ent && S.ent.side === side && S.ent.index === index ? null : { side, index }; doors(); report(); keep(); return } const h = over(e); if (!h) return; if (e.pointerType === 'touch') { wait = { h, x: e.clientX, y: e.clientY }; return } begin(e, h) })
  s.addEventListener('pointermove', (e) => { const h = over(e); if (on != null) { if (h && (h.r !== last.r || h.c !== last.c)) { const n = Math.max(Math.abs(h.r - last.r), Math.abs(h.c - last.c)); for (let i = 1; i <= n; i++) go({ r: Math.round(last.r + (h.r - last.r) * i / n), c: Math.round(last.c + (h.c - last.c) * i / n) }); last = h } } else if (wait) { if (Math.abs(e.clientX - wait.x) > 6 && Math.abs(e.clientX - wait.x) > Math.abs(e.clientY - wait.y)) { const w = wait; wait = null; begin(e, w.h) } } else if (e.pointerType === 'mouse' && h && (h.r !== cur.r || h.c !== cur.c)) { cur = h; cursor() } })
  // once a finger is painting, the page must not scroll from under it
  s.addEventListener('touchmove', (e) => { if (on != null) e.preventDefault() }, { passive: false })
  const up = (e) => { if (wait && e.type === 'pointerup') begin(e, wait.h); wait = null; if (on != null) { on = null; keep() } }
  s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up)
  s.addEventListener('keydown', (e) => { const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (d) { e.preventDefault(); cur = { r: Math.min(8, Math.max(0, cur.r + d[0])), c: Math.min(8, Math.max(0, cur.c + d[1])) }; cursor(); return } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); snap(); paint(cur.r, cur.c, S.tags[`${cur.r},${cur.c}`] !== S.room); draw(); report(); keep() } else if (e.key.toLowerCase() === 'e') { const p = EDGE.find((q) => { const k = edgeCell(q.side, q.index, north); return k.row === cur.r && k.col === cur.c }); if (p) { snap(); S.ent = p; doors(); report(); keep() } } })
}

// ---- rooms to pick, and what the tradition says about them ------------------------------------------------------------------------
function palette() {
  const box = $('rooms'); box.replaceChildren(); ROOMS.forEach((f, i) => { const b = el('button', 'vs-room', box), n = Object.values(S.tags).filter((t) => t === f).length; b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(f === S.room)); b.tabIndex = f === S.room ? 0 : -1; const s = svg('svg', { viewBox: '0 0 18 18', 'aria-hidden': 'true' }, b); svg('path', { d: cell(9, 9, 16, 16, 1, i + 2), class: n ? 'on' : '' }, s); el('span', '', b, cap(f)); b.addEventListener('click', () => take(f)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); take(ROOMS[(i + d + ROOMS.length) % ROOMS.length]); box.querySelector('[aria-checked=true]').focus() } }) })
}
const take = (f) => { S.room = f; palette(); draw(); keep() }
const askBase = $('ask').getAttribute('href').split('?')[0]
function report() {
  palette(); const seen = new Map()
  const each = Object.entries(S.tags).map(([k, f]) => ({ f, ...read(f, ...k.split(',').map(Number), north) })); for (const q of each) if (!seen.has(q.text)) seen.set(q.text, { t: q.text, j: q.v })
  const e = S.ent && entrance(S.ent.side, S.ent.index), rank = { avoided: 0, mixed: 1, recommended: 2, neutral: 3 }, all = [...seen.values()].sort((a, b) => rank[a.j] - rank[b.j]), ul = $('report'), rooms = [...new Set(Object.values(S.tags))]; ul.replaceChildren()
  if (e) all.unshift({ t: e.text, j: e.favoured ? 'recommended' : 'neutral' })
  for (const { t, j } of all) { const li = el('li', '', ul), s = svg('svg', { viewBox: '0 0 18 18', 'aria-hidden': 'true' }, li); svg('path', { d: cell(9, 9, 16, 16, 1, 4), class: `vs-m ${j}` }, s); el('span', '', li, t) }
  const parts = each, out = [...new Set(each.filter((q) => q.v === 'avoided').map((q) => q.f))]
  $('sum').textContent = !rooms.length ? `With ${S.room} in hand, the large dotted cells are where the tradition places it. The small striped ones are where it keeps it out. Press the edge to set the entrance.` : `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} over ${parts.length} ${parts.length === 1 ? 'cell' : 'cells'}. ${out.length ? `The tradition would move the ${list(out)}.` : 'None stands where the tradition keeps it out.'}`
  $('ask').href = `${askBase}?plan=${encodeURIComponent(JSON.stringify({ tool: 'vaastu', northDeg: north, tags: Object.entries(S.tags), entrance: S.ent }))}`; $('clear').disabled = !rooms.length && !S.ent
}
$('undo').disabled = true; $('undo').addEventListener('click', () => { if (!past.length) return; S = JSON.parse(past.pop()); $('undo').disabled = !past.length; draw(); report(); keep() })
$('clear').addEventListener('click', () => { snap(); S.tags = {}; S.ent = null; draw(); report(); keep() })
$('north').addEventListener('input', () => { north = Number($('north').value); draw(); report() }); $('north').addEventListener('change', () => setSite({ northDeg: north }))
$('planfile').addEventListener('change', () => { const f = $('planfile').files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { img = r.result; $('fadeRow').hidden = false; $('fade').cf?.redraw(); $('fileSay').textContent = 'Change the plan underneath'; draw() }; r.readAsDataURL(f) }) // read in this browser; never sent
$('fade').addEventListener('input', () => layer.img.firstElementChild?.setAttribute('opacity', Number($('fade').value) / 100))
$('print').addEventListener('click', () => print()); $('svgOut').addEventListener('click', () => saveSvg($('grid'), 'vastu-grid.svg'))
put('north', north); frame(); draw(); report()
