import { V, mm, T4, RY, RZ, viewer, loop, RM, audio } from './gl3.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), D = 9, CY = .05, RING = .061;
const cv = $('canvas'), pin = $('.pin'), tags = $('.tags'), btn = $('.draw'), sc = $('.score'), say = $('.say');
let R, bow, arrow, target, rod, S = { pull: 0, aim: [.1, .28], hand: 0, fly: null, stuck: [], pts: [], cam: 0, apart: 0, apartT: 0, yaw: .5, pitch: .08, t: 0, showT: 0, sport: 'archery', hint: 1 };
const snd = (f, d, g, type = 'triangle', to) => { const a = audio(); if (!a) return; const o = a.createOscillator(), q = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, a.currentTime); if (to) o.frequency.exponentialRampToValueAtTime(to, a.currentTime + d); q.gain.setValueAtTime(g, a.currentTime); q.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.connect(q).connect(a.destination); o.start(); o.stop(a.currentTime + d); };
const thud = () => { const a = audio(); if (!a) return; const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * .16, a.sampleRate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.length * 9); n.buffer = b; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = a.createGain(); g.gain.value = .9; n.connect(f).connect(g).connect(a.destination); n.start(); try { navigator.vibrate && navigator.vibrate(18); } catch {} };

/* ---- shooting ---- */
const sway = () => { const h = S.hand, k = RM.matches ? .2 : 1, a = (.018 + Math.min(.14, h * h * .012)) * k; return [Math.sin(S.t * 1.7) * a + Math.sin(S.t * 3.9) * a * .35, Math.cos(S.t * 1.3) * a + Math.sin(S.t * 4.7) * a * .3]; };
const point = () => { const w = sway(); return [CY + S.aim[1] + w[1], S.aim[0] + w[0]]; };   // height, sideways
const bowM = (p) => mm(RY(Math.atan2(-p[1], D)), RZ(Math.atan2(p[0] - CY, D)));
const press = () => { if (S.fly || S.apartT || S.sport !== 'archery') return; if (S.pts.length >= 3 || S.showT > 0 && S.pts.length >= 3) { S.pts = []; S.stuck = []; paint(); } S.showT = 0; S.held = 1; S.hand = 0; S.hint = 0; audio(); snd(150, .5, .05, 'sawtooth', 210); btn.classList.add('on'); };
const loose = () => { if (!S.held) return; S.held = 0; btn.classList.remove('on'); if (S.pull < .55) { return; } const p = point(); S.fly = { p, t: 0, m: bowM(p) }; snd(196, .3, .2, 'triangle', 90); };
function land(p) {
  const r = Math.hypot(p[0] - CY, p[1]), n = r > RING * 10 ? 0 : 10 - Math.floor(r / RING), dir = V.norm([D, p[0] - CY, p[1]]); thud();
  S.stuck.push(mm(T4(V.add([D - .11, p[0], p[1]], V.mul(dir, -.27))), mm(RY(Math.atan2(-dir[2], dir[0])), RZ(Math.asin(dir[1]) - .02)))); S.pts.push(r < RING / 2 ? 'X' : n || 'M'); S.showT = 2.1; paint();
}
const val = (v) => v === 'X' ? 10 : v === 'M' ? 0 : v;
function paint() { sc.innerHTML = [0, 1, 2].map((i) => `<b class="${S.pts[i] === undefined ? 'no' : ''}">${S.pts[i] ?? '·'}</b>`).join('') + `<span>${S.pts.reduce((a, v) => a + val(v), 0)}<i> / 30</i></span>`; say.textContent = S.apartT ? 'Drag to turn it.' : S.pts.length >= 3 ? 'That end is kept. Hold to start another.' : S.pts.length ? 'Hold to draw, let go to loose.' : ''; }
let dr = null;
const mv = (e) => { if (!dr) return; const x = e.clientX - dr.x, y = e.clientY - dr.y; dr.x = e.clientX; dr.y = e.clientY; if (S.apartT) { S.yaw -= x * .008; S.pitch = clamp(S.pitch + y * .006, -.9, .9); } else if (S.held) { const k = 1.3 / Math.min(innerWidth, innerHeight); S.aim[0] = clamp(S.aim[0] + x * k, -.75, .75); S.aim[1] = clamp(S.aim[1] - y * k, -.6, .75); } };
[btn, cv].forEach((el) => { el.addEventListener('pointerdown', (e) => { if (e.button) return; if (el === cv && e.pointerType === 'touch' && !S.apartT) return; dr = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch {} if (!S.apartT) press(); }); el.addEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { dr = null; loose(); })); });
btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } const d = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, .03], ArrowDown: [0, -.03] }[e.key]; if (d) { e.preventDefault(); S.aim[0] += d[0]; S.aim[1] += d[1]; } });
btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') loose(); }); btn.addEventListener('contextmenu', (e) => e.preventDefault()); cv.addEventListener('contextmenu', (e) => e.preventDefault());
const apart = $('.apart'); apart.addEventListener('click', () => { S.apartT = S.apartT ? 0 : 1; S.held = 0; S.fly = null; apart.textContent = S.apartT ? 'Put it back together' : 'Take the bow apart'; apart.setAttribute('aria-pressed', !!S.apartT); btn.hidden = !!S.apartT; sc.style.visibility = S.apartT ? 'hidden' : ''; cv.style.touchAction = S.apartT ? 'none' : 'pan-y'; paint(); });

const lineM = (a, b, r) => { const d = V.sub(b, a), l = Math.hypot(...d), x = V.mul(d, 1 / l), y = V.norm(V.cross(Math.abs(x[2]) > .9 ? [0, 1, 0] : [0, 0, 1], x)), z = V.cross(x, y); return new Float32Array([d[0], d[1], d[2], 0, y[0] * r, y[1] * r, y[2] * r, 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0], a[1], a[2], 1]); };
const CAM = { rest: [[-1.75, .34, 1.0], [1.5, -.01, .02], .74], aim: [[-1.35, .17, .2], [D, .02, .0], .30], hit: [[D - 2.7, .3, 1.05], [D, .02, 0], .62] };
const cam = [CAM.rest[0].slice(), CAM.rest[1].slice(), CAM.rest[2]];
function frame(dt, t) {
  if (S.sport !== 'archery' || !R) return; S.t += dt; const nar = innerWidth < 620;
  S.pull += ((S.held ? 1 : 0) - S.pull) * (S.held ? Math.min(1, dt * 3.4) : Math.min(1, dt * 26)); if (S.held && S.pull > .8) S.hand += dt; S.apart += (S.apartT - S.apart) * Math.min(1, dt * 5);
  if (S.fly) { S.fly.t += dt / .42; if (S.fly.t >= 1) { const p = S.fly.p; S.fly = null; land(p); } } else if (S.showT > 0) S.showT -= dt;
  const mode = S.apartT ? null : S.fly && S.fly.t > .12 || S.showT > 0 ? 'hit' : S.held ? 'aim' : 'rest';
  let c = CAM[mode] || CAM.rest; if (S.apartT) { const r = nar ? 4.1 : 2.75; c = [[.28 + Math.sin(S.yaw) * Math.cos(S.pitch) * r, .02 + Math.sin(S.pitch) * r, Math.cos(S.yaw) * Math.cos(S.pitch) * r], [.28, .02, 0], .74]; } else if (nar && mode === 'rest') c = [[-1.95, .36, 1.05], [1.4, -.02, -.02], .92];
  const k = RM.matches ? 1 : 1 - Math.exp(-dt * (mode === 'hit' ? 7 : S.apartT ? 9 : 4.6)); cam[0] = V.mix(cam[0], c[0], k); cam[1] = V.mix(cam[1], c[1], k); cam[2] += (c[2] - cam[2]) * k;
  const as = cv.clientWidth / Math.max(1, cv.clientHeight), fov = as < 1 ? 2 * Math.atan(Math.tan(cam[2] / 2) / Math.max(.62, as) * .9) : cam[2];
  R.begin(cam[0], cam[1], fov, .05, 60, .0012, [.035, .045, .035]);
  const p = point(), B = S.apart > .01 ? RY(0) : S.fly ? S.fly.m : bowM(p), bend = S.pull * .1 * (1 - S.apart), nock = [-.24 - S.pull * .43, .048, 0];
  for (const q of bow.parts) { if (q.x.id === 'string' && S.pull > .02) continue; const off = V.mul(q.x.explode || [0, 0, 0], S.apart * 1.5); R.draw(q, mm(B, T4(off)), { bend: q.x.id === 'limbs' ? bend : 0 }); }
  if (S.pull > .02) [1, -1].forEach((s) => R.draw(rod, mm(B, lineM([-.232 - bend, s * (.838 - bend * .42), 0], nock, .0021)), { base: [.49, .54, .41], rough: .7 }));
  if (S.apart < .5) {
    const am = S.fly ? mm(T4(V.mix(mm(S.fly.m, T4([.151, .055, .012])).slice(12, 15), [D - .3, S.fly.p[0], S.fly.p[1]], S.fly.t)), S.fly.m) : S.showT > 0 ? null : mm(B, T4([nock[0] + .391, .055, .012]));
    if (am) arrow.parts.forEach((q) => R.draw(q, am));
  }
  if (S.apart < .9) { const TM = mm(T4([D, CY - .70, 0]), RY(-Math.PI / 2)); target.parts.forEach((q) => R.draw(q, TM)); S.stuck.forEach((m) => arrow.parts.forEach((q) => R.draw(q, m))); }
  const on = S.held && S.pull > .5; pin.style.opacity = on ? 1 : 0; if (on) { const s = R.project([D, p[0], p[1]]); pin.style.transform = `translate(${s[0]}px,${s[1]}px)`; }
  tags.style.opacity = clamp(S.apart * 2 - 1); if (S.apart > .4) $$('b', tags).forEach((e, i) => { const h = PT[i], s = R.project(V.add(h.hotspot, V.mul(h.explode, S.apart * 1.5))); e.style.transform = `translate(${s[0]}px,${s[1]}px)`; e.classList.toggle('l', s[0] > cv.clientWidth * .62); });
}
let PT = [];
(async () => { try { R = viewer(cv); [bow, arrow, target] = await Promise.all(['recurve', 'arrow', 'target'].map((k) => R.model(window.GLB[k]))); rod = R.rod(); window.GLB = null; const seen = {}; PT = bow.parts.map((q) => q.x).filter((x) => x.id && !seen[x.id] && (seen[x.id] = 1)); tags.innerHTML = PT.map((x) => `<b><i></i>${x.title}</b>`).join(''); paint(); loop(frame); document.body.classList.add('ok'); } catch (e) { console.error(e); $('.fail').hidden = false; } })();

/* ---- the other sports: the app's own screens, by the app's own rules ---- */
const W = { Sabre: ['Head, torso and arms', 'Right of way'], Foil: ['Torso', 'Right of way'], Épée: ['Whole body', 'First valid touch'] };
const F = { w: 'Sabre', l: 0, r: 0, live: 0, log: [] };
const speak = (s) => { try { const u = new SpeechSynthesisUtterance(s); u.lang = 'fr-FR'; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };
function fence() {
  $('.fence').innerHTML = `<div class="pick">${Object.keys(W).map((k) => `<button data-w="${k}" aria-pressed="${k === F.w}">${k}</button>`).join('')}</div><p class="rule"><span>Target</span> ${W[F.w][0]}<br><span>Priority</span> ${W[F.w][1]}</p><div class="bout"><button data-pt="l" ${F.live ? '' : 'disabled'} aria-label="Point, left fencer"><b>${F.l}</b><span>Left</span></button><em>${F.live ? 'Allez' : F.log.length ? F.log[F.log.length - 1] : 'Prêt'}</em><button data-pt="r" ${F.live ? '' : 'disabled'} aria-label="Point, right fencer"><b>${F.r}</b><span>Right</span></button></div><div class="calls"><button data-c="Prêt">Prêt</button><button data-c="Allez" class="big">Allez</button><button data-c="Halte">Halte</button><button data-c="undo">Undo</button></div>`;
}
$('.fence').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.w) { Object.assign(F, { w: d.w, l: 0, r: 0, live: 0, log: [] }); } else if (d.pt) { F[d.pt]++; F.live = 0; F.log.push(d.pt === 'l' ? 'Point, left' : 'Point, right'); speak(d.pt === 'l' ? 'Touche à gauche' : 'Touche à droite'); snd(d.pt === 'l' ? 660 : 880, .35, .15); } else if (d.c === 'undo') { const l = F.log.filter((x) => /^Point/.test(x)).pop(); if (l) { F.log.splice(F.log.lastIndexOf(l), 1); F[/left/.test(l) ? 'l' : 'r']--; F.live = 0; } } else if (d.c) { F.live = d.c === 'Allez' ? 1 : 0; F.log.push(d.c); speak(d.c); } fence(); });
fence();
const J = {
  climb: { t: 'One move at a time.', f: [['V4', '6B', 'V2', '7A', 'HVS'], ['on a slab', 'on a vertical wall', 'on an overhang', 'on a roof'], ['topped', 'zone reached', 'fell before the zone', 'stopped'], ['first try', '2 attempts', '3 attempts', '5 attempts', '8 attempts']], mk: (v) => `${v[0]}, ${v[1]}, ${v[2]}, ${v[3]}`, n: 'V, Font and UK grades are kept as you write them, never converted.', log: ['6B, on a slab, topped, 3 attempts'], done: 'Save the problem' },
  muay: { t: 'Find your rhythm.', f: [['Pads', 'Heavy bag', 'Shadowboxing', 'Technique', 'Sparring'], ['5 rounds', '3 rounds', '8 rounds', '10 rounds'], ['of 3:00', 'of 2:00', 'of 5:00'], ['60 s rest', '30 s rest', '90 s rest'], ['effort 7', 'effort 8', 'effort 9', 'effort 5', 'effort 6']], mk: (v) => `${v[0]}, ${v[1]} ${v[2]}, ${v[3]}, ${v[4]}`, n: 'Rounds, focus and how the work felt.', log: ['Heavy bag, 3 rounds of 3:00, 60 s rest, effort 6'], done: 'Save the session' }
};
Object.entries(J).forEach(([k, j]) => { const el = $('.' + k); j.i = j.f.map(() => 0); const draw = () => { el.innerHTML = `<h3>${j.t}</h3><p class="line">${j.f.map((o, i) => `<button data-i="${i}">${o[j.i[i]]}</button>`).join(' ')}</p><div class="calls"><button class="big" data-save>${j.done}</button></div><ul>${j.log.slice(-3).reverse().map((x) => `<li>${x}</li>`).join('')}</ul><p class="note">${j.n}</p>`; }; el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { const i = +b.dataset.i; j.i[i] = (j.i[i] + 1) % j.f[i].length; snd(520 + i * 60, .08, .08); } else { j.log.push(j.mk(j.f.map((o, i) => o[j.i[i]]))); snd(740, .22, .12); } draw(); }); draw(); });
$('.sports').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.sport = b.dataset.s; document.body.dataset.s = S.sport; $$('.sports button').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
