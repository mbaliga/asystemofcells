import { RM, clamp } from './lib.js';
/** A canvas that runs only while it is on screen. api.draw(x, w, h, t, dt); api.down/move/up(p) with p = {x,y}. */
export function stage(el, make) {
  const c = document.createElement('canvas'); el.prepend(c); const x = c.getContext('2d'); let w = 0, h = 0, d = 1, vis = false, id = null, last = 0, dirty = 8, T = 0;
  const S = { el, c, get w() { return w; }, get h() { return h; }, held: false, poke() { dirty = 30; }, label(s) { c.setAttribute('aria-label', s); } };
  const a = make(S); c.setAttribute('role', 'img');
  new ResizeObserver(() => { const r = el.getBoundingClientRect(); w = r.width; h = r.height; d = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * d); c.height = Math.round(h * d); dirty = 8; a.size && a.size(w, h); }).observe(el);
  const pt = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  c.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; try { c.setPointerCapture(id); } catch {} S.held = true; dirty = 200; a.down && a.down(pt(e)); });
  c.addEventListener('pointermove', (e) => { if (id === e.pointerId) { dirty = 200; a.move && a.move(pt(e)); } else if (a.hover) { dirty = 60; a.hover(pt(e)); } });
  const up = (e) => { if (id !== e.pointerId) return; id = null; S.held = false; dirty = 200; a.up && a.up(pt(e)); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  if (a.keys) { c.tabIndex = 0; c.addEventListener('keydown', (e) => { if (a.keys(e.key)) { e.preventDefault(); dirty = 200; } }); }
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) { last = performance.now(); requestAnimationFrame(f); } }, { rootMargin: '60px' }).observe(el);
  function f(t) { if (!vis) return; requestAnimationFrame(f); const dt = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t; if (RM.matches && dirty-- <= 0) return; if (!RM.matches || S.held) T += dt; if (w < 2) return; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; a.draw(x, w, h, T, dt); }
  return S;
}
export const ease = (v, to, dt, k = 8) => v + (to - v) * (RM.matches ? 1 : 1 - Math.exp(-dt * k));
export const txt = (x, s, X, Y, size, col, al = 'left', w = 500) => { x.font = `${w} ${size}px Archivo,sans-serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, X, Y); };
export const rr = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, W, H, Math.min(r, W / 2, H / 2)) : x.rect(X, Y, W, H); };
export const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const mix = (a, b, t) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b); t = clamp(t); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(' ')})`; };
export const al = (hex, o) => hex + Math.round(clamp(o) * 255).toString(16).padStart(2, '0');
/** one shared, click-started audio context */
let ac; export const audio = () => { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
export const tick = (f = 1800, g = .05) => { try { const c = audio(), o = c.createOscillator(), v = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .3, t + .03); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + .045); o.connect(v).connect(c.destination); o.start(); o.stop(t + .05); } catch {} };
export const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
