import { $, $$, clamp, sm, RM, through } from './lib.js'; import { voyage } from './odyssey-voyage.js'; import { S, state } from './argonautica-scenes.js';
/* ---------- the run through the rocks: scrolling on, or the Row button, says go. The rocks keep their own time. ---------- */
const rocks = $('.c[data-s=rocks]'), says = $$('[data-when]', rocks), paper = $('.paper'); let st = '', told = 'wait', v = null;
function say(k) { if (k === st) return; st = k; says.forEach((e) => { e.hidden = e.dataset.when !== k; }); rocks.dataset.now = k; }
const byScroll = (u) => (u < .3 ? 'wait' : u < .5 ? 'dove' : u < .64 ? 'run' : 'past');
const jolt = () => { if (!RM.matches && paper.animate) paper.animate([{ transform: 'none' }, { transform: 'translate3d(-3px,5px,0)' }, { transform: 'translate3d(2px,-2px,0)' }, { transform: 'none' }], { duration: 230, easing: 'ease-out' }); };
const nb = $('#name'); function name(on) { if ((nb.getAttribute('aria-pressed') === 'true') === on) return; nb.setAttribute('aria-pressed', on); nb.textContent = on ? 'Hide the names' : 'Name the parts'; v.send({ labels: on ? 1 : 0 }); }
nb.addEventListener('click', () => name(nb.getAttribute('aria-pressed') !== 'true'));
const POST = { wait: 'rocks', dove: 'rocks-2', run: 'rocks-3', past: 'rocks-4' };
v = voyage({ S, state, slug: 'argonautica', stills: RM.matches,
  poster: (s, u) => (s.id === 'rocks' ? POST[byScroll(u)] : s.id === 'colchis' ? (u > .45 ? 'colchis-2' : 'colchis') : s.id === 'day' ? (u < .36 ? 'day' : u < .68 ? 'day-2' : 'day-3') : s.id),
  extra: (s, u) => ({ fleece: s.fleece !== 0 && u >= (s.fleece === 1 ? 0 : s.fleece) ? 1 : 0, dash: s.dash ? s.dash(u) : undefined, emblem: 'sunRed' }),
  onScene(s) { if (s.id !== 'ship') name(false); if (s.id === 'top') told = 'wait'; sync(); },
  onTell(d) { if (d.dash) { told = d.dash === 'past' && d.hit ? 'hit' : d.dash; sync(); } if (d.slam) jolt(); } });
function sync() { if (!v || !v.scene || v.scene.id !== 'rocks') return; say(v.live ? told : byScroll(v.u)); }
addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }); say('wait'); sync();
rocks.addEventListener('click', (e) => { const b = e.target.closest('button[data-do]'); if (!b) return; if (b.dataset.do === 'row') { v.send({ dash: .6 }); v.jump('#rocks', true, .68); } else { told = 'wait'; v.jump('#rocks', true, .16); } });

const sb = $('#sound'); sb.addEventListener('click', () => { const on = sb.getAttribute('aria-pressed') !== 'true'; sb.setAttribute('aria-pressed', on); sb.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on'); v.send({ sound: on }); });

/* ---------- the gate: two cut cliffs draw apart over the poem's first line ---------- */
const gate = $('.gate'), cl = $('.cl', gate), cr = $('.cr', gate);
/* ---------- six plates, a day each, starting from the one the app would show today ---------- */
const plates = $('.plates'), pics = $$('.plate', plates), txt = $$('.pt', plates), date = $('.pdate', plates), clock = $('.pclk', plates), keep = $('#keep'), DAY = 864e5, today = Math.floor(Date.now() / DAY); let day = -1, kept = -1;
const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), now = new Date(); clock.textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
function turn(i, force) { if (i === day && !force) return; day = i; const k = kept < 0 ? (today + i) % 6 : kept; pics.forEach((p, j) => p.classList.toggle('on', j === k)); txt.forEach((p, j) => p.classList.toggle('on', j === k)); date.textContent = fmt.format(new Date(Date.now() + i * DAY)); }
keep.addEventListener('click', () => { const on = kept < 0; kept = on ? (today + day) % 6 : -1; keep.setAttribute('aria-pressed', on); keep.textContent = on ? 'Follow the voyage' : 'Keep this one'; turn(day, true); });
let raf = 0; function rest() { raf = 0; const g = RM.matches ? 1 : sm(.06, .7, through(gate)); cl.style.transform = `translate3d(${(-g * 88).toFixed(2)}%,0,0)`; cr.style.transform = `translate3d(${(g * 88).toFixed(2)}%,0,0)`; turn(Math.min(5, Math.floor(clamp(through(plates)) * 6))); }
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(rest); }, { passive: true }); addEventListener('resize', rest); rest();
if (location.hash === '#plates' || location.hash === '#first-line') document.getElementById(location.hash.slice(1)).scrollIntoView();
