// What surrounds the engine: joined corners, the zip, the MD5, and the file a Bambu printer takes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { inflateRawSync } from 'node:zlib'
import { weld, pack } from './pack.js'
import { md5, crc32 } from './zip.js'
import { gcode3mf } from './bambu.js'

const cube = () => { const v = [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0], [0, 0, 10], [10, 0, 10], [10, 10, 10], [0, 10, 10]], f = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]; return Float32Array.from(f.flatMap((i) => v[i])) }
function unzip(b) { // reads through the directory at the end, as a printer does
  const v = new DataView(b.buffer, b.byteOffset, b.length), end = b.length - 22, out = {}; assert.equal(v.getUint32(end, true), 0x06054b50)
  let p = v.getUint32(end + 16, true)
  for (let i = v.getUint16(end + 10, true); i--;) {
    assert.equal(v.getUint32(p, true), 0x02014b50)
    const how = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), size = v.getUint32(p + 20, true), whole = v.getUint32(p + 24, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n))
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(from, from + size), data = how ? new Uint8Array(inflateRawSync(raw)) : raw
    assert.equal(data.length, whole); assert.equal(crc32(data), crc); out[name] = data; p += 46 + n
  }
  return out
}

test('corners that are the same become one', () => {
  const m = weld(cube()); assert.equal(m.positions.length, 24); assert.equal(m.indices.length, 36)
  const flat = weld(Float32Array.of(0, 0, 0, 1, 0, 0, 1, 0, 0)); assert.equal(flat.indices.length, 0)
})
test('two copies of a model share its memory', () => {
  const pos = cube(), { json, blob } = pack({ config: { a: '1' }, models: [{ name: 'A', pos, x: 5, y: 6 }, { name: 'B', pos, x: 50, y: 60 }] }), job = JSON.parse(new TextDecoder().decode(json))
  assert.equal(blob.length, 24 * 4 + 36 * 4); assert.equal(job.objects[1].vertexOffset, 0); assert.deepEqual(job.objects[1].transform.slice(12), [50, 60, 0, 1])
})
test('MD5 agrees with Node at every length around a block', () => {
  for (const n of [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 5000]) { const b = Uint8Array.from({ length: n }, (_, i) => i * 7 & 255); assert.equal(md5(b), createHash('md5').update(b).digest('hex'), `length ${n}`) }
})
test('a Bambu file holds the G-code, its checksum and what the printer shows', async () => {
  const gcode = new TextEncoder().encode('; HEADER_BLOCK_START\n; model label id: 15,16\n' + 'G1 X1 Y1 E.1\n'.repeat(500))
  const f = unzip(await gcode3mf({ gcode, config: { nozzle_diameter: ['0.4'], filament_type: ['PLA'], filament_colour: ['#7d9b6a'], enable_support: '0' }, stats: { printTimeSec: 1234.6, filamentG: [5.678], filamentMm: [1900] }, names: ['Cube', 'A "b" & c'], modelId: 'N1', filamentId: 'GFA00' }))
  assert.deepEqual(f['Metadata/plate_1.gcode'], gcode)
  assert.equal(new TextDecoder().decode(f['Metadata/plate_1.gcode.md5']), createHash('md5').update(gcode).digest('hex').toUpperCase())
  const s = new TextDecoder().decode(f['Metadata/slice_info.config'])
  for (const t of ['key="printer_model_id" value="N1"', 'key="prediction" value="1234"', 'key="weight" value="5.68"', 'identify_id="15" name="Cube"', 'name="A &quot;b&quot; &amp; c"', 'tray_info_idx="GFA00"', 'used_m="1.90"']) assert.ok(s.includes(t), t)
  assert.ok(f['3D/3dmodel.model'] && f['_rels/.rels'] && f['[Content_Types].xml'])
})
