// sheet.js: the parts every architects' sheet is set out from: the year strip, a clean drawing to start on, and one
// block seen from above, as the shadow studies draw it.
import { $, el, svg, MON, MONTHS } from './kit.js'

/** Empties a place on the page and starts a drawing in it. */
export const start = (box, W, H, label, c) => { box.replaceChildren(); return svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', class: c, 'aria-label': label }, box) }

/** Twelve bars to pick a month from. fn(month) on a press or an arrow key. Returns set(month or null, levels 0..1, words). */
export function year12(id, fn) {
  const box = $(id); box.classList.add('sh-year'); box.setAttribute('role', 'radiogroup'); let on = 0
  const all = MON.map((m, i) => { const b = el('button', '', box); b.type = 'button'; b.setAttribute('role', 'radio'); const bar = el('i', '', b); el('span', '', b, m.toUpperCase()); b.addEventListener('click', () => pick(i, true)); return { b, bar } })
  const pick = (i, tell) => { const none = i == null; on = none ? 0 : (i + 12) % 12; all.forEach(({ b }, k) => { b.setAttribute('aria-checked', String(!none && k === on)); b.tabIndex = k === on ? 0 : -1 }); if (tell) { all[on].b.focus(); fn(on) } }
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); pick(on + d, true) } })
  return (m, levels, words) => { pick(m, false); all.forEach(({ b, bar }, i) => { bar.style.height = `${Math.max(2, (levels ? levels[i] : 0) * 100)}%`; b.setAttribute('aria-label', MONTHS[i] + (words ? `, ${words[i]}` : '')); b.title = words ? `${MONTHS[i]}: ${words[i]}` : MONTHS[i] }) }
}
