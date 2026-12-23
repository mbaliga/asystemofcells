// SPDX-License-Identifier: AGPL-3.0-or-later
// A small zip writer and the MD5 that Bambu printers check a sliced file with.
const enc = new TextEncoder(), TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n })
export function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
async function squeeze(b) {
  if (typeof CompressionStream === 'undefined') return null
  try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) } catch { return null }
}
/** entries: [[name, text or bytes]], in order. */
export async function zip(entries, when = new Date()) {
  const out = [], dir = []; let at = 0
  const time = when.getHours() << 11 | when.getMinutes() << 5 | when.getSeconds() >> 1, date = Math.max(0, when.getFullYear() - 1980) << 9 | when.getMonth() + 1 << 5 | when.getDate()
  for (const [name, body] of entries) {
    const raw = typeof body === 'string' ? enc.encode(body) : body, n = enc.encode(name), small = raw.length > 120 ? await squeeze(raw) : null, packed = small && small.length < raw.length, data = packed ? small : raw
    const head = new DataView(new ArrayBuffer(26)); head.setUint16(0, 20, true); head.setUint16(2, 0x800, true); head.setUint16(4, packed ? 8 : 0, true); head.setUint16(6, time, true); head.setUint16(8, date, true)
    head.setUint32(10, crc32(raw), true); head.setUint32(14, data.length, true); head.setUint32(18, raw.length, true); head.setUint16(22, n.length, true)
    const h = new Uint8Array(head.buffer); out.push(Uint8Array.of(0x50, 0x4b, 3, 4), h, n, data)
    const tail = new DataView(new ArrayBuffer(14)); tail.setUint32(10, at, true)
    dir.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), h, new Uint8Array(tail.buffer, 0, 14), n); at += 30 + n.length + data.length
  }
  const size = dir.reduce((s, b) => s + b.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true)
  const all = new Uint8Array(at + size + 22); let p = 0; for (const b of [...out, ...dir, new Uint8Array(end.buffer)]) { all.set(b, p); p += b.length } return all
}
const K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0), R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
export function md5(b) {
  const n = b.length, len = ((n + 8 >> 6) + 1) * 64, S = Int32Array.of(0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476), block = new Uint8Array(64), w = new DataView(block.buffer)
  for (let o = 0; o < len; o += 64) {
    if (o + 64 <= n) block.set(b.subarray(o, o + 64)); else { block.fill(0); if (o < n) block.set(b.subarray(o, n)); if (n >= o && n < o + 64) block[n - o] = 128; if (o + 64 === len) { w.setUint32(56, n * 8 >>> 0, true); w.setUint32(60, Math.floor(n / 2 ** 29), true) } }
    let [A, B, C, D] = S
    for (let i = 0; i < 64; i++) { const q = i >> 4; let f, g; if (q === 0) { f = B & C | ~B & D; g = i } else if (q === 1) { f = D & B | ~D & C; g = 5 * i + 1 & 15 } else if (q === 2) { f = B ^ C ^ D; g = 3 * i + 5 & 15 } else { f = C ^ (B | ~D); g = 7 * i & 15 } f = f + A + K[i] + w.getInt32(g * 4, true) | 0; A = D; D = C; C = B; const r = R[q * 4 + (i & 3)]; B = B + (f << r | f >>> 32 - r) | 0 }
    S[0] += A; S[1] += B; S[2] += C; S[3] += D
  }
  return [...new Uint8Array(S.buffer)].map((v) => v.toString(16).padStart(2, '0')).join('')
}
