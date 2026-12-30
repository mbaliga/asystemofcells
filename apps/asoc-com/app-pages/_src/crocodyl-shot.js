// One archery shot as a function of time: joints in metres (+x to the target, +y up, +z to the phone), and the 33 pose points the phone would hand the app.
import { V } from './live/gl3.js';
import { L } from './crocodyl-engine.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mj = (u) => { u = cl(u); return u * u * u * (u * (u * 6 - 15) + 10); };
export const U = .275, F = .262, FPS = 30, T = { raise: .9, up: 2.0, draw: 2.35, full: 3.75, loose: 6.0, end: 7.4 }, BSH = [.150, 1.425, -.005], DSH = [-.130, 1.432, -.010], DRAWN = .48;
export const POLE = [0, .4];
const rot = (a, x, y) => [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y];
/** what every part is doing at second t */
export function at(t) {
  const up = mj((t - T.raise) / (T.up - T.raise)), pull = mj((t - T.draw) / (T.full - T.draw)), q = t - T.loose, go = q > 0 ? 1 - Math.exp(-q * 16) : 0, fall = q > 0 ? mj((q - .10) / .75) : 0, still = Math.exp(-Math.max(0, t - T.full) * 1.5);
  const br = Math.sin(t * 2.1) * .0016 * (.35 + still), arm = -.80 + (.80 + .062) * up + br - fall * .05, bowA = -.86 + .86 * up + br * 1.4 - fall * .62;
  const hand = [BSH[0] + Math.cos(arm) * (U + F + .080), BSH[1] + Math.sin(arm) * (U + F + .080), BSH[2]], o = rot(bowA, .018, .030), bow = [hand[0] + o[0] + go * .02, hand[1] + o[1], hand[2]];
  const nk = rot(bowA, -.24 - pull * DRAWN * (1 - go), .048), nock = [bow[0] + nk[0], bow[1] + nk[1], bow[2]], held = 1 - go;
  let wr = [nock[0] - .113 * Math.cos(bowA * .7), nock[1] - .012 - .113 * Math.sin(bowA * .7) * .8, nock[2] + .050 - .012 * pull];
  if (q > 0) { wr = V.mix([-.0434, 1.5315, .033], [-.262, 1.515, .025], go); wr[1] -= fall * .05; wr[0] += fall * .02; }
  const sh = V.add(DSH, [-.028 * pull, .004 * pull, -.045 * pull]);
  // two bones to the wrist, elbow out behind and a little high
  let d = V.sub(wr, sh), n = Math.hypot(...d), mx = (U + F) * .998; if (n > mx) { wr = V.add(sh, V.mul(d, mx / n)); d = V.sub(wr, sh); n = mx; }
  const x = V.mul(d, 1 / n), a = (U * U - F * F + n * n) / (2 * n), h = Math.sqrt(Math.max(0, U * U - a * a)), po = V.mix([-.35, -.55, .75], [-1, POLE[0] - fall * .3, POLE[1]], cl(pull * 1.25 + (t < T.draw ? up * .35 : 0))), pp = V.norm(V.sub(po, V.mul(x, V.dot(po, x)))), el = V.add(V.add(sh, V.mul(x, a)), V.mul(pp, h));
  return { t, sh, up, pull: pull * held, arm, bowA, hand, bow, nock, wr, el, fly: q > 0 ? q : -1, bel: [BSH[0] + Math.cos(arm) * U, BSH[1] + Math.sin(arm) * U - .006, BSH[2]], bwr: [BSH[0] + Math.cos(arm) * (U + F), BSH[1] + Math.sin(arm) * (U + F), BSH[2]] };
}
/** joints by pose-point number; everything the app does not read is left at nothing, as in its own test data */
export const joints = (s) => ({ [L.NOSE]: [.089, 1.622, 0], [L.LSH]: BSH, [L.RSH]: s.sh, [L.LEL]: s.bel, [L.REL]: s.el, [L.LWR]: s.bwr, [L.RWR]: s.wr, [L.LHIP]: [.088, .945, 0], [L.RHIP]: [-.088, .945, 0], [L.LAN]: [.194, .09, -.01], [L.RAN]: [-.194, .09, -.01] });
/* the phone at waist height, side-on, upright: a frame 2.2 m tall and 1.65 m wide around the archer. As in the app, both ways are measured in picture heights */
export const norm = (p) => [(p[0] - .20 + .825) / 2.2, (1.98 - p[1]) / 2.2];
export const frame = (t) => { const j = joints(at(t)), f = {}; for (const k in j) f[k] = norm(j[k]); return f; };
export const film = () => { const o = []; for (let i = 0; i <= T.end * FPS; i++) o.push(frame(i / FPS)); return o; };
