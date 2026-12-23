// The Runout turntable, running on the page. Geometry, arm, spiral and dot display are the app's own modules (runout/app).
import { C, RDISC, SLOT, TRAVEL, thG, thS } from '../runout/app/geometry.js';
import { M, makeTables, makeEnv, playIndex, highlightRange, highlightAlpha, AMP, computePeaks } from '../runout/app/spiral.js';
import { DiscPainter } from '../runout/app/disc-draw.js';
import { armPose } from '../runout/app/arm.js';
import { topSvgInner, LABEL_SVG } from '../runout/app/stage-svg.js';
import { PEAKS, DUR } from '../runout/peaks.js';
import { clamp, lerp, RM, fitCanvas, inView } from './lib.js';

export { PEAKS, DUR };
const BUMP_STEP = 20, BASE = 4.6;
const TAU = Math.PI * 2;
// The page turns the record clockwise, as a real one does (the app's spiral currently winds the other way).
const phi = (s) => thS(s) + thG(s);
const HI = Array.from({ length: 33 }, (_, i) => `rgba(255,236,205,${(i / 32 * .55).toFixed(3)})`);
const svgImg = (s) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return i; };

/* ---------- sound ---------- */
export const sound = {
  ctx: null, ready: null, fwd: null, rev: null, src: null, dir: 0, srcPos: 0, out: null, an: null, bins: new Uint8Array(64), vals: new Float32Array(13),
  load() {
    if (this.ready) { this.ctx && this.ctx.resume(); return this.ready; }
    const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    // A phone only lets sound start once the finger lifts, so ask again on every kind of press until it runs.
    const go = () => { const c = this.ctx; if (c.state !== 'running') c.resume().catch(() => {}); else ev.forEach((n) => removeEventListener(n, go, true)); }, ev = ['pointerup', 'touchend', 'mouseup', 'click', 'keydown']; ev.forEach((n) => addEventListener(n, go, true));
    this.out = this.ctx.createGain(); this.out.gain.value = 0;
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = .72;
    this.out.connect(this.an); this.an.connect(this.ctx.destination);
    this.ctx.resume();
    return this.ready = new Promise((ok, no) => { if (window.GROOVE) return ok(); const s = document.createElement('script'); s.src = window.GROOVE_SRC || 'groove.js'; s.onload = ok; s.onerror = no; document.head.append(s); })
      .then(() => { const b = atob(window.GROOVE), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); window.GROOVE = null; return new Promise((ok, no) => this.ctx.decodeAudioData(u.buffer, ok, no)); })
      .then((f) => { this.fwd = f; const r = this.ctx.createBuffer(f.numberOfChannels, f.length, f.sampleRate); for (let c = 0; c < f.numberOfChannels; c++) { const a = f.getChannelData(c), o = r.getChannelData(c), n = a.length; for (let i = 0; i < n; i++) o[i] = a[n - 1 - i]; } this.rev = r; });
  },
  /** true when the page has asked for sound and the browser is holding it back */
  get held() { return !!this.ctx && this.ctx.state !== 'running'; },
  stop() { if (this.src) { try { this.src.stop(this.ctx.currentTime + .03); } catch {} this.src = null; this.dir = 0; } },
  /** once per frame: rate is the platter's speed (1 = 33 rpm), negative plays backwards */
  frame(pos, rate, dt, on) {
    if (!this.fwd) return;
    const t = this.ctx.currentTime, a = Math.abs(rate);
    if (!on || a < .025) { this.out.gain.setTargetAtTime(0, t, .012); if (a < .025 && this.src && !on) this.stop(); this.srcPos += rate * dt; return; }
    const d = rate > 0 ? 1 : -1;
    if (!this.src || d !== this.dir || Math.abs(this.srcPos - pos) > .07) {
      this.stop();
      const s = this.ctx.createBufferSource(); s.buffer = d > 0 ? this.fwd : this.rev; s.playbackRate.value = a; s.connect(this.out);
      s.start(0, clamp(d > 0 ? pos : DUR - pos, 0, s.buffer.duration - .01)); this.src = s; this.dir = d; this.srcPos = pos;
    }
    this.src.playbackRate.setTargetAtTime(a, t, .012); this.srcPos += rate * dt;
    this.out.gain.setTargetAtTime(.9 * Math.min(1, a * 3), t, .012);
  },
  eq() { if (!this.an) return null; this.an.getByteFrequencyData(this.bins); const B = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 19, 24, 29]; for (let i = 0; i < 13; i++) this.vals[i] = this.bins[B[i]] / 255; return this.vals; }
};

/* ---------- drawing ---------- */
class Painter extends DiscPainter {
  constructor() {
    super();
    const T = this.tables; for (let i = 0; i < T.n; i++) T.sU[i] = -T.sU[i];
    for (let i = 0; i < M; i++) { const v = PEAKS[Math.min(PEAKS.length - 1, Math.floor(i / M * PEAKS.length))] / 99; const j = .72 + .28 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); this.env.hi[i] = v * j; this.env.lo[i] = -v * (1.72 - j); }
  }
  /** the real groove, once the tune is decoded: loudest and quietest sample per point (the app's own computePeaks) */
  cut(buf) { const a = buf.getChannelData(0), b = buf.numberOfChannels > 1 ? buf.getChannelData(1) : a; computePeaks(this.env, (i) => (a[i] + b[i]) * .5, Math.min(a.length, Math.round(DUR * buf.sampleRate))); this.real = true; }
  /** as the app's fillRibbon, with a taller resting groove so the whole song can be read from a distance */
  lay(s, wv, rot) {
    const { rU, cU, sU, n } = this.tables, p = this.pts, e = this.env, c0 = Math.cos(rot), s0 = Math.sin(rot);
    for (let i = 0; i < n; i++) { const d = (i / (n - 1) - s) / AMP.width, a = BASE + (AMP.peak - BASE) * Math.exp(-d * d) * wv, c = cU[i] * c0 - sU[i] * s0, q = sU[i] * c0 + cU[i] * s0, o = rU[i] + e.hi[i] * a + .5, l = rU[i] + e.lo[i] * a - .5, k = 4 * i; p[k] = C.x + o * c; p[k + 1] = C.y + o * q; p[k + 2] = C.x + l * c; p[k + 3] = C.y + l * q; }
  }
  disc(ctx, s, wv, rot) {
    const g = this._grads(ctx);
    const circ = (r) => { ctx.beginPath(); ctx.arc(C.x, C.y, r, 0, TAU); };
    circ(RDISC); ctx.fillStyle = g.body; ctx.fill(); if (g.cone) { ctx.fillStyle = g.cone; ctx.fill(); }
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.13)'; circ(RDISC - 1.5); ctx.stroke();
    this.lay(s, wv, rot);
    const iS = playIndex(s);
    this._ribbon(ctx, 0, iS, 'rgba(226,89,43,.72)'); this._ribbon(ctx, iS, M - 1, 'rgba(216,208,194,.86)');
    const [a0, a1] = highlightRange(iS);
    for (let j = a0; j < a1; j += BUMP_STEP) { const j1 = Math.min(a1, j + BUMP_STEP), al = highlightAlpha((j + j1) / 2 / (M - 1), s, wv); if (al > .01) this._ribbon(ctx, j, j1, HI[Math.min(32, Math.round(al / .55 * 32))]); }
    circ(226); ctx.fillStyle = '#0b0b0c'; ctx.fill();
    ctx.save(); ctx.translate(C.x, C.y); ctx.rotate(rot); if (this.label && this.label.complete && this.label.naturalWidth) ctx.drawImage(this.label, -217, -217, 434, 434); ctx.restore();
    circ(17); ctx.fillStyle = g.spindle; ctx.fill();
  }
}

/* ---------- the machine ---------- */
export function createDeck(root, { onState, room } = {}) {
  const stage = root.querySelector('.stage'), cv = stage.querySelector('canvas'), svg = stage.querySelector('svg');
  const get = fitCanvas(cv, innerWidth < 700 ? 2 : 1.75), P = new Painter();
  P.label = svgImg(LABEL_SVG);
  const src = topSvgInner(), defs = src.match(/<defs>[\s\S]*?<\/defs>/)[0];
  const part = (vb, w, h, body) => svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${defs}${body}</svg>`);
  const cut = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i)); };
  const armI = part('-56 -56 618 112', 1236, 224, cut('<g id="tt-bar">', '</g></g>\n\n<!-- finger') );
  const slotI = part('833 34 614 92', 1228, 184, cut('<g id="tt-housing">', '</g>') + '</g>');
  const dimI = part('-26 -26 52 52', 156, 156, '<g>' + cut('<circle r="22"', '<circle id="tt-grabHit"') + '</g>');

  const D = { pos: 0, r: 0, d: 0, dT: 0, motor: false, speed: 1, hand: null, scrub: null, wv: 0, nudge: 0, playing: false, still: phi(0) };
  let Mx = [1, 0, 0, 1, 0, 0], portrait = false, inv = null, lastKey = '';

  function layout(w, h) {
    portrait = innerWidth < 700;
    if (portrait) { const s = w / 561; Mx = [0, s, -s, 0, w / 2 + s * 265.5, -s * 222.5]; }
    else if (room) { const [t, b] = room(w, h), s = Math.min(w / 1241, (h - t - b) / 561); Mx = [s, 0, 0, s, w - s * 1463.5, h - b - s * 546]; }
    else { const s = Math.min(w / 1241, (h - Math.min(230, h * .3)) / 561); Mx = [s, 0, 0, s, w - s * 1463.5, h - s * 546]; }
    const k = `${Mx.map((v) => v.toFixed(4))}`; if (k === lastKey) return; lastKey = k;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.querySelector('.map').setAttribute('transform', `matrix(${Mx.join(' ')})`);
    svg.querySelectorAll('.key').forEach((g) => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y})${portrait ? ' rotate(-90)' : ''}`));
    const det = Mx[0] * Mx[3] - Mx[1] * Mx[2]; inv = [Mx[3] / det, -Mx[1] / det, -Mx[2] / det, Mx[0] / det];
    root.style.setProperty('--sx', (portrait ? 0 : Mx[0] * SLOT.x + Mx[4]) + 'px'); root.style.setProperty('--st', (portrait ? 0 : Mx[3] * -15 + Mx[5]) + 'px');
  }
  const toStage = (e) => { const r = stage.getBoundingClientRect(), x = e.clientX - r.left - Mx[4], y = e.clientY - r.top - Mx[5]; return { x: inv[0] * x + inv[2] * y, y: inv[1] * x + inv[3] * y }; };

  /* keys */
  const setSpeed = (v) => { D.speed = clamp(v, .5, 2.6); svg.querySelectorAll('[data-rpm]').forEach((g) => { const on = Math.abs(+g.dataset.rpm / 33.333 - D.speed) < .02; g.classList.toggle('on', on); g.setAttribute('aria-pressed', on); }); };
  const press = (k) => { if (k === 'play') api.toggle(); else if (k === '-') setSpeed(D.speed - .04); else if (k === '+') setSpeed(D.speed + .04); else setSpeed(+k / 33.333); };
  svg.querySelectorAll('.key').forEach((g) => { const go = () => press(g.dataset.k); g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });

  /* hand on the record */
  const plat = svg.querySelector('.plat'), grab = svg.querySelector('.grab');
  const ang = (p) => Math.atan2(p.y - C.y, p.x - C.x);
  const hold = (el, start, move, end) => {
    let id = null;
    el.addEventListener('pointerdown', (e) => { if (id !== null || (e.button || 0)) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} start(toStage(e)); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(toStage(e)); });
    const up = (e) => { if (e.pointerId === id) { id = null; end(); } }; ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el.addEventListener(n, up));
  };
  const wake = () => { sound.load().catch(() => {}); if (D.pos >= DUR - .02) D.pos = 0; D.dT = 1; D.nudge = 0; };
  hold(plat, (p) => { wake(); D.hand = { a: ang(p), acc: 0, v: 0 }; root.classList.add('held'); }, (p) => { const h = D.hand; if (!h) return; const a = ang(p); let da = a - h.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; h.a = a; h.acc += da; D.still += da; }, () => { D.hand = null; root.classList.remove('held'); });
  let arm = null;
  hold(grab, (p) => { wake(); arm = { p: p.x, s: D.pos / DUR }; }, (p) => { if (!arm) return; D.pos = clamp(arm.s + (arm.p - p.x) / TRAVEL) * DUR; sound.stop(); }, () => { arm = null; });
  grab.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); wake(); D.pos = clamp(D.pos / DUR + d * .04) * DUR; sound.stop(); });

  const dphi = (s) => { const h = .001, a = Math.max(0, s - h), b = Math.min(1, s + h); return (phi(b) - phi(a)) / (b - a); };

  const api = {
    get pos() { return D.pos; }, get rate() { return D.r; }, get playing() { return D.playing; },
    play(at) { sound.load().catch(() => {}); if (at !== undefined) { D.pos = clamp(at) * DUR; sound.stop(); } else if (D.pos >= DUR - .05) D.pos = 0; D.nudge = 0; D.dT = 1; D.motor = true; },
    stop() { D.motor = false; }, toggle() { D.motor ? api.stop() : api.play(); },
    /** drag along the song: you hear it go by, forwards or backwards */
    scrub(u) { if (u === null) { D.scrub = null; return; } if (D.scrub === null) { sound.load().catch(() => {}); D.nudge = 0; D.dT = 1; if (Math.abs(u * DUR - D.pos) > 1.2) { D.pos = clamp(u) * DUR; sound.stop(); } } D.scrub = clamp(u) * DUR; },
    nudge() { if (!RM.matches && !D.dT) D.nudge = 1; },
    step(dt, now) {
      D.d = RM.matches ? D.dT : clamp(D.d + Math.sign(D.dT - D.d) * dt / 1.05);
      if (sound.fwd && !P.real) P.cut(sound.fwd);
      if (!D.dT && D.d === 0 && D.pos >= DUR - .01) D.pos = 0;
      const down = D.d > .985 && !!sound.fwd;
      if (D.scrub !== null) {
        const to = D.pos + (D.scrub - D.pos) * (1 - Math.exp(-dt / .07)), v = (to - D.pos) / Math.max(.004, dt); D.r += (clamp(v, -6, 6) - D.r) * .5; D.pos = to; if (Math.abs(v) > 6) sound.srcPos = to;
      } else if (D.hand) {
        const ds = D.hand.acc / dphi(D.pos / DUR); D.hand.acc = 0; const to = clamp(D.pos / DUR + ds) * DUR, v = (to - D.pos) / Math.max(.004, dt);
        D.hand.v += (v - D.hand.v) * (1 - Math.exp(-dt / .028)); D.r = clamp(D.hand.v, -7, 7); D.pos = to;
      } else {
        const t = D.motor && down && !arm ? D.speed : 0; D.r += (t - D.r) * (1 - Math.exp(-dt / (t ? .2 : .3))); if (Math.abs(D.r) < .002 && !t) D.r = 0;
        D.pos = clamp(D.pos + D.r * dt, 0, DUR);
        if (D.pos >= DUR && D.motor) { D.motor = false; D.dT = 0; D.r = 0; }
      }
      sound.frame(D.pos, D.r, dt, down && !document.hidden && !arm);
      D.wv += ((D.d > .9 ? 1 : .25) - D.wv) * Math.min(1, dt * 4);
      if (D.nudge > 0) D.nudge = Math.max(0, D.nudge - dt / 1.5);
      const pl = D.motor; if (pl !== D.playing) { D.playing = pl; onState && onState(pl); }
      const [ctx, w, h] = get(); layout(w, h);
      if (!inView(stage) || w < 2) return;
      ctx.clearRect(0, 0, w, h); ctx.save(); ctx.transform(...Mx);
      const s = D.pos / DUR, n = D.nudge ? Math.sin((1 - D.nudge) * TAU) * .16 * D.nudge : 0;
      P.disc(ctx, s, D.wv, (RM.matches ? D.still : phi(s)) + n);
      if (slotI.complete) ctx.drawImage(slotI, 833, 34, 614, 92);
      P.drawDisplay(ctx, { portrait, active: true, mode: D.playing || D.hand || D.scrub !== null ? 1 : 0, name: 'PLAY', trackCount: 1, trackIndex: 0, now, vals: sound.eq() || sound.vals });
      const p = armPose(s, D.d); ctx.save(); ctx.translate(p.qx, p.qy); ctx.rotate(p.rotDeg * Math.PI / 180); if (armI.complete && armI.naturalWidth) ctx.drawImage(armI, -56, -56, 618, 112); ctx.restore();
      if (dimI.complete && dimI.naturalWidth) ctx.drawImage(dimI, p.dimX - 26, p.dimY - 26, 52, 52);
      ctx.restore();
      grab.setAttribute('transform', `translate(${p.dimX.toFixed(1)} ${p.dimY.toFixed(1)})`); grab.setAttribute('aria-valuenow', Math.round(s * 100));
    }
  };
  setSpeed(1);
  return api;
}

/** The song as a waveform you can drag: played part lit, time at the finger, arrow keys work. */
export function createScrub(el, deck, { on = '#E2592B', off = '#EFE6D2' } = {}) {
  const cv = el.querySelector('canvas'), get = fitCanvas(cv, 2), lab = el.querySelectorAll('time'), mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; let hot = 0, key = '', at = null, drag = null;
  lab[1].textContent = mm(DUR); const u = (e) => { const r = cv.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width); };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch {} drag = { id: e.pointerId, was: deck.playing, x: e.clientX, m: 0 }; deck.scrub(u(e)); });
  cv.addEventListener('pointermove', (e) => { at = u(e); if (drag && drag.id === e.pointerId) { drag.m += Math.abs(e.clientX - drag.x); drag.x = e.clientX; deck.scrub(at); } }); cv.addEventListener('pointerleave', () => { at = null; });
  const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; deck.scrub(null); if (d.was || d.m < 6) deck.play(u(e)); if (e.pointerType !== 'mouse') at = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { if (drag) { drag = null; deck.scrub(null); at = null; } });
  cv.addEventListener('keydown', (e) => { const d = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 10, PageDown: -10 }[e.key]; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); deck.toggle(); } else if (d) { e.preventDefault(); deck.play(clamp((deck.pos + d) / DUR)); } });
  return () => {
    hot += (((at !== null) || drag ? 1 : 0) - hot) * .2; const [x, w, h] = get(), p = deck.pos / DUR, k = `${deck.pos.toFixed(2)}|${at}|${hot.toFixed(2)}|${w}|${h}`; if (k === key && !cv._new) return; key = k; cv._new = false; x.clearRect(0, 0, w, h);
    const st = 4, n = Math.floor(w / st), mid = h * .5; for (let i = 0; i < n; i++) { const a = PEAKS[Math.floor(i / n * PEAKS.length)] / 99, q = (i + .5) / n, near = at === null ? 0 : Math.exp(-(((q - at) * w / 46) ** 2)) * hot, H = Math.max(2, a * a * (h * .78) * (1 + near * .22)); x.fillStyle = q <= p ? on : off; x.globalAlpha = q <= p ? 1 : .42 + near * .5; x.fillRect(i * st, mid - H / 2, 2.4, H); }
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(p * w - 1.5, 0, 3, h); x.beginPath(); x.arc(p * w, h / 2, 8 + hot * 3, 0, 7); x.fill();
    lab[0].textContent = mm(deck.pos); cv.setAttribute('aria-valuenow', Math.round(deck.pos)); cv.setAttribute('aria-valuetext', `${mm(deck.pos)} of ${mm(DUR)}`);
  };
}
