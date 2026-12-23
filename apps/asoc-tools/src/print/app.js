// SPDX-License-Identifier: AGPL-3.0-or-later
// Print: models on a plate, the settings that matter, and the sliced layers. The engine is behind engine.js.
import { Stage, getGL } from './stage.js'
import { rail, scrub, flat, dims as strings, portrait } from './parts.js'
import * as G from './glyphs.js'
import { slice, stop as stopSlicing, kitFor, fileFor, setBase, PROOF, SOURCE } from './engine.js'
import { SURFACES, surfaceOf, starting, nearest } from './presets.js'
import { parseModel, ParseError } from '../../../asoc-com/src/scripts/prints/parse.js'
import { cellVase } from './sample.js'
import { bbox, rotateZ, scaled, layFlat } from '../../../asoc-com/src/scripts/prints/place.js'

const $ = (id) => document.getElementById(id), root = $('pr')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = { get(k) { try { return JSON.parse(localStorage.getItem('asoc-print:' + k)) } catch { return null } }, set(k, v) { try { localStorage.setItem('asoc-print:' + k, JSON.stringify(v)) } catch { /* private window */ } } }
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) k === 'html' ? n.innerHTML = v : k in n ? n[k] = v : n.setAttribute(k, v); n.append(...kids); return n }

// ---- what can be chosen ----
const ABOUT = {
  PLA: 'Easy to print. Softens near 60 °C.', PETG: 'Tougher than PLA, and fine outdoors.', TPU: 'Bends like rubber. Prints slowly.',
  ABS: 'Takes heat. Wants a closed printer and fresh air in the room.', ASA: 'Like ABS, and holds up in the sun.', PC: 'Very strong and takes heat. Hard to print.',
  PA: 'Nylon: tough and slippery. Must be dried first.', PVA: 'Dissolves in water. For supports.',
}
const COMMON = ['PLA', 'PETG', 'TPU', 'ABS', 'ASA']
const COLOURS = [['Bone', '#eceef0'], ['Graphite', '#4a5058'], ['Moss', '#7d9b6a'], ['Clay', '#c4775a'], ['Marigold', '#e3a93c'], ['Sky', '#7ba7cf'], ['Violet', '#8e7bff'], ['Rose', '#d58aa0']]
const PATTERNS = [['crosshatch', 'Crosshatch', 'Strong all round, and quiet to print.'], ['gyroid', 'Gyroid', 'Even strength in every direction.'], ['grid', 'Grid', 'Quick and simple.'], ['cubic', 'Cubic', 'Strong all round, and light.'], ['honeycomb', 'Honeycomb', 'Strong for its weight, slower.'], ['triangles', 'Triangles', 'Stiff when pushed from the side.'], ['line', 'Lines', 'Fastest, for things that carry no load.'], ['lightning', 'Lightning', 'Only holds up the top. Uses the least.']]
const pattern = (id) => PATTERNS.find((p) => p[0] === id) || [id, id.replace(/^./, (c) => c.toUpperCase()).replace(/-/g, ' '), 'What OrcaSlicer picks for this printer.']
// S is what the person chose; `own` holds only the settings they changed, and everything else follows OrcaSlicer's presets.
const S = { printer: 'Bambu Lab A1 mini', nozzle: '0.4', quality: null, filament: null, surface: null, colour: '#eceef0', dark: null, coded: false, ...store.get('settings2') }
S.own = { ...S.own }
let kit = null, preset = { layer: 0.2, walls: 2, infill: 15, pattern: 'crosshatch', supports: 'none', angle: 30, brim: 'auto', temp: 220, bed: 65, density: 1.24 }
const V = (k) => S.own[k] ?? preset[k]
const quality = () => kit.qualities.find((q) => q.name === S.quality) || kit.defaults.quality
const filament = () => kit.filaments.find((f) => f.name === S.filament) || kit.defaults.filament
const surface = () => (SURFACES[S.surface] ? S.surface : surfaceOf(kit, printer().surface))
const resume = () => { if (kit) preset = starting(kit, quality(), filament(), surface()) }
const keep = () => store.set('settings2', S)

// ---- printers ----
let PRINTERS = []
const MAKER = { BBL: 'Bambu Lab', Custom: 'Any other printer', Ratrig: 'RatRig', Qidi: 'QIDI', 'Wanhao France': 'Wanhao' }
function readPrinter([maker, name, bed, height, presets, kind, surface, modelId]) {
  const round = bed[0] === 'o'
  const outline = round ? Array.from({ length: 64 }, (_, i) => [bed[1] + bed[3] * Math.cos(i / 32 * Math.PI), bed[2] + bed[3] * Math.sin(i / 32 * Math.PI)]) : Array.isArray(bed[0]) ? bed : [[bed[0], bed[1]], [bed[2], bed[1]], [bed[2], bed[3]], [bed[0], bed[3]]]
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1])
  return { id: maker, maker: MAKER[maker] || maker, name, bed: outline, round, height, presets, nozzles: Object.keys(presets), surface, modelId, size: [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)], kind: name === 'Bambu Lab A1 mini' ? 'cantilever' : { c: 'corexy', d: 'delta', i: 'i3', u: 'plain' }[kind] }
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
function tick(t) { raf = 0; if (stage) { stage.chosen = selected?.gpu || null; if (stage.render(t)) paint() } else drawFlat(); measure() }
let flatMap = null
/** The chosen model's size, drawn on the plate. */
function measure() {
  const dark = isDark(), c = { ink: dark ? '#f1f1f6' : '#07070a', paper: dark ? '#0e0e14' : '#ffffff' }, m = view === 'place' && !open && !(stage && stage.swap) ? selected : null
  if (stage) { const e = stage.eye(), v = stage.view.at; strings($('prInk'), { ...c, model: m, to: stage.toScreen(), near: [e[0] - v[0], e[1] - v[1]], up: true }) } else if (flatMap) strings($('prInk'), { ...c, model: m, to: (p) => [flatMap.ox + p[0] * flatMap.k, flatMap.oy - p[1] * flatMap.k], up: false })
}
/** What the words and controls leave free for the plate seen from above: px at the top, at the bottom, and for the layer rail. */
function clear() {
  const w = root.clientWidth, h = root.clientHeight, L = view === 'layers', r = root.getBoundingClientRect(), T = document.querySelector('.pr-title'), under = T.getBoundingClientRect().bottom - r.top + 16, side = Math.max(...[...$('prActs').children].map((e) => e.getBoundingClientRect().right)) - r.left, beside = side + 16 < (w - Math.min(w - 40, h - 380)) / 2
  if (h < 420) return [16, 112, -300]
  return [w <= 760 || !beside ? Math.max(under, L && w <= 760 ? 186 : 96) : 150, w <= 760 ? 290 : 230, L && w <= 760 ? 64 : 0]
}
function drawFlat() {
  const dark = isDark(), p = plate()
  flatMap = flat(flatC, { bed: printer().bed, models: p.models, selected, colour: S.colour, accent: '#7867e6', path: view === 'layers' && p.path, layer: p.layer, order: p.order,
    pad: clear(), look: dark ? { bed: '#191920', ink: '#f1f1f6', grid: '#3a3a46', out: '#4a4a56' } : { bed: '#f3f4f5', ink: '#07070a', grid: '#c9cdd2', out: '#d4d7db' }, tint: dark ? ['#e4e7eb', '#a5adb7', '#8f98a3', '#7d8792', '#8f98a3', '#e4e7eb', '#8f98a3', '#a5adb7', '#a79cff', '#6e7782', '#a5adb7', '#a79cff', '#a5adb7'] : ['#30353b', '#69727d', '#7b848f', '#8f98a3', '#7b848f', '#4a5058', '#7b848f', '#69727d', '#8e7bff', '#a9b1ba', '#69727d', '#8e7bff', '#69727d'] })
}
function size() {
  const w = root.clientWidth, h = root.clientHeight, r = Math.min(devicePixelRatio || 1, 2), phone = w <= 760
  if (stage) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); stage.pad = phone ? [0.24, 0.06, 0.36, 0.1] : h > w ? [0.24, 0.08, 0.25, 0.08] : h < 420 ? [0.06, 0.1, 0.32, 0.3] : [0.1, 0.14, 0.27, 0.14]; stage.resize(w, h, r); if (gl.isContextLost()) return; stage.render(performance.now()) }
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

const bytesOf = (f) => f.arrayBuffer ? f.arrayBuffer() : new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(f) }) // older iPads
async function openFiles(files) {
  if (!files.length) { say('No file came through. Choose it again.'); return }
  for (const f of files) {
    say(`Reading ${f.name}`)
    let data; try { data = await bytesOf(f) } catch { say(`${f.name} could not be read. If it is in iCloud or another cloud folder, download it to this device first.`); return }
    try { const { pos } = await parseModel(data, f.name); if (plate().sample) { plate().sample = false; for (const m of [...plate().models]) drop(m) } add(f.name.replace(/\.[^.]+$/, ''), pos); if (stage) stage.frame(reduce) } catch (e) { say(e instanceof ParseError ? e.message : 'That file could not be read.'); return }
  }
}

// ---- words on the page ----
let note = ''
const say = (t) => { note = t; facts() }
const mins = (s) => s >= 5400 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`
function facts() {
  const m = selected, f = $('prFacts')
  $('prName').textContent = m ? m.name : 'Print'; $('prName').style.setProperty('--n', Math.max(6, $('prName').textContent.length))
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
  { id: 'printer', glyph: () => G.volume(printer()), value: () => printer().name.replace('Bambu Lab ', ''), label: () => `${S.nozzle} mm nozzle` },
  { id: 'material', glyph: () => G.spool(S.colour), value: () => (kit ? filament().type : 'PLA'), label: () => `${V('temp')} °C` },
  { id: 'layer', glyph: () => G.layers(V('layer')), value: () => `${V('layer')} mm`, label: 'Layer' },
  { id: 'walls', glyph: () => G.walls(V('walls')), value: () => String(V('walls')), label: 'Walls' },
  { id: 'infill', glyph: () => G.infill(V('pattern'), V('infill')), value: () => `${V('infill')}%`, label: () => pattern(V('pattern'))[1] },
  { id: 'supports', glyph: () => G.supports(V('supports')), value: () => ({ none: 'None', auto: 'Where needed', tree: 'Tree' })[V('supports')], label: 'Supports' },
  { id: 'brim', glyph: () => G.brim(V('brim') === 'auto' ? 3 : V('brim')), value: () => (V('brim') === 'auto' ? 'Auto' : V('brim') ? `${V('brim')} mm` : 'None'), label: 'Brim' },
]
const call = (v) => typeof v === 'function' ? v() : v
function drawStrip() {
  const n = $('prStrip'); n.hidden = view !== 'place'
  if (!n.children.length) for (const s of STRIP) n.append(el('button', { type: 'button', 'data-id': s.id, onclick: () => tray(open === s.id ? null : s.id) }))
  STRIP.forEach((s, i) => { const b = n.children[i], h = `${s.glyph()}<b></b><span></span>`; b.innerHTML = h; b.querySelector('b').textContent = s.value(); b.querySelector('span').textContent = call(s.label); b.setAttribute('aria-label', s.id === 'material' ? `Material: ${s.value()}, ${call(s.label)}` : s.id === 'printer' ? `Printer: ${s.value()}, ${call(s.label)}` : s.id === 'infill' ? `Infill: ${s.value()}, ${call(s.label)}` : `${call(s.label)}: ${s.value()}`); b.setAttribute('aria-expanded', String(open === s.id)) })
}
const change = (k, v) => {
  if (k === 'layer' && kit) { const q = nearest(kit.qualities, v), same = quality().layer === v; if (!same) S.quality = q.name; resume(); if (quality().layer === v) delete S.own.layer; else S.own.layer = v } else if (v === preset[k]) delete S.own[k]; else S.own[k] = v
  keep(); after()
}
const after = () => { stale(); drawStrip(); const h = $('prTray').querySelector('[data-say]'); if (h && TRAY[open]?.say) h.textContent = TRAY[open].say(); for (const i of $('prTray').querySelectorAll('[data-of]')) if (i !== document.activeElement) i.value = V(i.dataset.of) }
/** A new quality, filament or surface: its own temperatures and layer take over from what was typed. */
const choose = (what, name, clear) => { S[what] = name; for (const k of clear) delete S.own[k]; resume(); keep(); after() }
// Numbers and sliders are the site's shared cell fields (/print/field.js, a copy of /kit/cells-field.js with the plain slider until the kit has it): press and drag sideways, or click and type.
const num = (label, key, min, max, step, unit) => el('label', {}, el('span', { className: 'cf-l', textContent: label }), el('input', { type: 'number', min, max, step, value: V(key), 'data-scrub': '', 'data-of': key, id: 'prn-' + key, oninput: (e) => { const v = +e.target.value; if (e.target.value !== '' && v >= min && v <= max) change(key, v) }, onchange: (e) => { e.target.value = V(key) } }), unit)
const cells = (label, key, opts) => { const g = el('div', { className: 'cseg', 'aria-label': label, role: 'group' }); for (const [v, t] of opts) g.append(el('button', { type: 'button', textContent: t, className: V(key) === v ? 'active' : '', onclick: (e) => { for (const b of g.children) b.className = ''; e.currentTarget.className = 'active'; change(key, v) } })); return g }
const slide = (key, { min, max, step, unit, label, count }) => { const i = el('input', { type: 'range', min, max, step, 'data-cells': count ? 'count' : '', 'data-unit': unit, 'data-of': key, id: 'prs-' + key }); i.value = V(key); i.oninput = () => change(key, +i.value); return el('label', { className: 'cf' }, el('span', { className: 'cf-l', textContent: label }), i) }
const select = (label, groups, value, on) => { const n = el('select', { onchange: (e) => on(e.target.value) }); for (const [name, opts] of groups) { const o = opts.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === value })); n.append(...(name ? [el('optgroup', { label: name }, ...o)] : o)) } return el('label', {}, el('span', { className: 'cf-l', textContent: label }), n) }
const redraw = () => tray(open)
const ranked = (l) => { const own = printer().maker.split(' ')[0], k = (f) => (f.label.startsWith(own) ? 0 : f.label.startsWith('Generic') ? 1 : 2); return [...l].sort((a, b) => k(a) - k(b) || a.label.localeCompare(b.label)) }
/** The filament to start from for a type: the printer maker's basic one, then a generic one, then any. */
const firstOf = (type) => { const l = kit.filaments.filter((f) => f.type === type), own = printer().maker.split(' ')[0]; return l.find((f) => f.name === kit.defaults.filament.name) || l.find((f) => f.label.startsWith(own) && / Basic$/.test(f.label)) || l.find((f) => f.label === `Generic ${type}`) || l.find((f) => f.label.startsWith(own)) || l.find((f) => f.label.startsWith('Generic')) || l[0] }
const types = () => { const t = [...new Set(kit.filaments.map((f) => f.type))]; return [...COMMON.filter((c) => t.includes(c)), ...t.filter((c) => !COMMON.includes(c)).sort()] }
const surfaces = () => Object.entries(SURFACES).filter(([, k]) => +[].concat(filament().values[k])[0] > 0).map(([n]) => n)
const layerRange = () => { const m = (k, d) => { const v = +[].concat(kit.machine[k] ?? 0)[0]; return v > 0 ? v : d }, z = +S.nozzle || 0.4; return [+m('min_layer_height', z * 0.2).toFixed(2), +m('max_layer_height', z * 0.75).toFixed(2)] }
/** Each pattern as it would fill a cell at the chosen density. */
const patterns = () => { const n = el('div', { className: 'pr-pats', role: 'group', 'aria-label': 'Pattern' }); for (const p of [...(PATTERNS.some((q) => q[0] === V('pattern')) ? [] : [pattern(V('pattern'))]), ...PATTERNS]) n.append(el('button', { type: 'button', html: `${G.infill(p[0], Math.max(12, Math.min(40, V('infill'))))}<span></span>`, 'aria-pressed': String(V('pattern') === p[0]), onclick: (e) => { for (const b of n.children) b.setAttribute('aria-pressed', 'false'); e.currentTarget.setAttribute('aria-pressed', 'true'); change('pattern', p[0]) } })), n.lastChild.querySelector('span').textContent = p[1]; return n }
const TRAY = {
  material: { title: 'Material', say: () => ABOUT[filament().type.replace(/-.*/, '')] || filament().label, body: () => {
    const all = types(), f = filament(), few = all.filter((t) => COMMON.includes(t) || t === f.type), g = el('div', { className: 'cseg', 'aria-label': 'Material', role: 'group' }), to = (t) => { choose('filament', firstOf(t).name, ['temp', 'bed']); redraw() }
    for (const t of few) g.append(el('button', { type: 'button', textContent: t, className: t === f.type ? 'active' : '', onclick: () => to(t) }))
    const rows = [select('Filament', [['', ranked(kit.filaments.filter((q) => q.type === f.type)).map((q) => [q.name, q.label])]], f.name, (v) => { choose('filament', v, ['temp', 'bed']); redraw() })]
    if (all.length > few.length) rows.push(select('Other kinds', [['', [['', 'Choose'], ...all.filter((t) => !few.includes(t)).map((t) => [t, t])]]], '', (v) => v && to(v)))
    if (kit.machine.support_multi_bed_types === '1' || printer().id === 'BBL') rows.push(select('Plate', [['', surfaces().map((n) => [n, n])]], surface(), (v) => { choose('surface', v, ['bed']); redraw() }))
    return [g, el('div', { className: 'pr-dots', role: 'group', 'aria-label': 'Colour' }, ...COLOURS.map(([n, c]) => el('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(c === S.colour), html: `<i style="--c:${c}"></i>`, onclick: (e) => { for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', 'false'); e.currentTarget.setAttribute('aria-pressed', 'true'); S.colour = c; keep(); colour(); drawStrip() } }))),
      el('div', { className: 'fields' }, ...rows), el('div', { className: 'fields' }, num('Nozzle', 'temp', 150, 350, 5, '°C'), num('Plate heat', 'bed', 0, 120, 5, '°C'))]
  } },
  layer: { title: 'Layer height', say: () => { const k = V('layer') / (+S.nozzle || 0.4); return k <= 0.31 ? 'Fine detail, and the longest print.' : k <= 0.52 ? 'A good balance for most things.' : 'Quick, with layers you can see.' }, body: () => { const [min, max] = layerRange(); return [slide('layer', { min, max, step: 0.01, unit: 'mm', label: 'Layer height' }), el('div', { className: 'fields' }, select('Preset', [['', kit.qualities.map((q) => [q.name, q.label])]], quality().name, (v) => { choose('quality', v, ['layer', 'walls', 'infill', 'pattern', 'supports', 'angle', 'brim']); redraw() }))] } },
  walls: { title: 'Walls', say: () => `${V('walls')} ${V('walls') === 1 ? 'line' : 'lines'} around every layer, about ${(V('walls') * S.nozzle * 1.08).toFixed(1)} mm thick.`, body: () => [slide('walls', { min: 1, max: 10, step: 1, unit: '', label: 'Lines around each layer', count: true })] },
  infill: { title: 'Infill', say: () => pattern(V('pattern'))[2], body: () => [patterns(), slide('infill', { min: 0, max: 100, step: 1, unit: '%', label: 'How full the inside is' })] },
  supports: { title: 'Supports', say: () => ({ none: 'Nothing holds up the overhangs.', auto: `Under anything flatter than ${V('angle')}°.`, tree: 'Branches that touch the part less.' })[V('supports')], body: () => [cells('Supports', 'supports', [['none', 'None'], ['auto', 'Where needed'], ['tree', 'Tree']]), el('div', { className: 'fields' }, num('Hold up below', 'angle', 5, 80, 1, '°'))] },
  brim: { title: 'Brim', say: () => (V('brim') === 'auto' ? 'A thin skirt, only where a corner may lift.' : V('brim') ? 'A thin skirt joined to the part, to keep corners down.' : 'No brim.'), body: () => [cells('Brim', 'brim', [['auto', 'Auto'], [0, 'None'], [3, '3 mm'], [5, '5 mm'], [8, '8 mm']])] },
}
function tray(id) {
  if (id === 'printer') { pick(); return }
  if (id && !kit) return
  open = id; root.toggleAttribute('data-tray', !!id); const n = $('prTray'), t = TRAY[id]; n.hidden = !t; n.replaceChildren()
  if (t) n.append(el('h2', { textContent: t.title }), el('p', { className: 'say', 'data-say': '', textContent: t.say() }), el('div', { className: 'pr-set' }, ...t.body()))
  drawStrip(); paint()
}
function colour() { if (stage) { stage.colour = S.colour; stage.dirty = true } paint() }

// ---- the printer list ----
function nozzles() { const n = $('prNozzles'), g = el('div', { className: 'cseg', role: 'group', 'aria-label': 'Nozzle' }); for (const z of printer().nozzles) g.append(el('button', { type: 'button', textContent: z, 'aria-label': `${z} mm nozzle`, className: z === S.nozzle ? 'active' : '', onclick: () => { S.nozzle = z; Object.assign(S, { quality: null, filament: null }); for (const k of ['layer', 'temp', 'bed']) delete S.own[k]; keep(); usePrinter(); nozzles() } })); n.replaceChildren(el('span', { textContent: `${printer().name}, nozzle in mm` }), g) }
function pick() {
  const d = $('prPick'); $('prSearch').value = ''; nozzles(); list(); d.showModal(); if (matchMedia('(pointer:fine)').matches) $('prSearch').focus()
}
function list() {
  const q = $('prSearch').value.toLowerCase().split(/\s+/).filter(Boolean), hit = PRINTERS.filter((p) => q.every((w) => (p.maker + ' ' + p.name).toLowerCase().includes(w)))
  const by = new Map(); for (const p of hit) { if (!by.has(p.maker)) by.set(p.maker, []); by.get(p.maker).push(p) }
  $('prPickN').textContent = q.length ? `${hit.length} ${hit.length === 1 ? 'printer' : 'printers'}` : `${PRINTERS.length} printers from ${by.size} makers, drawn to one scale`
  const card = (p) => el('li', {}, el('button', { type: 'button', ...(p.name === S.printer ? { 'aria-current': 'true' } : {}), html: `${G.volume(p, { w: 148, h: 112, fit: 108, mm: Math.min(0.145, 104 / ((p.size[0] + p.size[1]) * 0.42 + Math.min(p.height, 700)), 140 / ((p.size[0] + p.size[1]) * 0.866)) })}<b></b><span></span>`, onclick: () => { S.printer = p.name; if (!p.nozzles.includes(S.nozzle)) S.nozzle = p.nozzles.includes('0.4') ? '0.4' : p.nozzles[0]; Object.assign(S, { quality: null, filament: null, surface: null }); for (const k of ['layer', 'temp', 'bed']) delete S.own[k]; keep(); usePrinter(); $('prPick').close() } }))
  const frag = document.createDocumentFragment()
  const section = (name, ps) => { const ul = el('ul'); for (const p of ps) { const li = card(p); li.querySelector('b').textContent = p.name; li.querySelector('span').textContent = dims(p); ul.append(li) } frag.append(el('h3', { textContent: name }), ul) }
  if (!q.length) { const used = PRINTERS.find((p) => p.name === S.printer); if (used) section('Yours', [used]) }
  for (const [name, ps] of [...by].sort((a, b) => (b[0] === 'Bambu Lab') - (a[0] === 'Bambu Lab') || (a[0] === 'Any other printer') - (b[0] === 'Any other printer') || a[0].localeCompare(b[0]))) section(name, ps)
  $('prPickList').replaceChildren(frag)
}
function usePrinter() { const p = printer(); if (stage) { stage.setPrinter({ bed: p.bed, height: p.height, kind: p.kind }); } for (const pl of plates) for (const m of pl.models) { if (pl === plate() && pl.models.length === 1) [m.x, m.y] = freeSpot({ ...m, box: m.box }) } for (const m of plate().models) place(m); size(); refresh(); loadKit() }
let kitWait = null
function loadKit() { // the printer's own settings arrive a moment after it is chosen
  const p = printer(), z = S.nozzle; kit = null; tray(null)
  kitWait = kitFor(p, z).then((k) => { if (p !== printer() || z !== S.nozzle) return kitWait; kit = k; resume(); refresh(); return k }, () => { if (p === printer()) say('The settings for this printer did not load. Check your connection, then choose it again.'); return null })
}

// ---- slicing and the layers ----
const railC = rail($('prRailC'), (i) => { plate().layer = i; plate().order = Infinity; moves.set(1, true); layerOut(); sync() })
let moves = null, playing = 0
function layerOut() { const p = plate(), l = p.path.layers[p.layer]; $('prLayerOut').innerHTML = `<b>${p.layer + 1}</b>of ${p.path.layers.length}, ${l.z.toFixed(2)} mm` }
const reader = new Worker(new URL('./path.worker.js', import.meta.url), { type: 'module' })
const read = (gcode, opts = {}) => new Promise((ok, no) => { const id = Math.random(); const on = (e) => { if (e.data.id !== id) return; reader.removeEventListener('message', on); e.data.error ? no(new Error(e.data.error)) : ok(e.data.path) }; reader.addEventListener('message', on); reader.postMessage({ id, gcode, ...opts }) })
let busy = false
async function go() {
  const b = $('prGo'); if (busy) return
  if (view === 'layers') { save(); return }
  tray(null); busy = true; b.disabled = true; $('prBack').hidden = false; $('prBack').textContent = 'Stop'; root.classList.add('is-busy')
  const label = b.querySelector('span'), bar = b.querySelector('i'), p = plate()
  try {
    label.textContent = 'Slicing'; if (!(await kitWait)) throw new Error('The settings for this printer did not load. Check your connection, then choose it again.')
    const out = await slice({ kit, quality: quality(), filament: filament(), surface: surface(), own: { ...S.own }, colour: S.colour, models: p.models.map((m) => ({ name: m.name, pos: m.pos, x: m.x, y: m.y })) }, (k, text) => { bar.style.setProperty('--p', k); label.textContent = `${text} ${Math.round(k * 100)}%` })
    label.textContent = 'Reading layers'; p.path = await read(out.gcode); p.gcode = out.gcode; p.report = out.report; p.used = { kit, filament: filament(), printer: printer(), picture: portrait(p.models, S.colour) }; p.layer = p.path.layers.length - 1; p.order = Infinity
    if (p === plate()) { if (stage) stage.setPath(p.path); railC.load(p.path); setView('layers') }
  } catch (e) { if (e.message !== 'stopped') say(e.message) } finally { busy = false; root.classList.remove('is-busy'); $('prBack').textContent = 'Edit'; if (view === 'place') $('prBack').hidden = true; bar.style.setProperty('--p', 0); b.disabled = false; refresh() }
}
function setView(v) {
  view = v; root.dataset.view = v; stop(); const L = v === 'layers', p = plate()
  $('prRail').hidden = !L; $('prRead').hidden = !L; $('prBack').hidden = !L
  if (L) { tray(null); readout(); railC.load(p.path); railC.set(p.layer, true); layerOut() }
  refresh(); sync()
}
function readout() {
  const p = plate(), r = p.report, g = r.grams, t = r.seconds ?? p.path.time
  const row = (v, l) => el('div', {}, el('dt', { textContent: l }), el('dd', { innerHTML: v.replace(/ ?([a-z]+)/g, ' <i>$1</i>') })), c = el('div')
  const play = el('button', { type: 'button', textContent: 'Play', id: 'prPlay', onclick: () => playing ? stop() : start() })
  const tint = el('button', { type: 'button', textContent: S.coded ? 'Greys' : 'Colour by type', onclick: () => { S.coded = !S.coded; keep(); if (stage) { stage.coded = S.coded; stage.dirty = true } tint.textContent = S.coded ? 'Greys' : 'Colour by type'; paint() } })
  $('prRead').replaceChildren(el('dl', {}, ...(t ? [row(mins(t), 'to print')] : []), row(`${g.toFixed(g < 100 ? 1 : 0)} g`, p.used.filament.type), row(`${(r.stats.filamentMm.reduce((a, b) => a + b, 0) / 1000).toFixed(2)} m`, 'filament')), el('div', { className: 'pr-play' }, play, c, ...(stage ? [tint] : [])), ...r.notes.slice(0, 3).map((t) => el('p', { className: 'pr-warn', textContent: t })), el('p', { className: 'pr-warn', innerHTML: PROOF }))
  moves = scrub(c, (k) => { const l = p.path.layers[p.layer]; p.order = k >= 1 ? Infinity : k * l.moves; sync() })
}
function start() { const p = plate(); if (p.layer === p.path.layers.length - 1 && p.order === Infinity) { p.layer = 0; railC.set(0, true); layerOut() } let k = p.order === Infinity ? 0 : moves.value, last = performance.now(); $('prPlay').textContent = 'Pause'; const step = (t) => { const dt = Math.min(60, t - last); last = t; k += dt / 900; if (k >= 1) { k = 0; if (p.layer >= p.path.layers.length - 1) { stop(); return } p.layer++; railC.set(p.layer, true); layerOut() } moves.set(k, true); p.order = k * p.path.layers[p.layer].moves; sync(); playing = requestAnimationFrame(step) }; playing = requestAnimationFrame(step) }
function stop() { cancelAnimationFrame(playing); playing = 0; const b = $('prPlay'); if (b) b.textContent = 'Play' }
const png = async (u) => (u ? new Uint8Array(await (await fetch(u)).arrayBuffer()) : null)
async function save() {
  const p = plate(), b = $('prGo'); b.disabled = true
  try {
    const f = await fileFor({ ...p.used, names: p.models.map((m) => m.name), gcode: p.gcode, report: p.report, picture: await png(p.used.picture).catch(() => null) }), blob = new Blob([f.data], { type: f.type })
    if (window.PRINT_SAVE) { await window.PRINT_SAVE(blob, f.name); return }
    const a = el('a', { href: URL.createObjectURL(blob), download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  } catch { say('The file could not be saved. Slice again, then download.') } finally { b.disabled = false }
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
$('prGo').onclick = go; $('prBack').onclick = () => { if (busy) { stopSlicing(); return } setView('place') }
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
export function boot(printers, base) {
  if (base) setBase(base)
  PRINTERS = printers.map(readPrinter)
  $('prProof').textContent = PROOF.replace(/<[^>]+>/g, ''); $('prSource').innerHTML = SOURCE
  if (stage) { stage.colour = S.colour; stage.coded = S.coded }
  theme(); usePrinter()
  add('Cell vase', cellVase()); plate().sample = true
  new ResizeObserver(size).observe(root); refresh()
}
