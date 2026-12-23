// The Orrery page. The picture is Orrery itself (its public build, on its own sample projects) running in a frame; the page only asks it for a view, a lens and how far along to be.
// The frame never takes the scroll: a clear layer lies over it that passes on where the pointer is, until someone asks to use the app.
import DAYS from './orrery-days.js';
import { $, $$, clamp, lerp, sm, RM, inView, fitCanvas, chrome } from './lib.js';
chrome();
const rig = $('.rig'), hold = $('.hold'), glass = $('.glass'), over = $('.point'), bar = $('.bar'), NAR = () => innerWidth < 860, frame = $('iframe');
const LENS = [['s:mod-4', 'module-4', 'One shared part, and 10 projects lean on it.'], ['t:Jetpack Compose', 'Jetpack Compose', 'A library that 13 of the projects use.'], ['p:p9', 'Ilex', 'One project, and everything it is made of.']];
const LIT = ['p:p9', 'p:p21', 'p:p22', 's:mod-4'];
/* geo: where the frame sits. pad is what the app keeps free at its own edges, in its own rem, which the page has already: top, sides, bottom. */
const S = [
  { id: 'hero', w: .9, geo: 'sky', set: () => ({ sky: 1, quiet: 1, scale: sc() }) },
  { id: 'why', w: 1.5, geo: 'sky', set: () => ({ sky: 1, quiet: 1, lit: LIT, scale: sc() }) },
  { id: 'ring', w: 1, geo: 'ring', set: () => ({ view: 'canopy', scale: NAR() ? 1.1 : 1.25 }) },
  { id: 'lens', w: 1.8, geo: 'ring', set: () => ({ view: 'canopy', lens: LENS.map((l) => l[0]), scale: NAR() ? 1.1 : 1.25 }) },
  { id: 'resume', w: 1.5, geo: 'list', set: () => ({ view: 'resume', scale: NAR() ? 1.1 : 1.25 }) },
  { id: 'stuck', w: 1.6, geo: 'list', set: () => (NAR() ? { view: 'today', to: '#m-today .sec-needs', run: 420, scale: 1.15 } : { view: 'chains', scale: 1.25 }) },
  { id: 'dates', w: 1.3, geo: 'road', set: () => ({ view: 'canopy', depth: 1, turn: [-.5, .5], scale: NAR() ? .9 : 1.25 }) },
  { id: 'year', w: 1.4, geo: 'year', set: () => ({ year: 1, scale: NAR() ? 1.15 : 1.3 }) },
  { id: 'back', w: 1.3, geo: 'lean', set: () => ({ sky: 1, scale: NAR() ? 1.25 : 1.4 }) }
];
const sc = () => (NAR() ? 1.6 : 1.5), REM = () => 16 * (S[at].set().scale || 1);
const PAD = { sky: () => (NAR() ? [1.9, .2, 13.2] : [2.2, 0, 7.6]), ring: () => (NAR() ? [0, 0, 9.6] : [0, 0, 11.6]), list: () => [0, 0, 0], road: () => (NAR() ? [0, 0, 0] : [0, 0, 4.6]), year: () => [NAR() ? 3 : 2.2, 0, 0], lean: () => [NAR() ? 1.8 : 2, 0, 0] };
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; for (const s of S) { s.a = a / total; a += s.w; s.b = a / total; s.el = $(`.c[data-s=${s.id}]`); } }
rig.style.height = `${100 + total * 90}vh`;

let at = 0, want = 0, prog = 0, u = 0, ready = false, hands = false, timer = 0, box = '', inRig = true;
const send = (o) => { if (ready && frame.contentWindow) frame.contentWindow.postMessage({ set: { page: 1, ...o } }, '*'); };
const h0 = (id) => S.find((s) => s.id === id).el.offsetHeight;
/** the frame takes what the words leave: under them on a phone and under the wide opening line, beside them otherwise */
function room() {
  const W = hold.clientWidth, H = hold.clientHeight, s = S[at], n = NAR(), top = n || s.geo === 'sky' || s.geo === 'lean', p = PAD[s.geo]().map((v) => v * REM()); let l = 0, t = 0, w = W, h = H;
  if (hands) { t = 56; h = H - 56; p.fill(0); }
  else if (top) { const cap = n ? (s.id === 'hero' ? h0('hero') : Math.max(...S.filter((q) => q.id !== 'hero').map((q) => q.el.offsetHeight))) : Math.max(h0('hero'), h0('why')), y0 = parseFloat(getComputedStyle(hold).getPropertyValue('--top')) || 72; t = y0 + cap + (n ? 6 : 10); h = H - t; }
  else { l = Math.round(W * .345); w = W - l; }
  if (n && s.geo === 'road' && !hands) p[1] = -Math.max(0, (W - h / 1.17) / 2); // the app draws the road only in a window that is taller than it is wide
  const r = [l - p[1], t - p[0], w + 2 * p[1], h + p[0] + p[2]].map(Math.round); return { key: [...r, w, h].join(), g: [l, t, w, h], f: [r[0] - l, r[1] - t, r[2], r[3]] };
}
const px = (e, [l, t, w, h]) => Object.assign(e.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
function place() { const r = room(); if (r.key === box) return; box = r.key; px(glass, r.g); px(frame, r.f); }
const pad = () => { const g = glass.getBoundingClientRect(), f = frame.getBoundingClientRect(); return [g.left - f.left, g.top - f.top]; };
/** the picture steps out for a moment only when it has to change its shape; otherwise the app makes its own way from one view to the next */
function show(first) {
  clearTimeout(timer); const tell = () => { u = local(); send({ scene: S[at].set(), u }); }; if (room().key === box && !first) { tell(); return; }
  glass.classList.add('out'); timer = setTimeout(() => { place(); timer = setTimeout(() => { tell(); timer = setTimeout(() => glass.classList.remove('out'), 260); }, 70); }, first ? 0 : 230);
}
const local = () => { const s = S[at]; return clamp((prog - s.a) / (s.b - s.a), 0, .9999); };

function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); inRig = r.bottom > 0; bar.classList.toggle('off', r.bottom < 60 && !hands);
  let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1;
  if (i !== want) { want = i; clearTimeout(onScroll.t); onScroll.t = setTimeout(turn, 110); }
  const v = local(); if (want === at && Math.abs(v - u) > .002) { u = v; send({ u }); words(); }
  if (inRig || grainsOn) kick();
}
function turn() { if (want === at || hands) return; at = want; S.forEach((s, j) => s.el.classList.toggle('on', j === at)); hold.dataset.s = S[at].id; $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); show(); words(); }
let said = -1; function words() { if (S[at].id !== 'lens') return; const k = Math.min(LENS.length - 1, Math.floor(local() * LENS.length)); if (k === said) return; said = k; $('.which').textContent = LENS[k][1]; $('.what').textContent = LENS[k][2]; }

/* where the pointer is goes through to the app, so what it touches lights up */
over.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const g = glass.getBoundingClientRect(), p = pad(); send({ point: [e.clientX - g.left + p[0], e.clientY - g.top + p[1]] }); });
over.addEventListener('pointerleave', () => send({ point: [-1, -1] }));
over.addEventListener('click', (e) => { const g = glass.getBoundingClientRect(), p = pad(), q = [e.clientX - g.left + p[0], e.clientY - g.top + p[1]]; send({ point: q, tap: q }); });

/* the whole app, when asked for */
const use = $$('[data-use]'), done = $('.done'); let from = null;
function take(on) {
  if (on === hands) return; hands = on; from = on ? document.activeElement : from; document.documentElement.classList.toggle('hands', on); if (on && rig.getBoundingClientRect().bottom < innerHeight) scrollTo(0, rig.offsetTop + rig.offsetHeight - innerHeight);
  frame.setAttribute("tabindex", on ? "0" : "-1"); clearTimeout(timer); glass.classList.add('out');
  timer = setTimeout(() => { place(); timer = setTimeout(() => { send({ hands: on ? 1 : 0 }); if (!on) { at = want; send({ scene: S[at].set(), u: local() }); } timer = setTimeout(() => glass.classList.remove('out'), 260); }, 70); }, 230);
  if (on) done.focus(); else { onScroll(); if (from && from.focus) from.focus({ preventScroll: true }); }
}
use.forEach((b) => b.addEventListener('click', () => take(true))); done.addEventListener('click', () => take(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && hands) take(false); });

addEventListener('message', (e) => { if (e.source !== frame.contentWindow || !e.data || e.data.live !== 'orrery' || !e.data.ready) return; ready = true; show(true); });
frame.src = '../live/orrery/index.html?page';

/* ---------- the ground: one night sky from the first line to the last ---------- */
const nx = fitCanvas($('.night'), 2), STARS = Array.from({ length: 260 }, (_, i) => { const r = (n) => { const s = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s); }; return [r(1), r(2), .35 + r(3) ** 6 * 1.5, .05 + .32 * r(4) ** 3, .02 + .06 * r(5)]; });
function night() { const [g, w, h] = nx(), y = scrollY || 0; g.clearRect(0, 0, w, h); for (const [a, b, s, al, k] of STARS) { const q = ((b * h * 1.2 - y * k) % (h * 1.2) + h * 1.2) % (h * 1.2) - h * .1; g.fillStyle = `rgba(236,232,228,${al})`; g.beginPath(); g.arc(a * w, q, s, 0, 7); g.fill(); } }

/* ---------- every commit is a speck: loose in the sky, then each in its own week ---------- */
const band = $('.grains'), gx = fitCanvas($('.grains canvas'), 2), YOU = [199, 239, 158], AG = [53, 224, 255]; let grains = null, grainsOn = false;
const seed = (n) => { const s = Math.sin(n * 78.233) * 43758.5453; return s - Math.floor(s); };
const WEEKS = []; DAYS.forEach((d) => { const m = new Date(d[0] + 'T12:00:00Z'); m.setUTCDate(m.getUTCDate() - (m.getUTCDay() + 6) % 7); const k = m.toISOString().slice(0, 10); let w = WEEKS[WEEKS.length - 1]; if (!w || w[0] !== k) WEEKS.push(w = [k, 0, 0]); w[1] += d[1]; w[2] += d[2]; });
function lay() { grains = []; let n = 0; WEEKS.forEach((d, i) => { const c = d[1] + d[2]; for (let k = 0; k < c; k++, n++) grains.push([i, k, k < d[1] ? 1 : 0, seed(n + 1), seed(n + 9.7), seed(n + 41.3)]); }); }
function dust() {
  if (!grains) lay(); const [g, w, h] = gx(); g.clearRect(0, 0, w, h); if (w < 20) return; const r = band.getBoundingClientRect(), p = RM.matches ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight)), n = WEEKS.length, x0 = Math.max(20, Math.min(84, w * .05)), cw = (w - 2 * x0) / n, base = h - 50, max = Math.max(...WEEKS.map((d) => d[1] + d[2]));
  let c = Math.sqrt(cw * .84 * (base - 14) / max), across = Math.max(2, Math.floor(cw * .84 / c)); c = Math.min(cw * .84 / across, (base - 14) / Math.ceil(max / across)); // the size at which the busiest week just fills the height
  for (const own of [0, 1]) { g.fillStyle = `rgb(${own ? YOU : AG})`; for (const [i, k, y, a, b, q] of grains) { if (y !== own) continue; const t = .5 * (i / n) + .12 * q, u = sm(.05 + t, .3 + t, p), X = x0 + i * cw + (k % across + .5) * c, Y = base - (Math.floor(k / across) + .5) * c, z = lerp(1 + q * q, c * .72, u); g.globalAlpha = lerp(.14 + .5 * q * q, own ? 1 : .8, u); g.fillRect(lerp(a * w, X, u) - z / 2, lerp(b * h, Y, u * u * (3 - 2 * u)) - z / 2, z, z); } }
  g.globalAlpha = clamp((p - .5) / .2); g.fillStyle = '#B7B1C9'; g.font = '16px Archivo, system-ui, sans-serif'; g.textBaseline = 'top'; const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; let was = ''; WEEKS.forEach((d, i) => { const m = d[0].slice(5, 7); if (m === was) return; const first = !was; was = m; const x = x0 + i * cw; if (first && n > 4 && WEEKS[2][0].slice(5, 7) !== m) return; if (x < w - 80) g.fillText(M[+m - 1], x, base + 16); }); g.globalAlpha = 1;
}
let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (document.hidden) return; night(); grainsOn = inView(band, 60); if (grainsOn) dust(); }); };

addEventListener('scroll', () => { onScroll(); kick(); }, { passive: true }); let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { box = ''; at = Math.max(0, at); show(true); if (hands) send({ hands: 1 }); kick(); }, 140); });
new ResizeObserver(kick).observe(band); S[0].el.classList.add('on'); hold.dataset.s = 'hero'; place(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { box = ''; place(); kick(); }); onScroll(); kick();
/* orrery/#year opens the story at that view */
const jump = () => { const s = S.find((q) => '#' + q.id === location.hash); if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .45) * (rig.offsetHeight - innerHeight)); }; addEventListener('hashchange', jump); jump();
export { S, place, room, take, turn, dust };
