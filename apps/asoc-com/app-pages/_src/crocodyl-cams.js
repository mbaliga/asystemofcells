// Where the camera stands for every moment of the scroll, and what the shot is doing. Shared by the page and by the script that makes its stills.
import { T } from './crocodyl-shot.js'; import { archer, fencer, lunger, fighter, climber } from './crocodyl-moves.js'; import { D, TY, flight, LIGHT, sm, cl, WZ, LX, onWall } from './crocodyl-stage.js'; import { V, mm, RX, RY, RZ, T4 } from './live/gl3.js';
const mix = (a, b, t) => ({ eye: V.mix(a.eye, b.eye, t), to: V.mix(a.to, b.to, t), fov: a.fov + (b.fov - a.fov) * t, sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t });
const c = (eye, to, fov, sx = 0, sy = 0) => ({ eye, to, fov, sx, sy }), DX = -LX * WZ;
/* framed for a body at z 0; its shadow hangs on the wall behind, a little to the side */
const w_ = (eye, to, ...q) => c([eye[0] + DX, eye[1], eye[2] + WZ], [to[0] + DX, to[1], to[2] + WZ], ...q);
export const SC = [['all', 1.2], ['phone', 1.1], ['draw', 1], ['hold', 1.3], ['loose', .8], ['fly', .55], ['hit', 1.2]].map(([id, w]) => ({ id, w }));
{ const n = SC.reduce((a, s) => a + s.w, 0); let a = 0; SC.forEach((s) => { s.a = a / n; a += s.w; s.b = a / n; }); }
export const HIT = [TY + .035, -.052];
const W = {
  all: [w_([-1.0, 1.98, 8.6], [-1.0, 1.98, 0], .575, .345, 0), w_([-.55, 1.45, 6.9], [-.30, 1.20, 0], .54, .33, -.01)],
  phone: [w_([-.7, 1.2, 5.0], [.32, 1.0, 0], .52, .26), w_([.22, .96, 5.7], [.22, .96, 0], .46, .28)],
  draw: [w_([.24, 1.1, 4.8], [.24, 1.08, 0], .50, .30), w_([.25, 1.38, 2.9], [.25, 1.36, 0], .50, .34)],
  hold: [w_([.25, 1.46, 2.65], [.21, 1.44, 0], .50, .35), w_([.22, 1.50, 2.2], [.18, 1.48, 0], .50, .37)],
  loose: [w_([.26, 1.48, 2.35], [.24, 1.45, 0], .52, .35), w_([.45, 1.42, 3.1], [.42, 1.34, 0], .56, .28)]
}, N = {
  all: [w_([-.60, 1.98, 9.55], [-.60, 1.98, 0], .90, 0, -.42), w_([.05, 1.9, 7.0], [.12, 1.08, 0], .82, 0, -.32)],
  phone: [w_([-1.0, 1.3, 5.1], [.36, 1.0, 0], .82, 0, -.32), w_([.38, 1.0, 5.7], [.38, 1.0, 0], .82, 0, -.30)],
  draw: [w_([.36, 1.1, 5.2], [.36, 1.1, 0], .82, 0, -.28), w_([.26, 1.48, 3.9], [.26, 1.46, 0], .84, 0, -.27)],
  hold: [w_([.26, 1.50, 3.85], [.25, 1.48, 0], .84, 0, -.27), w_([.25, 1.52, 3.6], [.24, 1.50, 0], .84, 0, -.29)],
  loose: [w_([.25, 1.52, 3.65], [.25, 1.50, 0], .84, 0, -.29), w_([.40, 1.44, 4.0], [.40, 1.40, 0], .84, 0, -.26)]
};
const TIME = { all: [5, .55], phone: [.55, 2.2], draw: [2.2, 3.95], hold: [3.95, T.loose - .02], loose: [T.loose - .02, 6.62], fly: [6.62, T.end], hit: [T.end, T.end] };
/* a phone held sideways is so wide and low that the words need more of it: this moves the athletes over */
export const WIDE = { sx: 0, as: 500 / 900 };
/* upright, the first picture steps back until all four fit across, whatever the shape of the screen */
const group = () => { const z = 6.45 / (2 * Math.tan(.45) * Math.min(.8, WIDE.as)), y = z * .2073; return w_([-1.36, y, z], [-1.36, y, 0], .90, 0, -.29); };
/** everything at scroll u in 0..1 */
export function moment(u, nar) {
  const i = Math.max(0, SC.findIndex((s) => u < s.b)), s = u >= 1 ? SC[SC.length - 1] : SC[i], k = cl((u - s.a) / (s.b - s.a)), K = nar ? { ...N, all: [group(), N.all[1]] } : W, tm = TIME[s.id];
  const t = tm[0] + (tm[1] - tm[0]) * (s.id === 'loose' ? Math.pow(k, 1.6) : s.id === 'all' ? sm(.45, 1, k) : k), ride = (f) => { const p = flight(f, HIT).p, q = sm(.02, .5, f); return nar ? c([p[0] - .55 + q * .1, p[1] + .24, 1.95 - q * .15], [p[0] - .01, p[1] + .0, 0], .86, 0, -.10) : c([p[0] - .62 + q * .2, p[1] + .20, 1.62 - q * .25], [p[0] + .0, p[1] - .0, 0], .62, .36, -.06); };
  const hitA = nar ? c([D - 3.0, 1.62, 1.3], [D, TY, 0], .84, 0, -.22) : c([D - 2.6, 1.55, 1.25], [D, TY, 0], .60, .32), hitB = nar ? c([D - 3.35, TY + .1, .02], [D, TY, 0], .84, 0, -.22) : c([D - 2.75, TY + .08, .02], [D, TY, 0], .60, .34);
  let cam, fly = null;
  if (s.id === 'loose') fly = t > T.loose ? sm(0, 1, (t - T.loose) / .62) * .06 : null;
  if (s.id === 'fly') fly = .06 + (1 - .06) * k; if (s.id === 'hit') fly = 1;
  if (K[s.id]) cam = mix(K[s.id][0], K[s.id][1], sm(0, 1, k)); else if (s.id === 'fly') { cam = mix(K.loose[1], ride(fly), sm(0, .3, k)); if (k > .66) cam = mix(cam, hitA, sm(.66, 1, k)); } else cam = mix(hitA, hitB, sm(0, .55, k));
  // ease the joins between scenes
  const nx = SC[i + 1]; if (nx && K[s.id] && K[nx.id] && k > .8) cam = mix(cam, mix(K[s.id][1], K[nx.id][0], .5), sm(.8, 1, k)); const pv = SC[i - 1]; if (pv && K[s.id] && K[pv.id] && k < .2) cam = mix(mix(K[pv.id][1], K[s.id][0], .5), cam, sm(0, .2, k));
  if (WIDE.sx && s.id === 'all') cam = { ...cam, sx: cam.sx + WIDE.sx * .6 * (1 - sm(.7, 1, k)) };
  return { s, k, t, cam, fly, i };
}
/* whose shadow stands where in the first picture, and which way they face. Nobody is ever down range of the archer. The four keep moving on their own clock */
/* Shadows have no depth to keep them apart, so each has its own stretch of wall, measured over the whole of its movement: fencer -4.28 to -1.68, fighter -1.51 to -.31, archer from -.18, climber above them all */
const STAND = { W: { F: [-3.46, 0, 0], C: [-1.95, 1.18, WZ], K: [-.72, 0, 0] }, N: { F: [-3.46, 0, 0], C: [-1.80, 1.18, WZ], K: [-.72, 0, 0] } };
export const FACE = -1.3, LOOP = { fence: 11.4, fight: 8.5, climb: 18.5 };
const lap = (t, n) => ((t % n) + n) % n;
/* A picture that does not run, for a still or for someone who asked for less motion, still has to show smoke that has been somewhere: so the second and a half before it is played unseen. What was already shown is not made again */
const BEFORE = 42; let shown = '';
const settle = (S, key, feed) => { if (!S.still) return feed(0); if (key !== shown) { shown = key; S.clear(); for (let i = BEFORE; i > 0; i--) feed(i / 30, true, 1 / 30); feed(0, false, 1 / 30); } else feed(0, false, 0); };
export function drawMoment(S, m, w, h, hits, nar, clock = 0) { settle(S, [m.s.id, m.t, m.fly, w, h].join(), (ago, dry, dt) => moment1(S, ago ? { ...m, t: Math.max(0, m.t - ago), fly: m.fly === null || m.s.id === 'hit' ? m.fly : m.fly - ago * .1 > .02 ? m.fly - ago * .1 : null } : m, w, h, hits, nar, clock + 60 - ago, dry, dt)); }
function moment1(S, m, w, h, hits, nar, clock, dry, dt) {
  const all = m.s.id === 'all', out = all ? 1 - sm(.45, .85, m.k) : 0, p = nar ? STAND.N : STAND.W; S.view(m.cam, w, h, undefined, all ? .016 : undefined); const g = archer(m.t);
  S.field(g, { tm: clock, dry, dt, fly: m.fly, hit: HIT, real: m.fly ? sm(.03, .12, m.fly) : 0, spin: m.fly ? m.fly * 46 : 0, archer: m.s.id !== 'hit' && (m.fly === null || m.fly < .5), target: /loose|fly|hit/.test(m.s.id), hits: m.fly >= 1 ? (hits || [HIT]) : [], holds: out > .01 ? [Object.assign([...p.C], { al: out, top: nar ? 3.0 : 9 })] : null,
    others: out > .01 ? [{ who: 'climber', al: out, g: climber(8.6 + 2.6 * Math.sin(clock * .34), p.C) }, { who: 'fighter', al: out, g: fighter(lap(clock + 3.7, LOOP.fight), p.K, FACE) }, { who: 'fencer', al: out, g: lunger(clock + .95, p.F), x: 'sabre' }] : [] });
}

/* the same field further along: a fencer, a fighter and a climber, each with the phone where the app asks for it */
export const MV = [['fence', 1.6], ['fight', 1.4], ['climb', 1.6]].map(([id, w]) => ({ id, w })); { const n = MV.reduce((a, s) => a + s.w, 0); let a = 0; MV.forEach((s) => { s.a = a / n; a += s.w; s.b = a / n; }); }
export const LONG = { fence: 9.8, fight: 8.5, climb: 16.5 }, SPOT = { fence: [30, 0, 0], fight: [44, 0, 0], climb: [58, 0, WZ] };
const MC = { W: { fence: w_([30.3, 1.10, 5.0], [30.3, .98, 0], .52, .32, -.02), fight: w_([44, 1.22, 4.7], [44, 1.08, 0], .52, .33), climb: w_([58, 1.7, 7.4], [58, 1.86, 0], .60, .34) }, N: { fence: w_([30.28, 1.15, 6.9], [30.28, .95, 0], .80, 0, -.16), fight: w_([43.95, 1.25, 5.7], [43.95, 1.05, 0], .80, 0, -.05), climb: w_([58, 1.8, 10.8], [58, 1.80, 0], .80, 0, -.13) } };
export function moveMoment(u, nar) {
  const i = u >= 1 ? MV.length - 1 : Math.max(0, MV.findIndex((s) => u < s.b)), s = MV[i], k = cl((u - s.a) / (s.b - s.a)), K = nar ? MC.N : MC.W, t = LONG[s.id] * cl((k - .08) / .72); let cam = K[s.id]; const nx = MV[i + 1], pv = MV[i - 1];
  if (nx && k > .88) cam = mix(cam, mix(cam, K[nx.id], .5), Math.pow(sm(.88, 1.12, k) * 2, 1)); if (pv && k < .06) cam = mix(mix(K[pv.id], cam, .5), cam, sm(-.06, .06, k) * 2 - 1);
  if (WIDE.sx) cam = { ...cam, sx: cam.sx + WIDE.sx }; return { s, k, t, cam, i };
}
export const MOVER = { fence: fencer, fight: (t, at) => fighter(t, at, FACE), climb: climber };
export function drawMoves(S, m, w, h, weapon = 'epee', zone = 0, clock = 0, al = 1) { settle(S, [m.s.id, m.t, w, h, weapon, zone].join(), (ago, dry, dt) => moves1(S, ago ? { ...m, t: Math.max(0, m.t - ago) } : m, w, h, weapon, zone, clock + 60 - ago, al, dry, dt)); }
function moves1(S, m, w, h, weapon, zone, clock, al, dry, dt) {
  S.view(m.cam, w, h, undefined, .012); const x = m.cam.eye[0], near = MV.filter((q) => Math.abs(SPOT[q.id][0] - x) < 8);
  S.field(null, { tm: clock, dry, dt, archer: false, target: false, holds: near.some((q) => q.id === 'climb') ? [SPOT.climb] : null, others: near.map((q) => ({ who: { fence: 'fencer', fight: 'fighter', climb: 'climber' }[q.id], al: q.id === m.s.id ? al : 1, g: MOVER[q.id](q.id === m.s.id ? m.t : 0, SPOT[q.id]), x: weapon, y: zone })) });
}

/* the bow, opened one part at a time */
export const PARTS = [['whole', 1], ['limbs', 1], ['hardware', 1], ['sight', 1], ['open', 1.2]].map(([id, w]) => ({ id, w }));
{ const n = PARTS.reduce((a, s) => a + s.w, 0); let a = 0; PARTS.forEach((s) => { s.a = a / n; a += s.w; s.b = a / n; }); }
const OUT = { limbs: [0, .17, 0], string: [-.20, 0, 0], hardware: [0, 0, .16], rest: [.02, .05, .26], stabilisers: [.22, -.12, 0], sight: [.20, .06, -.20], grip: [-.16, -.02, .14], riser: [0, 0, 0] };
export const HOT = { limbs: [-.13, .63, 0], string: [-.225, .08, 0], hardware: [.006, .3, 0], rest: [-.008, .05, .025], stabilisers: [.57, -.1, 0], sight: [.17, .17, -.072] };
const BC = { // yaw, pitch, distance, look
  W: { whole: [.55, .05, 2.95, [.26, 0, 0]], limbs: [.40, -.04, 1.75, [-.05, .62, 0]], string: [1.02, .02, 1.75, [-.20, .12, 0]], hardware: [.62, .12, 1.12, [.03, .30, .07]], rest: [.60, .14, .74, [.03, .09, .16]], stabilisers: [.60, .24, 1.95, [.62, -.20, 0]], sight: [-.42, .08, 1.15, [.28, .20, -.20]], open: [.62, .10, 3.4, [.32, 0, 0]] }
};
export function bowMoment(v, nar) {
  const i = v >= 1 ? PARTS.length - 1 : Math.max(0, PARTS.findIndex((s) => v < s.b)), s = PARTS[i], k = cl((v - s.a) / (s.b - s.a)), g = (id) => BC.W[id], a = g(PARTS[Math.max(0, i - 1)].id), b = g(s.id), q = i ? sm(0, .55, k) : 1, l = (x, y) => x + (y - x) * q;
  const yaw = l(a[0], b[0]) + (k - .5) * .10, pit = l(a[1], b[1]), r = l(a[2], b[2]) * (nar ? 1.42 : 1), to = V.mix(a[3], b[3], q), eye = V.add(to, [Math.sin(yaw) * Math.cos(pit) * r, Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r]);
  const out = {}; Object.keys(OUT).forEach((id) => { const j = PARTS.findIndex((p) => p.id === id); let o = j < 0 ? (s.id === 'open' ? sm(0, .5, k) : 0) : j < i ? 1 : j === i ? sm(.1, .65, k) : 0; out[id] = V.mul(OUT[id], o); });
  return { s, k, i, cam: c(eye, to, nar ? .62 : .60, nar ? 0 : .30, nar ? -.24 : 0), out };
}
export const OLIVE = { ...LIGHT.room, hor: [.086, .106, .038], zen: [.052, .066, .022], gnd: [.22, .22, .13], sunc: [2.3, 2.0, 1.55], sun: V.norm([-.55, .75, .72]) };
const GONE = { string: 1, limbs: 1, stabilisers: .85 };
export function drawBow(S, m, w, h) { const id = m.s.id, near = id === 'sight' ? sm(0, .4, m.k) : id === 'open' ? 1 - sm(0, .35, m.k) : 0; S.view(m.cam, w, h, OLIVE); S.back(); S.bowAt(T4([0, 0, 0]), { apart: (x) => ({ off: m.out[x.id] || [0, 0, 0], al: 1 - near * (GONE[x.id] || 0) }) }); }

/* the stills shown where a browser has no 3D: scene and how far through it */
const stops = (list, all) => list.flatMap(([id, ks]) => { const q = all.find((x) => x.id === id); return ks.map((k) => q.a + (q.b - q.a) * k); });
export const STOPS = stops([['all', [0, .8]], ['phone', [.3, .6, .95]], ['draw', [.2, .5, .9]], ['hold', [.5]], ['loose', [.2, .72]], ['fly', [.2, .5]], ['hit', [.1, .9]]], SC);
export const MSTOPS = stops([['fence', [.08, .278, .38, .491, .60, .697, .82]], ['fight', [.08, .19, .398, .62]], ['climb', [.08, .25, .45, .6, .82]]], MV);
export const BSTOPS = stops([['whole', [.5]], ['limbs', [.85]], ['hardware', [.85]], ['sight', [.85]], ['open', [.3, .9]]], PARTS);
export const FRAME = { w: [1600, 900], t: [760, 1370] };
