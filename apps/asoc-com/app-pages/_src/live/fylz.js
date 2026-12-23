// Fylz: the app's workspace over a folder held in memory. Screens follow ui/FylzV1App.kt, BrowserItems.kt, BrowserViews.kt,
// QuickPreviewCard.kt, PreviewPane.kt, OperationHistoryDialog.kt and FileHistoryOverlay.kt. Rules live in fylz-core.js.
import * as C from './fylz-core.js';
import * as V from './fylz-viewer.js';
import { ic } from './fylz-icons.js';
import { mountFile, thumbUrl, pdfThumb } from './fylz-preview.js';
import { moreThumb, readWords, readTones, known, script } from './fylz-more.js';
import { understand, keeps, snippet, KINDS, COLORS } from './fylz-search.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], el = V.el, H = document.documentElement, B = document.body;
const RM = matchMedia('(prefers-reduced-motion:reduce)'), DK = matchMedia('(prefers-color-scheme:dark)'), wide = () => innerWidth >= 900, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const when = (t, o = { dateStyle: 'short', timeStyle: 'short' }) => new Date(t).toLocaleString([], o), day = (t) => new Date(t).toLocaleDateString([], { dateStyle: 'short' });
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const btn = (label, cls, fn, icon) => { const b = html(`<button type="button" class="${cls}">${icon ? ic(icon, cls === 'ib' ? 24 : 20) : ''}<span>${esc(label)}</span></button>`); if (cls.startsWith('ib')) { b.lastChild.remove(); b.setAttribute('aria-label', label); } b.onclick = fn; return b; };

/* the folder */
const root = new C.Node('sdcard', { dir: true }); root.root = true;
const unb64 = (b64) => { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
const ago = (d) => { const m = /^([md])(\d+)(?::(\d+))?T(.+)$/.exec(d); if (!m) return Date.parse(d); const t = new Date(), [h, k] = m[4].split(':'); if (m[1] === 'm') t.setMonth(t.getMonth() - m[2], +m[3]); else t.setDate(t.getDate() - m[2]); t.setHours(h, k, 0, 0); return +t; };
const later = new Map();
for (const [path, date, b64] of window.FYLZ || []) { let d = root; const p = path.split('/'), name = p.pop(), at = ago(date); for (const x of p) { d = d.find(x) || d.add(new C.Node(x, { dir: true, mtime: at })); d.mtime = Math.max(d.mtime, at); } const heavy = typeof b64 === 'number', n = d.add(new C.Node(name, { blob: new Blob(heavy ? [] : [unb64(b64)], { type: C.mimeOf(name) }), mtime: at })); if (heavy) { n.wait = b64; later.set(path, n); } if (window.FYLZ_ART && window.FYLZ_ART[name]) n.poster = window.FYLZ_ART[name]; }
/* the heavier samples follow in a second script, once the first screen is up */
let bigP = null; const loadBig = () => bigP || (bigP = (window.FYLZ_BIG ? Promise.resolve() : script('big.js')).then(() => { for (const [path, a, b] of window.FYLZ_BIG || []) { const n = later.get(path); if (!n) continue; n.blob = new Blob([unb64(a)], { type: C.mimeOf(n.name) }); if (b) n.alt = new Blob([unb64(b)], { type: 'video/webm' }); n.wait = undefined; n.rev++; } later.clear(); window.FYLZ_BIG = null; if ($('.list')) list(); }, () => { bigP = null; }));
const journal = new C.Journal(), bin = new C.Bin(journal), history = new C.History(true), DL = root.find('Downloads'), DOC = root.find('Documents');
const PLACES = [['Downloads', DL], ['Documents', DOC], ['Recycle bin', 'bin'], ['Storage & recovery', 'recovery'], ['Settings', 'settings']];
const first = { view: 'GRID', sort: { field: 'NAME', desc: false, foldersFirst: true } }, views = new Map(); let shared = first, perFolder = true, theme = 'SYSTEM';
const S = { place: 0, dir: DL, selecting: false, sel: new Set(), focus: null, q: '', deep: true, shelf: false, clip: null, batch: null, tip: null, nest: [] };
const viewOf = () => (perFolder ? views.get(S.dir.uri) || shared : shared), setView = (v) => { if (perFolder) views.set(S.dir.uri, v); else shared = v; };
let U = understand(''); const scope = () => (S.deep ? [...S.dir.walk()].map((x) => x[0]) : S.dir.kids);
const ask = () => { U = understand(S.q, { nodes: scope() }); if (U.reads || U.sees) learn(); };
/* words and colors are read from the files themselves, the first time a search needs them */
let learning = 0; async function learn() { const me = ++learning; await loadBig(); let n = 0; for (const x of scope()) { if (me !== learning) return; if (x.dir || (U.sees && x.wait)) continue; const k = known(x), t0 = k.words, t1 = k.tones; if (U.reads) await readWords(x); if (U.sees) await readTones(x); if ((t0 !== k.words || t1 !== k.tones) && ++n % 6 === 0) { list(); await new Promise((r) => setTimeout(r)); } } if (me === learning && $('.list')) { list(); if (window.tell) window.tell({ found: entries().filter((x) => !x.dir).length, q: S.q }); } }
const entries = () => { const on = S.q.trim(), all = on && S.deep ? scope() : S.dir.kids; return C.sortEntries(on ? all.filter((n) => (n.dir ? U.parts.length && U.parts.every((p) => /any|name|kind|app/.test(p.key)) : true) && keeps(U, n, known(n))) : all, on && U.sort ? U.sort : viewOf().sort); }, chosen = () => entries().filter((n) => S.sel.has(n));

/* toast, places, the helper line */
let tt; const toast = (m) => { const t = $('.toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); };
const TINT = [['--pc', '--terc'], ['--secc', '--pc'], ['--terc', '--secc']];
function wheel() {
  const w = $('.wheel'); if (!w.children.length) PLACES.forEach(([n], i) => { const b = html(`<button type="button">${esc(n)}</button>`); b.onclick = () => go(i); w.append(b); });
  [...w.children].forEach((b, i) => { const d = Math.abs(i - S.place); b.style.transform = `translateY(calc(-50% + ${(i - S.place) * 46}px)) scale(${d ? 1 - .04 * Math.min(d, 3) : 1.12})`; b.style.opacity = [1, .82, .72, .65][Math.min(d, 3)]; if (d) b.removeAttribute('aria-current'); else b.setAttribute('aria-current', 'page'); });
  for (const [c, i] of [['a', S.place - 1], ['b', S.place + 1]]) { const p = $('.peek.' + c), on = i >= 0 && i < PLACES.length; p.classList.toggle('on', on); if (on) { const [x, y] = TINT[i % 3]; p.style.background = `linear-gradient(100deg,var(${x}),var(${y}))`; } }
}
$('.wheel').onkeydown = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = Math.min(PLACES.length - 1, Math.max(0, S.place + d)); if (i !== S.place) go(i); $('.wheel').children[i].focus(); };
function helper() {
  const t = $('.try'); t.replaceChildren(); const add = (l, f) => { const b = html(`<button type="button"><span>${l}</span></button>`); b.onclick = f; t.append(b); };
  if (S.tip) add(...S.tip); else if (typeof PLACES[S.place][1] === 'string') add('Back to the files', () => go(0)); else add('Rename the photos', tryRename); add('Find the red photos', () => find('the red photos')); add('Open your own file', () => $('input[type=file]').click());
}
const busy = () => { B.classList.toggle('busy', S.selecting || !!S.batch || !!$('.scrim') || !!S.clip); };
const room = (on) => { B.classList.toggle('room', on); if (on && !wide()) $('.wheel [aria-current]').focus({ preventScroll: true }); };
function go(i, dir) {
  const from = S.place, d = PLACES[i][1]; S.place = i; S.selecting = false; S.sel.clear(); S.q = ''; S.batch = null; if (!S.keep) S.tip = null; S.keep = false; if (!wide()) S.focus = null; if (d instanceof C.Node) S.dir = dir || d; wheel(); pane(); const p = $('.pane'); if (from !== i && !RM.matches && p.animate) p.animate([{ transform: `translateY(${(i > from ? 1 : -1) * p.clientHeight / 6}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' });
}

/* panes */
let prev = null; const menuB = () => { const b = btn('Places', 'ib menuB', () => room(!B.classList.contains('room')), 'menu'); return b; };
function pane() {
  closeMenu(); if (prev) { prev.off(); prev = null; } $$('.scrim,.bat').forEach((x) => x.remove()); cells.clear(); const p = $('.pane'), d = PLACES[S.place][1]; p.className = 'pane'; p.replaceChildren(el('div', { class: 'top' }));
  if (typeof d === 'string') { $('.top', p).append(menuB(), el('h1', { text: '' })); const r = el('div', { class: 'rm' }); p.append(r); ({ bin: binPane, recovery: recoveryPane, settings: settingsPane })[d](r); } else {
    p.append(html('<div class="work"><section class="files" aria-label="Files"><div class="find"></div><div class="chips" hidden></div><p class="crumb el"></p><div class="list"></div></section></div>'), html('<div class="bar" hidden></div>'));
    const f = $('.find', p), up = btn('Parent folder', 'ib', () => openDir(S.dir.parent), 'back'); up.classList.add('up'); const lab = html(`<label>${ic('search', 22)}<input type="text" placeholder="Search this location" aria-label="Search this location" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>`), inp = $('input', lab); inp.value = S.q; inp.oninput = () => { S.q = inp.value; ask(); chips(); list(); }; const tn = btn('Filters', 'ib', () => { S.shelf = !S.shelf; chips(); }, 'tune'); tn.classList.add('tn'); f.append(up, lab, tn); gestures($('.list', p)); draw(); if (wide()) dock(); }
  helper(); busy();
}
function draw() { top(); chips(); $('.crumb').textContent = trail().join(' / '); $('.up').disabled = S.dir.parent === root; list(); bar(); busy(); }
const trail = () => { const o = []; for (let n = S.dir; n !== root; n = n.parent) o.unshift(n.name); return o; };
function top() {
  const t = $('.top'); t.replaceChildren();
  if (S.selecting) { const all = entries(), n = chosen().length, full = all.length && n === all.length; const b = el('b', { text: n === 0 ? 'Select Items' : n === 1 ? '1 Item' : n + ' Items' }), done = btn('Done selecting', 'ib', endSelect, 'check'); done.style.cssText = 'background:var(--pri);color:var(--onpri)'; t.append(btn(full ? 'Deselect All' : 'Select All', 'tb', () => { S.sel = new Set(full ? [] : all); picked(); }), b, done); } else { const m = btn('Menu', 'ib', openMenu, 'more'); m.setAttribute('aria-haspopup', 'menu'); t.append(menuB(), el('h1', { class: 'el', text: S.dir.name }), m); }
}
/* what the sentence was taken to mean, each part removable; and a shelf to build one by touch */
const setQ = (q) => { S.q = q; const i = $('.find input'); if (i) i.value = q; ask(); chips(); list(); };
const dropPart = (p) => setQ((S.q.slice(0, p.from) + ' ' + S.q.slice(p.to)).replace(/\s+/g, ' ').replace(/^(\s|and |or |the |from |in |on )+|( and| or| the| from| in| on| that)+\s*$/g, '').trim());
const swatch = (c) => `<i class="sw2" style="background:${COLORS.find((x) => x[0] === c)[1]}"></i>`;
function chips() {
  const c = $('.chips'), on = !!S.q.trim(), tn = $('.tn'); if (!c) return; if (tn) tn.setAttribute('aria-expanded', S.shelf); c.hidden = !on && !S.shelf; if (c.hidden) return; const y = $('.shelf', c), keep = y && y.scrollLeft; c.replaceChildren();
  if (on) { const r = el('div', { class: 'parts' }); for (const p of U.parts) { const b = html(`<button type="button" class="part" aria-label="Remove ${esc(p.label)}">${p.color ? swatch(p.color) : p.icon ? ic(p.icon, 18) : ''}<span>${esc(p.label)}</span>${ic('close', 16)}</button>`); b.onclick = () => dropPart(p); r.append(b); } const d = html(`<button type="button" class="deep" aria-pressed="${S.deep}">${S.deep ? 'Everything below' : 'This folder'}</button>`); d.onclick = () => { S.deep = !S.deep; ask(); chips(); list(); }; r.append(d); c.append(r); }
  if (S.shelf) { const s = el('div', { class: 'shelf', role: 'group', 'aria-label': 'Filters' }), has = (f) => U.parts.find(f), put = (label, inner, p, words) => { const b = html(`<button type="button" aria-pressed="${!!p}" aria-label="${label}">${inner}</button>`); b.onclick = () => (p ? dropPart(p) : setQ((S.q + ' ' + words).trim())); s.append(b); };
    for (const [k] of COLORS) put(cap(k), swatch(k), has((p) => p.color === k), k); for (const k of KINDS) put(k.label, ic(k.icon, 20) + `<span>${k.label.replace(' and pictures', '').replace('Notes and text', 'Notes')}</span>`, has((p) => p.key === 'kind' && p.label === k.label), k.say); for (const t of ['this week', 'last month', 'older than a year']) put(cap(t), `<span>${cap(t)}</span>`, has((p) => p.key === 'date' && S.q.slice(p.from, p.to).toLowerCase() === t), t); for (const t of ['big', 'small', 'newest']) put(cap(t), `<span>${cap(t)}</span>`, has((p) => S.q.slice(p.from, p.to).toLowerCase() === t), t); c.append(s); if (keep) s.scrollLeft = keep; }
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const openDir = (d) => { S.dir = d; S.q = ''; S.sel.clear(); S.selecting = false; S.place = trail()[0] === 'Documents' ? 1 : 0; wheel(); $('.find input').value = ''; draw(); $('.list').scrollTop = 0; };

/* one item, in the four levels of detail */
const cells = new Map();
const FRONT = 'M0.819788 10.7597C0.377473 4.9543 4.96868 0 10.7909 0H52.5597C55.9518 0 59.1127 1.71958 60.9554 4.5675L66.0446 12.4325C67.8873 15.2804 71.0482 17 74.4403 17H128.295C134.086 17 138.666 21.903 138.272 27.6802L133.635 95.68C133.278 100.927 128.917 105 123.659 105H17.2671C12.0389 105 7.69316 100.973 7.29598 95.76L0.819788 10.7597Z';
const PAGE = { PLAIN: ['#7C8798', '#4E5768'], PHOTOS: ['#F0657A', '#B03A5B'], VIDEOS: ['#3B4BA8', '#1F2A5C'], DOCUMENTS: ['#5B8DEF', '#3659B8'], AUDIO: ['#3FBF7F', '#1F7F55'], APKS: ['#E8A93C', '#B8741F'] };
const extName = (n) => (n.ext.toUpperCase().slice(0, 5) || 'FILE');
B.append(html(`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(PAGE).map(([k, [a, b]]) => `<linearGradient id="g${k}" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}<clipPath id="fp"><path transform="translate(0 19.0029)" d="${FRONT}"/></clipPath><clipPath id="cc"><rect width="74.7157" height="83.0174"/></clipPath><filter id="bl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter></defs></svg>`));
function folderIcon(n) { // ui/FolderIcon.kt and ui/places/FolderIconSpec.kt
  const c = n.kids.filter((k) => !k.dir).sort((a, b) => b.mtime - a.mtime).slice(0, 3), one = c.length <= 1, [ox, oy] = one && H.dataset.theme === 'dark' ? [4, 33.3379] : [28, 19.3379];
  const rest = { A: [ox, oy, -15], B: [ox + 9, oy + 2, -3], C: [ox + 46, oy + 4, 10] }, dl = one ? { A: [-3, -10, -3] } : { A: [-6, -12, -6], B: [2, -8, 6], C: [8, -6, 8] }, sl = ['C', 'B', 'A'].slice(3 - c.length), T = (p) => `translate(${p[0]}px,${p[1]}px) rotate(${p[2]}deg)`;
  const layer = [...c].reverse().map((k, i) => { const r = rest[sl[i]], d = dl[sl[i]]; return `<g class="k" style="--a:${T(r)};--b:${T(r.map((v, j) => v + d[j]))}"><g clip-path="url(#cc)">${k.poster || (k.kind === 'IMAGE' && !k.wait && /^(jpe?g|png|gif|webp|svg|bmp)$/i.test(k.ext)) ? `<rect width="75" height="83" fill="#888"/><image href="${k.poster || thumbUrl(k)}" width="74.7" height="83" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="75" height="83" fill="url(#g${C.category(k) || 'DOCUMENTS'})"/><text x="8" y="28" fill="#fff" font-size="21" font-weight="700">${esc(extName(k))}</text>`}</g></g>`; }).join('');
  return `<svg viewBox="0 0 139 124" aria-hidden="true"><rect x="9" y="11" width="122" height="113" rx="10" fill="var(--fb)"/>${layer}<g clip-path="url(#fp)"><g filter="url(#bl)">${layer}</g></g><g transform="translate(0 19.0029)"><path d="${FRONT}" fill="var(--ff)" stroke="var(--fs)"/><path d="M13 91h114M14 96h112" stroke="var(--fl)" stroke-width="2"/></g></svg>`;
}
const ICON = { IMAGE: 'image', VIDEO: 'movie', AUDIO: 'audio', PDF: 'pdf', ARCHIVE: 'archive', MARKDOWN: 'description', TEXT: 'text' };
function thumb(n, view) {
  const t = el('span', { class: 'th' }), plain = view === 'LIST'; if (n.dir) { t.classList.add('d'); t.innerHTML = folderIcon(n); return t; }
  const c = C.category(n) || 'PLAIN', face = () => (plain ? html(ic(ICON[n.kind] || 'file', 31)) : page(n, c)), odd = /^(psd|psb|tiff?|heic|heif|dng|cr2|cr3|nef|arw|orf|rw2|raf)$/i.test(n.ext), pic = (src) => { const im = el('img', { src, alt: '', draggable: 'false', decoding: 'async' }); im.onerror = () => im.replaceWith(face()); return im; };
  if (n.poster && !plain) t.append(pic(n.poster)); else if (n.kind === 'IMAGE' && !odd && !n.wait) t.append(pic(thumbUrl(n))); else { t.append(face()); if (!plain && !n.wait) { const swap = (cv) => { if (cv) t.replaceChildren(cv, ...$$('.mk', t)); }; if (n.kind === 'PDF') { const cv = document.createElement('canvas'); pdfThumb(n, cv).then((ok) => ok && swap(cv)); } else moreThumb(n).then(swap); } }
  if (!plain) t.classList.add('rich'); return t;
}
const page = (n, c) => { const p = el('span', { class: 'page', text: extName(n) }); p.style.background = `linear-gradient(135deg,${PAGE[c]})`; return p; };
const kindLabel = (n) => { const e = n.name.includes('.') ? n.name.slice(n.name.lastIndexOf('.') + 1).toUpperCase() : ''; return n.dir ? 'Folder' : e && e.length <= 6 ? e + ' file' : n.kind[0] + n.kind.slice(1).toLowerCase(); }, count = (n) => (n.kids.length === 1 ? '1 item' : n.kids.length + ' items');
function cell(n, view, over, snip = '') {
  const sig = [view, n.uri, n.rev, n.mtime, over, snip, n.wait, n.dir && n.kids.map((k) => k.uri + k.rev).join(), H.dataset.theme].join('|'), had = cells.get(n); if (had && had.sig === sig) return had;
  const size = n.dir ? null : C.bytes(n.size), sub = view === 'DETAILS' ? [[kindLabel(n), n.dir ? count(n) : size].join(' · '), 'Modified ' + when(n.mtime, { dateStyle: 'medium', timeStyle: 'short' })] : view === 'LIST' ? [[day(n.mtime), size].filter(Boolean).join(' · ')] : [day(n.mtime), n.dir ? count(n) : size]; if (snip) sub.unshift(snip);
  const b = html(`<button type="button" class="it"><span class="tx"><span class="nm">${esc(n.name)}</span></span></button>`), tx = b.firstChild, nm = tx.firstChild; b.setAttribute('aria-label', n.dir ? 'Folder ' + n.name : n.name); b.prepend(thumb(n, view)); $('.th', b).append(html(`<span class="mk">${ic('check', 16)}</span>`)); if (over) tx.prepend(el('span', { class: 'v sm el', text: over }));
  const subs = sub.map((s) => { const x = el('span', { class: 'v sm el', text: s }); tx.append(x); return x; }); b.node = n; const c = { sig, b, nm, subs, sub }; cells.set(n, c); return c;
}
function list() {
  const L = $('.list'); if (!L) return; const on = S.q.trim(), E = entries(), y = L.scrollTop, snips = on && U.reads ? new Map(E.map((n) => [n, snippet(U, n, known(n))])) : null, v = snips && [...snips.values()].some(Boolean) ? 'LIST' : viewOf().view; L.className = 'list' + (v === 'GRID' ? ' grid' : v === 'SMALL_GRID' ? ' grid sg' : v === 'DETAILS' ? ' det' : '');
  const over = S.q.trim() && S.deep ? new Map([...S.dir.walk()].map(([n, b]) => [n, b])) : null; const out = E.map((n) => { const c = cell(n, v, over ? over.get(n) || '' : '', snips ? snips.get(n) : ''); mark(n, c); return c.b; });
  L.replaceChildren(...out, el('p', E.length ? { class: 'foot', text: E.length === 1 ? '1 item' : E.length + ' items' } : { class: 'none', text: S.q.trim() ? 'No matches.' : 'This folder is empty' })); L.scrollTop = y; $('.files').classList.toggle('selecting', S.selecting);
}
const mark = (n, c) => { if (S.selecting) c.b.setAttribute('aria-pressed', S.sel.has(n)); else c.b.removeAttribute('aria-pressed'); c.b.classList.toggle('cutting', !!(S.clip && S.clip.cut && S.clip.items.includes(n))); };
const picked = () => { for (const [n, c] of cells) mark(n, c); $('.files').classList.toggle('selecting', S.selecting); top(); bar(); busy(); if (prev) prev.sel(); };
const endSelect = () => { S.sel.clear(); S.selecting = false; picked(); };

/* taps, long presses and the pinch: browse/TapPolicy.kt and pinchToChangeDetail */
function gestures(L) {
  let tm = 0, held = false, sx = 0, sy = 0, spread = 0, rest = 0; const node = (e) => { const b = e.target.closest('.it'); return b && b.node; }, act = (g, n) => { switch (C.tapAction(g, S.selecting, n.dir)) { case 'OPEN': return openDir(n); case 'QUICK_PREVIEW': return peek(n); case 'PREVIEW_AND_SELECT': S.selecting = true; S.sel.add(n); picked(); return peek(n); case 'TOGGLE_SELECT': S.sel.has(n) ? S.sel.delete(n) : S.sel.add(n); return picked(); default: S.selecting = true; S.sel.add(n); return picked(); } };
  L.addEventListener('pointerdown', (e) => { const n = node(e); held = false; clearTimeout(tm); if (!n || e.button || S.batch) return; sx = e.clientX; sy = e.clientY; tm = setTimeout(() => { held = true; if (navigator.vibrate) try { navigator.vibrate(12); } catch (x) {} act('LONG', n); }, 450); });
  L.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 9) clearTimeout(tm); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) L.addEventListener(x, () => clearTimeout(tm));
  L.addEventListener('contextmenu', (e) => { if (node(e)) e.preventDefault(); }); L.addEventListener('click', (e) => { const n = node(e); if (!n || S.batch) return; if (held) { held = false; return; } act('TAP', n); });
  L.addEventListener('touchmove', (e) => { if (e.touches.length < 2) { spread = rest = 0; return; } clearTimeout(tm); const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (spread >= 24 && d >= 24) { const s = C.stepPinch(rest, d / spread); rest = s.residual; if (s.steps) { const v = viewOf(), m = C.stepped(v.view, -s.steps); if (m !== v.view) { setView({ ...v, view: m }); list(); } } } spread = d; }, { passive: true }); L.addEventListener('touchend', () => { spread = rest = 0; });
}
const peek = (n) => { S.focus = n; S.nest = []; if (wide()) dock(); else quick(); };

/* the preview: a docked pane on wide windows, a card over the list on narrow ones */
function open(host, close) { if (prev) prev.off(); const want = S.focus; if (want.wait) { prev = null; host.replaceChildren(html(`<div class="mid"><p>Opening ${esc(want.name)}</p></div>`)); loadBig().then(() => { if (S.focus === want && host.isConnected) { if (want.wait) host.replaceChildren(html('<div class="mid"><p>This sample could not be loaded here.</p></div>')); else open(host, close); } }); return; } prev = mountFile(host, { name: S.focus.name, node: S.focus, src: new V.BlobSource(S.focus.blob, S.focus.name, { mimeHint: S.focus.mime, lastModified: S.focus.mtime }) }, { close, isSel: (n) => S.sel.has(n), toggle: (n) => { S.selecting = true; S.sel.has(n) ? S.sel.delete(n) : S.sel.add(n); picked(); }, toast, spin: S.spin, play: S.play, seen, save: async (n, text) => { await history.capture(n, 'BEFORE_WRITE'); n.blob = new Blob([text], { type: n.mime }); n.rev++; n.mtime = C.now(); list(); toast('Saved'); if (history.set.enabled) { S.tip = ['See the saved version', () => { goto(3); historyDialog(); }]; helper(); } } }); S.spin = S.play = false; }
const seen = (cur, info, k) => { if (window.tell) window.tell({ opened: { name: cur.name, size: cur.src.size, ext: C.compoundExt(cur.name), real: k.ext, label: C.describe(cur.name, info.detected || '', null)[1], mine: !!(cur.node && cur.node.mine) } }); };
function dock() {
  let d = $('.dock'); if (!d) { d = el('aside', { class: 'prev dock', 'aria-label': 'Preview' }); $('.work').append(d); } if (S.focus && !S.focus.live) S.focus = null; if (S.focus) open(d, () => { S.focus = null; if (prev) prev.off(); prev = null; dock(); }); else d.replaceChildren(html(`<div class="mid">${ic('description', 38)}<p>Select a file to preview</p></div>`));
}
function quick() {
  $$('.scrim').forEach((x) => x.remove()); const s = el('div', { class: 'scrim' }), q = el('section', { class: 'prev quick', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Preview' }), shut = () => { if (prev) prev.off(); prev = null; s.remove(); const c = cells.get(S.focus); S.focus = null; busy(); if (c) c.b.focus({ preventScroll: true }); }; s.append(q); s.onclick = (e) => { if (e.target === s) shut(); }; s.shut = shut; $('.card').append(s); open(q, shut); busy();
  let y0 = null; q.addEventListener('pointerdown', (e) => { if (e.target.closest('.ph') && !e.target.closest('button')) y0 = e.clientY; }); q.addEventListener('pointermove', (e) => { if (y0 !== null && e.clientY - y0 > 90) { y0 = null; shut(); } }); for (const x of ['pointerup', 'pointercancel']) q.addEventListener(x, () => { y0 = null; });
}
const goto = (i) => { S.keep = false; go(i); room(false); };

/* the bars at the foot */
function bar() {
  const b = $('.bar'); if (!b) return; const E = chosen(), n = E.length; b.hidden = !!S.batch || (!n && !S.clip); if (b.hidden) return; b.replaceChildren();
  if (!n) { b.append(el('span', { class: 'el', text: (S.clip.cut ? 'Cut: ' : 'Copied: ') + C.clipLabel(S.clip) }), btn('Paste here', 'tb', pasteHere, 'paste'), btn('Clear', 'tb', () => { S.clip = null; bar(); picked(); })); return; }
  const clip = (cut) => { S.clip = { cut, items: E }; const l = C.clipLabel(S.clip); endSelect(); toast(cut ? `Cut ${l}` : `Copied ${l}`); }, ren = btn('Rename', 'tb', () => nameDialog(E[0]), 'edit'); ren.disabled = n !== 1; const go2 = btn('Batch rename', 'tb', openBatch, 'text');
  b.append(...(wide() ? [el('span', { text: `${n} selected` })] : []), btn('Cut', 'tb', () => clip(true), 'cut'), btn('Copy', 'tb', () => clip(false), 'copy'), btn('Recycle', 'tb', recycle, 'trash'), ren, go2, btn('Clear', 'tb', endSelect)); if (!wide() && n > 1) requestAnimationFrame(() => { b.scrollLeft = 9999; }); else b.scrollLeft = 0;
}
const pasteHere = () => { const r = C.paste(S.clip, S.dir, journal); if (r.landed && S.clip.cut) S.clip = null; toast(r.message); draw(); };
const recycle = () => { const E = chosen(); if (E.includes(S.focus)) { S.focus = null; if (wide()) { if (prev) prev.off(); prev = null; dock(); } } for (const n of E) bin.recycle(n); toast('Moved to Recycle Bin'); S.sel.clear(); S.tip = ['Open the recycle bin', () => goto(2)]; flip(() => { list(); picked(); }); helper(); };
const flip = (f) => { const old = new Map(); if (!RM.matches) for (const [n, c] of cells) if (c.b.isConnected) old.set(n, c.b.getBoundingClientRect()); f(); const box = $('.list').getBoundingClientRect(); for (const [n, c] of cells) { const a = old.get(n), z = a && c.b.isConnected && c.b.getBoundingClientRect(); if (z && c.b.animate && (a.left !== z.left || a.top !== z.top) && (z.top < box.bottom || a.top < box.bottom)) c.b.animate([{ transform: `translate(${a.left - z.left}px,${a.top - z.top}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,0,.1,1)' }); } };

/* batch rename: BatchRenameDialog in ui/FylzV1App.kt over operations/FileTools.kt. The names changing as you type are this page's addition. */
function openBatch() {
  const n = chosen().length; if (!n) return; S.batch = { E: chosen() }; bar(); const P = $('.pane'), d = html(`<div class="dlg bat" role="dialog" aria-label="Batch rename"><h2>Batch rename ${n} items</h2><label class="fld"><span>Prefix</span><input type="text" value="File-" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label><p class="msg" aria-live="polite"></p><footer></footer></div>`), i = $('input', d), ok = btn('Rename', 'tb fill', () => apply(i.value)); $('footer', d).append(btn('Cancel', 'tb', closeBatch), ok);
  P.classList.add('renaming'); P.append(d); i.oninput = () => draft(i.value, d, ok); i.onkeydown = (e) => { if (e.key === 'Enter' && !ok.disabled) apply(i.value); }; draft(i.value, d, ok); $('.list').scrollTop = 0; if (matchMedia('(hover:hover)').matches) { i.focus({ preventScroll: true }); i.select(); } busy();
}
function draft(prefix, d, ok) {
  const E = S.batch.E, plans = C.draftPlan(E, prefix), blank = !prefix.trim(), bad = blank ? null : C.validate(plans), hit = !blank && !bad && C.collision(plans);
  for (const [n, c] of cells) { c.b.classList.remove('dr', 'bad', 'hit'); if (n === hit) c.b.classList.add('hit'); } plans.forEach((p) => { const c = cells.get(p.node); if (!c) return; c.b.classList.add('dr'); c.b.classList.toggle('bad', !!bad); c.nm.textContent = blank ? p.oldName : p.newName; c.subs.forEach((s, i) => { s.textContent = i ? '' : p.oldName; }); });
  $('.msg', d).textContent = bad || (hit ? `A different item named ${hit.name} already exists.` : ''); ok.disabled = blank || !!bad;
}
const undraft = () => { for (const [, c] of cells) { c.b.classList.remove('dr', 'bad', 'hit'); c.nm.textContent = c.b.node.name; c.subs.forEach((s, i) => { s.textContent = c.sub[i]; }); } const P = $('.pane'); P.classList.remove('renaming'); $$('.bat').forEach((x) => x.remove()); S.batch = null; };
const closeBatch = () => { undraft(); bar(); busy(); };
function apply(prefix) {
  const E = S.batch.E; try { const plans = C.planBatchRename(E, prefix); C.executeBatchRename(plans, journal); flip(() => { undraft(); S.sel.clear(); S.selecting = false; list(); picked(); const L = $('.list'), c = cells.get(E[0]); L.scrollTop = Math.max(0, c.b.offsetTop - 12); }); for (const n of E) { const b = cells.get(n).b; b.classList.add('fresh'); setTimeout(() => b.classList.remove('fresh'), 1700); } if (S.focus && wide()) dock(); S.tip = ['See the record', () => { goto(3); journalDialog(); }]; helper(); } catch (e) { closeBatch(); toast(e.message || 'Batch rename failed'); }
}
function tryRename() { room(false); $$('.scrim').forEach((x) => x.shut && x.shut()); if (S.place !== 0 || S.dir !== DL) go(0); if (S.q) { S.q = ''; $('.find input').value = ''; } if (S.batch) return; S.selecting = true; S.sel = new Set(DL.kids.filter((n) => /^jpe?g$/i.test(n.ext) && !/^Trip-/.test(n.name))); draw(); openBatch(); }

/* menu */
const closeMenu = () => $$('.menu,.back').forEach((x) => x.remove());
function openMenu() {
  if ($('.menu')) return closeMenu(); const m = el('div', { class: 'menu', role: 'menu' }), back = el('div', { class: 'back' }); back.onclick = closeMenu; const v = viewOf(), add = (l, f, icon, dis, sub) => { const b = html(`<button type="button" role="menuitem">${icon ? ic(icon) : '<i></i>'}<span>${esc(l)}${sub ? `<small>${sub}</small>` : ''}</span></button>`); b.disabled = !!dis; b.onclick = () => { closeMenu(); f(); }; m.append(b); }, hr = () => m.append(el('hr')), set = (x) => { setView({ ...v, ...x }); list(); };
  add('Select', () => { S.selecting = true; picked(); }, 'done', !S.dir.kids.length); add(S.clip ? 'Paste ' + C.clipLabel(S.clip) : 'Paste', pasteHere, 'paste', !S.clip); hr(); for (const r of C.RUNGS) add(C.RUNG_LABEL[r], () => set({ view: r }), v.view === r && 'check'); hr(); for (const f in C.FIELDS) add(C.FIELDS[f], () => set({ sort: C.withField(v.sort, f) }), v.sort.field === f && 'check', false, v.sort.field === f && (v.sort.desc ? 'Descending' : 'Ascending')); add('Folders first', () => set({ sort: { ...v.sort, foldersFirst: !v.sort.foldersFirst } }), v.sort.foldersFirst && 'check'); hr(); add('Remember view for each folder', () => { perFolder = !perFolder; list(); }, perFolder && 'check');
  $('.pane').append(back, m); $('button', m).focus({ preventScroll: true });
}

/* the other rooms */
function binPane(r) {
  const R = bin.records(); r.append(html(`<h2>Recycle bin</h2>`), el('p', { class: 'v', text: R.length ? `${R.length} item${R.length === 1 ? '' : 's'}. Nothing is removed automatically.` : 'Nothing here. Items are never removed automatically.' }));
  if (R.length) { const b = html('<button type="button" class="shred" aria-label="Shred all deleted files">SHRED ALL</button>'); b.onclick = () => confirmShred(R, r, b); r.append(b); }
  for (const x of R) { const d = html(`<div class="rec"><span class="face"></span><div><p class="el" style="font-size:17px">${esc(x.name)}</p></div></div>`); d.x = x; $('.face', d).append(thumb(x.node, 'GRID')); d.lastChild.append(btn('Restore', 'tb', () => { try { bin.restore(x.id); } catch (e) { toast(e.message || 'Restore failed'); } S.keep = true; go(2); }), btn('Delete permanently', 'tb', () => shred([d], () => { bin.remove(x.id); go(2); }))); r.append(d); }
}
/* LauncherCards.kt, DeletedFilesCard: one button, one question, and then they are gone */
const confirmShred = (R, r, b) => dialog('Shred all deleted files?', (d, shut) => { d.style.maxWidth = '420px'; const f = el('footer'); f.append(btn('Cancel', 'tb', shut), btn('Shred all', 'tb', () => { shut(); b.disabled = true; b.textContent = 'SHREDDING…'; shred($$('.rec', r), () => { for (const x of R) bin.remove(x.id); go(2); }); })); d.append(el('h2', { text: 'Shred all deleted files?' }), el('p', { class: 'v', style: 'margin-top:10px', text: `${R.length} file${R.length === 1 ? '' : 's'} will be permanently deleted. This cannot be undone.` }), f); });
/* the paper goes through: each row is cut into strips that drop (this page's own touch, the app only says SHREDDING) */
function shred(rows, done) {
  if (RM.matches || !rows.length || !rows[0].animate) return done(); const N = 15, box = $('.rm').getBoundingClientRect(); let k = 0;
  rows.forEach((row) => { const w = row.getBoundingClientRect(); if (w.top > box.bottom || k > 6) return; const at = k++ * 90, wrap = el('div', { class: 'strips', 'aria-hidden': 'true' }); wrap.style.cssText = `left:${row.offsetLeft}px;top:${row.offsetTop}px;width:${w.width}px;height:${w.height}px`; for (let i = 0; i < N; i++) { const c = row.cloneNode(true); c.className = 'rec strip'; c.style.clipPath = `inset(0 ${100 - (i + 1) / N * 100}% 0 ${i / N * 100}%)`; wrap.append(c); c.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(6px)', opacity: 1, offset: .16 }, { transform: `translate(${((i * 37) % 11 - 5) * 2.2}px,${150 + (i * 53) % 90}px) rotate(${((i * 29) % 13 - 6) * 1.7}deg)`, opacity: 0 }], { duration: 640 + (i * 71) % 260, delay: at + (i * 17) % 60, easing: 'cubic-bezier(.45,0,.8,.6)', fill: 'both' }); } row.style.visibility = 'hidden'; row.parentNode.append(wrap); }); if (navigator.vibrate) try { navigator.vibrate([14, 20, 14, 20, 14]); } catch (e) {} setTimeout(done, 860 + k * 90);
}
function recoveryPane(r) {
  const need = journal.list().filter((o) => o.state === 'NEEDS_ATTENTION').length, act = (t, s, f) => { const b = html(`<button type="button" class="act">${ic('history', 30)}<span><b>${t}</b><span class="v sm">${s}</span></span><span class="fab">${ic('history')}</span></button>`); b.onclick = f; r.append(b); };
  r.append(html('<h2>Storage &amp; recovery</h2>'), el('p', { class: 'v', text: 'Review file operations and restore earlier file versions.' })); if (wide()) { const c = el('div', { class: 'cols' }); for (const fill of [journalFill, historyFill]) { const d = el('section', { class: 'dlg flat' }), again = () => { d.replaceChildren(); fill(d, null, again); }; again(); c.append(d); } r.append(c); return; } act('Operation history', need ? `${need} operation${need === 1 ? '' : 's'} need attention.` : 'Review completed, failed, cancelled, and interrupted file operations.', journalDialog); act('File history', 'Configure local version retention, inspect saved versions, and perform verified restores.', historyDialog);
}
function settingsPane(r) {
  r.append(html('<h2>Settings</h2>'), html('<p class="hd">FILES</p>')); const sw = html(`<button type="button" class="opt" role="switch" aria-checked="${perFolder}"><span style="flex:1">Remember view for each folder<br><span class="v sm">Each folder keeps its own list or grid and sort order. Off uses one view everywhere.</span></span><span class="sw"></span></button>`); sw.onclick = () => { perFolder = !perFolder; sw.setAttribute('aria-checked', perFolder); }; r.append(sw, html('<p class="hd">APPEARANCE</p>'));
  const g = el('div', { role: 'radiogroup', 'aria-label': 'Appearance' }); for (const [k, l] of [['SYSTEM', 'Follow the system'], ['LIGHT', 'Light'], ['DARK', 'Dark']]) { const b = html(`<button type="button" class="opt" role="radio" aria-checked="${theme === k}"><i></i><span>${l}</span></button>`); b.onclick = () => { theme = k; paint(); $$('[role=radio]', g).forEach((x) => x.setAttribute('aria-checked', x === b)); }; g.append(b); } r.append(g);
}
function dialog(label, fill) {
  $$('.scrim').forEach((x) => x.remove()); const s = el('div', { class: 'scrim' }), d = el('section', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': label }), was = document.activeElement; s.shut = () => { s.remove(); busy(); if (was && was.isConnected) was.focus({ preventScroll: true }); }; s.onclick = (e) => { if (e.target === s) s.shut(); }; s.append(d); const again = () => { d.replaceChildren(); fill(d, s.shut, again); }; $('.card').append(s); again(); busy(); const f = $('input,footer button:last-child', d); if (f) f.focus({ preventScroll: true }); return s;
}
const nameDialog = (n) => dialog('Rename', (d, shut) => { d.style.maxWidth = '420px'; const i = html(`<label class="fld"><span>Name</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`), inp = $('input', i), save = () => { shut(); try { C.renameOne(n, inp.value); flip(() => { S.sel.clear(); S.selecting = false; list(); picked(); }); if (S.focus && wide()) dock(); } catch (e) { toast(e.message); } }, ok = btn('Save', 'tb fill', save); inp.value = n.name; inp.oninput = () => { ok.disabled = !inp.value.trim(); }; inp.onkeydown = (e) => { if (e.key === 'Enter' && !ok.disabled) save(); }; const f = el('footer'); f.append(btn('Cancel', 'tb', shut), ok); d.append(el('h2', { text: 'Rename' }), i, f); });
const journalFill = (d, shut, again) => {
  const J = journal.list(), box = el('div', { class: 'in' }); d.append(el('h2', { text: 'Operation history' }), el('p', { class: 'v sm', text: 'Copy, move, recycle, restore, delete and rename activity stored on this device.' }), box);
  if (!J.length) box.append(html(`<div class="mid">${ic('history', 36)}<h3>No recorded operations</h3><p>New file operations will appear here.</p></div>`));
  for (const o of J) { const p = C.progress(o), bad = o.state !== 'SUCCEEDED', err = [...new Set(o.items.map((i) => i.error).filter(Boolean))].join(', '), c = html(`<article class="oc${bad ? ' no' : ''}">${ic(bad ? 'warn' : 'done')}<div><h3>${C.typeLabel(o.type)} · ${o.items.length} ${o.items.length === 1 ? 'item' : 'items'}</h3><p class="el">${esc(o.items[0].name)}</p>${p === null ? '' : `<div class="pr" style="width:${p * 100}%"></div>`}<p class="v sm">${C.STATE_LABEL[o.state]} · ${when(o.updated)}</p>${err ? `<p class="v sm">${err}</p>` : ''}</div></article>`); c.append(btn('Dismiss operation record', 'ib', () => { journal.remove(o.id); again(); }, 'close')); box.append(c); }
  const f = el('footer'), cl = btn('Clear finished', 'tb', () => { journal.clearFinished(); again(); }); cl.disabled = !J.some((o) => /SUCCEEDED|FAILED|CANCELLED/.test(o.state)); f.append(cl); if (shut) f.append(btn('Done', 'tb fill', shut)); d.append(f);
};
const historyFill = (d, shut, again) => {
  const u = history.usage(), A = history.all(), box = el('div', { class: 'in' }), on = history.set.enabled, sw = html(`<button type="button" class="opt" role="switch" aria-checked="${on}"><span style="flex:1">Keep file versions<br><span class="v sm">Snapshots duplicate file contents.</span></span><span class="sw"></span></button>`); sw.onclick = () => { history.set.enabled = !on; history.prune(); toast('File history settings saved.'); again(); };
  d.append(el('h2', { text: 'File history' }), el('p', { class: 'v sm', text: 'Private, on-device snapshots created before Fylz overwrites eligible files.' }), box); box.append(sw, el('p', { class: 'sm', style: 'font-weight:500;margin:6px 0 12px', text: `${C.kib(u.total)} of ${C.kib(u.max)} · ${u.count} versions across ${u.files} files` }));
  if (!A.length) box.append(html(`<div class="mid">${ic('history', 34)}<h3>No saved versions</h3><p>${on ? 'A snapshot will be added before the next eligible overwrite.' : 'Enable file history to begin preserving eligible versions.'}</p></div>`));
  for (const v of A) { const c = html(`<article class="oc"><div><h3 class="el">${esc(v.name)}</h3><p class="v sm">${when(v.at)} · ${C.kib(v.size)} · ${v.reason.toLowerCase().replace(/_/g, ' ')}</p></div></article>`), r = btn('Restore', 'tb', async () => { toast(await history.restore(v.id, root)); again(); }, 'history'); r.disabled = !on; c.append(r, btn('Delete saved version', 'ib', () => { history.remove(v.id); again(); }, 'trash')); box.append(c); }
  const f = el('footer'), cl = btn('Clear history', 'tb', () => { toast(`Deleted ${history.clear()} saved versions.`); again(); }); cl.disabled = !A.length; f.append(cl); if (shut) f.append(btn('Done', 'tb fill', shut)); d.append(f);
};
// wide windows have room for both, so they stand side by side there instead of opening over the page
const journalDialog = () => wide() || dialog('Operation history', journalFill), historyDialog = () => wide() || dialog('File history', historyFill);

/* your own file: read here, sent nowhere */
function take(files) { if (!files || !files.length) return; if (S.batch) closeBatch(); $$('.scrim').forEach((x) => x.shut && x.shut()); if (typeof PLACES[S.place][1] === 'string') go(0); room(false); if (S.selecting) endSelect(); if (S.q) setQ(''); let one = null; for (const f of files) { const n = new C.Node(S.dir.find(f.name) ? C.uniqueName(S.dir, f.name) : f.name, { blob: f, mtime: f.lastModified || C.now() }); if (f.type) n.given = f.type; n.mine = true; S.dir.add(n); one = one || n; } list(); const c = cells.get(one); if (c) $('.list').scrollTop = Math.max(0, c.b.offsetTop - 60); peek(one); }
const pick = $('input[type=file]'); pick.setAttribute('aria-label', 'Open your own file'); pick.onchange = () => { take([...pick.files]); pick.value = ''; };
/* a dropped folder is walked, up to 400 files */
const entriesOf = async (dt) => { const it = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean); if (!it.some((e) => e.isDirectory)) return [...dt.files]; const out = [], walk = async (e) => { if (out.length >= 400) return; if (e.isFile) out.push(await new Promise((y, n) => e.file(y, n))); else { const rd = e.createReader(); for (;;) { const b = await new Promise((y, n) => rd.readEntries(y, n)); if (!b.length) break; for (const x of b) await walk(x); } } }; for (const e of it) try { await walk(e); } catch (x) {} return out; };
let over = 0; const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); addEventListener('dragenter', (e) => { if (hasFiles(e)) { e.preventDefault(); over++; B.classList.add('over'); if (window.tell) window.tell({ over: 1 }); } }); addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); }); addEventListener('dragleave', () => { if (over && !--over) { B.classList.remove('over'); if (window.tell) window.tell({ over: 0 }); } }); addEventListener('drop', async (e) => { if (!hasFiles(e)) return; e.preventDefault(); over = 0; B.classList.remove('over'); if (window.tell) window.tell({ over: 0 }); take(await entriesOf(e.dataTransfer)); });
addEventListener('paste', (e) => { const d = e.clipboardData, f = d ? [...d.files] : []; if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !f.length) return; if (f.length) { e.preventDefault(); take(f); return; } const t = d && d.getData('text/plain'); if (t && t.trim()) { e.preventDefault(); take([new File([t], 'pasted.txt', { type: 'text/plain' })]); } });

addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const s = $('.scrim'); if ($('.menu')) closeMenu(); else if (s) s.shut(); else if (S.batch) closeBatch(); else if (S.selecting) endSelect(); else room(false); });
$('.edge').onclick = () => room(false);
const paint = () => { H.dataset.theme = theme === 'SYSTEM' ? (DK.matches ? 'dark' : 'light') : theme.toLowerCase(); if (prev) prev.paint(); };
if (DK.addEventListener) DK.addEventListener('change', () => { paint(); list(); });
let w0 = wide(); addEventListener('resize', () => { if (wide() !== w0) { w0 = wide(); room(false); S.batch = null; S.selecting = false; S.sel.clear(); pane(); } });
const find = (q) => { room(false); $$('.scrim').forEach((x) => x.shut && x.shut()); if (S.batch) closeBatch(); if (S.selecting) endSelect(); if (S.place !== 0 || S.dir !== DL) { go(0, DL); } setQ(q); $('.list').scrollTop = 0; };
const INPAGE = /[?&]page/.test(location.search); if (INPAGE) { B.classList.add('inpage', 'still'); const t = /theme=(light|dark)/.exec(location.search); if (t) theme = t[1].toUpperCase(); addEventListener('pointerdown', (e) => { if (e.isTrusted) B.classList.remove('still'); }, true); }
paint(); wheel(); if (wide() || INPAGE) { S.focus = DL.find('lighthouse.glb'); S.spin = !RM.matches; } pane(); if (INPAGE && !wide()) { const n = S.focus; S.focus = null; peek(n); } setTimeout(loadBig, 900);
/* the page around this frame can drive it. Everything it asks for is something a finger could do here. */
const tidy = () => { S.shelf = false; closeMenu(); $$('.scrim').forEach((x) => x.shut && x.shut()); if (S.batch) closeBatch(); if (S.selecting) endSelect(); room(false); };
const show = (path, o = {}) => { let n = root; for (const p of path.split('/')) n = n && n.dir ? n.find(p) : null; if (!n) return; tidy(); const at = PLACES.findIndex((x) => x[1] === (path.startsWith('Documents') ? DOC : DL)); S.q = ''; if (S.place !== at || S.dir !== n.parent) go(at, n.parent); else if ($('.find input') && $('.find input').value) setQ(''); if (n.dir) return openDir(n); S.spin = !!o.spin && !RM.matches; S.play = !!o.play && !RM.matches; peek(n); const c = cells.get(n); if (c && wide()) { const L = $('.list'), y = c.b.offsetTop; if (y < L.scrollTop || y > L.scrollTop + L.clientHeight - 150) L.scrollTop = Math.max(0, y - 60); } };
window.onset = (o) => {
  if (INPAGE && (o.open || o.find !== undefined || o.rename || o.journal || o.place !== undefined)) B.classList.add('still');
  if (o.theme) { theme = o.theme.toUpperCase(); paint(); list(); } if (o.place !== undefined) { tidy(); goto(o.place); } if (o.open) show(o.open.includes('/') ? o.open : 'Downloads/' + o.open, o); if (o.rename) { if (!S.batch) { tidy(); tryRename(); } if (typeof o.rename === 'string') { const i = $('.bat input'); if (i) { i.value = o.rename; i.dispatchEvent(new Event('input')); i.blur(); } } } if (o.applyRename && S.batch) apply($('.bat input').value);
  if (o.shelf !== undefined) S.shelf = !!o.shelf; if (o.find !== undefined) find(o.find); if (o.files) take(o.files); if (o.turn && prev && prev.pane() && prev.pane().turn) prev.pane().turn(o.turn); if (o.tab && prev) prev.tab(o.tab); if (o.journal) { tidy(); goto(3); if (!wide()) journalDialog(); } if (o.recycle) { tidy(); if (S.dir !== DL || S.place) go(0, DL); for (const x of o.recycle) { const n = DL.find(x); if (n) { if (S.focus === n) { S.focus = null; if (prev) prev.off(); prev = null; if (wide()) dock(); } bin.recycle(n); } } list(); } if (o.shred) { const b = $('.shred'); if (b && !b.disabled) { b.disabled = true; b.textContent = 'SHREDDING…'; const R = bin.records(); shred($$('.rec'), () => { for (const x of R) bin.remove(x.id); go(2); }); } } if (o.restoreAll) { for (const x of bin.records()) try { bin.restore(x.id); } catch (e) {} if (S.place === 2) go(2); else list(); } if (o.close) tidy();
  if (o.tap) touch(o.tap[0], o.tap[1]); if (o.drag) drag(o.drag);
};
/* while the page lets a finger scroll over this frame, it hands taps and sideways drags on */
function touch(x, y) { const e = document.elementFromPoint(x, y); if (!e) return; const b = e.closest('button,summary,a,input,textarea,.it,[role=switch]'); if (b && /^(INPUT|TEXTAREA)$/.test(b.tagName)) { if (b.type === 'range') { const r = b.getBoundingClientRect(); b.value = (x - r.left) / r.width * b.max; b.dispatchEvent(new Event('input')); b.dispatchEvent(new Event('change')); } else window.tell && window.tell({ wants: 'type' }); return; } (b || e).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window })); }
let held = null; function drag([k, x, y, id]) { if (k === 'down') held = document.elementFromPoint(x, y); if (!held) return; held.dispatchEvent(new PointerEvent('pointer' + k, { bubbles: true, cancelable: true, clientX: x, clientY: y, pageX: x, pageY: y, pointerId: id || 1, pointerType: 'touch', isPrimary: true, button: k === 'move' ? -1 : 0, buttons: k === 'up' ? 0 : 1, view: window })); if (k === 'up') held = null; }
if (window.FYLZ_TEST) window.FYLZ_TEST({ S, root, DL, journal, bin, history, take, cells, C, loadBig, find, show });
