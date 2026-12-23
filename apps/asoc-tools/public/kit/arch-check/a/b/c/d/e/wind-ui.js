// wind-ui.js: the rose with the plan standing in it. Turn the plan by dragging it, open a wall by pressing it.
import { loadRose } from './data.js'
import { $, el, svg, seg, place, months, put, fmt, save, saveSvg, drag, cell, textures, MONTHS } from './kit.js'
import * as A from './air.js'

textures()
const KEY = 'asoc.arch.wind.v1', D = Math.PI / 180, C = 320, R0 = 132, R1 = 292, F = () => window.CellsField
let S = { rot: 180, open: { front: true, back: true, right: false, left: false }, when: 'year', month: null }
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Number.isFinite(s.rot) && s.open) S = { ...S, ...s, when: A.SEASONS[s.when] ? s.when : 'year' } } catch { /* first visit */ }
let rose = null, now = null, curve = []
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode */ } }
const period = () => (S.month != null ? [S.month] : A.SEASONS[S.when][1]), name = () => (S.month != null ? MONTHS[S.month] : { year: 'Over the year', summer: 'In summer', monsoon: 'In the monsoon', after: 'After the monsoon', winter: 'In winter' }[S.when])
const at = (a, r) => [C + Math.sin(a * D) * r, C - Math.cos(a * D) * r], points = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'], way = (a) => points[Math.round((((a % 360) + 360) % 360) / 22.5) % 16]
const TEX = ['p-w1', 'p-w2', 'p-w3', 'p-w4']

// ---- the rose ----------------------------------------------------------------------------------------------------------------
let plan = null
function petals() {
  const s = $('rose'); s.replaceChildren(); svg('circle', { cx: C, cy: C, r: R1 + 4, class: 'dm-sky' }, s)
  for (const [t, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const p = at(a, R1 + 18); svg('text', { x: p[0], y: p[1] + 6, class: 'wd-pt', 'text-anchor': 'middle' }, s, t) }
  if (rose) {
    const top = Math.max(...now.totals), k = (R1 - R0 - 34) / top, r = F().rng(41)
    now.bands.forEach((row, i) => {
      const a = i * 22.5, g = svg('g', { class: 'wd-petal' }, s); let from = R0
      row.forEach((v, b) => {
        const len = v * k; if (len < 3) { from += len; return } const to = from + len, h = 9.6, j = () => (r() - 0.5) * 1.6
        const p = [at(a - h + j(), from + 1.2), at(a - h + j(), to - 1.2), at(a, to - 1.2 + Math.min(3, len * 0.2)), at(a + h + j(), to - 1.2), at(a + h + j(), from + 1.2), at(a, from + 1.2)]
        svg('path', { d: F().roundPoly(p, Math.min(9, len * 0.45)), fill: `url(#${TEX[b]})`, class: 'wd-cell' }, g); from = to
      })
      svg('title', {}, g, `From the ${way(a)}: ${fmt(now.totals[i], 1)}% of hours`)
      if (now.totals[i] === top) { const p = at(a, from + 18); svg('text', { x: p[0], y: p[1] + 5, class: 'pk wd-top', 'text-anchor': 'middle' }, s, `${fmt(top)}%`) }
    })
  } else svg('text', { x: C, y: C - R0 - 40, class: 'pk', 'text-anchor': 'middle' }, s, 'No wind on file for this place')
  plan = svg('g', { class: 'wd-plan' }, s); drawPlan()
}
const HW = 74, HD = 48, wall = { front: [[-HW, HD], [HW, HD]], right: [[HW, HD], [HW, -HD]], back: [[HW, -HD], [-HW, -HD]], left: [[-HW, -HD], [-HW, HD]] } // drawn with the front towards the page's foot
// seen in plan with the front down, `right` is the wall a quarter turn clockwise on the compass from the front
const SIDE = { front: 'front', right: 'left', back: 'back', left: 'right' }
function drawPlan() {
  plan.replaceChildren(); const g = svg('g', { transform: `translate(${C} ${C}) rotate(${S.rot - 180})` }, plan)
  svg('path', { d: F().roundPoly([[-HW, -HD], [HW, -HD], [HW, HD], [-HW, HD]], 5), class: 'wd-floor', 'data-grip': 'plan' }, g)
  // air through the open walls, from the commonest wind that can cross
  const f = flow(); if (f) svg('path', { d: f.d, class: 'wd-air', transform: `rotate(${180 - S.rot})` }, g)
  for (const n of A.FACES) {
    const [p, q] = wall[SIDE[n]], u = [(q[0] - p[0]), (q[1] - p[1])], L = Math.hypot(...u), e = [u[0] / L, u[1] / L], open = S.open[n], b = svg('g', { role: 'button', tabindex: 0, class: 'wd-wall', 'data-f': n, 'aria-pressed': String(open), 'aria-label': `${n} wall, ${open ? 'open' : 'closed'}` }, g)
    const seg2 = (a, c) => { const x0 = p[0] + e[0] * a, y0 = p[1] + e[1] * a, x1 = p[0] + e[0] * c, y1 = p[1] + e[1] * c, m = [-e[1] * 5, e[0] * 5]; return F().roundPoly([[x0 - m[0], y0 - m[1]], [x1 - m[0], y1 - m[1]], [x1 + m[0], y1 + m[1]], [x0 + m[0], y0 + m[1]]], 4) }
    svg('path', { d: seg2(-3, L + 3), class: 'wd-hit' }, b)
    for (const [a, c] of open ? [[-5, L * 0.2], [L * 0.8, L + 5]] : [[-5, L + 5]]) svg('path', { d: seg2(a, c), class: 'wd-solid' }, b)
    b.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(n); plan.querySelector(`[data-f=${n}]`)?.focus() } })
  }
  const t = svg('g', { transform: `translate(0 ${HD - 17}) rotate(${180 - S.rot})` }, g); svg('text', { class: 'pk', 'text-anchor': 'middle', y: 4 }, t, 'front')
}
/** Three strands of air in the direction of the commonest wind that crosses the plan. */
function flow() {
  if (!now) return null; let s = -1; now.totals.forEach((v, i) => { const one = Array(16).fill(0); one[i] = 1; if (A.crossing(one, S.rot, S.open).through && (s < 0 || v > now.totals[s])) s = i }); if (s < 0) return null
  const a = s * 22.5, u = [Math.sin(a * D), -Math.cos(a * D)], n = [-u[1], u[0]], r = R0 - 12; let d = ''
  for (const o of [-20, 0, 20]) { const P = (t, w) => `${(u[0] * t + n[0] * (o + w)).toFixed(1)},${(u[1] * t + n[1] * (o + w)).toFixed(1)}`, q = r - Math.abs(o) * 0.4; d += `M${P(q, 0)}C${P(q * 0.5, 7)} ${P(q * 0.2, -7)} ${P(-q * 0.1, 0)}S${P(-q * 0.7, 6)} ${P(-q, 0)}M${P(-q + 8, -5)}L${P(-q, 0)}L${P(-q + 8, 6)}` }
  return { d }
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
  const host = $('turn'), W = Math.max(260, host.clientWidth || 320), H = 120, B = H - 22, top = Math.max(10, ...curve) * 1.16
  // half a turn says it all when opposite walls match
  const same = curve.slice(0, 36).every((v, i) => Math.abs(v - curve[i + 36]) < 0.01), m = same ? 36 : 72, w = W / m, here = Math.round(S.rot / 5) % m, b = A.best(curve, S.rot), bi = Math.round(b.rot / 5) % m
  if (!tc) { tc = svg('svg', { class: 'live', role: 'img' }); drag(tc, (x) => { S.rot = Math.min(cut.m - 1, Math.max(0, Math.floor(x / cut.w))) * 5; work() }, { done: keep }) }
  if (tc.parentNode !== host) host.replaceChildren(tc); cut = { m, w }; const s = tc; s.replaceChildren(); for (const [k, v] of Object.entries({ viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-label': `Best with the front to the ${way(b.rot)}, ${fmt(b.share)}% of hours` })) s.setAttribute(k, v)
  let d = ''; for (let i = 0; i < m; i++) { const v = curve[i] / top * (B - 4); if (i !== here) d += cell((i + 0.5) * w, B - Math.max(2, v) / 2, w, Math.max(4, v), 0.9, 3) } svg('path', { d, class: 'tn' }, s)
  svg('path', { d: cell((here + 0.5) * w, B - Math.max(2, curve[here] / top * (B - 4)) / 2, w, Math.max(4, curve[here] / top * (B - 4)), 1.05, 3), class: 'tn on' }, s)
  if (b.share > 0.5) svg('text', { x: Math.min(W - 24, Math.max(24, (bi + 0.5) * w)), y: Math.max(11, B - curve[bi] / top * (B - 4) - 5), class: 'pk', 'text-anchor': 'middle' }, s, `${fmt(b.share)}%`)
  for (const [t, a] of same ? [['N', 0], ['E', 90], ['S', 180]] : [['N', 0], ['E', 90], ['S', 180], ['W', 270], ['N', 360]]) svg('text', { x: Math.min(W - 5, Math.max(5, a / 5 * w)), y: H - 4, class: 'ax', 'text-anchor': 'middle' }, s, t)
}

// ---- saying it ---------------------------------------------------------------------------------------------------------------------
function work() {
  put('rot', S.rot); setSeason(S.month != null ? '' : S.when); setMonth(S.month, rose ? rose.months.map((m) => m.meanSpeed / Math.max(...rose.months.map((q) => q.meanSpeed))) : null, rose?.months.map((m) => `${fmt(m.meanSpeed, 1)} m/s on average`))
  if (!rose) { now = null; petals(); for (const i of ['turn', 'walls', 'facts', 'bands']) $(i).replaceChildren(); $('share').textContent = '–'; $('say').textContent = 'Pick one of the twenty cities, or a place within 300 km of one.'; $('turnBest').disabled = true; return }
  now = A.read(rose, period()); curve = A.turning(now.totals, S.open); petals(); turnChart()
  const c = A.crossing(now.totals, S.rot, S.open), n = A.FACES.filter((f) => S.open[f]), b = A.best(curve, S.rot), gain = b.share - c.through; $('share').textContent = fmt(c.through)
  $('say').textContent = !n.length ? 'Every wall is shut. Press a wall of the plan to open it.' : n.length === 1 ? 'Only one wall is open, so the air has no way out. Open another.' : c.through < 0.5 ? `The open walls stand side by side, so air only cuts the corner, ${fmt(c.corner)}% of hours.` : `${name()}, with the front to the ${way(S.rot)}.${gain > 1 ? ` Turned to the ${way(b.rot)} it would be ${fmt(b.share)}%.` : ' No other turn does better.'}`
  $('turnBest').disabled = gain <= 1; $('turnBest').onclick = () => { S.rot = b.rot; work(); keep() }
  const ul = $('walls'); ul.replaceChildren()
  const most = Math.max(...Object.values(c.faces), 1)
  A.FACES.forEach((f, i) => { const li = el('li', '', ul), t = el('button', 'wd-w', li); t.type = 'button'; t.setAttribute('aria-pressed', String(S.open[f])); el('span', '', t, `${f[0].toUpperCase()}${f.slice(1)}`); el('i', '', t, S.open[f] ? 'open' : 'shut'); const s = svg('svg', { viewBox: '0 0 120 12', 'aria-hidden': 'true' }, t), v = c.faces[f] / most, cl = svg('clipPath', { id: `wl${i}` }, s); svg('rect', { width: 120 * v, height: 12 }, cl); const g0 = svg('g', { class: 'b0' }, s), g1 = svg('g', { class: 'b1', 'clip-path': `url(#wl${i})` }, s); for (const d of F().tissue(120, 12, 7, 90 + i, false, 1.6)) { svg('path', { d }, g0); svg('path', { d }, g1) } el('b', '', t, `${fmt(c.faces[f])}%`); t.title = `${f} looks to the ${way(S.rot + i * 90)} and faces the wind ${fmt(c.faces[f])}% of hours`; t.addEventListener('click', () => toggle(f)) })
  const top = now.totals.indexOf(Math.max(...now.totals)), dl = $('facts'); dl.replaceChildren(); for (const [a, v] of [['Most often from', `the ${way(top * 22.5)}`], ['Average speed', `${fmt(now.meanSpeed, 1)} m/s`], ['Calm, under 2 m/s', `${fmt(now.calm)}% of hours`]]) { el('dt', '', dl, a); el('dd', '', dl, v) }
  const k = $('bands'); if (!k.childElementCount) rose.bands.forEach((b2, i) => { const p = el('span', '', k), s = svg('svg', { viewBox: '0 0 22 18', width: 22, height: 18, 'aria-hidden': 'true' }, p); svg('path', { d: F().roundPoly([[2, 1.5], [20, 0.8], [21, 16.5], [1.2, 17.2]], 5), fill: `url(#${TEX[i]})`, class: 'wd-cell' }, s); el('span', '', p, `${b2}${i === rose.bands.length - 1 ? ' m/s' : ''}`) })
}
const setSeason = seg('season', (v) => { S.when = v; S.month = null; work(); keep() }), setMonth = months('months', (m) => { S.month = m; work(); keep() })
$('rot').addEventListener('input', () => { S.rot = Number($('rot').value); work() }); $('rot').addEventListener('change', keep)
$('svgOut').addEventListener('click', () => saveSvg($('rose'), 'wind-rose.svg'))
$('csv').addEventListener('click', () => rose && save('wind.csv', `from,degrees,${rose.bands.map((b) => `hours_pct_${b}_m_s`).join()}\n${now.bands.map((r, i) => [A.SECTOR_NAMES[i], i * 22.5, ...r.map((v) => v.toFixed(2))].join()).join('\n')}\ncalm,,${now.calm.toFixed(2)}\n`, 'text/csv'))
let ro = 0; new ResizeObserver(() => { clearTimeout(ro); ro = setTimeout(() => rose && turnChart(), 120) }).observe($('turn'))
place(async (s) => { const n = s.near; const r = n ? await loadRose(n) : null; rose = r; work() }, 'No wind on file near here.')
