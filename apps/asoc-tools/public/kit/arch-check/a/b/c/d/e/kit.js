// kit.js: small parts every architects' tool shares: the place line, the month strip, segments, saving files.
import { SITES, getSite, setSite, loadClimate, SOLAR } from './data.js'

export const $ = (id) => document.getElementById(id)
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const MON = MONTHS.map((m) => m.slice(0, 3))
const NS = 'http://www.w3.org/2000/svg'
export const svg = (t, a = {}, p, text) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; if (p) p.append(e); return e }
export const el = (t, c, p, text) => { const e = document.createElement(t); if (c) e.className = c; if (text != null) e.textContent = text; if (p) p.append(e); return e }
export const clock = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`
export const fmt = (n, d = 0) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: d, minimumFractionDigits: d })
export function save(name, body, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
/** Sets a drawn slider without firing its events. */
export const put = (id, v) => { const i = typeof id === 'string' ? $(id) : id; i.value = v; i.cf?.refresh() }

/** A segmented control: fn(value) on a press. Returns a setter. */
export function seg(id, fn) {
  const box = $(id), set = (v) => box.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === String(v)))
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); fn(b.dataset.v) })
  return set
}

export const far = (a, b) => { const r = Math.PI / 180, p = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(p)) }
/** The listed city a typed place is near enough to borrow climate from (300 km), or null. */
export const nearest = (s) => { const c = SITES.map((x) => ({ ...x, km: far(s, x) })).sort((a, b) => a.km - b.km)[0]; return c.km <= 300 ? c : null }

/**
 * The place line (#place): one list, and coordinates only when they are needed. Calls fn(site, climate) at the start
 * and on every change. site: { slug, name, lat, lon, tz, from } where `from` names the city a climate was borrowed from.
 */
export function place(fn, none = 'No climate on file near here. Set the day by hand.') {
  const sel = $('siteSel'), own = $('own'), lat = $('lat'), lon = $('lon'), tz = $('tz'), geo = $('geo'), note = $('placeNote'); let n = 0
  sel.replaceChildren(...SITES.map((s) => new Option(s.name, s.slug)), new Option('Somewhere else', ''))
  try { for (const z of Intl.supportedValuesOf('timeZone')) $('zones').append(new Option(z)) } catch { /* typed by hand then */ }
  const show = (s) => { sel.value = s.slug || ''; own.hidden = !!s.slug; lat.value = s.lat; lon.value = s.lon; tz.value = s.tz }
  const go = async (s) => { const k = ++n, c = s.slug ? s : nearest(s), climate = c ? await loadClimate(c.slug) : null; if (k !== n) return; if (note) note.textContent = s.slug ? '' : c ? `Climate from ${c.name}, ${Math.round(c.km)} km away.` : none; fn({ ...s, from: c && !s.slug ? c.name : null, near: c ? c.slug : null, solar: c ? SOLAR.cities[c.slug] : null }, climate) }
  const put = (patch) => { const s = setSite(patch); show(s); go(s) }
  sel.addEventListener('change', () => { const x = SITES.find((v) => v.slug === sel.value); put(x ? { slug: x.slug, name: x.name, lat: x.lat, lon: x.lon, tz: 'Asia/Kolkata' } : { slug: null, name: 'Your place' }) })
  for (const i of [lat, lon]) i.addEventListener('input', () => { if (i.value !== '' && i.checkValidity()) { const s = setSite({ slug: null, name: 'Your place', lat: Number(lat.value), lon: Number(lon.value) }); go(s) } })
  tz.addEventListener('change', () => { try { new Intl.DateTimeFormat('en', { timeZone: tz.value.trim() }); tz.setCustomValidity('') } catch { tz.setCustomValidity('Not a time zone name'); tz.reportValidity(); return } put({ tz: tz.value.trim() }) })
  geo.addEventListener('click', () => navigator.geolocation?.getCurrentPosition((p) => put({ slug: null, name: 'Your place', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }), () => { if (note) note.textContent = 'Your browser did not share a location.' }))
  const s = getSite(); show(s); go(s)
}

/** Twelve cells, one for each month. fn(month) on a press or an arrow key. set(month or null for none, levels 0..1 or null, words). */
export function months(id, fn) {
  const box = $(id); box.classList.add('mo'); box.setAttribute('role', 'radiogroup'); let now = 0
  const cell = MON.map((m, i) => {
    const b = el('button', 'mo-c', box); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.i = i
    const s = svg('svg', { viewBox: '0 0 48 64', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, b), l = i % 2 ? 2.6 : -2.6, r = i % 2 ? -2.6 : 2.6, d = window.CellsField ? window.CellsField.roundPoly([[3 + l, 1.5], [45 + r, 1.5], [45 - r, 62.5], [3 - l, 62.5]], 9) : 'M3,3H45V61H3Z'
    const clip = svg('clipPath', { id: `${id}-k${i}` }, s), cut = svg('rect', { x: 0, width: 48, y: 64, height: 64 }, clip)
    svg('path', { d, class: 'mo-wall' }, s); svg('path', { d, class: 'mo-fill', 'clip-path': `url(#${id}-k${i})` }, s)
    el('span', '', b, m); b.addEventListener('click', () => { pick(i, true) }); return { b, cut }
  })
  const pick = (i, tell) => { const none = i == null; now = none ? 0 : (i + 12) % 12; cell.forEach(({ b }, k) => { b.setAttribute('aria-checked', String(!none && k === now)); b.tabIndex = k === now ? 0 : -1 }); if (tell) { cell[now].b.focus(); fn(now) } }
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); pick(now + d, true) } })
  return (m, levels, words) => { pick(m, false); cell.forEach(({ b, cut }, i) => { cut.setAttribute('y', levels ? 64 - 60 * levels[i] - 2 : 64); b.setAttribute('aria-label', MONTHS[i] + (words ? `, ${words[i]}` : '')); b.title = words ? `${MONTHS[i]}: ${words[i]}` : MONTHS[i] }) }
}

/** Press and drag along a drawing: fn(x, y) in the drawing's own units. A finger that scrolls past changes nothing: it
 *  works on a tap, on a sideways drag, or at once where `grip(x, y)` says a handle is under it. */
export function drag(s, fn, { grip, done } = {}) {
  let on = false, wait = null
  const at = (e) => { const r = s.getBoundingClientRect(), v = s.viewBox.baseVal, k = Math.min(r.width / v.width, r.height / v.height) || 1; return [v.x + (e.clientX - r.left - (r.width - v.width * k) / 2) / k, v.y + (e.clientY - r.top - (r.height - v.height * k) / 2) / k] }
  const go = (e) => { on = true; wait = null; try { s.setPointerCapture(e.pointerId) } catch { /* over already */ } fn(...at(e), e, true) }
  s.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && grip?.(...at(e.touches[0]))) e.preventDefault() }, { passive: false })
  s.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; if (e.pointerType === 'touch' && !grip?.(...at(e))) { wait = [e.clientX, e.clientY]; return } go(e); if (e.pointerType === 'mouse') e.preventDefault() })
  s.addEventListener('pointermove', (e) => { if (on) fn(...at(e), e, false); else if (wait && Math.abs(e.clientX - wait[0]) > 5 && Math.abs(e.clientX - wait[0]) > Math.abs(e.clientY - wait[1])) go(e) })
  const up = (e) => { if (wait && e.type === 'pointerup') go(e); wait = null; if (on) { on = false; done?.() } }
  s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up)
}
/** One rounded, slightly uneven cell centred on (x, y), `s` from 0 to 1 of a w by h place. */
export function cell(x, y, w, h, s = 1, seed = 1) {
  const r = window.CellsField.rng(Math.round(seed * 7919 + x * 31 + y * 17)), a = w * s / 2, b = h * s / 2, m = Math.min(1.5, Math.min(a, b) * 0.22), j = () => (r() - 0.5) * 2 * m
  return window.CellsField.roundPoly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + a * p + j(), y + b * q + j()]), Math.min(a, b) * 0.62)
}
/** A drawing on its own, with the page's colours written into it, as an SVG file. */
export function saveSvg(node, name) {
  const c = node.cloneNode(true), from = [node, ...node.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')], P = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'text-anchor']
  from.forEach((e, i) => { const s = getComputedStyle(e); to[i].removeAttribute('class'); for (const p of P) { const v = s.getPropertyValue(p); if (v) to[i].setAttribute(p, v) } })
  const used = new Set([...c.outerHTML.matchAll(/url\((?:&quot;|["'])?[^)"'&]*#([\w-]+)/g)].map((m) => m[1]))
  if (used.size) { const d = svg('defs', {}); for (const id of used) { const q = document.getElementById(id); if (!q || node.contains(q)) continue; const n = q.cloneNode(true), a = [...q.querySelectorAll('*')]; [...n.querySelectorAll('*')].forEach((e, i) => { const s = getComputedStyle(a[i]); e.removeAttribute('class'); for (const p of P.slice(0, 8)) { const v = s.getPropertyValue(p); if (v) e.setAttribute(p, v) } }); d.append(n) } c.prepend(d) }
  c.setAttribute('xmlns', NS); const t = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(c)}`; save(name, t, 'image/svg+xml')
}

/** The textures charts are filled with, once a page. Texture carries the meaning; the two hues only help it along. */
export function textures() {
  const s = svg('svg', { width: 0, height: 0, style: 'position:absolute', 'aria-hidden': 'true' }, document.body), d = svg('defs', {}, s)
  const p = (id, w, h, turn) => { const q = svg('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse', ...(turn ? { patternTransform: `rotate(${turn})` } : {}) }, d); svg('rect', { width: w, height: h, class: `${id} g` }, q); return q }
  let q = p('p-glass', 6, 6, 45); svg('path', { d: 'M0 1.5H6M0 4.5H6', class: 'p-glass l' }, q)
  q = p('p-roof', 6, 6); svg('path', { d: 'M1.5 .6 2.6 .5 2.7 2 1.4 2.1ZM4.4 3.5 5.7 3.6 5.6 5.1 4.3 5Z', class: 'p-roof f' }, q)
  q = p('p-wall', 12, 8); svg('path', { d: 'M0 .5H12M0 4.5H12M3 .5V4.5M9 4.5V8', class: 'p-wall l' }, q)
  q = p('p-air', 12, 6); svg('path', { d: 'M0 3Q3 .5 6 3T12 3', class: 'p-air l' }, q)
  q = p('p-in', 7, 7); svg('circle', { cx: 3.5, cy: 3.5, r: 0.9, class: 'p-in f' }, q)
  p('p-ease', 8, 8)
  // wind: the faster, the denser
  q = p('p-w1', 9, 9, 20); svg('circle', { cx: 4.5, cy: 4.5, r: 1, class: 'p-w f' }, q)
  q = p('p-w2', 6, 6, 20); svg('circle', { cx: 3, cy: 3, r: 1.35, class: 'p-w f' }, q)
  q = p('p-w3', 5, 5, 35); svg('path', { d: 'M0 2.5H5', class: 'p-w l' }, q)
  p('p-w4', 6, 6)
}
