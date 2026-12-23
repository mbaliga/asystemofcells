import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'
import * as A from './air.js'
const rose = JSON.parse(fs.readFileSync(new URL('../../../../../data/windroses/hyderabad.json', import.meta.url)))
const one = (s) => Array.from({ length: 16 }, (_, i) => (i === s ? 100 : 0)), both = { front: true, back: true }
test('all the wind from the south crosses a plan open to the south and north, and none of it when turned a quarter', () => {
  assert.equal(A.crossing(one(8), 180, both).through, 100); assert.equal(A.crossing(one(8), 0, both).through, 100); assert.equal(A.crossing(one(8), 90, both).through, 0)
  assert.equal(A.crossing(one(8), 180, { front: true }).through, 0); assert.equal(A.crossing(one(8), 180, { front: true, right: true }).corner, 100)
})
test('hours add up: directions and calm make the whole year, and no share passes 100', () => {
  for (const [, [, m]] of Object.entries(A.SEASONS)) { const r = A.read(rose, m); assert.ok(Math.abs(r.totals.reduce((a, b) => a + b, 0) + r.calm - 100) < 0.6); const c = A.turning(r.totals, both); assert.ok(Math.max(...c) <= 100.5 && Math.min(...c) >= 0) }
})
test('the best turn is the nearest of equals', () => { const c = A.turning(one(8), both); assert.equal(A.best(c, 180).rot, 180); assert.equal(A.best(c, 20).rot, 20); assert.equal(A.best(c, 90).share, 100); assert.ok([65, 115].includes(A.best(c, 90).rot)) })
