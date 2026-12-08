import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sunElevation, isDark, guessPlace } from './daytheme.js'
import { sunPosition } from './arch/sunpath.js'

const HYD = [17.385, 78.4867]
const at = (iso) => Date.parse(iso)

test('elevation agrees with the Sun tool (no refraction) within 0.1 degree', () => {
  for (const iso of ['2026-06-21T06:30:00Z', '2026-12-21T06:30:00Z', '2026-03-20T12:00:00Z', '2026-09-01T23:15:00Z']) {
    const a = sunElevation(HYD[0], HYD[1], at(iso))
    const b = sunPosition({ lat: HYD[0], lon: HYD[1], date: new Date(iso), refract: false }).elevation
    assert.ok(Math.abs(a - b) < 0.1, `${iso}: ${a} vs ${b}`)
  }
})

test('Hyderabad in December: light at noon, light just after sunset, dark later, dark before sunrise, light after', () => {
  // IST = UTC+5:30. Sunset about 17:40, civil dusk about 18:05, sunrise about 06:40.
  assert.equal(isDark(at('2026-12-21T06:30:00Z'), ...HYD), false) // 12:00 IST
  assert.equal(isDark(at('2026-12-21T12:30:00Z'), ...HYD), false) // 18:00 IST, after sunset but before it is dark
  assert.equal(isDark(at('2026-12-21T13:00:00Z'), ...HYD), true) // 18:30 IST
  assert.equal(isDark(at('2026-12-21T17:30:00Z'), ...HYD), true) // 23:00 IST
  assert.equal(isDark(at('2026-12-21T00:40:00Z'), ...HYD), true) // 06:10 IST, first light but before sunrise
  assert.equal(isDark(at('2026-12-21T01:30:00Z'), ...HYD), false) // 07:00 IST, after sunrise
})

test('polar edges: midnight sun stays light, polar night stays dark', () => {
  assert.equal(isDark(at('2026-06-21T22:00:00Z'), 69.65, 18.96), false) // Tromso, June, near local midnight
  assert.equal(isDark(at('2026-12-21T22:00:00Z'), 69.65, 18.96), true) // Tromso, December, night
})

test('place from time zone, with a longitude fallback', () => {
  assert.deepEqual(guessPlace('Asia/Kolkata', 330), [21, 78])
  const [lat, lon] = guessPlace('Asia/Somewhere', 480)
  assert.equal(lat, 25); assert.equal(lon, 120)
  assert.deepEqual(guessPlace('', 0), [30, 0])
})
