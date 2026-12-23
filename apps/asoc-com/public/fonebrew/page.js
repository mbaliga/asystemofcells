import { Brew, text } from './brew.js';
import { Phone, esc } from './phone.js';
import { SHIPPED, ratio } from './engine/theme.js';
import { Desk, CODE, TEST, SKETCH, HEX, RHYTHMS } from './desk.js';
import { Shell } from './shell.js';
import { Board, Editor, Term } from './tools.js';
import { shelf, Stage, mix, forget, cable, round } from './solids.js';
import { things, state, PLACES, C } from './things.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v) => Math.max(0, Math.min(1, v)), lerp = (a, b, t) => a + (b - a) * t;

/* the loop on the phone is the one that ships with the app */
const N = (id, kind, name, ext = {}) => ({ id, kind, name, ext });
const loop = {
  graph: { id: 'answer-a-message', name: 'Answer a message', nodes: [
    N('start', 'START_EVENT', 'Start'),
    N('read', 'TASK', 'What they ask', { role: 'listener', systemPrompt: 'Read the message. List every question and request in it, any date or amount it names, and in a few words how the writer seems to feel. Quote, do not guess.' }),
    N('draft', 'TASK', 'Draft', { role: 'writer', systemPrompt: 'Write an answer that says what the person wants to say and deals with every point on the list. Match the length and tone of the message. Promise nothing the person did not say.' }),
    N('check', 'TASK', 'Check', { role: 'checker', systemPrompt: 'Check the latest draft against the list and against what the person wants to say. Nothing may be left out, promised or made up. If it does, start your reply with APPROVE and then give the finished text in full. If it does not, start with REFINE and list exactly what to put right.' }),
    N('holds', 'EXCLUSIVE_GATEWAY', 'Does it hold up?'), N('end', 'END_EVENT', 'Done')],
  edges: [['e0', 'start', 'read'], ['e1', 'read', 'draft'], ['e2', 'draft', 'check'], ['e3', 'check', 'holds'], ['yes', 'holds', 'end', 'yes', 'approved'], ['no', 'holds', 'draft', 'no', '!approved']].map(([id, sourceId, targetId, name = null, condition = null]) => ({ id, sourceId, targetId, name, condition })) },
  objective: 'Answer this message:\n${message}\n\nWhat I want to say: ${say}', values: { message: 'Can the awning come on Friday? And is it still blue?', say: 'Friday is fine, and yes it is blue.' },
  answers: { read: ['Two questions: “Can the awning come on Friday?” and “is it still blue?” They sound in a hurry.'], draft: ['Friday works. See you then!', 'Friday works, and yes, it is still blue. See you then.'], check: ['REFINE\nThe color was asked about and isn’t answered.', 'APPROVE\nFriday works, and yes, it is still blue. See you then.'] }
};

const desk = new Desk(), shell = new Shell(desk), board = new Board(), brew = new Brew(), scr = $('.phone .scr'), phone = new Phone(scr, brew, loop, desk, shell, board), tools = phone.tools;
const says = $$('.c'), keys = says.map((s) => s.dataset.k), rig = $('.rig'), hold = $('.hold'), slabEl = $('.phone'), tape = $('.tape'), list = $('.tape ol'), T = window.siteTheme;
phone.still = RM.matches; phone.view = ''; brew.onedit = (path, t) => desk.write(path, t + '\n');
brew.oncommit = ({ code, test }) => { desk.write(CODE, code + '\n'); desk.write(TEST, test + '\n'); desk.put(CODE); desk.put(TEST); return desk.record('Make the shares add up'); };

/* ---- the picture: what stands where, and on which ground ---- */
const GROUND = { 0: C.tea, edit: '#2E1240', find: '#FFEBD6', term: C.violet, git: '#A93A1C', pi: C.lilac, usb: C.tea, flip: '#2E1240', ship: '#FFEBD6', asks: C.violet, drift: '#A93A1C', keep: C.lilac, file: C.tea, who: '#2E1240', loop: '#FFEBD6', rooms: C.violet };
/* the phone's own place: x and y of its middle, its size, its lean */
const PHONE = { 0: [.725, .5, .93, -7], edit: [.295, .5, 1, 0], find: [.795, .5, 1, 0], term: [.5, .5, 1, 0], git: [.79, .5, 1, 0], pi: [.27, .5, 1, 0], usb: [.76, .47, .9, 3], flip: [.475, .47, .9, 0], ship: [.785, .5, 1, 0], asks: [.29, .5, 1, 0], drift: [.77, .5, 1, 0], keep: [.47, .5, 1, 0], file: [.56, .5, 1, 0], who: [.48, .5, 1, 0], loop: [.79, .5, 1, 0], rooms: [.3, .5, 1, 0] };
const A = things(), stage = new Stage($('.back'), $('.front')); stage.still = RM.matches; for (const [k, s] of Object.entries(A)) stage.add(s, PLACES[k] ?? {}); 
const set = (o, ...names) => { Object.assign(state, o); names.forEach((n) => A[n]?.redo()); stage.awake = true; };
const pose = { x: 0, y: 0, s: 1, r: 0 }, vel = { x: 0, y: 0, s: 0, r: 0 }; let box = { w: 376, h: 782 }, posed = false;
const low = () => Math.max(120, box.h * .43); let handled = false; /* on a phone each part opens on its picture, and the phone comes up as the page moves or as soon as it is touched */
function seat() { const [x, y, s, r] = stage.narrow ? [.5, 0, 1, 0] : PHONE[now ?? 0]; return stage.narrow ? { x: stage.W / 2, y: stage.H - box.h / 2 + 8 + (stage.big ? low() : 0), s, r } : { x: x * stage.W, y: y * stage.H + 22, s, r }; }
function sit(dt) {
  const w = seat(); let busy = false; if (!posed || stage.still) { Object.assign(pose, w); Object.assign(vel, { x: 0, y: 0, s: 0, r: 0 }); posed = true; } else for (const k of ['x', 'y', 's', 'r']) { vel[k] += ((w[k] - pose[k]) * 70 - vel[k] * 15) * dt; pose[k] += vel[k] * dt; if (Math.abs(vel[k]) > .02 || Math.abs(w[k] - pose[k]) > .02) busy = true; }
  slabEl.style.transform = `translate(${(pose.x - box.w / 2).toFixed(2)}px,${(pose.y - box.h / 2).toFixed(2)}px) rotate(${pose.r.toFixed(3)}deg) scale(${pose.s.toFixed(4)})`; return busy;
}
const onPhone = (lx, ly) => { const a = pose.r * Math.PI / 180, x = lx * pose.s, y = ly * pose.s; return [pose.x + x * Math.cos(a) - y * Math.sin(a), pose.y + x * Math.sin(a) + y * Math.cos(a)]; };
stage.phone = (x, [dx, dy]) => { const pts = round(-box.w / 2, -box.h / 2, box.w, box.h, box.w * .085).map(([a, b]) => onPhone(a, b)); x.beginPath(); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], f = (b[0] - a[0]) * dy - (b[1] - a[1]) * dx < 0, q = f ? [a, [a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy], b] : [a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]]; q.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); } x.fill('nonzero'); };
/* the cable that ties a board to the phone */
const wire = (s, lx, ly, where, color, layer = 'back') => stage.cables.push((x, l) => { if (l !== layer || s.out || !where.includes(now)) return; const k = s.k, a = s.pt(lx, ly, 26), b = stage.narrow ? [pose.x + box.w * .2, pose.y - box.h / 2 + 30] : onPhone(0, box.h / 2 + 4), side = a[0] < b[0] ? 1 : -1, w = 13 * stage.unit; if (stage.narrow) cable(x, [...a, -40 * k, 10], [...b, 0, -30], w * .8, color); else { cable(x, [...a, lx < 0 ? -90 * k : 90 * k, 40 * k], [...b, 0, 90 * stage.unit], w, color); const [px, py] = b; x.fillStyle = mix(C.cream, C.cream, 0); x.fillRect(px - w * .9, py - 2, w * 1.8, w * 1.5); } });
wire(A.uno, -126, -30, ['usb'], C.cream); wire(A.gadget, -118, 0, ['flip'], C.cream);

/* ---- which part of the story ---- */
let at = -1, now = null;
function scene(i) {
  if (i === at) return; at = i; handled = false; const s = says[i]; now = keys[i] === '0' ? 0 : keys[i]; stage.scene = now; stage.awake = true; says.forEach((c) => { c.classList.toggle('on', c === s); c.inert = c !== s; });
  $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); document.activeElement?.closest?.('.phone .scr')?.querySelectorAll('textarea,input').forEach((t) => t.blur());
  const g = GROUND[now], lite = ratio('#24101A', solid(g)) < ratio('#FFF3E6', solid(g)); hold.classList.toggle('lite', lite); dark = lite; bar();
  if (state.first !== (now === 0)) set({ first: now === 0 }, 'bl'); ENTER[now]?.(); if (s.dataset.at) brew.reach(s.dataset.at); phone.go(now === 'rooms' ? 'map' : 'chat'); phone.show(s.dataset.v); if (now === 'who') phone.drawWho(); if (now === 'loop') phone.drawLoop();
  tape.classList.toggle('on', now === 'file' && !!brew.writer); if (now !== 'file') unbend(); hold.dataset.scene = now;
}
const solid = (c) => { const v = T?.tint(c) ?? c; return v[0] === '#' ? v : '#' + v.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join(''); };
let dark = false, over = 0; const benchEl = $('#bench'), bar = () => document.documentElement.classList.toggle('lite', over === 1 || (dark && over === 0));
/* what has to be true when a part opens, done for anyone who hasn't done it */
const ENTER = {
  0: () => { tools.q = ''; tools.files(); }, edit: () => { if (tools.editor.path !== CODE) tools.editor.open(CODE); desk.test(); }, find: () => { tools.q ||= 'shares'; tools.files(); hits(); }, term: () => { if (shell.on === 'flipper') shell.run('/phone'); if (!shell.lines.length) shell.run('ls'); },
  git: () => { tools.tab = 'changes'; const c = desk.changes; if (!c.staged.length && !c.loose.length && desk.history.length < 2) desk.write(SKETCH, RHYTHMS.quick); if (!tools.msg && desk.changes.loose.some((x) => x.path === SKETCH) && desk.changes.loose.length === 1) tools.msg = 'Blink faster'; tools.git(); last(); },
  pi: () => { tools.mode = 'arduino'; if (!tools.busy) { tools.steps = []; tools.told = ''; } tools.hard(); }, usb: () => { tools.mode = 'usb'; if (!(HEX in desk.saved)) { const b = desk.build(); if (b.ok) desk.write(HEX, b.hex); } if (!tools.busy) { tools.steps = []; tools.told = ''; } tools.hard(); if (!board.chip) setTimeout(() => { if (now === 'usb' && !board.chip) tools.write(); }, 900); },
  flip: () => { if (shell.on !== 'flipper') shell.run('/flipper'); }, ship: () => { if (!desk.builds.length) { desk.push(); tools.make(); } tools.builds(); }
};
let level = 0, edge = null, under = 0;
function place() {
  const r = rig.getBoundingClientRect(), n = says.length, pos = clamp(-r.top / (r.height - innerHeight)) * n * .99999, i = Math.min(n - 1, Math.floor(pos)), f = pos - i, w = i < n - 1 ? clamp((f - .74) / .26) : 0; level = f; under = i; edge = w > 0 ? sheet(w, i % 3) : null;
  hold.classList.toggle('going', w > .1 && w < .5); scene(w >= .5 ? i + 1 : i);
  const big = stage.narrow && !stage.still && now !== 0 && !handled && (w >= .5 || f < .2); if (big !== !!stage.big) { stage.big = big; hold.classList.toggle('big', big); } if (stage.narrow) stage.gap = [stage.H - box.h - 34, stage.H - box.h + 8 + low()];
  const y = r.bottom > innerHeight * .9, b = benchEl.getBoundingClientRect(), o = r.bottom > 30 ? (stage.narrow && r.bottom - box.h < 20 ? 1 : 0) : b.top < 30 && b.bottom > 30 ? 1 : 2; if (o !== over) { over = o; bar(); } $('.bar').classList.toggle('past', !y); stage.awake = true;
}
/* the next ground comes in as a sheet with a thick edge, never quite straight */
function sheet(w, way) {
  const { W, H } = stage, e = w * w * (3 - 2 * w), t = 26 * stage.unit, L = 1.35, lean = .16; let sheet, d;
  if (way === 0) { const y = H * (1.2 - e * 1.42), k = W * lean; sheet = [[-9, y + k * .5], [W + 9, y - k * .5], [W + 9, H * 3], [-9, H * 3]]; d = [0, -t]; } else if (way === 1) { const x = W * (1.12 - e * 1.32), k = H * lean; sheet = [[x + k, -9], [W * 3, -9], [W * 3, H + 9], [x - k, H + 9]]; d = [-t, 0]; } else { const x = W * (-.12 + e * 1.32), k = H * lean; sheet = [[-W, -9], [x + k, -9], [x - k, H + 9], [-W, H + 9]]; d = [t, 0]; }
  return { sheet, lip: sheet.map(([x, y]) => [x + d[0], y + d[1]]) };
}

/* ---- the clock ---- */
let then = 0, seen = true;
function tick(ms) {
  const dt = Math.min(.034, (ms - then) / 1000 || .016); then = ms; if (!RM.matches) requestAnimationFrame(tick); const lamp = board.step((ms - (tick.was ?? ms)) / 1000); tick.was = ms; if (lamp) { set({ lamp: board.lit }, 'uno'); glow(); }
  if (!seen || document.hidden) return; stage.aim = [mouse[0] * 7 + (level - .4) * 22, mouse[1] * 5]; const a = stage.step(dt), b = sit(dt); if (!(a || b || stage.awake)) return; stage.awake = false; stage.render(GROUND[under === 0 ? 0 : keys[under]], edge && GROUND[keys[under + 1]], edge);
}
const mouse = [0, 0]; hold.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mouse[0] = e.clientX / innerWidth * 2 - 1; mouse[1] = e.clientY / innerHeight * 2 - 1; const h = !grip && !e.target.closest('.phone,button,a') && stage.hit(e.clientX, e.clientY); hold.classList.toggle('grab', !!h); });
/* anything standing there can be turned by hand */
let grip = null; hold.addEventListener('pointerdown', (e) => { if (e.target.closest('.phone,button,a,.i')) return; const r = hold.getBoundingClientRect(), s = stage.hit(e.clientX - r.left, e.clientY - r.top); if (!s) return; grip = { s, x: e.clientX, y: e.clientY, id: e.pointerId }; s.held = true; hold.classList.add('held'); if (e.pointerType === 'mouse') e.preventDefault(); });
addEventListener('pointermove', (e) => { if (!grip || grip.id !== e.pointerId) return; const { s } = grip; s.turn[0] = Math.max(-75, Math.min(75, s.turn[0] + (e.clientX - grip.x) * .5)); s.turn[1] = Math.max(-60, Math.min(60, s.turn[1] - (e.clientY - grip.y) * .5)); grip.x = e.clientX; grip.y = e.clientY; stage.awake = true; });
const drop = (e) => { if (!grip || grip.id !== e.pointerId) return; grip.s.held = false; grip = null; hold.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

/* ---- what the project is worth right now ---- */
function figures() {
  const r = desk.results; if (!r) return; const s = r.pays, sum = Array.isArray(s) ? s.reduce((a, b) => a + b, 0) : null, ok = sum === 1000; $$('.pays').forEach((p) => { p.dataset.ok = ok; p.innerHTML = sum === null || Number.isNaN(sum) ? '<span>It doesn’t run like this</span>' : `<span>A bill of</span><b>1000</b><span>${ok ? 'is paid as' : 'comes to'}</span><b>${esc(sum)}</b>`; });
  $('.c .tests').textContent = r.broken ? r.bad[0].says : r.ok ? `Both tests pass on your version.` : `${r.bad.length} of ${r.total} tests fail: ${r.bad[0].says}.`; $('[data-act=fix]').textContent = r.ok ? 'Break it again' : 'Fix it for me';
}
let trying = 0; const retry = () => { clearTimeout(trying); trying = setTimeout(async () => { desk.results = await desk.test(desk.files); figures(); problems(); }, 260); };
const last = () => { const h = desk.history[0]; $('.last').innerHTML = `<b>${h.id.slice(0, 7)}</b><span>${esc(h.message)}</span>`; };
const hits = () => set({ hits: Math.min(2, tools.found?.count ?? 0) }, 'pages');
desk.addEventListener('change', (e) => { const w = e.detail; if (w === 'type' || w === 'save') retry(); if (w === 'commit' || w === 'git') last(); set({ commits: 3 + desk.history.length, side: Object.keys(desk.branches).length > 1, tag: (desk.builds[0]?.id ?? '').slice(0, 7) }, 'branch', 'crate'); problems(); });
tools.box.addEventListener('input', hits); tools.on = (w, x) => { if (w === 'installed') set({ open: 1, tag: x.id.slice(0, 7) }, 'crate'); if (w === 'built') set({ open: 0, tag: x.id.slice(0, 7) }, 'crate'); };
shell.addEventListener('change', () => { set({ gadget: { ...shell.gadget } }, 'gadget'); $('[data-act=buzz]').textContent = shell.gadget.buzz ? 'Stop the buzz' : 'Make it buzz'; });
/* the agent's side of the picture */
function told() { if (brew.stage === 'done' && !brew.busy) { desk.write(CODE, text.code[brew.kept.code] + '\n'); desk.write(TEST, text.test[brew.kept.test] + '\n'); } set({ yes: brew.log.some((l) => l.kind === 'did' && /^Tests/.test(l.text)) && !brew.ask, drift: brew.sign ? 1 : brew.test ? .8 : brew.stage === 'drift' ? .3 : brew.stage === 'asked' ? .35 : .08, plus: brew.keep.code, minus: brew.keep.test || !brew.test }, 'lever', 'dial', 'plus', 'minus'); }

/* ---- what the buttons beside the phone do ---- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return; const [a, x] = b.dataset.act.split(/:(.*)/s);
  ({ fix: () => { const good = desk.results?.ok; desk.write(CODE, text.code[good ? 0 : 2] + '\n'); }, run: () => shell.run(x), buzz: () => shell.run(`vibro ${shell.gadget.buzz ? 0 : 1}`), compile: () => tools.pi('compile'), flash: () => tools.write(), beat: () => tools.beat(x) })[a]?.();
});
scr.addEventListener('click', () => { queueMicrotask(() => set({ cloudOn: !!phone.who.cloud, plane: phone.plane }, 'cloud', 'here')); stage.awake = true; const go = () => { state.looping = !!phone.playing?.on; stage.awake = true; if (state.looping) setTimeout(go, 200); }; setTimeout(go, 30); });
/* a part has an address of its own: #edit, #usb and so on */
const jump = (k) => { const i = keys.indexOf(k); if (i < 0) return; const r = rig.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .3) / says.length, behavior: 'instant' }); };
$$('[data-to]').forEach((b) => b.addEventListener('click', () => jump(b.dataset.to))); addEventListener('hashchange', () => jump(location.hash.slice(1)));

/* ---- the wide screen: the same project, all of it at once ---- */
const wide = $('.bench'), edit2 = new Editor($('.bench .code'), desk, innerWidth < 900 ? SKETCH : CODE); new Term($('.bench .t'), shell);
function benchFiles() { $('.bench .side ul').innerHTML = desk.paths.map((p) => `<li><button type="button" data-open="${esc(p)}" aria-current="${p === edit2.path}">${esc(p)}${desk.dirty(p) ? '<em>not saved</em>' : ''}</button></li>`).join(''); $('.bench .head b').textContent = edit2.path; $('.bench .head span').textContent = desk.dirty(edit2.path) ? 'Not saved' : 'Saved'; $('[data-b=save]').disabled = !desk.dirty(edit2.path); }
function problems() {
  benchFiles(); const out = [], b = build(); if (!b.ok) out.push([SKETCH, b.line, b.says]); const r = desk.results; if (r && !r.ok) r.bad.forEach((t) => out.push([r.broken ? CODE : TEST, 0, r.broken ? t.says : `${t.name}: ${t.says}`])); edit2.mark(edit2.path === SKETCH && !b.ok ? { [b.line]: 1 } : null); tools.editor.mark(tools.editor.path === SKETCH && !b.ok ? { [b.line]: 1 } : null);
  $('.bench .probs ul').innerHTML = out.length ? out.map(([p, l, s]) => `<li><button type="button" data-open="${p}" data-line="${l}"><b>${esc(s)}</b><span>${p}${l ? `, line ${l}` : ''}</span></button></li>`).join('') : '<li class="soft">None. The tests pass and the sketch compiles.</li>'; $('[data-b=flash]').disabled = !b.ok || tools.busy;
}
function build() { const was = desk.saved[SKETCH]; desk.saved[SKETCH] = desk.files[SKETCH] ?? ''; const b = desk.build(); if (was === undefined) delete desk.saved[SKETCH]; else desk.saved[SKETCH] = was; return b; }
const glow = () => { $('.lamp').classList.toggle('on', board.lit); }; $('.lamp span').textContent = 'The board’s lamp';
wide.addEventListener('click', async (e) => { const o = e.target.closest('[data-open]'), b = e.target.closest('[data-b]')?.dataset.b; if (o) { edit2.open(o.dataset.open, Number(o.dataset.line) || 0); problems(); } if (b === 'save') desk.save(edit2.path); if (b === 'flash') { desk.save(SKETCH); const r = desk.build(); if (!r.ok) return; desk.write(HEX, r.hex); $('.lamp span').textContent = 'Writing'; await tools.write(0); $('.lamp span').textContent = `Runs your sketch, ${r.bytes.length} bytes`; problems(); } });
shell.addEventListener('change', benchFiles);

let drawn = 0, bent = null;
/* each line as it stands in the file, from its type on: the number and the time before it are the same on every line */
function hashed(l) { const i = l.lastIndexOf('"prev":'), t = l.indexOf('"type":'), k = l.indexOf('"', t + 8) + 1; return `<b>${esc(l.slice(t, k))}</b>${esc(l.slice(k, i))}<span class="hash">${esc(l.slice(i))}</span>`; }
function write() {
  const ls = (bent ?? brew.record).split('\n').filter(Boolean); if (ls.length < drawn || bent !== null || write.bent) { list.textContent = ''; drawn = 0; } write.bent = bent !== null;
  const from = Math.max(drawn, ls.length - 24);
  for (let i = from; i < ls.length; i++) { const li = document.createElement('li'); li.innerHTML = hashed(ls[i]); if (bentAt !== null && (i === bentAt)) li.className = 'hit'; list.append(li); }
  while (list.children.length > 24) list.firstChild.remove(); drawn = ls.length; tape.classList.toggle('on', now === 'file' && !!ls.length);
}
let bentAt = null;
const bend = $('[data-act=bend]');
function unbend() { if (bent === null) return; bent = null; bentAt = null; phone.shown = null; set({ bent: false }, 'chain'); bend.textContent = 'Change a figure in it'; write(); phone.drawRun(); }
bend.addEventListener('click', () => {
  if (bent !== null) return unbend(); const ls = brew.record.split('\n'); bentAt = ls.findIndex((l) => l.includes('"type":"model"')); if (bentAt < 0) return;
  ls[bentAt] = ls[bentAt].replace(/("gen_ai\.usage\.output_tokens":)(\d+)/, (_, a, n) => a + (Number(n) - 20)); bent = ls.join('\n'); phone.shown = bent; set({ bent: true }, 'chain'); bend.textContent = 'Put it back'; write(); phone.drawRun(); $('.v.run').scrollTop = 0;
});
$('[data-act=save]').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bent ?? brew.record], { type: 'application/x-ndjson' })); a.download = 'fonebrew-shares.run.jsonl'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
/* the run goes along in the part of the address that is never sent to a server */
$('[data-act=open]').addEventListener('click', async (e) => { const a = e.currentTarget, src = bent ?? brew.record; try { a.hash = 'run=' + await pack(src); } catch { a.hash = ''; } });
async function pack(t) { const s = new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw')), b = new Uint8Array(await new Response(s).arrayBuffer()); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const open = $('[data-act=open]'), link = async () => { if (brew.stage === 'committed') try { open.hash = 'run=' + await pack(brew.record); } catch { /* an older browser */ } };
brew.addEventListener('change', () => { figures(); write(); link(); told(); });
const air = $('[data-act=air]'); air.addEventListener('click', () => { const on = air.getAttribute('aria-pressed') !== 'true'; air.setAttribute('aria-pressed', on); phone.air(on); set({ plane: on }, 'cloud', 'here'); });

/* ---- one theme for the whole site: a theme tapped on the phone goes to the site, and the site's theme comes to the phone and the picture ---- */
if (T) {
  scr.addEventListener('themed', (e) => { if (e.detail === 'Fonebrew') T.clear(); else T.pick(T.derive(SHIPPED[e.detail].accent, e.detail), { from: 'Fonebrew' }); });
  document.addEventListener('sitetheme', (e) => { phone.wear(e.detail); forget(); at = -1; place(); }); if (T.current) phone.wear(T.current);
}

function size() { box = { w: slabEl.offsetWidth || 376, h: slabEl.offsetHeight || 782 }; stage.size(); posed = false; stage.solids.forEach((s) => { if (stage.narrow !== size.was) s.p = null; }); size.was = stage.narrow; place(); if (RM.matches) tick(performance.now()); }
new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(rig); new ResizeObserver(size).observe(hold); addEventListener('scroll', () => { place(); if (RM.matches) tick(performance.now()); }, { passive: true });
size(); if (location.hash) jump(location.hash.slice(1)); desk.test().then(() => { figures(); problems(); }); last(); told(); problems(); if (!RM.matches) requestAnimationFrame(tick); else setInterval(() => tick(performance.now()), 120); document.fonts?.ready.then(() => { stage.solids.forEach((s) => s.redo()); stage.awake = true; });

/* ---- the frame every page shares ---- */
if (self !== top) $$('a[href^=http]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
document.addEventListener('click', (e) => {
  const b = e.target.closest('.i>button'); $$('.i>button[aria-expanded=true]').forEach((o) => { if (o !== b) o.setAttribute('aria-expanded', 'false'); });
  if (b) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); if (on) { const s = b.nextElementSibling; s.style.marginLeft = '0px'; const r = s.getBoundingClientRect(), p = 12; s.style.marginLeft = (r.left < p ? p - r.left : r.right > innerWidth - p ? innerWidth - p - r.right : 0) + 'px'; } }
  if (e.target.closest('[data-get]')) $('dialog.get').showModal(); if (e.target.matches('dialog.get') || e.target.closest('[data-close]')) $('dialog.get').close();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.i>button[aria-expanded=true]').forEach((o) => o.setAttribute('aria-expanded', 'false')); });

/* on a phone, a touch on the phone or on a button brings the phone up to be used */
const raise = () => { if (stage.narrow && !handled) { handled = true; place(); } };
hold.addEventListener('pointerdown', (e) => { if (e.target.closest('.phone') || (e.target.closest('.act') && now !== 'usb' && now !== 'flip')) raise(); }, true); hold.addEventListener('focusin', (e) => { if (e.target.closest('.phone')) raise(); });
/* the pictures further down */
const more = things(), shelves = $$('canvas.shelf').map((c) => { const [n, ...v] = c.dataset.put.split(' '); return shelf(c, more[n], v.map(Number)); }), put = () => shelves.forEach((f) => f()); addEventListener('scroll', put, { passive: true }); addEventListener('resize', put); document.addEventListener('sitetheme', () => { Object.values(more).forEach((s) => s.redo()); put(); }); put();
