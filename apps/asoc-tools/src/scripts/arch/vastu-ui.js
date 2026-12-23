// vastu-ui.js: the mandala drawn as a plan you paint rooms onto: a heavy wall round 81 padas, each room walled as it grows. While a room is in the hand, the grid shows where the
// tradition places it and where it does not.
import { getSite, setSite } from './data.js'
import { $, el, svg, put, saveSvg } from './kit.js'
import { patterns, write, letter } from './pen.js'
import { zoneOf, zoneName, FUNCTIONS, entrance, isCenter, DISCLAIMER, data } from '../../../../asoc-com/src/scripts/arch/vaastu.js'
import { EDGE, edgeCell } from './padas.js'
import { read } from './mandala.js'

patterns()
const KEY = 'asoc.arch.vastu.v1', ROOMS = FUNCTIONS.filter((f) => f !== 'entrance'), cap = (s) => s[0].toUpperCase() + s.slice(1)
let S = { tags: {}, room: 'kitchen', ent: null }, north = getSite().northDeg || 0, cur = { r: 0, c: 8 }, img = null, past = [], W = 0, X = 0, C = 0, T = 0
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.tags && ROOMS.includes(s.room)) S = { ...S, ...s, tags: Object.fromEntries(Object.entries(s.tags).filter(([k, v]) => /^[0-8],[0-8]$/.test(k) && ROOMS.includes(v))) } } catch { /* first visit */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode */ } }, snap = () => { past.push(JSON.stringify(S)); if (past.length > 60) past.shift(); $('undo').disabled = false }
const zone = (r, c) => zoneOf(r, c, north), at = (c) => X + (c + 0.5) * C
$('disclaimer').textContent = DISCLAIMER

// Drafting practice: a room too small for its name carries letters that the list spells out.
const CODE = { living: 'L', kitchen: 'K', dining: 'D', bedroom: 'B', 'master bedroom': 'MB', prayer: 'P', study: 'S', office: 'O', toilet: 'T', staircase: 'ST', store: 'SR', 'water storage': 'W', 'open court': 'C' }, code = (f) => CODE[f] || f[0].toUpperCase()
const TEX = { recommended: 'w-1', mixed: 'k-xps', avoided: 'k-hatch' }

// ---- the grid ------------------------------------------------------------------------------------------------------------------
let layer = {}
function frame() {
  W = Math.max(300, Math.floor($('grid').parentNode.clientWidth) || 800); const small = W < 560, M = small ? 44 : 92; T = small ? 11 : 16; C = (W - 2 * M) / 9; X = M
  const s = $('grid'), S9 = C * 9; s.replaceChildren(); for (const [k, v] of Object.entries({ viewBox: `0 0 ${W} ${W}`, width: W, height: W })) s.setAttribute(k, v); layer = {}
  layer.img = svg('g', {}, s); layer.cells = svg('g', { class: 'vs-cells' }, s); let d = ''; for (let i = 1; i < 9; i++) d += `M${X + i * C},${X}v${S9}M${X},${X + i * C}h${S9}`; svg('path', { d, class: 'dm' }, s); svg('rect', { x: X + 3 * C, y: X + 3 * C, width: 3 * C, height: 3 * C, class: 'out0' }, s)
  layer.names = svg('g', {}, s); layer.rooms = svg('g', { class: 'vs-tags' }, s); layer.doors = svg('g', {}, s); svg('rect', { x: X, y: X, width: S9, height: S9, class: 'vs-hand' }, s); layer.cur = svg('rect', { width: C, height: C, class: 'pane2 vs-cur' }, s)
}
function draw() {
  layer.img.replaceChildren(); if (img) svg('image', { href: img, x: X, y: X, width: C * 9, height: C * 9, preserveAspectRatio: 'xMidYMid meet', opacity: Number($('fade').value) / 100 }, layer.img)
  layer.cells.replaceChildren(); layer.cells.classList.toggle('over', !!img); const by = {}
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const t = S.tags[`${r},${c}`], j = read(t || S.room, r, c, north).v, k = `${t ? 'set' : 'try'} ${j}`; by[k] = (by[k] || '') + `M${(X + c * C).toFixed(1)},${(X + r * C).toFixed(1)}h${C.toFixed(1)}v${C.toFixed(1)}h${(-C).toFixed(1)}Z` }
  for (const [k, d] of Object.entries(by)) { const [how, j] = k.split(' '); if (how === 'set' || TEX[j]) svg('path', { d, class: `vs-${how}`, fill: TEX[j] ? `url(#${TEX[j]})` : 'var(--paper)' }, layer.cells) }
  // the eight directions, turned with north
  layer.names.replaceChildren(); const small = W < 560; for (const [i, id] of ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].entries()) {
    const a = (i * 45 + north) * Math.PI / 180, z = data.zones8.find((q) => q.id === id), k = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), R = W / 2 - (small ? 13 : 27), x = W / 2 + Math.sin(a) * R * k, y = W / 2 - Math.cos(a) * R * k, turn = Math.abs(Math.sin(a)) > 0.93 && !small ? (Math.sin(a) > 0 ? 90 : -90) : 0, g = svg('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})${turn ? ` rotate(${turn})` : ''}` }, layer.names)
    const edge = !turn && !small && Math.abs(Math.sin(a)) > 0.55; letter(g, edge ? Math.sign(Math.sin(a)) * 26 : 0, 7, small ? id : `${id}  ${z.name}`, { at: edge ? (Math.sin(a) > 0 ? 'end' : 'start') : 'middle', c: id === 'N' ? 'm' : '' })
    if (id === 'N') { const h = (small ? 13 : 20) + 0, v = [Math.sin(a), -Math.cos(a)], q = [W / 2 + v[0] * (R - h) * k, W / 2 + v[1] * (R - h) * k], n = [-v[1], v[0]], e = (f, m) => `${(q[0] + v[0] * f + n[0] * m).toFixed(1)},${(q[1] + v[1] * f + n[1] * m).toFixed(1)}`; svg('path', { d: `M${e(7, 0)}L${e(-6, 5.5)}L${e(-6, -5.5)}Z`, class: 'ink' }, layer.names) }
  }
  doors(); rooms(); cursor()
}
/** The wall round the plan in 32 padas: solid, dotted where the tradition favours a door, opened where the door is. */
function doors() {
  layer.doors.replaceChildren(); const S9 = C * 9; svg('path', { d: `M${X - T},${X - T}h${S9 + 2 * T}v${S9 + 2 * T}h${-S9 - 2 * T}ZM${X},${X}v${S9}h${S9}v${-S9}Z`, class: 'ground' }, layer.doors) // a corner pada has a wall on two sides and is a door on one
  for (const e of EDGE) {
    const { row, col, face } = edgeCell(e.side, e.index, north), v = [[0, -1], [1, 0], [0, 1], [-1, 0]][face], n = [-v[1], v[0]], q = entrance(e.side, e.index), on = S.ent && S.ent.side === e.side && S.ent.index === e.index, o = [at(col) + v[0] * C / 2, at(row) + v[1] * C / 2], P = (out, along) => `${(o[0] + v[0] * out + n[0] * along).toFixed(1)},${(o[1] + v[1] * out + n[1] * along).toFixed(1)}`, h = C / 2, box = (a, b, w = h) => `M${P(a, -w)}L${P(b, -w)}L${P(b, w)}L${P(a, w)}Z`
    const g = svg('g', { class: `vs-door${on ? ' on' : ''}${q.favoured ? ' good' : ''}`, 'data-door': `${e.side}${e.index}` }, layer.doors)
    if (on) { const w = h * 0.72, L = 2 * w; svg('path', { d: box(-1, T + 1), class: 'room' }, g); svg('path', { d: `M${P(0, -h)}L${P(T, -h)}L${P(T, -w)}L${P(0, -w)}ZM${P(0, h)}L${P(T, h)}L${P(T, w)}L${P(0, w)}Z`, class: 'ground' }, g); svg('path', { d: `M${P(0, -w)}L${P(-L, -w)}A${L},${L} 0 0 1 ${P(0, w)}`, class: 'edge' }, g); svg('path', { d: `M${P(0, -w)}L${P(-L, -w)}`, class: 'violet3' }, g); svg('path', { d: `M${P(T + 3, 0)}L${P(T + 15, -8)}L${P(T + 15, 8)}Z`, class: 'violet' }, g) } else svg('path', { d: box(0, T), class: 'd' }, g)
    svg('path', { d: box(-2, T + (W < 560 ? 26 : 16)), class: 'hit' }, g); svg('title', {}, g, `Entrance on ${q.pada}, ${e.side}${e.index}`)
  }
}
/** Each run of touching cells with the same room carries its name once, in the middle. */
function groups() {
  const seen = new Set(), out = []
  for (const k of Object.keys(S.tags)) { if (seen.has(k)) continue; const f = S.tags[k], list = [], todo = [k]; seen.add(k); while (todo.length) { const [r, c] = todo.pop().split(',').map(Number); list.push([r, c]); for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) { const q = `${a},${b}`; if (S.tags[q] === f && !seen.has(q)) { seen.add(q); todo.push(q) } } } out.push({ f, list }) }
  return out
}
function rooms() {
  layer.rooms.replaceChildren(); const pen = Math.max(3.4, C * 0.1)
  for (const { f, list } of groups()) {
    const has = new Set(list.map((q) => q.join())); let d = ''; for (const [r, c] of list) { const x = X + c * C, y = X + r * C, p = pen / 2; if (!has.has(`${r - 1},${c}`)) d += `M${x - p},${y}h${C + pen}`; if (!has.has(`${r + 1},${c}`)) d += `M${x - p},${y + C}h${C + pen}`; if (!has.has(`${r},${c - 1}`)) d += `M${x},${y - p}v${C + pen}`; if (!has.has(`${r},${c + 1}`)) d += `M${x + C},${y - p}v${C + pen}` }
    svg('path', { d, class: `vs-wall${f === S.room ? ' held' : ''}`, 'stroke-width': pen }, layer.rooms)
  }
  for (const { f, list } of groups()) {
    // the name once, on the longest row nearest the middle; letters where it won't fit
    const my = list.reduce((s, q) => s + q[0], 0) / list.length, runs = []; for (const r of new Set(list.map((q) => q[0]))) { const cs = list.filter((q) => q[0] === r).map((q) => q[1]).sort((a, b) => a - b); let i = 0; while (i < cs.length) { let j = i; while (cs[j + 1] === cs[j] + 1) j++; runs.push({ r, a: cs[i], b: cs[j] }); i = j + 1 } }
    const run = runs.sort((p, q) => (q.b - q.a) - (p.b - p.a) || Math.abs(p.r - my) - Math.abs(q.r - my))[0], wide = (run.b - run.a + 1) * C - 12, w = f.split(' '), fit = (t) => t.length * 9.4 <= wide, lines = fit(f) ? [f] : w.length > 1 && C > 46 && w.every(fit) ? w : [code(f)]
    lines.forEach((t, i) => letter(layer.rooms, X + ((run.a + run.b + 1) / 2) * C, at(run.r) + 6 + (i - (lines.length - 1) / 2) * 17, t, { at: 'middle', halo: true, c: lines[0] === code(f) && f !== lines[0] ? 'm' : '' }))
  }
}
function cursor() { layer.cur.setAttribute('x', X + cur.c * C); layer.cur.setAttribute('y', X + cur.r * C); const z = zone(cur.r, cur.c), q = z.zone8 || data.center, t = S.tags[`${cur.r},${cur.c}`]; $('here').textContent = `${zoneName(z)}${q.element ? `, ${q.element}` : ''}.${t ? ` ${cap(t)} here.` : ''} The tradition places ${list(q.recommend)} here, and keeps out ${list(q.avoid)}.` }
const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0])

// ---- painting --------------------------------------------------------------------------------------------------------------------
const paint = (r, c, on) => { const k = `${r},${c}`; if (on ? S.tags[k] === S.room : !S.tags[k]) return false; if (on) S.tags[k] = S.room; else delete S.tags[k]; return true }
{ const s = $('grid'); let on = null, last = null, wait = null
  const xy = (e) => { const b = s.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * W] }, over = (e) => { const [x, y] = xy(e), c = Math.floor((x - X) / C), r = Math.floor((y - X) / C); return r >= 0 && r < 9 && c >= 0 && c < 9 ? { r, c } : null }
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
  const box = $('rooms'); box.replaceChildren(); ROOMS.forEach((f, i) => { const b = el('button', 'vs-room', box), n = Object.values(S.tags).filter((t) => t === f).length; b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(f === S.room)); b.tabIndex = f === S.room ? 0 : -1; const k = el('i', '', b, code(f)); k.setAttribute('aria-hidden', 'true'); write(el('span', '', b), f); const q = el('small', '', b, n || ''); if (n) q.title = `${n} ${n === 1 ? 'pada' : 'padas'}`; b.addEventListener('click', () => take(f)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); take(ROOMS[(i + d + ROOMS.length) % ROOMS.length]); box.querySelector('[aria-checked=true]').focus() } }) })
}
const take = (f) => { S.room = f; palette(); draw(); keep() }
const askBase = $('ask').getAttribute('href').split('?')[0]
function report() {
  palette(); const seen = new Map()
  const each = Object.entries(S.tags).map(([k, f]) => ({ f, ...read(f, ...k.split(',').map(Number), north) })); for (const q of each) if (!seen.has(q.text)) seen.set(q.text, { t: q.text, j: q.v })
  const e = S.ent && entrance(S.ent.side, S.ent.index), rank = { avoided: 0, mixed: 1, recommended: 2, neutral: 3 }, all = [...seen.values()].sort((a, b) => rank[a.j] - rank[b.j]), ul = $('report'), rooms = [...new Set(Object.values(S.tags))]; ul.replaceChildren()
  if (e) all.unshift({ t: e.text, j: e.favoured ? 'recommended' : 'neutral' })
  for (const { t, j } of all) { const li = el('li', '', ul), s = svg('svg', { viewBox: '0 0 44 22', width: 44, height: 22, 'aria-hidden': 'true' }, li); svg('rect', { x: 0.8, y: 0.8, width: 42.4, height: 20.4, fill: TEX[j] ? `url(#${TEX[j]})` : 'var(--paper)', class: 'bit' }, s); el('span', '', li, t) }
  const parts = each, out = [...new Set(each.filter((q) => q.v === 'avoided').map((q) => q.f))]
  $('sum').textContent = !rooms.length ? `With the ${S.room} in hand, the dotted padas are where the tradition places it, and the hatched ones are where it keeps it out.` : `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} over ${parts.length} ${parts.length === 1 ? 'cell' : 'cells'}. ${out.length ? `The tradition would move the ${list(out)}.` : 'None stands where the tradition keeps it out.'}`
  $('ask').href = `${askBase}?plan=${encodeURIComponent(JSON.stringify({ tool: 'vaastu', northDeg: north, tags: Object.entries(S.tags), entrance: S.ent }))}`; $('clear').disabled = !rooms.length && !S.ent
}
$('undo').disabled = true; $('undo').addEventListener('click', () => { if (!past.length) return; S = JSON.parse(past.pop()); $('undo').disabled = !past.length; draw(); report(); keep() })
$('clear').addEventListener('click', () => { snap(); S.tags = {}; S.ent = null; draw(); report(); keep() })
$('north').addEventListener('input', () => { north = Number($('north').value); draw(); report() }); $('north').addEventListener('change', () => setSite({ northDeg: north }))
$('planfile').addEventListener('change', () => { const f = $('planfile').files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { img = r.result; $('fadeRow').hidden = false; $('fade').cf?.redraw(); write($('fileSay'), 'Change the plan underneath'); draw() }; r.readAsDataURL(f) }) // read in this browser; never sent
$('fade').addEventListener('input', () => layer.img.firstElementChild?.setAttribute('opacity', Number($('fade').value) / 100))
$('print').addEventListener('click', () => print()); $('svgOut').addEventListener('click', () => saveSvg($('grid'), 'vastu-grid.svg'))
put('north', north); frame(); draw(); report()
let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => { if (Math.abs(($('grid').parentNode.clientWidth || W) - W) > 2) { frame(); draw() } }, 120) }).observe($('grid').parentNode)
