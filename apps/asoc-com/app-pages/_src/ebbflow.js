import { $, $$, clamp, lerp, sm, RM, fitCanvas, chrome } from './lib.js';
import * as E from './ebbflow-core.js';
import { season } from './ebbflow-data.js';
import { draw, ORDER, NORMAL, FILE, GRAPH, HOURS, EDGE, valueOn, dateOf, font } from './ebbflow-pool.js';
chrome();
const NAR = () => innerWidth < 900, TAU = Math.PI * 2, iv = (el, m = '0px') => { const s = { on: false, f: null }; new IntersectionObserver((q) => { s.on = q[q.length - 1].isIntersecting; if (s.f) s.f(s.on); }, { rootMargin: m }).observe(el); return s; };

/* ================= the month ================= */
const rig = $('.rig'), cv = $('.pool'), get = fitCanvas(cv, 2), say = $('.say'), caps = {}; $$('.say .c').forEach((c) => (caps[c.dataset.s] = c));
const S = [['hero', .7], ['why', 1.2], ['first', 1.5], ['settle', 1.7], ['hours', 1.3], ['odd', 1.5], ['links', 1.8], ['filed', 1.4]].map(([id, w]) => ({ id, w })), total = S.reduce((a, s) => a + s.w, 0); { let a = 0; S.forEach((s) => { s.a = a / total; a += s.w; s.b = a / total; }); }
rig.style.height = `${100 + total * 88}vh`; const at = Object.fromEntries(S.map((s) => [s.id, s]));
const st = { D: RM.matches ? 30 : 0, hours: 0, odd: 0, orb: 0, tree: 0, pick: -1, hour: 18, focus: ORDER.indexOf('sleep.minutes'), yaw: .6, pit: -.35, marks: 1, text: null }, goal = { ...st }, box = {}, rip = [];
let now = 0, prog = 0, picked = false, hourHeld = false, T = 249, raf = 0, last = 0, intro = RM.matches ? 1 : 0, spin = 0;

const len = (q) => $$('[data-n]').forEach((b) => { const n = NORMAL[ORDER.indexOf(b.dataset.n)]; b.textContent = `${E.formatValue(n.low, n.unit)} to ${E.formatValue(n.high, n.unit)}`; }); len();
const hh = (h) => { const m = Math.round(h * 12) * 5 % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
let hourSaid = -1; const MK = { steps: '<path d="M8 2l6.4 11H1.6z"/>', screen: '<path d="M8 1.5L14.5 8 8 14.5 1.5 8z"/>', hr: '<circle cx="8" cy="8" r="5.6"/>' }, mk = (k) => `<svg class="mk" viewBox="0 0 16 16" aria-hidden="true">${MK[k]}</svg>`;
function sayHour() { const h = Math.floor(st.hour) % 24; if (h === hourSaid) return; hourSaid = h; const pc = (v) => (v == null || v < .005 ? 'next to none' : `${Math.round(v * 100)}%`); $('.hr').innerHTML = `From ${h}:00 to ${h + 1}:00 this person takes ${pc(HOURS.steps[h])} of the day’s ${mk('steps')}steps and does ${pc(HOURS.screen[h])} of its ${mk('screen')}phone use. The ${mk('hr')}heart sits around ${Math.round(HOURS.hr[h])}. ${NAR() ? 'Slide sideways to move the clock.' : 'Drag to move the clock.'}`; }
const low1 = (k) => { const s = E.KIND[k].label; return s.startsWith('EEG') ? s : s[0].toLowerCase() + s.slice(1); }, cap = (s) => s[0].toUpperCase() + s.slice(1);
function sayFocus() {
  const k = ORDER[st.focus], L = E.KIND[k].label, e = EDGE.filter((q) => q.a === k || q.b === k), p = $('.ln'), f = $('.fl'); p.textContent = f.textContent = '';
  const b = (s) => { const q = document.createElement('b'); q.textContent = s; return q; };
  if (!e.length) p.append(b(L), ' does not move with anything else here, so nothing is drawn to it.');
  else { const q = e[0], mid = 'sleep.midpoint', many = q.b === 'steps' || q.b === 'app.sessions'; p.append(`On days with ${q.a === mid ? 'a later ' : E.KIND[q.a].rollup === 'sum' ? 'more ' : 'a higher '}`, b(low1(q.a)), ', ', b(low1(q.b)), ` ${many ? 'were' : 'was'} ${q.b === mid ? (q.effect > 0 ? 'later' : 'earlier') : q.effect > 0 ? 'higher' : 'lower'} ${q.lag ? 'the next day' : 'the same day'}. That held over ${q.n} days${e.length > 1 ? `, and it has ${e.length - 1} other link${e.length > 2 ? 's' : ''}` : ''}.`); }
  const K = E.KIND[k], roll = { sum: 'the readings are added up', mean: 'the readings are averaged', last: 'the newest reading counts' }[K.rollup];
  f.append(b(L), ` lives under ${E.TITLE[K.category].toLowerCase()} as `, Object.assign(document.createElement('code'), { textContent: k }), `. For each day, ${roll}. A new app can add signals of its own, and they get a place here too.`);
}
$('.ct').textContent = `Ebbflow tried ${GRAPH.tested} pairs and kept ${GRAPH.edges.length}.`; sayFocus(); sayHour();

let capH = 240; const capHs = {}; const measure = () => { for (const k in caps) capHs[k] = caps[k].offsetHeight || 200; capH = NAR() ? Math.max(...Object.values(caps).map((c) => c.offsetHeight || 0)) : 0; };
function place() { // where the pool sits: beside the words when there is width, under them when there is not
  const w = innerWidth, h = cv.clientHeight || innerHeight, g = {}, s = S[now].id, side = sm(at.odd.a - .012, at.odd.a + .02, prog) * (1 - sm(at.odd.b - .02, at.odd.b + .012, prog));
  if (NAR()) { const t = 66 + capH + 10, sp = h - t; g.R = Math.min(w * .345, (sp - 22) / 2 / 1.46); g.cx = lerp(w / 2, Math.max(g.R * 1.12, w * .35), side); g.R *= lerp(1, .88, side); g.cy = t + sp / 2; g.tree = { x: 18, y: t + 14, w: w - 34, h: Math.min(sp - 26, 520) }; }
  else { const o = sm(0, 1, st.orb), rr = Math.min(h * .325, w * .2); g.R = lerp(rr, Math.min(h * .305, w * .19), o); g.ax = Math.max(1, Math.min(1.8, w * .355 / (rr * 1.33))); g.cx = w * lerp(lerp(.5, .47, side), .665, o); g.cy = h * lerp(.515, .525, o); g.over = g.cy - capHs[s] / 2 - 26 - (s === 'odd' ? 24 : 0); g.tree = { x: w * .42, y: 84, w: w * .54, h: h - 124 }; }
  Object.assign(box, g); return s;
}
function plan() { // everything here is a plain function of the scroll, so it runs backwards too
  const p = prog, u = (id) => clamp((p - at[id].a) / (at[id].b - at[id].a)); let D = 30;
  if (p < at.why.b) D = 30 * (1 - sm(.08, .92, u('why'))); else if (p < at.first.b) D = 13 * clamp(u('first') / .92); else if (p < at.settle.b) D = 13 + 17 * clamp(u('settle') / .8); if (p >= at.odd.a) D = 30 + sm(.04, .42, u('odd'));
  goal.D = D; goal.hours = sm(at.hours.a - .01, at.hours.a + .035, p) * (1 - sm(at.hours.b - .02, at.hours.b + .012, p)); goal.odd = sm(.3, .6, u('odd')); goal.orb = sm(at.links.a - .006, at.links.a + .055, p); goal.tree = sm(at.filed.a - .01, at.filed.a + .06, p);
  if (!hourHeld) goal.hour = 6 + 15 * clamp((p - at.hours.a) / (at.hours.b - at.hours.a)); goal.marks = 1 - .55 * goal.odd;
}
function onScroll() {
  const r = rig.getBoundingClientRect(), H = innerHeight; prog = clamp(-r.top / Math.max(1, r.height - H)); let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1;
  if (i !== now) { caps[S[now].id].classList.remove('on'); now = i; caps[S[now].id].classList.add('on'); st.pick = -1; picked = false; hourHeld = false; $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  plan(); wake();
}
const wake = () => { if (!raf && mon.on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const mon = iv(rig); mon.f = wake;
function middle() {
  const s = S[now].id, D = st.D; if (st.hours > .5) return [hh(st.hour)];
  if (s === 'hero' || s === 'why') return null;
  if (st.pick >= 0 && st.pick < D) { const o = ORDER.filter((_, i) => { const v = valueOn(i, st.pick); return v !== undefined && E.band(NORMAL[i], v) !== 'within'; }).length; return [dateOf(st.pick).slice(4), o ? `${o} outside` : 'all as usual']; }
  if (D > 30.02) return ['1 Dec', 'a Tuesday']; const n = Math.max(1, Math.min(30, Math.ceil(D - .3))); return [`Day ${n}`, n < 14 ? 'still learning' : n < 28 ? 'holding' : 'four weeks in'];
}
let P = [];
function frame(t) {
  raf = 0; const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; T += dt; place(); let busy = false;
  if (intro < 1) { intro = Math.min(1, intro + dt / 2.1); busy = true; } const G = { ...goal }; if (intro < 1 && now === 0) G.D = Math.min(G.D, 30 * (1 - (1 - intro) ** 2.2));
  ['D', 'hours', 'odd', 'orb', 'tree', 'hour', 'marks'].forEach((k) => { const d = G[k] - st[k]; if (RM.matches || Math.abs(d) < 5e-4) st[k] = G[k]; else { st[k] += d * (1 - Math.exp(-dt * (intro < 1 ? 30 : 11))); busy = true; } });
  if (Math.abs(spin) > .002 && !held) { st.yaw += spin * dt; spin *= Math.exp(-dt * 2.6); busy = true; }
  for (let i = rip.length - 1; i >= 0; i--) if (T - rip[i].t > 2.6) rip.splice(i, 1); if (rip.length) busy = true;
  if (st.hours > .5) sayHour(); st.text = middle(); const [x, w, h] = get(); P = draw(x, w, h, box, st, T, rip); if (busy) wake();
}

/* a finger in the water */
let held = null; const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function touch(e) {
  const [X, Y] = pt(e), dx = X - held.x, s = S[now].id;
  if (s === 'links') { const n = held.yaw + dx / 220; spin = lerp(spin, (n - st.yaw) * 45, .4); st.yaw = n; }
  else if (s === 'hours') { hourHeld = true; if (Math.hypot(X - box.cx, Y - box.cy) > 24 && !NAR()) { let h = (Math.atan2(Y - box.cy, X - box.cx) + Math.PI / 2) / TAU * 24; goal.hour = (h + 24) % 24; if (Math.abs(goal.hour - st.hour) > 12) st.hour = goal.hour; } else goal.hour = clamp(held.hour + dx / innerWidth * 26, 0, 23.99); }
  else if (st.D > 2 && s !== 'why') { st.pick = clamp(Math.round(held.pick + dx / (NAR() ? 10 : 18)), 0, Math.min(29, Math.floor(st.D) - 1)); picked = true; }
  wake();
}
cv.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y] = pt(e); held = { id: e.pointerId, x, y, m: 0, yaw: st.yaw, hour: st.hour, pick: st.pick >= 0 ? st.pick : Math.min(29, Math.floor(st.D) - 1) }; spin = 0; if (!RM.matches && st.orb < .3) rip.push({ x, y, t: T, a: NAR() ? 6 : 8 }); if (rip.length > 4) rip.shift(); wake(); });
cv.addEventListener('pointermove', (e) => { if (!held || held.id !== e.pointerId) return; const [x, y] = pt(e); held.m = Math.max(held.m, Math.abs(x - held.x)); if (held.m > 6) { if (!held.c) { held.c = 1; try { cv.setPointerCapture(e.pointerId); } catch {} } touch(e); } });
const drop = (e) => { if (!held || held.id !== e.pointerId) return; const tap = held.m <= 6 && e.type === 'pointerup' && Math.abs(pt(e)[1] - held.y) < 10, s = S[now].id; if (tap && (s === 'links' || s === 'filed')) { const [X, Y] = pt(e); let b = -1, bd = 40; P.forEach((q, i) => { const d = s === 'filed' && Math.abs(q[1] - Y) < box.tree.h / 26 && X > q[0] - 24 ? 0 : Math.hypot(q[0] - X, q[1] - Y) - (q[2] > 0 ? 8 : 0); if (d < bd) { bd = d; b = i; } }); if (b >= 0) focus(b); } else if (tap && s === 'hours' && NAR()) { const [X, Y] = pt(e); hourHeld = true; goal.hour = ((Math.atan2(Y - box.cy, X - box.cx) + Math.PI / 2) / TAU * 24 + 24) % 24; } held = null; wake(); };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
function focus(i) { st.focus = i; sayFocus(); measure(); try { navigator.vibrate && navigator.vibrate(8); } catch {} wake(); }
cv.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const s = S[now].id; if (s === 'links' || s === 'filed') focus((st.focus + d + 13) % 13); else if (s === 'hours') { hourHeld = true; goal.hour = clamp(Math.round(st.hour) + d, 0, 23); } else { st.pick = clamp((st.pick < 0 ? Math.floor(st.D) - 1 : st.pick) + d, 0, 29); const m = middle(); if (m) $('.live').textContent = `${dateOf(st.pick)}, ${m[1]}`; } wake(); });

/* ================= one slow day is not a change ================= */
const chg = $('.change'), cc = $('canvas', chg), cget = fitCanvas(cc, 2), out = $('.out'), BASE = season(), ND = BASE.length, D0 = Math.round(Date.UTC(2026, 11, 1) / 864e5) - ND + 1, quiet = new Set(), lift = new Float32Array(ND).fill(1); let mine = false, cr = 0, ev = [], bnd = [], cl = 0;
const cio = iv(chg, '80px'), cwake = () => { if (!cr && cio.on && !document.hidden) { cl = performance.now(); cr = requestAnimationFrame(cframe); } }; cio.f = cwake;
const long = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]}`; };
function judge() {
  const v = new Map(BASE.map((b, i) => [D0 + i, quiet.has(i) ? b * .48 : b])), n = quiet.size, a = [...v.values()]; ev = E.detect('steps', v); bnd = a.map((_, i) => { const r = a.slice(Math.max(0, i - 34), Math.max(0, i - 6)); return r.length >= 14 ? [E.quantile(r, .1), E.quantile(r, .9)] : null; }); out.textContent = '';
  if (!ev.length) out.append(n ? `${n === 1 ? 'One quiet day' : `${n} quiet days`}. No change yet.` : 'No change yet.');
  else { const e = ev[ev.length - 1], b = document.createElement('b'); b.textContent = `Steps, ${long(E.iso(e.from))} to ${long(E.iso(e.until))}. `; out.append(b, `${e.up ? 'Rose' : 'Fell'} from about ${E.formatValue(e.before, 'count')} to about ${E.formatValue(e.after, 'count')}, over ${e.n} recorded days.`); }
  cwake();
}
function cframe(t) {
  cr = 0; const dt = Math.min(.05, Math.max(.001, (t - cl) / 1000)); cl = t; const [x, w, h] = cget(); x.clearRect(0, 0, w, h); let busy = false; const pd = Math.min(84, Math.max(20, w * .05)), I0 = NAR() ? 38 : 0, X = (i) => pd + (w - pd * 2) * (i - I0) / (ND - 1 - I0), Y = (v) => h - 34 - (v - 2600) / 7800 * (h - 50), fs = 15;
  BASE.forEach((_, i) => { const g = quiet.has(i) ? .48 : 1, d = g - lift[i]; if (RM.matches || Math.abs(d) < .002) lift[i] = g; else { lift[i] += d * (1 - Math.exp(-dt * 9)); busy = true; } });
  const s = Math.max(I0, bnd.findIndex((b) => b)); x.beginPath(); for (let i = s; i < ND; i++) x.lineTo(X(i), Y(bnd[i][1])); for (let i = ND - 1; i >= s; i--) x.lineTo(X(i), Y(bnd[i][0])); x.fillStyle = 'rgba(12,107,125,.2)'; x.fill();
  ev.forEach((e) => { const a = X(e.from - D0) - 5, b = X(Math.min(ND - 1, e.until - D0)) + 5; x.fillStyle = 'rgba(8,38,44,.9)'; x.beginPath(); x.roundRect(a, h - 26, b - a, 4, 2); x.fill(); });
  const r = clamp((w - pd * 2) / (ND - I0) * .36, 1.7, 5.4); x.lineWidth = Math.max(1, r * .55); BASE.forEach((b, i) => { if (i < I0) return; const v = b * lift[i], inE = ev.some((e) => D0 + i >= e.from && D0 + i <= e.until), nn = bnd[i], outR = nn && v < nn[0]; x.fillStyle = x.strokeStyle = inE ? '#08262C' : outR ? '#08262C' : '#2C7F8E'; if (nn && outR) { x.globalAlpha = .5; x.beginPath(); x.moveTo(X(i), Y(nn[0])); x.lineTo(X(i), Y(v)); x.stroke(); x.globalAlpha = 1; } x.beginPath(); x.arc(X(i), Y(v), outR ? r * 1.35 : r, 0, TAU); x.fill(); });
  font(x, fs, 500); x.fillStyle = '#2E555D'; x.textBaseline = 'alphabetic'; for (let i = I0; i < ND; i++) { const u = new Date((D0 + i) * 864e5); if (u.getUTCDate() === 1 && i < ND - 5) { x.textAlign = 'left'; x.fillText(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][u.getUTCMonth()], X(i), h - 4); } } x.textAlign = 'left';
  if (s > 0) { x.fillStyle = '#0C5A69'; x.fillText('usual range', X(s) + 4, Y(bnd[s][0]) + 20); } if (busy) cwake();
}
const dayAt = (e) => { const i0 = NAR() ? 38 : 0, r = cc.getBoundingClientRect(), pd = Math.min(84, Math.max(20, r.width * .05)); return clamp(Math.round((e.clientX - r.left - pd) / (r.width - pd * 2) * (ND - 1 - i0) + i0), i0, ND - 1); };
let brush = null; const paint = (a, b) => { for (let i = Math.min(a, b); i <= Math.max(a, b); i++) brush.on ? quiet.add(i) : quiet.delete(i); judge(); };
cc.addEventListener('pointerdown', (e) => { if (e.button) return; const d = dayAt(e); brush = { id: e.pointerId, last: d, x: e.clientX, y: e.clientY, on: !quiet.has(d), go: e.pointerType === 'mouse' }; if (brush.go) { take(); paint(d, d); } });
const take = () => { if (!mine) { mine = true; quiet.clear(); } };
cc.addEventListener('pointermove', (e) => { if (!brush || brush.id !== e.pointerId) return; const d = dayAt(e); if (!brush.go) { if (Math.abs(e.clientX - brush.x) < 6) return; brush.go = true; const on = mine ? brush.on : true; take(); brush.on = on; } try { cc.setPointerCapture(e.pointerId); } catch {} paint(brush.last, d); brush.last = d; });
['pointerup', 'pointercancel'].forEach((n) => cc.addEventListener(n, (e) => { if (brush && !brush.go && n === 'pointerup') { const on = mine ? brush.on : true; take(); brush.on = on; paint(brush.last, brush.last); } brush = null; }));
$$('[data-q]', chg).forEach((b) => b.addEventListener('click', () => { mine = true; quiet.clear(); const n = +b.dataset.q; for (let i = 0; i < n; i++) quiet.add(64 + i); judge(); }));
let auto = -1; const tideIn = () => { if (mine) return; const r = cc.getBoundingClientRect(), n = Math.round(9 * sm(innerHeight * .74, innerHeight * .16, r.top)); if (n === auto) return; auto = n; quiet.clear(); for (let i = 0; i < n; i++) quiet.add(64 + i); judge(); };

/* ================= the headset: SignalQualityEstimator over a moving window ================= */
const eeg = $('.eeg'), ec = $('canvas', eeg), eget = fitCanvas(ec, 2), CH = 12, WIN = 250, KEEP = 760, buf = [], off = new Set(); let tick = 0, jaw = 0, er = 0, el = 0, sinceE = 0, sel = 0, focused = false, ql = null; const eio = iv(eeg, '40px'), ewake = () => { if (!er && eio.on && !document.hidden) { el = performance.now(); er = requestAnimationFrame(eframe); } }; eio.f = ewake;
const rn = (() => { let s = 9; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff - .5; }; })(), held2 = new Float64Array(CH), slow = new Float64Array(CH);
function sample() { const t = tick++ / 500, a = []; for (let i = 0; i < CH; i++) { slow[i] = slow[i] * .985 + rn() * 7; if (off.has(i)) { a.push(held2[i]); continue; } let v = 13 * Math.sin(TAU * (9.6 + i * .11) * t + i) * (.6 + .4 * Math.sin(t * 1.3 + i * .7)) + slow[i] + rn() * 9; if (jaw > 0) v += Math.sin(t * TAU * 61 + i * 2) * 640 * Math.min(1, jaw / 60) * (.75 + rn()); held2[i] = v; a.push(v); } if (jaw > 0) jaw--; buf.push(a); if (buf.length > KEEP) buf.shift(); if (++sinceE >= 125 && buf.length >= WIN) { sinceE = 0; judgeE(); } }
function judgeE() { const q = E.quality(buf.slice(-WIN)); const k = q.label + Math.round(q.usable * 100) + '/' + (q.clipped * 100).toFixed(1); if (k === ql) return; ql = k; $('.q b').textContent = q.label; $('.q span').textContent = `Usable channels ${Math.round(q.usable * 100)}%. Clipped samples ${(q.clipped * 100).toFixed(1)}%. Flatline channels ${Math.round(q.flatline * 100)}%.`; }
for (let i = 0; i < KEEP; i++) sample(); judgeE();
function eframe(t) {
  er = 0; const dt = Math.min(.05, (t - el) / 1000); el = t; if (!RM.matches) { const n = Math.max(1, Math.round(dt * 260)); for (let i = 0; i < n; i++) sample(); }
  const [x, w, h] = eget(), nar = w < 900, row = h / CH, x0 = nar ? 64 : Math.max(20, w * .05) + 60; x.clearRect(0, 0, w, h); x.lineJoin = 'round'; font(x, 15, 500); x.textBaseline = 'middle'; const step = (w - x0) / (KEEP - 1), every = Math.max(1, Math.floor(1 / step));
  for (let i = 0; i < CH; i++) { const y = row * (i + .5), o = off.has(i); x.fillStyle = o ? '#C7EF9E' : focused && sel === i ? '#fff' : '#86AEB6'; x.fillText(o ? 'off' : `CH${String(i + 1).padStart(2, '0')}`, x0 - 46, y); x.strokeStyle = o ? '#C7EF9E' : '#4FC0D3'; x.lineWidth = o ? 1.6 : 1.3; x.globalAlpha = o ? .9 : .5 + .5 * ((i * 7) % 12) / 12; let mean = 0; for (let k = 0; k < buf.length; k += 8) mean += buf[k][i] / Math.ceil(buf.length / 8); if (o) mean = buf[buf.length - 1][i]; x.beginPath(); for (let k = 0; k < buf.length; k += every) { const v = clamp((buf[k][i] - mean) / 30, -2.6, 2.6); x.lineTo(x0 + k * step, y - v * row * .42); } x.stroke(); x.globalAlpha = 1; }
  if (!RM.matches) ewake();
}
const flip = (i) => { off.has(i) ? off.delete(i) : off.add(i); $('[data-back]').hidden = !off.size; if (RM.matches) { for (let k = 0; k < KEEP; k++) sample(); } try { navigator.vibrate && navigator.vibrate(12); } catch {} ewake(); };
let ed = null; ec.addEventListener('pointerdown', (e) => { ed = [e.clientX, e.clientY]; }); ec.addEventListener('pointerup', (e) => { if (!ed || Math.hypot(e.clientX - ed[0], e.clientY - ed[1]) > 10) return; const r = ec.getBoundingClientRect(); flip(clamp(Math.floor((e.clientY - r.top) / r.height * CH), 0, CH - 1)); });
ec.addEventListener('focus', () => { focused = true; }); ec.addEventListener('blur', () => { focused = false; }); ec.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { sel = (sel + d + CH) % CH; e.preventDefault(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(sel); } ewake(); });
$('[data-jaw]').addEventListener('click', () => { jaw = 420; if (RM.matches) for (let k = 0; k < WIN; k++) sample(); ewake(); }); $('[data-back]').addEventListener('click', () => { off.clear(); $('[data-back]').hidden = true; if (RM.matches) for (let k = 0; k < KEEP; k++) sample(); ewake(); });

/* ================= the file itself ================= */
const js = (v, p = '') => { if (Array.isArray(v) && (!v.length || typeof v[0] !== 'object' || v[0] === null)) return '[' + v.map((q) => JSON.stringify(q)).join(', ') + ']'; const n = p + '  '; if (Array.isArray(v)) return '[\n' + v.map((q) => n + js(q, n)).join(',\n') + '\n' + p + ']'; if (v && typeof v === 'object') { const k = Object.keys(v); return k.length ? '{\n' + k.map((q) => `${n}"${q}": ${js(v[q], n)}`).join(',\n') + '\n' + p + '}' : '{}'; } return JSON.stringify(v); };
const TEXT = js(FILE), pre = $('.paper pre'), file = $('.file'); TEXT.split(/("label": "[^"]*")/).forEach((s, i) => { if (i % 2) { const b = document.createElement('b'); b.textContent = s; pre.append(b); } else pre.append(s); });
$('.save').addEventListener('click', () => { const u = URL.createObjectURL(new Blob([TEXT], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `${FILE.id}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); });
const pageFile = () => { const r = file.getBoundingClientRect(), u = clamp(-r.top / Math.max(1, r.height - innerHeight)); pre.style.transform = `translate3d(0,${-u * Math.max(0, pre.offsetHeight - pre.parentNode.clientHeight)}px,0)`; };

/* ================= the room: hysteresis and dwell from the ambient controller's brief, one minute a second ================= */
const room = $('.room'), rc = $('canvas', room), rget = fitCanvas(rc, 2), MODE = ['Deep work', 'Light work', 'Winding down'], COL = [[214, 233, 241], [239, 230, 211], [214, 154, 98]], log = []; let you = 1, rm = 1, min = 0, since = -99, lastMove = -99, col = [...COL[1]], rr = 0, rl = 0, idle = 0; const rio = iv(room), rwake = () => { if (!rr && rio.on && !document.hidden) { rl = performance.now(); rr = requestAnimationFrame(rframe); } }; rio.f = rwake;
for (let i = -20; i <= 0; i += .25) log.push([i, 1, 1]); let saidR = '';
function rframe(t) {
  rr = 0; const dt = Math.min(.05, (t - rl) / 1000); rl = t; const run = idle < 7; if (run) { min += dt; idle += dt; if (you !== rm && min - since >= 2 && min - lastMove >= 5) { rm = you; lastMove = min; idle = 0; } if (you !== rm) idle = 0; log.push([min, you, rm]); while (log.length && log[0][0] < min - 21) log.shift(); }
  col = col.map((v, i) => v + (COL[rm][i] - v) * (RM.matches ? 1 : 1 - Math.exp(-dt * .9))); const c = `rgb(${col.map(Math.round).join(',')})`; room.style.backgroundColor = c; room.dataset.bar = `${c},#08262C`; if (rnode) rnode.f.frequency.setTargetAtTime([900, 520, 260][rm], rnode.c.currentTime, 1.4);
  let s; if (you === rm) s = lastMove > 0 && min - lastMove < 3 ? 'The room has come round to you.' : 'The room matches you.'; else { const a = 2 - (min - since), b = 5 - (min - lastMove); s = a > 0 ? `You have only just started ${MODE[you].toLowerCase()}. The room gives it two minutes.` : b > 0 ? 'The room moved a moment ago, so it is staying as it is for now.' : ''; } if (s && s !== saidR) { saidR = s; $('.rs').textContent = s; }
  const [x, w, h] = rget(); x.clearRect(0, 0, w, h); const X = (m) => w - (min - m) / 20 * w, line = (k, y0, wd, a) => { x.strokeStyle = '#08262C'; x.globalAlpha = a; x.lineWidth = wd; x.lineJoin = 'round'; x.beginPath(); let p = null; log.forEach((q) => { const y = y0 + q[k] * 19; if (p !== null && p !== y) x.lineTo(X(q[0]), p); x.lineTo(X(q[0]), y); p = y; }); x.lineTo(w, p); x.stroke(); x.globalAlpha = 1; }; font(x, 16, 600); x.fillStyle = '#08262C'; x.textBaseline = 'alphabetic'; x.fillText('You', 0, 16); line(1, 32, 1.8, .8); x.fillText('The room', 0, 100); line(2, 114, 5, 1);
  if (run || col.some((v, i) => Math.abs(v - COL[rm][i]) > .6)) rwake();
}
$$('.you button').forEach((b) => b.addEventListener('click', () => { const m = +b.dataset.m; $$('.you button').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (m !== you) { you = m; since = min; } idle = 0; rwake(); }));
let rnode = null; $('.hear').addEventListener('click', (e) => { const b = e.currentTarget; if (rnode) { const n = rnode; rnode = null; n.g.gain.setTargetAtTime(0, n.c.currentTime, .3); setTimeout(() => n.c.close(), 1500); b.textContent = 'Hear the room'; b.setAttribute('aria-pressed', 'false'); return; }
  try { const c = new (window.AudioContext || window.webkitAudioContext)(), n = c.sampleRate * 6, bf = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = bf.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } for (let i = 0; i < 4000; i++) { const u = i / 4000; d[i] = d[i] * u + d[n - 4000 + i] * (1 - u); } } const s = c.createBufferSource(); s.buffer = bf; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = [900, 520, 260][rm]; const g = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = .11; lg.gain.value = .11; g.gain.value = 0; g.gain.setTargetAtTime(.24, c.currentTime, .8); lf.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(c.destination); s.start(); lf.start(); rnode = { c, f, g }; b.textContent = 'Stop the sound'; b.setAttribute('aria-pressed', 'true'); } catch {} });
const hush = () => { if (rnode) rnode.c[document.hidden || !rio.on ? 'suspend' : 'resume'](); };

/* ================= the water comes up over what it will not say ================= */
let wet = 101; const nev = $('.never'), top2 = $('.b', nev); const rise = () => { const r = nev.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; const u = RM.matches ? 0 : clamp((innerHeight * .62 - r.top) / (r.height + innerHeight * .1)) ** 1.15, y = 100 - 112 * u; wet = y; const p = []; for (let i = 0; i <= 24; i++) p.push(`${(i / 24 * 100).toFixed(1)}% ${(y + Math.sin(i / 24 * 7 + u * 9) * .9 * Math.min(1, u * 8)).toFixed(2)}%`); top2.style.clipPath = `polygon(${p.join(',')},100% 101%,0 101%)`; };

/* ================= the bar reads what is under it ================= */
const bar = $('.bar'), secs = $$('[data-bar]'); let lastBar = ''; const barSet = () => { let c = '#071A20,#DDF1F4'; for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) c = s === nev && (34 - r.top) / r.height * 100 > wet ? '#4FC0D3,#04161B' : s.dataset.bar; } if (c === lastBar) return; lastBar = c; const i = c.lastIndexOf(','); bar.style.setProperty('--bg', c.slice(0, i)); bar.style.setProperty('--bk', c.slice(i + 1)); };

const all = () => { onScroll(); tideIn(); pageFile(); rise(); barSet(); };
addEventListener('scroll', all, { passive: true }); addEventListener('resize', () => { measure(); all(); cwake(); ewake(); rwake(); }); document.addEventListener('visibilitychange', () => { hush(); wake(); cwake(); ewake(); rwake(); }); rio.f = () => { rwake(); hush(); };
new ResizeObserver(() => { measure(); wake(); }).observe(cv); new ResizeObserver(cwake).observe(cc); new ResizeObserver(ewake).observe(ec); new ResizeObserver(rwake).observe(rc);
if (scrollY > 40 || location.hash) intro = 1; judge(); measure(); all(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); wake(); cwake(); ewake(); rwake(); });
const jump = () => { const s = at[location.hash.slice(1)]; if (s && s.id !== 'hero') { intro = 1; scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .72) * (rig.offsetHeight - innerHeight)); } }; addEventListener('hashchange', jump); jump();
