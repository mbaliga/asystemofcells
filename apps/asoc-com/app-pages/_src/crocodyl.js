import { $, $$, clamp, lerp, sm, RM, through, inView, fitCanvas, chrome } from './lib.js';
import { stage, lens, onWall, D, TY } from './crocodyl-stage.js';
import { SC, MV, PARTS, HIT, HOT, STOPS, MSTOPS, BSTOPS, FRAME, WIDE, SPOT, LONG, LOOP, MOVER, moment, drawMoment, moveMoment, drawMoves, bowMoment, drawBow } from './crocodyl-cams.js';
import { film as shoot, phoneEye } from './crocodyl-moves.js';
import { footwork, shadowboxing, climb, NAMES, say as put_ } from './crocodyl-movement.js';
import { tools, plan } from './crocodyl-tools.js';
import { at, joints, film as reel, frame, norm, FPS, T } from './crocodyl-shot.js';
import { L, segment, extract, drawn, pose, scorePlot, points, foc, focWarning, CUE, CFG, FEATS, MIN_REPS } from './crocodyl-engine.js';
import { GOOD, THREE, live, copy, put, shape, lines, bowLine } from './crocodyl-plate.js';
chrome();
const NAR = () => innerWidth <= innerHeight, film = $('.film'), glc = $('.gl'), ink = $('.ink'), bar = $('.bar');
const shot = $('.shot'), plate = $('.plate'), moves = $('.moves'), rig = $('.rig'), tc = document.querySelector('meta[name=theme-color]');
const sum = (l) => l.reduce((a, s) => a + s.w, 0); shot.style.height = `${100 + sum(SC) * 62}vh`; moves.style.height = `${100 + sum(MV) * 72}vh`; rig.style.height = `${100 + sum(PARTS) * 40}vh`;
const PL = [['baseline', 1.5], ['three', 1.7], ['yours', 1.2]].map(([id, w]) => ({ id, w })); { const n = sum(PL); let a = 0; PL.forEach((s) => { s.a = a / n; a += s.w; s.b = a / n; }); } plate.style.height = `${100 + sum(PL) * 62}vh`;

/* ---------- the shot, read by the app's own code ---------- */
const FR = reel(), SHOT = segment(FR, FPS)[0], SP = drawn(FR, FPS).map((v) => (v - .5) / 1.5), NUM = extract(FR, SHOT, FPS), sec = (f) => f / FPS;

/* ---------- the picture: 3D where there is 3D, stills where there is none ---------- */
let S = null, still = null, W = 0, H = 0, dpr = 1, dirty = true; const x = ink.getContext('2d');
function size() { const r = film.getBoundingClientRect(); W = Math.round(r.width) || innerWidth; H = Math.round(r.height) || innerHeight; dpr = Math.min(2, devicePixelRatio || 1); WIDE.sx = S && W > H * 1.95 ? .12 : 0; WIDE.as = S ? W / H : FRAME.t[0] / FRAME.t[1]; ink.width = W * dpr; ink.height = H * dpr; if (S) { const g = Math.min(dpr, innerWidth < 700 ? 2 : 1.6) * [1, .8, .62][easy]; S.rays = [10, 8, 6][easy]; S.easy = easy; S.still = RM.matches; glc.width = W * g; glc.height = H * g; } dirty = true; }
new ResizeObserver(size).observe(film); size(); addEventListener('resize', size); addEventListener('scroll', () => { dirty = true; }, { passive: true });
const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function start3d() {
  const gl = glc.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!gl) throw Error('no 3D here');
  await Promise.all([load('figure.js'), load('gear.js')]); const st = await stage(gl, window.GLB, window.FIG, (b, type) => createImageBitmap(new Blob([b], { type }))); window.GLB = window.FIG = null;
  glc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S = null; stills(); }); S = st; size(); draw(); film.classList.add('live');
}
function stills() {
  const sx = glc.isConnected && S === null && !glc._2d ? glc.cloneNode() : glc; if (sx !== glc) { glc.replaceWith(sx); } still = { cv: sx, set: '', im: {} }; film.classList.add('live'); dirty = true; still.ctx = sx.getContext('2d');
}
const pic = (kind, set, i) => { const k = kind + set + i, pre = { s: '', b: 'b', m: 'm' }[kind]; if (!still.im[k]) { const im = new Image(); im.decoding = 'async'; im.onload = () => { im.ok = true; dirty = true; }; { const u = `img/${pre}${set}${String(i).padStart(2, '0')}.webp`; im.src = (window.FRAMES_IMG && window.FRAMES_IMG[u]) || u; }; still.im[k] = im; } return still.im[k]; };
/** draws the nearest still that has arrived and says which moment it shows */
function showStill(kind, u) {
  const list = { s: STOPS, b: BSTOPS, m: MSTOPS }[kind], set = NAR() ? 't' : 'w', fw = FRAME[set][0], fh = FRAME[set][1]; let n = 0; list.forEach((v, i) => { if (Math.abs(v - u) < Math.abs(list[n] - u)) n = i; }); [n, n + 1, n - 1, n + 2].forEach((i) => { if (i >= 0 && i < list.length) pic(kind, set, i); });
  let b = -1; list.forEach((v, i) => { const im = still.im[kind + set + i]; if (im && im.ok && (b < 0 || Math.abs(i - n) < Math.abs(b - n))) b = i; }); const c = still.cv; if (c.width !== W * dpr || c.height !== H * dpr) { c.width = W * dpr; c.height = H * dpr; } if (b < 0) { film.classList.remove('live'); return { u: list[n], box: cover(fw, fh), fw, fh }; } film.classList.add('live');
  const q = cover(fw, fh), g = still.ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.drawImage(still.im[kind + set + b], q.x, q.y, fw * q.k, fh * q.k); return { u: list[b], box: q, fw, fh };
}
const cover = (fw, fh) => { const k = Math.max(W / fw, H / fh); return { k, x: (W - fw * k) / 2, y: (H - fh * k) / 2 }; };
/** a function from metres to page pixels for whatever is on screen */
const eyeOf = (cam, st) => { if (!st) return lens(cam, W, H).project; const l = lens(cam, st.fw, st.fh); return (p) => { const q = l.project(p); return [st.box.x + q[0] * st.box.k, st.box.y + q[1] * st.box.k, q[2]]; }; };

/* ---------- marks over the picture ---------- */
const F = (px, w = 500) => `${w} ${Math.round(px * clamp(W / 1440, 1, 1.35))}px Archivo, system-ui, sans-serif`, INK = '#1A2010', RAD = '#C7EF9E';
const poly = (pts, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
const dot = (p, r, col, ring) => { x.beginPath(); x.arc(p[0], p[1], r + 1.6, 0, 7); x.fillStyle = ring || 'rgb(20 26 10/.72)'; x.fill(); x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fillStyle = col; x.fill(); };
const word = (s, p, px, al = 'left', col = INK, w = 600) => { x.font = F(px, w); x.textAlign = al; x.lineJoin = 'round'; x.strokeStyle = 'rgb(226 228 206/.82)'; x.lineWidth = 4; if (col === INK) x.strokeText(s, p[0], p[1]); x.fillStyle = col; x.fillText(s, p[0], p[1]); };
const EXTRA = (s, j) => [[.055, 1.655, .03], [.072, 1.652, .0], [-.03, 1.632, .07], [.07, 1.585, .02], [.078, 1.585, -.01], [.150, .52, .05], [-.150, .52, .05], [.2, .035, -.05], [-.2, .035, -.05], [.22, .03, .12], [-.22, .03, .12], ...[[.05, .02], [.07, -.01], [.05, -.03]].map(([a, b]) => [s.wr[0] + a, s.wr[1] + b, s.wr[2]]), ...[[.05, .02], [.07, -.01], [.05, -.03]].map(([a, b]) => [s.bwr[0] + a, s.bwr[1] + b, s.bwr[2]])];
function marks(m, P) {
  const s = at(m.t), j = joints(s), id = m.s.id, nar = NAR(), vh = innerHeight; let a = id === 'phone' ? sm(.30, .55, m.k) : /draw|hold|loose/.test(id) ? 1 : 0; if (id === 'loose') a *= 1 - sm(.7, 1, m.k);
  if (id === 'phone') { const q = a * (1 - sm(.86, 1, m.k)); if (q > 0) { // the app's framing overlay: four corners a tenth of the way in
    const l = -.625, r = 1.025, w = 1.65 * .1, c = 1.65 * .09, y0 = 1.98 - w, y1 = -.10; x.globalAlpha = q; [[l + w, y0, 1, -1], [r - w + .55, y0, -1, -1], [l + w, y1, 1, 1], [r - w + .55, y1, -1, 1]].forEach(([X, Y, sx, sy]) => poly([P([X + sx * c, Y, 0]), P([X, Y, 0]), P([X, Y + sy * c, 0])], 3, INK)); x.globalAlpha = 1; } }
  if (a > 0) {
    x.globalAlpha = a; const q = {}; for (const k in j) q[k] = P(j[k]); const mid = P([(j[L.LSH][0] + j[L.RSH][0]) / 2, (j[L.LSH][1] + j[L.RSH][1]) / 2, 0]), run = [[q[L.RWR], q[L.REL], q[L.RSH], q[L.LSH], q[L.LEL], q[L.LWR]], [q[L.RSH], q[L.RHIP], q[L.RAN]], [q[L.LSH], q[L.LHIP], q[L.LAN]], [q[L.RHIP], q[L.LHIP]], [mid, q[L.NOSE]]];
    run.forEach((r) => poly(r, 4.5, 'rgb(20 26 10/.5)')); run.forEach((r) => poly(r, 1.8, RAD)); if (id === 'phone') { x.globalAlpha = a * (1 - sm(.62, .85, m.k)); EXTRA(s, j).forEach((p) => dot(P(p), 1.8, '#F1F4E0')); x.globalAlpha = a; } Object.values(q).forEach((p) => dot(p, nar ? 3.2 : 4, RAD));
    if (id === 'hold') { const n = NUM, v = sm(.18, .4, m.k), px = nar ? 16 : 19, w2 = n.bowArmAngleDeg; x.globalAlpha = v;
      const de = `${Math.trunc(n.drawElbowAngleDeg)}°`; word(`bow arm ${Math.trunc(w2)}°`, [q[L.LEL][0] + (nar ? 4 : 10), P([.42, 1.553, 0])[1] - (nar ? 9 : 14)], px, 'center'); if (nar) { const lx = Math.max(14, q[L.REL][0] - 128); word('draw elbow', [lx, q[L.REL][1] + 58], px); word(de, [lx, q[L.REL][1] + 78], px); } else word(`draw elbow ${de}`, [q[L.REL][0] - 34, q[L.REL][1] + 6], px, 'right'); const h = q[L.RHIP]; if (!nar) word(`spine ${n.spineLeanDeg.toFixed(1)}°`, [(q[L.RHIP][0] + q[L.LHIP][0]) / 2, Math.min(vh - 150, mid[1] + (h[1] - mid[1]) * .36)], px, 'center', '#F1F4E0'); }
    x.globalAlpha = 1;
  }
  const ta = id === 'draw' ? sm(0, .12, m.k) : id === 'hold' ? 1 : id === 'loose' ? 1 : id === 'fly' ? 1 - sm(0, .14, m.k) : 0; if (ta > 0) trace(m.t, ta, nar, vh);
  if (id === 'hit' && m.fly >= 1) { const c = P([D - .11, TY, 0]), e = P([D - .11, TY, .61]), f = P([D - .11, TY + .61, 0]); FACE = { x: c[0], y: c[1], rx: e[0] - c[0], ry: c[1] - f[1] }; hits.forEach((h, i) => { const p = [c[0] + h[1] / .61 * FACE.rx, c[1] - (h[0] - TY) / .61 * FACE.ry]; dot(p, 7, '#fff', '#111'); dot(p, 2, '#111', '#111'); }); }
}
/** how far the drawing hand is from the bow, second by second: what the app follows when it looks for a shot */
function trace(t, al, nar, vh) {
  const l = nar ? 20 : Math.max(20, Math.min(84, innerWidth * .05)), r = nar ? W - l : l + Math.min(620, W * .385), b = vh - (nar ? 46 : 58), h = nar ? 58 : 84, t0 = T.raise - .1, X = (s) => l + (s - t0) / (T.end - t0) * (r - l), Y = (v) => b - clamp(v) * h, n = Math.min(SP.length - 1, t * FPS), i0 = Math.round(t0 * FPS);
  x.globalAlpha = al; x.fillStyle = 'rgb(26 32 16/.20)'; x.beginPath(); x.moveTo(X(t0), b); for (let i = i0; i <= n; i++) x.lineTo(X(i / FPS), Y(SP[i])); const v = lerp(SP[Math.floor(n)], SP[Math.min(SP.length - 1, Math.ceil(n))], n % 1); x.lineTo(X(n / FPS), Y(v)); x.lineTo(X(n / FPS), b); x.fill();
  const all = []; for (let i = i0; i < SP.length; i++) all.push([X(i / FPS), Y(SP[i])]); x.globalAlpha = al * .5; poly(all, 4.5, 'rgb(222 225 200/.55)'); x.globalAlpha = al * .45; poly(all, 1.4, INK); x.globalAlpha = al; poly([...all.slice(0, Math.max(1, Math.floor(n) - i0 + 1)), [X(n / FPS), Y(v)]], 2.6, INK); dot([X(n / FPS), Y(v)], 4.5, RAD);
  const px = nar ? 15 : 17, seg = [['draw', sec(SHOT.drawStart), sec(SHOT.holdStart)], ['hold', sec(SHOT.holdStart), sec(SHOT.releaseStart)], ['release', sec(SHOT.releaseStart), sec(SHOT.releaseEnd)]];
  seg.forEach(([k, a, e], i) => { if (t < a) return; const z = Math.min(t, e), late = i === 2; if (z > a) poly([[X(a) + 2, b + 5], [Math.max(X(a) + 2, X(z) - 2), b + 5]], 7, 'rgb(222 225 200/.7)'); if (z > a) poly([[X(a) + 2, b + 5], [Math.max(X(a) + 2, X(z) - 2), b + 5]], 3.4, i === 1 ? '#3D6B14' : INK); word(late || (i === 0 && t > seg[1][1]) ? k : `${k} ${(z - a).toFixed(1)} s`, [late && nar ? r : X(a) + 2, b + 5 + px + 5], px, late && nar ? 'right' : 'left'); }); x.globalAlpha = 1;
}

/* ---------- plotting on the face ---------- */
let FACE = null, hits = [HIT.slice()]; const face = $('.face'), sumEl = $('.sum'), sumB = $('.sum b'), clr = $('.clear');
const plot = (h) => scorePlot(h[1] / .61, (h[0] - TY) / .61);
function tally() { const v = hits.map(plot); sumB.textContent = v.length ? v.join(' + ') + (v.length > 1 ? ' = ' + v.reduce((a, s) => a + points(s), 0) : '') : '0'; clr.style.visibility = hits.length ? '' : 'hidden'; dirty = true; } tally();
const add = (px, py) => { if (hits.length >= 3) hits = []; hits.push([TY + py * .61, px * .61]); tally(); try { navigator.vibrate && navigator.vibrate(18); } catch {} };
face.addEventListener('click', (e) => { if (!FACE) return; if (e.detail === 0) { const a = Math.random() * 6.28, r = Math.random() * .34; return add(Math.cos(a) * r, Math.sin(a) * r); } const r = film.getBoundingClientRect(); add((e.clientX - r.left - FACE.x) / FACE.rx, (FACE.y - e.clientY + r.top) / FACE.ry); });
clr.addEventListener('click', () => { hits = []; tally(); });

/* ---------- words ---------- */
const caps = (root) => Object.fromEntries($$('.c', root).map((e) => [e.dataset.s, e])), CS = caps(shot), CP = caps(plate), CM = caps(moves), CR = caps(rig), on = (m, id) => { for (const k in m) m[k].classList.toggle('on', k === id); }; let was = '';
const shut = () => $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false'));

/* with reduced motion the picture steps from one still moment to the next and the camera never travels */
const calm = (list, u) => RM.matches ? list.reduce((a, v) => Math.abs(v - u) < Math.abs(a - u) ? v : a) : u;
/* The picture runs on its own clock. Scrolling says where the camera goes and it glides there, so a notch of a mouse wheel is never a jump; the athletes move at the speed people move. */
let kindNow = '', clock = 0, uS = 0, tS = 5, scene = '', played = 0, easy = 0, slow = 0; const go = () => S && !RM.matches;
function run(dt) {
  if (!go() || !kindNow || kindNow === 'off') return false; if (kindNow === 'b') { const u = through(rig), d = u - uS; if (Math.abs(d) < 2e-5) return false; uS += d * (1 - Math.exp(-dt * 11)); return true; }
  clock += dt; const el = kindNow === 'm' ? moves : shot, d = through(el) - uS; uS += Math.abs(d) < 2e-5 ? d : d * (1 - Math.exp(-dt * 11));
  if (kindNow === 'm') { const id = moveMoment(uS, NAR()).s.id; if (id !== scene) { scene = id; played = { fence: 1.5, fight: .4, climb: .5 }[id]; } played += dt; } else { const m = moment(uS, NAR()), e = m.t - tS, cap = dt * Math.max(1.5, Math.abs(e) > 2 ? Math.abs(e) * 3 : 0); tS += clamp(e, -cap, cap); if (/fly|hit/.test(m.s.id)) tS = Math.max(tS, T.loose + .4); }
  slow = slow * .97 + dt * .03; if (slow > (easy ? .036 : .026) && clock > 2 && easy < 2) { easy++; slow = .016; size(); } return true;
}
/** the archery shot as it stands on the clock: the scroll says where it is headed */
function timed(u, nar) { const m = moment(u, nar); if (!go()) return m; m.t = tS; if (m.s.id === 'all' || m.s.id === 'hold') m.t += .22 * Math.sin(clock * .8) * (m.t > T.full + .3 && m.t < T.loose - .3 ? 1 : 0); if (m.s.id === 'loose') m.fly = tS > T.loose ? sm(0, 1, (tS - T.loose) / .62) * .06 : null; return m; }
function draw() {
  const vh = innerHeight, seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh; }, kind = seen(rig) ? 'b' : seen(moves) ? 'm' : seen(shot) ? 's' : ''; film.classList.toggle('off', !kind); if (!kind) { kindNow = 'off'; return; }
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); if (kind !== kindNow) { kindNow = kind; uS = through(kind === 'b' ? rig : kind === 'm' ? moves : shot); scene = ''; film.style.background = kind === 'b' ? '#4C5531' : kind === 'm' ? '#D2D6C5' : '#E4DCBB'; } const nar = NAR();
  if (kind === 's') {
    const u = calm(STOPS, through(shot)), mw = moment(u, nar); let m = mw, st = null; if (S) { m = timed(go() ? uS : u, nar); drawMoment(S, m, glc.width, glc.height, hits, nar, clock); } else if (still) { st = showStill('s', u); m = moment(st.u, nar); } else { m = moment(0, nar); }
    if (S || (still && film.classList.contains('live'))) { const E = eyeOf(m.cam, st), P = m.s.id === 'hit' ? E : (p) => E(onWall(p)); marks(m, P); if (m.s.id === 'hit' && FACE) { const d = FACE; face.style.width = d.rx * 2 + 'px'; face.style.height = d.ry * 2 + 'px'; face.style.transform = `translate(${d.x - d.rx}px,${d.y - d.ry}px)`; } }
    const h = mw.s.id === 'hit' && mw.k > .22; face.classList.toggle('on', h); sumEl.classList.toggle('on', h); if (was !== mw.s.id) { was = mw.s.id; on(CS, was); shut(); }
  } else if (kind === 'm') {
    const mu = calm(MSTOPS, through(moves)), mw = moveMoment(mu, nar); let m = mw, st = null; if (S) { let al = 1; if (go()) { m = moveMoment(uS, nar); const n = LOOP[m.s.id]; m.t = played % n; m.read = Math.min(played, LONG[m.s.id]); if (m.s.id === 'climb') al = sm(0, .7, m.t) * (1 - sm(n - .7, n, m.t)); } drawMoves(S, m, glc.width, glc.height, blade, zone, clock, al); } else if (still) { st = showStill('m', mu); m = moveMoment(st.u, nar); } if (S || st) seenBy(m, eyeOf(m.cam, st)); read(m.s.id === mw.s.id ? m : mw);
    if (was !== 'm' + mw.s.id) { was = 'm' + mw.s.id; on(CM, mw.s.id); shut(); }
  } else {
    const v = go() ? uS : calm(BSTOPS, through(rig)), mw = bowMoment(v, nar); let m = mw, st = null; if (S) drawBow(S, m, glc.width, glc.height); else if (still) { st = showStill('b', v); m = bowMoment(st.u, nar); }
    if (HOT[m.s.id] && (S || st)) { const P = eyeOf(m.cam, st), h = HOT[m.s.id], o = m.out[m.s.id], p = P([h[0] + o[0], h[1] + o[1], h[2] + o[2]]), k = sm(.55, .75, m.k); if (k > 0 || st) { x.globalAlpha = st ? 1 : k; x.strokeStyle = '#F6F4DC'; x.lineWidth = 2.4; x.beginPath(); x.arc(p[0], p[1], 15, 0, 7); x.stroke(); x.globalAlpha = 1; } }
    if (was !== 'b' + mw.s.id) { was = 'b' + mw.s.id; on(CR, mw.s.id); shut(); }
  }
}

/* ---------- the other three sports: what the phone follows, and what the app makes of it so far ---------- */
let blade = 'epee', zone = 0, readKey = ''; const REVIEW = { fence: footwork, fight: shadowboxing, climb }, SHOW = { fence: ['lunges', 'lunge_width', 'recovery_s', 'lunge_front_knee_deg'], fight: ['left_hand_up_pct', 'right_hand_up_pct', 'right_leg_lifts', 'highest_lift'], climb: ['still_pct', 'longest_still_s', 'path_ratio'] }, TAPE = {}, tape = (id) => TAPE[id] || (TAPE[id] = shoot(MOVER[id], phoneEye[id], LONG[id]));
const reads = $('.reads'), done = {}, LAST = { lunge_width: '1.3', recovery_s: '1.2', lunge_front_knee_deg: '121°', left_hand_up_pct: '96%', right_hand_up_pct: '71%', still_pct: '51%', longest_still_s: '4.0', path_ratio: '1.4' }, UNIT = { recovery_s: 's', longest_still_s: 's', path_ratio: '×' }, CALL = { ...NAMES, left_hand_up_pct: 'Left hand up', right_hand_up_pct: 'Right hand up', path_ratio: 'Hip path, against a straight line' };
function read(m) {
  const id = m.s.id, n = Math.round((m.read ?? m.t) / LONG[id] * 48), key = id + n; if (key === readKey) return; readKey = key; const v = done[key] || (done[key] = n > 6 ? REVIEW[id](tape(id).slice(0, Math.round(n / 48 * LONG[id] * 30) + 1)) : {});
  reads.innerHTML = SHOW[id].map((k) => { const q = v[k], t = !q ? '…' : put_(k, q), [, a, b] = /^([\d.]+%?°?)(.*)$/.exec(t) || [0, t, '']; return `<div class="${!q ? 'wait' : /^\d/.test(t) ? '' : 'say'}"><dt>${CALL[k]}</dt><dd>${a}${LAST[k] ? `<small>${q ? UNIT[k] || '' : ''} <i>last time ${LAST[k]}</i></small>` : b ? `<small>${b}</small>` : ''}</dd></div>`; }).join('');
}
function seenBy(m, E) { const P = (p) => E(onWall(p));
  const id = m.s.id, a = sm(.02, .07, m.k) * (1 - sm(.86, .92, m.k)); if (a <= 0) return; const J = MOVER[id](m.t, SPOT[id]).J, q = {}, nar = NAR(); for (const k in J) if (!/^dir/.test(k)) q[k] = P(J[k]); const both = (r) => { r.forEach((l) => poly(l.map((k) => q[k]), 4.5, 'rgb(20 26 10/.5)')); r.forEach((l) => poly(l.map((k) => q[k]), 1.8, RAD)); [...new Set(r.flat())].forEach((k) => dot(q[k], nar ? 3.2 : 4, RAD)); }; x.globalAlpha = a;
  if (id === 'fence') { both([['hipL', 'knL', 'anL'], ['hipR', 'knR', 'anR'], ['hipL', 'hipR']]); const g = (p) => { const q = onWall(p); return E([q[0], 0, q[2] + .30]); }, l = g(J.anR), r = g(J.anL), w = tape('fence')[Math.min(tape('fence').length - 1, Math.round(m.t * 30))], leg = Math.max(...['L', 'R'].map((s) => Math.hypot(w['hip' + s][0] - w['kn' + s][0], w['hip' + s][1] - w['kn' + s][1]) + Math.hypot(w['kn' + s][0] - w['an' + s][0], w['kn' + s][1] - w['an' + s][1]))); [[l, 1], [r, -1]].forEach(([p]) => poly([[p[0], p[1] - 7], [p[0], p[1] + 7]], 2.4, INK)); poly([l, r], 2.4, INK); word(`${(Math.abs(w.anL[0] - w.anR[0]) / leg).toFixed(1)} leg lengths`, [(l[0] + r[0]) / 2, l[1] + (nar ? 20 : 26)], nar ? 15 : 18, 'center'); }
  if (id === 'fight') { both([['shL', 'shR'], ['hipL', 'hipR'], ['shL', 'hipL'], ['shR', 'hipR']]); ['L', 'R'].forEach((s) => { const up = J['wr' + s][1] >= J['sh' + s][1] - .024; poly([q['sh' + s], q['el' + s], q['wr' + s]], 4.5, 'rgb(20 26 10/.5)'); poly([q['sh' + s], q['el' + s], q['wr' + s]], 1.8, RAD); dot(q['wr' + s], up ? 7 : 5, up ? RAD : '#F2A53C'); }); ['anL', 'anR', 'nose'].forEach((k) => dot(q[k], nar ? 3.2 : 4, RAD)); }
  if (id === 'climb') { const f = tape('climb'), n = Math.round(m.t * 30), pts = [], R = done.climbAll || (done.climbAll = climb(f)), mid = (t) => { const j = MOVER.climb(t, SPOT.climb).J; return P([(j.hipL[0] + j.hipR[0]) / 2, (j.hipL[1] + j.hipR[1]) / 2, (j.hipL[2] + j.hipR[2]) / 2]); }; for (let i = Math.round(R.from * 30); i <= n; i += 6) pts.push(mid(i / 30)); if (pts.length > 1) { poly(pts, 6, 'rgb(20 26 10/.5)'); poly(pts, 3, RAD); } R.rests.filter(([p]) => p <= m.t && p >= R.from).forEach(([p]) => dot(mid(p), nar ? 5 : 6.5, '#F2A53C')); both([['shL', 'shR'], ['hipL', 'hipR'], ['shL', 'hipL'], ['shR', 'hipR']]); }
  x.globalAlpha = 1;
}
$('.blades').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const same = b.dataset.z === String(zone); zone = same ? 0 : +b.dataset.z; blade = b.dataset.b; $$('.blades button').forEach((q) => q.setAttribute('aria-pressed', q === b && !same)); $('.blades + .zone').textContent = same ? '' : b.dataset.say; dirty = true; });

/* ---------- the plate ---------- */
const pc = $('.pc'), pg = fitCanvas(pc, 2), ol = $('.score ol'), cue = $('.cue'), back = $('.back'), score = $('.score'), grips = $('.grips'); let mine = copy(GOOD[0]), touched = false, now = '', shown = '';
Object.assign(mine, live(mine)); const START = copy(GOOD[0]), under8 = document.createElement('canvas'); let laid = ''; // the good shots are laid down once and kept, since soft edges cost time
const GRIP = [[L.REL, 'Drawing elbow'], [L.RWR, 'Drawing hand'], [L.LEL, 'Bow elbow'], [L.LWR, 'Bow hand'], ['hips', 'Hips']];
const box = (w, h) => { const nar = w <= h, top = 211 + Math.max(0, h - 700) * .15, s = nar ? Math.min((h - top - 50) / 2.26, w / 1.72) : Math.min(h / 2.52, w / 3.1), tip = nar ? h - 2.24 * s - 50 : (h - 2.26 * s) / 2, x0 = nar ? w * .5 - .36 * s - .02 * w : w * .60; return { s, x: x0 - .625 * s, y: tip + .32 * s }; };
GRIP.forEach(([k, name]) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${name}. Drag, or use the arrow keys.`); grips.append(b); let d = null;
  const mv = (dx, dy) => { const [w, h] = [pc.clientWidth, pc.clientHeight], B = box(w, h), ks = k === 'hips' ? [L.LHIP, L.RHIP] : [k]; ks.forEach((q) => { mine[q][0] = clamp(mine[q][0] + dx / B.s / 2.2, START[q][0] - .13, START[q][0] + .13); mine[q][1] = clamp(mine[q][1] + dy / B.s / 2.2, START[q][1] - .13, START[q][1] + .13); }); live(mine); touched = true; back.hidden = false; shown = ''; dirtyP = true; };
  b.addEventListener('pointerdown', (e) => { d = [e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch {} }); b.addEventListener('pointermove', (e) => { if (!d) return; mv(e.clientX - d[0], e.clientY - d[1]); d = [e.clientX, e.clientY]; }); ['pointerup', 'pointercancel'].forEach((n) => b.addEventListener(n, () => { d = null; }));
  b.addEventListener('keydown', (e) => { const v = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key]; if (v) { e.preventDefault(); mv(...v); } }); });
back.addEventListener('click', () => { mine = copy(START); live(mine); touched = false; back.hidden = true; shown = ''; dirtyP = true; }); live(mine);
let dirtyP = true, wisp = 0, wait = 0; pc.addEventListener('x', () => {}); new ResizeObserver(() => { dirtyP = true; }).observe(pc); addEventListener('scroll', () => { dirtyP = true; }, { passive: true });
const say = (r) => r.stability > 60 ? '<b>Close to your usual</b>' : `<b>Furthest from your usual: ${CUE[r.top]}</b>`;
function drawPlate() {
  const r = plate.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const u = through(plate), s = PL.find((q) => u < q.b) || PL[2], k = clamp((u - s.a) / (s.b - s.a)), [g, w, h] = pg(), B = box(w, h), bone = '#DDE3C6'; g.clearRect(0, 0, w, h);
  const n = s.id === 'baseline' ? 1 + Math.floor(clamp(k * 1.18, 0, .9999) * MIN_REPS) : MIN_REPS, dim = s.id === 'baseline' ? 1 : .40; const key8 = [n, dim, w, h, pc.width].join(); if (key8 !== laid) { laid = key8; under8.width = pc.width; under8.height = pc.height; const q = under8.getContext('2d'); q.setTransform(pc.width / w, 0, 0, pc.height / h, 0, 0); GOOD.slice(0, n).forEach((f, i) => { const fresh = s.id === 'baseline' && i === n - 1 && n < MIN_REPS; shape(q, f, B, bone, (fresh ? .42 : .15) * dim, i + 1); lines(q, f, B, bone, 1.2, (fresh ? .95 : .34) * dim); bowLine(q, f, B, bone, 1.5, (fresh ? .8 : .26) * dim); }); } g.drawImage(under8, 0, 0, w, h);
  if (now !== s.id) { now = s.id; on(CP, now); shut(); score.classList.add('on'); grips.classList.toggle('on', now === 'yours'); shown = ''; }
  if (now === 'baseline') { if (shown !== 'b' + n) { shown = 'b' + n; ol.className = 'one'; ol.innerHTML = `<li class="in now"><small>good shots</small>${n}</li>`; cue.innerHTML = n < MIN_REPS ? `<b>Building your baseline</b>${MIN_REPS - n} more to go.` : '<b>Baseline ready</b>Every arrow from here on is compared with these.'; back.hidden = true; } return; }
  const i = now === 'three' ? Math.min(2, Math.floor(k * 3.1)) : 3, f = i < 3 ? THREE[i] : mine, bad = f.r.stability < 45, col = bad ? '#F2A53C' : '#F4F6E4'; shape(g, f, B, col, .72, 9, wisp); bowLine(g, f, B, col, 2, .95); lines(g, f, B, col, 3); [L.NOSE, L.LSH, L.RSH, L.LEL, L.REL, L.LWR, L.RWR, L.LHIP, L.RHIP, L.LAN, L.RAN].forEach((q) => { const p = put(f[q], B); g.beginPath(); g.arc(p[0], p[1], 4.2, 0, 7); g.fillStyle = col; g.fill(); });
  if (bad && i < 3) { const p = put(f[L.REL], B); g.beginPath(); g.arc(p[0], p[1], 20, 0, 7); g.strokeStyle = col; g.lineWidth = 2.4; g.stroke(); }
  if (now === 'yours') $$('button', grips).forEach((b, j) => { const q = GRIP[j][0], p = q === 'hips' ? put([(mine[L.LHIP][0] + mine[L.RHIP][0]) / 2, (mine[L.LHIP][1] + mine[L.RHIP][1]) / 2], B) : put(mine[q], B); b.style.transform = `translate(${p[0]}px,${p[1]}px)`; });
  const key = now + i + f.r.stability.toFixed(1); if (key === shown) return; shown = key;
  if (now === 'three') { ol.className = ''; ol.innerHTML = THREE.map((q, m) => `<li class="${m <= i ? 'in' : ''} ${m === i ? 'now' : ''} ${q.r.stability < 45 ? 'bad' : ''}"><small>arrow ${m + 1}</small>${Math.trunc(q.r.stability)}</li>`).join(''); cue.innerHTML = say(f.r); back.hidden = true; }
  else { ol.className = 'one'; ol.innerHTML = `<li class="in now ${bad ? 'bad' : ''}"><small>stability</small>${Math.trunc(f.r.stability)}</li>`; cue.innerHTML = say(f.r); back.hidden = !touched; }
}

/* ---------- balance ---------- */
const beam = $('.beam'), arr = $('.beam img'), fin = $('.finger'), focB = $('.foc b'), focS = $('.foc span'), LEN = 720, PTS = [60, 100, 150]; let grain = 100, fx = 365, tipA = 0, tipV = 0, dF = null;
/* shaft 8 grains an inch, nock and vanes 20 grains near the tail, the point at the front */
const heart = () => { const s = 8 * LEN / 25.4, t = 20; return (s * LEN / 2 + t * 25 + grain * (LEN - 8)) / (s + t + grain); };
$('.pts').innerHTML = '<span>Point</span>' + PTS.map((p) => `<button type="button" data-p="${p}" aria-pressed="${p === grain}">${p} grains</button>`).join(''); $('.pts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; grain = +b.dataset.p; $$('.pts button').forEach((q) => q.setAttribute('aria-pressed', q === b)); readF(); });
const lvl = () => Math.abs(fx - heart()) < 5;
function readF() { const v = foc(LEN, fx), ok = lvl(), w = (focWarning(v) || "").replace("7–16%", "7 to 16%"); focB.textContent = ok ? v.toFixed(1) + '%' : `${Math.round(fx)} mm`; focS.textContent = ok ? (w || 'Level. That is your front of center, inside the usual 7 to 16%.') : fx < heart() ? 'The point is dropping. Move toward it.' : 'The tail is dropping. Move toward it.'; fin.setAttribute('aria-valuenow', Math.round(fx)); fin.setAttribute('aria-valuetext', `${Math.round(fx)} millimeters. ${focS.textContent}`); } readF();
fin.addEventListener('pointerdown', (e) => { dF = e.clientX; try { fin.setPointerCapture(e.pointerId); } catch {} }); fin.addEventListener('pointermove', (e) => { if (dF === null) return; fx = clamp(fx + (e.clientX - dF) / beam.clientWidth * 1000 * .736, 300, 600); dF = e.clientX; readF(); }); ['pointerup', 'pointercancel'].forEach((n) => fin.addEventListener(n, () => { dF = null; if (Math.abs(fx - heart()) < 9) { fx = heart(); readF(); } }));
fin.addEventListener('keydown', (e) => { const d = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4 }[e.key]; if (d) { e.preventDefault(); fx = clamp(fx + d, 300, 600); if (Math.abs(fx - heart()) < 2.1) fx = heart(); readF(); } });
function drawBeam(dt) { if (!inView(beam, 200)) return; const w = beam.clientWidth, off = heart() - fx, want = lvl() ? 0 : clamp(off / 70, -1, 1) * (NAR() ? .16 : .13); if (RM.matches) tipA = want; else { tipV += (want - tipA) * 70 * dt - tipV * 7 * dt; tipA += tipV * dt; } const X = (.014 + fx / LEN * .972) * w, y = w * .025; arr.style.transformOrigin = `${X}px ${y}px`; arr.style.transform = `rotate(${tipA}rad)`; fin.style.transform = `translate(${X}px,${y * .24 - beam.clientHeight / 2 + y}px)`; }

/* ---------- the logs and the calendar ---------- */
const log = tools($('.sports')); plan($('.ahead'));

/* ---------- the picture goes, the numbers stay ---------- */
const keep = $('.keep'), kf = $('.keep figure'), ki = $('.keep img'), kg = fitCanvas($('.keep canvas'), 2), KC = { eye: [.33, 1.03, 4.2], to: [.33, 1.03, -.7], fov: .44, sx: -.02, sy: 0 };
const NAME = { bowArmAngleDeg: 'bow arm', drawElbowAngleDeg: 'draw elbow', drawArmTiltDeg: 'draw arm tilt', shoulderTiltDeg: 'shoulders', headLeanDeg: 'head lean', spineLeanDeg: 'spine lean', stanceWidthRatio: 'stance', holdDurationS: 'hold', drawDurationS: 'draw' };
$('.keep dl').innerHTML = FEATS.map((k) => { const v = NUM[k]; return `<div><dt>${NAME[k]}</dt><dd>${/Deg$/.test(k) ? (v >= 100 ? Math.trunc(v) : v.toFixed(1)) + '°' : /S$/.test(k) ? v.toFixed(1) + ' s' : v.toFixed(2)}</dd></div>`; }).join('');
function drawKeep() { if (!inView(keep)) return; const r = kf.getBoundingClientRect(), k = RM.matches ? 1 : sm(.78, .18, (r.top + r.height * .3) / innerHeight), [g, w, h] = kg(); ki.style.opacity = 1 - k * .94; g.clearRect(0, 0, w, h); const P = lens(KC, w, h).project, s = at(5), j = joints(s), q = (i) => P(onWall(j[i])), B = [[L.RWR, L.REL, L.RSH, L.LSH, L.LEL, L.LWR], [L.RSH, L.RHIP, L.RAN], [L.LSH, L.LHIP, L.LAN], [L.RHIP, L.LHIP]]; g.globalAlpha = k; g.strokeStyle = '#C7EF9E'; g.lineWidth = 1.6; g.lineJoin = 'round'; B.forEach((l) => { g.beginPath(); l.forEach((i, n) => { const p = q(i); n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }); g.fillStyle = '#C7EF9E'; Object.keys(j).forEach((i) => { const p = q(i); g.beginPath(); g.arc(p[0], p[1], Math.max(4, w * .0075), 0, 7); g.fill(); }); g.globalAlpha = 1; }

/* ---------- the bar takes its color from what is under it ---------- */
const GROUND = [[shot, 0, '#E4DCBB'], [plate, 1, '#11150B'], [moves, 0, '#D2D6C5'], [$('.sports'), 1, '#1D2511', 1], [$('.ahead'), 0, '#E9E7D4', 1], [rig, 1, '#4C5531'], [$('.arrow'), 0, '#E9E7D4', 1], [keep, 1, '#0C0F07', 1], [$('.have'), 0, '#DDDFC9', 1]]; let under = null;
function barColor() { let g = GROUND[0]; GROUND.forEach((q) => { if (q[0].getBoundingClientRect().top <= 34) g = q; }); if (g === under) return; under = g; bar.classList.toggle('lit', !!g[1]); bar.classList.toggle('solid', !!g[3]); bar.style.setProperty('--bg', g[2]); if (tc) tc.content = g[2]; }

let last = 0; const tick = (t) => { requestAnimationFrame(tick); if (document.hidden) return; const dt = Math.min(.033, (t - last) / 1000); last = t; const move = run(dt); if (dirty) { dirty = false; draw(); drawKeep(); barColor(); } else if (move) draw(); if (!RM.matches && now && now !== 'baseline' && inView(plate) && (wait += dt) > .05) { wisp += wait; wait = 0; dirtyP = true; } if (dirtyP) { dirtyP = false; drawPlate(); } drawBeam(dt); }; requestAnimationFrame(tick);
const begin = () => { if (navigator.connection && navigator.connection.saveData) stills(); else start3d().catch(() => { S = null; stills(); }); }; if (document.readyState === 'complete') begin(); else addEventListener('load', begin);
document.fonts && document.fonts.ready.then(() => { dirty = dirtyP = true; });

/* crocodyl/#hold opens the page at that scene. A link to a scene, and the Tab key landing inside one, go the same way. */
const jump = (h) => { const go = (el, l, p = .5) => { const s = l.find((q) => q.id === h); if (s) scrollTo(0, el.offsetTop + (s.a + (s.b - s.a) * p) * (el.offsetHeight - innerHeight)); return !!s; }; return !!h && (go(shot, SC, h === 'hit' ? .9 : .6) || go(plate, PL, h === 'three' ? .9 : .7) || go(moves, MV, .34) || go(rig, PARTS, .8)); }, there = () => jump(location.hash.slice(1)); addEventListener('hashchange', there); addEventListener('load', there); there();
document.addEventListener('click', (e) => { const l = e.target.closest('a[href^="#"]'); if (l && jump(l.hash.slice(1))) { e.preventDefault(); try { history.replaceState(null, '', l.hash); } catch {} } });
let tabbed = false; document.addEventListener('keydown', (e) => { tabbed = e.key === 'Tab'; }); ['pointerdown', 'blur'].forEach((n) => addEventListener(n, () => { tabbed = false; }));
document.addEventListener('focusin', (e) => { if (!tabbed) return; const c = e.target.closest('.hold .c'), id = e.target.closest('.face') ? 'hit' : e.target.closest('.grips') ? 'yours' : c && c.dataset.s; if (id && was !== id && was !== 'b' + id && was !== 'm' + id && now !== id) jump(id); });
