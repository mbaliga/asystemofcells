// SPDX-License-Identifier: GPL-3.0-or-later
// A small shell over the project on this page. Every command here does what it says to the same files the editor holds.
import { find } from './engine/find.js';
import { diff } from './brew.js';
import { SKETCH, HEX } from './desk.js';

const HELP = 'ls  cd  pwd  cat  head  wc  sort  echo  grep  find  touch  rm\ngit status, diff, add, commit, log, branch, switch, push\nnpm test\n/flipper  /phone  /clear';
const wordsOf = (s) => [...s.matchAll(/"((?:[^"\\]|\\.)*)"|'([^']*)'|(\||>>|>)|([^\s|>"']+)/g)].map((m) => ({ t: m[1] ?? m[2] ?? m[3] ?? m[4], op: !!m[3] }));
const GADGET = { device_info: 'hardware_model                : Flipper Zero\nhardware_uid                  : TEST_SERIAL_NOT_REAL\nhardware_target               : 7\nfirmware_version              : 1.5.1\nfirmware_target               : 7\nfirmware_api_major            : 88\nfirmware_api_minor            : 2', help: 'Commands this page answers:\ndevice_info   led   vibro   help' };

export class Shell extends EventTarget {
  constructor(desk) { super(); this.desk = desk; this.cwd = ''; this.lines = []; this.past = []; this.on = 'phone'; this.gadget = { r: 0, g: 0, b: 0, buzz: false }; }
  get prompt() { return this.on === 'flipper' ? '>:' : `~/tea-stall${this.cwd ? '/' + this.cwd : ''} $`; }
  tell() { this.dispatchEvent(new Event('change')); }
  say(text, kind = '') { if (text) this.lines.push({ text: String(text).replace(/\n$/, ''), kind }); if (this.lines.length > 120) this.lines.splice(0, this.lines.length - 120); }
  real(p = '') { const out = p.startsWith('/') || p.startsWith('~') ? [] : this.cwd.split('/').filter(Boolean); for (const s of p.replace(/^~(\/tea-stall)?/, '').split('/')) if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); return out.join('/'); }
  isDir(p) { return p === '' || this.desk.paths.some((f) => f.startsWith(p + '/')); }
  async run(line) {
    line = line.trim(); this.say(`${this.prompt} ${line}`, 'in'); if (!line) return this.tell(); this.past.push(line);
    try {
      if (line[0] === '/') { this.slash(line); return this.tell(); } if (this.on === 'flipper') { this.toGadget(line); return this.tell(); }
      const w = wordsOf(line), cut = w.findIndex((x) => x.op && x.t !== '|'), to = cut >= 0 ? { more: w[cut].t === '>>', path: this.real(w[cut + 1]?.t ?? '') } : null; let input = null, part = [], parts = []; for (const x of cut >= 0 ? w.slice(0, cut) : w) if (x.op) { parts.push(part); part = []; } else part.push(x.t); parts.push(part);
      for (const [name, ...args] of parts) input = await this.one(name, args, input);
      if (to) { if (!to.path) throw new Error('sh: no file named after >'); this.desk.write(to.path, (to.more ? this.desk.saved[to.path] ?? '' : '') + (input ?? '').replace(/\n?$/, '\n')); } else this.say(input);
    } catch (e) { this.say(e.message, 'bad'); }
    this.tell();
  }
  slash(line) {
    const c = line.slice(1).split(/\s+/)[0]; if (c === 'clear') this.lines = []; else if (c === 'flipper') { if (this.on !== 'flipper') { this.on = 'flipper'; this.say('Connected over the cable. Type /phone to come back.', 'note'); } } else if (c === 'phone') { this.on = 'phone'; this.say('This phone.', 'note'); } else if (['ctrlc', 'ctrld', 'ctrlz'].includes(c)) this.say('Nothing is running.', 'note'); else throw new Error('Not a command here. Try /clear, /flipper or /phone.');
  }
  toGadget(line) {
    const [c, ...a] = line.split(/\s+/); if (GADGET[c]) return this.say(GADGET[c]);
    if (c === 'led' || c === '!') { const v = Math.min(255, Math.max(0, Number(a[1]))); if (!'rgb'.includes(a[0] ?? '-') || a.length < 2 || Number.isNaN(v)) return this.say('Usage: led <r|g|b> <0-255>'); this.gadget[a[0]] = v; return; }
    if (c === 'vibro') { if (!['0', '1'].includes(a[0])) return this.say('Usage: vibro <0|1>'); this.gadget.buzz = a[0] === '1'; return; }
    this.say(`This page’s stand-in doesn’t know “${c}”. Try help.`);
  }
  file(p) { const f = this.real(p); if (f in this.desk.saved) return this.desk.saved[f]; throw new Error(this.isDir(f) ? `${p}: is a folder` : `${p}: no such file`); }
  async one(name, args, input) {
    const d = this.desk, flags = args.filter((a) => /^-[a-z]+$/i.test(a)).join('').replace(/-/g, ''), rest = args.filter((a) => !/^-[a-z]+$/i.test(a)), read = (p) => (p === undefined ? input ?? '' : this.file(p));
    switch (name) {
      case 'help': return HELP; case 'pwd': return '~/tea-stall' + (this.cwd ? '/' + this.cwd : ''); case 'clear': this.lines = []; return; case 'echo': return rest.join(' '); case 'whoami': return 'you';
      case 'cd': { const p = this.real(rest[0] ?? '~'); if (!this.isDir(p)) throw new Error(`cd: ${rest[0]}: no such folder`); this.cwd = p; return; }
      case 'ls': { const p = this.real(rest[0] ?? ''); if (p in d.saved) return p; if (!this.isDir(p)) throw new Error(`ls: ${rest[0]}: no such file or folder`); const at = p ? p + '/' : '', seen = new Set(d.paths.filter((f) => f.startsWith(at)).map((f) => { const r = f.slice(at.length), i = r.indexOf('/'); return i < 0 ? r : r.slice(0, i + 1); })); return [...seen].join(flags.includes('l') || flags.includes('1') ? '\n' : '  '); }
      case 'cat': return rest.length ? rest.map((p) => read(p)).join('') : input; case 'head': { const i = args.indexOf('-n'), n = i >= 0 ? Number(args[i + 1]) : 10; return read(rest.filter((x) => i < 0 || x !== args[i + 1])[0]).split('\n').slice(0, n).join('\n'); }
      case 'wc': { const t = read(rest[0]).replace(/\n$/, ''), l = t ? t.split('\n').length : 0; return flags === 'l' ? `${l}${rest[0] ? ' ' + rest[0] : ''}` : `${l} ${t.split(/\s+/).filter(Boolean).length} ${t.length + 1}${rest[0] ? ' ' + rest[0] : ''}`; }
      case 'sort': return read(rest[0]).replace(/\n$/, '').split('\n').sort().join('\n');
      case 'grep': { const [q, p] = rest; if (!q) throw new Error('usage: grep [-rin] words [file]'); let rx; try { rx = new RegExp(q, flags.includes('i') ? 'i' : ''); } catch { rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.includes('i') ? 'i' : ''); } const pick = (t, f) => t.split('\n').map((l, n) => (rx.test(l) ? `${f ? f + ':' : ''}${flags.includes('n') ? n + 1 + ':' : ''}${l}` : null)).filter((l) => l !== null); const r = p === undefined ? '' : this.real(p); if (p === undefined && input !== null) return pick(input).join('\n'); if (r in d.saved) return pick(d.saved[r]).join('\n'); return d.paths.filter((f) => !f.endsWith('.hex') && (!r || f.startsWith(r + '/'))).flatMap((f) => pick(d.saved[f], f)).join('\n'); }
      case 'find': return rest[0] && rest[0] !== '.' ? find(d.saved, rest[0]).names.map((n) => n.path).join('\n') : d.paths.map((p) => './' + p).join('\n');
      case 'touch': rest.forEach((p) => { const f = this.real(p); if (!(f in d.saved)) d.write(f, ''); }); return; case 'rm': rest.forEach((p) => { this.file(p); d.remove(this.real(p)); }); return;
      case 'npm': { if (args[0] !== 'test' && args.join(' ') !== 'run test') throw new Error('This project has one script: npm test'); const r = await d.test(); return (r.broken ? `FAILED  ${r.bad[0].says}` : r.out.map((t) => `${t.ok ? 'ok      ' : 'FAILED  '}${t.name}${t.ok ? '' : `\n        ${t.says}`}`).join('\n') + `\n${r.total - r.bad.length} of ${r.total} passed`); }
      case 'arduino-cli': { if (args[0] !== 'compile') throw new Error('usage: arduino-cli compile'); const b = d.build(); if (!b.ok) throw new Error(`${SKETCH}:${b.line}: error: ${b.says}`); d.write(HEX, b.hex); return `Sketch uses ${b.bytes.length} bytes. Wrote ${HEX}`; }
      case 'git': return this.git(args); default: throw new Error(`${name}: not found. Try help.`);
    }
  }
  git([c, ...a]) {
    const d = this.desk, ch = d.changes, mark = { new: 'A', gone: 'D', changed: 'M' };
    switch (c) {
      case 'status': return [`On ${d.branch}${d.ahead ? `, ${d.ahead} to push` : ''}`, ...ch.staged.map((x) => `${mark[x.act]}  ${x.path}`), ...ch.loose.map((x) => ` ${x.act === 'new' ? '?' : mark[x.act]} ${x.path}`), ...(ch.staged.length || ch.loose.length ? [] : ['Nothing to commit'])].join('\n');
      case 'diff': { const s = a.includes('--staged') || a.includes('--cached'); return (s ? ch.staged : ch.loose).map((x) => `${x.path}\n${d.between(x.path, s)}`).join('\n') || ''; }
      case 'add': { if (!a.length) throw new Error('Nothing named. Try git add .'); if (a[0] === '.' || a[0] === '-A') d.putAll(); else a.forEach((p) => { const f = this.real(p); if (!(f in d.saved) && !(f in d.index)) throw new Error(`fatal: '${p}' did not match any files`); d.put(f); }); return; }
      case 'commit': { const all = a.some((x) => /^-a?m?$/.test(x) && x.includes('a')); if (all) Object.keys(d.index).forEach((p) => d.put(p)); const i = a.findIndex((x) => /^-a?m$/.test(x)), m = i >= 0 ? a[i + 1] : null; if (!m) throw new Error('Say what it is for: git commit -m "words"'); if (!d.changes.staged.length) throw new Error('Nothing is put in for this commit. Try git add .'); const n = d.changes.staged.length, id = d.record(m); return `[${d.branch} ${id.slice(0, 7)}] ${m}\n ${n} file${n > 1 ? 's' : ''} changed`; }
      case 'log': return d.history.map((x) => `${x.id.slice(0, 7)} ${x.message}`).join('\n'); case 'branch': if (a[0]) { d.branches[a[0]] ??= d.head; d.tell('git'); return; } return Object.keys(d.branches).map((b) => `${b === d.branch ? '*' : ' '} ${b}`).join('\n');
      case 'switch': case 'checkout': { const make = a.includes('-c') || a.includes('-b'), n = a.find((x) => x[0] !== '-'); if (!n) throw new Error('Which branch?'); const e = d.switch(n, make); if (e) throw new Error(e); return `Switched to ${make ? 'a new branch ' : ''}${n}`; }
      case 'push': return d.push() ? `Pushed ${d.head.slice(0, 7)} to origin/${d.branch}` : 'Everything up to date'; default: throw new Error(`git: '${c ?? ''}' isn’t one this page knows. Try status, diff, add, commit, log, branch, switch or push.`);
    }
  }
}
export { diff };
