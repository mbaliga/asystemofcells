// Where each card stands, for every arrangement. One lens for the whole wall, so cards share a vanishing point and rows line up.
// Curved: flat panels on the inside of a cylinder, the viewer at its middle. Carousel: panels on the outside of a ring.
// A pose is {x,y,z,yaw,s,a}: x from the middle of the screen, y the top of the card, z toward you, yaw in degrees (CSS), s scale, a opacity.
import { coverflow } from './brwzr-core.js';
const { sin, cos, tan, PI, min, max, abs, round, ceil, floor } = Math, rad = (d) => d * PI / 180, clamp = (v, a, b) => max(a, min(b, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const LABEL = 34, ASPECT = .8;
export const lens = (W) => round(clamp(W * .9, 480, 1150));
/** the four corners of a card as the eye sees them, from the middle of the screen. eyeY: where the eye is, in the same units as y */
export const project = (p, w, h, P, eyeY = 0) => [-1, 1].map((u) => { const r = rad(p.yaw), z = p.z - u * w / 2 * p.s * sin(r), k = P / (P - z), x = (p.x + u * w / 2 * p.s * cos(r)) * k, m = p.y + h / 2 - eyeY; return { x, t: (m - h / 2 * p.s) * k, b: (m + h / 2 * p.s) * k }; });
const span = (p, w, P) => { const [a, b] = project(p, w, w, P); return [min(a.x, b.x), max(a.x, b.x)]; };

/** Curved and Flat. Never fewer than three columns to a full wall. */
export function grid(W, H, n, curved) {
  const P = lens(W), full = curved ? (W < 760 ? 3 : W < 1100 ? 4 : 5) : W < 420 ? 2 : W < 720 ? 3 : 4, cols = max(1, min(full, n)), mid = (cols - 1) / 2;
  const side = W < 700 ? 12 : W * .045, turn = curved ? { 3: 30, 4: 34, 5: 38 }[full] / ((full - 1) / 2) : 0, joint = curved ? .075 : 0, gapX = 14;
  const column = (c, w) => { if (!curved) return { x: (c - mid) * (w + gapX), z: 0, yaw: 0 }; const t = rad((c - mid) * turn), R = w * (1 + joint) / 2 / tan(rad(turn / 2)); return { x: R * sin(t), z: R * (1 - cos(t)), yaw: -(c - mid) * turn }; };
  let lo = 40, hi = 900; for (let i = 0; i < 30; i++) { const w = (lo + hi) / 2; span({ ...column(cols - 1, w), y: 0, s: 1 }, w, P)[1] > W / 2 - side ? hi = w : lo = w; }
  const rows = ceil(n / cols), w = min(lo, curved && rows > 1 ? max(150, (H - 196) * .4) : H * .43, 330), h = w / ASPECT, rowH = h + LABEL, rowGap = curved ? 16 : 14, content = rows * rowH + (rows - 1) * rowGap;
  // the wall comes closer at its sides, so its first and last rows fan out: leave them that much more room
  const near = curved ? P / (P - column(cols - 1, w).z - w / 2 * sin(rad(turn * mid))) : 1, top = max((H - content) / 2 - 10, H / 2 - (H / 2 - 70) / near);
  return { P, w, h, cols, rows, top, height: max(H, top + content + (top + content > H - 20 ? 110 / near : 0)), at: (i) => ({ ...column(i % cols, w), y: top + floor(i / cols) * (rowH + rowGap), s: 1, a: 1, d: 0 }) };
}

/** Carousel: a ring you spin. The radius is found, not guessed: the smallest one that keeps a clear gap at every moment of a turn. */
const flowTop = (H, w) => (H - w * 1.75) / 2 + 8;
export function ring(W, H, n) {
  const P = lens(W), phone = W < 900, w = min(W * (phone ? .46 : .27), 330, H * .43), step = phone ? 40 : 26, gap = phone ? 16 : clamp(W * .026, 22, 40), lift = w * .34, loop = n > 2, far = loop ? min(n / 2, phone ? 1.55 : 2.45) : 1.6;
  // past the angle where the eye would see its back, a card has already faded out
  const y = flowTop(H, w), pose = (o, R) => { const edge = min(far, (Math.acos(R / (R + P)) / rad(1) - 6) / step), t = o * step, f = smooth(1 - abs(o)); return { x: R * sin(rad(clamp(t, -90, 90))), y, z: R * (cos(rad(t)) - 1) + lift * f, yaw: clamp(t, -90, 90), s: 1, a: abs(o) >= edge ? 0 : smooth((edge - abs(o)) / .45) * (1 - .3 * min(1, abs(o))), d: -abs(o) }; };
  const clear = (R) => { let g = 1e9; for (let k = 0; k <= 12; k++) for (let m = -2; m <= 1; m++) { const a = pose(m + k / 12, R), b = pose(m + 1 + k / 12, R); if (a.a > .02 && b.a > .02) g = min(g, span(b, w, P)[0] - span(a, w, P)[1]); } return g; };
  let R = w / 2 / tan(rad(step / 2)); while (clear(R) < gap && R < w * 8) R *= 1.015;
  return { P, w, h: w / ASPECT, loop, step: pose(1, R).x, at: (o) => pose(o, R) };
}

/** Coverflow, from core/Geometry.kt: the numbers are the app's, the side covers face the middle. */
export function flow(W, H) {
  const P = max(864, lens(W)), w = min(W * .56, 340, H * .46), y = flowTop(H, w);
  return { P, w, h: w / ASPECT, loop: false, step: w * .62, at: (o) => { const f = coverflow(o); return { x: f.translateFactor * w, y, z: -abs(clamp(o, -1, 1)) * w * .08, yaw: -f.yaw, s: f.scale, a: abs(o) >= 7 ? 0 : 1, d: -abs(o) }; } };
}
export const arrange = (style, W, H, n) => (style === 'Carousel' ? ring(W, H, n) : style === 'Coverflow' ? flow(W, H) : grid(W, H, n, style === 'Curved'));
/** signed distance of card i from the middle, round the ring if there is one */
export const offset = (i, pos, n, loop) => { if (!loop) return i - pos; const c = ((pos % n) + n) % n; let d = i - c; if (d > n / 2) d -= n; if (d < -n / 2) d += n; return d; };
