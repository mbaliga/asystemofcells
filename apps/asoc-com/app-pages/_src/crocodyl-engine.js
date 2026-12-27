// Crocodyl's own arithmetic, line for line from its Kotlin: archery-module (Geometry, PoseShotSegmenter, FormFeatureExtractor, ArcheryModule),
// engine (Welford, BaselineModel, DeviationScorer), core-scoring (scoreFromPlot), core-equipment (ArrowMath, TuningValidator).
const { hypot, abs, acos, atan2, sqrt, exp, PI } = Math, deg = (r) => r * 180 / PI;
export const L = { NOSE: 0, LSH: 11, RSH: 12, LEL: 13, REL: 14, LWR: 15, RWR: 16, LHIP: 23, RHIP: 24, LAN: 27, RAN: 28 };
export const G = {
  dist: (a, b) => hypot(a[0] - b[0], a[1] - b[1]), mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
  angle(a, b, c) { const ax = a[0] - b[0], ay = a[1] - b[1], cx = c[0] - b[0], cy = c[1] - b[1], m = hypot(ax, ay) * hypot(cx, cy); return m < 1e-12 ? 0 : deg(acos(Math.max(-1, Math.min(1, (ax * cx + ay * cy) / m)))); },
  tilt(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; return hypot(dx, dy) < 1e-12 ? 0 : deg(atan2(abs(dy), abs(dx))); },
  lean(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; return hypot(dx, dy) < 1e-12 ? 0 : deg(atan2(abs(dx), abs(dy))); }
};
/* PoseShotSegmenter, December 2026: distance moved instead of speed, lengths in torsos (shoulders to hips). Right-handed archer: the left side is the bow side. Points must share one unit both ways. */
export const CFG = { stillMove: .10, still: .4, anchor: .75, minHold: .5, drawLength: .5, maxDraw: 4, release: .10, letDown: .15, drop: .30, decide: 1.5, follow: .4 };
const SMOOTH = .1, SETTLED = .06, RELEASE_S = .6, MAX_DRAW = 1.6, sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (a) => hypot(a[0], a[1]), dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const middle = (p, a, b) => { const q = p.slice(a, b + 1), m = (i) => { const v = q.map((o) => o[i]).sort((x, y) => x - y); return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; }; return [m(0), m(1)]; };
const torsoOf = (fr) => { const l = fr.map((f) => len(sub(G.mid(f[L.LSH], f[L.RSH]), G.mid(f[L.LHIP], f[L.RHIP])))).sort((a, b) => a - b), m = l[l.length >> 1]; return m > .02 ? m : .25; };
const nearer = (time, i, s) => { let a = i, b = i; while (a > 0 && time[i] - time[a - 1] <= s + 1e-6) a--; while (b < time.length - 1 && time[b + 1] - time[i] <= s + 1e-6) b++; return [a, b]; };
export function tracks(fr, fps) { const k = torsoOf(fr), time = fr.map((_, i) => i / fps), of = (j) => { const raw = fr.map((f) => [f[j][0] / k, f[j][1] / k]); return raw.map((_, i) => middle(raw, ...nearer(time, i, SMOOTH))); }; return { time, hand: of(L.RWR), nose: of(L.NOSE), bow: of(L.LWR) }; }
/** how far the drawing hand is from the bow hand, in torsos, frame by frame */
export const drawn = (fr, fps) => { const q = tracks(fr, fps); return q.hand.map((h, i) => len(sub(h, q.bow[i]))); };
export function segment(fr, fps) {
  const n = fr.length, out = []; if (n < 6) return out; const c = CFG, { time, hand, nose, bow } = tracks(fr, fps);
  const still = hand.map((h, i) => { const [a, b] = nearer(time, i, c.still / 2); return len(sub(hand[b], hand[a])) <= c.stillMove && len(sub(h, nose[i])) <= c.anchor; });
  let free = 0, i = 0;
  while (i < n) {
    if (!still[i]) { i++; continue; } let hs = i, last = i; while (last + 1 < n && still[last + 1]) last++;
    const anchorAt = (e) => middle(hand, Math.max(hs, nearer(time, e, c.still)[0]), e); let an = anchorAt(last); while (hs > free && len(sub(hand[hs - 1], an)) <= SETTLED) hs--;
    const d = sub(an, bow[last]), m = Math.max(len(d), 1e-6), back = [d[0] / m, d[1] / m], from = Math.max(free, nearer(time, hs, c.maxDraw)[0]); let pulled = false; for (let k = from; k < hs; k++) if (dot(sub(hand[k], an), back) <= -c.drawLength) { pulled = true; break; }
    let shot = -1, k = last + 1;
    while (k < n && time[k] - time[last] <= c.decide) {
      const mv = sub(hand[k], an), away = dot(mv, back), ml = len(mv);
      if (still[k] && ml < c.drop && (away < c.release || time[k] - time[last] > RELEASE_S)) { while (k + 1 < n && still[k + 1]) k++; last = k; an = anchorAt(last); k++; continue; }
      if (away <= -c.letDown) break;
      if ((away >= c.release && time[k] - time[last] <= RELEASE_S) || (ml >= c.drop && abs(away) < ml * .9) || away >= c.drop) { shot = k; break; } k++;
    }
    let end = k; if (shot >= 0) { end = shot; for (let q = shot; q >= last + 1 - (last - hs); q--) if (len(sub(hand[q], an)) <= SETTLED) { end = q + 1; break; } }
    if (shot >= 0 && pulled && end > hs && time[Math.min(end, n - 1)] - time[hs] >= c.minHold) {
      let ds = hs; while (ds > from && !still[ds - 1] && dot(sub(hand[ds - 1], an), back) >= -MAX_DRAW) ds--;
      const re = nearer(time, Math.min(end, n - 1), c.follow)[1] + 1; out.push({ drawStart: ds, holdStart: hs, releaseStart: end, releaseEnd: Math.min(n, Math.max(re, end + 1)) }); free = shot;
    } i = Math.max(k, last + 1);
  } return out;
}
export const FEATS = ['bowArmAngleDeg', 'drawElbowAngleDeg', 'drawArmTiltDeg', 'shoulderTiltDeg', 'headLeanDeg', 'spineLeanDeg', 'stanceWidthRatio', 'holdDurationS', 'drawDurationS'];
export const pose = (f) => ({ bowArmAngleDeg: G.angle(f[L.LSH], f[L.LEL], f[L.LWR]), drawElbowAngleDeg: G.angle(f[L.RSH], f[L.REL], f[L.RWR]), drawArmTiltDeg: G.tilt(f[L.RSH], f[L.REL]), shoulderTiltDeg: G.tilt(f[L.LSH], f[L.RSH]), headLeanDeg: G.lean(G.mid(f[L.LSH], f[L.RSH]), f[L.NOSE]), spineLeanDeg: G.lean(G.mid(f[L.LHIP], f[L.RHIP]), G.mid(f[L.LSH], f[L.RSH])), stanceWidthRatio: G.dist(f[L.LAN], f[L.RAN]) / G.dist(f[L.LSH], f[L.RSH]) });
export function extract(fr, s, fps) { const hold = fr.slice(s.holdStart, s.releaseStart), o = {}; hold.forEach((f) => { const p = pose(f); for (const k in p) o[k] = (o[k] || 0) + p[k] / hold.length; }); o.holdDurationS = Math.max(0, s.releaseStart - s.holdStart) / fps; o.drawDurationS = Math.max(0, s.holdStart - s.drawStart) / fps; return o; }
export const WEIGHTS = { bowArmAngleDeg: 2, drawElbowAngleDeg: 1.5, drawArmTiltDeg: 1.5, spineLeanDeg: 1.5, shoulderTiltDeg: 1, headLeanDeg: 1, stanceWidthRatio: .5, holdDurationS: .5, drawDurationS: .5 };
export const MIN_REPS = 8;
export function baseline(reps) { const m = {}; FEATS.forEach((k) => { let n = 0, mean = 0, m2 = 0; reps.forEach((r) => { n++; const d = r[k] - mean; mean += d / n; m2 += d * (r[k] - mean); }); m[k] = { mean, std: n < 2 ? 0 : sqrt(m2 / (n - 1)) }; }); return m; }
export function score(base, f) { const z = {}; let s = 0, w = 0, top = null; FEATS.forEach((k) => { if (f[k] === undefined) return; const b = base[k]; z[k] = b.std <= 1e-9 ? 0 : (f[k] - b.mean) / b.std; s += WEIGHTS[k] * z[k] * z[k]; w += WEIGHTS[k]; if (top === null || abs(z[k]) > abs(z[top])) top = k; }); const rms = sqrt(s / w); return { z, rms, stability: 100 * exp(-.5 * rms), top }; }
/* the app's own names for each measurement. It says which one moved, never what to do about it: a difference has no better or worse side. */
export const CUE = { bowArmAngleDeg: 'bow-arm line', drawElbowAngleDeg: 'draw elbow', drawArmTiltDeg: 'draw-side alignment', shoulderTiltDeg: 'shoulder level', headLeanDeg: 'head position', spineLeanDeg: 'posture', stanceWidthRatio: 'stance', holdDurationS: 'hold rhythm', drawDurationS: 'draw rhythm' };
/* target plot: x and y in face radii */
export const scorePlot = (x, y) => { const r = hypot(x, y); return r > 1 ? 'M' : r <= .05 ? 'X' : 11 - Math.max(1, Math.min(10, Math.ceil(r * 10))); };
export const points = (s) => s === 'X' ? 10 : s === 'M' ? 0 : s;
export const foc = (len, bal) => 100 * (bal - len / 2) / len;
const r1 = (v) => String(Math.round(v * 10) / 10);
export const focWarning = (f) => f < 7 || f > 16 ? `FOC ${r1(f)}% is outside the recommended 7–16% band.` : null;
/* fencing: RefereeModeSession and FencingWeapon */
export const WEAPONS = { sabre: ['Sabre', 'Head, torso and arms', 'Right of way'], foil: ['Foil', 'Torso', 'Right of way'], epee: ['Epee', 'Whole body', 'First valid touch'] };
export class Referee {
  constructor(w) { this.w = w; this.on = false; this.l = 0; this.r = 0; this.log = []; }
  say(call, win) { this.log.push({ call, win }); return call; }
  ready() { this.on = false; return this.say('Prêt'); } start() { this.on = true; return this.say('Allez'); } halt() { this.on = false; return this.say('Halte'); }
  award(side) { if (!this.on) return null; this[side]++; this.on = false; return this.say(side === 'l' ? 'Point, left' : 'Point, right', side); }
  undo() { let i = this.log.length - 1; while (i >= 0 && !this.log[i].win) i--; if (i < 0) return null; const d = this.log.splice(i, 1)[0]; this[d.win]--; return d; }
}
