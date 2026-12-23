import { $, $$, clamp, lerp, sm, RM, through, inView, fitCanvas, chrome } from './lib.js';
import { createDeck, createScrub, sound, PEAKS, DUR } from './deck.js';
import { Cassette } from '../runout/app/cassette/index.js';
import { createReelDriver } from '../runout/app/cassette/reels-driver.js';
import { LABEL_SVG } from '../runout/app/stage-svg.js';
import { STATIONS } from '../runout/stations.js';
chrome();

/* ---------- turntable ---------- */
const hero = $('.hero'), now = $('.now'), playB = $('.play');
const deck = createDeck(hero, { onState(p) { hero.classList.toggle('live', p); now.hidden = !p; $('span', playB).textContent = p ? 'Stop' : 'Play the record'; if (p) radioOff(); } });
const scrub = createScrub($('.wave'), deck);
playB.addEventListener('click', () => { const was = deck.playing; deck.toggle(); if (!was && innerWidth < 700) $('.stage').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth', block: 'start' }); });
now.addEventListener('click', () => deck.stop());
setTimeout(() => { if (scrollY < 80) deck.nudge(); }, 1100);

/* ---------- progress bar > waveform > groove ---------- */
const coil = $('.coil'), ccv = $('canvas', coil), cget = fitCanvas(ccv, 2), caps = $$('.cap .c');
const N = 1200, T = 9, px = new Float32Array(N), py = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N);
const amp = Float32Array.from({ length: N }, (_, i) => { const a = PEAKS[Math.floor(i / N * PEAKS.length)], b = PEAKS[Math.min(PEAKS.length - 1, Math.floor((i + .5) / N * PEAKS.length))]; return Math.max(a, b) / 99; });
const label = new Image(); label.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LABEL_SVG);
let coilT = 0, hot = -1;
function drawCoil() {
  const [x, W, H] = cget(); x.clearRect(0, 0, W, H); const t = coilT, nar = W < 700;
  const wave = sm(.14, .34, t), k = sm(.44, .82, t), big = Math.min(nar ? W * .44 : H * .42, nar ? H * .3 : W * .27), r0 = 1, r1 = .36;
  let X = 0, Y = 0, h, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const total = Math.PI * 2 * T, L = 1 / N, spLen = total * (r0 + r1) / 2;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), th = u * total, r = lerp(r0, r1, u); h = k * (th - total * .0) ;
    const seg = lerp(L * spLen, r * total / N, k); px[i] = X; py[i] = Y; nx[i] = Math.sin(h); ny[i] = -Math.cos(h); X += Math.cos(h) * seg; Y += Math.sin(h) * seg;
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  const bw = x1 - x0, bh = y1 - y0, fit = Math.min(W * (nar ? .88 : .86) / bw, (big * 2) / Math.max(bh, 1e-6)), s = lerp(Math.min(fit, W * .88 / bw), big, sm(.97, 1, k)) ;
  const cx = lerp(W / 2, nar ? W / 2 : W * .66, sm(.3, 1, k)), cy = lerp(H * .42, nar ? H * .36 : H * .5, k), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const gap = big * (r0 - r1) / T, A = lerp(lerp(2.2, Math.min(H * .15, 120), wave), gap * .44, sm(0, .2, k)), min = lerp(2.2, .8, wave), done = clamp(deck.pos / DUR), cut = Math.floor((t < .36 && !deck.pos ? .31 : done) * (N - 1));
  if (k > .9) { const a = sm(.9, 1, k); x.globalAlpha = a; const g = x.createRadialGradient(cx, cy, big * .3, cx, cy, big * 1.07); g.addColorStop(0, '#0a0909'); g.addColorStop(1, '#0d0c0c'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, big * 1.07, 0, 7); x.fill(); x.strokeStyle = 'rgba(239,230,210,.16)'; x.lineWidth = 1.2; x.stroke(); if (label.complete && label.naturalWidth) { const q = big * .3; x.drawImage(label, cx - q, cy - q, q * 2, q * 2); } x.fillStyle = '#121010'; x.beginPath(); x.arc(cx, cy, big * .025, 0, 7); x.fill(); x.globalAlpha = 1; }
  for (let i = 0; i < N; i++) { px[i] = cx + (px[i] - mx) * s; py[i] = cy + (py[i] - my) * s; }
  const rib = (a, b, c) => { if (b <= a) return; x.beginPath(); for (let i = a; i <= b; i++) { const q = min + (A - min) * lerp(1, amp[i], wave); x.lineTo(px[i] + nx[i] * q, py[i] + ny[i] * q); } for (let i = b; i >= a; i--) { const q = min + (A - min) * lerp(1, amp[i], wave); x.lineTo(px[i] - nx[i] * q, py[i] - ny[i] * q); } x.closePath(); x.fillStyle = c; x.fill(); };
  rib(0, cut, '#E2592B'); rib(cut, N - 1, t < .2 ? `rgb(${lerp(94, 239, wave)} ${lerp(86, 230, wave)} ${lerp(74, 210, wave)})` : '#EFE6D2');
  const dot = lerp(9, 6, wave); x.fillStyle = hot >= 0 ? '#fff' : '#E2592B'; x.beginPath(); x.arc(px[cut], py[cut], dot, 0, 7); x.fill();
  ccv.style.cursor = t > .16 ? 'pointer' : '';
}
let cd0 = null;
ccv.addEventListener('pointerdown', (e) => { cd0 = [e.clientX, e.clientY]; });
ccv.addEventListener('pointerup', (e) => { if (!cd0 || Math.hypot(e.clientX - cd0[0], e.clientY - cd0[1]) > 12 || coilT < .16) return; const r = ccv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top; let b = -1, bd = 60 * 60; for (let i = 0; i < N; i++) { const d = (px[i] - X) ** 2 + (py[i] - Y) ** 2; if (d < bd) { bd = d; b = i; } } if (b >= 0) deck.play(b / (N - 1)); });

/* ---------- pinned phone ---------- */
const phone = $('.phone'), hold = $('.hold', phone), GR = ['#121010', '#11201a', '#1d1524', '#1b1a1a', '#1f1804'];
let step = -1, capI = -1;
const only = (list, i) => list.forEach((e, j) => e.classList.toggle('on', j === i));
const pics = $$('.dev img'), sides = $$('.side .c'), dots = $$('.dots li');

/* ---------- cassette bench ---------- */
const cass = $('.cass'), input = $('.name input'), sList = Cassette.styles(), drv = createReelDriver();
const wearOf = {}, cfg = { style: 'brass', text: { title: input.value, subtitle: '', note: '', side: 'A' }, pen: 'marker', wear: .12, gloss: .5, reelStandIns: true, progress: .22, noHits: true };
let tp = .22, tv = 0, tapeOn = false;
const bind = (h) => drv.bind(h, Cassette.style(h.cfg.style));
const tapeH = Cassette.mount(cass, cfg, { onRender: bind });
const setTape = (p) => { cfg.progress = tp; Object.assign(cfg, p); tapeH.update({ ...cfg }); };
input.addEventListener('input', () => setTape({ text: { ...cfg.text, title: input.value } }));
const pens = $('.pens');
pens.innerHTML = Object.entries(Cassette.PENS).map(([k, p]) => `<button type="button" data-p="${k}" aria-pressed="${k === cfg.pen}" style="font-family:${p.family.replace(/"/g, "'")}">${p.label}</button>`).join('');
pens.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', pens).forEach((o) => o.setAttribute('aria-pressed', o === b)); setTape({ pen: b.dataset.p }); });
const shells = $('.shells'), what = $('.what span');
const say = () => { const i = sList.findIndex((s) => s.id === cfg.style); what.textContent = `${sList[i].name}, shell ${i + 1} of ${sList.length}`; };
shells.innerHTML = sList.map((s) => `<button type="button" data-s="${s.id}" aria-label="${s.name}" aria-pressed="${s.id === cfg.style}"></button>`).join('');
const thumbs = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; thumbs.unobserve(e.target); e.target.innerHTML = Cassette.render({ style: e.target.dataset.s, text: { title: '', subtitle: '', note: '', side: 'A' }, pen: 'marker', wear: 0, gloss: .4, static: true, reelStandIns: true, progress: .3 }); }), { rootMargin: '200px 300px' });
$$('button', shells).forEach((b) => thumbs.observe(b));
shells.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('button', shells).forEach((o) => o.setAttribute('aria-pressed', o === b)); setTape({ style: b.dataset.s }); say(); if (!RM.matches) b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); });
say();
let wind = null;
cass.addEventListener('pointerdown', (e) => { const r = cass.getBoundingClientRect(), f = drv.family, sc = r.width / 808, x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc; const L = Math.hypot(x - f.m.left.x, y - f.m.left.y), R = Math.hypot(x - f.m.right.x, y - f.m.right.y), m = L < R ? f.m.left : f.m.right; if (Math.min(L, R) > 170) return; wind = { m, a: Math.atan2(y - m.y, x - m.x), acc: 0 }; cass.setPointerCapture(e.pointerId); });
cass.addEventListener('pointermove', (e) => { if (!wind) return; const r = cass.getBoundingClientRect(), sc = r.width / 808, a = Math.atan2((e.clientY - r.top) / sc - wind.m.y, (e.clientX - r.left) / sc - wind.m.x); let d = a - wind.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; wind.a = a; wind.acc += d; });
['pointerup', 'pointercancel'].forEach((n) => cass.addEventListener(n, () => { wind = null; }));
cass.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); tv = d * 9; } });
function tapeFrame(dt) {
  if (wind) { const t = -wind.acc / Math.max(.004, dt) / 4.4; wind.acc = 0; tv += (clamp(t, -14, 14) - tv) * Math.min(1, dt * 18); }
  else { const t = deck.playing ? deck.rate : 0; tv += (t - tv) * Math.min(1, dt * 2.6); if (Math.abs(tv) < .01) tv = 0; }
  if (tv) { const q = clamp(tp + tv * dt * .016); if (q === tp && !deck.playing) tv = 0; tp = q; }
  drv.frame(tp, tv, dt); cass.setAttribute('aria-valuenow', Math.round(tp * 100));
}

/* ---------- radio ---------- */
const radio = $('.radio'), rget = fitCanvas($('canvas', radio), 1), dial = $('.dial input'), scale = $('.scale'), set = $('.set'), hear = $('.hear');
const spot = STATIONS.map((_, i) => .07 + i * .172);
scale.innerHTML = STATIONS.map((s, i) => `<b style="left:${spot[i] * 100}%">${s.dial}</b>`).join('') + '<u></u>';
const mark = $('u', scale), nums = $$('b', scale); let near = -1, clear = 1, said = STATIONS.map(() => 0), R = null, shown = 1;
function tune() {
  const v = dial.value / 1000; let i = 0; spot.forEach((p, j) => { if (Math.abs(p - v) < Math.abs(spot[i] - v)) i = j; });
  clear = 1 - sm(.012, .068, Math.abs(spot[i] - v)); mark.style.left = v * 100 + '%'; set.style.setProperty('--n', clear.toFixed(3));
  if (i !== near) { near = i; const s = STATIONS[i], L = s.ids[said[i]++ % s.ids.length]; $('.fr', set).textContent = `${s.dial} / ${s.tag}`; $('h3', set).textContent = s.name; $('.line', set).innerHTML = L.map(([h, t]) => `<p><span>${h}:</span> ${t}</p>`).join(''); dial.setAttribute('aria-valuetext', s.name); }
  only(nums, clear > .5 ? i : -1); if (R) mix();
}
dial.addEventListener('input', tune);
dial.addEventListener('change', () => { const v = dial.value / 1000; if (Math.abs(spot[near] - v) < .05) { dial.value = Math.round(spot[near] * 1000); tune(); } });
function mix() { const t = sound.ctx.currentTime; R.noise.gain.setTargetAtTime(.1 * (1 - clear) + .006, t, .04); R.song.gain.setTargetAtTime(.75 * clear * clear, t, .06); }
function radioOff() { if (!R) return; const r = R; R = null; r.all.gain.setTargetAtTime(0, sound.ctx.currentTime, .05); setTimeout(() => { r.a.stop(); r.b.stop(); r.all.disconnect(); }, 400); hear.textContent = 'Turn the sound on'; hear.setAttribute('aria-pressed', 'false'); }
hear.addEventListener('click', () => {
  if (R) return radioOff(); deck.stop(); hear.textContent = 'Turn the sound off'; hear.setAttribute('aria-pressed', 'true');
  sound.load().then(() => {
    const c = sound.ctx, all = c.createGain(), noise = c.createGain(), song = c.createGain(), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); let q = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; q = q * .86 + w * .14; d[i] = q * 2.4 + (Math.random() < .0004 ? w * .8 : 0); }
    const a = c.createBufferSource(), b = c.createBufferSource(); a.buffer = nb; a.loop = true; b.buffer = sound.fwd; b.loop = true; hp.type = 'highpass'; hp.frequency.value = 280; lp.type = 'lowpass'; lp.frequency.value = 3400; noise.gain.value = song.gain.value = 0;
    a.connect(noise).connect(all); b.connect(hp).connect(lp).connect(song).connect(all); const an = c.createAnalyser(); an.fftSize = 128; song.connect(an); all.connect(c.destination); a.start(); b.start(0, 5); R = { an, all, noise, song, a, b }; mix();
  }).catch(() => radioOff());
});
tune();
function snow(t) {
  shown += (clear - shown) * .2; const [x, W, H] = rget(); x.clearRect(0, 0, W, H);
  // a mast sending rings: whole when the needle sits on a station, torn between stations
  const nar = W < 700, cx = W * (nar ? .86 : .77), cy = H * (nar ? .3 : .37), G = nar ? 34 : 58, R0 = Math.hypot(W, H) * .62, T = RM.matches ? 0 : t / 1000, lvl = R ? .5 + sound.vals[2] : .5, tear = 1 - shown;
  if (R) { R.an.getByteFrequencyData(sound.bins); sound.vals[2] += (sound.bins[2] / 255 - sound.vals[2]) * .4; }
  for (let k = 0; k < Math.ceil(R0 / G); k++) { const r = (k + (T * .42 % 1)) * G; const a = Math.max(0, 1 - r / R0) ** 1.7 * Math.min(1, r / 30) * (nar ? .34 : .62) * (.35 + .65 * shown);
    x.strokeStyle = `rgba(255,${180 + 40 * shown | 0},${104 + 30 * shown | 0},${a.toFixed(3)})`; x.lineWidth = 1.2 + lvl * 1.5 * shown; x.beginPath(); let on = false;
    for (let q = 0; q <= 120; q++) { const th = q / 120 * Math.PI * 2, w = Math.sin(th * 7 + k * 2.1 + T * 5) * Math.sin(th * 3 - k + T * 3), rr = r + w * tear * G * .42, cutq = Math.sin(th * 13 + k * 5.7 + Math.floor(T * 9)) > 1.15 - tear * 1.1; if (cutq) { on = false; continue; } const X = cx + Math.cos(th) * rr, Y = cy + Math.sin(th) * rr; on ? x.lineTo(X, Y) : x.moveTo(X, Y); on = true; } x.stroke(); }
  x.fillStyle = '#ffd9a0'; x.beginPath(); x.arc(cx, cy, 5 + lvl * 3 * shown, 0, 7); x.fill();
  const n = Math.round((1 - shown) * Math.min(1100, W)); x.fillStyle = 'rgba(255,190,120,.75)';
  for (let i = 0; i < n; i++) x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1.2);
}

/* ---------- one loop ---------- */
let last = performance.now(), cKey = '';
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) { deck.step(0, t); return; }
  deck.step(dt, t); scrub();
  if (inView(coil)) { coilT = through(coil); if (RM.matches) coilT = coilT < .3 ? 0 : coilT < .6 ? .4 : 1; const i = coilT < .16 ? 0 : coilT < .52 ? 1 : 2; if (i !== capI) only(caps, capI = i); const k = coilT.toFixed(4) + deck.pos.toFixed(3) + ccv.width + ccv.height + label.complete; if (k !== cKey) { cKey = k; drawCoil(); } }
  if (inView(phone)) { const i = Math.min(4, Math.floor(through(phone) * 5)); if (i !== step) { step = i; only(pics, i); only(sides, i); only(dots, i); hold.style.backgroundColor = GR[i]; } }
  if (inView(cass, 40)) tapeFrame(dt);
  if (inView(radio)) { snow(t); }
}
only(caps, 0); only(pics, 0); only(sides, 0); only(dots, 0);
requestAnimationFrame(frame);
