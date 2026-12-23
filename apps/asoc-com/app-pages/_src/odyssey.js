import { $, $$, clamp } from './lib.js'; import { voyage } from './odyssey-voyage.js'; import { S, state, sun } from './odyssey-scenes.js';
const d = new Date(), X = { hour: d.getHours() + d.getMinutes() / 60 }, root = $('.voy');
/* which still stands in for the live picture */
const step = (v, a) => a.reduce((b, q) => (Math.abs(q - v) < Math.abs(b - v) ? q : b));
const HOURS = { 6: 'dawn', 12: 'noon', 17: 'golden', 19: 'dusk', 22: 'night' };
const day = (u) => (X.day === undefined ? 5.6 + 17.4 * u : X.day), level = (u) => { if (X.level !== undefined) return X.level; const t = clamp((u - .12) / .8); return 1 - .97 * t * t * (3 - 2 * t); };
function poster(s, u) {
  if (s.id === 'top') { const e = sun(X.hour).el; return e > 12 ? 'top' : e > -5 ? 'top-dusk' : 'top-night'; }
  if (s.id === 'winds' || s.id === 'sirens') return u > .5 ? s.id + '-2' : s.id;
  if (s.id === 'phone') return 'ph-' + HOURS[step(day(u), [6, 12, 17, 19, 22])]; if (s.id === 'sky') return 'ph-' + (X.sky || 'clear'); if (s.id === 'battery') return 'ph-b' + step(level(u) * 100, [100, 55, 25, 5]);
  return s.id;
}
const hour = $('#hour'), charge = $('#charge'), clock = $$('.ui .clk'), pc = $('.ui .pc'), cell = $('.ui .cell-fill'), ui = $('.ui'), out = $('#hourv'), outc = $('#chargev');
const hm = (h) => { h = ((h % 24) + 24) % 24; const m = Math.floor((h % 1) * 60); return `${Math.floor(h)}:${String(m - m % 5).padStart(2, '0')}`; };
let turned = -1;
const nb = $('#name');
const v = voyage({ S, state, slug: 'odyssey', poster, X, onScene(s) { X.day = undefined; X.level = undefined; ui.dataset.k = s.id; if (s.id !== 'sail') name(false); if (s.id !== 'sky' && X.sky) pick('clear'); }, extra: (s, u) => ({ view: s.id === 'aloft' ? 'aloft' : 'deck', emblem: 'sunRed' }) });
function paint() {
  const s = v.scene, u = v.u; if (!s || !s.phone) return; const h = s.id === 'phone' ? day(u) : 15.4, l = s.id === 'battery' ? level(u) : .82; clock.forEach((c) => { c.textContent = hm(h); });
  if (document.activeElement !== hour || X.day === undefined) hour.value = h; out.textContent = hm(h); if (X.level === undefined) charge.value = Math.round(l * 100); outc.textContent = Math.round(l * 100) + '%'; pc.textContent = Math.round(l * 100) + '%'; cell.style.width = Math.round(l * 100) + '%'; ui.classList.toggle('low', l < .16); ui.classList.toggle('home', s.id !== 'phone' || u > .5);
}
addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true }); paint();
/* a hand on a slider wins until you scroll on */
const hand = (el, k, f) => { el.addEventListener('input', () => { X[k] = f(+el.value); turned = scrollY; v.go(); paint(); }); }; hand(hour, 'day', (n) => n); hand(charge, 'level', (n) => clamp(n / 100, .03, 1));
addEventListener('scroll', () => { if (turned >= 0 && Math.abs(scrollY - turned) > innerHeight * .16) { turned = -1; X.day = X.level = undefined; v.go(); } }, { passive: true });
function pick(k) { X.sky = k; $$('#skies button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); }
$('#skies').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pick(b.dataset.k); v.go(); });
function name(on) { if ((nb.getAttribute('aria-pressed') === 'true') === on) return; nb.setAttribute('aria-pressed', on); nb.textContent = on ? 'Hide the names' : 'Name the parts'; v.send({ labels: on ? 1 : 0 }); }
nb.addEventListener('click', () => name(nb.getAttribute('aria-pressed') !== 'true'));
const sb = $('#sound'); sb.addEventListener('click', () => { const on = sb.getAttribute('aria-pressed') !== 'true'; sb.setAttribute('aria-pressed', on); sb.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on'); v.send({ sound: on }); });
