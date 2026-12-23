// SPDX-License-Identifier: AGPL-3.0-or-later
// OrcaSlicer's engine, off the main thread. Every slice gets a fresh copy, so that nothing is left over from the last.
import { pack, run } from './pack.js'
let kept = null
async function bytes(url, whole, seen) { // counts what arrives, so that the wait can be shown
  const r = await fetch(url); if (!r.ok) throw new Error('fetch')
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); seen(whole); return b }
  const out = new Uint8Array(whole), reader = r.body.getReader(); let n = 0
  for (;;) { const { done, value } = await reader.read(); if (done) break; if (n + value.length > whole) throw new Error('fetch'); out.set(value, n); n += value.length; seen(value.length) }
  if (n !== whole) throw new Error('fetch'); return out
}
async function load(base, tell) {
  const size = await (await fetch(base + 'engine.json')).json(), all = size.wasm + size.data; let got = 0
  const seen = (n) => { got += n; tell(Math.min(1, got / all)) }
  const [factory, wasm, data] = await Promise.all([import(/* @vite-ignore */ base + 'slicer.mjs').then((m) => m.default), bytes(base + 'slicer.wasm', size.wasm, seen).then((b) => WebAssembly.compile(b)), bytes(base + 'slicer.data', size.data, seen)])
  return { factory, wasm, data }
}
self.onmessage = async ({ data: { id, base, job } }) => {
  const step = (stage, k) => self.postMessage({ id, stage, k })
  try {
    if (!kept) { kept = load(base, (k) => step('load', k)); kept.catch(() => { kept = null }) }
    const e = await kept, packed = pack(job); step('slice', 0)
    let last = -1
    const mod = await e.factory({
      locateFile: (f) => base + f, print() {}, printErr() {},
      instantiateWasm(imports, done) { WebAssembly.instantiate(e.wasm, imports).then((i) => done(i, e.wasm)); return {} },
      getPreloadedPackage: () => e.data.slice().buffer,
      csProgress: (pct) => { if (pct > last) { last = pct; step('slice', pct / 100) } },
    })
    const { gcode, report } = run(mod, packed)
    self.postMessage({ id, gcode, report }, [gcode.buffer])
  } catch (err) { self.postMessage({ id, error: err instanceof RangeError || /memory|allocat/i.test(String(err?.message)) ? 'memory' : err?.message === 'fetch' || err instanceof TypeError ? 'fetch' : 'crash', detail: String(err?.message || err) }) }
}
