// asoc cell fields: sliders, dials and number fields for every tool on asoc.tools. Every number can be pressed and
// dragged sideways, or clicked and typed. Usage notes are at the end of
// cells-field.css. The native <input type="range"> stays in the page and stays the source of truth: this script
// draws over it and fires its ordinary `input` and `change` events, so a tool's own code needs no change.
(() => {
  const NS = 'http://www.w3.org/2000/svg'
  const el = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e }
  const h = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const seedOf = (s) => { let x = 2166136261; for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0 }
  const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

  /** A closed path through `pts` with every corner rounded by up to r. */
  function roundPoly(pts, r) {
    const n = pts.length; let d = ''
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[(i + n - 1) % n], [x, y] = pts[i], [qx, qy] = pts[(i + 1) % n]
      const a = Math.hypot(px - x, py - y) || 1, b = Math.hypot(qx - x, qy - y) || 1, k = Math.min(r, a / 2, b / 2)
      d += `${i ? 'L' : 'M'}${(x + (px - x) * k / a).toFixed(2)},${(y + (py - y) * k / a).toFixed(2)}Q${x.toFixed(2)},${y.toFixed(2)} ${(x + (qx - x) * k / b).toFixed(2)},${(y + (qy - y) * k / b).toFixed(2)}`
    }
    return d + 'Z'
  }
  /** A strip of tissue across W by H: n rounded polygons whose straight walls lean a little, each its own width, with
      an even gap. `even` gives them equal widths, for counts. */
  function tissue(W, H, n, seed, even = false, gap = 2) {
    const r = rng(seed), w = Array.from({ length: n }, () => (even ? 1 : 0.72 + r() * 0.6)), k = W / w.reduce((a, b) => a + b, 0), g = gap / 2
    let x = 0, side = r() < 0.5 ? -1 : 1; const wall = [[0, 0]]
    for (let i = 1; i < n; i++) { x += w[i - 1] * k; const lean = Math.min(Math.min(w[i - 1], w[i]) * k * 0.15, 4) * (0.45 + r() * 0.55) * side; wall.push([x + lean, x - lean]); if (r() < 0.72) side = -side }
    wall.push([W, W])
    return w.map((_, i) => { const a = wall[i], b = wall[i + 1], u = r() * 0.8, d = r() * 0.8; return roundPoly([[a[0] + g, u], [b[0] - g, 0.8 - u], [b[1] - g, H - d], [a[1] + g, H - 0.8 + d]], Math.min(6, H * 0.27)) })
  }

  const pad = (n) => String(n).padStart(2, '0')
  const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
  const num = (s) => { const m = /-?\d+(?:[.,]\d+)?/.exec(String(s).replace(/−/g, '-')); return m ? Number(m[0].replace(',', '.')) : NaN }
  const FORMATS = {
    num: { show: (v, i) => { const st = String(i.step || 1), dp = st === 'any' ? 1 : (st.split('.')[1] || '').length; return Number(v).toFixed(dp).replace(/^-(?=0(\.0+)?$)/, '') }, read: num },
    time: { show: (v) => `${pad(Math.floor(v / 60))}:${pad(Math.round(v % 60))}`, read: (s) => { const m = /(\d{1,2})(?:[:.h ]?(\d{2}))?\s*(am|pm)?/i.exec(s); if (!m) return NaN; let hh = Number(m[1]); if (/pm/i.test(m[3] || '') && hh < 12) hh += 12; if (/am/i.test(m[3] || '') && hh === 12) hh = 0; return hh * 60 + Number(m[2] || 0) } },
    compass: { show: (v) => String(Math.round(v)), read: (s) => { const i = POINTS.indexOf(String(s).trim().toUpperCase()); return i >= 0 ? i * 22.5 : num(s) }, note: (v) => POINTS[Math.round(((v % 360) + 360) % 360 / 22.5) % 16] },
  }

  /** Press and drag sideways on `handle` to change a number, as Figma does: 4 px a step, Shift for ten times, Alt for
      the finest. A press without a drag is a plain click, which opens the number for typing. On touch the browser
      keeps the up-and-down gesture for scrolling (touch-action: pan-y), so only a sideways drag changes anything. */
  function scrub(handle, field, o) {
    let x = null, v = 0, moved = false, id = 0
    handle.classList.add('cf-scrub')
    const stop = (e, ok) => {
      if (x == null) return
      x = null; o.held(false); document.documentElement.classList.remove('cf-scrubbing')
      if (moved) { if (ok) o.done() } else if (ok) o.tap(e)
    }
    handle.addEventListener('pointerdown', (e) => {
      if (e.button || o.off() || document.activeElement === field) return
      x = e.clientX; v = o.get(); moved = false; id = e.pointerId
      if (e.pointerType === 'mouse') e.preventDefault() // no text selection, no focus until it proves to be a click
    })
    handle.addEventListener('pointermove', (e) => {
      if (x == null || e.pointerId !== id) return
      const dx = e.clientX - x
      if (!moved) { if (Math.abs(dx) < 4) return; moved = true; x = e.clientX; try { handle.setPointerCapture(id) } catch { /* the press is already over */ } o.held(true); document.documentElement.classList.add('cf-scrubbing'); return }
      const per = e.altKey ? o.fine() : o.per() * (e.shiftKey ? 10 : 1)
      const n = Math.trunc(dx / 4); if (!n) return
      v += n * per; x += n * 4; o.set(v); v = Math.abs(o.get() - v) > Math.abs(per) ? o.get() : v
    })
    handle.addEventListener('pointerup', (e) => stop(e, true))
    handle.addEventListener('pointercancel', (e) => stop(e, false))
    handle.addEventListener('lostpointercapture', (e) => stop(e, true))
    // a click right after a drag must not reach the label and focus the field
    handle.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } })
  }

  /** A plain number box: <input type="number" data-scrub>. Drag on the box itself, or on its label's words. */
  function box(input) {
    if (input.cfBox) return
    input.cfBox = true
    const D = input.dataset, lim = (k, d) => (input[k] === '' ? d : Number(input[k])), st = () => (input.step && input.step !== 'any' ? Number(input.step) : 1)
    const put = (v) => {
      const s = st(), dp = (String(s).split('.')[1] || '').length
      v = clamp(Math.round(v / s) * s, lim('min', -Infinity), lim('max', Infinity)).toFixed(dp)
      if (Number(v) === Number(input.value) && input.value !== '') return
      input.value = v; input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const o = { get: () => Number(input.value) || 0, set: put, per: () => Number(D.scrub) || Math.max(st(), input.min !== '' && input.max !== '' ? (Number(input.max) - Number(input.min)) / 3600 : 0), fine: st, off: () => input.disabled || input.readOnly, tap: () => { input.focus(); input.select() }, held: (on) => input.classList.toggle('cf-held', on), done: () => input.dispatchEvent(new Event('change', { bubbles: true })) }
    scrub(input, input, o)
    const lab = input.closest('label'), words = lab && lab.querySelector('.cf-l'); if (words) scrub(words, input, o)
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur()
      else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && e.shiftKey) { e.preventDefault(); put(o.get() + (e.key === 'ArrowUp' ? 10 : -10) * st()) }
    })
    input.addEventListener('blur', () => { if (input.value !== '') put(Number(input.value)) })
  }

  function enhance(input) {
    if (input.cf) return input.cf
    const D = input.dataset, kind = D.cells || 'slide', dial = kind === 'dial', count = kind === 'count'
    const fmt = FORMATS[D.format || (dial ? 'compass' : 'num')] || FORMATS.num
    const min = () => Number(input.min || 0), max = () => Number(input.max || 100), step = () => (input.step === 'any' ? 0 : Number(input.step || 1))
    const seed = seedOf(input.id || input.name || D.label || 'cell')
    const label = input.closest('label') || input.parentElement, box = input.closest('.cf') || label
    box.classList.add('cf')
    box.classList.toggle('cf-dial', dial)
    const start = input.value
    const snap = (v) => { const s = step(); if (dial) v = ((v % 360) + 360) % 360; v = clamp(s ? min() + Math.round((v - min()) / s) * s : v, min(), max()); return s ? Number(v.toFixed(6)) : v }

    // the exact value: type it, drag across it, or use the up and down keys
    const field = h('span', 'cf-v'), box2 = h('input', '', field), unit = h('i', '', field)
    box2.type = 'text'; box2.inputMode = (D.format === 'time') ? 'text' : 'decimal'; box2.autocomplete = 'off'; box2.spellcheck = false; box2.enterKeyHint = 'done'
    const name = input.getAttribute('aria-label') || (box.querySelector('.cf-l') || {}).textContent || D.label || input.name || ''
    box2.setAttribute('aria-label', `${name.trim()}, exact value`)
    if (!input.getAttribute('aria-label') && name) input.setAttribute('aria-label', name.trim())

    const track = h('span', dial ? 'cf-ring' : 'cf-track')
    input.replaceWith(track); track.append(input)
    const svg = el('svg', { 'aria-hidden': 'true' }, track)
    if (box.querySelector('.cf-l')) box.querySelector('.cf-l').after(field); else track.before(field)
    let W = 0, paint = () => {}

    function drawStrip() {
      const H = 22, T = 34; svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${T}`); svg.setAttribute('width', W); svg.setAttribute('height', T)
      const n = count ? max() : Math.max(6, Math.round(W / 24)), cells = tissue(W, H, n, seed, count), y = (T - H) / 2, id = `cf${seed.toString(36)}`
      const base = el('g', { class: 'cf-c', transform: `translate(0 ${y})` }, svg)
      const clip = el('clipPath', { id }, svg), cut = el('rect', { x: 0, y: 0, height: H, width: 0 }, clip)
      const wrap = el('g', { class: 'cf-on', transform: `translate(0 ${y})` }, svg), fill = el('g', { 'clip-path': `url(#${id})` }, wrap)
      for (const d of cells) { el('path', { d }, base); el('path', { d }, fill) }
      const thumb = el('path', { class: 'cf-t', d: roundPoly([[-7.5, -15], [9.5, -15], [7.5, 15], [-9.5, 15]], 6.5) }, svg)
      const R = 11
      const xOf = (v) => (count ? clamp(v / max(), 0, 1) * W : R + (max() === min() ? 0 : (v - min()) / (max() - min())) * (W - 2 * R))
      paint = (v) => { const x = xOf(v), tx = clamp(x, R, W - R); cut.setAttribute('width', count ? x : tx); thumb.setAttribute('transform', `translate(${tx.toFixed(2)} ${T / 2})`); if (band) place(xOf) }
      track.cfAt = (px) => (count ? Math.round(px / W * max()) : min() + clamp((px - R) / (W - 2 * R), 0, 1) * (max() - min()))
    }
    function drawRing() {
      const S = 104, c = S / 2, n = 24, r1 = 49, r0 = 37, r = rng(seed); svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${S} ${S}`)
      const ring = el('g', { class: 'cf-c' }, svg), at = (a, q) => [c + Math.sin(a) * q, c - Math.cos(a) * q], cells = []
      const wall = Array.from({ length: n }, () => (r() - 0.5) * 0.05), kink = Array.from({ length: n }, (_, i) => (i % 2 ? 1 : -1) * 0.028)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a0 = (i - 0.5) / n * 2 * Math.PI + 0.02, a1 = (i + 0.5) / n * 2 * Math.PI - 0.02
        cells.push(el('path', { d: roundPoly([at(a0 + wall[i], r1), at((a0 + a1) / 2, r1 + 0.8), at(a1 + wall[j], r1), at(a1 + kink[j], (r0 + r1) / 2), at(a1 - wall[j], r0), at(a0 - wall[i], r0), at(a0 + kink[i], (r0 + r1) / 2)], 3.4) }, ring))
      }
      for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const p = at(a * Math.PI / 180, 27), e = el('text', { x: p[0], y: p[1] + 3.4, 'text-anchor': 'middle', class: 'cf-p' }, svg); e.textContent = t }
      const hand = el('path', { class: 'cf-h', d: `M${c},${c + 5}L${c - 3.6},${c + 1.5}L${c},${c - 20}L${c + 3.6},${c + 1.5}Z` }, svg)
      const thumb = el('path', { class: 'cf-t', d: roundPoly([[-7.5, -10], [9, -10], [7.5, 10], [-9, 10]], 5.5) }, svg)
      paint = (v) => { const a = v * Math.PI / 180, p = at(a, (r0 + r1) / 2); thumb.setAttribute('transform', `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)}) rotate(${v})`); hand.setAttribute('transform', `rotate(${v} ${c} ${c})`); const k = Math.round(v / 360 * n) % n; cells.forEach((e, i) => e.classList.toggle('on', i === k)) }
    }

    // a usual range, marked under the track, and named ends
    let band = null
    const place = (xOf) => { const [a, b] = D.band.split(',').map(Number), x0 = xOf(a), x1 = xOf(b); band.style.left = `${x0}px`; band.style.width = `${Math.max(2, x1 - x0)}px` }
    if (!dial && D.band) { band = h('span', 'cf-band', track); if (D.bandLabel) h('span', '', band).textContent = D.bandLabel; box.classList.add('cf-has-band') }

    const api = {
      input, box, field: box2,
      refresh() {
        const v = Number(input.value)
        if (document.activeElement !== box2) box2.value = (input.cfShow || fmt.show)(v, input)
        const note = input.cfNote ? input.cfNote(v) : fmt.note ? fmt.note(v) : null
        unit.textContent = [D.unit || '', note || ''].filter(Boolean).join(' ')
        box2.style.width = `${Math.max(2, box2.value.length) + 0.35}ch`
        input.setAttribute('aria-valuetext', `${(input.cfShow || fmt.show)(v, input)} ${unit.textContent}`.trim())
        paint(v)
      },
      set(v, fire = true) { v = snap(v); if (String(v) === input.value) { api.refresh(); return } input.value = v; api.refresh(); if (fire) input.dispatchEvent(new Event('input', { bubbles: true })) },
      redraw() { if (dial) drawRing(); else { W = Math.round(track.clientWidth); if (W < 30) return; drawStrip() } api.refresh() },
    }
    input.cf = api
    input.addEventListener('input', api.refresh)
    input.addEventListener('keydown', (e) => { if (e.shiftKey && /^Arrow/.test(e.key)) { e.preventDefault(); api.set(Number(input.value) + (/Up|Right/.test(e.key) ? 10 : -10) * (step() || 1)) } })
    input.form && input.form.addEventListener('reset', () => setTimeout(api.refresh))

    // pressing and dragging the drawing
    // Mouse and pen set the value where they press. A finger waits: it sets the value on a tap, or once it has moved
    // sideways, so a page scroll that happens to start on a slider changes nothing.
    let held = false, wait = null, spot = null
    const from = (e) => { const b = track.getBoundingClientRect(); if (dial) { const a = Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI; api.set(e.shiftKey ? a : Math.round(a / 5) * 5) } else api.set(track.cfAt((e.clientX - b.left) * (W / b.width))) }
    const grab = (e) => { held = true; wait = null; try { track.setPointerCapture(e.pointerId) } catch { /* the press is already over */ } box.classList.add('cf-held'); input.focus({ preventScroll: true }); from(e) }
    track.addEventListener('pointerdown', (e) => { if (e.button || input.disabled || !e.isPrimary) return; if (e.pointerType === 'touch') { wait = { x: e.clientX, y: e.clientY }; if (spot) grab(e); return } grab(e); e.preventDefault() })
    track.addEventListener('pointermove', (e) => { if (held) from(e); else if (wait && Math.abs(e.clientX - wait.x) > 4 && Math.abs(e.clientX - wait.x) > Math.abs(e.clientY - wait.y)) grab(e) })
    const drop = (e) => { const tap = wait; wait = null; if (!held && tap && e.type === 'pointerup') grab(e); if (!held) return; held = false; box.classList.remove('cf-held'); input.dispatchEvent(new Event('change', { bubbles: true })) }
    track.addEventListener('pointerup', drop); track.addEventListener('pointercancel', drop); track.addEventListener('lostpointercapture', drop)
    // a dial turns up and down as well as sideways, so a finger that lands on its knob keeps the page still; anywhere
    // else on the ring the page can scroll, and a tap still turns it there
    if (dial) track.addEventListener('touchstart', (e) => {
      const b = track.getBoundingClientRect(), a = Number(input.value) * Math.PI / 180, r = b.width * 43 / 104, t = e.touches[0]
      spot = e.touches.length === 1 && !input.disabled && Math.hypot(t.clientX - (b.left + b.width / 2 + Math.sin(a) * r), t.clientY - (b.top + b.height / 2 - Math.cos(a) * r)) < 28
      if (spot) e.preventDefault()
    }, { passive: false })
    track.addEventListener('touchend', () => { spot = null })
    track.addEventListener('dblclick', () => { api.set(Number(D.default ?? start)); input.dispatchEvent(new Event('change', { bubbles: true })) })
    track.addEventListener('click', (e) => e.preventDefault())

    // typing and dragging the number
    const commit = () => { const v = (input.cfRead || fmt.read)(box2.value); if (Number.isFinite(v)) { api.set(v); input.dispatchEvent(new Event('change', { bubbles: true })) } box2.value = (input.cfShow || fmt.show)(Number(input.value), input) }
    box2.addEventListener('focus', () => box2.select())
    box2.addEventListener('blur', () => { commit(); api.refresh() })
    box2.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { commit(); box2.blur() } else if (e.key === 'Escape') { box2.value = (input.cfShow || fmt.show)(Number(input.value), input); box2.blur() }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); api.set(Number(input.value) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1) * (step() || 1)); box2.value = (input.cfShow || fmt.show)(Number(input.value), input) }
    })
    const onScrub = { get: () => Number(input.value), set: (v) => api.set(v), per: () => Number(D.drag) || step() || (max() - min()) / 200, fine: () => step() || (max() - min()) / 1000, off: () => input.disabled, tap: () => box2.focus(), held: (on) => box.classList.toggle('cf-held', on), done: () => input.dispatchEvent(new Event('change', { bubbles: true })) }
    scrub(field, box2, onScrub)
    const words = box.querySelector('.cf-l'); if (words) scrub(words, box2, onScrub)

    api.redraw()
    if (!dial) new ResizeObserver(() => { if (Math.round(track.clientWidth) !== W) api.redraw() }).observe(track)
    return api
  }

  const SEL = 'input[type="range"][data-cells]', BOX = 'input[type="number"][data-scrub]'
  const scan = (root) => {
    if (root.matches) { if (root.matches(SEL)) enhance(root); if (root.matches(BOX)) box(root) }
    if (root.querySelectorAll) { root.querySelectorAll(SEL).forEach(enhance); root.querySelectorAll(BOX).forEach(box) }
  }
  window.CellsField = { enhance, box, scan, refresh: (r = document) => r.querySelectorAll(SEL).forEach((i) => i.cf && i.cf.refresh()), roundPoly, tissue, rng, seedOf }
  const start = () => { scan(document); new MutationObserver((ms) => { for (const m of ms) m.addedNodes.forEach((n) => n.nodeType === 1 && !n.closest('.cf-track,.cf-ring') && scan(n)) }).observe(document.body, { subtree: true, childList: true }) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
})()
