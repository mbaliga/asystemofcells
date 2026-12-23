// The wall: every extension of the app's format table as one of its colored pages. The row in focus stands open, the rest pack up into thin edges above and below,
// so the whole table is always on screen. Scroll turns it, a finger bends it, a tap pulls a page out.
import { WALL } from './fylz-wall-data.js';
import { clamp, lerp, RM, fitCanvas } from './lib.js';

export const ITEMS = [], GROUPS = WALL.map(([name, color, rows], g) => { const from = ITEMS.length; rows.split('\n').forEach((r) => { const [ext, label, sig, how] = r.split('\t'); ITEMS.push({ ext, label, sig, how: +how, g, i: ITEMS.length }); }); return { name, color, from, to: ITEMS.length }; });
export const byExt = new Map(ITEMS.map((x) => [x.ext, x]));
const INK = '#1D3156', rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`, GROUND = rgb('#16233F');
// a page that opens is bright; one that only gives up its type, words and bytes is dimmer
const SHADE = GROUPS.map((g) => [0, .62, .4, .14, 0].map((t) => mix(rgb(g.color), GROUND, t)));
// ink or white, whichever reads better on that shade
const lum = (c) => { const [r, a, b] = c.map((v) => (v / 255) ** 2.2); return .2126 * r + .7152 * a + .0722 * b; }, WHITE = SHADE.map((s) => s.map((c) => { const l = lum(c.match(/\d+/g).map(Number)); return 1.05 / (l + .05) > (l + .05) / (lum(rgb(INK)) + .05); }));

export function wall(cv, { onpick, ongroup }) {
  const get = fitCanvas(cv, 2); let W = 0, H = 0, cols = 1, rows = 1, cw = 80, f = 0, want = 0, px = -1, py = 0, bend = 0, bendTo = 0, picked = null, lift = 0, group = -1, on = false, raf = 0, last = 0, key = '';
  const size = () => { const [, w, h] = get(); if (w === W && h === H) return; W = w; H = h; cols = Math.max(4, Math.round(W / (W < 600 ? 74 : W < 1000 ? 84 : 96))); cw = W / cols; rows = Math.ceil(ITEMS.length / cols); };
  // how far row u (counted from the focus) sits from it: open near it, packed away from it. The focus itself travels from the top of the canvas to the bottom,
  // and each side is packed to fill exactly the room it has.
  const pack = (n, room, top) => { const thin = Math.min(top, room * .2 / Math.max(n, 1)); let lo = .2, hi = 400; for (let i = 0; i < 26; i++) { const k = (lo + hi) / 2; if (thin * n + (top - thin) * k * Math.atan(n / k) < room) lo = k; else hi = k; } return { thin, k: lo }; };
  const lens = () => { const top = Math.min(cw * 1.2, H * .27), mid = lerp(top / 2, H - top / 2, rows > 1 ? f / (rows - 1) : 0); return { top, mid, up: pack(f + .5, mid, top), dn: pack(rows - f - .5, H - mid, top) }; };
  let L = null; const place = (u) => { const a = Math.abs(u), s = u < 0 ? L.up : L.dn; return Math.sign(u) * (s.thin * a + (L.top - s.thin) * s.k * Math.atan(a / s.k)); };
  const back = (y) => { let lo = 0, hi = rows; const a = Math.abs(y), d = Math.sign(y) || 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (Math.abs(place(m * d)) < a) lo = m; else hi = m; } return d * lo; };
  const colX = (c) => { const x = c * cw; if (bend < .01 || px < 0) return x; const u = (x - px) / cw, s = 1 + .9 * bend; const g = (v) => v + (s - 1) * 1.15 * Math.atan(v / 1.15), a = g(-px / cw), b = g((W - px) / cw); return (g(u) - a) / (b - a) * W; };
  function draw(t) {
    raf = 0; size(); if (!W || !H) return; const [g] = get(), dt = Math.min(60, t - last); last = t; const ease = RM.matches ? 1 : 1 - Math.exp(-dt / 90);
    f = Math.abs(want - f) < .004 ? want : lerp(f, want, ease); bend = Math.abs(bendTo - bend) < .005 ? bendTo : lerp(bend, bendTo, ease); lift = lerp(lift, picked ? 1 : 0, ease); L = lens();
    g.clearRect(0, 0, W, H); const mid = L.mid, r0 = Math.max(0, Math.floor(f - 14)), r1 = Math.min(rows, Math.ceil(f + 14)), gap = clamp(cw * .04, 2.5, 5);
    // far rows: one line of pixels at a time, in the color of the page found there
    const far = (from, to, dir) => { for (let y = from; dir > 0 ? y < to : y > to; y += dir * 2) { const u = back(y - mid), r = Math.round(f + u); if (r < 0 || r >= rows) continue; const a = ITEMS[r * cols], b = ITEMS[Math.min(ITEMS.length - 1, r * cols + cols - 1)], sh = .5 + .5 * ((r * 7) % 5) / 4; g.globalAlpha = .35 + .5 * sh; if (a.g === b.g) { g.fillStyle = SHADE[a.g][3]; g.fillRect(0, y, W, 1.4); } else { const n = GROUPS[a.g].to - r * cols; g.fillStyle = SHADE[a.g][3]; g.fillRect(0, y, n * cw, 1.4); g.fillStyle = SHADE[b.g][3]; g.fillRect(n * cw, y, W - n * cw, 1.4); } } g.globalAlpha = 1; };
    const yTop = mid + place(r0 - f - .5), yBot = mid + place(r1 - f - .5); if (r0 > 0) far(Math.floor(yTop), Math.max(0, mid + place(-f - .5)), -1); if (r1 < rows) far(Math.ceil(yBot), Math.min(H, mid + place(rows - f - .5)), 1);
    g.textBaseline = 'top'; let up = null;
    for (let r = r0; r < r1; r++) { const y0 = mid + place(r - f - .5), y1 = mid + place(r - f + .5), h = y1 - y0; if (y1 < 0 || y0 > H) continue; for (let c = 0; c < cols; c++) { const it = ITEMS[r * cols + c]; if (!it) break; const x = colX(c), w = colX(c + 1) - x; if (it === picked) { up = [it, x, y0, w, h]; } page(g, it, x + gap / 2, y0 + Math.min(gap, h * .3) / 2, w - gap, h - Math.min(gap, h * .3), 1); } }
    if (up && lift > .01) { const [it, x, y, w, h] = up, k = 1 + .34 * lift, W2 = Math.max(w, L.top / 1.2) * k, H2 = W2 * 1.2, X = clamp(x + w / 2 - W2 / 2, 6, W - W2 - 6), Y = clamp(y + h / 2 - H2 / 2, 6, H - H2 - 6); g.save(); g.shadowColor = 'rgba(4,10,24,.55)'; g.shadowBlur = 26 * lift; g.shadowOffsetY = 10 * lift; page(g, it, X, Y, W2, H2, 1, true); g.restore(); }
    const gi = ITEMS[clamp(Math.round(f), 0, rows - 1) * cols].g; if (gi !== group) { group = gi; ongroup(GROUPS[gi]); }
    if (f !== want || bend !== bendTo || (lift > .01 && lift < .99)) ask();
  }
  function page(g, it, x, y, w, h, a, full) {
    if (h < 1 || w < 2) return; const lv = full ? 4 : it.how, r = Math.min(w * .1, h * .22, 9); g.fillStyle = SHADE[it.g][lv]; if (h > 9) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); } else g.fillRect(x, y, w, h); if (full) g.shadowColor = 'transparent';
    if (h < 15) return; const light = WHITE[it.g][lv], n = it.ext.length, z = Math.min(h * .52, w * .27, (w - 12) / (n * .5)); if (z < 7) return; g.globalAlpha = clamp((h - 15) / 14); g.fillStyle = light ? '#fff' : INK; g.font = `800 ${z}px Archivo,system-ui,sans-serif`; g.fillText(it.ext, x + Math.max(5, w * .09), y + Math.min(h * .14, w * .1) + (h < 34 ? 0 : 1), w - 9);
    if (full && w > 60) { g.font = `500 ${Math.max(9.5, w * .092)}px Archivo,system-ui,sans-serif`; const words = (it.label.toLowerCase() === it.ext ? GROUPS[it.g].name : it.label).split(' '); let l = '', yy = y + h * .44; for (const q of words) { const s = l ? l + ' ' + q : q; if (g.measureText(s).width > w * .84 && l) { g.fillText(l, x + w * .09, yy); yy += w * .115; l = q; if (yy > y + h - w * .1) { l = ''; break; } } else l = s; } if (l) g.fillText(l, x + w * .09, yy); }
    g.globalAlpha = 1;
  }
  const ask = () => { if (!raf && on) raf = requestAnimationFrame(draw); }, at = (x, y) => { if (!L) return null; const r = Math.round(f + back(y - L.mid)); let c = 0; while (c < cols - 1 && colX(c + 1) < x) c++; return ITEMS[clamp(r, 0, rows - 1) * cols + c] || null; };
  const pick = (it) => { picked = it; lift = 0; onpick(it); ask(); };
  let down = null; cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; if (e.pointerType === 'mouse' || down) bendTo = 1; ask(); }); cv.addEventListener('pointerleave', () => { bendTo = 0; ask(); }); cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); down = [e.clientX, e.clientY]; px = e.clientX - r.left; bendTo = 1; ask(); }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => { if (k === 'pointerup' && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 9) { const r = cv.getBoundingClientRect(), it = at(e.clientX - r.left, e.clientY - r.top); if (it) pick(it === picked ? null : it); } down = null; if (e.pointerType !== 'mouse') { bendTo = 0; ask(); } });
  new ResizeObserver(() => { key = ''; ask(); }).observe(cv);
  return { get rows() { size(); return rows; }, get cols() { size(); return cols; }, turn(p) { size(); want = p * (rows - 1); if (RM.matches) f = want; ask(); }, show(v) { if (v !== on) { on = v; if (v) { last = performance.now(); ask(); } } }, pick, at, get picked() { return picked; }, where: (it) => { size(); return rows > 1 ? Math.floor(it.i / cols) / (rows - 1) : 0; }, draw };
}
