// Eight good shots on one plate, then three more, then yours. Shots are points in the phone's frame; every number comes from the app's own arithmetic.
import { L, pose, baseline, score, MIN_REPS } from './crocodyl-engine.js'; import { at, joints, norm, T } from './crocodyl-shot.js'; import { SIL } from './crocodyl-sil.js'; import { noise } from './crocodyl-smoke.js';
const M = 2.2, K = 2.2; // metres across and up the phone's frame
let seed = 20261223; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, g = () => (rnd() + rnd() + rnd() - 1.5) * 1.35;
export const HOLD = joints(at(5));
const shot = (sd, mv = {}) => { const f = {}; for (const k in HOLD) { const p = norm(HOLD[k]), m = mv[k] || [0, 0]; f[k] = [p[0] + (g() * sd + m[0]) / M, p[1] + (g() * sd - m[1]) / K]; } return f; };
export const measure = (f, h = 2.4, d = .9) => ({ ...pose(f), holdDurationS: h, drawDurationS: d });
export const GOOD = Array.from({ length: MIN_REPS }, () => { const f = shot(.0075); f.n = measure(f, 2.4 + g() * .22, .9 + g() * .07); return f; });
export const BASE = baseline(GOOD.map((f) => f.n));
const mk = (sd, mv, h, d) => { const f = shot(sd, mv); f.n = measure(f, h, d); f.r = score(BASE, f.n); return f; };
export const THREE = [mk(.004, {}, 2.37, .9), mk(.0055, {}, 2.5, .93), mk(.004, { [L.REL]: [.018, .072], [L.RWR]: [.006, .006] }, 2.1, .88)];
export const live = (f) => { f.n = measure(f, 2.4, .9); f.r = score(BASE, f.n); return f; };
export const copy = (f) => { const o = {}; Object.values(L).forEach((k) => { o[k] = f[k].slice(); }); return o; };

/** place: x0,y0 of the frame's top left and s pixels a metre */
export const put = (p, B) => [B.x + p[0] * M * B.s, B.y + p[1] * K * B.s];
/* the shadow moves with the points: each piece turns and stretches with the two joints it hangs between, the trunk leans with all four of its own */
const mm = ([x, y]) => [x * M + .20 - .825, 1.98 - y * K], hold = joints(at(5)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const span = (a, b, c, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, n = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1e-6, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [(d[0] - c[0]) / n, (d[1] - c[1]) / n], k = n / l; return (x, y) => { const p = ((x - a[0]) * u[0] + (y - a[1]) * u[1]) * k, q = (y - a[1]) * u[0] - (x - a[0]) * u[1]; return [c[0] + p * v[0] - q * v[1], c[1] + p * v[1] + q * v[0]]; }; };
/* where the string meets the limbs */
const TIP = (() => { const b = SIL.bow[0], p = []; for (let i = 0; i < b.length; i += 2) p.push([b[i] / 1000, b[i + 1] / 1000]); p.sort((a, c) => a[1] - c[1]); return [p[p.length - 1], p[0]]; })();
const cl = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function pieces(f) {
  const r = (k) => hold[k], n = (k) => mm(f[k]), d = (k) => { const a = r(k), b = n(k); return [b[0] - a[0], b[1] - a[1]]; }, D = { ls: d(L.LSH), rs: d(L.RSH), lh: d(L.LHIP), rh: d(L.RHIP), w: d(L.LWR) }, hy = r(L.LHIP)[1], sy = r(L.LSH)[1];
  const trunk = (x, y) => { const v = cl((y - hy) / (sy - hy)), u = cl((x + .1) / .2), q = (i) => (D.rh[i] * (1 - u) + D.lh[i] * u) * (1 - v) + (D.rs[i] * (1 - u) + D.ls[i] * u) * v; return [x + q(0), y + q(1)]; }, seg = (a, b) => span(r(a), r(b), n(a), n(b));
  return { torso: trunk, head: span(mid(r(L.LSH), r(L.RSH)), r(L.NOSE), mid(n(L.LSH), n(L.RSH)), n(L.NOSE)), uL: seg(L.LSH, L.LEL), fL: seg(L.LEL, L.LWR), uR: seg(L.RSH, L.REL), fR: seg(L.REL, L.RWR), lL: seg(L.LHIP, L.LAN), lR: seg(L.RHIP, L.RAN), bow: (x, y) => [x + D.w[0], y + D.w[1]] };
}
const px = (p, B) => [B.x + (p[0] + .825 - .20) * B.s, B.y + (1.98 - p[1]) * B.s], trace = (x, list, fn, B, dx) => list.forEach((q) => { const o = []; for (let i = 0; i < q.length; i += 2) { const p = px(fn(q[i] / 1000, q[i + 1] / 1000), B); o.push([p[0] - dx, p[1]]); } const h = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e = h(o[o.length - 1], o[0]); x.moveTo(...e); o.forEach((p, i) => { const m = h(p, o[(i + 1) % o.length]); x.quadraticCurveTo(p[0], p[1], m[0], m[1]); }); x.closePath(); });
/** drawn far off the canvas so that only its blur falls on it: the one soft edge every browser has */
const soft = (x, col, al, blur, path) => { const k = x.getTransform().a, far = 6000; x.save(); x.globalAlpha = al; x.fillStyle = '#000'; x.shadowColor = col; x.shadowBlur = blur * k; x.shadowOffsetX = far * k; x.beginPath(); path(far); x.fill('nonzero'); x.restore(); };
/** One archer as smoke: the outline, softened, then pushed about and worn thin by the same noise the wall uses. It is worked out small and laid down large, since smoke has no edges to lose. Eight of these over each other are the archer's normal */
const R = 76, GW = 167, GH = 175, OFF = { x: .375 * R, y: .24 * R, s: R }; let grain = null, small = null;
export function shape(x, f, B, col, al, seed = 0, t = 0) {
  if (!small) { const c = document.createElement('canvas'); c.width = GW; c.height = GH; small = { c, g: c.getContext('2d', { willReadFrequently: true }) }; grain = noise(128); }
  const { c, g } = small, T = pieces(f), v = [1, 3, 5].map((k) => parseInt(col.slice(k, k + 2), 16)); g.clearRect(0, 0, GW, GH);
  soft(g, '#ffffff', 1, 5.4, (far) => { ['torso', 'head', 'uL', 'fL', 'uR', 'fR', 'lL', 'lR'].forEach((k) => trace(g, SIL[k], T[k], OFF, far)); [[L.LEL, .040], [L.REL, .043], [L.LSH, .055], [L.RSH, .055]].forEach(([k, r]) => { const p = px(mm(f[k]), OFF); g.moveTo(p[0] - far + r * R, p[1]); g.arc(p[0] - far, p[1], r * R, 0, Math.PI * 2); }); });
  const pic = g.getImageData(0, 0, GW, GH), o = pic.data, src = new Uint8Array(GW * GH); for (let i = 0; i < src.length; i++) src[i] = o[i * 4 + 3];
  const nz = (a, b, ch) => { a = (a - Math.floor(a)) * 128; b = (b - Math.floor(b)) * 128; const i = a & 127, j = b & 127, u = a - Math.floor(a), w = b - Math.floor(b), I = (i + 1) & 127, J = (j + 1) & 127, q = (m, n) => grain[(n * 128 + m) * 4 + ch]; return ((q(i, j) * (1 - u) + q(I, j) * u) * (1 - w) + (q(i, J) * (1 - u) + q(I, J) * u) * w) / 255; };
  /* the same outline out of focus, by two passes of a sliding mean each way: how much body there is around a point */
  const wide = Float32Array.from(src, (v) => v / 255), line = new Float32Array(Math.max(GW, GH)), slide = (at, step, n, q) => { let sum = 0; for (let i = 0; i < n; i++) line[i] = wide[at + i * step]; for (let i = -q; i < n; i++) { sum += (i + q < n ? line[i + q] : 0) - (i - q - 1 >= 0 ? line[i - q - 1] : 0); if (i >= 0) wide[at + i * step] = sum / (2 * q + 1); } };
  for (let r = 0; r < 2; r++) { for (let j = 0; j < GH; j++) slide(j * GW, 1, GW, 2); for (let i = 0; i < GW; i++) slide(i, GW, GH, 2); }
  const look = (from, k) => (a, b) => { const i = Math.round(a), j = Math.round(b); return i < 0 || j < 0 || i >= GW || j >= GH ? 0 : from[j * GW + i] * k; }, d = look(src, 1 / 255), far = look(wide, 1), st = (a, b, w) => { w = cl((w - a) / (b - a)); return w * w * (3 - 2 * w); };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const q = (j * GW + i) * 4, X = i / R + seed * .37, Y = -j / R + seed * .61, near = far(i, j), low = far(i, j + 11); o[q] = v[0]; o[q + 1] = v[1]; o[q + 2] = v[2]; o[q + 3] = 0; if (near + low < .004 && ![[-10, 3], [10, 3], [-19, 13], [19, 13], [-10, 21], [10, 21]].some(([a, b]) => far(i + a, j + b) > .002)) continue;
    const ax = nz(X * .42, Y * .42 - t * .04, 0) - .5, ay = nz(X * .42, Y * .42 - t * .04, 1) - .5, bx = nz(X * .95 + .37, Y * .95 - t * .08, 1) - .5, by = nz(X * .95 + .37, Y * .95 - t * .08, 0) - .5, k = 1 - .72 * st(.15, .85, near), I = i + (ax * .10 + bx * .035) * k * R, J = j - (ay * .10 + by * .035) * k * R;
    const b = far(I, J), str = nz(X * 2.1 + ax * .8 + bx * .25, Y * .5 - t * .08, 1), up = cl(b - far(i + ax * .2 * R, j - 8)); let e = d(I, J) * .38 + b * .62; e -= (.36 * (str - .36) + .8 * up) * e * (1.12 - e);
    const body = st(.08, .8, e) * (.44 + .24 * st(.35, .95, b) + .3 * nz(X * .46 + ax * .4, Y * .42 - t * .06, 0)) * (1 - .45 * up), w = Math.max(far(i + (ax * .30 + bx * .08) * R, j - (ay * .2 - .10) * R), .55 * far(i + (ax * .32 + bx * .10) * R, j - (ay * .2 - .19) * R));
    o[q + 3] = 255 * cl(body + w * st(.22, .86, str) * .62 * (1 - st(.02, .7, e)) * (1 - body));
  }
  g.putImageData(pic, 0, 0); x.save(); x.globalAlpha = al; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, B.x - .375 * B.s, B.y - .24 * B.s, GW / R * B.s, GH / R * B.s); x.restore();
}
/** the same archer as lines through the points the app reads */
export function lines(x, f, B, col, w, al = 1) { const P = (k) => put(f[k], B), l = P(L.LSH), r = P(L.RSH), m = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2], go = (...q) => { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }; x.globalAlpha = al; x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; go(P(L.RWR), P(L.REL), r, l, P(L.LEL), P(L.LWR)); go(r, P(L.RHIP), P(L.RAN)); go(l, P(L.LHIP), P(L.LAN)); go(P(L.RHIP), P(L.LHIP)); go(m, P(L.NOSE)); x.globalAlpha = 1; }
/** bow, string and arrow, hung on the two hands */
export function bowLine(x, f, B, col, w, al = 1) {
  const T = pieces(f), W = T.bow, d = mm(f[L.RWR]), n0 = at(5), k = hold[L.RWR], nk = px([d[0] + n0.nock[0] - k[0], d[1] + n0.nock[1] - k[1]], B), tip = [TIP[0], TIP[1]].map((p) => px(W(...p), B)), rest = px(W(n0.bow[0] + .03, n0.nock[1]), B); soft(x, col, al * .8, .004 * B.s, (far) => trace(x, SIL.bow, W, B, far));
  x.globalAlpha = al; x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = w * .6; x.beginPath(); x.moveTo(...tip[0]); x.lineTo(...nk); x.lineTo(...tip[1]); x.stroke(); x.lineWidth = w; x.beginPath(); x.moveTo(...nk); x.lineTo(...rest); x.stroke(); x.globalAlpha = 1;
}
