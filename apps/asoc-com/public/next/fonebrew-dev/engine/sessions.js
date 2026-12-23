// SPDX-License-Identifier: GPL-3.0-or-later
// Reads a Claude Code or Codex session file into a Fonebrew run record. Neither is a published format and both
// change between versions, so nothing is relied on to be there, and what a file doesn't hold is never filled in.
// Follows the app's ClaudeCodeSession, CodexSession and SessionImport.
import { Writer, words, F } from './record.js';
import { sha256, byteLength } from './sha.js';

export class NotASession extends Error { constructor() { super('That file isn’t a Claude Code or Codex session, or a run record.'); } }
const MAX = 16 * 1024;
const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (o, k) => (typeof o?.[k] === 'string' ? o[k] : null);
const num = (o, k) => (typeof o?.[k] === 'number' ? Math.trunc(o[k]) : typeof o?.[k] === 'string' && /^-?\d+$/.test(o[k]) ? Number(o[k]) : null);
const map = (o, k) => (isMap(o?.[k]) ? o[k] : null);
const when = (s) => { const t = s ? Date.parse(s) : NaN; return Number.isNaN(t) ? null : t; };
const W = (t) => words(t, MAX);
const lastPart = (p) => (p ? p.replace(/[\\/]+$/, '').split(/[\\/]/).pop() : null);
/** A tool's result as text, whether it came as a string or in blocks. */
const flat = (c) => (c == null ? '' : typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (isMap(b) ? str(b, 'text') ?? `[${str(b, 'type') ?? 'something'}]` : String(b))).join('\n') : isMap(c) ? JSON.stringify(c) : String(c));
const said = (blocks) => blocks.map((b) => (isMap(b) && b.type === 'text' ? str(b, 'text') : null)).filter((t) => t !== null).join('\n\n');
const message = (step, text, at, extra = {}) => ({ type: 'context', step, part: 'message', name: 'from the person', fate: 'included', bytes_after: byteLength(text), text: W(text), at, ...extra });

function claude(lines) {
  const order = [], turns = new Map(), calls = new Map(), seen = new Set();
  let id = null, cwd = null, branch = null, version = null, began = null, ended = null, title = null, objective = null, mode = null, steps = 0;
  for (const l of lines) {
    const type = str(l, 'type'); if (!type) continue;
    if (type === 'summary') title = str(l, 'summary') ?? title;
    if (type === 'custom-title') title = str(l, 'customTitle') ?? title;
    if (type === 'ai-title') title ??= str(l, 'aiTitle');
    if (!['user', 'assistant', 'system'].includes(type)) continue;
    const uuid = str(l, 'uuid');
    if (uuid) { if (seen.has(uuid)) continue; seen.add(uuid); } // a resumed session repeats lines
    const at = when(str(l, 'timestamp')); if (at !== null) { began ??= at; ended = at; }
    id ??= str(l, 'sessionId'); cwd ??= str(l, 'cwd'); version = str(l, 'version') ?? version;
    const b = str(l, 'gitBranch'); if (b?.trim() && b !== 'HEAD') branch = b;
    const helper = l.isSidechain === true;
    const pm = str(l, 'permissionMode'); if (pm && pm !== mode) { mode = pm; order.push({ type: 'note', text: words(`Permission mode: ${pm}`), at }); }
    if (type === 'system') {
      if (str(l, 'subtype') === 'compact_boundary') {
        const c = map(l, 'compactMetadata');
        order.push({ type: 'context', step: steps + 1, part: 'history', fate: 'summarised', tokens_before: num(c, 'preTokens'), tokens_after: num(c, 'postTokens'), why: str(c, 'trigger') === 'manual' ? 'it was asked to' : 'the conversation got too long', at });
      }
      continue;
    }
    const m = map(l, 'message'); if (!m) continue;
    const blocks = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : Array.isArray(m.content) ? m.content : [];
    if (type === 'assistant') {
      const model = str(m, 'model');
      if (model === '<synthetic>') { const t = said(blocks); if (t.trim()) order.push({ type: 'note', text: W(t), at }); continue; }
      const key = str(m, 'id') ?? uuid ?? `line-${order.length}`;
      let t = turns.get(key); if (!t) { t = { turn: true, step: ++steps, at, helper, text: '', model: null, usage: null, usd: null, request: null }; turns.set(key, t); order.push(t); }
      t.model = model ?? t.model; t.request = str(l, 'requestId') ?? t.request;
      if (typeof l.costUSD === 'number') t.usd = Math.max(t.usd ?? 0, l.costUSD);
      const u = map(m, 'usage'); if (u && (num(u, 'output_tokens') ?? 0) >= (num(t.usage, 'output_tokens') ?? 0)) t.usage = u;
      const w = said(blocks); if (w.trim()) t.text += (t.text ? '\n\n' : '') + w;
      for (const x of blocks) if (isMap(x) && (x.type === 'tool_use' || x.type === 'server_tool_use')) {
        const c = { call: true, step: t.step, id: str(x, 'id'), name: str(x, 'name') ?? 'a tool', input: map(x, 'input') ?? {}, at, result: null, failed: false, extra: null };
        order.push(c); if (c.id) calls.set(c.id, c);
      }
      continue;
    }
    for (const x of blocks) if (isMap(x) && x.type === 'tool_result') {
      const c = calls.get(x.tool_use_id); if (!c) continue;
      c.result = flat(x.content); c.failed = x.is_error === true; c.extra = map(l, 'toolUseResult');
    }
    const w = said(blocks);
    if (l.isCompactSummary === true) order.push({ type: 'context', step: steps + 1, part: 'summary', fate: 'included', text: W(w), at });
    else if (w.trim() && l.isMeta !== true) {
      order.push(message(steps + 1, w, at, helper ? { part: 'instructions', name: 'to a helper' } : {}));
      if (!helper) objective ??= w;
    }
  }
  if (order.every((o) => o.type === 'note')) throw new NotASession();
  return finish('Claude Code', order, { id, cwd, branch, version, began, ended, objective: title ?? objective }, claudeTurn, claudeCall);
}
function claudeTurn(t) {
  const u = t.usage, cached = num(u, 'cache_read_input_tokens');
  // Cached input is billed differently but was still read, so it counts as input.
  const input = u ? (num(u, 'input_tokens') ?? 0) + (num(u, 'cache_creation_input_tokens') ?? 0) + (cached ?? 0) : null;
  return { type: 'model', step: t.step, role: t.helper ? 'A helper' : null, place: t.model?.startsWith('claude') ? 'cloud' : 'unknown', [F.OP]: 'chat', [F.PROVIDER]: t.request?.startsWith('req_') ? 'anthropic' : null,
    [F.MODEL]: t.model, [F.IN]: input, [F.OUT]: num(u, 'output_tokens'), [F.CACHED]: cached, tokens: u ? 'reported' : 'unknown',
    cost: t.usd === null ? { source: 'unknown' } : { source: 'reported', minor: Math.round(t.usd * 100), currency: 'USD' }, output: W(t.text), at: t.at };
}
function claudeCall(c) {
  const out = [{ type: 'tool', step: c.step, [F.OP]: 'execute_tool', [F.TOOL]: c.name, [F.CALL]: c.id, arguments: W(JSON.stringify(c.input)), status: c.result === null ? 'unknown' : c.failed ? 'error' : 'ok', result: c.result === null ? null : W(c.result), at: c.at }];
  const path = str(c.input, 'file_path') ?? str(c.input, 'notebook_path');
  if (!path || c.result === null || c.failed) return out;
  const before = str(c.extra, 'originalFile'), file = { type: 'file', step: c.step, path, at: c.at, before_sha256: before === null ? null : sha256(before) };
  if (c.name === 'Read') out.push({ ...file, act: 'read', before_sha256: null });
  if (c.name === 'Write') out.push({ ...file, act: str(c.extra, 'type') === 'create' ? 'created' : 'modified', after_sha256: str(c.input, 'content') === null ? null : sha256(c.input.content) });
  if (['Edit', 'MultiEdit', 'NotebookEdit'].includes(c.name)) out.push({ ...file, act: 'modified', diff: swapped(c.input) });
  return out;
}
/** An edit as the tool was given it: the old words out, the new ones in. */
function swapped(input) {
  const edits = Array.isArray(input.edits) ? input.edits.filter(isMap) : [input], lines = [];
  for (const e of edits) {
    const old = str(e, 'old_string'), now = str(e, 'new_string'); if (old === null || now === null) return null;
    lines.push(...old.split(/\r?\n/).map((l) => '-' + l), ...now.split(/\r?\n/).map((l) => '+' + l));
  }
  return W(lines.join('\n'));
}

const LOCAL = new Set(['ollama', 'lmstudio', 'oss', 'llama.cpp', 'llamacpp']);
const INJECTED = ['<environment_context', '<user_instructions', '# AGENTS.md instructions', '<permissions', '<skills', '<plugins', '<turn_aborted', '<INSTRUCTIONS'];
const EXIT = /(?:exited with code|Exit code:)\s*(-?\d+)/;
function codex(lines) {
  const order = [], calls = new Map(), shown = [];
  let id = null, cwd = null, branch = null, version = null, provider = null, model = null, rules = null, objective = null, began = null, ended = null;
  let steps = 0, open = null, lastTurn = null, records = false, total = null;
  const turn = (at) => { if (!open) { open = lastTurn = { turn: true, step: ++steps, at, model, text: '', usage: null }; order.push(open); } return open; };
  const used = (u) => { if (!u) return; const t = open ?? (lastTurn && !lastTurn.usage ? lastTurn : null); if (t) t.usage = u; open = null; };
  const instructions = (text, at) => order.push({ type: 'context', step: steps + 1, part: 'instructions', fate: 'included', bytes_after: byteLength(text), text: W(text), at });
  for (const l of lines) {
    const at = when(str(l, 'timestamp')); if (at !== null) { began ??= at; ended = at; }
    const wrapped = map(l, 'payload'), p = wrapped ?? l;
    const type = wrapped ? str(l, 'type') : !('type' in l) && typeof l.id === 'string' ? 'session_meta' : 'type' in l ? 'response_item' : null;
    if (type === 'session_meta' && id === null) { id = str(p, 'id'); cwd = str(p, 'cwd'); version = str(p, 'cli_version'); provider = str(p, 'model_provider'); branch = str(map(p, 'git'), 'branch'); }
    else if (type === 'turn_context') {
      model = str(p, 'model') ?? model; cwd ??= str(p, 'cwd');
      const sp = map(p, 'sandbox_policy'), sandbox = str(p, 'sandbox_policy') ?? str(sp, 'type') ?? str(sp, 'mode'), ap = str(p, 'approval_policy');
      const now = [ap && `Asks for approval: ${ap}`, sandbox && `sandbox: ${sandbox}`].filter(Boolean).join(', ');
      if (now && now !== rules) { rules = now; order.push({ type: 'note', text: words(now), at }); }
    } else if (type === 'compacted') {
      open = null; const s = str(p, 'message') ?? '';
      order.push({ type: 'context', step: steps + 1, part: 'history', fate: 'summarised', why: 'the conversation got too long', text: s.trim() ? W(s) : null, at });
    } else if (type === 'token_usage_record') { records = true; used(map(p, 'usage')); }
    else if (type === 'response_item') {
      const kind = str(p, 'type');
      if (kind === 'message') {
        const text = flat(p.content), role = str(p, 'role');
        if (role === 'assistant') { const t = turn(at); t.text += (t.text ? '\n\n' : '') + text; }
        else if (role === 'user') {
          const parts = Array.isArray(p.content) ? p.content.map((x) => str(x, 'text')).filter((x) => x !== null) : [str(p, 'content')].filter((x) => x !== null);
          const own = parts.filter((x) => !INJECTED.some((i) => x.trimStart().startsWith(i))).join('\n\n').trim();
          if (own) { open = null; objective ??= own; order.push(message(steps + 1, own, at)); } else if (text.trim()) instructions(text, at);
        } else if (text.trim()) instructions(text, at);
      } else if (['function_call', 'custom_tool_call', 'local_shell_call', 'web_search_call'].includes(kind)) {
        const act = map(p, 'action');
        const c = { call: true, step: turn(at).step, id: str(p, 'call_id') ?? str(p, 'id'), name: str(p, 'name') ?? (kind === 'web_search_call' ? 'web_search' : 'shell'), args: str(p, 'arguments') ?? str(p, 'input') ?? (act ? JSON.stringify(act) : ''), at, result: null, exit: null, ms: null };
        order.push(c); if (c.id) calls.set(c.id, c);
      } else if (kind === 'function_call_output' || kind === 'custom_tool_call_output') {
        const c = calls.get(str(p, 'call_id'));
        if (c) {
          const raw = flat(p.output); let inner = null;
          if (raw.startsWith('{')) try { inner = JSON.parse(raw); } catch { /* it is only text */ }
          c.result = str(inner, 'output') ?? raw;
          const x = EXIT.exec(raw.slice(0, 400)); c.exit ??= num(map(inner, 'metadata'), 'exit_code') ?? (x ? Number(x[1]) : null);
          open = null;
        }
      }
    } else if (type === 'event_msg') {
      const msg = str(p, 'message');
      switch (str(p, 'type')) {
        case 'user_message': if (msg?.trim()) shown.push(message(null, msg, at)); break;
        case 'agent_message': if (msg?.trim()) shown.push({ turn: true, at, model, text: msg, usage: null }); break;
        case 'exec_command_end': { const c = calls.get(str(p, 'call_id')); if (c) { c.exit = num(p, 'exit_code') ?? c.exit; c.result ??= str(p, 'aggregated_output'); const d = map(p, 'duration'); if (d) c.ms = (num(d, 'secs') ?? 0) * 1000 + Math.floor((num(d, 'nanos') ?? 0) / 1e6); } break; }
        case 'patch_apply_end': if (p.success !== false) for (const [path, how] of Object.entries(map(p, 'changes') ?? {})) order.push(touched(path, how, steps, at)); break;
        case 'token_count': { const info = map(p, 'info'); if (!records && info) { const sum = map(info, 'total_token_usage'), key = JSON.stringify(sum); if (!sum || key !== total) { total = key; used(map(info, 'last_token_usage')); } } break; } // the same figure can be sent twice
        case 'turn_aborted': open = null; order.push({ type: 'note', text: words('This turn was stopped before it finished.'), at }); break;
        case 'error': if (msg) order.push({ type: 'note', text: W(msg), at }); break;
      }
    }
  }
  if (!order.some((o) => o.turn)) for (const m of shown) { if (m.turn) order.push({ ...m, step: ++steps }); else { objective ??= m.text.text; order.push({ ...m, step: steps + 1 }); } }
  if (!order.length) throw new NotASession();
  const here = LOCAL.has(provider);
  const turnOf = (t) => ({ type: 'model', step: t.step, place: here ? 'device' : provider ? 'cloud' : 'unknown', [F.OP]: 'chat', [F.PROVIDER]: here ? null : provider, [F.MODEL]: t.model, [F.IN]: num(t.usage, 'input_tokens'), [F.OUT]: num(t.usage, 'output_tokens'), [F.CACHED]: num(t.usage, 'cached_input_tokens'),
    tokens: t.usage ? 'reported' : 'unknown', cost: here ? { source: 'on_device', minor: 0 } : { source: 'unknown' }, output: W(t.text), at: t.at });
  const callOf = (c) => [{ type: 'tool', step: c.step, [F.OP]: 'execute_tool', [F.TOOL]: c.name, [F.CALL]: c.id, arguments: W(c.args), status: c.exit !== null ? (c.exit === 0 ? 'ok' : 'error') : c.result === null ? 'unknown' : 'ok', exit_code: c.exit, result: c.result === null ? null : W(c.result), duration_ms: c.ms, at: c.at }];
  return finish('Codex', order, { id, cwd, branch, version, began, ended, objective }, turnOf, callOf);
}
/** Two shapes of the same thing: {"type":"add","content":…} and {"add":{"content":…}}. */
function touched(path, how, step, at) {
  const kind = str(how, 'type') ?? Object.keys(isMap(how) ? how : {}).find((k) => ['add', 'update', 'delete'].includes(k)), inner = map(how, kind) ?? how;
  const body = str(inner, 'content'), diff = str(inner, 'unified_diff');
  return { type: 'file', step, path, act: { add: 'created', delete: 'deleted' }[kind] ?? 'modified', after_sha256: kind === 'add' && body !== null ? sha256(body) : null, diff: diff === null ? null : W(diff), at };
}

function finish(tool, order, s, turnOf, callOf) {
  const w = new Writer({ id: crypto.randomUUID(), kind: 'agent', title: `${tool} session`, objective: s.objective ? W(s.objective) : null, app: s.version ? { name: tool, version: s.version } : { name: tool },
    imported_from: `${tool} session ${s.id ?? ''}`.trim(), project: lastPart(s.cwd), branch: s.branch, directory: s.cwd, at: s.began ?? 0 }, () => s.ended ?? s.began ?? 0);
  for (const o of order) { if (o.turn) w.add(turnOf(o)); else if (o.call) callOf(o).forEach((e) => w.add(e)); else w.add(o); }
  w.add({ type: 'end', reason: 'not_recorded', at: s.ended });
  return { tool, text: w.toString() };
}

function kindOfLine(l) {
  if (['session_meta', 'response_item', 'turn_context'].includes(l.type)) return codex;
  if (!('type' in l) && typeof l.id === 'string' && typeof l.timestamp === 'string' && ('instructions' in l || 'git' in l)) return codex;
  if (typeof l.sessionId === 'string' && ['user', 'assistant', 'system', 'attachment'].includes(l.type) && typeof l.uuid === 'string') return claude;
  return null;
}

/** Any file this can open, as a run record: { text, tool, unreadable }. tool is null for a record of Fonebrew's own. */
export function open(text) {
  let unreadable = 0; const lines = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    let v; try { v = JSON.parse(raw); } catch { unreadable++; continue; }
    if (isMap(v)) lines.push(v); else unreadable++;
  }
  if (lines[0]?.type === 'run' && lines[0].format === F.NAME) return { text, tool: null, unreadable: 0 };
  let read = null; for (const l of lines.slice(0, 40)) if ((read = kindOfLine(l))) break;
  if (!read) throw new NotASession();
  return { ...read(lines), unreadable };
}
