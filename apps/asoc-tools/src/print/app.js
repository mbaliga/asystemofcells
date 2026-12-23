// Print: models on a plate, the settings that matter, and the sliced layers. The engine is behind engine.js.
import { Stage, getGL } from './stage.js'
import { grams } from './gcode.js'
import { rail, scrub, flat } from './parts.js'
import * as G from './glyphs.js'
import { slice, PROOF, SOURCE } from './engine.js'
import { parseModel, ParseError } from '../../../asoc-com/src/scripts/prints/parse.js'
import { cellVase } from './sample.js'
import { bbox, rotateZ, scaled, layFlat } from '../../../asoc-com/src/scripts/prints/place.js'

const $ = (id) => document.getElementById(id), root = $('pr')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = { get(k) { try { return JSON.parse(localStorage.getItem('asoc-print:' + k)) } catch { return null } }, set(k, v) { try { localStorage.setItem('asoc-print:' + k, JSON.stringify(v)) } catch { /* private window */ } } }
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'html' ? n.innerHTML = v : k in n ? n[k] = v : n.setAttribute(k, v); n.append(...kids); return n }

// ---- what can be chosen ----
const MATERIALS = [
  { id: 'PLA', nozzle: 220, bed: 60, density: 1.24, say: 'Easy to print. Softens near 60 °C.' },
  { id: 'PETG', nozzle: 245, bed: 75, density: 1.27, say: 'Tougher than PLA, and fine outdoors.' },
  { id: 'TPU', nozzle: 225, bed: 45, density: 1.21, say: 'Bends like rubber. Prints slowly.' },
  { id: 'ABS', nozzle: 255, bed: 95, density: 1.04, say: 'Takes heat. Wants a closed printer and fresh air in the room.' },
  { id: 'ASA', nozzle: 255, bed: 95, density: 1.07, say: 'Like ABS, and holds up in the sun.' },
]
const COLOURS = [['Bone', '#eceef0'], ['Graphite', '#4a5058'], ['Moss', '#7d9b6a'], ['Clay', '#c4775a'], ['Marigold', '#e3a93c'], ['Sky', '#7ba7cf'], ['Violet', '#8e7bff'], ['Rose', '#d58aa0']]
const PATTERNS = [['gyroid', 'Gyroid', 'Even strength in every direction.'], ['grid', 'Grid', 'Quick and simple.'], ['honeycomb', 'Honeycomb', 'Strong for its weight, slower.'], ['triangles', 'Triangles', 'Stiff when pushed from the side.'], ['lines', 'Lines', 'Fastest, for things that carry no load.']]
const S = { printer: 'Bambu Lab A1 mini', nozzle: 0.4, material: 'PLA', colour: '#eceef0', temp: 220, bed: 60, layer: 0.2, walls: 2, infill: 15, pattern: 'gyroid', supports: 'auto', angle: 30, brim: 0, dark: null, coded: false, ...store.get('settings') }
const keep = () => store.set('settings', S)

// ---- printers ----
let PRINTERS = []
const MAKER = { BBL: 'Bambu Lab', Custom: 'Any other printer', Ratrig: 'RatRig', Qidi: 'QIDI', 'Wanhao France': 'Wanhao' }
function readPrinter([maker, name, bed, height, nozzles, kind]) {
  const round = bed[0] === 'o'
  const outline = round ? Array.from({ length: 64 }, (_, i) => [bed[1] + bed[3] * Math.cos(i / 32 * Math.PI), bed[2] + bed[3] * Math.sin(i / 32 * Math.PI)]) : Array.isArray(bed[0]) ? bed : [[bed[0], bed[1]], [bed[2], bed[1]], [bed[2], bed[3]], [bed[0], bed[3]]]
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1])
  return { maker: MAKER[maker] || maker, name, bed: outline, round, height, nozzles, size: [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)], kind: name === 'Bambu Lab A1 mini' ? 'cantilever' : { c: 'corexy', d: 'delta', i: 'i3', u: 'plain' }[kind] }
}
const printer = () => PRINTERS.find((p) => p.name === S.printer) || PRINTERS[0]
const dims = (p) => p.round ? `${Math.round(p.size[0])} mm round, ${Math.round(p.height)} high` : `${Math.round(p.size[0])} × ${Math.round(p.size[1])} × ${Math.round(p.height)} mm`

// ---- the stage ----
const canvas = $('prStage'), flatC = $('prFlat'), gl = getGL(canvas)
const plates = [{ models: [], path: null, order: Infinity, layer: 0 }]
let at = 0, stage = null, selected = null, view = 'place', open = null
const plate = () => plates[at]
const isDark = () => S.dark ?? (document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : null) ?? matchMedia('(prefers-color-scheme: dark)').matches
if (gl) stage = new Stage(gl, { dark: isDark() }); else { canvas.hidden = true; flatC.hidden = false }

let raf = 0
const paint = () => { if (!raf) raf = requestAnimationFrame(tick) }
function tick(t) { raf = 0; if (stage) { if (stage.render(t)) paint() } else drawFlat() }
let flatMap = null
function drawFlat() {
  const dark = isDark(), p = plate()
  flatMap = flat(flatC, { bed: printer().bed, models: p.models, selected, colour: S.colour, accent: '#7867e6', path: view === 'layers' && p.path, layer: p.layer, order: p.order,
    look: dark ? { bed: '#1a1d21', line: '#4b535d', out: '#3a4149' } : { bed: '#e3e7ea', line: '#a9b1ba', out: '#aab2ba' }, tint: dark ? ['#e4e7eb', '#a5adb7', '#8f98a3', '#7d8792', '#8f98a3', '#e4e7eb', '#8f98a3', '#a5adb7', '#a79cff', '#6e7782', '#a5adb7', '#a79cff', '#a5adb7'] : ['#30353b', '#69727d', '#7b848f', '#8f98a3', '#7b848f', '#4a5058', '#7b848f', '#69727d', '#8e7bff', '#a9b1ba', '#69727d', '#8e7bff', '#69727d'] })
}
function size() {
  const w = root.clientWidth, h = root.clientHeight, r = Math.min(devicePixelRatio || 1, 2), phone = w <= 760
  if (stage) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); stage.pad = phone ? [0.21, 0.03, 0.34, 0.03] : [0.12, 0.08, 0.26, 0.08]; stage.resize(w, h, r); if (gl.isContextLost()) return; stage.render(performance.now()) }
  paint()
}
const sync = () => { if (stage) stage.setLayer(view === 'layers' ? plate().layer : null, plate().order); paint() }

// ---- models ----
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
function hullOf(pos) { // the footprint, as a convex outline
  const seen = new Map(); for (let i = 0; i < pos.length; i += 3) { const k = Math.round(pos[i] * 4); const q = seen.get(k); if (!q) seen.set(k, [pos[i], pos[i + 1], pos[i], pos[i + 1]]); else { if (pos[i + 1] < q[1]) { q[0] = pos[i]; q[1] = pos[i + 1] } if (pos[i + 1] > q[3]) { q[2] = pos[i]; q[3] = pos[i + 1] } } }
  const p = [...seen.values()].flatMap((q) => [[q[0], q[1]], [q[2], q[3]]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) } h.pop(); return h }
  return [...half(p), ...half([...p].reverse())]
}
function settle(pos) { const b = bbox(pos), o = new Float32Array(pos.length), cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2; for (let i = 0; i < pos.length; i += 3) { o[i] = pos[i] - cx; o[i + 1] = pos[i + 1] - cy; o[i + 2] = pos[i + 2] - b.min[2] } return o }
const within = (m) => { const p = printer(), B = p.bed; if (m.box.max[2] > p.height + 0.01) return false; return m.hull.every(([x, y]) => { for (let i = 0; i < B.length; i++) if (cross(B[i], B[(i + 1) % B.length], [x + m.x, y + m.y]) < -0.02) return false; return true }) }
function shape(m, pos) { m.pos = settle(pos); m.box = bbox(m.pos); m.hull = hullOf(m.pos); if (stage && m.gpu) { stage.reshape(m.gpu, m.pos); m.gpu.box = m.box } }
function place(m) { m.inside = within(m); if (m.gpu) { m.gpu.x = m.x; m.gpu.y = m.y; m.gpu.inside = m.inside; if (reduce) m.gpu.lit = +m.inside; stage.dirty = true } stale() }
function add(name, pos, scale = 100) {
  const m = { name, base: pos, scale, x: 0, y: 0 }; shape(m, pos); [m.x, m.y] = freeSpot(m)
  if (stage) m.gpu = stage.addModel({ pos: m.pos, box: m.box, x: m.x, y: m.y })
  plate().models.push(m); selected = m; place(m); refresh(); return m
}
function freeSpot(m) { // nearest free place to the middle of the plate
  const p = printer(), xs = p.bed.map((q) => q[0]), ys = p.bed.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, gap = 4
  const hits = (x, y) => plate().models.some((o) => x + m.box.min[0] - gap < o.x + o.box.max[0] && x + m.box.max[0] + gap > o.x + o.box.min[0] && y + m.box.min[1] - gap < o.y + o.box.max[1] && y + m.box.max[1] + gap > o.y + o.box.min[1])
  let best = null
  for (let r = 0; r <= Math.max(...p.size); r += 6) { for (let k = 0; k < (r ? 24 : 1); k++) { const a = k / 24 * 2 * Math.PI, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (hits(x, y)) continue; if (within({ ...m, x, y })) return [x, y]; best ??= [x, y] } }
  return best || [cx, cy]
}
function drop(m) { const l = plate().models; l.splice(l.indexOf(m), 1); if (m.gpu) stage.removeModel(m.gpu); selected = l[l.length - 1] || null; stale(); refresh() }
const reform = (m, f) => { m.base = f(m.base); shape(m, scaled(m.base, m.scale / 100)); place(m); refresh() }
function stale() { const p = plate(); if (p.path) { p.path = null; p.gcode = null; if (stage) stage.setPath(null) } if (view === 'layers') setView('place'); paint() }

async function openFiles(files) {
  for (const f of files) {
    say(`Reading ${f.name}`)
    try { const { pos } = await parseModel(await f.arrayBuffer(), f.name); if (plate().sample) { plate().sample = false; for (const m of [...plate().models]) drop(m) } add(f.name.replace(/\.[^.]+$/, ''), pos); if (stage) stage.frame(reduce) } catch (e) { say(e instanceof ParseError ? e.message : 'That file could not be read.'); return }
  }
}

// ---- words on the page ----
let note = ''
const say = (t) => { note = t; facts() }
const mins = (s) => s >= 5400 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`
function facts() {
  const m = selected, f = $('prFacts')
  $('prName').textContent = m ? m.name : 'Print'
  if (note) { f.textContent = note; note = ''; return }
  if (!m) { f.textContent = 'Drop an STL, 3MF or OBJ on the plate.'; return }
  const d = m.box.size.map((v) => v.toFixed(v < 100 ? 1 : 0)).join(' × ') + ' mm', big = Math.max(...m.box.size)
  f.textContent = m.inside ? d : `${d}, outside the printable volume`
  if (big < 4) f.textContent += '. Very small: the file may be in inches or metres.'
}
function refresh() {
  facts(); const has = !!selected
  for (const id of ['prFlatten', 'prTurn', 'prCopy', 'prRemove']) $(id).hidden = !has || view !== 'place'
  document.querySelector('.pr-num').hidden = !has || view !== 'place'; document.querySelector('.pr-open').hidden = view !== 'place'
  if (has && document.activeElement !== $('prScale')) $('prScale').value = Math.round(selected.scale)
  $('prGo').querySelector('span').textContent = view === 'layers' ? 'Download' : 'Slice'
  $('prGo').disabled = view === 'place' && (!plate().models.length || plate().models.some((m) => !m.inside))
  drawPlates(); drawStrip(); paint()
}
function drawPlates() {
  const n = $('prPlates'); n.replaceChildren()
  if (plates.length > 1) plates.forEach((_, i) => n.append(el('button', { type: 'button', textContent: `Plate ${i + 1}`, onclick: () => goPlate(i), ...(i === at ? { 'aria-current': 'true' } : {}) })))
  if (plate().models.length && plates.length < 9 && view === 'place') n.append(el('button', { type: 'button', textContent: '+ Plate', onclick: () => { plates.push({ models: [], path: null, order: Infinity, layer: 0 }); if (stage) stage.addPlate(); goPlate(plates.length - 1) } }))
}
function goPlate(i) { if (i === at) return; at = i; selected = plate().models[0] || null; if (stage) { stage.goPlate(i); if (reduce) stage.swap = null } setView(plate().path ? 'layers' : 'place') }

// ---- the settings strip ----
const STRIP = [
  { id: 'printer', glyph: () => G.volume(printer()), value: () => printer().name.replace('Bambu Lab ', ''), label: 'Printer' },
  { id: 'material', glyph: () => G.spool(S.colour), value: () => S.material, label: () => `${S.temp} °C` },
  { id: 'layer', glyph: () => G.layers(S.layer), value: () => `${S.layer} mm`, label: 'Layer' },
  { id: 'walls', glyph: () => G.walls(S.walls), value: () => String(S.walls), label: 'Walls' },
  { id: 'infill', glyph: () => G.infill(S.pattern, S.infill), value: () => `${S.infill}%`, label: () => PATTERNS.find((p) => p[0] === S.pattern)[1] },
  { id: 'supports', glyph: () => G.supports(S.supports), value: () => ({ none: 'None', auto: 'Where needed', tree: 'Tree' })[S.supports], label: 'Supports' },
  { id: 'brim', glyph: () => G.brim(S.brim), value: () => S.brim ? `${S.brim} mm` : 'None', label: 'Brim' },
]
const call = (v) => typeof v === 'function' ? v() : v
function drawStrip() {
  const n = $('prStrip'); n.hidden = view !== 'place'
  if (!n.children.length) for (const s of STRIP) n.append(el('button', { type: 'button', 'data-id': s.id, onclick: () => tray(open === s.id ? null : s.id) }))
  STRIP.forEach((s, i) => { const b = n.children[i], h = `${s.glyph()}<b></b><span></span>`; b.innerHTML = h; b.querySelector('b').textContent = s.value(); b.querySelector('span').textContent = call(s.label); b.setAttribute('aria-label', `${call(s.label)}: ${s.value()}`); b.setAttribute('aria-expanded', String(open === s.id)) })
}
const change = (k, v) => {
  S[k] = v
  if (k === 'material') { const m = MATERIALS.find((q) => q.id === v); S.temp = m.nozzle; S.bed = m.bed; for (const q of ['temp', 'bed']) if ($('prn-' + q)) $('prn-' + q).value = S[q] }
  keep(); stale(); drawStrip(); const h = $('prTray').querySelector('[data-say]'); if (h && TRAY[open]?.say) h.textContent = TRAY[open].say() }
// Numbers and sliders are the site's shared cell fields (/kit/cells-field.js): press and drag sideways, or click and type.
const num = (label, key, min, max, step, unit) => el('label', {}, el('span', { className: 'cf-l', textContent: label }), el('input', { type: 'number', min, max, step, value: S[key], 'data-scrub': '', id: 'prn-' + key, oninput: (e) => { const v = +e.target.value; if (e.target.value !== '' && v >= min && v <= max) change(key, v) }, onchange: (e) => { e.target.value = S[key] } }), unit)
const cells = (label, key, opts) => { const g = el('div', { className: 'cseg', 'aria-label': label, role: 'group' }); for (const [v, t] of opts) g.append(el('button', { type: 'button', textContent: t, className: S[key] === v ? 'active' : '', onclick: (e) => { for (const b of g.children) b.className = ''; e.currentTarget.className = 'active'; change(key, v) } })); return g }
const slide = (key, { min, max, step, unit, label, count }) => { const i = el('input', { type: 'range', min, max, step, 'data-cells': count ? 'count' : '', 'data-unit': unit, id: 'prs-' + key }); i.value = S[key]; i.oninput = () => change(key, +i.value); return el('label', { className: 'cf' }, el('span', { className: 'cf-l', textContent: label }), i) }
const TRAY = {
  material: { title: 'Material', say: () => MATERIALS.find((m) => m.id === S.material).say, body: () => [
    cells('Material', 'material', MATERIALS.map((m) => [m.id, m.id])),
    el('div', { className: 'pr-dots', role: 'group', 'aria-label': 'Colour' }, ...COLOURS.map(([n, c]) => el('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(c === S.colour), html: `<i style="--c:${c}"></i>`, onclick: (e) => { for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', 'false'); e.currentTarget.setAttribute('aria-pressed', 'true'); S.colour = c; keep(); colour(); drawStrip() } }))),
    el('div', { className: 'fields' }, num('Nozzle', 'temp', 150, 320, 5, '°C'), num('Plate', 'bed', 0, 120, 5, '°C'))] },
  layer: { title: 'Layer height', say: () => S.layer <= 0.12 ? 'Fine detail, and the longest print.' : S.layer <= 0.2 ? 'A good balance for most things.' : 'Quick, with layers you can see.', body: () => [slide('layer', { min: +(S.nozzle * 0.2).toFixed(2), max: +(S.nozzle * 0.7).toFixed(2), step: 0.02, unit: 'mm', label: 'Layer height' })] },
  walls: { title: 'Walls', say: () => `${S.walls} ${S.walls === 1 ? 'line' : 'lines'} around every layer, about ${(S.walls * S.nozzle * 1.08).toFixed(1)} mm thick.`, body: () => [slide('walls', { min: 1, max: 10, step: 1, unit: '', label: 'Lines around each layer', count: true })] },
  infill: { title: 'Infill', say: () => PATTERNS.find((p) => p[0] === S.pattern)[2], body: () => [cells('Pattern', 'pattern', PATTERNS.map((p) => [p[0], p[1]])), slide('infill', { min: 0, max: 100, step: 1, unit: '%', label: 'How full the inside is' })] },
  supports: { title: 'Supports', say: () => ({ none: 'Nothing holds up the overhangs.', auto: `Under anything flatter than ${S.angle}°.`, tree: 'Branches that touch the part less.' })[S.supports], body: () => [cells('Supports', 'supports', [['none', 'None'], ['auto', 'Where needed'], ['tree', 'Tree']]), el('div', { className: 'fields' }, num('Hold up below', 'angle', 5, 80, 1, '°'))] },
  brim: { title: 'Brim', say: () => S.brim ? 'A thin skirt joined to the part, to keep corners down.' : 'No brim.', body: () => [slide('brim', { min: 0, max: 15, step: 1, unit: 'mm', label: 'Width', count: true })] },
}
function tray(id) {
  if (id === 'printer') { pick(); return }
  open = id; const n = $('prTray'), t = TRAY[id]; n.hidden = !t; n.replaceChildren()
  if (t) n.append(el('h2', { textContent: t.title }), el('p', { className: 'say', 'data-say': '', textContent: t.say() }), ...t.body())
  drawStrip()
}
function colour() { if (stage) { stage.colour = S.colour; stage.dirty = true } paint() }

// ---- the printer list ----
function pick() {
  const d = $('prPick'); $('prSearch').value = ''; list(); d.showModal(); if (matchMedia('(pointer:fine)').matches) $('prSearch').focus()
}
function list() {
  const q = $('prSearch').value.toLowerCase().split(/\s+/).filter(Boolean), hit = PRINTERS.filter((p) => q.every((w) => (p.maker + ' ' + p.name).toLowerCase().includes(w)))
  const by = new Map(); for (const p of hit) { if (!by.has(p.maker)) by.set(p.maker, []); by.get(p.maker).push(p) }
  $('prPickN').textContent = q.length ? `${hit.length} ${hit.length === 1 ? 'printer' : 'printers'}` : `${PRINTERS.length} printers from ${by.size} makers, drawn to one scale`
  const card = (p) => el('li', {}, el('button', { type: 'button', ...(p.name === S.printer ? { 'aria-current': 'true' } : {}), html: `${G.volume(p, { w: 148, h: 112, fit: 108, mm: Math.min(0.145, 104 / ((p.size[0] + p.size[1]) * 0.42 + Math.min(p.height, 700)), 140 / ((p.size[0] + p.size[1]) * 0.866)) })}<b></b><span></span>`, onclick: () => { S.printer = p.name; if (!p.nozzles.includes(S.nozzle)) S.nozzle = p.nozzles.includes(0.4) ? 0.4 : p.nozzles[0]; keep(); usePrinter(); $('prPick').close() } }))
  const frag = document.createDocumentFragment()
  const section = (name, ps) => { const ul = el('ul'); for (const p of ps) { const li = card(p); li.querySelector('b').textContent = p.name; li.querySelector('span').textContent = dims(p); ul.append(li) } frag.append(el('h3', { textContent: name }), ul) }
  if (!q.length) { const used = PRINTERS.find((p) => p.name === S.printer); if (used) section('Yours', [used]) }
  for (const [name, ps] of [...by].sort((a, b) => (b[0] === 'Bambu Lab') - (a[0] === 'Bambu Lab') || (a[0] === 'Any other printer') - (b[0] === 'Any other printer') || a[0].localeCompare(b[0]))) section(name, ps)
  $('prPickList').replaceChildren(frag)
}
function usePrinter() { const p = printer(); if (stage) { stage.setPrinter({ bed: p.bed, height: p.height, kind: p.kind }); } for (const pl of plates) for (const m of pl.models) { if (pl === plate() && pl.models.length === 1) [m.x, m.y] = freeSpot({ ...m, box: m.box }) } for (const m of plate().models) place(m); size(); refresh() }

// ---- slicing and the layers ----
const railC = rail($('prRailC'), (i) => { plate().layer = i; plate().order = Infinity; moves.set(1, true); layerOut(); sync() })
let moves = null, playing = 0
function layerOut() { const p = plate(), l = p.path.layers[p.layer]; $('prLayerOut').innerHTML = `<b>${p.layer + 1}</b>of ${p.path.layers.length}<br>${l.z.toFixed(2)} mm` }
const reader = new Worker(new URL('./path.worker.js', import.meta.url), { type: 'module' })
const read = (gcode, opts = {}) => new Promise((ok, no) => { const id = Math.random(); const on = (e) => { if (e.data.id !== id) return; reader.removeEventListener('message', on); e.data.error ? no(new Error(e.data.error)) : ok(e.data.path) }; reader.addEventListener('message', on); reader.postMessage({ id, gcode, ...opts }) })
async function go() {
  const b = $('prGo'); if (b.dataset.busy) return
  if (view === 'layers') { save(); return }
  tray(null); b.dataset.busy = '1'; b.disabled = true
  const label = b.querySelector('span'), bar = b.querySelector('i'), p = plate()
  try {
    const out = await slice({ printer: printer(), settings: { ...S }, models: p.models.map((m) => ({ name: m.name, pos: m.pos, x: m.x, y: m.y })), sample: !!p.sample }, (k, text) => { bar.style.setProperty('--p', k); label.textContent = text || 'Slicing' })
    p.path = await read(out.gcode); p.gcode = out.gcode; p.report = out.report || {}; p.layer = p.path.layers.length - 1; p.order = Infinity
    if (stage) stage.setPath(p.path); railC.load(p.path); setView('layers')
  } catch (e) { say(e.message) } finally { delete b.dataset.busy; bar.style.setProperty('--p', 0); b.disabled = false; refresh.call(null) ; }
}
function setView(v) {
  view = v; root.dataset.view = v; stop(); const L = v === 'layers', p = plate()
  $('prRail').hidden = !L; $('prRead').hidden = !L; $('prBack').hidden = !L
  if (L) { tray(null); readout(); railC.load(p.path); railC.set(p.layer, true); layerOut() }
  refresh(); sync()
}
function readout() {
  const p = plate(), r = p.report, d = MATERIALS.find((m) => m.id === S.material).density, g = r.grams ?? grams(p.path.used.cm3, d), t = r.seconds ?? p.path.time
  const row = (v, l) => el('div', {}, el('dt', { textContent: l }), el('dd', { textContent: v })), c = el('canvas')
  const play = el('button', { type: 'button', textContent: 'Play', id: 'prPlay', onclick: () => playing ? stop() : start() })
  const tint = el('button', { type: 'button', textContent: S.coded ? 'Greys' : 'Colour by type', onclick: () => { S.coded = !S.coded; keep(); if (stage) { stage.coded = S.coded; stage.dirty = true } tint.textContent = S.coded ? 'Greys' : 'Colour by type'; paint() } })
  $('prRead').replaceChildren(el('dl', {}, ...(t ? [row(mins(t), 'to print')] : []), row(`${g.toFixed(g < 100 ? 1 : 0)} g`, S.material), row(`${(p.path.used.mm / 1000).toFixed(2)} m`, 'filament')), el('div', { className: 'pr-play' }, play, c, ...(stage ? [tint] : [])), el('p', { className: 'pr-warn', innerHTML: r.warn || PROOF(printer()) }))
  moves = scrub(c, (k) => { const l = p.path.layers[p.layer]; p.order = k >= 1 ? Infinity : k * l.moves; sync() })
}
function start() { const p = plate(); if (p.layer === p.path.layers.length - 1 && p.order === Infinity) { p.layer = 0; railC.set(0, true); layerOut() } let k = p.order === Infinity ? 0 : moves.value, last = performance.now(); $('prPlay').textContent = 'Pause'; const step = (t) => { const dt = Math.min(60, t - last); last = t; k += dt / 900; if (k >= 1) { k = 0; if (p.layer >= p.path.layers.length - 1) { stop(); return } p.layer++; railC.set(p.layer, true); layerOut() } moves.set(k, true); p.order = k * p.path.layers[p.layer].moves; sync(); playing = requestAnimationFrame(step) }; playing = requestAnimationFrame(step) }
function stop() { cancelAnimationFrame(playing); playing = 0; const b = $('prPlay'); if (b) b.textContent = 'Play' }
async function save() {
  const p = plate(), f = p.report.file || { name: `${(p.models[0]?.name || 'print').replace(/[^\w-]+/g, '_')}.gcode`, data: p.gcode, type: 'text/plain' }
  if (window.PRINT_PREVIEW) { say(window.PRINT_PREVIEW.download); return }
  const a = el('a', { href: URL.createObjectURL(new Blob([f.data], { type: f.type })), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

// ---- hands on the stage ----
const touch = new Map(); let grab = null, pinch = null, tapAt = null
const local = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
const pickAt = (x, y) => stage ? plate().models.find((m) => m.gpu === stage.pick(x, y)) : flatMap && plate().models.find((m) => { const px = (x - flatMap.ox) / flatMap.k - m.x, py = (flatMap.oy - y) / flatMap.k - m.y; return px > m.box.min[0] && px < m.box.max[0] && py > m.box.min[1] && py < m.box.max[1] })
const groundAt = (x, y) => stage ? stage.ground(x, y) : [(x - flatMap.ox) / flatMap.k, (flatMap.oy - y) / flatMap.k]
for (const c of [canvas, flatC]) {
  c.addEventListener('pointerdown', (e) => {
    const [x, y] = local(e); c.setPointerCapture(e.pointerId); touch.set(e.pointerId, [x, y]); tapAt = [x, y]
    if (touch.size === 1 && view === 'place') { const m = pickAt(x, y); if (m) { const g = groundAt(x, y); selected = m; grab = g && { m, dx: m.x - g[0], dy: m.y - g[1] }; refresh() } }
    if (touch.size === 2) { grab = null; pinch = null }
  })
  c.addEventListener('pointermove', (e) => {
    const [x, y] = local(e), was = touch.get(e.pointerId)
    if (!was) { c.classList.toggle('is-on-model', view === 'place' && !!pickAt(x, y)); return }
    touch.set(e.pointerId, [x, y]); const dx = x - was[0], dy = y - was[1]
    if (touch.size === 2) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (pinch && stage) { stage.zoom(pinch.d / d); stage.pan(-(mx - pinch.mx), -(my - pinch.my)) } pinch = { d, mx, my } }
    else if (grab) { if (Math.hypot(x - tapAt[0], y - tapAt[1]) < 4 && !grab.on) return; grab.on = true; const g = groundAt(x, y); if (g) { grab.m.x = g[0] + grab.dx; grab.m.y = g[1] + grab.dy; place(grab.m); facts() } }
    else if (stage) { if (e.buttons & 6 || e.shiftKey) stage.pan(-dx, -dy); else stage.orbit(dx, dy) }
    paint()
  })
  const up = (e) => { touch.delete(e.pointerId); pinch = null; if (grab && !touch.size) { grab = null; refresh() } }
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', (e) => e.preventDefault())
  c.addEventListener('wheel', (e) => { if (!stage) return; stage.zoom(Math.exp(clampW(e.deltaY) * 0.0016)); paint(); e.preventDefault() }, { passive: false })
  c.addEventListener('dblclick', () => { if (stage) { stage.frame(reduce); paint() } })
  c.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (d && view === 'place' && selected && !e.altKey) { const s = e.shiftKey ? 10 : 1; selected.x += d[0] * s; selected.y += d[1] * s; place(selected); refresh(); e.preventDefault() } else if (d && stage) { stage.orbit(d[0] * 14, -d[1] * 14); paint(); e.preventDefault() } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected && view === 'place') { drop(selected); e.preventDefault() } else if (e.key === '+' || e.key === '=') { stage?.zoom(0.88); paint() } else if (e.key === '-') { stage?.zoom(1.14); paint() }
  })
}
const clampW = (v) => Math.max(-120, Math.min(120, v))
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); say('The 3D view stopped. Reload the page to bring it back.') })

// ---- buttons ----
$('prGo').innerHTML = '<i></i><span>Slice</span>'
$('prFile').addEventListener('change', (e) => { openFiles([...e.target.files]); e.target.value = '' })
$('prFlatten').onclick = () => selected && reform(selected, layFlat)
$('prTurn').onclick = () => selected && reform(selected, (p) => rotateZ(settle(p), 1))
$('prCopy').onclick = () => { if (!selected) return; const s = selected; add(s.name, s.base, s.scale); shape(selected, scaled(s.base, s.scale / 100)); [selected.x, selected.y] = freeSpotFor(selected); place(selected); refresh() }
const freeSpotFor = (m) => { const l = plate().models, i = l.indexOf(m); l.splice(i, 1); const s = freeSpot(m); l.splice(i, 0, m); return s }
$('prRemove').onclick = () => selected && drop(selected)
$('prScale').addEventListener('input', (e) => { const v = +e.target.value; if (selected && v >= 5 && v <= 1000) { selected.scale = v; shape(selected, scaled(selected.base, v / 100)); place(selected); facts(); $('prGo').disabled = plate().models.some((m) => !m.inside) } })
$('prGo').onclick = go; $('prBack').onclick = () => setView('place')
$('prHome').onclick = () => { if (stage) { stage.frame(reduce); paint() } }
$('prInfo').onclick = (e) => { const a = $('prAbout'); a.hidden = !a.hidden; e.currentTarget.setAttribute('aria-expanded', String(!a.hidden)) }
document.addEventListener('pointerdown', (e) => { if (!$('prAbout').hidden && !e.target.closest('#prAbout,#prInfo')) { $('prAbout').hidden = true; $('prInfo').setAttribute('aria-expanded', 'false') } })
const theme = () => { const d = isDark(); document.documentElement.classList.toggle('pr-dark', d); $('prDark').setAttribute('aria-pressed', String(d)); if (stage) stage.setDark(d); root.classList.toggle('cseg-dark', d); root.classList.toggle('cf-dark', d); if (open) tray(open); railC.draw(); moves?.draw(); paint() }
$('prDark').onclick = () => { S.dark = !isDark(); keep(); theme() }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme)
$('prSearch').addEventListener('input', list); $('prPickClose').onclick = () => $('prPick').close()
for (const ev of ['dragenter', 'dragover']) root.addEventListener(ev, (e) => { e.preventDefault(); root.classList.add('over') })
for (const ev of ['dragleave', 'drop']) root.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'drop' || !root.contains(e.relatedTarget)) root.classList.remove('over') })
root.addEventListener('drop', (e) => openFiles([...e.dataTransfer.files]))

/** printers: rows from printers.json. The page opens with a sample part on the plate; the first model opened replaces it. */
export function boot(printers) {
  PRINTERS = printers.map(readPrinter)
  $('prProof').textContent = PROOF(printer()).replace(/<[^>]+>/g, ''); $('prSource').innerHTML = SOURCE
  if (stage) { stage.colour = S.colour; stage.coded = S.coded }
  theme(); usePrinter()
  add('Cell vase', cellVase()); plate().sample = true
  new ResizeObserver(size).observe(root); refresh()
}
