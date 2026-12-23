/* A table of glass. One picture, kept under every setting; each lens is a piece of glass that shows the picture as that setting
   would make it, bent the way its shape bends light. Drawn on the processor, pixel by pixel, so it needs nothing but a 2D canvas. */
import { $, clamp, lerp, sm, RM } from './lib.js';
const TAU = Math.PI * 2, N = 288;
/* M: how much it magnifies. b: where the ground edge starts. e: how far the edge throws the view. t: the color of the glass. w: how strong its reflections are */
const HUE = { dusk: '236,120,104', day: '150,205,240', near: '150,220,190', shape: '240,150,190', stars: '110,130,230', keep: '240,240,235', night: '110,130,230', level: '190,225,120' };
export const GLASS = {
  dusk: { M: 1.03, b: .885, e: 1.42, t: [1.0, .955, .94], w: .9 }, day: { M: 1.03, b: .885, e: 1.42, t: [.985, 1, 1.0], w: .55 }, near: { M: 1.24, b: .56, e: 1.5, t: [.985, 1, .985], w: 1.1 },
  shape: { M: 1.0, b: .9, e: 1.5, t: [.98, .985, 1], w: .9 }, stars: { M: 1.1, b: .74, e: 1.45, t: [.95, .975, 1.02], w: 1 }, keep: { M: 1, b: .93, e: 1.3, t: [1, 1, 1], w: .6 }, level: { M: 1, b: .9, e: 1.4, t: [1, 1, 1], w: .9 }, night: { M: 1.03, b: .885, e: 1.42, t: [.95, .97, 1.02], w: .9 }
};
const LUT = {};
function lut(kind) {
  if (LUT[kind]) return LUT[kind]; const g = GLASS[kind], f = new Float32Array(N * N), add = new Float32Array(N * N), mul = new Float32Array(N * N), bump = (a, b, x) => Math.exp(-(((x - a) / b) ** 2));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + .5) / N * 2 - 1, v = (y + .5) / N * 2 - 1, p = Math.min(1, Math.hypot(u, v)), i = y * N + x, s = clamp((p - g.b) / (1 - g.b)), a = Math.atan2(v, u), up = Math.cos(a + 2.2), dn = Math.cos(a - .94);
    f[i] = 1 / g.M + (g.e - 1 / g.M) * s ** 2.1;
    const edge = sm(.945, .985, p), win = bump(-2.2, .2, a) * (1 - bump(-2.2, .018, a) * .8) * sm(.5, .6, p) * (1 - sm(.76, .82, p));
    add[i] = g.w * (edge * (.10 + .62 * Math.max(0, up) ** 2.4 + .30 * Math.max(0, dn) ** 3) + win * .20 + Math.max(0, dn) ** 2 * bump(.86, .07, p) * .13 + Math.max(0, up) ** 1.5 * bump(.9, .05, p) * .10) * 255;
    mul[i] = (1 - .10 * bump(g.b, .016, p)) * (1 - .20 * s ** 1.6) * (1 - .25 * bump(.94, .014, p));
  }
  return (LUT[kind] = { f, add, mul, g });
}
const css = (v) => Math.round(v);

export class Table {
  /** el holds the canvas; view(W, H) says where the picture goes; pic(state) gives the picture for a state */
  constructor(el, o) {
    this.el = el; this.o = o; this.c = $('canvas', el); this.x = this.c.getContext('2d'); this.L = []; this.q = 1; this.ms = 8; this.on = false; this.raf = 0; this.rot = 0; this.words = null; this.base = {}; this.fade = 0; this.T = 0;
    this.scratch = document.createElement('canvas'); this.sx = this.scratch.getContext('2d'); this.txt = document.createElement('canvas'); this.tx = this.txt.getContext('2d', { willReadFrequently: true });
    new ResizeObserver(() => this.size()).observe(el); new IntersectionObserver((e) => { this.on = e[e.length - 1].isIntersecting; this.wake(); }, { rootMargin: '80px' }).observe(el); document.addEventListener('visibilitychange', () => this.wake()); this.size();
  }
  size() { const r = this.el.getBoundingClientRect(); if (r.width < 2) return; this.W = r.width; this.H = r.height; this.d = Math.min(2, devicePixelRatio || 1); this.c.width = css(this.W * this.d); this.c.height = css(this.H * this.d); if (!this.qs) { this.qs = 1; this.q = Math.min(this.d, 1.5); } if (this.o.layout) this.o.layout(this); this.write(); this.wake(); }
  add(l) { Object.assign(l, { z: this.L.length, x: l.x || 0, y: l.y || 0, r: l.r || 60, turn: l.turn ?? 1 }); l.g = { x: l.x, y: l.y, r: l.r, turn: l.turn }; this.L.push(l); return l; }
  wake() { if (!this.raf && this.on && !document.hidden && this.W) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t)); } }
  /** words set into the sky, so that glass can bend them too */
  write(w) { if (w) this.words = w; const W = this.W, d = this.d; if (!W || !this.words) return; const h = Math.min(this.H, 420); this.txt.width = css(W * d); this.txt.height = css(h * d); const x = this.tx; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, h); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; let y = this.o.top || 64; this.words.forEach((q) => { if (!q || !q.s) return; x.font = `${q.w} ${q.px}px NationalPark,Archivo,sans-serif`; let l = '', out = []; q.s.split(' ').forEach((k) => { const t = l ? `${l} ${k}` : k; if (l && x.measureText(t).width > q.max) { out.push(l); l = k; } else l = t; }); out.push(l); if (q.bal && out.length > 1) { let lo = q.max * .5, hi = q.max; const fit = (m) => { let n = 1, c = ''; q.s.split(' ').forEach((k) => { const t = c ? `${c} ${k}` : k; if (c && x.measureText(t).width > m) { n++; c = k; } else c = t; }); return n; }; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; fit(m) <= out.length ? (hi = m) : (lo = m); } l = ''; out = []; q.s.split(' ').forEach((k) => { const t = l ? `${l} ${k}` : k; if (l && x.measureText(t).width > hi + 1) { out.push(l); l = k; } else l = t; }); out.push(l); } y += q.gap || 0; x.globalAlpha = q.a || 1; out.forEach((s) => { y += q.px * q.lh; x.fillText(s, q.x, y - q.px * (q.lh - .78) * .5 - q.px * .12); }); }); x.globalAlpha = 1; this.wordsEnd = y;
    const im = x.getImageData(0, 0, this.txt.width, this.txt.height).data, a = new Uint8Array(im.length / 4); for (let i = 0; i < a.length; i++) a[i] = im[i * 4 + 3]; this.ta = a; this.tw = this.txt.width; this.th = this.txt.height; this.tint(); this.wake(); }
  tint() { if (!this.tw) return; const x = this.tx; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; const c = this.o.ink(this.base); x.fillStyle = `rgb(${c})`; x.fillRect(0, 0, this.tw, this.th); x.restore(); }
  frame(t) {
    this.raf = 0; const dt = Math.min(.05, Math.max(.001, (t - this.last) / 1000)); this.last = t; this.T += dt; let busy = false;
    this.L.forEach((l) => { const k = RM.matches ? 1 : 1 - Math.exp(-dt * (l.held ? 34 : l.k || 9)); for (const p of ['x', 'y', 'r', 'turn']) { const e = l.g[p] - l[p]; if (Math.abs(e) > (p === 'turn' ? .002 : .08)) { l[p] += e * k; busy = true; } else l[p] = l.g[p]; } });
    if (this.o.tick && this.o.tick(this, dt)) busy = true; const fine = Math.min(this.d, 1.6), keep = this.q; if (!busy) this.q = fine; const s = performance.now(); this.draw(); const e = performance.now() - s; if (!busy) this.q = keep; if (busy) this.ms += (e - this.ms) * .12; if (busy) { if (this.ms > 15 && this.q > .6) { this.q = Math.max(.6, this.q * .9); this.ms = 11; } else if (this.ms < 6 && this.q < Math.min(this.d, 1.75)) this.q = Math.min(this.d, 1.75, this.q * 1.04); this.wake(); }
    if (this.o.after) this.o.after(this);
  }
  view(p) { const { W } = this, H = this.o.floor ? this.o.floor(this) : this.H, k = Math.max(W / p.w, H / p.h) * (this.o.zoom || 1); return { k, x: (W - p.w * k) * (this.o.fx ?? .5), y: (H - p.h * k) * (this.o.fy ?? 1) }; }
  put(p, a = 1) { const { x, d, W, H } = this, v = this.view(p); x.globalAlpha = a; if (this.rot) { x.save(); x.translate(W / 2, H / 2); x.rotate(this.rot); x.translate(-W / 2, -H / 2); } x.drawImage(p.cv, v.x, v.y, p.w * v.k, p.h * v.k); if (this.rot) x.restore(); x.globalAlpha = 1; }
  draw() {
    const { x, d, W, H } = this; x.setTransform(d, 0, 0, d, 0, 0); x.imageSmoothingQuality = 'high'; const p = this.o.pic(this.base); if (!p) { x.fillStyle = this.o.ground; x.fillRect(0, 0, W, H); return; }
    const v = this.view(p); if (v.y > 0) { x.fillStyle = this.o.sky ? this.o.sky(this.base) : this.o.ground; x.fillRect(0, 0, W, v.y + 1); } this.put(p); if (this.next && this.fade > 0) { const n = this.o.pic(this.next); if (n) this.put(n, this.fade); }
    if (this.o.over) this.o.over(this); if (this.tw && this.words) { x.drawImage(this.txt, 0, 0, this.tw / d, this.th / d); }
    const S = [...this.L].filter((l) => l.turn > .02).sort((a, b) => (a.turn > .5) - (b.turn > .5) || a.z - b.z); let lip = false;
    S.forEach((l, i) => { if (!lip && l.turn > .5) { lip = true; if (this.o.lip) this.o.lip(this); } this.lens(l, S); }); if (!lip && this.o.lip) this.o.lip(this);
  }
  /** what the picture becomes where these lenses lie over each other; the one on top wins an argument, and Keep always wins */
  state(set) { const s = { ...this.base }; set.forEach((l) => { const k = l.kind; if (k === 'dusk') s.hour = 1; else if (k === 'day') s.hour = 2; else if (k === 'night') s.hour = 0; else if (k === 'near') s.near = 1; else if (k === 'shape') s.shape = l.shape || 1; else if (k === 'stars') s.stars = 1; else if (k === 'level') s.level = 1; }); return set.some((l) => l.kind === 'keep') ? { hour: 0, keep: 1 } : s; }
  lens(l, S) {
    const { x, d, W, H } = this, face = clamp(l.turn), rx = l.r * Math.max(.17, face), ry = l.r; if (l.x + rx < 0 || l.x - rx > W || l.y + ry < 0 || l.y - ry > H) return; const q = Math.min(this.q, 340 / l.r), w = Math.ceil(rx * 2 * q), h = Math.ceil(ry * 2 * q); if (w < 2 || h < 2) return;
    /* its shadow on whatever is under it */
    if (face > .3) { const o = l.r * (.12 + (l.held ? .1 : 0)), g = x.createRadialGradient(l.x, l.y + o, l.r * .78, l.x, l.y + o, l.r * 1.22); g.addColorStop(0, `rgba(4,6,14,${.42 * face})`); g.addColorStop(1, 'rgba(4,6,14,0)'); x.fillStyle = g; x.beginPath(); x.arc(l.x, l.y + o, l.r * 1.22, 0, TAU); x.fill(); }
    if (!l.im || l.im.width !== w || l.im.height !== h) l.im = this.sx.createImageData(w, h);
    const near = S.filter((o) => o === l || Math.hypot(o.x - l.x, o.y - l.y) < o.r + l.r), n = near.length, me = near.indexOf(l), PX = new Float64Array(near.map((o) => o.x)), PY = new Float64Array(near.map((o) => o.y)), IX = new Float64Array(near.map((o) => 1 / (Math.max(.17, clamp(o.turn)) * o.r))), IY = new Float64Array(near.map((o) => 1 / o.r)), LF = near.map((o) => lut(o.kind).f), LA = near.map((o) => lut(o.kind).add), LM = near.map((o) => lut(o.kind).mul), LT = new Float64Array(near.flatMap((o) => GLASS[o.kind].t)), lx = l.x, ly = l.y, irx = 1 / rx, iry = 1 / ry, iq = 1 / q, fy = this.o.floor ? this.o.floor(this) : 1e9, zr = 9 / l.r, full = 1 << n, st = Array(full), D = l.im.data, ta = this.ta, tw = this.tw, th = this.th, cR = Math.cos(-this.rot), sR = Math.sin(-this.rot);
    let at = 0; for (let j = 0; j < h; j++) { const py = ly - ry + (j + .5) * iq, v0 = (py - ly) * iry, v02 = v0 * v0; for (let i = 0; i < w; i++, at += 4) {
      const px = lx - rx + (i + .5) * iq, u0 = (px - lx) * irx; if (u0 * u0 + v02 > 1.02) { D[at + 3] = 0; continue; } let qx = px, qy = py, m = 0, ad = 0, mu = 1, r = 1, g = 1, b = 1, dsp = 0;
      for (let k = 0; k < n; k++) { const ox = px - PX[k], oy = py - PY[k], u = ox * IX[k], v = oy * IY[k]; const p2 = u * u + v * v; if (p2 >= 1 && k !== me) continue; if (k > me && p2 < .95) { m = -1; break; } m |= 1 << k; let cx = (u * .5 + .5) * N | 0, cy = (v * .5 + .5) * N | 0; if (cx > N - 1) cx = N - 1; else if (cx < 0) cx = 0; if (cy > N - 1) cy = N - 1; else if (cy < 0) cy = 0; const c = cy * N + cx, f = LF[k][c] - 1; qx += ox * f; qy += oy * f; ad += LA[k][c]; mu *= LM[k][c]; if (f > .06) dsp += f; r *= LT[k * 3]; g *= LT[k * 3 + 1]; b *= LT[k * 3 + 2]; }
      if (m < 0) { D[at + 3] = 0; continue; } /* a lens on top will draw this one */
      let s = st[m]; if (!s) { const t = this.state(near.filter((_, k) => m >> k & 1)), p = this.o.pic(t) || this.o.pic(this.base), vv = this.view(p), e = this.o.extra ? this.o.extra(t) : null; s = st[m] = { d: p.d, w: p.w, h: p.h, ox: vv.x, oy: vv.y, ik: 1 / vv.k, e, ink: this.o.ink(t), rot: this.rot && !t.level }; }
      let R, G, B, X = qx, Y = qy; if (s.rot) { const a = X - W / 2, c = Y - H / 2; X = a * cR - c * sR + W / 2; Y = a * sR + c * cR + H / 2; }
      if (Y > fy) { R = 30; G = 24; B = 19; } else {
        let ix = (X - s.ox) * s.ik - .5, iy = (Y - s.oy) * s.ik - .5; ix = ix < 0 ? 0 : ix > s.w - 1.01 ? s.w - 1.01 : ix; iy = iy < 0 ? 0 : iy > s.h - 1.01 ? s.h - 1.01 : iy; const x0 = ix | 0, y0 = iy | 0, fx = ix - x0, fz = iy - y0, a = (y0 * s.w + x0) * 4, A = s.d, c = a + s.w * 4, k0 = (1 - fx) * (1 - fz), k1 = fx * (1 - fz), k2 = (1 - fx) * fz, k3 = fx * fz;
        G = A[a + 1] * k0 + A[a + 5] * k1 + A[c + 1] * k2 + A[c + 5] * k3;
        if (dsp > 0) { const z = dsp * zr * s.ik, vx = (px - lx) * z, vy = (py - ly) * z; let i1 = Math.min(s.w - 1, Math.max(0, ix - vx + .5 | 0)), j1 = Math.min(s.h - 1, Math.max(0, iy - vy + .5 | 0)); R = A[(j1 * s.w + i1) * 4]; i1 = Math.min(s.w - 1, Math.max(0, ix + vx + .5 | 0)); j1 = Math.min(s.h - 1, Math.max(0, iy + vy + .5 | 0)); B = A[(j1 * s.w + i1) * 4 + 2]; }
        else { R = A[a] * k0 + A[a + 4] * k1 + A[c] * k2 + A[c + 4] * k3; B = A[a + 2] * k0 + A[a + 6] * k1 + A[c + 2] * k2 + A[c + 6] * k3; }
        if (s.e) { const e = s.e.a[(iy * s.e.h / s.h | 0) * s.e.w + (ix * s.e.w / s.w | 0)]; if (e) { R += e * .92; G += e * .96; B += e; } } }
      if (ta) { const tx = qx * d | 0, ty = qy * d | 0; if (tx >= 0 && ty >= 0 && tx < tw && ty < th) { const a = ta[ty * tw + tx]; if (a) { const k = a / 255; R += (s.ink[0] - R) * k; G += (s.ink[1] - G) * k; B += (s.ink[2] - B) * k; } } }
      D[at] = R * r * mu + ad; D[at + 1] = G * g * mu + ad; D[at + 2] = B * b * mu + ad; D[at + 3] = 255;
    } }
    if (this.scratch.width < w || this.scratch.height < h) { this.scratch.width = Math.max(this.scratch.width, w); this.scratch.height = Math.max(this.scratch.height, h); } this.sx.putImageData(l.im, 0, 0);
    x.save(); x.beginPath(); x.ellipse(l.x, l.y, rx, ry, 0, 0, TAU); x.clip(); x.drawImage(this.scratch, 0, 0, w, h, l.x - rx, l.y - ry, rx * 2, ry * 2); x.restore();
    if (face < .9) { const k = 1 - sm(.3, .9, face), g = x.createLinearGradient(l.x - rx, 0, l.x + rx, 0); g.addColorStop(0, `rgba(${HUE[l.kind]},${.85 * k})`); g.addColorStop(.35, `rgba(${HUE[l.kind]},${.30 * k})`); g.addColorStop(.75, `rgba(${HUE[l.kind]},${.42 * k})`); g.addColorStop(1, `rgba(255,255,255,${.75 * k})`); x.fillStyle = g; x.beginPath(); x.ellipse(l.x, l.y, rx, ry, 0, 0, TAU); x.fill(); }
    x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.38)'; x.beginPath(); x.ellipse(l.x, l.y, Math.max(.5, rx - .5), ry - .5, 0, 0, TAU); x.stroke();
    if (face > .75 && l.name && l.r > 44) { x.globalAlpha = (face - .75) * 4; engrave(x, l.name, l.x, l.y, l.r); x.globalAlpha = 1; }
  }
}
/** the name, cut into the edge like the markings on a real lens */
function engrave(x, s, cx, cy, r) { const px = clamp(r * .15, 15, 22), R = r * .865 - px * .1; x.font = `600 ${px}px NationalPark,Archivo,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = [...s].map((c) => x.measureText(c).width + px * .05), T = w.reduce((a, b) => a + b, 0); let t = -T / 2; [...s].forEach((c, i) => { const a = Math.PI / 2 - (t + w[i] / 2) / R; t += w[i]; x.save(); x.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.rotate(a - Math.PI / 2); x.fillStyle = 'rgba(5,7,14,.6)'; x.fillText(c, .8, 1.1); x.fillStyle = '#fff'; x.fillText(c, 0, 0); x.restore(); }); }

/** a picture the glass can read */
export const read = (im, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return { cv, w, h, d: x.getImageData(0, 0, w, h).data }; };
/** stars as a layer over the sky only: sky is a list of 0..255, one per pixel */
export function starfield(w, h, sky, n, scale = 1) { const e = new Uint8Array(w * h); let s = 7; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; for (let i = 0; i < n; i++) { const X = r() * w, Y = r() ** 1.25 * h * .62, m = r() ** 3.2, R = (.55 + 1.35 * m) * scale, a = 90 + 200 * m; for (let y = Math.max(0, Y - R * 3 | 0); y <= Math.min(h - 1, Y + R * 3); y++) for (let x = Math.max(0, X - R * 3 | 0); x <= Math.min(w - 1, X + R * 3); x++) { const d = Math.hypot(x - X, y - Y) / R, v = a * Math.exp(-d * d) * (sky ? sky[y * w + x] / 255 : 1); if (v > 2) e[y * w + x] = Math.min(255, e[y * w + x] + v); } } return e; }
/** dragging, for a button laid over each lens */
export function grab(tb, l, b, moved, tapped) {
  let g = null; b.addEventListener('pointerdown', (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch {} g = { id: e.pointerId, x: e.clientX - l.x, y: e.clientY - l.y, sx: e.clientX, sy: e.clientY, m: 0 }; l.held = true; l.z = Math.max(...tb.L.map((o) => o.z)) + 1; tb.wake(); });
  b.addEventListener('pointermove', (e) => { if (!g || g.id !== e.pointerId) return; g.m = Math.max(g.m, Math.hypot(e.clientX - g.sx, e.clientY - g.sy)); if (g.m < 4) return; l.g.x = clamp(e.clientX - g.x, 0, tb.W); l.g.y = clamp(e.clientY - g.y, 0, tb.H); moved && moved(l); tb.wake(); });
  const up = (e) => { if (!g || g.id !== e.pointerId) return; const tap = g.m < 4 && e.type === 'pointerup'; g = null; l.held = false; if (tap) tapped && tapped(l); else moved && moved(l, true); tb.wake(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { e.preventDefault(); l.g.x = clamp(l.g.x + k[0] * 24, 0, tb.W); l.g.y = clamp(l.g.y + k[1] * 24, 0, tb.H); moved && moved(l, true); tb.wake(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapped && tapped(l); } });
}
export { lerp };
