import test from 'node:test'; import assert from 'node:assert/strict'
import * as S from './shade.js'
const at = (m, min) => new Date(Date.UTC(2026, m, 21, 0, min - 330)), HYD = { lat: 17.385, lon: 78.4867, at }, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`)
test('an overhang as deep as the window is high shades it fully at 45 degrees, half of it at about 27', () => {
  const win = { w: 1.5, h: 1.2, out: 1.2, fin: 0 }; near(S.litShare(win, { hsa: 0, vsa: 45 }), 0); near(S.litShare(win, { hsa: 0, vsa: Math.atan(0.5) * 180 / Math.PI }), 0.5); near(S.litShare({ ...win, out: 0 }, { hsa: 20, vsa: 60 }), 1)
})
test('a fin as deep as the window is wide shades it fully once the sun is 45 degrees round', () => { const win = { w: 1.5, h: 1.2, out: 0, fin: 1.5 }; near(S.litShare(win, { hsa: 45, vsa: 30 }), 0); near(S.litShare(win, { hsa: -45, vsa: 30 }), 0); near(S.litShare(win, { hsa: 0, vsa: 30 }), 1) })
test('the needed overhang leaves no sun on the glass from 9 to 15 in those months, and a shallower one does', () => {
  for (const wall of [180, 135, 200, 90]) { const n = S.neededDepth({ ...HYD, wall, h: 1.2, months: [2, 3, 4] }); assert.ok(n); const climate = Array(12).fill({ tMax: 40, tMin: 26 }), limit = Array(12).fill(20), look = (out) => S.yearOf({ ...HYD, wall, win: { w: 1.5, h: 1.2, out, fin: 0 }, climate, limit }).slice(2, 5).flat().filter((c) => c.hour >= 9 && c.hour < 15).reduce((s, c) => s + c.share, 0)
    near(look(n.depth), 0, 1e-4); assert.ok(look(n.depth * 0.5) > 0) }
})
test('no sun on a north wall in December; it comes in June', () => { const y = S.yearOf({ ...HYD, wall: 0, win: { w: 1, h: 1, out: 0, fin: 0 }, climate: Array(12).fill({ tMax: 30, tMin: 20 }), limit: Array(12).fill(29) }); assert.equal(y[11].filter((c) => c.lit).length, 0); assert.ok(y[5].filter((c) => c.lit).length >= 9) })
