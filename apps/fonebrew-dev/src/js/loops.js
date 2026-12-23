// SPDX-License-Identifier: GPL-3.0-or-later
import { $, $$, esc, intake, root, save } from './common.js';
import * as L from '../engine/loop.js';
import { readFloop, writeFloop, isVersion } from '../engine/floop.js';
const KEY = 'fonebrew-loop', svg = $('#map svg'), side = $('#side'), NS = 'http://www.w3.org/2000/svg', RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const node = (id) => S.graph.nodes.find((n) => n.id === id), edge = (id) => S.graph.edges.find((e) => e.id === id), clone = (x) => JSON.parse(JSON.stringify(x));
const fresh = () => { const N = (id, kind, name, x, ext = {}) => { const [w, h] = L.sizeOf(kind); return { id, kind, name, x, y: 172 - h / 2, width: w, height: h, ext }; }; return { graph: { id: 'my-loop', name: 'My loop', nodes: [N('start', 'START_EVENT', 'Start', 40), N('step-1', 'TASK', 'First step', 126, { role: 'writer', systemPrompt: '' }), N('end', 'END_EVENT', 'Done', 316)], edges: [{ id: 'e1', sourceId: 'start', targetId: 'step-1', name: null, condition: null }, { id: 'e2', sourceId: 'step-1', targetId: 'end', name: null, condition: null }] }, objective: '', meta: { author: '', version: '1.0.0', license: '', readme: '', id: '' } }; };
let S = fresh(), sel = null, linking = null, trial = null, past = [], ahead = [], view = { x: 0, y: 0, k: 1 }, typing = null, note = '';

/* ---- what is on the bench, and going back ---- */
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } $('#undo').disabled = !past.length; $('#redo').disabled = !ahead.length; };
/** Every change goes through here. Typing in one field counts as a single change. */
function change(f, field = null) { if (!field || field !== typing) { past.push(JSON.stringify(S)); if (past.length > 120) past.shift(); ahead = []; } typing = field; trial = null; f(); keep(); draw(); if (!field) panel(); }
function step(from, to) { if (!from.length) return; to.push(JSON.stringify(S)); S = JSON.parse(from.pop()); typing = null; trial = null; if (sel && !node(sel) && !edge(sel)) sel = null; keep(); all(); }
$('#undo').addEventListener('click', () => step(past, ahead)); $('#redo').addEventListener('click', () => step(ahead, past));
function load(x, say = '') { past.push(JSON.stringify(S)); ahead = []; S = x; sel = null; trial = null; typing = null; note = say; keep(); all(); fit(); }
function all() { $('#name').value = S.graph.name; $('#objective').value = S.objective; draw(); panel(); }
$('#name').addEventListener('input', (e) => change(() => { S.graph.name = e.target.value; }, 'name')); $('#objective').addEventListener('input', (e) => change(() => { S.objective = e.target.value; }, 'objective'));
for (const t of [$('#name'), $('#objective')]) t.addEventListener('blur', () => { typing = null; if (!trial && !sel) panel(); });

/* ---- the map ---- */
const mid = (n) => [n.x + n.width / 2, n.y + n.height / 2];
function route(e) {
  const a = node(e.sourceId), b = node(e.targetId); if (!a || !b) return null; const [ax, ay] = mid(a), [bx, by] = mid(b);
  if (b.x > a.x + a.width - 6) { const x1 = a.x + a.width, x2 = b.x, c = Math.max(24, (x2 - x1) / 2); return { d: `M${x1} ${ay}C${x1 + c} ${ay} ${x2 - c} ${by} ${x2 - 7} ${by}`, at: [(x1 + x2) / 2, (ay + by) / 2 - 8], tip: [x2, by, 0] }; }
  if (Math.abs(ax - bx) < 90) { const dn = by > ay, y1 = dn ? a.y + a.height : a.y, y2 = dn ? b.y : b.y + b.height, c = (y2 - y1) / 2; return { d: `M${ax} ${y1}C${ax} ${y1 + c} ${bx} ${y2 - c} ${bx} ${y2 + (dn ? -7 : 7)}`, at: [(ax + bx) / 2 + 34, (y1 + y2) / 2 + 4], tip: [bx, y2, dn ? 90 : -90] }; }
  const y1 = a.y + a.height, y2 = b.y + b.height, low = Math.max(y1, y2, ...S.graph.nodes.filter((n) => n.x < ax && n.x + n.width > bx).map((n) => n.y + n.height)) + 44; // a way back goes underneath
  return { d: `M${ax} ${y1}C${ax} ${low + 12} ${ax - 20} ${low} ${ax - 60} ${low}L${bx + 60} ${low}C${bx + 20} ${low} ${bx} ${low + 12} ${bx} ${y2 + 7}`, at: [(ax + bx) / 2, low - 8], tip: [bx, y2, -90] };
}
const cell = (n) => { const w = n.width, h = n.height, r = [.46, .54, .48, .52].map((v, i) => h * (.34 + ((n.id.length * 7 + i * 3) % 4) * .035)); return `M${r[0]} 0H${w - r[1]}Q${w} 0 ${w} ${r[1]}V${h - r[2]}Q${w} ${h} ${w - r[2]} ${h}H${r[3]}Q0 ${h} 0 ${h - r[3]}V${r[0]}Q0 0 ${r[0]} 0Z`; };
const clip = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
function draw() {
  const p = trial?.path ?? [], went = new Set(p.map((h) => h.edge)), been = new Set(p.flatMap((h) => [h.from, h.to])), now = trial?.at?.node.id ?? (trial?.end?.reachedEnd ? p.at(-1)?.to : null);
  svg.innerHTML = `<g id="world" transform="translate(${view.x} ${view.y}) scale(${view.k})">${S.graph.edges.map((e) => { const r = route(e); if (!r) return ''; const c = L.parseCondition(e.condition), t = e.name || (c ? clip(L.sayCondition(c).replace(/^the answer /, ''), 26) : ''); return `<g class="ed${sel === e.id ? ' sel' : ''}${went.has(e.id) ? ' past' : ''}" data-e="${esc(e.id)}"><path class="hitp" d="${r.d}"/><path class="ln" d="${r.d}"/><path class="ln" d="M-8 -5L0 0L-8 5" transform="translate(${r.tip[0]} ${r.tip[1]}) rotate(${r.tip[2]})"/>${t ? `<text x="${r.at[0]}" y="${r.at[1]}" text-anchor="middle">${esc(t)}</text>` : ''}</g>`; }).join('')}${linking?.x != null ? `<path d="M${linking.from.join(' ')}L${linking.x} ${linking.y}" fill="none" stroke="var(--deep)" stroke-width="2.5"/>` : ''}${S.graph.nodes.map((n) => {
    const g = L.isGate(n.kind), end = n.kind.endsWith('EVENT'), w = n.width, h = n.height, t = L.nameOf(n), tool = L.toolOf(n), sub = tool ? L.TOOLS[tool]?.label ?? tool : n.kind === 'TASK' ? n.ext.role : n.kind === 'USER_TASK' ? 'asks you' : '';
    const sh = end ? `<circle class="sh" cx="${w / 2}" cy="${h / 2}" r="${w / 2}"/>` : g ? `<path class="sh" d="M${w / 2} 0Q${w * .62} ${h * .38} ${w} ${h / 2}Q${w * .62} ${h * .62} ${w / 2} ${h}Q${w * .38} ${h * .62} 0 ${h / 2}Q${w * .38} ${h * .38} ${w / 2} 0Z" transform="translate(${-w * .14} ${-h * .14}) scale(1.28)"/>` : `<path class="sh" d="${cell(n)}"/>`;
    const words = end || g ? `<text x="${w / 2}" y="${g ? -14 : h + 18}" text-anchor="middle">${esc(clip(t, 22))}</text>` : `<text x="${w / 2}" y="${sub ? h / 2 : h / 2 + 5}" text-anchor="middle">${esc(clip(t, 16))}</text>${sub ? `<text class="sub" x="${w / 2}" y="${h / 2 + 17}" text-anchor="middle">${esc(clip(sub, 20))}</text>` : ''}`;
    const port = n.kind !== 'END_EVENT' && !trial && (sel === n.id || linking?.id === n.id) ? `<circle class="port" data-port="${esc(n.id)}" cx="${w + 4}" cy="${h / 2}" r="13"/><text x="${w + 4}" y="${h / 2 + 6}" text-anchor="middle">+</text>` : '';
    return `<g class="nd ${g ? 'gate' : end ? 'end' : tool ? 'tool' : ''}${sel === n.id ? ' sel' : ''}${been.has(n.id) ? ' past' : ''}${now === n.id ? ' now' : ''}" data-n="${esc(n.id)}" transform="translate(${n.x} ${n.y})">${sh}${words}${port}</g>`; }).join('')}</g>`;
}
function fit() { const r = svg.getBoundingClientRect(), n = S.graph.nodes; if (!n.length || !r.width) return; const x0 = Math.min(...n.map((v) => v.x)) - 34, x1 = Math.max(...n.map((v) => v.x + v.width)) + 34, y0 = Math.min(...n.map((v) => v.y)) - 50, y1 = Math.max(...n.map((v) => v.y + v.height)) + 80, k = Math.max(r.width < 600 ? .64 : .36, Math.min(1.35, r.width / (x1 - x0), (r.height - 90) / (y1 - y0))); view = { k, x: Math.max(0, r.width - (x1 - x0) * k) / 2 - x0 * k, y: (r.height - 60 - (y1 - y0) * k) / 2 - y0 * k }; if ((x1 - x0) * k > r.width) view.x = 10 - x0 * k; draw(); }
const zoom = (f, cx, cy) => { const r = svg.getBoundingClientRect(), x = cx ?? r.width / 2, y = cy ?? r.height / 2, k = Math.max(.25, Math.min(3, view.k * f)); view.x = x - (x - view.x) * (k / view.k); view.y = y - (y - view.y) * (k / view.k); view.k = k; draw(); };
$('#fit').addEventListener('click', fit); $('#in').addEventListener('click', () => zoom(1.25)); $('#out').addEventListener('click', () => zoom(.8));
svg.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * .01), e.clientX - r.left, e.clientY - r.top); }, { passive: false });

const fingers = new Map(); let drag = null, spread = 0;
const spot = (e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.k, (e.clientY - r.top - view.y) / view.k]; };
const under = (e, not) => { const [x, y] = spot(e); return S.graph.nodes.find((n) => n.id !== not && x > n.x - 12 && x < n.x + n.width + 12 && y > n.y - 12 && y < n.y + n.height + 12); };
svg.addEventListener('pointerdown', (e) => {
  fingers.set(e.pointerId, e); svg.setPointerCapture(e.pointerId); if (fingers.size === 2) { drag = null; const [a, b] = [...fingers.values()]; spread = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); return; }
  const p = e.target.closest('[data-port]')?.dataset.port, n = e.target.closest('[data-n]')?.dataset.n, d = e.target.closest('[data-e]')?.dataset.e, [x, y] = spot(e);
  if (p) { const s = node(p); linking = { id: p, from: [s.x + s.width, s.y + s.height / 2] }; drag = { port: p, sx: e.clientX, sy: e.clientY }; }
  else if (n && linking?.tap) { const from = linking.id; linking = null; join(from, n); drag = null; } else if (n) drag = { n, dx: x - node(n).x, dy: y - node(n).y, sx: e.clientX, sy: e.clientY, was: JSON.stringify(S) }; else drag = { e: d, pan: [view.x, view.y], sx: e.clientX, sy: e.clientY };
});
svg.addEventListener('pointermove', (e) => {
  if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, e);
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], s = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), r = svg.getBoundingClientRect(); zoom(s / spread, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top); spread = s; return; }
  if (!drag) return; if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return; drag.moved = true; const [x, y] = spot(e);
  if (drag.port) { linking.x = x; linking.y = y; } else if (drag.n) { if (trial) return; const n = node(drag.n); n.x = Math.round((x - drag.dx) / 4) * 4; n.y = Math.round((y - drag.dy) / 4) * 4; } else { view.x = drag.pan[0] + e.clientX - drag.sx; view.y = drag.pan[1] + e.clientY - drag.sy; } draw();
});
const lift = (e) => {
  fingers.delete(e.pointerId); const d = drag; drag = null; if (!d) return;
  if (d.port) { const t = d.moved && under(e, d.port); linking = null; if (t) join(d.port, t.id); else after(d.port, 'TASK', d.moved ? spot(e) : null); return; }
  if (d.n && d.moved) { if (!trial) { past.push(d.was); ahead = []; keep(); } return; }
  if (!d.moved) { linking = null; if (!trial) sel = d.n ?? d.e ?? null; draw(); if (!trial) panel(); }
};
svg.addEventListener('pointerup', lift); svg.addEventListener('pointercancel', (e) => { fingers.delete(e.pointerId); drag = null; linking = null; draw(); });
svg.addEventListener('keydown', (e) => {
  const n = sel && node(sel); if (e.key === 'Tab' && !e.shiftKey && !e.altKey) return; const ids = S.graph.nodes.map((x) => x.id);
  if (['ArrowRight', 'ArrowLeft'].includes(e.key) && !e.shiftKey) { e.preventDefault(); const i = ids.indexOf(sel), d = e.key === 'ArrowRight' ? 1 : -1; sel = ids[(i + d + ids.length) % ids.length]; draw(); panel(); }
  else if (n && e.shiftKey && e.key.startsWith('Arrow')) { e.preventDefault(); change(() => { n.x += { ArrowRight: 12, ArrowLeft: -12 }[e.key] ?? 0; n.y += { ArrowDown: 12, ArrowUp: -12 }[e.key] ?? 0; }, 'move'); } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); drop(sel); } else if (e.key === 'Escape') { sel = null; linking = null; draw(); panel(); }
});
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea')) { e.preventDefault(); e.shiftKey ? step(ahead, past) : step(past, ahead); } });

/* ---- changing it ---- */
const free = (p) => { const has = new Set([...S.graph.nodes, ...S.graph.edges].map((x) => x.id)); let i = 1; while (has.has(`${p}${i}`)) i++; return `${p}${i}`; };
const make = (kind, x, y) => { const [w, h] = L.sizeOf(kind), n = S.graph.nodes.filter((v) => v.kind === kind).length + 1; const v = { id: free({ TASK: 'step-', EXCLUSIVE_GATEWAY: 'choice-', SERVICE_TASK: 'tool-', END_EVENT: 'end-' }[kind] ?? 'step-'), kind, name: { TASK: `Step ${n}`, EXCLUSIVE_GATEWAY: 'Is it good?', SERVICE_TASK: 'Look it up', END_EVENT: 'Done' }[kind] ?? '', x: Math.round(x), y: Math.round(y - h / 2), width: w, height: h, ext: kind === 'TASK' ? { role: '', systemPrompt: '' } : kind === 'SERVICE_TASK' ? { tool: 'search_workspace', 'arg.query': '' } : {} }; S.graph.nodes.push(v); return v; };
const wire = (a, b, o = {}) => { const e = { id: free('e'), sourceId: a, targetId: b, name: null, condition: null, ...o }; S.graph.edges.push(e); return e; };
function join(a, b) { if (a === b || S.graph.edges.some((e) => e.sourceId === a && e.targetId === b)) return draw(); if (node(b).kind === 'START_EVENT') { note = 'Nothing can lead back to the start. Lead to the first step instead.'; draw(); return panel(); } change(() => { const outs = L.outgoing(S.graph, a), e = wire(a, b); if (outs.length) { e.condition = '!approved'; e.name = 'no'; if (outs.length === 1 && !outs[0].condition) { outs[0].condition = 'approved'; outs[0].name ??= 'yes'; } } sel = e.id; }); }
/** A new step after this one. If one way led on, the new step goes into the middle of it, and what follows moves along. */
function after(id, kind, at) { change(() => { const s = node(id), outs = L.outgoing(S.graph, id), [w] = L.sizeOf(kind), y = s.y + s.height / 2; const n = make(kind, at ? at[0] : s.x + s.width + 50, at ? at[1] : y); if (!at && outs.length === 1 && kind !== 'END_EVENT') { const e = outs[0], t = node(e.targetId); if (t.x > s.x) { const push = Math.max(0, n.x + w + 50 - t.x); if (push) for (const v of S.graph.nodes) if (v !== n && v.x >= t.x) v.x += push; } wire(n.id, e.targetId); e.targetId = n.id; } else wire(id, n.id, outs.length ? { condition: '!approved', name: 'no' } : {}); sel = n.id; }); if (!at) fit(); }
function drop(id) { if (node(id)) { const n = node(id), ins = L.incoming(S.graph, id), outs = L.outgoing(S.graph, id); change(() => { if (ins.length && outs.length === 1 && outs[0].targetId !== id) ins.forEach((e) => { if (e.sourceId !== outs[0].targetId) e.targetId = outs[0].targetId; }); S.graph.nodes = S.graph.nodes.filter((v) => v !== n); S.graph.edges = S.graph.edges.filter((e) => e.sourceId !== id && e.targetId !== id); sel = null; }); } else if (edge(id)) change(() => { S.graph.edges = S.graph.edges.filter((e) => e.id !== id); sel = null; }); }
$('.add').addEventListener('click', (e) => { const k = e.target.dataset.add; if (!k) return; if (trial) stop(); if (sel && node(sel) && node(sel).kind !== 'END_EVENT') return after(sel, k); const r = svg.getBoundingClientRect(); change(() => { sel = make(k, (r.width / 2 - view.x) / view.k - 60, (r.height / 2 - view.y) / view.k).id; }); });

/* ---- beside the map ---- */
const TESTS = [['approved', 'is approved'], ['!approved', 'isn’t approved'], ['contains', 'has this in it'], ['!contains', 'doesn’t have this in it'], ['equals', 'is exactly this'], ['starts', 'starts with this'], ['longer', 'is longer than'], ['shorter', 'is shorter than'], ['empty', 'is blank'], ['', 'when nothing else fits']];
function panel() {
  if (trial) return tryPanel(); const n = sel && node(sel), e = sel && edge(sel), out = (h) => { side.innerHTML = (note ? `<p class="prob">${esc(note)}</p>` : '') + h; note = ''; };
  if (n) {
    const tool = L.toolOf(n), field = (k, l, v, o = {}) => (o.rows ? `<label>${l}<textarea data-f="${k}" rows="${o.rows}" placeholder="${esc(o.ph ?? '')}">${esc(v ?? '')}</textarea></label>` : `<label>${l}<input data-f="${k}" value="${esc(v ?? '')}" placeholder="${esc(o.ph ?? '')}"></label>`);
    let h = `<h2>${{ START_EVENT: 'Where it starts', END_EVENT: 'Where it ends' }[n.kind] ?? (L.isGate(n.kind) ? 'A choice' : tool ? 'A tool' : 'A step')}</h2>`; h += field('name', 'Name', n.name);
    if (tool) h += `<label>It can<select data-f="ext.tool">${Object.entries(L.TOOLS).map(([k, t]) => `<option value="${k}"${k === tool ? ' selected' : ''}>${t.label}</option>`).join('')}${L.TOOLS[tool] ? '' : `<option selected>${esc(tool)}</option>`}</select></label><p class="soft">${L.TOOLS[tool]?.reach ?? 'This page doesn’t know that tool'}. ${tool === 'search_workspace' ? '' : 'The app asks before a run may use it.'}</p>${(L.TOOLS[tool]?.args ?? []).map((a) => field(`ext.arg.${a}`, { query: 'Look for', limit: 'How many to bring back', url: 'Address, starting with https', method: 'GET or POST', body: 'What to send', command: 'Command', target: 'Where: phone or termux', project: 'Project' }[a], n.ext[`arg.${a}`])).join('')}`;
    else if (L.isStep(n.kind)) h += field('ext.role', 'Who it is', n.ext.role, { ph: 'writer' }) + field('ext.systemPrompt', 'What it is told', n.ext.systemPrompt, { rows: 7, ph: 'Say what to do and what to hand on. A step that checks should start its answer with APPROVE or REFINE.' });
    else if (L.isGate(n.kind)) { const o = L.outgoing(S.graph, n.id); h += `<ol class="trail">${o.map((x) => `<li><button type="button" class="act" data-pick="${esc(x.id)}">${esc(L.nameOf(node(x.targetId)))}</button> ${esc(L.sayWay(x))}</li>`).join('')}</ol>${o.length < 2 ? '<p class="soft">A choice needs two ways on. Lead it to a second step.</p>' : ''}`; }
    h += `<p class="do">${n.kind === 'END_EVENT' ? '' : `<button type="button" class="act" data-a="after">Add a step after</button><button type="button" class="act" data-a="lead">${linking?.tap ? 'Now pick a step' : 'Lead it to'}</button>`}${n.kind === 'START_EVENT' ? '' : '<button type="button" class="act" data-a="drop">Delete</button>'}</p>`; return out(h);
  }
  if (e) {
    const c = L.parseCondition(e.condition), k = c ? (c.not && c.is === 'empty' ? '' : (c.not ? '!' : '') + c.is) : '';
    return out(`<h2>${esc(L.nameOf(node(e.sourceId)))} to ${esc(L.nameOf(node(e.targetId)))}</h2><p class="soft">${L.outgoing(S.graph, e.sourceId).length > 1 ? 'Taken ' + esc(L.sayWay(e)) + '.' : 'The only way on, so it is always taken.'}</p><label>Take it when the answer<select data-c="is">${TESTS.map(([v, t]) => `<option value="${v}"${v === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${c && 'text' in c ? `<label>This<input data-c="text" maxlength="200" value="${esc(c.text)}"></label><label class="check"><select data-c="ci"><option value="">Capitals count</option><option value="1"${c.ci ? ' selected' : ''}>Capitals don’t count</option></select></label>` : c && 'n' in c ? `<label>Characters<input data-c="n" type="number" min="0" max="65536" value="${c.n}"></label>` : ''}<label>Word on the map<input data-f="name" value="${esc(e.name ?? '')}"></label><p class="do"><button type="button" class="act" data-a="drop">Delete</button></p>`);
  }
  const p = L.problems(S.graph), w = L.worst(S.graph), b = L.allBlanks(S.graph, S.objective), tools = [...new Set(S.graph.nodes.map(L.toolOf).filter(Boolean))], empty = S.graph.nodes.filter((x) => x.kind === 'TASK' && !x.ext.systemPrompt?.trim());
  out(`<h2>${p.length ? 'Not ready yet' : 'Ready to try'}</h2>${p.map((x) => `<button type="button" class="prob" data-pick="${esc(x.id ?? '')}">${esc(x.says)}</button>`).join('')}${empty.map((x) => `<button type="button" class="prob" data-pick="${esc(x.id)}">“${esc(L.nameOf(x))}” isn’t told what to do.</button>`).join('')}${p.length ? '' : `<p class="soft">${w.endsOnlyAtLimit ? `If the check never holds, it goes round until ${L.HARD_CAP} steps are used up.` : `It takes ${w.steps} step${w.steps === 1 ? '' : 's'} at most.`}</p>`}${b.length ? `<p class="soft">It asks for ${b.map((x) => `<b>${esc(x)}</b>`).join(', ')} before it runs.</p>` : ''}${tools.map((t) => `<p class="soft">${L.TOOLS[t]?.reach ?? esc(t)}.</p>`).join('')}<p class="soft">Pick a step to change it. Drag from its + to lead somewhere.<span class="i"><button type="button" aria-expanded="false" aria-label="Keys">i</button><span>With the map in focus: arrows move between steps, Shift and arrows move a step, Delete removes it. Ctrl Z goes back. Hold Ctrl and scroll to zoom.</span></span></p>`);
}
side.addEventListener('input', (e) => {
  const f = e.target.dataset.f, c = e.target.dataset.c, v = e.target.value; if (c && c !== 'is' && c !== 'ci') { const x = edge(sel), was = L.parseCondition(x.condition); if (!was) return; if (c === 'text' && !v) return; return change(() => { x.condition = L.formatCondition({ ...was, [c]: c === 'n' ? Math.max(0, Math.min(65536, Math.trunc(Number(v)) || 0)) : v }); }, `c.${c}`); } if (!f || e.target.matches('select')) return;
  change(() => { const x = node(sel) ?? edge(sel); if (f.startsWith('ext.')) { const k = f.slice(4); if (v) x.ext[k] = v; else delete x.ext[k]; } else x[f] = v || (edge(sel) ? null : ''); }, `${sel}.${f}`);
});
side.addEventListener('change', (e) => {
  const c = e.target.dataset.c, v = e.target.value; if (e.target.dataset.f === 'ext.tool') return change(() => { const n = node(sel); n.ext = { tool: v }; }); if (c !== 'is' && c !== 'ci') { typing = null; return; } const x = edge(sel), was = L.parseCondition(x.condition);
  change(() => { if (c === 'ci') { const { ci, ...r } = was; x.condition = L.formatCondition(v ? { ...r, ci: true } : r); } else if (!v) x.condition = null; else { const not = v[0] === '!', is = v.replace('!', ''); x.condition = L.formatCondition({ is, not, ...(['contains', 'equals', 'starts'].includes(is) ? { text: was?.text ?? 'done' } : ['longer', 'shorter'].includes(is) ? { n: was?.n ?? 200 } : {}) }); } });
});
side.addEventListener('focusout', () => { typing = null; });
side.addEventListener('click', (e) => {
  const p = e.target.closest('[data-pick]'); if (p) { sel = p.dataset.pick || null; draw(); return panel(); } const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  ({ after: () => after(sel, 'TASK'), drop: () => drop(sel), lead: () => { linking = linking?.tap ? null : { id: sel, tap: true }; panel(); draw(); }, stop, next: () => answer($('#ans').value), yes: () => answer('APPROVE\n' + $('#ans').value.replace(/^(APPROVE|REFINE)\s*/i, '')), no: () => answer('REFINE\n' + $('#ans').value.replace(/^(APPROVE|REFINE)\s*/i, '')), go: begin }[a])?.();
});

/* ---- trying it, with you as the model ---- */
$('#try').addEventListener('click', () => { if (trial) return stop(); const p = L.problems(S.graph); sel = null; if (p.length) { note = 'Put these right first.'; draw(); return panel(); } trial = { ask: L.allBlanks(S.graph, S.objective), path: [], told: [] }; draw(); document.body.classList.add('trying'); if (trial.ask.length) tryPanel(); else begin(); if (innerWidth < 900) side.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); });
function stop() { trial = null; document.body.classList.remove('trying'); $('#try').textContent = 'Try it'; draw(); panel(); }
function begin() { const v = {}; $$('[data-blank]', side).forEach((i) => { if (i.value.trim()) v[i.dataset.blank] = i.value; }); trial = { walk: L.walk(S.graph, S.objective, v), path: [], told: [] }; took(trial.walk.next()); }
function took(r) { trial.path = r.value.path; if (r.done) { trial.at = null; trial.end = r.value; } else trial.at = r.value; draw(); tryPanel(); }
function answer(t) { const s = trial.at; trial.told.push([L.nameOf(s.node), t.trim().split('\n').filter(Boolean).slice(0, 2).join(' ') || 'nothing']); took(trial.walk.next(t)); }
function tryPanel() {
  $('#try').textContent = 'Stop trying'; const t = trial, trail = t.told.length ? `<ol class="trail">${t.told.map(([n, a]) => `<li><b>${esc(n)}</b> ${esc(clip(a, 90))}</li>`).join('')}</ol>` : '';
  if (t.end) { const why = t.path.findLast?.((h) => h.why)?.why; side.innerHTML = `<h2>${esc(t.end.ended)}</h2><p class="soft">${t.end.steps} step${t.end.steps === 1 ? '' : 's'}.${why ? ` At the last choice, ${esc(why)}.` : ''}</p>${trail}<p class="do"><button type="button" class="go" data-a="stop">Back to drawing</button></p>`; return; }
  if (!t.at) { side.innerHTML = `<h2>Fill in the blanks</h2><p class="soft">An empty one shows by its name.</p>${t.ask.map((b) => `<label>${esc(b)}<textarea rows="2" data-blank="${esc(b)}"></textarea></label>`).join('')}<p class="do"><button type="button" class="go" data-a="go">Start</button><button type="button" class="act" data-a="stop">Stop</button></p>`; return; }
  const s = t.at, gate = L.outgoing(S.graph, s.node.id).some((e) => { const n = node(e.targetId); return L.isGate(n.kind) || e.condition; });
  side.innerHTML = `<h2>${esc(L.nameOf(s.node))}</h2>${trail}${s.tool ? `<p class="soft">${esc(L.TOOLS[s.tool]?.label ?? s.tool)}. Say what it brings back.</p><pre>${esc(Object.entries(s.args).map(([k, v]) => `${k}: ${v}`).join('\n') || 'It has nothing to go on yet.')}</pre>` : `<p class="soft">You are the model. This is what it is told.</p><pre>${esc(s.instructions || 'Nothing yet.')}</pre><details><summary>And what it is given</summary><pre>${esc(s.given)}</pre></details>`}<label>${s.tool ? 'It brings back' : 'Its answer'}<textarea id="ans" rows="4"></textarea></label>${gate && !s.tool ? '<div class="quick"><button type="button" data-a="yes">Approve</button><button type="button" data-a="no">Send it back</button></div>' : ''}<p class="do"><button type="button" class="go" data-a="next">Next</button><button type="button" class="act" data-a="stop">Stop</button></p>`; $('#ans').focus({ preventScroll: innerWidth < 900 });
}

/* ---- files ---- */
intake(async (f) => { if (f.size > 8 * 1024 * 1024) { note = 'It is too large to be a loop.'; sel = null; return panel(); } take(await f.text(), f.name); });
function take(text, name = '') {
  try {
    if (text.trimStart().startsWith('<')) { const g = L.readBpmn(text); if (!g.nodes.length) throw new Error('There are no steps in it.'); const { skipped, ...graph } = g; return load({ graph, objective: '', meta: { ...fresh().meta } }, skipped ? `Left out what a loop has no use for: ${skipped.join(', ')}.` : ''); }
    const r = readFloop(text); load({ graph: r.graph, objective: r.objective, meta: { author: r.author ?? '', version: r.version, license: r.license ?? '', readme: r.readme ?? '', id: r.id } }, [r.matches ? '' : 'The file was changed after it was saved, or an old version made it.', ...r.warnings].filter(Boolean).join(' '));
  } catch (e) { sel = null; trial = null; note = `${name ? `${name}: ` : ''}${e.reasons?.join(' ') ?? e.message}`; draw(); panel(); }
}
$('#save').addEventListener('click', () => { for (const k of ['author', 'version', 'license', 'readme']) $(`#${k}`).value = S.meta[k] ?? ''; $('#why').textContent = ''; $('#saver').showModal(); });
const slug = () => S.graph.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'loop';
function meta() { for (const k of ['author', 'version', 'license', 'readme']) S.meta[k] = $(`#${k}`).value; if (/^my-loop|^$/.test(S.graph.id)) S.graph.id = slug(); keep(); }
$('#floop').addEventListener('click', () => { meta(); if (!isVersion(S.meta.version)) return void ($('#why').textContent = 'A version looks like 1.0.0.'); try { save(`${slug()}.floop.json`, writeFloop({ graph: S.graph, objective: S.objective, version: S.meta.version, license: S.meta.license, author: S.meta.author, readme: S.meta.readme, id: S.meta.id && !S.meta.id.startsWith('fonebrew.') ? S.meta.id : slug() })); $('#saver').close(); } catch (e) { $('#why').textContent = e.reasons?.join(' ') ?? e.message; } });
$('#bpmn').addEventListener('click', () => { meta(); save(`${slug()}.bpmn`, L.writeBpmn(S.graph), 'application/xml'); $('#saver').close(); });
const starts = await (await fetch(new URL('samples/loops/index.json', root))).json(); $('#list').innerHTML = `<li><a href="#new"><b>An empty map</b><span>One step, ready to change.</span></a></li>${starts.map((l) => `<li><a href="#${l.file.replace('.floop.json', '')}"><b>${esc(l.name)}</b><span>${esc(l.about)}</span></a></li>`).join('')}`;
$('#start').addEventListener('click', () => $('#starts').showModal());
async function fromAddress() { const h = location.hash.slice(1); if (!h) return false; $('#starts').close(); history.replaceState(null, '', location.pathname); if (h === 'new') { load(fresh()); return true; } const f = starts.find((l) => l.file === `${h}.floop.json`); if (!f) return false; take(await (await fetch(new URL(`samples/loops/${f.file}`, root))).text()); return true; }
addEventListener('hashchange', fromAddress);
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.graph?.nodes?.length && s.meta) S = s; } catch { /* nothing kept */ }
all(); fit(); if (!await fromAddress() && !localStorage.getItem(KEY)) { take(await (await fetch(new URL('samples/loops/answer-a-message.floop.json', root))).text()); past = []; keep(); } let wide = svg.clientWidth; new ResizeObserver(() => { if (Math.abs(svg.clientWidth - wide) > 40) { wide = svg.clientWidth; fit(); } }).observe(svg);
