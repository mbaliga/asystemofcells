/* The Argo's run, scene by scene: where, what sky, where you stand. Same shape as the Odyssey page's list. */
import { state } from './odyssey-scenes.js'; export { state };
const CLEAR = { cloud: .06, precip: 0, snow: 0, fog: 0, thunder: false }, ROCKS = { mode: 'symplegades', clash: 1 };
export const S = [
  { id: 'top', len: 1, fleece: 0, dash: (u) => u * .05, place: ROCKS, env: { ...CLEAR, cloud: .3, el: 13, az: 200, wind: 9 }, p: { pitch: 36, az: [30, 34], dist: [200, 190], cx: .5, cy: .34 }, w: { pitch: 36, az: [26, 30], dist: [262, 240], cx: .7, cy: .7 } },
  { id: 'rocks', len: 3, fleece: 0, dash: (u) => u, place: ROCKS, env: { ...CLEAR, cloud: [.3, .06], el: [13, 9], az: [200, 230], wind: 9 }, p: { pitch: [36, 44], az: [34, 22], dist: [190, 164], cx: .5, cy: [.34, .31] }, w: { pitch: [36, 42], az: [30, 18], dist: [240, 206], cx: [.7, .68], cy: [.7, .6] } },
  { id: 'colchis', len: 1.3, fleece: .45, place: { mode: 'islands', isle: { seed: 219, a: 64, b: 28, d: 16, size: 30 } }, env: { ...CLEAR, el: [1.5, 8], az: 95, wind: [2, 8] }, p: { pitch: 37, az: [-8, 6], dist: [190, 172], cx: .45, cy: .39 }, w: { pitch: 34, az: [-6, 4], dist: [246, 206], cx: .64, cy: .68 } },
  { id: 'circe', len: 1.1, fleece: 1, place: { mode: 'aiaia', isle: { seed: 7717, a: 56, b: 25, d: 18, size: 22 } }, env: { ...CLEAR, el: [24, 14], az: 240, wind: 4 }, p: { pitch: 39, az: [8, -6], dist: 184, cx: .44, cy: .39 }, w: { pitch: 35, az: [6, -5], dist: 222, cx: .63, cy: .69 } },
  { id: 'strait', len: 1.3, fleece: 1, place: { mode: 'strait', trav: [60, 118] }, env: { ...CLEAR, el: [48, 34], az: 205, wind: 12 }, p: { pitch: [40, 50], az: [-6, 10], dist: [160, 144], cx: .55, cy: .31 }, w: { pitch: [38, 46], az: [-4, 6], dist: [214, 184], cx: .67, cy: .55 } },
  { id: 'crew', len: .95, fleece: 1, place: { mode: 'sea' }, env: { ...CLEAR, el: 9, az: 232, wind: 6 }, p: { pitch: 46, az: [124, 146], dist: 46, cx: [.6, .42], cy: .28, targetY: 2.4 }, w: { pitch: 40, az: [40, 20], dist: 70, cx: .7, cy: .5, targetY: 2.4 } },
  { id: 'ship', len: 1, fleece: 1, place: { mode: 'sea' }, env: { ...CLEAR, el: 9, az: 232, wind: 6 }, p: { pitch: 28, az: [-34, -58], dist: 104, cx: .52, cy: .33, targetY: 6 }, w: { pitch: 27, az: [-40, -58], dist: 164, cx: .69, cy: .56, targetY: 6 } },
  { id: 'day', len: 1.5, fleece: 1, place: { mode: 'sea' }, env: { ...CLEAR, wind: 9, day: 1 }, p: { pitch: 38, az: [-10, 14], dist: 150, cx: .5, cy: .31 }, w: { pitch: 36, az: [-8, 10], dist: 196, cx: .68, cy: .56 } },
];
