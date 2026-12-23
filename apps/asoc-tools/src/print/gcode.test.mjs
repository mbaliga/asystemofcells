import test from 'node:test'
import assert from 'node:assert/strict'
import { parseGcode, statedTime, STRIDE, K } from './gcode.js'
import { cellVase } from './sample.js'
import { readFileSync } from 'node:fs'

const square = (z, e) => `G1 X10 Y0 E${e}\nG1 X10 Y10 E${e}\nG1 X0 Y10 E${e}\nG1 X0 Y0 E${e}\n`
test('reads OrcaSlicer marks: layers, kinds, widths, relative extrusion', () => {
  const p = parseGcode(`M83\nG90\nM83\n;TYPE:Custom\nG1 X-5 Y0 Z0.2 E9\n;LAYER_CHANGE\n;Z:0.2\n;HEIGHT:0.2\nG1 X0 Y0 Z0.2\n;TYPE:Outer wall\n;WIDTH:0.45\n${square(0.2, 1)};LAYER_CHANGE\n;HEIGHT:0.2\nG1 X0 Y0 Z0.4\n;TYPE:Sparse infill\nG1 X10 Y10 E1\n`)
  assert.equal(p.layers.length, 2); assert.equal(p.layers[0].count, 4); assert.equal(p.layers[1].z, 0.4)
  assert.equal(p.seg[7], K.outer); assert.equal(p.seg[4 * STRIDE + 7], K.infill); assert.ok(Math.abs(p.seg[5] - 0.45) < 1e-6)
  assert.deepEqual(p.box.min.slice(0, 2), [0, 0], 'the start G-code is not part of the print')
})
test('reads Bambu marks and arcs', () => {
  const p = parseGcode('M83\n; CHANGE_LAYER\n; LAYER_HEIGHT: 0.2\n; FEATURE: Outer wall\n; LINE_WIDTH: 0.42\nG1 X10 Y0 Z0.2\nG3 X-10 Y0 I-10 J0 E5\n')
  assert.equal(p.layers.length, 1); assert.ok(p.layers[0].count > 5); assert.ok(Math.abs(p.box.max[1] - 10) < 0.05, 'the arc reaches its top')
})
test('layers without marks open at each new printed height, not at a hop', () => {
  const p = parseGcode('M82\n;TYPE:Perimeter\nG1 X0 Y0 Z0.2\nG1 X9 E1\nG1 Z0.6\nG1 X0 Y5\nG1 Z0.2\nG1 X9 E2\nG1 Z0.4\nG1 X0 E3\n')
  assert.deepEqual(p.layers.map((l) => +l.z.toFixed(2)), [0.2, 0.4])
})
test('almost straight runs are joined, corners are kept', () => {
  let g = 'M83\n;TYPE:Perimeter\nG1 X0 Y0 Z0.2\n'; for (let i = 1; i <= 50; i++) g += `G1 X${i * 0.2} E0.01\n`; g += 'G1 Y5 E0.2\n'
  assert.equal(parseGcode(g).layers[0].count, 2)
})
test('the slicer\'s own time', () => { assert.equal(statedTime('; estimated printing time (normal mode) = 1h 2m 3s\n'), 3723); assert.equal(statedTime('G1 X0\n'), null) })
test('the sample part is closed', () => {
  const p = cellVase(), e = new Map(), k = (i) => [0, 1, 2].map((c) => Math.round(p[i + c] * 1e4)).join()
  for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const a = k(i + j * 3), b = k(i + (j + 1) % 3 * 3); if (a !== b) e.set(a + '|' + b, (e.get(a + '|' + b) || 0) + 1) }
  for (const [q, n] of e) { const [a, b] = q.split('|'); assert.equal(e.get(b + '|' + a), n) }
})
test('every printer in the list can be drawn', () => {
  const l = JSON.parse(readFileSync(new URL('../../public/print/printers/printers.json', import.meta.url)))
  assert.ok(l.length > 300); assert.equal(new Set(l.map((p) => p[0] + p[1])).size, l.length)
  for (const [m, n, bed, h, noz] of l) { assert.ok(m && n && h > 20 && Object.keys(noz).length, n); assert.ok(bed.length >= 4 || Array.isArray(bed[0]), n) }
})
