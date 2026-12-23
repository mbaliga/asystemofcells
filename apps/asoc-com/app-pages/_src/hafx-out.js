import { renderHaptic, renderAudio, seconds, haptic, sound, gainAt, curveAt } from './hafx-core.js';
import { clamp } from './lib.js';
/* Where a tap goes: the motor on an Android phone, the speaker everywhere else. Nothing happens until the visitor switches it on. */
const nav = typeof navigator === 'undefined' ? {} : navigator, COARSE = matchMedia('(hover:none) and (pointer:coarse)').matches;
const IOS = /iPhone|iPad|iPod/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
export const MODE = COARSE && !IOS && typeof nav.vibrate === 'function' ? 'felt' : IOS ? 'ios' : 'heard';
export const out = { on: false, touch: true, tone: true };
let ac, bus; const cache = new Map();
export function wake() {
  out.on = true; if (ac) { ac.resume && ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .8;
    /* small speakers cannot move at 80 beats a second, so the wave is rounded off and its overtones carry it */
    const sh = ac.createWaveShaper(), n = 1025, k = new Float32Array(n); for (let i = 0; i < n; i++) { const v = i / 512 - 1; k[i] = Math.tanh(v * 3.4) / Math.tanh(3.4); } sh.curve = k; const g = ac.createGain(); g.gain.value = .62; out.drive = sh; sh.connect(g).connect(bus); bus.connect(ac.destination); ac.resume && ac.resume();
  } catch { ac = null; }
}
export const sleep = () => { out.on = false; stop(); };
let live = []; export function stop() { live.forEach((s) => { try { s.stop(); } catch {} }); live = []; if (MODE === 'felt') try { nav.vibrate(0); } catch {} }
const key = (p, k) => k + JSON.stringify(p.tracks);
function buffer(p, k) { const id = key(p, k); let b = cache.get(id); if (!b) { const s = (k === 'h' ? renderHaptic : renderAudio)(p, ac.sampleRate); if (!s.length) return null; b = ac.createBuffer(1, s.length, ac.sampleRate); b.getChannelData(0).set(s); if (cache.size > 90) cache.delete(cache.keys().next().value); cache.set(id, b); } return b; }
function run(b, to) { if (!b) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(to); s.start(); live.push(s); if (live.length > 10) live.shift(); }
/** A web page can only switch a motor on and off, so strength becomes time: longer pulses for harder and duller hits, a duty cycle for a buzz. */
export function pulses(p) {
  const D = Math.ceil(seconds(p) * 1000) + 40, on = new Uint8Array(Math.min(D, 2600));
  for (const t of p.tracks) { if (t.type !== 'haptic') continue; const ic = t.curves.find((c) => c.parameter === 'HAPTIC_INTENSITY');
    for (const e of t.events) { const st = Math.round(e.time * 1000), i = e.intensity ?? e.scale, s = e.sharpness ?? .5;
      if (e.type === 'continuous') { const len = (e.duration + e.envelope.release) * 1000; for (let k = 0; k < len; k += 22) { const g = clamp(i * (ic ? curveAt(ic, e.time + k / 1000) : 1) * gainAt(e.envelope, e.duration, k / 1000)), w = g < .08 ? 0 : Math.round(4 + g * 18); on.fill(1, st + k, st + k + w); } }
      else on.fill(1, st, st + Math.round(9 + i * 20 + (1 - s) * 26)); } }
  const seq = []; let cur = 1, n = 0; for (const v of on) { if (v === cur) n++; else { seq.push(n); n = 1; cur = v; } } if (cur) seq.push(n); return seq.slice(0, 120);
}
export function play(p, { touch = out.touch, tone = out.tone } = {}) {
  if (!out.on) return; const h = touch && haptic(p).length, a = tone && sound(p).length;
  if (h && MODE === 'felt') { try { nav.vibrate(pulses(p)); } catch {} }
  if (!ac) return; try { if (h && MODE !== 'felt') run(buffer(p, 'h'), out.drive); if (a) run(buffer(p, 'a'), bus); } catch {}
}
