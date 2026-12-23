import { $, $$, clamp, lerp, sm, RM, fitCanvas, chrome } from './lib.js';
import * as E from './typewright-engine.js';
import { GL, RAW, ERAS, SCRIPTS, ECON } from './typewright-data.js';
import { base, unpack, KERN, NOTICE, LICENSE, URL_ } from './typewright-font.js';
import { build } from './typewright-ttf.js';
chrome();
const RED = '#C4291C', INK = '#111', PAPER = '#F4F2EC', TAU = 7, hold = $('.hold'), rig = $('.rig'), over = $('.over'), nar = () => innerWidth < 820, el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
const raw = (ch) => RAW[ch].map((s) => { let a = 0, b = 0; return s.split(' ').map((q) => { const [x, y] = q.split(',').map(Number); a += x; b += y; return [a, b]; }); });

/* ---------- the letter, in each of its states ---------- */
const TR = raw('R'), LINES = TR.map(E.asLines), full = (S) => S.map((s) => (s.length === 2 ? E.asLines([s[0], s[1]])[0] : s)), FINAL = unpack('R').map(full);
const TOL = Array.from({ length: 26 }, (_, i) => .25 * 24 ** (i / 25)), memo = [], fitAt = (i) => memo[i] || (memo[i] = (() => { const c = TR.map((p) => E.finish(p, TOL[i])); return { c, n: E.count(c).on }; })()), MACH = fitAt(25).c;
const FOUND = E.checks(LINES), LEFT = E.checks(MACH); $('.found').textContent = FOUND.length;
/* outward from the ink at every traced point, for the reviewer's red marks */
const NORM = {}; TR.forEach((P) => P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; NORM[p.join()] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }));
/* which of the three repairs moves which control point: 0 the shoulder and bowl, 1 the stem, 2 the foot */
const NODE = [[0, 1, 2, 2, 0, 0, 0, 1, 0], [0, 0, 0, 0]], HAND = [[1, 1, 2, 2, 0, 0, 0, 1, 0], [0, 0, 0, 0]];
const mixP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const repaired = (f) => MACH.map((S, k) => S.map((s, i) => { const F = FINAL[k][i], n = S.length, g = [NODE[k][i], HAND[k][i], HAND[k][i], NODE[k][(i + 1) % n]]; return s.map((p, j) => mixP(p, F[j], f[g[j]])); }));
let cur = FINAL.map((S) => S.map((s) => s.map((p) => [...p]))), edited = false;
/* every traced point knows the drawn point nearest to it, and one trace point stays behind for each */
const NODES = MACH.flat().map((s) => s[0]), FALL = TR.flat().map((p, i) => { let b = 0, d = 1e9; NODES.forEach((n, j) => { const q = Math.hypot(n[0] - p[0], n[1] - p[1]); if (q < d) { d = q; b = j; } }); return { p, b, d, r: (i * 73 % 124) / 124 }; }); NODES.forEach((_, j) => { const m = FALL.filter((f) => f.b === j).sort((a, b) => a.d - b.d)[0]; if (m) m.keep = true; });

/* ---------- scenes ---------- */
const S = [['hero', .7], ['close', 1.2], ['back', 1.3], ['fit', 1.9], ['turn', 1.1], ['three', 1.3], ['comb', 1.4], ['many', 1.5], ['space', 1.3], ['kern', 1.2]].map(([id, w]) => ({ id, w })), total = S.reduce((a, s) => a + s.w, 0); { let a = 0; S.forEach((s) => { s.a = a / total; a += s.w; s.b = a / total; }); } rig.style.height = `${100 + total * 82}vh`;
$('.dots').innerHTML = S.map(() => '<li></li>').join(''); const dots = $$('.dots li'), caps = S.map((s) => $(`.c[data-s=${s.id}]`)), IX = Object.fromEntries(S.map((s, i) => [s.id, i]));
let now = 0, prog = 0;
const at = (id) => { const s = S[IX[id]]; return clamp((prog - s.a) / (s.b - s.a)); }, after = (id) => prog >= S[IX[id]].b;

/* a camera: s pixels per unit, looking at font point f, held at screen point p */
const box = (b, r) => { const s = Math.min((r[2] - r[0]) / (b[2] - b[0]), (r[3] - r[1]) / (b[3] - b[1])); return { s, f: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], p: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2] }; };
const mix = (a, b, t) => ({ s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)), f: mixP(a.f, b.f, t), p: mixP(a.p, b.p, t) });
const area = (w, h) => (nar() ? [w * .3, 74, w - 30, h * .555] : [w * .42, 78, w * .95, h - 52]), strip = (w, h) => (nar() ? [14, 84, w - 14, h * .5] : [w * .4, h * .16, w * .965, h * .84]);
/* one row of letters with the R's own spacing and the A V pair in it */
const sb = { l: 62, r: 12, mine: false }, kv = { v: -90, mine: false }; const R0 = [62, 12];
const spaceNow = () => { if (sb.mine) return sb; const u = after('space') ? 1 : at('space'), t = sm(.5, .8, u); return { l: lerp(108, 62, t), r: lerp(96, 12, t) }; };
const kernNow = () => (kv.mine ? kv.v : -90 * (after('kern') ? 1 : sm(.32, .72, at('kern'))));
const setRow = (word, sp, k) => { let x = 0; return [...word].map((ch, i) => { if (k && ch === 'V' && word[i - 1] === 'A') x += k; const o = { ch, x, w: GL[ch][0] }; if (ch === 'R') { o.x = x + sp.l - 62; o.w = sp.l + 430 + sp.r; } const q = { ch, o: o.x, x, w: o.w }; x += o.w; return q; }); };
const MIR = 'MIRROR', TRA = 'TRAVEL';
function cam(id, w, h) {
  const a = area(w, h), n = nar();
  if (id === 'close') return box([292, 578, 398, 690], n ? [0, 60, w, h * .57] : [w * .38, 30, w, h - 10]);
  if (id === 'comb') return box([40, -70, 540, 800], n ? [w * .2, 76, w - 26, h * .56] : a);
  if (id === 'many') { const p = plot(w, h), t = after('many') ? 1 : sm(.32, .72, at('many')), s = p.big / 700; return { s, f: [277, 350], p: [p.X(Math.exp(lerp(Math.log(124), Math.log(13), t))), p.y0] }; }
  if (id === 'space' || id === 'kern') { const wide = strip(w, h), word = id === 'space' ? MIR : TRA, sp = id === 'space' ? { l: 108, r: 96 } : { l: sb.mine ? sb.l : 62, r: sb.mine ? sb.r : 12 }, row = setRow(word, sp, 0), W = row[row.length - 1].x + row[row.length - 1].w, i = id === 'space' ? 2 : 1, s = Math.min((wide[2] - wide[0]) / W, (wide[3] - wide[1]) / 760), live = setRow(word, id === 'space' ? spaceNow() : sp, 0), LW = live[live.length - 1].x + live[live.length - 1].w, x0 = (wide[0] + wide[2]) / 2 - LW * s / 2, base = n ? wide[1] + 700 * s + 24 : (wide[1] + wide[3]) / 2 + 10 * s; return { s, f: [0, 0], p: [x0 + live[i].o * s, base], x0, base }; }
  return box([62, 0, 492, 700], a);
}
function plot(w, h) { const n = nar(), x0 = n ? 112 : w * .4 + 128, x1 = w * (n ? .95 : .955), top = n ? 78 : 86, bot = n ? h * .56 - 24 : h - 78, big = n ? 40 : 70, rows = ECON.length, g = (bot - top - big - 14) / rows; return { X: (v) => x0 + (Math.log(v) - Math.log(11)) / (Math.log(1500) - Math.log(11)) * (x1 - x0), y0: top + big / 2, Y: (i) => top + big + 14 + g * (i + .5), x0, x1, bot, big, n }; }

/* ---------- drawing ---------- */
const cv = $('.sheet'), get = fitCanvas(cv, 2); let C = null;
const PX = (p) => C.p[0] + (p[0] - C.f[0]) * C.s, PY = (p) => C.p[1] - (p[1] - C.f[1]) * C.s;
const trace = (x, cs, X = PX, Y = PY) => cs.forEach((S) => { S.forEach((s, i) => { if (!i) x.moveTo(X(s[0]), Y(s[0])); s.length === 2 ? x.lineTo(X(s[1]), Y(s[1])) : x.bezierCurveTo(X(s[1]), Y(s[1]), X(s[2]), Y(s[2]), X(s[3]), Y(s[3])); }); x.closePath(); });
const cache = {}, glyph = (ch) => (ch === 'R' ? cur : ch === yours.ch && yours.cs ? yours.cs : cache[ch] || (cache[ch] = unpack(ch)));
const yours = { ch: 'O', cs: null, w: 0 };
const F = [0, 0, 0], pressed = [false, false, false]; let busy = 0;
const TOTXT = { extrema: 'The curve now turns where there is no point.', miss: 'A point is just off a guide, close enough to look like a slip.', semi: 'A line is almost upright, and not quite.', jaggy: 'There is a small kink where two lines meet.', collinear: 'Two lines run on in the same direction, so one point is spare.', short: 'There is a segment too short to see.' };
function draw(dt) {
  const [x, w, h] = get(), n = nar(), s = S[now]; x.clearRect(0, 0, w, h); x.save(); x.beginPath(); n ? x.rect(0, 0, w, h * .575) : x.rect(w * .375, 0, w, h); x.clip(); const u = clamp((prog - s.a) / (s.b - s.a)), k = now ? sm(0, s.id === 'close' ? .5 : .3, u) : 1; C = now ? mix(cam(S[now - 1].id, w, h), cam(s.id, w, h), k) : cam(s.id, w, h);
  /* repairs: pressed by the visitor, or done for them near the end of the scene */
  const u3 = at('three'), passed = after('three'); [0, 1, 2].forEach((i) => { const t = pressed[i] || passed || u3 > .66 + i * .1 ? 1 : 0; F[i] = RM.matches ? t : lerp(F[i], t, 1 - Math.exp(-dt * 9)); if (Math.abs(F[i] - t) > .002) busy = 1; else F[i] = t; });
  const past = (id) => now > IX[id], on = (id) => s.id === id, uf = past('fit') ? 1 : on('fit') ? clamp((u - .2) / .62) : 0, ti = Math.round(uf * 25);
  const cs = now >= IX.comb ? cur : now === IX.three ? repaired(F) : uf > 0 ? fitAt(ti).c : LINES, lone = now <= IX.many;
  /* guides, from the scene where they start to matter */
  const gd = on('back') ? sm(.1, .35, u) : now > IX.back && now < IX.many ? 1 : on('many') ? 1 - k : 0;
  if (gd > 0) { x.globalAlpha = gd; x.font = '15px Archivo,sans-serif'; x.fillStyle = '#6B675F'; x.textBaseline = 'bottom'; x.textAlign = 'left'; const xl = n ? 20 : w * .42, xr = PX([40, 0]) - 6; [['baseline', 0], ['x-height', 500], ['capitals', 700]].forEach(([t, y]) => { const Y = PY([0, y]); x.fillRect(xl, Y - .5, Math.max(0, xr - xl), 1); x.fillRect(PX([510, 0]), Y - .5, Math.max(0, (n ? w - 24 : w * .95) - PX([510, 0])), 1); if (!n) x.fillText(t, xl, Y - 4); }); x.globalAlpha = 1; }
  if (on('many') || (on('space') && k < .4)) dotplot(x, w, h, on('many') ? sm(.12, .4, u) : 1 - k * 2.5);
  if (lone || k < 1) { x.fillStyle = INK; x.beginPath(); trace(x, cs); x.fill('evenodd'); }
  /* the traced points, and their fall */
  if (now <= IX.turn) { const a0 = on('turn') ? 1 - sm(0, .2, u) : 1, z = n ? 2.3 : 2.9, zz = on('close') || (on('back') && k < 1) ? lerp(z, z * 2.6, on('close') ? k : 1 - k) : z; x.fillStyle = RED; FALL.forEach((f) => { const q = f.keep ? 0 : clamp((uf - f.r * .55) / .45); if (q >= 1) return; const X = PX(f.p), Y = PY(f.p) + q * q * h * (n ? .3 : .62); if (X < -20 || X > w + 20 || Y > h + 20 || Y < -20) return; const m = f.keep ? sm(.6, .95, uf) : 0; if (m >= 1) return; x.globalAlpha = a0 * (f.keep ? 1 - m : 1 - q * q); x.beginPath(); x.arc(X, Y, zz, 0, TAU); x.fill(); }); x.globalAlpha = 1; }
  /* what the checks found */
  if (on('back') || (on('fit') && u < .2)) { const t = on('back') ? sm(.25, .85, u) : 1 - sm(0, .2, u), N = Math.round(FOUND.length * t); $('.found').textContent = on('back') ? Math.max(1, N) : FOUND.length; x.strokeStyle = RED; x.lineWidth = n ? 1.3 : 1.8; x.beginPath(); const seen = {}, g = n ? 5 : 8; FOUND.slice(0, N).forEach((f) => { const id = f[2] + ',' + f[3], c = (seen[id] = (seen[id] || 0) + 1), v = NORM[id] || [0, 1], r = (n ? 6 : 10) + (c - 1) * g * 1.45, X = PX([f[2], f[3]]), Y = PY([f[2], f[3]]); x.moveTo(X + v[0] * r, Y - v[1] * r); x.lineTo(X + v[0] * (r + g), Y - v[1] * (r + g)); }); x.stroke(); x.globalAlpha = 1; }
  if (on('fit')) $('.tol').textContent = uf <= 0 ? 'nothing at all' : `${TOL[ti] < 1 ? 'less than a unit' : (Math.round(TOL[ti] * 10) / 10) + ' units'}`;
  /* points and handles */
  const hd = on('fit') ? 0 : on('turn') ? sm(.12, .42, u) : now > IX.turn && now < IX.many ? 1 : on('many') ? 1 - sm(0, .2, u) : 0, nd = on('fit') ? sm(.5, .95, uf) : hd;
  if (on('turn')) { const t = sm(.4, .7, u) * (1 - sm(.92, 1, u)); if (t > 0) { x.globalAlpha = t * .8; x.fillStyle = RED; cs.flat().forEach((q, i, A) => { if (E.straight(q)) return; [[q[0], q[1]], [q[3], q[2]]].forEach(([p, c]) => { const dx = Math.abs(p[0] - c[0]), dy = Math.abs(p[1] - c[1]); if (Math.min(dx, dy) > 3) return; const L = (n ? 34 : 60) * t; if (dx < dy) x.fillRect(PX(p) - .75, PY(p) - L, 1.5, L * 2); else x.fillRect(PX(p) - L, PY(p) - .75, L * 2, 1.5); }); }); x.globalAlpha = 1; } }
  if (nd > 0) {
    x.lineWidth = 1.6; x.strokeStyle = RED; const dr = (c) => c.forEach((S) => S.forEach((q) => { if (E.straight(q) || hd <= 0) return; [[q[0], q[1]], [q[3], q[2]]].forEach(([p, c]) => { const e = mixP(p, c, hd); x.beginPath(); x.moveTo(PX(p), PY(p)); x.lineTo(PX(e), PY(e)); x.stroke(); x.fillStyle = RED; x.beginPath(); x.arc(PX(e), PY(e), n ? 4 : 5, 0, TAU); x.fill(); }); })); dr(cs);
    x.globalAlpha = nd; const z = (n ? 4 : 5.5) * nd; cs.forEach((S) => S.forEach((q) => { x.fillStyle = PAPER; x.lineWidth = 2; x.beginPath(); x.rect(PX(q[0]) - z, PY(q[0]) - z, z * 2, z * 2); x.fill(); x.stroke(); })); x.globalAlpha = 1;
  }
  if (on('comb')) comb(x, cs, sm(.12, .45, u));
  if (on('space') || on('kern')) {
    const spc = on('space'), sp = spc ? spaceNow() : { l: sb.mine ? sb.l : 62, r: sb.mine ? sb.r : 12 }, kr = spc ? 0 : kernNow(), row = setRow(spc ? MIR : TRA, sp, kr), i0 = spc ? 2 : 1, a = sm(spc ? .1 : 0, .35, u); x.fillStyle = INK; x.globalAlpha = a; const ox = PX([0, 0]) - row[i0].o * C.s, Y0 = PY([0, 0]);
    row.forEach((q, i) => { if (i === i0 && k < 1) return; x.beginPath(); trace(x, glyph(q.ch), (p) => ox + (q.o + p[0]) * C.s, (p) => Y0 - p[1] * C.s); x.fill('evenodd'); });
    const sizes = n ? [.42] : [.4, .17]; let yy = Y0; sizes.forEach((z, j) => { yy += n ? 334 * C.s + 56 : (j ? 300 : 590) * C.s; const zs = C.s * z, zx = ox; x.beginPath(); row.forEach((q) => trace(x, glyph(q.ch), (p) => zx + (q.o + p[0]) * zs, (p) => yy - p[1] * zs)); x.fill('evenodd'); });
    x.fillStyle = RED; if (spc) { x.globalAlpha = a * .16; const m = row[i0]; x.fillRect(ox + m.x * C.s, Y0 - 740 * C.s, sp.l * C.s, 780 * C.s); x.fillRect(ox + (m.x + m.w - sp.r) * C.s, Y0 - 740 * C.s, sp.r * C.s, 780 * C.s); x.globalAlpha = a; x.fillRect(ox + m.x * C.s - 1, Y0 - 740 * C.s, 2, 780 * C.s + 20); x.fillRect(ox + (m.x + m.w) * C.s - 1, Y0 - 740 * C.s, 2, 780 * C.s + 20); put(hs.l, ox + m.x * C.s, Y0 + 40 * C.s + 30); put(hs.r, ox + (m.x + m.w) * C.s, Y0 + 40 * C.s + 30); $('.sb').textContent = `Left ${Math.round(sp.l)}, right ${Math.round(sp.r)}.${Math.abs(sp.l - 62) + Math.abs(sp.r - 12) < 3 ? ' That is how it was drawn.' : ''}`; }
    else { const v = row[3], xa = ox + (row[2].x + row[2].w) * C.s, xv = ox + v.x * C.s; x.globalAlpha = a * .16; x.fillRect(Math.min(xa, xv), Y0 - 740 * C.s, Math.abs(xa - xv), 780 * C.s); x.globalAlpha = a; x.fillRect(xv - 1, Y0 - 740 * C.s, 2, 780 * C.s + 20); put(hs.k, xv, Y0 + 40 * C.s + 30); $('.kv').textContent = `A V, ${kr < -.5 ? '−' + Math.abs(Math.round(kr)) : Math.round(Math.abs(kr))}.${kr < -70 && kr > -110 ? ' About there.' : ''}`; } x.globalAlpha = 1;
  }
  x.restore();
  if (on('three')) mk.forEach((b, i) => put(b, PX(MK[i]), PY(MK[i])));
  if (on('comb')) pts.forEach((o) => { const p = o.get(); put(o.b, PX(p), PY(p)); });
  /* the count */
  const cnt = now < IX.fit ? 124 : on('fit') ? (uf <= 0 ? 124 : fitAt(ti).n) : on('many') ? Math.round(Math.exp(lerp(Math.log(124), Math.log(13), sm(.32, .72, u)))) : 13; const b = $('.tally b'); if (b.textContent !== String(cnt)) b.textContent = cnt; $('.tally').classList.toggle('on', now > 0 && now < IX.space && !on('close') && !(n && on('many')));
}
const put = (b, x, y) => { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
function comb(x, cs, t) {
  if (t <= 0) return; const K = 9500 * t, N = 26; x.strokeStyle = RED; x.lineWidth = 1; cs.forEach((S) => S.forEach((q) => { if (E.straight(q)) return; const tip = []; for (let i = 0; i <= N; i++) { const u = i / N, p = E.at(q, u), k = E.curvature(q, u), a = E.at(q, Math.max(0, u - .01)), b = E.at(q, Math.min(1, u + .01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = Math.min(150, Math.abs(k) * K) * (k < 0 ? 1 : -1), e = [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; tip.push(e); x.globalAlpha = .5; x.beginPath(); x.moveTo(PX(p), PY(p)); x.lineTo(PX(e), PY(e)); x.stroke(); } x.globalAlpha = 1; x.beginPath(); tip.forEach((e, i) => (i ? x.lineTo(PX(e), PY(e)) : x.moveTo(PX(e), PY(e)))); x.stroke(); }));
}
function dotplot(x, w, h, a) {
  if (a <= 0) return; const p = plot(w, h), r = p.n ? 2.6 : 4; x.textBaseline = 'middle'; x.font = `${p.n ? 15 : 16}px Archivo,sans-serif`; x.textAlign = 'left';
  ECON.forEach(([t, v], i) => { const y = p.Y(i), b = clamp(a * 2 - i / ECON.length); x.globalAlpha = b; x.fillStyle = '#3B3933'; x.fillText(t, p.n ? 14 : p.x0 - 128, y); x.globalAlpha = b * .42; x.fillStyle = INK; v.forEach((q) => { x.beginPath(); x.arc(p.X(q), y, r, 0, TAU); x.fill(); }); });
  x.globalAlpha = a; x.fillStyle = '#6B675F'; x.textAlign = 'center'; (p.n ? [20, 50, 100, 300, 1000] : [20, 50, 100, 200, 500, 1000]).forEach((v) => x.fillText(v.toLocaleString('en-US'), p.X(v), p.bot + 14)); x.globalAlpha = 1; x.textAlign = 'left';
}

/* ---------- things to press and pull ---------- */
const MK = [[179, 700], [105, 72], [84, 0]], todo = $$('.todo li'), mk = ['Fix the shoulder', 'Straighten the stem', 'Flatten the foot'].map((t, i) => { const b = el('button', 'mk'); b.type = 'button'; b.setAttribute('aria-label', t); b.addEventListener('click', () => { pressed[i] = true; marks(); kick(); }); over.append(b); return b; });
function marks() { const u = at('three'), p = after('three'); let all = true; mk.forEach((b, i) => { const k = pressed[i] || p || u > .66 + i * .1; b.classList.toggle('ok', k); b.tabIndex = k ? -1 : 0; todo[i].classList.toggle('ok', k); all = all && k; }); $('.done').hidden = !all; }
const pull = (b, move, end) => { let g = null; b.addEventListener('pointerdown', (e) => { g = [e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); }); b.addEventListener('pointermove', (e) => { if (!g) return; const d = [e.clientX - g[0], e.clientY - g[1]]; g = [e.clientX, e.clientY]; move(d[0] / C.s, -d[1] / C.s); kick(); }); const up = () => { if (g) { g = null; end && end(); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('keydown', (e) => { const q = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[e.key]; if (!q) return; e.preventDefault(); move(...q); end && end(); kick(); }); };
const pts = [], hand = (k, i, j) => { const b = el('button', 'pt' + (j ? ' h' : '')); b.type = 'button'; b.setAttribute('aria-label', j ? 'Handle, move with the arrow keys' : 'Point, move with the arrow keys'); const o = { b, get: () => cur[k][i][j] }; pts.push(o); over.append(b); pull(b, (dx, dy) => { shift(k, i, j, dx, dy); status(); }, compileSoon); };
FINAL.forEach((S, k) => S.forEach((_, i) => hand(k, i, 0))); FINAL.forEach((S, k) => S.forEach((q, i) => { if (!E.straight(q)) { hand(k, i, 1); hand(k, i, 2); } }));
const hs = {}; [['l', 'Space on the left'], ['r', 'Space on the right'], ['k', 'Gap between A and V']].forEach(([k, t]) => { const b = el('button', k === 'k' ? 'kvh' : 'sbh'); b.type = 'button'; b.setAttribute('aria-label', t); hs[k] = b; over.append(b); pull(b, (dx) => { if (k === 'k') { if (!kv.mine) { kv.v = kernNow(); kv.mine = true; } kv.v = clamp(kv.v + dx, -260, 120); } else { if (!sb.mine) { Object.assign(sb, spaceNow()); sb.mine = true; } if (k === 'l') sb.l = clamp(sb.l - dx, -40, 240); else sb.r = clamp(sb.r + dx, -60, 240); } }, compileSoon); });
$('#drawn').addEventListener('click', () => { Object.assign(sb, { l: R0[0], r: R0[1], mine: true }); compileSoon(); kick(); });
$('#reset').addEventListener('click', () => { cur = FINAL.map((S) => S.map((s) => s.map((p) => [...p]))); edited = false; status(); compileSoon(); kick(); });
/* moving a point carries its handles; moving a handle keeps a smooth join smooth */
function shift(k, i, j, dx, dy) {
  const S = cur[k], n = S.length, q = S[i], prev = S[mod(i - 1, n)], next = S[(i + 1) % n]; edited = true; const mv = (p) => { p[0] += dx; p[1] += dy; }, lineUp = (s) => { if (s._l) { s[1] = mixP(s[0], s[3], 1 / 3); s[2] = mixP(s[0], s[3], 2 / 3); } };
  if (j === 0) { mv(q[0]); prev[3] = [...q[0]]; if (!q._l) mv(q[1]); if (!prev._l) mv(prev[2]); lineUp(q); lineUp(prev); return; }
  const joint = j === 1 ? q[0] : q[3], other = j === 1 ? prev : next, oj = j === 1 ? 2 : 1, a = E.sub(q[j], joint), b = E.sub(other[oj], joint), la = Math.hypot(...a), lb = Math.hypot(...b), smooth = la && lb && E.dot(a, b) / (la * lb) < -.995; mv(q[j]); if (smooth) { const c = E.sub(q[j], joint), l = Math.hypot(...c) || 1; if (!other._l) other[oj] = [joint[0] - c[0] / l * lb, joint[1] - c[1] / l * lb]; else if (Math.abs(b[0]) > Math.abs(b[1])) q[j][1] = joint[1]; else q[j][0] = joint[0]; }
}
const mod = (a, n) => ((a % n) + n) % n, flag = () => cur.forEach((S, k) => S.forEach((s, i) => { s._l = E.straight(FINAL[k][i]); })); const _fix = () => flag(); _fix();
function status() { _fix(); const f = E.checks(cur); $('[data-s=comb] .live').textContent = f.length ? `${f.length === 1 ? 'One thing' : f.length + ' things'} to look at. ${TOTXT[f[0][0]]}` : 'Thirteen points, and nothing to say about them.'; $('#reset').hidden = !edited; }

/* ---------- the font, written here and used by the page ---------- */
let face = null, tm = 0; const letters = () => base().map((g) => (g.ch === 'R' ? { ch: 'R', w: Math.round((sb.mine ? sb.l : 62) + 430 + (sb.mine ? sb.r : 12)), cs: cur.map((S) => S.map((s) => { const m = (p) => [p[0] + (sb.mine ? sb.l - 62 : 0), p[1]]; return E.straight(s, .5) ? [m(s[0]), m(s[3])] : s.map(m); })) } : g.ch === yours.ch && yours.cs ? { ch: g.ch, w: yours.w, cs: yours.cs } : g));
const make = (family) => build(letters(), { family, kern: KERN.map(([a, b, v]) => (a === 'A' && b === 'V' && kv.mine ? [a, b, kv.v] : [a, b, v])), notice: NOTICE, license: LICENSE, licenseUrl: URL_ });
function compileSoon() { clearTimeout(tm); tm = setTimeout(async () => { if (!window.FontFace) return; try { const f = new FontFace('Live', make('Live').buffer); await f.load(); document.fonts.add(f); if (face) document.fonts.delete(face); face = f; peek(); grow(); } catch (e) {} }, 90); }

/* ---------- scroll ---------- */
let raf = 0, last = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(loop); }, vis = (e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
function loop(t) { raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; busy = 0; if (document.hidden) return; onScroll(); if (vis(rig)) draw(dt); if (vis(ers)) eras(dt); if (vis(scs)) scripts(); if (fall) peekDraw(t); if (armed && !vis(slate)) arm(false); if (busy || fall) kick(); }
function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1; if (i !== now || !hold.dataset.at) { now = i; hold.dataset.at = S[i].id; caps.forEach((c, j) => c.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); if (S[i].id === 'comb') status(); } marks();
  const over60 = (e) => { const q = e.getBoundingClientRect(); return q.top < 34 && q.bottom > 34; }, bar = $('.bar'); bar.classList.toggle('dark', over60(ers) || over60($('#now'))); bar.classList.toggle('red', over60(scs));
}

/* ---------- the rest of the alphabet ---------- */
const chart = $('.chart'), order = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'], pk = el('div', 'peek'), pc = el('canvas'); pc.setAttribute('role', 'img'); pk.append(pc); chart.before(pk); const pget = fitCanvas(pc, 2); let pick = 'T', fall = 0;
order.forEach((ch) => { const b = el('button'), n = GL[ch][2].flat().length; b.type = 'button'; b.dataset.ch = ch; b.innerHTML = `<b></b><span><s>${GL[ch][1].toLocaleString('en-US')}</s>${n}</span>`; b.firstChild.textContent = ch; b.setAttribute('aria-label', `${ch}, ${GL[ch][1]} points before, ${n} now`); b.addEventListener('click', () => { pick = ch; press(); fall = performance.now(); kick(); }); chart.append(b); });
const press = () => { $$('button', chart).forEach((b) => b.setAttribute('aria-pressed', b.dataset.ch === pick)); pc.setAttribute('aria-label', `${pick}: ${GL[pick][1]} traced points, then ${GL[pick][2].flat().length} drawn ones`); };
let rawOf = {}; function peekDraw(t) {
  const [x, w, h] = pget(), P = rawOf[pick] || (rawOf[pick] = raw(pick)), Q = glyph(pick).map(full), A = P.flat(), xs = A.map((p) => p[0]), ys = A.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(0, ...ys), y1 = Math.max(700, ...ys), m = nar() ? 70 : 30, s = Math.min((w - 40) / Math.max(420, x1 - x0), (h - m - 40) / (y1 - y0)), X = (p) => w / 2 + (p[0] - (x0 + x1) / 2) * s, Y = (p) => m + (y1 - p[1]) * s, u = RM.matches || !fall ? 1 : clamp((t - fall) / 2600), d = clamp((u - .28) / .72);
  if (u >= 1) fall = 0; x.clearRect(0, 0, w, h); x.fillStyle = INK; x.beginPath(); trace(x, d < .5 ? P.map(E.asLines) : Q, X, Y); x.fill('evenodd'); x.fillStyle = RED; const st = Math.max(1, Math.floor(A.length / 700));
  A.forEach((p, i) => { if (i % st) return; const q = clamp((d - (i * 73 % 97) / 97 * .5) / .5); if (q >= 1) return; x.globalAlpha = 1 - q * q; x.beginPath(); x.arc(X(p), Y(p) + q * q * h * .5, 2.4, 0, TAU); x.fill(); }); const g = sm(.6, 1, d); if (g > 0) { x.globalAlpha = g; x.strokeStyle = RED; x.lineWidth = 1.6; Q.flat().forEach((q) => { if (!E.straight(q)) [[q[0], q[1]], [q[3], q[2]]].forEach(([a, b]) => { x.beginPath(); x.moveTo(X(a), Y(a)); x.lineTo(X(b), Y(b)); x.stroke(); x.fillStyle = RED; x.beginPath(); x.arc(X(b), Y(b), 3.2, 0, TAU); x.fill(); }); x.fillStyle = PAPER; x.lineWidth = 2; x.beginPath(); x.rect(X(q[0]) - 4.5, Y(q[0]) - 4.5, 9, 9); x.fill(); x.stroke(); }); } x.globalAlpha = 1;
}
const peek = () => peekDraw(performance.now()); new ResizeObserver(() => { if (!fall) peek(); }).observe(pc); press();
let shown = false; const first = () => { if (!shown && pk.getBoundingClientRect().top < innerHeight * .5) { shown = true; if (!RM.matches) { fall = performance.now(); kick(); } } };

/* ---------- ten eras of R ---------- */
const ers = $('#eras'), ec = $('canvas', ers), eget = fitCanvas(ec, 2), P2 = ERAS.map((e) => new Path2D(e[5])), rail = $('.rail'); let ei = -1;
const thru = (e) => { const r = e.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }, jump = (e, p) => scrollTo({ top: e.getBoundingClientRect().top + scrollY + p * (e.offsetHeight - innerHeight), behavior: 'auto' });
ERAS.forEach((e, i) => { const b = el('button'); b.type = 'button'; b.textContent = e[0]; b.addEventListener('click', () => jump(ers, (i + .35) / ERAS.length)); rail.append(b); });
function eras() {
  const [x, w, h] = eget(), n = nar(), u = thru(ers) * ERAS.length, i = Math.min(ERAS.length - 1, Math.floor(u)), t = i < ERAS.length - 1 ? sm(.7, 1, u - i) : 0, sh = t > .5 ? i + 1 : i; x.clearRect(0, 0, w, h);
  if (sh !== ei) { ei = sh; const e = ERAS[sh]; $('.yr').textContent = e[1].replace('c. ', ''); $('.nm').textContent = e[0]; $('.tx').textContent = e[3]; $('.eras .by').textContent = `${e[1].startsWith('c.') ? 'Around then. ' : ''}Made with ${e[2].replace(/'/g, '’')}. Shown in ${e[4]}.`; const bs = $$('button', rail); bs.forEach((b, j) => b.setAttribute('aria-pressed', j === sh)); if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = bs[sh].offsetLeft - rail.clientWidth / 2 + bs[sh].offsetWidth / 2; }
  const reg = n ? [20, 74, w - 20, h * .53] : [w * .42, 86, w * .96, h - 120], one = (k, a, d) => { const b = ERAS[k][6], s = Math.min((reg[2] - reg[0]) / (b[2] - b[0]), (reg[3] - reg[1]) / (b[3] - Math.min(0, b[1]))); x.save(); x.globalAlpha = a; x.translate((reg[0] + reg[2]) / 2 - (b[0] + b[2]) / 2 * s + d, reg[3]); x.scale(s, s); x.fillStyle = PAPER; x.fill(P2[k]); x.restore(); };
  one(i, 1 - t, 0); if (t) one(i + 1, t, 0);
}

/* ---------- scripts that do not sit on a line ---------- */
const scs = $('#scripts'), sc = $('canvas', scs), sget = fitCanvas(sc, 2), P3 = SCRIPTS.map((e) => new Path2D(e[2])), told = $$('.told .c', scs); let si = -1;
function scripts() {
  const [x, w, h] = sget(), n = nar(), u = thru(scs) * 3, i = Math.min(2, Math.floor(u)), t = i < 2 ? sm(.68, 1, u - i) : 0, k = t > .5 ? i + 1 : i; x.clearRect(0, 0, w, h); if (k !== si) { si = k; told.forEach((c, j) => c.classList.toggle('on', j === k)); }
  const reg = n ? [20, 84, w - 20, h * .52] : [w * .4, 90, w * .955, h - 70]; const set = (j, a) => { const [, , , b, L] = SCRIPTS[j], ys = [...L.map((l) => l[1]), b[1], b[3]], lo = Math.min(...ys), hi = Math.max(...ys), s = Math.min((reg[3] - reg[1]) / (hi - lo), (reg[2] - reg[0]) * .62 / (b[2] - b[0])), base = reg[1] + hi * s + ((reg[3] - reg[1]) - (hi - lo) * s) / 2, gx = reg[2] - (b[2] - b[0]) * s, y0 = (y) => base - y * s;
    x.globalAlpha = a; x.font = `${n ? 15 : 17}px Archivo,sans-serif`; x.textBaseline = 'bottom'; x.textAlign = 'left'; L.forEach(([t, y, fix]) => { x.fillStyle = PAPER; x.globalAlpha = a * (fix ? 1 : .75); x.fillText(n ? t.split(',')[0] : t, reg[0], y0(y) - 4); x.fillRect(reg[0], y0(y) - (fix ? 1 : .5), gx - reg[0] - (n ? 6 : 16), fix ? 2 : 1); }); x.save(); x.globalAlpha = a; x.translate(gx - b[0] * s, base); x.scale(s, s); x.fillStyle = PAPER; x.fill(P3[j]); x.restore(); };
  set(i, 1 - t); if (t) set(i + 1, t); x.globalAlpha = 1;
}

/* ---------- a letter of your own, on the app's template sheet ---------- */
const slate = $('.slate'), lget = fitCanvas(slate, 2), which = $('.which'), info = $('.info'), VB = [-160, 820, 1070, 1090]; let strokes = [], pen = null;
[...'OARQSEGabceghkstwy&?'].forEach((ch) => { const b = el('button'); b.type = 'button'; b.textContent = ch; b.setAttribute('aria-label', ch === '&' ? 'and sign' : ch === '?' ? 'question mark' : ch); b.setAttribute('aria-pressed', ch === yours.ch); b.addEventListener('click', () => { yours.ch = ch; yours.cs = null; strokes = []; $$('button', which).forEach((q) => q.setAttribute('aria-pressed', q === b)); hint(); compileSoon(); sheet(); }); which.append(b); });
const LS = () => { const [, w] = lget(); return w / VB[2]; };
function sheet() {
  const [x, w, h] = lget(), s = w / VB[2], X = (p) => (p[0] - VB[0]) * s, Y = (p) => (VB[1] - p[1]) * s; x.clearRect(0, 0, w, h); x.font = `${Math.max(14, 15)}px Archivo,sans-serif`; x.textBaseline = 'bottom';
  [['baseline 0', 0], ['x-height 500', 500], ['capitals 700', 700], ['descender −210', -210]].forEach(([t, y]) => { x.globalAlpha = .55; x.fillStyle = '#c0392b'; x.fillRect(0, Y([0, y]) - (y ? .5 : 1), w, y ? 1 : 2); x.globalAlpha = .9; x.fillText(t, 8, Y([0, y]) - 3); }); x.globalAlpha = .5; x.fillStyle = '#2980b9'; [0, 650].forEach((v) => x.fillRect(X([v, 0]), 0, 1, h)); x.globalAlpha = 1;
  if (!strokes.length && !pen) { x.fillStyle = INK; x.globalAlpha = .1; x.beginPath(); trace(x, unpack(yours.ch), (p) => X([p[0] + 325 - GL[yours.ch][0] / 2, 0]), Y); x.fill('evenodd'); x.globalAlpha = 1; }
  if (yours.cs) { x.fillStyle = INK; x.beginPath(); trace(x, yours.at, X, Y); x.fill('nonzero'); x.fillStyle = PAPER; x.strokeStyle = RED; x.lineWidth = 1.8; yours.at.flat().forEach((q) => { x.beginPath(); x.rect(X(q[0]) - 3.5, Y(q[0]) - 3.5, 7, 7); x.fill(); x.stroke(); }); }
  if (pen) { x.strokeStyle = INK; x.lineWidth = 44 * s; x.lineJoin = 'round'; x.lineCap = 'butt'; x.beginPath(); pen.forEach((p, i) => (i ? x.lineTo(X(p), Y(p)) : x.moveTo(X(p), Y(p)))); x.stroke(); }
}
const even = (P, d) => { const o = [P[0]]; let r = 0; for (let i = 1; i < P.length; i++) { let a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (L > 0 && r + L >= d) { const t = (d - r) / L; a = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; o.push(a); L = Math.hypot(b[0] - a[0], b[1] - a[1]); r = 0; } r += L; } const z = P[P.length - 1], q = o[o.length - 1]; if (Math.hypot(z[0] - q[0], z[1] - q[1]) > d * .4) o.push(z); return o; };
/** a drawn line becomes a ribbon 44 units wide, then the app's fitter turns its edge into curves */
export function ribbon(P) {
  let Q = even(P, 8); if (Q.length < 5) return null; let L = 0; Q.forEach((p, i) => { if (i) L += Math.hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]); }); const z = Q[Q.length - 1], ring = L > 420 && Math.hypot(z[0] - Q[0][0], z[1] - Q[0][1]) < 70;
  if (ring) Q = even([...Q, Q[0]], 8).slice(0, -1); const m = Q.length, g = (i) => Q[ring ? mod(i, m) : clamp(i, 0, m - 1)]; for (let k = 0; k < 14; k++) Q = Q.map((p, i) => (ring || (i && i < m - 1) ? [(g(i - 1)[0] + 2 * p[0] + g(i + 1)[0]) / 4, (g(i - 1)[1] + 2 * p[1] + g(i + 1)[1]) / 4] : p));
  Q = even(ring ? [...Q, Q[0]] : Q, 18); if (ring) Q.pop(); const n = Q.length; if (n < 3) return null; const q = (i) => Q[ring ? mod(i, n) : clamp(i, 0, n - 1)], N = Q.map((p, i) => { const a = q(i - 1), b = q(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * 22, (b[0] - a[0]) / l * 22]; }), side = (s) => Q.map((p, i) => [p[0] + s * N[i][0], p[1] + s * N[i][1]]);
  const area = (o) => o.reduce((A, p, i) => { const r = o[(i + 1) % o.length]; return A + p[0] * r[1] - r[0] * p[1]; }, 0), way = (o, cw) => (area(o) > 0 === cw ? o.reverse() : o); if (!ring) return [E.finish(way([...side(1), ...side(-1).reverse()], true), 5, [])];
  const [out, inn] = [side(1), side(-1)].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))); return [E.finish(way(out, true), 5, []), E.finish(way(inn, false), 5, [])];
}
function inkIn() { const cs = strokes.map(ribbon).filter(Boolean).flat(); if (!cs.length) { yours.cs = null; hint(); compileSoon(); sheet(); return; } let a = 1e9, b = -1e9; cs.flat().forEach((s) => { for (let i = 0; i <= 8; i++) { const p = E.at(s, i / 8); a = Math.min(a, p[0]); b = Math.max(b, p[0]); } }); const d = 48 - a, un = (c, dx) => c.map((S) => S.map((s) => { const m = (p) => [p[0] + dx, p[1]]; return E.straight(s) ? [m(s[0]), m(s[3])] : s.map(m); })); yours.at = un(cs, 0); yours.cs = un(cs, d); yours.w = Math.round(b - a + 96); const n = cs.flat().length; info.textContent = `${n} points. ${n < 24 ? 'That will do nicely.' : 'A slower, simpler line would need fewer.'}`; compileSoon(); sheet(); }
const pos = (e) => { const r = slate.getBoundingClientRect(), s = LS(); return [(e.clientX - r.left) / s + VB[0], VB[1] - (e.clientY - r.top) / s]; };
let armed = false; const TOUCHY = matchMedia('(pointer:coarse)').matches, hint = () => { if (!yours.cs) info.textContent = armed || !TOUCHY ? 'Draw here.' : 'Tap the sheet, then draw.'; }, arm = (v) => { armed = v; slate.classList.toggle('armed', v); hint(); };
slate.addEventListener('click', () => { if (!armed) arm(true); });
slate.addEventListener('pointerdown', (e) => { if (e.button || (e.pointerType === 'touch' && !armed)) return; pen = [pos(e)]; try { slate.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); }); slate.addEventListener('pointermove', (e) => { if (!pen) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach((q) => pen.push(pos(q))); sheet(); }); const lift = () => { if (!pen) return; const L = pen.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - pen[i - 1][0], p[1] - pen[i - 1][1]) : 0), 0); if (L > 40) strokes.push(pen); pen = null; inkIn(); }; slate.addEventListener('pointerup', lift); slate.addEventListener('pointercancel', () => { pen = null; sheet(); });
$('#undo').addEventListener('click', () => { strokes.pop(); inkIn(); }); $('#clear').addEventListener('click', () => { strokes = []; inkIn(); }); new ResizeObserver(sheet).observe(slate);
const say = $('#say'), grow = () => { say.style.height = 'auto'; say.style.height = say.scrollHeight + 4 + 'px'; }; say.addEventListener('input', grow); grow(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { grow(); if (!fall) peek(); });
$('#make').addEventListener('click', () => { const name = ($('#fam').value.replace(/[^\x20-\x7e]/g, '').trim() || 'Thirteen Points').slice(0, 28), f = make(name), a = el('a'); a.href = URL.createObjectURL(new Blob([f], { type: 'font/ttf' })); a.download = `${name.replace(/[^A-Za-z0-9]/g, '') || 'Font'}-Regular.ttf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('.out').firstChild.textContent = `Written: ${letters().length} characters in ${Math.round(f.length / 1024)} KB. Open the file and your computer will offer to install it.`; });

addEventListener('scroll', () => { first(); kick(); }, { passive: true }); addEventListener('resize', () => { grow(); kick(); }); document.addEventListener('visibilitychange', kick); if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick); status(); $('.hold').dataset.at = ''; onScroll(); kick(); sheet(); peek(); first(); hint();
const deep = () => { const k = location.hash.slice(1), s = S.find((q) => q.id === k); if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .5) * (rig.offsetHeight - innerHeight)); else if (k === 'eras' || k === 'scripts') jump($('#' + k), .45); }; addEventListener('hashchange', deep); requestAnimationFrame(deep);
