import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as M from './mass.js'
import * as H from './heat.js'
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} vs ${b} (within ${tol})`)
const block = (o) => ({ id: M.uid(), kind: 'mass', x: 0, y: 0, w: 20, d: 12, h: 9, rot: 0, ...o })
const root = new URL('../../../../../data/', import.meta.url), json = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'))
const HYD = { lat: 17.385, lon: 78.4867 }, at = (m) => (min) => new Date(Date.UTC(2026, m, 21, 0, min - 330))
const set = { wall: 'brick', roof: 'slab', glass: 'single', wwr: 0.3, shade: 0, wallTone: 0.6, roofTone: 0.7, storey: 3, use: 'office', air: 1, setpoint: 24, openAir: 5 }
const day = (m, kind = 'clear') => M.sunDay({ ...HYD, at: at(m), sky: M.skyFor({ kind, month: m, lat: HYD.lat, date: at(m)(720), solar: json('solar.json').cities.hyderabad }) })
const wx = (lo, hi) => ({ To: H.airDay(lo, hi), w: new Float64Array(H.N).fill(12) })

test('faces point where they should, and turn with the block', () => {
  const f = M.faces({ ...block(), z: 0 }); assert.deepEqual(f.map((x) => x.az), [0, 90, 180, 270, null])
  const t = M.faces({ ...block({ rot: 30 }), z: 0 })[1]; assert.equal(t.az, 120); near(t.n[0], Math.sin(120 * Math.PI / 180), 1e-9, 'x'); near(t.n[1], Math.cos(120 * Math.PI / 180), 1e-9, 'y')
  for (const a of M.faces({ ...block({ rot: 17 }), z: 0 })) { const c = [a.a[1] * a.b[2] - a.a[2] * a.b[1], a.a[2] * a.b[0] - a.a[0] * a.b[2], a.a[0] * a.b[1] - a.a[1] * a.b[0]]; c.forEach((v, i) => near(v, a.n[i], 1e-9, `${a.side}: edges wind outward`)) }
})
test('a tower rests on the podium it stands on; side by side stays on the ground', () => {
  const [a, b, c] = M.settle([block({ w: 40, d: 40, h: 8 }), block({ w: 15, d: 15, h: 30 }), block({ x: 60 })]); assert.deepEqual([a.z, b.z, c.z], [0, 8, 0])
  assert.equal(M.settle([block(), block({ x: 20 })])[1].z, 0)
})
test('skin: area is exact, and the part covered by a tower drops out', () => {
  const one = M.skin([block()]); near(one.faces.reduce((s, f) => s + f.open, 0), 2 * (20 + 12) * 9 + 240, 1e-6, 'area')
  const two = M.skin([block({ w: 40, d: 40, h: 8 }), block({ w: 20, d: 20, h: 30 })]); const top = two.faces.find((f) => f.az == null)
  near(top.open, 1600 - 400, 60, 'open podium roof')
})
test('shadows: a tall block due south hides the winter noon sun, and none of it once moved away', () => {
  const s = day(11), noon = s.reduce((b, v, i) => (v.el > s[b].el ? i : b), 0), south = (x) => M.shine(M.skin([block(), block({ kind: 'near', y: -20, h: 60, w: 60, x })]), s).faces.find((f) => f.az === 180).beam[noon]
  assert.equal(south(0), 0); assert.ok(south(400) > 300)
})
test('shadow edge on a wall lands where the angles put it', () => {
  // a long wall of height 20 at 15 m: at sun height e square on, it shades the first 20 - 15 tan e metres
  const dir = [0, -Math.cos(0.8), Math.sin(0.8)], s = Array.from({ length: H.N }, () => ({ az: 180, el: 0.8 * 180 / Math.PI, dir, beam: 800, diffuse: 0 }))
  const sk = M.shine(M.skin([block({ h: 30, w: 30 }), block({ kind: 'near', w: 400, d: 10, h: 20, y: -6 - 15 - 5 })], { finest: 0.5, most: 9999 }), s), f = sk.faces.find((x) => x.az === 180)
  near(1 - f.beam[3] / (800 * Math.cos(0.8)), (20 - 15 * Math.tan(0.8)) / 30, 0.02, 'shaded share')
})
test('open sky: 1 on a lone roof, half hidden at the foot of a very long tall wall', () => {
  assert.equal(M.skin([block()]).faces.find((f) => f.az == null).patches[0].open, 1)
  const f = M.skin([block({ w: 4, d: 4, h: 0.5 }), block({ kind: 'near', w: 4000, d: 4, h: 4000, y: 4 })]).faces.find((x) => x.az == null); near(f.patches[0].open, 0.5, 0.08, 'open')
})
test('Hyderabad, clear May day: a sane office block, and each thing moves the load the right way', () => {
  const sk = M.shine(M.skin([block({ h: 12 })]), day(4)), W = wx(26.3, 40), base = M.heatDay(sk, set, W), per = base.cool.peak / base.measures.floor
  assert.ok(per > 60 && per < 220, `${per.toFixed(0)} W/m2 of floor`)
  const less = (o, why) => assert.ok(M.heatDay(sk, { ...set, ...o }, W).cool.peak < base.cool.peak, why)
  less({ shade: 1 }, 'shade'); less({ roof: 'insulated' }, 'roof insulation'); less({ roofTone: 0.3 }, 'white roof'); less({ glass: 'lowe' }, 'better glass'); less({ wwr: 0.15 }, 'less glass'); less({ wall: 'aac' }, 'AAC'); less({ setpoint: 26 }, 'warmer setting'); less({ air: 0.5 }, 'less fresh air')
  const sum = base.list.reduce((s, g) => s + g.heat[30], 0); near(sum, base.cool.sensible[30] + base.cool.latent[30], 1, 'the parts add up to the whole')
})
test('patch colours average to the face the load is worked out from', () => {
  const sk = M.shine(M.skin([block({ h: 12 }), block({ kind: 'near', x: 25, h: 20 })]), day(4)), W = wx(26, 40), r = M.heatDay(sk, set, W)
  const f = sk.faces.find((x) => x.az === 90), v = M.paint(sk, f, 'sun', null, set, W.To), mean = v.reduce((s, x) => s + x, 0) / v.length
  const I = f.beam.map((b, i) => b + f.sky[i] * f.openMean + f.ground[i]).reduce((s, x) => s + x, 0) * 24 / H.N / 1000; near(mean, I, 1e-6 * I + 1e-6, 'sun on the face')
  const roof = sk.faces.find((x) => x.az == null), q = M.paint(sk, roof, 'heat', null, set, W.To), a = q.reduce((s, x) => s + x, 0) * roof.pa, b = r.list.find((g) => g.key === 'roof').heat.reduce((s, x) => s + x, 0) / H.N; near(a, b, Math.abs(b) * 0.001 + 0.01, 'roof heat')
})
test('measured mean days never beat a clear sky by more than the haze allowance', () => {
  const S = json('solar.json').cities, sites = json('sites.json')
  for (const s of sites) for (let m = 0; m < 12; m++) {
    const f = (kind) => M.sunDay({ lat: s.lat, lon: s.lon, at: at(m), sky: M.skyFor({ kind, month: m, lat: s.lat, date: at(m)(720), solar: S[s.slug] }) }).reduce((t, v) => t + v.beam * Math.max(0, v.dir[2]) + v.diffuse, 0)
    const k = f('mean') / f('clear'); assert.ok(k > 0.35 && k < 1.03, `${s.slug} ${m + 1}: ${k.toFixed(2)}`)
  }
})
