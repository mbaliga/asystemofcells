// Liftoff's page: one phone, from the pad to orbit. The scroll is the flight plan; everything on the screen is worked out from it.
import { $, $$, clamp, lerp, sm, chrome } from './lib.js';
import { mount, blank, W, H } from './live/liftoff-rig.js';
import { acts, seg } from './live/liftoff-acts.js';
import { A } from './live/liftoff-data.js';
import { LOOKS } from './live/liftoff-screen.js';
chrome();
const calm = matchMedia('(prefers-reduced-motion: reduce)'), pin = $('.pin'), hold = $('.hold'), stage = $('.stage'), num = $('.tele b'), unit = $('.tele i'), lab = $('.tele span');
/* id, length in screens, where a link to it lands */
const L = [['top', .7, 0], ['radar', 1.1, .7], ['find', 1.4, .6], ['comms', 2, .8], ['reply', 1.8, .62], ['apps', 2.8, .55], ['launch', 1.5, .2], ['control', 1.7, .6], ['pages', 1.3, .5], ['dock', 1.6, .8], ['quiet', 1.3, .75]], S0 = {}; let sum = 0; L.forEach(([id, n, at]) => { S0[id] = [sum, n, at]; sum += n; });
pin.style.height = `calc(${sum * 100}vh + 100vh)`; pin.style.height = `calc(${sum * 100}svh + 100svh)`;
const caps = Object.fromEntries($$('.c').map((c) => [c.dataset.s, c])); let pos = -1, to = 0, prev = 0, now = '', sweepT = 0;
const read = () => { const r = pin.getBoundingClientRect(); to = clamp(-r.top / Math.max(1, r.height - innerHeight)) * sum; }; read(); pos = to;
const at = (id) => clamp((pos - S0[id][0]) / S0[id][1]);
const DUSK = 0, TURN = [.62, 1.27]; /* the turn starts late in launch and ends early in control */

/* where the phone stands, scene by scene. wide: beside the words. narrow: over or under them */
function poses(w, h) {
  const wide = w >= 900 || w >= 640 && w >= h * 1.3;
  if (wide) { const words = clamp(w * .05, 20, 84) + Math.min(w * .25, 430) + 26, u = Math.min((h - 52) / 822.6, 1.15, (w * .5 - words) / 192), y = h / 2, x = w * .5, m = Math.min(w * .56, (h * .66) * 16 / 9), p = (th, o) => ({ x, y, u, th, ...o }); return { wide, mon: [w * .37, Math.max(74, h * .43 - m * .28), m], P: { top: p(-.36), radar: p(-.16), find: p(0), comms: p(.1), reply: p(0), apps: p(-.1), launch: p(0), control: p(.1), pages: p(-.12), dock: { x: w * .37 + 46, y: h - 24 - 411 * u * .56, u: u * .56, th: -.16 }, quiet: p(.16) } }; }
  const wh = Math.min(204, h * .3), u = Math.min(.84 * w / 384, (h - 62 - wh) / (822.6 * .66)), lo = { x: w / 2, y: 64 + 411.3 * u, u, th: 0 }, hi = { x: w / 2, y: h - 12 - 411.3 * u, u, th: 0 }, m = Math.min(w * .9, (h - wh) * .8), ud = Math.min(u * .78, .7); return { wide, wh, mon: [(w - m) / 2, 76, m], P: { top: { ...lo, th: -.3 }, radar: { ...lo, th: -.1 }, find: lo, comms: lo, reply: lo, apps: hi, launch: hi, control: lo, pages: lo, dock: { x: w / 2, y: 76 + m * .5625 + 26 + 411.3 * ud, u: ud, th: -.1 }, quiet: { ...lo, th: .1 } } };
}
const mixP = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), u: lerp(a.u, b.u, t), th: lerp(a.th, b.th, t) });
/* height above the ground in km at each point of the flight */
const alt = () => { const l = at('launch'); if (pos < S0.control[0]) return 38 * sm(.16, 1, l) ** 2; if (pos < S0.pages[0]) return lerp(38, 160, at('control')); if (pos < S0.dock[0]) return lerp(160, 270, at('pages')); if (pos < S0.quiet[0]) return lerp(270, 360, at('dock')); return lerp(360, 408, sm(0, .8, at('quiet'))); };

let Fp = null;
function plan({ w, h, t, rm }) {
  const dt = Math.min(.05, t - (plan.t || 0)); plan.t = t; pos += (to - pos) * (rm ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(to - pos) < .0004) pos = to; const moved = pos - prev; prev = pos;
  const S = blank(), G = poses(w, h), wide = G.wide, l = at('launch'), c = at('control'), g = at('pages'), d = at('dock'), q = at('quiet'); let i = L.length - 1; while (i && pos < S0[L[i][0]][0]) i--; const id = L[i][0], loc = at(id), here = G.P[id], last = i ? G.P[L[i - 1][0]] : here, pose = mixP(last, here, sm(0, id === 'apps' ? .3 : .34, loc));
  S.cs = wide ? 1.08 : 1.1; S.rs = wide ? 1.35 : 1.45; S.radar.trav = pos * 130;
  acts(S, { r: at('radar'), f: at('find'), c: at('comms'), y: at('reply'), a: at('apps') });
  const F = { S, pose, moved, sweep: (rm ? 0 : t * Math.PI / 3) + pos * 3.4, sky: { alt: alt(), hy: wide ? lerp(.9, .86, sm(0, 1, l) * (1 - q)) - .05 * q : (h - G.wh - 24) / h, sun: sm(.2, .9, q) }, padH: wide ? 480 : 250, reach: wide ? [58, h] : [58, h - G.wh + 6] };
  if (id === 'launch' || id === 'control' || i > 7) {
    const tt = i > 7 ? 1 : clamp(((id === 'launch' ? l : 1 + c * S0.control[1] / S0.launch[1]) - TURN[0]) / (TURN[1] - TURN[0])), e = tt * tt * (3 - 2 * tt); if (e > 0 && e < 1) { pose.th += Math.PI * 2 * e; pose.fan = pos * 9; }
    S.radar.a = 0; if (id === 'launch') F.fly = { app: A['Odyssey'], p: seg(.05, .72, l) };
    if (e < .5) { S.arc.open = 1 - sm(.4, .58, l); S.glance.lvl = lerp(3.2, 4.4, sm(0, .4, l)); S.act = l < .1 ? 'arc' : ''; } else { S.m1 = S.m2 = 1; S.arc.open = 0; S.glance.a = 0; S.act = ''; if (i <= 8) { S.set.a = 1; S.set.tab = sm(.3, .46, c); S.look = c < .56 ? DUSK : c < .67 ? 3 : c < .78 ? 2 : c < .9 ? 4 : DUSK; S.act = id === 'control' && e >= 1 ? 'set' : ''; } }
    if (i >= 8) { S.look = DUSK; S.set.y = sm(0, .2, g); S.pages = { a: i > 9 ? 0 : 1, m: sm(.26, .44, g) + sm(.56, .74, g), at: lerp(0, 6, sm(.66, 1, g)) }; if (i > 8 || S.set.y >= 1) S.set.a = 0; S.act = id === 'pages' && S.set.y >= 1 ? 'pages' : ''; }
    if (i >= 9) { S.pad.a = id === 'dock' ? sm(.04, .2, d) : 1; const [mx, my, mw] = G.mon, B = [928, 660], O = [115 + 92 + 124, 44 + 146 + 280], k1 = sm(.26, .44, d), k2 = sm(.7, .86, d), cur = [lerp(lerp(620, B[0], k1), O[0], k2), lerp(lerp(330, B[1], k1), O[1], k2)]; F.desk = { a: sm(.02, .2, d) * (1 - sm(0, .16, q)), x: mx, y: my - (1 - sm(0, .24, d)) * 40 - 60 * sm(0, .2, q), w: mw, all: sm(.5, .64, d), hot: sm(.42, .48, d) - sm(.52, .6, d), cur }; S.act = id === 'dock' && d > .2 ? 'pad' : ''; }
    if (i === 10) { S.pad.a = 1 - sm(.06, .24, q); S.pages.a = 0; S.glance = { a: sm(.04, .22, q), lvl: lerp(.8, 5, sm(.26, .92, q)), clock: 1, corners: 1 }; S.act = ''; }
  }
  if (!wide) { const hiW = id === 'apps' ? sm(.08, .3, loc) : id === 'launch' ? 1 : id === 'control' ? 1 - sm(.02, .3, loc) : 0; F.fade = [[h - G.wh - 44, h - G.wh + 14, 1 - hiW], [G.wh + 74, G.wh - 26, hiW]]; if (id === 'apps' || id === 'launch') F.reach = [G.wh, h]; }
  Fp = F; F.id = id; F.alt = F.sky.alt; F.wide = wide; return F;
}
let shown = '';
function after(F) {
  /* the words and the count */
  const id = F.id, loc = at(id), word = id === 'comms' && loc < .3 ? '' : id === 'apps' && loc < .24 ? '' : id === 'control' && loc < .2 ? '' : id === 'top' && loc > .82 ? '' : id === 'dock' && loc < .1 ? '' : id;
  if (word !== now) { now = word; for (const k in caps) { const on = k === word; caps[k].classList.toggle('on', on); caps[k].inert = !on; } $$('.i>button[aria-expanded=true]', hold).forEach((b) => b.setAttribute('aria-expanded', 'false')); stage.classList.toggle('up', id === 'apps' || id === 'launch'); stage.classList.toggle('desk', id === 'dock'); }
  const n = pos < S0.launch[0] + S0.launch[1] * .16, v = n ? Math.max(0, Math.ceil(10 * (1 - pos / (S0.launch[0] + S0.launch[1] * .05)))) : F.alt < 10 ? F.alt.toFixed(1) : Math.round(F.alt), tx = `${n}|${v}`; if (tx !== shown) { shown = tx; lab.textContent = n ? 'T minus' : 'Altitude'; num.textContent = v; unit.textContent = n ? '' : 'km'; }
}
/* a look tapped on the phone colors the site; the site's theme gives the phone its accent back */
const FIRST = LOOKS[0].a, onlook = (i) => { const T = window.siteTheme, l = LOOKS[i]; if (T && l) T.pick(T.derive(i ? l.a : FIRST, l.id), { from: 'Liftoff' }); };
const rig = mount(stage, { logos: '../logos/', plan, after, calm, onlook });
{ const wear = (t) => { LOOKS[0].a = t && !LOOKS.some((l) => l.id === t.name) ? t.colors.dark.primary : FIRST; if (rig.kick) rig.kick(); }; document.addEventListener('sitetheme', (e) => wear(e.detail)); if (window.siteTheme) wear(siteTheme.current); }
addEventListener('scroll', () => { read(); rig.kick(); }, { passive: true }); addEventListener('resize', read);
$$('[data-q]').forEach((b) => b.addEventListener('click', () => rig.setQ(b.dataset.q))); $('[data-type]').addEventListener('click', () => { rig.setQ(''); rig.focus(); });
new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; for (const f of ['Inter Look', 'JetBrains Look', 'Manrope Look', 'DM Look']) document.fonts && document.fonts.load && document.fonts.load(`500 16px "${f}"`).catch(() => {}); }).observe(pin);
/* liftoff/#comms opens the flight at that point */
const jump = () => { const s = S0[location.hash.slice(1)]; if (!s) return; scrollTo(0, pin.offsetTop + (s[0] + s[1] * s[2]) / sum * (pin.offsetHeight - innerHeight)); read(); pos = prev = to; rig.kick(); };
addEventListener('hashchange', jump); jump();
