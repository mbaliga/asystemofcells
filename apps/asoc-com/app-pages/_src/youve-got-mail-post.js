// Things of paper: a pile with one envelope for every message, and the letter that travels.
import { clamp, lerp, sm, RM, fitCanvas } from './lib.js';
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const PAPER = ['#fff', '#fff', '#fff', '#FFF6DD', '#fff', '#FFF6DD', '#DCE6FF', '#fff', '#1F3354', '#fff', '#FFF6DD', '#C9DDE3', '#fff', '#4A5CBA'], DARK = { '#1F3354': 1, '#4A5CBA': 1 };
/** n envelopes dropped one by one; each rests on whatever is under it. Set .n and the top ones leave, or come back. */
export function pile(canvas, N) {
  const get = fitCanvas(canvas), E = Array.from({ length: N }, (_, i) => ({ i, k: 1 })); let n = N, W = 0, H = 0, s = 0, raf = 0, hits = 0, last = 0;
  const settle = (w, h) => {
    W = w; H = h; s = clamp(w / 12.5, 28, 54); const bins = Math.ceil(w / 6), top = new Float32Array(bins), hw = s / 2, half = Math.max(1, w / 2 - hw - 6); let max = 0;
    E.forEach((e, i) => { let best = null; for (let c = 0; c < 4; c++) { const g = (rnd(i * 9 + c) + rnd(i * 9 + c + 50) + rnd(i * 9 + c + 90)) / 3 - .5, x = w / 2 + clamp(g * 1.8, -1, 1) * half, a = Math.max(0, Math.floor((x - hw * .72) / 6)), b = Math.min(bins - 1, Math.floor((x + hw * .72) / 6)); let y = 0; for (let q = a; q <= b; q++) y = Math.max(y, top[q]); if (!best || y < best.y) best = { x, y, a, b }; } for (let q = best.a; q <= best.b; q++) top[q] = best.y + 1; e.x = best.x; e.l = best.y; max = Math.max(max, best.y); e.r = (rnd(i + 400) - .5) * .5; });
    const step = Math.min(s * .3, (h - s * 1.1) / Math.max(1, max)); E.forEach((e) => { e.y = h - s * .4 - e.l * step; });
  };
  const env = (x, e, k) => {
    const c = PAPER[e.i % PAPER.length], q = 1 - (1 - k) ** 2, out = 1 - k; x.save(); x.translate(e.x + out * out * (W * .7 + rnd(e.i) * 120), e.y - Math.sin(out * 2.2) * H * .35 * (1 + rnd(e.i + 7)) - (e.up || 0)); x.rotate(e.r + out * (rnd(e.i + 3) - .3) * 2.4); x.globalAlpha = Math.min(1, q * 2.2); const w = s / 2, h = s * .33;
    x.beginPath(); x.rect(-w, -h, s, h * 2); x.fillStyle = e.hit > .02 ? '#1F72E8' : c; x.fill(); x.lineWidth = Math.max(1.1, s * .032); x.strokeStyle = '#1D1603'; x.stroke(); x.beginPath(); x.moveTo(-w, -h); x.lineTo(0, h * .22); x.lineTo(w, -h); x.strokeStyle = DARK[c] || e.hit > .02 ? '#ffffffb8' : '#1D1603'; x.stroke(); x.restore();
  };
  const frame = (t) => {
    const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; const [x, w, h] = get(); if (Math.abs(w - W) > 1 || Math.abs(h - H) > 1) settle(w, h); x.clearRect(0, 0, w, h); let moving = false; const gap = Math.max(1, Math.floor(n / (hits + 1)));
    E.forEach((e, i) => { const want = i < n ? 1 : 0, order = 1 + rnd(i + 20) * 1.4; if (e.k !== want) { e.k = RM.matches ? want : clamp(e.k + Math.sign(want - e.k) * dt * order * 1.5); moving = true; } const h2 = hits && i < n && n - i <= hits * 9 && (n - i) % 9 === 4 ? 1 : 0, v = e.hit || 0; if (Math.abs(v - h2) > .004) { e.hit = RM.matches ? h2 : v + (h2 - v) * Math.min(1, dt * 9); moving = true; } else e.hit = h2; e.up = e.hit * s * 1.1; if (e.k > .01 && !(e.hit > .02)) env(x, e, e.k); }); void gap;
    E.forEach((e) => { if (e.hit > .02 && e.k > .01) env(x, e, e.k); }); raf = moving ? requestAnimationFrame(frame) : 0; if (!moving) last = 0;
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); }; new ResizeObserver(go).observe(canvas); go();
  return { set(v, h = 0) { v = clamp(Math.round(v), 0, N); if (v === n && h === hits) return; n = v; hits = Math.min(h, 12); go(); } };
}
/** One letter, folded, sealed, held, sent and filed. p 0..1. */
export function letter(svg, p) {
  const $ = (c) => svg.querySelector('.' + c), T = (c, v) => $(c).setAttribute('transform', v), O = (c, v) => $(c).setAttribute('opacity', v), slide = sm(.04, .2, p), shut = sm(.19, .29, p), stamp = sm(.28, .34, p), go = sm(.72, .86, p), rest = sm(.8, .95, p), y = lerp(-352, 52, shut);
  T('page', `translate(0 ${lerp(-226, 0, slide)})`); $('open').setAttribute('d', `M-260-160L0${y}L260-160Z`); $('open').style.display = y < -160 ? '' : 'none'; $('flap').setAttribute('d', `M-260-160L0 ${y}L260-160Z`); $('flap').style.display = y < -160 ? 'none' : '';
  O('face', sm(.27, .34, p)); O('stamp', stamp); T('stamp', `translate(190 -92) rotate(${lerp(-14, 4, stamp)}) scale(${lerp(1.7, 1, stamp)})`); O('ink', sm(.71, .76, p)); const held = p > .33 && p < .52 ? 1 : 0; O('wait', held); $('sec').textContent = Math.max(0, Math.ceil(10 - 10 * clamp((p - .35) / .14)));
  T('whole', `translate(${lerp(0, -70, rest)} ${lerp(lerp(56, 0, shut), 30, rest)}) scale(${lerp(1, .74, rest)}) rotate(${lerp(0, -4, rest)})`); T('copy', `translate(${go * 1150} ${-go * 210}) rotate(${go * 13}) scale(${lerp(1, .55, go)})`); $('copy').style.display = p > .72 && p < .87 ? '' : 'none'; O('filed', sm(.88, .95, p));
}
