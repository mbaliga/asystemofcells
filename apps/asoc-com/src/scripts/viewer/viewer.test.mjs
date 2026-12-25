import { test } from 'node:test'
import assert from 'node:assert/strict'
import zlib from 'node:zlib'
import { FORMATS, WALLS, extOf, kindForExt, opens, editable } from './formats.js'
import { sniff, looksLikeText } from './sniff.js'
import { listZip, readEntry } from './zip.js'
import { parseCsv, toCsv, formatJson, minifyJson, officeText, hexDump, humanSize } from './textkit.js'
import { extractStrings, findJpegs, decodeTiff, tiffDetails, decodePsd, parseDxf, dxfToSvg, dwgInfo, stepHeader, listTar, gunzip, isTar, listRar, stlInfo } from './binkit.js'
import { xlsxStrings, xlsxSheet, xlsxSheets, slideText, odfText } from './office.js'

test('extension to kind', () => {
  assert.equal(extOf('Holiday.JPG'), 'jpg')
  assert.equal(extOf('noext'), '')
  assert.equal(kindForExt('apk'), 'zip')
  assert.equal(kindForExt('heic'), 'heic')
  assert.equal(kindForExt('stl'), 'model')
  assert.equal(kindForExt('mkv'), 'video')
  assert.equal(kindForExt('ts'), 'text')
  assert.equal(kindForExt('blend'), 'hex')
  assert.equal(opens('blend'), false)
  assert.equal(editable('image'), true)
  assert.equal(editable('pdf'), false)
  assert.ok(Object.keys(FORMATS).length > 60)
  for (const w of Object.values(WALLS)) assert.equal(new Set(w).size, w.length)
})

test('sniff beats a wrong extension', () => {
  assert.equal(sniff(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10])).ext, 'png')
  assert.equal(sniff(new TextEncoder().encode('%PDF-1.7')).ext, 'pdf')
  const heic = new Uint8Array(16); heic.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]); assert.equal(sniff(heic).ext, 'heic')
  assert.equal(sniff(new Uint8Array([1, 2, 3, 4])), null)
  assert.equal(looksLikeText(new TextEncoder().encode('hello\nworld')), true)
  assert.equal(looksLikeText(Uint8Array.from([0, 1, 2, 3, 4])), false)
})

function makeZip(files) {
  const parts = [], central = []
  let off = 0
  for (const [name, data, method] of files) {
    const nb = Buffer.from(name), raw = Buffer.from(data)
    const comp = method === 8 ? zlib.deflateRawSync(raw) : raw
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(method, 8); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26)
    parts.push(h, nb, comp)
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(method, 10); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42)
    central.push(c, nb)
    off += h.length + nb.length + comp.length
  }
  const cd = Buffer.concat(central)
  const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16)
  return new Uint8Array(Buffer.concat([...parts, cd, e]))
}

test('zip lists and reads stored and deflated entries', async () => {
  const z = makeZip([['a.txt', 'hello', 0], ['dir/b.txt', 'world '.repeat(50), 8]])
  const es = listZip(z)
  assert.deepEqual(es.map((e) => e.name), ['a.txt', 'dir/b.txt'])
  assert.equal(new TextDecoder().decode(await readEntry(z, es[0])), 'hello')
  assert.equal(new TextDecoder().decode(await readEntry(z, es[1])), 'world '.repeat(50))
})

test('zip refuses junk and implausible ratios', async () => {
  assert.throws(() => listZip(new Uint8Array(40)), /not a readable ZIP/i)
  await assert.rejects(readEntry(new Uint8Array(100), { csize: 1, usize: 5e6, method: 8, offset: 0 }), /ratio/)
  await assert.rejects(readEntry(new Uint8Array(100), { csize: 1, usize: 1, method: 8, offset: 0, encrypted: true }), /password/)
})

test('csv round-trips quotes, commas and newlines', () => {
  const rows = [['a', 'b,c', 'd"e'], ['1', 'x\ny', '']]
  assert.deepEqual(parseCsv(toCsv(rows)), rows)
  assert.deepEqual(parseCsv('a\tb\n1\t2', '\t'), [['a', 'b'], ['1', '2']])
})

test('json format, minify, error', () => {
  assert.equal(formatJson('{"a":[1,2]}').text, '{\n  "a": [\n    1,\n    2\n  ]\n}\n')
  assert.equal(minifyJson('{ "a" : 1 }').text, '{"a":1}')
  assert.equal(formatJson('{oops').ok, false)
})

test('office text extraction', () => {
  assert.equal(officeText('<w:p><w:r><w:t>Hi &amp; bye</w:t></w:r></w:p><w:p><w:r><w:t>Two</w:t></w:r></w:p>', 'docx'), 'Hi & bye\nTwo')
  assert.equal(officeText('<text:h text:outline-level="1">Title</text:h><text:p>Body</text:p>', 'odt'), 'Title\nBody')
})

test('hex dump and sizes', () => {
  assert.equal(hexDump(new TextEncoder().encode('AB')), `00000000  ${'41 42'.padEnd(47)}  AB`)
  assert.equal(humanSize(1536), '1.5 KB')
})

// ---- formats the browser cannot open by itself ---------------------------------
const enc = (t) => new TextEncoder().encode(t)
function tiff({ w, h, spp = 3, comp = 1, data }) {
  // little-endian, one strip, uncompressed or deflate
  const strip = comp === 8 ? new Uint8Array(zlib.deflateSync(data)) : data
  const tags = [[256, 3, 1, w], [257, 3, 1, h], [258, 3, 1, 8], [259, 3, 1, comp], [262, 3, 1, spp === 1 ? 1 : 2], [273, 4, 1, 0], [277, 3, 1, spp], [278, 3, 1, h], [279, 4, 1, strip.length], [271, 2, 0, 'Asoc'], [272, 2, 0, 'Cam 1']]
  const ifd = 8, ifdLen = 2 + tags.length * 12 + 4
  let extra = ifd + ifdLen
  const strings = []
  const out = new Uint8Array(extra + 64 + strip.length)
  const dv = new DataView(out.buffer)
  out.set([0x49, 0x49, 42, 0]); dv.setUint32(4, ifd, true); dv.setUint16(ifd, tags.length, true)
  tags.forEach(([tag, type, , v], i) => {
    const at = ifd + 2 + i * 12
    dv.setUint16(at, tag, true); dv.setUint16(at + 2, type, true)
    if (type === 2) { const b = enc(v + '\0'); dv.setUint32(at + 4, b.length, true); dv.setUint32(at + 8, extra, true); out.set(b, extra); extra += b.length }
    else { dv.setUint32(at + 4, 1, true); if (type === 3) dv.setUint16(at + 8, v, true); else dv.setUint32(at + 8, v, true) }
  })
  const stripAt = ifd + ifdLen + 64
  tags.forEach(([tag], i) => { if (tag === 273) dv.setUint32(ifd + 2 + i * 12 + 8, stripAt, true) })
  out.set(strip, stripAt)
  return out
}

test('TIFF: plain and deflate strips decode to the right pixels, with camera details', async () => {
  const w = 5, h = 3, data = new Uint8Array(w * h * 3).map((_, i) => (i * 37) % 256)
  for (const comp of [1, 8]) {
    const img = await decodeTiff(tiff({ w, h, comp, data }))
    assert.equal(img.width, w); assert.equal(img.height, h)
    assert.deepEqual([...img.rgba.subarray(4, 8)], [data[3], data[4], data[5], 255])
  }
  const grey = await decodeTiff(tiff({ w: 2, h: 2, spp: 1, data: Uint8Array.from([0, 85, 170, 255]) }))
  assert.deepEqual([...grey.rgba.subarray(8, 12)], [170, 170, 170, 255])
  const d = tiffDetails(tiff({ w, h, data }))
  assert.equal(d.Make, 'Asoc'); assert.equal(d.Model, 'Cam 1')
  assert.equal(sniff(tiff({ w, h, data })).ext, 'tif')
})

test('PSD: the flattened RGB picture', () => {
  const w = 2, h = 2, b = []
  const u16 = (v) => [v >> 8, v & 255], u32 = (v) => [v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255]
  b.push(...enc('8BPS'), ...u16(1), 0, 0, 0, 0, 0, 0, ...u16(3), ...u32(h), ...u32(w), ...u16(8), ...u16(3))
  b.push(...u32(0), ...u32(0), ...u32(0), ...u16(0))
  b.push(10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120) // R plane, G plane, B plane
  const img = decodePsd(Uint8Array.from(b))
  assert.deepEqual([...img.rgba.subarray(0, 4)], [10, 50, 90, 255])
  assert.deepEqual([...img.rgba.subarray(12, 16)], [40, 80, 120, 255])
})

test('camera raw: the embedded JPEG previews are found', () => {
  const jpg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xda, 0, 2, 9, 9, 9, 0xff, 0xd9])
  const file = new Uint8Array(200); file.set(jpg, 40); file.set(jpg, 120)
  const found = findJpegs(file)
  assert.ok(found.length >= 1)
  assert.equal(found[0].end - found[0].start, jpg.length)
})

test('DXF: lines, circles and text become an SVG drawing', () => {
  const pairs = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', 'Walls', '10', '0', '20', '0', '11', '100', '21', '50', '0', 'CIRCLE', '8', 'Columns', '10', '50', '20', '25', '40', '5', '0', 'TEXT', '8', 'Notes', '10', '10', '20', '10', '40', '3', '1', 'Room', '0', 'ENDSEC', '0', 'EOF']
  const parsed = parseDxf(pairs.join('\n'))
  assert.equal(parsed.entities.length, 3)
  const { svg, count, width } = dxfToSvg(parsed)
  assert.equal(count, 3)
  assert.ok(width >= 100)
  assert.match(svg, /<svg/); assert.match(svg, /Room/)
})

test('DWG: the version is named', () => {
  const b = new Uint8Array(64); b.set(enc('AC1032'))
  assert.match(dwgInfo(b).version, /2018/)
  assert.throws(() => dwgInfo(enc('nope nope')))
})

test('STEP: the header is read', () => {
  const h = stepHeader("ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Bracket'),'2;1');\nFILE_NAME('bracket.step','2026-12-22',(''),(''),'','','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN'));\nENDSEC;\nDATA;\n#1=CARTESIAN_POINT('',(0.,0.,0.));\n#2=DIRECTION('',(0.,0.,1.));\nENDSEC;\nEND-ISO-10303-21;")
  assert.equal(h.entities, 2)
  assert.match(h.schema, /AUTOMOTIVE_DESIGN/)
})

function tarOf(files) {
  const parts = []
  for (const [name, body] of files) {
    const hdr = new Uint8Array(512)
    hdr.set(enc(name)); hdr.set(enc(body.length.toString(8).padStart(11, '0') + '\0'), 124); hdr[156] = 48; hdr.set(enc('ustar\0'), 257)
    parts.push(hdr, body, new Uint8Array((512 - (body.length % 512)) % 512))
  }
  parts.push(new Uint8Array(1024))
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0
  for (const p of parts) { out.set(p, o); o += p.length }
  return out
}

test('tar and tar.gz: listed, and entries open', async () => {
  const t = tarOf([['notes/a.txt', enc('hello')], ['b.csv', enc('x,y\n1,2\n')]])
  assert.equal(isTar(t), true)
  const list = listTar(t)
  assert.deepEqual(list.map((e) => e.name), ['notes/a.txt', 'b.csv'])
  assert.equal(new TextDecoder().decode(t.slice(list[0].offset, list[0].offset + list[0].size)), 'hello')
  const back = await gunzip(new Uint8Array(zlib.gzipSync(t)))
  assert.equal(listTar(back).length, 2)
  assert.equal(sniff(new Uint8Array(zlib.gzipSync(t))).ext, 'gz')
})

test('RAR 4: names and sizes are listed', () => {
  const name = enc('photo.jpg')
  const head = new Uint8Array(32 + name.length), dv = new DataView(head.buffer)
  head[2] = 0x74; dv.setUint16(3, 0x8000, true); dv.setUint16(5, head.length, true)
  dv.setUint32(7, 0, true); dv.setUint32(11, 1234, true); dv.setUint16(26, name.length, true); head.set(name, 32)
  const file = new Uint8Array(7 + head.length + 8); file.set(enc('Rar!\x1a\x07\x00')); file.set(head, 7)
  assert.deepEqual(listRar(file), [{ name: 'photo.jpg', size: 1234, dir: false }])
  assert.throws(() => listRar(enc('not a rar at all')))
})

test('STL: triangles counted, ascii and binary', () => {
  assert.deepEqual(stlInfo(enc('solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n')), { triangles: 1, ascii: true })
  const bin = new Uint8Array(84 + 50 * 2); new DataView(bin.buffer).setUint32(80, 2, true)
  assert.deepEqual(stlInfo(bin), { triangles: 2, ascii: false })
})

test('old binaries: readable text is pulled out, ASCII and UTF-16', () => {
  const b = new Uint8Array(400)
  b.set(enc('Quarterly budget'), 10)
  b.set(Uint8Array.from([...'Hello world'].flatMap((c) => [c.charCodeAt(0), 0])), 100)
  const words = extractStrings(b)
  assert.ok(words.some((w) => w.includes('Quarterly budget')))
  assert.ok(words.some((w) => w.includes('Hello world')))
})

test('Excel, PowerPoint and OpenDocument text', () => {
  const shared = xlsxStrings('<sst><si><t>Item</t></si><si><t>Cost &amp; tax</t></si></sst>')
  assert.deepEqual(shared, ['Item', 'Cost & tax'])
  const rows = xlsxSheet('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Paint</t></is></c><c r="B2"><v>42.5</v></c></row></sheetData></worksheet>', shared)
  assert.deepEqual(rows, [['Item', 'Cost & tax'], ['Paint', '42.5']])
  const sheets = xlsxSheets('<workbook><sheets><sheet name="Budget &amp; plan" sheetId="1" r:id="rId1"/></sheets></workbook>', '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>')
  assert.equal(sheets[0].name, 'Budget & plan'); assert.equal(sheets[0].path, 'xl/worksheets/sheet1.xml')
  assert.match(slideText('<p:sld><a:p><a:r><a:t>Launch</a:t></a:r></a:p><a:p><a:r><a:t>Day one</a:t></a:r></a:p></p:sld>'), /Launch\s+Day one/)
  assert.match(odfText('<office:text><text:p>First</text:p><text:p>Second</text:p></office:text>'), /First\s+Second/)
})

test('sniff knows the new containers', () => {
  const ftyp = (brand) => { const b = new Uint8Array(16); b.set([0, 0, 0, 16]); b.set(enc('ftyp' + brand), 4); return b }
  assert.equal(sniff(ftyp('crx ')).ext, 'cr3')
  assert.equal(sniff(ftyp('3gp4')).ext, '3gp')
  assert.equal(sniff(enc('glTF\x02\0\0\0')).ext, 'glb')
  assert.equal(sniff(enc('ply\nformat ascii 1.0\n')).ext, 'ply')
  assert.equal(sniff(enc('AC1027 more')).ext, 'dwg')
  assert.equal(sniff(enc('ISO-10303-21;\nHEADER;')).ext, 'step')
  assert.equal(sniff(Uint8Array.from([0x76, 0x2f, 0x31, 0x01])).ext, 'exr')
  const t = tarOf([['a', enc('x')]]); assert.equal(sniff(t).ext, 'tar')
})

// ---- 3D and light-value pictures (three.js) --------------------------------------
test('3D: STL, OBJ, PLY and GLB load, with counts and size', async () => {
  const { loadModel, describeModel } = await import('./model3d.js')
  const stl = enc('solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 4 0 0\nvertex 0 2 0\nendloop\nendfacet\nendsolid t\n')
  let d = describeModel(await loadModel(stl, 'stl'))
  assert.equal(d.triangles, 1); assert.deepEqual(d.size.toArray(), [4, 2, 0])
  d = describeModel(await loadModel(enc('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1 2 3 4\n'), 'obj'))
  assert.equal(d.triangles, 2)
  d = describeModel(await loadModel(enc('ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 2\n'), 'ply'))
  assert.equal(d.triangles, 1)
  // a GLB with one triangle
  const pos = new Float32Array([0, 0, 0, 2, 0, 0, 0, 3, 0])
  const json = enc(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], buffers: [{ byteLength: 36 }], bufferViews: [{ buffer: 0, byteLength: 36 }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [2, 3, 0] }] }).padEnd(220, ' '))
  const glb = new Uint8Array(12 + 8 + json.length + 8 + 36), dv = new DataView(glb.buffer)
  glb.set(enc('glTF')); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true)
  dv.setUint32(12, json.length, true); glb.set(enc('JSON'), 16); glb.set(json, 20)
  dv.setUint32(20 + json.length, 36, true); glb.set(enc('BIN\0'), 24 + json.length); glb.set(new Uint8Array(pos.buffer), 28 + json.length)
  d = describeModel(await loadModel(glb, 'glb'))
  assert.equal(d.triangles, 1); assert.deepEqual(d.size.toArray(), [2, 3, 0])
  await assert.rejects(loadModel(enc('nothing'), 'skp'))
})

test('TGA comes out the right way up', async () => {
  const { decodeTextureImage } = await import('./model3d.js')
  for (const desc of [0x00, 0x20]) { // bottom-left origin, top-left origin
    const w = 2, h = 2, tga = new Uint8Array(18 + w * h * 3)
    tga[2] = 2; tga[12] = w; tga[14] = h; tga[16] = 24; tga[17] = desc
    // the top row is red, the bottom row is blue (pixels stored as BGR)
    const rows = desc ? [[0, 0, 255], [255, 0, 0]] : [[255, 0, 0], [0, 0, 255]]
    let o = 18; for (const px of rows) for (let x = 0; x < w; x++) { tga.set(px, o); o += 3 }
    const img = await decodeTextureImage(tga, 'tga')
    assert.deepEqual([...img.rgba.subarray(0, 3)], [255, 0, 0], `origin ${desc}`)
    assert.deepEqual([...img.rgba.subarray(8, 11)], [0, 0, 255], `origin ${desc}`)
  }
})

test('7z, ISO and SQLite are known kinds', () => {
  for (const e of ['7z', 'rar', 'iso', 'cab', 'xz']) assert.equal(kindForExt(e), 'archive')
  assert.equal(kindForExt('sqlite'), 'sqlite'); assert.equal(kindForExt('db'), 'sqlite')
  assert.equal(sniff(enc('SQLite format 3\0')).ext, 'sqlite')
  assert.equal(sniff(Uint8Array.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0, 4])).ext, '7z')
})

test('STEP, IGES and BREP draw through Open CASCADE, in millimetres, Z up', async () => {
  const { createRequire } = await import('node:module')
  const fs = await import('node:fs')
  const path = await import('node:path')
  const require = createRequire(import.meta.url)
  const dir = path.join(path.dirname(require.resolve('occt-import-js/package.json')), 'test', 'testfiles')
  const { loadModel, describeModel, setCadReader } = await import('./model3d.js')
  const occt = await require('occt-import-js')()
  setCadReader(async (b, f) => occt.ReadFile(f, b, null))
  for (const [file, ext] of [['cube-10x10mm/Cube 10x10.stp', 'stp'], ['cube-10x10mm/Cube 10x10.igs', 'igs']]) {
    const o = await loadModel(new Uint8Array(fs.readFileSync(path.join(dir, file))), ext)
    const d = describeModel(o)
    assert.equal(d.triangles, 12)
    assert.deepEqual(d.size.toArray().map((v) => +v.toFixed(3)), [10, 10, 10])
    assert.equal(o.userData.unit, 'mm')
  }
  // an assembly keeps its parts and the colours the file gives them
  const as1 = await loadModel(new Uint8Array(fs.readFileSync(path.join(dir, 'cax-if/as1-oc-214.stp'))), 'step')
  const d = describeModel(as1)
  assert.equal(d.meshes, 18)
  const colours = new Set(); as1.traverse((x) => { if (x.material) [].concat(x.material).forEach((m) => colours.add(m.color.getHexString())) })
  assert.ok(colours.size >= 4)
  // a file the kernel cannot read is refused, so the page falls back to its text
  await assert.rejects(loadModel(new TextEncoder().encode('ISO-10303-21;\nnot really'), 'step'))
  assert.equal(kindForExt('brep'), 'step')
  assert.equal(opens('step'), true)
})
