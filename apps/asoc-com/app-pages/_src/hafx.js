import { $, $$, clamp, lerp, sm, RM, through, inView, fitCanvas, chrome } from './lib.js';
import * as K from './hafx-core.js';
import { word, trace, CAP } from './hafx-type.js';
import { out, MODE, wake, sleep, play, stop } from './hafx-out.js';
chrome(); document.documentElement.dataset.out = MODE;
const { B, Tr, Co, Env, H, Pat } = K, NAR = () => innerWidth < 760, TALL = () => innerWidth < innerHeight * .95, now = () => performance.now() / 1000;
const INK = '#FBE7F8', HOT = '#EE6FD9', DIM = '#4B2747', DIMB = '#33182F';

/* ---------- a hit, as it is printed ---------- */
const WORD = { SLOW_RISE: 'RISE', QUICK_RISE: 'RISE', QUICK_FALL: 'FALL', SPIN: 'SPIN', LOW_TICK: 'TICK' };
function hitOf(e, tone) {
  if (e.type === 'continuous') { const c = e.curve, T = e.duration + e.envelope.release; return { e, text: 'BUZZ', i: e.intensity, s: e.sharpness, tall: (u) => Math.max(.05, K.gainAt(e.envelope, e.duration, u * T) * (c ? K.curveAt(c, e.time + u * T) : 1)), tone }; }
  if (e.type === 'primitive') { const k = e.primitiveType, up = /RISE/.test(k), dn = /FALL/.test(k); return { e, text: WORD[k] || k, i: e.scale, s: K.primitiveSharpness[k], tall: up ? (u) => .12 + .88 * u : dn ? (u) => 1 - .88 * u : null, tone }; }
  return { e, text: K.toPrimitive(e.sharpness), i: e.intensity, s: e.sharpness, tone };
}
const shape = (h) => { const id = h.text + h.i.toFixed(3) + h.s.toFixed(3); if (h.id !== id) { h.id = id; h.W = word(h.text, h.i, 1 - h.s); } return h.W; };
const hits = (p) => { const t = p.tracks.find((q) => q.type === 'haptic'), c = t.curves.find((q) => q.parameter === 'HAPTIC_INTENSITY'); return t.events.map((e) => hitOf(e.type === 'continuous' && c ? { ...e, curve: c } : e)).filter((h) => h.i > .02); };
const solo = (h) => h.solo || (h.solo = Pat('hit', H([{ ...h.e, time: 0 }])));

/* the app draws a hit as a dying sine: exp(-t / tau) at the carrier. Slowed thirty times, it is what you see here. */
const SLOW = 30, tauOf = (s) => .012 - .006 * s;
function shake(h, t) {
  if (RM.matches || h.t0 === undefined) return null; const a = t - h.t0; if (a < 0) return null; const T = h.ring || (h.tall && h.e && h.e.type === 'continuous' ? .3 : tauOf(h.s) * SLOW), A = (h.amp || .115) * (.3 + .7 * h.i) * Math.exp(-a / T); if (A < .0012) { h.t0 = undefined; return null; }
  const f = h.hz || K.carrierHz(h.s) / SLOW, L = .32 + .95 * (1 - h.s); return (y) => A * Math.sin(2 * Math.PI * (f * a - y / L));
}
const moving = (l, t) => l.some((h) => h.t0 !== undefined && t - h.t0 < 6);

/* paint one hit: the word, then its own wave as bars. read (0..1) is how much of it has been passed. */
function paint(c, h, x, y, em, tail, read, t, ink = INK, hot = HOT) {
  const W = shape(h), push = shake(h, t), ch = CAP * em, tot = ch + tail, line = y + tot * read, w = W.w * em;
  const both = (draw, on, off) => { if (read >= 1) { c.fillStyle = on; draw(); } else if (read <= 0) { c.fillStyle = off; draw(); } else { c.fillStyle = off; draw(); c.save(); c.beginPath(); c.rect(x - em, y - em, w + 2 * em, line - y + em); c.clip(); c.fillStyle = on; draw(); c.restore(); } };
  both(() => { trace(c, W, x, y, em, push, h.tall); c.fill(); }, ink, DIM);
  if (tail < 60) return;
  both(() => (h.tall ? wall : bars)(c, h, x, y + ch, w, tail, t), hot, DIMB);
}
function bars(c, h, x, y, w, tail, t) {
  const f = K.carrierHz(h.s), tau = tauOf(h.s), half = 500 / f, px = (tail - 6) / 30, n = Math.floor(30 / half), a = h.t0 === undefined || RM.matches ? 9 : t - h.t0;
  c.beginPath(); for (let k = 0; k < n; k++) { const at = (k + .5) * half, amp = h.i * Math.exp(-at / 1000 / tau), kick = 1 + .5 * Math.exp(-a * 5) * Math.sin(2 * Math.PI * (f / SLOW * a - k * .5)), W = w * Math.min(1, amp * kick), hh = Math.max(1.5, half * px * .58); if (W > 1.5) c.rect(x, y + 10 + k * half * px, W, hh); } c.fill();
}
/* a buzz hangs its envelope under the word, one bar for every few beats of the motor */
function wall(c, h, x, y, w, tail, t) {
  const n = Math.max(12, Math.round(w / 11)), px = w / n, a = h.t0 === undefined || RM.matches ? 9 : t - h.t0, T = h.e.duration ? h.e.duration + h.e.envelope.release : .3; c.beginPath();
  for (let k = 0; k < n; k++) { const u = (k + .5) / n, near = Math.exp(-(((u * T * 1.6 - a) / .07) ** 2)), H = Math.max(2, (tail - 12) * h.i * h.tall(u) * (1 - .3 * near)); c.rect(x + k * px, y + 10, px * .58, H); } c.fill();
}
/* lay the hits out: side by side when there is width, under each other when there is not */
function lay(list, w, h, { stack = TALL(), gap = .34 } = {}) {
  const Ws = list.map(shape), n = list.length; if (!n) return [];
  if (!stack) { const sum = Ws.reduce((a, s) => a + s.w, 0) + gap * (n - 1), em = Math.min(w / sum, h * .62 / CAP), tail = h - CAP * em - 4; let x = 0; return list.map((q, i) => { const r = { x, y: 0, em, tail: Math.min(tail, em * 1.5) }; x += (Ws[i].w + gap) * em; return r; }); }
  const em = Math.min(w / Math.max(...Ws.map((s) => s.w)), h / n * .74 / CAP), row = h / n; return list.map((q, i) => ({ x: 0, y: i * row, em, tail: Math.max(0, Math.min(row - CAP * em - 16, em * 1.6)) }));
}
const strike = (h, t = now()) => { h.t0 = t; };

/* ---------- the score ---------- */
const rig = $('.rig'), hold = $('.hold'), cv = $('.score'), get = fitCanvas(cv), copy = $('.copy');
const ROUGH = { type: 'WORLEY', r: .5 }, look = { attack: null, sharp: null };
const MATS = ['WOOD', 'METAL', 'GLASS', 'RUBBER', 'CERAMIC'].map((k) => { const m = K.MATERIALS[k], p = K.strike(m), s = K.haptic(p)[0].sharpness, f = K.fundamentalHz(m); return { text: k, i: 1, s, e: { type: 'transient' }, solo: p, ring: K.ringSeconds(m) * .45, sec: K.ringSeconds(m), hz: 3 + 9 * Math.log(f / 120) / Math.log(1400 / 120), amp: .075, m }; });
const S = [
  { id: 'top', w: 1.1, hits: hits(B.CONFIRM), p: B.CONFIRM }, { id: 'strong', w: 1.3, hits: hits(B.WARNING), p: B.WARNING }, { id: 'sharp', w: 1.7, one: 1 }, { id: 'attack', w: 1.5, one: 1 },
  { id: 'rough', w: 1.8, one: 1 }, { id: 'both', w: 1.3, hits: hits(B.SUCCESS), p: B.SUCCESS, two: 1 }, { id: 'strike', w: 1.9, hits: MATS, mats: 1 }
];
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; S.forEach((s) => { s.a = a / total; a += s.w; s.b = a / total; }); } rig.style.height = `${100 + total * 92}vh`;
const one = { sharp: hitOf(Tr(0, 1, .95)), attack: null, rough: { text: 'ROUGH', i: .9, s: .5, e: { type: 'transient' }, amp: .05 } };
const buzz = (a) => Co(0, .5, .95, .3, Env({ attack: a, sustain: 1, release: .1 })); one.attack = hitOf(buzz(0)); one.attack.at = 0;
const PH = $('.phones'); let wasPale = false;
let prog = 0, cur = 0, lastY = null, fired = 0, area = { x: 0, y: 64, w: 300, h: 300 }, spots = [], rk = -1, ak = -1, sk = -1, above = false, ran = null, inRig = true;
const caps = S.map((s) => $(`.c[data-s=${s.id}]`));
function measure() { const w = cv.clientWidth || innerWidth, l = clamp(innerWidth * .05, 20, 84), top = NAR() ? 72 : 84, b = copy.offsetTop || innerHeight * .64; area = { x: l, y: top, w: w - 2 * l - (NAR() ? 14 : 0), h: Math.max(120, b - top - (NAR() ? 14 : 26)) }; }
const inner = (s) => clamp((prog - s.a) / (s.b - s.a)), readOf = (s) => (inner(s) - (s.id === 'top' ? .06 : .16)) / (s.id === 'top' ? .62 : .58);
/* one hit, felt or heard. Passing it backward taps too. */
function tap(h, t) { strike(h, t); if (t - fired > .045) { fired = t; play(solo(h)); } }
function step(t) {
  const s = S[cur], u = inner(s), y = scrollY, jump = lastY !== null && Math.abs(y - lastY) > innerHeight * 1.1, quiet = jump || lastY === null; lastY = y; if (ran) return;
  if (s.hits) { const n = s.hits.length, r = readOf(s) * n; s.hits.forEach((h, i) => { const past = r > i + .12; if (h.past !== past) { const first = h.past === undefined; h.past = past; if (!quiet && !first) tap(h, t); } }); }
  else if (s.id === 'sharp') { const v = look.sharp ?? lerp(.97, .04, sm(.12, .82, u)), k = Math.round(v * 9); set1('sharp', v); if (k !== sk) { const go = sk >= 0 && !quiet; sk = k; if (go) tap(one.sharp, t); } }
  else if (s.id === 'attack') { const v = look.attack ?? lerp(0, .3, sm(.16, .84, u)), k = Math.round(v / .3 * 4); set1('attack', v); if (k !== ak) { const go = ak >= 0 && !quiet; ak = k; if (go) tap(one.attack, t); } }
  else if (s.id === 'rough') { const f = field(), v = K.sample(f, pos()); if (v > .72 && !above && !quiet && t - fired > .028) { const h = one.rough; h.i = .55 + .45 * v; h.solo = null; h.e = Tr(0, clamp(v), K.fieldSharpness(ROUGH.r)); h.s = .5; tap(h, t); } above = v > .72; }
}
const field = () => K.field(ROUGH.type, ROUGH.r), pos = () => (scrollY - rig.offsetTop) / 2200 + 40;
function set1(k, v) {
  const h = one[k], q = Math.round(v * 200) / 200; if (h.at === q) return; h.at = q; h.solo = null;
  if (k === 'sharp') { h.e = Tr(0, 1, q); h.s = q; h.text = K.toPrimitive(q); $('.hz').textContent = `${Math.round(K.carrierHz(q))} beats a second`; if (look.sharp === null) $('#r-sharp').value = Math.round((1 - q) * 100); }
  else { const n = hitOf(buzz(q)); h.e = n.e; h.tall = n.tall; $('.at').textContent = q < .01 ? 'at once' : `${Math.round(q * 1000)} thousandths of a second`; if (look.attack === null) $('#r-attack').value = Math.round(q * 1000); }
}
/* the whole pattern in real time */
function run(list, p) { stop(); play(p); const t = now(); list.forEach((h) => { h.t0 = t + (h.e.time || 0); }); ran = { until: t + K.seconds(p) + .1 }; wakeUp(); }

let raf = 0, need = true; const wakeUp = () => { need = true; if (!raf) raf = requestAnimationFrame(frame); };
function frame() {
  raf = 0; if (document.hidden) return; const t = now(); if (ran && t > ran.until) ran = null; need = false;
  if (inRig) { step(t); draw(t); } const busy = inRig && (moving(S[cur].hits || [one[S[cur].id]], t) || ran); if (pad.tick(t) | row.tick(t) | busy || need) raf = requestAnimationFrame(frame);
}
function draw(t) {
  const [c, W, HH] = get(); c.clearRect(0, 0, W, HH); spots = []; const s = S[cur], u = inner(s), A = area, o = cur < S.length - 1 ? sm(.93, 1, u) : 0, inn = cur ? 1 - sm(0, .07, u) : 0, off = (inn - o) * (A.h + 90);
  c.save(); c.beginPath(); c.rect(0, A.y - 26, W, A.h + 40); c.clip(); c.translate(A.x, A.y + off);
  if (s.mats) mats(c, s, A, t); else if (s.hits) {
    const L = lay(s.hits, A.w, A.h), n = s.hits.length, r = readOf(s) * n; s.hits.forEach((h, i) => { const q = L[i], rd = ran ? (h.t0 !== undefined && t >= h.t0 ? 1 : 0) : clamp(r - i);
      if (s.two) { if (out.tone) { const push = shake(h, t), k = i ? 784 : 523; c.fillStyle = rd >= .1 ? HOT : DIMB; trace(c, shape(h), q.x + q.em * .055, q.y + q.em * .055, q.em, push ? (y) => push(y * k / 300 + .4) * .8 : null, h.tall); c.fill(); } if (out.touch) paint(c, h, q.x, q.y, q.em, q.tail, rd, t); else if (!out.tone) paint(c, h, q.x, q.y, q.em, q.tail, 0, t); }
      else paint(c, h, q.x, q.y, q.em, q.tail, rd, t); spots.push([q.x, q.y, shape(h).w * q.em, CAP * q.em + q.tail, h]); });
  } else {
    const h = one[s.id], W1 = shape(h), max = s.id === 'sharp' ? word('THUD', 1, .96).w : W1.w, em = Math.min(A.w / max, s.id === 'rough' ? A.h / (2 * CAP + .1) : A.h * .6 / CAP), y = 0;
    if (s.id === 'rough') { const f = field(), p0 = pos(), push = shake(h, t), rr = .2; n = Math.max(1, Math.floor((A.h + em * .1) / (em * (CAP + .1)))), g = n > 1 ? (A.h - n * CAP * em) / (n - 1) : 0; for (let k = 0; k < n; k++) { const y0 = k * (CAP * em + g); c.fillStyle = [INK, HOT, '#A6428F', '#6B2A60'][k] || DIM; trace(c, W1, 0, y0, em, (gy) => (K.sample(f, p0 + ((CAP - gy) + y0 / em) * rr) - .5) * .17 + (push ? push(gy) : 0)); c.fill(); } }
    else paint(c, h, 0, y, em, Math.min(A.h - CAP * em, em * 1.9), 1, t); spots.push([0, y, W1.w * em, CAP * em, h]);
  }
  c.restore();
}
/* five things to knock on. After each word, how long it goes on ringing, to one scale. */
function mats(c, s, A, t) {
  const n = 5, row = A.h / n, wide = !TALL(), Ws = s.hits.map(shape), mx = Math.max(...Ws.map((q) => q.w)), em = Math.min((wide ? A.w * .5 : A.w) / mx, row * (wide ? .8 : .62) / CAP), r = readOf(s) * n;
  s.hits.forEach((h, i) => { const y = i * row, on = r > i + .12 || h.t0 !== undefined, W = Ws[i], x0 = wide ? (mx + .3) * em : 0, L = wide ? A.w - x0 : A.w, ty = wide ? y : y + CAP * em + 7, th = wide ? CAP * em : Math.max(5, row - CAP * em - 20), age = h.t0 === undefined ? 9 : t - h.t0;
    c.fillStyle = on ? INK : DIM; trace(c, W, 0, y, em, shake(h, t)); c.fill(); c.fillStyle = on ? HOT : DIMB; c.beginPath(); const stepPx = wide ? 9 : 5, tau = h.sec / 3; for (let x = 0; x < L; x += stepPx) { const T = x / L * 2.1, a = T > h.sec ? 0 : Math.exp(-T / tau) * (1 - T / h.sec * .4); if (a < .015) break; const beat = !RM.matches && age < 3 && Math.abs(T - age) < .05 ? 1.0 : a, hh = Math.max(1.5, th * (beat > a ? Math.min(1, a + .35) : a)); c.rect(x0 + x, ty + th - hh, stepPx * .5, hh); } c.fill();
    spots.push([0, y - 4, A.w, row, h]); });
}
/* touch a word to have it again */
cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left - area.x, y = e.clientY - r.top - area.y, s = S[cur], q = spots.find((k) => x > k[0] - 12 && x < k[0] + Math.max(k[2], 44) + 12 && y > k[1] - 12 && y < k[1] + k[3] + 12); if (!out.on) turn(true); if (q) { tap(q[4], now()); } else if (s.p) run(s.hits, s.p); wakeUp(); });
$$('[data-play]').forEach((b) => b.addEventListener('click', () => { if (!out.on) turn(true); const s = S[cur]; if (s.p) run(s.hits, s.p); else if (s.one) tap(one[s.id], now()); wakeUp(); }));
function turn(v) { v ? wake() : sleep(); document.documentElement.classList.toggle('live', v); $('.tog').setAttribute('aria-pressed', v); $('.tog span').textContent = MODE === 'felt' ? (v ? 'Taps on' : 'Taps off') : v ? 'Sound on' : 'Sound off'; $('.tog').setAttribute('aria-label', MODE === 'felt' ? 'Taps in your hand' : 'Sound'); }
$$('[data-turn]').forEach((b) => b.addEventListener('click', () => { const v = b.classList.contains('go') || !out.on; turn(v); if (v) { const s = S[cur]; if (inRig && s.p) run(s.hits, s.p); } })); turn(false);
$('#r-sharp').addEventListener('input', (e) => { look.sharp = 1 - e.target.value / 100; wakeUp(); }); $('#r-attack').addEventListener('input', (e) => { look.attack = e.target.value / 1000; wakeUp(); });
const group = (sel, f) => $$(`${sel} button`).forEach((b) => b.addEventListener('click', () => { $$(`${sel} button`).forEach((q) => q.setAttribute('aria-pressed', q === b)); f(b.dataset.v); }));
group('.o-field', (v) => { ROUGH.type = v; $('.fd').textContent = K.FIELDS[v][1]; if (!out.on) turn(true); one.rough.t0 = now(); play(K.texture(field(), .6, 1)); wakeUp(); });
group('.o-both', (v) => { out.touch = v !== 'tone'; out.tone = v !== 'touch'; if (!out.on) turn(true); const s = S[cur]; if (s.p) run(s.hits, s.p); wakeUp(); });

function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); inRig = r.bottom > 0; hold.classList.toggle('past', prog > S[0].b); const pr = PH.getBoundingClientRect(), pale = pr.top < 34 && pr.bottom > 34; if (pale !== wasPale) { wasPale = pale; const st = document.documentElement.style; st.setProperty('--bg', pale ? '#FBE7F8' : '#160A15'); st.setProperty('--bk', pale ? '#2A0C27' : '#FBE7F8'); }
  let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1;
  if (i !== cur) { const was = S[cur]; cur = i; if (was.two && (!out.touch || !out.tone)) { out.touch = out.tone = true; $$('.o-both button').forEach((b, k) => b.setAttribute('aria-pressed', k === 0)); } sk = ak = -1; caps.forEach((c, j) => c.classList.toggle('on', j === cur)); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  wakeUp();
}
caps[0].classList.add('on');

/* ---------- your own ---------- */
let mine = B.CONFIRM, printed = null;
const canvasOf = (el) => { const c = $('canvas', el), g = fitCanvas(c); new ResizeObserver(wakeUp).observe(c); return [c, g]; };
const pad = (() => {
  const el = $('.pad-c'), [c, g] = canvasOf(el), say = $('.said'), T = { list: hits(mine), taps: null, at: [], wait: 0 }; let down = null;
  const spot = (t, before) => { const w = c.clientWidth, h = c.clientHeight, W = shape(t.h), em = t.em = clamp(w * .15, 60, 150); t.h.px = clamp(t.x - W.w * em / 2, 16, Math.max(16, w - W.w * em - 16)); const y0 = t.h.py = clamp(t.y - CAP * em / 2, 14, h - CAP * em - 14), H1 = CAP * em, W1 = W.w * em;
    const hit = (y) => before.some((b) => Math.abs(b.h.py - y) < (CAP * b.em + H1) / 2 + 8 && b.h.px < t.h.px + W1 + 10 && b.h.px + shape(b.h).w * b.em + 10 > t.h.px); for (let k = 1; k < 60 && hit(t.h.py); k++) { const y = y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9; if (y > 10 && y < h - H1 - 10) t.h.py = y; } };
  function add(x, y) {
    const t = now(), h = c.clientHeight, press = clamp(1.06 - y / h * .78, .3, 1), old = T.taps && t - T.taps[T.taps.length - 1].time < 1.4 && T.taps.length < 12 ? T.taps : []; if (!out.on) turn(true); stop();
    T.taps = [...old, { time: t, pressure: press, x, y }]; mine = K.fromTaps(T.taps, 'My rhythm'); K.haptic(mine).forEach((e, i) => { const k = T.taps[i], n = hitOf(e); n.t0 = k.h ? k.h.t0 : undefined; k.h = n; spot(k, T.taps.slice(0, i)); }); const last = T.taps[T.taps.length - 1].h; T.list = T.taps.map((k) => k.h); tap(last, t); T.wait = t + 1.15; say.textContent = T.taps.length > 1 ? `${T.taps.length} taps. The quicker ones came out sharper.` : 'Go on, tap out a rhythm.'; el.classList.add('used'); changed(); wakeUp();
  }
  c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top]; if (e.pointerType === 'mouse') { if (!e.button) add(...p); } else down = [e.pointerId, ...p]; });
  c.addEventListener('pointerup', (e) => { if (!down || down[0] !== e.pointerId) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (Math.hypot(x - down[1], y - down[2]) < 12) add(x, y); down = null; }); c.addEventListener('pointercancel', () => { down = null; });
  c.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; const n = T.taps && now() - T.taps[T.taps.length - 1].time < 1.4 ? T.taps.length : 0; add(c.clientWidth * (.15 + (n * .23) % .72), c.clientHeight * (.2 + (n * .37) % .6)); } });
  const again = () => { if (!out.on) turn(true); T.wait = 0; run(T.list, mine); };
  const put = (p, why) => { mine = p; T.taps = null; T.wait = 0; T.list = hits(p); say.textContent = why; el.classList.add('used'); changed(); if (!out.on) turn(true); again(); };
  $('.again').addEventListener('click', again);
  const form = $('.tell'), inp = $('input', form), ask = (v) => { const r = K.generate(v, mine); put(r.pattern, r.why); };
  form.addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) ask(inp.value); inp.blur(); }); $$('.ideas button').forEach((b) => b.addEventListener('click', () => { inp.value = b.textContent; ask(b.textContent); }));
  K.ALL.forEach((p) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.name; b.addEventListener('click', () => put(p, `${p.name}, one of the fifteen that come with the app.`)); $('.lib').append(b); });
  return { tick(t) {
    if (!inView(c, 40)) return false; if (T.wait && t > T.wait) { T.wait = 0; if (T.taps.length > 1) again(); }
    const [x, w, h] = g(); x.clearRect(0, 0, w, h); skin(x, w, h, T.list, t);
    if (T.taps) T.taps.forEach((k) => paint(x, k.h, k.h.px, k.h.py, k.em, 0, 1, t)); else { const m = clamp(w * .05, 20, 84), L = lay(T.list, w - 2 * m, h * .74, { stack: NAR() && T.list.length < 5 }), y0 = Math.max(18, (h - Math.max(...L.map((q) => q.y + CAP * q.em + q.tail))) / 2); T.list.forEach((k, i) => { k.px = m + L[i].x; k.py = y0 + L[i].y; k.em = L[i].em; paint(x, k, k.px, k.py, L[i].em, L[i].tail, 1, t); }); }
    return moving(T.list, t) || !!T.wait;
  } };
})();
/* the ridges of a fingertip, showing only where the push is passing */
function skin(x, w, h, list, t) {
  if (RM.matches) return; const R = Math.hypot(w, h); list.forEach((k) => { if (k.t0 === undefined || k.px === undefined) return; const a = t - k.t0; if (a < 0 || a > 1.1) return; const em = k.em || clamp(w * .15, 60, 150), cx = k.px + shape(k).w * em / 2, cy = k.py + CAP * em / 2, gap = lerp(26, 10, k.s), front = a * R * .75;
    x.strokeStyle = HOT; for (let r = gap; r < front; r += gap) { const d = (front - r) / (R * .2); if (d > 1) continue; x.globalAlpha = (1 - d) * (1 - a / 1.1) * .7 * k.i; x.lineWidth = gap * .34 * (1 - d * .5); x.beginPath(); x.ellipse(cx, cy + r * .1, r, r * .8, 0, 0, Math.PI * 2); x.stroke(); } x.globalAlpha = 1; });
}

/* ---------- the same effect on four machines ---------- */
const row = (() => {
  const R = $$('.dev').map((el) => { const c = $('canvas', el); return { el, c, g: fitCanvas(c), k: el.dataset.k, list: [] }; });
  const PIX = K.DEVICES[0], ERM = K.DEVICES[2];
  const appled = () => ({ ...mine, tracks: mine.tracks.filter((t) => t.type === 'haptic').map((t) => ({ ...t, events: t.events.map((e) => e.type === 'continuous' ? { ...e, envelope: Env() } : e) })) });   // Apple's file keeps strength, sharpness and curves, not the envelope
  const as = (k) => { if (k === 'none') return []; if (k === 'apple') return hits(appled());
    if (k === 'erm') return K.schedule(mine, ERM).map((c) => ({ text: 'BUZZ', i: 1, s: .5, e: Co(c.at, c.ms / 1000, 1, .5), tall: null }));
    return hits(mine).map((h) => h.e.type === 'transient' ? hitOf(Tr(h.e.time, h.i, K.primitiveSharpness[K.toPrimitive(h.s, PIX.primitives)])) : h); };
  const pat = (r) => r.k === 'none' ? { ...mine, tracks: mine.tracks.filter((t) => t.type === 'audio') } : r.k === 'erm' ? Pat('e', H(r.list.map((h) => Co(h.e.time, h.e.duration, 1, .5)))) : r.k === 'apple' ? appled() : Pat('p', H(r.list.map((h) => { const { curve, ...e } = h.e; return e; }), mine.tracks[0].curves));
  R.forEach((r) => { new ResizeObserver(wakeUp).observe(r.c); r.el.addEventListener('click', () => { if (!out.on) turn(true); const p = pat(r); if (r.list.length) run(r.list, p); else { stop(); play(p, { touch: false, tone: true }); } wakeUp(); }); });
  return { fill() { R.forEach((r) => { r.list = as(r.k); r.new = 1; }); }, tick(t) { let busy = false; R.forEach((r) => { if (!inView(r.c, 60)) return; const [x, w, h] = r.g(); x.clearRect(0, 0, w, h); const m = moving(r.list, t); busy = busy || m; if (!r.list.length) return; const Ws = r.list.map(shape), sum = Ws.reduce((a, q) => a + q.w, 0) + .3 * (r.list.length - 1), em = Math.min(w / sum, h * .86 / CAP); let X = 0; r.list.forEach((k, i) => { paint(x, k, X, (h - CAP * em) / 2, em, 0, 1, t, '#2A0C27'); X += (Ws[i].w + .3) * em; }); }); return busy; } };
})();

/* ---------- the code ---------- */
let kind = 'kotlin'; const NOTE = { kotlin: 'Paste it into an Android app.', ahap: 'Save it as a file ending in .ahap. Apple’s Core Haptics plays it.', json: 'The app’s own format. Opens again exactly as you left it.', wav: 'For a game controller, or anything else that plays sound.' };
const code = $('.code pre'), text = () => kind === 'kotlin' ? K.toKotlin(mine) : kind === 'ahap' ? K.toAhap(mine) : K.toJson(mine);
function show() { const w = kind === 'wav'; code.hidden = w; $('.wavs').hidden = !w; $('.copyit').hidden = w; $('.note').textContent = NOTE[kind]; if (!w) code.textContent = text(); $('.named').textContent = mine.name; }
let late = 0; function changed() { row.fill(); clearTimeout(late); late = setTimeout(show, 120); }
group('.o-code', (v) => { kind = v; show(); });
$('.copyit').addEventListener('click', async (e) => { const b = e.currentTarget, v = text(); let ok = false; try { await navigator.clipboard.writeText(v); ok = true; } catch { try { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok = document.execCommand('copy'); } catch {} } b.textContent = ok ? 'Copied' : 'Selected, now copy'; setTimeout(() => { b.textContent = 'Copy it'; }, 1600); });
$$('.wavs button').forEach((b) => b.addEventListener('click', () => { const t = b.dataset.v === 'touch', s = (t ? K.renderHaptic : K.renderAudio)(mine, 48000), a = document.createElement('a'); if (!s.length || !s.some((v) => v)) { b.nextElementSibling && (b.parentElement.querySelector('.none').hidden = false); return; } a.href = URL.createObjectURL(new Blob([K.toWav(s, 48000)], { type: 'audio/wav' })); a.download = `${mine.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${t ? 'touch' : 'sound'}.wav`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }));
row.fill(); show();

addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { measure(); onScroll(); }); new ResizeObserver(() => { measure(); wakeUp(); }).observe(copy); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else wakeUp(); });
measure(); onScroll(); document.fonts && document.fonts.ready && document.fonts.ready.then(() => { measure(); wakeUp(); });
const jump = () => { const s = S.find((q) => '#' + q.id === location.hash); if (s) scrollTo(0, s.id === 'top' ? 0 : rig.offsetTop + (s.a + (s.b - s.a) * .5) * (rig.offsetHeight - innerHeight)); };
addEventListener('hashchange', jump); jump();
