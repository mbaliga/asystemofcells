// The shared demonstration for Clackpad theme packs: pictures of the real keyboard in each theme, with keys that type. The pictures
// come from the listing's shots/, named <theme>-<mode>.webp: Clackpad's own rendering, without the suggestion strip, 1215 pixels wide.
//
// In page.json: "demo": { "kit": "clackpad-themes", "looks": [{ "id": "brine", "name": "Brine" }], "start": { "look": "brine", "mode": "dark" }, "said": "the line under it" }
import './clackpad-themes.css'

const pictures = import.meta.glob('../../../../../extensions/clackpad/listing/*/shots/*-{light,dark}.webp', { query: '?url', import: 'default' })
const themes = import.meta.glob('../../../../../extensions/clackpad/*/themes/*.json', { import: 'default' })
const at = (set, end) => { const k = Object.keys(set).find((x) => x.endsWith(end)); return k ? set[k]() : Promise.reject(new Error(`no ${end}`)) }
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }

const ROWS = [[...'qwertyuiop'], [...'asdfghjkl', 'Backspace'], ['z', 'x', 'c', 'v', ' ', 'b', 'n', 'm', 'Enter']]
const SAY = { ' ': 'Space', Backspace: 'Delete', Enter: 'New line' }
// Where the three rows start and how tall they are, in pixels of the picture. Boards with fret bars are taller than the rest.
const FRETS = { height: 560, top: [146, 266, 383], tall: 102 }, PLAIN = { height: 516, top: [132, 237, 339], tall: 100 }

export default function mount(root, { key, demo }) {
  const pack = key.split('/')[1], now = { ...demo.start }
  const box = make('div', 'cpt'), label = make('label', 'sr', 'Text on the phone'), area = make('textarea'), board = make('div', 'cpt-board'), img = make('img'), keys = make('div', 'cpt-keys'), pick = make('div', 'cpt-pick')
  area.id = 'cpt-text'; label.htmlFor = area.id; area.rows = 2; area.spellcheck = false; area.value = 'Type on me'
  keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', 'Keyboard. Arrow keys move, Enter types')

  const type = (k) => {
    const s = area.selectionStart, e = area.selectionEnd, caps = !area.value.slice(0, s).trim()
    if (k === 'Backspace') area.setRangeText('', s === e ? Math.max(0, s - 1) : s, e, 'end')
    else area.setRangeText(k === 'Enter' ? '\n' : caps ? k.toUpperCase() : k, s, e, 'end')
    area.scrollTop = area.scrollHeight
  }
  const all = ROWS.map((row, r) => { let col = 0; return row.map((k) => {
    const wide = k === ' ' ? 2 : 1, b = make('button'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', SAY[k] || k.toUpperCase())
    b.style.left = `${col * 10}%`; b.style.width = `${wide * 10}%`; b.dataset.row = r; col += wide
    b.onclick = () => type(k); keys.append(b); return b
  }) })
  all[0][0].tabIndex = 0
  keys.addEventListener('keydown', (e) => {
    const r = all.findIndex((x) => x.includes(e.target)), c = r < 0 ? -1 : all[r].indexOf(e.target); if (r < 0) return
    const to = { ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1], ArrowUp: [r - 1, c], ArrowDown: [r + 1, c] }[e.key]; if (!to) return
    e.preventDefault(); const next = all[to[0]]?.[Math.min(to[1], (all[to[0]]?.length || 1) - 1)]; if (!next) return
    e.target.tabIndex = -1; next.tabIndex = 0; next.focus()
  })

  const choices = (name, field, list) => {
    const g = make('div', 'cpt-set'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name)
    for (const [v, text] of list) { const b = make('button', '', text); b.type = 'button'; b.onclick = () => { now[field] = v; show() }; b.dataset.v = v; b.dataset.field = field; g.append(b) }
    pick.append(g)
  }
  choices('Theme', 'look', demo.looks.map((l) => [l.id, l.name])); choices('Light or dark', 'mode', [['light', 'Light'], ['dark', 'Dark']])

  board.append(img, keys); box.append(label, area, board); root.append(box, pick)
  let turn = 0
  async function show() {
    const mine = ++turn, id = `${now.look}-${now.mode}`
    pick.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(now[b.dataset.field] === b.dataset.v)))
    const [src, theme] = await Promise.all([at(pictures, `/${pack}/shots/${id}.webp`), at(themes, `/${pack}/themes/${id}.json`)])
    const ready = new Image(); ready.src = src; await ready.decode().catch(() => {})
    if (mine !== turn) return
    const g = theme.keys.fret ? FRETS : PLAIN, p = theme.palette
    img.src = src; img.width = ready.naturalWidth; img.height = ready.naturalHeight
    img.alt = `Clackpad’s keyboard in ${demo.looks.find((l) => l.id === now.look).name}, ${now.mode}`
    all.forEach((row, r) => row.forEach((b) => { b.style.top = `${(g.top[r] / g.height) * 100}%`; b.style.height = `${(g.tall / g.height) * 100}%` }))
    box.style.setProperty('--keep-b', p.background); box.style.setProperty('--keep-t', now.mode === 'dark' ? p.ink || '#FFFFFF' : '#111318'); box.style.setProperty('--keep-v', p.accent)
  }
  show().catch((err) => console.error('demo', err))
}
