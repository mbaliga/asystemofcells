// SPDX-License-Identifier: GPL-3.0-or-later
// SHA-256 without waiting: a record has thousands of lines and each needs the hash of the one before it.
const K = new Uint32Array(64), H0 = new Uint32Array(8);
{
  let n = 2, i = 0;
  const frac = (x) => ((x - Math.floor(x)) * 0x100000000) | 0;
  while (i < 64) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) { if (i < 8) H0[i] = frac(Math.pow(n, 1 / 2)); K[i++] = frac(Math.pow(n, 1 / 3)); }
    n++;
  }
}
const utf8 = new TextEncoder();
const W = new Uint32Array(64);

export function sha256(input) {
  const src = typeof input === 'string' ? utf8.encode(input) : input;
  const len = src.length, total = ((len + 8) >> 6) + 1;
  const h = Uint32Array.from(H0);
  const tail = new Uint8Array(((len & 63) < 56 ? 1 : 2) * 64);
  const whole = len >> 6;
  tail.set(src.subarray(whole * 64));
  tail[len & 63] = 0x80;
  const bits = len * 8, tv = new DataView(tail.buffer);
  tv.setUint32(tail.length - 8, Math.floor(bits / 0x100000000)); tv.setUint32(tail.length - 4, bits >>> 0);
  for (let b = 0; b < total; b++) {
    const from = b < whole ? src : tail, at = b < whole ? b * 64 : (b - whole) * 64;
    for (let i = 0; i < 16; i++) { const p = at + i * 4; W[i] = (from[p] << 24) | (from[p + 1] << 16) | (from[p + 2] << 8) | from[p + 3]; }
    for (let i = 16; i < 64; i++) {
      const x = W[i - 15], y = W[i - 2];
      W[i] = W[i - 16] + W[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10));
    }
    let [A, B, C, D, E, F, G, H] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (H + (((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7))) + ((E & F) ^ (~E & G)) + K[i] + W[i]) | 0;
      const t2 = ((((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10))) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      H = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    h[0] += A; h[1] += B; h[2] += C; h[3] += D; h[4] += E; h[5] += F; h[6] += G; h[7] += H;
  }
  let out = '';
  for (const v of h) out += v.toString(16).padStart(8, '0');
  return out;
}
export const byteLength = (s) => utf8.encode(s).length;
