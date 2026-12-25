// Clackpad's bars and keys in small. The placing rule is the app's: a word sits on the bar above the key of the letter that comes
// next, moves along the bar if that spot is taken, and is left out if nothing is free. The words come from the short list below.
import './demo.css'

const WORDS = `the that this they there then than thanks through think to today tomorrow time take talk tell tea train you your yes yesterday we what when where which while who why will with work would week is it in if into I and are at all about after again any as ask around be but by been before best because back bring call can come could coffee do did does done day dinner for from few find first friend good get go going great got have had he her him his how here home hello hope just know keep kind like let leave little long later look love me my more make many maybe may meet much message morning need no not now never next nice night new of on one or our out over okay please place people pick quick question quite right really reach read ready room see so some soon send she still say sorry something sure start until up us use very voice water want was well were wait`.split(' ')
const AFTER = { '': ['I', 'the', 'we', 'thanks', 'are'], i: ['am', 'will', 'have', 'think', 'can'], the: ['train', 'best', 'first', 'next', 'morning'], we: ['are', 'can', 'will', 'should', 'have'], will: ['be', 'call', 'send', 'meet', 'ask'], on: ['the', 'my', 'time', 'it'], see: ['you', 'the', 'it', 'if'], you: ['are', 'can', 'at', 'today', 'there'], at: ['the', 'home', 'work', 'seven'], are: ['you', 'we', 'there', 'coming'] }
const ROWS = ['qwertyuiop', 'asdfghjkl<', 'zxcv bnm']
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (tag === 'button') e.type = 'button'; return e }

export default function (root) {
  let text = 'See you at th', count = 3
  const box = el('div', 'frd'), line = el('p', 'frd-text'), board = el('div', 'frd-board'), bars = [], keys = {}
  box.dataset.look = 'plate'; line.setAttribute('aria-live', 'polite')

  const choice = (label, list, get, set) => {
    const p = el('p', 'frd-opts'); p.setAttribute('role', 'group'); p.setAttribute('aria-label', label); p.append(el('span', '', label))
    for (const [v, t] of list) { const b = el('button', '', t); b.setAttribute('aria-pressed', String(get() === v)); b.onclick = () => { set(v); p.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw() }; p.append(b) }
    return p
  }

  const prefix = () => /[a-z']*$/i.exec(text)[0]
  function guesses() {
    const p = prefix().toLowerCase(), prev = (/([a-z']+)\s+$/i.exec(text) || [, ''])[1].toLowerCase()
    return (p ? WORDS.filter((w) => w.toLowerCase().startsWith(p) && w.toLowerCase() !== p) : AFTER[prev] || ['the', 'and', 'to', 'in', 'you']).slice(0, count)
  }
  const accept = (w) => { const p = prefix(); text = `${text.slice(0, text.length - p.length)}${/^[A-Z]/.test(p) ? w[0].toUpperCase() + w.slice(1) : w} `; draw() }
  const press = (k) => { text = k === 'back' ? text.slice(0, -1) : text.length > 90 ? text : text + k; draw() }

  function draw() {
    line.textContent = text; line.append(el('i'))
    bars.forEach((b) => (b.textContent = ''))
    const n = prefix().length, used = bars.map(() => []), W = board.clientWidth || 360
    for (const w of guesses()) {
      const next = (w[n] || w[0]).toLowerCase(), r = ROWS.findIndex((x) => x.includes(next)); if (r < 0) continue
      const b = el('button', 'frd-word', w); b.setAttribute('aria-label', `Suggestion: ${w}`); bars[r].append(b)
      const half = Math.max(22, b.offsetWidth / 2), k = keys[next], free = (x) => x - half >= 0 && x + half <= W && used[r].every(([a, z]) => x + half + 4 <= a || x - half - 4 >= z)
      const want = Math.min(W - half, Math.max(half, k.offsetLeft + k.offsetWidth / 2 - board.offsetLeft))
      let at = null; for (let d = 0; d < W && at === null; d += 4) at = free(want + d) ? want + d : free(want - d) ? want - d : null
      if (at === null) { b.remove(); continue }
      used[r].push([at - half, at + half]); b.style.left = `${at}px`; b.dataset.key = next
      b.onclick = () => accept(w)
    }
  }

  ROWS.forEach((row, r) => {
    const bar = el('div', 'frd-bar'); bars.push(bar)
    const g = el('div', 'frd-row')
    for (const c of row) {
      const b = el('button', c === ' ' ? 'frd-key space' : 'frd-key', c === '<' ? '⌫' : c.trim().toUpperCase())
      if (c === '<') b.setAttribute('aria-label', 'Delete'); if (c === ' ') b.setAttribute('aria-label', 'Space')
      b.dataset.k = c === '<' ? 'back' : c; keys[c] = b; g.append(b)
    }
    board.append(bar, g)
  })

  // a tap types the key; a flick up from a key takes the word above it
  let from = null
  board.addEventListener('pointerdown', (e) => { const k = e.target.closest('.frd-key'); from = k ? { k: k.dataset.k, y: e.clientY } : null })
  addEventListener('pointerup', (e) => {
    if (!from) return
    const f = from; from = null
    if (f.y - e.clientY > 18) { const w = board.querySelector(`.frd-word[data-key="${CSS.escape(f.k)}"]`); board.dataset.flick = '1'; setTimeout(() => delete board.dataset.flick, 50); if (w) w.click() }
  })
  addEventListener('pointercancel', () => (from = null))
  board.addEventListener('click', (e) => { const k = e.target.closest('.frd-key'); if (k && !board.dataset.flick) press(k.dataset.k) })

  box.append(line, choice('Look', [['plate', 'Raised plate'], ['text', 'Plain text']], () => box.dataset.look, (v) => (box.dataset.look = v)),
    choice('Words', [1, 3, 5].map((x) => [x, String(x)]), () => count, (v) => (count = v)), board)
  root.append(box); draw()
  if (window.ResizeObserver) new ResizeObserver(draw).observe(board)
}
