import { $, $$, clamp, lerp, sm, RM, inView, chrome } from './lib.js';
import { stage } from './youve-got-mail-rig.js';
import { zapprJs, nakdOnce } from './live/brwzr-gen.js';
import { nearest } from './live/brwzr-core.js';
import * as A from './live/brwzr-art.js';
chrome();
const bar = $('.bar'), junk = $('.junk'), pct = $('.pct'), of = $('.of'); let naked = false, S = null;

/* ---------- the other browser falls off ---------- */
const PARTS = [['.j4', .08, 1, 9], ['.j5', .2, 1, -7], ['.j3', .3, 1, -11], ['.j2', .4, -1, 6], ['.j1', .52, 1, -5]].map(([q, at, dir, rot]) => ({ e: $(q), at, dir, rot }));
const ORB = Math.PI * 27 * 27; let shown = '';
function fall(s, t) {
  const p = s.id === 'bars' ? t : 1, W = junk.offsetWidth || innerWidth, H = junk.offsetHeight || innerHeight; let left = 0;
  PARTS.forEach((d) => { const k = clamp((p - d.at) / .36), f = k * k, h = d.e.offsetHeight; left += h * (1 - clamp(k * 3)); d.e.style.visibility = k >= 1 ? 'hidden' : ''; d.e.style.transform = k ? `translate3d(${d.dir * f * W * .12}px,${f * H * 1.35}px,0) rotate(${d.rot * f * 2.2}deg)` : ''; });
  /* our own bar is a bar too */
  const b = sm(.62, .86, p); bar.style.transform = b ? `translateY(${-b * 76}px)` : ''; bar.classList.toggle('gone', b >= 1);
  const share = Math.max(0, 1 - (left * W + (p > .5 ? ORB : 0)) / (W * H)) * 100, txt = (share >= 99 ? share.toFixed(1) : Math.round(share)) + '%'; if (txt !== shown) { shown = txt; pct.textContent = txt; of.textContent = share >= 99 ? 'of this window is the page. The orb is the rest.' : 'of this window is the page.'; }
}

/* ---------- the stage ---------- */
const led = $('.led'), ref = $('.ref'), WALLS = ['Curved', 'Flat', 'Coverflow', 'Carousel'], opts = $('.opts'), did = $$('.c[data-s=dress] b[data-k]'), DID = [.16, .36, .55, .78]; let rows = [], total = 7, pick = null;
const press = (v) => $$('button', opts).forEach((b) => b.setAttribute('aria-pressed', b.textContent === v));
WALLS.forEach((w) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.addEventListener('click', () => { S.take(); pick = w; press(w); S.send({ style: w }); }); opts.append(b); }); press('Curved');
S = stage({
  rig: $('.rig'), live: 'brwzr', title: 'Brwzr, running on made-up sites',
  scenes: [{ id: 'bars', w: 1.5, stop: .02 }, { id: 'orb', w: 1.3, stop: .8 }, { id: 'lift', w: 2.4, stop: .5 }, { id: 'wall', w: 2.8, stop: .4 }, { id: 'dress', w: 1.8, stop: .6 }],
  onTell(d) { if (!d.ledger) return; const no = d.ledger.filter((x) => x.no), by = new Map(); no.forEach((x) => by.set(x.host, (by.get(x.host) || 0) + 1)); total = no.length; led.textContent = ''; by.forEach((n, h) => { const l = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = h; b.textContent = n; l.append(a, b); led.append(l); }); rows = $$('li', led); if (S) onMove(S.scenes[S.now], S.t); },
  onMove: (s, t) => onMove(s, t),
});
function onMove(s, t) {
  if (naked) return; fall(s, t);
  if (s.id === 'lift') { const n = Math.round(clamp(t / .92) * total); ref.textContent = n; rows.forEach((r, i) => r.classList.toggle('in', n > i * total / rows.length)); }
  if (s.id === 'wall' && !(S && S.free)) press(t > .53 ? 'Carousel' : 'Curved');
  if (s.id === 'dress') did.forEach((b, i) => b.classList.toggle('did', t > DID[i]));
}

/* ---------- the page's own orb takes over where the app's leaves off: ui/Orb.kt ---------- */
const wrap = $('.orbs'), orb = $('.orb'), menu = $('.menu'), shade = $('.shade'), arc = $('.orb circle'), LEN = 2 * Math.PI * 25.75, SIZE = 54, M = 16; arc.style.strokeDasharray = LEN; let at = { r: true, b: true }, dx = 0, dy = 0, anim = 0;
const vw = () => document.documentElement.clientWidth || innerWidth, base = (c) => [c.r ? vw() - M - SIZE : M, c.b ? innerHeight - M - SIZE : M], put = () => { const [x, y] = base(at); orb.style.transform = `translate(${x + dx}px,${y + dy}px)`; };
const settle = () => { cancelAnimationFrame(anim); const fx = dx, fy = dy, t0 = performance.now(); const f = (t) => { const k = RM.matches ? 1 : clamp((t - t0) / 320), e = 1 - (1 - k) ** 3; dx = fx * (1 - e); dy = fy * (1 - e); put(); if (k < 1) anim = requestAnimationFrame(f); }; f(t0); };
const corner = (c) => { const [ox, oy] = base(at), [nx, ny] = base(c); dx += ox - nx; dy += oy - ny; at = c; wrap.dataset.v = c.b ? 'b' : 't'; wrap.dataset.h = c.r ? 'r' : 'l'; };
const open = (on, back) => { menu.hidden = shade.hidden = !on; orb.setAttribute('aria-expanded', on); if (on) $('a', menu).focus({ preventScroll: true }); else if (back) orb.focus({ preventScroll: true }); };
const ROWS = [['No bars', '#bars'], ['The orb', '#orb'], ['What gets refused', '#lift'], ['Your tabs', '#wall'], ['Changing a site', '#dress'], ['Do it to this page', '#here'], ['What sites can read', '#learn'], ['What is kept', '#kept'], ['Questions', '#questions']];
ROWS.forEach(([t, h]) => { const a = document.createElement('a'); a.href = h; a.textContent = t; a.addEventListener('click', (e) => { open(false); const id = h.slice(1); if (S.scenes.some((q) => q.id === id)) { e.preventDefault(); S.jump(id); } }); menu.append(a); });
{ const g = document.createElement('button'); g.type = 'button'; g.className = 'big'; g.dataset.get = ''; g.textContent = 'Get Brwzr'; g.addEventListener('click', () => open(false)); const h = document.createElement('a'); h.href = '../'; h.textContent = 'asystemofcells'; menu.append(g, h); }
shade.addEventListener('click', () => open(false)); menu.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...menu.children]; l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) open(false, true); });
let drag = null, ate = false;
orb.addEventListener('pointerdown', (e) => { if (e.button) return; try { orb.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } cancelAnimationFrame(anim); drag = { x: e.clientX - dx, y: e.clientY - dy, X: e.clientX, Y: e.clientY, on: false }; });
orb.addEventListener('pointermove', (e) => { if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.X, e.clientY - drag.Y) < 8) return; drag.on = true; orb.classList.add('drag'); if (!menu.hidden) open(false); dx = e.clientX - drag.x; dy = e.clientY - drag.y; put(); });
['pointerup', 'pointercancel'].forEach((t) => orb.addEventListener(t, () => { if (!drag) return; const d = drag; drag = null; orb.classList.remove('drag'); if (!d.on) return; ate = true; setTimeout(() => { ate = false; }, 60); const [x, y] = base(at); corner(nearest(x + dx + SIZE / 2, y + dy + SIZE / 2, vw(), innerHeight)); settle(); }));
orb.addEventListener('click', () => { if (!ate) open(menu.hidden); }); orb.addEventListener('dragstart', (e) => e.preventDefault());
orb.addEventListener('keydown', (e) => { const c = { ArrowLeft: { r: false }, ArrowRight: { r: true }, ArrowUp: { b: false }, ArrowDown: { b: true } }[e.key]; if (c) { e.preventDefault(); corner({ ...at, ...c }); settle(); } });

/* ---------- Zappr on this page: the app's zappr.js, with its bar ---------- */
const zb = $('.zapbar'), info = $('p', zb), Zp = $('.zp', zb), up = $('.up', zb), dn = $('.dn', zb), undo = $('.undo'), strip = $('.strip'); let zapping = false;
const say = (d) => { info.textContent = d || 'Tap anything on the page'; [Zp, up, dn].forEach((b) => { b.disabled = !d; }); };
function zapOn() {
  if (zapping || naked) return; zapping = true; open(false); zb.hidden = false; say(''); see(); window.BrwsrBridge = { zappr: (_, j) => { const o = JSON.parse(j); say(o.type === 'select' ? o.desc : ''); } };
  if (window.__brwsrZappr) { window.__brwsrZappr.start(); return; }
  /* the script listens for fingers; a mouse is given the same treatment */
  const MOUSE = { touchstart: 'mousedown', touchmove: 'mousemove', touchend: 'mouseup' }, on = (v) => (t, f, o) => { window[v](t, f, o); if (MOUSE[t]) window[v](MOUSE[t], f, o); }; zapprJs(window, document, on('addEventListener'), on('removeEventListener'));
}
const zapOff = () => { if (!zapping) return; zapping = false; zb.hidden = true; window.__brwsrZappr.stop(); see(); const z = $('.zapit'); if (z.focus) z.focus({ preventScroll: true }); };
const gone = () => $$('[data-brwsr-zapped]'), tally = () => { undo.hidden = !gone().length; };
$('.zapit').addEventListener('click', zapOn); $('.done', zb).addEventListener('click', zapOff); up.addEventListener('click', () => window.__brwsrZappr.parent()); dn.addEventListener('click', () => window.__brwsrZappr.child());
Zp.addEventListener('click', () => { const r = window.__brwsrZappr.zap(false); say(''); info.textContent = r ? 'Gone. Tap the next one' : 'Tap anything on the page'; tally(); });
undo.addEventListener('click', () => { gone().forEach((e) => e.removeAttribute('data-brwsr-zapped')); tally(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') zapOff(); });

/* ---------- Nakd on this page: the app's snippet, and a way to get dressed again ---------- */
let wardrobe = null;
strip.addEventListener('click', () => {
  zapOff(); open(false);
  if (!naked) {
    const y = scrollY, sheets = $$('link[rel~="stylesheet" i],style:not([data-brwsr])').map((e) => [e, e.parentNode, e.nextSibling]), lines = $$('[style]').map((e) => [e, e.getAttribute('style')]); wardrobe = { y, sheets, lines }; naked = true; nakdOnce(document); strip.textContent = 'Put the styling back';
  } else {
    $$('style[data-brwsr="3"]').forEach((e) => e.remove()); wardrobe.sheets.slice().reverse().forEach(([e, p, n]) => p.insertBefore(e, n && n.parentNode === p ? n : null)); wardrobe.lines.forEach(([e, s]) => e.setAttribute('style', s)); naked = false; strip.textContent = 'Strip the page';
  }
  strip.setAttribute('aria-pressed', naked); const back = () => { if (naked) strip.scrollIntoView({ block: 'center' }); else scrollTo(0, wardrobe.y); }; back(); requestAnimationFrame(back); if (!naked) wardrobe.sheets.forEach(([e]) => e.addEventListener('load', back, { once: true }));
});
/* three adverts nobody asked for. The art is the sample sites' own */
const ADS = [['hose', '#FFE600', '#B00026', '#fff', 'Neighbors hate this hose', 'See the hose', -2], ['hat', '#5B00C2', '#39FF88', '#1B0040', 'One weird hat. Doctors shrug.', 'Get the hat', 1.5], ['boat', '#0B3FE0', '#FFD400', '#111', 'You may have already won a boat', 'Claim my boat', -1]];
ADS.forEach(([k, g, c, on, a, b, r]) => { const d = document.createElement('div'); d.className = `ad ${k}`; d.style.cssText = `background:${g};color:${k === 'hose' ? c : '#fff'};--r:${r}deg`; d.innerHTML = `${A.ads[k]}<span><b>${a}</b><em style="background:${c};color:${on}">${b}</em></span>`; $('.clutter').append(d); });

/* ---------- what this very page can read, read now and kept here ---------- */
const learn = [], n = navigator, tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })(), tag = n.language || 'en', name = (() => { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(tag); } catch (e) { return tag; } })(), clock = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
learn.push(tz ? `It is <b class="clk">${clock()}</b> in <b>${tz.split('/').pop().replace(/_/g, ' ')}</b>.` : `It is <b class="clk">${clock()}</b> where you are.`, `You read <b>${name.replace(/[<>&]/g, '')}</b>${(n.languages || []).length > 1 ? `, and <b>${n.languages.length - 1}</b> more` : ''}.`, `Your screen is <b>${screen.width} by ${screen.height}</b>, ${matchMedia('(prefers-color-scheme: dark)').matches ? 'and you like it <b>dark</b>' : 'and you keep it <b>light</b>'}.`);
{ const t = (n.maxTouchPoints || 0) > 0, c = n.hardwareConcurrency; learn.push(`${c ? `Your device has <b>${c} cores</b> and ` : 'Your device '}${t ? `can feel <b>${n.maxTouchPoints} ${n.maxTouchPoints === 1 ? 'finger' : 'fingers'}</b>` : 'is worked with <b>a mouse</b>'}.`); }
$('.read').innerHTML = learn.map((l) => `<li>${l}</li>`).join(''); const facts = $$('.read li');

/* ---------- clearing up ---------- */
const kept = $('.kept'), clear = $('.clear'), said = $('.said'), WAS = said.textContent; clear.addEventListener('click', () => { const w = kept.classList.toggle('wiped'); clear.textContent = w ? 'Start over' : 'Clear browsing data'; said.textContent = w ? 'Cookies, saved data, cache, history, your most visited sites and their pictures. One row in Settings, and they are gone.' : WAS; });

/* ---------- scroll ---------- */
function see() {
  if (naked) return; const r = $('.rig').getBoundingClientRect(), past = r.bottom <= innerHeight + 1; wrap.classList.toggle('on', past && !zapping); if (!past && !menu.hidden) open(false);
  arc.style.strokeDashoffset = LEN * (1 - clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
  if (inView($('.learn'))) { facts.forEach((f) => { const b = f.getBoundingClientRect(); f.classList.toggle('in', b.top < innerHeight * .8); }); $('.clk').textContent = clock(); }
  if (!menu.hidden) return; const cur = ['here', 'learn', 'kept', 'questions'].filter((id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .5).pop(); $$('a', menu).forEach((a) => { if (cur && a.getAttribute('href') === '#' + cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
addEventListener('scroll', see, { passive: true }); addEventListener('resize', () => { put(); see(); if (S) onMove(S.scenes[S.now], S.t); }); put(); see(); void lerp;
