// Copied from the site's file viewer (apps/asoc-com/src/scripts/viewer/binkit.js, asoc.tools branch). Two changes: POLYLINEs inside blocks are joined, and TEXT keeps its angle. Change it there first.
// Small readers for formats a browser cannot draw by itself. Pure functions over bytes, no DOM, no libraries,
// so they run the same in the page and in node tests. Each returns plain data; viewer.js decides how to show it.

const u16le = (b, o) => b[o] | (b[o + 1] << 8)
const u32le = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0
const u16be = (b, o) => (b[o] << 8) | b[o + 1]
const u32be = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0
const ascii = (b, o, n) => String.fromCharCode(...b.subarray(o, o + n))

// ---- readable strings, for any binary ---------------------------------------
/** Runs of printable ASCII and of UTF-16LE text, at least `min` characters long, in file order. */
export function extractStrings(bytes, { min = 5, limit = 400 } = {}) {
  const out = []
  let run = ''
  for (let i = 0; i < bytes.length && out.length < limit; i++) {
    const c = bytes[i]
    if (c >= 32 && c < 127) run += String.fromCharCode(c)
    else { if (run.length >= min) out.push(run); run = '' }
  }
  if (run.length >= min && out.length < limit) out.push(run)
  // UTF-16LE (Office, Windows files): Latin, Greek, Cyrillic, Hebrew, Arabic and Indic letters, two bytes each.
  const wide = (c) => (c >= 32 && c < 127) || (c >= 160 && c < 0x0800) || (c >= 0x0900 && c < 0x0e00)
  for (const start of [0, 1]) {
    let w = ''
    for (let i = start; i + 1 < bytes.length && out.length < limit; i += 2) {
      const c = u16le(bytes, i)
      if (wide(c) && !(c < 127 && bytes[i + 1] !== 0 )) w += String.fromCharCode(c)
      else { if (w.length >= min && /\p{L}{3}/u.test(w)) out.push(w); w = '' }
    }
    if (w.length >= min && /\p{L}{3}/u.test(w) && out.length < limit) out.push(w)
  }
  return out
}

// ---- embedded JPEG previews (camera raw, and anything else that carries one) -----
/** Every complete baseline or progressive JPEG inside the bytes, biggest first: [{ start, end }]. */
export function findJpegs(bytes) {
  const found = []
  for (let i = 0; i + 4 < bytes.length; i++) {
    if (bytes[i] !== 0xff || bytes[i + 1] !== 0xd8 || bytes[i + 2] !== 0xff) continue
    // walk the marker segments to the scan, then look for EOI
    let p = i + 2, ok = false
    while (p + 4 <= bytes.length && bytes[p] === 0xff) {
      const m = bytes[p + 1]
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { p += 2; continue }
      const len = u16be(bytes, p + 2)
      if (len < 2) break
      if (m === 0xda) { ok = true; p += 2 + len; break }
      p += 2 + len
    }
    if (!ok) continue
    let e = -1
    for (let j = p; j + 1 < bytes.length; j++) if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) { e = j + 2; break }
    if (e < 0) continue
    found.push({ start: i, end: e })
    i = e - 1
  }
  return found.sort((a, b) => b.end - b.start - (a.end - a.start))
}

// ---- TIFF (and the first image of a TIFF-based raw) --------------------------------
function tiffReader(b) {
  const le = b[0] === 0x49
  const r16 = le ? u16le : u16be, r32 = le ? u32le : u32be
  if (r16(b, 2) !== 42) throw new Error('Not a TIFF file.')
  return { le, r16, r32 }
}
const TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 }

/** The tags of every top-level image (IFD) in a TIFF: [{ tag: [values] }]. */
export function tiffIfds(b, max = 8) {
  const { r16, r32 } = tiffReader(b)
  const ifds = []
  let off = r32(b, 4)
  const seen = new Set()
  while (off && off + 2 <= b.length && ifds.length < max && !seen.has(off)) {
    seen.add(off)
    const n = r16(b, off), tags = {}
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12
      if (e + 12 > b.length) break
      const tag = r16(b, e), type = r16(b, e + 2), count = r32(b, e + 4)
      const size = (TYPE_SIZE[type] || 1) * count
      const at = size <= 4 ? e + 8 : r32(b, e + 8)
      if (at + size > b.length || count > 1e6) continue
      const vals = []
      for (let k = 0; k < Math.min(count, 65536); k++) {
        if (type === 3) vals.push(r16(b, at + k * 2))
        else if (type === 4) vals.push(r32(b, at + k * 4))
        else if (type === 5) vals.push(r32(b, at + k * 8) / (r32(b, at + k * 8 + 4) || 1))
        else vals.push(b[at + k])
      }
      tags[tag] = type === 2 ? ascii(b, at, count).replace(/\0+$/, '') : vals
    }
    ifds.push(tags)
    off = r32(b, off + 2 + n * 12)
  }
  return ifds
}

function lzw(src, expected) {
  // TIFF LZW: MSB-first codes, 9 to 12 bits, "early change" (the width grows one code early).
  const out = new Uint8Array(expected)
  let op = 0, bit = 0, width = 9, next = 258, old = -1
  const pre = new Int32Array(4096), last = new Uint8Array(4096), len = new Uint16Array(4096)
  for (let i = 0; i < 256; i++) { pre[i] = -1; last[i] = i; len[i] = 1 }
  const first = (c) => { while (pre[c] >= 0) c = pre[c]; return last[c] }
  const emit = (c) => { const n = len[c]; let p = op + n - 1; for (let k = c; k >= 0 && p >= op; k = pre[k], p--) if (p < expected) out[p] = last[k]; op += n }
  const read = () => {
    if ((bit + width) > src.length * 8) return 257
    let v = 0
    for (let i = 0; i < width; i++, bit++) v = (v << 1) | ((src[bit >> 3] >> (7 - (bit & 7))) & 1)
    return v
  }
  while (op < expected) {
    const code = read()
    if (code === 257) break
    if (code === 256) { width = 9; next = 258; old = -1; continue }
    if (old < 0) { if (code > 255) break; emit(code); old = code; continue }
    if (code < next) { emit(code); if (next < 4096) { pre[next] = old; last[next] = first(code); len[next] = len[old] + 1; next++ } }
    else { if (next >= 4096) break; pre[next] = old; last[next] = first(old); len[next] = len[old] + 1; next++; emit(code) }
    old = code
    if (next + 1 >= (1 << width) && width < 12) width++
  }
  return out
}
function packbits(src, expected) {
  const out = new Uint8Array(expected)
  let i = 0, o = 0
  while (i < src.length && o < expected) {
    const n = (src[i++] << 24) >> 24
    if (n >= 0) { for (let k = 0; k <= n && o < expected; k++) out[o++] = src[i++] }
    else if (n !== -128) { const v = src[i++]; for (let k = 0; k < 1 - n && o < expected; k++) out[o++] = v }
  }
  return out
}
async function inflate(src) {
  const s = new Blob([src]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(s).arrayBuffer())
}

/** Decode the first full-size image of a TIFF to RGBA. Strips or tiles; none, LZW, deflate or PackBits; 8- or 16-bit. */
export async function decodeTiff(b) {
  const { le } = tiffReader(b)
  const ifds = tiffIfds(b)
  if (!ifds.length) throw new Error('No image in this TIFF.')
  // the biggest image that is not a reduced copy
  const t = ifds.filter((x) => x[256] && x[257]).sort((x, y) => (y[256][0] * y[257][0]) - (x[256][0] * x[257][0]))[0]
  if (!t) throw new Error('No image in this TIFF.')
  const W = t[256][0], H = t[257][0]
  const bps = (t[258] || [1])[0], spp = (t[277] || [1])[0], comp = (t[259] || [1])[0]
  const photo = (t[262] || [1])[0], pred = (t[317] || [1])[0], planar = (t[284] || [1])[0]
  if (![1, 5, 8, 32946, 32773].includes(comp)) throw new Error(`TIFF compression ${comp} is not decoded here (it is probably camera raw data or JPEG-in-TIFF).`)
  if (![1, 8, 16].includes(bps) || planar !== 1 || ![0, 1, 2, 3].includes(photo)) throw new Error('This TIFF layout is not decoded here.')
  const tiled = !!t[322]
  const tw = tiled ? t[322][0] : W, th = tiled ? t[323][0] : (t[278] || [H])[0]
  const offs = tiled ? t[324] : t[273], cnts = tiled ? t[325] : t[279]
  if (!offs || !cnts) throw new Error('This TIFF has no image data offsets.')
  const Bpp = bps === 1 ? 0 : (bps / 8) * spp
  const rowBytes = bps === 1 ? Math.ceil(tw * spp / 8) : tw * Bpp
  const rgba = new Uint8ClampedArray(W * H * 4)
  const across = Math.ceil(W / tw)
  const pal = t[320]
  for (let s = 0; s < offs.length; s++) {
    const raw = b.subarray(offs[s], offs[s] + cnts[s])
    const want = rowBytes * th
    let px = comp === 1 ? raw : comp === 5 ? lzw(raw, want) : comp === 32773 ? packbits(raw, want) : await inflate(raw)
    if (pred === 2 && bps === 8) { px = Uint8Array.from(px); for (let y = 0; y < th; y++) for (let x = spp; x < tw * spp; x++) px[y * rowBytes + x] = (px[y * rowBytes + x] + px[y * rowBytes + x - spp]) & 255 }
    const ox = tiled ? (s % across) * tw : 0, oy = tiled ? Math.floor(s / across) * th : s * th
    for (let y = 0; y < th; y++) {
      const Y = oy + y
      if (Y >= H) break
      for (let x = 0; x < tw; x++) {
        const X = ox + x
        if (X >= W) break
        const di = (Y * W + X) * 4
        let r, g, bl, a = 255
        if (bps === 1) { const bit = (px[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1; r = g = bl = (photo === 0 ? !bit : bit) ? 255 : 0 }
        else {
          const si = y * rowBytes + x * Bpp
          const v = (k) => (bps === 16 ? px[si + k * 2 + (le ? 1 : 0)] : px[si + k])
          if (photo === 2) { r = v(0); g = v(1); bl = v(2); if (spp > 3) a = v(3) }
          else if (photo === 3 && pal) { const i = v(0), n = pal.length / 3; r = pal[i] >> 8; g = pal[n + i] >> 8; bl = pal[2 * n + i] >> 8 }
          else { r = g = bl = photo === 0 ? 255 - v(0) : v(0); if (spp > 1) a = v(1) }
        }
        rgba[di] = r; rgba[di + 1] = g; rgba[di + 2] = bl; rgba[di + 3] = a
      }
    }
  }
  return { width: W, height: H, rgba, pages: ifds.length }
}

/** Camera details from a TIFF-based file (raw or plain): make, model, date, exposure. */
export function tiffDetails(b) {
  try {
    const t = tiffIfds(b)[0] || {}
    const d = {}
    if (t[271]) d.Make = t[271]
    if (t[272]) d.Model = t[272]
    if (t[306]) d.Date = t[306]
    if (t[305]) d.Software = t[305]
    return d
  } catch { return {} }
}

// ---- Photoshop: the flattened composite every PSD carries ------------------------
export function decodePsd(b) {
  if (ascii(b, 0, 4) !== '8BPS') throw new Error('Not a Photoshop document.')
  const ver = u16be(b, 4), ch = u16be(b, 12), H = u32be(b, 14), W = u32be(b, 18), depth = u16be(b, 22), mode = u16be(b, 24)
  if (depth !== 8) throw new Error(`${depth}-bit Photoshop files are not decoded here.`)
  if (![1, 3, 4].includes(mode)) throw new Error('Only grey, RGB and CMYK Photoshop files are decoded here.')
  let p = 26
  p += 4 + u32be(b, p) // colour mode data
  p += 4 + u32be(b, p) // image resources
  p += (ver === 2 ? 8 : 4) + (ver === 2 ? Number((BigInt(u32be(b, p)) << 32n) | BigInt(u32be(b, p + 4))) : u32be(b, p)) // layers
  const comp = u16be(b, p); p += 2
  const plane = W * H, planes = []
  if (comp === 0) for (let c = 0; c < ch; c++) planes.push(b.subarray(p + c * plane, p + (c + 1) * plane))
  else if (comp === 1) {
    const counts = []
    for (let i = 0; i < ch * H; i++) { counts.push(ver === 2 ? u32be(b, p) : u16be(b, p)); p += ver === 2 ? 4 : 2 }
    for (let c = 0; c < ch; c++) {
      const out = new Uint8Array(plane)
      for (let y = 0; y < H; y++) { const n = counts[c * H + y]; out.set(packbits(b.subarray(p, p + n), W), y * W); p += n }
      planes.push(out)
    }
  } else throw new Error('This Photoshop compression is not decoded here.')
  const rgba = new Uint8ClampedArray(plane * 4)
  for (let i = 0; i < plane; i++) {
    let r, g, bl
    if (mode === 1) r = g = bl = planes[0][i]
    else if (mode === 3) { r = planes[0][i]; g = planes[1][i]; bl = planes[2][i] }
    else { const k = planes[3] ? planes[3][i] / 255 : 1; r = planes[0][i] * k; g = planes[1][i] * k; bl = planes[2][i] * k }
    rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = bl
    rgba[i * 4 + 3] = mode === 3 && ch > 3 ? planes[3][i] : 255
  }
  return { width: W, height: H, rgba }
}

// ---- DXF: lines, polylines, circles, arcs, text -> SVG ------------------------------
export function parseDxf(text) {
  const lines = text.split(/\r?\n/)
  const pairs = []
  for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([parseInt(lines[i].trim(), 10), lines[i + 1]])
  const blocks = {}, ents = []
  let section = null, cur = null, block = null, target = ents
  const push = () => { if (cur) target.push(cur); cur = null }
  for (let i = 0; i < pairs.length; i++) {
    const [c, v] = pairs[i]
    const val = (v || '').trim()
    if (c === 0) {
      push()
      if (val === 'SECTION') { section = (pairs[i + 1] || [])[1]?.trim(); continue }
      if (val === 'ENDSEC') { section = null; continue }
      if (val === 'BLOCK') { block = { name: '', x: 0, y: 0, ents: [] }; target = block.ents; cur = { type: 'BLOCKHDR' }; continue }
      if (val === 'ENDBLK') { if (block) blocks[block.name] = block; block = null; target = ents; continue }
      if (section === 'ENTITIES' || section === 'BLOCKS') cur = { type: val, pts: [], layer: '' }
      continue
    }
    if (!cur) continue
    if (cur.type === 'BLOCKHDR') { if (c === 2) block.name = val; if (c === 10) block.x = +val; if (c === 20) block.y = +val; continue }
    const n = parseFloat(val)
    switch (c) {
      case 8: cur.layer = val; break
      case 1: cur.text = (cur.text || '') + val; break
      case 3: cur.text = (cur.text || '') + val; break
      case 2: cur.name = val; break
      case 10: cur.pts.push([n, 0]); break
      case 20: if (cur.pts.length) cur.pts[cur.pts.length - 1][1] = n; break
      case 11: cur.x2 = n; break
      case 21: cur.y2 = n; break
      case 40: cur.r = n; break
      case 41: cur.sx = n; break
      case 42: cur.sy = n; break
      case 50: cur.a1 = n; break
      case 51: cur.a2 = n; break
      case 70: cur.flags = n | 0; break
    }
  }
  push()
  // classic POLYLINE: following VERTEX entities until SEQEND
  const join = (ents) => {
    const flat = []
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i]
      if (e.type === 'POLYLINE') { const p = { type: 'LWPOLYLINE', pts: [], flags: e.flags, layer: e.layer }; while (ents[i + 1] && ents[i + 1].type === 'VERTEX') p.pts.push(ents[++i].pts[0]); if (ents[i + 1] && ents[i + 1].type === 'SEQEND') i++; flat.push(p) } else flat.push(e)
    }
    return flat
  }
  for (const b of Object.values(blocks)) b.ents = join(b.ents)
  return { entities: join(ents), blocks }
}

/** An SVG drawing of the parsed DXF, y up, fitted to its contents. */
export function dxfToSvg({ entities, blocks }, { maxDepth = 4 } = {}) {
  const parts = [], box = [Infinity, Infinity, -Infinity, -Infinity]
  const grow = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y) }
  const esc = (s) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))
  let count = 0
  const draw = (list, T, depth) => {
    for (const e of list) {
      if (count > 200000) return
      const P = (p) => T(p[0], p[1])
      if (e.type === 'LINE' && e.pts[0]) { const a = P(e.pts[0]), b = T(e.x2, e.y2); grow(...a); grow(...b); parts.push(`<line x1="${a[0]}" y1="${-a[1]}" x2="${b[0]}" y2="${-b[1]}"/>`); count++ }
      else if (e.type === 'LWPOLYLINE' && e.pts.length > 1) { const q = e.pts.map(P); q.forEach((p) => grow(...p)); parts.push(`<poly${e.flags & 1 ? 'gon' : 'line'} points="${q.map((p) => `${p[0]},${-p[1]}`).join(' ')}"/>`); count++ }
      else if ((e.type === 'CIRCLE' || e.type === 'ARC') && e.pts[0] && e.r) {
        const [cx, cy] = e.pts[0], a1 = e.type === 'ARC' ? e.a1 || 0 : 0, a2 = e.type === 'ARC' ? e.a2 ?? 360 : 360
        let sweep = a2 - a1; if (sweep <= 0) sweep += 360
        const steps = Math.max(8, Math.ceil(sweep / 6)), q = []
        for (let k = 0; k <= steps; k++) { const a = (a1 + sweep * k / steps) * Math.PI / 180; q.push(T(cx + e.r * Math.cos(a), cy + e.r * Math.sin(a))) }
        q.forEach((p) => grow(...p)); parts.push(`<polyline points="${q.map((p) => `${p[0]},${-p[1]}`).join(' ')}"/>`); count++
      } else if (e.type === 'SPLINE' && e.pts.length > 1) { const q = e.pts.map(P); q.forEach((p) => grow(...p)); parts.push(`<polyline class="sp" points="${q.map((p) => `${p[0]},${-p[1]}`).join(' ')}"/>`); count++ }
      else if (e.type === 'POINT' && e.pts[0]) { const a = P(e.pts[0]); grow(...a); parts.push(`<circle class="pt" cx="${a[0]}" cy="${-a[1]}" r="0.5"/>`); count++ }
      else if ((e.type === 'TEXT' || e.type === 'MTEXT') && e.pts[0] && e.text) { const a = P(e.pts[0]); grow(...a); parts.push(`<text x="${a[0]}" y="${-a[1]}" font-size="${e.r || 2.5}"${e.a1 ? ` transform="rotate(${-e.a1} ${a[0]} ${-a[1]})"` : ''}>${esc(e.text.replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;|[{}]/g, '').slice(0, 200))}</text>`); count++ }
      else if (e.type === 'INSERT' && depth < maxDepth && blocks[e.name] && e.pts[0]) {
        const bk = blocks[e.name], [ix, iy] = e.pts[0], sx = e.sx || 1, sy = e.sy || sx, rot = (e.a1 || 0) * Math.PI / 180
        const c = Math.cos(rot), s = Math.sin(rot)
        draw(bk.ents, (x, y) => { const lx = (x - bk.x) * sx, ly = (y - bk.y) * sy; return T(ix + lx * c - ly * s, iy + lx * s + ly * c) }, depth + 1)
      }
    }
  }
  draw(entities, (x, y) => [+x.toFixed(4), +y.toFixed(4)], 0)
  if (!isFinite(box[0])) return { svg: '', count: 0 }
  const w = box[2] - box[0] || 1, h = box[3] - box[1] || 1, pad = Math.max(w, h) * 0.03
  const sw = Math.max(w, h) / 800
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box[0] - pad} ${-box[3] - pad} ${w + 2 * pad} ${h + 2 * pad}"><g fill="none" stroke="currentColor" stroke-width="${sw}" vector-effect="non-scaling-stroke">${parts.join('')}</g></svg>`
  return { svg, count, width: w, height: h }
}

// ---- DWG: version and the preview picture AutoCAD saves inside ---------------------
const DWG_VERSIONS = { AC1006: 'R10', AC1009: 'R11/R12', AC1012: 'R13', AC1014: 'R14', AC1015: 'AutoCAD 2000', AC1018: 'AutoCAD 2004', AC1021: 'AutoCAD 2007', AC1024: 'AutoCAD 2010', AC1027: 'AutoCAD 2013', AC1032: 'AutoCAD 2018' }
export function dwgInfo(b) {
  const code = ascii(b, 0, 6)
  if (!/^AC10\d\d$/.test(code)) throw new Error('Not a DWG drawing.')
  const out = { code, version: DWG_VERSIONS[code] || code, preview: null }
  const at = u32le(b, 0x0d)
  if (at > 0 && at + 21 < b.length) {
    let p = at + 16 // sentinel
    p += 4 // overall size
    const n = b[p++]
    for (let i = 0; i < n && i < 8; i++) {
      const kind = b[p], start = u32le(b, p + 1), size = u32le(b, p + 5)
      p += 9
      if (start + size > b.length || !size) continue
      if (kind === 6) out.preview = { type: 'png', bytes: b.slice(start, start + size) }
      else if (kind === 2 && !out.preview) {
        // a DIB with no file header: give it one so the browser can draw it
        const dib = b.subarray(start, start + size)
        const hdr = u32le(dib, 0), bits = u16le(dib, 14), used = u32le(dib, 32)
        const palette = bits <= 8 ? (used || (1 << bits)) * 4 : 0
        const file = new Uint8Array(14 + size)
        file.set([0x42, 0x4d]); new DataView(file.buffer).setUint32(2, 14 + size, true); new DataView(file.buffer).setUint32(10, 14 + hdr + palette, true)
        file.set(dib, 14)
        out.preview = { type: 'bmp', bytes: file }
      }
    }
  }
  return out
}

// ---- STEP / IGES: the header, which names the file, the program and the schema --------
export function stepHeader(text) {
  const h = /HEADER;([\s\S]*?)ENDSEC;/.exec(text)
  if (!h) return {}
  const grab = (k) => { const m = new RegExp(`${k}\\s*\\(([\\s\\S]*?)\\);`).exec(h[1]); return m ? m[1].replace(/\s+/g, ' ').trim() : '' }
  const entities = (text.match(/^#\d+\s*=/gm) || []).length
  return { description: grab('FILE_DESCRIPTION'), name: grab('FILE_NAME'), schema: grab('FILE_SCHEMA'), entities }
}

// ---- tar, and gzip around anything ------------------------------------------------
export function listTar(b) {
  const out = []
  let p = 0, longName = null
  while (p + 512 <= b.length) {
    if (b[p] === 0) break
    const name = ascii(b, p, 100).replace(/\0.*$/s, '')
    const size = parseInt(ascii(b, p + 124, 12).replace(/\0.*$/s, '').trim() || '0', 8)
    const type = String.fromCharCode(b[p + 156] || 48)
    const prefix = ascii(b, p + 257, 6) === 'ustar\0' || ascii(b, p + 257, 5) === 'ustar' ? ascii(b, p + 345, 155).replace(/\0.*$/s, '') : ''
    const data = p + 512
    if (type === 'L') longName = new TextDecoder().decode(b.subarray(data, data + size)).replace(/\0.*$/s, '')
    else if (type !== 'x' && type !== 'g') out.push({ name: longName || (prefix ? `${prefix}/${name}` : name), size, offset: data, dir: type === '5' || name.endsWith('/') })
    if (type !== 'L') longName = null
    p = data + Math.ceil(size / 512) * 512
    if (!isFinite(size)) break
  }
  return out
}
export async function gunzip(b) {
  const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(s).arrayBuffer())
}
export function isTar(b) { return b.length >= 512 && ascii(b, 257, 5) === 'ustar' }

// ---- RAR: names and sizes (opening entries needs a decompressor this page does not carry) --
export function listRar(b) {
  const out = []
  if (ascii(b, 0, 7) === 'Rar!\x1a\x07\x01') {
    // RAR 5: blocks of CRC32, vint header size, vint type, ...
    let p = 8
    const vint = () => { let v = 0, shift = 0, c; do { c = b[p++]; v += (c & 0x7f) * 2 ** shift; shift += 7 } while (c & 0x80 && p < b.length); return v }
    while (p + 7 < b.length && out.length < 5000) {
      p += 4
      const hsize = vint(), start = p, type = vint(), flags = vint()
      let extra = 0, dataSize = 0
      if (flags & 1) extra = vint()
      if (flags & 2) dataSize = vint()
      if (type === 2) {
        const fflags = vint(), usize = vint(); vint() // attributes
        if (fflags & 2) p += 4
        if (fflags & 4) p += 4
        vint(); vint() // compression, host os
        const nlen = vint()
        out.push({ name: new TextDecoder().decode(b.subarray(p, p + nlen)), size: usize, dir: (fflags & 1) === 1 })
      }
      if (type === 5) break
      p = start + hsize + dataSize
    }
    return out
  }
  if (ascii(b, 0, 7) === 'Rar!\x1a\x07\x00') {
    let p = 7
    while (p + 7 < b.length && out.length < 5000) {
      const type = b[p + 2], flags = u16le(b, p + 3), hsize = u16le(b, p + 5)
      if (hsize < 7) break
      let add = flags & 0x8000 ? u32le(b, p + 7) : 0
      if (type === 0x74) {
        const usize = u32le(b, p + 11), nlen = u16le(b, p + 26)
        out.push({ name: new TextDecoder().decode(b.subarray(p + 32, p + 32 + nlen)).replace(/\0.*$/s, ''), size: usize, dir: (flags & 0xe0) === 0xe0 })
      }
      if (type === 0x7b) break
      p += hsize + add
    }
    return out
  }
  throw new Error('Not a RAR archive.')
}

// ---- 3D file details without drawing (used for tests and as a fallback) ------------
/** Triangle count and size of an STL, ascii or binary. */
export function stlInfo(b) {
  const ascii_ = /^solid[\s\S]{0,200}facet/.test(String.fromCharCode(...b.subarray(0, 300)))
  if (ascii_) return { triangles: (new TextDecoder().decode(b).match(/endfacet/g) || []).length, ascii: true }
  return { triangles: u32le(b, 80), ascii: false }
}
