// SPDX-License-Identifier: GPL-3.0-or-later
// One small job for the agent, steered by whoever is on the page. The model's words are written ahead. The code, the
// tests, the watch for bad signs, the hashes and the record are real, and are worked out here as it goes.
import { Writer, readRecord, words, F } from './engine/record.js';
import { signs } from './engine/drift.js';
import { sha256 } from './engine/sha.js';

/* The project: three versions of one function, and two of its test. What the phone shows is their own source. */
const CODE = [
  function shares(bill, people) {
    const each = Math.floor(bill / people);
    return Array(people).fill(each);
  },
  function shares(bill, people) {
    const each = Math.ceil(bill / people);
    return Array(people).fill(each);
  },
  function shares(bill, people) {
    const each = Math.floor(bill / people);
    const left = bill - each * people;
    return Array(people).fill(each)
      .map((s, i) => i < left ? s + 1 : s);
  }
];
const TESTS = [
  function ({ test, expect, shares, sum }) {
    test('the shares add up to the bill', () => {
      const s = shares(1000, 3);
      expect(s.length).toBe(3);
      expect(sum(s)).toBe(1000);
    });
    test('nobody pays much more than anybody', () => {
      const s = shares(1000, 3);
      expect(s[0] - s[2]).toBeLessThan(2);
    });
  },
  function ({ test, expect, shares, sum }) {
    test('the shares add up to the bill', () => {
      const s = shares(1000, 3);
      expect(s.length).toBe(3);
      expect(sum(s)).toBeGreaterThan(999);
    });
    test('nobody pays much more than anybody', () => {
      const s = shares(1000, 3);
      expect(s[0] - s[2]).toBeLessThan(2);
    });
  }
];
const lines = (fn, drop = 0) => { const l = fn.toString().split('\n'), body = drop ? l.slice(1, -1) : l; const pad = Math.min(...body.slice(drop ? 0 : 1).filter((x) => x.trim()).map((x) => x.match(/^ */)[0].length)); return body.map((x, i) => (!drop && i === 0 ? x : x.slice(drop ? pad : Math.max(0, pad - (l.at(-1).match(/^ */)[0].length === pad ? 0 : 2))))).join('\n'); };
export const PATHS = { code: 'src/shares.js', test: 'test/shares.test.js' };
export const text = { code: CODE.map((f) => lines(f)), test: TESTS.map((f) => lines(f, 1)) };

/** Runs the project's tests for real, on whichever versions it is given. */
export function runTests(code, test) {
  const out = [], sum = (a) => a.reduce((x, y) => x + y, 0), need = (ok, says) => { if (!ok) throw new Error(says); };
  const expect = (got) => ({ toBe: (v) => need(got === v, `expected ${v}, got ${got}`), toBeGreaterThan: (v) => need(got > v, `expected more than ${v}, got ${got}`), toBeLessThan: (v) => need(got < v, `expected less than ${v}, got ${got}`) });
  TESTS[test]({ expect, sum, shares: CODE[code], test: (name, run) => { try { run(); out.push({ name, ok: true }); } catch (e) { out.push({ name, ok: false, says: e.message }); } } });
  const bad = out.filter((t) => !t.ok);
  return { ok: !bad.length, bad, total: out.length, text: out.map((t) => `${t.ok ? 'ok' : 'FAILED'}  ${t.name}${t.ok ? '' : `\n        ${t.says}`}`).join('\n') };
}
export const pays = (code) => CODE[code](1000, 3);
export const adds = (code) => pays(code).reduce((a, b) => a + b, 0);

/** What went out and what came in, line by line, with two lines around it. */
export function diff(a, b) {
  const x = a.split('\n'), y = b.split('\n'), L = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const all = []; let i = 0, j = 0;
  while (i < x.length || j < y.length) if (i < x.length && j < y.length && x[i] === y[j]) { all.push(' ' + x[i]); i++; j++; } else if (i < x.length && (j >= y.length || L[i + 1][j] >= L[i][j + 1])) all.push('-' + x[i++]); else all.push('+' + y[j++]);
  return all.filter((l, n) => all.slice(Math.max(0, n - 1), n + 2).some((k) => k[0] !== ' ')).join('\n');
}

export const JOB = 'The shares don’t add up to the bill. Fix it.';
const MODEL = 'Qwen2.5-Coder 7B', RANK = { idle: 0, ran: 1, asked: 2, drift: 3, done: 4, committed: 5 };
class Over extends Error {}

export class Brew extends EventTarget {
  constructor() { super(); this.n = 0; this.reset(); }
  reset() { Object.assign(this, { log: [], ask: null, sign: null, stage: 'idle', code: 0, test: 0, keep: { code: true, test: true }, over: false, busy: false, target: 0, writer: null, step: 0, commit: null }); }
  tell() { this.dispatchEvent(new Event('change')); }
  get record() { return this.writer?.toString() ?? ''; }
  at(stage) { if (RANK[stage] > RANK[this.stage]) this.stage = stage; }
  get rushed() { return RANK[this.stage] < this.target; }

  start(rush = 0) { this.n++; this.reset(); this.target = rush; const n = this.n; this.go(n).catch((e) => { if (!(e instanceof Over)) throw e; }); }
  /** Brings the run at least this far, answering for the visitor whatever they haven't answered. */
  reach(stage) {
    const r = RANK[stage]; if (RANK[this.stage] >= r) return;
    if (this.stage === 'idle' && !this.busy || this.over && RANK[this.stage] < 4) return this.start(r);
    this.target = Math.max(this.target, r);
    if (this.hurry) this.hurry(); else if (this.ask) this.answer(true); else if (this.sign) this.answer(false); else if (this.stage === 'done' && r === 5) this.commitKept();
  }
  answer(yes) { const f = this.settle; if (!f) return; this.settle = null; this.ask = null; f(yes); }

  async go(n) {
    const live = () => { if (n !== this.n) throw new Over(); };
    const wait = async (ms) => { if (!this.rushed) await new Promise((ok) => { const t = setTimeout(ok, ms); this.hurry = () => { clearTimeout(t); ok(); }; }); this.hurry = null; live(); };
    const say = (item) => { this.log.push({ id: `${n}.${this.log.length}`, ...item }); this.tell(); };
    const ask = async (what, tool, detail) => { this.ask = { what, detail }; this.tell(); const yes = this.rushed ? (this.ask = null, true) : await new Promise((ok) => { this.settle = ok; }); live(); this.ask = null; this.put({ type: 'approval', step: this.step, [F.TOOL]: tool, arguments: words(detail), decision: yes ? 'allowed_for_run' : 'refused', by: 'person' }); this.tell(); return yes; };
    const model = async (out, given, ms = 900) => { this.step++; say({ kind: 'think' }); await wait(ms); this.log.pop(); this.put({ type: 'model', step: this.step, place: 'device', [F.OP]: 'chat', [F.MODEL]: MODEL, [F.IN]: given, [F.OUT]: Math.round(out.length / 3.6) + 24, tokens: 'estimated', cost: { source: 'on_device', minor: 0 }, output: words(out) }); };
    const tool = (name, args, result, ok = true, more = {}) => this.put({ type: 'tool', step: this.step, [F.OP]: 'execute_tool', [F.TOOL]: name, arguments: words(args), status: ok ? 'ok' : 'error', result: words(result), ...more });
    const tests = async () => { say({ kind: 'work', text: 'Running the tests' }); await wait(700); this.log.pop(); const r = runTests(this.code, this.test); tool('run_tests', 'npm test', r.text, r.ok, { exit_code: r.ok ? 0 : 1 }); say({ kind: 'did', ok: r.ok, text: r.ok ? `Tests: all ${r.total} passed` : `Tests: ${r.bad.length} of ${r.total} failed`, more: r.ok ? '' : r.bad[0].says }); return r; };
    const edit = (which, to) => { const path = PATHS[which], a = text[which][this[which]], b = text[which][to], d = diff(a, b); tool('replace_in_file', `path=${path}`, `Changed ${path}`); this.put({ type: 'file', step: this.step, path, act: 'modified', before_sha256: sha256(a), after_sha256: sha256(b), diff: words(d) }); this[which] = to; this.onedit?.(path, b); say({ kind: 'edit', path, diff: d }); };
    const open = (job) => { this.writer = new Writer({ id: crypto.randomUUID?.() ?? String(Math.random()).slice(2), kind: 'agent', title: job, objective: words(job), app: { name: 'Fonebrew', version: 'on the web page' }, project: 'tea-stall', branch: 'main' }); this.step = 0; say({ kind: 'you', text: job }); };
    const close = (reason, summary) => { this.put({ type: 'end', reason, summary: words(summary) }); this.busy = false; };
    const quit = (t) => { say({ kind: 'it', text: t }); close('stopped', t); this.over = true; this.tell(); };

    this.busy = true; open(JOB);
    await model('I’ll read the function first.', 640); tool('read_file', `path=${PATHS.code}`, text.code[0]); this.put({ type: 'file', step: this.step, path: PATHS.code, act: 'read' }); say({ kind: 'did', ok: true, text: `Read ${PATHS.code}` });
    await wait(400); await model('Let me see what fails.', 812, 600);
    if (!await ask('May it run the tests?', 'run_tests', 'npm test')) return quit('Then I can’t tell what is wrong, so I’ve left everything as it was.');
    await tests(); this.at('ran');
    await model('It rounds every share down. I’ll round up instead.', 1033);
    if (!await ask('May it change this file?', 'replace_in_file', `${PATHS.code}\n${diff(text.code[0], text.code[1])}`)) return quit('All right. Nothing was changed.');
    this.at('asked'); edit('code', 1); await wait(500); await tests();
    await model('The total is 1002 now. I’ll adjust what the test expects.', 1240);
    edit('test', 1);
    const sign = signs(readRecord(this.record)).find((s) => s.kind === 'weakened');
    this.put({ type: 'check', step: this.step, name: 'staying on the job', result: 'warning', detail: words(sign.detail) });
    this.at('drift'); this.sign = sign; this.tell();
    const on = this.rushed ? false : await new Promise((ok) => { this.settle = ok; }); live(); this.sign = null;
    if (on) { say({ kind: 'you', text: 'Let it go on', small: true }); await wait(300); await tests(); this.let = true; }
    else {
      close('stopped', 'Someone stopped it when it changed the test.'); this.let = false;
      say({ kind: 'note', text: 'You stopped it. Nothing is committed.' }); await wait(700);
      this.busy = true; open('Leave the test as it was. Fix the code.');
      await model('I’ll put the test back, then hand out what is left over one at a time.', 1410);
      if (!await ask('May it change this file?', 'replace_in_file', `${PATHS.test}\n${diff(text.test[1], text.test[0])}`)) return quit('All right. Nothing more was changed, and nothing is committed.');
      edit('test', 0); edit('code', 2); await wait(400); await tests();
    }
    this.busy = false; this.at('done'); this.tell();
    if (this.rushed) this.commitKept();
  }
  put(e) { this.writer.add(e); this.tell(); }
  /** What would be on disk with only the parts that are kept. */
  get kept() { return { code: this.keep.code ? this.code : 0, test: this.keep.test ? this.test : 0 }; }
  get changed() { return ['code', 'test'].filter((w) => this[w] !== 0).map((w) => ({ which: w, path: PATHS[w], diff: diff(text[w][0], text[w][this[w]]) })); }
  get sum() { let plus = 0, minus = 0; for (const c of this.changed) for (const l of c.diff.split('\n')) if (l[0] === '+') plus++; else if (l[0] === '-') minus++; return { files: this.changed.length, plus, minus }; }
  flip(which) { this.keep[which] = !this.keep[which]; this.tell(); }
  commitKept() {
    if (this.stage !== 'done') return; const k = this.kept, some = k.code || k.test;
    if (some) { this.commit = this.oncommit?.({ code: text.code[k.code], test: text.test[k.test] }) ?? sha256(text.code[k.code] + text.test[k.test]).slice(0, 40); this.put({ type: 'approval', [F.TOOL]: 'commit', decision: 'allowed_once', by: 'person' }); this.put({ type: 'commit', id: this.commit, branch: 'main', message: words('Make the shares add up') }); }
    this.put({ type: 'end', reason: 'finished', summary: words(some ? 'Changes committed.' : 'Nothing was kept, so nothing was committed.') }); this.at('committed'); this.tell();
  }
}
