// A small synchronous inflate (RFC 1951), standing in for the "fflate" package the viewer's archive.ts imports.
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
const tree = (len) => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(len.length); for (const l of len) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; len.forEach((l, i) => { if (l) s[o[l]++] = i; }); return { c, s }; };
let FL, FD;
export function inflateSync(src, opt = {}) {
  let out = opt.out || new Uint8Array(Math.max(1024, src.length * 4)), n = 0, p = 0, bit = 0, buf = 0;
  const need = (k) => { if (n + k > out.length) { const b = new Uint8Array(Math.max(out.length * 2, n + k)); b.set(out.subarray(0, n)); out = b; } };
  const bits = (k) => { while (bit < k) { if (p >= src.length) throw Error('Unexpected end of compressed data'); buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << k) - 1); buf >>>= k; bit -= k; return v; };
  const sym = (t) => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.s[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw Error('Bad compressed data'); };
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2);
    if (type === 0) { buf = 0; bit = 0; const l = src[p] | (src[p + 1] << 8); p += 4; need(l); out.set(src.subarray(p, p + l), n); n += l; p += l; continue; }
    if (type === 3) throw Error('Bad compressed data');
    let L, D;
    if (type === 1) { if (!FL) { const l = new Uint8Array(288).fill(8, 0, 144).fill(9, 144, 256).fill(7, 256, 280).fill(8, 280); FL = tree(l); FD = tree(new Uint8Array(30).fill(5)); } L = FL; D = FD; } else {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19); for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3);
      const C = tree(cl), len = new Uint8Array(hl + hd); for (let i = 0; i < hl + hd;) { const s = sym(C); if (s < 16) len[i++] = s; else { const prev = s === 16 ? len[i - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) len[i++] = prev; } }
      L = tree(len.slice(0, hl)); D = tree(len.slice(hl));
    }
    for (;;) { const s = sym(L); if (s < 256) { need(1); out[n++] = s; } else if (s === 256) break; else { const len = LB[s - 257] + bits(LX[s - 257]), d = sym(D), dist = DB[d] + bits(DX[d]); if (dist > n) throw Error('Bad compressed data'); need(len); for (let i = 0; i < len; i++, n++) out[n] = out[n - dist]; } }
  }
  return n === out.length ? out : out.slice(0, n);
}
export function gunzipSync(b) {
  if (b[0] !== 31 || b[1] !== 139) throw Error('Invalid gzip data'); const f = b[3]; let p = 10; if (f & 4) p += 2 + (b[p] | b[p + 1] << 8); if (f & 8) while (b[p++]); if (f & 16) while (b[p++]); if (f & 2) p += 2; return inflateSync(b.subarray(p));
}
export const unzlib = (b) => inflateSync(b.subarray(2));
export const unzipSync = () => { throw Error('not here'); };
export const strFromU8 = (b) => new TextDecoder().decode(b);
