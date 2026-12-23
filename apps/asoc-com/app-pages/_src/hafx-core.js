/* HAfx Studio's own engine, translated from its Kotlin (hnm_playground/core).
   ir/Ir, dsp/{EnvelopeShaper,HapticMapping,CurveSampler,Biquad,DefaultPatternRenderer,PatternTiming},
   library/BuiltInPatterns, design/{ModalSynth,TextureField,MotionPrimitives,PatternGenerator,RhythmCapture},
   device/DeviceDatabase, export/{Ahap,KotlinVibrationEffect,Wav}Exporter, ir/Serialization. */
const PI = Math.PI, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const kround = (v) => Math.floor(v + .5);                                   // Kotlin roundToInt: ties toward +inf

/* ---------- the effect ---------- */
export const Tr = (time, intensity, sharpness) => ({ type: 'transient', time, intensity, sharpness });
export const Env = (o = {}) => ({ attack: 0, decay: 0, sustain: 1, release: 0, ...o });
export const Co = (time, duration, intensity, sharpness, envelope = Env()) => ({ type: 'continuous', time, duration, intensity, sharpness, envelope });
export const Pr = (time, primitiveType, scale = 1) => ({ type: 'primitive', time, primitiveType, scale });
const OSC_ENV = Env({ attack: .005, release: .05 });
export const Osc = (time, duration, waveform, frequencyHz, gain = .8, envelope = OSC_ENV) => ({ type: 'osc', time, duration, waveform, frequencyHz, gain, envelope });
export const H = (events, curves = []) => ({ type: 'haptic', id: 'h1', events, curves });
export const A = (events) => ({ type: 'audio', id: 'a1', events, curves: [] });
export const Pat = (name, ...tracks) => ({ name, tracks });
export const haptic = (p) => p.tracks.filter((t) => t.type === 'haptic').flatMap((t) => t.events);
export const sound = (p) => p.tracks.filter((t) => t.type === 'audio').flatMap((t) => t.events);
export const PRIMS = ['CLICK', 'TICK', 'LOW_TICK', 'THUD', 'SPIN', 'QUICK_RISE', 'SLOW_RISE', 'QUICK_FALL'];

/* ---------- dsp ---------- */
export function gainAt(env, duration, t) {
  if (t < 0) return 0; const a = env.attack, d = env.decay, s = cl(env.sustain), r = env.release;
  if (t <= a) return a <= 0 ? 1 : t / a;
  if (t <= a + d) return d <= 0 ? s : 1 + (s - 1) * ((t - a) / d);
  if (t <= duration) return s;
  if (t <= duration + r) return r <= 0 ? 0 : s * (1 - (t - duration) / r);
  return 0;
}
export const amp255 = (i) => cl(kround(cl(i) * 255), 0, 255);
export const carrierHz = (s) => 80 + cl(s) * 220;
export function toPrimitive(s, supported = PRIMS) {
  const o = s >= .66 ? ['TICK', 'CLICK', 'THUD'] : s >= .33 ? ['CLICK', 'TICK', 'THUD'] : ['THUD', 'LOW_TICK', 'CLICK'];
  return o.find((p) => supported.includes(p)) || null;
}
export const primitiveSharpness = { TICK: .95, LOW_TICK: .6, CLICK: .5, THUD: .15, SPIN: .4, QUICK_RISE: .7, SLOW_RISE: .5, QUICK_FALL: .6 };
export function curveAt(c, time) {
  const p = c.points; if (!p.length) return 0; if (time <= p[0].time) return p[0].value; const L = p[p.length - 1]; if (time >= L.time) return L.value;
  let lo = 0, hi = p.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].time >= time) hi = m; else lo = m; }
  const a = p[lo], b = p[hi], sp = b.time - a.time; if (sp <= 0) return b.value; const t = (time - a.time) / sp;
  if (c.interpolation === 'STEP') return a.value; if (c.interpolation !== 'SMOOTH') return a.value + (b.value - a.value) * t;
  const p0 = p[Math.max(0, lo - 1)].value, p1 = a.value, p2 = b.value, p3 = p[Math.min(p.length - 1, hi + 1)].value, t2 = t * t, t3 = t2 * t;
  return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
const find = (t, k) => t.curves.find((c) => c.parameter === k);
const end = (e) => e.type === 'transient' ? e.time + .02 : e.type === 'primitive' ? e.time + .1 : e.time + e.duration + e.envelope.release;
export const seconds = (p) => p.tracks.flatMap((t) => t.events).reduce((m, e) => Math.max(m, end(e)), 0);

/** What a voice coil would do: the felt waveform itself. */
export function renderHaptic(p, sr) {
  const n = Math.max(0, Math.ceil(seconds(p) * sr)), buf = new Float64Array(n);
  const tr = (e, sharp) => { const f = carrierHz(sharp), tau = .012 - .006 * cl(sharp), len = kround(.03 * sr), st = kround(e.time * sr); for (let i = 0; i < len; i++) { const x = st + i; if (x < 0 || x >= n) continue; const t = i / sr; buf[x] += e.intensity * Math.exp(-t / tau) * Math.sin(2 * PI * f * t); } };
  for (const t of p.tracks) {
    if (t.type !== 'haptic') continue; const ic = find(t, 'HAPTIC_INTENSITY'), sc = find(t, 'HAPTIC_SHARPNESS');
    for (const e of t.events) {
      if (e.type === 'transient') tr(e, sc ? curveAt(sc, e.time) : e.sharpness);
      else if (e.type === 'continuous') {
        const st = kround(e.time * sr), len = kround((e.duration + e.envelope.release) * sr);
        for (let i = 0; i < len; i++) { const x = st + i; if (x < 0 || x >= n) continue; const at = x / sr, l = i / sr; buf[x] += e.intensity * (ic ? curveAt(ic, at) : 1) * gainAt(e.envelope, e.duration, l) * Math.sin(2 * PI * carrierHz(sc ? curveAt(sc, at) : e.sharpness) * l); }
      } else {
        const k = e.primitiveType, s = primitiveSharpness[k];
        if (!['QUICK_RISE', 'SLOW_RISE', 'QUICK_FALL', 'SPIN'].includes(k)) { tr(Tr(e.time, e.scale, s), s); continue; }
        const len = kround((k === 'SLOW_RISE' ? .3 : .15) * sr), st = kround(e.time * sr), f = carrierHz(s);
        for (let i = 0; i < len; i++) { const x = st + i; if (x < 0 || x >= n) continue; const u = i / len, a = k === 'QUICK_FALL' ? 1 - u : k === 'SPIN' ? .5 + .5 * Math.sin(2 * PI * 6 * u) : u; buf[x] += e.scale * a * Math.sin(2 * PI * f * i / sr); }
      }
    }
  }
  return Float32Array.from(buf, (v) => cl(v, -1, 1));
}
/** The pattern's own sound. */
export function renderAudio(p, sr) {
  const n = Math.max(0, Math.ceil(seconds(p) * sr)), mix = new Float64Array(n); let seed = 0x51EED;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 2147483648 - 1; };   // the app uses Kotlin's Random here; the noise differs, not its shape
  for (const e of sound(p)) {
    const st = kround(e.time * sr), len = kround((e.duration + e.envelope.release) * sr); let ph = 0;
    for (let i = 0; i < len; i++) {
      const x = st + i; if (x < 0) continue; if (x >= n) break; const w = e.waveform;
      const s = w === 'SINE' ? Math.sin(2 * PI * ph) : w === 'SQUARE' ? (ph < .5 ? 1 : -1) : w === 'SAW' ? 2 * ph - 1 : w === 'TRIANGLE' ? 4 * Math.abs(ph - .5) - 1 : rnd();
      if (w !== 'NOISE') { ph += e.frequencyHz / sr; ph -= Math.floor(ph); }
      mix[x] += s * e.gain * gainAt(e.envelope, e.duration, i / sr);
    }
  }
  return Float32Array.from(mix, (v) => cl(v, -1, 1));
}

/** Discrete commands for a given phone: the best it has, or the nearest thing. */
export function schedule(p, caps) {
  if (caps.actuatorType === 'NONE') return []; const out = [];
  const tr = (time, i, s) => { const k = caps.primitives.length ? toPrimitive(s, caps.primitives) : null; return k ? { k: 'primitive', at: time, type: k, scale: cl(i) } : { k: 'oneShot', at: time, ms: 20, amp: caps.amplitude ? amp255(i) : 255 }; };
  for (const t of p.tracks) {
    if (t.type !== 'haptic') continue; const ic = find(t, 'HAPTIC_INTENSITY');
    for (const e of t.events) {
      if (e.type === 'transient') out.push(tr(e.time, e.intensity, e.sharpness));
      else if (e.type === 'primitive') out.push(caps.primitives.includes(e.primitiveType) ? { k: 'primitive', at: e.time, type: e.primitiveType, scale: cl(e.scale) } : tr(e.time, e.scale, primitiveSharpness[e.primitiveType]));
      else if (!caps.amplitude) out.push({ k: 'oneShot', at: e.time, ms: Math.max(1, Math.trunc(e.duration * 1000)), amp: 255 });
      else {
        const tot = e.duration + e.envelope.release, steps = Math.max(caps.frequency ? 2 : 1, kround(tot * 1000 / 16)), a = Array.from({ length: steps }, (_, i) => cl(e.intensity * (ic ? curveAt(ic, e.time + i * .016) : 1) * gainAt(e.envelope, e.duration, i * .016)));
        out.push(caps.frequency ? { k: 'envelope', at: e.time, step: 16, amps: a, hz: carrierHz(e.sharpness) } : { k: 'waveform', at: e.time, step: 16, amps: a.map((v) => amp255(v) / 255) });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/* ---------- the built-in fifteen ---------- */
const TAP = Pat('Tap', H([Tr(0, .75, .85)]));
export const B = {
  TAP, SELECTION: Pat('Selection', H([Tr(0, .35, .95)])), DOUBLE_TAP: Pat('Double tap', H([Tr(0, .8, .9), Tr(.1, .8, .9)])),
  CONFIRM: Pat('Confirm', H([Tr(0, .8, .9), Tr(.08, 1, .5)]), A([Osc(0, .06, 'SINE', 880, .7)])),
  SUCCESS: Pat('Success', H([Tr(0, .7, .8), Co(.04, .18, .6, .4, Env({ attack: .03, sustain: .8, release: .06 }))]), A([Osc(0, .05, 'SINE', 523, .6), Osc(.06, .14, 'SINE', 784, .7, Env({ attack: .02, release: .08 }))])),
  ERROR: Pat('Error', H([Tr(0, 1, .2), Tr(.12, 1, .2)]), A([Osc(0, .08, 'SAW', 180, .8, Env({ attack: .003, release: .05 })), Osc(.12, .08, 'SAW', 160, .8, Env({ attack: .003, release: .05 }))])),
  WARNING: Pat('Warning', H([Tr(0, .6, .7), Tr(.1, .8, .7), Tr(.2, 1, .7)]), A([Osc(0, .05, 'SINE', 440, .5), Osc(.1, .05, 'SINE', 554, .6), Osc(.2, .05, 'SINE', 659, .7)])),
  NOTIFICATION: Pat('Notification', H([Co(0, .25, .55, .3, Env({ attack: .06, sustain: .8, release: .08 })), Tr(.28, .5, .6)]), A([Osc(0, .2, 'SINE', 660, .5, Env({ attack: .05, sustain: .7, release: .1 }))])),
  TOGGLE_ON: Pat('Toggle ON', H([Pr(0, 'SLOW_RISE', .7), Tr(.22, .85, .7)])), TOGGLE_OFF: Pat('Toggle OFF', H([Tr(0, .75, .75), Pr(.04, 'QUICK_FALL', .65)])),
  SWIPE: Pat('Swipe', H([Pr(0, 'QUICK_RISE', .8), Co(.04, .12, .5, .6, Env({ sustain: .6, release: .08 }))])),
  SNAP: Pat('Snap', H([Tr(0, 1, 1), Tr(.06, .4, .5), Tr(.11, .15, .4)]), A([Osc(0, .04, 'NOISE', 0, .9, Env({ attack: .001, release: .03 }))])),
  HEARTBEAT: Pat('Heartbeat', H([Tr(0, .9, .3), Tr(.15, .7, .2)])), TRIPLE_TICK: Pat('Triple tick', H([Tr(0, .65, .9), Tr(.07, .65, .9), Tr(.14, .65, .9)])),
  SPIN_LOCK: Pat('Spin lock', H([Pr(0, 'SPIN', .9), Tr(.3, .7, .55)]))
};
export const ALL = Object.values(B);

/* ---------- one struck object, two channels ---------- */
const mat = (name, stiffness, density, damping, brightness) => ({ name, stiffness, density, damping, brightness });
export const MATERIALS = { WOOD: mat('Wood', .5, .55, .5, .4), METAL: mat('Metal', .9, .6, .07, .85), GLASS: mat('Glass', .95, .4, .12, .95), RUBBER: mat('Rubber', .2, .7, .92, .15), CERAMIC: mat('Ceramic', .8, .55, .22, .7) };
const RATIOS = [1, 2.04, 3.18, 4.42, 5.78, 7.22];
export const fundamentalHz = (m) => 120 * Math.exp(cl(m.stiffness * .8 + (1 - m.density) * .4, 0, 1.2) / 1.2 * Math.log(1400 / 120));
export const ringSeconds = (m) => 2.2 * Math.exp(cl(m.damping) * Math.log(.05 / 2.2));
export function modes(m) {
  const f0 = fundamentalHz(m), t0 = ringSeconds(m), fall = .45 + m.brightness * .5;
  const a = RATIOS.map((r, i) => ({ hz: f0 * r, decay: Math.max(.02, t0 / (1 + i * (1.2 - m.brightness * .6))), amp: fall ** i })).filter((q) => q.hz < 18000 && q.amp > .02), n = a.reduce((s, q) => s + q.amp, 0) || 1;
  return a.map((q) => ({ ...q, amp: q.amp / n }));
}
export function strike(m, name = m.name) {
  const s = cl(.2 + m.brightness * .7), r = cl(ringSeconds(m), .04, 1.2), tau = Math.max(.01, r * .4);
  return Pat(name, H([Tr(0, 1, s), Co(0, r, .9, s)], [{ parameter: 'HAPTIC_INTENSITY', points: Array.from({ length: 40 }, (_, k) => { const t = r * k / 39; return { time: t, value: cl(Math.exp(-t / tau)) }; }), interpolation: 'SMOOTH' }]),
    A(modes(m).map((q) => Osc(0, .002 + q.decay, 'SINE', q.hz, cl(q.amp * .9), Env({ attack: .002, decay: q.decay, sustain: 0 })))));
}

/* ---------- surfaces ---------- */
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10), mixd = (a, b, t) => a + t * (b - a);
export function ihash(n, seed) { let h = (Math.imul(n, 1664525) + Math.imul(seed, 1013904223)) | 0; h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b); h ^= h >>> 16; return h | 0; }
const rn = (i, s) => (ihash(i, s) & 0x7FFFFFFF) / 0x7FFFFFFF, gr = (i, s) => (ihash(i, s) & 1) === 0 ? 1 : -1;
const perlin = (x, s) => { const i = Math.floor(x), f = x - i; return cl(mixd(gr(i, s) * f, gr(i + 1, s) * (f - 1), fade(f)) / .7 * .5 + .5); };
const value = (x, s) => { const i = Math.floor(x); return mixd(rn(i, s), rn(i + 1, s), fade(x - i)); };
const worley = (x, d, s) => { const q = x * (1 + d * 7), i = Math.floor(q); let m = 1e9; for (let k = i - 2; k <= i + 2; k++) m = Math.min(m, Math.abs(q - k - rn(k, s))); return 1 - cl(m); };
const fbm = (x, o, s) => { let v = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += (perlin(x * f, s + i * 1237) * 2 - 1) * a; n += a; f *= 2; a *= .5; } return cl(v / n * .5 + .5); };
export const field = (type, roughness = .5, density = .5, octaves = 4, seed = 0) => ({ type, roughness, density, octaves, seed });
export function sample(f, pos) { const x = pos * Math.exp(f.roughness * Math.log(64)); return f.type === 'PERLIN' ? perlin(x, f.seed) : f.type === 'WORLEY' ? worley(x, f.density, f.seed) : f.type === 'FBM' ? fbm(x, f.octaves, f.seed) : value(x, f.seed); }
export const fieldSharpness = (r) => cl(.2 + r * .75);
export const FIELDS = { PERLIN: ['Perlin', 'smooth rolling turbulence'], WORLEY: ['Worley', 'cellular spikes, gravel-like'], FBM: ['fBm', 'fractal layers of natural detail'], VALUE: ['Value', 'blocky stochastic texture'] };
const lerpAt = (a, sr, t) => { const x = t * sr, i = Math.trunc(x); return !a.length ? 0 : i < 0 ? a[0] : i >= a.length - 1 ? a[a.length - 1] : a[i] + (a[i + 1] - a[i]) * (x - i); };
export function texture(f, duration = .5, velocity = 1) {
  const n = Math.max(2, Math.trunc(duration * 1000)), s = Array.from({ length: n }, (_, i) => sample(f, duration * i / (n - 1) * velocity));
  return Pat(`${FIELDS[f.type][0]} · ${Math.trunc(f.roughness * 100)}%`, H([Co(0, duration, 1, fieldSharpness(f.roughness))], [{ parameter: 'HAPTIC_INTENSITY', points: Array.from({ length: 80 }, (_, k) => { const t = duration * k / 79; return { time: t, value: lerpAt(s, 1000, t) }; }), interpolation: 'SMOOTH' }]));
}

/* ---------- motion ---------- */
const SPR = { STIR: [5, .14, 0, 1], REACH: [8, .32, 0, 1], ERUPT: [18, .11, 0, 2.2], GIVE: [7, .55, 1, 0], SETTLE: [14, .17, 1, 0] }, BASE = { BREATH: .15, STIR: .3, REFORM: .4, GIVE: .35, REACH: .6, COALESCE: .5, SETTLE: .7, ERUPT: .95 };
const DESC = { BREATH: 'a slow swell in and back out', STIR: 'a soft, rolling oscillation that builds then eases', REFORM: 'rises and resolves into a held shape', REACH: 'extends out and arrives', ERUPT: 'a sharp burst that rings out', COALESCE: 'scattered taps accelerating into one', GIVE: 'a soft yielding bump, like pressing into foam', SETTLE: 'a bouncing impact decaying to rest' };
const swell = (d, at) => { const n = Math.max(2, Math.trunc(d * 1000)); return Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return u <= at ? .5 - .5 * Math.cos(PI * u / at) : .5 + .5 * Math.cos(PI * (u - at) / (1 - at)); }); };
function spring([hz, z, x0, v0]) { const w = 2 * PI * hz, d = cl(-Math.log(.02) / (z * w), .15, 1.5), n = Math.max(2, Math.trunc(d * 1000)), wd = w * Math.sqrt(1 - z * z), b = (v0 + z * w * x0) / wd, r = Array.from({ length: n }, (_, i) => { const t = i / 1000; return Math.exp(-z * w * t) * (x0 * Math.cos(wd * t) + b * Math.sin(wd * t)); }), pk = r.reduce((m, v) => Math.max(m, Math.abs(v)), 0); return pk <= 1e-9 ? r : r.map((v) => cl(v / pk, -1, 1)); }
const coal = () => Array.from({ length: 6 }, (_, k) => { const fr = 1 - (1 - k / 5) ** 1.7; return { t: .5 * fr, m: .3 + .7 * k / 5, s: cl(.35 + .5 * fr) }; });
export const motionCurve = (p) => p === 'BREATH' ? swell(.9, .45) : p === 'REFORM' ? swell(.6, .25) : p === 'COALESCE' ? (() => { const k = coal(), n = Math.trunc((k[5].t + .06) * 1000); return Array.from({ length: n }, (_, i) => k.reduce((v, q) => { const d = Math.abs(i / 1000 - q.t); return d < .018 ? Math.max(v, q.m * (1 - d / .018)) : v; }, 0)); })() : spring(SPR[p]);
const peaks = (c) => { const a = c.map(Math.abs), o = []; a.forEach((m, i) => { if (m >= (i ? a[i - 1] : -1) && m > (i === a.length - 1 ? -1 : a[i + 1]) && m >= .06) o.push([i / 1000, m]); }); return o; };
export function motion(p) {
  const name = p[0] + p.slice(1).toLowerCase(), c = motionCurve(p), D = c.length / 1000, pk = c.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const cv = { parameter: 'HAPTIC_INTENSITY', points: Array.from({ length: 40 }, (_, k) => { const t = D * k / 39; return { time: t, value: cl(Math.abs(lerpAt(c, 1000, t)) / pk) }; }), interpolation: 'SMOOTH' };
  if (p === 'BREATH' || p === 'REFORM') return Pat(name, H([Co(0, D, 1, BASE[p])], [cv]));
  return Pat(name, H(p === 'COALESCE' ? coal().map((q) => Tr(q.t, cl(q.m * .95), q.s)) : peaks(c).map(([t, m]) => Tr(t, cl(cl(m) * .95), BASE[p])), [cv]));
}

/* ---------- say what you want: a lexicon, not a model ---------- */
const any = (p, ...w) => w.some((q) => p.includes(q)), title = (s) => { const w = s.trim().split(/\s+/).slice(0, 4).join(' '); return (w ? w[0].toUpperCase() + w.slice(1) : '').slice(0, 40) || 'Generated'; };
const pct = (v) => Math.trunc(v * 100) + '%', ms = (s) => String(Math.trunc(s * 1000)), desc = (i, s) => `${i >= .85 ? 'strong' : i <= .5 ? 'gentle' : 'medium'}, ${s >= .8 ? 'sharp' : s <= .35 ? 'dull' : 'moderate'}`;
export function generate(prompt, current = null) {
  const p = prompt.trim().toLowerCase(), res = (pattern, why) => ({ pattern, why, edit: false }), named = (b) => ({ ...b, name: title(prompt) });
  if (!p) return res(current || TAP, 'Type what you want to feel.');
  if (current) { const e = edit(p, current); if (e) return e; }
  const m = any(p, 'metal', 'steel', 'metallic', 'clink', 'bell') ? 'METAL' : any(p, 'wood', 'wooden', 'knock') ? 'WOOD' : any(p, 'glass', 'crystal') ? 'GLASS' : any(p, 'rubber', 'rubbery') ? 'RUBBER' : any(p, 'ceramic', 'porcelain', 'plate') ? 'CERAMIC' : null;
  if (m) return res(strike(MATERIALS[m], title(prompt)), `Struck a ${m.toLowerCase()} object: one modal model drives both the contact sound and the felt ring-down.`);
  if (any(p, 'rough', 'coarse', 'grain', 'grainy', 'texture', 'scrub', 'sandpaper', 'gritty', 'fine', 'smooth surface')) {
    const r = any(p, 'very rough', 'coarse', 'gritty', 'sandpaper') ? .9 : any(p, 'rough', 'grain', 'grainy') ? .7 : any(p, 'fine') ? .4 : any(p, 'smooth') ? .2 : .6;
    const t = any(p, 'cell', 'worley', 'bumpy', 'pebble') ? 'WORLEY' : any(p, 'natural', 'organic', 'cloth', 'fabric') ? 'FBM' : any(p, 'regular', 'even') ? 'VALUE' : 'PERLIN', v = any(p, 'fast', 'quick') ? 1.6 : any(p, 'slow') ? .6 : 1;
    return res(named(texture(field(t, r), .5, v)), `Generated a ${FIELDS[t][0].toLowerCase()} texture field (roughness ${pct(r)}).`);
  }
  const mo = any(p, 'breath', 'breathe', 'breathing') ? 'BREATH' : any(p, 'stir', 'rolling', 'churn') ? 'STIR' : any(p, 'reform', 'resolve') ? 'REFORM' : any(p, 'reach', 'extend') ? 'REACH' : any(p, 'erupt', 'burst', 'explode') ? 'ERUPT' : any(p, 'coalesce', 'gather') ? 'COALESCE' : any(p, 'give', 'yield', 'foam', 'squish') ? 'GIVE' : any(p, 'settle', 'bounce', 'land') ? 'SETTLE' : null;
  if (mo) return res(named(motion(mo)), `Used the "${mo[0] + mo.slice(1).toLowerCase()}" motion primitive: ${DESC[mo]}.`);
  const b = any(p, 'success', 'complete', 'done', 'achievement') ? [B.SUCCESS, 'Read this as a success cue: a rising tick into a short swell.'] : any(p, 'error', 'fail', 'wrong', 'denied', 'reject') ? [B.ERROR, 'Read this as an error: two hard, dull thumps.'] : any(p, 'warn', 'caution', 'careful') ? [B.WARNING, 'Read this as a warning: three ascending pulses.']
    : any(p, 'urgent', 'emergency', 'critical') ? [Pat('Urgent alert', H([Tr(0, 1, .9), Tr(.09, 1, .9), Tr(.18, 1, .9)])), 'Built an urgent alert: three strong, sharp bursts in quick succession.'] : any(p, 'notification', 'notify', 'incoming', 'message', 'ping') ? [B.NOTIFICATION, 'Read this as a notification: a soft long buzz with a finishing tick.'] : any(p, 'heartbeat', 'pulse', 'alive', 'heart') ? [B.HEARTBEAT, 'Built a heartbeat: a lub-dub pair then silence.']
      : any(p, 'double tap', 'double-tap', 'double') ? [B.DOUBLE_TAP, 'Two sharp taps in quick succession.'] : any(p, 'triple', 'three tick') ? [B.TRIPLE_TICK, 'Three quick ticks.'] : any(p, 'swipe', 'slide') ? [B.SWIPE, 'A directional buzz that decays, like a swipe completing.'] : any(p, 'snap', 'rubber band', 'rubber-band') ? [B.SNAP, 'A spring-back snap: hard hit then quick decay.'] : any(p, 'toggle on', 'switch on', 'turn on', 'enable') ? [B.TOGGLE_ON, 'A building rise that latches with a crisp close.'] : any(p, 'toggle off', 'switch off', 'turn off', 'disable') ? [B.TOGGLE_OFF, 'A firm release into a softer close.']
        : any(p, 'confirm', 'ok', 'accept', 'yes') ? [B.CONFIRM, 'Read this as a confirm: a sharp tick then a softer click.'] : any(p, 'selection', 'scroll', 'cursor', 'hover') ? [B.SELECTION, 'A very soft, crisp tick.'] : any(p, 'tap', 'click', 'press', 'button') ? [TAP, 'A single clean tap.'] : null;
  if (b) return res(named(b[0]), b[1]);
  const i = any(p, 'strong', 'intense', 'hard', 'powerful', 'heavy', 'big') ? 1 : any(p, 'soft', 'gentle', 'light', 'subtle', 'delicate', 'faint') ? .4 : .75, s = any(p, 'sharp', 'crisp', 'snappy', 'tick', 'click', 'precise') ? .9 : any(p, 'dull', 'soft', 'muffled', 'round', 'thud') ? .25 : .6;
  const n = any(p, 'triple', 'three', '3x') ? 3 : any(p, 'double', 'two', 'twice', '2x') ? 2 : any(p, 'repeated', 'series', 'burst', 'rapid', 'multiple', 'many') ? 4 : 1, gap = any(p, 'fast', 'rapid', 'quick') ? .07 : any(p, 'slow') ? .22 : .12;
  if (any(p, 'buzz', 'long', 'sustained', 'hum', 'vibrate', 'rumble', 'continuous')) { const d = any(p, 'long') ? .5 : .3; return res(Pat(title(prompt), H([Co(0, d, i, s, Env({ attack: .04, sustain: .85, release: .08 }))])), `Synthesized a ${desc(i, s)} buzz (${ms(d)} ms).`); }
  return res(Pat(title(prompt), H(Array.from({ length: n }, (_, k) => Tr(k * gap, i, s)))), `Synthesized ${n === 1 ? 'a single' : n} ${desc(i, s)} tap${n > 1 ? `s spaced ${ms(gap)} ms apart` : ''}.`);
}
function edit(p, cur) {
  const t = cur.tracks.find((q) => q.type === 'haptic'); if (!t) return null; const n = []; let I = 1, S = 0, T = 1, D = 1, m = false; const hit = (s) => { m = true; n.push(s); };
  if (any(p, 'softer', 'gentler', 'weaker', 'quieter', 'lighter', 'less intense', 'calmer')) { I *= .7; hit('softened'); }
  if (any(p, 'stronger', 'harder', 'more intense', 'louder', 'punchier', 'bigger')) { I *= 1.35; hit('strengthened'); }
  if (any(p, 'sharper', 'crisper', 'snappier', 'tighter')) { S += .25; hit('sharpened'); }
  if (any(p, 'duller', 'smoother', 'softer edge', 'rounder', 'muffled')) { S -= .25; hit('dulled'); }
  if (any(p, 'longer', 'sustained', 'stretch')) { T *= 1.4; D *= 1.5; hit('lengthened'); }
  if (any(p, 'shorter', 'tighter', 'compressed')) { T *= .7; D *= .7; hit('shortened'); }
  if (any(p, 'faster', 'quicker', 'snappier')) { T *= .6; hit('sped up'); }
  if (any(p, 'slower')) { T *= 1.6; hit('slowed down'); }
  if (!m && any(p, 'more')) { I *= 1.3; hit('intensified'); }
  if (!m && any(p, 'less')) { I *= .75; hit('eased'); }
  if (!m) return null;
  const ev = t.events.map((e) => e.type === 'primitive' ? { ...e, time: e.time * T, scale: cl(e.scale * I) } : { ...e, time: e.time * T, intensity: cl(e.intensity * I), sharpness: cl(e.sharpness + S), ...(e.type === 'continuous' ? { duration: Math.max(.02, e.duration * D) } : {}) });
  return { pattern: { ...cur, tracks: cur.tracks.map((q) => q === t ? { ...t, events: ev } : q) }, why: `Edited "${cur.name}": ${n.join(', ')}.`, edit: true };
}

/* ---------- tap out a rhythm ---------- */
export function fromTaps(taps, name = 'Captured') {
  const s = [...taps].sort((a, b) => a.time - b.time), t0 = s.length ? s[0].time : 0;
  return Pat(name, H(s.map((t, i) => Tr(t.time - t0, cl(t.pressure ?? 1), i ? 1 - (cl(t.time - s[i - 1].time, .05, .5) - .05) / .45 * .8 : .8))));
}

/* ---------- phones, as the app's own table describes them ---------- */
const dev = (name, actuatorType, amplitude, primitives, frequency, hz, notes) => ({ name, actuatorType, amplitude, primitives, frequency, hz, notes });
export const DEVICES = [
  dev('Google Pixel 8', 'LRA', true, PRIMS, false, 150, 'Tuned LRA, full composition primitives. Resonance approximate.'),
  dev('Samsung Galaxy S23', 'LRA', true, PRIMS, false, 180, 'LRA with composition primitives. Resonance approximate.'),
  dev('Budget Android (ERM)', 'ERM', false, [], false, null, 'Rotational ERM: on/off only, no amplitude, no primitives.'),
  dev('Wideband LRA (Android 16)', 'WIDEBAND', true, PRIMS, true, 160, 'Broad-bandwidth LRA exposing envelope APIs.'),
  dev('Apple iPhone 15', 'LRA', true, [], true, 150, 'Taptic Engine LRA via Core Haptics; intensity, sharpness and parameter curves.'),
  dev('PS5 DualSense', 'CONTROLLER_VOICECOIL', true, [], true, null, 'Voice-coil actuators, driven like audio, and adaptive triggers.'),
  dev('Desktop (no actuator)', 'NONE', false, [], false, null, 'No vibrator: audio-only, export-only preview.')
];
export const LRA_FULL = { actuatorType: 'LRA', amplitude: true, primitives: PRIMS, frequency: false }, ERM_BASIC = { actuatorType: 'ERM', amplitude: false, primitives: [], frequency: false }, WIDEBAND = { ...LRA_FULL, actuatorType: 'WIDEBAND', frequency: true }, NONE = { ...ERM_BASIC, actuatorType: 'NONE' };

/* ---------- exports, character for character ---------- */
class D { constructor(v) { this.v = v; } }                                // a Kotlin Double, so that 1 prints as 1.0
const kd = (v) => { if (v !== 0 && Math.abs(v) < 1e-3) { let [m, e] = v.toExponential().split('e'); if (!m.includes('.')) m += '.0'; return `${m}E${+e}`; } return Number.isInteger(v) ? v + '.0' : String(v); };
function pretty(o, ind = '') {
  if (o instanceof D) return kd(o.v); if (typeof o !== 'object' || o === null) return JSON.stringify(o); const n = ind + '  ';
  if (Array.isArray(o)) return o.length ? `[\n${o.map((v) => n + pretty(v, n)).join(',\n')}\n${ind}]` : '[]';
  const k = Object.keys(o); return k.length ? `{\n${k.map((q) => `${n}${JSON.stringify(q)}: ${pretty(o[q], n)}`).join(',\n')}\n${ind}}` : '{}';
}
const d = (v) => new D(v), AHAP_SHARP = { TICK: .95, LOW_TICK: .6, CLICK: .5, THUD: .15 };
export function toAhap(p) {
  const par = (id, v) => ({ ParameterID: id, ParameterValue: d(v) }), ev = (t, type, dur, i, s) => ({ Event: { Time: d(t), EventType: type, ...(dur == null ? {} : { EventDuration: d(dur) }), EventParameters: [par('HapticIntensity', i), par('HapticSharpness', s)] } }), out = [];
  for (const t of p.tracks) {
    if (t.type !== 'haptic') continue;
    for (const e of t.events) {
      if (e.type === 'transient') out.push(ev(e.time, 'HapticTransient', null, e.intensity, e.sharpness)); else if (e.type === 'continuous') out.push(ev(e.time, 'HapticContinuous', e.duration, e.intensity, e.sharpness));
      else { const k = e.primitiveType, long = ['QUICK_RISE', 'SLOW_RISE', 'QUICK_FALL', 'SPIN'].includes(k), s = AHAP_SHARP[k] ?? .5; out.push(ev(e.time, long ? 'HapticContinuous' : 'HapticTransient', long ? (k === 'SLOW_RISE' ? .3 : .15) : null, e.scale, s)); }
    }
    for (const c of t.curves) if (c.points.length) out.push({ ParameterCurve: { ParameterID: c.parameter === 'HAPTIC_INTENSITY' ? 'HapticIntensityControl' : 'HapticSharpnessControl', Time: d(c.points[0].time), ParameterCurveControlPoints: c.points.map((q) => ({ Time: d(q.time), ParameterValue: d(q.value) })) } });
  }
  return pretty({ Version: d(1), Metadata: { Project: p.name }, Pattern: out });
}
const envJson = (e) => { const o = {}; if (e.attack !== 0) o.attack = d(e.attack); if (e.decay !== 0) o.decay = d(e.decay); if (e.sustain !== 1) o.sustain = d(e.sustain); if (e.release !== 0) o.release = d(e.release); return o; }, same = (a, b) => ['attack', 'decay', 'sustain', 'release'].every((k) => a[k] === b[k]);
export function toJson(p) {
  const E = { transient: (e) => ({ type: e.type, time: d(e.time), intensity: d(e.intensity), sharpness: d(e.sharpness) }), continuous: (e) => ({ type: e.type, time: d(e.time), duration: d(e.duration), intensity: d(e.intensity), sharpness: d(e.sharpness), ...(same(e.envelope, Env()) ? {} : { envelope: envJson(e.envelope) }) }), primitive: (e) => ({ type: e.type, time: d(e.time), primitiveType: e.primitiveType, ...(e.scale === 1 ? {} : { scale: d(e.scale) }) }), osc: (e) => ({ type: e.type, time: d(e.time), duration: d(e.duration), waveform: e.waveform, frequencyHz: d(e.frequencyHz), ...(e.gain === .8 ? {} : { gain: d(e.gain) }), ...(same(e.envelope, OSC_ENV) ? {} : { envelope: envJson(e.envelope) }) }) };
  return pretty({ name: p.name, tracks: p.tracks.map((t) => ({ type: t.type, id: t.id, ...(t.events.length ? { events: t.events.map((e) => E[e.type](e)) } : {}), ...(t.curves.length ? { curves: t.curves.map((c) => ({ parameter: c.parameter, points: c.points.map((q) => ({ time: d(q.time), value: d(q.value) })), ...(c.interpolation === 'LINEAR' ? {} : { interpolation: c.interpolation }) })) } : {}) })) });
}
export function amplitudeTimeline(events) {
  if (!events.length) return [[], []]; const endMs = (e) => kround(((e.type === 'transient' ? e.time + .015 : e.type === 'primitive' ? e.time + .02 : e.time + e.duration + e.envelope.release)) * 1000), n = Math.max(...events.map(endMs)); if (n <= 0) return [[], []];
  const env = new Int32Array(n + 1);
  for (const e of events) {
    const st = kround(e.time * 1000), len = e.type === 'transient' ? 15 : e.type === 'primitive' ? 20 : kround((e.duration + e.envelope.release) * 1000);
    for (let i = 0; i < len; i++) { const x = st + i; if (x < 0 || x > n) continue; env[x] = Math.max(env[x], amp255(e.type === 'transient' ? e.intensity : e.type === 'primitive' ? e.scale : e.intensity * gainAt(e.envelope, e.duration, i / 1000))); }
  }
  const t = [], a = []; let r = 0; for (let i = 1; i <= env.length; i++) if (i === env.length || env[i] !== env[r]) { t.push(i - r); a.push(env[r]); r = i; } return [t, a];
}
const f2 = (v) => { const r = kround(v * 100) / 100; return Number.isInteger(r) ? r + '.0' : String(r); };
export const functionName = (n) => { const w = n.trim().split(/[^A-Za-z0-9]+/).filter(Boolean); return w.length ? w.map((q, i) => (i ? q[0].toUpperCase() : q[0].toLowerCase()) + q.slice(1)).join('') + 'Effect' : 'generatedEffect'; };
export function toKotlin(p, caps = LRA_FULL) {
  const ev = [...haptic(p)].sort((a, b) => a.time - b.time); let body;
  if (caps.primitives.length && ev.every((e) => e.type !== 'continuous')) {
    let prev = 0; body = '    VibrationEffect.startComposition()\n' + ev.map((e) => { const dl = Math.max(0, kround((e.time - prev) * 1000)); prev = e.time; const [k, s] = e.type === 'transient' ? [toPrimitive(e.sharpness, caps.primitives) || 'CLICK', e.intensity] : [e.primitiveType, e.scale]; return `        .addPrimitive(VibrationEffect.Composition.PRIMITIVE_${k}, ${f2(s)}f, ${dl})\n`; }).join('') + '        .compose()';
  } else {
    const [t, a] = amplitudeTimeline(ev); body = !t.length ? '    VibrationEffect.createOneShot(20, VibrationEffect.DEFAULT_AMPLITUDE)' : `    run {\n        val timings = longArrayOf(${t.map((v) => v + 'L').join(', ')})\n        val amplitudes = intArrayOf(${a.join(', ')})\n        VibrationEffect.createWaveform(timings, amplitudes, -1)\n    }`;
  }
  return `/** Generated from "${p.name}". */\nfun ${functionName(p.name)}(): VibrationEffect =\n${body}`;
}
export function toWav(samples, sr) {
  const n = samples.length * 2, v = new DataView(new ArrayBuffer(44 + n)), s = (o, q) => [...q].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n, true);
  samples.forEach((q, i) => v.setInt16(44 + i * 2, cl(kround(cl(q, -1, 1) * 32767), -32768, 32767), true)); return v.buffer;
}
