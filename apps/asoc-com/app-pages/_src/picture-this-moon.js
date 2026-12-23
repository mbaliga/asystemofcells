/* The part of the spec about a moon and a pole, for this one known scene: a directional light, the ground plane, and what stands in the way.
   Works out only the light the moon adds, and lays it over the picture taken without one. */
import { clamp, sm } from './lib.js';
export const CAM = { l: { tv: .47, shift: .168, asp: 1.76, pole: [-2.7, 9.6, 4.35], by: 1.30, boat: [.80, 1.95], home: [.33, .335] }, p: { tv: .60, shift: .162, asp: 900 / 1560, pole: [-1.75, 9.6, 4.75], by: 1.16, boat: [.17, 1.95], home: [.17, .272] } }, CY = 1.7, EX = 2.3;
const aces = (x) => Math.min(1, x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14)) ** (1 / 2.2) * 255, FW = new Uint8Array(4096), INV = new Float32Array(256); for (let i = 0; i < 4096; i++) FW[i] = aces(i / 512); { let k = 0; for (let v = 0; v < 256; v++) { while (k < 4095 && aces(k / 512) < v) k++; INV[v] = k; } }
export function moonlight(maps, base, side, wide) {
  const C = CAM[side], w = wide, h = Math.round(w / C.asp), g = (im) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }, A = g(maps.albedo), Q = g(maps.normal), B = g(base), out = document.createElement('canvas'); out.width = w; out.height = h; const ox = out.getContext('2d'), im = ox.createImageData(w, h), D = im.data;
  const U = new Float32Array(w), V = new Float32Array(h), n = w * h, kind = new Uint8Array(n), NX = new Float32Array(n), NY = new Float32Array(n), NZ = new Float32Array(n), cls = g(maps.kind); for (let x = 0; x < w; x++) U[x] = ((x + .5) / w - .5) * 2 * C.tv * C.asp; for (let y = 0; y < h; y++) V[y] = (.5 - (y + .5) / h) * 2 * C.tv + C.shift;
  for (let i = 0; i < n; i++) { const a = i * 4, s = Q[a + 2], c = cls[a]; kind[i] = s < 100 ? 0 : c > 228 ? 1 : c > 160 ? 2 : c > 90 ? 3 : 4; NX[i] = Q[a] / 127.5 - 1; NY[i] = Q[a + 1] / 127.5 - 1; NZ[i] = -Math.sqrt(Math.max(0, 1 - NX[i] ** 2 - NY[i] ** 2)); }
  const noise = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.547; return v - Math.floor(v); }, NS = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) NS[y * w + x] = noise(Math.floor(x / 5 + (y % 3) * 1.7), y);
  const mask = document.createElement('canvas'); mask.width = w; mask.height = h; { const x = mask.getContext('2d'), m = x.createImageData(w, h); for (let i = 0; i < n; i++) m.data[i * 4 + 3] = 255 - Q[i * 4 + 2]; x.putImageData(m, 0, 0); }
  return {
    canvas: out, mask, w, h, cam: C,
    light(mu, mv) {
      const l = 1 / Math.hypot(mu, mv, 1), lx = mu * l, ly = mv * l, lz = l, [px, pz, ph] = C.pole, S = 512 * EX, cr = .30 * 1.45 * S, cg = .38 * 1.45 * S, cb = .56 * 1.45 * S;
      for (let y = 0, i = 0; y < h; y++) { const v = V[y]; for (let x = 0; x < w; x++, i++) {
        const a = i * 4, u = U[x], k = kind[i]; let r = 0, gg = 0, b = 0;
        if (!k) { const dx = u - mu, dy = v - mv, d = Math.sqrt(dx * dx + dy * dy) * l, q = (Math.exp(-d * 8) * .6 + Math.exp(-d * 30) * .9) * S; r = .055 * q; gg = .070 * q; b = .110 * q; }
        else {
          let c = NX[i] * lx + NY[i] * ly + NZ[i] * lz; if (k === 1) c = ly; else if (k === 2) c = ly; if (k === 4 && A[a] > 180) c = c > 0 ? c : -c * .3; /* paper lets some through */ if (c < 0) c = 0;
          if (k === 1) { const z = CY / -v, X = u * z, t = pz - z; if (t > 0) { const sx = X + mu * t, ht = mv * t, e = Math.abs(sx - px), p = .02 * t + .012; if (ht < ph) c *= sm(.075 - p * .5, .075 + p, e); else c *= 1; const arm = Math.abs(ht - ph + .42); if (e < .66) c *= sm(.045 - p * .4, .045 + p, arm); if (ht < .35) c *= sm(.12, .15 + p, e); } }
          else if (k === 2) { const z = (CY - C.by) / -v, X = u * z, t = C.boat[1] - z; if (t > -.06) { const sx = X + mu * t - C.boat[0], ht = Math.max(0, mv * t), hull = ht < .16 ? .30 * (.45 + ht / .29) : 0, sail = ht < .275 ? .15 * (1 - ht / .275) : 0, half = Math.max(hull, sail); if (half > 0) c *= sm(half - .012, half + .02 + .02 * t, Math.abs(sx)); } }
          const al = c / 255 * (k === 1 || k === 2 ? 1.6 : .6); r = A[a] * al * cr; gg = A[a + 1] * al * cg; b = A[a + 2] * al * cb;
          if (k === 3 || k === 1) { const du = u - mu, dv = -v - mv, q = Math.exp(-(du * du) / (k === 3 ? .0042 : .0075)) * Math.exp(-(dv * dv) / .11) * (k === 3 ? (NS[i] > .52 ? 1.5 : .12) : .10 * (A[a] < 34 ? 2.4 : .5)) * S * .42; r += q; gg += q * 1.02; b += q * 1.08; }
        }
        const j = (c, e) => { const o = B[a + c], t = INV[o] + e; const z = FW[t > 4095 ? 4095 : t | 0] - o; return z > 0 ? z : 0; };
        D[a] = j(0, r); D[a + 1] = j(1, gg); D[a + 2] = j(2, b); D[a + 3] = 255;
      } } ox.putImageData(im, 0, 0);
    }
  };
}
/** the disc, once */
export function moonDisc(px) { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), im = x.createImageData(px, px), h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.547; return v - Math.floor(v); }, nz = (X, Y) => { const i = Math.floor(X), j = Math.floor(Y); let f = X - i, g = Y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const L = (a, b, t) => a + (b - a) * t; return L(L(h2(i, j), h2(i + 1, j), f), L(h2(i, j + 1), h2(i + 1, j + 1), f), g); }, fbm = (X, Y) => .5 * nz(X, Y) + .25 * nz(X * 2.1, Y * 2.1 + 7) + .125 * nz(X * 4.3 + 3, Y * 4.3) + .0625 * nz(X * 8.7, Y * 8.7 + 9);
  for (let y = 0; y < px; y++) for (let X = 0; X < px; X++) { const u = (X + .5) / px * 2 - 1, v = 1 - (y + .5) / px * 2, r = Math.hypot(u, v), s = .62 + .46 * sm(.30, .56, fbm(u * 1.9 + 9, v * 1.9 + 3)), a = (y * px + X) * 4; im.data[a] = aces(.62 * s * s * EX); im.data[a + 1] = aces(.64 * s * s * EX); im.data[a + 2] = aces(.67 * s * s * EX); im.data[a + 3] = 255 * clamp((1 - r) * px / 2); } x.putImageData(im, 0, 0); return c; }
