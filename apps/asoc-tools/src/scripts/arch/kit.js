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
export function place(fn) {
  const sel = $('siteSel'), own = $('own'), lat = $('lat'), lon = $('lon'), tz = $('tz'), geo = $('geo'), note = $('placeNote'); let n = 0
  sel.replaceChildren(...SITES.map((s) => new Option(s.name, s.slug)), new Option('Somewhere else', ''))
  try { for (const z of Intl.supportedValuesOf('timeZone')) $('zones').append(new Option(z)) } catch { /* typed by hand then */ }
  const show = (s) => { sel.value = s.slug || ''; own.hidden = !!s.slug; lat.value = s.lat; lon.value = s.lon; tz.value = s.tz }
  const go = async (s) => { const k = ++n, c = s.slug ? s : nearest(s), climate = c ? await loadClimate(c.slug) : null; if (k !== n) return; if (note) note.textContent = s.slug ? '' : c ? `Climate from ${c.name}, ${Math.round(c.km)} km away.` : 'No climate on file near here. Set the day by hand.'; fn({ ...s, from: c && !s.slug ? c.name : null, solar: c ? SOLAR.cities[c.slug] : null }, climate) }
  const put = (patch) => { const s = setSite(patch); show(s); go(s) }
  sel.addEventListener('change', () => { const x = SITES.find((v) => v.slug === sel.value); put(x ? { slug: x.slug, name: x.name, lat: x.lat, lon: x.lon, tz: 'Asia/Kolkata' } : { slug: null, name: 'Your place' }) })
  for (const i of [lat, lon]) i.addEventListener('input', () => { if (i.value !== '' && i.checkValidity()) { const s = setSite({ slug: null, name: 'Your place', lat: Number(lat.value), lon: Number(lon.value) }); go(s) } })
  tz.addEventListener('change', () => { try { new Intl.DateTimeFormat('en', { timeZone: tz.value.trim() }); tz.setCustomValidity('') } catch { tz.setCustomValidity('Not a time zone name'); tz.reportValidity(); return } put({ tz: tz.value.trim() }) })
  geo.addEventListener('click', () => navigator.geolocation?.getCurrentPosition((p) => put({ slug: null, name: 'Your place', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }), () => { if (note) note.textContent = 'Your browser did not share a location.' }))
  const s = getSite(); show(s); go(s)
}

/** Twelve cells, one for each month. fn(month) on a press or an arrow key. set(month, levels 0..1 or null, words). */
export function months(id, fn) {
  const box = $(id); box.classList.add('mo'); box.setAttribute('role', 'radiogroup'); let now = 0
  const cell = MON.map((m, i) => {
    const b = el('button', 'mo-c', box); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.i = i
    const s = svg('svg', { viewBox: '0 0 48 64', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, b), l = i % 2 ? 2.6 : -2.6, r = i % 2 ? -2.6 : 2.6, d = window.CellsField ? window.CellsField.roundPoly([[3 + l, 1.5], [45 + r, 1.5], [45 - r, 62.5], [3 - l, 62.5]], 9) : 'M3,3H45V61H3Z'
    const clip = svg('clipPath', { id: `${id}-k${i}` }, s), cut = svg('rect', { x: 0, width: 48, y: 64, height: 64 }, clip)
    svg('path', { d, class: 'mo-wall' }, s); svg('path', { d, class: 'mo-fill', 'clip-path': `url(#${id}-k${i})` }, s)
    el('span', '', b, m); b.addEventListener('click', () => { pick(i, true) }); return { b, cut }
  })
  const pick = (i, tell) => { now = (i + 12) % 12; cell.forEach(({ b }, k) => { b.setAttribute('aria-checked', String(k === now)); b.tabIndex = k === now ? 0 : -1 }); if (tell) { cell[now].b.focus(); fn(now) } }
  box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); pick(now + d, true) } })
  return (m, levels, words) => { pick(m, false); cell.forEach(({ b, cut }, i) => { cut.setAttribute('y', levels ? 64 - 60 * levels[i] - 2 : 64); b.setAttribute('aria-label', MONTHS[i] + (words ? `, ${words[i]}` : '')); b.title = words ? `${MONTHS[i]}: ${words[i]}` : MONTHS[i] }) }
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
}
