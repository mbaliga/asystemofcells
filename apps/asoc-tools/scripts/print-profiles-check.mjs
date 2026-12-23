// After print-profiles.py: resolves every printer and nozzle the way the page does, and leaves out of printers.json the
// ones OrcaSlicer has no quality or filament for.   node print-profiles-check.mjs <folder>
import { readFileSync, writeFileSync } from 'node:fs'
import { Presets, surfaceOf, starting } from '../src/print/presets.js'
const dir = process.argv[2], file = `${dir}/printers.json`, presets = new Presets(async (s) => JSON.parse(readFileSync(`${dir}/${s}.json`, 'utf8')))
const out = []; let pairs = 0
for (const p of JSON.parse(readFileSync(file, 'utf8'))) {
  for (const [nozzle, name] of Object.entries(p[4])) {
    try { const k = await presets.kit(p[0], name); if (!k.defaults.quality || !k.defaults.filament) throw new Error(`${k.qualities.length} qualities, ${k.filaments.length} filaments`); const s = starting(k, k.defaults.quality, k.defaults.filament, surfaceOf(k, p[6])); for (const [q, v] of Object.entries(s)) if (v == null || Number.isNaN(v)) throw new Error(`no ${q}`); pairs++ } catch (e) { console.log(`left out: ${name}: ${e.message}`); delete p[4][nozzle] }
  }
  if (Object.keys(p[4]).length) out.push(p)
}
writeFileSync(file, JSON.stringify(out)); console.log(`${out.length} printers, ${pairs} printer and nozzle pairs`)
