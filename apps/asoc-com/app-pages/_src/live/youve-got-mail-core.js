// You've got Mail: the engine, ported from Kotlin to JavaScript.
// search-core (QueryParser, NaturalQuery, RelativeDate, Evaluator, Matcher, QueryCompiler, Text) + mail-core (MailFields, MailSearch,
// MailNatural, SearchSuggest, Selection, DigestBuilder). SQLite's FTS5 is replaced by the small in-memory index at `Index`.
const DAY = 86400000, isWs = (c) => /\s/.test(c), isLD = (c) => /[\p{L}\p{Nd}]/u.test(c);

// ---------- Text.kt ----------
export const normalize = (s) => s.normalize('NFKC').toLowerCase().replace(/[ \t\n\v\f\r]+/g, ' ').trim();
// FTS5 `unicode61 remove_diacritics 2`
export const tokens = (s) => (s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

// ---------- Model.kt: FieldRegistry ----------
function editPlain(a, b) {
  if (a === b) return 0; if (!a) return b.length; if (!b) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i), cur = [];
  for (let i = 1; i <= a.length; i++) { cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
class Registry {
  constructor(fields) { this.map = new Map(); for (const f of fields) { this.map.set(f.key, f); for (const a of f.aliases) this.map.set(a, f); } this.keys = fields.map((f) => f.key); }
  get(k) { return this.map.get(k.toLowerCase()); }
  suggest(typed) {
    const t = typed.toLowerCase(); if (!t) return null;
    const max = t.length <= 3 ? 1 : t.length <= 6 ? 2 : 3; let best = null, score = 1e9;
    for (const k of this.keys) { const d = editPlain(t, k); if (d >= 1 && d <= max && d * 100 + k.length < score) { score = d * 100 + k.length; best = k; } }
    return best;
  }
}

// ---------- RelativeDate.kt ----------
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const day0 = (y, m, d) => new Date(y, m, d).getTime();
export function resolveRange(raw, now) {
  const t = new Date(now), y = t.getFullYear(), m = t.getMonth(), d = t.getDate(), r = raw.toLowerCase(), monday = d - ((t.getDay() + 6) % 7);
  const days = (a, b) => [day0(y, m, a), day0(y, m, b)], month = (yy, mm) => [day0(yy, mm, 1), day0(yy, mm + 1, 1)], year = (yy) => [day0(yy, 0, 1), day0(yy + 1, 0, 1)];
  if (r === 'today') return days(d, d + 1); if (r === 'yesterday') return days(d - 1, d);
  if (r === 'last-week') return days(monday - 7, monday); if (r === 'this-week') return days(monday, monday + 7);
  if (r === 'this-month') return month(y, m); if (r === 'last-month') return month(y, m - 1);
  if (r === 'this-year') return year(y); if (r === 'last-year') return year(y - 1);
  if (/^\d{4}$/.test(raw)) return year(+raw);
  let k = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (k) { const x = new Date(+k[1], k[2] - 1, +k[3]); return x.getMonth() === k[2] - 1 && x.getDate() === +k[3] ? [x.getTime(), day0(+k[1], k[2] - 1, +k[3] + 1)] : null; }
  k = /^([a-z]+)(?:-(\d{4}))?$/.exec(r);
  if (k && MONTHS.includes(k[1])) { const mm = MONTHS.indexOf(k[1]); return month(k[2] ? +k[2] : mm <= m ? y : y - 1, mm); }
  k = /^-(\d+)([dwm])$/.exec(raw);
  if (k) { const n = +k[1]; if (n > 1e6) return null; return k[2] === 'm' ? (() => { const x = new Date(y, m - n + 1, 0); const dd = Math.min(d, x.getDate()); return [day0(x.getFullYear(), x.getMonth(), dd), day0(x.getFullYear(), x.getMonth(), dd + 1)]; })() : days(d - n * (k[2] === 'w' ? 7 : 1), d - n * (k[2] === 'w' ? 7 : 1) + 1); }
  return null;
}

// ---------- QueryParser.kt ----------
const wordChar = (c) => !isWs(c) && c !== '(' && c !== ')' && c !== '"';
function tokenize(s, diag) {
  const out = [], n = s.length; let i = 0;
  const until = (stop) => { let b = '', ok = false; while (i < n) { if (s[i] === stop) { ok = true; i++; break; } b += s[i++]; } return [b, ok]; };
  while (i < n) {
    const c = s[i], start = i;
    if (isWs(c)) i++;
    else if (c === '(' || c === ')') { out.push({ k: c, t: c }); i++; }
    else if (c === '-' && i + 1 < n && '"/(?'.includes(s[i + 1])) { out.push({ k: 'NOT', t: '-' }); i++; }
    else if (c === '"') { i++; const [b, ok] = until('"'); if (!ok) diag.push({ d: 'quote', at: start }); out.push({ k: 'PHRASE', t: b }); }
    else if (c === '/') {
      i++; let b = '', ok = false; while (i < n && !isWs(s[i])) { if (s[i] === '/') { ok = true; i++; break; } b += s[i++]; }
      if (ok) { let ic = false; if (s[i] === 'i') { ic = true; i++; } out.push({ k: 'REGEX', t: b, ic }); } else { diag.push({ d: 'regex', at: start }); out.push({ k: 'WORD', t: '/' + b }); }
    } else if (c === '?') {
      i++; if (s[i] === '"') { i++; const [b, ok] = until('"'); if (!ok) diag.push({ d: 'quote', at: start }); out.push({ k: 'SEMANTIC', t: b }); } else { let b = ''; while (i < n && wordChar(s[i])) b += s[i++]; out.push({ k: 'SEMANTIC', t: b }); }
    } else {
      const neg = c === '-' && i + 1 < n && (isLD(s[i + 1]) || s[i + 1] === '_'); if (neg) i++;
      let id = ''; while (i < n && (isLD(s[i]) || s[i] === '_')) id += s[i++];
      if (id && s[i] === ':') {
        i++; let v = '';
        if (s[i] === '"') { i++; const [b, ok] = until('"'); if (!ok) diag.push({ d: 'quote', at: start }); v = '"' + b + '"'; } else while (i < n && wordChar(s[i])) v += s[i++];
        out.push({ k: 'FACET', t: id + ':' + v, neg }); continue;
      }
      i = start; let w = ''; while (i < n && wordChar(s[i])) w += s[i++]; if (!w) { i = start + 1; continue; }
      const u = w.toUpperCase(); out.push(u === 'AND' ? { k: 'AND', t: w } : u === 'OR' || w === '|' ? { k: 'OR', t: w } : u === 'NOT' ? { k: 'NOT', t: w } : { k: 'WORD', t: w });
    }
  }
  return out;
}
const numeric = (raw) => /^[+-]?\d+(\.\d*)?[\p{L}%]*$/u.test(raw.trim());
const backed = (f, v) => { try { return f.backed(v); } catch (e) { return true; } };
const facetNode = (key, op, value) => { const n = { t: 'facet', key, op, value }; const i = op === 'EQ' ? value.indexOf('..') : -1; if (i >= 0) n.range = [value.slice(0, i), value.slice(i + 2)]; return n; };
export function parse(rawText, reg, now) {
  const diag = [], tk = tokenize(rawText, diag); let p = 0; const peek = () => tk[p];
  const term = (w) => (w.endsWith('*') ? { t: 'term', text: w.slice(0, -1), prefix: true } : { t: 'term', text: w, prefix: false });
  const facet = (raw) => {
    const c = raw.indexOf(':'), key = raw.slice(0, c); let v = raw.slice(c + 1); if (v.length >= 2 && v[0] === '"' && v.endsWith('"')) v = v.slice(1, -1);
    const f = reg.get(key); if (!f) { diag.push({ d: 'field', typed: key, suggestion: reg.suggest(key) }); return { t: 'term', text: key + ':' + v, prefix: false }; }
    let op = 'EQ'; for (const [s, o] of [['>=', 'GTE'], ['<=', 'LTE'], ['!=', 'NE'], ['>', 'GT'], ['<', 'LT']]) if (v.startsWith(s)) { op = o; v = v.slice(s.length); break; }
    const parts = op === 'EQ' && v.includes('..') ? [v.slice(0, v.indexOf('..')), v.slice(v.indexOf('..') + 2)] : [v];
    if (f.kind === 'DATE' && parts.some((x) => !resolveRange(x, now))) diag.push({ d: 'date', key, raw: v });
    if (f.kind === 'NUMBER' && parts.some((x) => !numeric(x))) diag.push({ d: 'number', key, raw: v });
    if (op !== 'NE' && !backed(f, v)) diag.push({ d: 'unindexed', key, value: v });
    return facetNode(key, op, v);
  };
  const or = () => { const a = and(); if (!a) return null; const ch = [a]; while (peek() && peek().k === 'OR') { p++; const b = and(); if (b) ch.push(b); } return ch.length === 1 ? a : { t: 'or', ch }; };
  const and = () => { const a = unary(); if (!a) return null; const ch = [a]; for (;;) { const t = peek(); if (!t || t.k === 'OR' || t.k === ')') break; if (t.k === 'AND') p++; const b = unary(); if (!b) break; ch.push(b); } return ch.length === 1 ? a : { t: 'and', ch }; };
  const unary = () => {
    const t = peek(); if (!t) return null;
    if (t.k === 'NOT') { p++; const c = unary(); return c && { t: 'not', c }; }
    if (t.k === 'WORD' && t.t.length > 1 && t.t[0] === '-') { p++; return { t: 'not', c: term(t.t.slice(1)) }; }
    if (t.k === 'FACET' && t.neg) { p++; return { t: 'not', c: facet(t.t) }; }
    return primary();
  };
  const primary = () => {
    const t = peek(); if (!t) return null;
    switch (t.k) {
      case '(': { p++; const x = or(); if (peek() && peek().k === ')') p++; return x; }
      case 'PHRASE': p++; return { t: 'phrase', text: t.t };
      case 'REGEX': p++; return { t: 'regex', pattern: t.t, ic: t.ic };
      case 'SEMANTIC': p++; return { t: 'semantic', text: t.t };
      case 'FACET': p++; return facet(t.t);
      case 'WORD': p++; return term(t.t);
      default: return null;
    }
  };
  const root = tk.length ? or() : null, facets = [];
  (function walk(n) { if (!n) return; if (n.t === 'facet') facets.push(n); else if (n.ch) n.ch.forEach(walk); else if (n.c) walk(n.c); })(root);
  return { rawText, root, facets, diagnostics: diag, chips: !root ? [] : (root.t === 'and' ? root.ch : [root]).map((n) => ({ text: render(n), facet: n.t === 'facet' || (n.t === 'not' && n.c.t === 'facet') })) };
}
// QueryCompiler.renderCanonical
const OPS = { EQ: '', NE: '!=', GT: '>', GTE: '>=', LT: '<', LTE: '<=' }, q = (s) => (/[\s()]/.test(s) ? '"' + s + '"' : s);
export function render(n) {
  switch (n.t) {
    case 'term': return n.text + (n.prefix ? '*' : ''); case 'phrase': return '"' + n.text + '"'; case 'regex': return '/' + n.pattern + '/' + (n.ic ? 'i' : ''); case 'semantic': return '?' + q(n.text);
    case 'facet': return n.key + ':' + q(OPS[n.op] + n.value); case 'not': return '-' + (n.c.t === 'and' || n.c.t === 'not' ? '(' + render(n.c) + ')' : render(n.c));
    case 'and': return n.ch.map(render).join(' '); default: return '(' + n.ch.map(render).join(' OR ') + ')';
  }
}
/** QueryText.kt */
export const explain = (d) => ({
  field: () => `“${d.typed}:” isn't a field${d.suggestion ? `, did you mean “${d.suggestion}:”?` : ''}`, unindexed: () => `Nothing has ${d.key}:${d.value}`, quote: () => "A quote isn't closed", regex: () => "A /pattern/ isn't closed",
  date: () => `“${d.raw}” isn't a date ${d.key}: understands (try today, 2024-03-01, 7d, last-month)`, number: () => `“${d.raw}” isn't a number for ${d.key}:`,
}[d.d]());

// ---------- NaturalQuery.kt ----------
const FILLER = new Set(['from', 'in', 'of', 'the', 'my', 'files', 'show', 'me', 'find']), single = (w) => (w.length > 1 && w.endsWith('s') ? w.slice(0, -1) : w);
function natural(raw, kinds) {
  const parts = []; { let b = '', i = 0; const n = raw.length; while (i < n) { const c = raw[i]; if (isWs(c)) { if (b) parts.push(b); b = ''; i++; } else if (c === '"') { const s = i++; while (i < n && raw[i] !== '"') i++; if (i < n) i++; b += raw.slice(s, i); } else if (c === '(') { const s = i++; let d = 1; while (i < n && d > 0) { if (raw[i] === '(') d++; if (raw[i] === ')') d--; i++; } b += raw.slice(s, i); } else { b += c; i++; } } if (b) parts.push(b); }
  const structured = (t) => /^["(/?]/.test(t) || /^(and|or|not|\|)$/i.test(t) || /^-?[A-Za-z_][A-Za-z0-9_]*:/.test(t);
  const dateValue = (w, i) => { const x = w[i]; if (!x) return null; if (MONTHS.includes(x.toLowerCase())) { const y = w[i + 1]; return y && /^\d{4}$/.test(y) ? [x.toLowerCase() + '-' + y, 2] : [x.toLowerCase(), 1]; } return /^\d{4}$/.test(x) ? [x, 1] : null; };
  const sizeValue = (w, i) => { const x = w[i]; if (!x) return null; if (/^\d+(\.\d+)?[a-zA-Z]+$/.test(x)) return [x.toLowerCase(), 1]; if (/^\d+(\.\d+)?$/.test(x) && /^[a-zA-Z]{1,3}$/.test(w[i + 1] || '')) return [x + w[i + 1].toLowerCase(), 2]; return null; };
  const frag = (w, i) => {
    const a = w[i].toLowerCase(), b = (w[i + 1] || '').toLowerCase(); let v;
    if ((a === 'this' || a === 'last') && ['week', 'month', 'year'].includes(b)) return ['modified:' + a + '-' + b, i + 2];
    if (a === 'today' || a === 'yesterday') return ['modified:' + a, i + 1];
    const pre = { since: '>=', before: '<', from: '', in: '' }[a]; if (pre !== undefined && (v = dateValue(w, i + 1))) return ['modified:' + pre + v[0], i + 1 + v[1]];
    if ((v = dateValue(w, i))) return ['modified:' + v[0], i + v[1]];
    const c = a === 'bigger' && b === 'than' ? ['>', 2] : a === 'smaller' && b === 'than' ? ['<', 2] : a === 'over' || a === 'above' ? ['>', 1] : a === 'under' || a === 'below' ? ['<', 1] : null;
    if (c && (v = sizeValue(w, i + c[1]))) return ['size:' + c[0] + v[0], i + c[1] + v[1]];
    const s = { large: '>25mb', huge: '>100mb', small: '<1mb', tiny: '<100kb' }[a]; if (s) return ['size:' + s, i + 1];
    const k = kinds.get(single(a)); return k ? ['type:' + k, i + 1] : null;
  };
  let changed = false, run = []; const out = [];
  const flush = () => {
    const o = []; let i = 0; const fill = (x) => FILLER.has(x.toLowerCase());
    while (i < run.length) { const f = frag(run, i); if (!f) { o.push(run[i++]); continue; } while (o.length && fill(o[o.length - 1])) o.pop(); o.push(f[0]); changed = true; i = f[1]; while (i < run.length && fill(run[i])) i++; }
    out.push(...o); run = [];
  };
  for (const t of parts) if (structured(t)) { flush(); out.push(t); } else run.push(t);
  flush(); return changed ? out.join(' ') : raw;
}

// ---------- Model.kt: Category ----------
export const CATS = [['replies', 'Replies'], ['tickets', 'Tickets'], ['otp', 'OTP'], ['travel', 'Travel'], ['people', 'People'], ['receipts', 'Receipts'], ['shipping', 'Shipping'], ['events', 'Events'], ['finance', 'Finance'], ['security', 'Security'], ['newsletters', 'Newsletters'], ['promotions', 'Promotions'], ['social', 'Social'], ['updates', 'Updates'], ['other', 'Other']];
const catKey = (k) => { const l = k.toLowerCase(), c = CATS.find((x) => x[0] === l) || CATS.find((x) => x[0] === l.replace(/s$/, '')); return c ? c[0] : null; };
export const catLabel = (k) => (CATS.find((x) => x[0] === k) || ['', k])[1];

// ---------- MailNatural.kt ----------
const KINDS = new Map(Object.entries({ photos: 'image', images: 'image', pictures: 'image', pics: 'image', screenshots: 'image', pdfs: 'pdf', documents: 'document', docs: 'document', spreadsheets: 'spreadsheet', sheets: 'spreadsheet', slides: 'presentation', presentations: 'presentation', decks: 'presentation', videos: 'video', recordings: 'audio', voicemails: 'audio', zips: 'archive', archives: 'archive', invites: 'calendar', invitations: 'calendar' }).map(([k, v]) => [single(k), v]));
const CATWORDS = new Map([...CATS.flatMap(([k, l]) => [[k, k], [l.toLowerCase(), k]]), ...Object.entries({ codes: 'otp', otps: 'otp', verification: 'otp', packages: 'shipping', deliveries: 'shipping', parcels: 'shipping', flights: 'travel', trips: 'travel', bookings: 'travel', orders: 'receipts', invoices: 'receipts', bills: 'finance', statements: 'finance', newsletter: 'newsletters', promos: 'promotions', marketing: 'promotions', ads: 'promotions', notifications: 'updates', alerts: 'security', support: 'tickets', issues: 'tickets' })]);
const STATE = new Map(Object.entries({ unread: 'is:unread', unopened: 'is:unread', starred: 'is:starred', flagged: 'is:starred', important: 'is:important', pinned: 'is:pinned', snoozed: 'is:snoozed', muted: 'is:muted', unanswered: 'is:unanswered', replied: 'is:replied', drafts: 'in:drafts', sent: 'in:sent', trash: 'in:trash', spam: 'in:spam', archived: 'in:archive', tracked: 'is:tracked' }));
const DATEISH = new Set([...MONTHS, 'today', 'yesterday', 'last', 'this']), STOP = new Set(['all', 'my', 'the', 'mails', 'emails', 'messages', 'mail', 'email', 'show', 'me', 'find', 'get', 'any']);
export function mailNatural(text) {
  const words = []; { let b = '', inQ = false; for (const c of text) { if (c === '"') { inQ = !inQ; b += c; } else if (isWs(c) && !inQ) { if (b) words.push(b); b = ''; } else b += c; } if (b) words.push(b); }
  if (!words.length) return text;
  const out = [], w = (k) => (words[k] === undefined ? undefined : words[k].toLowerCase()), has = (x) => x !== undefined, int = (x) => has(x) && /^[+-]?\d+$/.test(x), unit = (x) => (has(x) ? { hour: 'h', day: 'd', week: 'w', month: 'm', year: 'y' }[x.replace(/s+$/, '')] : undefined), quote = (s) => (/\s/.test(s) ? '"' + s + '"' : s);
  let changed = false, i = 0; const put = (s, n) => { out.push(s); i += n; changed = true; };
  while (i < words.length) {
    const word = words[i], lw = word.toLowerCase(), n1 = w(i + 1);
    if (word.includes(':') || /^["(\-/]/.test(word)) { out.push(word); i++; continue; }
    if ((lw === 'from' || lw === 'by') && has(n1) && !DATEISH.has(n1) && !/^\d{4}$/.test(n1)) put('from:' + quote(words[i + 1]), 2);
    else if ((lw === 'to' || lw === 'for') && has(n1) && !STOP.has(n1) && !DATEISH.has(n1)) put('to:' + quote(words[i + 1]), 2);
    else if (lw === 'with' && ['attachments', 'attachment', 'files'].includes(n1)) put('has:attachment', 2);
    else if (lw === 'with' && n1 === 'an' && w(i + 2) === 'attachment') put('has:attachment', 3);
    else if ((lw === 'older' || lw === 'newer') && n1 === 'than' && int(w(i + 2))) { const u = unit(w(i + 3)); if (u) put((lw === 'older' ? 'older_than:' : 'newer_than:') + w(i + 2) + u, 4); else { out.push(word); i++; } }
    else if ((lw === 'in' || lw === 'within') && n1 === 'the' && w(i + 2) === 'last' && int(w(i + 3)) && unit(w(i + 4))) put('newer_than:' + w(i + 3) + unit(w(i + 4)), 5);
    else if (lw === 'in' && ['inbox', 'sent', 'drafts', 'trash', 'spam', 'junk', 'archive'].includes(n1)) put('in:' + n1, 2);
    else if (lw === 'about' && has(n1)) { i++; changed = true; }
    else if (STATE.has(lw)) put(STATE.get(lw), 1);
    else if (CATWORDS.has(lw)) put('category:' + CATWORDS.get(lw), 1);
    else if (lw === 'unsubscribable' || lw === 'lists' || (lw === 'mailing' && n1 === 'lists')) put('has:unsubscribe', lw === 'mailing' ? 2 : 1);
    else if (STOP.has(lw) && !out.length) { i++; changed = true; }
    else { out.push(word); i++; }
  }
  return changed ? out.join(' ') : text;
}

// ---------- MailFields.kt ----------
export const parseSize = (raw) => { const m = /^(\d+(?:\.\d+)?)\s*(b|k|kb|m|mb|g|gb)?$/i.exec(raw.trim()); return m ? Math.floor(+m[1] * ({ k: 1024, m: 1048576, g: 1073741824 }[(m[2] || 'b')[0].toLowerCase()] || 1)) : null; };
export const parseAge = (raw) => { const m = /^(\d+)\s*(h|d|w|m|y)$/i.exec(raw.trim()); return m ? +m[1] * { h: 3600000, d: DAY, w: 7 * DAY, m: 30 * DAY, y: 365 * DAY }[m[2].toLowerCase()] : null; };
const cmp = (a, op, n) => ({ EQ: a === n, NE: a !== n, GT: a > n, GTE: a >= n, LT: a < n, LTE: a <= n }[op]);
const int = (v) => (/^[+-]?\d+$/.test(v) ? +v : null), dom = (a) => a.address.slice(a.address.indexOf('@') + 1);
const ends = (s, l) => l.some((e) => (s || '').toLowerCase().endsWith(e));
const KIND = {
  image: (m) => m.startsWith('image/'), pdf: (m, n) => m === 'application/pdf' || ends(n, ['.pdf']), document: (m, n) => m.includes('word') || m.includes('opendocument.text') || m === 'application/rtf' || ends(n, ['.doc', '.docx', '.odt', '.rtf', '.pages']),
  spreadsheet: (m, n) => m.includes('sheet') || m.includes('excel') || m === 'text/csv' || ends(n, ['.xls', '.xlsx', '.ods', '.csv', '.numbers']), presentation: (m, n) => m.includes('presentation') || m.includes('powerpoint') || ends(n, ['.ppt', '.pptx', '.odp', '.key']),
  video: (m) => m.startsWith('video/'), audio: (m) => m.startsWith('audio/'), archive: (m, n) => m.includes('zip') || m.includes('compressed') || m.includes('x-tar') || ends(n, ['.zip', '.rar', '.7z', '.tar', '.gz']), calendar: (m, n) => m === 'text/calendar' || m === 'application/ics' || ends(n, ['.ics']), eml: (m) => m === 'message/rfc822',
};
const ROLE = { inbox: 'INBOX', sent: 'SENT', drafts: 'DRAFTS', draft: 'DRAFTS', trash: 'TRASH', bin: 'TRASH', deleted: 'TRASH', spam: 'JUNK', junk: 'JUNK', archive: 'ARCHIVE', archived: 'ARCHIVE' };
const HASX = ['attachment', 'attachments', 'file', 'files', 'invite', 'unsubscribe', 'tracker', 'trackers', 'otp', 'code', 'tldr', 'calendar'];
function fields(accounts) {
  const T = (key, aliases, test, x = {}) => ({ key, kind: 'TEXT', aliases, backed: () => true, exact: () => true, match: (h, op, v, now) => (op === 'NE' ? !test(h, v, now) : test(h, v, now)), ...x });
  const me = (h) => accounts.find((a) => a.id === h.acc).me;
  const addr = (a, v, h) => { const n = v.toLowerCase(), s = a.address.toLowerCase(); if (n === 'me') return me(h).includes(s); if (n[0] === '@') return dom(a) === n.slice(1) || dom(a).endsWith('.' + n.slice(1)); return s.includes(n) || (a.name || '').toLowerCase().includes(n); };
  const rcpt = (key, al, pick) => T(key, al, (h, v) => pick(h).some((a) => addr(a, v, h)), { exact: (v) => v.toLowerCase() === 'me' });
  const IS = { unread: (h) => !h.seen, read: (h) => h.seen, starred: (h) => h.flagged, flagged: (h) => h.flagged, unstarred: (h) => !h.flagged, answered: (h) => h.answered, replied: (h) => h.answered, unanswered: (h) => !h.answered, forwarded: (h) => !!h.forwarded, draft: (h) => h.box === 'DRAFTS', pinned: (h) => !!h.pinned, snoozed: (h, n) => h.snoozed > n, muted: (h) => !!h.muted, important: (h) => !!h.important, bulk: (h) => h.bulk || !!h.listId, automated: (h) => h.auto, person: (h) => h.category === 'people' || h.category === 'replies', mine: (h) => me(h).includes(h.from.address) || h.box === 'SENT', attachment: (h) => h.parts.length > 0, otp: (h) => !!h.otp || h.category === 'otp', tracked: (h) => h.trackers > 0 };
  IS.human = IS.person; IS.sent = IS.mine;
  const acct = (v) => { const l = v.toLowerCase(); return accounts.filter((a) => a.email.includes(l) || a.provider === l || a.display.toLowerCase() === l || (a.name || '').toLowerCase() === l).map((a) => a.id); };
  const date = (key, aliases, forced) => ({ key, kind: 'DATE', aliases, backed: () => true, exact: () => true, match: (h, op, v, now) => { const r = resolveRange(v, now); if (!r) return false; const t = h.at; return { EQ: t >= r[0] && t < r[1], NE: t < r[0] || t >= r[1], GT: t >= r[1], GTE: t >= r[0], LT: t < r[0], LTE: t < r[1] }[forced || op]; } });
  const age = (key, aliases, older) => T(key, aliases, null, { backed: (v) => parseAge(v) !== null, match: (h, op, v, now) => { const ms = parseAge(v); return ms === null ? false : older ? h.at < now - ms : h.at >= now - ms; } });
  const num = (key, aliases, get, read, forced) => ({ key, kind: 'NUMBER', aliases, backed: (v) => read(v) !== null, exact: () => key !== 'recipients', match: (h, op, v) => { const n = read(v); return n === null ? false : cmp(get(h), forced || op, n); } });
  const size = (h) => h.size, lower = (s) => s.toLowerCase();
  return [
    T('from', ['sender', 'f'], (h, v) => addr(h.from, v, h), { exact: (v) => v[0] !== '@' }), rcpt('to', ['rcpt', 'recipient'], (h) => [...h.to, ...h.cc]), rcpt('cc', [], (h) => h.cc), rcpt('bcc', [], () => []),
    T('domain', [], (h, v) => { const d = dom(h.from), x = lower(v).replace(/^@/, ''); return d === x || d.endsWith('.' + x); }), T('subject', ['title', 's'], (h, v) => lower(h.subject).includes(lower(v))), T('body', ['text', 'content'], (h, v) => lower(h.body).includes(lower(v)), { exact: () => false }),
    T('list', ['mailinglist'], (h, v) => (v === '*' || lower(v) === 'any' ? !!h.listId : !!h.listId && lower(h.listId).includes(lower(v)))),
    T('is', ['state'], (h, v, n) => { const f = IS[lower(v)]; return f ? !!f(h, n) : false; }, { kind: 'ENUM', backed: (v) => lower(v) in IS }),
    T('has', ['type', 'kind'], (h, v) => { const l = lower(v); switch (l) { case 'attachment': case 'attachments': case 'file': case 'files': return h.parts.length > 0; case 'invite': case 'calendar': return !!h.cal; case 'unsubscribe': return h.unsub; case 'tracker': case 'trackers': return h.trackers > 0; case 'otp': case 'code': return !!h.otp; case 'tldr': return !!h.tldr; default: { const k = KIND[l.replace(/s$/, '')]; return !!k && h.parts.some((p) => k(p.mime, p.name)); } } }, { kind: 'ENUM', backed: (v) => { const l = lower(v), s = l.replace(/s$/, ''); return s in KIND || HASX.includes(l) || HASX.includes(s); }, exact: (v, op) => op !== 'NE' && HASX.includes(lower(v)) }),
    T('in', ['folder', 'mailbox', 'box'], (h, v, n) => { const l = lower(v); if (['anywhere', 'all', 'everywhere'].includes(l)) return true; if (l === 'starred') return h.flagged; if (l === 'important') return !!h.important; if (l === 'snoozed') return h.snoozed > n; return ROLE[l] ? h.box === ROLE[l] : h.labels.some((x) => lower(x) === l); }),
    T('label', ['l', 'tag'], (h, v) => h.labels.some((x) => lower(x) === lower(v))), T('category', ['cat', 'tab'], (h, v) => h.category === catKey(v), { kind: 'ENUM', backed: (v) => !!catKey(v) }),
    T('account', ['acct', 'on'], (h, v) => acct(v).includes(h.acc), { backed: (v) => acct(v).length > 0 }), date('date', ['modified', 'received', 'on', 'during', 'when']), date('after', ['since', 'from_date'], 'GTE'), date('before', ['until', 'till'], 'LT'),
    age('older_than', ['older'], true), age('newer_than', ['newer', 'within'], false), num('size', ['bytes'], size, parseSize), num('larger', ['bigger'], size, parseSize, 'GT'), num('smaller', [], size, parseSize, 'LT'),
    num('attachments', ['files'], (h) => h.parts.length, int), num('recipients', ['rcpts'], (h) => h.to.length + h.cc.length, int),
    T('filename', ['file', 'attachment'], (h, v) => h.parts.some((p) => lower(p.name).includes(lower(v))), { exact: () => false }), T('ext', ['extension'], (h, v) => h.parts.some((p) => lower(p.name).endsWith('.' + lower(v).replace(/^\./, ''))), { exact: () => false }),
    T('lang', ['language'], (h, v) => h.lang === lower(v)), T('thread', ['conversation'], (h, v) => h.thread === v),
    T('priority', ['prio'], (h, v) => { const l = lower(v); return l === 'high' ? h.priority >= 0.6 : l === 'low' ? h.priority < 0.3 : h.priority >= 0.3 && h.priority < 0.6; }, { kind: 'ENUM', backed: (v) => ['high', 'medium', 'normal', 'low'].includes(lower(v)) }), num('ts', ['received_at'], (h) => h.at, int),
  ];
}

// ---------- the word index: FTS5's matching, bm25 and snippet over arrays ----------
const COLS = ['subject', 'sender', 'recipients', 'body', 'attachments', 'labels'];
const person = (a) => (a.name ? a.name + ' ' : '') + a.address;
export const textOf = (h) => ({ subject: h.subject, sender: person(h.from), recipients: [...h.to, ...h.cc].map(person).join(' '), body: h.body, attachments: h.parts.map((p) => p.name).join(' '), labels: h.labels.join(' ') });
class Index {
  constructor(msgs) {
    this.docs = new Map(); this.vocab = new Map(); let sum = 0;
    for (const h of msgs) { const t = textOf(h), cols = COLS.map((c) => tokens(t[c])), len = cols.reduce((a, c) => a + c.length, 0); sum += len; this.docs.set(h.id, { cols, len }); for (const w of new Set(cols.flat())) this.vocab.set(w, (this.vocab.get(w) || 0) + 1); }
    this.avg = sum / Math.max(1, msgs.length);
  }
  hits(id, ph) { const d = this.docs.get(id), T = ph.toks, L = T.length; let n = 0; for (const c of d.cols) for (let i = 0; i + L <= c.length; i++) { let ok = true; for (let j = 0; ok && j < L; j++) ok = j === L - 1 && ph.prefix ? c[i + j].startsWith(T[j]) : c[i + j] === T[j]; if (ok) n++; } return n; }
}
/** QueryCompiler.compileFts(prefixBareTerms = true), as a predicate and the phrases it holds. */
function compileFts(node, ix) {
  const phrases = [], memo = new Map();
  const ph = (text, prefix) => { const p = { toks: tokens(text), prefix }; if (!p.toks.length) return 'EMPTY'; phrases.push(p); return (id) => count(id, p) > 0; };
  const count = (id, p) => { let m = memo.get(p); if (!m) memo.set(p, (m = new Map())); let n = m.get(id); if (n === undefined) m.set(id, (n = ix.hits(id, p))); return n; };
  const go = (n) => {
    if (n.t === 'term' || n.t === 'semantic') return ph(n.text, true); if (n.t === 'phrase') return ph(n.text, false);
    if (n.t === 'or') { const ps = n.ch.map(go).filter((x) => x && x !== 'EMPTY'); return ps.length ? (id) => ps.some((f) => f(id)) : null; }
    if (n.t === 'and') { const pos = n.ch.filter((c) => c.t !== 'not').map(go).filter(Boolean), neg = n.ch.filter((c) => c.t === 'not').map((c) => go(c.c)).filter((x) => x && x !== 'EMPTY'); if (!pos.length) return null; const real = pos.filter((x) => x !== 'EMPTY'); if (!real.length) return 'EMPTY'; return (id) => real.every((f) => f(id)) && !neg.some((f) => f(id)); }
    return null;
  };
  const f = go(node); if (!f) return null;
  return { test: f === 'EMPTY' ? () => false : f, phrases, count };
}

// ---------- MailSearch.kt ----------
const lexical = (n) => n.t === 'term' || n.t === 'phrase' || n.t === 'semantic' || (n.t === 'not' && lexical(n.c)) || ((n.t === 'or' || n.t === 'and') && n.ch.every(lexical));
const hasText = (n) => (n.t === 'facet' ? ['body', 'text'].includes(n.key.toLowerCase()) : n.c ? hasText(n.c) : n.ch ? n.ch.some(hasText) : true);
const regexes = new Map(), regexOf = (n) => { const k = n.pattern + '/' + n.ic; if (!regexes.has(k)) { let r = null; try { r = new RegExp(n.pattern, n.ic ? 'i' : ''); } catch (e) { r = null; } regexes.set(k, r); } return regexes.get(k); };
export const HIT = ['\u0002', '\u0003'];
export class Mail {
  constructor(messages, accounts, clock = Date.now) { this.all = messages; this.byId = new Map(messages.map((m) => [m.id, m])); this.accounts = accounts; this.now = clock; this.reg = new Registry(fields(accounts)); this.ix = new Index(messages); this.folded = new Map(); }
  parse(text, nat = true) { return parse(nat ? natural(mailNatural(text), KINDS) : text, this.reg, this.now()); }
  facet(h, n, now) { const f = this.reg.get(n.key); if (!f) return false; if (!backed(f, n.value)) return n.op === 'NE'; if (n.range && (f.kind === 'NUMBER' || f.kind === 'DATE')) return f.match(h, 'GTE', n.range[0].trim(), now) && f.match(h, 'LTE', n.range[1].trim(), now); return f.match(h, n.op, n.value.trim(), now); }
  /** Matcher.kt: both halves in one walk, words as folded substrings. */
  eval(h, n, now) {
    switch (n.t) {
      case 'and': return n.ch.every((c) => this.eval(h, c, now)); case 'or': return n.ch.some((c) => this.eval(h, c, now)); case 'not': return !this.eval(h, n.c, now); case 'facet': return this.facet(h, n, now);
      case 'regex': { const r = regexOf(n); return !!r && Object.values(textOf(h)).some((s) => r.test(s)); }
      default: { const w = normalize(n.text); if (!w) return true; let t = this.folded.get(h.id); if (!t) this.folded.set(h.id, (t = Object.values(textOf(h)).map(normalize))); return t.some((s) => s.includes(w)); }
    }
  }
  exact(n) { if (n.t === 'facet') { const f = this.reg.get(n.key); if (n.range && f.kind !== 'NUMBER' && f.kind !== 'DATE') return true; return f.exact(n.value.trim(), n.op); } return n.c ? this.exact(n.c) : n.ch ? n.ch.every((c) => this.exact(c)) : false; }
  plan(pq, scope) {
    const now = this.now(), tests = [(h) => !h.hidden]; if (scope.accounts && scope.accounts.size) tests.push((h) => scope.accounts.has(h.acc)); if (scope.ids) tests.push((h) => scope.ids.has(h.id));
    const fv = pq.facets.map((f) => [f.key.toLowerCase(), f.value.toLowerCase()]), inW = ['in', 'folder', 'mailbox', 'box'];
    if (!(scope.ids || fv.some(([k, v]) => inW.includes(k) && ['trash', 'bin', 'deleted', 'spam', 'junk', 'anywhere', 'all', 'everywhere'].includes(v)))) tests.push((h) => h.box !== 'TRASH' && h.box !== 'JUNK');
    if (!(scope.ids || fv.some(([k, v]) => (k === 'is' || inW.includes(k)) && v === 'snoozed'))) tests.push((h) => h.snoozed <= now);
    let fts = null, residual = false; const root = pq.root;
    if (root) {
      const con = root.t === 'and' ? root.ch : [root], lex = con.filter(lexical);
      for (const n of con) if (!lexical(n)) { if (!this.exact(n)) residual = true; tests.push((h) => this.eval(h, n, now)); }
      if (lex.length) { if (lex.some((n) => n.t !== 'not')) { fts = compileFts(lex.length === 1 ? lex[0] : { t: 'and', ch: lex }, this.ix); if (fts) tests.push((h) => fts.test(h.id)); } else for (const n of lex) { const f = compileFts(n.c, this.ix); if (f) tests.push((h) => !f.test(h.id)); } }
    }
    return { tests, fts, residual };
  }
  /** Every match, in order. RELEVANCE is bm25 then newest, and falls back to newest where the app checks rows in memory. */
  search(pq, scope = {}, sort = 'NEWEST') {
    const { tests, fts, residual } = this.plan(pq, scope), out = this.all.filter((h) => tests.every((t) => t(h))), newest = (a, b) => b.at - a.at || b.id - a.id;
    if (sort === 'RELEVANCE' && fts && !residual) { const N = this.ix.docs.size, w = fts.phrases.map((p) => { let n = 0; for (const id of this.ix.docs.keys()) if (fts.count(id, p)) n++; return Math.max(1e-6, Math.log((N - n + 0.5) / (n + 0.5))); }), r = new Map(out.map((h) => { const L = this.ix.docs.get(h.id).len; return [h.id, fts.phrases.reduce((s, p, i) => { const f = fts.count(h.id, p); return s + w[i] * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * L / this.ix.avg)); }, 0)]; })); return out.sort((a, b) => r.get(b.id) - r.get(a.id) || newest(a, b)); }
    return out.sort(newest);
  }
  count(pq, scope = {}) { const { tests } = this.plan(pq, scope); let n = 0; for (const h of this.all) if (tests.every((t) => t(h))) n++; return n; }
  among(pq, ids) { return ids.size ? new Set(this.search(pq, { ids }).map((h) => h.id)) : new Set(); }
  /** FTS5's snippet(…, 16): the sixteen words that hold the most of what was asked, matches marked. */
  snippet(pq, h) {
    const { fts } = this.plan(pq, {}); if (!fts || !fts.phrases.length) return null; let best = null;
    const text = textOf(h);
    COLS.forEach((c) => {
      const src = text[c], at = [...src.matchAll(/[\p{L}\p{N}\p{M}]+/gu)].map((m) => ({ a: m.index, b: m.index + m[0].length, t: tokens(m[0])[0] || '' })), on = new Array(at.length).fill(-1);
      fts.phrases.forEach((p, k) => { const L = p.toks.length; for (let i = 0; i + L <= at.length; i++) if (p.toks.every((x, j) => (j === L - 1 && p.prefix ? at[i + j].t.startsWith(x) : at[i + j].t === x))) for (let j = 0; j < L; j++) on[i + j] = k; });
      for (let s = 0; s < at.length; s++) { if (on[s] < 0) continue; const from = Math.max(0, Math.min(s - 3, at.length - 16)), seen = new Set(); let score = 0; for (let i = from; i < Math.min(at.length, from + 16); i++) if (on[i] >= 0) { score += seen.has(on[i]) ? 1 : 1000; seen.add(on[i]); } if (!best || score > best.score) best = { score, src, at, on, from }; }
    });
    if (!best) return null; const { src, at, on, from } = best, to = Math.min(at.length, from + 16); let o = from > 0 ? '…' : '', pos = from > 0 ? at[from].a : 0;
    for (let i = from; i < to; i++) { o += src.slice(pos, at[i].a) + (on[i] >= 0 ? HIT[0] + src.slice(at[i].a, at[i].b) + HIT[1] : src.slice(at[i].a, at[i].b)); pos = at[i].b; }
    return o + (to < at.length ? '…' : src.slice(pos));
  }
  facets(rows, top = 6) {
    const by = (f) => { const m = new Map(); for (const h of rows) { const k = f(h); m.set(k, (m.get(k) || 0) + 1); } return [...m]; }, name = new Map(rows.map((h) => [h.from.address, h.from.name]));
    return { sampled: rows.length, senders: by((h) => h.from.address).sort((a, b) => b[1] - a[1]).slice(0, top).map(([a, n]) => [a, name.get(a), n]), categories: by((h) => h.category).sort((a, b) => b[1] - a[1]).slice(0, top), years: by((h) => new Date(h.at).getFullYear()).sort((a, b) => b[0] - a[0]).slice(0, top), files: rows.filter((h) => h.parts.length).length, unread: rows.filter((h) => !h.seen).length };
  }
  didYouMean(pq) {
    const words = []; (function walk(n) { if (!n || n.t === 'not') return; if (n.ch) n.ch.forEach(walk); else if (n.text !== undefined) words.push(n.text); })(pq.root);
    const out = [];
    for (const w of [...new Set(words.join(' ').split(' ').filter((x) => x.length >= 4 && /^\p{L}+$/u.test(x)))].slice(0, 4)) {
      const n = normalize(w), limit = n.length >= 8 ? 2 : 1; let best = null, held = false;
      for (const [t] of this.ix.vocab) if (t.startsWith(n)) { held = true; break; }
      if (held) continue;
      for (const [t, docs] of this.ix.vocab) { if (t[0] !== n[0] || Math.abs(t.length - n.length) > limit) continue; const d = osa(n, t, limit); if (d >= 1 && d <= limit && (!best || d < best.d || (d === best.d && docs > best.docs))) best = { to: t, d, docs }; }
      if (best) out.push({ from: w, to: best.to });
    }
    return out;
  }
  // ---------- Selection.kt: SelectionEngine ----------
  resolve(sel, scope = {}) { const a = sel.query !== null ? this.search(this.parse(sel.query), scope).map((h) => h.id) : []; return [...new Set([...a, ...sel.inc])].filter((id) => !sel.exc.has(id)); }
  apply(sel, rule, view) {
    const g = (s) => '(' + s + ')', r = rule.query.trim(), inView = !view || !view.trim() ? r : g(view) + ' ' + g(r);
    if (rule.mode === 'REPLACE') return Sel(inView);
    if (rule.mode === 'ADD') { const back = this.among(this.parse(inView), sel.exc); return Sel(sel.query === null ? inView : g(sel.query) + ' OR ' + g(inView), sel.inc, minus(sel.exc, back)); }
    const hit = this.among(this.parse(r), sel.inc);
    if (rule.mode === 'REMOVE') return Sel(sel.query === null ? null : g(sel.query) + ' -' + g(r), minus(sel.inc, hit), sel.exc);
    return Sel(sel.query === null ? null : g(sel.query) + ' ' + g(r), hit, sel.exc);
  }
  invert(sel, view, scope) { if (sel.query === null) return Sel(view, new Set(), sel.inc); if (sel.query === view && !sel.inc.size) return Sel(null, sel.exc); return Sel(view, new Set(), new Set(this.resolve(sel, scope))); }
  rulesLike(h) {
    const o = [['From ' + (h.from.name || h.from.address), 'from:' + h.from.address], ['From anyone at ' + dom(h.from), 'domain:' + dom(h.from)]]; if (h.listId) o.push(['Same mailing list', 'list:' + h.listId]); o.push(['This conversation', 'thread:' + h.thread]);
    const base = h.subject.replace(/^((re|fwd?|aw|wg|tr|sv|vs)\s*:\s*)+/i, '').trim(); if (base.length >= 4) o.push(['Same subject', 'subject:' + q(base.replace(/"/g, ''))]); o.push(['Same category', 'category:' + h.category]); return o;
  }
  stats(hs) {
    const by = new Map(); hs.forEach((h) => by.set(h.from.address, (by.get(h.from.address) || 0) + 1)); const at = hs.map((h) => h.at);
    return { count: hs.length, unread: hs.filter((h) => !h.seen).length, bytes: hs.reduce((s, h) => s + h.size, 0), files: hs.filter((h) => h.parts.length).length, senders: by.size, top: [...by].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, n]) => [hs.find((h) => h.from.address === a).from, n]), oldest: at.length ? Math.min(...at) : 0, newest: at.length ? Math.max(...at) : 0, accounts: new Set(hs.map((h) => h.acc)).size, leave: new Set(hs.filter((h) => h.unsub).map((h) => h.from.address)).size };
  }
  // ---------- Digest.kt ----------
  digest(accounts, win, lastLook) {
    const start = windowStart(win, lastLook, this.now()), base = 'in:inbox -is:mine ts:>=' + start, by = new Map(); let total = 0, unread = 0; const tabs = [];
    for (const h of this.search(this.parse(base, false), { accounts })) { const x = by.get(h.category) || [0, 0]; x[0]++; if (!h.seen) x[1]++; by.set(h.category, x); }
    for (const [k, l] of CATS) { const x = by.get(k); if (!x) continue; total += x[0]; unread += x[1]; tabs.push({ id: 'cat:' + k, label: l.toUpperCase(), query: base + ' category:' + k, count: x[0], unread: x[1], cat: 1 }); }
    if (tabs.length > 1) tabs.push({ id: 'all', label: 'EVERYTHING', query: base, count: total, unread });
    return { total, unread, start, tabs, base };
  }
  // ---------- Suggest.kt ----------
  contacts(p, limit) { const v = p.trim().toLowerCase(); return this.people.filter((c) => c.address.startsWith(v) || (c.name || '').toLowerCase().startsWith(v) || (c.name || '').toLowerCase().includes(' ' + v)).slice(0, limit); }
  get people() { if (!this._p) { const m = new Map(); for (const h of this.all) for (const a of h.box === 'SENT' ? h.to : [h.from]) { const c = m.get(a.address) || { ...a, sent: 0, last: 0 }; if (h.box === 'SENT') c.sent++; c.last = Math.max(c.last, h.at); m.set(a.address, c); } for (const a of this.accounts) a.me.forEach((x) => m.delete(x)); this._p = [...m.values()].sort((a, b) => b.sent - a.sent || b.last - a.last); } return this._p; }
  suggest(text, limit = 8) {
    let s = text.length; while (s > 0 && !isWs(text[s - 1]) && text[s - 1] !== '(') s--; const tok = text.slice(s); if (!tok || (tok.match(/"/g) || []).length % 2) return [];
    const pre = tok[0] === '-' ? '-' : '', b = tok.slice(pre.length), c = b.indexOf(':'), mk = (insert, label, detail, op) => ({ text: text.slice(0, s) + insert + (op ? '' : ' '), insert, label, detail, op });
    if (c < 0) {
      if (!b) return []; const w = b.toLowerCase(), ops = this.reg.keys.filter((k) => k.startsWith(w) || this.reg.get(k).aliases.some((a) => a.startsWith(w))).map((k) => mk(pre + k + ':', k + ':', HELP[k], true));
      return [...ops.slice(0, 4), ...(w.length >= 2 ? this.contacts(w, 4).map((p) => mk(pre + 'from:' + p.address, p.name || p.address)) : []), ...ops.slice(4)].slice(0, limit);
    }
    const key = b.slice(0, c).toLowerCase(), v = b.slice(c + 1).replace(/^"+|"+$/g, '').toLowerCase(), S = (i, l = i) => mk(pre + key + ':' + i, l), go = (l) => l.filter((x) => x.toLowerCase().startsWith(v) || (v.length >= 2 && x.toLowerCase().includes(v))).slice(0, limit), labels = [...new Set(this.all.flatMap((h) => h.labels))];
    switch (key) {
      case 'from': case 'to': case 'cc': case 'bcc': return this.contacts(v, limit).map((p) => S(p.address, p.name || p.address)); case 'domain': return go([...new Set(this.contacts(v, 30).map(dom))]).map((x) => S(x));
      case 'in': case 'folder': case 'mailbox': case 'box': return go(['inbox', 'sent', 'drafts', 'archive', 'trash', 'spam', 'starred', 'snoozed', 'important', 'anywhere', ...labels]).map((x) => S(q(x), x)); case 'label': case 'l': case 'tag': return go(labels).map((x) => S(q(x), x));
      case 'category': case 'cat': case 'tab': return go(CATS.map((x) => x[0])).map((x) => S(x, catLabel(x))); case 'account': case 'acct': case 'on': return go([...new Set(this.accounts.flatMap((a) => [a.email, a.name && a.name.toLowerCase()].filter(Boolean)))]).map((x) => S(x));
      case 'is': return go(['unread', 'read', 'starred', 'unstarred', 'replied', 'unanswered', 'pinned', 'snoozed', 'muted', 'important', 'person', 'bulk', 'mine']).map((x) => S(x)); case 'has': return go(['attachment', 'image', 'pdf', 'document', 'spreadsheet', 'presentation', 'video', 'audio', 'archive', 'calendar', 'unsubscribe', 'tracker', 'otp']).map((x) => S(x));
      case 'date': case 'after': case 'before': return go(['today', 'yesterday', 'this-week', 'last-week', 'this-month', 'last-month', 'this-year', 'last-year']).map((x) => S(x));
      case 'older_than': case 'newer_than': return go(['1d', '7d', '2w', '1m', '3m', '6m', '1y']).map((x) => S(x, x.replace('d', ' days').replace('w', ' weeks').replace('m', ' months').replace(/y$/, ' year').replace(/^1 (\w+)s$/, '1 $1')));
      case 'size': case 'larger': case 'smaller': return go(['>1mb', '>5mb', '>10mb', '>25mb', '<100kb']).map((x) => S(x)); case 'ext': return go(['pdf', 'docx', 'xlsx', 'pptx', 'zip', 'png', 'jpg', 'ics', 'txt']).map((x) => S(x)); default: return [];
    }
  }
}
const HELP = { from: 'sender', to: 'recipient', cc: 'copied', subject: 'in the subject', body: 'in the text', in: 'folder', label: 'label', is: 'state', has: 'contains', category: 'tab', date: 'when', after: 'since', before: 'until', older_than: 'age', newer_than: 'age', size: 'bigger / smaller', filename: 'attachment name', ext: 'file type', account: 'which account', domain: 'company' };
/** Optimal string alignment, or limit + 1. */
export function osa(a, b, limit) { let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; let min = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; min = Math.min(min, v); } if (min > limit) return limit + 1; p2 = p; p = c; } return p[b.length]; }
export const correct = (raw, fixes) => fixes.reduce((t, c) => t.replace(new RegExp('(?<![\\p{L}\\p{N}])' + c.from + '(?![\\p{L}\\p{N}])', 'giu'), c.to), raw);

// Selection.kt
const minus = (a, b) => new Set([...a].filter((x) => !b.has(x)));
export const Sel = (query = null, inc = new Set(), exc = new Set()) => ({ query, inc, exc, empty: query === null && !inc.size });
export const selHas = (s, id, m) => !s.exc.has(id) && (s.inc.has(id) || (s.query !== null && m));
export const selToggle = (s, id, m) => { const inc = new Set(s.inc), exc = new Set(s.exc), byQ = s.query !== null && m; if (selHas(s, id, m)) { inc.delete(id); if (byQ) exc.add(id); } else { if (!byQ) inc.add(id); exc.delete(id); } return Sel(s.query, inc, exc); };
export const selAdd = (s, ids) => Sel(s.query, new Set([...s.inc, ...ids]), minus(s.exc, new Set(ids)));
export const PRESETS = [['Unread', 'is:unread'], ['Read', 'is:read'], ['Starred', 'is:starred'], ['Not starred', '-is:starred'], ['With attachments', 'has:attachment'], ['Larger than 5 MB', 'size:>5mb'], ['Older than 30 days', 'older_than:30d'], ['Older than a year', 'older_than:1y'], ['Newsletters', 'category:newsletters'], ['Promotions', 'category:promotions'], ['Can unsubscribe', 'has:unsubscribe'], ['Expired codes', 'category:otp older_than:1d'], ['With trackers', 'has:tracker'], ['Unanswered from people', 'is:person is:unanswered -is:mine']];
export const WINDOWS = [['SINCE_LAST_LOOK', 'since you last looked'], ['TODAY', 'today'], ['SINCE_YESTERDAY', 'since yesterday'], ['THIS_WEEK', 'this week'], ['LAST_7_DAYS', 'in the last 7 days'], ['THIS_MONTH', 'this month'], ['LAST_30_DAYS', 'in the last 30 days']];
export function windowStart(win, lastLook, now) { const t = new Date(now), y = t.getFullYear(), m = t.getMonth(), d = t.getDate(); return { SINCE_LAST_LOOK: lastLook > 0 ? lastLook : day0(y, m, d - 1), TODAY: day0(y, m, d), SINCE_YESTERDAY: day0(y, m, d - 1), THIS_WEEK: day0(y, m, d - ((t.getDay() + 6) % 7)), LAST_7_DAYS: now - 7 * DAY, THIS_MONTH: day0(y, m, 1), LAST_30_DAYS: now - 30 * DAY }[win]; }
export const accountName = (a, all) => { const clash = all.filter((x) => x.provider === a.provider).length > 1; return a.name && !clash ? a.name : a.display && a.display.toLowerCase() !== a.email && clash ? a.display : a.email; };
export const accountPhrase = (sel, all) => (!sel.length || (sel.length === all.length && all.length > 1) ? 'everywhere' : sel.length === 1 ? 'on ' + accountName(sel[0], all) : `in ${sel.length} inboxes`);
/** FacetEvaluator.hasLossyDisjunction */
const holds = (n, f) => f(n) || (n.c ? holds(n.c, f) : n.ch ? n.ch.some((c) => holds(c, f)) : false);
export const lossy = (n) => !!n && (n.t === 'or' ? (n.ch.some((c) => holds(c, (x) => x.t === 'facet')) && n.ch.some((c) => holds(c, (x) => ['term', 'phrase', 'semantic'].includes(x.t)))) || n.ch.some(lossy) : n.c ? lossy(n.c) : n.ch ? n.ch.some(lossy) : false);
