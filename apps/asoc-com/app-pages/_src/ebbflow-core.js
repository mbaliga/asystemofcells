/* Ebbflow's open engine, ported from core-rhythm (branch claude/ebbflow-beta-app):
   Stats.kt, Series.kt, Signals.kt, Baseline.kt, Changes.kt, Graph.kt, and formatValue from ui/Parts.kt.
   A day is a whole number (days since 1970); an observation is { key, day, hour, value, res }. */

/* ---------- Signals.kt ---------- */
export const CATS = ['activity', 'heart', 'sleep', 'mind', 'device'];
export const TITLE = { activity: 'Activity', heart: 'Heart', sleep: 'Sleep', mind: 'Mind', device: 'Phone' };
export const SIGNALS = [
  ['steps', 'Steps', 'count', 'activity', 'sum'], ['distance', 'Distance', 'm', 'activity', 'sum'], ['energy.active', 'Active energy', 'kcal', 'activity', 'sum'], ['exercise.minutes', 'Exercise', 'min', 'activity', 'sum'],
  ['hr', 'Heart rate', 'bpm', 'heart', 'mean'], ['hr.resting', 'Resting heart rate', 'bpm', 'heart', 'last'], ['hrv.rmssd', 'Heart rate variability', 'ms', 'heart', 'mean'],
  ['sleep.minutes', 'Sleep', 'min', 'sleep', 'sum'], ['sleep.midpoint', 'Sleep midpoint', 'min_after_midnight', 'sleep', 'last'],
  ['screen.minutes', 'Phone use', 'min', 'device', 'sum'], ['app.sessions', 'App switches', 'count', 'device', 'sum'],
  ['eeg.minutes', 'EEG recorded', 'min', 'mind', 'sum'], ['eeg.usable', 'EEG usable channels', 'fraction', 'mind', 'mean']
].map(([key, label, unit, category, rollup]) => ({ key, label, unit, category, rollup }));
export const KIND = Object.fromEntries(SIGNALS.map((s) => [s.key, s]));

/* ---------- Stats.kt ---------- */
export const quantile = (v, q) => { const s = [...v].sort((a, b) => a - b), pos = q * (s.length - 1), lo = Math.trunc(pos), hi = Math.min(lo + 1, s.length - 1); return s[lo] + (s[hi] - s[lo]) * (pos - lo); };
export const median = (v) => quantile(v, .5);
export const mad = (v) => { const m = median(v); return median(v.map((x) => Math.abs(x - m))); };
export const robustSpread = (v, floor) => Math.max(1.4826 * mad(v), floor);
export function ranks(v) {
  const o = v.map((_, i) => i).sort((a, b) => v[a] - v[b] || a - b), out = Array(v.length); let i = 0;
  while (i < o.length) { let j = i; while (j + 1 < o.length && v[o[j + 1]] === v[o[i]]) j++; for (let k = i; k <= j; k++) out[o[k]] = (i + j) / 2 + 1; i = j + 1; }
  return out;
}
export function pearson(a, b) { if (a.length < 3) return null; const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { const da = a[i] - ma, db = b[i] - mb; sab += da * db; saa += da * da; sbb += db * db; } return saa === 0 || sbb === 0 ? null : sab / Math.sqrt(saa * sbb); }
export const spearman = (a, b) => pearson(ranks(a), ranks(b));
const cl = (r) => Math.max(-.999999, Math.min(.999999, r));
export const correlationInterval = (r, n) => { if (n < 4) return null; const z = Math.atanh(cl(r)), se = 1 / Math.sqrt(n - 3); return [Math.tanh(z - 1.96 * se), Math.tanh(z + 1.96 * se)]; };
export function erfc(x) { const z = Math.abs(x), t = 1 / (1 + .5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; }
export const correlationP = (r, n) => (n < 4 ? 1 : erfc(Math.abs(Math.atanh(cl(r))) * Math.sqrt(n - 3) / Math.SQRT2));
export function benjaminiHochberg(p, q) { const m = p.length, o = p.map((_, i) => i).sort((a, b) => p[a] - p[b]), keep = Array(m).fill(false); let cut = -1; o.forEach((id, k) => { if (p[id] <= q * (k + 1) / m) cut = k; }); for (let k = 0; k <= cut; k++) keep[o[k]] = true; return keep; }

/* ---------- Series.kt ---------- */
export function daily(obs, key) {
  const by = new Map(); obs.forEach((o) => { if (o.key !== key) return; if (!by.has(o.day)) by.set(o.day, []); by.get(o.day).push(o); });
  const roll = KIND[key].rollup, out = new Map();
  [...by.keys()].sort((a, b) => a - b).forEach((d) => { const r = by.get(d), sum = r.reduce((s, o) => s + o.value, 0); out.set(d, roll === 'sum' ? sum : roll === 'mean' ? sum / r.length : r.reduce((a, o) => (o.hour >= a.hour ? o : a)).value); });
  return out;
}
export function hourly(obs, key) {
  const b = Array.from({ length: 24 }, () => []); obs.forEach((o) => { if (o.key === key && o.res !== 'day') b[o.hour].push(o.value); });
  if (b.every((q) => !q.length)) return Array(24).fill(null);
  const s = b.map((q) => q.reduce((x, y) => x + y, 0));
  if (KIND[key].rollup === 'sum') { const t = s.reduce((x, y) => x + y, 0); return t ? s.map((v, i) => (b[i].length ? v / t : null)) : Array(24).fill(null); }
  return s.map((v, i) => (b[i].length ? v / b[i].length : null));
}

/* ---------- Baseline.kt ---------- */
const r4 = (x) => Math.round(x * 1e4) / 1e4;
export const iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
const DOW = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], dow = (d) => (d + 3) % 7;
export function normalOf(key, days, hours, windowDays = 28, minDays = 14) {
  const k = KIND[key], v = [...days.values()], center = median(v), wk = {}; const by = DOW.map(() => []); days.forEach((x, d) => by[dow(d)].push(x)); by.forEach((q, i) => { if (q.length >= 3) wk[DOW[i]] = r4(median(q)); });
  return { key, label: k.label, unit: k.unit, category: k.category, rollup: k.rollup, status: v.length >= minDays ? 'ok' : 'too_few_days', n: v.length, coverage: r4(v.length / windowDays),
    center: r4(center), low: r4(quantile(v, .1)), high: r4(quantile(v, .9)), spread: r4(robustSpread(v, Math.max(Math.abs(center) * .01, 1e-6))), weekday: wk, hourly: hours.every((h) => h == null) ? [] : hours.map((h) => (h == null ? null : r4(h))) };
}
export const deviation = (n, v) => (v - n.center) / n.spread;
export const band = (n, v) => (v < n.low ? 'below' : v > n.high ? 'above' : 'within');
export function baseline(obs, keys, until, at, windowDays = 28, minDays = 14, app = '0.2.0') {
  const from = until - windowDays + 1, signals = [...keys].sort().flatMap((key) => { const d = new Map([...daily(obs, key)].filter(([x]) => x >= from && x <= until)); return d.size ? [normalOf(key, d, hourly(obs.filter((o) => o.day >= from && o.day <= until), key), windowDays, minDays)] : []; });
  const id = `${iso(until)}-baseline-${sha(signals.map((s) => `${s.key}:${s.n}:${kd(s.center)}:${kd(s.spread)}`).join('|')).slice(0, 6)}`;
  return { schema: 'baseline/1', id, at, subject: 'me', src: 'ebbflow', auth: 'machine', class: 'private', ver: { app, algo: 'baseline-community/1' }, window: { from: iso(from), until: iso(until), days: windowDays }, min_days: minDays, signals };
}
const kd = (x) => (Number.isInteger(x) ? x + '.0' : String(x));
export function sha(s) { // SHA-256, for the file's id
  const K = [], H = []; let n = 2; const f = (x) => ((x - Math.floor(x)) * 2 ** 32) | 0; while (K.length < 64) { let p = 1; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = 0; break; } if (p) { if (H.length < 8) H.push(f(n ** .5)); K.push(f(n ** (1 / 3))); } n++; }
  const b = [...new TextEncoder().encode(s)], L = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(Math.floor(L / 2 ** (8 * i)) & 255);
  const R = (x, k) => (x >>> k) | (x << (32 - k)); for (let o = 0; o < b.length; o += 64) { const w = []; for (let i = 0; i < 64; i++) w[i] = i < 16 ? (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3] : ((R(w[i - 2], 17) ^ R(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7] + (R(w[i - 15], 7) ^ R(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16]) | 0;
    const h = [...H]; for (let i = 0; i < 64; i++) { const t1 = (h[7] + (R(h[4], 6) ^ R(h[4], 11) ^ R(h[4], 25)) + ((h[4] & h[5]) ^ (~h[4] & h[6])) + K[i] + w[i]) | 0, t2 = ((R(h[0], 2) ^ R(h[0], 13) ^ R(h[0], 22)) + ((h[0] & h[1]) ^ (h[0] & h[2]) ^ (h[1] & h[2]))) | 0; h.unshift((t1 + t2) | 0); h.pop(); h[4] = (h[4] + t1) | 0; } h.forEach((v, i) => { H[i] = (H[i] + v) | 0; }); }
  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

/* ---------- Changes.kt ---------- */
export function detect(key, days, o = {}) {
  const { ref = 28, rec = 7, minRef = 14, minRec = 4, th = 2, share = .7 } = o; if (days.size < minRef + minRec) return [];
  const within = (a, b) => [...days].filter(([d]) => d >= a && d <= b), flags = [];
  for (const day of days.keys()) {
    const rf = day - rec + 1, ru = rf - 1, recent = within(rf, day), reference = within(ru - ref + 1, ru).map((q) => q[1]); if (recent.length < minRec || reference.length < minRef) continue;
    const before = median(reference), after = median(recent.map((q) => q[1])), spread = robustSpread(reference, Math.max(Math.abs(before) * .01, 1e-6)); if (Math.abs(after - before) < th * spread) continue;
    const up = after > before, lo = quantile(reference, .1), hi = quantile(reference, .9), out = recent.filter(([, v]) => (up ? v > hi : v < lo)); if (out.length < Math.ceil(share * recent.length)) continue;
    flags.push({ day, up, onset: Math.min(...out.map((q) => q[0])), before, after, spread });
  }
  const ev = []; let run = [];
  const close = () => { if (!run.length) return; const f = run[0], pk = run.reduce((a, b) => (Math.abs(b.after - b.before) > Math.abs(a.after - a.before) ? b : a)), until = run[run.length - 1].day; ev.push({ key, up: f.up, from: f.onset, until, before: r4(f.before), after: r4(pk.after), spreads: r4((pk.after - f.before) / f.spread), n: within(f.onset, until).length }); run = []; };
  flags.forEach((f) => { const l = run[run.length - 1]; if (!(l && l.up === f.up && f.day <= l.day + rec)) close(); run.push(f); }); close(); return ev;
}

/* ---------- Graph.kt ---------- */
const MECH = ['distance|steps', 'energy.active|steps', 'distance|energy.active'];
export function graph(obs, keys, from, until, o = {}) {
  const { minDays = 14, minEffect = .3, q = .1, lags = [0, 1] } = o, S = new Map(); [...keys].sort().forEach((k) => { const d = new Map([...daily(obs, k)].filter(([x]) => x >= from && x <= until)); if (d.size >= minDays) S.set(k, d); });
  const C = []; for (const a of S.keys()) for (const b of S.keys()) { if (a === b || MECH.includes([a, b].sort().join('|'))) continue; for (const lag of lags) { if (!lag && a > b) continue; const x = [], y = []; S.get(a).forEach((v, d) => { const w = S.get(b).get(d + lag); if (w !== undefined) { x.push(v); y.push(w); } }); if (x.length < minDays) continue; const r = spearman(x, y); if (r === null) continue; C.push({ a, b, lag, n: x.length, r, p: correlationP(r, x.length) }); } }
  const keep = benjaminiHochberg(C.map((c) => c.p), q), r3 = (x) => Math.round(x * 1e3) / 1e3;
  const edges = C.filter((c, i) => keep[i] && Math.abs(c.r) >= minEffect).map((c) => ({ a: c.a, b: c.b, n: c.n, effect: r3(c.r), ci: correlationInterval(c.r, c.n).map(r3), lag: c.lag })).sort((x, y) => Math.abs(y.effect) - Math.abs(x.effect));
  return { nodes: [...S].map(([k, d]) => ({ id: k, category: KIND[k].category, n: d.size })), edges, tested: C.length, days: until - from + 1 };
}

/* ---------- ui/Parts.kt formatValue ---------- */
export function formatValue(v, unit) {
  const R = Math.round;
  if (unit === 'min') return v >= 90 ? `${Math.trunc(v / 60)} h ${R(v % 60)} min` : `${R(v)} min`;
  if (unit === 'min_after_midnight') { const m = ((v % 1440) + 1440) % 1440; return `${Math.trunc(m / 60)}:${String(Math.min(59, R(m % 60))).padStart(2, '0')}`; }
  if (unit === 'fraction') return `${R(v * 100)}%`;
  if (unit === 'count') return Math.abs(v) >= 1000 ? R(v).toLocaleString('en-US') : String(R(v));
  if (unit === 'm') return v >= 1000 ? `${(v / 1000).toFixed(1)} km` : `${R(v)} m`;
  return Math.abs(v) >= 100 ? `${R(v)} ${unit}` : `${v.toFixed(1)} ${unit}`;
}

/* ---------- core-eeg-community: SignalQualityEstimator.kt, over a window of 12-channel samples ---------- */
export function quality(win, clip = 500, flat = .05) {
  const ch = win[0].length; let c = 0, f = 0; win.forEach((s) => s.forEach((v) => { if (!Number.isFinite(v) || Math.abs(v) >= clip) c++; }));
  for (let i = 0; i < ch; i++) { let all = true; for (let k = 1; k < win.length && all; k++) if (Math.abs(win[k][i] - win[k - 1][i]) > flat) all = false; if (all) f++; }
  const clipped = c / (win.length * ch), flatline = f / ch, usable = Math.max(0, Math.min(1, 1 - flatline - clipped));
  return { usable, clipped, flatline, label: usable >= .9 && clipped < .01 ? 'Good' : usable >= .65 && clipped < .05 ? 'Fair' : 'Poor' };
}
