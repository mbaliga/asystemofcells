/* The voyage as the page tells it. Each scene is one state of the wallpaper: where, which vessel, what hour and sky, and where you stand.
   A value written as [a, b] moves from a to b while you scroll through the scene. p = tall screens, w = wide ones. */
const CLEAR = { cloud: .06, precip: 0, snow: 0, fog: 0, thunder: false }, GREY = { cloud: .5, precip: 0, snow: 0, fog: 0, thunder: false };
const STORM = { cloud: .95, precip: 5.6, snow: 0, fog: .08, thunder: true };
export const S = [
  { id: 'top', len: 1.1, place: { mode: 'sea' }, env: { ...CLEAR, clock: 1, wind: 8 }, p: { pitch: 37, az: [0, 8], dist: 122, cx: .5, cy: .35 }, w: { pitch: 36, az: [0, 6], dist: 176, cx: .66, cy: .56 } },
  { id: 'troy', len: 1.15, place: { mode: 'fleet' }, env: { ...CLEAR, el: [30, 16], az: 215, wind: 11 }, p: { pitch: [40, 45], az: [-4, 14], dist: [150, 178], cx: .46, cy: .4 }, w: { pitch: 40, az: [-4, 10], dist: [210, 240], cx: .62, cy: .6 } },
  { id: 'lotus', len: 1.15, place: { mode: 'islands', isle: { seed: 219, a: 62, b: 38, d: 12, size: 26 } }, env: { ...CLEAR, el: [11, 5], az: 245, wind: 2 }, p: { pitch: 36, az: [6, -6], dist: 160, cx: .44, cy: .44 }, w: { pitch: 33, az: [4, -4], dist: 240, cx: .64, cy: .69 } },
  { id: 'winds', len: 1.3, place: { mode: 'islands', isle: { seed: 137, a: 60, b: 38, d: -60, size: 26 } }, env: { cloud: [.1, .96], precip: [-3, 5.8], snow: 0, fog: [0, .1], thunder: [0, 1], el: [12, 9], az: 240, wind: [7, 23] }, p: { pitch: 35, az: [-8, 12], dist: [160, 134], cx: .46, cy: .43 }, w: { pitch: 33, az: [-6, 8], dist: [240, 192], cx: .64, cy: .68 } },
  { id: 'circe', len: 1.15, place: { mode: 'aiaia', isle: { seed: 7717, a: 56, b: 30, d: 24, size: 22 } }, env: { ...CLEAR, el: [9, 0], az: 247, wind: 5 }, p: { pitch: 39, az: [4, -8], dist: 160, cx: .43, cy: .45 }, w: { pitch: 34, az: [4, -6], dist: 222, cx: .63, cy: .69 } },
  { id: 'sirens', len: 1.15, place: { mode: 'strait', sirens: 1, trav: [150, 190] }, env: { ...CLEAR, el: [58, 44], az: 190, wind: 2 }, p: { pitch: [40, 33], az: [-6, -14], dist: [112, 34], cx: .5, cy: .4, targetY: [2.4, 3.4] }, w: { pitch: [38, 31], az: [-6, -14], dist: [168, 58], cx: .64, cy: .56, targetY: [2.4, 3.4] } },
  { id: 'strait', len: 1.4, place: { mode: 'strait', trav: [66, 116] }, env: { ...GREY, el: [30, 18], az: 225, wind: 11 }, p: { pitch: [40, 46], az: [-2, 6], dist: [142, 128], cx: .56, cy: .37 }, w: { pitch: [38, 44], az: [-2, 4], dist: [206, 176], cx: .66, cy: .54 } },
  { id: 'raft', len: 1.15, place: { mode: 'sea', vessel: 'schedia' }, env: { ...CLEAR, el: -10, az: 280, mel: [34, 46], maz: [120, 160], mil: 1, wind: 5 }, p: { pitch: 38, az: [-16, 10], dist: [58, 48], cx: .5, cy: .4, targetY: 1.4 }, w: { pitch: 36, az: [-12, 8], dist: [84, 72], cx: .66, cy: .54, targetY: 1.4 } },
  { id: 'poseidon', len: 1.15, place: { mode: 'sea', vessel: 'schedia', stow: 1 }, env: { ...STORM, el: [16, 24], az: 230, wind: [20, 25] }, p: { pitch: 33, az: [10, 30], dist: [52, 40], cx: .5, cy: .4, targetY: 1.2 }, w: { pitch: 32, az: [8, 26], dist: [78, 62], cx: .66, cy: .54, targetY: 1.2 } },
  { id: 'ithaca', len: 1.2, place: { mode: 'islands', isle: { seed: 137, a: 74, b: 40, d: 18, size: 30 } }, env: { ...CLEAR, fog: [.34, .04], el: [.6, 6], az: 92, wind: 2 }, p: { pitch: 36, az: [-6, 6], dist: 164, cx: .47, cy: .45 }, w: { pitch: 32, az: [-6, 4], dist: 246, cx: .64, cy: .7 } },
  { id: 'hull', len: .8, place: { mode: 'sea' }, env: { ...CLEAR, el: 10, az: 232, wind: 6 }, p: { pitch: 27, az: [150, 136], dist: 78, cx: [-.12, .02], cy: .4 }, w: { pitch: 27, az: [150, 138], dist: 146, cx: [.68, .66], cy: .5 } },
  { id: 'oars', len: .8, place: { mode: 'sea' }, env: { ...CLEAR, el: 10, az: 232, wind: 6 }, p: { pitch: 47, az: [122, 142], dist: 46, cx: [.62, .4], cy: .31, targetY: 2.4 }, w: { pitch: 40, az: [40, 20], dist: 66, cx: .68, cy: .5, targetY: 2.4 } },
  { id: 'sail', len: .8, place: { mode: 'sea' }, env: { ...CLEAR, cloud: [.06, .4], el: 10, az: 232, wind: [6, 23] }, p: { pitch: 28, az: [-46, -60], dist: 78, cx: .5, cy: .33, targetY: 7 }, w: { pitch: 26, az: [-46, -60], dist: 136, cx: .74, cy: .56, targetY: 7 } },
  { id: 'aloft', len: .85, place: { mode: 'sea' }, env: { ...CLEAR, el: [8, 3], az: 232, wind: 9 }, p: { pitch: 30, az: -50, dist: 80, cx: .5, cy: .5 }, w: { pitch: 30, az: -50, dist: 122, cx: .7, cy: .58 } },
  { id: 'phone', len: 1.6, phone: 1, place: { mode: 'islands', isle: { seed: 219, a: 60, b: 30, d: 30, size: 26 } }, env: { ...CLEAR, day: 1, wind: 7 }, p: { pitch: 40, az: 0, dist: 214, cx: .5, cy: .43 }, w: { pitch: 40, az: 0, dist: 330, cx: .68, cy: .56 } },
  { id: 'sky', len: 1.05, phone: 1, place: { mode: 'islands', isle: { seed: 219, a: 60, b: 30, d: 30, size: 26 } }, env: { ...CLEAR, el: 24, az: 235, wind: 7, sky: 1 }, p: { pitch: 40, az: 0, dist: 214, cx: .5, cy: .43 }, w: { pitch: 40, az: 0, dist: 330, cx: .68, cy: .56 } },
  { id: 'battery', len: 1.3, phone: 1, place: { mode: 'sea' }, env: { ...CLEAR, el: 22, az: 235, battery: 1 }, p: { pitch: 38, az: 0, dist: 210, cx: .5, cy: .42 }, w: { pitch: 38, az: 0, dist: 320, cx: .68, cy: .54 } },
];
const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const at = (o, u) => { const r = {}; for (const k in o) { const v = o[k]; r[k] = k === 'thunder' ? (Array.isArray(v) ? u > .7 : !!v) : Array.isArray(v) ? lerp(v[0], v[1], u) : v; } if (r.precip < 0) r.precip = 0; return r; };
/* sun height through a plain equinox day at the Aegean's latitude, hour 0 to 24 */
export const sun = (h) => { const H = (h - 12) * 15 * Math.PI / 180, la = 37.4 * Math.PI / 180, el = Math.asin(Math.cos(la) * Math.cos(H)); let az = Math.atan2(-Math.sin(H), -Math.sin(la) * Math.cos(H)); return { el: el * 180 / Math.PI, az: (az * 180 / Math.PI + 360) % 360, mel: el < -.05 ? 40 : -20, maz: 150, mil: .9 }; };
export function state(s, u, wide, X = {}) {
  const e = at(s.env, u); if (e.clock) { delete e.clock; Object.assign(e, sun(X.hour === undefined ? 15 : X.hour)); } if (e.day) { delete e.day; Object.assign(e, sun(X.day === undefined ? 5.6 + 17.4 * u : X.day)); }
  if (e.sky || e.battery) { for (const k of ['cloud', 'precip', 'snow', 'fog', 'wind', 'thunder']) delete e[k]; if (e.sky) e.wx = X.sky || 'clear'; else e.charge = X.level === undefined ? 1 - .97 * ss(.12, .92, u) : X.level; delete e.sky; delete e.battery; }
  const c = { targetY: 2.4, ...at(wide ? s.w : s.p, u) }, near = 96;
  if (c.dist > near) { c.fov = 2 * Math.atan(Math.tan(15 * Math.PI / 180) * c.dist / near) * 180 / Math.PI; c.dist = near; } else c.fov = 30; /* stand close and look wide, so the air between stays clear */
  return { place: s.place, env: e, cam: c, land: u };
}
