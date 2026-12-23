// After print-profiles.py: resolves every printer and nozzle the way the page does, and leaves out of printers.json the
// ones OrcaSlicer has no quality or filament for. Given the engine too, it slices a small cube on each one, about a minute
// in all, and leaves out those whose own presets OrcaSlicer refuses.   node print-profiles-check.mjs <folder> [<engine>]
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Presets, surfaceOf, starting, config } from '../src/print/presets.js'
import { pack, run } from '../src/print/pack.js'
const dir = process.argv[2], file = `${dir}/printers.json`, presets = new Presets(async (s) => JSON.parse(readFileSync(`${dir}/${s}.json`, 'utf8')))
const v = [[-5, -5, 0], [5, -5, 0], [5, 5, 0], [-5, 5, 0], [-5, -5, 10], [5, -5, 10], [5, 5, 10], [-5, 5, 10]], cube = Float32Array.from([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7].flatMap((i) => v[i]))
let trial = null
if (process.argv[3]) {
  const E = resolve(process.argv[3]) + '/', make = (await import(E + 'slicer.mjs')).default, wasm = await WebAssembly.compile(readFileSync(E + 'slicer.wasm'))
  trial = async (k, bed, surface) => {
    const pts = bed[0] === 'o' ? [[bed[1], bed[2]]] : Array.isArray(bed[0]) ? bed : [[bed[0], bed[1]], [bed[2], bed[3]]], mid = [0, 1].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2)
    const mod = await make({ locateFile: (f) => E + f, print() {}, printErr() {}, csProgress() {}, instantiateWasm(i, done) { WebAssembly.instantiate(wasm, i).then((x) => done(x, wasm)); return {} } })
    const r = run(mod, pack({ config: config(k, k.defaults.quality, k.defaults.filament, surface, {}, '#ffffff'), models: [{ name: 'cube', pos: cube, x: mid[0], y: mid[1] }] })).report
    if (!r.ok || r.stats.layers < 2) throw new Error('OrcaSlicer says: ' + String(r.error).replace(/\s+/g, ' ').slice(0, 160))
  }
}
const out = []; let pairs = 0
for (const p of JSON.parse(readFileSync(file, 'utf8'))) {
  for (const [nozzle, name] of Object.entries(p[4])) {
    try { const k = await presets.kit(p[0], name); if (!k.defaults.quality || !k.defaults.filament) throw new Error(`${k.qualities.length} qualities, ${k.filaments.length} filaments`); const s = starting(k, k.defaults.quality, k.defaults.filament, surfaceOf(k, p[6])); for (const [q, v] of Object.entries(s)) if (v == null || Number.isNaN(v)) throw new Error(`no ${q}`); await trial?.(k, p[2], surfaceOf(k, p[6])); pairs++ } catch (e) { console.log(`left out: ${name}: ${e.message}`); delete p[4][nozzle] }
  }
  if (Object.keys(p[4]).length) out.push(p)
}
writeFileSync(file, JSON.stringify(out)); console.log(`${out.length} printers, ${pairs} printer and nozzle pairs`)
