// The shared demonstration for Clackpad extensions: a text field, and the extension's own tab from the Tools Panel, built from its
// extension.json and run by the same rules the app follows (docs/EXTENSIONS.md in the Clackpad repository). Nothing leaves the page: a
// note is shown instead of saved, a link is shown instead of opened.
//
// In page.json: "demo": { "kit": "clackpad-panel", "text": "what is in the field", "clipboard": "…", "folder": "Vault name",
//                         "select": [from, to] if it works on selected words, "config": { "key": "value" }, "options": ["keys to show as choices"], "run": "an action to show the result of at the start", "said": "the line under it" }
import { fill } from '../fill.js'
import './clackpad-panel.css'

const two = (n) => String(n).padStart(2, '0')
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }

export default function mount(root, { manifest: m, demo }) {
  const c = m.contributes, fields = [...(m.config || []), ...(c.settingsPage?.fields || [])]
  const config = Object.fromEntries(fields.map((f) => [f.key, f.type === 'folder' ? demo.folder || 'Notes' : f.default ?? '']))
  Object.assign(config, demo.config)
  let clip = demo.clipboard || ''

  const box = make('div', 'cpp'), area = make('textarea'), out = make('div', 'cpp-out'), label = make('label', 'sr', 'Text on the phone')
  area.id = 'cpp-text'; label.htmlFor = area.id; area.value = demo.text || ''; area.spellcheck = false; area.rows = 3
  out.setAttribute('aria-live', 'polite')
  box.append(label, area)
  // a selection is not drawn while the field is out of focus, so say what it is, and offer the words back once they have been marked
  const picked = make('p', 'cpp-pick'), reset = () => { area.value = demo.text || ''; area.setSelectionRange(...demo.select); out.textContent = ''; pick() }
  const pick = () => { const w = area.value.slice(area.selectionStart, area.selectionEnd), b = make('button', '', 'Start again'); b.type = 'button'; b.onclick = reset; picked.textContent = ''; picked.append(make('span', '', w ? `Selected: ${w}` : 'Nothing selected'), ...(area.value === demo.text && w ? [] : [b])) }
  if (demo.select) { area.setSelectionRange(...demo.select); pick(); box.append(picked); for (const e of ['select', 'keyup', 'pointerup', 'input']) area.addEventListener(e, () => setTimeout(pick)) }

  // the choices worth trying, as named in page.json
  for (const key of demo.options || []) {
    const f = fields.find((x) => x.key === key); if (!f?.options) continue
    const g = make('p', 'cpp-opts'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', f.label)
    g.append(make('span', '', f.label))
    f.options.forEach((o) => { const b = make('button', '', o.label); b.type = 'button'; b.setAttribute('aria-pressed', String(config[key] === o.value)); b.onclick = () => { config[key] = o.value; [...g.querySelectorAll('button')].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); if (last) run(...last) }; g.append(b) })
    box.append(g)
  }
  const panel = make('div', 'cpp-panel'), tabs = c.toolsTab || []
  box.append(panel, out); root.append(box)

  const context = (params) => {
    const d = new Date(), sel = area.value.slice(area.selectionStart, area.selectionEnd), typed = sel || area.value, first = (typed || clip).trim().split('\n')[0].replace(/^#+\s*/, '').slice(0, 60)
    const date = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, time = `${two(d.getHours())}:${two(d.getMinutes())}`
    return { config, params, vars: { typed, selection: sel, clipboard: clip, title: first || `Note ${date} ${time}`, date, time, datetime: `${date} ${time}` } }
  }
  const show = (head, body, note) => { out.textContent = ''; out.append(make('p', 'cpp-head', head)); if (body) out.append(make('pre', '', body)); if (note) out.append(make('p', 'cpp-note', note)) }
  let last = null
  function run(id, params) {
    const a = c.action.find((x) => x.id === id); if (!a) return
    const ctx = context({ ...a.params, ...params }), t = (s) => fill(s, ctx)
    const uses = (k) => new RegExp(`\\{\\{\\s*${k}\\s*\\}\\}`).test(`${a.template || ''}${a.fileName || ''}${a.uriTemplate || ''}`)
    if (uses('clipboard') && ctx.vars.clipboard && !uses('typed')) ctx.vars.title = ctx.vars.clipboard.trim().split('\n')[0].slice(0, 60)
    last = [id, params]
    // like the app: with nothing to use, an action refuses instead of leaving a blank note
    if ((uses('typed') && !ctx.vars.typed.trim()) || (uses('clipboard') && !clip.trim()) || (uses('selection') && !ctx.vars.selection)) return show(uses('selection') ? 'Select some text first' : uses('clipboard') ? 'The clipboard is empty' : 'Type something first', '')
    if (a.type === 'insertText') { area.focus({ preventScroll: true }); area.setRangeText(t(a.template), area.selectionStart, area.selectionEnd, 'end'); last = null; out.textContent = ''; if (demo.select) pick() }
    else if (a.type === 'copyToClipboard') { clip = t(a.template); show('Copied', clip) }
    else if (a.type === 'saveToFolder') {
      const add = a.mode === 'append' || (a.appendWhen && a.appendWhen.in.includes(config[a.appendWhen.config])), name = t(a.fileName || '{{datetime}}.md').replace(/[\\/:*?"<>|[\]#^]/g, '-')
      show(`${config[a.folder] || 'Folder'} / ${name}`, t(a.template).trim(), add ? 'Added to the end of this file' : 'Saved as a new file')
    } else if (a.type === 'openUri') { const uri = fill(a.uriTemplate, { ...ctx, config: Object.fromEntries(Object.entries(config).map(([k, v]) => [k, typeof v === 'string' ? encodeURIComponent(fill(v, { ...ctx, config: {} })) : v])), vars: Object.fromEntries(Object.entries(ctx.vars).map(([k, v]) => [k, encodeURIComponent(v)])) }); show('On your phone this opens', uri); last = null }
    else if (a.type === 'share') show('On your phone this opens the share sheet with', t(a.template))
    else if (a.type === 'openSettings') { show('On your phone this opens the extension’s options', fields.map((f) => f.label).join('\n')); last = null }
    else { show('This one runs inside Clackpad', ''); last = null }
  }
  const button = (n) => { const b = make('button', n.primary ? 'cpp-b main' : 'cpp-b', n.label); b.type = 'button'; b.onclick = () => run(n.action, n.params); return b }
  function draw(tab) {
    panel.textContent = ''
    if (tabs.length > 1) { const bar = make('p', 'cpp-tabs'); tabs.forEach((x) => { const b = make('button', '', x.title); b.type = 'button'; b.setAttribute('aria-pressed', String(x === tab)); b.onclick = () => draw(x); bar.append(b) }); panel.append(bar) } else panel.append(make('p', 'cpp-title', tab.title))
    for (const n of tab.ui) {
      if (n.type === 'button') panel.append(button(n))
      else if (n.type === 'row') { const r = make('div', 'cpp-row'); n.children.forEach((b) => r.append(button(b))); panel.append(r) }
      else if (n.type === 'list') { const l = make('div', 'cpp-list'); n.items.forEach((i) => l.append(button(i))); panel.append(l) }
      else if (n.type === 'text') panel.append(make('p', `cpp-t ${n.style || 'body'}`, n.text))
      else if (n.type === 'field') { const p = make('p', 'cpp-f'); p.append(make('span', '', n.label), make('b', '', config[n.config] || n.empty || '')); panel.append(p) }
      else if (n.type === 'divider') panel.append(make('hr'))
    }
  }
  if (tabs.length) draw(tabs[0])
  else if (c.action?.length) { const r = make('div', 'cpp-list'); (c.action || []).filter((a) => a.quick).forEach((a) => r.append(button({ label: a.label || a.id, action: a.id }))); panel.append(r) }
  // start with a result on show, so the demonstration explains itself before it is touched
  if (demo.run) run(demo.run)
}
