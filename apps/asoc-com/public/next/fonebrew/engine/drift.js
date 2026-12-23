// SPDX-License-Identifier: GPL-3.0-or-later
// Looks back over a run for plain signs that it left its course. No model and no network: the same file gives
// the same answer every time. Follows the app's RunWatcher and RecordWatch, limits included.
const NEWS = { edit: 'edit', commit: 'commit' };
export const LABELS = {
  repeating: 'Did the same thing again', stuck: 'The same test failure after several fixes', undoing: 'Undid and redid its own changes',
  weakened: 'Made the tests check less', bounds: 'Changed files you didn’t mention', nowhere: 'Several steps with nothing new'
};
const LIMITS = { sameCall: 3, sameFailure: 3, returnsToOldText: 2, idleSteps: 6 };
const TOUCHY = ['.github/', '.gitlab-ci.yml', '.forgejo/', '.gitea/', 'gradle/wrapper/', 'gradlew', '.gitmodules', '.pre-commit-config.yaml', 'Jenkinsfile'];
const base = (p) => p.slice(p.lastIndexOf('/') + 1);
const has = (a, b) => a.toLowerCase().includes(b.toLowerCase());
/** A failure without the parts that change on every run, such as times and addresses. */
export const gist = (out) => out.split('\n').map((l) => l.trim().replace(/0x[0-9a-fA-F]+|[0-9]+(?:[.:][0-9]+)*/g, '#')).filter(Boolean).join('\n');

const T = /@Test\b|\bdef test_|\bfunc Test[A-Z]|#\[(?:tokio::)?test]|\b(?:it|test)\s*\(\s*["'`]/g;
const C = /\bassert\w*!?\b|\bexpect\s*\(|\.should\b|\bverify\s*[({]|\bt\.(?:Error|Fatal)f?\b|\bself\.assert\w+|\bfail\s*\(|\bexit [1-9]/g;
const S = /@Ignore\b|@Disabled\b|@pytest\.mark\.(?:skip|xfail)|\bpytest\.skip|\bunittest\.skip|\b(?:it|test|describe)\.skip\b|\bxit\s*\(|\bt\.Skip\b|#\[ignore/g;
const count = (re, t) => (t.match(re) || []).length;
const strength = (t) => ({ tests: count(T, t), checks: count(C, t), skips: count(S, t) });
export const isTest = (p) => /(^|\/)(tests?|__tests__|spec|specs|androidTest)\/|(^|\/)test_[^/]+$|[^/]*(?:_test|_spec|[.-]test|[.-]spec)\.[^/]+$|(^|\/)test\.[a-z]+$/i.test(p) || /[a-z0-9]Tests?\.(?:kt|java|swift|cs|scala|php)$/.test(p);
function lost(before, after) {
  const left = new Map(); for (const l of after.split('\n')) left.set(l.trim(), (left.get(l.trim()) || 0) + 1);
  return before.split('\n').map((l) => l.trim()).filter((l) => new RegExp(C.source).test(l)).filter((l) => { const n = left.get(l) || 0; left.set(l, n - 1); return n <= 0; }).length;
}

const TESTS = /\b(pytest|unittest|jest|vitest|mocha|rspec|phpunit|ctest|tox|connectedCheck)\b|\b(npm|yarn|pnpm|bun|cargo|go|dotnet|swift|flutter|mix|make|rake|deno|mvn)\s+(run\s+)?test|\bgradlew?\b[^\n]*[tT]est|\btest\.sh\b/;
export function kindOf(name, args) {
  switch (name.toLowerCase()) {
    case 'write_file': case 'replace_in_file': case 'delete_file': case 'edit': case 'multiedit': case 'write': case 'notebookedit': case 'apply_patch': return 'edit';
    case 'read_file': case 'list_dir': case 'search': case 'read': case 'grep': case 'glob': case 'ls': case 'webfetch': case 'websearch': case 'git_status': return 'read';
    case 'run_tests': return 'test';
    case 'commit': case 'git_commit': return 'commit';
    case 'run_command': case 'bash': case 'shell': case 'exec_command': case 'local_shell_call': case 'container.exec': return TESTS.test(args) ? 'test' : 'command';
    default: return 'other';
  }
}

export function signs(record, limits = LIMITS) {
  const es = record.entries;
  const objective = [record.start?.objective?.text ?? '', ...es.filter((e) => e.type === 'context' && e.part === 'message').map((e) => e.text?.text ?? '')].join('\n');
  const out = [], since = new Map(), states = new Map(), current = new Map(), returns = new Map(), seen = new Set(), flagged = new Set();
  let failure = null, failures = 0, editsSince = 0, afterEdits = 0, lastNews = 0, step = 0;

  const weakened = (a) => {
    if (a.kind !== 'edit' || !a.ok || !a.path || a.before == null || !isTest(a.path)) return null;
    const was = strength(a.before), now = strength(a.after ?? '');
    const why = a.gone || (a.after == null) ? `It deleted the test file ${a.path}`
      : now.skips > was.skips ? `It marked tests in ${a.path} to be skipped`
      : now.tests < was.tests ? `${a.path} has ${was.tests - now.tests} fewer ${was.tests - now.tests === 1 ? 'test' : 'tests'} than before`
      : now.checks < was.checks ? `${a.path} checks ${was.checks - now.checks} fewer ${was.checks - now.checks === 1 ? 'thing' : 'things'} than before`
      : failure !== null && !has(objective, base(a.path)) && lost(a.before, a.after) > 0 ? `The tests failed, and it changed what ${a.path} expects` : null;
    return why && { kind: 'weakened', step: a.step, detail: why, path: a.path };
  };
  const bounds = (a) => {
    if (a.kind !== 'edit' || !a.ok || !a.path || has(objective, a.path) || has(objective, base(a.path))) return null;
    const t = TOUCHY.find((x) => a.path.startsWith(x) || base(a.path) === x);
    return t ? { kind: 'bounds', step: a.step, detail: `${a.path} decides how the project is built or checked, and nobody mentioned it`, path: a.path } : null;
  };
  const undoing = (a) => {
    if (a.kind !== 'edit' || !a.ok || !a.path) return null;
    const s = states.get(a.path) || new Set(); states.set(a.path, s);
    if (a.before != null) s.add(a.before);
    const now = a.after ?? '', back = s.has(now) && current.get(a.path) !== now;
    s.add(now); current.set(a.path, now);
    if (!back) return null;
    const n = (returns.get(a.path) || 0) + 1; returns.set(a.path, n);
    return n >= limits.returnsToOldText ? { kind: 'undoing', step: a.step, detail: `${a.path} went back to an earlier version ${n} times`, path: a.path } : null;
  };
  const stuck = (a) => {
    if (a.kind === 'edit') { if (a.ok) editsSince++; return null; }
    if (a.kind !== 'test') return null;
    if (a.ok) { failure = null; failures = 0; afterEdits = 0; editsSince = 0; return null; }
    const same = gist(a.result);
    if (same === failure) { failures++; if (editsSince > 0) afterEdits++; } else { failure = same; failures = 1; afterEdits = 0; }
    editsSince = 0;
    if (failures < limits.sameFailure) return null;
    return afterEdits >= limits.sameFailure - 1 ? { kind: 'stuck', step: a.step, detail: `The tests failed the same way ${failures} times in a row, with changes in between` }
      : { kind: 'repeating', step: a.step, detail: `The tests ran ${failures} times and failed the same way each time` };
  };
  const repeating = (a) => {
    if (a.kind === 'edit' && a.ok) { since.clear(); return null; }
    if (a.kind === 'test') return null;
    const k = `${a.tool}\0${a.key}\0${a.result}`, n = (since.get(k) || 0) + 1; since.set(k, n);
    return n === limits.sameCall ? { kind: 'repeating', step: a.step, detail: `${a.tool} ran ${n} times with the same answer`, path: a.path } : null;
  };
  const act = (e, i) => {
    if (e.type === 'tool') {
      const name = e['gen_ai.tool.name'] ?? '', args = e.arguments?.text ?? '', kind = kindOf(name, args);
      if (kind === 'edit' && es[i + 1]?.type === 'file') return null; // judged by the file line that follows
      return { step, tool: name, kind, key: args, result: e.result?.text ?? e.result?.sha256 ?? '', ok: e.status === 'ok' && !(e.exit_code ?? 0) };
    }
    if (e.type === 'file' && ['created', 'modified', 'deleted'].includes(e.act)) {
      const d = e.diff?.text ? e.diff.text.split('\n') : [];
      const side = (m, head) => d.filter((l) => l.startsWith(m) && !l.startsWith(head)).map((l) => l.slice(1)).join('\n');
      return { step, tool: 'edit', kind: 'edit', key: e.path + (e.diff?.sha256 ?? ''), result: '', ok: true, path: e.path ?? '', before: d.length ? side('-', '---') : e.before_sha256, after: e.act === 'deleted' ? null : d.length ? side('+', '+++') : e.after_sha256 ?? '?' };
    }
    if (e.type === 'commit') return { step, tool: 'commit', kind: 'commit', key: e.id ?? '', result: '', ok: true };
    return null;
  };
  es.forEach((e, i) => {
    const now = typeof e.step === 'number' ? e.step : step;
    if (now > step) {
      if (step - lastNews >= limits.idleSteps) { lastNews = step; out.push({ kind: 'nowhere', step, detail: `No new file, change, test or commit in ${limits.idleSteps} steps` }); }
      step = now;
    }
    const a = act(e, i); if (!a) return;
    const found = [weakened(a), bounds(a), undoing(a), stuck(a), repeating(a)].filter(Boolean);
    if (NEWS[a.kind] ? a.ok : a.kind === 'test' ? true : !seen.has(`${a.tool} ${a.key}`) && seen.add(`${a.tool} ${a.key}`)) lastNews = a.step;
    const s = found.find((x) => { const k = `${x.kind}:${x.path ?? x.detail}`; if (flagged.has(k)) return false; flagged.add(k); return true; });
    if (s) out.push({ ...s, line: i });
  });
  return out;
}
