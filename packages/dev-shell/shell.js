// The behaviour the .dev sites share. No dependencies. Everything here is an addition: the pages, the file list and the links work without it.
// The page gives a <script type="application/json" id="sh-config">; README.md has the shape.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }
const root = document.documentElement
const cfg = JSON.parse($('#sh-config')?.textContent || '{}')
const base = new URL($('[data-home]')?.getAttribute('href') || '/', location.href)
export const url = (path) => new URL(String(path).replace(/^\//, ''), base).href
const kept = { get: (k) => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v) } catch {} } }
const KEYS = ['primary', 'secondary', 'tertiary', 'background', 'surface', 'surfaceVariant', 'onBackground', 'onSurface']

/* ---------------------------------------------------------------- colours: light or dark, and which theme file the page is wearing */
const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => { const s = parseInt(c.slice(i, i + 2), 16) / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
/** Text has to be plainly legible. Accents that are a little too close to the ground are moved, not refused. */
export const readable = (t) => ['light', 'dark'].every((m) => { const c = t?.colors?.[m]; return c && KEYS.every((k) => /^#[0-9a-f]{6}$/i.test(c[k])) && ratio(c.onBackground, c.background) >= 7 && ratio(c.onBackground, c.surface) >= 7 })
const hex2 = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')
const legible = (c, k) => { let x = c[k]; for (let t = 0.08; t <= 1 && (ratio(x, c.background) < 4.6 || ratio(x, c.surface) < 4.6); t += 0.08) x = hex2(c[k], c.onBackground, t); return x }
const themes = () => cfg.themes ?? []
let worn = null
function paint() {
  const c = worn?.colors[root.dataset.theme === 'light' ? 'light' : 'dark']
  for (const k of KEYS) c ? root.style.setProperty('--' + k, /ary$/.test(k) ? legible(c, k) : c[k]) : root.style.removeProperty('--' + k)
  document.dispatchEvent(new CustomEvent('sh:colours', { detail: { theme: worn, mode: root.dataset.theme } }))
}
/** Wear a theme: a house colour file, or null for the site's own colours. Returns false when its text would be hard to read. */
export function wear(theme) {
  if (theme && !readable(theme)) return false
  worn = theme; kept.set('dev-colours', theme ? JSON.stringify(theme) : null); paint(); return true
}
export const wearing = () => worn
export function mode(m = root.dataset.theme === 'light' ? 'dark' : 'light') { root.dataset.theme = m; kept.set('theme', m); paint() }
try { const t = JSON.parse(kept.get('dev-colours')); if (readable(t)) worn = t } catch {}
if (worn) paint()

/* ---------------------------------------------------------------- code: a copy button, and a place for the file name */
export async function copy(text, button) {
  const was = button?.textContent
  try { await navigator.clipboard.writeText(text); if (button) button.textContent = 'copied' } catch { if (button) button.textContent = 'select it and copy' }
  if (button) setTimeout(() => (button.textContent = was), 1500)
}
for (const t of $$('.doc table')) if (!t.parentElement.matches('.wide')) { const w = el('div', { className: 'wide' }); t.replaceWith(w); w.append(t) }
for (const pre of $$('.doc pre')) {
  if (pre.closest('.snip')) continue
  const head = el('div', { className: 'snip-h' }), before = pre.previousElementSibling, box = el('div', { className: 'snip' })
  const file = before?.matches('p.file') ? before : null
  head.append(el('span', { textContent: file ? $('span', file).textContent : '' }))
  const b = el('button', { type: 'button', textContent: 'copy' }); b.dataset.copy = ''; b.onclick = () => copy(pre.textContent, b); head.append(b)
  if (file) { const a = $('a', file); a.textContent = 'download'; head.append(a); file.remove() }
  pre.replaceWith(box); box.append(head, pre)
  if (pre.textContent.split('\n').length > 60) { pre.classList.add('tall'); pre.tabIndex = 0 }
}

/* ---------------------------------------------------------------- where you are in the page */
const heads = $$('.doc h2[id]:not(.vh)'), marks = $$('.sh-tree .heads a'), where = $('.sh-where')
let at = -1
function spy() {
  let i = -1
  heads.forEach((h, n) => { if (h.getBoundingClientRect().top < innerHeight * 0.35) i = n })
  if (heads.length && scrollY + innerHeight >= root.scrollHeight - 4) i = heads.length - 1
  if (i === at) return
  at = i; marks.forEach((a, n) => a.classList.toggle('on', n === i))
  if (where) where.textContent = i < 0 ? '' : `${i + 1}/${heads.length} ${heads[i].textContent.replace(/^\d+\. /, '')}`
}
let tick = 0
const cur = $('.sh-tree [aria-current]'); if (cur) { const t = $('.sh-tree'), d = cur.getBoundingClientRect().bottom - t.getBoundingClientRect().bottom; if (d > -120) t.scrollTop += d + t.clientHeight / 2 }
if (heads.length) { addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(spy) }, { passive: true }); spy() }

/* ---------------------------------------------------------------- the command line */
const line = $('.sh-line'), input = $('#sh-in'), out = $('#sh-out'), tree = $('.sh-tree'), ls = $('.sh-ls')
let index = null, words = null, options = [], active = 0
const load = async (f) => (await fetch(url(f))).json()
const pages = () => index.pages, files = () => index.files ?? []
const go = (u) => { location.href = url(u) }

/** How well `q` matches `s`: every letter in order, better at the start of a word and in a run. 0 is no match. */
export function score(q, s) {
  q = q.toLowerCase().replace(/\s+/g, ''); const t = s.toLowerCase()
  if (!q) return 1
  const whole = t.indexOf(q)
  if (whole >= 0) return 100 + (whole === 0 || /[^a-z0-9]/.test(t[whole - 1]) ? 40 : 0) - Math.min(30, t.length / 4)
  let p = 0, n = 0, run = 0
  for (const ch of q) { const i = t.indexOf(ch, p); if (i < 0) return 0; run = i === p && p > 0 ? run + 1 : 0; n += 1 + run * 2 + (i === 0 || /[^a-z0-9]/.test(t[i - 1]) ? 3 : 0) - Math.min(2, (i - p) / 12); p = i + 1 }
  return n >= q.length * 2 ? n : 0
}
const rank = (list, q, of) => list.map((x) => [Math.max(...of(x).map((s, i) => score(q, s) * (i ? 0.8 : 1))), x]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).map(([, x]) => x)
const page = (p) => ({ label: p.p, note: p.t, run: () => go(p.u) })
const sample = (f) => ({ label: f.p, note: f.what, run: () => cat(f) })

const COMMANDS = {
  ls: { does: 'list the pages and files', with: (q) => [...rank(pages(), q, (p) => [p.p, p.t]).map(page), ...rank(files(), q, (f) => [f.p]).map(sample)] },
  cat: { does: 'read a sample file or a schema here', with: (q) => rank(files(), q, (f) => [f.p]).map(sample) },
  grep: { does: 'search the words on every page', with: grep },
  theme: { does: 'put a theme on this site: light, dark, or one of the palettes', with: (q) => rank([
    { label: 'light', note: 'for daylight', run: () => mode('light'), stay: true }, { label: 'dark', note: 'for the night', run: () => mode('dark'), stay: true },
    ...themes().map((t, i) => ({ label: t.name.toLowerCase(), note: i ? 'a theme file' : 'how the site comes', run: () => wear(i ? t : null), stay: true })), ...mine()], q, (o) => [o.label]) },
  font: { does: 'read in a fixed or a proportional face', with: (q) => rank([{ label: 'mono', note: 'fixed width', run: () => font('mono'), stay: true }, { label: 'sans', note: 'proportional, for long reads', run: () => font('sans'), stay: true }], q, (o) => [o.label]) },
  copy: { does: 'copy this page as markdown', if: () => cfg.raw, run: async () => copy(await (await fetch(url(cfg.raw))).text()) },
  source: { does: 'open this page in the repository', if: () => cfg.source, run: () => { location.href = cfg.source } },
  keys: { does: 'turn the one-key shortcuts on or off', with: (q) => rank([{ label: 'on', note: KEYLIST, run: () => kept.set('dev-keys', null) }, { label: 'off', note: 'only the command line listens', run: () => kept.set('dev-keys', 'off') }], q, (o) => [o.label]) },
}
const KEYLIST = '/ find   j k section   [ ] page   t files   l light   y copy code   ? help'
const ALIAS = { cd: 'ls', open: 'ls', find: 'ls', search: 'grep', man: 'ls', help: '' }
function mine() { try { const t = JSON.parse(kept.get('theme-maker')); return readable(t) ? [{ label: 'mine', note: `${t.name}, from the theme maker`, run: () => wear(t), stay: true }] : [] } catch { return [] } }
export function font(f) { if (f === 'sans') root.dataset.font = 'sans'; else delete root.dataset.font; kept.set('dev-font', f === 'sans' ? 'sans' : null) }
async function grep(q) {
  q = q.trim().toLowerCase(); if (q.length < 2) return []
  words ??= await load(cfg.grep ?? 'grep.json')
  const hits = []
  for (const [p, lines] of Object.entries(words)) { let slug = ''; for (const [n, raw, id] of lines) { const text = raw.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, ''); if (id) slug = id; const i = text.toLowerCase().indexOf(q); if (i >= 0) hits.push({ label: `${p}:${n}`, note: (i > 40 ? '...' : '') + text.slice(Math.max(0, i - 40), i + 120), run: () => go(pages().find((x) => x.p === p).u + (slug ? '#' + slug : '')) }) } }
  return hits.slice(0, 60)
}
function suggest(text) {
  const [first, ...rest] = text.trimStart().split(/\s+/), key = first in ALIAS ? ALIAS[first] : first, c = Object.hasOwn(COMMANDS, key) ? COMMANDS[key] : null
  if (c?.with && /\s/.test(text.trimStart())) return c.with(rest.join(' '))
  const commands = Object.entries(COMMANDS).filter(([, v]) => !v.if || v.if())
    .map(([k, v]) => ({ label: k, note: v.does, stay: !!v.with, run: v.with ? () => { input.value = k + ' '; refresh() } : v.run }))
  if (!text.trim() || key === '') return commands
  const q = text.trim()
  const places = pages().flatMap((p) => [{ ...page(p), of: [p.p, p.t] }, ...(p.h ?? []).map(([id, h]) => ({ label: `${p.p}#${id}`, note: h, run: () => go(`${p.u}#${id}`), of: [h] }))])
  return [...rank(commands, q, (o) => [o.label]).filter((o) => o.label.startsWith(q)), ...rank([...places, ...files().map((f) => ({ ...sample(f), of: [f.p] }))], q, (o) => o.of).slice(0, 30)]
}
let asked = 0
async function refresh() {
  const mineNow = ++asked; delete out.dataset.file
  try { index ??= await load(cfg.index ?? 'index.json') } catch { show([el('p', { className: 'none', textContent: 'The page list did not load. The links still work.' })]); return }
  const got = await suggest(input.value)
  if (mineNow !== asked) return
  options = got; active = 0
  const list = el('div', { id: 'sh-list', role: 'listbox' }); list.setAttribute('aria-label', 'Results')
  options.forEach((o, i) => {
    const row = el('div', { id: `sh-o${i}` }, el('b', { textContent: o.label, style: 'font-weight:400' }), el('span', { textContent: o.note ?? '' }))
    row.setAttribute('role', 'option'); row.onpointerdown = (e) => e.preventDefault(); row.onclick = () => pick(i); list.append(row)
  })
  show([options.length ? list : el('p', { className: 'none', textContent: `Nothing called "${input.value.trim()}". Try grep ${input.value.trim()}` })]); mark()
}
function show(nodes) { out.replaceChildren(...nodes); out.hidden = false; out.scrollTop = 0; input.setAttribute('aria-expanded', 'true'); files_(false) }
function mark() {
  $$('[role=option]', out).forEach((r, i) => r.setAttribute('aria-selected', String(i === active)))
  const r = $(`#sh-o${active}`); r ? input.setAttribute('aria-activedescendant', r.id) : input.removeAttribute('aria-activedescendant')
  r?.scrollIntoView({ block: 'nearest' })
}
async function pick(i) { const o = options[i]; if (!o) return; await o.run(); if (!o.stay && !out.dataset.file) close() }
export function close() { out.hidden = true; delete out.dataset.file; input.value = ''; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); input.blur() }
/** Show a file above the command line, numbered, with copy and download. */
async function cat(f) {
  const text = f.bin ? '' : await (await fetch(url(f.p))).text(), b = el('button', { type: 'button', textContent: 'copy' }), x = el('button', { type: 'button', textContent: 'close' })
  b.onclick = () => copy(text, b); x.onclick = close
  const head = el('div', { className: 'snip-h' }, el('span', { textContent: f.p }), ...(f.bin ? [] : [b]), el('a', { href: url(f.p), download: f.p.split('/').pop(), textContent: 'download' }), x)
  out.dataset.file = f.p
  show([head, f.bin ? el('p', { className: 'none', textContent: 'A zip package. Download it to open it.' }) : numbered(text)])
}
export function numbered(text) { const code = el('code'); text.replace(/\n$/, '').split('\n').forEach((l) => code.append(el('span', { className: 'line', textContent: l }))); const pre = el('pre', { tabIndex: 0 }, code); return pre }

function files_(open) { if (!tree || !ls) return; tree.classList.toggle('open', open); ls.setAttribute('aria-expanded', String(open)) }
/** Put a command in the line and run it, as if it had been typed. */
export async function run(text) { input.value = text; await refresh(); if (options.length) await pick(0) }

if (input) {
  input.addEventListener('focus', () => { delete out.dataset.file; refresh() })
  input.addEventListener('input', refresh)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % (options.length || 1); mark() }
    else if (e.key === 'Enter') { e.preventDefault(); pick(active) }
    else if (e.key === 'Tab' && !e.shiftKey && options[active]?.stay) { e.preventDefault(); pick(active) }
    else if (e.key === 'Escape') close()
  })
  ls?.addEventListener('click', () => { const open = !tree.classList.contains('open'); if (open) close(); files_(open); if (open) $('[aria-current]', tree)?.scrollIntoView({ block: 'center' }) })
  $('.sh-help')?.addEventListener('click', () => { input.value = ''; input.focus() })
  tree?.addEventListener('click', (e) => { if (e.target.closest('.heads a')) files_(false) })
  document.addEventListener('pointerdown', (e) => { if (!line.contains(e.target) && !out.contains(e.target) && !tree?.contains(e.target)) { if (!out.hidden) close(); files_(false) } })
  // up and down move through the file list
  tree?.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const a = $$('a', tree), i = a.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); a[Math.min(a.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus() })
}
$$('[data-run]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); run(b.dataset.run) }))
$$('[data-cat]').forEach((b) => b.addEventListener('click', async (e) => { e.preventDefault(); index ??= await load(cfg.index ?? 'index.json'); const f = files().find((x) => x.p === b.dataset.cat); if (f) cat(f) }))
$$('[data-mode-switch]').forEach((b) => b.addEventListener('click', () => mode()))
$$('[data-copy-page]').forEach((b) => b.addEventListener('click', async () => copy(await (await fetch(url(cfg.raw))).text(), b)))

/* ---------------------------------------------------------------- one-key shortcuts. `keys off` stops them; they never fire while you type */
const step = (n) => { const h = $$('.doc :is(h1, h2)'); if (!h.length) return; let i = h.findIndex((x) => x.getBoundingClientRect().top > 60); if (i < 0) i = h.length; const to = n > 0 ? h.slice(0).find((x) => x.getBoundingClientRect().top > 60) : h[Math.max(0, h.findLastIndex((x) => x.getBoundingClientRect().top < -8))]; to?.scrollIntoView({ block: 'start' }) }
const ON = {
  '/': () => input.focus(), ':': () => input.focus(), '?': () => { input.value = ''; input.focus() },
  j: () => step(1), k: () => step(-1), t: () => { files_(true); ($('[aria-current]', tree) ?? $('a', tree))?.focus() }, l: () => mode(),
  '[': () => cfg.prev && go(cfg.prev), ']': () => cfg.next && go(cfg.next),
  y: () => { const b = $$('[data-copy]').find((x) => { const r = x.closest('.snip').getBoundingClientRect(); return r.bottom > 40 && r.top < innerHeight - 60 }); b?.click() },
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && input) { e.preventDefault(); input.focus(); return }
  if (e.key === 'Escape') { if (out && !out.hidden) close(); files_(false); return }
  if (e.ctrlKey || e.metaKey || e.altKey || !input || kept.get('dev-keys') === 'off' || e.target.closest('input, textarea, select, [contenteditable]')) return
  if (ON[e.key]) { e.preventDefault(); ON[e.key]() }
})
