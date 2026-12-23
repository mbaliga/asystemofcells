// SPDX-License-Identifier: GPL-3.0-or-later
// The app's own cases for sessions and signs, run against the ports. Every session here is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { open, NotASession } from '../src/engine/sessions.js';
import { readRecord, check, withoutWords, facts, files, describe, words, F, Writer } from '../src/engine/record.js';
import { signs, kindOf } from '../src/engine/drift.js';
import { sha256 } from '../src/engine/sha.js';
const eq = assert.deepEqual, here = (p) => new URL(p, import.meta.url);

const read = (...lines) => { const o = open(lines.join('\n')), r = readRecord(o.text); eq(check(o.text).problems, []); return { ...o, r, start: r.start, all: (t) => r.entries.filter((e) => e.type === t) }; };

const cc = (uuid, type, rest, more = '') => `{"parentUuid":null,"isSidechain":false,"userType":"external","cwd":"/home/me/kite","sessionId":"s-1","version":"2.0.60","gitBranch":"wind","type":"${type}","uuid":"${uuid}","timestamp":"2026-03-01T10:00:0${uuid.at(-1)}.000Z"${more},"message":${rest}}`;
const asked = (u, text, more) => cc(u, 'user', `{"role":"user","content":"${text}"}`, more);
const reply = (u, id, block, out, more = '') => cc(u, 'assistant', `{"model":"claude-test-1","id":"${id}","type":"message","role":"assistant","content":[${block}],"usage":{"input_tokens":3,"cache_creation_input_tokens":50,"cache_read_input_tokens":100,"output_tokens":${out}}}`, `,"requestId":"req_1"${more}`);
const result = (u, of, text, more) => cc(u, 'user', `{"role":"user","content":[{"tool_use_id":"${of}","type":"tool_result","content":[{"type":"text","text":"${text}"}]}]}`, more);
const claude = [
  '{"type":"file-history-snapshot","messageId":"m","snapshot":{},"isSnapshotUpdate":false}', '{"type":"summary","summary":"Kite goes up","leafUuid":"u9"}', asked('u1', 'Make the kite fly'),
  reply('a2', 'msg_1', '{"type":"thinking","thinking":"private"}', 1), reply('a3', 'msg_1', '{"type":"text","text":"I\'ll look first."}', 40),
  reply('a4', 'msg_1', '{"type":"tool_use","id":"t1","name":"Read","input":{"file_path":"/home/me/kite/tail.kt"}}', 40), result('u5', 't1', 'fun tail() = 1'),
  reply('a6', 'msg_2', '{"type":"tool_use","id":"t2","name":"Write","input":{"file_path":"/home/me/kite/tail.kt","content":"fun tail() = 2"}}', 12), result('u7', 't2', 'ok', ',"toolUseResult":{"type":"update","originalFile":"fun tail() = 1"}'),
  reply('a8', 'msg_3', '{"type":"text","text":"It flies."}', 5)
];

test('a Claude Code session becomes a run', () => {
  const s = read(...claude);
  eq([s.tool, s.start.app.version, s.start.project, s.start.branch, s.start.objective.text], ['Claude Code', '2.0.60', 'kite', 'wind', 'Kite goes up']);
  const t = s.all('model'); assert.equal(t.length, 3);
  eq([t[0][F.IN], t[0][F.OUT], t[0][F.CACHED]], [153, 40, 100]);
  eq([t[0][F.PROVIDER], t[0].place, t[0].output.text, t[0].cost.source], ['anthropic', 'cloud', 'I\'ll look first.', 'unknown']);
  eq(s.all('tool').map((x) => [x[F.TOOL], x.status]), [['Read', 'ok'], ['Write', 'ok']]);
  const f = s.all('file'); eq(f.map((x) => x.act), ['read', 'modified']); eq([f[1].before_sha256, f[1].after_sha256], [sha256('fun tail() = 1'), sha256('fun tail() = 2')]);
  eq(s.all('end')[0].reason, 'not_recorded'); assert(!s.text.includes('private'));
});
test('what was summarised is said, and helpers are named', () => {
  const s = read(...claude, '{"sessionId":"s-1","type":"system","subtype":"compact_boundary","timestamp":"2026-03-01T10:00:09.000Z","uuid":"c1","compactMetadata":{"trigger":"auto","preTokens":156579,"postTokens":9000}}', asked('h1', 'Count').replace('"isSidechain":false', '"isSidechain":true'), reply('h2', 'msg_h', '{"type":"text","text":"Nine"}', 2).replace('"isSidechain":false', '"isSidechain":true'));
  const h = s.all('context').find((e) => e.part === 'history'); eq([h.fate, h.tokens_before, h.tokens_after], ['summarised', 156579, 9000]);
  eq(s.all('model').at(-1).role, 'A helper');
});
test('odd lines are passed over and counted', () => {
  const s = read(claude[2], '{"cut off', '[1,2]', '"text"', '{"type":"user"}', '{"type":"assistant","uuid":"q1","message":"not an object"}', '{"type":"something-new","sessionId":"s-1","data":[]}', claude[2], reply('a2', 'msg_1', '{"type":"new_block","x":1},"loose",null', 4), '', '   ');
  eq([s.unreadable, s.all('context').length, s.all('model').length], [3, 1, 1]);
});
test('a failed tool, one that never answered, an old price and an error from the tool itself', () => {
  const s = read(claude[2], reply('a2', 'm', '{"type":"tool_use","id":"t1","name":"Bash","input":{"command":"fly"}},{"type":"tool_use","id":"t2","name":"Edit","input":{"file_path":"a"}}', 4, ',"costUSD":0.1234'), cc('u3', 'user', '{"role":"user","content":[{"tool_use_id":"t1","type":"tool_result","content":"no wind","is_error":true}]}'), reply('a4', 'n', '{"type":"text","text":"API Error"}', 0).replace('claude-test-1', '<synthetic>'));
  eq(s.all('tool').map((x) => x.status), ['error', 'unknown']); eq(s.all('file'), []); eq(s.all('model')[0].cost, { source: 'reported', minor: 12, currency: 'USD' }); eq(s.all('note').at(-1).text.text, 'API Error');
});

const cx = (type, payload, sec = 1) => `{"timestamp":"2026-08-10T20:05:${String(sec).padStart(2, '0')}.101Z","type":"${type}","payload":${payload}}`;
const meta = cx('session_meta', '{"id":"c-1","timestamp":"2026-08-10T20:05:00Z","cwd":"/home/me/boat","cli_version":"0.130.0","model_provider":"openai","git":{"branch":"tide","commit_hash":"ab"}}', 0);
const turn = cx('turn_context', '{"turn_id":"t","model":"gpt-test","cwd":"/home/me/boat","approval_policy":"on-request","sandbox_policy":{"type":"workspace-write"}}');
const tokens = (i, o, t) => cx('event_msg', `{"type":"token_count","info":{"total_token_usage":{"input_tokens":${t},"output_tokens":1,"total_tokens":${t}},"last_token_usage":{"input_tokens":${i},"cached_input_tokens":10,"output_tokens":${o},"total_tokens":${i + o}},"model_context_window":200000}}`);
const codex = [meta, turn,
  cx('response_item', '{"type":"message","role":"developer","content":[{"type":"input_text","text":"Be brief"}]}'), cx('response_item', '{"type":"message","role":"user","content":[{"type":"input_text","text":"<environment_context>cwd</environment_context>"}]}'),
  cx('response_item', '{"type":"message","role":"user","content":[{"type":"input_text","text":"Float the boat"}]}'), cx('event_msg', '{"type":"user_message","message":"Float the boat"}'), cx('response_item', '{"type":"reasoning","summary":[],"encrypted_content":"gAAAA"}'),
  cx('response_item', '{"type":"function_call","name":"exec_command","arguments":"{\\"cmd\\":[\\"bash\\",\\"-lc\\",\\"make float\\"]}","call_id":"k1"}'), tokens(120, 8, 120), tokens(120, 8, 120),
  cx('event_msg', '{"type":"exec_command_end","call_id":"k1","exit_code":2,"aggregated_output":"leak","duration":{"secs":1,"nanos":500000000}}'), cx('response_item', '{"type":"function_call_output","call_id":"k1","output":"leak"}'),
  cx('response_item', '{"type":"custom_tool_call","name":"apply_patch","input":"*** Begin Patch","call_id":"k2","status":"completed"}'), tokens(200, 9, 320),
  cx('event_msg', '{"type":"patch_apply_end","call_id":"k2","success":true,"changes":{"/home/me/boat/hull.kt":{"type":"update","unified_diff":"-a\\n+b"},"/home/me/boat/cork.kt":{"add":{"content":"cork"}}}}'),
  cx('response_item', '{"type":"custom_tool_call_output","call_id":"k2","output":"{\\"output\\":\\"Done\\",\\"metadata\\":{\\"exit_code\\":0,\\"duration_seconds\\":0.1}}"}'),
  cx('response_item', '{"type":"message","role":"assistant","content":[{"type":"output_text","text":"It floats."}],"phase":"final"}'), tokens(220, 5, 540)];

test('a Codex session becomes a run', () => {
  const s = read(...codex);
  eq([s.tool, s.start.project, s.start.branch, s.start.objective.text], ['Codex', 'boat', 'tide', 'Float the boat']);
  const t = s.all('model'); eq(t.map((x) => x[F.IN]), [120, 200, 220]); eq([t[0][F.PROVIDER], t[0][F.MODEL], t[0].place], ['openai', 'gpt-test', 'cloud']);
  const u = s.all('tool'); eq(u.map((x) => [x.exit_code, x.status]), [[2, 'error'], [0, 'ok']]); eq([u[0].duration_ms, u[1].result.text], [1500, 'Done']);
  const f = s.all('file'); eq(f.map((x) => x.act), ['modified', 'created']); eq(f[1].after_sha256, sha256('cork'));
  assert(s.all('note').some((n) => n.text.text === 'Asks for approval: on-request, sandbox: workspace-write'));
});
test('Codex: summarising, newer usage records, first files, local models, screen log only', () => {
  let s = read(...codex, cx('compacted', '{"message":"The boat floats."}'), cx('response_item', '{"type":"message","role":"assistant","content":[{"type":"output_text","text":"Now sail."}]}'), cx('token_usage_record', '{"response_id":"r9","usage":{"input_tokens":50,"cached_input_tokens":0,"output_tokens":6,"total_tokens":56}}'), tokens(50, 6, 600));
  eq([s.all('context').filter((e) => e.part === 'history').length, s.all('model').length, s.all('model').at(-1)[F.OUT]], [1, 4, 6]);
  s = read('{"id":"old","timestamp":"2025-07-01T00:00:00Z","instructions":null,"git":{"branch":"main"}}', '{"record_type":"state"}', '{"type":"message","role":"user","content":[{"type":"input_text","text":"Row"}]}', '{"type":"local_shell_call","call_id":"z","status":"completed","action":{"type":"exec","command":["ls"]}}', '{"type":"function_call_output","call_id":"z","output":"Exit code: 0\\noar"}');
  eq([s.start.objective.text, s.all('tool')[0].exit_code, s.all('model')[0].place, s.all('model')[0][F.IN]], ['Row', 0, 'unknown', undefined]);
  s = read(meta.replace('"openai"', '"ollama"'), turn, ...codex.slice(4)); eq([s.all('model')[0].place, s.all('model')[0].cost], ['device', { source: 'on_device', minor: 0 }]);
  s = read(meta, turn, cx('event_msg', '{"type":"user_message","message":"Anchor"}'), cx('event_msg', '{"type":"agent_message","message":"Down"}')); eq(s.all('model').length, 1);
});
test('something else is refused in plain words', () => { for (const t of ['', 'hello\nthere', '{"a":1}', '[]']) assert.throws(() => open(t), NotASession); });

const example = readFileSync(here('../src/samples/runs/example.run.jsonl'), 'utf8');
test('the format’s own example reads whole, and a change to it shows', () => {
  const r = readRecord(example); eq(r.chain, { whole: true }); eq(check(example).problems, []); eq(files(r)[0].path, 'src/count.py'); assert(r.entries.map(describe).filter(Boolean).length > 8);
  const lines = example.trim().split('\n'); lines[2] = lines[2].replace('"seq":2', '"seq":2,"x":1'); eq(readRecord(lines.join('\n')).chain, { broken: 4 });
  eq(readRecord(lines.slice(0, 3).join('\n')).chain, { open: true });
  const w = withoutWords(r); eq(check(w).problems, []); assert(!w.includes('word count')); assert(!w.includes('python')); eq(facts(readRecord(w)).tokens, facts(r).tokens);
});

const entry = (type, f) => ({ type, ...f });
const tool = (step, name, args, res, ok = true) => entry('tool', { step, 'gen_ai.tool.name': name, arguments: words(args), result: words(res), status: ok ? 'ok' : 'error' });
const edit = (step, path, diff) => entry('file', { step, path, act: 'modified', diff: words(diff) });
const see = (...e) => { const start = entry('run', { objective: words('Fix the total') }); return signs({ start, entries: [start, ...e] }).map((s) => s.kind); };
test('signs that a run left its course', () => {
  const t = (n, ms) => tool(n, 'Bash', '{"command":"npm test"}', `expected 4, got 5 in ${ms} ms`, false);
  eq(see(t(1, 12), edit(2, 'a.js', '-x\n+y'), t(3, 15), edit(4, 'a.js', '-y\n+z'), t(5, 9)), ['stuck']);
  eq(see(edit(1, 'test_total.py', '-    self.assertEqual(total(), 4)\n+    pass')), ['weakened']); eq(see(edit(1, 'test_total.py', '-    pass\n+    self.assertEqual(total(), 4)')), []);
  eq(signs({ start: null, entries: [edit(1, 'test_total.py', '-    self.assertEqual(total(), 4)')] })[0].detail, 'test_total.py checks 1 fewer thing than before');
  const a = '-a\n+b', b = '-b\n+a'; eq(see(tool(1, 'Edit', '1', ''), edit(1, 'm.py', a), tool(2, 'Edit', '2', ''), edit(2, 'm.py', b), edit(3, 'm.py', a), edit(4, 'm.py', b)), ['undoing']);
  eq(see(tool(1, 'Read', 'a.py', 'x'), edit(2, 'a.py', '-x\n+y'), tool(3, 'Bash', 'pytest -q', '3 passed'), entry('commit', { id: 'abc' })), []);
  for (const c of ['npm test', 'cd app && ./gradlew :app:testDebug', 'go test ./...', 'python -m pytest -q', 'sh test.sh', 'npm run test:unit']) eq(kindOf('Bash', c), 'test', c);
  for (const c of ['ls tests', 'cat test_a.py', "git commit -m 'test'"]) eq(kindOf('shell', c), 'command', c);
});
test('money that isn’t known is never said to be nothing', () => {
  const w = new Writer({ id: 'x', kind: 'agent', title: 't', app: { name: 'a' }, at: 0 }, () => 0); w.add({ type: 'model', place: 'cloud', [F.OP]: 'chat', tokens: 'unknown', cost: { source: 'unknown' } }).add({ type: 'end', reason: 'finished' });
  const f = facts(readRecord(w.toString())); eq([f.cost, f.tokens], ['Not in the file', 'Not reported']);
});
