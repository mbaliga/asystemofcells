// SPDX-License-Identifier: AGPL-3.0-or-later
// The slicing engine's door. The engine is OrcaSlicer's own code compiled for the browser; everything the page knows
// about it goes through here. The model stays on this device: only the engine and the printers' settings are fetched.
import { Presets, config, filamentId, slug } from './presets.js'
import { gcode3mf } from './bambu.js'

export const PROOF = 'Look through the layers before you print. <b>No printer has run a file from this page yet.</b>'
export const SOURCE = 'Sliced by <a href="https://github.com/OrcaSlicer/OrcaSlicer">OrcaSlicer</a> 2.4.2, running in this page. Print is open source: <a href="https://github.com/mbaliga/asystemofcells/tree/claude/asoc-print-slicer/apps/asoc-tools/src/print">its code</a>, under the AGPL.'
const ENGINE = 'orca-2.4.2/'
let base = '/print/'
export const setBase = (b) => { base = b }
const url = (p) => new URL(base + p, document.baseURI).href
const presets = new Presets(async (s) => { const r = await fetch(url(`printers/${s}.json`)); if (!r.ok) throw new Error('fetch'); return r.json() })
/** The settings made for a printer with one nozzle: qualities, filaments and defaults. */
export const kitFor = (printer, nozzle) => presets.kit(printer.id, printer.presets[nozzle])

let worker = null, waiting = null
/** job: { kit, quality, filament, surface, own, colour, models: [{ name, pos, x, y }] }; step(0..1, text). */
export function slice(job, step) {
  const cfg = config(job.kit, job.quality, job.filament, job.surface, job.own, job.colour)
  if (!worker) { worker = new Worker(new URL('./engine.worker.js', import.meta.url), { type: 'module' }); worker.onerror = () => waiting?.no(new Error(SAY.crash)) }
  return new Promise((yes, no) => {
    const id = Math.random(); let loaded = 0
    waiting = { no }
    worker.onmessage = ({ data: d }) => {
      if (d.id !== id) return
      if (d.stage === 'load') { loaded = 1; step(d.k * 0.4, 'Getting the slicer') } else if (d.stage === 'slice') step(loaded ? 0.4 + d.k * 0.6 : d.k, 'Slicing')
      else if (d.error) { stop(); console.warn('slicer:', d.detail); no(new Error(SAY[d.error])) }
      else if (!d.report.ok) no(new Error(plain(d.report.error)))
      else yes({ gcode: d.gcode, report: { grams: d.report.stats.filamentG.reduce((a, b) => a + b, 0), seconds: d.report.stats.printTimeSec, stats: d.report.stats, notes: [...new Set((d.report.warnings || []).map((w) => w.message.trim()))], config: cfg } })
    }
    worker.postMessage({ id, base: url(ENGINE), job: { config: cfg, models: job.models } })
  })
}
/** Ends a slice that is under way. The next one starts the engine again. */
export function stop() { worker?.terminate(); worker = null; waiting = null }
const SAY = {
  memory: 'This needs more memory than the browser gives a page. Try a taller layer, or a simpler model.',
  fetch: 'The slicer did not finish loading. Check your connection and try again.',
  crash: 'The slicer stopped on this model. It may have holes or crossed faces: repair it and try again.',
}
const plain = (e) => (!e ? SAY.crash : /empty layer|No layers were detected/i.test(e) ? 'Nothing here is tall enough to print a layer.' : e.replace(/\s*\n\s*/g, ' '))

/** What to hand the printer: Bambu Lab printers take a .gcode.3mf, all others plain G-code. */
export async function fileFor({ kit, printer, filament, names, gcode, report, picture, small }) {
  const name = (names[0] || 'print').replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '') || 'print'
  if (printer.id !== 'BBL') return { name: name + '.gcode', data: gcode, type: 'text/x.gcode' }
  return { name: name + '.gcode.3mf', type: 'model/3mf', data: await gcode3mf({ gcode, config: report.config, stats: report.stats, names, modelId: printer.modelId, filamentId: filamentId(filament), picture, small }) }
}
export { slug }
