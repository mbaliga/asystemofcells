import { GLYPHS } from './hafx-glyphs.js';
import { clamp } from './lib.js';
/* A hit is set in type: weight is how hard it lands, width is how dull it is. The outlines sit between Archivo's four corners. */
const TRACK = .012, SEG = 7;
export function word(text, weight, width) {
  const w = clamp(weight), d = clamp(width), k = [(1 - w) * (1 - d), (1 - w) * d, w * (1 - d), w * d], paths = []; let x = 0;
  for (const ch of text) {
    const g = GLYPHS[ch]; if (!g) { x += .3; continue; } const N = g.n, at = (i) => (N[0][i] * k[0] + N[1][i] * k[1] + N[2][i] * k[2] + N[3][i] * k[3]) / 1000;
    let i = 0, cur = null, px = 0, py = 0, sx = 0, sy = 0;
    const line = (a, b) => { const L = Math.hypot(a - px, b - py), n = Math.max(1, Math.ceil(L / .045)); for (let j = 1; j <= n; j++) cur.push(x + px + (a - px) * j / n, py + (b - py) * j / n); px = a; py = b; };
    for (const o of g.o) {
      if (o === 'm') { px = sx = at(i); py = sy = at(i + 1); i += 2; cur = [x + px, py]; paths.push(cur); }
      else if (o === 'l') { line(at(i), at(i + 1)); i += 2; }
      else if (o === 'q') { const cx = at(i), cy = at(i + 1), ex = at(i + 2), ey = at(i + 3); i += 4; for (let j = 1; j <= SEG; j++) { const t = j / SEG, u = 1 - t; cur.push(x + u * u * px + 2 * u * t * cx + t * t * ex, u * u * py + 2 * u * t * cy + t * t * ey); } px = ex; py = ey; }
      else if (o === 'z') line(sx, sy);
    }
    x += (g.w[0] * k[0] + g.w[1] * k[1] + g.w[2] * k[2] + g.w[3] * k[3]) / 1000 + TRACK;
  }
  let l = 1e9, r = -1e9; for (const p of paths) for (let i = 0; i < p.length; i += 2) { l = Math.min(l, p[i]); r = Math.max(r, p[i]); }
  return { paths, l, w: Math.max(.1, r - l) };
}
export const CAP = .686;
/** x, y is the top left of the capitals. push(yEm, xEm) moves a point sideways in ems; tall(u) scales the height along the word. */
export function trace(c, W, x, y, em, push, tall) {
  c.beginPath();
  for (const p of W.paths) { for (let i = 0; i < p.length; i += 2) { const gx = p[i] - W.l, gy = p[i + 1] * (tall ? tall(gx / W.w) : 1), X = x + (gx + (push ? push(gy, gx) : 0)) * em, Y = y + (CAP - gy) * em; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); }
}
