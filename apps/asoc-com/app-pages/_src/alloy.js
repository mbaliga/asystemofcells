// The Alloy page: one part, followed from a sentence to a finished object. The document, the prompt rules, the sizes, the generators and the heat solver are Alloy Forge's own files,
// the layers come from Alloy Slicer's offline slicer, the sketch is held by Alloy's constraint solver. Everything is computed here, in the page.
import { starterProject, STARTER } from 'forge/src/starter.js';
import { localPlan } from 'forge/src/local-prompt.js';
import { applyOps } from 'forge/src/model.js';
import { tintFor } from 'forge/src/assembly.js';
import { cssGradient } from 'forge/src/ext/overlay.js';
import core from './alloy-core.gen.js';
import HEAT from './alloy-heat.gen.js';
import { THEMES, hexLin, glView, softView, still, camera, project, fitTo, pose, put, corners, mm, hotAt } from './alloy-view.js';
import { draft } from './alloy-draft.js';
import { $, $$, clamp, lerp, sm, RM, fitCanvas, chrome } from './lib.js';
chrome();
const ASM = 'asm-starter', RULES = / ?\(Read by rules: no AI model was used\.\)/, SHELL = '#a9b9c3', CAP = '#c9ad97', now = () => performance.now();
const rig = $('.rig'), hold = $('.hold'), bar = $('.bar'), cvBg = $('.floor'), cvM = $('.part'), cvF = $('.over'), ask = $('.ask'), field = $('.ask textarea');

/* ---------- the story ---------- */
const S = [['hero', .7], ['case', 1.3], ['open', 1.3], ['heat', 1.3], ['vents', 1.3], ['slice', 1.7], ['print', 3.4], ['cool', 1.5]].map(([id, w]) => ({ id, w }));
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; for (const s of S) { s.a = a / total; a += s.w; s.b = a / total; s.el = $(`.c[data-s=${s.id}]`); } }
const by = Object.fromEntries(S.map((s) => [s.id, s])); rig.style.height = `${100 + total * 92}vh`;
let prog = 0, at = 0, inRig = true; const loc = (id) => clamp((prog - by[id].a) / (by[id].b - by[id].a)), t = (id, a, b) => sm(a, b, loc(id));

/* ---------- the Worker half, one job at a time ---------- */
const box = (() => {
  let w = null, inline = null, id = 0, run = null; const line = [];
  const got = (m) => { if (!run || m.id !== run.id) return; if (m.progress != null) return; const q = run; run = null; m.ok ? q.res(m.out) : q.rej(Error(m.error)); next(); };
  const local = () => { if (inline) return; w = null; inline = { postMessage: got }; core(inline); if (run) go(run); };
  const boot = () => { try { const u = URL.createObjectURL(new Blob([`(${core.toString()})(self)`], { type: 'text/javascript' })); w = new Worker(u); let ok = false; w.onmessage = (e) => { ok = true; got(e.data); }; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); if (!ok) local(); }; } catch (_) { local(); } };
  const go = (q) => { if (inline) setTimeout(() => inline.onmessage({ data: { id: q.id, op: q.op, ...q.o } }), 0); else w.postMessage({ id: q.id, op: q.op, ...q.o }); };
  const next = () => { if (run || !line.length) return; run = line.shift(); if (!w && !inline) boot(); go(run); };
  return {
    do: (op, o, first) => new Promise((res, rej) => { const q = { id: ++id, op, o, res, rej }; if (first) line.unshift(q); else line.push(q); next(); }),
    /** a new sentence: what the old one still waited for is dropped, and a heat run in progress is stopped */
    clear() { for (const q of line.splice(0)) q.rej(Error('dropped')); if (run && run.op === 'heat' && w) { const q = run; run = null; w.terminate(); w = null; q.rej(Error('dropped')); } }
  };
})();

/* ---------- the part ---------- */
const E0 = starterProject(ASM), C = { P: null, key: 0, undo: [], parts: [], first: true, grow: 1, g0: 0 };
const size = (b) => [0, 1, 2].map((k) => b.max[k] - b.min[k]), enc = (P) => P.features.find((f) => f.type === 'enclosure'), arch = () => enc(C.P).architecture || 'sleeve';
const slots = (P) => P.features.filter((f) => f.type === 'slot' && /^Vents/.test(f.name)).reduce((a, f) => a + Math.round(+f.patN), 0);
const ventsTo = (P, n) => applyOps(P, [{ op: 'design_enclosure', asset: ASM, vents: n }], { actor: 'user' }).project;
const mesh = (b) => ({ pos: b.pos, nor: b.nor, edges: b.edges, box: b.bbox || b.box, volume: b.volume, heat: null }), bodies = (r) => Object.fromEntries(Object.entries(r.bodies).map(([n, b]) => [n, mesh(b)]));
const loose = (r) => Object.values(r.bodies).some((q) => q.pieces.length > 1);
/** P as the sentence made it; the page's own sentence again with its vents closed; the same with as many vents as Forge cuts.
    A sentence of the visitor's is compared with itself, not with a closed twin: Heat 3D's reading of a fully closed box is not steady across shapes. */
async function make(P, first) {
  const key = ++C.key; box.clear(); C.busy = true; words();
  const dead = () => key !== C.key; let b;
  try {
    b = await box.do('build', { P, key: key + 'c' }); if (dead()) return;
    if (loose(b) && enc(P).style !== 'monolith') { P = applyOps(P, [{ op: 'design_enclosure', asset: ASM, wall: +enc(P).wall, clearance: +enc(P).clearance, style: 'monolith' }], { actor: 'user' }).project; b = await box.do('build', { P, key: key + 'd' }); if (dead()) return; }
  } catch (e) { if (dead()) return; C.busy = false; C.note = 'That one leaves no solid. The last case that worked is still here.'; words(); return; }
  const shut = first ? ventsTo(P, 0) : P, wide = ventsTo(P, 12), old = [C.c, C.a, C.b];
  Object.assign(C, { P, busy: false, c: bodies(b), a: null, b: null, heatA: null, heatB: null, partHeat: null, range: null, L: null, own: !first, wide, shut, nWide: slots(wide), note: '' }); C.grow = first || RM.matches ? 1 : 0; for (const o of old) if (o) for (const n in o) view.drop(o[n]); words(); fit(); wake();
  try {
    const B = await box.do('build', { P: wide, key: key + 'b' }); if (dead()) return; C.b = bodies(B); C.g = C.b.Shell.volume / 1000 * 1.24; wake();
    const L = await box.do('slice', { P: wide, key: key + 'b' }); if (dead()) return; C.L = L; C.PQ = far(L); words(); wake(); show();
    if (first) { const A = await box.do('build', { P: shut, key: key + 'a' }); if (dead()) return; C.a = bodies(A); } else C.a = C.c; wake();
    let h = first ? baked() : null;
    if (!h) { const a = await box.do('heat', { P: shut, key: key + 'a' }); if (dead()) return; const v = await box.do('heat', { P: wide, key: key + 'b' }); if (dead()) return; h = [a, v].map((r) => ({ surf: r.surf, parts: r.parts, out: r.brief.out, hot: r.brief.hot, level: r.verdict.level })); }
    let lo = 1e9, hi = -1e9; for (const r of h) for (const l of [...Object.values(r.surf), ...r.parts]) for (const v of l) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const n = (l) => { const o = new Float32Array(l.length), k = 1 / (hi - lo); for (let i = 0; i < o.length; i++) o[i] = (l[i] - lo) * k; return o; };
    C.range = [lo, hi]; [C.a, C.b].forEach((m, i) => { for (const q in m) if (h[i].surf[q]) m[q].heat = n(h[i].surf[q]); }); C.partHeat = h.map((r) => r.parts.map(n)); [C.heatA, C.heatB] = h; words(); wake();
  } catch (e) { if (!dead() && e.message !== 'dropped') console.warn('Alloy page:', e.message); }
}
function baked() {
  const un = (s, r) => { const b = atob(s), o = new Float32Array(b.length); for (let i = 0; i < b.length; i++) o[i] = r.lo + b.charCodeAt(i) / 255 * (r.hi - r.lo); return o; };
  const l = [HEAT.sealed, HEAT.vented].map((r) => ({ ...r, surf: Object.fromEntries(Object.entries(r.surf).map(([k, s]) => [k, un(s, r)])), parts: r.parts.map((s) => un(s, r)) }));
  return [C.a, C.b].every((m, i) => Object.keys(m).every((k) => l[i].surf[k] && l[i].surf[k].length === m[k].pos.length / 3)) && l.every((r) => r.parts.length === C.parts.length) ? l : null; // another engine may round a corner differently; then it is solved here
}
/** the length of the path up to each point, layer by layer, so the nozzle can be found from a distance */
const far = (L) => { const d = new Float32Array(L.P.length / 2); for (let l = 0; l < L.n; l++) { let s = 0; for (let r = L.L[l * 2]; r < L.L[l * 2 + 2]; r++) { const a = L.R[r * 3], c = L.R[r * 3 + 1]; d[a] = s; for (let i = a + 1; i < a + c; i++) { s += Math.hypot(L.P[i * 2] - L.P[i * 2 - 2], L.P[i * 2 + 1] - L.P[i * 2 - 1]); d[i] = s; } } } return d; };

/* ---------- what is asked ---------- */
function say(text, stay) {
  text = String(text || '').trim(); if (!text) return false; let l; try { l = localPlan(text, C.P || E0); } catch (_) { l = { ops: [], say: '' }; }
  const ops = (l.ops || []).filter((o) => /design_enclosure|delete_part/.test(o.op)); if (!ops.length) { C.note = 'The rules on this page know simple words. Try thick walls, rounded, two halves or as small as it can be.'; words(); fit(); return false; }
  let P; try { P = applyOps(C.P || E0, ops, { actor: 'user' }).project; } catch (e) { C.note = String(e.message || e); words(); return false; }
  if (C.P) C.undo.push(C.P); C.first = false; make(P); if (!stay) go('case', .72); return true;
}
const go = (id, u) => { const y = rig.offsetTop + (by[id].a + (by[id].b - by[id].a) * u) * (rig.offsetHeight - innerHeight); try { scrollTo({ top: y, behavior: RM.matches ? 'auto' : 'smooth' }); } catch (_) { scrollTo(0, y); } };
ask.addEventListener('submit', (e) => { e.preventDefault(); C.typed = true; if (say(field.value)) field.blur(); });
field.addEventListener('focus', () => { C.typed = true; if (field.value !== FIRST && field.dataset.auto) { field.value = FIRST; grow(); } delete field.dataset.auto; });
field.addEventListener('input', () => { C.typed = true; grow(); }); field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask.requestSubmit ? ask.requestSubmit() : say(field.value); } });
const grow = () => { field.style.height = 'auto'; field.style.height = field.scrollHeight + 'px'; fit(); };
$$('[data-say]').forEach((b) => b.addEventListener('click', () => { const chip = !!b.closest('.c[data-s=open]'); if (!chip) { C.typed = true; field.value = b.dataset.say; delete field.dataset.auto; grow(); } say(b.dataset.say, chip); }));
$('[data-undo]').addEventListener('click', () => { const P = C.undo.pop(); if (P) { C.note = ''; make(P); } });

/* ---------- words that depend on the part ---------- */
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1), set = (k, v) => $$(`[data-v=${k}]`).forEach((e) => { if (e.textContent !== v) e.textContent = v; });
function words() {
  $$('.note').forEach((n) => { n.textContent = C.busy ? 'Building.' : C.note || ''; }); $('[data-undo]').disabled = !C.undo.length;
  if (C.c) { const m = Object.values(C.c), s = [0, 1, 2].map((k) => Math.max(...m.map((q) => q.box.max[k])) - Math.min(...m.map((q) => q.box.min[k]))).sort((a, b) => b - a); set('size', s.map(f1).join(' by ')); set('g', String(Math.round(m.reduce((a, q) => a + q.volume, 0) / 1000 * 1.24))); }
  if (C.nWide) set('slots', String(C.nWide)); set('hHeat', C.own ? 'This is how warm it gets.' : 'Close the vents and it gets warm.'); set('hVents', C.own ? 'Then cut more slots.' : 'Then cut some slots.');
  if (C.L) { set('n', String(C.L.n)); set('m', f1(C.L.filament / 1000)); }
  if (C.heatA) { const a = Math.round(C.heatA.out), b = Math.round(C.heatB.out); set('verdictA', a > 48 ? 'You would put it down.' : 'You could still hold it.'); set('b', String(b)); set('verdictB', b > 48 ? 'That is still too warm, so this case would need more room.' : 'You could hold it all day.'); set('lo', String(Math.round(C.range[0]))); set('hi', String(Math.round(C.range[1]))); }
  hold.classList.toggle('hot', !!C.heatA);
}
$$('.scale i').forEach((i) => { i.style.background = cssGradient(); });

/* ---------- the viewport ---------- */
let gl = null; try { gl = glView(cvM); } catch (_) { gl = null; }
let cvP = cvM; if (!gl) { cvP = cvM.cloneNode(false); cvM.replaceWith(cvP); }
const view = gl || softView(cvP), bg = fitCanvas(cvBg, 2), over = fitCanvas(cvF, 2);
const cam = { y: .5, p: .46, d: 200, t: [0, 0, 0], ox: 0, oy: 0 }, hand = { y: 0, p: 0, vy: 0 }; let W = 0, H = 0, rect = [0, 0, 1, 1], snap = true, dirty = 1, warmth = 0;
const NAR = () => W < 860, GROUND = { hero: 'light', case: 'light', open: 'light', heat: 'dark', vents: 'dark', slice: 'dark', print: 'warm', cool: 'light' };
/** what the words leave free */
function fit() {
  W = hold.clientWidth; H = hold.clientHeight; const id = S[at].id, h = hold.getBoundingClientRect(), r = S[at].el.getBoundingClientRect(), top = r.top - h.top, bot = r.bottom - h.top, a = ask.getBoundingClientRect(), askTop = id === 'hero' ? a.top - h.top : H;
  if (NAR()) rect = [18, Math.min(bot + 14, H * .62), W - 18, Math.min(askTop - 10, H - 22)];
  else { const L = r.left - h.left, R = r.right - h.left, left = L < W * .4; rect = left ? [R + W * .03, 84, W - Math.max(40, W * .05), askTop - 30] : [Math.max(40, W * .05), 84, L - W * .03, H - 50]; if (id === 'hero') rect[0] = Math.max(R + W * .012, W * .4); }
  if (rect[3] - rect[1] < 120) rect[1] = Math.max(66, rect[3] - 120); wake();
}
const boxOf = (l) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const m of l) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], m.box.min[k]); b[k] = Math.max(b[k], m.box.max[k]); } return { min: a, max: b }; };
const soften = (h, th) => { const a = hexLin(h), g = hexLin(th.bg); return a.map((v, n) => v * .5 + g[n] * .08); };
let last = '';
function scene() {
  const th = THEMES[hold.dataset.ground === 'light' ? 'light' : 'dark'], id = S[at].id, has = !!C.c, grown = has ? Math.min(t('case', .06, .6), C.grow) : 0, a = has ? arch() : 'sleeve';
  const venting = prog >= by.vents.a + (by.vents.b - by.vents.a) * .24, heating = prog >= by.heat.a, m = !has ? null : venting ? C.b || C.c : heating ? C.a || C.c : C.c, bb = m ? m.Shell.box : null, L = bb ? size(bb)[0] : 0;
  const open = t('open', .04, .46) * (1 - t('open', .74, .98)), back = prog > by.cool.a ? 1 - t('cool', .5, .82) : 0, turn = (t('slice', .13, .34) - t('cool', .24, .5)) * Math.PI / 2, standing = prog > by.slice.a + (by.slice.b - by.slice.a) * .13 && t('cool', .24, .5) < 1;
  const frontA = 1.24 - 1.44 * t('heat', .08, .72) + 1.44 * t('vents', 0, .22), frontB = 1.24 - 1.44 * t('vents', .34, .86) + 1.44 * t('slice', 0, .07), front = venting ? frontB : frontA;
  const o = [], M0 = bb ? pose(turn) : pose(0), floor = () => { let y = 1e9; for (const p of corners(bb, M0)) y = Math.min(y, p[1]); return y; };
  let M = M0; if (bb && turn > 0) { const c = put(M0, [0, 1, 2].map((k) => (bb.min[k] + bb.max[k]) / 2)), y = floor(); M = pose(turn, [-c[0] * (turn / (Math.PI / 2)), bb.min[1] - y, 0]); }
  const st = { th, M, m, goal: null, over: null, alpha: 1 };
  // printing: how many layers lie there, and how far the nozzle is along the newest
  let pr = null; if (C.L && m && prog >= by.print.a) { const u = clamp(loc('print') / .95), l0 = .24, x = u < l0 ? 0 : 1 + (C.L.n - 1) * ((u - l0) / (1 - l0)) ** 1.35; pr = { l: Math.min(C.L.n - 1, Math.floor(x)), f: u < l0 ? clamp(u / l0) : x >= C.L.n ? 1 : x - Math.floor(x), done: u >= 1, u }; }
  const mesh = t('slice', .3, .46), sliced = prog >= by.slice.a && prog < by.print.a;
  if (sliced) st.alpha = C.L ? 1 - mesh : 1;
  if (m && (grown > 0 || prog > by.case.b)) {
    const slide = a === 'slide', two = a !== 'sleeve', k = prog > by.cool.a ? back * 2.6 : prog > by.slice.a ? t('slice', 0, .15) * 2.6 : open, out = two ? 0 : k * L * .62, sh = { mesh: m.Shell, base: hexLin(SHELL), M, front, edge: .4, tone: 0 };
    if (grown < 1 && prog < by.open.a) { sh.hi = bb.min[0] - .5 + (L + 2.2) * grown; sh.cut = 1; }
    if (pr && !(pr.done && prog > by.cool.a)) { sh.lo = pr.l === 0 && !pr.done ? bb.max[0] + 1 : pr.done ? -1e6 : C.L.X[Math.max(0, pr.l - 1)]; sh.cut = -1; }
    if (pr) { sh.cut = -1; if (sh.lo === undefined || sh.lo < -1e5) sh.lo = bb.min[0] - .01; sh.band = 9; sh.warm = (.45 + .55 * warmth) * (1 - t('cool', .02, .3)); sh.tone = st.tone || .4; sh.edge = .16 + .24 * t('cool', 0, .3); }
    if (st.alpha > .003 && !(pr && pr.l === 0 && !pr.done)) o.push(sh);
    const guts = !(prog > by.slice.a + (by.slice.b - by.slice.a) * .15) || prog > by.cool.a + (by.cool.b - by.cool.a) * .5, shift = (v) => { const q = M.slice(); for (let i = 0; i < 3; i++) q[12 + i] += M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2]; return q; };
    if (m.Cap && grown >= 1 && guts) o.push({ mesh: m.Cap, base: hexLin(CAP), M: shift(slide ? [k * L * .55, 0, 0] : two ? [0, k * 21, -k * 17] : [out + k * 9, 0, 0]), front, edge: .4 });
    if (guts) C.parts.forEach((p, i) => { p.heat = C.partHeat ? C.partHeat[venting ? 1 : 0][i] : null; o.push({ mesh: p, base: soften(tintFor(p.tag, 'dark'), th), M: shift([out, 0, 0]), front, edge: .4 }); });
  } else for (const p of C.parts) o.push({ mesh: p, base: soften(tintFor(p.tag, 'dark'), th), M, front: 2, edge: .4 });
  // where to look: the finished pose of this scene, so the camera never chases the parts
  let pts; if (!m || id === 'hero') pts = C.parts.length ? corners(boxOf(C.parts), pose(0)) : [[-30, 0, -15], [30, 10, 15]];
  else if (id === 'open') { const b = boxOf(Object.values(m)); pts = corners({ min: /clam|snap/.test(a) ? [b.min[0], b.min[1], b.min[2] - 17] : b.min, max: a === 'sleeve' ? [b.max[0] + L * .62 + 9, b.max[1], b.max[2]] : a === 'slide' ? [b.max[0] + L * .55, b.max[1], b.max[2]] : [b.max[0], b.max[1] + 21, b.max[2]] }, pose(0)); }
  else if (standing) { const s = size(bb), y0 = bb.min[1], h = pr && !pr.done ? Math.max(5, (bb.max[0] - C.L.X[pr.l])) + (NAR() ? 13 : 17) * (1 - sm(.92, 1, pr.u)) : s[0], up = lerp(s[1], h, turn / (Math.PI / 2)); const e = lerp(s[0] / 2, s[1] / 2, turn / (Math.PI / 2)); pts = []; for (const x of [-e, e]) for (const y of [y0, y0 + up]) for (const z of [bb.min[2], bb.max[2]]) pts.push([x, y, z]); }
  else pts = corners(boxOf(Object.values(m)), pose(0));
  const u = loc(id), VIEW = { hero: [.62, .62], case: [.5 + .5 * u, .5], open: [.72 - .22 * u, .5], heat: [.5 + .35 * u, .52], vents: [.85 - .5 * u, .62], slice: [.35 + .5 * u, lerp(.5, .62, u)], print: [.62 + 1.5 * u, pr ? lerp(1.12, .4, sm(.2, .5, pr.u)) : .9], cool: [lerp(2.12, .72, sm(.1, .75, u)), .46] };
  st.y = VIEW[id][0]; st.p = VIEW[id][1]; if (NAR()) { const k = 1 - turn / (Math.PI / 2); st.y += .4 * k; st.p += (id === 'open' ? .34 : .26) * k; } // on a tall screen a lying part is seen more from above, so it fills it
  st.pts = pts; st.objs = o; st.pr = pr; st.sliced = sliced && C.L ? { a: t('slice', .3, .5), s: t('slice', .5, .78), l: Math.round(sm(.55, 1, loc('slice')) * (C.L.n - 1)) } : null; st.floorBox = o.length || pts ? (() => { const a1 = [1e9, 1e9, 1e9], b1 = [-1e9, -1e9, -1e9]; for (const p of pts) for (let k = 0; k < 3; k++) { a1[k] = Math.min(a1[k], p[k]); b1[k] = Math.max(b1[k], p[k]); } return { min: a1, max: b1 }; })() : null; st.front = front; st.venting = venting; st.bb = bb; return st;
}

/* ---------- the floor: Forge's grid, one line every 10 mm, that fades with distance ---------- */
function floorGrid(g, m, b, th) {
  const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, y = b.min[1] - .05, R = Math.max(Math.hypot(b.max[0] - b.min[0], b.max[2] - b.min[2]) * .62, 26), near = (d) => Math.exp(-((d / (R * .85)) ** 2)), far = (d) => { const q = Math.min(1, Math.max(0, (d - R * .5) / (R * 1.6))); return 1 - q * q * (3 - 2 * q); }, L = R * 2.1, seg = R / 6, A = [0, 0, 0], B = [0, 0, 0]; g.lineWidth = 1;
  for (const ax of [0, 1]) { const c0 = ax ? cz : cx, d0 = ax ? cx : cz; for (let i = Math.ceil((c0 - L) / 10); i <= (c0 + L) / 10; i++) { const u = i * 10; let has = false; for (let s = -L; s <= L; s += seg) { ax ? project(m, d0 + s, y, u, W, H, B) : project(m, u, y, d0 + s, W, H, B); if (has) { const d = Math.hypot(u - c0, s - seg / 2), n = near(d), a = far(d) ** 2 * (.12 + .4 * n) * th.amt * (i % 10 ? .5 : 1); if (a > .012 && A[2] > 5 && B[2] > 5) { g.strokeStyle = `rgba(${th.line.map((v, k) => Math.round(255 * (v + (th.glow[k] - v) * n * .6))).join()},${a.toFixed(3)})`; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); } } A[0] = B[0]; A[1] = B[1]; A[2] = B[2]; has = true; } } }
}
/* ---------- the layers and the nozzle ---------- */
const WALL = '97,219,179', FILL = '77,158,245', q = [0, 0, 0]; // the Slicer's own colours for walls and infill (GlesViewportSurface.drawToolpath)
function runs(g, m, l, kind, upto) { const L = C.L, x = L.X[l]; g.beginPath(); for (let r = L.L[l * 2]; r < L.L[l * 2 + 2]; r++) { if (kind >= 0 && L.R[r * 3 + 2] !== kind) continue; const a = L.R[r * 3], n = L.R[r * 3 + 1]; if (upto !== undefined && C.PQ[a] > upto) break; for (let i = a; i < a + n; i++) { if (upto !== undefined && C.PQ[i] > upto) { const k = (upto - C.PQ[i - 1]) / (C.PQ[i] - C.PQ[i - 1] || 1); project(m, x, lerp(L.P[i * 2 - 1], L.P[i * 2 + 1], k), lerp(L.P[i * 2 - 2], L.P[i * 2], k), W, H, q); g.lineTo(q[0], q[1]); break; } project(m, x, L.P[i * 2 + 1], L.P[i * 2], W, H, q); i === a ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } } g.stroke(); }
function stack(g, m, s) {
  const n = C.L.n, k = 17; g.lineCap = g.lineJoin = 'round';
  for (let l = 0; l < n; l++) { const keep = l % k === 0 || l === n - 1, w = keep ? 1 : l % 3 ? 0 : 1 - s.s; if (w < .02 || Math.abs(l - s.l) < 2) continue; g.lineWidth = 1; g.strokeStyle = `rgba(${WALL},${(s.a * w * lerp(.3, .5, s.s)).toFixed(3)})`; runs(g, m, l, 0); }
  if (s.s > .02) { g.lineWidth = 1.6; g.strokeStyle = `rgba(${FILL},${s.s})`; runs(g, m, s.l, 1); g.lineWidth = 2.4; g.strokeStyle = `rgba(${WALL},${s.s})`; runs(g, m, s.l, 0); }
}
function printing(g, m, pr, th) {
  const L = C.L, len = L.L[pr.l * 2 + 1], d = pr.f * len, x = L.X[pr.l], p0 = L.L[pr.l * 2]; g.lineCap = g.lineJoin = 'round';
  // how wide 0.4 mm of plastic is on the screen, here
  const A = [0, 0, 0], B = [0, 0, 0]; project(m, x, 0, 0, W, H, A); project(m, x, 0, 1, W, H, B); project(m, x, 1, 0, W, H, q); const s = Math.max(Math.hypot(B[0] - A[0], B[1] - A[1]), Math.hypot(q[0] - A[0], q[1] - A[1])), w = Math.max(1.3, s * .42);
  g.lineWidth = w; if (pr.l > 0) { g.strokeStyle = 'rgba(120,96,86,.9)'; runs(g, m, pr.l - 1, -1); } g.strokeStyle = pr.l ? 'rgba(168,150,142,1)' : 'rgba(176,186,192,1)'; runs(g, m, pr.l, -1, d);
  // the last stretch is still hot; it cools as it gets left behind, and when the scroll stops
  const hotLen = (pr.l ? 46 : 80) * (.35 + .65 * warmth); let tip = null, r = p0; while (r + 1 < L.L[pr.l * 2 + 2] && C.PQ[L.R[(r + 1) * 3]] <= d) r++;
  for (let k = r; k >= p0; k--) { const a = L.R[k * 3], n = L.R[k * 3 + 1]; let pr0 = null; for (let i = a + n - 1; i >= a; i--) { let y = L.P[i * 2 + 1], z = L.P[i * 2], s0 = C.PQ[i]; if (s0 > d) { if (i === a || C.PQ[i - 1] >= d) continue; const u = (d - C.PQ[i - 1]) / (s0 - C.PQ[i - 1] || 1); y = lerp(L.P[i * 2 - 1], y, u); z = lerp(L.P[i * 2 - 2], z, u); s0 = d; }
      project(m, x, y, z, W, H, q); if (!tip) tip = [q[0], q[1], q[2]]; if (pr0) { const steps = Math.max(1, Math.ceil((pr0[2] - s0) / 4)); for (let j = 0; j < steps; j++) { const u0 = j / steps, u1 = (j + 1) / steps, age = (d - lerp(pr0[2], s0, (u0 + u1) / 2)) / hotLen; if (age > 1) break; const c = hotAt(age); g.strokeStyle = `rgba(${c.map(Math.round).join()},${(1 - age * age).toFixed(3)})`; g.lineWidth = w * 1.15; g.beginPath(); g.moveTo(lerp(pr0[0], q[0], u0), lerp(pr0[1], q[1], u0)); g.lineTo(lerp(pr0[0], q[0], u1), lerp(pr0[1], q[1], u1)); g.stroke(); } } pr0 = [q[0], q[1], s0]; if (d - s0 > hotLen) { k = -1; break; } } }
  if (tip && !pr.done) nozzle(g, tip, s, 1 - sm(.95, 1, pr.u));
}
function nozzle(g, tip, s, al) {
  const [x, y] = tip, v = Math.cos(cam.p + hand.p), e = Math.sin(cam.p + hand.p), up = (h) => y - h * s * v - (1 - al) * 60, brass = (r, a, b, c) => { const l = g.createLinearGradient(x - r * s, 0, x + r * s, 0); l.addColorStop(0, a); l.addColorStop(.32, b); l.addColorStop(.5, c); l.addColorStop(1, a); return l; }; if (al <= 0) return; g.save(); g.globalAlpha = al;
  const gl0 = g.createRadialGradient(x, y, 0, x, y, 7 * s); gl0.addColorStop(0, `rgba(255,170,80,${.4 * (.4 + .6 * warmth)})`); gl0.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl0; g.beginPath(); g.arc(x, y, 7 * s, 0, 7); g.fill();
  const part = (r0, h0, r1, h1, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, up(h0), r0 * s, r0 * s * e, 0, 0, Math.PI); g.lineTo(x - r1 * s, up(h1)); g.ellipse(x, up(h1), r1 * s, r1 * s * e, 0, Math.PI, 2 * Math.PI); g.closePath(); g.fill(); };
  const tall = g.createLinearGradient(0, up(7), 0, up(22)); tall.addColorStop(0, 'rgba(132,138,144,1)'); tall.addColorStop(1, 'rgba(132,138,144,0)'); part(2.1, 6.6, 2.1, 22, tall);
  part(3.4, 3.2, 3.4, 7, brass(3.4, '#6E5228', '#E9C983', '#C39A4E')); part(.45, .15, 2.7, 3.2, brass(2.7, '#7A5A2C', '#F2D592', '#CFA657')); g.restore();
}

/* ---------- the loop ---------- */
let raf = 0, t0 = 0, rest = 0, fine = false, lp = 0; const wake = () => { dirty = 3; fine = false; if (!raf && !document.hidden) { t0 = now(); raf = requestAnimationFrame(tick); } };
function tick(n) {
  raf = 0; const dt = Math.min(.05, Math.max(.001, (n - t0) / 1000 || .016)); t0 = n; if (!inRig || document.hidden) return; let live = false;
  if (C.c && C.grow < 1) { C.grow = Math.min(1, C.grow + dt / 1.1); live = true; }
  const moved = Math.abs(prog - lp) * total; lp = prog; const goal = clamp(moved / dt * .9), w0 = warmth; warmth = goal > warmth ? lerp(warmth, goal, 1 - Math.exp(-dt * 14)) : warmth * Math.exp(-dt / 1.5); if (S[at].id === 'print' && Math.abs(w0 - warmth) > .0015) live = true;
  if (!drag && Math.abs(hand.vy) > 1e-4) { hand.y += hand.vy; hand.vy *= Math.exp(-dt * 6); live = true; }
  const st = scene(), k = snap || RM.matches ? 1 : 1 - Math.exp(-dt * 7), tY = st.y + hand.y, tP = clamp(st.p + hand.p, .1, 1.35);
  if (st.pts && H > 0) {
    const mid = [0, 1, 2].map((i) => (st.floorBox.min[i] + st.floorBox.max[i]) / 2), want = fitTo({ ...cam, y: tY, p: tP, t: mid }, st.pts, rect, W, H), e = Math.abs(want.d - cam.d) / want.d + Math.abs(want.ox - cam.ox) + Math.abs(want.oy - cam.oy) + Math.abs(tY - cam.y) + Math.abs(tP - cam.p) + Math.hypot(...mid.map((v, i) => v - cam.t[i])) / 100;
    if (e > 1e-3) { cam.y += (tY - cam.y) * k; cam.p += (tP - cam.p) * k; cam.d += (want.d - cam.d) * k; cam.ox += (want.ox - cam.ox) * k; cam.oy += (want.oy - cam.oy) * k; cam.t = cam.t.map((v, i) => v + (mid[i] - v) * k); live = true; }
    if (C.parts.length) snap = false;
  }
  if (live) { dirty = Math.max(dirty, 1); fine = false; } if (dirty <= 0 && !(rest > .12 && !fine && !gl)) { rest += dt; if (rest < .4) raf = requestAnimationFrame(tick); return; }
  const doFine = dirty <= 0; if (doFine) fine = true; else { dirty--; rest = 0; }
  const m = camera(cam, W, H), dp = Math.min(devicePixelRatio || 1, 2), pxmm = H / (2 * Math.tan(35 * Math.PI / 360) * cam.d); for (const o of st.objs) if (o.tone) o.tone = Math.max(1, Math.ceil(1.6 / (.2 * pxmm * (gl ? dp : doFine ? dp : 1)))) * .2;
  if (!doFine) { const [g] = bg(); g.clearRect(0, 0, W, H); if (st.floorBox) floorGrid(g, m, st.floorBox, st.th); const [f] = over(); f.clearRect(0, 0, W, H); if (st.sliced && st.sliced.a > 0) stack(f, mm(m, st.M), st.sliced); if (st.pr && !(st.pr.done && prog > by.cool.a)) printing(f, mm(m, st.M), st.pr, st.th); }
  cvP.style.opacity = st.alpha; if (st.alpha > .003) view.draw(m, st.objs, W, H, st.th, gl ? dp : doFine ? Math.min(2, dp * 1.5) : 1, .16 * 2 * (cam.d + 220) * Math.max(4, cam.d - 150) / ((370) * cam.d * cam.d));
  // figures that follow the picture
  if (S[at].id === 'print' && st.pr) { set('layer', String(st.pr.l + 1)); } if (S[at].id === 'slice' && st.sliced) set('which', String(st.sliced.l + 1));
  if (C.heatA && (S[at].id === 'heat' || S[at].id === 'vents')) { const u = clamp((1.24 - st.front) / 1.44); set('now', String(Math.round(lerp(25, st.venting ? C.heatB.out : C.heatA.out, u)))); }
  raf = requestAnimationFrame(tick);
}
/* turning it by hand: sideways on a touch screen, any way with a mouse */
let drag = null; const hit = $('.touch');
hit.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }; hand.vy = 0; try { hit.setPointerCapture(e.pointerId); } catch (_) { /* some pointers cannot be held */ } hold.classList.add('held'); });
hit.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.t = now(); hand.vy = -dx * .0075; hand.y += hand.vy; if (!drag.touch) hand.p = clamp(hand.p + dy * .006, -.6, .8); snapHand(); wake(); });
const letGo = () => { if (drag && now() - (drag.t || 0) > 90) hand.vy = 0; drag = null; hold.classList.remove('held'); wake(); }; hit.addEventListener('pointerup', letGo); hit.addEventListener('pointercancel', letGo); const snapHand = () => { cam.y += hand.vy * .6; };
hit.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.18, ArrowRight: .18 }[e.key]; if (d) { e.preventDefault(); hand.y += d; wake(); } });

/* ---------- scroll ---------- */
function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); const was = inRig; inRig = r.bottom > 0; bar.classList.toggle('off', r.bottom < 60);
  let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1;
  if (i !== at) { at = i; hand.p *= .4; hand.y = ((hand.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; S.forEach((s, j) => s.el.classList.toggle('on', j === at)); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); hold.dataset.s = S[at].id; fit(); }
  let g = GROUND[S[at].id]; if (S[at].id === 'cool' && loc('cool') < .2) g = 'warm'; if (hold.dataset.ground !== g) { hold.dataset.ground = g; bar.dataset.ground = g; wake(); }
  if (inRig || was) wake();
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { snap = true; fit(); onScroll(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
new ResizeObserver(() => { snap = true; fit(); }).observe(hold); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { grow(); fit(); });

/* ---------- one board, six cases ---------- */
const SIX = [['Honeycomb, close fitting', STARTER.prompts[0]], ['Thick walls', STARTER.prompts[1]], ['Rounded', 'An organic case with smooth walls.'], ['Two halves, screwed', 'A case in two halves, screwed together.'], ['Snaps shut', 'A snap-fit case.'], ['Sliding lid', 'A case with a sliding lid.']], six = $('.six');
SIX.forEach(([name, text]) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<canvas aria-hidden="true"></canvas><span></span>'; b.lastChild.textContent = name; b.setAttribute('aria-label', `${name}. Follow this one through the page.`); b.addEventListener('click', () => { field.value = text; delete field.dataset.auto; C.typed = true; grow(); const u = C.P; C.P = null; const ok = say(text); if (!ok) C.P = u; else if (u) C.undo.push(u); }); six.append(b); });
let sixth = false; async function cases() {
  if (sixth || !C.parts.length) return; sixth = true; const th = THEMES.light;
  for (let i = 0; i < SIX.length; i++) { try {
    const P = applyOps(E0, localPlan(SIX[i][1], E0).ops, { actor: 'user' }).project, r = await box.do('build', { P, key: 'six' + i }).catch((e) => { if (e.message === 'dropped') return box.do('build', { P, key: 'six' + i }); throw e; }), m = bodies(r), a = enc(P).architecture || 'sleeve', L = size(m.Shell.box)[0], k = a === 'sleeve' ? .42 : .62, out = a === 'sleeve' ? k * L * .62 : 0, mv = (v) => pose(0, v), o = [{ mesh: m.Shell, base: hexLin(SHELL), M: pose(0), front: 2, edge: .4 }];
    if (m.Cap) o.push({ mesh: m.Cap, base: hexLin(CAP), M: mv(a === 'slide' ? [k * L * .55, 0, 0] : a === 'sleeve' ? [out + k * 9, 0, 0] : [0, k * 24, 0]), front: 2, edge: .4 }); for (const p of C.parts) o.push({ mesh: p, base: soften(tintFor(p.tag, 'dark'), th), M: mv([out, 0, 0]), front: 2, edge: .4 });
    const cv = $$('canvas', six)[i], b = cv.getBoundingClientRect(), w = Math.max(120, b.width), h = Math.max(90, b.height), pts = o.flatMap((x) => corners(x.mesh.box, x.M)), c0 = { y: .62, p: .5, d: 220, t: [L * .1, 8, 0], ox: 0, oy: 0 }, f = fitTo(c0, pts, [6, 6, w - 6, h - 6], w, h); still(cv, o, camera({ ...c0, ...f }, w, h), w, h, th, 2); cv.parentNode.classList.add('in');
  } catch (e) { console.warn('Alloy page:', e.message); } }
}

/* ---------- inside one layer: the Slicer's offline slicer on the same part ---------- */
const lay = $('.look'), cvL = $('canvas', lay), gL = fitCanvas(cvL, 2), rl = $('[name=layer]', lay), rf = $('[name=fill]', lay), K = { h: .2, fill: 15, job: 0, L: null };
$$('[data-h]', lay).forEach((b) => b.addEventListener('click', () => { K.h = +b.dataset.h; $$('[data-h]', lay).forEach((o) => o.setAttribute('aria-pressed', String(o === b))); again(); }));
rf.addEventListener('input', () => { K.fill = +rf.value; set('fill', String(K.fill)); again(); }); rl.addEventListener('input', () => { K.at = +rl.value / 1000; paintLayer(); });
let wait = 0; const again = () => { clearTimeout(wait); wait = setTimeout(show, 60); };
async function show() { if (!C.L || !C.wide) return; const j = ++K.job, key = C.key + 'b'; let L; try { L = K.h === .2 && K.fill === 15 ? C.L : await box.do('slice', { P: C.wide, key, cfg: { layerHeight: K.h, firstLayerHeight: .2, infill: K.fill / 100 } }, true); } catch (_) { return; } if (j !== K.job) return; K.L = L; set('ln', String(L.n)); set('lm', f1(L.filament / 1000)); paintLayer(); }
K.at = .32; function paintLayer() {
  const [g, w, h] = gL(), L = K.L; g.clearRect(0, 0, w, h); if (!L || !C.b || w < 10) return; const l = Math.min(L.n - 1, Math.floor(K.at * L.n)); set('lw', String(l + 1)); rl.setAttribute('aria-valuetext', `Layer ${l + 1} of ${L.n}`);
  const b = C.b.Shell.box, dz = b.max[2] - b.min[2], dy = b.max[1] - b.min[1], s = Math.min((w - 40) / dz, (h - 30) / dy), ox = w / 2 - (b.min[2] + b.max[2]) / 2 * s, oy = h / 2 + (b.min[1] + b.max[1]) / 2 * s; g.lineCap = g.lineJoin = 'round';
  for (const kind of [1, 0]) { g.strokeStyle = `rgb(${kind ? FILL : WALL})`; g.lineWidth = Math.max(1.5, .4 * s * (kind ? .8 : 1)); g.beginPath(); for (let r = L.L[l * 2]; r < L.L[l * 2 + 2]; r++) { if (L.R[r * 3 + 2] !== kind) continue; const a = L.R[r * 3], n = L.R[r * 3 + 1]; for (let i = a; i < a + n; i++) { const x = ox + L.P[i * 2] * s, y = oy - L.P[i * 2 + 1] * s; i === a ? g.moveTo(x, y) : g.lineTo(x, y); } } g.stroke(); }
}
new ResizeObserver(paintLayer).observe(cvL); draft($('.sketch'));
if ('IntersectionObserver' in window) { const o = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { const go2 = () => (C.L ? cases() : setTimeout(go2, 400)); go2(); o.disconnect(); } }, { rootMargin: '900px' }); o.observe(six); } else setTimeout(cases, 4000);

/* ---------- first visit: the sentence writes itself while the case is being built ---------- */
const FIRST = STARTER.prompts[0];
async function start() {
  field.value = FIRST; const tall = field.scrollHeight; field.style.height = tall + 'px'; onScroll(); fit(); S[at].el.classList.add('on'); hold.dataset.s = S[at].id;
  if (!RM.matches && at === 0) { field.dataset.auto = 1; field.value = ''; field.style.height = tall + 'px'; let i = 0; const type = () => { if (C.typed || !field.dataset.auto) return; i += 1; field.value = FIRST.slice(0, i); if (i < FIRST.length) setTimeout(type, /[:,.]/.test(FIRST[i - 1]) ? 150 : 22); else delete field.dataset.auto; }; setTimeout(type, 500); }
  try { const l = await box.do('parts', { P: E0 }); C.parts = l.map((p) => ({ ...p, heat: null })); } catch (e) { console.warn('Alloy page:', e.message); return; }
  snap = true; fit(); wake(); if (!C.P && C.key === 0) await make(applyOps(E0, localPlan(FIRST, E0).ops, { actor: 'user' }).project, true);
}
const tall = () => { const v = field.value, auto = !!field.dataset.auto; if (auto) field.value = FIRST; grow(); if (auto) field.value = v; }; addEventListener('resize', tall); if (document.fonts && document.fonts.ready) document.fonts.ready.then(tall);
/* alloy/#print opens the story at that scene */
const jump = () => { const s = by[location.hash.slice(1)]; if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .62) * (rig.offsetHeight - innerHeight)); }; addEventListener('hashchange', jump); start(); jump();
export { C, S, K, cam, scene, tick, onScroll, say, box };
