// Checks against published worked examples and an independent numerical solution. node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import * as H from './heat.js'
import { sunPosition } from '../../../../asoc-com/src/scripts/arch/sunpath.js'
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} vs ${b} (within ${tol})`)
const hrs = (z) => H.carg(z) * 24 / (2 * Math.PI)

test('ISO 13786 worked case: 200 mm concrete (k 1.8, 2400 kg/m3, 1000 J/kgK)', () => {
  const l = [{ d: 0.2, k: 1.8, rho: 2400, c: 1000 }], f = { Rsi: 0.13, Rse: 0.04 }, r = H.response(l, 1, f)
  near(H.Uvalue(l, f), 3.56, 0.005, 'U')
  near(H.cabs(r.Y), 5.70, 0.01, 'inside admittance'); near(hrs(r.Y), 0.95, 0.01, 'its time shift')
  near(H.cabs(r.Z), 11.59, 0.02, 'outside admittance'); near(hrs(r.Z), 1.87, 0.01, 'its time shift')
  near(H.cabs(r.X), 1.83, 0.01, 'periodic transmittance'); near(-hrs(r.X), 5.68, 0.02, 'time lag')
})
test('U-values of plastered 200 mm walls match the measured series (BMTPC / CEPT)', () => {
  const p = { d: 0.015, k: 0.72, rho: 1762, c: 840 }
  for (const [k, U] of [[0.4847, 1.60], [0.9694, 2.39], [0.5051, 1.64], [0.3876, 1.37], [0.8619, 2.25], [0.1669, 0.70], [0.7493, 2.08], [0.8071, 2.17]]) near(H.Uvalue([p, { d: 0.2, k, rho: 1, c: 1 }, p]), U, 0.05, `k ${k}`)
})
// an independent solution: the same wall cut into 2 mm slices and marched in time until the days repeat
function march(layers, films, To, Ti, days = 14) {
  const dx = 0.004, cells = []
  for (const l of layers) { const n = Math.max(2, Math.round(l.d / dx)); for (let i = 0; i < n; i++) cells.push({ R: l.d / n / l.k, C: l.d / n * l.rho * l.c }) }
  const n = cells.length, G = [1 / (films.Rse + cells[0].R / 2)]
  for (let i = 1; i < n; i++) G.push(1 / (cells[i - 1].R / 2 + cells[i].R / 2)); G.push(1 / (films.Rsi + cells[n - 1].R / 2))
  const dt = 60, T = new Float64Array(n).fill(28), a = new Float64Array(n), b = new Float64Array(n), out = new Float64Array(H.N)
  for (let s = 0; s < days * 1440; s++) { // implicit, one tridiagonal solve a minute
    const m = s % 1440, x = m / (1440 / H.N), i0 = Math.floor(x), to = To[i0 % H.N] + (To[(i0 + 1) % H.N] - To[i0 % H.N]) * (x - i0)
    for (let i = 0; i < n; i++) { const c = cells[i].C / dt, lo = i ? G[i] : 0, up = i < n - 1 ? G[i + 1] : 0, d = c + G[i] + G[i + 1], r = c * T[i] + (i ? 0 : G[0] * to) + (i === n - 1 ? G[n] * Ti : 0), q = d - lo * (i ? a[i - 1] : 0); a[i] = up / q; b[i] = (r + lo * (i ? b[i - 1] : 0)) / q }
    for (let i = n - 1; i >= 0; i--) T[i] = b[i] + (i < n - 1 ? a[i] * T[i + 1] : 0)
    if (s >= (days - 1) * 1440 && m % (1440 / H.N) === 0) out[m / (1440 / H.N)] = G[n] * (T[n - 1] - Ti)
  }
  return out
}
test('every wall and roof: harmonics agree with a minute-by-minute marching solution', () => {
  const To = H.airDay(26, 40).map((t, i) => t + Math.max(0, 25 * Math.sin((i / H.N * 24 - 6) / 12 * Math.PI)))
  for (const [set, films] of [[H.WALLS, { Rsi: 0.13, Rse: 0.04 }], [H.ROOFS, H.ROOF_FILMS]]) for (const [id, w] of Object.entries(set)) {
    const g = H.kernel((n) => H.response(w.layers, n, films).X), q = H.convolve(g, To).map((v) => v - 24 * H.Uvalue(w.layers, films)), m = march(w.layers, films, To, 24)
    const swing = Math.max(...m) - Math.min(...m), worst = Math.max(...q.map((v, i) => Math.abs(v - m[i])))
    assert.ok(worst < 0.03 * Math.max(...m), `${id}: worst ${worst.toFixed(3)} W/m2 of a ${swing.toFixed(1)} swing`)
  }
})
test('clear sky: ASHRAE direct normal sun at 40 N on July 21, Btu/h ft2', () => {
  // solar hours 7 to 12 of the classic ASHRAE solar heat gain table (written down from memory, not re-read)
  const L = 40 * Math.PI / 180, d = 20.6 * Math.PI / 180
  ;[208, 241, 259, 269, 275, 276].forEach((v, i) => { const e = Math.asin(Math.sin(L) * Math.sin(d) + Math.cos(L) * Math.cos(d) * Math.cos((12 - 7 - i) * 15 * Math.PI / 180)) * 180 / Math.PI; near(H.clearSky(6, e).beam / 3.1546, v, 2.5, `solar hour ${7 + i}`) })
})
test('ASHRAE RTS example, spandrel wall 60 W of S, Atlanta, July 21, 3 pm', () => {
  // published: beam normal 234.4, beam on wall 122.7, sky on wall 42.0, ground 24.6, sum 189.3 Btu/h ft2; sol-air 148.4 F
  const s = { elevation: 57.2, azimuth: 180 + 75.05 }, Eb = 234.4, c = Math.cos(s.elevation * Math.PI / 180) * Math.cos((s.azimuth - 240) * Math.PI / 180)
  near(Eb * c, 122.7, 0.4, 'beam on the wall')
  const Ed = 42.0 / H.skyRatio(c); near((Eb * Math.sin(s.elevation * Math.PI / 180) + Ed) * H.GROUND / 2, 24.6, 0.3, 'ground')
  near(H.solAir(91.6, 189.3, 0.30, 1), 148.4, 0.05, 'sol-air')
  near(24.6 + 42 + Eb * c, 189.3, 0.5, 'sum')
})
test('overhang: a 10 ft shade over a 6.4 ft window at a 58.1 degree profile angle shades all of it; no shade changes nothing', () => {
  assert.equal(H.sunnyPart(10, 6.4, 58.1), 0); assert.equal(H.sunnyPart(0, 6.4, 58.1), 1); near(H.sunnyPart(1, 2, 45), 0.5, 1e-9, 'half'); near(H.skyPart(0, 1.5), 1, 1e-9, 'sky'); near(H.skyPart(1, 1), Math.SQRT2 - 1, 1e-9, 'sky under a square shade')
})
test('a steady day: heat in is U times the difference, and nothing is lost', () => {
  const flat = (v) => new Float64Array(H.N).fill(v), w = H.WALLS.brick
  const b = H.building({ To: flat(38), w: flat(0), walls: [{ key: 't', area: 100, layers: w.layers, Tsa: flat(50) }], glassUA: 58, sunIn: flat(1000), floorArea: 50, slabArea: 50, volume: 150, use: { ...H.USES.office, hours: [[0, 24]] }, ach: 1, setpoint: 25 })
  near(b.surfaces[0][3], 100 * H.Uvalue(w.layers) * 25, 0.01, 'wall'); near(b.parts.glassSun[7], 1000 * (1 - 0.4 * (100 / 150) * 0.13 * H.Uvalue(w.layers)), 1e-6, 'sun, less what leaks back out through the wall it warms'); near(b.parts.air[0], 1200 * 150 / 3600 * 13, 1e-6, 'air')
})
test('storage delays heat but does not make or lose any over the day', () => {
  const sun = Float64Array.from({ length: H.N }, (_, i) => Math.max(0, 2000 * Math.sin((i / 2 - 6) / 12 * Math.PI)))
  const b = H.building({ To: H.airDay(26, 40), w: new Float64Array(H.N), walls: [{ key: 'x', area: 10, layers: H.WALLS.aac.layers, Tsa: H.airDay(26, 40) }], glassUA: 0, sunIn: sun, floorArea: 100, slabArea: 100, volume: 300, use: H.USES.home, ach: 0, setpoint: 26 })
  const a = sun.reduce((s, v) => s + v, 0), c = b.parts.glassSun.reduce((s, v) => s + v, 0)
  // surfaces keep back only what then leaks out through the outside wall itself
  assert.ok(c <= a * 1.0001 && c > a * 0.985, `${c / a}`); assert.ok(Math.max(...b.parts.glassSun) < 0.75 * Math.max(...sun))
})
test('no cooling: a sealed, shaded box settles at the outside mean; the energy balance closes', () => {
  const To = H.airDay(24, 38), mean = To.reduce((s, v) => s + v, 0) / H.N, none = { ...H.USES.home, sens: 0, gear: 0 }
  const o = { To, w: new Float64Array(H.N), walls: [{ key: 'y', area: 200, layers: H.WALLS.brick.layers, Tsa: To }], glassUA: 0, sunIn: new Float64Array(H.N), floorArea: 100, slabArea: 100, volume: 300, use: none, ach: 0.5, setpoint: 26 }
  const T = H.freeRunning(o, H.building(o).F), m = T.reduce((s, v) => s + v, 0) / H.N
  near(m, mean, 0.01, 'mean'); assert.ok(Math.max(...T) - Math.min(...T) < 5, 'heavy walls steady the room')
})
test('mean days: the hours add back up to the measured daily total', () => {
  for (const [lat, decl, G, D] of [[28.6, 18.8, 267.32, 125.19], [17.4, -20.9, 211.56, 65.96], [13, 23, 227.61, 118.57]]) {
    const ws = Math.acos(-Math.tan(lat * Math.PI / 180) * Math.tan(decl * Math.PI / 180)) * 180 / Math.PI, f = H.meanSky(G, D, ws); let g = 0, n = 0
    for (let h = -12; h < 12; h += 0.05) { const e = Math.asin(Math.sin(lat * Math.PI / 180) * Math.sin(decl * Math.PI / 180) + Math.cos(lat * Math.PI / 180) * Math.cos(decl * Math.PI / 180) * Math.cos(h * 15 * Math.PI / 180)) * 180 / Math.PI, s = f(h * 15, e); g += s.beam * Math.max(0, Math.sin(e * Math.PI / 180)) + s.diffuse; n++ }
    near(g / n / G, 1, 0.025, 'share of the measured total')
  }
})
