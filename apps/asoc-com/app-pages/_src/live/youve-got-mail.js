// You've got Mail, live: Home (HomeScreen.kt, Digest.kt) and Find (FindRoom.kt) over one mailbox in memory.
// The list, selection and sheets are MessageList.kt, ListController.kt and Selection.kt; the engine is in youve-got-mail-core.js.
import { Mail, Sel, selHas, selToggle, selAdd, PRESETS, WINDOWS, HIT, catLabel, accountPhrase, accountName, explain, correct, lossy, render, windowStart } from './youve-got-mail-core.js';
import { build, ACCOUNTS } from './youve-got-mail-data.js';
import { ICONS } from './youve-got-mail-icons.js';

const $ = (s, r = document) => r.querySelector(s), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = (n, s = 22) => { const [g, l, f] = ICONS[n]; return `<svg width="${s}" height="${s}" viewBox="0 0 ${g} ${g}" aria-hidden="true">${l ? `<path d="${l}" fill="none" stroke="currentColor" stroke-width="${g / 16}"/>` : ''}${f ? `<path d="${f}" fill="currentColor"/>` : ''}</svg>`; };
const act = (n, label, cls = '') => `<button type="button" class="ic ${cls}" aria-label="${label}" title="${label}">${icon(n)}</button>`;
const still = matchMedia('(prefers-reduced-motion:reduce)'), wideQ = matchMedia('(min-width:900px)'), wide = () => wideQ.matches;
const num = (n) => n.toLocaleString('en-US'), countPhrase = (n, one, many = one + 's') => (n === 1 ? '1 ' + one : num(n) + ' ' + many);
const DAY = 86400000, two = (n) => String(n).padStart(2, '0'), fmt = (o) => new Intl.DateTimeFormat('en-GB', o), DOW = fmt({ weekday: 'short' }), DM = fmt({ day: 'numeric', month: 'short' }), DMY = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
function shortWhen(ms) { const t = new Date(ms), n = new Date(), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); if (day(t) === day(n)) return two(t.getHours()) + ':' + two(t.getMinutes()); if (day(t) > day(n) - 6 * DAY + 1) return DOW.format(t); return (t.getFullYear() === n.getFullYear() ? DM : DMY).format(t); }
const bytes = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? Math.floor(n / 1024) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(2) + ' GB');
const HUES = ['#1F3354', '#4A5CBA', '#005475', '#2C3870', '#5B4B8A', '#22577A', '#3D405B', '#6D597A'], hash = (s) => { let h = 0; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h & 0x7fffffff; };
const mono = (name, s = 36) => `<i class="mono" style="background:${HUES[hash(name.toLowerCase()) % 8]};width:${s}px;height:${s}px">${esc((name.match(/[\p{L}\p{N}]/u) || ['·'])[0].toUpperCase())}</i>`;

[['.home .open', 'search', 20], ['.fh .back', 'arrowLeft'], ['.fh .help', 'list'], ['.clear', 'close'], ['.save', 'star'], ['.rh .back', 'arrowLeft'], ['.prev', 'prev'], ['.next', 'next'], ['.ra .a', 'archive'], ['.ra .t', 'trash'], ['.ra .z', 'snooze'], ['.ra .un', 'mail']].forEach(([c, n, s]) => { const b = $(c); b.innerHTML = icon(n, s) + (n === 'search' ? '<span>Search, or ask in a sentence</span>' : ''); if (n !== 'search') b.title = b.getAttribute('aria-label'); });

// ---------- the mailbox ----------
const { messages, late } = build(Date.now(), !wide() && !still.matches), mail = new Mail(messages, ACCOUNTS);
const S = { tldr: true, win: 'SINCE_YESTERDAY', accounts: new Set([1]), lastLook: Date.now() - 5 * 3600000, tab: null, text: '', live: '', recent: [], saved: [], speaking: null };
const who = (h) => h.from.name || h.from.address;
/** the summary, with the sender's name marked if it opens with it: that word is what stays put when a message folds */
const lead = (h) => { const a = who(h).split(' '), b = h.tldr.split(' '); let n = 0; while (n < a.length && n < b.length && b[n].replace(/:$/, '') === a[n]) n++; return n ? `<b class="nm">${esc(b.slice(0, n).join(' '))}</b> ${esc(b.slice(n).join(' '))}` : esc(h.tldr); };

// ---------- bars: undo and short notes (AppRoot.kt) ----------
let undo = null, barT = 0; const bars = $('.bars');
function bar(html, ms, onUndo) { clearTimeout(barT); bars.innerHTML = html; bars.classList.add('up'); const b = $('button', bars); if (b) b.onclick = onUndo; barT = setTimeout(() => { bars.classList.remove('up'); undo = null; setTimeout(() => { if (!bars.classList.contains('up')) bars.innerHTML = ''; }, 260); }, ms); }
const say = (t) => { if (!undo || undo === 1) bar(`<p>${esc(t)}</p>`, 2600); };
/** MailActions: do it, remember how it was, offer the way back. */
function run(label, ids, change, same) {
  const before = ids.map((id) => mail.byId.get(id)).filter((h) => !same || !same(h)).map((h) => ({ h, box: h.box, seen: h.seen, flagged: h.flagged, snoozed: h.snoozed }));
  if (!before.length) return; before.forEach(({ h }) => change(h)); changed(); undo = before;
  bar(`<p>${label} · ${countPhrase(before.length, 'message')}</p><button type="button">Undo</button>`, 6000, undoLast);
}
function undoLast() { if (!undo) return; if (undo === 1) { $('button', bars).click(); return; } undo.forEach(({ h, ...was }) => Object.assign(h, was)); undo = null; clearTimeout(barT); bars.classList.remove('up'); changed(); }
const A = {
  archive: (ids) => run('Archived', ids, (h) => { h.box = 'ARCHIVE'; }), trash: (ids) => run('Moved to Trash', ids, (h) => { h.box = 'TRASH'; }), spam: (ids) => run('Reported spam', ids, (h) => { h.box = 'JUNK'; }),
  read: (ids, on) => run(on ? 'Marked read' : 'Marked unread', ids, (h) => { h.seen = on; }, (h) => h.seen === on), star: (ids, on) => run(on ? 'Starred' : 'Unstarred', ids, (h) => { h.flagged = on; }, (h) => h.flagged === on), snooze: (ids, at) => run('Snoozed', ids, (h) => { h.snoozed = at; }),
};

// ---------- the list every surface shares ----------
const PAGE = 150; let active = null;
class List {
  constructor(host, o) {
    Object.assign(this, { host, limit: PAGE, sel: Sel(), items: [], total: 0, cursor: -1, anchor: null, query: '', ...o });
    host.innerHTML = `<div class="selbar" hidden><div>${act('close', 'Stop selecting', 'x')}<p aria-live="polite"></p>${act('archive', 'Archive selected', 'a')}${act('trash', 'Delete selected', 't')}${act('mail', 'Read or unread', 'r')}${act('more', 'More actions', 'm')}</div><div class="two"><button type="button" class="all"></button><span>All matching</span><button type="button" class="rules">Rules for selection…</button></div></div><div class="scroll"><p class="hint">Hold a message to select it</p><ul></ul><p class="note"></p><div class="empty"></div></div>`;
    this.bar = $('.selbar', host); this.box = $('.scroll', host); this.ul = $('ul', host); const on = (c, f) => { $(c, this.bar).onclick = f; };
    on('.x', () => this.set(Sel())); on('.all', () => this.set(Sel(this.q))); on('.rules', () => rulesSheet(this)); on('.m', () => bulkSheet(this)); on('.a', () => this.bulk(A.archive)); on('.t', () => this.bulk(A.trash)); on('.r', () => this.bulk((ids) => A.read(ids, ids.slice(0, 500).some((i) => !mail.byId.get(i).seen))));
    this.box.addEventListener('scroll', () => { if (this.total > this.items.length && this.box.scrollTop + this.box.clientHeight > this.box.scrollHeight - 1500) { this.limit += PAGE; this.refresh(); } }, { passive: true });
    host.addEventListener('pointerdown', () => { active = this; }); host.addEventListener('focusin', () => { active = this; }); this.gestures();
  }
  bulk(f) { const ids = this.resolve(); this.set(Sel()); f(ids); }
  resolve() { return mail.resolve(this.sel, this.scope()); }
  setQuery(q) { if (q === this.query) return; this.query = q; this.limit = PAGE; this.cursor = -1; this.box.scrollTop = 0; if (this.sel.empty) this.refresh(); else this.set(Sel()); }
  refresh() {
    this.pq = mail.parse(this.query, this.natural); this.q = this.pq.root ? render(this.pq.root) : ''; /* what was typed, as structured text: a selection rule wraps it in brackets */ const all = mail.search(this.pq, this.scope(), this.sort); this.total = all.length; this.items = all.slice(0, this.limit); this.mark(); this.render();
  }
  mark() { this.matching = this.sel.query === null ? new Set() : mail.among(mail.parse(this.sel.query, this.natural), new Set(this.items.map((h) => h.id))); this.count = this.sel.empty ? 0 : this.resolve().length; }
  set(sel) { const was = this.sel.empty; this.sel = sel; this.mark(); if (was !== sel.empty) { const b = this.bar, h0 = b.offsetHeight || 0; b.hidden = sel.empty; const h1 = b.offsetHeight || 0; if (!was || !sel.empty) this.box.scrollTop += h1 - h0; /* the row stays under the finger */ if (sel.empty) document.body.classList.add('knows'); } this.paint(); }
  has(id) { return selHas(this.sel, id, this.matching.has(id)); }
  toggle(id) { this.anchor = id; this.set(selToggle(this.sel, id, this.matching.has(id))); }
  select(id) { this.anchor = id; this.set(selAdd(this.sel, [id])); }
  span(a, b) { const i = this.items.findIndex((h) => h.id === a), j = this.items.findIndex((h) => h.id === b); return i < 0 || j < 0 ? [] : this.items.slice(Math.min(i, j), Math.max(i, j) + 1).map((h) => h.id); }
  range(a, b, base) { const ids = this.span(a, b); if (ids.length) this.set(selAdd(base, ids)); }
  /** selection, cursor and the bar: cheap enough to run on every move of a finger */
  paint() {
    const sel = !this.sel.empty; this.ul.classList.toggle('picking', sel);
    this.items.forEach((h, i) => { const li = this.rows.get(h.id), b = li.firstElementChild, on = sel && this.has(h.id); if (li._on !== on) { li._on = on; li.classList.toggle('on', on); $('.ck', b).innerHTML = icon(on ? 'squareChecked' : 'square'); } if (sel) b.setAttribute('aria-pressed', on); else b.removeAttribute('aria-pressed'); li.classList.toggle('at', i === this.cursor || h.id === reader.id); li.classList.toggle('say', h.id === S.speaking); b.tabIndex = i === Math.max(0, this.cursor) ? 0 : -1; });
    if (!sel) return; const every = this.sel.query === this.q && !this.sel.inc.size && !this.sel.exc.size, all = $('.all', this.bar);
    $('p', this.bar).textContent = countPhrase(this.count, 'selected', 'selected'); all.hidden = every || this.total <= this.count; all.textContent = 'Select all ' + num(this.total); $('.two span', this.bar).hidden = !every;
  }
  row(h) {
    const marks = (h.flagged ? icon('starFilled', 13) : '') + (h.parts.length ? icon('paperclip', 13) : ''), snip = this.snippets && mail.snippet(this.pq, h), hit = snip ? `<small class="snip">${esc(snip).split(HIT[0]).join('<b>').split(HIT[1]).join('</b>')}</small>` : '';
    const said = `${who(h)}. ${h.tldr}${h.flagged ? ' Starred.' : ''}${h.parts.length ? ' Attachment.' : ''}`;
    return `<button type="button" class="b" aria-label="${esc(said)}"><span class="ck">${icon('square')}</span>${S.tldr ? `<span class="t"><span class="line">${lead(h)}</span>${hit}</span>${marks ? `<span class="mk">${marks}</span>` : ''}` : `${mono(who(h))}<span class="t"><span class="top"><strong class="nm">${esc(who(h))}</strong>${marks}<time>${shortWhen(h.at)}</time></span><span class="one">${esc(h.subject)}</span>${hit || `<small class="one">${esc(h.body.replace(/\s+/g, ' '))}</small>`}</span>`}</button>`;
  }
  render() {
    const rows = (this.rows = this.rows || new Map()), box = this.box, H = box.clientHeight || 0, was = new Map(), old = rows.size > 0;
    if (H && !still.matches) for (const [id, li] of rows) { const y = li.offsetTop - box.scrollTop; if (y > -80 && y < H) was.set(id, y); else if (y >= H) break; }
    const want = new Set(this.items.map((h) => h.id)); for (const [id, li] of rows) if (!want.has(id)) { li.remove(); rows.delete(id); }
    let at = this.ul.firstChild;
    for (const h of this.items) {
      const key = [S.tldr, h.seen, h.flagged, this.snippets ? this.query : ''].join(); let li = rows.get(h.id);
      if (!li) { li = document.createElement('li'); li._id = h.id; rows.set(h.id, li); }
      if (li._k !== key) { li._k = key; li._on = undefined; li.innerHTML = this.row(h); li.className = h.seen ? 'seen' : ''; }
      if (li === at) at = at.nextSibling; else this.ul.insertBefore(li, at);
    }
    $('.note', this.host).textContent = lossy(this.pq.root) ? 'Mixed text-and-filter OR is checked against subjects, senders and message text.' : ''; $('.empty', this.host).innerHTML = ''; if (!this.items.length) this.empty($('.empty', this.host)); this.host.classList.toggle('none', !this.items.length);
    this.paint(); if (!old || !H || still.matches || this.folding) return;
    for (const h of this.items) { const li = rows.get(h.id), y = li.offsetTop - box.scrollTop; if (y > H) break; if (y < -80 || !li.animate) continue; const p = was.get(h.id); if (p === undefined) li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }); else if (Math.abs(p - y) > 1) li.animate([{ transform: `translateY(${Math.max(-H, Math.min(H, p - y))}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  }
  /** Hold to select, keep holding and drag to sweep; drag a row sideways to archive or snooze. */
  gestures() {
    const ul = this.ul; let p = null, hold = 0, roll = 0, quiet = false;
    const li = (n) => (n && n.closest ? n.closest('li') : null), at = (y) => { const r = ul.getBoundingClientRect(); return li(document.elementFromPoint(r.left + r.width / 2, y)); };
    const sweep = () => { const n = at(p.y); if (n && n.parentNode === ul && n._id !== p.over) { p.over = n._id; if (n._id === p.id) this.set(p.base); else this.range(p.id, n._id, p.base); buzz(4); } };
    const edge = () => { if (!p || p.mode !== 'sweep') return; roll = requestAnimationFrame(edge); const r = this.box.getBoundingClientRect(), d = p.y < r.top + 64 ? -1 : p.y > r.bottom - 64 ? 1 : 0; if (d && p.moved) { this.box.scrollTop += d * 9; sweep(); } };
    ul.addEventListener('pointerdown', (e) => {
      const n = li(e.target); if (!n || e.button > 0 || !e.isPrimary) return; quiet = false; p = { n, id: n._id, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pid: e.pointerId, mode: '', dx: 0 }; clearTimeout(hold);
      hold = setTimeout(() => { if (!p || p.mode) return; p.mode = 'sweep'; quiet = true; buzz(14); this.select(p.id); p.base = this.sel; p.over = p.id; try { ul.setPointerCapture(p.pid); } catch (x) { /* gone */ } roll = requestAnimationFrame(edge); }, 400);
    });
    ul.addEventListener('pointermove', (e) => {
      if (!p || e.pointerId !== p.pid) return; p.x = e.clientX; p.y = e.clientY; const dx = p.x - p.x0, dy = p.y - p.y0; if (Math.hypot(dx, dy) > 8) p.moved = true;
      if (p.mode === 'sweep') return void (p.moved && sweep());
      if (!p.mode && p.moved) { clearTimeout(hold); if (this.sel.empty && Math.abs(dx) > Math.abs(dy) * 1.4) { p.mode = 'swipe'; quiet = true; p.w = p.n.offsetWidth || 1; try { ul.setPointerCapture(p.pid); } catch (x) { /* gone */ } const s = document.createElement('div'); s.className = 'sw'; p.n.prepend(s); p.s = s; } else p.mode = 'none'; }
      if (p.mode === 'swipe') { p.dx = dx; const right = dx > 0, past = Math.abs(dx) > p.w * 0.32; if (p.right !== right) { p.right = right; p.s.className = 'sw ' + (right ? 'r' : 'l'); p.s.innerHTML = right ? icon('archive') + '<span>Archive</span>' : icon('snooze') + '<span>Snooze</span>'; } if (past !== p.past) { p.past = past; p.s.classList.toggle('go', past); if (past) buzz(8); } p.n.lastElementChild.style.transform = `translateX(${dx}px)`; }
    });
    const end = (e) => {
      if (!p || (e && e.pointerId !== p.pid)) return; clearTimeout(hold); cancelAnimationFrame(roll); const q = p; p = null; if (q.mode !== 'swipe') return;
      const b = q.n.lastElementChild, fire = e && e.type === 'pointerup' && Math.abs(q.dx) > q.w * 0.32, done = () => { q.s.remove(); b.style.transition = ''; b.style.transform = ''; };
      if (fire && q.dx > 0) { done(); A.archive([q.id]); } else { b.style.transition = 'transform .26s cubic-bezier(.2,.8,.2,1)'; b.style.transform = 'none'; setTimeout(done, 270); if (fire) momentSheet(this, [q.id]); }
    };
    ['pointerup', 'pointercancel'].forEach((t) => ul.addEventListener(t, end));
    ul.addEventListener('touchmove', (e) => { if (p && (p.mode === 'sweep' || p.mode === 'swipe') && e.cancelable) e.preventDefault(); }, { passive: false });
    ul.addEventListener('contextmenu', (e) => { if (p || quiet) e.preventDefault(); });
    ul.addEventListener('click', (e) => { const n = li(e.target); if (!n) return; if (quiet && e.detail) { quiet = false; return; } if (e.shiftKey) { if (this.anchor === null) this.select(n._id); else this.range(this.anchor, n._id, this.sel); return; } if (!this.sel.empty) return this.toggle(n._id); this.cursor = this.items.findIndex((h) => h.id === n._id); reader.open(n._id, this); });
  }
  move(d) { this.cursor = Math.max(0, Math.min(this.items.length - 1, this.cursor + d)); this.paint(); const h = this.items[this.cursor]; if (!h) return; const n = this.rows.get(h.id); n.firstElementChild.focus({ preventScroll: true }); const y = n.offsetTop - this.box.scrollTop; if (y < 0) this.box.scrollTop += y - 8; else if (y + n.offsetHeight > this.box.clientHeight) this.box.scrollTop += y + n.offsetHeight - this.box.clientHeight + 8; }
}
const buzz = (n) => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) { /* not here */ } };
const statement = (el, bits) => { el.innerHTML = bits.map((b, i) => (typeof b === 'string' ? esc(b) : `<button type="button" data-i="${i}">${esc(b[0])}</button>`)).join(''); el.querySelectorAll('button').forEach((b) => { b.onclick = bits[b.dataset.i][1]; }); };

// ---------- Home ----------
const home = $('.home'), find = $('.find'), phrase = (id) => (WINDOWS.find((w) => w[0] === id) || [])[1];
const homeList = new List($('.mlist', home), { natural: false, sort: 'NEWEST', scope: () => ({ accounts: S.accounts }), empty: (el) => statement(el, [`You’re all caught up ${phrase(S.win)}. `, ['Check for mail', () => say('Checking for mail')], ', or ', ['look further back.', () => { S.win = 'LAST_30_DAYS'; drawHome(); }]]) });
let digest = null;
function drawHome() {
  digest = mail.digest(S.accounts, S.win, S.lastLook); const tab = digest.tabs.find((t) => t.id === S.tab) || digest.tabs[0], chosen = S.accounts.size ? ACCOUNTS.filter((a) => S.accounts.has(a.id)) : ACCOUNTS;
  $('.n', home).innerHTML = `<b>${digest.total ? num(digest.total) : 'no'}</b> new mail`; const ph = [accountPhrase(chosen, ACCOUNTS), phrase(S.win)];
  ['.acc', '.win'].forEach((c, i) => { const b = $(c, home); if (b._t !== ph[i]) { b._t = ph[i]; b.innerHTML = `<span>${esc(ph[i])}</span><i></i>`; b.setAttribute('aria-label', ph[i] + ', change'); } });
  const strip = $('.tabs', home), key = digest.tabs.map((t) => t.id).join(); if (strip._k !== key) { strip._k = key; strip.innerHTML = digest.tabs.map((t) => `<button type="button" role="tab" data-id="${t.id}">${t.label}</button>`).join(''); }
  strip.querySelectorAll('button').forEach((b) => { const t = digest.tabs.find((x) => x.id === b.dataset.id), on = !!tab && t.id === tab.id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.setAttribute('aria-label', `${t.label[0] + (t.label === 'OTP' ? 'TP' : t.label.slice(1).toLowerCase())}, ${t.unread} new`); });
  const q = tab ? tab.query : digest.base; if (q !== homeList.query) homeList.setQuery(q); else homeList.refresh(); fit(); window.tell && window.tell({ n: digest.total });
}
/** PhraseButton: the largest size, down to 60%, at which the phrase and its triangle fit on one line. */
function fit() { const h = $('.head', home), max = h.clientWidth, full = parseFloat(getComputedStyle(h).fontSize) || 40; if (!max) return; home.querySelectorAll('.phrase').forEach((b) => { let s = full; if (b.classList.contains('len')) return; b.style.fontSize = ''; while (s > full * 0.6 && b.firstChild.offsetWidth + s * 0.42 * 1.6 > max) { s--; b.style.fontSize = s + 'px'; } }); }
$('.tabs', home).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; pickTab(b); });
function pickTab(b) { S.tab = b.dataset.id; drawHome(); const s = $('.tabs', home), x = b.offsetLeft - parseFloat(getComputedStyle(s).paddingLeft || 0); if (s.scrollTo) s.scrollTo({ left: Math.max(0, x), behavior: still.matches ? 'auto' : 'smooth' }); else s.scrollLeft = x; }
$('.tabs', home).addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const b = [...e.currentTarget.children], n = b[(b.indexOf(document.activeElement) + d + b.length) % b.length]; e.preventDefault(); e.stopPropagation(); pickTab(n); n.focus(); });
/* "in short" is one line a message, who wants what; "in full" is who, what about and how it starts. */
$('.len', home).innerHTML = '<span><em>in short</em><em>in full</em></span><i></i>';
function drawLen() { const o = S.tldr, b = $('.len', home); b.classList.toggle('full', !o); b.querySelectorAll('em').forEach((e, i) => { e.classList.toggle('on', !i === o); e.setAttribute('aria-hidden', !i !== o); }); b.setAttribute('aria-label', o ? 'in short. One line for each message. Show them in full' : 'in full. Sender, subject and first words. Show them in short'); }
/** Fold every message to its one line, or open it again. The sender's name keeps its place and the rest closes up to it. */
function setLen(short) {
  if (S.tldr === short) return; const lists = [homeList, ...(S.live ? [findList] : [])], was = new Map(), move = !still.matches && !!home.animate;
  if (move) lists.forEach((l) => l.items.slice(0, 40).forEach((h) => { const li = l.rows.get(h.id), y = li.offsetTop - l.box.scrollTop; if (y > -90 && y < l.box.clientHeight) { const n = $('.nm', li), r = n && n.getBoundingClientRect(); was.set(li, { h: li.offsetHeight, x: r && r.left, y: r && r.top - li.getBoundingClientRect().top }); } }));
  S.tldr = short; drawLen(); lists.forEach((l) => { l.folding = true; l.refresh(); l.folding = false; }); let i = 0;
  was.forEach((o, li) => {
    if (!li.isConnected) return; const T = { duration: 380, delay: Math.min(i++, 9) * 16, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }, h = li.offsetHeight, n = $('.nm', li), t = $('.t', li);
    li.animate([{ height: o.h + 'px' }, { height: h + 'px' }], T);
    if (n && o.x !== undefined && o.x !== null) { const r = n.getBoundingClientRect(), y = r.top - li.getBoundingClientRect().top; n.animate([{ left: o.x - r.left + 'px', top: o.y - y + 'px' }, { left: 0, top: 0 }], T); }
    if (short) $('.line', li).animate([{ clipPath: 'inset(-4px 100% 0 0)' }, { clipPath: 'inset(-4px 0 0 0)' }], T); else { const m = $('.mono', li); if (m) m.animate([{ scale: 0 }, { scale: 1 }], T); t.querySelectorAll('.one,time').forEach((e) => e.animate([{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], { ...T, delay: T.delay + 70 })); }
  });
}
$('.len', home).onclick = () => setLen(!S.tldr);
/* a pinch does it too: fingers together folds the letters, apart opens them */
{ const P = new Map(); let d0 = 0; const gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; home.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); d0 = P.size === 2 ? gap() : 0; }, true); home.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size !== 2 || !d0) return; const k = gap() / d0; if (k < .78 || k > 1.28) { d0 = 0; setLen(k < 1); } }, true); ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, (e) => P.delete(e.pointerId), true)); }

// DropdownMenu, under its phrase
let menu = null; const closeMenu = (back) => { if (!menu) return; const m = menu; menu = null; m.el.remove(); m.from.setAttribute('aria-expanded', 'false'); if (back) m.from.focus(); };
function openMenu(from, items) {
  closeMenu(); const el = document.createElement('div'), r = from.getBoundingClientRect(), h = home.getBoundingClientRect(); el.className = 'menu'; el.setAttribute('role', 'menu'); home.append(el); menu = { el, from }; from.setAttribute('aria-expanded', 'true');
  const draw = () => { el.innerHTML = items().map((x, i) => `<button type="button" role="menuitemcheckbox" aria-checked="${!!x.on}" data-i="${i}"><span>${esc(x.label)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${x.on ? icon('check', 18) : ''}</button>`).join(''); }; draw();
  el.style.left = r.left - h.left + 'px'; el.style.top = Math.max(8, Math.min(r.bottom - h.top + 4, h.height - (el.offsetHeight || 0) - 8)) + 'px';
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const x = items()[b.dataset.i], i = +b.dataset.i; x.go(); if (x.stay) { draw(); el.children[i].focus(); } else closeMenu(true); };
  el.onkeydown = (e) => { const b = [...el.children], d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; e.stopPropagation(); if (d) { e.preventDefault(); b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); } else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(true); } }; el.children[0].focus({ preventScroll: true });
}
addEventListener('pointerdown', (e) => { if (menu && !menu.el.contains(e.target) && !menu.from.contains(e.target)) closeMenu(); }, true);
$('.acc', home).onclick = (e) => (menu && menu.from === e.currentTarget ? closeMenu() : openMenu(e.currentTarget, () => [{ label: 'Every inbox', on: !S.accounts.size, go: () => { S.accounts = new Set(); drawHome(); } }, ...ACCOUNTS.map((a) => ({ label: accountName(a, ACCOUNTS), sub: a.email, on: S.accounts.has(a.id), stay: true, go: () => { const n = new Set(S.accounts); if (!n.delete(a.id)) n.add(a.id); S.accounts = n.size === ACCOUNTS.length ? new Set() : n; drawHome(); } }))]));
$('.win', home).onclick = (e) => (menu && menu.from === e.currentTarget ? closeMenu() : openMenu(e.currentTarget, () => WINDOWS.map(([id, l]) => ({ label: l, on: id === S.win, go: () => { S.win = id; drawHome(); } }))));

// The ear: reads the digest aloud, with a voice that lives on this device
const ear = $('.ear'), synth = window.speechSynthesis; let voice = null;
const voices = () => { const v = synth ? synth.getVoices().filter((x) => x.localService && /^en/i.test(x.lang)) : []; voice = v.find((x) => x.default) || v[0] || null; ear.hidden = !voice; };
if (synth) { voices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', voices); }
const speakingAt = (id) => { S.speaking = id; homeList.paint(); }, drawEar = (on) => { ear.innerHTML = icon(on ? 'stop' : 'ear', on ? 22 : 30); ear.setAttribute('aria-label', on ? 'Stop reading' : 'Read my mail aloud'); ear._on = on; };
ear.onclick = () => {
  if (ear._on) { synth.cancel(); drawEar(false); return speakingAt(null); }
  const hr = new Date().getHours(), greet = hr < 5 ? 'Hello' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening', where = $('.acc', home)._t, d = digest, kinds = d.tabs.filter((t) => t.cat).slice(0, 4).map((t) => t.count + ' ' + t.label.toLowerCase()).join(', ');
  const lines = [[null, d.total ? `${greet}. You've got ${d.total} new ${d.total === 1 ? 'message' : 'messages'} ${where} ${phrase(S.win)}. ${kinds}.` : `${greet}. No new mail ${where} ${phrase(S.win)}.`], ...homeList.items.slice(0, 12).map((h) => [h.id, h.tldr])];
  drawEar(true); synth.cancel(); lines.forEach(([id, t], i) => { const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.volume = 0.7; u.onstart = () => { if (ear._on) speakingAt(id); }; if (i === lines.length - 1) u.onend = () => { drawEar(false); speakingAt(null); }; synth.speak(u); });
};
document.addEventListener('visibilitychange', () => { if (document.hidden && ear._on) { synth.cancel(); drawEar(false); speakingAt(null); } });

// ---------- Find ----------
const FIELDS = [['from:', 'From'], ['to:', 'To'], ['subject:', 'Subject'], ['has:attachment', 'Attachment'], ['is:unread', 'Unread'], ['is:starred', 'Starred'], ['date:this-week', 'This week'], ['older_than:1y', 'Older than a year'], ['size:>5mb', 'Over 5 MB'], ['in:anywhere', 'Everywhere'], ['is:person', 'From people'], ['has:unsubscribe', 'Lists']];
const TRY = ['invoices from last month with a pdf', 'from:me has:attachment larger:10mb', 'is:unread older_than:7d is:person', 'flight confirmation 2024', 'category:newsletters is:unread'];
const QUERY_HELP = [['invoice', 'the word anywhere: sender, subject, body, attachment names'], ['"exact phrase"', 'those words in that order'], ['-word  -from:x', 'without it'], ['a OR b', 'either'], ['(a b) OR c', 'group'], ['/inv(oice)?-\\d+/', 'a pattern'], ['from:  to:  cc:  bcc:', 'people, by name or address'], ['domain:example.com', 'anyone at a domain'], ['subject:  body:  filename:  ext:pdf', 'one part of the message'], ['in:inbox|sent|archive|trash|spam|anywhere', 'where it is'], ['label:Receipts  account:work', 'a label or folder; one account'], ['is:unread|starred|replied|unanswered|pinned|snoozed|muted|person|bulk|mine', 'its state'], ['has:attachment|image|pdf|calendar|unsubscribe|tracker|otp', 'what it has'], ['category:replies|tickets|otp|travel|receipts|shipping|…', 'its tab'], ['date:today|yesterday|this-week|last-month|2024|march', 'when'], ['after:2024-03-01  before:2024-04-01', 'between'], ['older_than:30d  newer_than:2w', 'relative age (d, w, m, y)'], ['size:>5mb  larger:1mb  smaller:100kb', 'how big'], ['attachments:>2  recipients:>10', 'how many'], ['lang:de  priority:high  thread:…', 'language, importance, one conversation']];
const input = $('.field input'), F = (c) => $(c, find); let help = false, debounce = 0, intro = 0;
const findList = new List($('.mlist', find), { natural: true, sort: 'RELEVANCE', snippets: true, scope: () => ({}), empty: (el) => statement(el, ['No mail matches.']) });
const chip = (t, on, extra = '') => `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${!!on}"${extra}>${esc(t)}</button>`, chips = (el, list, go) => { const k = JSON.stringify(list); if (el._k !== k) { el._k = k; el.innerHTML = list.map((c, i) => chip(c.label, c.on, ` data-i="${i}"`)).join(''); el.scrollLeft = 0; } el.hidden = !list.length; el.onclick = (e) => { const b = e.target.closest('.chip'); if (b) go(list[b.dataset.i]); }; };
function setText(t, now) { S.text = t; if (input.value !== t) input.value = t; F('.clear').hidden = !t; typeahead(); clearTimeout(debounce); const go = () => { S.live = t.trim(); drawFind(); }; if (now) go(); else debounce = setTimeout(go, 220); }
const typed = (t) => { stopIntro(); setText(t, true); if (wide() || document.activeElement === input) input.focus({ preventScroll: true }); };
function typeahead() {
  chips(F('.sugg'), mail.suggest(S.text).map((s) => ({ label: s.label + (s.op && s.detail ? '  · ' + s.detail : ''), text: s.text })), (c) => { typed(c.text); input.focus({ preventScroll: true }); });
  const w = S.text.split(' '); chips(F('.fields'), FIELDS.map(([t, l]) => ({ label: l, term: t, on: w.includes(t) })), ({ term }) => { const x = S.text.split(' '); typed(x.includes(term) ? x.filter((y) => y !== term).join(' ') : (S.text.trimEnd() + ' ' + term).trimStart()); input.focus({ preventScroll: true }); });
}
function drawFind() {
  const live = S.live; F('.help').setAttribute('aria-expanded', help); F('.rooms').hidden = !help && !!live; F('.results').hidden = help || !live; F('.chips').hidden = F('.diag').hidden = true;
  if (help) {
    F('.rooms').innerHTML = QUERY_HELP.map(([a, b], i) => `<button type="button" class="hp" data-i="${i}"><code>${esc(a)}</code><span>${esc(b)}</span></button>`).join('');
    F('.rooms').onclick = (e) => { const b = e.target.closest('.hp'); if (!b) return; help = false; typed((S.text.trimEnd() + ' ' + QUERY_HELP[b.dataset.i][0].split('  ')[0].split('|')[0]).trimStart()); }; return;
  }
  if (!live) {
    F('.rooms').innerHTML = (S.saved.length ? '<h3>Saved</h3><p class="wrap">' + S.saved.map((s) => chip(s, false, ` data-q="${esc(s)}"`)).join('') + '</p>' : '') + (S.recent.length ? '<h3>Recent</h3>' + S.recent.map((s) => `<button type="button" class="q" data-q="${esc(s)}">${esc(s)}</button>`).join('') : '') + '<h3>Try</h3>' + TRY.map((s) => `<button type="button" class="q try" data-q="${esc(s)}">${esc(s)}</button>`).join('');
    F('.rooms').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) typed(b.dataset.q); }; return;
  }
  if (findList.query !== live) findList.setQuery(live); else findList.refresh();
  const pq = findList.pq, n = findList.total, ch = pq.chips; chips(F('.chips'), ch.length > 1 || ch.some((c) => c.facet) ? ch.map((c) => ({ label: c.text })) : [], (c) => typed(ch.filter((x) => x.text !== c.label).map((x) => x.text).join(' ')));
  const d = pq.diagnostics.slice(0, 2); F('.diag').hidden = !d.length; F('.diag').textContent = d.map(explain).join('  '); F('.count').textContent = countPhrase(n, 'result'); window.tell && window.tell({ hits: n });
  const fixes = n < 3 ? mail.didYouMean(mail.parse(live, false)) : [], fx = F('.fix'); fx.hidden = !fixes.length; fx.textContent = 'Did you mean ' + fixes.map((f) => f.to).join(' ') + '?'; fx.onclick = () => typed(correct(S.text, fixes));
  const f = mail.facets(mail.search(pq, {})), r = []; f.senders.filter((x) => x[2] < f.sampled).slice(0, 3).forEach(([a, nm, k]) => r.push([(nm || a).split(' ')[0] + ` (${k})`, 'from:' + a])); f.categories.filter((x) => x[1] < f.sampled).slice(0, 3).forEach(([c, k]) => r.push([`${catLabel(c)} (${k})`, 'category:' + c])); f.years.filter((x) => x[1] < f.sampled).slice(0, 2).forEach(([y, k]) => r.push([`${y} (${k})`, 'date:' + y])); if (f.files > 0 && f.files < f.sampled) r.push([`With files (${f.files})`, 'has:attachment']); if (f.unread > 0 && f.unread < f.sampled) r.push([`Unread (${f.unread})`, 'is:unread']);
  chips(F('.refine'), r.map(([label, term]) => ({ label, term })), (c) => typed((S.text.trimEnd() + ' ' + c.term).trim())); F('.refrow').hidden = !r.length;
}
const addRecent = (q) => { if (q) S.recent = [q, ...S.recent.filter((x) => x !== q)].slice(0, 12); };
input.addEventListener('input', () => { stopIntro(); help = false; setText(input.value.replace(/[“”]/g, '"')); });
input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { setText(S.text, true); addRecent(S.live); if (!wide()) input.blur(); } else if (e.key === 'Escape') { input.blur(); if (!wide()) openFind(false); } else if (e.key === 'ArrowDown' && S.live && findList.items.length) { e.preventDefault(); active = findList; findList.cursor = -1; findList.move(1); } });
input.addEventListener('pointerdown', () => { if (intro || input._demo) { stopIntro(); input._demo = false; setTimeout(() => input.select(), 0); } });
F('.clear').onclick = () => { stopIntro(); help = false; setText('', true); input.focus({ preventScroll: true }); }; F('.help').onclick = () => { stopIntro(); help = !help; drawFind(); };
F('.save').onclick = () => { if (!S.saved.includes(S.live)) S.saved.push(S.live); say('Saved'); };
// the room slides in from the right on a phone; on a wide screen it is already open
const openFind = (on, focus) => { const o = on || wide(); document.body.classList.toggle('finding', !!on); home.inert = !!on && !wide(); find.inert = !o; if (on && focus) input.focus({ preventScroll: true }); else if (!on && !wide()) { input.blur(); $('.open', home).focus({ preventScroll: true }); } };
$('.open', home).onclick = () => { openFind(true, true); }; F('.back').onclick = () => openFind(false);
[[home, -1, (x, w) => x > w - 26], [find, 1, (x) => x < 26]].forEach(([el, dir, hot]) => { let s = null; el.addEventListener('pointerdown', (e) => { s = !wide() && hot(e.clientX, innerWidth) ? e : null; if (s) e.stopPropagation(); }, true); el.addEventListener('pointermove', (e) => { if (s && (e.clientX - s.clientX) * dir > 36) { s = null; openFind(dir < 0); } }); });

// ---------- the reader ----------
const reader = {
  el: $('.reader'), id: null, ids: [], from: null,
  open(id, list) { this.from = list; this.ids = list.items.map((h) => h.id); if (list === findList) addRecent(S.live); this.show(id); this.el.hidden = false; this.el.classList.toggle('left', list === findList); (list === findList || !wide() ? home : find).inert = true; if (!wide()) find.inert = home.inert = true; $('.back', this.el).focus({ preventScroll: true }); },
  close() { if (this.id === null) return; const { id, from } = this; this.id = null; this.el.hidden = true; home.inert = find.inert = false; if (!wide()) { const f = document.body.classList.contains('finding'); home.inert = f; find.inert = !f; } from.paint(); const li = from.rows.get(id); (li ? li.firstElementChild : from.ul.querySelector('button') || document.body).focus({ preventScroll: true }); },
  go(d) { const i = this.ids.indexOf(this.id) + d; if (i >= 0 && i < this.ids.length) this.show(this.ids[i]); },
  done() { const i = this.ids.indexOf(this.id), next = this.ids[i + 1] || this.ids[i - 1]; this.ids.splice(i, 1); if (next) this.show(next); else this.close(); },
  show(id) {
    this.id = id; const h = mail.byId.get(id), i = this.ids.indexOf(id), el = this.el, to = [...h.to, ...h.cc]; if (!h.seen) { h.seen = true; changed(); }
    $('h2', el).textContent = h.subject; $('.prev', el).disabled = i <= 0; $('.next', el).disabled = i >= this.ids.length - 1;
    $('.words', el).innerHTML = `<p class="who">${mono(who(h), 40)}<span><strong>${esc(who(h))}</strong><small>to ${esc(to.slice(0, 3).map((a) => (a.name || a.address).split(' ')[0]).join(', '))}</small></span><time>${shortWhen(h.at)}</time></p><p class="sum">${esc(h.tldr)}</p>${h.otp ? `<p class="code">${h.otp}</p>` : ''}<p class="body">${esc(h.body)}</p>${h.parts.map((p) => `<p class="att">${icon('paperclip', 20)}<span>${esc(p.name)}<small>${p.name.split('.').pop().toUpperCase()} · ${bytes(p.size)}</small></span></p>`).join('')}`; $('.words', el).scrollTop = 0;
    const s = $('.star', el); s.innerHTML = icon(h.flagged ? 'starFilled' : 'star'); s.setAttribute('aria-label', h.flagged ? 'Unstar' : 'Star'); homeList.paint(); if (S.live) findList.paint();
  },
};
{ const el = reader.el, on = (c, f) => { $(c, el).onclick = f; }, one = (f, out) => () => { const id = reader.id; if (out) reader.done(); f([id]); }; on('.back', () => reader.close()); on('.prev', () => reader.go(-1)); on('.next', () => reader.go(1)); on('.a', one(A.archive, true)); on('.t', one(A.trash, true)); on('.z', () => momentSheet(reader.from, [reader.id], () => reader.done())); on('.star', () => { const h = mail.byId.get(reader.id); A.star([h.id], !h.flagged); reader.show(h.id); }); on('.un', () => { const id = reader.id; reader.close(); A.read([id], false); }); }

// ---------- writing, and taking it back (ComposeScreen.kt, Outbox.kt, the bar in AppRoot.kt) ----------
const pen = { el: $('.write'), to: null, from: null };
{ const w = pen.el, q = (c) => $(c, w); q('.back').innerHTML = icon('arrowLeft'); q('.dis').innerHTML = icon('trash');
  Object.assign(pen, {
    open(d) { if (w.hidden) pen.from = document.activeElement; q('.to').innerHTML = `<span class="chip">${esc(d.to)}</span>`; pen.to = d.to; q('.subj').value = d.subject; q('textarea').value = d.text; q('h2').textContent = d.subject || 'New message'; w.hidden = false; },
    close() { w.hidden = true; },
    draft: () => ({ to: pen.to, subject: q('.subj').value, text: q('textarea').value }),
    /* a letter waits in the outbox for ten seconds. Undo takes it out again, whole. */
    send(d = pen.draft(), hold) { pen.close(); clearTimeout(barT); undo = 1; bars.innerHTML = `<p>Sending “${esc(d.subject || '(no subject)')}”</p><button type="button">Undo</button>`; bars.classList.add('up'); $('button', bars).onclick = () => { pen.unsend(); pen.open(d); q('textarea').focus({ preventScroll: true }); }; if (!hold) barT = setTimeout(pen.unsend, 10000); },
    unsend() { clearTimeout(barT); bars.classList.remove('up'); undo = null; },
  });
  q('.back').onclick = q('.dis').onclick = () => { pen.close(); if (!wide()) $('.open', home).focus({ preventScroll: true }); }; q('.go').onclick = () => pen.send(); q('.lat').onclick = () => { const d = pen.draft(); openSheet(homeList, 'Send at', moments().map(([l], i) => sheetRow('', l, i)).join(''), (el) => { el.onclick = (e) => { const b = e.target.closest('.srow'); if (!b) return; const l = moments()[b.dataset.i][0]; closeSheet(true); pen.close(); say('Scheduled for ' + l.split(' · ')[1]); }; }); void d; };
  q('.subj').oninput = () => { q('h2').textContent = q('.subj').value || 'New message'; };
}

// ---------- bottom sheets (Selection.kt, Pickers.kt) ----------
let sheet = null;
function openSheet(list, title, html, wire) {
  closeSheet(true); const pane = !pen.el.hidden ? pen.el : !reader.el.hidden ? reader.el : list.host.closest('.pane'), el = document.createElement('div'), back = document.activeElement; el.className = 'modal'; el.innerHTML = `<button type="button" class="scrim" aria-label="Close" tabindex="-1"></button><div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><h2>${esc(title)}</h2>${html}</div>`;
  const others = [...pane.children].filter((c) => !c.inert); others.forEach((c) => { c.inert = true; }); pane.append(el); sheet = { el, back, others }; $('.scrim', el).onclick = () => closeSheet(); wire($('.dlg', el)); $('.dlg', el).focus({ preventScroll: true });
}
function closeSheet(quiet) { if (!sheet) return; const s = sheet; sheet = null; s.others.forEach((c) => { c.inert = false; }); s.el.classList.add('out'); setTimeout(() => s.el.remove(), still.matches ? 0 : 220); if (!quiet && s.back && s.back.isConnected) s.back.focus({ preventScroll: true }); }
const sheetRow = (n, t, i) => `<button type="button" class="srow" data-i="${i}">${n ? icon(n, 20) : ''}<span>${esc(t)}</span></button>`;
function bulkSheet(list) {
  const rows = [['archive', 'Archive', A.archive], ['trash', 'Delete', A.trash], ['mail', 'Mark read', (x) => A.read(x, true)], ['dot', 'Mark unread', (x) => A.read(x, false)], ['star', 'Star', (x) => A.star(x, true)], ['minus', 'Unstar', (x) => A.star(x, false)], ['snooze', 'Snooze…', null], ['shield', 'Report spam', A.spam], ['list', "What's in the selection", null]];
  openSheet(list, countPhrase(list.count, 'message'), rows.map(([n, t], i) => sheetRow(n, t, i)).join(''), (el) => { el.onclick = (e) => { const b = e.target.closest('.srow'); if (!b) return; const r = rows[b.dataset.i]; if (r[2]) { closeSheet(); list.bulk(r[2]); } else if (r[0] === 'snooze') momentSheet(list, list.resolve()); else statsSheet(list); }; });
}
function moments() {
  const n = new Date(), at = (d, h) => new Date(n.getFullYear(), n.getMonth(), n.getDate() + d, h), out = [], w = (t) => DOW.format(t) + ' ' + two(t.getHours()) + ':00', add = (l, t) => out.push([l + ' · ' + w(t), t.getTime()]), day = n.getDay(), later = new Date(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours() + 3);
  if (later.getDate() === n.getDate() && later.getHours() < 21) add('Later today', later); if (n < at(0, 17)) add('This evening', at(0, 18)); add('Tomorrow', at(1, 8)); if (day !== 6 && day !== 0) add('This weekend', at(6 - day, 9)); add('Next week', at(((8 - day) % 7) || 7, 8)); const m = new Date(n.getFullYear(), n.getMonth() + 1, n.getDate(), 8); out.push(['In a month · ' + DM.format(m), m.getTime()]); return out;
}
function momentSheet(list, ids, then) { const p = moments(); openSheet(list, 'Snooze until', p.map(([l], i) => sheetRow('', l, i)).join(''), (el) => { el.onclick = (e) => { const b = e.target.closest('.srow'); if (!b) return; closeSheet(); if (then) then(); list.set(Sel()); A.snooze(ids, p[b.dataset.i][1]); }; }); }
function statsSheet(list) {
  const s = mail.stats(list.resolve().map((id) => mail.byId.get(id))), facts = [['Messages', num(s.count)], ['Unread', num(s.unread)], ['Space', bytes(s.bytes)], ['With attachments', num(s.files)], ['Senders', num(s.senders)], ['From lists you can leave', num(s.leave)]]; if (s.count) facts.push(['Spanning', shortWhen(s.oldest) + ' – ' + shortWhen(s.newest)]); if (s.accounts > 1) facts.push(['Accounts', s.accounts]);
  openSheet(list, 'In this selection', `<dl>${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><h3>Top senders</h3>${s.top.map(([w, n], i) => `<p class="ts"><span>${esc(w.name || w.address)}</span>${chip(num(n), false, ` data-i="${i}" aria-label="Select ${n} from ${esc(w.name || w.address)}"`)}</p>`).join('')}`, (el) => { el.onclick = (e) => { const b = e.target.closest('.chip'); if (b) { closeSheet(); list.set(Sel(`${list.q} from:${s.top[b.dataset.i][0].address}`)); } }; });
}
function rulesSheet(list) {
  const near = list.items.find((h) => list.has(h.id)) || list.items[0], like = near ? mail.rulesLike(near) : [], MODES = [['REPLACE', 'Select only'], ['ADD', 'Add'], ['REMOVE', 'Remove'], ['INTERSECT', 'Keep only']], also = [['Invert', () => list.set(mail.invert(list.sel, list.q, list.scope()))], ['All loaded', () => list.set(Sel(null, new Set(list.items.map((h) => h.id))))], ['All matching', () => list.set(Sel(list.q))]]; let mode = 'ADD';
  const group = (l, k) => `<p class="wrap">${l.map((x, i) => chip(x[0], false, ` data-k="${k}" data-i="${i}"`)).join('')}</p>`;
  openSheet(list, 'Rules for selection', `<p class="dim">Applied to everything in this list, loaded or not.</p><p class="wrap modes" role="group" aria-label="How the rule is applied">${MODES.map(([k, l]) => chip(l, k === mode, ` data-m="${k}"`)).join('')}</p><h3>Any query</h3><form class="any"><input type="text" aria-label="Any query" placeholder="from:oakember older_than:30d -is:starred" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" disabled>Apply</button></form><p class="bad" role="status"></p>${near ? `<h3>Like “${esc((near.from.name || near.from.address).split(' ')[0])}”</h3>${group(like, 'like')}` : ''}<h3>Presets</h3>${group(PRESETS, 'pre')}<h3>Also</h3>${group(also, 'also')}`, (el) => {
    const go = (q) => { closeSheet(); list.set(mail.apply(list.sel, { query: q, mode }, list.q)); }, inp = $('input', el), btn = $('.any button', el);
    el.onclick = (e) => { const b = e.target.closest('.chip'); if (!b) return; const { m, k, i } = b.dataset; if (m) { mode = m; el.querySelectorAll('[data-m]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); } else if (k === 'also') { closeSheet(); also[i][1](); } else go((k === 'like' ? like : PRESETS)[i][1]); };
    inp.oninput = () => { const q = inp.value.trim(), d = q ? mail.parse(q, false).diagnostics : []; btn.disabled = !q || !!d.length; $('.bad', el).textContent = d.slice(0, 3).map(explain).join('  '); }; $('form', el).onsubmit = (e) => { e.preventDefault(); if (!btn.disabled) go(inp.value.trim()); };
  });
}

// ---------- everything that shows mail follows the mailbox ----------
function changed() { drawHome(); if (S.live) drawFind(); }

// ---------- keyboard (Shortcuts in AppRoot.kt) ----------
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheet) return closeSheet(); if (sheet || menu || /INPUT|TEXTAREA/.test(e.target.tagName) || e.altKey) return;
  const L = active || (document.body.classList.contains('finding') ? findList : homeList), k = e.key, ctrl = e.ctrlKey || e.metaKey; if (!reader.el.hidden) { const f = { Escape: () => reader.close(), u: () => reader.close(), j: () => reader.go(1), k: () => reader.go(-1), e: () => $('.a', reader.el).click(), '#': () => $('.t', reader.el).click(), Delete: () => $('.t', reader.el).click(), s: () => $('.star', reader.el).click(), z: undoLast }[k]; if (f && !ctrl) { e.preventDefault(); f(); } return; }
  if (ctrl) { if (k.toLowerCase() === 'a' && active) { e.preventDefault(); L.set(Sel(L.q)); } return; }
  const h = L.items[L.cursor], on = (f) => { if (!L.sel.empty) L.bulk(f); else if (h) f([h.id]); }, near = L.host.contains(e.target);
  const f = { '/': () => openFind(true, true), j: () => L.move(1), k: () => L.move(-1), ArrowDown: near && (() => L.move(1)), ArrowUp: near && (() => L.move(-1)), x: () => h && L.toggle(h.id), X: () => h && L.range(L.anchor === null ? h.id : L.anchor, h.id, L.sel), e: () => on(A.archive), '#': () => on(A.trash), Delete: () => on(A.trash), s: () => on((ids) => A.star(ids, !mail.byId.get(ids[0]).flagged)), I: () => on((ids) => A.read(ids, true)), U: () => on((ids) => A.read(ids, false)), z: undoLast, Escape: () => (L.sel.empty ? openFind(false) : L.set(Sel())) }[k];
  if (f) { e.preventDefault(); f(); }
});

// ---------- the first moments ----------
// Wide: a half-remembered search types itself once, and stops for any hand. Phone: three messages arrive and the count follows.
function stopIntro() { if (intro) { clearTimeout(intro); intro = 0; } }
const DEMO = 'lease from priya';
function type(i = 1) { input._demo = true; setText(DEMO.slice(0, i)); intro = i < DEMO.length ? setTimeout(type, DEMO[i - 1] === ' ' ? (i < 7 ? 620 : 90) : 62, i + 1) : 0; }
function arrive() { const n = $('.n', home); n.classList.add('busy'); late.slice().reverse().forEach((h, i) => setTimeout(() => { h.hidden = false; h.at = Date.now(); changed(); if (i === late.length - 1) n.classList.remove('busy'); }, 700 + i * 800)); }
drawLen(); drawEar(false); drawHome(); typeahead(); drawFind(); document.body.classList.remove('finding'); find.inert = !wide();
if (wide() && still.matches) { input._demo = true; setText(DEMO, true); }
let begun = false; const begin = () => { if (begun) return; begun = true; if (late.length) arrive(); else if (wide() && !still.matches) intro = setTimeout(type, 650); };
addEventListener('pointerdown', () => { if (intro) { stopIntro(); if (!input.value) setText('', true); } }, true);
// A list only scrolls once it has been touched on purpose, so the page around the frame always scrolls past it.
const live = (on) => document.body.classList.toggle('live', on); addEventListener('click', () => live(true)); addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches(':focus-visible')) live(true); }); document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') live(false); });
new IntersectionObserver((es) => { const r = es[es.length - 1].intersectionRatio; if (r > 0.35) begin(); if (r < 0.6) live(false); }, { threshold: [0, 0.35, 0.6, 1] }).observe(document.body);
wideQ.addEventListener('change', () => { if (reader.id !== null) reader.close(); find.inert = !wide(); home.inert = false; document.body.classList.remove('finding'); fit(); }); addEventListener('resize', fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
// ---------- a page around this frame may tell the story: a scene, and how far through it is. Every scene can be scrubbed both ways. ----------
const HUNT = 'lease from priya', LETTER = { to: 'Priya', subject: 'Thursday at the flat', text: 'Hi Priya,\n\nThursday at 3 is good. I will bring the signed lease, the original, not a scan. Could you ask about the lift for the 28th?\n\nIra' };
let scene = null, st = 0, snap = null; const dawn = windowStart('SINCE_YESTERDAY', 0, Date.now()); const gone = new Set(), span01 = (a, b, t) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** which kinds of mail have been dealt with: exactly these are archived, whichever way the story is going */
const cleared = (cats) => { const w = new Set(cats), k = [...w].sort().join(); if (snap && snap.k === k) return false; if (!snap) snap = { h: mail.all.map((h) => [h, h.box, h.seen, h.flagged, h.snoozed]) }; snap.k = k; snap.h.forEach(([h, box]) => { h.box = box === 'INBOX' && w.has(h.category) && h.acc === 1 && h.at >= dawn ? 'ARCHIVE' : box; }); return true; };
const restore = () => { if (snap) snap.h.forEach(([h, box, seen, flagged, snoozed]) => Object.assign(h, { box, seen, flagged, snoozed })); if (snap) snap.k = null; };
const LAST = ['promotions', 'social', 'updates', 'tickets', 'shipping', 'events', 'receipts', 'security', 'finance', 'travel', 'otp', 'people', 'replies'];
const tabOf = (cat) => { S.tab = cat ? 'cat:' + cat : null; };
const SCENES = {
  inbox: { on() { tabOf(null); } },
  find: { on() { tabOf(null); openFind(true); }, at(t) { const q = HUNT.slice(0, Math.round(span01(.1, .62, t) * HUNT.length)); if (S.text !== q) setText(q, true); } },
  short: { on() { tabOf('people'); S.tldr = false; }, at(t) { setLen(t > .42); } },
  sweep: {
    on() { tabOf('newsletters'); },
    at(t) { const done = t > .7, l = homeList, want = done ? 0 : t < .14 ? 0 : t < .5 ? 1 + Math.round(span01(.14, .46, t) * 5) : -1; if (cleared(done ? ['newsletters'] : [])) { if (done) { l.set(Sel()); this.n = 0; } changed(); if (done) bar(`<p>Archived · ${countPhrase(62, 'message')}</p><button type="button">Undo</button>`, 6000, () => { cleared([]); changed(); bars.classList.remove('up'); }); else bars.classList.remove('up'); } if (this.n === want) return; this.n = want; l.set(!want ? Sel() : want < 0 ? Sel(l.q) : Sel(null, new Set(l.items.slice(0, want).map((h) => h.id)))); },
  },
  write: { on() { tabOf('people'); cleared(['newsletters']); }, at(t) { const k = span01(.12, .6, t), sent = t > .72; if (t < .05) { pen.close(); pen.unsend(); return; } if (sent) { if (!pen.el.hidden || !this.sent) pen.send(LETTER, true); } else { if (this.sent) pen.unsend(); const n = Math.round(k * LETTER.text.length); if (this.k !== n || pen.el.hidden) pen.open({ ...LETTER, text: LETTER.text.slice(0, n) }); this.k = n; } this.sent = sent; } },
  quiet: { on() { }, at(t) { const n = Math.round(span01(.06, .8, t) * LAST.length), next = LAST[n]; if (cleared(['newsletters', ...LAST.slice(0, n)])) { tabOf(next || null); changed(); } } },
};
const clean = () => { closeSheet(true); closeMenu(); if (reader.id !== null) { reader.id = null; reader.el.hidden = true; home.inert = find.inert = false; } pen.close(); pen.unsend(); bars.classList.remove('up'); homeList.set(Sel()); findList.set(Sel()); help = false; S.tldr = true; S.win = 'SINCE_YESTERDAY'; S.accounts = new Set([1]); if (S.text) setText('', true); document.body.classList.remove('finding', 'knows'); home.inert = false; find.inert = !wide(); homeList.box.scrollTop = 0; restore(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); };
window.onset = (o) => {
  if (typeof o.q === 'string') { stopIntro(); openFind(true); setText(o.q, true); }
  if (o.scene && SCENES[o.scene]) { const s = SCENES[o.scene]; if (scene !== o.scene || o.fresh) { if (!begun) { begun = true; late.forEach((h) => { h.hidden = false; }); } stopIntro(); document.body.classList.add('staged'); live(false); scene = o.scene; clean(); snap = snap && { h: snap.h }; if (snap) snap.k = null; if (o.scene !== 'write' && o.scene !== 'quiet') cleared([]); s.n = s.k = s.sent = undefined; s.on(); if (o.scene === 'quiet') cleared(['newsletters']); drawLen(); changed(); } st = o.t || 0; if (s.at) s.at(st); }
  if (o.hand && o.hand.length) { live(true); let e = document.elementFromPoint(...o.hand); e = e && (e.closest('button,input,textarea') || e); if (e) { if (/INPUT|TEXTAREA/.test(e.tagName)) e.focus(); else e.click(); } }
};
