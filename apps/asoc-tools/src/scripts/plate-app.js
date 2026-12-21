// Plate's application code: the plate view and the estimate from the house's print slicer
// (apps/asoc-com/src/scripts/prints), without the quote and the order. Nothing here talks to a server.
import { createPlate, hasWebGL } from '../../../asoc-com/src/scripts/prints/plate.js'
import pricing from '../../../../data/pricing.prints.json'

const VOLUME = pricing.buildVolumeMm
const HEX = { 'Jade White': 0xe8ebe3, Black: 0x2b2b2d, Grey: 0x8d9094, 'Bambu Green': 0x3f9c6b, Orange: 0xe8742c, Translucent: 0xd6e4ea }
const $ = (id) => document.getElementById(id)
const mins = (m) => (m >= 90 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`)
const soft = (hex) => { const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255, l = 0.3 * r + 0.59 * g + 0.11 * b; const mix = (c) => Math.round(c * 0.8 + l * 0.2); return (mix(r) << 16) | (mix(g) << 8) | mix(b) }

const state = { bytes: null, name: '', fits: true, fitScale: null, est: null, stats: null, bbox: null, reqId: 0, plate: null }
const worker = new Worker(new URL('../../../asoc-com/src/scripts/prints/slicer.worker.js', import.meta.url), { type: 'module' })

const settings = () => ({ layerHeight: Number($('layer').value), infillPct: Number($('infill').value), supports: $('supports').value, filament: $('filament').value })
const colourHex = () => soft(HEX[$('colour').value] ?? 0xd9d9d6)
function fillColours() {
  const f = pricing.filaments.find((x) => x.id === $('filament').value)
  $('colour').replaceChildren(...f.colours.map((c) => new Option(c, c)))
}

function renderFacts() {
  const e = state.est, s = state.stats
  const big = state.bbox ? Math.max(...state.bbox.size) : 0
  $('unitHint').textContent = !big ? '' : big < 5 ? 'This is very small. The file may be in inches or metres; scale it in your modelling tool.' : big > 1000 ? 'This is enormous. The file may be in microns or metres; scale it in your modelling tool.' : ''
  $('fits').textContent = state.fits ? 'Fits the plate.' : 'Does not fit the plate (it is grey).'
  $('fits').dataset.ok = state.fits ? '1' : '0'
  $('fitBtn').hidden = state.fits || !state.fitScale
  $('facts').textContent = !e ? 'Estimating…' : `About ${e.massG.toFixed(1)} g · ${mins(e.printMin)} · ${e.supportsNeeded ? 'supports likely' : 'no supports needed'}` + (s && !s.manifold ? ' · the mesh has open edges' : '')
}

function requestEstimate() { state.est = null; renderFacts(); worker.postMessage({ type: 'estimate', id: ++state.reqId, settings: settings() }) }
let debounce
const later = () => { clearTimeout(debounce); debounce = setTimeout(requestEstimate, 150) }

worker.onmessage = (e) => {
  const m = e.data
  if (m.type === 'error') { $('error').textContent = m.message; $('error').hidden = false; return }
  if (m.type === 'loaded' || m.type === 'transformed') {
    $('error').hidden = true
    state.fits = m.fits; state.fitScale = m.fitScale; state.bbox = m.bbox
    if (state.plate) state.plate.setModel(m.pos, m.fits, colourHex())
    $('tris').textContent = `${m.tris.toLocaleString('en-IN')} triangles · ${m.bbox.size.map((v) => v.toFixed(1)).join(' × ')} mm`
    $('workspace').hidden = false
    requestEstimate()
  } else if (m.type === 'estimated' && m.id === state.reqId) {
    state.est = m.est; state.stats = m.stats; renderFacts()
  }
}

export async function start(file) {
  state.name = file.name; state.bytes = await file.arrayBuffer()
  $('fileName').textContent = file.name
  if (!state.plate && hasWebGL()) state.plate = createPlate($('plate'), { volume: VOLUME, dark: false })
  if (!hasWebGL()) { $('plate').hidden = true; $('noGl').hidden = false }
  worker.postMessage({ type: 'load', buf: state.bytes.slice(0), name: file.name, volume: VOLUME })
}

fillColours()
$('filament').addEventListener('change', () => { fillColours(); state.plate && state.plate.setColour(colourHex()); later() })
$('colour').addEventListener('change', () => state.plate && state.plate.setColour(colourHex()))
for (const id of ['layer', 'infill', 'supports']) $(id).addEventListener('change', later)
$('layFlat').addEventListener('click', () => worker.postMessage({ type: 'transform', op: 'layFlat', volume: VOLUME }))
$('rotate').addEventListener('click', () => worker.postMessage({ type: 'transform', op: 'rotate', volume: VOLUME }))
$('fitBtn').addEventListener('click', () => state.fitScale && worker.postMessage({ type: 'transform', op: 'scale', factor: state.fitScale * 0.999, volume: VOLUME }))
$('recentre').addEventListener('click', () => state.plate && state.plate.recentre())
$('another').addEventListener('click', () => $('file').click())

const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }
const sha256 = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('')
$('dlModel').addEventListener('click', () => state.bytes && save(new Blob([state.bytes]), state.name))
$('dlBrief').addEventListener('click', async () => {
  if (!state.bytes) return
  const brief = { note: 'Estimates from the browser, not a slice. Slice the model in your own slicer.', model: { name: state.name, bytes: state.bytes.byteLength, sha256: await sha256(state.bytes) }, settings: settings(), estimate: state.est && { massG: state.est.massG, printMin: state.est.printMin, supportsLikely: state.est.supportsNeeded }, printer: { name: 'Bambu Lab A1 mini', buildVolumeMm: VOLUME, nozzleMm: pricing.nozzleMm } }
  save(new Blob([JSON.stringify(brief, null, 2)], { type: 'application/json' }), 'print-brief.json')
})
