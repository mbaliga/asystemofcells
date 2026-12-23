/* The pool: thirteen signals around a ring, one closed line per day. The same thirteen marks later leave the ring
   for the app's constellation (GraphScreen.kt) and then its ontology. Numbers all come from ebbflow-core.js. */
import { clamp, lerp, sm, RM } from './lib.js';
import * as E from './ebbflow-core.js';
import { month, START, DAYS, KEYS } from './ebbflow-data.js';
const TAU = Math.PI * 2, INK = '#DDF1F4', TEAL = '#4FC0D3', RAD = '#C7EF9E';
export const obs = month();
export const ORDER = [...KEYS].sort((a, b) => E.CATS.indexOf(E.KIND[a].category) - E.CATS.indexOf(E.KIND[b].category) || (a < b ? -1 : 1));
const N = ORDER.length, SER = ORDER.map((k) => E.daily(obs, k)), FULL = [], LAST = START + 29;
/* what the engine would have said after each day, window and all */
for (let n = 1; n <= 30; n++) FULL.push(ORDER.map((k, i) => { const d = new Map([...SER[i]].filter(([x]) => x < START + n && x >= START + n - 28)); return d.size ? E.normalOf(k, d, [], 28, 14) : null; }));
export const FILE = E.baseline(obs, KEYS, LAST, '2026-12-01T07:00:00+05:30'), NORMAL = ORDER.map((k) => FILE.signals.find((s) => s.key === k));
export const GRAPH = E.graph(obs, KEYS, START, START + 30), HOURS = { steps: NORMAL[ORDER.indexOf('steps')].hourly, screen: NORMAL[ORDER.indexOf('screen.minutes')].hourly, hr: NORMAL[ORDER.indexOf('hr')].hourly };
export const valueOn = (i, day) => SER[i].get(START + day);
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; export const dateOf = (day) => { const d = START + day, u = new Date(d * 864e5); return `${WD[(d + 3) % 7]} ${u.getUTCDate()} ${u.getUTCMonth() === 10 ? 'Nov' : 'Dec'}`; };

/* distance from normal, in spreads, eased off far out so that a very odd day still fits */
const soft = (d) => { const a = Math.abs(d); return Math.sign(d) * Math.min(4.6, a <= 2 ? a : 2 + (a - 2) * .5); }, rad = (i, v) => 1 + .1 * soft(E.deviation(NORMAL[i], v));
const DAY = Array.from({ length: DAYS }, (_, d) => ORDER.map((_, i) => { const v = valueOn(i, d); return v === undefined ? null : rad(i, v); }));
const BAND = FULL.map((f) => ['low', 'center', 'high'].map((q) => f.map((n, i) => (n ? rad(i, n[q]) : 1))));
const ANG = ORDER.map((_, i) => (i - 6) * TAU / N), SUB = 12, PTS = N * SUB, W4 = Array.from({ length: PTS }, (_, p) => { const i = Math.floor(p / SUB), t = p % SUB / SUB, t2 = t * t, t3 = t2 * t; return [i, [(i + N - 1) % N, i, (i + 1) % N, (i + 2) % N], [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2], ANG[0] + p / PTS * TAU]; }), COS = W4.map((w) => Math.cos(w[3])), SIN = W4.map((w) => Math.sin(w[3]));
/* a smooth closed line through thirteen radii; where a day has no reading the line stops */
const curve = (r) => { const out = new Float32Array(PTS); for (let p = 0; p < PTS; p++) { const [i, ix, w] = W4[p]; if (r[i] === null || (p % SUB && r[(i + 1) % N] === null)) { out[p] = NaN; continue; } let s = 0; for (let k = 0; k < 4; k++) s += w[k] * (r[ix[k]] === null ? r[i] ?? 1 : r[ix[k]]); out[p] = s; } return out; };
const DC = DAY.map(curve), BC = BAND.map((b) => b.map(curve));

const cr = (f, q) => { const i = Math.floor(q), t = q - i, a = f((i + 23) % 24), b = f(i % 24), c = f((i + 1) % 24), d = f((i + 2) % 24); return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
/* GraphScreen.kt: Fibonacci sphere in category order, a hub for each kind */
const V = ORDER.map((_, i) => { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), t = Math.PI * (3 - Math.sqrt(5)) * i; return [Math.cos(t) * r, y, Math.sin(t) * r]; }), CI = ORDER.map((k) => E.CATS.indexOf(E.KIND[k].category));
const HUB = E.CATS.map((_, c) => { const s = [0, 0, 0]; V.forEach((v, i) => { if (CI[i] === c) v.forEach((q, j) => (s[j] += q)); }); const l = Math.hypot(...s); return s.map((q) => q / l); });
const rot = (v, yaw, pit) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy, cp = Math.cos(pit), sp = Math.sin(pit); return [x, v[1] * cp - z * sp, v[1] * sp + z * cp]; };
export const EDGE = GRAPH.edges.map((e) => ({ ...e, i: ORDER.indexOf(e.a), j: ORDER.indexOf(e.b) }));

/* Parts.kt categoryMark: each kind has its own shape, so nothing depends on telling colours apart */
export function mark(x, c, X, Y, r) { x.beginPath(); if (c === 1) { x.arc(X, Y, r, 0, TAU); return; } const [n, a0] = [[3, -Math.PI / 2], 0, [4, Math.PI / 4], [6, 0], [4, 0]][c]; for (let i = 0; i < n; i++) x.lineTo(X + r * Math.cos(a0 + i * TAU / n), Y + r * Math.sin(a0 + i * TAU / n)); x.closePath(); }
export const font = (x, s, w = 400) => { x.font = `${w} ${s}px SUSE,sans-serif`; };
function arcText(x, s, cx, cy, r, a, size, ax) { font(x, size, 500); const w = [...s].map((c) => x.measureText(c).width + .3), T = w.reduce((p, q) => p + q, 0), low = Math.sin(a) > .35; x.textAlign = 'center'; x.textBaseline = 'middle'; const len = Math.hypot(Math.sin(a) * ax, Math.cos(a)) * r; let t = -T / 2; [...s].forEach((c, i) => { const m = (t + w[i] / 2) / len; t += w[i]; const g = low ? a - m : a + m; x.save(); x.translate(cx + Math.cos(g) * r * ax, cy + Math.sin(g) * r); x.rotate(Math.atan2(Math.cos(g), -Math.sin(g) * ax) + (low ? Math.PI : 0)); x.fillText(c, 0, 0); x.restore(); }); }

/** st: D days shown, learn 0..1, hours, odd, orb, tree 0..1, pick (day or -1), hour, focus (signal), yaw, pit, text (what sits in the middle) */
export function draw(x, w, h, box, st, t, rip) {
  x.clearRect(0, 0, w, h); x.lineJoin = x.lineCap = 'round';
  const nar = w < 900, { hours, odd, orb, tree } = st, ring = (1 - orb) * (1 - hours), cx = box.cx, cy = box.cy, R = box.R, ax = box.ax || 1, fs = nar ? 15 : w > 1600 ? 20 : 17;
  const wob = (X, Y) => { let s = 0; for (const q of rip) { const d = Math.hypot(X - q.x, Y - q.y), a = t - q.t, f = d - a * 260; s += q.a * Math.sin(f * .055) * Math.exp(-(f * f) / 5200) * Math.exp(-a * 1.5); } return s; };
  const path = (c, k = 1, base = 0) => { x.beginPath(); let pen = false; for (let p = 0; p <= PTS; p++) { const q = p % PTS, v = c[q]; if (Number.isNaN(v)) { pen = false; continue; } let r = (base + (v - base) * 1) * R * k; let X = cx + COS[q] * r * ax, Y = cy + SIN[q] * r; if (rip.length) { r += wob(X, Y); X = cx + COS[q] * r * ax; Y = cy + SIN[q] * r; } pen ? x.lineTo(X, Y) : x.moveTo(X, Y); pen = true; } };
  const D = st.D, days = Math.min(30, D), n0 = clamp(Math.floor(days) - 1, 0, 29), n1 = clamp(n0 + 1, 0, 29), nf = clamp(days - 1 - n0), mixc = (k) => { const a = BC[n0][k], b = BC[n1][k], o = new Float32Array(PTS); for (let p = 0; p < PTS; p++) o[p] = lerp(a[p], b[p], nf); return o; };
  if (ring > .01 && days > .05) {
    const lo = mixc(0), mid = mixc(1), hi = mixc(2), grow = sm(0, 1.4, days), know = sm(12.4, 14.6, days);
    /* the usual range: only holds water once there are fourteen days */
    x.globalAlpha = ring * grow; path(hi, grow); { let first = true; for (let p = PTS; p >= 0; p--) { const q = p % PTS, r = lo[q] * R * grow + (rip.length ? wob(cx + COS[q] * lo[q] * R * ax, cy + SIN[q] * lo[q] * R) : 0), X = cx + COS[q] * r * ax, Y = cy + SIN[q] * r; first ? x.moveTo(X, Y) : x.lineTo(X, Y); first = false; } }
    const g = x.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.34); g.addColorStop(0, `rgba(79,192,211,${.1 + .34 * know})`); g.addColorStop(.55, `rgba(79,192,211,${.08 + .2 * know})`); g.addColorStop(1, `rgba(79,192,211,${.05 + .4 * know})`); x.fillStyle = g; x.save(); x.translate(cx, 0); x.scale(ax, 1); x.translate(-cx, 0); x.fill('evenodd'); x.restore();
    if (know < 1) { x.setLineDash([2, 6]); x.strokeStyle = TEAL; x.lineWidth = 1.2; x.globalAlpha = ring * grow * (1 - know) * .8; path(hi, grow); x.stroke(); path(lo, grow); x.stroke(); x.setLineDash([]); }
    x.globalAlpha = ring * grow * know * .9; x.strokeStyle = TEAL; x.lineWidth = 1.4; path(mid, grow); x.stroke();
    /* each day arrives in the middle and widens until it finds its place */
    for (let d = 0; d < 30; d++) { const p = clamp(D - d); if (p <= 0) break; const e = 1 - (1 - p) ** 2.6, age = clamp((D - d - 1) / 5), hot = st.pick === d; if (hot) continue; x.globalAlpha = ring * (p < 1 ? .25 + .6 * (1 - Math.abs(2 * p - 1)) + .1 : lerp(.62, .26, age)) * (1 - .45 * odd); x.strokeStyle = INK; x.lineWidth = lerp(1.7, .9, age); path(DC[d], e); x.stroke(); }
    const hot = st.pick >= 0 && st.pick < D ? st.pick : D > 30 ? 30 : -1, hp = hot === 30 ? clamp(D - 30) : 1;
    if (hot >= 0) { const e = 1 - (1 - hp) ** 2.6; x.globalAlpha = ring * Math.min(1, hp * 2.5); x.strokeStyle = RAD; x.lineWidth = nar ? 2.6 : 3.2; path(DC[hot], e); x.stroke(); x.fillStyle = RAD; ORDER.forEach((k, i) => { const r = DAY[hot][i]; if (r === null) return; const v = valueOn(i, hot), out = E.band(NORMAL[i], v) !== 'within', q = r * R * e, X = cx + Math.cos(ANG[i]) * q * ax, Y = cy + Math.sin(ANG[i]) * q; if (out) { x.globalAlpha = ring * hp * .24; x.beginPath(); x.arc(X, Y, nar ? 11 : 14, 0, TAU); x.fill(); } x.globalAlpha = ring * hp; x.beginPath(); x.arc(X, Y, out ? 5 : 2.6, 0, TAU); x.fill(); }); }
    x.globalAlpha = 1;
  }
  /* the day as a clock: midnight at the top, each signal's own hours */
  if (hours > .01) { const a = hours * (1 - orb), hR = nar ? R * .98 : R * 1.1, H = (v, m, lo = 0) => (nar ? .5 : .84) + (nar ? .72 : .4) * ((v ?? lo) - lo) / (m - lo), at = (h0) => -Math.PI / 2 + h0 / 24 * TAU, ring24 = (f) => { x.beginPath(); for (let p = 0; p <= 192; p++) { const q = p / 8 % 24, r = cr(f, q) * hR * (.2 + .8 * hours), X = cx + Math.cos(at(q)) * r * ax, Y = cy + Math.sin(at(q)) * r; const z = rip.length ? wob(X, Y) : 0; p ? x.lineTo(X + Math.cos(at(q)) * z, Y + Math.sin(at(q)) * z) : x.moveTo(X, Y); } x.closePath(); };
    const ms = Math.max(...HOURS.steps), mp = Math.max(...HOURS.screen), mh = Math.max(...HOURS.hr), lh = Math.min(...HOURS.hr), F = [(i) => H(HOURS.steps[i], ms), (i) => H(HOURS.hr[i], mh, lh) - .03, (i) => H(HOURS.screen[i], mp)];
    x.globalAlpha = a; ring24(F[0]); const g = x.createRadialGradient(cx, cy, hR * .45, cx, cy, hR * 1.22); g.addColorStop(0, 'rgba(79,192,211,.08)'); g.addColorStop(1, 'rgba(79,192,211,.62)'); x.fillStyle = g; x.save(); x.translate(cx, 0); x.scale(ax, 1); x.translate(-cx, 0); x.fill(); x.restore(); x.strokeStyle = TEAL; x.lineWidth = 1.5; x.stroke();
    x.strokeStyle = INK; x.lineWidth = 1.6; ring24(F[1]); x.stroke(); x.setLineDash([3, 6]); ring24(F[2]); x.stroke(); x.setLineDash([]);
    font(x, fs, 500); x.fillStyle = '#9CC3CA'; x.textAlign = 'center'; x.textBaseline = 'middle'; [0, 3, 6, 9, 12, 15, 18, 21].forEach((q) => { const c = at(q), r = hR * 1.22 + (nar ? 20 : 26); if (q % 6 && nar) return; x.fillText(String(q), cx + Math.cos(c) * (r * ax - (ax > 1.2 ? 14 : 0)), cy + Math.sin(c) * r); });
    const ho = st.hour, c = at(ho); x.fillStyle = RAD; [0, 1, 4].forEach((m, k) => { const r = cr(F[k], ho % 24) * hR; mark(x, m, cx + Math.cos(c) * r * ax, cy + Math.sin(c) * r, m === 0 ? 8 : 6.5); x.strokeStyle = '#071A20'; x.lineWidth = 4; x.stroke(); x.fill(); });
    x.globalAlpha = 1; }

  /* thirteen marks: around the ring, then on the sphere, then in the tree */
  const o = orb * orb * (3 - 2 * orb), e = tree * tree * (3 - 2 * tree), eI = ORDER.map((_, i) => sm(0, 1, tree * 1.5 - i / N * .5)), eC = E.CATS.map((_, c) => sm(0, 1, tree * 1.5 - c / 5 * .4)), Rs = R * (nar ? 1.14 : 1.42), Pj = (v) => { const p = rot(v, st.yaw, st.pit), s = 2.2 / (2.2 - p[2]); return [cx + p[0] * Rs * s * .86, cy + p[1] * Rs * s * .86, p[2], s]; };
  const row = box.tree.h / N, ty = (i) => box.tree.y + row * (i + .5), tx = box.tree.x + box.tree.w * (nar ? .36 : .34), hx = box.tree.x + box.tree.w * (nar ? .13 : .16), rl = R * 1.33;
  const P = ORDER.map((_, i) => { const a = [cx + Math.cos(ANG[i]) * rl * ax, cy + Math.sin(ANG[i]) * rl, 1, 1], b = o > 0 ? Pj(V[i]) : a; const g = eI[i]; return [lerp(lerp(a[0], b[0], o), tx, g ** .6), lerp(lerp(a[1], b[1], o), ty(i), g), lerp(b[2], 1, g), lerp(b[3], 1, g)]; });
  const HP = E.CATS.map((_, c) => { const b = Pj(HUB[c]), ids = CI.map((q, i) => (q === c ? i : -1)).filter((q) => q >= 0); const g = eC[c]; return [lerp(b[0], hx, g), lerp(b[1], ty(ids.reduce((p, q) => p + q, 0) / ids.length), g), lerp(b[2], 1, g)]; }), foc = st.focus, dep = (z) => lerp((z + 1) / 2, 1, e);
  if (o > .01) {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Rs * 1.1); g.addColorStop(0, `rgba(79,192,211,${.2 * o * (1 - e)})`); g.addColorStop(1, 'rgba(79,192,211,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, Rs * 1.1, 0, TAU); x.fill();
    const you = [box.tree.x + 7, cy];
    ORDER.forEach((_, i) => { const a = P[i], b = HP[CI[i]], on = e > .5 && i === foc; x.globalAlpha = o * lerp(.12 + .12 * dep(a[2]), on ? 1 : .5, e); x.strokeStyle = on ? RAD : INK; x.lineWidth = lerp(1, on ? 2.4 : 1.3, e); x.beginPath(); x.moveTo(b[0], b[1]); const m = (a[0] + b[0]) / 2; x.bezierCurveTo(lerp(m, m, e), lerp((a[1] + b[1]) / 2, b[1], e), m, lerp((a[1] + b[1]) / 2, a[1], e), a[0], a[1]); x.stroke(); });
    if (e > .02) HP.forEach((b, c) => { x.globalAlpha = e * .6; x.strokeStyle = INK; x.lineWidth = 1.3; x.beginPath(); x.moveTo(...you); x.bezierCurveTo((you[0] + b[0]) / 2, you[1], (you[0] + b[0]) / 2, b[1], b[0], b[1]); x.stroke(); });
    /* filaments, as drawFilament does them: width is strength, dashes mean opposite ways, a bead means the next day */
    const F0 = sm(.35, 1, orb) * (1 - e); if (F0 > .01) EDGE.forEach((q) => { const a = P[q.i], b = P[q.j], lit = foc < 0 || q.i === foc || q.j === foc, s = Math.abs(q.effect), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, kx = mx + (cx - mx) * .35, ky = my + (cy - my) * .35, d = ((a[2] + b[2]) / 2 + 1) / 2; x.globalAlpha = clamp((.2 + .7 * s) * (.4 + .6 * d) * (lit ? 1.25 : .16) * F0); x.strokeStyle = foc >= 0 && lit ? RAD : TEAL; x.lineWidth = 1 + 3 * s; x.setLineDash(q.effect < 0 ? [2, 8] : []); x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(kx, ky, b[0], b[1]); x.stroke(); x.setLineDash([]); if (q.lag) { const u = .8, v = .2; x.fillStyle = RAD; x.beginPath(); x.arc(v * v * a[0] + 2 * v * u * kx + u * u * b[0], v * v * a[1] + 2 * v * u * ky + u * u * b[1], 4.5, 0, TAU); x.fill(); } });
  }
  const linked = new Set(foc >= 0 ? [foc] : []); EDGE.forEach((q) => { if (q.i === foc) linked.add(q.j); if (q.j === foc) linked.add(q.i); });
  const ringMarks = (1 - hours) * (1 - o); [...P.keys()].sort((a, b) => P[a][2] - P[b][2]).forEach((i) => {
    const p = P[i], d = dep(p[2]), li = foc < 0 || linked.has(i), r = lerp(4.2, lerp(9 * p[3], 7.5, e), o); if (o < .02 && ringMarks < .02) return;
    const A = lerp(ringMarks * .62 * st.marks * (E.band(NORMAL[i], valueOn(i, 30) ?? NORMAL[i].center) === 'within' ? 1 : 1 - odd), lerp((.35 + .65 * d) * (li ? 1 : .4), i === foc ? 1 : .85, e), o); x.globalAlpha = A; x.fillStyle = i === foc && o > .5 ? RAD : INK; mark(x, CI[i], p[0], p[1], r); x.fill();
    if (i === foc && o > .5) { x.globalAlpha = o * .9; x.strokeStyle = RAD; x.lineWidth = 1.6; x.beginPath(); x.arc(p[0], p[1], r * 1.8, 0, TAU); x.stroke(); }
    const show = Math.max(sm(.55, 1, tree), (1 - sm(0, .3, tree)) * ((d > .45 || i === foc) && (li || d > .7) ? sm(.6, 1, orb) : 0)); if (show > .02) { const L = E.KIND[ORDER[i]].label, on = i === foc; font(x, fs, on ? 700 : 500); const tw = x.measureText(L).width; x.globalAlpha = show * lerp((li ? 1 : .45) * (.5 + .5 * d), 1, e); x.textBaseline = 'middle'; let right = e > .5 || p[0] < cx + 10 && p[0] + r * 1.5 + tw + 8 < w; if (e < .5 && p[0] >= cx + 10) right = p[0] + r * 1.6 + tw + 8 < w; x.textAlign = right ? 'left' : 'right'; const X = p[0] + (right ? 1 : -1) * (r * 1.4 + 8); x.fillStyle = on ? RAD : INK; x.fillText(L, X, p[1] + 1); if (e > .5 && !nar) { font(x, 16, 400); x.globalAlpha = (e - .5) * 2 * .78; x.fillStyle = INK; const c1 = tx + 250; x.fillText({ sum: 'added up over the day', mean: 'averaged over the day', last: 'newest reading counts' }[E.KIND[ORDER[i]].rollup], c1, p[1] + 1); } } });
  if (o > .02 && e < .98) HP.forEach((b, c) => { x.globalAlpha = o * (1 - e) * (.35 + .35 * dep(b[2])); x.strokeStyle = INK; x.lineWidth = 1.4; mark(x, c, b[0], b[1], nar ? 5 : 6); x.stroke(); });
  if (e > .02) { HP.forEach((b, c) => { x.globalAlpha = sm(.5, 1, tree); x.fillStyle = TEAL; mark(x, c, b[0], b[1], 7); x.fill(); font(x, fs, 700); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TEAL; x.fillText(E.TITLE[E.CATS[c]], b[0], b[1] - 19); }); x.fillStyle = INK; x.beginPath(); x.arc(box.tree.x + 7, cy, 6, 0, TAU); x.fill(); font(x, fs, 700); x.textAlign = 'left'; x.fillText('You', box.tree.x, cy - 20); }
  /* names of the five kinds, set along the ring */
  const kinds = ringMarks * st.marks * (1 - odd); if (kinds > .02) { x.fillStyle = '#A9CCD3'; x.globalAlpha = kinds; E.CATS.forEach((c, k) => { const ids = CI.map((q, i) => (q === k ? i : -1)).filter((q) => q >= 0); arcText(x, E.TITLE[c], cx, cy, rl + (nar ? 15 : 19), ANG[ids[0]] + (ANG[ids[ids.length - 1]] - ANG[ids[0]]) / 2, fs, ax); }); }
  /* the odd day says its numbers */
  if (odd > .02 && ring > .02) { x.textBaseline = 'middle'; x.textAlign = 'left'; ORDER.forEach((k, i) => { const v = valueOn(i, 30), nn = NORMAL[i]; if (E.band(nn, v) === 'within') return; const r = Math.max(DAY[30][i] * R, rl) + (nar ? 13 : 20), X = cx + Math.cos(ANG[i]) * (r * ax + (ax > 1.2 ? 4 : 0)), Y = cy + Math.sin(ANG[i]) * r; x.globalAlpha = odd * ring; x.fillStyle = INK; font(x, fs, 500); x.fillText(E.KIND[k].label.replace('Heart rate variability', nar ? 'Variability' : 'Heart rate variability').replace('Resting heart rate', nar ? 'Resting rate' : 'Resting heart rate').replace('Sleep midpoint', nar ? 'Midpoint' : 'Sleep midpoint'), X, Y - (nar ? 9 : 11)); x.fillStyle = RAD; font(x, nar ? 17 : fs * 1.3, 600); x.fillText(E.formatValue(v, nn.unit), X, Y + (nar ? 9 : 12)); }); }
  /* what day it is: over the words on a wide screen, in the middle of the ring on a phone */
  const m = st.text; if (m && m[0] && orb < .5) { x.globalAlpha = 1 - orb * 2; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; if (nar) { font(x, 34, 300); x.fillText(m[0], cx, cy - (m[1] ? 8 : 0)); if (m[1]) { font(x, 15, 500); x.fillStyle = '#A9CCD3'; x.fillText(m[1], cx, cy + 18); } } else { font(x, 20, 600); x.fillStyle = TEAL; x.fillText(m[1] ? `${m[0]}, ${m[1]}` : m[0], cx, box.over); } }
  x.globalAlpha = 1; return P;
}
