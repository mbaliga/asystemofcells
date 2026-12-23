// The baked climate must hold monthly means of daily highs and lows, not record extremes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { mahoney } from './tropical.mjs'

const root = new URL('../../../data/climate/', import.meta.url)
const normals = JSON.parse(readFileSync(new URL('./station-normals.json', import.meta.url), 'utf8'))
const cities = readdirSync(root).map((f) => JSON.parse(readFileSync(new URL(f, root), 'utf8')))

test('every city has twelve sane months that match its station averages', () => {
  assert.equal(cities.length, 20)
  for (const c of cities) {
    const n = normals[c.slug]; assert.ok(n, c.slug)
    c.months.forEach((m, i) => {
      assert.equal(m.tMax, n.tMax[i], `${c.slug} ${i}`); assert.equal(m.tMin, n.tMin[i], `${c.slug} ${i}`)
      const swing = m.tMax - m.tMin
      assert.ok(swing > 3 && swing < 20.5, `${c.slug} month ${i + 1}: a mean daily swing of ${swing.toFixed(1)} looks like extremes`)
    })
  }
})
test('highs and lows average out to the WMO monthly mean, within a degree, where one was read', () => {
  let n = 0
  for (const [k, s] of Object.entries(normals)) (s.wmoMean || []).forEach((w, i) => { if (w == null) return; n++; assert.ok(Math.abs((s.tMax[i] + s.tMin[i]) / 2 - w) <= 1, `${k} ${i + 1}`) })
  assert.ok(n > 100, `${n} months compared`)
})
test('Hyderabad, Mahoney totals on the corrected averages', () => {
  const r = mahoney(cities.find((c) => c.slug === 'hyderabad').months)
  assert.equal(r.amt, 27.5)
  assert.deepEqual(r.totals, { H1: 5, H2: 0, H3: 0, A1: 7, A2: 4, A3: 0 })
})
