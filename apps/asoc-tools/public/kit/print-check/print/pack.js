// SPDX-License-Identifier: AGPL-3.0-or-later
// Models as the engine takes them: shared corners instead of loose triangles, all in one block of memory.
/** Loose triangles (9 numbers each) to { positions, indices }. Corners join only when they are exactly equal. */
export function weld(pos) {
  const n = pos.length / 3, bits = 32 - Math.clz32(Math.max(16, n * 2)), mask = (1 << bits) - 1, slots = new Int32Array(mask + 1).fill(-1)
  const src = new Float32Array(pos.length); for (let i = 0; i < pos.length; i++) src[i] = pos[i] + 0 // -0 becomes 0
  const raw = new Int32Array(src.buffer), at = new Int32Array(n), index = new Uint32Array(n), ids = new Uint32Array(n); let count = 0, used = 0
  for (let i = 0; i < n; i++) {
    const a = raw[i * 3], b = raw[i * 3 + 1], c = raw[i * 3 + 2]
    let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)); h = (h ^ (h >>> 15)) & mask
    for (;;) { const s = slots[h]; if (s < 0) { slots[h] = i; at[count] = i; ids[i] = count++; break } if (raw[s * 3] === a && raw[s * 3 + 1] === b && raw[s * 3 + 2] === c) { ids[i] = ids[s]; break } h = (h + 1) & mask }
  }
  for (let t = 0; t < n; t += 3) { const a = ids[t], b = ids[t + 1], c = ids[t + 2]; if (a === b || b === c || a === c) continue; index[used++] = a; index[used++] = b; index[used++] = c }
  const positions = new Float32Array(count * 3); for (let i = 0; i < count; i++) { const s = at[i] * 3; positions[i * 3] = src[s]; positions[i * 3 + 1] = src[s + 1]; positions[i * 3 + 2] = src[s + 2] }
  return { positions, indices: index.slice(0, used) }
}
/** { config, models: [{ name, pos, x, y }] } to the engine's job text and memory block. */
export function pack({ config, models }) {
  let size = 0; const parts = [], seen = new Map()
  const objects = models.map((m) => {
    let r = seen.get(m.pos)
    if (!r) { const { positions, indices } = weld(m.pos); r = { vertexOffset: size, vertexCount: positions.length / 3, indexOffset: size + positions.byteLength, triangleCount: indices.length / 3 }; size += positions.byteLength + indices.byteLength; parts.push([r, positions, indices]); seen.set(m.pos, r) }
    return { name: m.name, ...r, transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, m.x, m.y, 0, 1], config: {} }
  })
  const blob = new Uint8Array(size); for (const [r, p, i] of parts) { blob.set(new Uint8Array(p.buffer), r.vertexOffset); blob.set(new Uint8Array(i.buffer), r.indexOffset) }
  return { json: new TextEncoder().encode(JSON.stringify({ config, options: { validate: true, dropToBed: true }, objects })), blob }
}
/** Runs one slice on a fresh engine and returns { gcode: bytes, report }. */
export function run(mod, { json, blob }) {
  const put = (b) => { const p = mod._malloc(Math.max(1, b.length)) >>> 0; if (!p) throw new RangeError('memory'); mod.HEAPU8.set(b, p); return p }
  const j = put(json), b = put(blob), o = mod._malloc(16) >>> 0; mod.HEAPU32.fill(0, o >>> 2, (o >>> 2) + 4)
  mod._cs_slice(j, json.length, b, blob.length, o, o + 4, o + 8, o + 12)
  const [g, gl, r, rl] = mod.HEAPU32.slice(o >>> 2, (o >>> 2) + 4), take = (p, n) => (p && n ? mod.HEAPU8.slice(p, p + n) : new Uint8Array(0))
  return { gcode: take(g, gl), report: rl ? JSON.parse(new TextDecoder().decode(take(r, rl))) : { ok: false, error: '' } }
}
