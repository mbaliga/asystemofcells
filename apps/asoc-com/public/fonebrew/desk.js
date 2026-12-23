// SPDX-License-Identifier: GPL-3.0-or-later
// One small project that every part of the page works on: the editor, the shell, Git, the boards and the agent.
import { commit, blob } from './engine/git.js';
import { compile, Trouble } from './engine/avr.js';
import { writeHex } from './engine/flash.js';
import { text, diff } from './brew.js';

export const SKETCH = 'boards/kettle_light.ino', HEX = 'boards/kettle_light.hex', CODE = 'src/shares.js', TEST = 'test/shares.test.js';
const START = {
  'README.md': '# Tea stall\n\nSplits a bill among friends, and lights a lamp\nwhen the kettle is ready.\n\nRun `npm test` before you push.\n',
  [SKETCH]: '// Blinks while the kettle is on.\nconst int ON = 700;\nconst int OFF = 700;\n\nvoid setup() {\n  pinMode(LED_BUILTIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(ON);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(OFF);\n}\n',
  [CODE]: text.code[0] + '\n',
  [TEST]: text.test[0] + '\n',
  'tools/today.py': 'import json\n\ndef total(path):\n    """What the stall took today."""\n    with open(path) as f:\n        bills = json.load(f)\n    # each bill is in whole rupees\n    return sum(b["amount"] for b in bills)\n\nprint(total("bills.json"), "rupees")\n'
};
/** Three rhythms for the lamp, to swap in with one tap. */
export const RHYTHMS = {
  steady: START[SKETCH],
  quick: START[SKETCH].replace('ON = 700', 'ON = 120').replace('OFF = 700', 'OFF = 120'),
  heartbeat: '// Two quick beats, then a rest.\nvoid setup() {\n  pinMode(LED_BUILTIN, OUTPUT);\n}\n\nvoid loop() {\n  for (int i = 0; i < 2; i++) {\n    digitalWrite(LED_BUILTIN, HIGH);\n    delay(110);\n    digitalWrite(LED_BUILTIN, LOW);\n    delay(170);\n  }\n  delay(760);\n}\n'
};
const WHO = 'You <you@phone>', T0 = 1798000000;

export class Desk extends EventTarget {
  constructor() {
    super(); this.files = { ...START }; this.saved = { ...START }; this.index = { ...START }; this.undos = {}; this.redos = {}; this.branch = 'main'; this.branches = { main: null }; this.log = []; this.pushed = null; this.builds = [];
    this.record('Split a bill, light a lamp'); this.pushed = this.head; this.results = null;
  }
  tell(what) { this.dispatchEvent(new CustomEvent('change', { detail: what })); }
  get paths() { return Object.keys(this.saved).sort(); }
  get head() { return this.branches[this.branch]; }
  get top() { return this.log.find((c) => c.id === this.head); }

  /* ---- the editor's side: what is typed, and what is saved ---- */
  type(path, value) { if (this.files[path] === value) return; const u = (this.undos[path] ??= []), now = Date.now(), last = u.at(-1); if (!last || now - last.at > 700 || Math.abs(value.length - last.len) > 12) u.push({ text: this.files[path], at: now, len: value.length }); else { last.at = now; last.len = value.length; } if (u.length > 200) u.shift(); this.redos[path] = []; this.files[path] = value; this.tell('type'); }
  undo(path) { const u = this.undos[path]?.pop(); if (!u) return; (this.redos[path] ??= []).push({ text: this.files[path], at: 0, len: 0 }); this.files[path] = u.text; this.tell('type'); }
  redo(path) { const r = this.redos[path]?.pop(); if (!r) return; (this.undos[path] ??= []).push({ text: this.files[path], at: 0, len: 0 }); this.files[path] = r.text; this.tell('type'); }
  dirty(path) { return this.files[path] !== this.saved[path]; }
  save(path) { if (!this.dirty(path)) return; this.saved[path] = this.files[path]; this.tell('save'); }
  /** Something other than the editor wrote this file: the shell, the agent, a compiler. */
  write(path, value) { if (this.saved[path] === value && this.files[path] === value) return; if (path in this.files && this.files[path] !== value) (this.undos[path] ??= []).push({ text: this.files[path], at: 0, len: 0 }); this.files[path] = value; this.saved[path] = value; this.tell('save'); }
  remove(path) { delete this.files[path]; delete this.saved[path]; this.tell('save'); }

  /* ---- Git ---- */
  get tree() { return this.top?.files ?? {}; }
  get changes() {
    const out = { staged: [], loose: [] }, all = new Set([...Object.keys(this.tree), ...Object.keys(this.index), ...Object.keys(this.saved)]);
    for (const p of [...all].sort()) { if (this.index[p] !== this.tree[p]) out.staged.push({ path: p, act: !(p in this.tree) ? 'new' : !(p in this.index) ? 'gone' : 'changed' }); if (this.saved[p] !== this.index[p]) out.loose.push({ path: p, act: !(p in this.index) ? 'new' : !(p in this.saved) ? 'gone' : 'changed' }); }
    return out;
  }
  between(path, staged) { const a = (staged ? this.tree : this.index)[path] ?? '', b = (staged ? this.index : this.saved)[path] ?? ''; return diff(a.replace(/\n$/, ''), b.replace(/\n$/, '')); }
  put(path) { if (path in this.saved) this.index[path] = this.saved[path]; else delete this.index[path]; this.tell('git'); }
  putAll() { this.index = { ...this.saved }; this.tell('git'); }
  leave(path) { if (path in this.tree) this.index[path] = this.tree[path]; else delete this.index[path]; this.tell('git'); }
  discard(path) { if (path in this.index) { this.files[path] = this.saved[path] = this.index[path]; } else { delete this.files[path]; delete this.saved[path]; } this.tell('save'); }
  record(message) {
    const files = { ...this.index }, parent = this.head, when = T0 + this.log.length * 60, id = commit({ files, parent, who: WHO, when, message });
    this.log.unshift({ id, parent, message, when, files, branch: this.branch }); this.branches[this.branch] = id; this.tell('commit'); return id;
  }
  switch(name, make) { if (make) { if (this.branches[name]) return `fatal: a branch named '${name}' already exists`; this.branches[name] = this.head; } else if (!this.branches[name]) return `fatal: invalid reference: ${name}`; const c = this.changes; if (!make && this.branches[name] !== this.head && (c.staged.length || c.loose.length)) return 'error: commit or discard your changes before you switch'; this.branch = name; if (!make) { this.index = { ...this.tree }; this.saved = { ...this.tree }; this.files = { ...this.tree }; } this.tell('git'); }
  /** The commits you can reach from where you stand, newest first. */
  get history() { const out = []; for (let id = this.head; id;) { const c = this.log.find((x) => x.id === id); if (!c) break; out.push(c); id = c.parent; } return out; }
  get ahead() { return this.history.findIndex((c) => c.id === this.pushed) >= 0 ? this.history.findIndex((c) => c.id === this.pushed) : this.history.length; }
  push() { if (this.pushed === this.head) return false; this.pushed = this.head; this.tell('push'); return true; }

  /* ---- what a file is worth ---- */
  /** Runs the project's own tests on whatever is saved, in a worker so that a loop without an end can't stop the page. */
  async test(from = this.saved) {
    const r = await trial(from[CODE] ?? '', from[TEST] ?? ''); if (from === this.saved) { this.results = r; this.tell('tested'); } return r;
  }
  build() { try { const bytes = compile(this.saved[SKETCH]); return { ok: true, bytes, hex: writeHex(bytes) }; } catch (e) { if (!(e instanceof Trouble)) throw e; return { ok: false, line: e.line, says: e.message }; } }
  blob(path) { return blob(this.saved[path]); }
}

const HARNESS = `const say=(v)=>{try{return JSON.stringify(v)}catch{return String(v)}};const need=(ok,m)=>{if(!ok)throw new Error(m)};
const expect=(got)=>({toBe:(v)=>need(Object.is(got,v),'expected '+say(v)+', got '+say(got)),toEqual:(v)=>need(say(got)===say(v),'expected '+say(v)+', got '+say(got)),toBeGreaterThan:(v)=>need(got>v,'expected more than '+v+', got '+say(got)),toBeLessThan:(v)=>need(got<v,'expected less than '+v+', got '+say(got))});
const sum=(a)=>a.reduce((x,y)=>x+y,0);const out=[];const test=(name,run)=>{try{run();out.push({name,ok:true})}catch(e){out.push({name,ok:false,says:e.message})}};`;
export const strip = (s) => s.replace(/^\s*export\s+(default\s+)?/gm, '').replace(/^\s*import\s[^\n]*$/gm, '');
function shape(out, pays) { const bad = out.filter((t) => !t.ok); return { ok: !bad.length && out.length > 0, bad, total: out.length, out, pays }; }
const broken = (says) => ({ ok: false, broken: true, bad: [{ name: CODE, says }], total: 0, out: [], pays: null });
async function trial(code, test) {
  const body = `${HARNESS}\n${strip(code)}\n;${strip(test)}\n;let pays=null;try{pays=shares(1000,3)}catch{}`;
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined') { try { const r = new Function(`${body}\nreturn {out,pays}`)(); return shape(r.out, r.pays); } catch (e) { return broken(e.message); } }
  const url = URL.createObjectURL(new Blob([`self.onmessage=()=>{try{const r=new Function(${JSON.stringify(`${body}\nreturn {out,pays}`)})();postMessage(JSON.parse(JSON.stringify(r)))}catch(e){postMessage({broken:e.message})}}`], { type: 'text/javascript' }));
  try {
    const w = new Worker(url); return await new Promise((ok) => { const t = setTimeout(() => { w.terminate(); ok(broken('This never ends. Stopped after a second.')); }, 1200); w.onmessage = (e) => { clearTimeout(t); w.terminate(); ok(e.data.broken !== undefined ? broken(e.data.broken) : shape(e.data.out, e.data.pays)); }; w.onerror = (e) => { clearTimeout(t); w.terminate(); e.preventDefault?.(); ok(broken(e.message || 'It could not start.')); }; w.postMessage(0); });
  } finally { URL.revokeObjectURL(url); }
}
