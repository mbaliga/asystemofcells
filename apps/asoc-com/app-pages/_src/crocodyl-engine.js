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
export const CFG = { hold: .08, release: .45, anchor: .28, minHold: .5, maxDraw: 3, follow: .4 };
/* right-handed archer: the left side is the bow side */
export function wristSpeed(fr, fps) { const n = fr.length, raw = new Array(n).fill(0); for (let i = 1; i < n; i++) raw[i] = G.dist(fr[i][L.RWR], fr[i - 1][L.RWR]) * fps; return raw.map((_, i) => { let s = 0, c = 0; for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < n) { s += raw[k]; c++; } return s / c; }); }
export function segment(fr, fps) {
  const n = fr.length, out = []; if (n < 6) return out;
  const sp = wristSpeed(fr, fps), near = fr.map((f) => G.dist(f[L.RWR], f[L.NOSE]) <= CFG.anchor), minH = Math.max(1, Math.trunc(CFG.minHold * fps)), maxD = Math.max(1, Math.trunc(CFG.maxDraw * fps)), fol = Math.max(1, Math.trunc(CFG.follow * fps)); let i = 0;
  while (i < n) {
    if (!(sp[i] < CFG.hold && near[i])) { i++; continue; } const hs = i; let j = i; while (j < n && sp[j] < CFG.hold && near[j]) j++; const he = j; if (he - hs < minH) { i = he + 1; continue; }
    const lim = Math.min(n, he + fol * 3); let rs = he, found = false; for (let k = he; k < lim; k++) if (sp[k] >= CFG.release) { rs = k; found = true; break; } if (!found) { i = he + 1; continue; }
    const re = Math.min(n, rs + fol), back = Math.max(0, hs - maxD); let b = hs; while (b > back && sp[b - 1] >= CFG.hold) b--; out.push({ drawStart: b, holdStart: hs, releaseStart: rs, releaseEnd: re }); i = re + 1;
  } return out;
}
export const FEATS = ['bowArmAngleDeg', 'drawElbowAngleDeg', 'drawArmTiltDeg', 'shoulderTiltDeg', 'headLeanDeg', 'spineLeanDeg', 'stanceWidthRatio', 'holdDurationS', 'drawDurationS'];
export const pose = (f) => ({ bowArmAngleDeg: G.angle(f[L.LSH], f[L.LEL], f[L.LWR]), drawElbowAngleDeg: G.angle(f[L.RSH], f[L.REL], f[L.RWR]), drawArmTiltDeg: G.tilt(f[L.RSH], f[L.REL]), shoulderTiltDeg: G.tilt(f[L.LSH], f[L.RSH]), headLeanDeg: G.lean(G.mid(f[L.LSH], f[L.RSH]), f[L.NOSE]), spineLeanDeg: G.lean(G.mid(f[L.LHIP], f[L.RHIP]), G.mid(f[L.LSH], f[L.RSH])), stanceWidthRatio: G.dist(f[L.LAN], f[L.RAN]) / G.dist(f[L.LSH], f[L.RSH]) });
export function extract(fr, s, fps) { const hold = fr.slice(s.holdStart, s.releaseStart), o = {}; hold.forEach((f) => { const p = pose(f); for (const k in p) o[k] = (o[k] || 0) + p[k] / hold.length; }); o.holdDurationS = Math.max(0, s.releaseStart - s.holdStart) / fps; o.drawDurationS = Math.max(0, s.holdStart - s.drawStart) / fps; return o; }
export const WEIGHTS = { bowArmAngleDeg: 2, drawElbowAngleDeg: 1.5, drawArmTiltDeg: 1.5, spineLeanDeg: 1.5, shoulderTiltDeg: 1, headLeanDeg: 1, stanceWidthRatio: .5, holdDurationS: .5, drawDurationS: .5 };
export const MIN_REPS = 8;
export function baseline(reps) { const m = {}; FEATS.forEach((k) => { let n = 0, mean = 0, m2 = 0; reps.forEach((r) => { n++; const d = r[k] - mean; mean += d / n; m2 += d * (r[k] - mean); }); m[k] = { mean, std: n < 2 ? 0 : sqrt(m2 / (n - 1)) }; }); return m; }
export function score(base, f) { const z = {}; let s = 0, w = 0, top = null; FEATS.forEach((k) => { if (f[k] === undefined) return; const b = base[k]; z[k] = b.std <= 1e-9 ? 0 : (f[k] - b.mean) / b.std; s += WEIGHTS[k] * z[k] * z[k]; w += WEIGHTS[k]; if (top === null || abs(z[k]) > abs(z[top])) top = k; }); const rms = sqrt(s / w); return { z, rms, stability: 100 * exp(-.5 * rms), top }; }
/* the app's own words for each measurement, from its Improvement areas list */
export const CUE = { bowArmAngleDeg: ['Bow-arm line', 'Keep shoulder, elbow and wrist long through release.'], drawElbowAngleDeg: ['Draw elbow', 'Bring the elbow into the arrow line at anchor.'], drawArmTiltDeg: ['Draw-side alignment', 'Keep the upper arm close to shoulder height.'], shoulderTiltDeg: ['Shoulder level', 'Set a quiet, level shoulder line before drawing.'], headLeanDeg: ['Head position', 'Bring the string to the face; avoid chasing it.'], spineLeanDeg: ['Posture', 'Stack ribs over pelvis and stay tall through expansion.'], stanceWidthRatio: ['Stance', 'Build a repeatable base near shoulder width.'], holdDurationS: ['Hold rhythm', 'Keep the aiming window decisive and repeatable.'], drawDurationS: ['Draw rhythm', 'Use one smooth tempo from set-up to anchor.'] };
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
