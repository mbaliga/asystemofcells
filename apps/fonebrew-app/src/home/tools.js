// SPDX-License-Identifier: GPL-3.0-or-later
// The app's working screens over the project on this page: files and search, the editor, the terminal, Git, hardware, builds.
// Words and order follow DevelopRoom, ProjectScreen, EditorScreen, TerminalScreen and UsbFlashPanel.
import { paint, languageOf } from './engine/lex.js';
import { find } from './engine/find.js';
import { flash, Bootloader, PARTS } from './engine/flash.js';
import { Chip } from './engine/avr.js';
import { SKETCH, HEX, CODE, RHYTHMS } from './desk.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (t, a, c = '', more = '') => `<button type="button" class="pill ${c}" data-w="${a}" ${more}>${t}</button>`;
const lines = (d) => d.split('\n').map((l) => `<span class="${l[0] === '+' ? 'in' : l[0] === '-' ? 'out' : ''}">${esc(l) || ' '}</span>`).join('');
const svg = (d, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const UNDO = svg('<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>'), REDO = svg('<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>'), BACK = svg('<path d="M15 5l-7 7 7 7"/>', 22), FIND = svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', 18);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** Text you can edit, colored as you type. The colors sit under the letters you move through. */
export class Editor {
  constructor(el, desk, path) {
    this.el = el; this.desk = desk; el.classList.add('ed'); el.innerHTML = '<div class="gut" aria-hidden="true"></div><div class="src"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off"></textarea></div>';
    this.t = el.querySelector('textarea'); this.p = el.querySelector('pre'); this.g = el.querySelector('.gut'); this.open(path);
    this.t.addEventListener('input', () => { desk.type(this.path, this.t.value); });
    this.t.addEventListener('keydown', (e) => this.key(e)); desk.addEventListener('change', () => this.draw());
  }
  open(path, line) { this.path = path; this.marks = null; this.was = null; this.t.setAttribute('aria-label', path); this.draw(); this.el.scrollTo?.(0, line ? Math.max(0, (line - 4) * 20) : 0); if (line) { this.hit = line; this.draw(true); setTimeout(() => { this.hit = null; this.draw(true); }, 1600); } }
  key(e) {
    const t = this.t, put = (s, back = 0) => { e.preventDefault(); if (!document.execCommand?.('insertText', false, s)) { t.setRangeText(s, t.selectionStart, t.selectionEnd, 'end'); this.desk.type(this.path, t.value); } if (back) t.selectionStart = t.selectionEnd = t.selectionStart - back; }, mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); this.desk.save(this.path); } else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); this.desk[e.shiftKey ? 'redo' : 'undo'](this.path); } else if (e.key === 'Escape') t.blur();
    else if (e.key === 'Tab' && !e.shiftKey && this.typed) put('  '); else if (e.key === 'Enter') { const b = t.value.slice(0, t.selectionStart).split('\n').at(-1), pad = b.match(/^\s*/)[0]; put('\n' + pad + (/[{([:]\s*$/.test(b) ? (languageOf(this.path)?.id === 'python' ? '    ' : '  ') : '')); }
    this.typed = e.key !== 'Tab' && e.key !== 'Escape';
  }
  draw(force) {
    const v = this.desk.files[this.path] ?? ''; if (!force && v === this.was) return; this.was = v; if (this.t.value !== v) this.t.value = v; this.p.innerHTML = paint(v, this.path) + '\n ';
    const n = v.split('\n').length; this.g.innerHTML = Array.from({ length: n }, (_, i) => `<span class="${this.marks?.[i + 1] ? 'wrong' : this.hit === i + 1 ? 'hit' : ''}">${i + 1}</span>`).join('');
  }
  mark(m) { if (JSON.stringify(m) === JSON.stringify(this.marks)) return; this.marks = m; this.draw(true); }
}

/** What the shell has said, and a line to type the next command on. */
export class Term {
  constructor(el, shell) {
    this.el = el; this.shell = shell; el.classList.add('term'); el.innerHTML = '<div class="out" role="log" aria-label="Terminal"></div><form class="cmd"><label></label><input aria-label="Command" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></form>';
    this.o = el.querySelector('.out'); this.i = el.querySelector('input'); this.at = null;
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); const v = this.i.value; this.i.value = ''; this.at = null; shell.run(v); });
    this.i.addEventListener('keydown', (e) => { const p = shell.past; if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' || !p.length) return; e.preventDefault(); this.at = Math.max(0, Math.min(p.length, (this.at ?? p.length) + (e.key === 'ArrowUp' ? -1 : 1))); this.i.value = p[this.at] ?? ''; });
    el.addEventListener('click', (e) => { if (!e.target.closest('input') && !String(getSelection?.() ?? '')) this.i.focus({ preventScroll: true }); }); shell.addEventListener('change', () => this.draw()); this.draw();
  }
  draw() { this.o.innerHTML = this.shell.lines.map((l) => `<p class="${l.kind}">${esc(l.text)}</p>`).join(''); this.el.querySelector('label').textContent = this.shell.prompt; this.o.scrollTop = this.o.scrollHeight; }
}

/** The board on the page's table: its boot program, its memory, and the chip that runs what is in it. */
export class Board {
  constructor() { this.boot = new Bootloader(); this.chip = null; this.lit = false; this.clock = 0; this.boot.onrun = (f) => { this.chip = new Chip(f.slice()); this.clock = 0; }; }
  /** Runs the chip up to now, and says whether the lamp changed. */
  step(dt) { if (!this.chip) return false; this.clock += Math.min(dt, .1); this.chip.run(this.clock * 16e6); const was = this.lit; this.lit = this.chip.lit; return was !== this.lit; }
}

const CHOICES = [['pi', 'Raspberry Pi'], ['arduino', 'Arduino through a Pi'], ['esp', 'ESP board'], ['usb', 'This phone’s USB']];
export class Tools {
  /** views: the places on the phone it may draw in, by name. go(view) shows another one. */
  constructor(views, desk, shell, board, go) {
    Object.assign(this, { v: views, desk, shell, board, go }); this.tab = 'changes'; this.open = null; this.mode = 'usb'; this.msg = ''; this.told = ''; this.steps = []; this.esp = ['192.168.1.40', '~/lamp/build/lamp.bin']; this.fields = ['arduino:avr:uno', '/dev/ttyACM0', '~/tea-stall/boards']; this.q = '';
    views.edit.innerHTML = '<div class="code"></div>'; this.editor = new Editor(views.edit.firstChild, desk, CODE); this.term = new Term(views.term, shell);
    views.files.innerHTML = `<p class="hint"></p><p class="tools">${btn('Fetch', 'fetch', 'slim')}${btn('Pull', 'pull', 'slim')}${btn('Push', 'push', 'slim')}</p><label class="find">${FIND}<input type="search" aria-label="Find a file, or words inside one" placeholder="Find a file, or words inside one" autocapitalize="off" autocomplete="off" spellcheck="false"></label><div class="found"></div>`;
    this.box = views.files.querySelector('input'); this.box.addEventListener('input', () => { this.q = this.box.value; this.files(); });
    for (const el of Object.values(views)) el.addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) this.act(...b.dataset.w.split(':')); });
    views.git.addEventListener('input', (e) => { if (e.target.matches('.msgbox')) { this.msg = e.target.value; const c = views.git.querySelector('[data-w=commit]'); if (c) c.disabled = !this.msg.trim() || !this.desk.changes.staged.length; } }); views.hard.addEventListener('input', (e) => { const i = e.target.dataset.f; if (i !== undefined) (this.mode === 'esp' ? this.esp : this.fields)[i] = e.target.value; });
    desk.addEventListener('change', (e) => { if (e.detail !== 'type') { this.files(); this.git(); this.hard(); this.builds(); } if (e.detail === 'push') this.make(); }); this.draw();
  }
  draw() { this.files(); this.git(); this.hard(); this.builds(); }
  say(t) { this.note = t; this.files(); clearTimeout(this.nt); this.nt = setTimeout(() => { this.note = ''; this.files(); }, 2600); }
  get hint() { const d = this.desk, c = d.changes, n = c.staged.length + c.loose.length; return `On ${d.branch}${d.ahead ? `, ${d.ahead} to push` : ''}${n ? ', changes not committed' : ''}.`; }

  /* ---- the project ---- */
  files() {
    const d = this.desk, v = this.v.files; v.querySelector('.hint').textContent = this.note || this.hint; if (this.box.value !== this.q) this.box.value = this.q; const F = v.querySelector('.found'), c = new Set([...d.changes.staged, ...d.changes.loose].map((x) => x.path));
    if (this.q.trim()) {
      const r = find(d.saved, this.q); this.found = r; const strong = (p, at) => `<span>${[...p].map((ch, i) => (at.includes(i) ? `<b>${esc(ch)}</b>` : esc(ch))).join('').replaceAll('</b><b>', '')}</span>`;
      F.innerHTML = (r.names.length ? `<h4>Files</h4><ul>${r.names.map((n) => `<li><button type="button" data-w="open:${esc(n.path)}">${strong(n.path, n.at)}</button></li>`).join('')}</ul>` : '') + r.lines.map((f) => `<h4>${esc(f.path)}</h4><ul class="hits">${f.hits.map((h) => `<li><button type="button" data-w="open:${esc(f.path)}:${h.line}"><i>${h.line}</i><span>${esc(h.text.slice(0, h.at).trimStart())}<mark>${esc(h.text.slice(h.at, h.at + h.len))}</mark>${esc(h.text.slice(h.at + h.len))}</span></button></li>`).join('')}</ul>`).join('') || '<p class="soft">Nothing in this project says that.</p>'; return;
    }
    let last = ''; F.innerHTML = `<ul class="tree">${d.paths.map((p) => { const i = p.lastIndexOf('/'), dir = i < 0 ? '' : p.slice(0, i), head = dir && dir !== last ? `<li class="dir">${esc(dir)}</li>` : ''; last = dir; return `${head}<li class="${dir ? 'deep' : ''}"><button type="button" data-w="open:${esc(p)}">${esc(p.slice(i + 1))}${c.has(p) ? '<em>changed</em>' : ''}</button></li>`; }).join('')}</ul>`;
  }
  /* ---- Git ---- */
  git() {
    const d = this.desk, c = d.changes, v = this.v.git, act = { new: 'new', gone: 'gone', changed: '' };
    const row = (x, staged) => `<li><button type="button" class="nm" data-w="see:${esc(x.path)}:${staged ? 1 : ''}" aria-expanded="${this.open === x.path + staged}">${esc(x.path)}${act[x.act] ? `<em>${act[x.act]}</em>` : ''}</button>${staged ? btn('Leave out', 'leave:' + esc(x.path), 'bare slim') : btn('Put in', 'put:' + esc(x.path), 'bare slim')}${this.open === x.path + staged ? `<pre>${lines(d.between(x.path, staged))}</pre>${staged ? '' : btn('Discard', 'discard:' + esc(x.path), 'bare slim')}` : ''}</li>`;
    const n = c.staged.length, tabs = `<p class="tabs">${[['changes', 'Changes'], ['branches', 'Branches']].map(([k, t]) => (this.tab === k ? `<b>${t}</b>` : `<button type="button" data-w="tab:${k}">${t}</button>`)).join('')}</p>`;
    v.innerHTML = `<p class="hint">${this.hint}</p>${tabs}` + (this.tab === 'changes' ? `${n ? `<h4>Goes into the next commit</h4><ul class="ch">${c.staged.map((x) => row(x, true)).join('')}</ul>` : ''}${c.loose.length ? `<h4>Changed${c.loose.length > 1 ? btn('Put all in', 'all', 'bare slim') : ''}</h4><ul class="ch">${c.loose.map((x) => row(x, false)).join('')}</ul>` : ''}${n ? `<input class="msgbox" aria-label="Commit message" placeholder="Commit message" value="${esc(this.msg)}"><p class="two">${btn(`Commit ${n} file${n > 1 ? 's' : ''}`, 'commit', 'main', this.msg.trim() ? '' : 'disabled')}</p>` : ''}${!n && !c.loose.length ? `<p class="soft">Nothing has changed since the last commit.</p>${d.ahead ? `<p class="two">${btn(`Push ${d.ahead}`, 'push', 'main')}</p>` : ''}` : ''}`
      : `<ul class="ch">${Object.keys(d.branches).map((b) => `<li><button type="button" class="nm" data-w="switch:${esc(b)}">${b === d.branch ? `<b>${esc(b)}</b><em>here</em>` : esc(b)}</button></li>`).join('')}</ul>${d.branches.lamp ? '' : `<p>${btn('New branch “lamp”', 'fork', 'slim')}</p>`}`) + `<h4>History</h4><ol class="hist">${d.history.slice(0, 5).map((h) => `<li><code>${h.id.slice(0, 7)}</code>${esc(h.message)}</li>`).join('')}</ol>`;
  }
  /* ---- boards ---- */
  hard() {
    const v = this.v.hard, has = HEX in this.desk.saved, size = has ? (this.desk.saved[HEX].match(/^:(..)/gm) ?? []).reduce((n, l) => n + parseInt(l.slice(1), 16), 0) : 0, field = (l, i, val) => `<label class="fld"><span>${l}</span><input data-f="${i}" value="${esc(val)}" autocapitalize="off" spellcheck="false"></label>`, off = this.busy ? 'disabled' : '';
    const body = { pi: `<p>${btn('Open the terminal', 'term')}</p>`, arduino: field('Board, as arduino-cli names it', 0, this.fields[0]) + field('Port on that machine', 1, this.fields[1]) + field('Where the sketch is on that machine', 2, this.fields[2]) + `<p class="tools">${btn('List boards', 'list', 'slim', off)}${btn('Compile', 'compile', 'slim', off)}${btn('Compile and upload', 'upload', 'slim main', off)}</p>`,
      esp: field('Address of the ESP board', 0, this.esp[0]) + field('Where the .bin file is on that machine', 1, this.esp[1]) + `<p>${btn(this.busy ? 'Writing' : 'Write it over the network', 'esp', 'main', off)}</p>`,
      usb: `<h4>The file</h4>${has ? `<p class="pick"><b>kettle_light.hex</b><span>${size} bytes</span></p>` : '<p class="soft">No .hex file in this project yet. A Pi or your Git host builds one from the sketch.</p>'}${has ? '' : `<p>${btn('Have a Pi compile it', 'mode:arduino', 'slim')}</p>`}<h4>What is the file built for?</h4><p class="tools seg">${['Uno R3', 'Nano', 'Mega'].map((n, i) => btn(n, 'for:' + i, 'slim' + ((this.kind ?? 0) === i ? ' on' : ''))).join('')}</p><p>${btn(this.busy ? 'Writing' : 'Write to the board', 'write', 'main', has && !this.busy && !(this.kind > 0) ? '' : 'disabled')}</p>${this.kind === 1 ? '<p class="soft">Most Nano clones carry a CH340 for their USB, and this app has no driver for one. Nothing would be written.</p>' : this.kind === 2 ? '<p class="soft">A Mega takes files in a way Fonebrew can’t send (STK500 v2). Nothing would be written.</p>' : ''}` }[this.mode];
    v.innerHTML = `<p class="tools seg">${CHOICES.map(([k, t]) => btn(t, 'mode:' + k, 'slim' + (this.mode === k ? ' on' : ''))).join('')}</p><p class="soft">${this.mode === 'usb' ? 'On this phone. Flashes a board plugged into it, with no network.' : 'Over SSH, on the machine you picked. Your sign-in stays encrypted on this phone.'}</p>${body}${this.steps.length ? `<ol class="steps">${this.steps.map((s, i) => `<li class="${s.bad ? 'bad' : i < this.steps.length - 1 || s.done ? 'past' : 'now'}">${esc(s.t)}${s.p !== undefined && !s.done ? `<i style="--p:${s.p}"></i>` : ''}</li>`).join('')}</ol>` : ''}${this.told ? `<pre class="told">${esc(this.told)}</pre>` : ''}`;
  }
  async write(slow = 1) {
    if (this.busy || !(HEX in this.desk.saved)) return; this.busy = true; this.steps = []; this.told = ''; const hex = this.desk.saved[HEX]; let n = 0; const total = Math.max(1, Math.ceil((hex.length - 12) / 330)), p = slow ? 520 : 0;
    try { await flash(this.board.boot, hex, { expected: PARTS[0], wait: () => wait(0), say: async (t) => { this.steps.push({ t, done: t.startsWith('Done'), p: t.startsWith('Writing') ? 0 : undefined }); this.hard(); this.on?.('step', t); await wait(t.startsWith('Done') ? 0 : p); }, seen: async () => { n++; this.steps.at(-1).p = Math.min(1, n / total); this.hard(); await wait(p); } }); } catch (e) { this.steps.push({ t: e.message, bad: true }); }
    this.busy = false; this.hard(); this.on?.('flashed');
  }
  async pi(what) {
    if (this.busy) return; this.busy = true; this.steps = []; this.told = what === 'list' ? '$ arduino-cli board list' : `$ arduino-cli compile --fqbn ${this.fields[0]}`; this.hard(); await wait(650); let ok = true;
    if (what === 'list') this.told += `\nPort          Board        FQBN\n${this.fields[1]}  Arduino Uno  arduino:avr:uno`;
    else { const b = this.desk.build(); ok = b.ok; if (ok) { this.desk.write(HEX, b.hex); this.told += `\nSketch uses ${b.bytes.length} bytes.`; } else this.told += `\n${SKETCH}:${b.line}: error: ${b.says}\n\nIt did not compile`; }
    this.busy = false; this.hard(); if (what === 'upload' && ok) { const t = this.told; await this.write(0); this.steps = []; this.told = `${t}\n$ arduino-cli upload -p ${this.fields[1]}\nUploaded`; this.hard(); } if (what !== 'list') this.on?.(ok ? 'compiled' : 'wrong');
  }
  /** Swaps the lamp's rhythm, builds it and puts it on the board, as fast as the board will take it. */
  async beat(name) { this.desk.write(SKETCH, RHYTHMS[name]); const b = this.desk.build(); if (b.ok) this.desk.write(HEX, b.hex); await this.write(); }

  /* ---- builds ---- */
  make() { const h = this.desk.history[0]; if (!h || this.desk.builds.some((b) => b.id === h.id)) return; const b = { id: h.id, message: h.message, state: 'building' }; this.desk.builds.unshift(b); this.builds(); setTimeout(() => { b.state = 'built'; this.builds(); this.on?.('built', b); }, 1500); }
  builds() {
    const B = this.desk.builds; this.v.ship.innerHTML = `<p class="hint">What your Git host has built, ready to install on this phone.</p>${B.length ? '' : '<p class="soft">None yet. Push a commit and it shows up here.</p>'}<ul class="bl">${B.slice(0, 3).map((b, i) => `<li><b>${esc(b.message)}</b><span><code>${b.id.slice(0, 7)}</code>, release, 6 MB</span>${b.state === 'building' ? '<span>Building</span><i class="prog"></i>' : `<span class="good">Checks: success. 2 passed, 0 failed</span>${b.state === 'built' ? `<p>${btn('Install', 'install:' + i, i ? '' : 'main')}</p>` : b.state === 'installed' ? '<span class="good">Installed on this phone</span>' : `<i class="prog" style="--p:${b.p}"></i>`}`}</li>`).join('')}</ul>`;
  }
  async install(i) { const b = this.desk.builds[i]; b.state = 'going'; for (b.p = 0; b.p < 1; b.p = Math.min(1, b.p + .2)) { this.builds(); await wait(170); } b.state = 'installed'; this.builds(); this.on?.('installed', b); }

  act(a, x, y) {
    const d = this.desk; ({
      open: () => { this.editor.open(x, Number(y) || 0); this.go('edit'); }, fetch: () => this.say('Nothing new on the server.'), pull: () => this.say('You have everything already.'), push: () => { this.say(d.push() ? 'Pushed.' : 'There is nothing to push.'); }, tab: () => { this.tab = x; this.git(); }, see: () => { const k = x + (y === '1'); this.open = this.open === k ? null : k; this.git(); }, put: () => { d.put(x); this.guess(); }, all: () => { d.putAll(); this.guess(); }, leave: () => d.leave(x), discard: () => d.discard(x),
      commit: () => { if (this.msg.trim()) { const m = this.msg.trim(); this.msg = ''; d.record(m); } }, switch: () => { const e = d.switch(x); if (e) this.note = e; this.git(); }, fork: () => { d.switch('lamp', true); this.on?.('fork'); }, mode: () => { this.mode = x; this.told = ''; this.steps = []; this.hard(); this.on?.('mode', x); }, for: () => { this.kind = Number(x); this.hard(); }, write: () => this.write(), list: () => this.pi('list'), compile: () => this.pi('compile'), upload: () => this.pi('upload'), term: () => this.go('term'),
      esp: async () => { this.busy = true; this.steps = []; this.told = `$ espota.py -i ${this.esp[0]} -f ${this.esp[1]}`; this.hard(); await wait(1300); this.busy = false; this.told += '\nUploaded'; this.hard(); }, install: () => this.install(Number(x))
    })[a]?.();
  }
  guess() { this.git(); }
}
export { UNDO, REDO, BACK };
