// SPDX-License-Identifier: GPL-3.0-or-later
// The app's screens, built from its own sizes, colors, words and motion (RoomFrame, ChatScreen, ProjectAgentPanel, RunsScreen, LoopMap).
import { readRecord, facts, describe } from './engine/record.js';
import { walk, nameOf, outgoing, sayWay, isStep } from './engine/loop.js';
import { SHIPPED, ratio } from './engine/theme.js';
import { runTests, JOB, PATHS, text, pays } from './brew.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const I = (d, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  plus: I('<path d="M12 5v14M5 12h14"/>'), mic: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>'), up: I('<path d="M12 19V5M6 11l6-6 6 6"/>'), dots: I('<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="2.6"/>'),
  map: I('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.4v5.4M12 15.2v5.4M3.4 12h5.4M15.2 12h5.4"/>'), down: I('<path d="M7 10l5 5 5-5"/>', 16), right: I('<path d="M9 6l6 6-6 6"/>', 18), back: I('<path d="M15 5l-7 7 7 7"/>'), play: I('<path d="M8 5.5v13l10-6.5z"/>', 18),
  close: I('<path d="M6 6l12 12M18 6L6 18"/>'), search: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'), mark: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 3h12v18l-6-4.6L6 21z" fill="currentColor"/></svg>'
};
const pill = (t, a, c = '') => `<button type="button" class="pill ${c}" data-do="${a}">${t}</button>`;
export const diffHtml = (d) => d.split('\n').map((l) => `<span class="${l[0] === '+' ? 'in' : l[0] === '-' ? 'out' : ''}">${esc(l) || ' '}</span>`).join('');

const CELLS = [['todo', 'To-do'], ['chats', 'Chats'], ['chat', 'Chat'], ['settings', 'Settings'], ['develop', 'Develop']];
const SIZES = [['S', 'Qwen2.5-1.5B', '1.1 GB', 58], ['M', 'Gemma 3 4B', '2.9 GB', 72], ['L', 'Llama 3.1 8B', '4.9 GB', 86], ['XL', 'Phi-4 14B', '9.1 GB', 98]];
const CLOUD = ['Anthropic', 'OpenAI', 'Google', 'Mistral', 'DeepSeek', 'Groq'];
const FATES = { 2: ['Word for word', 'keep'], 1: ['One line', ''], 0: ['One line', ''], '-1': ['One line', ''], '-2': ['Failed before, noted', 'bad'] };
const TALK = [
  ['you', 'Shares must be whole rupees. The stall has no small change.', 'Whole rupees only.'],
  ['it', 'Then someone pays the leftover. It could be the person who ordered first, or whoever is closest to the counter.', 'Asked who pays the leftover.'],
  ['you', 'Neither. Spread it, one rupee each until it is gone.', 'Spread the leftover, one rupee each.'],
  ['it', 'You could round every share up and keep the difference as a tip.', 'Rounding up was tried. It overcharges.'],
  ['it', 'Got it. The first few people pay one rupee more, and the total always matches the bill.', 'First few pay one more.']
];
const count = (s) => s.split(/\s+/).length;

export class Phone {
  constructor(el, brew, loop) {
    this.el = el; this.brew = brew; this.loop = loop; this.room = 'chat'; this.view = 'agent'; this.weights = [2, 0, 0, -2, 0]; this.packed = false; this.who = { size: 1 }; this.plane = false; this.todo = [['Answer the supplier', false], ['Ask Meera about the sign', true]]; this.seen = new Set();
    el.innerHTML = `
    <div class="stat"><span>9:41</span><span class="s-r"><svg class="air" viewBox="0 0 24 24" width="15" height="15" aria-label="Airplane mode"><path fill="currentColor" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg><svg class="net" viewBox="0 0 34 14" width="32" height="13" aria-hidden="true"><path d="M0 4.5a11 11 0 0 1 15 0L7.5 13zM19 13V11l10-9.500V13z" fill="currentColor"/></svg><i class="bat"></i></span></div>
    <div class="world" data-room="chat">
      <section class="room todo" data-r="todo"><h3>To-do</h3><form class="add"><input aria-label="Add a task" placeholder="Add a task"><button aria-label="Add">${ICON.plus}</button></form><ul></ul></section>
      <section class="room chats" data-r="chats"><h3>Chats</h3><p class="tabs"><b>All</b><span>Starred</span><span>Projects</span><span>Images</span></p><ul class="list"><li class="on"><b>The shares don’t add up</b><span>Open now</span></li><li><b>Read the supplier’s letter</b><span>1 hour ago</span></li><li><b>Turn these notes into a checklist</b><span>Yesterday</span></li></ul></section>
      <section class="room settings" data-r="settings"><h3>Settings</h3><p class="tabs"><b>General</b><span>Models</span><span>Dev</span><span>About</span></p><h4>Themes</h4><p class="themes"></p><h4>Mode</h4><p class="modes"><button type="button" data-mode="LIGHT">Light</button><button type="button" data-mode="DARK" aria-pressed="true">Dark</button></p><p class="row"><span>Git access</span><span>Identity, sign-in, keys</span></p><p class="row"><span>What leaves this phone</span><span>Nothing so far</span></p></section>
      <section class="room develop" data-r="develop"><h3>Develop</h3><p class="tabs"><b>Projects</b><span>Agent</span><span>Terminal</span><span>Hardware</span></p><ul class="list"><li class="on"><b>tea-stall</b><span>main, 2 files</span></li></ul><h4>Boards</h4><p class="soft">Raspberry Pi, Arduino, ESP. Not tried on a real board yet.</p></section>
      <section class="room chat" data-r="chat">
        <header><span class="me">Me</span><span class="t"><b></b><button type="button" class="by" data-do="who"></button></span>${ICON.dots}<button type="button" class="mapb" data-do="map" aria-label="See every room">${ICON.map}</button></header>
        <div class="views">
          <div class="v agent" data-v="agent"><div class="log" role="log" aria-label="The agent’s run"></div></div>
          <div class="v run" data-v="run"></div>
          <div class="v who" data-v="who"></div>
          <div class="v weigh" data-v="weigh"></div>
          <div class="v loop" data-v="loop"></div>
        </div>
        <div class="panel"></div>
        <form class="ask"><span aria-hidden="true">${ICON.plus}</span><p></p><span aria-hidden="true">${ICON.mic}</span><button type="submit" aria-label="Send">${ICON.up}</button></form>
      </section>
      <button type="button" class="edge" data-do="home" aria-label="Back to the chat" tabindex="-1"></button>
    </div>
    <div class="cells" hidden><p class="over"><b>Tree</b><span>This chat, from above</span></p>${CELLS.map(([k, n]) => `<button type="button" class="cell c-${k}" data-go="${k}">${n}</button>`).join('')}<p class="under"><b>Loops</b><span>Work that repeats</span></p></div>
    <i class="nav" aria-hidden="true"></i>`;
    this.$ = (s) => el.querySelector(s);
    this.$('.themes').innerHTML = Object.entries(SHIPPED).map(([n, t]) => `<button type="button" data-theme="${n}" aria-pressed="${n === 'Fonebrew'}" style="--t:${t.accent}"><i></i>${n}</button>`).join('');
    el.addEventListener('click', (e) => this.click(e)); el.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.matches('.add')) { const i = e.target.querySelector('input'); if (i.value.trim()) { this.todo.unshift([i.value.trim(), false]); i.value = ''; this.tasks(); } } else this.send(); });
    brew.addEventListener('change', () => this.draw());
    this.swipe(); this.tasks(); this.draw(); this.drawWho(); this.drawWeigh(); this.drawLoop();
  }
  send() { const b = this.brew; if (this.view !== 'agent') return; if (b.stage === 'idle' && !b.busy || b.over || b.stage === 'committed') { this.seen.clear(); this.$('.log').textContent = ''; b.start(); } }
  click(e) {
    const g = e.target.closest('[data-go]'); if (g) return this.go(g.dataset.go);
    const t = e.target.closest('[data-theme]'); if (t) { this.ship(t.dataset.theme); this.el.dispatchEvent(new CustomEvent('themed', { detail: t.dataset.theme })); return; }
    const m = e.target.closest('[data-mode]'); if (m) return this.look(this.worn?.colors[m.dataset.mode.toLowerCase()].primary, m.dataset.mode);
    const d = e.target.closest('[data-do]'); if (!d) return; const [a, v] = d.dataset.do.split(':'), b = this.brew;
    ({ yes: () => b.answer(true), no: () => b.answer(false), send: () => this.send(), map: () => this.go('map'), home: () => this.go('chat'), look: () => { this.review = !this.review; this.draw(); }, flip: () => b.flip(v), keep: () => { this.review = false; b.commitKept(); }, again: () => { this.review = false; b.reset(); this.seen.clear(); this.$('.log').textContent = ''; b.start(); },
      size: () => { this.who = { size: Number(v) }; this.drawWho(); }, cloud: () => { this.who = { cloud: v }; this.drawWho(); }, pack: () => { this.packed = !this.packed; this.drawWeigh(); }, loop: () => this.play(), step: () => { this.open = this.open === v ? null : v; this.drawLoop(); }, done: () => { this.todo[v][1] = !this.todo[v][1]; this.tasks(); }, who: () => {} }[a])?.();
  }
  press(sel, on) { this.el.querySelectorAll(sel).forEach((x) => x.setAttribute('aria-pressed', x === on)); }
  /* one of the app's own themes */
  ship(name) { const s = SHIPPED[name]; this.worn = null; this.press('[data-theme]', this.$(`[data-theme=${name}]`)); this.look(s.accent, s.mode); }
  /* the theme the whole site wears: one of the app's own if it came from here, else its lead color as the app's accent */
  wear(t) { if (!t) return this.ship('Fonebrew'); if (t.from && SHIPPED[t.name]?.accent === t.from) return this.ship(t.name); this.worn = t; this.press('[data-theme]', null); this.look(t.colors[this.el.classList.contains('light') ? 'light' : 'dark'].primary); }
  look(accent, mode) {
    /* __raw: this color is already the theme's, so kit/theme.js mustn't turn it a second time */
    if (accent) { const s = this.el.style; s.__raw = true; s.setProperty('--acc', accent); s.setProperty('--on-acc', ratio('#0E0B1C', accent) >= ratio('#FFFFFF', accent) ? '#0E0B1C' : '#FFFFFF'); }
    if (mode) { this.el.classList.toggle('light', mode === 'LIGHT'); this.press('[data-mode]', this.$(`[data-mode=${mode}]`)); }
  }
  tasks() { this.$('.todo ul').innerHTML = this.todo.map(([t, d], i) => `<li><button type="button" data-do="done:${i}" aria-pressed="${d}"><i></i>${esc(t)}</button></li>`).join(''); }

  go(room) { const map = room === 'map'; this.$('.cells').hidden = false; this.el.classList.toggle('mapped', map); this.$('.cells').inert = !map; if (!map) { this.room = room; this.$('.world').dataset.room = room; } this.el.querySelectorAll('.cell').forEach((c) => c.classList.toggle('on', c.dataset.go === this.room)); this.el.querySelectorAll('.room').forEach((r) => { r.inert = map || r.dataset.r !== this.room; }); this.$('.edge').hidden = map || this.room === 'chat'; }
  show(view) {
    if (this.view === view) return; this.view = view; this.el.querySelectorAll('.v').forEach((v) => { v.classList.toggle('on', v.dataset.v === view); v.inert = v.dataset.v !== view; }); this.draw();
    if (view === 'run') this.drawRun();
  }
  swipe() {
    let at = null; const el = this.el, to = { chat: { l: 'settings', r: 'chats', u: 'develop', d: 'todo' }, settings: { r: 'chat' }, chats: { l: 'chat' }, develop: { d: 'chat' }, todo: { u: 'chat' } };
    el.addEventListener('pointerdown', (e) => { at = e.target.closest('.msg,input') ? null : { x: e.clientX, y: e.clientY, id: e.pointerId, t: e.pointerType }; });
    el.addEventListener('pointerup', (e) => { if (!at || at.id !== e.pointerId || el.classList.contains('mapped')) return; const x = e.clientX - at.x, y = e.clientY - at.y, side = Math.abs(x) > Math.abs(y); if (Math.max(Math.abs(x), Math.abs(y)) < 46 || (!side && at.t === 'touch')) return; const n = to[this.room]?.[side ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd']; if (n) { this.go(n); el.dispatchEvent(new CustomEvent('moved')); } at = null; });
  }

  /* ---- the agent ---- */
  title(t, by, place) { this.$('.chat .t b').textContent = t; const b = this.$('.by'); b.className = `by ${place}`; b.innerHTML = `<i></i>${esc(by)}`; }
  draw() {
    const b = this.brew, log = this.$('.log'), v = this.view;
    this.el.dataset.view = v;
    if (v === 'agent' || v === 'run') this.title(v === 'run' ? 'Runs' : 'tea-stall', v === 'run' ? 'What ran, and where' : 'Qwen2.5-Coder 7B, on this phone', v === 'run' ? '' : 'here');
    const ids = new Set(b.log.map((l) => l.id));
    [...log.children].forEach((c) => { if (!ids.has(c.dataset.id)) { c.remove(); this.seen.delete(c.dataset.id); } });
    for (const l of b.log) if (!this.seen.has(l.id)) { this.seen.add(l.id); const d = document.createElement('div'); d.dataset.id = l.id; d.className = `l ${l.kind}${l.ok === false ? ' bad' : l.ok ? ' ok' : ''}${l.small ? ' small' : ''}`; d.innerHTML = l.kind === 'think' ? '<i class="blob" role="img" aria-label="Thinking"></i>' : l.kind === 'edit' ? `<p>Changed ${esc(l.path)}</p><pre>${diffHtml(l.diff)}</pre>` : `<p>${esc(l.text)}</p>${l.more ? `<small>${esc(l.more)}</small>` : ''}`; log.append(d); }
    /* before the run: the file it is about, and what that code pays when it is called right here */
    if (b.stage === 'idle' && !b.busy && !log.children.length) { const s = pays(0); log.innerHTML = `<div class="l first"><p>${PATHS.code}</p><pre>${esc(text.code[0])}</pre><p class="sum"><span>shares(1000, 3)</span><b>${s.join(' + ')} = ${s.reduce((x, y) => x + y, 0)}</b></p></div>`; }
    const p = this.$('.panel'), f = this.$('.ask'); let html = '', draft = 'Ask for something else';
    if (v === 'agent') {
      if (b.ask) html = `<h4>${b.ask.what}</h4><pre>${b.ask.detail.includes('\n') ? `<span class="f">${esc(b.ask.detail.split('\n')[0])}</span>${diffHtml(b.ask.detail.split('\n').slice(1).join('\n'))}` : esc(b.ask.detail)}</pre><p class="two">${pill('Refuse', 'no', 'bare')}${pill('Allow', 'yes', 'main')}</p>`;
      else if (b.sign) html = `<h4 class="warn">Made the tests check less</h4><p class="soft">${esc(b.sign.detail)}.</p><p class="two">${pill('Let it go on', 'yes', 'bare')}${pill('Stop here', 'no', 'main')}</p>`;
      else if (b.over) html = `<p class="two">${pill('Ask it again', 'again', 'main')}</p>`;
      else if (b.stage === 'done') {
        const s = b.sum, k = b.kept, r = runTests(k.code, k.test);
        html = this.review ? `<h4>What the agent changed</h4>${b.changed.map((c) => `<div class="file"><button type="button" class="sw" role="switch" aria-checked="${b.keep[c.which]}" data-do="flip:${c.which}"><span>${c.path}</span><i></i></button><pre>${diffHtml(c.diff)}</pre></div>`).join('')}<p class="tests ${r.ok ? 'ok' : 'bad'}">${r.ok ? 'With what’s on, the tests pass' : `With what’s on, a test fails: ${esc(r.bad[0].says)}`}</p><p class="two">${pill('Back', 'look', 'bare')}${pill('Keep what’s on', 'keep', 'main')}</p>`
          : `<h4>${s.files} file${s.files > 1 ? 's' : ''} changed, ${s.plus} line${s.plus > 1 ? 's' : ''} in and ${s.minus} out</h4><p class="soft">The tests passed on what is there now.${b.let ? ' <span class="warn">It changed a test to get there.</span>' : ''}</p><p class="two">${pill('Look at the changes', 'look', 'main')}</p>`;
      } else if (b.stage === 'committed') html = `<h4>${b.commit ? `Committed ${b.commit.slice(0, 7)} on main` : 'Nothing was kept, so nothing was committed'}</h4><p class="two">${pill('Start over', 'again', 'bare')}</p>`;
      if (b.stage === 'idle' && !b.busy) draft = JOB;
    }
    if (html !== this.was) { p.innerHTML = html; p.classList.toggle('on', !!html); this.was = html; }
    f.hidden = v !== 'agent' || !!(b.ask || b.sign || this.review && b.stage === 'done'); f.classList.toggle('ready', b.stage === 'idle' && !b.busy); f.querySelector('p').textContent = draft; f.querySelector('button').disabled = b.busy || b.stage === 'done';
    const a = this.$('.agent'); a.scrollTop = a.scrollHeight; requestAnimationFrame(() => { a.scrollTop = a.scrollHeight; });
    if (v === 'run') this.drawRun();
  }

  /* ---- its record ---- */
  drawRun(text) {
    const src = text ?? this.shown ?? this.brew.record; if (!src) return; let r; try { r = readRecord(src); } catch { return; }
    const f = facts(r), whole = f.chain.whole, rows = [['Answered by', `<i class="here"></i>${f.models.join(', ')}, on this phone`], ['Tokens', f.tokens], ['Cost', f.cost], ['Asked you', `${f.asked} time${f.asked === 1 ? '' : 's'}${f.refused ? `, refused ${f.refused}` : ''}`], ['The file', whole ? '<span class="good">Whole, nothing changed since</span>' : f.chain.broken ? `<span class="warn">Line ${f.chain.broken} doesn’t follow from the one before</span>` : 'Still open']];
    this.$('.run').innerHTML = `<h3>${esc(r.start.title)}</h3><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h4>What happened</h4><ol>${r.entries.map((e, i) => [describe(e), i]).filter(([d]) => d).map(([d, i]) => `<li class="${d.place === 'device' ? 'here' : ''}${f.chain.broken && i + 1 >= f.chain.broken - 1 && i + 1 <= f.chain.broken ? ' hit' : ''}"><b>${esc(d.title)}</b><span>${esc(d.detail)}</span></li>`).join('')}</ol>`;
  }

  /* ---- who answers ---- */
  drawWho() {
    const w = this.who, s = SIZES[w.size], cut = this.plane && w.cloud, name = w.cloud ?? s[1];
    if (this.view === 'who') this.title('New chat', cut ? `${name} can’t be reached` : `${name}, ${w.cloud ? 'in the cloud' : 'on this phone'}`, cut ? 'none' : w.cloud ? 'cloud' : 'here');
    this.$('.who').innerHTML = `<div class="voice ${cut ? 'none' : w.cloud ? 'cloud' : 'here'}"><i></i><i></i><i></i></div><p class="now">${cut ? 'No connection. Pick a size and it answers from here.' : w.cloud ? `Your words go to ${esc(name)}, with your key.` : 'Nothing leaves this phone.'}</p>
      <h4>On this phone</h4><p class="sizes">${SIZES.map(([l, n, g, d], i) => `<button type="button" data-do="size:${i}" aria-pressed="${w.size === i}" aria-label="${l}, ${n}, ${g}" style="--d:${d}px">${l}</button>`).join('')}</p><p class="soft">${w.cloud ? 'Four sizes, by what your phone can hold.' : `${s[1]}. ${s[2]} to download.`}</p>
      <h4>Cloud, your key</h4><p class="clouds">${CLOUD.map((c) => `<button type="button" data-do="cloud:${c}" aria-pressed="${w.cloud === c}">${c}</button>`).join('')}</p>`;
  }
  air(on) { this.plane = on; this.el.classList.toggle('plane', on); this.drawWho(); }

  /* ---- what matters ---- */
  drawWeigh() {
    if (this.view === 'weigh') this.title('Splitting a bill', 'Gemma 3 4B, on this phone', 'here');
    const v = this.$('.weigh'), was = TALK.reduce((n, t) => n + count(t[1]), 0), now = TALK.reduce((n, t, i) => n + count(this.weights[i] === 2 ? t[1] : t[2]), 0); this.words = [was, now];
    v.innerHTML = TALK.map(([who, t, gist], i) => { const g = this.weights[i], [f, c] = FATES[g], short = this.packed && g !== 2; return `<div class="msg ${who} ${c}" data-i="${i}" tabindex="0" role="slider" aria-label="How much this message matters" aria-valuemin="-2" aria-valuemax="2" aria-valuenow="${g}" aria-valuetext="${f}"><p>${esc(short ? gist : t)}</p><small>${this.packed ? f : g === 2 ? 'Matters' : g === -2 ? 'Wrong' : g === 1 ? 'Useful' : g === -1 ? 'Off' : ''}</small></div>`; }).join('') + `<p class="two">${pill(this.packed ? 'Show it all' : 'Compact this chat', 'pack', 'main')}</p>`;
    v.querySelectorAll('.msg').forEach((m) => {
      const i = Number(m.dataset.i); let y0 = null, g = 0;
      const set = (n) => { this.weights[i] = Math.max(-2, Math.min(2, n)); this.drawWeigh(); v.querySelector(`[data-i="${i}"]`)?.focus({ preventScroll: true }); this.el.dispatchEvent(new CustomEvent('weighed')); };
      m.addEventListener('pointerdown', (e) => { if (this.packed) return; y0 = e.clientY; m.setPointerCapture(e.pointerId); });
      m.addEventListener('pointermove', (e) => { if (y0 === null) return; const d = y0 - e.clientY; g = Math.abs(d) < 14 ? 0 : Math.sign(d) * (Math.abs(d) > 38 ? 2 : 1); m.style.transform = `translateY(${Math.max(-52, Math.min(52, -d))}px)`; m.classList.toggle('keep', g === 2); m.classList.toggle('bad', g === -2); m.querySelector('small').textContent = { 2: 'Matters', 1: 'Useful', '-1': 'Off', '-2': 'Wrong' }[g] ?? ''; });
      const up = () => { if (y0 === null) return; y0 = null; set(g); }; m.addEventListener('pointerup', up); m.addEventListener('pointercancel', () => { y0 = null; this.drawWeigh(); });
      m.addEventListener('keydown', (e) => { const n = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (n) { e.preventDefault(); set(this.weights[i] + n); } });
    });
  }

  /* ---- a loop ---- */
  drawLoop() {
    const { graph: g, values } = this.loop; if (this.view === 'loop') this.title(g.name, 'Gemma 3 4B, on this phone', 'here');
    const at = this.playing ?? {}, order = g.nodes;
    this.$('.loop').innerHTML = `<p class="tabs"><span>Purpose</span><b>Steps</b><span>Map</span><button type="button" class="pill main run" data-do="loop" ${at.on ? 'disabled' : ''}>${ICON.play}Run</button></p><p class="about">To answer: ${esc(values.message)}</p><ol>${order.map((n) => {
      const ways = outgoing(g, n.id), told = at.told?.[n.id]; return `<li class="${n.kind.endsWith('EVENT') ? 'end' : isStep(n.kind) ? 'step' : 'gate'}${at.id === n.id ? ' now' : ''}${at.past?.has(n.id) ? ' past' : ''}"><button type="button" data-do="step:${n.id}" ${told ? '' : 'disabled'} aria-expanded="${this.open === n.id}"><b>${esc(nameOf(n))}</b>${told ? `<span>${told.times > 1 ? `Ran ${told.times} times. ` : ''}${esc(told.answer.split('\n')[0].slice(0, 90))}</span>` : isStep(n.kind) ? `<span>${esc(n.ext.role ?? '')}</span>` : ways.length > 1 ? ways.map((w) => `<span>${esc(w.name)}: ${esc(nameOf(g.nodes.find((x) => x.id === w.targetId)))}, ${esc(sayWay(w))}</span>`).join('') : ''}</button>${this.open === n.id && told ? `<pre>${esc(told.given)}</pre>` : ''}</li>`; }).join('')}</ol>${at.ended ? `<p class="soft">${esc(at.ended)} in ${at.steps} steps. Tap a step to read what it was given.</p>` : ''}`;
  }
  async play() {
    const { graph, objective, values, answers } = this.loop, run = (this.runs = (this.runs || 0) + 1), w = walk(graph, objective, values), st = (this.playing = { on: true, past: new Set(), told: {} }); this.open = null; const tries = {}; let r = w.next(), gone = 0;
    const pause = (ms) => new Promise((ok) => setTimeout(ok, this.still ? 0 : ms));
    while (!r.done) {
      for (const h of r.value.path.slice(gone)) { st.past.add(h.from); st.id = h.to; this.drawLoop(); await pause(isStep(graph.nodes.find((n) => n.id === h.to).kind) ? 200 : 520); if (run !== this.runs) return; } gone = r.value.path.length;
      const id = r.value.node.id, k = (tries[id] = (tries[id] ?? -1) + 1), a = answers[id]; await pause(850); if (run !== this.runs) return;
      const answer = a[Math.min(k, a.length - 1)]; st.told[id] = { answer, given: `${r.value.instructions}\n\n${r.value.given}`, times: k + 1 }; r = w.next(answer);
    }
    r.value.path.slice(gone).forEach((h) => { st.past.add(h.from); st.past.add(h.to); }); Object.assign(st, { on: false, id: null, ended: r.value.ended, steps: r.value.steps }); this.drawLoop();
  }
}
