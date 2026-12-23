// wind-ui.js: the rose with the plan standing in it. Turn the plan by dragging it, open a wall by pressing it.
import { loadRose } from './data.js'
import { $, el, svg, seg, place, put, fmt, save, saveSvg, drag, MONTHS } from './kit.js'
import { patterns, write } from './pen.js'
import { year12 } from './sheet.js'
import * as Draw from './wind-draw.js'
import * as A from './air.js'

patterns()
const KEY = 'asoc.arch.wind.v1', D = Math.PI / 180
let S = { rot: 180, open: { front: true, back: true, right: false, left: false }, when: 'year', month: null }
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Number.isFinite(s.rot) && s.open) S = { ...S, ...s, when: A.SEASONS[s.when] ? s.when : 'year' } } catch { /* first visit */ }
let rose = null, now = null, curve = []
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode */ } }
const period = () => (S.month != null ? [S.month] : A.SEASONS[S.when][1]), name = () => (S.month != null ? MONTHS[S.month] : { year: 'Over the year', summer: 'In summer', monsoon: 'In the monsoon', after: 'After the monsoon', winter: 'In winter' }[S.when])
const points = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'], way = (a) => points[Math.round((((a % 360) + 360) % 360) / 22.5) % 16]

// ---- the rose ----------------------------------------------------------------------------------------------------------------
let plan = null
function petals() { plan = Draw.rose($('rose'), rose ? now : null, way); drawPlan() }
function drawPlan() {
  // air through the open walls, from the commonest wind that can cross
  let s = -1; if (now) now.totals.forEach((v, i) => { const one = Array(16).fill(0); one[i] = 1; if (A.crossing(one, S.rot, S.open).through && (s < 0 || v > now.totals[s])) s = i })
  Draw.plan(plan, A.FACES, S.rot, S.open, s < 0 ? null : s * 22.5)
  for (const b of plan.querySelectorAll('[data-f]')) b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const f = b.dataset.f; toggle(f); plan.querySelector(`[data-f=${f}]`)?.focus() } })
}
const toggle = (n) => { S.open[n] = !S.open[n]; work(); keep() }
// one press either opens a wall or, once it moves, turns the plan
{ let start = null
  const s = $('rose'), ang = (e) => { const b = s.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) / D }, inPlan = (t) => t instanceof Element && t.closest('.wd-plan')
  s.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && inPlan(e.target)) e.preventDefault() }, { passive: false })
  s.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary || !inPlan(e.target)) return; start = { a: ang(e), rot: S.rot, x: e.clientX, y: e.clientY, f: e.target.closest('[data-f]')?.dataset.f, moved: false }; try { s.setPointerCapture(e.pointerId) } catch { /* over already */ } })
  s.addEventListener('pointermove', (e) => { if (!start) return; if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5) return; start.moved = true; const k = e.shiftKey ? 1 : 5; S.rot = ((Math.round((start.rot + ang(e) - start.a) / k) * k % 360) + 360) % 360; work() })
  const up = (e) => { const p = start; start = null; if (!p) return; if (!p.moved && p.f && e.type === 'pointerup') toggle(p.f); keep() }
  s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up)
}

// ---- which way to turn it: the share for every turn ----------------------------------------------------------------------------
let tc = null, cut = null // one drawing for the page's life, so a drag that redraws it is not dropped
function turnChart() {
  const host = $('turn'), W = Math.max(260, host.clientWidth || 320), H = 200
  // half a turn says it all when opposite walls match
  const same = curve.slice(0, 36).every((v, i) => Math.abs(v - curve[i + 36]) < 0.01), m = same ? 36 : 72, w = W / m, here = Math.round(S.rot / 5) % m, b = A.best(curve, S.rot), bi = Math.round(b.rot / 5) % m
  if (!tc) { tc = svg('svg', { class: 'live', role: 'img' }); drag(tc, (x) => { S.rot = Math.min(cut.m - 1, Math.max(0, Math.floor(x / cut.w))) * 5; work() }, { done: keep }) }
  if (tc.parentNode !== host) host.replaceChildren(tc); cut = { m, w }; for (const [k, v] of Object.entries({ viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-label': `Best with the front to the ${way(b.rot)}, ${fmt(b.share)}% of hours` })) tc.setAttribute(k, v)
  Draw.turns(tc, W, H, { curve, m, here, best: bi }, same ? [['N', 0], ['E', 90], ['S', 180]] : [['N', 0], ['E', 90], ['S', 180], ['W', 270], ['N', 360]])
}

// ---- saying it ---------------------------------------------------------------------------------------------------------------------
function work() {
  put('rot', S.rot); setSeason(S.month != null ? '' : S.when); setMonth(S.month, rose ? rose.months.map((m) => m.meanSpeed / Math.max(...rose.months.map((q) => q.meanSpeed))) : null, rose?.months.map((m) => `${fmt(m.meanSpeed, 1)} m/s on average`))
  if (!rose) { now = null; petals(); for (const i of ['turn', 'walls', 'facts', 'bands']) $(i).replaceChildren(); $('share').textContent = '-'; $('say').textContent = 'Pick one of the twenty cities, or a place within 300 km of one.'; $('turnBest').disabled = true; return }
  now = A.read(rose, period()); curve = A.turning(now.totals, S.open); petals(); turnChart()
  const c = A.crossing(now.totals, S.rot, S.open), n = A.FACES.filter((f) => S.open[f]), b = A.best(curve, S.rot), gain = b.share - c.through; $('share').textContent = `${fmt(c.through)}%`
  $('say').textContent = !n.length ? 'Every wall is shut. Press a wall of the plan to open it.' : n.length === 1 ? 'Only one wall is open, so the air has no way out. Open another.' : c.through < 0.5 ? `The open walls stand side by side, so air only cuts the corner, ${fmt(c.corner)}% of hours.` : `${name()}, with the front to the ${way(S.rot)}.${gain > 1 ? ` Turned to the ${way(b.rot)} it would be ${fmt(b.share)}%.` : ' No other turn does better.'}`
  $('turnBest').disabled = gain <= 1; $('turnBest').onclick = () => { S.rot = b.rot; work(); keep() }
  const ul = $('walls'), most = Math.max(...Object.values(c.faces), 1); ul.replaceChildren()
  A.FACES.forEach((f, i) => { const t = el('button', 'sh-move', el('li', '', ul)), name = `${f[0].toUpperCase()}${f.slice(1)}`; t.type = 'button'; t.setAttribute('aria-pressed', String(S.open[f])); Draw.wallCut(el('span', 'pic', t), S.open[f], c.faces[f] / most, `${name} wall, ${S.open[f] ? 'open' : 'shut'}`); write(el('b', '', t), `${fmt(c.faces[f])}%`); el('span', '', t, `${name}, to the ${way(S.rot + i * 90)}. ${S.open[f] ? 'Open.' : 'Shut.'}`); t.title = S.open[f] ? 'Shut this wall' : 'Open this wall'; t.addEventListener('click', () => { toggle(f); ul.children[i].firstChild.focus({ preventScroll: true }) }) })
  const top = now.totals.indexOf(Math.max(...now.totals)), dl = $('facts'); dl.replaceChildren(); for (const [a, v] of [['Most often from', `the ${way(top * 22.5)}`], ['Average speed', `${fmt(now.meanSpeed, 1)} m/s`], ['Calm, under 2 m/s', `${fmt(now.calm)}% of hours`]]) { write(el('dt', '', dl), a); write(el('dd', '', dl), v) }
  const k = $('bands'); if (!k.childElementCount) rose.bands.forEach((b2, i) => { const p = el('span', 'sh-tag', k), s = svg('svg', { viewBox: '0 0 44 22', width: 44, height: 22, 'aria-hidden': 'true' }, p); svg('rect', { x: 0.8, y: 0.8, width: 42.4, height: 20.4, fill: `url(#${Draw.TEX[i]})`, class: 'bit' }, s); write(el('span', '', p), `${String(b2).replace('–', '-').replace('>', 'over ')}${i === rose.bands.length - 1 ? ' m/s' : ''}`) })
}
const setSeason = seg('season', (v) => { S.when = v; S.month = null; work(); keep() }), setMonth = year12('months', (m) => { S.month = m; work(); keep() })
$('rot').addEventListener('input', () => { S.rot = Number($('rot').value); work() }); $('rot').addEventListener('change', keep)
$('svgOut').addEventListener('click', () => saveSvg($('rose'), 'wind-rose.svg'))
$('csv').addEventListener('click', () => rose && save('wind.csv', `from,degrees,${rose.bands.map((b) => `hours_pct_${b}_m_s`).join()}\n${now.bands.map((r, i) => [A.SECTOR_NAMES[i], i * 22.5, ...r.map((v) => v.toFixed(2))].join()).join('\n')}\ncalm,,${now.calm.toFixed(2)}\n`, 'text/csv'))
let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => rose && turnChart(), 120) }).observe($('turn'))
place(async (s) => { const n = s.near; const r = n ? await loadRose(n) : null; rose = r; work() }, 'No wind on file near here.')
