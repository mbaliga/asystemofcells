// Ping, rebuilt from its Compose source: ui/rooms/*, ui/incident/*, ui/reply/*, ui/components/*, ui/settings/SettingsScreen.kt. Logic in ping-core.js, sample data in ping-data.js.
import { RM } from './gl3.js';
import * as P from './ping-core.js';
import { seed, BATCHES, PICKS, toSignal } from './ping-data.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('.app'), body = document.body;
const h = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), now = () => Date.now(), M = P.Marks;
const st = seed(now); st.haptics = true;
const ui = { room: 'inbox', side: 'W', z: [], tab: 0, pid: 'fotoz', filters: { status: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'], sev: [], channel: [], sort: 'Updated' }, showFilters: false, quiet: false, guidance: 'WORK', info: {}, interval: 30, notify: false, box: true, split: new Set(), menu: null, sync: 'idle', groups: [], fresh: null, sheet: null, seen: false, det: null, macro: { name: '', body: '' }, r: null, all: null, add: { title: '', body: '', own: false } };
let mode = 'phone', batch = 0, fast = false, busy = null;
const buzz = (n) => { if (st.haptics && navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
const wait = (ms) => new Promise((r) => { if (fast || RM.matches) return r(); const t = now(), k = setInterval(() => { if (fast || now() - t >= ms) { clearInterval(k); r(); } }, 30); });

// ---- small parts (HyleChip, HyleButton, HyleCard, Tags.kt, RoomParts.kt)
const chip = (label, act, sel, x = '') => `<button type="button" class="chip" data-a="${act}" ${sel === undefined ? '' : `aria-pressed="${!!sel}"`} ${x}>${h(label)}</button>`;
const btn = (label, act, s, x = '') => `<button type="button" class="btn${s ? ' s' : ''}" data-a="${act}" ${x}>${h(label)}</button>`;
const LUM = { CRITICAL: 1, HIGH: .88, MEDIUM: .76, LOW: .64 }; // the app steps 100/80/60/40 %; raised here so the dimmest still reads
const sevTag = (s) => `<span style="opacity:${LUM[s]}">${M.sev[s][0]} ${M.sev[s][1]}</span>`, stTag = (s) => `<span class="mid">${M.status[s][0]} ${M.status[s][1]}</span>`;
const info = (id, t) => (ui.guidance !== 'EXPERT' || ui.info[id] ? `<p class="mid">${h(t)}</p>` : chip('ⓘ', 'info:' + id, undefined, 'aria-label="Show explanation" style="align-self:flex-start"'));
const head = (r, acts = '') => `<header class="rh" data-drag="${r}"><h2><i aria-hidden="true">${P.ROOMS[r][0]}</i>${P.ROOMS[r][1]}</h2>${acts ? `<div class="acts">${acts}</div>` : ''}</header>`;
const sec = (t, n) => `<h3 class="sec">${h(t)}${n === undefined ? '' : `  ·  ${n}`}</h3>`, note = (t) => `<p class="mid" style="padding:12px var(--p)">${h(t)}</p>`;
const line = (g, mark, a, text, trail, act, key = '', cls = '') => `<button type="button" class="line ${cls}" data-a="${h(act)}" data-key="${h(key)}" aria-label="${h([mark, a, text, trail].filter(Boolean).join(', '))}"><i>${g}</i><span><b>${h(text)}</b><small>${h(mark)} · ${h(a)}</small></span>${trail ? `<em>${h(trail)}</em>` : ''}</button>`;
const topbar = (t) => `<div class="bar"><button type="button" class="back" data-a="back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M5 5v14M20 12H9M13.5 7.5 9 12l4.5 4.5"/></svg></button><h2 class="t1">${h(t)}</h2></div>`;
const field = (id, label, val, multi, x = '') => `<label class="field"><span>${h(label)}</span><span class="box">${multi ? `<textarea id="${id}" rows="${multi}" ${x}>${h(val)}</textarea>` : `<input id="${id}" type="text" autocomplete="off" value="${h(val)}" ${x}>`}</span></label>`;
const projectName = (id) => (st.projects.find((p) => p.id === id) || { name: id }).name;
const cluster = (id, types, size, extra = '') => `${P.markSvg(id, types, size)}<span class="w5" role="img" aria-label="${h(P.describe(types))}">${P.segments(types).map(([t]) => M.channel[t][0]).join(' ')}  ${types.length}</span>${extra}`;

// ---- rooms
function inboxHtml() {
  const b = P.inbox(st.projects, st.incidents, st.signals, st.pending, now(), st.snoozed), act = (t) => (t[0] === 'sync' ? 'group' : t[0] === 'reply' ? 'reply:' + t[1] : 'open:' + t[1]);
  const row = (i) => { let o = line(i.glyph, i.mark, i.app, i.text, P.age(now(), i.at), act(i.target), i.key);
    if (i.key.startsWith('ungrouped:')) st.signals.filter((s) => !s.incidentId && s.projectId === i.key.slice(10)).sort((a, c) => a.createdAt - c.createdAt).forEach((s) => { o += `<p class="arr" data-arr="${h(s.sourceKey)}"><i>${M.channel[s.type][0]}</i><span>${h(s.type === 'PLAY_REVIEW' ? s.body : s.title.replace(/^\[\w+\] /, ''))}</span></p>`; });
    if (i.key.startsWith('open:') && ui.groups.includes(i.target[1])) o += strip(i.target[1]); return o; };
  return head('inbox', chip('− Overview', 'pulse') + chip('+ Signal', 'add')) + `<div class="list" data-list="inbox"><button type="button" class="pull" data-a="sync">${ui.sync === 'busy' ? '<span class="spin"></span>Syncing' : 'Pull down to sync'}</button>`
    + (b.needsYou.length ? sec('Needs you', b.needsYou.length) + b.needsYou.map(row).join('') : '') + (b.open.length ? sec('Open', b.open.length) + b.open.map(row).join('') : '')
    + (b.snoozed ? note(`◌ ${b.snoozed} snoozed. They come back by themselves.`) : '') + (b.quiet.length ? sec('Quiet', b.quiet.length) + `<div style="padding:0 var(--p)">${chip(ui.quiet ? 'Hide quiet' : 'Show quiet', 'quiet', ui.quiet)}</div>` + (ui.quiet ? b.quiet.map(row).join('') : '') : '') + '</div>';
}
const same = (n) => (n > 1 ? `One of ${n} saying the same thing` : '');
const stripIn = (id, types) => `${P.markSvg(id, types, 40)}<span><span class="w5" style="display:block">${P.segments(types).map(([t]) => M.channel[t][0]).join(' ')}  ${types.length}</span><span class="mid">${same(types.length)}</span></span>`;
const strip = (id) => { const t = st.members(id).map((s) => s.type); return `<button type="button" class="strip" data-a="open:${id}" data-strip="${id}" aria-label="${h(P.describe(t))}">${stripIn(id, t)}</button>`; };
function projectsHtml() {
  const K = { GITHUB_REPO: '◉ GitHub', PLAY_PACKAGE: '★ Play', MAILBOX_FILTER: '✉ Mail' };
  return head('projects') + '<div class="list" data-list="projects"><div class="stack cards">' + P.projectRows(st.projects, st.sources, st.health, st.signals).map((r) => `<div class="card"><h3 class="t2">${h(r.project.name)}</h3><p class="mid">${r.unanswered ? r.unanswered + ' unanswered' : 'Nothing unanswered'}</p>${r.sources.length ? '' : '<p class="mid">No sources. Mail that matches no filter lands here.</p>'}${r.sources.map((s) => `<p class="src" style="margin-top:7px;overflow-wrap:anywhere" data-src="${h(s.kind[0] + ':' + s.projectId)}">${K[s.kind]} ${h(s.value)} · ${P.SRC[s.mark].join(' ')}</p>${s.error ? `<p class="err">${h(s.error)}</p>` : ''}`).join('')}</div>`).join('') + '</div></div>';
}
const cur = () => P.shown(st.incidents, st.signals, ui.pid, ui.filters);
function incidentsHtml() {
  const l = cur(), live = st.incidents.filter((i) => i.projectId === ui.pid && (i.status === 'OPEN' || i.status === 'ACKNOWLEDGED')), f = ui.filters, wide = mode === 'wide', sel = wide && detail();
  const grp = (t, items) => `<p class="mid w5">${t}</p><div class="flow">${items}</div>`;
  const cards = l.map((i) => `<div class="swipe" data-swipe="${i.id}"><p aria-hidden="true"><span>◐ Acknowledge</span><span>✕ Dismiss</span></p><button type="button" class="card${sel === i.id ? ' sel' : ''}" data-a="${wide ? 'det' : 'open'}:${i.id}" ${wide ? `aria-pressed="${sel === i.id}"` : ''}><span class="t2" style="display:block">${h(i.title)}</span><span class="tags" style="margin-top:4px">${sevTag(i.severity)}${stTag(i.status)}</span>${sumLine(i)}</button></div>`).join('');
  return head('incidents', chip(ui.showFilters ? 'Hide filters' : 'Filter', 'filters', ui.showFilters) + chip('+ Signal', 'add')) + `<div class="split"><div class="list" data-list="incidents"><div class="stack"><div class="flow">${st.projects.map((p) => chip(p.name, 'pid:' + p.id, p.id === ui.pid)).join('')}</div>`
    + (ui.showFilters ? grp('Status', P.STATUS.map((s) => chip(M.status[s].join(' '), 'fs:' + s, f.status.includes(s))).join('')) + grp('Severity', P.SEV.slice().reverse().map((s) => chip(M.sev[s].slice(0, 2).join(' '), 'fv:' + s, f.sev.includes(s))).join('')) + grp('Source', P.TYPES.map((s) => chip(M.channel[s].join(' '), 'fc:' + s, f.channel.includes(s))).join('')) + grp('Sort by', ['Updated', 'Severity', 'Signals'].map((s) => chip(s, 'fo:' + s, f.sort === s)).join('')) : '')
    + `<div class="counts">${P.SEV.slice().reverse().map((s) => `<div><b>${live.filter((i) => i.severity === s).length}</b><span class="w5">${sevTag(s)}</span></div>`).join('')}</div>${cards || '<p class="mid" style="padding:20px 0">No incidents match.</p>'}</div></div>${wide ? `<div class="det" data-list="det">${sel ? threadHtml(sel) : ''}</div>` : ''}</div>`;
}
const detail = () => { const l = cur(); return (l.find((i) => i.id === ui.det) || l[0] || {}).id || null; };
// A person's summary is shown. The engine's own ("4 signal(s) from: ...") is not: it is written once and goes stale as signals join.
const sumLine = (i, cls = 'mid') => (i.summary && !/^\d+ signal\(s\) /.test(i.summary) ? `<p class="${cls}">${h(i.summary)}</p>` : '');
function repliesHtml() {
  const r = P.replies(st.signals, st.log), l = [r.drafts, r.sent, r.failed][ui.tab], fmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'short' });
  const T = [['◌ Drafts', r.drafts.length, '<circle cx=".5" cy=".5" r=".35"/>'], ['● Sent', r.sent.length, '<circle cx=".5" cy=".5" r=".35" fill="currentColor"/>'], ['✕ Failed', r.failed.length, '<path d="M.2 .2.8 .8M.8 .2.2 .8"/>']];
  const E = ['No drafts. A reply you start waits here until you send it.', 'Nothing sent yet. Every reply, comment, created issue and mail hand-off is logged here, newest first.', 'No failed sends.'];
  return head('replies') + `<div class="tabs" role="group" aria-label="Replies">${T.map((t, i) => `<button type="button" class="tab${ui.tab === i ? ' sel' : ''}" data-a="tab:${i}" aria-pressed="${ui.tab === i}"><svg viewBox="0 0 1 1" aria-hidden="true">${t[2]}</svg><span>${t[0]} ${t[1]}</span></button>`).join('')}</div><div class="list" data-list="replies" style="padding-top:6px">`
    + (l.length ? l.map((x) => line(M.reply[x.mark][0], M.reply[x.mark][1], fmt.format(x.at) + (x.destination ? ' → ' + x.destination : '') + (x.mark === 'FAILED' && x.httpStatus ? ' · HTTP ' + x.httpStatus : ''), x.title + (x.text.trim() ? ' · ' + x.text : ''), x.mark === 'FAILED' ? 'Retry' : null, x.sourceKey ? 'reply:' + x.sourceKey : 'open:' + x.incidentId, x.key, x.key === ui.fresh ? 'new' : '')).join('') : note(E[ui.tab])) + '</div>';
}
const GUIDE = { GUIDE: ['◎', 'Guide', 'Explain as I go'], WORK: ['◐', 'Work', 'Explain once, then get out of the way'], EXPERT: ['●', 'Expert', 'Signal first; explanations behind ⓘ'] };
const sw = (on, act, t) => `<div class="row"><button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="${h(t)}" data-a="${act}"></button><span class="b17">${on ? '✓' : '○'} ${h(t)}</span></div>`;
function settingsHtml() {
  const S = (t, i, c) => `<div class="card"><div class="col" style="gap:9px"><h3 class="t1">${t}</h3>${i ? info(t, i) : ''}${c}</div></div>`;
  return head('settings') + '<div class="list" data-list="settings"><div class="stack set">'
    + S('Source health', 'Each source Ping reads, with its last sync result in plain words.', st.health.map((e) => `<div style="padding:4px 0"><p class="w5">${h(e.sourceKey)}</p><p>✓ Working</p><p class="mid">Last success ${P.ago(now() - e.lastSuccessAt)}</p></div>`).join(''))
    + S('Macros', 'Named replies. Variables: {name} {app} {version} {changelog}. A macro only fills the composer; you still review and hold to send.', st.macros.map((m) => `<button type="button" class="card${ui.macro.name === m.name ? ' sel' : ''}" data-a="macro:${h(m.name)}"><span class="t2" style="display:block">${h(m.name)}</span><span>${h(m.body)}</span></button>`).join('') + field('mname', 'Macro name', ui.macro.name) + field('mbody', 'Text', ui.macro.body, 3) + `<div class="flow">${btn('Save macro', 'msave', 0, 'id="msave"' + (ui.macro.name.trim() && ui.macro.body.trim() ? '' : ' disabled'))}${st.macros.some((m) => m.name === ui.macro.name.trim()) ? btn('Delete', 'mdel', 1) : ''}</div>`)
    + S('Guidance', 'How much Ping explains as you work.', Object.entries(GUIDE).map(([k, g]) => `<button type="button" class="card${ui.guidance === k ? ' sel' : ''}" data-a="guide:${k}" aria-pressed="${ui.guidance === k}"><span class="t2" style="display:block">${g[0]} ${g[1]}</span><span>${g[2]}</span></button>`).join(''))
    + S('Sync', "How often Ping checks for new reviews, issues and mail while you're online. You can always pull down on Home to sync now.", `<div class="flow">${[15, 30, 60].map((m) => chip(m + ' min', 'int:' + m, ui.interval === m)).join('')}</div>${sw(ui.notify, 'notify', 'Notify me of new signals')}${info('nt', 'After a background sync, one notification per app with new unanswered reviews, issues or mail. The lock screen shows counts only. Off by default.')}`)
    + S('Feel', '', sw(st.haptics, 'haptics', 'Haptics') + info('fl', 'A tick on taps and a confirm pulse when a held Send completes. Ping has no sounds.'))
    + S('Support mailboxes', 'Mail is read-only. Route mail to projects with a mail filter on each project.', `<div class="row"><div style="flex:1;min-width:0"><p class="t2">✉ Support</p><p class="mid" style="overflow-wrap:anywhere">IMAP · support@example.com · INBOX</p></div>${chip(ui.box ? '✓ On' : '○ Off', 'box', ui.box)}</div>`)
    + S('About', '', '<p class="mid">No telemetry, no analytics, no automatic sends. Network calls go only to the services you configure: Google Play Developer API, GitHub API, your mail server or Gmail, and the AI model provider you choose.</p>') + '</div></div>';
}
function pulseHtml() {
  const p = P.pulse(st.projects, st.incidents, st.signals, now()), stat = (n, t) => `<div class="card"><b>${n}</b><span class="mid">${t}</span></div>`;
  return `<header class="rh" style="cursor:default"><h2><i aria-hidden="true">◎</i>Pulse</h2><div class="acts">${chip('+ Inbox', 'back')}</div></header><div class="body" data-list="pulse"><div class="stats">${stat(p.total, `signals in ${p.days} days`)}${stat(p.unanswered, 'unanswered')}${stat(p.openIncidents, 'open incidents')}</div><div class="pg">`
    + `<div class="card"><p class="mid w5">By source</p>${p.bySource.map(([t, n]) => `<p class="b17">${M.channel[t].join(' ')}  ${n}</p>`).join('')}${p.lowRatings ? `<p>▼ ${p.lowRatings} rated 1–2 stars</p>` : ''}</div>${p.byProject.length > 1 ? `<div class="card"><p class="mid w5">By app</p>${p.byProject.map(([t, n]) => `<p class="b17">${h(t)}  ${n}</p>`).join('')}</div>` : ''}`
    + (p.top.length ? `<div>${sec('Busiest incidents this week')}${p.top.map(([i, n]) => line(M.status[i.status][0], M.status[i.status][1], n + ' signal(s)', i.title, null, 'open:' + i.id)).join('')}</div>` : '') + '</div></div>';
}

// ---- the incident thread (IncidentDetailScreen.kt)
function threadHtml(id) {
  const i = st.i(id); if (!i) return ''; const m = st.members(id), T = m.map((s) => s.type), open = m.filter((s) => s.replyState === 'NONE' && P.channelOf(s) !== 'NONE').length, rep = m.map((s) => P.reportLines(s.metadataJson)).find(Boolean), lang = m.map((s) => { try { return JSON.parse(s.metadataJson || '{}').lang; } catch (e) { return ''; } }).find(Boolean), others = st.incidents.filter((x) => x.projectId === i.projectId && x.id !== id && x.status !== 'MERGED');
  const menu = (k, label, items) => `<div class="rel">${btn(label, 'menu:' + k, 1, `aria-haspopup="true" aria-expanded="${ui.menu === k}"`)}${ui.menu === k ? `<div class="menu">${items}</div>` : ''}</div>`;
  const sel = [...ui.split].filter((k) => m.some((s) => s.sourceKey === k)), big = mode === 'wide' ? 56 : 44;
  return `<div class="th"><div class="col"><div class="row" data-ctx="${id}">${cluster(id, T, big, `<span class="mid w5">${h(projectName(i.projectId))}</span>`)}</div><div class="mid">${m.length > 1 ? `<p>${same(m.length)}</p>` : ''}${rep ? `<p>${h(rep[0])}</p>` : ''}${lang ? `<p>Language: ${h(lang)}</p>` : ''}</div>${sumLine(i, 'b17')}<div class="tags">${sevTag(i.severity)}${stTag(i.status)}</div>`
    + `<div class="flow">${menu('sev', 'Severity', P.SEV.slice().reverse().map((s) => `<button type="button" data-a="sev:${id}|${s}">${M.sev[s][0]} ${M.sev[s][1]}${s === i.severity ? '  (current)' : ''}</button>`).join(''))}${menu('st', 'Status', P.STATUS.slice(0, 4).map((s) => `<button type="button" data-a="stat:${id}|${s}">${M.status[s].join(' ')}${s === i.status ? '  (current)' : ''}</button>`).join(''))}</div>`
    + (open > 1 ? btn('Reply to all open…', 'all:' + id, 1) : '') + `<div class="col" style="gap:4px"><h3 class="t2" style="margin-bottom:4px">Organise</h3>${btn('Merge into…', 'merge:' + id, 1, others.length ? '' : 'disabled')}${info('mg', 'Merging is deterministic: the earliest incident survives and takes every signal. Only incidents in this project are offered.')}</div></div>`
    + `<div class="col"><div class="row" style="justify-content:space-between;min-height:44px"><div><h3 class="t2">Signals (${m.length})</h3>${info('sp', 'Tick signals to split them into their own incident.')}</div>${sel.length ? btn('Split out ' + sel.length, 'split:' + id) : ''}</div><div class="sigs">${m.map((s) => signalCard(s, sel.includes(s.sourceKey))).join('')}</div></div></div>`;
}
function signalCard(s, ticked) {
  const c = P.channelOf(s), rl = P.reportLines(s.metadataJson), k = h(s.sourceKey), on = ui.r && top() && top().k === 'reply' && ui.r.key === s.sourceKey;
  const b = s.type === 'PLAY_REVIEW' ? btn(s.replyState === 'SENT' ? 'Edit reply' : 'Reply', 'reply:' + k) : s.type === 'EMAIL' ? btn('Reply by email…', 'reply:' + k, 1) : c === 'GITHUB_COMMENT' ? btn(s.replyState === 'SENT' ? 'Comment again…' : 'Comment…', 'reply:' + k, 1) : '';
  return `<div class="card sg${on ? ' sel' : ''}"><button type="button" class="tick" role="checkbox" aria-checked="${ticked}" aria-label="Split out: ${h(s.title)}" data-a="tick:${k}"></button><div><span class="mid w5">${M.channel[s.type].join(' ')}</span><span class="mid">${h(P.origin(s))}</span>${rl ? rl.map((x) => `<span>${h(x)}</span>`).join('') : ''}<span class="w5">${P.CH[c].join(' ')}</span><span class="t2">${h(s.title)}</span>${s.body && !rl ? `<span class="clamp">${h(s.body)}</span>` : ''}${s.rating ? `<span>Rating: ${s.rating}/5</span>` : ''}${s.type === 'PLAY_REVIEW' ? `<span class="mid">Reply: ${s.replyState.toLowerCase().replace('_', ' ')}</span>` : ''}${b}</div></div>`;
}

// ---- reply (ReplyScreen.kt, ReplyViewModel.kt)
function openReply(key) { const s = st.s(key); if (!s) return; ui.r = { key, text: s.replyDraft ?? s.sentReplyText ?? '', state: 'idle', checking: false, un: [], url: null }; go({ k: 'reply', key }); }
function replyShell() {
  const r = ui.r, s = st.s(r.key), c = P.channelOf(s), title = c === 'PLAY' ? (s.sentReplyText ? 'Edit reply' : 'Reply to review') : c === 'GITHUB_COMMENT' ? 'Comment on issue' : c === 'EMAIL_HANDOFF' ? 'Reply by email' : 'Reply', rl = P.reportLines(s.metadataJson); let lang; try { lang = JSON.parse(s.metadataJson || '{}').lang; } catch (e) { /* none */ }
  return topbar(title) + `<div class="body" data-list="reply"><div class="card col" style="gap:3px"><span class="mid">${h(P.origin(s))}</span><span class="w5">${P.CH[c].join(' ')}</span><span class="w5">${s.type === 'PLAY_REVIEW' ? `★ ${s.rating ?? '?'}/5 · ${h(s.authorName || 'Anonymous')}` : h(s.title)}</span><span class="clamp b17">${h(rl ? rl.slice(1).join('\n') : s.body || '(no text)')}</span>${lang ? `<span class="mid">Review language: ${h(lang)}. Reply in the same language</span>` : ''}</div>`
    + `<div><h3 class="w5" style="margin-bottom:2px">Macros</h3><div class="scroll">${st.macros.map((m) => chip(m.name, 'ins:' + h(m.name))).join('')}</div><p class="err" data-un></p></div>${field('draft', 'Your reply', r.text, mode === 'wide' ? 4 : 3)}<div class="row" style="justify-content:space-between;flex-wrap:wrap"><span data-go></span><span class="mid w5" data-n></span></div><div data-state></div><div data-log class="col" style="gap:4px"></div></div>`;
}
function replyParts() {
  const r = ui.r; if (!r) return; const s = st.s(r.key), c = P.channelOf(s), q = (k) => $(`#reply [data-${k}]`), ok = r.text.trim() && !r.un.length;
  set(q('un'), r.un.length ? `◌ Fill in before sending: ${h(r.un.join(' '))}` : '');
  set(q('n'), c === 'PLAY' ? `${r.text.length}/${P.MAX_REPLY}` + (r.text.length >= P.MAX_REPLY ? " · at Google Play's limit" : '') : '');
  set(q('go'), c === 'EMAIL_HANDOFF' ? btn('Open in mail app', 'mail', 0, r.text.trim() ? '' : 'disabled') : c === 'NONE' ? '<span class="mid">This signal has no reply channel.</span>' : btn(r.checking ? 'Checking the repo…' : s.sentReplyText && c === 'PLAY' ? 'Review changes…' : 'Review & send…', 'review', 0, ok && !r.checking && r.state !== 'sending' ? '' : 'disabled'));
  set(q('state'), (r.state === 'sending' ? '<p>Sending…</p>' : r.state === 'sent' ? `<p class="t2">✓ Sent.</p>${r.url ? `<p class="mid" style="overflow-wrap:anywhere">${h(r.url)}</p>` : ''}` : info('rs', c === 'EMAIL_HANDOFF' ? 'Ping never sends email. This opens your mail app with the recipient, subject, thread reference and this text filled in; you send it there.' : "You'll see the exact text and where it goes, and confirm, before anything is sent. A failed send is never retried on its own.")));
  const f = new Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'short' }), l = st.log.filter((e) => e.signalSourceKey === r.key).sort((a, b) => b.sentAt - a.sentAt);
  set(q('log'), l.length ? `<h3 class="t2">Reply log</h3>${l.map((e) => `<p style="overflow-wrap:anywhere">${f.format(e.sentAt)} · ${e.outcome}${e.httpStatus ? ' · HTTP ' + e.httpStatus : ''}${e.destination ? ' · ' + h(e.destination) : ''}</p><p class="mid">${h(e.textSent)}</p>`).join('')}` : '');
}
function updateDraft(t, un) { const r = ui.r, s = st.s(r.key); if (P.channelOf(s) === 'PLAY') t = t.slice(0, P.MAX_REPLY); r.text = t; r.state = 'idle'; r.un = un || r.un.filter((v) => t.includes(v)); st.draft(r.key, t); const e = $('#draft'); if (e && e.value !== t) e.value = t; replyParts(); render('live'); }
async function review() {
  const r = ui.r, s = st.s(r.key), g = P.ghRef(r.key); if (g) { r.checking = true; replyParts(); await new Promise((f) => setTimeout(f, 450)); r.checking = false; replyParts(); if (ui.r !== r || !top() || top().k !== 'reply') return; }
  ui.sheet = { kind: 'send', key: r.key, text: r.text, gh: g, title: s.sentReplyText && !g ? 'Replace your public reply?' : 'Review & send', dest: g ? `GitHub issue ${g.owner}/${g.repo}#${g.number}` : 'Google Play review reply', note: !ui.seen, prev: g ? null : s.sentReplyText }; sheet();
}
function sheet() {
  const o = ui.sheet, el = $('.sheet'), on = !!o; $('.scrim').classList.toggle('vis', on); if (!on) return;
  if (o.kind === 'merge') { const i = st.i(o.id); el.setAttribute('aria-label', 'Merge into which incident?'); el.innerHTML = `<h2 class="t1">Merge into which incident?</h2>${st.incidents.filter((x) => x.projectId === i.projectId && x.id !== i.id && x.status !== 'MERGED').map((x) => `<button type="button" class="card" style="background:none" data-a="domerge:${o.id}|${x.id}"><span class="row">${P.markSvg(x.id, st.members(x.id).map((s) => s.type), 32)}<span><span class="t2" style="display:block">${h(x.title)}</span><span class="tags">${sevTag(x.severity)}${stTag(x.status)}</span></span></span></button>`).join('')}<div>${btn('Cancel', 'nosheet', 1)}</div>`; }
  else {
    const vis = o.gh ? '⚠ This will be public: anyone can read it on GitHub.' : '⚠ This will be public: it is posted under your developer name on Google Play.', d = o.prev && o.prev !== o.text ? P.replyDiff(o.prev, o.text) : null; el.setAttribute('aria-label', o.title);
    el.innerHTML = `<h2 class="t1">${h(o.title)}</h2><p class="w5">Goes to: ${h(o.dest)}</p>${d ? `<div><p class="w5">Changes</p><p>${h(d.prefix)}${d.removed ? `<s>[− ${h(d.removed)}]</s>` : ''}${d.added ? `<span class="w5">[+ ${h(d.added)}]</span>` : ''}${h(d.suffix)}</p></div>` : ''}<p class="mid w5">Exact text that will be posted:</p><div class="card b17" tabindex="0">${h(o.text)}</div><p class="mid w5">${o.text.length}${o.gh ? '' : '/' + P.MAX_REPLY} characters</p>${o.note ? `<p>${vis}</p>` : `<div>${chip('ⓘ Who can see this', 'who')}</div>`}<div class="row"><button type="button" class="hold" aria-label="${o.gh ? 'Post comment to GitHub' : 'Send reply to Google Play'}; hold to confirm"><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.45"/><circle class="ring" cx="11" cy="11" r="9.45" pathLength="1" stroke-dasharray="0 2"/></svg><span>${o.gh ? 'Hold to post to GitHub' : 'Hold to send to Google Play'}</span></button>${btn('Cancel', 'nosheet', 1)}</div>`;
    hold($('.hold', el), confirmSend);
  }
  const f = $('.hold,.card', el); if (f && !o.shown) { o.shown = 1; setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) { /* gone */ } }, 60); }
}
// HoldToConfirm.kt: 600 ms, linear; let go early and the ring runs back in 150 ms and nothing is sent.
function hold(el, done) {
  const ring = $('.ring', el); let t0 = 0, p = 0, dir = 0, raf = 0, spent = false; const draw = () => ring.setAttribute('stroke-dasharray', `${p.toFixed(4)} 2`);
  const tick = (t) => { raf = 0; if (!el.isConnected) return; const d = Math.max(0, t - (t0 || t)); t0 = t; p = Math.min(1, Math.max(0, p + (dir > 0 ? d / P.HOLD_MS : -d / 150))); draw(); if (dir > 0 && p >= 1) { dir = 0; spent = true; buzz([12, 40, 24]); return done(); } if (dir > 0 || p > 0) raf = requestAnimationFrame(tick); };
  const down = () => { if (spent || dir > 0) return; dir = 1; p = 0; t0 = 0; buzz(8); if (!raf) raf = requestAnimationFrame(tick); }, up = () => { if (dir > 0) { dir = -1; } };
  el.addEventListener('pointerdown', (e) => { if (e.button) return; down(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
  el.addEventListener('pointermove', (e) => { const b = el.getBoundingClientRect(); if (dir > 0 && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) up(); });
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => el.addEventListener(n, up)); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } }); el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });
}
function confirmSend() {
  const o = ui.sheet; if (!o) return; ui.sheet = null; ui.seen = true; const r = ui.r; r.state = 'sending'; sheet(); replyParts();
  setTimeout(() => { st.sent(o.key, o.text); const e = st.log[st.log.length - 1]; r.state = 'sent'; r.url = e.destination; ui.fresh = 'log:' + e.id; ui.tab = 1; if (ui.r === r) replyParts(); render();
    const z = top(), mark = ++moves; setTimeout(() => { if (top() === z && moves === mark && !ui.sheet) { ui.z = []; ui.side = 'E'; ui.room = 'replies'; layout(); render(); } }, 1300); }, 420);
}
let moves = 0;

// ---- reply to all open (ClusterReply.kt)
function openAll(id) { ui.all = { id, t: st.macros[0] ? st.macros[0].body : '', msg: '' }; ui.all.l = plans(); go({ k: 'all', id }); }
const plans = () => { const i = st.i(ui.all.id); return P.closePlan(i.id, i.status, st.signals, st.latest(i.projectId), ui.all.t, projectName(i.projectId)); };
const allShell = () => topbar('Reply to all open') + `<div class="body" data-list="all">${info('al', 'One text, filled in per person. Saving makes drafts only: each one is still reviewed and held to send on its own.')}<div class="scroll" data-ms></div>${field('tall', 'Text for every reply', ui.all.t, 3)}<div class="col" data-ps style="gap:10px"></div></div>`;
function allParts() {
  if (!ui.all) return; const l = ui.all.l, ready = l.filter(([, r]) => !r.unresolved.length).length; set($('#all [data-ms]'), st.macros.map((m) => chip(m.name, 'tpl:' + h(m.name), m.body === ui.all.t)).join(''));
  set($('#all [data-ps]'), (ui.all.msg ? `<p>${h(ui.all.msg)}</p>` : '') + (l.length ? l.map(([s, r]) => `<div class="card"><p class="mid w5">${P.CH[P.channelOf(s)][0]} ${h(P.origin(s))}</p><p>${h(r.text)}</p>${r.unresolved.length ? `<p class="err">◌ Not filled: ${h(r.unresolved.join(' '))}</p>` : ''}</div>`).join('') : '<p class="mid">Nothing unanswered in this incident.</p>') + btn(`Save ${ready} draft(s)`, 'savedrafts', 0, ready ? '' : 'disabled'));
}

// ---- add a signal (ManualSignalScreen.kt), with the engine's own comparison shown while you type
const addShell = () => topbar('Add a signal') + `<div class="body" data-list="add"><div class="two2"><div class="col">${field('at', 'What happened?', ui.add.title)}${field('ab', 'Details', ui.add.body, 2)}<div class="flow">${PICKS.map((p, i) => chip(p[0], 'pick:' + i)).join('')}</div><div class="row" data-own></div><div data-addb></div></div><div class="col" data-ms2></div></div></div>`;
const candidate = () => P.sig({ sourceKey: 'manual:' + (ui.add.id || (ui.add.id = 'web-' + (st.nid++))), type: 'MANUAL', title: ui.add.title.trim(), body: ui.add.body.trim(), createdAt: now(), projectId: ui.pid });
function addParts() {
  const a = ui.add, open = st.open(ui.pid), by = st.map(open), c = candidate(), some = a.title.trim() || a.body.trim(), r = some && !a.own ? P.cluster([c], open, by, ui.pid, now()) : null, goes = r && !r.fresh.length ? r.assign.get(c.sourceKey) : null;
  set($('#add [data-own]'), `<button type="button" class="sw" role="switch" aria-checked="${a.own}" aria-label="Make it its own incident" data-a="own"></button><span>Make it its own incident</span>`); set($('#add [data-addb]'), btn('Add', 'doadd', 0, a.title.trim() ? '' : 'disabled'));
  const l = P.scores(c, open, by).slice(0, mode === 'phone' ? 3 : 5), nw = some && !goes, id = nw ? P.fromAnchorKey(c.sourceKey, ui.pid) : null;
  const row = (mark, t, v, sh, on, k) => `<div class="m${on ? ' go' : ''}" data-m="${k}">${mark}<b>${h(t)}</b><em>${v}%</em><span class="meter"><i style="width:${v}%"></i></span><small>${h(sh)}</small></div>`;
  const host = $('#add [data-ms2]'); if (!host) return; if (!host.firstChild) host.innerHTML = '<p class="w5" data-v></p><div class="ms"></div>';
  set($('[data-v]', host), some ? (goes ? `Joins ${h(st.i(goes).title)}` : 'Becomes its own incident') : `<span class="mid">Open in ${h(projectName(ui.pid))}. 30% of words in common joins.</span>`);
  // keep each row's element, so the bars move rather than jump
  const ms = $('.ms', host), keep = new Map($$('.m', ms).map((e) => [e.dataset.m, e])), want = (nw ? [[id, null]] : []).concat(l.map((x) => [x.incident.id, x]));
  want.forEach(([k, x]) => { const v = x ? Math.round(x.v * 100) : 0, types = x ? st.members(k).map((s) => s.type) : ['MANUAL'], e = keep.get(k); keep.delete(k);
    const htm = x ? row(P.markSvg(k, types, 44), x.incident.title, v, x.shared.length ? 'Shared: ' + x.shared.join(', ') : '', k === goes, k) : `<div class="m go" data-m="${k}">${P.markSvg(k, types, 44)}<b>${h(c.title || c.body)}</b><em>◯ New</em><small style="grid-row:2">${M.channel.MANUAL.join(' ')} · ${h(projectName(ui.pid))}</small></div>`;
    if (e && x) { e.className = 'm' + (k === goes ? ' go' : ''); $('i', e).style.width = v + '%'; $('em', e).textContent = v + '%'; $('small', e).textContent = x.shared.length ? 'Shared: ' + x.shared.join(', ') : ''; ms.appendChild(e); } else { if (e) e.remove(); ms.insertAdjacentHTML('beforeend', htm); } }); keep.forEach((e) => e.remove());
}
async function doAdd() {
  const a = ui.add; if (!a.title.trim() || a.lock) return; a.lock = 1; const c = candidate(), from = $('#at') && $('#at').getBoundingClientRect(); let id;
  if (a.own) { id = 'inc_manual_' + c.sourceKey.slice(7); st.incidents.push({ id, title: c.title, summary: c.body, severity: 'MEDIUM', status: 'OPEN', isManual: true, createdAt: now(), updatedAt: now(), projectId: ui.pid }); c.incidentId = id; st.ingest(c); }
  else { st.ingest(c); id = st.runClustering().get(c.sourceKey); }
  const m = $(`#add [data-m="${id}"] .mark`); if (m && from && !RM.matches) { await ghost(`<i>${M.channel.MANUAL[0]}</i> ${h(c.title)}`, from, m.getBoundingClientRect(), 520); const e = document.createElement('div'); e.innerHTML = P.markSvg(id, st.members(id).map((s) => s.type), 44); const cur = $(`#add [data-m="${id}"] .mark`); if (cur) cur.replaceWith(e.firstChild); buzz(12); await new Promise((r) => setTimeout(r, 520)); }
  ui.add = { title: '', body: '', own: false }; const on = top() && top().k === 'add'; ui.groups = [...new Set([id, ...ui.groups])]; if (on) { ui.z.pop(); ui.det = id; go({ k: 'thread', id }); } else render();
}

// ---- drawing: each pane is redrawn only when its markup changes, keeping scroll and focus
function set(el, html) {
  if (!el || el._h === html) return false; el._h = html; const sc = $$('[data-list]', el).map((e) => [e.dataset.list, e.scrollTop]), f = document.activeElement, k = f && el.contains(f) ? (f.dataset && f.dataset.a ? `[data-a="${CSS.escape(f.dataset.a)}"]` : f.id ? '#' + CSS.escape(f.id) : null) : null, sel = f && f.id && 'selectionStart' in f ? f.selectionStart : null;
  el.innerHTML = html; sc.forEach(([n, y]) => { const e = $(`[data-list="${n}"]`, el); if (e && y) e.scrollTop = y; }); if (k) { const e = $(k, el); if (e) { e.focus({ preventScroll: true }); if (sel !== null && e.setSelectionRange) e.setSelectionRange(sel, sel); } } return true;
}
const top = () => ui.z[ui.z.length - 1];
function render(only) {
  set($('#inbox'), inboxHtml()); set($('#projects'), projectsHtml()); set($('#replies'), repliesHtml()); set($('#incidents'), incidentsHtml()); if (!(only === 'live')) set($('#settings'), settingsHtml());
  const z = top(); if (!z) return; const wide = mode === 'wide'; let tid = z.k === 'thread' ? z.id : z.k === 'reply' ? (st.s(z.key) || {}).incidentId : z.k === 'all' ? z.id : null;
  if (z.k === 'pulse') set($('#pulse'), pulseHtml()); if (tid && st.i(tid)) set($('#thread'), topbar(st.i(tid).title) + `<div class="body" data-list="thread">${threadHtml(tid)}</div>`);
  if (z.k === 'reply') { if ($('#reply')._k !== z.key) { $('#reply')._k = z.key; $('#reply').innerHTML = replyShell(); } replyParts(); }
  if (z.k === 'all') { if ($('#all')._k !== z.id) { $('#all')._k = z.id; $('#all').innerHTML = allShell(); } allParts(); } if (z.k === 'add') { if (!$('#add')._k) { $('#add')._k = 1; $('#add').innerHTML = addShell(); } addParts(); }
  $$('.pane').forEach((p) => p.classList.toggle('vis', p.id === z.k || (wide && p.id === 'thread' && !!tid)));
}
const ICON = { inbox: '<circle cx=".5" cy=".5" r=".22" fill="currentColor" stroke="none"/><circle cx=".5" cy=".5" r=".4"/>', incidents: '<path d="M.5 .15.2 .6M.5 .15.8 .6M.5 .15V.88"/>', settings: '<path d="M.5 .85.2 .4M.5 .85.8 .4M.5 .85V.12"/>', projects: '<path d="M.15 .5.6 .2M.15 .5.6 .8M.15 .5H.88"/>', replies: '<path d="M.85 .5.4 .2M.85 .5.4 .8M.85 .5H.12"/>' };
function layout() {
  const w = innerWidth, nm = w >= 1000 ? 'wide' : w >= 640 ? 'mid2' : 'phone', d = P.ROOMS[ui.room][2]; if (d === 'W' || d === 'E') ui.side = d;
  if (nm !== mode) { mode = nm; $$('.pane').forEach((p) => { p._k = 0; }); } body.className = mode + (ui.side === 'E' ? ' east' : '');
  const ns = d === 'N' || d === 'S', vis = (r) => r === ui.room || (!ns && r !== 'incidents' && r !== 'settings' && (mode === 'wide' || (mode === 'mid2' && (r === 'inbox' || P.ROOMS[r][2] === ui.side))));
  $$('.room').forEach((el) => { const r = el.id, rd = P.ROOMS[r][2] || (d ? P.OPP[d] : null), v = vis(r); el.style.setProperty('--ox', rd === 'W' ? -1 : rd === 'E' ? 1 : 0); el.style.setProperty('--oy', rd === 'N' ? -1 : rd === 'S' ? 1 : 0); el.classList.toggle('vis', v); el.classList.toggle('on', r === ui.room); if ('inert' in el) el.inert = !v || !!top(); });
  set($('.compass'), P.COMPASS.map((r) => `<button type="button" class="tab${r === ui.room ? ' sel' : ''}" data-a="room:${r}" ${r === ui.room ? 'aria-current="page"' : ''}><svg viewBox="0 0 1 1" aria-hidden="true">${ICON[r]}</svg><span>${P.ROOMS[r][1]}</span></button>`).join('')); if ('inert' in $('.compass')) $('.compass').inert = !!top();
  const z = $('.z'), t = top(); z.classList.toggle('vis', !!t); z.classList.toggle('two', mode === 'wide' && !!t && (t.k === 'reply' || t.k === 'all')); z.classList.toggle('out', !!t && t.k === 'pulse');
}
function room(r) { moves++; ui.menu = null; ui.z = []; ui.sheet = null; if (r !== 'replies') ui.fresh = null; ui.room = r; if ($('.scrim').classList.contains('vis')) sheet(); layout(); render(); }
function go(z) { moves++; ui.menu = null; const t = top(); if (t && t.k === z.k) ui.z.pop(); ui.z.push(z); $$('.pane').forEach((p) => { if (p.id === z.k) p._k = 0; }); render(); layout(); const b = $(`#${z.k} .body`); if (b) b.scrollTop = 0; const f = $(`#${z.k} .back, #${z.k} .acts button`); if (f && document.activeElement !== body) try { f.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
function back() { moves++; if (ui.sheet) { ui.sheet = null; return sheet(); } if (ui.menu) { ui.menu = null; return render(); } if (ui.z.length) { ui.z.pop(); const t = top(); if (!t || t.k !== 'reply') ui.r = null; layout(); return render(); } if (ui.room !== 'inbox') room('inbox'); }
let snackT = 0; function snack(t, undo) { const e = $('.snack'); clearTimeout(snackT); e.innerHTML = `<span>${h(t)}</span>${undo ? '<button type="button" data-a="undo">Undo</button>' : ''}`; e._u = undo; e.classList.add('vis'); snackT = setTimeout(() => e.classList.remove('vis'), 4000); }

// ---- arriving and grouping
function ghost(html, a, b, ms, o = {}) {
  const R = app.getBoundingClientRect(), e = document.createElement('div'); e.className = 'arr'; e.style.cssText = `padding:0;height:${a.height}px;max-width:340px;left:${a.left - R.left}px;top:${a.top - R.top}px;color:var(--hi)`; e.innerHTML = html; $('.ghosts').appendChild(e); const dx = b.left - a.left + (o.land ? 0 : b.width / 2), dy = b.top + b.height / 2 - a.top - a.height / 2;
  if (!e.animate) { e.remove(); return Promise.resolve(); }
  return new Promise((r) => { const n = e.animate(o.land ? [{ transform: 'none', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 1 }] : [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .7 }, { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: .2 }], { duration: ms, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' }); const end = () => { e.remove(); r(); }; n.onfinish = end; n.oncancel = end; setTimeout(end, ms + 200); });
}
const still = () => fast || RM.matches || document.hidden;
async function arrive(list) {
  for (const raw of list) {
    const s = toSignal(st, raw, now()); if (!st.ingest(s)) continue; render('live'); const el = $(`[data-arr="${CSS.escape(s.sourceKey)}"]`); buzz(6);
    if (el && !still() && !top()) { const src = $(`[data-src="${{ PLAY_REVIEW: 'P', GITHUB_ISSUE: 'G', EMAIL: 'M' }[s.type]}:${s.projectId}"]`), to = el.getBoundingClientRect(), pv = $('#projects').classList.contains('vis') && src, lr = $('#inbox .list').getBoundingClientRect(); let a = pv ? src.getBoundingClientRect() : { left: to.left - 190, top: to.top, height: to.height };
      if (to.height && to.bottom < lr.bottom + 4) { if (pv) { src.classList.add('hot'); setTimeout(() => src.classList.remove('hot'), 500); } el.classList.add('wait'); ghost(el.innerHTML, { left: a.left, top: a.top, height: 30 }, { left: to.left + 40 - (mode === 'phone' ? -6 : 0), top: to.top, height: to.height, width: 0 }, 480, { land: 1 }).then(() => { const n = $(`[data-arr="${CSS.escape(s.sourceKey)}"]`); if (n) n.classList.remove('wait'); }); } }
    await wait(430);
  }
}
async function group() {
  const keys = $$('[data-arr]').map((e) => [e.dataset.arr, e.innerHTML, e.getBoundingClientRect()]), before = new Map(st.incidents.map((i) => [i.id, st.members(i.id).map((s) => s.type)])), done = st.runClustering(); if (!done.size) return render();
  ui.groups = [...new Set(done.values())]; render('live'); const lr = $('#inbox .list').getBoundingClientRect(), fly = still() || top() || !$('#inbox').classList.contains('vis') ? [] : keys.filter(([k, , r]) => done.has(k) && r.height && r.top < lr.bottom);
  const shown = new Map(); fly.forEach(([k]) => { const id = done.get(k); if (!shown.has(id)) { shown.set(id, (before.get(id) || []).slice()); const e = $(`[data-strip="${id}"]`); if (e && e.getBoundingClientRect().top < lr.bottom) e.innerHTML = stripIn(id, shown.get(id)); } });
  // each complaint goes into the cell of the incident the engine gave it, and the cell takes its share
  await Promise.all(fly.map(async ([k, html, r], n) => { await new Promise((f) => setTimeout(f, n * 170)); const id = done.get(k), e = $(`[data-strip="${id}"]`), t = e && $('.mark', e); if (t) await ghost(html, r, t.getBoundingClientRect(), 520); const l = shown.get(id); l.push(st.s(k).type); const g = $(`[data-strip="${id}"]`); if (g) g.innerHTML = stripIn(id, l); buzz(10); }));
  ui.groups.forEach((id) => { const e = $(`[data-strip="${id}"]`); if (e) e.innerHTML = stripIn(id, st.members(id).map((s) => s.type)); });
}
/** What a sync does in the app: read every source, then group. Tapping "Sync to group them" skips to the end. */
async function sync(list, pause = 700, say = true) {
  if (busy) { fast = true; return busy; } fast = false; ui.sync = 'busy'; render('live');
  busy = (async () => { await wait(200); await arrive(list); await wait(list.length ? pause : 500); fast = false; await group(); st.health.forEach((x) => { x.lastSuccessAt = now(); }); ui.sync = 'idle'; busy = null; render(); if (say) snack(`Synced ${st.health.length} source(s)`); })(); return busy;
}

// ---- hands
const ACT = {
  room, back, pulse: () => go({ k: 'pulse' }), add: () => { ui.add.id = null; go({ k: 'add' }); }, open: (id) => { ui.split.clear(); go({ k: 'thread', id }); }, det: (id) => { ui.det = id; ui.split.clear(); ui.menu = null; render(); const d = $('.det'); if (d) d.scrollTop = 0; }, reply: openReply, all: openAll,
  sync: () => sync(BATCHES[batch] ? BATCHES[batch++] : []), group: () => { if (busy) fast = true; else sync([], 0); }, quiet: () => { ui.quiet = !ui.quiet; render(); }, tab: (i) => { ui.tab = +i; ui.fresh = null; render(); }, pid: (p) => { ui.pid = p; ui.det = null; render(); }, filters: () => { ui.showFilters = !ui.showFilters; render(); },
  info: (k) => { ui.info[k] = 1; $$('.pane').forEach((p) => { p._k = 0; }); render(); }, menu: (k) => { ui.menu = ui.menu === k ? null : k; render(); }, sev: (v) => { const [id, s] = v.split('|'); ui.menu = null; st.update(id, { severity: s }); render(); }, stat: (v) => { const [id, s] = v.split('|'); ui.menu = null; st.update(id, { status: s }); render(); },
  tick: (k) => { ui.split.has(k) ? ui.split.delete(k) : ui.split.add(k); render(); }, split: (id) => { const n = st.split(id, [...ui.split]); ui.split.clear(); if (n) { ui.det = n.id; if (top()) go({ k: 'thread', id: n.id }); else render(); } }, merge: (id) => { ui.sheet = { kind: 'merge', id }; sheet(); }, domerge: (v) => { const s = st.merge(v.split('|')); ui.sheet = null; sheet(); if (s) { ui.det = s.id; if (top()) go({ k: 'thread', id: s.id }); else render(); } },
  ins: (n) => { const m = st.macros.find((x) => x.name === n), s = st.s(ui.r.key), r = P.resolve(m.body, P.varsFor(s, projectName(s.projectId), st.latest(s.projectId))); updateDraft(r.text, r.unresolved); }, review, nosheet: () => { ui.sheet = null; sheet(); }, who: () => { ui.sheet.note = true; sheet(); }, mail: () => { st.handOff(ui.r.key, ui.r.text); ui.fresh = 'log:' + st.log[st.log.length - 1].id; replyParts(); render(); },
  tpl: (n) => { ui.all.t = st.macros.find((m) => m.name === n).body; ui.all.msg = ''; ui.all.l = plans(); $('#tall').value = ui.all.t; allParts(); }, savedrafts: () => { const l = ui.all.l, ok = l.filter(([, r]) => !r.unresolved.length && r.text.trim()); ok.forEach(([s, r]) => st.draft(s.sourceKey, r.text)); ui.all.msg = `${ok.length} draft(s) saved. Review and hold to send each one from Replies → Drafts.` + (l.length > ok.length ? ` ${l.length - ok.length} skipped: a variable is not filled.` : ''); ui.tab = 0; render(); },
  pick: (i) => { [ui.add.title, ui.add.body] = PICKS[i]; $('#at').value = ui.add.title; $('#ab').value = ui.add.body; addParts(); }, own: () => { ui.add.own = !ui.add.own; addParts(); }, doadd: doAdd,
  guide: (g) => { ui.guidance = g; ui.info = {}; $$('.pane').forEach((p) => { p._k = 0; }); render(); }, int: (m) => { ui.interval = +m; render(); }, notify: () => { ui.notify = !ui.notify; render(); }, haptics: () => { st.haptics = !st.haptics; render(); }, box: () => { ui.box = !ui.box; render(); }, macro: (n) => { ui.macro = { ...st.macros.find((m) => m.name === n) }; render(); },
  msave: () => { const m = { name: ui.macro.name.trim(), body: ui.macro.body }; if (!m.name || !m.body.trim()) return; st.macros = st.macros.filter((x) => x.name !== m.name).concat(m).sort((a, b) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1)); ui.macro = { name: '', body: '' }; render(); }, mdel: () => { st.macros = st.macros.filter((x) => x.name !== ui.macro.name.trim()); ui.macro = { name: '', body: '' }; render(); },
  undo: () => { const u = $('.snack')._u; if (u) { st.update(u[0], { status: u[1] }); $('.snack').classList.remove('vis'); render(); } },
  ...Object.fromEntries([['fs', 'status'], ['fv', 'sev'], ['fc', 'channel']].map(([a, k]) => [a, (v) => { const l = ui.filters[k]; ui.filters[k] = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; render(); }])), fo: (v) => { ui.filters.sort = v; render(); },
};
let quietClick = 0;
app.addEventListener('click', (e) => {
  if (now() - quietClick < 350) return; const t = e.target.closest('[data-a]');
  if (!t) { if (e.target.classList.contains('scrim')) { ui.sheet = null; sheet(); } else if (ui.menu) { ui.menu = null; render(); } else { const r = e.target.closest('.room'); if (r && r.id !== ui.room && !top()) room(r.id); } return; }
  if (t.disabled) return; const a = t.dataset.a, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), v = i < 0 ? undefined : a.slice(i + 1); const R = app.getBoundingClientRect(), b = t.getBoundingClientRect();
  if (R.width) { $('.z').style.setProperty('--zx', ((b.left + b.width / 2 - R.left) / R.width * 100).toFixed(1) + '%'); $('.z').style.setProperty('--zy', ((b.top + b.height / 2 - R.top) / R.height * 100).toFixed(1) + '%'); }
  buzz(5); const rm = t.closest('.room'); if (rm && rm.id !== ui.room && !top()) { ui.room = rm.id; layout(); } if (ACT[k]) ACT[k](v);
});
app.addEventListener('input', (e) => { const t = e.target, v = t.value; if (t.id === 'draft') updateDraft(v); else if (t.id === 'tall') { ui.all.t = v; ui.all.msg = ''; ui.all.l = plans(); allParts(); } else if (t.id === 'at' || t.id === 'ab') { ui.add[t.id === 'at' ? 'title' : 'body'] = v; addParts(); } else if (t.id === 'mname' || t.id === 'mbody') { ui.macro[t.id.slice(1)] = v; $('#msave').disabled = !(ui.macro.name.trim() && ui.macro.body.trim()); } });
// RoomShell.kt: drag a room's title the way you would drag a map; 56 dp moves. RoomMap.move decides where.
let drag = null;
app.addEventListener('pointerdown', (e) => {
  if (e.button || top()) return; const H = e.target.closest('[data-drag]'), S = e.target.closest('.swipe'), L = e.target.closest('.pull'), O = e.target.closest('.line[data-key^="open:"]');
  if (H && !e.target.closest('button')) drag = { k: 'room', el: mode === 'phone' ? H.closest('.room') : $('.plane'), from: H.dataset.drag };
  else if (S) drag = { k: 'swipe', el: S, card: $('.card', S), id: S.dataset.swipe }; else if (L) drag = { k: 'pull', el: $('#inbox .list') }; else if (O) drag = { k: 'press', id: O.dataset.key.slice(5), t: setTimeout(() => { const d = drag; drag = null; if (!d) return; quietClick = now() + 400; st.snoozed[d.id] = now() + P.DAY; buzz(20); snack('Snoozed for a day. It comes back by itself.'); render(); }, 500) }; else return;
  Object.assign(drag, { x: e.clientX, y: e.clientY, dx: 0, dy: 0, id2: e.pointerId, on: false });
});
addEventListener('pointermove', (e) => {
  const d = drag; if (!d || e.pointerId !== d.id2) return; d.dx = e.clientX - d.x; d.dy = e.clientY - d.y; const far = Math.hypot(d.dx, d.dy) > 8;
  if (d.k === 'press') { if (far) { clearTimeout(d.t); drag = null; } return; } if (!d.on && far) { if (d.k === 'swipe' && Math.abs(d.dx) < Math.abs(d.dy)) { drag = null; return; } d.on = true; try { (d.k === 'swipe' ? d.el : app).setPointerCapture(e.pointerId); } catch (x) { /* fine */ } } if (!d.on) return;
  if (d.k === 'room') { const h1 = Math.abs(d.dx) >= Math.abs(d.dy), dir = h1 ? (d.dx > 0 ? 'W' : 'E') : d.dy > 0 ? 'N' : 'S', give = P.move(d.from, dir) !== d.from ? .34 : .08; d.el.style.transition = 'none'; d.el.style.transform = `translate(${h1 ? d.dx * give : 0}px,${h1 ? 0 : d.dy * give}px)`; }
  if (d.k === 'swipe') { d.card.style.transform = `translateX(${d.dx}px)`; d.el.classList.toggle('r', d.dx > 0); d.el.classList.toggle('l', d.dx < 0); }
  if (d.k === 'pull') { d.el.style.transition = 'none'; d.el.style.transform = `translateY(${Math.max(0, Math.min(90, d.dy * .5))}px)`; }
});
const drop = (e) => {
  const d = drag; if (!d || e.pointerId !== d.id2) return; drag = null; if (d.k === 'press') return clearTimeout(d.t); if (!d.on) return; quietClick = now(); const ok = e.type === 'pointerup';
  const el = d.k === 'swipe' ? d.card : d.el; el.style.transition = 'transform .22s cubic-bezier(.4,0,.2,1)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 230);
  if (d.k === 'room' && ok && Math.max(Math.abs(d.dx), Math.abs(d.dy)) >= P.SWIPE) { const dir = Math.abs(d.dx) >= Math.abs(d.dy) ? (d.dx > 0 ? 'W' : 'E') : d.dy > 0 ? 'N' : 'S', to = P.move(d.from, dir); if (to !== ui.room) room(to); }
  if (d.k === 'swipe') { setTimeout(() => d.el.classList.remove('l', 'r'), 230); if (ok && Math.abs(d.dx) >= P.SWIPE) { const i = st.i(d.id), was = i.status, s = d.dx > 0 ? 'ACKNOWLEDGED' : 'DISMISSED'; setTimeout(() => { st.update(d.id, { status: s }); snack(d.dx > 0 ? 'Acknowledged' : 'Dismissed', [d.id, was]); render(); }, 200); } }
  if (d.k === 'pull' && ok && d.dy >= 80) ACT.sync();
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
// two fingers together on the Inbox: out to Pulse
let pinch = 0; $('#inbox').addEventListener('touchmove', (e) => { if (e.touches.length < 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (!pinch) pinch = d; else if (d < pinch * .7 && !top()) { pinch = 1e9; ACT.pulse(); } }, { passive: true }); $('#inbox').addEventListener('touchend', () => { pinch = 0; }, { passive: true });
// RoomShortcuts.kt, the two that a browser leaves free
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (ui.sheet || ui.z.length || ui.menu || ui.room !== 'inbox') { e.preventDefault(); back(); } } else if (e.altKey && !e.ctrlKey && !top() && /^Arrow/.test(e.key)) { e.preventDefault(); const to = P.move(ui.room, { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E' }[e.key]); if (to !== ui.room) room(to); } });

const theme = (t) => { body.dataset.theme = t; };
window.onset = (o) => { if (!o) return; if (o.theme === 'dark' || o.theme === 'light') theme(o.theme); if (o.room === 'pulse') { ui.z = []; if (ui.sheet) { ui.sheet = null; sheet(); } ui.room = 'inbox'; go({ k: 'pulse' }); } else if (P.ROOMS[o.room]) room(o.room); };
theme('dark'); let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); render(); }); }); layout(); render(); setInterval(() => { if (!document.hidden && !busy && !drag) render('live'); }, 30000);
// First look: five messages come in, then the engine groups them.
let begun = false; const begin = () => { if (begun) return; begun = true; sync(BATCHES[batch++], 1500, false); };
if (RM.matches) begin(); else new IntersectionObserver((e, ob) => { if (e.some((x) => x.isIntersecting)) { ob.disconnect(); setTimeout(begin, 250); } }, { threshold: .2 }).observe(app);
