// The reed voice from Bocal's live piece, plus an ear: an analyser on the same line, or on the microphone if the visitor hands it over.
import { audio } from './live/gl3.js';
export const V = { ac: null, on: false, cents: 0, f: 0, ear: null, mic: null, mute: true };
let v = null, wob = null;
export function wake() { const a = audio(); if (!a) return null; if (!v) build(a); V.ac = a; return a; }
function build(a) {
  const o = a.createOscillator(), o2 = a.createOscillator(), n = a.createBufferSource(), nb = a.createBuffer(1, a.sampleRate, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = nb; n.loop = true; o.type = 'sawtooth'; o2.type = 'square';
  const G = (g) => { const q = a.createGain(); q.gain.value = g; return q; }, B = (t, f, q, g) => { const b = a.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q) b.Q.value = q; if (g) b.gain.value = g; return b; }, g = G(.3), g2 = G(.05), ng = G(.012), out = G(0), lp = B('lowpass', 900, .6), p1 = B('peaking', 620, 1.4, 8), p2 = B('peaking', 1500, 2, 6), hp = B('highpass', 110);
  wob = a.createOscillator(); wob.frequency.value = 5.1; const wg = G(0); wob.connect(wg); wg.connect(o.detune); wg.connect(o2.detune); wob.start();
  o.connect(g).connect(lp); o2.connect(g2).connect(lp); n.connect(ng).connect(lp); lp.connect(p1).connect(p2).connect(hp).connect(out); const ear = a.createAnalyser(); ear.fftSize = 4096; ear.smoothingTimeConstant = .3; out.connect(ear); out.connect(a.destination); [o, o2, n].forEach((x) => x.start()); v = { a, o, o2, out, lp, wg, ear }; V.ear = ear;
}
/** sound a pitch, glide seconds to get there */
export function blow(f, glide = .012, soft = 0) { if (!v) return; const t = v.a.currentTime; V.on = true; V.f = f; v.o.frequency.setTargetAtTime(f, t, glide); v.o2.frequency.setTargetAtTime(f, t, glide); v.lp.frequency.setTargetAtTime(Math.min(5200, 900 + f * 3.4), t, .05); v.out.gain.setTargetAtTime(soft ? .2 : .3, t, .035); }
export function bend(c) { V.cents = c; if (!v) return; const t = v.a.currentTime; v.o.detune.setTargetAtTime(c, t, .03); v.o2.detune.setTargetAtTime(c, t, .03); }
export function vibrato(c) { if (v) v.wg.gain.setTargetAtTime(c, v.a.currentTime, .3); }
export function hush() { V.on = false; if (v) v.out.gain.setTargetAtTime(0, v.a.currentTime, .05); }
/** a plain, short, piano-like note, for comparing */
export function plink(f, at = 0) { const a = wake(); if (!a) return; const t = a.currentTime + at; [[1, .2, 1.3], [2, .07, .8], [3, .03, .5]].forEach(([k, g, l]) => { const o = a.createOscillator(), q = a.createGain(); o.frequency.value = f * k; o.type = 'sine'; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .006); q.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(q).connect(a.destination); o.start(t); o.stop(t + l + .05); }); }
export function click(t, hi) { const a = V.ac; if (!a) return; const o = a.createOscillator(), q = a.createGain(), b = a.createBiquadFilter(); o.type = 'triangle'; o.frequency.setValueAtTime(hi ? 1560 : 1120, t); o.frequency.exponentialRampToValueAtTime(hi ? 760 : 560, t + .03); b.type = 'bandpass'; b.frequency.value = hi ? 1400 : 1000; b.Q.value = 1.2; q.gain.setValueAtTime(hi ? .8 : .55, t); q.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(b).connect(q).connect(a.destination); o.start(t); o.stop(t + .08); }
/** the microphone, only on a press; heard by the page and by nothing else */
export async function listen() { const a = wake(); if (!a) throw Error('no audio'); if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Error('no microphone here'); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), src = a.createMediaStreamSource(s), ear = a.createAnalyser(); ear.fftSize = 4096; src.connect(ear); V.mic = { s, src, ear }; return ear; }
export function unlisten() { if (!V.mic) return; V.mic.s.getTracks().forEach((t) => t.stop()); try { V.mic.src.disconnect(); } catch {} V.mic = null; }
