// Ping's own logic, carried over line for line from its Kotlin source (domain/clustering, domain/reports, data/macros, ui/rooms/*Model, ui/components). No drawing here.
export const TYPES = ['PLAY_REVIEW', 'GITHUB_ISSUE', 'EMAIL', 'MANUAL'], SEV = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], STATUS = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED', 'MERGED'];
export const DAY = 864e5, DEFAULT = 'default';

// ---- Marks.kt
export const Marks = {
  sev: { CRITICAL: ['◆', 'Critical', 1], HIGH: ['◇', 'High', .8], MEDIUM: ['▲', 'Medium', .6], LOW: ['○', 'Low', .4] },
  status: { OPEN: ['◯', 'Open'], ACKNOWLEDGED: ['◐', 'Acknowledged'], RESOLVED: ['✓', 'Resolved'], DISMISSED: ['✕', 'Dismissed'], MERGED: ['⇢', 'Merged'] },
  channel: { PLAY_REVIEW: ['★', 'Play review'], GITHUB_ISSUE: ['◉', 'GitHub issue'], EMAIL: ['✉', 'Email'], MANUAL: ['✎', 'Manual'] },
  reply: { DRAFT: ['◌', 'Draft'], SENT: ['●', 'Sent'], HANDED_OFF: ['✉', 'Handed to mail app'], CREATED: ['◉', 'Issue created'], FAILED: ['✕', 'Not sent'] },
};

// ---- AnchorIdGenerator.kt (SHA-256 written out: the ids seed the shape of each cluster mark, so they must be the app's)
const K = [], H0 = []; { const pr = []; for (let n = 2; pr.length < 64; n++) if (pr.every((p) => n % p)) pr.push(n); const fr = (x) => { x -= Math.floor(x); return (x * 4294967296) | 0; }; pr.forEach((p, i) => { K.push(fr(Math.cbrt(p))); if (i < 8) H0.push(fr(Math.sqrt(p))); }); }
export function sha256(str) {
  const b = [...new TextEncoder().encode(str)], len = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(Math.floor(len / 2 ** (8 * i)) & 255);
  const h = H0.slice(), w = new Int32Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) | 0; }
    let [a, c1, c2, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) { const t1 = (k + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & c1) ^ (a & c2) ^ (c1 & c2))) | 0; k = g; g = f; f = e; e = (d + t1) | 0; d = c2; c2 = c1; c1 = a; a = (t1 + t2) | 0; }
    [a, c1, c2, d, e, f, g, k].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
export function fromAnchorKey(key, projectSlug = null) {
  const hex = sha256(key); if (projectSlug == null) return 'inc_' + hex.slice(0, 16);
  return 'inc_' + (projectSlug.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 16) || 'p') + '_' + hex.slice(0, 16);
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export function chooseAnchor(c) { if (!c.length) throw Error('cannot choose an anchor from an empty signal set'); return c.slice().sort((a, b) => a[1] - b[1] || cmp(a[0], b[0]))[0][0]; }

// ---- TextSimilarity.kt
const STOP = new Set('the a an is it to and of in on for this that with was were be are i my me app please'.split(' '));
export const tokenize = (t) => new Set(t.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)));
export function jaccard(a, b) { if (!a.size && !b.size) return 0; let n = 0; a.forEach((x) => { if (b.has(x)) n++; }); const u = a.size + b.size - n; return u ? n / u : 0; }

// ---- ClusteringEngine.kt
export const THRESHOLD = .30, WINDOW = 30 * DAY;
const meta = (s) => { try { return JSON.parse(s.metadataJson || '{}'); } catch (e) { return {}; } };
export const anchorOf = (s) => (s.metadataJson && meta(s).reportAnchor) || null;
const words = (s) => tokenize(s.title + ' ' + s.body);
export function cluster(unclustered, open, byIncident, projectId = DEFAULT, now = Date.now(), th = THRESHOLD, win = WINDOW) {
  const slug = projectId !== DEFAULT ? projectId : null, assign = new Map(), left = [], sorted = open.slice().sort((a, b) => cmp(a.id, b.id)), mem = (i) => byIncident.get(i.id) || [];
  // Pass 1: try to attach each new signal to an existing open incident.
  for (const s of unclustered) { const best = anchorMatch(s, sorted, mem) || bestMatch(s, sorted, mem, th, win); if (best) assign.set(s.sourceKey, best.id); else left.push(s); }
  // Pass 2: greedily group the rest with each other (union-find by pairwise similarity).
  const o = left.sort((a, b) => cmp(a.sourceKey, b.sourceKey)), parent = o.map((_, i) => i);
  const find = (x) => { let r = x; while (parent[r] !== r) r = parent[r]; let c = x; while (parent[c] !== c) { const n = parent[c]; parent[c] = r; c = n; } return r; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  const an = o.map(anchorOf), tok = o.map(words);
  for (let i = 0; i < o.length; i++) if (an[i]) for (let j = i + 1; j < o.length; j++) if (an[j] === an[i]) union(i, j);
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) {
    if (Math.abs(o[i].createdAt - o[j].createdAt) > win) continue;
    if (an[i] && an[j] && an[i] !== an[j]) continue; // two different crashes are never one incident
    if (jaccard(tok[i], tok[j]) >= th) union(i, j);
  }
  const groups = new Map(); o.forEach((s, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(s); });
  const fresh = [];
  for (const m of groups.values()) {
    const key = chooseAnchor(m.map((s) => [s.sourceKey, s.createdAt])), id = fromAnchorKey(key, slug), a = m.find((s) => s.sourceKey === key);
    m.forEach((s) => assign.set(s.sourceKey, id));
    const t = (a.title.trim() ? a.title : a.body).trim();
    fresh.push({ id, title: t.length <= 80 ? t : t.slice(0, 77) + '...', summary: `${m.length} signal(s) from: ${[...new Set(m.map((s) => s.type))].join(', ')}`, severity: 'MEDIUM', status: 'OPEN', isManual: false, createdAt: now, updatedAt: now, projectId });
  }
  return { assign, fresh };
}
function anchorMatch(s, sorted, mem) { const a = anchorOf(s); return a ? sorted.find((i) => mem(i).some((m) => anchorOf(m) === a)) || null : null; }
function bestMatch(s, sorted, mem, th, win) {
  let best = null, score = th; const t = words(s), sa = anchorOf(s);
  for (const i of sorted) for (const m of mem(i)) { if (Math.abs(m.createdAt - s.createdAt) > win) continue; const ma = anchorOf(m); if (sa && ma && sa !== ma) continue; const v = jaccard(t, words(m)); if (v >= score) { score = v; best = i; } }
  return best;
}
/** The number bestMatch compares, per incident, with the words the two share: read out while someone types. */
export function scores(s, open, byIncident) {
  const t = words(s);
  return open.map((i) => { let v = 0, shared = []; for (const m of byIncident.get(i.id) || []) { const w = words(m), j = jaccard(t, w); if (j > v) { v = j; shared = [...t].filter((x) => w.has(x)); } } return { incident: i, v, shared }; }).sort((a, b) => b.v - a.v || cmp(a.incident.id, b.incident.id));
}

// ---- ClusterMark.kt
export function membrane(seed, n = 7) {
  let h = 1125899906842597n; const L = (x) => BigInt.asIntN(64, x);
  for (let i = 0; i < seed.length; i++) h = L(31n * h + BigInt(seed.charCodeAt(i)));
  const out = []; for (let i = 0; i < n; i++) { h = L(h * 6364136223846793005n + 1442695040888963407n); const r = .78 + .22 * (Number((BigInt.asUintN(64, h) >> 33n) % 1000n) / 1000), a = 2 * Math.PI * i / n; out.push([r * Math.cos(a), r * Math.sin(a)]); } return out;
}
export function segments(types) { const t = Math.max(1, types.length); return TYPES.filter((k) => types.includes(k)).map((k) => [k, types.filter((x) => x === k).length / t]); }
export function describe(types) { const n = segments(types).map(([t]) => Marks.channel[t][1]).join(', '); return `Cluster of ${types.length} signal${types.length === 1 ? '' : 's'}` + (n ? ' from ' + n : ''); }
/** The mark as SVG, in the app's 28 dp geometry. The app clips an arc fan to the membrane; here each share is cut along the membrane itself, so no shared clip ids are needed. */
export function markSvg(seed, types, size = 28) {
  const S = 28, c = 14, p = membrane(seed).map(([x, y]) => [c + x * S / 2.2, c + y * S / 2.2]), n = p.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = (q) => q.map((v) => +v.toFixed(2)).join(' ');
  let d = 'M' + f(mid(p[n - 1], p[0])); const edge = [];
  p.forEach((q, i) => { const m0 = mid(p[(i + n - 1) % n], q), m1 = mid(q, p[(i + 1) % n]); d += 'Q' + f(q) + ' ' + f(m1); for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; edge.push([0, 1].map((j) => u * u * m0[j] + 2 * u * t * q[j] + t * t * m1[j])); } }); d += 'Z';
  // distance from the centre to the membrane at an angle (degrees, clockwise from 12 o'clock)
  const pol = edge.map(([x, y]) => [(Math.atan2(y - c, x - c) * 180 / Math.PI + 450) % 360, Math.hypot(x - c, y - c)]).sort((a, b) => a[0] - b[0]);
  const at = (g) => { g = (g + 360) % 360; let i = pol.findIndex((q) => q[0] > g); if (i < 0) i = 0; const B = pol[i], A = pol[(i + pol.length - 1) % pol.length], span = (B[0] - A[0] + 360) % 360 || 1, r = A[1] + (B[1] - A[1]) * (((g - A[0] + 360) % 360) / span), z = (g - 90) * Math.PI / 180; return [c + r * Math.cos(z), c + r * Math.sin(z)]; };
  let a = 0, seg = ''; segments(types).forEach(([, share], i) => { const sw = 360 * share, k = Math.max(2, Math.ceil(sw / 6)), o = (.85 - .2 * (i % 4)).toFixed(2); seg += sw >= 359.9 ? `<path opacity="${o}" d="${d}"/>` : `<path opacity="${o}" d="M14 14L${Array.from({ length: k + 1 }, (_, j) => f(at(a + sw * j / k))).join('L')}Z"/>`; a += sw; });
  return `<svg class="mark" viewBox="-1 -1 30 30" width="${size}" height="${size}" aria-hidden="true"><g fill="var(--violet)">${seg}</g><path d="${d}" fill="none" stroke="var(--hi)" stroke-opacity=".7" stroke-width="1.68"/></svg>`;
}

// ---- ReplyChannel.kt
export const ghRef = (k) => { const m = /^github:([\w.-]+)\/([\w.-]+)#(\d+)$/.exec(k); return m && { owner: m[1], repo: m[2], number: +m[3], key: k }; };
export const CH = { PLAY: ['★', 'Reply on Google Play (public)'], GITHUB_COMMENT: ['◉', 'Comment on the GitHub issue'], EMAIL_HANDOFF: ['✉', 'Reply by email: opens your mail app'], NONE: ['–', 'No reply channel'] };
export const channelOf = (s) => ({ PLAY_REVIEW: s.sourceKey.startsWith('play:') ? 'PLAY' : 'NONE', GITHUB_ISSUE: ghRef(s.sourceKey) ? 'GITHUB_COMMENT' : 'NONE', EMAIL: 'EMAIL_HANDOFF', MANUAL: 'NONE' })[s.type];
export const address = (s) => { const raw = meta(s).from || s.authorName; if (!raw) return null; const m = /<([^>]+)>/.exec(raw); return m ? m[1] : raw.trim() || null; };
export function origin(s) {
  if (s.type === 'PLAY_REVIEW') { const p = s.sourceKey.split(':')[1]; return 'Play review' + (p && s.sourceKey.startsWith('play:') ? ' · ' + p : ' · imported report'); }
  if (s.type === 'GITHUB_ISSUE') { const r = ghRef(s.sourceKey); return 'GitHub issue' + (r ? ` · ${r.owner}/${r.repo}#${r.number}` : ''); }
  if (s.type === 'EMAIL') { const a = address(s); return 'Email' + (a ? ' · ' + a : ''); } return 'Added by hand';
}

// ---- MailFilter.kt
export function mailMatches(filter, m) {
  return filter.split(/\s+OR\s+/i).map((t) => t.trim()).filter(Boolean).some((t) => { let x; const has = (a, b) => a.toLowerCase().includes(b.toLowerCase());
    if ((x = /^(subject|body)\s+contains\s+"(.*)"$/i.exec(t))) return has(x[1].toLowerCase() === 'subject' ? m.subject : m.bodyText, x[2]);
    if ((x = /^from:\s*(\S+)$/i.exec(t))) return has(m.from, x[1]); if ((x = /^to:\s*(\S+)$/i.exec(t))) return m.to.some((v) => has(v, x[1])); if ((x = /^"(.*)"$/.exec(t))) return has(m.subject, x[1]); return false; });
}

// ---- ReportRecognisers.kt
const KIND = { CRASH: 'Crash report', FEEDBACK: 'Feedback', DIAGNOSTICS: 'Diagnostics report' };
export const reportTitle = (r) => { const f = r.fields; return r.kind === 'CRASH' ? `Crash · ${r.app} ${f.exception || ''}` + (f.topFrame ? ' in ' + f.topFrame.split('.').slice(-2).join('.') : '') : r.kind === 'FEEDBACK' ? `Feedback · ${r.app}: ${f.feature || ''}` : `Diagnostics · ${r.app} ${f.profile || ''}: ${f.verdict || ''}`; };
export function recognise(subject, body) { const l = body.split(/\r\n|\n|\r/).map((x) => x.replace(/^(\s*>)+\s?/, '').trimEnd()); return crash(l) || diagnostics(l) || feedback(l); }
const crashHeader = /^=== Crash report [—-] (.+?) ===$/, SYS = ['java.', 'javax.', 'android.', 'androidx.', 'kotlin.', 'kotlinx.', 'dalvik.', 'libcore.', 'sun.', 'com.android.', 'org.jetbrains.'];
function crash(lines) {
  const at = lines.findIndex((l) => crashHeader.test(l.trim())); if (at < 0) return null;
  const label = crashHeader.exec(lines[at].trim())[1]; if (/[—-] PREVIEW$/.test(label)) return null; // never a real crash
  const block = lines.slice(at + 1, at + 61), value = (p) => { const l = block.find((x) => x.startsWith(p)); return (l && l.slice(p.length).trim()) || null; };
  const exc = value('Error:'); if (!exc) return null; let message = value('Message:'); if (message === '(none)') message = null;
  const thread = value('Thread:'); let pkg = value('Package:'); if (pkg === '?') pkg = null;
  const m = /^App:\s+(.+?)\s+(\S+)\s+\((\S+)\)\s*$/.exec(block.find((x) => x.startsWith('App:')) || ''), app = m ? m[1] : label, version = m && m[2] !== '?' ? m[2] + (m[3] !== '?' ? ` (${m[3]})` : '') : null, device = value('Device:');
  const keyed = ['Error:', 'Message:', 'Thread:', 'When:', 'App:', 'Package:', 'Source:', 'Device:', 'Memory:', 'What happened:', 'Generated on-device'];
  let after = lines.slice(at + 1), k = 0; while (k < after.length && (!after[k].trim() || keyed.some((q) => after[k].startsWith(q)))) k++; after = after.slice(k);
  const xl = after.find((l) => l.trim() && !l.trimStart().startsWith('at ')), xm = xl && /^([A-Za-z_][\w$.]*)/.exec(xl), cls = xm ? xm[1] : exc;
  const frames = after.map((l) => (/^\s*at\s+([^\s(]+)\(/.exec(l) || [])[1]).filter(Boolean), top = frames.find((f) => pkg && f.startsWith(pkg)) || frames.find((f) => !SYS.some((p) => f.startsWith(p))) || null;
  const fields = { exception: exc, exceptionClass: cls }; if (message) fields.message = message; if (thread) fields.thread = thread; if (top) fields.topFrame = top;
  return { kind: 'CRASH', app, packageName: pkg, version, device, fields, anchor: top ? `crash|${pkg || app}|${cls}|${top}` : null, truncated: !frames.length };
}
const feedbackHeader = /^(.+) (\S+) — feedback on: (.+)$/;
function feedback(lines) {
  const at = lines.findIndex((l) => feedbackHeader.test(l.trim())); if (at < 0) return null;
  const [, app, version, feature] = feedbackHeader.exec(lines[at].trim()), rest = lines.slice(at + 1), d = rest.findIndex((l) => l.trim() === 'Included details:');
  const msg = []; for (const l of d >= 0 ? rest.slice(0, d) : rest) { if (l.startsWith('-- ') || l.startsWith('Sent from')) break; msg.push(l); }
  const message = msg.join('\n').trim(), facts = []; if (d >= 0) for (const l of rest.slice(d + 1)) { if (!l.startsWith('- ')) break; const t = l.slice(2), c = t.indexOf(': '); if (c >= 0) facts.push([t.slice(0, c), t.slice(c + 2)]); }
  const fv = (n) => (facts.find((f) => f[0].toLowerCase() === n) || [])[1], fields = { feature, message: message.slice(0, 600) }; if (facts.length) fields.facts = facts.map((f) => f.join(': ')).join('; ');
  return { kind: 'FEEDBACK', app, packageName: null, version, device: fv('device') || (fv('android version') ? 'Android ' + fv('android version') : null), fields, anchor: null, truncated: !message };
}
const first = (lines, re) => { for (const l of lines) { const m = re.exec(l); if (m) return m; } return null; };
function diagnostics(lines) {
  const head = first(lines.map((l) => l.trim()), /^#\s+Diagnostics report\s+[—-]\s+(.+?)\s+\(`([^`]+)`\s+profile\)/); if (!lines.some((l) => l.includes('diag:schema=diag/')) && !head) return null;
  const profile = head ? head[2] : (first(lines, /\*\*Profile:\s*`([^`]+)`/) || [, '?'])[1], ov = first(lines, /\*\*Overall:\s*\S*\s*(PASS|FAIL|WARN)\*\*\s*—\s*(\d+) fail, (\d+) warn, (\d+) pass(?:, (\d+) not evaluated)?/);
  const al = first(lines, /\*\*App\*\*\s+`([^`]+)`\s+(\S+)\s+\((\S+)\)/), dl = first(lines, /\*\*Device\*\*\s+(.+)/), parts = dl && dl[1].split(' · '), av = parts && parts.find((p) => p.startsWith('Android'));
  const finds = []; lines.forEach((l) => { if (!l.trimStart().startsWith('|')) return; const c = l.trim().replace(/^\|+|\|+$/g, '').split('|').map((x) => x.trim()), last = c[c.length - 1] || '', sev = last.includes('FAIL') ? 'FAIL' : last.includes('WARN') ? 'WARN' : null; if (sev) finds.push([sev, c[0] + (c.length >= 3 ? ' = ' + c[1] : '')]); });
  finds.sort((a, b) => (a[0] === 'FAIL' ? 0 : 1) - (b[0] === 'FAIL' ? 0 : 1));
  const fields = { profile, verdict: ov ? ov[1] : 'UNKNOWN' }; if (ov) fields.counts = `${ov[2]} fail, ${ov[3]} warn, ${ov[4]} pass`; if (finds.length) fields.findings = finds.slice(0, 10).map((f) => f.join(' ')).join('; ');
  return { kind: 'DIAGNOSTICS', app: head ? head[1] : 'unknown app', packageName: al ? al[1] : null, version: al ? `${al[2]} (${al[3]})` : null, device: parts ? parts[0] + (av ? ', ' + av : '') : null, fields, anchor: null, truncated: !lines.some((l) => l.includes('diag:section=end')) };
}
/** ReportSummary.lines */
export function reportLines(metadataJson) {
  let r; try { r = JSON.parse(metadataJson || '{}').report; } catch (e) { return null; } if (!r || !KIND[r.kind]) return null; const f = r.fields || {};
  const head = `${KIND[r.kind]} · ${r.app || ''}` + (r.version ? ' ' + r.version : '') + (r.device ? ' · ' + r.device : '');
  const detail = r.kind === 'CRASH' ? [f.exception && `Exception: ${f.exception}` + (f.message ? ': ' + f.message : ''), f.topFrame && 'Top app frame: ' + f.topFrame] : r.kind === 'FEEDBACK' ? [f.feature && 'Feature: ' + f.feature, f.message && f.message.trim() && `“${f.message.slice(0, 200)}”`] : [`Profile ${f.profile || ''}: ${f.verdict || ''}` + (f.counts ? ` (${f.counts})` : ''), f.findings && 'Findings: ' + f.findings];
  return [head, ...detail.filter(Boolean), ...(r.truncated ? ['◐ Cut short: some fields could not be read.'] : [])];
}
/** mailSignal, MailPollRepository.kt */
export function mailSignal(mailboxId, projectId, m, ingestedAt) {
  const r = recognise(m.subject, m.bodyText), md = { threadId: m.messageId, messageIds: [m.messageId], from: m.from, to: m.to.join(', '), attachments: '' };
  if (r) { md.report = { kind: r.kind, app: r.app, package: r.packageName, version: r.version, device: r.device, anchor: r.anchor, truncated: r.truncated, fields: r.fields }; if (r.anchor) md.reportAnchor = r.anchor; }
  return sig({ sourceKey: `mail:${mailboxId}:${m.messageId}`, type: 'EMAIL', title: r ? reportTitle(r) : m.subject.trim() ? m.subject : '(no subject)', body: m.bodyText, authorName: m.from || null, createdAt: m.dateMillis, ingestedAt, metadataJson: JSON.stringify(md), projectId });
}
export const sig = (o) => ({ rating: null, authorName: null, metadataJson: null, incidentId: null, replyState: 'NONE', replyDraft: null, repliedAt: null, sentReplyText: null, sourceUpdatedAt: o.createdAt, ingestedAt: o.createdAt, body: '', ...o });

// ---- Macros.kt, ReleaseClose.kt
export const STARTERS = [
  { name: 'Thanks', body: 'Thanks {name} for writing in about {app}. We read every message.' },
  { name: 'Fixed in release', body: 'Hi {name}, this is fixed in {app} {version}: {changelog}. Please update and tell us if it still happens.' },
  { name: 'Looking into it', body: 'Thanks {name}. We can reproduce this and are working on a fix for {app}.' }];
export function resolve(body, vars) { const un = []; const text = body.replace(/\{[a-z]+\}/g, (m) => { const v = vars[m]; if (v && v.trim()) return v; if (!un.includes(m)) un.push(m); return m; }); return { text, unresolved: un }; }
export function varsFor(s, app, release) {
  const f = s.authorName ? s.authorName.trim().split('<')[0].trim().split(' ')[0] : '', name = f && !f.includes('@') ? f : null;
  return { '{name}': name, '{app}': app, '{version}': release ? release.version : meta(s).appVersionName || null, '{changelog}': release ? release.notes.trim() : null };
}
export const closePlan = (incidentId, status, signals, release, template, app) => (status !== 'OPEN' && status !== 'ACKNOWLEDGED' ? [] : signals.filter((s) => s.incidentId === incidentId && s.replyState === 'NONE' && channelOf(s) !== 'NONE').sort((a, b) => a.createdAt - b.createdAt).map((s) => [s, resolve(template, varsFor(s, app, release))]));
export function replyDiff(o, n) { let p = 0; while (p < o.length && p < n.length && o[p] === n[p]) p++; let s = 0; while (s < o.length - p && s < n.length - p && o[o.length - 1 - s] === n[n.length - 1 - s]) s++; return { prefix: o.slice(0, p), removed: o.slice(p, o.length - s), added: n.slice(p, n.length - s), suffix: s ? o.slice(-s) : '' }; }

// ---- InboxModel.kt
export function age(now, at) { const m = Math.max(0, Math.trunc((now - at) / 60000)); return m < 1 ? 'now' : m < 60 ? m + ' min' : m < 1440 ? Math.trunc(m / 60) + ' h' : Math.trunc(m / 1440) + ' d'; }
const live = (i) => i.status === 'OPEN' || i.status === 'ACKNOWLEDGED', desc = (f) => (a, b) => f(b) - f(a);
export function inbox(projects, incidents, signals, pending, now, snoozed = {}, win = 7 * DAY) {
  const app = (id) => (projects.find((p) => p.id === id) || { name: id === 'inbox' ? 'Inbox' : id }).name, byI = new Map(incidents.map((i) => [i.id, i])), byS = new Map(signals.map((s) => [s.sourceKey, s])), needs = [], open = [], quiet = [];
  signals.filter((s) => s.replyState === 'FAILED').forEach((s) => needs.push({ key: 'failed:' + s.sourceKey, glyph: '✕', mark: 'Reply not sent', app: app(s.projectId), text: s.title, at: s.repliedAt || s.sourceUpdatedAt, target: ['reply', s.sourceKey] }));
  pending.filter((p) => p.state === 'PENDING' && p.kind !== 'DIGEST').forEach((p) => { const i = byI.get(p.targetId) || p.targetId.split('+').map((x) => byI.get(x)).find(Boolean) || byI.get((byS.get(p.targetId) || {}).incidentId); if (i) needs.push({ key: 'suggestion:' + p.id, glyph: '◇', mark: ({ TRIAGE: 'Triage', MERGE: 'Merge', REPLY_DRAFT: 'Draft' }[p.kind] || p.kind.toLowerCase()) + ' suggested', app: app(i.projectId), text: i.title, at: p.createdAt, target: ['incident', i.id] }); });
  const un = new Map(); signals.filter((s) => !s.incidentId).forEach((s) => un.set(s.projectId, [...(un.get(s.projectId) || []), s]));
  un.forEach((l, pid) => needs.push({ key: 'ungrouped:' + pid, glyph: '◌', mark: 'Not yet grouped', app: app(pid), text: l.length === 1 ? '1 new signal. Sync to group it.' : l.length + ' new signals. Sync to group them.', at: Math.max(...l.map((s) => s.ingestedAt)), target: ['sync'] }));
  const zz = (i) => snoozed[i.id] > now;
  for (const i of incidents.filter((i) => live(i) && !zz(i))) {
    const u = signals.filter((s) => s.incidentId === i.id && channelOf(s) !== 'NONE' && (s.replyState === 'NONE' || s.replyState === 'DRAFTED')).reduce((a, s) => (!a || s.createdAt > a.createdAt ? s : a), null), t = ['incident', i.id];
    if (u && now - u.createdAt <= win) open.push({ key: 'open:' + i.id, glyph: Marks.channel[u.type][0], mark: Marks.channel[u.type][1], app: app(i.projectId), text: i.title, at: u.createdAt, target: t });
    else quiet.push({ key: 'quiet:' + i.id, glyph: Marks.status[i.status][0], mark: Marks.status[i.status][1], app: app(i.projectId), text: i.title, at: i.updatedAt, target: t });
  }
  return { needsYou: needs.sort(desc((x) => x.at)), open: open.sort(desc((x) => x.at)), quiet: quiet.sort(desc((x) => x.at)), snoozed: incidents.filter((i) => live(i) && zz(i)).length };
}
// ---- RepliesModel.kt
export function replies(signals, log) {
  const by = new Map(signals.map((s) => [s.sourceKey, s]));
  const drafts = signals.filter((s) => s.replyState === 'DRAFTED' && s.replyDraft && s.replyDraft.trim()).sort(desc((s) => s.sourceUpdatedAt)).map((s) => ({ key: 'draft:' + s.sourceKey, mark: 'DRAFT', title: s.title, text: s.replyDraft, at: s.sourceUpdatedAt, sourceKey: s.sourceKey, incidentId: s.incidentId, destination: null, httpStatus: null }));
  const sent = log.filter((e) => e.outcome === 'SENT' || e.outcome === 'HANDED_OFF').sort(desc((e) => e.sentAt)).map((e) => { const inc = e.signalSourceKey.startsWith('incident:') ? e.signalSourceKey.slice(9) : null, cut = e.textSent.indexOf('\n\n'); return { key: 'log:' + e.id, mark: inc ? 'CREATED' : e.outcome === 'HANDED_OFF' ? 'HANDED_OFF' : 'SENT', title: inc ? e.textSent.split('\n')[0] : (by.get(e.signalSourceKey) || { title: e.signalSourceKey }).title, text: inc ? (cut < 0 ? '' : e.textSent.slice(cut + 2)) : e.textSent, at: e.sentAt, sourceKey: inc ? null : e.signalSourceKey, incidentId: inc || (by.get(e.signalSourceKey) || {}).incidentId || null, destination: e.destination || null, httpStatus: e.httpStatus }; });
  const lastF = new Map(); log.filter((e) => e.outcome === 'FAILED').forEach((e) => { const p = lastF.get(e.signalSourceKey); if (!p || e.sentAt > p.sentAt) lastF.set(e.signalSourceKey, e); });
  const failed = signals.filter((s) => s.replyState === 'FAILED').sort(desc((s) => (lastF.get(s.sourceKey) || {}).sentAt || s.sourceUpdatedAt)).map((s) => { const f = lastF.get(s.sourceKey) || {}; return { key: 'failed:' + s.sourceKey, mark: 'FAILED', title: s.title, text: f.textSent || s.replyDraft || '', at: f.sentAt || s.sourceUpdatedAt, sourceKey: s.sourceKey, incidentId: s.incidentId, destination: f.destination || null, httpStatus: f.httpStatus || null }; });
  return { drafts, sent, failed };
}
// ---- PulseModel.kt
export function pulse(projects, incidents, signals, now, days = 7) {
  const recent = signals.filter((s) => s.createdAt >= now - days * DAY), cnt = (l, f) => { const m = new Map(); l.forEach((x) => m.set(f(x), (m.get(f(x)) || 0) + 1)); return m; }, inc = cnt(recent.filter((s) => s.incidentId), (s) => s.incidentId), lv = incidents.filter(live);
  return { days, total: recent.length, bySource: TYPES.map((t) => [t, recent.filter((s) => s.type === t).length]).filter((x) => x[1] > 0), byProject: [...cnt(recent, (s) => s.projectId)].map(([p, n]) => [(projects.find((q) => q.id === p) || { name: p }).name, n]).sort((a, b) => b[1] - a[1]), lowRatings: recent.filter((s) => (s.rating ?? 5) <= 2).length, unanswered: recent.filter((s) => channelOf(s) !== 'NONE' && s.replyState === 'NONE').length, openIncidents: lv.length, top: lv.filter((i) => inc.has(i.id)).map((i) => [i, inc.get(i.id)]).sort((a, b) => b[1] - a[1] || cmp(a[0].id, b[0].id)).slice(0, 5) };
}
// ---- ProjectRows.kt
export const SRC = { WORKING: ['✓', 'Working'], FAILING: ['✕', 'Needs attention'], UNCHECKED: ['◌', 'Not checked yet'], ROUTING: ['⇢', 'Mail filter'] };
export function projectRows(projects, sources, health, signals) {
  return projects.map((p) => ({ project: p, unanswered: signals.filter((s) => s.projectId === p.id && channelOf(s) !== 'NONE' && s.replyState === 'NONE').length, sources: sources.filter((s) => s.projectId === p.id && s.enabled !== false).map((s) => { const key = s.kind === 'GITHUB_REPO' ? 'github:' + s.value : s.kind === 'PLAY_PACKAGE' ? 'play:' + s.value : null, e = key && health.find((h) => h.sourceKey === key); return { ...s, mark: !key ? 'ROUTING' : !e ? 'UNCHECKED' : e.lastError ? 'FAILING' : 'WORKING', error: e ? e.lastError : null }; }) }));
}
export const ago = (ms) => { const m = Math.max(0, Math.trunc(ms / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.trunc(m / 60) + ' h ago' : Math.trunc(m / 1440) + ' d ago'; };
// ---- HomeViewModel.kt: which incidents the north room lists, and how
export function shown(incidents, signals, pid, f) {
  const n = (i) => signals.filter((s) => s.incidentId === i.id).length;
  let l = incidents.filter((i) => i.projectId === pid && f.status.includes(i.status)); if (f.sev.length) l = l.filter((i) => f.sev.includes(i.severity)); if (f.channel.length) l = l.filter((i) => signals.some((s) => s.incidentId === i.id && f.channel.includes(s.type)));
  return l.sort((a, b) => (f.sort === 'Severity' ? SEV.indexOf(b.severity) - SEV.indexOf(a.severity) : f.sort === 'Signals' ? n(b) - n(a) : 0) || b.updatedAt - a.updatedAt);
}
// ---- RoomMap.kt
export const ROOMS = { projects: ['◀', 'Projects', 'W'], incidents: ['▲', 'Incidents', 'N'], inbox: ['●', 'Inbox', null], settings: ['▼', 'Settings', 'S'], replies: ['▶', 'Replies', 'E'] }, COMPASS = ['projects', 'incidents', 'inbox', 'settings', 'replies'], OPP = { N: 'S', S: 'N', W: 'E', E: 'W' }, HOLD_MS = 600, SWIPE = 56, MAX_REPLY = 350;
export const move = (from, dir) => { const at = ROOMS[from][2]; if (!at) return { N: 'incidents', S: 'settings', W: 'projects', E: 'replies' }[dir]; return dir === OPP[at] ? 'inbox' : from; };

/** IncidentRepository.kt and SignalRepository.kt over plain arrays. */
export class Store {
  constructor(now) { this.now = now; this.projects = []; this.sources = []; this.health = []; this.signals = []; this.incidents = []; this.pending = []; this.log = []; this.releases = {}; this.macros = STARTERS.slice(); this.snoozed = {}; this.nid = 1; }
  s(k) { return this.signals.find((x) => x.sourceKey === k); } i(id) { return this.incidents.find((x) => x.id === id); }
  members(id) { return this.signals.filter((s) => s.incidentId === id).sort((a, b) => a.createdAt - b.createdAt); }
  open(pid) { return this.incidents.filter((i) => i.projectId === pid && i.status !== 'DISMISSED' && i.status !== 'MERGED'); }
  map(list) { return new Map(list.map((i) => [i.id, this.members(i.id)])); }
  ingest(s) { if (this.s(s.sourceKey)) return false; this.signals.push(s); return true; }
  runClustering() {
    const all = this.signals.filter((s) => !s.incidentId).sort((a, b) => a.createdAt - b.createdAt), out = new Map(), opens = this.incidents.filter((i) => i.status !== 'DISMISSED' && i.status !== 'MERGED').map((i) => i);
    for (const pid of [...new Set(all.map((s) => s.projectId))].sort()) {
      const open = opens.filter((i) => i.projectId === pid), r = cluster(all.filter((s) => s.projectId === pid), open, this.map(open), pid, this.now());
      r.assign.forEach((id, k) => { this.s(k).incidentId = id; out.set(k, id); });
      r.fresh.forEach((i) => { const at = this.incidents.findIndex((x) => x.id === i.id); if (at < 0) this.incidents.push(i); else this.incidents[at] = i; });
      new Set(r.assign.values()).forEach((id) => { if (!r.fresh.some((f) => f.id === id)) this.i(id).updatedAt = this.now(); });
    }
    return out;
  }
  update(id, p) { const i = this.i(id); if (i) Object.assign(i, p, { updatedAt: this.now() }); }
  split(from, keys) {
    const mv = this.members(from).filter((s) => keys.includes(s.sourceKey)); if (!mv.length) return null; const k = chooseAnchor(mv.map((s) => [s.sourceKey, s.createdAt])), a = this.s(k), slug = a.projectId === DEFAULT ? null : a.projectId, t = this.now(); let id = fromAnchorKey(k, slug); if (id === from) id = fromAnchorKey(k + '#split', slug); /* the app has no such guard: splitting out an incident's own anchor signal mints the incident's own id again */
    const inc = { id, title: (a.title.trim() ? a.title : a.body).slice(0, 80), summary: `${mv.length} signal(s) split from ${from}`, severity: 'MEDIUM', status: 'OPEN', isManual: false, createdAt: t, updatedAt: t, projectId: a.projectId };
    const at = this.incidents.findIndex((x) => x.id === id); if (at < 0) this.incidents.push(inc); else this.incidents[at] = inc; mv.forEach((s) => { s.incidentId = id; }); return inc;
  }
  merge(ids) {
    const l = ids.map((i) => this.i(i)).filter(Boolean); if (l.length < 2) return null; if (new Set(l.map((i) => i.projectId)).size !== 1) throw Error('Cannot merge incidents across projects');
    const sv = l.slice().sort((a, b) => a.createdAt - b.createdAt || cmp(a.id, b.id))[0]; l.filter((i) => i !== sv).forEach((i) => { this.members(i.id).forEach((s) => { s.incidentId = sv.id; }); this.update(i.id, { status: 'MERGED', mergedInto: sv.id }); }); this.update(sv.id, {}); return sv;
  }
  draft(k, text) { const s = this.s(k); if (s) { s.replyDraft = text; s.replyState = 'DRAFTED'; } }
  addLog(k, text, outcome, httpStatus, destination = null, at = this.now()) { this.log.push({ id: this.nid++, signalSourceKey: k, textSent: text, sentAt: at, outcome, httpStatus, destination }); }
  sent(k, text) { const s = this.s(k), g = ghRef(k); Object.assign(s, { replyState: 'SENT', repliedAt: this.now(), sentReplyText: text }); this.addLog(k, text, 'SENT', g ? 201 : 200, g ? `https://github.com/${g.owner}/${g.repo}/issues/${g.number}` : null); }
  handOff(k, text) { this.addLog(k, text, 'HANDED_OFF', null, 'mailto:' + (address(this.s(k)) || '')); }
  latest(pid) { return (this.releases[pid] || []).slice().sort(desc((r) => r.at))[0] || null; }
}
