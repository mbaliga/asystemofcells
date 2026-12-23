import test from 'node:test'; import assert from 'node:assert/strict'
import { EDGE, edgeCell } from './padas.js'; import { zoneOf, entrance } from '../../../../asoc-com/src/scripts/arch/vaastu.js'
test('32 padas take the 32 edge cells once each, whichever way north points', () => { for (const n of [0, 44, 90, 180, 270, 315]) { const s = new Set(EDGE.map((e) => { const c = edgeCell(e.side, e.index, n); assert.ok(c.row === 0 || c.row === 8 || c.col === 0 || c.col === 8); return `${c.row},${c.col}` })); assert.equal(s.size, 32) } })
test('the first east pada, Shikhi, is the north-east corner, and it follows north round the plan', () => {
  assert.deepEqual(edgeCell('E', 1, 0), { row: 0, col: 8, face: 1 }); assert.equal(zoneOf(0, 8, 0).id8, 'NE'); assert.equal(entrance('E', 1).pada, 'Shikhi')
  for (const n of [0, 90, 180, 270]) { const c = edgeCell('E', 1, n); assert.equal(zoneOf(c.row, c.col, n).id8, 'NE'); const s = edgeCell('S', 1, n); assert.equal(zoneOf(s.row, s.col, n).id8, 'SE'); const m = edgeCell('N', 5, n); assert.equal(zoneOf(m.row, m.col, n).id8, 'N') }
})
