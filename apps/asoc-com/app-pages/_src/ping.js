import { $, $$, clamp, lerp, sm, RM, chrome } from './lib.js';
import { Sea } from './ping-sea.js';
import * as P from './live/ping-core.js';
import { BATCHES, toSignal } from './live/ping-data.js';
chrome();
const rig = $('.rig'), hold = $('.hold'), sea = $('.sea'), caps = $('.caps'), bar = $('.bar'), h1 = $('h1'), crash = $('.crash'), chart = new Sea($('.hold canvas'));
const mk = (c, t = 'div') => { const e = document.createElement(t); e.className = c; sea.append(e); return e; };

/* ---------- the four messages, taken in by the app's own code ---------- */
let clock = Date.now(); const st = new P.Store(() => clock); st.projects = [{ id: 'fotoz', name: 'Fotoz' }]; st.sources = [{ projectId: 'fotoz', kind: 'MAILBOX_FILTER', value: 'subject contains "[Fotoz]"' }];
const RAW = [BATCHES[0][1], BATCHES[0][0], BATCHES[0][2], BATCHES[1][0]], SIG = RAW.map((r) => toSignal(st, r, clock)), WHO = RAW.map((r) => (r.author || r.from.split('<')[0]).trim());
[1, 0, 2].forEach((i) => st.ingest(SIG[i])); st.runClustering(); clock += 6e4; st.ingest(SIG[3]); st.runClustering();
const incA = st.i(SIG[0].incidentId), incB = st.i(SIG[3].incidentId), LABEL = SIG.map((s, i) => `${P.Marks.channel[s.type].join(' ')}, ${WHO[i]}${s.rating ? `, ${s.rating} star` : ''}`), GL = SIG.map((s) => P.Marks.channel[s.type][0]);
const TEXT = [SIG[0].body, SIG[1].body, SIG[2].body, SIG[3].body.split('\n')[0]], tok = (s) => P.tokenize(s.title + ' ' + s.body), TOK = SIG.map(tok), SHARED = [...TOK[0]].filter((w) => TOK[1].has(w) && TOK[2].has(w)), sc = (a, b) => P.jaccard(TOK[a], TOK[b]);
$('[data-score]').textContent = `A pair scores the words both use against all the words in either. Ping groups from ${P.THRESHOLD.toFixed(2)}. These three score ${[sc(1, 0), sc(1, 2), sc(0, 2)].map((v) => v.toFixed(2)).join(', ')}. The fourth never gets past ${Math.max(sc(0, 3), sc(1, 3), sc(2, 3)).toFixed(2)}.`;
const REP = SIG[3].body.split('\n').slice(2).filter((l) => l && !/^(===|java\.lang|Package|Thread|App:)/.test(l)), RL = P.reportLines(SIG[3].metadataJson), TOP = JSON.parse(SIG[3].metadataJson).report.fields.topFrame;

const lab = LABEL.map((t) => { const e = mk('lab'); e.textContent = t; return e; }), gl = GL.map((t) => { const e = mk('gl'); e.textContent = t; return e; });
const words = TEXT.map((t, i) => t.split(' ').map((w) => { const e = mk('w', 'span'); e.textContent = w; const k = w.toLowerCase().replace(/[^a-z0-9]/g, ''); return { e, t: w, i, s: i < 3 ? SHARED.indexOf(k) : -1 }; }));
const ttl = [incA, incB].map((inc) => { const e = mk('ttl'); e.append(inc.title.replace(' in ', ' in\u00a0')); const s = document.createElement('small'); e.append(s); return e; });
const count = (e, id, n) => { const t = SIG.filter((s, i) => (id === incA.id ? (n === 4 || i < 3) : i === 3)).map((s) => s.type); if (e._n === t.length) return; e._n = t.length; $('small', e).innerHTML = `${P.markSvg(id, t, 30)}<span>${P.segments(t).map(([k]) => P.Marks.channel[k][0]).join(' ')} ${t.length === 1 ? 'one message' : t.length === 3 ? 'three messages' : 'four messages'}</span>`; }; count(ttl[0], incA.id, 3); count(ttl[1], incB.id, 1);
const joint = SHARED.map((t) => { const e = mk('w', 'span'); e.textContent = t; return e; }); const rep = mk('rep'); let repKeys = []; const dr = mk('dr'); dr.append(document.createElement('div')); const nil = mk('nil'); nil.textContent = 'Nothing needs you.';

/* ---------- layout, measured by hand so nothing jumps ---------- */
const mc = document.createElement('canvas').getContext('2d'), SAY = "italic 400 100px 'Crimson Pro'", APP = "500 100px 'Hyle Grotesk'", REG = "400 100px 'Hyle Grotesk'"; const wide = (t, s, f = SAY) => { mc.font = f; return mc.measureText(t).width * s / 100; };
const flow = (list, s, max, f = SAY, lh = 1.24) => { const sp = wide(' ', s, f); let x = 0, y = 0, mx = 0; const at = list.map((t) => { const w = wide(t, s, f); if (x && x + w > max) { x = 0; y += s * lh; } const p = [x, y]; x += w + sp; mx = Math.max(mx, x - sp); return p; }); return { at, w: mx, h: y + s * lh }; };
const K = ['top', 'hear', 'words', 'crash', 'join', 'reply', 'quiet'], D = { top: .55, hear: 1.05, words: 1.9, crash: 1.7, join: 1.35, reply: 1.7, quiet: .75 }; let total = 0; const at0 = {}; K.forEach((k) => { at0[k] = total; total += D[k]; });
let m = null; const zone = {};
function build() {
  const W = hold.clientWidth, H = hold.clientHeight; if (!W || !H) return; const N = W < 700, Q = clamp(W * .05, 20, 84), foot = parseFloat(getComputedStyle(caps).bottom) || 28; K.forEach((k) => { zone[k] = H - foot - Math.max(0, ...$$(`.c[data-s=${k}]`).map((e) => e.offsetHeight)) - (N ? 30 : 48); });
  chart.size(W, H); const tall = H > W, U = N ? 26 : clamp(W * .026, 30, 46), col = N || tall, Z0 = N ? 78 : 88; m = { W, H, N, Q, U, col, Z0 };
  // hear: four pieces of writing
  const zh = zone.hear - Z0, pad = N ? [18, 13] : [30, 22]; let fs = N ? 23 : clamp(W * .026, 26, 42), T; const mw = () => (col ? Math.min(W - 2 * Q - 2 * pad[0] - (N ? 14 : W * .16), fs * 14.5) : Math.min(W * .34, fs * 12.5));
  for (;; fs -= .5) { T = words.map((l) => flow(l.map((w) => w.t), fs, mw())); const need = col ? T.reduce((a, t) => a + t.h + 20 + 2 * pad[1], 0) + 3 * U * (N ? .95 : 1) : Math.max(T[0].h + T[2].h, T[1].h + T[3].h) + 40 + 4 * pad[1] + U * 1.6; if (need <= zh || fs < 17) break; }
  const bh = T.map((t) => t.h + 20 + 4 + 2 * pad[1]), bw = T.map((t, i) => Math.max(t.w, wide(LABEL[i], 15, REG) * 1.02) + 2 * pad[0]), hear = []; if (col) { const free = (zh - bh.reduce((a, b) => a + b, 0)) / 3.2; let y = Z0 + free * .1; bh.forEach((h, i) => { hear.push([i % 2 ? W - Q - bw[i] : Q, y]); y += h + free; }); } else { const X = [.045, .52, .125, .60], y2 = Z0 + zh; hear.push([W * X[0], Z0 + 6], [W * X[1], Z0 + zh * .10], [W * X[2], y2 - bh[2] - 4], [W * X[3], y2 - bh[3] - zh * .06]); }
  m.fs = fs; m.pad = pad; m.T = T; m.hear = hear.map(([x, y], i) => ({ x, y, w: bw[i], h: bh[i] }));
  words.flat().forEach((w) => { w.e.style.fontSize = fs + 'px'; }); joint.forEach((e) => { e.style.fontSize = fs + 'px'; });
  // top: four small islands on the water
  const y0 = Z0 + h1.offsetHeight + (N ? 10 : 0), y1 = zone.top + 6, r = N ? 25 : 34; m.top = (col ? [[.17, .30], [.62, .12], [.37, .78], [.86, .66]] : [[.635, .62], [.77, .16], [.80, .98], [.93, .55]]).map(([a, b]) => { const yy = col ? lerp(y0 + r, Math.max(y0 + r, y1 - r), b) : lerp(Math.min(y0 + r * 1.6, H * .62), H * .87, b); return { cx: a * W, cy: yy, r }; });
  // words: the four they share, large
  const zw = zone.words - Z0, third = m.hear[3], list = SHARED, big = col ? Math.min((W - 2 * Q - 36) / (wide('crashes launch', 1)), zw * .19) : Math.min((W - 2 * Q - 120) / wide(list.join(' '), 1), zw * .30, 150), bf = flow(list, big, col ? W - 2 * Q - 30 : 1e4, SAY, .98), room = col ? zw - third.h - U * 2.4 : zw - third.h * .9 - U * 2.2, bx = { w: bf.w + (N ? 44 : 100), h: bf.h + (N ? 30 : 54) }; bx.x = (W - bx.w) / 2; bx.y = Z0 + Math.max(0, room - bx.h) * .5; m.big = { fs: big, at: bf.at.map(([x, y]) => [bx.x + (bx.w - bf.w) / 2 + x, bx.y + (bx.h - bf.h) / 2 + y]), box: bx }; m.far = { x: col ? (W - third.w) / 2 : W - Q - third.w - W * .06, y: Z0 + zw - third.h };
  // titles
  const ts = [N ? 27 : clamp(W * .036, 34, 62), N ? 21 : clamp(W * .024, 26, 40)], tw = ts.map((s, i) => { const max = col ? W - 2 * Q - (N ? 52 : 140) : W * (i ? .29 : .35), f = flow(ttl[i].firstChild.textContent.split(' '), s, max, APP, 1.08); return { s, w: Math.max(f.w + 4, 190), h: f.h + Math.max(15, s * .42) * .6 + 32 }; }); ttl.forEach((e, i) => { e.style.width = tw[i].w + 'px'; e.style.fontSize = ts[i] + 'px'; e.style.setProperty('--n', ''); }); m.tw = tw; const px = N ? 24 : 44, py = N ? 18 : 30, box = (i, cx, cy) => ({ x: cx - tw[i].w / 2 - px, y: cy - tw[i].h / 2 - py, w: tw[i].w + 2 * px, h: tw[i].h + 2 * py }); m.px = px; m.py = py;
  m.A0 = box(0, W / 2, Z0 + Math.max(tw[0].h / 2 + py, room * .5));
  // crash: the report, opened
  const zc = zone.crash - Z0, rf = N ? 15.5 : clamp(W * .0165, 18, 26), rl = rf * 1.62, lines = REP.map((l) => { let t = l.trim(); if (col && /^at /.test(t)) t = t.replace(/\(.*$/, ''); return t; }), fit = Math.min(rf, ...lines.map((t) => (W - 2 * Q - 2 * (N ? 16 : 44)) / wide(t, 1, APP))); m.rf = Math.max(12.5, fit); m.rl = Math.min(rl, (zc - (col ? U * 2.6 + 60 : 80)) / lines.length); rep.style.fontSize = m.rf + 'px'; rep.style.lineHeight = m.rl + 'px'; if (repKeys.join() !== lines.join()) { repKeys = lines; rep.innerHTML = ''; lines.forEach((t) => { const d = document.createElement('div'); d.textContent = t; rep.append(d); }); }
  const rw = Math.max(...lines.map((t) => wide(t, m.rf, APP))) + 2 * (N ? 16 : 44), rh = lines.length * m.rl + 2 * (N ? 16 : 30); m.rep = { x: (W - rw) / 2, y: Z0 + zc - rh - (N ? 0 : col ? Math.max(0, zc - rh - m.A0.h * .5 - U * 3) * .55 : Math.max(0, (zc - rh) * .2)), w: rw, h: rh, p: N ? 16 : 44, q: N ? 16 : 30, n: lines.length }; { const k = N ? .62 : .5, w = m.A0.w * k, h = m.A0.h * k; if (!col) m.rep.x = Math.max(Q + w + U * 2.2, W - Q - rw); m.up = { k, x: col ? W / 2 - w / 2 : Math.max(Q * .6, m.rep.x - U * 2.2 - w), y: col ? Z0 + 2 : m.rep.y + rh / 2 - h / 2, w, h }; }
  // join: the two incidents
  const zj = zone.join - Z0; if (col) { m.A1 = box(0, W / 2, Z0 + zj * .26); m.B1 = box(1, W / 2, Z0 + zj * .78); } else { m.A1 = box(0, 0, Z0 + zj * .5); m.B1 = box(1, 0, Z0 + zj * .5); const g = U * 2.6, l = (W - m.A1.w - m.B1.w - g) / 2; m.A1.x = l; m.B1.x = l + m.A1.w + g; } m.A2 = box(0, W / 2, Z0 + zj * .5); crash.style.width = m.B1.w + 'px'; crash.style.height = m.B1.h + 'px'; crash.style.transform = `translate(${m.B1.x}px,${m.B1.y}px)`;
  // reply: one sheet
  const zr = zone.reply - Z0, df = N ? 22 : clamp(W * .031, 28, 52), dw = Math.min(W - 2 * Q, N ? 460 : df * 25); m.dr = { x: (W - dw) / 2, w: dw, p: N ? 20 : 54, f: df }; dr.style.width = dw - 2 * m.dr.p + 'px'; draft(); let dh = dr.offsetHeight; while (dh + 40 > zr && m.dr.f > 17) { m.dr.f -= 1; dr.style.fontSize = m.dr.f + 'px'; dh = dr.offsetHeight; } dr.style.fontSize = m.dr.f + 'px'; m.dr.h = dh + 2 * (N ? 20 : 40); m.dr.y = Z0 + Math.max(0, zr - m.dr.h) * .5; m.dr.q = N ? 20 : 40;
  nil.style.width = W - 2 * Q + 'px'; rig.style.height = `${(total + 1) * 100}svh`; dirty();
}

/* ---------- poses: where everything rests in each scene; q runs 0..1 inside it ---------- */
const hide = (x, y) => [x, y, 4, 4, 4, 0, 0, 0], bx = (b, on = 1, land = 0, r = 60) => [b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, Math.min(r, m.N ? 30 : 60), on, land, 0], mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];
let join = 0, joinTo = 0, pressed = 0, seen = [0, 0, 0, 0];
function pose(k, q) {
  const o = { s: [], lab: [0, 0, 0, 0], gl: [0, 0, 0, 0], glAt: m.top.map((t) => [t.cx, t.cy]), wAt: m.hear, wa: [0, 0, 0, 0], con: 0, bigA: 0, A: null, Aa: 0, Ak: 1, B: null, Ba: 0, rep: 0, dr: 0, nil: 0, h1: 0 }, H = m.hear;
  if (k === 'top') { o.h1 = 1; m.top.forEach((t, i) => { o.s.push([t.cx, t.cy, t.r, t.r, t.r, seen[i], 0, 0]); o.gl[i] = seen[i]; }); }
  if (k === 'hear') { H.forEach((b, i) => { o.s.push(bx(b)); o.lab[i] = 1; o.wa[i] = 1; }); o.glAt = H.map(mid); }
  if (k === 'words' || k === 'crash' || k === 'join' || k === 'reply' || k === 'quiet') o.glAt = H.map(mid);
  if (k === 'words') {
    const c = sm(.02, .46, q), f = sm(.72, .92, q), B = m.big.box; o.con = c; for (let i = 0; i < 3; i++) o.s.push(mix(mix(bx(H[i]), bx(B), c), bx(m.A0, 1, 1), f)); const far = { ...H[3], x: lerp(H[3].x, m.far.x, c), y: lerp(H[3].y, m.far.y, c) }; o.s.push(bx(far)); o.wAt = [H[0], H[1], H[2], far]; o.lab = [1 - sm(0, .3, c), 1 - sm(0, .3, c), 1 - sm(0, .3, c), 1]; o.wa = [1, 1, 1, 1]; o.bigA = 1 - sm(.70, .80, q); o.A = m.A0; o.Aa = sm(.82, .95, q);
  }
  const far3 = { ...H[3], x: m.far.x, y: m.far.y };
  if (k === 'crash') {
    const e = sm(0, .16, q), z = sm(.80, .97, q), up = m.up, A = blend(m.A0, up, e), a = bx(A, 1, 1); o.s.push(a, a, a, mix(bx(blend(far3, m.rep, e)), bx(m.B1, 1, .0), z)); o.A = A; o.Ak = lerp(1, m.up.k, e); o.Aa = 1; o.wAt = [H[0], H[1], H[2], blend(far3, m.rep, e)]; o.wa[3] = 1 - sm(0, .5, e); o.lab[3] = 1 - sm(0, .5, e); o.rep = sm(.6, 1, e) * (1 - sm(0, .4, z)); o.head = clamp((q - .22) / .42) * 1.0; o.B = m.B1; o.Ba = sm(.6, 1, z);
  }
  if (k === 'join') { const e = sm(0, .14, q), up = m.up, j = join, A = blend(blend(up, m.A1, e), m.A2, j), a = bx(A, 1, 1), B = blend(m.B1, m.A2, j); o.s.push(a, a, a, bx(B, 1, sm(.3, .8, j))); o.A = A; o.Ak = lerp(lerp(m.up.k, 1, e), 1, j); o.Aa = 1; o.B = B; o.Ba = 1 - sm(.05, .4, j); }
  if (k === 'reply') { const b = { x: m.dr.x, y: m.dr.y, w: m.dr.w, h: m.dr.h }, e = sm(0, .16, q), a = bx(blend(m.A2, b, e), 1, 1 - .999 * 0); o.s.push(a, a, a, a); o.A = blend(m.A2, b, e); o.Aa = 1 - sm(0, .5, e); o.dr = sm(.5, 1, e); }
  if (k === 'quiet') { const b = { x: m.dr.x, y: m.dr.y, w: m.dr.w, h: m.dr.h }, e = sm(0, .42, q), a = bx(b, 1 - e, 1); o.s.push(a, a, a, a); o.dr = 1 - sm(0, .3, e); o.nil = sm(.4, .8, q); }
  while (o.s.length < 4) o.s.push(hide(0, 0)); return o;
}
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), blend = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });

/* ---------- one frame ---------- */
let raf = 0, on = '', last = 0, rings = [], auto = 0; const dirty = () => { if (!raf) raf = requestAnimationFrame(frame); }, put = (e, x, y, a, s = 1) => { const z = a < .004 ? 0 : a; if (z || e._a !== 0) { e.style.opacity = z.toFixed(3); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${s === 1 ? '' : ` scale(${s.toFixed(4)})`}`; e._a = z; } };
const where = () => { const s = clamp(-rig.getBoundingClientRect().top / hold.clientHeight, 0, total - 1e-6); let i = K.length - 1; while (i && s < at0[K[i]]) i--; return [i, (s - at0[K[i]]) / D[K[i]]]; };
function frame(t) {
  raf = 0; if (!m) return; const r = rig.getBoundingClientRect(), past = r.bottom < 62; if (bar.classList.contains('off') !== past) bar.classList.toggle('off', past); if (r.bottom < -40 || document.hidden) return; const dt = Math.min(50, t - (last || t)); last = t; let more = false; const [i, u] = where(), k = K[i], { N, W, H } = m;
  // a scene arrives over the first part of its scroll
  const tr = i === 1 ? .42 : 0, q = tr ? clamp((u - tr) / (1 - tr)) : u, now = pose(k, q); let S = now; if (tr && u < tr) { const a = pose(K[i - 1], 1), e = sm(0, 1, u / tr); S = { ...now, s: now.s.map((x, j) => mix(a.s[j], x, e)), lab: now.lab.map((v) => v * sm(.6, 1, e)), wa: now.wa.map((v) => v * sm(.55, 1, e)), gl: a.gl.map((v) => v * (1 - sm(.1, .5, e))), glAt: now.glAt.map((p, j) => [lerp(a.glAt[j][0], p[0], e), lerp(a.glAt[j][1], p[1], e)]), h1: 1 - sm(0, .35, e) }; }
  if (k === 'join') { const want = pressed || u > .86 ? 1 : 0; if (want !== joinTo) { joinTo = want; if (want) merge(); } if (join !== joinTo) { join = clamp(join + (joinTo ? 1 : -1) * (RM.matches ? 1 : dt / 620)); more = true; } } else if (i > 4) { join = joinTo = 1; merge(); } else if (i < 4) { join = joinTo = 0; pressed = 0; }
  if (k === 'join') S = pose(k, q);
  // rings
  rings = rings.filter((g) => { g.age += dt; g.r = g.age * g.v; g.back && g.back.forEach((b) => { if (!b.done && g.r >= b.d) { b.done = 1; b.f(); } }); return g.r < g.max; }); if (rings.length) more = true; if (seen.some((v, j) => v > 0 && v < 1)) { seen = seen.map((v) => (v > 0 && v < 1 ? Math.min(1, v + dt / 260) : v)); more = true; }
  chart.draw(S.s, rings.map((g) => [g.x, g.y, g.r, (1 - g.r / g.max) ** .8 * (g.a || 1)]), m.U, k === 'hear' ? lerp(1.5, .5, sm(.1, .4, u)) : k === 'words' ? lerp(.5, 1.2, sm(0, .3, u)) : k === 'crash' ? lerp(1.2, .7, sm(0, .2, u)) : k === 'join' ? lerp(.7, 1.6, sm(0, .6, join)) : 1.5);
  // writing
  h1.style.opacity = S.h1.toFixed(3); h1.style.transform = `translateY(${((S.h1 - 1) * 30).toFixed(1)}px)`; for (let j = 0; j < 4; j++) { const b = S.wAt[j], p = m.pad; put(lab[j], b.x + p[0], b.y + p[1] - 1, S.lab[j]); put(gl[j], S.glAt[j][0] - 22, S.glAt[j][1] - 22, S.gl[j]); words[j].forEach((w, n) => { const [x, y] = m.T[j].at[n]; let X = b.x + p[0] + x, Y = b.y + p[1] + 22 + y, a = S.wa[j], z = 1; if (S.con > 0 && j < 3) { if (w.s >= 0) { const g = m.big.at[w.s], c = S.con; X = lerp(X, g[0], c); Y = lerp(Y, g[1], c); z = lerp(1, m.big.fs / m.fs, c); a *= 1 - sm(.86, 1, c); } else a *= 1 - sm(0, .28, S.con); } put(w.e, X, Y, a, z); }); }
  joint.forEach((e, n) => { const g = m.big.at[n], a = sm(.86, 1, S.con) * S.bigA; put(e, g[0], g[1], a, m.big.fs / m.fs); });
  [[S.A, S.Aa, S.Ak, 0], [S.B, S.Ba, 1, 1]].forEach(([b, a, z, j]) => { if (b) { const w = m.tw[j].w * z, h = m.tw[j].h * z; put(ttl[j], b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, a, z); const v = sm(.72, 1, z).toFixed(2); if (ttl[j]._v !== v) { ttl[j]._v = v; ttl[j].lastChild.style.opacity = v; } } else put(ttl[j], 0, 0, 0); }); count(ttl[0], incA.id, join > .5 || i > 4 ? 4 : 3);
  { const b = S.s[3]; put(rep, m.rep.x + m.rep.p, m.rep.y + m.rep.q, S.rep); if (S.rep > 0) { const n = m.rep.n, h = Math.floor(S.head * (n - 1) + .001), hit = REP.findIndex((l) => l.includes(TOP + '(')), at = Math.min(h, hit); if (rep._h !== at) { rep._h = at; [...rep.children].forEach((d, j) => { d.className = j === hit && at === hit ? 'hit' : j < at || (at === hit) ? 'by' : ''; }); } } }
  put(dr, m.dr.x + m.dr.p, m.dr.y + m.dr.q, S.dr); put(nil, m.Q, m.Z0 + (N ? (zone.quiet - m.Z0) * .2 : (zone.quiet - m.Z0) * .24), S.nil);
  // captions
  const sub = k === 'join' && joinTo ? 1 : 0, id = k === 'hear' && u < .2 ? '' : k + sub; if (id !== on) { on = id; $$('.c', caps).forEach((c) => c.classList.toggle('on', c.dataset.s + (c.dataset.i || 0) === id)); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); crash.classList.toggle('on', id === 'join0'); crash.tabIndex = id === 'join0' ? 0 : -1; if (k === 'quiet') ending(); }
  if (!auto && k === 'top') { auto = 1; ping(0); } if (more) dirty();
}
let merged = 0; function merge() { if (merged) return; merged = 1; clock += 6e4; st.merge([incA.id, incB.id]); draftList(); }

/* ---------- a ring goes out, and what it meets answers ---------- */
let ac = null; const tone = (f, t, g, d) => { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), at = ac.currentTime + t; o.type = 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .012); a.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(a); a.connect(ac.destination); o.start(at); o.stop(at + d + .02); };
const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { /* silent */ } }, buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* fine */ } };
const ring = (x, y, back = [], a = 1, lim = 0) => { if (RM.matches) { back.forEach((b) => b.f()); return; } const max = lim || Math.hypot(m.W, m.H); rings.push({ x, y, r: 0, age: 0, v: max / (lim ? 1300 : 1900), max: max * 1.02, back, a }); if (rings.length > 6) rings.shift(); dirty(); };
function ping(sound) { const x = m.top.reduce((n, t) => n + t.cx, 0) / 4, y = m.top.reduce((n, t) => n + t.cy, 0) / 4, lim = Math.max(...m.top.map((t) => Math.hypot(t.cx - x, t.cy - y))) + m.U * 1.4; if (sound) { wake(); tone(784, 0, .10, .7); tone(1568, 0, .02, .35); buzz(8); } const [i] = where(); if (i) return ring(m.W / 2, m.H * .8, [], .35); ring(x, y, m.top.map((t, j) => ({ d: Math.hypot(t.cx - x, t.cy - y) - t.r, f: () => { if (!seen[j]) seen[j] = RM.matches ? 1 : .01; if (sound) tone([988, 880, 740, 587][j], 0, .035, .5); if (!RM.matches) rings.push({ x: t.cx, y: t.cy, r: 0, age: 0, v: .11, max: m.U * 2.6, a: .8 }); dirty(); } })), 1, lim); }
$$('.sound').forEach((b) => b.addEventListener('click', () => ping(1)));
crash.addEventListener('click', () => { pressed = 1; wake(); tone(587, 0, .06, .4); tone(784, .12, .07, .6); buzz(12); if (m) ring(...mid(m.A1), [], .7); dirty(); });

/* ---------- one answer, four people: ReleaseClose and the hold to send ---------- */
const send = $('.send'), arc = $('.arc', send), tally = $('.tally'), fix = $('.fix input'), rel = { version: '1.2.1', notes: fix.value }; let plan = [], cur = 0, sent = new Set();
function draftList() { const inc = st.i(incA.id), open = SIG.map((s) => ({ ...s, incidentId: inc.id, replyState: 'NONE' })); plan = P.closePlan(inc.id, 'OPEN', open, rel, P.STARTERS[1].body, 'Fotoz').map(([s, r]) => ({ s, r, ch: P.channelOf(s) })); }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function draft() { if (!plan.length) draftList(); const d = plan[Math.min(cur, plan.length - 1)], done = sent.size === plan.length, v = P.varsFor(d.s, 'Fotoz', rel); let h = esc(P.STARTERS[1].body); Object.entries(v).forEach(([k, x]) => { h = h.replace(k, `<mark>${esc(x && x.trim() ? x : k)}</mark>`); }); dr.firstChild.innerHTML = `<b>${P.CH[d.ch].join(' ')}</b>${h}`; const mail = d.ch === 'EMAIL_HANDOFF', bad = d.r.unresolved.length; send.disabled = !!bad || done; send.classList.toggle('mail', mail); $('span', send).textContent = done ? 'All answered' : mail ? 'Open in mail app' : 'Hold to send'; tally.textContent = bad ? 'Say what changed first.' : done ? '' : `${sent.size + 1} of ${plan.length}`; }
fix.addEventListener('input', () => { rel.notes = fix.value; draftList(); draft(); });
let p = 0, dir = 0, ht = 0; const show = () => arc.setAttribute('stroke-dasharray', `${p.toFixed(4)} 2`); function tick(t) { const d = ht ? Math.min(60, t - ht) : 0; ht = t; p = clamp(p + (dir > 0 ? d / P.HOLD_MS : -d / 150)); show(); if (dir > 0 && p >= 1) { dir = 0; ht = 0; p = 0; go(); return; } if (dir > 0 || p > 0) requestAnimationFrame(tick); else ht = 0; }
const isMail = () => plan[cur] && plan[cur].ch === 'EMAIL_HANDOFF'; let busy = 0; const down = () => { if (send.disabled || dir > 0 || busy || isMail()) return; dir = 1; wake(); buzz(8); if (!ht) requestAnimationFrame(tick); }, up = () => { if (dir > 0) dir = -1; };
send.addEventListener('click', (e) => { if (isMail() && !busy && !send.disabled && (began || !e.detail)) { began = false; wake(); go(); } }); let began = false;
function go() { busy = 1; buzz([12, 40, 24]); const d = plan[cur]; sent.add(cur); tone([988, 880, 740, 587][cur] || 784, 0, .08, .7); if (m) ring(m.dr.x + m.dr.w / 2, m.dr.y + m.dr.h / 2); if (d.ch === 'EMAIL_HANDOFF') st.handOff(d.s.sourceKey, d.r.text); else st.sent(d.s.sourceKey, d.r.text); dr.classList.add('go'); setTimeout(() => { cur = Math.min(plan.length - 1, cur + 1); draft(); show(); dr.classList.remove('go'); busy = 0; }, RM.matches ? 0 : 280); }
send.addEventListener('pointerdown', (e) => { if (e.button) return; began = isMail(); down(); try { send.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => send.addEventListener(n, up)); send.addEventListener('contextmenu', (e) => e.preventDefault()); send.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !isMail()) { e.preventDefault(); if (!e.repeat) down(); } }); send.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { if (!isMail()) e.preventDefault(); up(); } });
function ending() { const left = 4 - sent.size; $('[data-end]').textContent = !left ? 'The incident is closed and all four have heard back. Ping it, and nothing answers.' : `The incident is closed. ${['', 'One reply waits as a draft until you send it.', 'Two replies wait as drafts until you send them.', 'Three replies wait as drafts until you send them.', 'The four replies wait as drafts until you send them.'][left]}`; }
addEventListener('scroll', dirty, { passive: true }); document.addEventListener('visibilitychange', dirty); new ResizeObserver(build).observe(hold); chart.onback = build;

/* ---------- two of your own ---------- */
const box = $('.two'), two = new Sea($('.two canvas')), ta = $$('.pair textarea'), lb = $$('.pair label'), ver = $('.verdict'); let near = 0, goal = 0, r2 = 0, l2 = 0, seenTwo = false;
function judge() {
  const now = Date.now(), s = ta.map((e, i) => P.sig({ sourceKey: 'manual:' + i, type: 'MANUAL', title: '', body: e.value.trim(), createdAt: now, projectId: 'fotoz' })), t = s.map(tok), v = P.jaccard(t[0], t[1]), both = [...t[0]].filter((w) => t[1].has(w)), r = P.cluster(s, [], new Map(), 'fotoz', now), one = r.fresh.length === 1 && s.every((x) => x.body); goal = one ? 1 : 0;
  ver.innerHTML = s.some((x) => !x.body) ? '<b>Waiting for two messages</b>' : `<b>${one ? 'One incident' : 'Two separate things'}</b>${both.length ? `They share <i>${both.map(esc).join(', ')}</i> and score ${v.toFixed(2)}.` : 'They have no words in common.'} It takes ${P.THRESHOLD.toFixed(2)} to be put together.`; place();
}
function place() { const w = innerWidth, gap = w < 700 ? 0 : clamp(w * .07, 40, 120), k = goal ? 1 : 0; lb.forEach((e, i) => { const d = (i ? -1 : 1); e.style.transform = w < 700 ? `translateY(${d * (k ? 20 : 0)}px)` : `translateX(${d * (k ? gap * .34 : -gap * .12)}px)`; }); kick(); }
const kick = () => { l2 = 0; f2.until = performance.now() + 950; if (!r2) r2 = requestAnimationFrame(f2); }; function f2(t) { r2 = 0; const b = box.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return; if (!two.W || Math.abs(two.W - b.width) > 1 || Math.abs(two.H - b.height) > 1) two.size(b.width, b.height); const dt = l2 ? Math.min(50, t - l2) : 16; l2 = t; near = RM.matches ? goal : clamp(near + Math.sign(goal - near) * dt / 700); if (Math.abs(goal - near) < .02) near = goal; const px = innerWidth < 700 ? 20 : 38, py = innerWidth < 700 ? 20 : 32, s = ta.map((e) => { const r = e.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, r.width / 2 + px, r.height / 2 + py, 44, 1, sm(.2, .9, near), 0]; }); two.draw(s, [], innerWidth < 700 ? 24 : 40); if (near !== goal || performance.now() < f2.until) r2 = requestAnimationFrame(f2); }
ta.forEach((e) => e.addEventListener('input', () => { judge(); })); addEventListener('scroll', () => { const b = box.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0 && !r2) { f2.until = 0; r2 = requestAnimationFrame(f2); } }, { passive: true }); new ResizeObserver(() => { judge(); }).observe(box); two.onback = judge;

/* ---------- the app itself ---------- */
const room = $('.live'), veil = $('.veil'); new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !$('iframe', room)) { const f = document.createElement('iframe'); f.src = '../live/ping/index.html'; f.title = 'Ping, running'; f.allow = 'vibrate'; room.prepend(f); } if (!e.isIntersecting) veil.hidden = false; }), { rootMargin: '500px 0px' }).observe(room); veil.addEventListener('click', () => { veil.hidden = true; const f = $('iframe', room); if (f) f.focus(); });

/* ping/#crash opens the story at that scene */
const jump = () => { const k = location.hash.slice(1); if (k in at0) scrollTo(0, rig.offsetTop + (at0[k] + D[k] * ({ hear: .7, words: .55, crash: .7, join: .5, reply: .5, quiet: .9 }[k] ?? 0)) * hold.clientHeight); };
draftList(); build(); jump(); if (document.fonts) Promise.all(["italic 400 20px 'Crimson Pro'", "500 20px 'Hyle Grotesk'", "400 20px 'Hyle Grotesk'"].map((f) => document.fonts.load(f))).then(() => { build(); judge(); }).catch(() => 0); addEventListener('hashchange', jump);
