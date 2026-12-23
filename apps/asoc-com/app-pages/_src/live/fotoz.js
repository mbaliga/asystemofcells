// Fotoz, live piece for the board: the same stage as the full page, with a row of words to change what it is doing.
// Ported logic is in fotoz-core.js, fotoz-search.js and fotoz-edit.js; layout and touch in fotoz-stage.js; readers in fotoz-vk/.
import { createStage } from './fotoz-stage.js';
const $ = (s) => document.querySelector(s), RM = matchMedia('(prefers-reduced-motion: reduce)').matches, LAV = '#CBB4FF', PAPER = '#F3F1EA', BLACK = '#0B0A0F', INK = '#16121F';
/* id, word, ground, dark, where it comes to rest, seconds to get there */
const V = [['all', 'Photos', LAV, 0, .95, 2.6], ['color', 'Color', BLACK, 1, .86, 7], ['things', 'Things', PAPER, 0, .3, .5], ['say', 'Words', PAPER, 0, .9, 5.5], ['where', 'Map', PAPER, 0, .97, 6], ['many', 'Several', PAPER, 0, .62, 3.6], ['twin', 'Twins', BLACK, 1, .85, 5], ['cut', 'Cut out', '#FFC93C', 0, .95, 4.5], ['light', 'Light', BLACK, 1, .95, 3.6], ['clean', 'Share', PAPER, 0, .1, .5]];
const root = $('#fz'), nav = $('nav'), stage = createStage(root, { base: '', dropOn: document.body, top: () => innerWidth < 700 ? 58 : 66, step: (t) => run(t) });
let cur = null, p = 0, t0 = 0, on = false, tour = ['all', 'say', 'color', 'cut'], hold = 0;
const ground = (g, d) => { root.style.setProperty('--fg', g); root.style.setProperty('--fk', d ? '#fff' : INK); document.body.style.color = d ? '#fff' : INK; stage.ground(!!d); };
const mark = (id) => [...nav.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === id));
function show(id) { const v = V.find((q) => q[0] === id); cur = v; p = RM ? v[4] : 0; t0 = 0; on = !RM; hold = 0; ground(v[2], v[3]); mark(id); const b = nav.querySelector(`[data-v=${id}]`); if (b && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: b.offsetLeft - 60, behavior: RM ? 'auto' : 'smooth' }); stage.scene('yours', 0); stage.scene(id, p); }
/* it shows itself once, one view after another, and stops for good at the first touch */
function run(t) { if (!on) return; if (!t0) t0 = t; const q = (t - t0) / 1000; if (cur) { const k = Math.min(1, q / cur[5]), e = k; p = cur[4] * e; stage.scene(cur[0], p); if (k >= 1) { if (!hold) hold = t; if (!tour.length) on = false; else if (t - hold > 1900) { show(tour.shift()); } } } else { stage.scene('top', Math.min(.3, q * .1)); if (q > 3) show(tour.shift()); } if (on) stage.wake(); }
const stop = () => { on = false; tour = []; };
root.addEventListener('pointerdown', stop, true); root.addEventListener('keydown', stop, true); root.addEventListener('focusin', (e) => { if (e.target.tagName === 'TEXTAREA') stop(); });
V.forEach(([id, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = id; b.textContent = n; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { tour = []; stage.tick(1100); show(id); }; nav.append(b); });
$('.own').onclick = () => { stop(); stage.choose(); };
ground(LAV, 0); stage.scene('top', 0); on = !RM; const see = () => stage.see(!document.hidden && vis); let vis = true;
if (window.IntersectionObserver) new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; see(); }).observe(root); document.addEventListener('visibilitychange', see); see();
window.onset = (s) => { if (s && s.view && V.some((q) => q[0] === s.view)) { stop(); show(s.view); } if (s && s.pause !== undefined) { vis = !s.pause; see(); } };
