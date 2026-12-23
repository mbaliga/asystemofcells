// Eight good shots on one plate, then three more, then yours. Shots are points in the phone's frame; every number comes from the app's own arithmetic.
import { L, pose, baseline, score, MIN_REPS } from './crocodyl-engine.js'; import { at, joints, norm, T } from './crocodyl-shot.js';
const M = 1.65, K = 2.2; // metres across and up the phone's frame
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
const LIMB = [[[L.LSH, L.LEL], .044, .036], [[L.LEL, L.LWR], .036, .026], [[L.RSH, L.REL], .046, .038], [[L.REL, L.RWR], .037, .026], [[L.LHIP, L.LAN], .070, .036], [[L.RHIP, L.RAN], .070, .036]];
const taper = (x, a, b, ra, rb) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]); x.moveTo(a[0] - Math.sin(an) * ra, a[1] + Math.cos(an) * ra); x.arc(a[0], a[1], ra, an + Math.PI / 2, an + Math.PI * 1.5); x.arc(b[0], b[1], rb, an - Math.PI / 2, an + Math.PI / 2); x.closePath(); };
/** one archer as a soft shape, filled once so nothing doubles up: eight of these laid over each other are the archer's normal */
export function shape(x, f, B, col, al) {
  const P = (k) => put(f[k], B), s = B.s, O = (c, rx, ry, r = 0) => { x.moveTo(c[0] + Math.cos(r) * rx, c[1] + Math.sin(r) * rx); x.ellipse(c[0], c[1], rx, ry, r, 0, Math.PI * 2); x.closePath(); }; x.globalAlpha = al; x.fillStyle = col; x.beginPath(); LIMB.forEach(([[a, b], ra, rb]) => taper(x, P(a), P(b), ra * s, rb * s));
  const l = P(L.LSH), r = P(L.RSH), a = P(L.LHIP), b = P(L.RHIP), bw = P(L.LWR), dw = P(L.RWR), be = P(L.LEL), de = P(L.REL), go = (p, q, d) => { const n = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / n * d, p[1] + (p[1] - q[1]) / n * d]; };
  taper(x, bw, go(bw, be, .085 * s), .027 * s, .032 * s); taper(x, dw, go(dw, de, .085 * s), .026 * s, .024 * s); [[L.LAN, 1], [L.RAN, -1]].forEach(([k, d]) => { const p = P(k); taper(x, p, [p[0] + d * .02 * s, p[1] + .055 * s], .036 * s, .040 * s); });
  x.moveTo(r[0] - .03 * s, r[1] - .035 * s); x.quadraticCurveTo((l[0] + r[0]) / 2, l[1] - .065 * s, l[0] + .03 * s, l[1] - .035 * s); x.bezierCurveTo(l[0] + .05 * s, l[1] + .16 * s, a[0] + .02 * s, a[1] - .25 * s, a[0] + .068 * s, a[1] + .02 * s); x.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + .16 * s, b[0] - .068 * s, b[1] + .02 * s); x.bezierCurveTo(b[0] - .02 * s, b[1] - .25 * s, r[0] - .05 * s, r[1] + .16 * s, r[0] - .03 * s, r[1] - .035 * s); x.closePath();
  const n = P(L.NOSE), h = [n[0] - .098 * s, n[1] - .040 * s]; O(h, .094 * s, .100 * s); O([h[0] + .028 * s, h[1] + .062 * s], .062 * s, .062 * s); taper(x, [h[0] - .01 * s, h[1] + .07 * s], [(l[0] + r[0]) / 2, l[1]], .05 * s, .06 * s); taper(x, [h[0] + .05 * s, h[1] - .034 * s], [h[0] + .165 * s, h[1] - .012 * s], .012 * s, .007 * s); x.fill('nonzero'); x.globalAlpha = 1;
}
/** the same archer as lines through the points the app reads */
export function lines(x, f, B, col, w, al = 1) { const P = (k) => put(f[k], B), l = P(L.LSH), r = P(L.RSH), m = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2], go = (...q) => { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }; x.globalAlpha = al; x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; go(P(L.RWR), P(L.REL), r, l, P(L.LEL), P(L.LWR)); go(r, P(L.RHIP), P(L.RAN)); go(l, P(L.LHIP), P(L.LAN)); go(P(L.RHIP), P(L.LHIP)); go(m, P(L.NOSE)); x.globalAlpha = 1; }
/** bow, string and arrow, hung on the two hands */
export function bowLine(x, f, B, col, w, al = 1) {
  const s = B.s, b = put(f[L.LWR], B), d = put(f[L.RWR], B), o = [b[0] + .102 * s, b[1] - .035 * s], n = [d[0] + .115 * s, d[1] - .014 * s]; x.globalAlpha = al; x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = w * 1.7; x.beginPath(); [1, -1].forEach((k) => { x.moveTo(o[0], o[1] + k * .02 * s); x.bezierCurveTo(o[0] + .015 * s, o[1] + k * .36 * s, o[0] - .04 * s, o[1] + k * .58 * s, o[0] - .285 * s, o[1] + k * .745 * s); x.quadraticCurveTo(o[0] - .32 * s, o[1] + k * .77 * s, o[0] - .318 * s, o[1] + k * .80 * s); }); x.stroke();
  x.lineWidth = w * .6; x.beginPath(); x.moveTo(o[0] - .318 * s, o[1] - .80 * s); x.lineTo(n[0], n[1]); x.lineTo(o[0] - .318 * s, o[1] + .80 * s); x.stroke(); x.lineWidth = w; x.beginPath(); x.moveTo(n[0], n[1]); x.lineTo(o[0] + .07 * s, o[1] - .05 * s); x.stroke(); x.globalAlpha = 1;
}
