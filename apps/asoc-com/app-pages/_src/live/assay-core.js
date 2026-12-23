// Assay's console logic, ported from Bench.kt, Findings.kt, RunDisplay.kt, ConsoleSnapshot.kt, ProofViewParts.kt and CandidateScreens.kt,
// with the sample state of TestFixtures.kt and DemoData.kt.
import { ROWS } from './assay-sample.js';

export const SEVS = ['SEV1', 'SEV2', 'SEV3', 'SEV4'], SCANNERS = ['Gitleaks', 'Semgrep', 'OSV-Scanner', 'MobSF'];
export const need = (ok, m) => { if (!ok) throw Error(m); };
const plural = (n) => n === 1 ? '' : 's', rep = (c, n) => c.repeat(n);

// ---- runs ----
export const RUN = { QUEUED: 'Queued', RUNNING: 'Running', COMPLETE: 'Complete', PARTIAL: 'Partial', FAILED: 'Failed', UNVERIFIED: 'Unverified', UNKNOWN: 'No run yet' };
export function mapRun(run, index) {
  if (!run) return 'UNKNOWN'; const m = index && index.sourceCommit === run.headSha ? index.completeness : null;
  if (['queued', 'waiting', 'requested', 'pending'].includes(run.status)) return 'QUEUED'; if (run.status === 'in_progress') return 'RUNNING'; if (run.status !== 'completed') return 'UNKNOWN';
  if (run.conclusion === 'success') return ['COMPLETE', 'PARTIAL', 'FAILED'].includes(m) ? m : 'UNVERIFIED'; return run.conclusion === 'failure' && m === 'PARTIAL' ? 'PARTIAL' : 'FAILED';
}
export const handOff = {
  fonebrew: (t) => `Assay audit output for ${t.slug}: in Fonebrew Audit choose this repository, then Check branch \u201c${t.branch}\u201d.`,
  orrery: (t) => !t.run ? `Assay status for ${t.slug}: no run has been read yet.` : `Assay status for ${t.slug}: ${RUN[t.display]}, run #${t.run.runNumber} (${t.run.createdAt})${t.index ? `; ${t.index.findingCount} finding(s), completeness ${t.index.completeness}` : ''}.`,
};

// ---- findings ----
export const findings = ROWS.map(([fingerprint, scanner, ruleId, severity, message, file, startLine, endLine, snippet]) => ({ fingerprint, scanner, ruleId, severity, message, file, startLine, endLine, snippet, secret: scanner === 'Gitleaks', inRepo: scanner !== 'MobSF' }));
export function compare(now, complete, previousRunId, before) { const b = new Set(before.map((f) => f.fingerprint)), n = new Set(now.map((f) => f.fingerprint)); return { previousRunId, fresh: new Set([...n].filter((x) => !b.has(x))), resolved: complete ? [...b].filter((x) => !n.has(x)).length : null }; }
export const isNew = (s, f) => !!s.diff && s.diff.fresh.has(f.fingerprint);
export const accepted = (s, f) => s.risk.accepted[f.fingerprint] || null;
export const count = (list) => Object.fromEntries(SEVS.map((v) => [v, list.filter((f) => f.severity === v).length]));
export function visible(s, hidden, flt) { return s.findings.filter((f) => (!flt.scanner || f.scanner === flt.scanner) && (!flt.onlyNew || isNew(s, f)) && (flt.showHidden || !hidden.includes(f.fingerprint)) && (!flt.hideAccepted || !accepted(s, f))); }
export function grouped(list) { return SEVS.map((v) => { const of = list.filter((f) => f.severity === v), by = {}; of.forEach((f) => (by[f.ruleId] = by[f.ruleId] || []).push(f)); return { sev: v, n: of.length, rules: Object.keys(by).sort().map((r) => [r, by[r]]) }; }).filter((g) => g.n); }

// ---- candidates ----
export const MEANING = {
  detected: 'A scanner reported the finding. No fix has been proposed.', proposed: 'A fix and a proving test are proposed. They have not been proven yet.',
  proof_passed: 'Proof passed: the proving test fails on the unfixed code and passes on the fix, run twice each, and the scanner no longer reports the finding. This was decided from exit codes by the engine\'s proof gate, not by a model.',
  proof_failed: 'The proof did not establish that this fix works. It cannot be approved.', approved: 'A person approved this fix. Nothing has been applied yet.', rejected: 'A person rejected this fix.', applied: 'The fix was applied to the source.',
  stale: 'The source changed since this candidate was made, so its proof no longer applies.', superseded: 'A newer candidate replaced this one.', withdrawn: 'This candidate was withdrawn.',
};
export const meaning = (l) => MEANING[l] || 'This candidate is no longer relevant.';
export const WORD = { DONE: 'done', PENDING: 'not yet', FAILED: 'failed', UNKNOWN: 'no longer applies' };
export function ladder(l) {
  const D = 'DONE', N = 'PENDING', F = 'FAILED', U = 'UNKNOWN', s = { detected: [N, N, N, N], proposed: [D, N, N, N], proof_failed: [D, F, N, N], proof_passed: [D, D, N, N], approved: [D, D, D, N], applied: [D, D, D, D], rejected: [D, D, F, N] }[l] || [U, U, U, U];
  return ['Fix proposed', 'Proof passed', l === 'rejected' ? 'Rejected by a person' : 'Approved by a person', 'Applied'].map((label, i) => ({ label, state: s[i] }));
}
export const proofPassed = (l) => ['proof_passed', 'approved', 'applied', 'rejected'].includes(l);
export const candidateLine = (c) => c.humanApproved ? 'Proof passed, approved by a person' : proofPassed(c.lifecycle) ? 'Proof passed: fails before the fix, passes after' : c.lifecycle === 'proof_failed' ? 'Proof did not pass' : c.lifecycle === 'proposed' ? 'Proof not yet run' : `revision ${c.revision}`;
export const SHELVES = { OPEN: ['Open', ['detected', 'proposed', 'proof_passed', 'proof_failed']], DECIDED: ['Decided', ['approved', 'rejected', 'applied']], STALE: ['Stale', ['stale', 'superseded', 'withdrawn', 'obsolete']] };
export const unresolved = (s) => s.findings.filter((f) => !s.candidates.some((c) => c.findingFingerprint === f.fingerprint && (c.lifecycle === 'applied' || c.lifecycle === 'obsolete'))).length;

// ---- the Bench ----
const bySlug = (ts) => [...ts].sort((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0), marker = (t) => t.run ? String(t.run.id) : '';
const all = (ts, tokenSaved, account) => {
  const out = [], S = bySlug(ts), add = (t, mark, text, to, k) => out.push({ mark, text, to, key: t.key, snoozeKey: `${t.slug}~${k}`, marker: marker(t) }), cands = (t, l) => t.candidates ? t.candidates.candidates.filter((c) => c.lifecycle === l).length : 0;
  for (const t of S) { const n = cands(t, 'proof_passed'); if (n) add(t, 'READY', `${t.slug}: ${n} candidate${plural(n)} ready for your decision`, 'CANDIDATES', 'ready'); }
  for (const t of S) if (t.display === 'FAILED') add(t, 'FAILED', `${t.slug}: the last audit failed`, 'RUNS', 'failed');
  for (const t of S) if (t.display === 'PARTIAL') add(t, 'PARTIAL', `${t.slug}: the last audit was partial`, 'RUNS', 'partial');
  for (const t of S) { const s = t.findings && t.findings.snapshot; if (!s || !s.diff) continue; const n = s.findings.filter((f) => isNew(s, f) && !t.hidden.includes(f.fingerprint) && !accepted(s, f)).length; if (n) add(t, 'NEW_FINDINGS', `${t.slug}: ${n} new finding${plural(n)} since the last run`, 'FINDINGS', 'new'); }
  for (const t of S) { const n = cands(t, 'stale'); if (n) add(t, 'STALE', `${t.slug}: ${n} stale candidate${plural(n)}`, 'CANDIDATES', 'stale'); }
  if (tokenSaved && !account) out.push({ mark: 'TOKEN', text: 'Your GitHub token has not been checked', to: 'SETTINGS', key: null }); return out;
};
export function bench(ui) {
  const a = all(ui.targets, ui.tokenSaved, ui.account), sn = (i) => i.snoozeKey && ui.marks.snoozed[i.snoozeKey] === i.marker && i.snoozeKey in ui.marks.snoozed;
  return {
    needs: a.filter((i) => !sn(i)), snoozed: a.filter(sn), running: bySlug(ui.targets).filter((t) => t.display === 'QUEUED' || t.display === 'RUNNING').map((t) => ({ mark: 'RUNNING', text: `${t.slug}: ${RUN[t.display].toLowerCase()}`, to: 'RUNS', key: t.key })),
    recent: ui.targets.filter((t) => ['COMPLETE', 'PARTIAL', 'FAILED'].includes(t.display)).map((t) => [t, (t.index && t.index.finishedAt) || (t.run && t.run.createdAt)]).filter((x) => x[1]).sort((x, y) => x[1] < y[1] ? 1 : x[1] > y[1] ? -1 : 0).slice(0, 3).map(([t, w]) => ({ mark: 'RECENT', text: `${t.slug}: ${RUN[t.display].toLowerCase()}, ${w}`, to: 'RUNS', key: t.key })),
  };
}
export const portfolio = (ts) => bySlug(ts).map((t) => { const c = t.candidates ? t.candidates.candidates : [], ready = c.filter((x) => x.lifecycle === 'proof_passed').length, open = c.filter((x) => SHELVES.OPEN[1].includes(x.lifecycle)).length; return { key: t.key, slug: t.slug, display: t.display, words: ready ? `${ready} ready for your decision` : open ? `${open} open candidate${plural(open)}` : 'no open candidates', findings: t.index ? t.index.findingCount : null }; });
const MOVE = { HOME: { WEST: 'REPOS', EAST: 'CANDIDATES', NORTH: 'RUNS', SOUTH: 'SETTINGS' }, REPOS: { EAST: 'HOME' }, CANDIDATES: { WEST: 'HOME' }, RUNS: { SOUTH: 'HOME' }, SETTINGS: { NORTH: 'HOME' } };
export const roomMove = (tab, dir) => MOVE[tab][dir] || null;

// ---- repositories ----
export function parseRepo(text, branch) {
  const m = 'Repository must look like owner/repo', p = text.trim().replace(/\.git$/, '').split('/'); need(p.length === 2 && p.every((x) => /^[A-Za-z0-9_.-]{1,100}$/.test(x) && x !== '.' && x !== '..'), m);
  const b = branch.trim() || 'assay/output'; need(/^[A-Za-z0-9][A-Za-z0-9._/-]{0,254}$/.test(b) && !b.includes('..') && !/[./]$/.test(b) && b.split('/').every((s) => s && s[0] !== '.' && !s.endsWith('.lock')), 'Output branch is not a valid branch name');
  return target(p[0] + '/' + p[1], b);
}
const target = (slug, branch, more) => ({ slug, branch, key: `${slug}@${branch}`, hasWorkflow: null, run: null, history: [], index: null, display: 'UNKNOWN', busy: false, message: null, candidates: null, note: null, findings: null, hidden: [], ...more });

// ---- models ----
const HOSTS = { 'cloud:anthropic': ['Anthropic', 'api.anthropic.com'], 'cloud:openai': ['OpenAI', 'api.openai.com'], 'cloud:deepseek': ['DeepSeek', 'api.deepseek.com'], 'cloud:grok': ['Grok (xAI)', 'api.x.ai'], 'cloud:gemini': ['Gemini (Google)', 'generativelanguage.googleapis.com'] };
export const ASOM = '127.0.0.1:11435', MODELS = [...Object.keys(HOSTS), 'asom', 'fake'];
export const model = (s) => HOSTS[s] ? { kind: 'CLOUD', title: HOSTS[s][0], host: HOSTS[s][1], says: `a cloud model (${s.slice(6)}), an outside service` } : s === 'asom' ? { kind: 'LOCAL', title: 'ASOM', host: ASOM, says: `ASOM, a local model on your self-hosted runner (${ASOM}); nothing leaves that machine` } : { kind: 'FAKE', title: 'Test provider', host: null, says: 'the FAKE test provider (no real model; it writes a placeholder patch)' };

// ---- a console.json chosen by the person (ConsoleSnapshotParser) ----
export function parseSnapshot(text) {
  need(new TextEncoder().encode(text).length >= 2 && text.length <= 8 * 1048576, 'Snapshot size rejected'); let r; try { r = JSON.parse(text); } catch (e) { throw Error('The snapshot is invalid.'); }
  const exact = (o, keys, at) => need(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys.split(' ').sort().join(), 'Unexpected keys at ' + at), safe = (s, n) => { need(typeof s === 'string' && s.trim() && s.length <= n, 'Invalid text field'); need(!/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(s), 'Control character in text field'); return s; }, nul = (s, n) => s === null ? null : safe(s, n), cid = /^cand1-[0-9a-f]{20}$/, fp = /^[0-9a-f]{64}$/;
  exact(r, 'schemaVersion generatedAt availability reason sourceRepo sourceCommit runId findings candidates', '$'); need(r.schemaVersion === '1.1.0', 'Unsupported snapshot schema'); const av = String(r.availability).toUpperCase(); need(['NOT_CONFIGURED', 'UNAVAILABLE', 'INVALID', 'READY'].includes(av), 'The snapshot is invalid.');
  need(Array.isArray(r.findings) && r.findings.length <= 20000, 'Too many findings'); need(Array.isArray(r.candidates) && r.candidates.length <= 20000, 'Too many candidates');
  const fs = r.findings.map((f, i) => { exact(f, 'fingerprint scanner ruleId severity message file startLine candidates', `$.findings[${i}]`); need(fp.test(f.fingerprint), 'Invalid finding fingerprint'); need(Number.isInteger(f.startLine) && f.startLine >= 1, 'Invalid finding line'); need(SEVS.includes(f.severity), 'Invalid severity'); need(f.candidates.length <= 100, 'Too many candidates for finding'); need(f.candidates.every((c) => cid.test(c)), 'Invalid candidate id'); safe(f.scanner, 32); safe(f.ruleId, 256); safe(f.message, 4096); safe(f.file, 1024); return f; });
  const cs = r.candidates.map((c, i) => { exact(c, 'candidateId findingFingerprint lifecycle revision fixBranch humanApproved', `$.candidates[${i}]`); need(cid.test(c.candidateId), 'Invalid candidate id'); need(fp.test(c.findingFingerprint), 'Invalid candidate finding fingerprint'); need(MEANING[c.lifecycle] || c.lifecycle === 'obsolete', 'Invalid candidate lifecycle'); need(Number.isInteger(c.revision) && c.revision >= 1, 'Invalid candidate revision'); need(c.fixBranch === 'assay/fix/' + c.candidateId, 'Invalid candidate branch'); return c; });
  need(new Set(fs.map((f) => f.fingerprint)).size === fs.length, 'Duplicate finding'); need(new Set(cs.map((c) => c.candidateId)).size === cs.length, 'Duplicate candidate'); const ids = new Set(cs.map((c) => c.candidateId)); need(fs.every((f) => f.candidates.every((c) => ids.has(c))), 'Finding references an unknown candidate'); need(cs.every((c) => fs.some((f) => f.fingerprint === c.findingFingerprint)), 'Candidate references an unknown finding');
  if (av === 'READY') need(r.reason === null, 'Ready snapshot contains an error reason'); else need(!fs.length && !cs.length, 'Unavailable snapshot contains evidence');
  need(r.sourceRepo === null || /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(nul(r.sourceRepo, 256)), 'Invalid source repository'); need(r.sourceCommit === null || /^[0-9a-f]{40}$/.test(nul(r.sourceCommit, 64)), 'Invalid source commit');
  return { generatedAt: safe(r.generatedAt, 128), availability: av, reason: nul(r.reason, 2048), sourceRepo: r.sourceRepo, sourceCommit: r.sourceCommit, runId: nul(r.runId, 128), findings: fs, candidates: cs };
}

// ---- sample state (TestFixtures.state, DemoData.snapshot) ----
export const CAND = 'cand1-' + rep('c', 20);
export const demo = (lifecycle = 'proof_passed') => ({
  generatedAt: '2026-08-03T12:00:00Z', availability: 'READY', reason: null, sourceRepo: 'sample/compass', sourceCommit: rep('d', 40), runId: 'run-sample-android-001',
  findings: [{ fingerprint: rep('a', 64), scanner: 'semgrep', ruleId: 'android-webview-javascript-interface', severity: 'SEV2', message: 'A JavaScript interface is exposed to WebView content. Confirm that only trusted content can reach the interface.', file: 'app/src/main/java/sample/BrowserActivity.kt', startLine: 84 }, { fingerprint: rep('b', 64), scanner: 'osv', ruleId: 'GHSA-sample-1234', severity: 'SEV3', message: 'A sample dependency is affected by a known vulnerability and should be upgraded after compatibility review.', file: 'gradle/libs.versions.toml', startLine: 17 }],
  candidates: [{ candidateId: CAND, findingFingerprint: rep('a', 64), lifecycle, revision: 3, fixBranch: 'assay/fix/' + CAND, humanApproved: lifecycle === 'approved' }],
});
export const DIFF = { filesChanged: 2, additions: 3, deletions: 1, files: ['app/src/main/java/sample/BrowserActivity.kt', 'app/src/test/java/sample/BrowserActivityTest.kt'], truncated: false };
const SHA = rep('a', 40);
export const mkRun = (n, status, conclusion, headSha = SHA, createdAt = '2026-11-04T01:00:00Z') => ({ id: n, status, conclusion, headSha, createdAt, runNumber: n });
export const mkIndex = (completeness, explanation, n, sourceCommit = SHA, more) => ({ runId: '20261104T010000Z-aaaaaaa', sourceCommit, completeness, explanation, finishedAt: '2026-11-04T01:09:00Z', findingCount: n, provingTestCount: 0, files: [{ path: 'findings.sarif', count: n, sha256: rep('d', 64) }], startedAt: '2026-11-04T01:00:30Z', tool: 'assay 1.1.0', ...more });
const snap = (list, runId, completeness, explanation, before) => ({ index: { runId, sourceCommit: 'cccbd69e61512f09ce96de52978b8d214219e2b3', completeness, explanation, finishedAt: '2026-11-04T03:56:05Z' }, findings: list, diff: before ? compare(list, completeness === 'COMPLETE', '20261103T010000Z-bbbbbbb', before) : null, diffNote: before ? null : 'No earlier complete run could be read, so "new since last run" is unavailable.', risk: { accepted: {}, expired: {} } });
export function sample() {
  const w = snap(findings, '20261104T035532Z-cccbd69', 'COMPLETE', null, findings.slice(5)), semgrep = findings.find((f) => f.scanner === 'Semgrep'), osv = findings.find((f) => f.scanner === 'OSV-Scanner');
  w.risk.accepted[semgrep.fingerprint] = { reason: 'Only loads our own bundled pages', acceptedBy: 'human:octocat', acceptedAt: '2026-11-20', expires: '2027-02-18' }; w.risk.expired[osv.fingerprint] = { reason: 'Waiting for the upstream fix', acceptedBy: 'human:octocat', acceptedAt: '2026-08-01', expires: '2026-11-01' };
  return {
    tokenSaved: true, account: 'octocat', selected: 'octo/widget@assay/output', banner: null, modelProvider: 'cloud:anthropic', marks: { bookmarks: [], snoozed: {}, notes: {} },
    look: { theme: 'DARK', guidance: 'GUIDE', immersive: false, haptics: null, density: 'COMFORTABLE' },
    targets: [
      target('octo/widget', 'assay/output', { hasWorkflow: true, run: mkRun(12, 'completed', 'success'), index: mkIndex('COMPLETE', null, 70), display: 'COMPLETE', candidates: demo(), findings: { snapshot: w }, hidden: [findings[findings.length - 1].fingerprint] }),
      target('octo/gadget', 'assay/output', { hasWorkflow: true, run: mkRun(4, 'completed', 'failure'), index: mkIndex('PARTIAL', 'mobsf failed: MobSF did not become ready', 67), display: 'PARTIAL', message: { text: 'Audit requested. Tap Refresh to follow it.' }, findings: { snapshot: snap(findings.slice(0, 67), '20261104T034741Z-6270718', 'PARTIAL', 'mobsf failed: MobSF did not become ready') } }),
      target('octo/gizmo', 'assay/output', { hasWorkflow: false, run: mkRun(1, 'in_progress', null), display: 'RUNNING', message: { text: 'Could not reach GitHub: timeout', error: true } }),
    ],
  };
}
const repo = (n, o = {}) => ({ slug: 'octo/' + n, isPrivate: false, archived: false, canPush: true, hasWorkflow: false, ...o });
export const PICK = [repo('widget', { hasWorkflow: true }), repo('gadget'), repo('ledger', { isPrivate: true }), repo('attic', { archived: true }), repo('upstream', { canPush: false }), repo('mystery', { hasWorkflow: null })];
export const EXPLAIN = { kind: 'CLOUD', label: 'cloud model (anthropic, claude-sonnet-5-5)', text: 'The WebView runs JavaScript from any page it loads. If it can load untrusted content, that content can call into your app. Turn JavaScript off unless this view only ever shows pages you control, and never expose native methods to it.' };
