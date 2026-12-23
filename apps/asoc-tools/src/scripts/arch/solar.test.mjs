import test from 'node:test'; import assert from 'node:assert/strict'
import * as S from './solar.js'
const HYD = { lat: 17.385, lon: 78.4867 }, day = (doy, off = 330) => (min) => new Date(Date.UTC(2026, 0, doy, 0, min - off))
test('a point on the diagram leads back to the same day and time', () => {
  for (const [p, off] of [[HYD, 330], [{ lat: 51.5, lon: -0.12 }, 0], [{ lat: -33.9, lon: 151.2 }, 600], [{ lat: 8.5, lon: 76.9 }, 330]]) for (const doy of [20, 60, 110, 150, 200, 260, 320]) for (const min of [510, 600, 760, 900]) {
    const at = day(doy, off), s = S.sunPosition({ ...p, date: at(min), refract: false }); if (s.elevation < 3) continue
    const q = S.unplot(...S.plot(s.azimuth, s.elevation)); assert.ok(Math.abs(q.el - s.elevation) < 1e-6)
    const b = S.backwards(p.lat, q.az, q.el), d = S.dayFor(2026, b.dec, doy); assert.ok(Math.abs(d - doy) <= 1, `${p.lat} day ${doy} came back ${d}`)
    assert.ok(Math.abs(S.minuteFor(p.lat, p.lon, at, b.ha) - min) < 4, `${p.lat} ${doy} ${min}`)
  }
})
test('day lengths: Hyderabad about 13 h 9 m in June and 11 h 7 m in December; London 16 h 38 m', () => {
  const L = (p, d) => S.dayLength(p.lat, p.lon, day(d)(720)) / 60
  assert.ok(Math.abs(L(HYD, 172) - 13.15) < 0.06); assert.ok(Math.abs(L(HYD, 355) - 11.12) < 0.06); assert.ok(Math.abs(L({ lat: 51.507, lon: -0.128 }, 172) - 16.64) < 0.05)
})
test('days and dates', () => { assert.equal(S.doyOf(2026, 5, 21), 172); assert.equal(S.iso(2026, 172), '2026-06-21') })
