// SPDX-License-Identifier: GPL-3.0-or-later
// Reads, writes and describes a Fonebrew run record (docs/format/run-record.md in the app's repository).
// Follows the app's own RunRecordFile, RunRecordWriter and RunRecordView, so both say the same about a file.
import { sha256, byteLength } from './sha.js';
import { signs } from './drift.js';

export const F = {
  NAME: 'fonebrew.run', VERSION: '1.0', MODEL: 'gen_ai.request.model', PROVIDER: 'gen_ai.provider.name', SERVER: 'server.address',
  IN: 'gen_ai.usage.input_tokens', OUT: 'gen_ai.usage.output_tokens', CACHED: 'gen_ai.usage.cache_read.input_tokens',
  TOOL: 'gen_ai.tool.name', CALL: 'gen_ai.tool.call.id', OP: 'gen_ai.operation.name'
};
const ZERO = '0'.repeat(64);
export class NotARecord extends Error { constructor() { super('That file isn’t a run record.'); } }

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const parse = (line) => { try { const v = JSON.parse(line); return isMap(v) ? v : null; } catch { return null; } };
const num = (v) => (typeof v === 'number' ? Math.trunc(v) : typeof v === 'string' && /^-?\d+$/.test(v) ? Number(v) : null);

/** Anything someone wrote or a model produced: its size and hash are of the whole, even when the text is cut. */
export function words(text, max = 64 * 1024) {
  let end = max;
  if (text.length > max && text.charCodeAt(max - 1) >= 0xd800 && text.charCodeAt(max - 1) <= 0xdbff) end--;
  const w = { bytes: byteLength(text), sha256: sha256(text), text: text.length > max ? text.slice(0, end) : text };
  if (text.length > max) w.cut = true;
  return w;
}

/* ---------- writing ---------- */

const ASCII_ESC = /[\u007f\u2028\u2029]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
const json = (o) => JSON.stringify(o).replace(ASCII_ESC, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const drop = (o) => { const r = {}; for (const k in o) if (o[k] !== null && o[k] !== undefined) r[k] = o[k]; return r; };

/** Writes a run a line at a time. Every line carries the hash of the one before it. */
export class Writer {
  constructor(start, clock = () => Date.now()) {
    this.lines = []; this.prev = ZERO; this.clock = clock;
    this.t = { model_turns: 0, on_device: 0, in_cloud: 0, input_tokens: 0, output_tokens: 0, turns_with_unknown_tokens: 0, turns_with_estimated_tokens: 0, cost_minor: 0, currency: null, cost_from: null, turns_with_unknown_cost: 0, tool_calls: 0, refusals: 0 };
    this.line(start.at ?? clock(), {
      type: 'run', format: F.NAME, version: F.VERSION, id: start.id, kind: start.kind, title: (start.title || '').slice(0, 200), objective: start.objective,
      app: start.app, imported_from: start.imported_from, project: start.project, branch: start.branch, directory: start.directory, limits: start.limits, contents: 'included'
    });
  }
  line(at, fields) {
    const text = json({ seq: this.lines.length, at: new Date(at).toISOString().replace('.000Z', 'Z'), ...drop(fields), prev: this.prev });
    this.lines.push(text); this.prev = sha256(text);
    return text;
  }
  add(e) {
    const { at, ...f } = e, t = this.t;
    if (f.type === 'model') {
      t.model_turns++;
      if (f[F.IN] == null || f[F.OUT] == null || f.tokens === 'unknown') t.turns_with_unknown_tokens++;
      t.input_tokens += f[F.IN] ?? 0; t.output_tokens += f[F.OUT] ?? 0;
      if (f.tokens === 'estimated') t.turns_with_estimated_tokens++;
      const c = f.cost || {};
      if (c.minor == null) t.turns_with_unknown_cost++;
      else { t.cost_minor += c.minor; if (c.minor) t.cost_from = [...new Set([...(t.cost_from || []), c.source])].sort(); if (c.currency) t.currency = c.currency; }
      if (f.place === 'device') t.on_device++; else if (f.place === 'cloud') t.in_cloud++;
    }
    if (f.type === 'tool') t.tool_calls++;
    if (f.type === 'approval' && f.decision === 'refused') t.refusals++;
    if (f.type === 'end') f.totals = drop(t);
    this.line(at ?? this.clock(), f);
    if (f.type === 'end') this.line(at ?? this.clock(), { type: 'seal', entries: this.lines.length });
    return this;
  }
  toString() { return this.lines.join('\n') + '\n'; }
}

/* ---------- reading ---------- */

const NEEDS = {
  run: ['format', 'version', 'id', 'kind', 'title', 'app', 'contents'], model: ['gen_ai.operation.name', 'place', 'tokens', 'cost'], context: ['part', 'fate'], tool: ['gen_ai.operation.name', 'gen_ai.tool.name', 'status'],
  approval: ['gen_ai.tool.name', 'decision', 'by'], file: ['path', 'act'], commit: ['id'], choice: ['what', 'by'], check: ['name', 'result'], note: ['text'], end: ['reason', 'totals'], seal: ['entries']
};

/** { entries, chain: {whole}|{open}|{broken: line}, skipped, problem }. Lines are counted from 1. */
export function readRecord(text) {
  const entries = []; let skipped = 0, before = ZERO, broken = null, n = 0, last = null;
  for (const raw of text.split('\n')) {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    if (!line.trim()) continue;
    n++;
    const map = parse(line);
    if (!map) { skipped++; broken ??= n; before = sha256(line); continue; }
    if (broken === null && (map.prev !== before || num(map.seq) !== n - 1)) broken = n;
    before = sha256(line);
    last = map.type;
    entries.push(map);
  }
  const start = entries[0];
  if (!start || start.type !== 'run' || start.format !== F.NAME) throw new NotARecord();
  const major = parseInt(String(start.version ?? '1'), 10) || 1;
  return {
    entries, skipped, start, end: entries.findLast((e) => e.type === 'end') || null, lastLineHash: before,
    chain: broken !== null ? { broken } : last === 'seal' ? { whole: true } : { open: true },
    problem: major > 1 ? 'A newer version made this. Some of it may not show.' : null
  };
}

/** Everything about a file that doesn't hold, in words: the same tests as docs/format/check_run_record.py. */
export function check(text) {
  const out = []; let prev = ZERO, last = null, n = 0;
  const each = (v, f) => { if (Array.isArray(v)) return; if (isMap(v)) { if ('sha256' in v && 'text' in v) f(v); for (const k in v) each(v[k], f); } };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (!line.trim()) continue;
    n++;
    const m = parse(line);
    if (!m) { out.push({ line: n, says: 'isn’t JSON' }); prev = sha256(line); continue; }
    if (m.prev !== prev || m.seq !== n - 1) out.push({ line: n, says: 'doesn’t follow from the line before' });
    prev = sha256(line); last = m.type;
    if (n === 1 && (m.type !== 'run' || m.format !== F.NAME)) out.push({ line: 1, says: 'isn’t the start of a run record' });
    for (const need of NEEDS[m.type] || []) if (!(need in m)) out.push({ line: n, says: `is a ${m.type} line without ${need}` });
    each(m, (w) => { if (!w.cut && typeof w.text === 'string' && sha256(w.text) !== w.sha256) out.push({ line: n, says: 'holds text that doesn’t match its hash' }); });
  }
  if (last !== 'seal') out.push({ line: n, says: 'is the last, and the file was never closed' });
  return { lines: n, problems: out };
}

const KNOWN = {
  run: 'format version id kind title objective app imported_from project branch directory limits contents',
  model: `step role place ${F.OP} ${F.PROVIDER} ${F.MODEL} ${F.SERVER} ${F.IN} ${F.OUT} ${F.CACHED} tokens cost duration_ms output note`,
  context: 'step part name fate bytes_before bytes_after tokens_before tokens_after why text',
  tool: `step ${F.OP} ${F.TOOL} ${F.CALL} effect arguments status exit_code result hosts shortened duration_ms`,
  approval: `step ${F.TOOL} effect arguments decision by`, file: 'step path act before_sha256 after_sha256 diff', commit: 'id branch message',
  choice: 'step what chosen by options reason', check: 'step name result by detail', note: 'text', end: 'reason detail summary totals', seal: 'entries'
};
for (const k in KNOWN) KNOWN[k] = new Set(KNOWN[k].split(' '));

/** The same run without anything anyone wrote: sizes and hashes stay, text goes, and the lines are chained afresh. */
export function withoutWords(record) {
  const out = []; let prev = ZERO;
  for (const e of record.entries) {
    const known = KNOWN[e.type]; if (!known) continue;
    const m = { seq: out.length }; if (e.at) m.at = e.at; m.type = e.type;
    for (const k in e) if (known.has(k) && !(k in m) && k !== 'prev') { if (isMap(e[k]) && 'sha256' in e[k]) { const { text, ...rest } = e[k]; m[k] = rest; } else m[k] = e[k]; }
    if (e.type === 'run') { m.contents = 'left_out'; m.original_last_line_sha256 = record.lastLineHash; }
    if (e.type === 'seal') m.entries = out.length;
    m.prev = prev;
    const line = json(m); prev = sha256(line); out.push(line);
  }
  return out.join('\n') + '\n';
}

/* ---------- in words ---------- */

export const size = (b) => (b < 1024 ? `${b} bytes` : b < 1048576 ? `${Math.floor(b / 1024)} KB` : `${Math.floor((b * 10) / 1048576) / 10} MB`);
export const times = (n) => (n === 1 ? 'once' : `${n.toLocaleString('en')} times`);
const n0 = (n) => (n ?? 0).toLocaleString('en');
export function money(minor, currency) {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency: currency || 'USD' }).format(minor / 100); } catch { return `${minor / 100} ${currency}`; }
}
const firstLine = (t) => (t.split('\n').find((l) => l.trim()) || '').trim();
export const preview = (w) => (typeof w?.text === 'string' ? firstLine(w.text).slice(0, 140) : w ? `${size(w.bytes || 0)}, left out of this file` : '');

export function ending(e) {
  if (!e) return 'It didn’t get to the end';
  const how = { finished: 'Finished', stopped: 'Someone stopped it', limit: 'Reached a limit', error: 'Something went wrong', not_recorded: 'The session file doesn’t say' }[e.reason] ?? 'Ended';
  const d = e.detail?.text?.trim() ? firstLine(e.detail.text).slice(0, 160) : '';
  return d ? `${how}: ${d}` : how;
}

/** The figures at the top. Every one says what it doesn't know. */
export function facts(r) {
  const s = r.start, of = (t) => r.entries.filter((e) => e.type === t), t = r.end?.totals;
  const turns = of('model'), here = turns.filter((e) => e.place === 'device'), cloud = turns.filter((e) => e.place === 'cloud'), dim = turns.length - here.length - cloud.length;
  const servers = [...new Set(cloud.map((e) => e[F.SERVER] ?? e[F.PROVIDER]).filter(Boolean))];
  const models = [...new Set(turns.map((e) => e[F.MODEL]).filter(Boolean))];
  const unknownTok = t?.turns_with_unknown_tokens ?? 0, unknownCost = t?.turns_with_unknown_cost ?? 0;
  const minor = t?.cost_minor ?? 0;
  const ctx = of('context');
  const stamps = r.entries.map((e) => Date.parse(e.at)).filter((x) => !Number.isNaN(x));
  return {
    app: [s.app?.name, s.app?.version].filter(Boolean).join(' '), project: s.project ?? null, branch: s.branch ?? null, ended: ending(r.end), reason: r.end?.reason ?? null,
    turns: turns.length, here: here.length, cloud: cloud.length, unsure: dim, servers, models, steps: Math.max(0, ...r.entries.map((e) => num(e.step) ?? 0)),
    tokensIn: t?.input_tokens ?? null, tokensOut: t?.output_tokens ?? null, tokensUnknown: unknownTok, tokensAbout: (t?.turns_with_estimated_tokens ?? 0) > 0,
    tokens: !turns.length ? 'None' : unknownTok === turns.length ? 'Not reported' : `${(t?.turns_with_estimated_tokens ?? 0) > 0 ? 'About ' : ''}${n0(t?.input_tokens)} in, ${n0(t?.output_tokens)} out${unknownTok ? `, and ${times(unknownTok)} not reported` : ''}`,
    cost: !turns.length || unknownCost === 0 ? (minor === 0 ? 'Nothing' : money(minor, t?.currency) + (t?.cost_from?.length === 1 && t.cost_from[0] === 'reported' ? ', as reported' : ', by a price list')) : unknownCost === turns.length ? 'Not in the file' : `At least ${money(minor, t?.currency)}, with ${times(unknownCost)} unknown`,
    hosts: [...new Set(of('tool').flatMap((e) => e.hosts || []))], leftOut: ctx.filter((e) => e.fate === 'left_out').length, shortened: ctx.filter((e) => e.fate === 'shortened' || e.fate === 'summarised').length,
    span: stamps.length > 1 ? Math.max(...stamps) - Math.min(...stamps) : 0, began: stamps.length ? Math.min(...stamps) : null,
    tools: of('tool').length, failed: of('tool').filter((e) => e.status === 'error').length, asked: of('approval').length, refused: of('approval').filter((e) => e.decision === 'refused').length,
    commits: of('commit').length, chain: r.chain, signs: signs(r)
  };
}

/** Every file the run touched, once, with what happened to it. */
export function files(r) {
  const by = new Map();
  for (const e of r.entries) if (e.type === 'file') {
    const f = by.get(e.path) || { path: e.path, read: 0, changed: 0, acts: new Set(), touches: [], plus: 0, minus: 0 };
    if (e.act === 'read') f.read++; else { f.changed++; f.touches.push(e); }
    f.acts.add(e.act);
    for (const l of e.diff?.text?.split('\n') || []) { if (l.startsWith('+') && !l.startsWith('+++')) f.plus++; else if (l.startsWith('-') && !l.startsWith('---')) f.minus++; }
    by.set(e.path, f);
  }
  return [...by.values()].sort((a, b) => b.changed - a.changed || b.read - a.read);
}

const PARTS = { instructions: 'instructions', objective: 'what was asked', file: 'a file', document: 'a document', message: 'a message', tool_result: 'what a tool said', summary: 'a summary', history: 'the conversation so far' };

/** One line in words: { title, detail, more, place, kind, step }, or null for a line that has nothing to show. */
export function describe(e) {
  const j = (...a) => a.filter(Boolean).join(' / ');
  const base = { kind: e.type, step: num(e.step), at: e.at };
  switch (e.type) {
    case 'run': return e.objective ? { ...base, title: 'Asked', detail: preview(e.objective), more: e.objective.text } : null;
    case 'model': {
      const used = [e[F.IN] != null && `${n0(e[F.IN])} in`, e[F.OUT] != null && `${n0(e[F.OUT])} out`].filter(Boolean).join(', ');
      return { ...base, title: e.role ?? 'Answered', place: e.place, detail: j(e[F.MODEL], e.place === 'device' ? 'on the device' : e.place === 'cloud' ? 'in the cloud' : 'where isn’t recorded', used ? `${e.tokens === 'estimated' ? 'about ' : ''}${used} tokens` : 'tokens unknown'), more: e.output?.text };
    }
    case 'context': {
      const was = e.bytes_before, now = e.bytes_after, tb = e.tokens_before, ta = e.tokens_after;
      return { ...base, fate: e.fate, title: e.part === 'message' ? 'Said' : { shortened: 'Shortened for the model', summarised: 'Summarised for the model', left_out: 'Kept from the model' }[e.fate] ?? 'Given to the model',
        detail: j(e.part === 'message' ? preview(e.text) : PARTS[e.part] ?? e.part, e.part === 'message' ? null : e.name, was != null && now != null && was !== now ? `${size(was)} became ${size(now)}` : (now ?? was) != null && e.part !== 'message' ? size(now ?? was) : null, tb != null && ta != null ? `${n0(tb)} tokens became ${n0(ta)}` : tb != null ? `${n0(tb)} tokens` : null, e.why), more: e.text?.text };
    }
    case 'tool': return { ...base, status: e.status, title: e[F.TOOL] ?? 'A tool', detail: j({ ok: 'worked', error: 'failed', refused: 'not run' }[e.status], e.exit_code != null && `exit ${e.exit_code}`, e.hosts?.length && `reached ${e.hosts.join(', ')}`, argLine(e)), more: [e.arguments?.text, e.result?.text].filter(Boolean).join('\n\n') || null };
    case 'approval': return { ...base, decision: e.decision, title: { allowed_once: 'Allowed once', allowed_for_run: 'Allowed for this run' }[e.decision] ?? 'Refused', detail: j(e[F.TOOL], e.by === 'person' ? 'by a person' : e.by && `by ${e.by}`, e.arguments && preview(e.arguments)) };
    case 'file': return { ...base, act: e.act, title: { read: 'Read', proposed: 'Proposed a change to', created: 'Made', modified: 'Changed', deleted: 'Deleted' }[e.act] ?? 'Touched', detail: e.path, more: e.diff?.text, diff: true };
    case 'commit': return { ...base, title: 'Committed', detail: j(e.id?.slice(0, 10), e.branch && `on ${e.branch}`, e.message && preview(e.message)), more: e.message?.text };
    case 'choice': return { ...base, title: `Chose ${e.what ?? 'a way on'}`, detail: j(e.chosen, e.by && `by ${e.by}`), more: e.reason?.text };
    case 'check': return { ...base, result: e.result, title: `Checked ${e.name ?? 'the run'}`, detail: { ok: 'Fine', warning: 'Worth a look', stopped: 'It stopped the run' }[e.result] ?? 'Not run', more: e.detail?.text };
    case 'note': return e.text ? { ...base, title: 'Note', detail: preview(e.text), more: e.text.text } : null;
    case 'end': return { ...base, title: 'Ended', detail: ending(e), more: e.summary?.text };
    default: return null;
  }
}

/** The one thing worth seeing in a tool's arguments: the command, the path, what was searched for. */
export function argLine(e) {
  const t = e.arguments?.text; if (typeof t !== 'string') return e.arguments ? preview(e.arguments) : '';
  const o = t.startsWith('{') ? parse(t) : null; if (!o) return firstLine(t).slice(0, 140);
  const v = o.command ?? o.cmd ?? o.file_path ?? o.path ?? o.pattern ?? o.query ?? o.url ?? o.description ?? Object.values(o).find((x) => typeof x === 'string');
  return firstLine(Array.isArray(v) ? v.at(-1) + '' : String(v ?? '')).slice(0, 140);
}
