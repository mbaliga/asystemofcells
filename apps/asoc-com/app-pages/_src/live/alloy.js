// Alloy Forge, its first run: the Pi Zero 2 W example, an enclosure designed around it by a sentence, and its heat.
// The document, the prompt rules, the sizing, the generators, the heat solver, the words and the numbers are Alloy's own files (alias "forge").
// Ours: the small solid kernel, the two viewport painters, this page.
import { starterProject, STARTER } from 'forge/src/starter.js';
import { localPlan } from 'forge/src/local-prompt.js';
import { applyOps } from 'forge/src/model.js';
import { compactState, reportParts, stepText } from 'forge/src/compact.js';
import { splitReply } from 'forge/src/reply-card.js';
import { withoutTallest, chipLabel } from 'forge/src/compact-lever.js';
import { promptLabel, partLabel } from 'forge/src/labels.js';
import { tintFor } from 'forge/src/assembly.js';
import { legendTicks, cssGradient } from 'forge/src/ext/overlay.js';
import { remainingText, etaSeconds } from 'forge/src/analysis/eta.js';
import core from './alloy-core.gen.js';
import { THEMES, hexLin, eyeOf, matrixOf, project, frame, drawGrid, glView, softView } from './alloy-draw.js';
import { loop, RM, audio, V } from './gl3.js';

const $ = (s) => document.querySelector(s), el = { bg: $('#bg'), m: $('#m'), stats: $('.stats'), lg: $('.legend'), rep: $('.reply'), say: $('.say'), run: $('.run'), chips: $('.chips'), more: $('.more'), det: $('.det'), ask: $('#ask'), form: $('form'), tip: $('.tip'), open: $('.open'), undo: $('.undo'), theme: $('.theme'), tabs: [...document.querySelectorAll('.tabs button')] };
const ASM = 'asm-starter', PALETTE = ['#a9b9c3', '#c9ad97'], RULES = / ?\(Read by rules: no AI model was used\.\)/; // src/occt/session.js PALETTE
const S = { P: starterProject(ASM), undo: [], view: 'design', theme: 'dark', key: 0, bodies: {}, parts: [], arch: 'sleeve', open: 0, openTo: 0, grow: 1, front: 2, frontTo: 2, morph: null, range: null, heat: null, solving: null, msg: { text: '' }, typed: false, tip: null };
const cam = { y: .5, p: .46, d: 200, t: [0, 0, 0], ox: 0, oy: 0 }; let vy = 0, vp = 0, dirty = 1, fine = 0, snap = true, W = 0, H = 0;
const kick = () => { dirty = Math.max(dirty, 2); fine = 0; };

// ───────── the Worker half (or the same function on this page where a Worker cannot start)
const box = (() => {
  let w = null, inline = null, id = 0; const wait = new Map();
  const got = (m) => { const q = wait.get(m.id); if (!q) return; if (m.progress != null) { q.progress && q.progress(m.progress); return; } wait.delete(m.id); m.ok ? q.res(m.out) : q.rej(Error(m.error)); };
  const local = () => { if (inline) return; w = null; inline = { postMessage: got }; core(inline); for (const q of wait.values()) go(q); };
  const boot = () => { try { const u = URL.createObjectURL(new Blob([`(${core.toString()})(self)`], { type: 'text/javascript' })); w = new Worker(u); let ok = false; w.onmessage = (e) => { ok = true; got(e.data); }; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); if (!ok) local(); }; } catch (_) { local(); } };
  const go = (q) => { if (inline) setTimeout(() => inline.onmessage({ data: { ...q.o, signal: q.signal } }), 0); else w.postMessage(q.o); };
  return {
    run(op, o, progress) { if (!w && !inline) boot(); return new Promise((res, rej) => { const q = { o: { id: ++id, op, ...o }, res, rej, progress, signal: { aborted: false }, op }; wait.set(id, q); go(q); }); },
    /** drop a heat run that no longer matters: a Worker is stopped, on the page the package's own abort signal is raised */
    cancel() { const l = [...wait.values()].filter((q) => q.op === 'heat'); if (!l.length) return; for (const q of l) { q.signal.aborted = true; wait.delete(q.o.id); q.rej(Error('cancelled')); } if (w) { w.terminate(); w = null; boot(); for (const q of wait.values()) go(q); } },
  };
})();

const gl = (() => { try { return glView(el.m); } catch (_) { return null; } })();
if (!gl) { const c = el.m.cloneNode(false); el.m.replaceWith(c); el.m = c; } // a canvas that was asked for WebGL cannot give a 2D context afterwards
const view = gl || softView(el.m), g = el.bg.getContext('2d');

// ───────── the document
const enc = () => S.P.features.find((f) => f.type === 'enclosure'), arch = () => (enc() || {}).architecture || 'sleeve';
const vents = () => { const f = S.P.features.find((x) => x.type === 'slot' && /^Vents/.test(x.name)); return f ? Math.round(+f.patN) : 0; };
const size = (b) => [0, 1, 2].map((k) => b.max[k] - b.min[k]), volOf = (b) => size(b).reduce((a, v) => a * v, 1) / 1000;
const blip = (f) => { if (!S.touched) return; const a = audio(); if (!a) return; const o = a.createOscillator(), q = a.createGain(); o.type = 'square'; o.frequency.value = f; q.gain.value = .012; q.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .05); o.connect(q).connect(a.destination); o.start(); o.stop(a.currentTime + .06); }; // src/main.js blip, quieter

async function commit(P, { undo = true, geometry = true } = {}) {
  const before = S.P, had = S.bodies.Shell ? volOf(S.bodies.Shell.box) : null, key = ++S.key; box.cancel(); S.solving = null;
  if (undo) S.undo.push(before); S.P = P; S.tip = null; ui();
  if (!enc()) { S.bodies = {}; S.heat = null; S.openTo = 0; S.front = S.frontTo = 2; S.range = null; if (!S.parts.length || partsChanged(before, P)) await loadParts(key); ui(); kick(); return true; }
  if (!geometry) { solveIf(); return true; }
  let b; const tell = setTimeout(() => { if (key === S.key) status('building…'); }, 350);
  try { b = await box.run('build', { P, key, parts: !S.parts.length || partsChanged(before, P) }); } catch (e) { clearTimeout(tell); if (key !== S.key) return false; S.P = before; if (undo) S.undo.pop(); S.key++; status(''); say('✕ ' + e.message); solveIf(); return false; }
  clearTimeout(tell); if (key !== S.key) return false; status('');
  // the row "every body is one solid" of Forge's exact check, and the ladder of src/compact.js settle when it fails; the other rows need the B-rep kernel
  for (let i = 0, why; i < 3 && (why = loose(b.bodies)); i++) {
    const c = compactState(S.P), f = enc(), o = c.level > 0 ? { compact: c.level - 1, limit: { level: c.level, why } } : c.style !== 'monolith' ? { style: 'monolith', compact: 0 } : null; if (!o) break;
    if (S.msg.about === key) (S.msg.details = S.msg.details || []).unshift(stepText({ kind: o.style ? 'straight' : 'level', from: o.style ? c.style : c.level, to: o.style || c.level - 1, why }));
    P = S.P = applyOps(S.P, [{ op: 'design_enclosure', asset: ASM, wall: +f.wall, clearance: +f.clearance, ...o }], { actor: 'user' }).project; const parts = b.parts; b = await box.run('build', { P, key }); b.parts = b.parts || parts; if (key !== S.key) return false;
  }
  if (b.parts) setParts(b.parts); const a = arch(), fresh = !S.bodies.Shell || a !== S.arch, old = S.bodies, t = now();
  S.heat = null; S.front = S.frontTo = 2; for (const p of S.parts) p.heat = null; for (const n in old) view.drop(old[n]);
  S.bodies = {}; for (const n in b.bodies) { const q = b.bodies[n]; S.bodies[n] = { pos: q.pos, nor: q.nor, edges: q.edges, box: q.bbox, volume: q.volume, heat: null, name: n, from: !fresh && old[n] ? shownBox(old[n], t) : null, t0: t }; }
  if (a !== S.arch) S.range = null; S.arch = a; if (fresh) { S.grow = RM.matches ? 1 : 0; S.open = 0; } S.openTo = S.keepShut ? 0 : 1; if (RM.matches) S.open = S.openTo;
  const st = compactState(P), env = size(b.bodies.Shell.bbox).map((v, k) => (a === 'sleeve' ? v : Math.max(...Object.values(b.bodies).map((q) => q.bbox.max[k])) - Math.min(...Object.values(b.bodies).map((q) => q.bbox.min[k])))), is = env[0] * env[1] * env[2] / 1000;
  S.env = env; if (st && st.meta && S.msg.about === key) { const r = reportParts(st.meta, env, P.pcb); S.msg.details = [...(had && a === 'sleeve' && had > is + .05 ? [`${(had - is).toFixed(1)} cm3 smaller than before (${had.toFixed(1)} to ${is.toFixed(1)} cm3, measured).`] : []), r.head, r.limits, ...(S.msg.details || [])]; }
  ui(); kick(); solveIf(); return true;
}
const loose = (l) => { const c = (v) => (v >= 50 ? `${(Math.round(v / 100) / 10).toFixed(1)} cm³` : `${Math.round(v * 10) / 10} mm³`), m = Object.entries(l).filter(([, q]) => q.pieces.length > 1).map(([n, q]) => `${n} is ${q.pieces.length} separate solids (${c(q.pieces[0])} and ${q.pieces.slice(1).map(c).join(', ')} loose)`); return m.length ? `every body is one solid (no stray pieces): ${m.join('; ')}` : ''; }; // strayRow
const partsChanged = (a, b) => JSON.stringify(a.assets[ASM].parts.map((p) => !!p.deleted)) !== JSON.stringify(b.assets[ASM].parts.map((p) => !!p.deleted));
const setParts = (l) => { S.parts.forEach((p) => view.drop(p)); S.parts = l.map((p) => ({ ...p, heat: null })); };
async function loadParts(key) { const r = await box.run('parts', { P: S.P }); if (key === S.key || !S.parts.length) setParts(r); }

async function solveIf() {
  if (S.view !== 'heat' || !enc() || S.heat && S.heat.key === S.key) { if (S.heat) { S.frontTo = S.view === 'heat' ? -.2 : 1.3; if (RM.matches) S.front = S.frontTo; } ui(); kick(); return; }
  const key = S.key; if (S.solving && S.solving.key === key) return; S.solving = { key, p: 0, t0: now(), guess: S.took || etaSeconds({ id: 'thermal-3d' }).seconds }; status('run'); ui();
  let r; try { r = await box.run('heat', { P: S.P, key }, (p) => { if (S.solving && S.solving.key === key) { S.solving.p = p; status('run'); } }); } catch (e) { if (key === S.key && e.message !== 'cancelled') { S.solving = null; status(''); say('✕ ' + e.message); } return; }
  if (key !== S.key) return; S.solving = null; status(''); S.took = r.seconds; S.heat = { ...r, key };
  let lo = 1e9, hi = -1e9; for (const a of [...Object.values(r.surf), ...r.parts]) for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  // the scale is kept from one run to the next and only ever widened, so a cooler design looks cooler (Forge rescales each run)
  S.range = S.range ? [Math.min(S.range[0], lo), Math.max(S.range[1], hi)] : [lo, hi]; const n = (a) => { const o = new Float32Array(a.length), k = 1 / (S.range[1] - S.range[0]); for (let i = 0; i < o.length; i++) o[i] = (a[i] - S.range[0]) * k; return o; };
  for (const q in S.bodies) { S.bodies[q].raw = r.surf[q]; S.bodies[q].heat = n(r.surf[q]); } S.parts.forEach((p, i) => { p.raw = r.parts[i]; p.heat = n(r.parts[i]); });
  S.front = RM.matches ? -.2 : 1.2; S.frontTo = S.view === 'heat' ? -.2 : 1.3;
  const was = S.msg.about === key ? [S.msg.text, ...(S.msg.details || [])] : []; const c = splitReply(r.verdict.headline);
  if (S.view === 'heat') say(c.summary, { level: r.verdict.level, details: [c.rest, ...r.verdict.notes, `Heat 3D: done in ${r.seconds.toFixed(1)} s. An estimate, not a validated result. ${r.grid[0].toUpperCase() + r.grid.slice(1)}.`, `${r.brief.heat} W on the board (assumed), ${r.brief.vents.toFixed(2)} W leaves through the vents.`, ...was].filter(Boolean) });
  ui(); kick();
}

// ───────── what is asked
const send = (t) => { S.typed = true; ask(t); };
function plan(ops, text) { // main.js runLocalPlan
  let r; try { r = applyOps(S.P, ops, { actor: 'user' }); } catch (e) { say('✕ ' + String(e.message || e)); return; }
  if (r.project.features.some((f) => !['enclosure', 'slot'].includes(f.type))) return say('This page builds enclosures only. Forge does the rest.');
  const geometry = JSON.stringify([r.project.features, r.project.pcb, r.project.assets]) !== JSON.stringify([S.P.features, S.P.pcb, S.P.assets]);
  S.msg = first(text, r.log.map((l) => l.replace(/^[~+] /, ''))); blip(980); const p = commit(r.project, { geometry }); S.msg.about = S.key; ui(); return p;
}
function ask(t) {
  t = String(t || '').trim(); if (!t) return; el.ask.value = ''; el.ask.blur(); sendState();
  if (/\b(?:more|add|extra|bigger)\b[^.]*\bvents?\b/i.test(t)) return addVents(); // the rules read this as a request for the airflow analysis; here it does what Forge's own Add vents chip does
  const lp = localPlan(t, S.P), text = lp.say.replace(RULES, '').trim();
  if (lp.run === 'thermal' || lp.run === 'thermal3d') S.view = 'heat';
  if (lp.ops.length) plan(lp.ops, text); else if (lp.run === 'thermal' || lp.run === 'thermal3d') { if (enc()) show('heat'); else say('Nothing to analyse yet'); } else if (lp.run) say(`This page runs the heat analysis. Forge also runs ${lp.run === 'structural' ? 'strength' : lp.run}.`); else { const c = splitReply(text); say(c.summary, { details: [c.rest] }); }
}
function addVents() { if (!enc()) return say('Design an enclosure first.'); const n = Math.min(12, vents() + 3); if (n === vents()) return say('12 slots per row is the most Forge makes.'); return plan([{ op: 'design_enclosure', asset: ASM, vents: n }], `Vents: ${n} slots per row.`); }
function undo() { const p = S.undo.pop(); if (!p) return; S.msg = { text: 'Undone.' }; blip(360); commit(p, { undo: false }).then(() => ui()); }
function show(v) { if (v === S.view && !(v === 'heat' && !S.heat)) return; S.view = v; if (v === 'heat' && !enc()) { S.msg = { text: 'Nothing to analyse yet' }; } else if (v === 'design' && enc()) { const f = compactState(S.P); if (f && f.meta && S.env) { const r = reportParts(f.meta, S.env, S.P.pcb); S.msg = first(r.head, [r.limits]); } } else if (S.heat && S.heat.key === S.key) { const c = splitReply(S.heat.verdict.headline); S.msg = { text: c.summary, level: S.heat.verdict.level, details: [c.rest, ...S.heat.verdict.notes] }; } solveIf(); if (v === 'design') box.cancel(), S.solving = null, status(''); }

// ───────── words on the page
const say = (text, o = {}) => { S.msg = { text, details: (o.details || []).filter(Boolean), level: o.level, about: S.key }; ui(); };
/** the first sentence shows, the rest waits behind Details (src/reply-card.js) */
const first = (t, more) => { const i = t.search(/[.!?](\s|$)/), k = i < 0 ? t.length : i + 1; return { text: t.slice(0, k), details: [t.slice(k).trim(), ...more].filter(Boolean) }; };
const MARK = { ok: 'ok', warn: 'warn', bad: 'bad' };
function status(t) { if (t === 'run' && S.solving) { const q = S.solving, s = remainingText({ progress: q.p, elapsed: (now() - q.t0) / 1000, guess: q.guess }); el.run.hidden = false; el.run.firstChild.textContent = `Heat 3D: ${s}`; el.run.style.setProperty('--p', Math.max(.03, q.p)); } else if (t && t !== 'run') { el.run.hidden = false; el.run.firstChild.textContent = t; el.run.style.setProperty('--p', 0); } else el.run.hidden = true; fit(); }
const sendState = () => { el.form.lastElementChild.disabled = !el.ask.value.trim(); };
function chipList() {
  if (!enc()) return STARTER.prompts.map((t, i) => [promptLabel(t, i), () => send(t), t]);
  const f = enc(), st = compactState(S.P), a = arch(), o = [], w = withoutTallest(S.P), one = (op, t) => () => { S.typed = true; plan([{ op: 'design_enclosure', asset: ASM, ...op }], t); };
  if (S.view === 'design') o.push(['Heat 3D', () => show('heat'), 'Wall and part temperatures; slower than Heat']);
  if (vents() < 12 && f.style !== 'organic') o.push(['Add vents', () => { S.typed = true; addVents(); }]);
  if (a === 'sleeve') { if (st.level < 2) o.push(['Make smaller', () => send(st.level ? 'even smaller' : 'Make it as small as it can be: compact, thin walls.')]); o.push(['Roomier', st.level > 0 ? one({ step: -1 }, 'Roomier: one step looser.') : one({ clearance: 3 }, 'Roomier: 3 mm around the parts.')]); o.push(f.style === 'organic' ? ['Boxy', one({ style: 'monolith' }, 'A straight body.')] : ['Organic', one({ style: 'organic' }, 'An organic body: smooth outside, following the parts.')]); }
  o.push(a === 'sleeve' ? ['Two halves', () => send((f.style === 'organic' ? 'plain ' : '') + 'case in two halves, screwed together')] : ['One piece', () => send('one-piece case')]);
  if (w) o.push([chipLabel(w), () => { S.typed = true; plan([{ op: 'delete_part', asset: ASM, part: S.P.assets[ASM].parts.findIndex((p) => /^GPIO/.test(p.name)) }, { op: 'design_enclosure', asset: ASM }], `Without the header: about ${w.saving_cm3.toFixed(1)} cm3 smaller.`); }]);
  return o;
}
let chipKey = '';
function ui() {
  const m = S.msg, e = enc(); el.say.textContent = m.text; el.say.dataset.l = MARK[m.level] || ''; const d = (m.details || []).filter(Boolean); el.det.hidden = !d.length; el.more.replaceChildren(...d.map((t) => Object.assign(document.createElement('p'), { textContent: t }))); if (!d.length) fold(false);
  const l = chipList(), k = l.map((c) => c[0]).join(); if (k !== chipKey) { chipKey = k; el.chips.replaceChildren(...l.map(([t, fn, tip], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = tip || ''; b.dataset.i = i; return b; })); el.chips.scrollLeft = 0; } chipFns = l;
  el.stats.replaceChildren(...Object.values(S.bodies).map((b, i) => { const p = document.createElement('p'), s = size(b.box).map((v) => v.toFixed(1)).join(' × '); p.innerHTML = `<i style="background:${PALETTE[i]}"></i><b></b> <span>${s}</span> <span>${(b.volume / 1000 * (S.P.settings.density || 1.24)).toFixed(1)} g</span>`; p.children[1].textContent = b.name; return p; }));
  const hot = S.view === 'heat' && S.heat && S.heat.key === S.key; el.lg.hidden = !hot; if (hot) el.lg.children[2].replaceChildren(...legendTicks(S.range).map((t) => Object.assign(document.createElement('span'), { textContent: t })));
  document.body.dataset.v = S.view; el.tabs.forEach((b) => b.setAttribute('aria-selected', String((b.dataset.v === 'heat') === (S.view === 'heat')))); el.tabs[1].disabled = !e;
  el.ask.placeholder = e ? 'Refine it…' : 'Describe your enclosure…'; el.undo.disabled = !S.undo.length; el.open.hidden = !S.bodies.Shell; el.open.textContent = S.openTo ? 'Put together' : 'Take apart'; tip(); fit(); kick();
}
let chipFns = []; const fold = (on) => { el.rep.classList.toggle('on', on); el.det.setAttribute('aria-expanded', String(on)); el.det.textContent = on ? 'Less' : 'Details'; fit(); };

// ───────── the viewport
const now = () => performance.now(), ease = (t) => 1 - (1 - t) ** 3, inOut = (t) => t * t * (3 - 2 * t);
const lerpBox = (a, b, t) => ({ min: a.min.map((v, k) => v + (b.min[k] - v) * t), max: a.max.map((v, k) => v + (b.max[k] - v) * t) });
const MS = 400, shownBox = (q, t) => (q.from && t - q.t0 < MS ? lerpBox(q.from, q.box, inOut(Math.min(1, (t - q.t0) / MS))) : q.box);
function objects(t) {
  const th = S.theme, o = [], k = S.open, two = S.arch !== 'sleeve', slide = S.arch === 'slide', L = S.bodies.Shell ? size(S.bodies.Shell.box) : [0, 0, 0], out = two ? 0 : k * L[0] * .62, plainEdge = .4;
  const add = (q, base, shift, kind, i) => { const b = q.box, v = q.from ? shownBox(q, t) : b, s = [0, 1, 2].map((n) => (v.max[n] - v.min[n]) / Math.max(b.max[n] - b.min[n], 1e-6)); o.push({ mesh: q, base: hexLin(base), s, t: s.map((c, n) => v.min[n] - b.min[n] * c + shift[n]), front: S.front, edge: plainEdge, kind, i }); };
  if (S.bodies.Shell) { add(S.bodies.Shell, PALETTE[0], [0, 0, 0], 'body', 'Shell'); if (S.grow < 1) { const b = S.bodies.Shell.box; o[0].clip = b.min[0] - .5 + (L[0] + 2.2) * S.grow; } }
  if (S.bodies.Cap && S.grow >= 1) add(S.bodies.Cap, PALETTE[1], slide ? [k * L[0] * .55, 0, 0] : two ? [0, k * 21, -k * 17] : [out + k * 9, 0, 0], 'body', 'Cap');
  const soft = (h) => { const a = hexLin(h), bg = hexLin(THEMES[th].bg); return a.map((v, n) => v * .5 + bg[n] * .08); };
  for (const p of S.parts) { add(p, PALETTE[0], [out, 0, 0], 'part', p.i); o[o.length - 1].base = soft(tintFor(p.tag, 'dark')); }
  return o;
}
const corners = (o) => { const r = []; for (const q of o) for (let c = 0; c < 8; c++) r.push([0, 1, 2].map((k) => (c >> k & 1 ? q.mesh.box.max[k] : q.mesh.box.min[k]) * q.s[k] + q.t[k])); return r; };
let rect = [0, 0, 1, 1];
/** the part of the window the panels leave free: on a wide one the words sit at the lower left, and the opened sleeve runs from the upper left to the lower right past them */
function fit() {
  W = innerWidth; H = innerHeight; const r = el.rep.getBoundingClientRect(), wide = W >= 700, l = parseFloat(getComputedStyle(document.body).getPropertyValue('--l')) || 20, on = el.rep.classList.contains('on'), up = on ? S.repTop || r.top : (S.repTop = r.top || H - 160);
  if (W > 1020) rect = S.arch === 'sleeve' && S.openTo && enc() ? [l + 20, 66, W - l - 10, H - 92] : enc() ? [l + W * .1, 62, W - l - 320, up - 10] : [l + W * .14, 66, W - l - 40, up + 20];
  else { const hd = $('header').getBoundingClientRect(), top = wide ? (S.openTo && S.arch === 'sleeve' || !S.bodies.Shell ? (innerWidth < 1100 ? 142 : 92) : 150) : Math.max(hd.bottom || 56, el.lg.hidden ? 0 : el.lg.getBoundingClientRect().bottom || 0, !S.bodies.Shell || S.view === 'heat' ? 0 : el.stats.getBoundingClientRect().bottom || 0) + 8; rect = [wide ? l : 12, top, W - (wide ? l : 12), Math.max(top + 90, Math.min(H - 20, up) - 12)]; }
  kick();
}
function bounds(p) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const q of p) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q[k]); b[k] = Math.max(b[k], q[k]); } return { min: a, max: b }; }
let lastM = null, lastO = [];
function paint(dt) {
  const t = now(), th = THEMES[S.theme]; let live = false; const go = (k, to, sp) => { if (Math.abs(S[k] - to) < 1e-3) { S[k] = to; return; } S[k] += Math.sign(to - S[k]) * Math.min(Math.abs(to - S[k]), sp * dt); live = true; };
  if (S.grow < 1) { S.grow = Math.min(1, S.grow + dt / 1.15); live = true; } else if (S.open !== S.openTo) { S.ot = (S.ot || 0) + dt / .95; if (S.of === undefined) S.of = S.open; S.open = S.of + (S.openTo - S.of) * inOut(Math.min(1, S.ot)); if (S.ot >= 1) { S.open = S.openTo; S.ot = 0; S.of = undefined; } live = true; }
  if (S.front !== S.frontTo) go('front', S.frontTo, 1.05); for (const q of Object.values(S.bodies)) if (q.from) { if (t - q.t0 > MS) q.from = null; live = true; }
  if (Math.abs(vy) + Math.abs(vp) > 1e-4 && !drag) { cam.y += vy; cam.p = Math.min(1.35, Math.max(.1, cam.p + vp)); vy *= .88; vp *= .88; live = true; }
  if (!S.parts.length) return; const o = objects(t); lastO = o; const pts = corners(o), b = bounds(pts);
  // aim at the finished pose, so the camera does not chase the parts while they move
  const goal = (() => { const f = S.open; S.open = S.openTo; const q = bounds(corners(objects(1e12))); S.open = f; return q; })(), mid = goal.min.map((v, k) => (v + goal.max[k]) / 2), gp = []; for (let c = 0; c < 8; c++) gp.push([0, 1, 2].map((k) => (c >> k & 1 ? goal.max[k] : goal.min[k])));
  const want = frame({ ...cam, t: mid }, gp, rect, W, H), k = snap || RM.matches ? 1 : 1 - Math.exp(-dt * 5.5); snap = false; const e = Math.abs(want.d - cam.d) / want.d + Math.abs(want.ox - cam.ox) + Math.abs(want.oy - cam.oy) + Math.hypot(...V.sub(mid, cam.t)) / 200;
  if (e > 1.5e-3) { cam.d += (want.d - cam.d) * k; cam.ox += (want.ox - cam.ox) * k; cam.oy += (want.oy - cam.oy) * k; cam.t = V.mix(cam.t, mid, k); live = true; }
  if (live) kick(); if (dirty <= 0) { if (!gl && fine === 0 && !drag) { fine = 1; } else return; } else dirty--;
  const m = lastM = matrixOf(cam, W, H), dp = Math.min(devicePixelRatio || 1, 2), bw = Math.round(W * dp), bh = Math.round(H * dp); if (el.bg.width !== bw || el.bg.height !== bh) { el.bg.width = bw; el.bg.height = bh; }
  if (fine !== 1 || gl) { g.setTransform(dp, 0, 0, dp, 0, 0); g.fillStyle = th.bg; g.fillRect(0, 0, W, H); drawGrid(g, m, W, H, b, th); }
  view.draw(m, o, W, H, th, gl ? dp : fine === 1 ? Math.min(3, dp * 2) : 1, cam.bias); if (fine === 1) fine = 2; tip();
}

// ───────── touch the model: turn it, or tap to read it
let drag = null;
function wire() {
  const c = el.m;
  c.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: now(), touch: e.pointerType === 'touch' }; vy = vp = 0; S.touched = true; try { c.setPointerCapture(e.pointerId); } catch (_) { /* not every pointer can be held */ } });
  c.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; vy = -dx * .0075; vp = drag.touch ? 0 : dy * .006; cam.y += vy; cam.p = Math.min(1.35, Math.max(.1, cam.p + vp)); kick(); });
  const up = (e) => { if (!drag) return; const d = drag; drag = null; if (e.type === 'pointerup' && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6 && now() - d.t < 500) { const r = c.getBoundingClientRect(); touch(e.clientX - r.left, e.clientY - r.top); } kick(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); cam.y += k[0]; cam.p = Math.min(1.35, Math.max(.1, cam.p + k[1])); kick(); });
  el.form.addEventListener('submit', (e) => { e.preventDefault(); S.touched = true; send(el.ask.value); }); el.ask.addEventListener('input', () => { S.typed = true; sendState(); }); el.ask.addEventListener('focus', () => { if (!S.auto) S.typed = true; });
  el.chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.touched = S.typed = true; const f = chipFns[+b.dataset.i]; if (f) f[1](); });
  el.det.addEventListener('click', () => fold(!el.rep.classList.contains('on'))); el.undo.addEventListener('click', () => { S.touched = S.typed = true; undo(); });
  el.open.addEventListener('click', () => { S.touched = true; S.keepShut = !!S.openTo; S.openTo = S.keepShut ? 0 : 1; S.ot = 0; S.of = S.open; if (RM.matches) { S.open = S.openTo; S.of = undefined; } blip(S.openTo ? 660 : 520); ui(); });
  el.theme.addEventListener('click', () => { S.touched = true; theme(S.theme === 'dark' ? 'light' : 'dark'); }); el.tabs.forEach((b) => b.addEventListener('click', () => { S.touched = S.typed = true; blip(660); show(b.dataset.v); }));
  addEventListener('resize', () => { snap = true; fit(); }); el.lg.children[1].style.background = cssGradient();
}
function theme(n) { S.theme = n === 'light' ? 'light' : 'dark'; document.body.classList.toggle('light', S.theme === 'light'); el.theme.textContent = S.theme === 'light' ? 'Dark' : 'Light'; kick(); }
/** what is under a tap: the nearest triangle, and the solved value at that point of it (view.js probe) */
function touch(x, y) {
  let best = null; const m = lastM; if (!m) return;
  for (const o of lastO) { const P = o.mesh.pos, q = [0, 0, 0].map(() => [0, 0, 0]); for (let i = 0; i < P.length; i += 9) { for (let v = 0; v < 3; v++) q[v] = project(m, [P[i + v * 3] * o.s[0] + o.t[0], P[i + v * 3 + 1] * o.s[1] + o.t[1], P[i + v * 3 + 2] * o.s[2] + o.t[2]], W, H); const [a, b, c] = q, D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (D >= -1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / D; if (u < 0 || v < 0 || u + v > 1) continue; const d = 1 / ((1 - u - v) / a[2] + u / b[2] + v / c[2]); if (!best || d < best.d) best = { d, o, i, u, v }; } }
  if (!best) { S.tip = null; tip(); return; }
  const { o, i, u, v } = best, P = o.mesh.pos, at = [0, 1, 2].map((k) => P[i + k] * (1 - u - v) + P[i + 3 + k] * u + P[i + 6 + k] * v), n = o.kind === 'body' ? o.i : partLabel(o.mesh.name.replace(/\s*\(.*$/, '')).text, r = o.mesh.raw;
  const hot = S.view === 'heat' && r && S.heat && S.heat.key === S.key; S.tip = { mesh: o.mesh, at, name: n, text: hot ? `${(r[i / 3] * (1 - u - v) + r[i / 3 + 1] * u + r[i / 3 + 2] * v).toFixed(1)} °C` : `${size(o.mesh.box).map((c) => c.toFixed(1)).join(' × ')} mm` }; blip(740); tip(); kick();
}
function tip() { const t = S.tip, o = t && lastO.find((q) => q.mesh === t.mesh); if (!o || !lastM) { el.tip.hidden = true; return; } const s = project(lastM, t.at.map((v, k) => v * o.s[k] + o.t[k]), W, H); el.tip.hidden = false; el.tip.children[0].textContent = t.name; el.tip.children[1].textContent = t.text; const w = el.tip.offsetWidth || 150, left = s[0] > W - w - 30; el.tip.classList.toggle('l', left); el.tip.style.transform = `translate(${Math.round(left ? s[0] - w - 14 : s[0] + 14)}px,${Math.round(s[1] - 26)}px)`; el.tip.style.setProperty('--x', left ? `${w + 14}px` : '-14px'); }

// ───────── first run: the board, a sentence, the shell, the heat
async function intro() {
  S.msg = { text: 'Describe the enclosure you want, or tap one' }; ui(); await loadParts(0); fit(); snap = true; kick(); const t = STARTER.prompts[0], sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  S.auto = true; if (!RM.matches) { await sleep(650); for (let i = 1; i <= t.length && !S.typed; i += 2) { el.ask.value = t.slice(0, i); el.ask.scrollLeft = 9999; sendState(); await sleep(17); } if (!S.typed) { el.ask.value = t; await sleep(320); } } S.auto = false;
  if (S.typed || enc()) { if (el.ask.value && t.startsWith(el.ask.value)) { el.ask.value = ''; sendState(); } return; } S.view = 'heat'; ask(t);
}
window.onset = (o) => { S.typed = true; if (o.theme) theme(o.theme); if (o.view === 'heat' || o.view === 'design') { if (!enc() && o.view === 'heat') { S.view = 'heat'; ask(STARTER.prompts[0]); } else show(o.view); } if (typeof o.prompt === 'string') ask(o.prompt); };
if (innerWidth < 700) { cam.y = .8; cam.p = .56; } wire(); theme('dark'); sendState(); fit(); intro(); loop((d) => { if (S.solving) { S.tick = (S.tick || 0) + d; if (S.tick > .5) { S.tick = 0; status('run'); } } paint(d); });
export { S, paint, eyeOf, ease };
