// SPDX-License-Identifier: GPL-3.0-or-later
// Enough of Git to make commits any Git would accept: blobs, trees and commits, each named by its own SHA-1.
const utf8 = new TextEncoder(), bin = (h) => h.match(/../g).map((x) => parseInt(x, 16));
export function sha1(src) {
  const n = src.length, len = (n + 8 >> 6) + 1 << 6, b = new Uint8Array(len), v = new DataView(b.buffer); b.set(src); b[n] = 0x80; v.setUint32(len - 8, Math.floor(n / 0x20000000)); v.setUint32(len - 4, n << 3 >>> 0);
  const h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0], w = new Int32Array(80), rol = (x, k) => x << k | x >>> 32 - k;
  for (let o = 0; o < len; o += 64) { for (let i = 0; i < 80; i++) w[i] = i < 16 ? v.getInt32(o + i * 4) : rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1); let [A, B, C, D, E] = h; for (let i = 0; i < 80; i++) { const f = i < 20 ? B & C | ~B & D : i < 40 ? B ^ C ^ D : i < 60 ? B & C | B & D | C & D : B ^ C ^ D, k = [0x5A827999, 0x6ED9EBA1, 0x8F1BBCDC, 0xCA62C1D6][i / 20 | 0], t = rol(A, 5) + f + E + k + w[i] | 0; E = D; D = C; C = rol(B, 30); B = A; A = t; } h[0] = h[0] + A | 0; h[1] = h[1] + B | 0; h[2] = h[2] + C | 0; h[3] = h[3] + D | 0; h[4] = h[4] + E | 0; }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const object = (kind, body) => { const head = utf8.encode(`${kind} ${body.length}\0`), all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length); return sha1(all); };
export const blob = (text) => object('blob', utf8.encode(text));
/** files: { path: text } */
export function tree(files) {
  const here = new Map(); for (const [p, t] of Object.entries(files)) { const [head, ...rest] = p.split('/'); if (rest.length) { if (!here.has(head)) here.set(head, {}); here.get(head)[rest.join('/')] = t; } else here.set(head, t); }
  const rows = [...here].map(([name, v]) => (typeof v === 'string' ? { name, mode: '100644', id: blob(v), key: name } : { name, mode: '40000', id: tree(v), key: name + '/' })).sort((a, b) => (a.key < b.key ? -1 : 1));
  return object('tree', new Uint8Array(rows.flatMap((r) => [...utf8.encode(`${r.mode} ${r.name}\0`), ...bin(r.id)])));
}
export const commit = ({ files, parent, who, when, zone = '+0000', message }) => object('commit', utf8.encode(`tree ${tree(files)}\n${parent ? `parent ${parent}\n` : ''}author ${who} ${when} ${zone}\ncommitter ${who} ${when} ${zone}\n\n${message}\n`));
