// The part on the plate when the page opens: a small vase with the outline of one cell, twisting as it rises.
export function cellVase({ around = 144, up = 56, height = 55, wall = 2.2, floor = 2 } = {}) {
  const t = [], quad = (a, b, c, d) => t.push(...a, ...b, ...c, ...a, ...c, ...d)
  const r = (a, h) => { const k = a + h * 0.9; return (27 + 5 * Math.sin(h * Math.PI)) * (1 + 0.10 * Math.cos(5 * k) + 0.05 * Math.sin(3 * k + 1)) }
  const at = (i, R, z) => { const a = (i % around) / around * 2 * Math.PI; return [Math.cos(a) * R(a), Math.sin(a) * R(a), z] }
  const out = (i, j) => at(i, (a) => r(a, j / up), j / up * height)
  const inn = (i, j) => { const z = floor + j / up * (height - floor); return at(i, (a) => r(a, z / height) - wall, z) }
  for (let j = 0; j < up; j++) for (let i = 0; i < around; i++) { quad(out(i, j), out(i + 1, j), out(i + 1, j + 1), out(i, j + 1)); quad(inn(i, j), inn(i, j + 1), inn(i + 1, j + 1), inn(i + 1, j)) }
  for (let i = 0; i < around; i++) { quad(out(i, up), out(i + 1, up), inn(i + 1, up), inn(i, up)); t.push(0, 0, 0, ...out(i + 1, 0), ...out(i, 0)); t.push(0, 0, floor, ...inn(i, 0), ...inn(i + 1, 0)) }
  return Float32Array.from(t)
}
