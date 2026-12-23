// massing-draw.js: the drawings on the massing sheet that are not the working drawing itself: the section, where the
// heat comes in, the build-up of a wall and a roof, and the small sketches of what would help. Each says one thing.
import { svg, clock, fmt } from './kit.js'
import { corners, settle } from './mass.js'
import { letter, dimension, arrow, dOf, caps, scaleFor, pxAt, barFor } from './pen.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const start = (box, W, Hh, label) => { box.replaceChildren(); return svg('svg', { viewBox: `0 0 ${W} ${Hh}`, width: W, height: Hh, role: 'img', 'aria-label': label }, box) }
/** Where a level line at y crosses a block, as [left, right], or null. */
export function crossing(b, y) { const c = corners(b), x = []; c.forEach((p, i) => { const q = c[(i + 1) % 4]; if ((p[1] > y) !== (q[1] > y)) x.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])) }); return x.length === 2 ? [Math.min(...x), Math.max(...x)] : null }

/**
 * Section A-A: cut east to west through the chosen block, looking north. What is cut is solid, what stands behind is
 * line only. o: { blocks, y, sel, storey, wwr(side) , shade, sun: dir, min, inside, outside }
 * plain: solids only, for a site with nothing known about what is inside.
 * Returns { grip: [x, y] | null, px } so the page can let the hand pull the roof up and down.
 */
export function section(box, W, Hh, o) {
  const bs = settle(o.blocks.map((b) => ({ ...b }))), G = 46, gy = Hh - G, cut = [], back = []
  for (const b of bs) { const x = crossing(b, o.y); if (x && x[1] - x[0] > 0.2) cut.push({ b, x }); else if (b.y > o.y) { const xs = corners(b).map((p) => p[0]); back.push({ b, x: [Math.min(...xs), Math.max(...xs)] }) } }
  const all = [...cut, ...back], x0 = Math.min(0, ...all.map((q) => q.x[0])), x1 = Math.max(0, ...all.map((q) => q.x[1])), top = Math.max(6, ...all.map((q) => (q.b.z || 0) + q.b.h))
  const scale = scaleFor(Math.min((W - 90) / (x1 - x0 + 4), (gy - 74) / top)), k = pxAt(scale), mid = (x0 + x1) / 2, X = (x) => W / 2 + (x - mid) * k, Y = (z) => gy - z * k
  const s = start(box, W, Hh, `Section through the chosen block, looking north, at one to ${scale}`), sun = o.sun && o.sun[2] > 0.02 ? o.sun : null
  // the sun's rays, as they fall on this cut: each stops at the first thing it meets
  if (sun) {
    const g = svg('g', { class: 'rays' }, s), dx = sun[0], dz = sun[2], n = Math.max(8, Math.round(W / 62)), run = (gy) * dx / dz, from = Math.min(0, -run) - 30, to = Math.max(W, W - run) + 30
    let d = ''
    for (let i = 0; i <= n * 1.6; i++) {
      const gx = from + (to - from) * i / (n * 1.6); let best = null // the point where the ray would reach the ground, walked back up towards the sun
      const px = (t) => gx + t * dx / dz, tMax = gy
      let hit = 0; for (const { b, x } of cut) { const a = X(x[0]), e = X(x[1]), lo = (b.z || 0) * k, hi = lo + b.h * k; for (let t = lo; t <= hi + 0.01; t += Math.max(1, (hi - lo) / 90)) { const q = px(t); if (q >= a && q <= e) hit = Math.max(hit, t) } }
      best = [px(hit), gy - hit]; const end = [px(tMax), 0]; if ((best[0] < -5 && end[0] < -5) || (best[0] > W + 5 && end[0] > W + 5)) continue
      d += `M${end[0].toFixed(1)},${end[1]}L${best[0].toFixed(1)},${best[1].toFixed(1)}`
    }
    svg('path', { d, class: 'ray' }, g)
  }
  for (const { b, x } of back.sort((a, c) => c.b.y - a.b.y)) { const z = b.z || 0; svg('rect', { x: X(x[0]), y: Y(z + b.h), width: (x[1] - x[0]) * k, height: b.h * k, class: 'beyond' }, s); if (b.kind === 'mass') { const n = Math.round(b.h / o.storey); let d = ''; for (let i = 1; i < n; i++) d += `M${X(x[0])},${Y(z + i * b.h / n)}H${X(x[1])}`; svg('path', { d, class: 'hair' }, s) } }
  let grip = null; const level = (e, t, v) => { const lx = e + 9; svg('path', { d: `M${e + 3},${t}H${e + 58}`, class: 'dm' }, s); svg('path', { d: `M${lx + 5},${t}l-5,-7h10Z`, class: 'ink' }, s); letter(s, lx + 14, t - 5, `+${v.toFixed(1)}`, { halo: true }) }
  for (const { b, x } of cut) {
    const z = b.z || 0, a = X(x[0]), e = X(x[1]), t = Y(z + b.h), g0 = Y(z)
    if (b.kind !== 'mass' || o.plain) {
      svg('rect', { x: a, y: t, width: e - a, height: g0 - t, class: 'cut near' }, s); if (!o.plain) continue
      if (b.id === o.sel) grip = [(a + e) / 2, t]
      level(e, t, z + b.h); continue
    }
    svg('rect', { x: a, y: t, width: e - a, height: g0 - t, class: 'room' }, s)
    const n = Math.max(1, Math.round(b.h / o.storey)), fh = b.h / n * k, w = Math.max(3.4, 0.25 * k), sl = Math.max(2.4, 0.18 * k), D = o.shade * k; let solid = '', glass = ''
    for (let i = 0; i <= n; i++) solid += `M${a.toFixed(1)},${(g0 - i * fh - (i ? 0 : sl)).toFixed(1)}h${(e - a).toFixed(1)}v${(i === n ? sl * 1.5 : sl).toFixed(1)}h${(a - e).toFixed(1)}Z`
    for (const [side, at, dir] of [['W', a, -1], ['E', e - w, 1]]) {
      const open = clamp(o.wwr(side), 0, 0.95) * fh
      for (let i = 0; i < n; i++) { const y = g0 - i * fh, head = y - fh + sl + (fh - sl - open) * 0.28, foot = head + open; solid += `M${at},${y}V${foot.toFixed(1)}h${w}V${y}ZM${at},${head.toFixed(1)}V${(y - fh).toFixed(1)}h${w}V${head.toFixed(1)}Z`; if (open > 1) glass += `M${at + w / 2},${head.toFixed(1)}V${foot.toFixed(1)}`; if (D > 1.5) solid += `M${dir < 0 ? at : at + w},${(head - 2.4).toFixed(1)}h${(dir * D).toFixed(1)}v2.4h${(-dir * D).toFixed(1)}Z` }
    }
    svg('path', { d: glass, class: 'pane' }, s); svg('path', { d: solid, class: 'solid' }, s)
    if (b.id === o.sel) {
      grip = [(a + e) / 2, t]
      if (fh > 17 && e - a > 96) { const i = Math.max(0, Math.floor(n / 2)); letter(s, (a + e) / 2, g0 - (i + 0.5) * fh + 5.5 + sl / 2, `${fmt(o.inside, o.inside % 1 ? 1 : 0)} °C inside`, { at: 'middle', c: 'm', halo: true }) }
    }
    level(e, t, z + b.h)
  }
  // people, for the size of it: stood wherever the ground is clear
  { const free = [], taken = [...cut.map((q) => q.x)]; for (const [a, e] of taken) for (const x of [a - 3, a - 4.2, e + 3.4, e + 9]) if (!taken.some(([p, q]) => x > p - 0.8 && x < q + 0.8) && Math.abs(X(x) - W / 2) < W / 2 - 12 && !free.some((f) => Math.abs(f - x) < 1)) free.push(x)
    const h = Math.max(7, 1.7 * k); for (const x of free.slice(0, 5)) { const c = X(x), r = h * 0.095; svg('circle', { cx: c, cy: gy - h + r, r, class: 'ink' }, s); svg('path', { d: `M${c - h * 0.13},${gy - h * 0.78}q${h * 0.13},${-h * 0.05} ${h * 0.26},0l${-h * 0.05},${h * 0.78}h${-h * 0.06}l${-h * 0.02},${-h * 0.4}l${-h * 0.02},${h * 0.4}h${-h * 0.06}Z`, class: 'ink' }, s) } }
  // the ground, solid, carrying the drawing's own title
  svg('rect', { x: 0, y: gy, width: W, height: G, class: 'ground' }, s)
  const [step, m] = barFor(k, W < 600 ? 90 : 170), bl = step * m * k, bx = W - 24 - bl
  letter(s, 24, gy + 29, W < 600 ? 'Section A-A' : 'Section A-A, looking north', { halo: true, c: 'on m' }); if (W >= 480) letter(s, bx - 16, gy + 29, `Scale 1:${scale}`, { halo: true, c: 'on', at: 'end' })
  for (let i = 0; i < m; i++) svg('rect', { x: bx + i * step * k, y: gy + 27, width: step * k, height: 5, class: i % 2 ? 'bar0' : 'bar1' }, s)
  for (let i = 0; i <= m; i += 2) letter(s, bx + i * step * k, gy + 20, i === m ? `${i * step} m` : String(i * step), { halo: true, c: 'on s', at: i === m ? 'end' : 'middle' })
  const up = sun ? `Sun ${Math.round(Math.asin(sun[2]) * 180 / Math.PI)}° up at ${clock(o.min)}` : `Sun down at ${clock(o.min)}`
  if (o.plain) letter(s, 24, 30, up, { c: 'm', halo: true }); else { letter(s, 24, 30, `${fmt(o.outside, 1)} °C outside`, { c: 'm', halo: true }); letter(s, 24, 52, up, { halo: true }) }
  return { grip, px: k, s }
}

const P8 = { North: 0, 'North-east': 45, East: 90, 'South-east': 135, South: 180, 'South-west': 225, West: 270, 'North-west': 315 }
const az = (name) => { const n = name.replace(' glass', ''); for (const k in P8) if (k.toLowerCase().replace('-', '') === n.toLowerCase().replace(/[- ]/g, '')) return P8[k]; return null }
/** Where the heat comes in: a box, and an arrow for each way in, as wide as the heat it carries. */
export function inflow(box, W, parts, total) {
  const list = parts.filter((g) => g.v > 0), most = Math.max(...list.map((g) => g.v), 1), sides = list.filter((g) => g.kind === 'glass').map((g) => ({ ...g, a: az(g.name) ?? 0 })), roof = list.find((g) => g.kind === 'roof'), rest = list.filter((g) => !['glass', 'roof'].includes(g.kind))
  if (W < 560) return rows(box, W, list, most)
  const Hh = 470, U = Math.min(62, W / 11.4), cx = W / 2, cy = 262, tilt = 31 * Math.PI / 180, st = Math.sin(tilt), ct = Math.cos(tilt)
  // look from wherever no side points straight at the eye
  let yaw = 205, far = -1; for (let y = 185; y <= 230; y += 5) { const near = Math.min(90, ...sides.map((q) => { const m = (((q.a - y) % 180) + 180) % 180; return Math.min(m, 180 - m) })); if (near > far) { far = near; yaw = y } }
  const a = yaw * Math.PI / 180, vx = Math.sin(a), vy = Math.cos(a), P = (x, y, z) => [cx + U * (-vy * x + vx * y), cy - U * (-st * vx * x - st * vy * y + ct * z)], dir = (d) => [Math.sin(d * Math.PI / 180), Math.cos(d * Math.PI / 180)]
  // walls, air and people take the widest gaps left between the sides
  const used = sides.map((q) => q.a); for (const r of rest) { let best = [-1, 45]; for (let d = 5; d < 360; d += 5) { const near = Math.min(180, ...used.map((u) => Math.min(Math.abs(u - d), 360 - Math.abs(u - d)))) - Math.abs(Math.cos((d - yaw) * Math.PI / 180)) * 14; if (near > best[0]) best = [near, d] } r.a = best[1]; used.push(best[1]) }
  const s = start(box, W, Hh, `Where the heat comes in: ${list.map((g) => `${g.name} ${fmt(g.v / 1000, 1)} kW`).join(', ')}`), h = 1.7, B = 1, back = (d) => { const [x, y] = dir(d); return x * vx + y * vy < 0 }, tags = []
  const w = (v) => Math.max(2.5, 50 * v / most)
  const flow = (g) => { const [x, y] = dir(g.a), k = Math.max(Math.abs(x), Math.abs(y)), z = g.kind === 'air' ? 0.35 : 0.75, tail = P(x * 3.25, y * 3.25, z), out = g.kind === 'inside'; const q = out ? null : arrow(tail, P(x * (B / k + 0.1), y * (B / k + 0.1), z), w(g.v)); if (q) svg('path', { d: dOf(q), class: `flow ${g.kind}` }, s); else { const e = P(x * 0.2, y * 0.2, 0.1); svg('path', { d: dOf([tail, e], false), class: 'dm' }, s) } tags.push({ g, q: tail, x: tail[0] - cx }) }
  for (const g of [...sides, ...rest].filter((g) => back(g.a))) flow(g)
  const V = (i, z) => P(...[[-B, -B], [B, -B], [B, B], [-B, B]][i], z), line = (l, c) => svg('path', { d: l.map((q) => dOf(q, false)).join(''), class: c }, s), n = [0, 1, 2, 3].map((i) => V(i, 0)), low = n.indexOf(n.reduce((m, q) => (q[1] < m[1] ? q : m)))
  svg('path', { d: dOf([0, 1, 2, 3].map((i) => V(i, 0))), class: 'floor' }, s)
  const people = rest.find((g) => g.kind === 'inside'); if (people) { const r = Math.sqrt(people.v / most) * U * 0.62, q = P(0, 0, 0.32); svg('ellipse', { cx: q[0], cy: q[1], rx: r, ry: r * 0.62, class: 'flow inside' }, s) }
  line([[V(low, 0), V((low + 1) % 4, 0)], [V(low, 0), V((low + 3) % 4, 0)], [V(low, 0), V(low, h)]], 'hid')
  for (const i of [0, 1, 2, 3]) if (i !== low) line([[V(i, 0), V(i, h)]], 'edge')
  line([[V((low + 1) % 4, 0), V((low + 2) % 4, 0), V((low + 3) % 4, 0)]], 'outl'); svg('path', { d: dOf([0, 1, 2, 3].map((i) => V(i, h))), class: 'outl' }, s); line([[V((low + 1) % 4, 0), V((low + 1) % 4, h)], [V((low + 3) % 4, 0), V((low + 3) % 4, h)]], 'outl')
  if (roof) { const q = arrow(P(0, 0, h + 1.75), P(0, 0, h + 0.05), w(roof.v)); svg('path', { d: dOf(q), class: 'flow roof' }, s); tags.push({ g: roof, q: P(0, 0, h + 1.75), x: 0 }) }
  for (const g of [...sides, ...rest].filter((g) => !back(g.a))) flow(g)
  // names at the tails, moved apart where two would touch
  for (const t of tags) { const e = Math.abs(t.x) < 30 ? 0 : Math.sign(t.x); t.at = e < 0 ? 'end' : e > 0 ? 'start' : 'middle'; t.tx = t.q[0] + e * (12 + (t.g.kind === 'inside' ? -4 : w(t.g.v) * 0.16)); t.ty = t.q[1] + (e ? 0 : t.q[1] < cy ? -44 : 26) }
  for (const e of ['end', 'start', 'middle']) { const c = tags.filter((t) => t.at === e).sort((p, q) => p.ty - q.ty); for (let i = 1; i < c.length; i++) if (c[i].ty - c[i - 1].ty < 52) c[i].ty = c[i - 1].ty + 52 }
  for (const t of tags) { letter(s, t.tx, t.ty, t.g.name.replace('People and equipment', 'People, equipment'), { at: t.at, halo: true }); letter(s, t.tx, t.ty + 25, `${fmt(t.g.v / 1000, 1)} kW`, { at: t.at, c: 'l', halo: true }) }
  return s
}
function rows(box, W, list, most) {
  const R = 54, s = start(box, W, list.length * R, `Where the heat comes in: ${list.map((g) => `${g.name} ${fmt(g.v / 1000, 1)} kW`).join(', ')}`)
  list.forEach((g, i) => { const y = i * R; letter(s, 0, y + 17, g.name); letter(s, W, y + 17, `${fmt(g.v / 1000, 1)} kW`, { at: 'end', c: 'm' }); svg('rect', { x: 0.7, y: y + 25, width: Math.max(2, (W - 1.4) * g.v / most), height: 15, class: `flow ${g.kind}` }, s) }); return s
}

const MAT = { plaster: ['Plaster', 'plaster'], brick: ['Brick', 'brick'], aac: ['AAC block', 'aac'], flyash: ['Fly-ash brick', 'brick'], earth: ['Earth block', 'phuska'], rcc: ['Concrete', 'rcc'], xps: ['Insulation', 'xps'], phuska: ['Mud phuska', 'phuska'], tile: ['Tile', 'tile'], screed: ['Screed', 'screed'] }
/** A wall or a roof as built, cut at 1:5 where there is room, outside at the left (or the top for a roof). */
export function buildup(box, W, layers, flat) {
  const mm = (l) => Math.round(l.d * 1000), T = layers.reduce((t, l) => t + mm(l), 0), scale = W > 420 && T < 330 ? 5 : 10, k = 96 / 25.4 / scale, Hh = flat ? Math.max(170, T * k + 46) : 190, s = start(box, W, Hh, `${flat ? 'Roof' : 'Wall'} build-up, ${layers.map((l) => `${mm(l)} mm ${MAT[l.name][0].toLowerCase()}`).join(', ')}`)
  if (flat) {
    const x0 = 30, w = Math.min(W * 0.42, 210), y0 = 18; let y = y0; const mids = []
    for (const l of layers) { const h = mm(l) * k; svg('rect', { x: x0, y, width: w, height: h, fill: `url(#k-${MAT[l.name][1]})` }, s); if (y > y0) svg('path', { d: `M${x0},${y}h${w}`, class: 'edge' }, s); mids.push([y + h / 2, l]); y += h }
    svg('path', { d: `M${x0},${y0}h${w}M${x0},${y}h${w}`, class: 'cutl' }, s); for (const x of [x0, x0 + w]) svg('path', { d: brk(x, y0 - 8, x, y + 8), class: 'edge' }, s)
    dimension(s, [x0, y], [x0, y0], -16, String(T)); notes(s, mids, x0 + w * 0.8, x0 + w + 22, y0 + 2)
    letter(s, x0, Hh - 4, `1:${scale}`, { c: 's' })
  } else {
    const x0 = 2, y0 = 6, h = 118; let x = x0; const mids = []
    for (const l of layers) { const w = mm(l) * k; svg('rect', { x, y: y0, width: w, height: h, fill: `url(#k-${MAT[l.name][1]})` }, s); if (x > x0) svg('path', { d: `M${x},${y0}v${h}`, class: 'edge' }, s); mids.push([x + w / 2, l]); x += w }
    svg('path', { d: `M${x0},${y0}v${h}M${x},${y0}v${h}`, class: 'cutl' }, s); for (const y of [y0, y0 + h]) svg('path', { d: brk(x0 - 6, y, x + 6, y), class: 'edge' }, s)
    dimension(s, [x0, y0 + h], [x, y0 + h], -24, String(T)); letter(s, x0, Hh - 4, `Outside at left, 1:${scale}`, { c: 's' })
    mids.forEach(([mx, l], i) => { const y = y0 + 18 + i * 25, tx = x + 26; svg('path', { d: `M${mx},${y - 5}H${tx - 5}`, class: 'dm' }, s); svg('circle', { cx: mx, cy: y - 5, r: 2.4, class: 'ink' }, s); letter(s, tx, y, `${mm(l)} ${MAT[l.name][0]}`) })
  }
}
const brk = (x0, y0, x1, y1) => { const m = [(x0 + x1) / 2, (y0 + y1) / 2], L = Math.hypot(x1 - x0, y1 - y0), u = [(x1 - x0) / L, (y1 - y0) / L], n = [-u[1], u[0]], at = (a, b) => `${(m[0] + u[0] * a + n[0] * b).toFixed(1)},${(m[1] + u[1] * a + n[1] * b).toFixed(1)}`; return `M${x0},${y0}L${at(-7, 0)}L${at(-3, 6)}L${at(3, -6)}L${at(7, 0)}L${x1},${y1}` }
function notes(s, mids, x, tx, y0) { let last = -99; for (const [y, l] of mids) { const ty = Math.max(y + 5, last + 23, y0 + 8); last = ty; svg('path', { d: `M${x},${y.toFixed(1)}H${tx - 14}L${tx - 5},${ty - 5}`, class: 'dm' }, s); svg('circle', { cx: x, cy: y.toFixed(1), r: 2.4, class: 'ink' }, s); letter(s, tx, ty, `${Math.round(l.d * 1000)} ${MAT[l.name][0]}`) } }

/** A sketch of one move, 200 by 130. */
export function sketch(box, kind, label) {
  const s = start(box, 200, 130, label); s.removeAttribute('width'); s.removeAttribute('height'); const p = (d, c) => svg('path', { d, class: c }, s), sun = (x, y) => svg('circle', { cx: x, cy: y, r: 10, class: 'sun' }, s)
  const ground = (y = 118) => p(`M0,${y}H200V130H0Z`, 'ground')
  if (kind === 'shade') { ground(); p('M120,14H200V26H132V44H120ZM120,96H132V118H120Z', 'solid'); p('M126,44V96', 'pane'); p('M64,38H120V45H64Z', 'violet'); sun(20, 18); p('M29,26 76,66 116,100', 'ray0'); p('M32,20 64,39M27,29 118,107', 'ray'); p('M120,66 126,72', 'ray'); dimension(s, [64, 38], [120, 38], 14, '1.0') }
  else if (kind === 'glass') { p('M112,6H128V34H112ZM112,98H128V124H112Z', 'solid'); p('M115,34V98', 'pane'); p('M125,34V98', 'pane2'); p(dOf(arrow([4, 44], [108, 60], 24)), 'flow glass'); p(dOf(arrow([106, 78], [40, 102], 13)), 'flow glass'); p(dOf(arrow([134, 68], [192, 76], 6)), 'flow glass') }
  else if (kind === 'roof') { svg('rect', { x: 0, y: 50, width: 200, height: 24, fill: 'url(#k-xps)' }, s); svg('rect', { x: 0, y: 74, width: 200, height: 40, fill: 'url(#k-rcc)' }, s); svg('rect', { x: 0, y: 36, width: 200, height: 14, fill: 'url(#k-screed)' }, s); p('M0,36H200M0,114H200', 'cutl'); p('M0,50H200M0,74H200', 'edge'); p('M0,50H200V74H0Z', 'vline'); p(dOf(arrow([100, 2], [100, 34], 18)), 'flow glass') }
  else if (kind === 'white') { ground(); p('M40,46H160V118H40Z', 'room'); p('M34,38H166V46H34Z', 'solid'); p('M34,33H166', 'violet2'); sun(26, 14); p('M36,18 96,32 150,4', 'ray'); p('M34,24 74,32 120,12', 'ray') }
  else if (kind === 'pale') { ground(); p('M88,22H100V118H88Z', 'solid'); p('M85,22V118', 'violet2'); p('M88,14H190V24H88Z', 'solid'); sun(18, 22); p('M28,28 84,62 34,92M26,32 84,78 50,104', 'ray') }
  else if (kind === 'aac') { svg('rect', { x: 64, y: 8, width: 62, height: 108, fill: 'url(#k-aac)' }, s); p('M64,8V116M126,8V116', 'cutl'); p('M64,44H126M64,80H126', 'edge'); p(dOf(arrow([4, 62], [58, 62], 22)), 'flow glass'); p(dOf(arrow([134, 62], [186, 62], 6)), 'flow glass'); dimension(s, [64, 116], [126, 116], -11, '200') }
  else if (kind === 'half') { ground(); p('M20,22H180V118H20Z', 'room'); p('M20,54H180M20,86H180', 'edge'); p('M20,22H180V118H20Z', 'outl'); for (let i = 0; i < 3; i++) { for (const x of [32, 82, 132]) { p(`M${x},${29 + i * 32}h36v18h-36Z`, 'hid'); p(`M${x},${29 + i * 32}h18v18h-18Z`, 'violet') } } }
  else if (kind === 'warmer') { ground(); p('M50,30H150V118H50Z', 'room'); p('M42,20H158V30H42ZM50,30H57V118H50ZM143,30H150V118H143Z', 'solid'); letter(s, 100, 84, label.match(/\d+/)?.[0] + '°', { at: 'middle', c: 'xl' }) }
  else if (kind === 'turn') { const a = Number(label.match(/\d+/)?.[0] || 30) * (/anti/.test(label) ? -1 : 1), g = svg('g', {}, s); p('M62,42H138V88H62Z', 'hid'); svg('path', { d: 'M62,42H138V88H62Z', class: 'outl', transform: `rotate(${a} 100 65)` }, s); const r = 56, t0 = -90, q = (d) => [100 + r * Math.cos(d * Math.PI / 180), 65 + r * Math.sin(d * Math.PI / 180)], A = q(t0), B = q(t0 + a), n = a > 0 ? 1 : 0, v = (t0 + a + (a > 0 ? 90 : -90)) * Math.PI / 180, e = [Math.cos(v), Math.sin(v)]; p(`M${A}A${r},${r} 0 ${Math.abs(a) > 180 ? 1 : 0} ${n} ${B}`, 'violet3'); p(dOf([[B[0] + e[0] * 9, B[1] + e[1] * 9], [B[0] - e[1] * 5.5, B[1] + e[0] * 5.5], [B[0] + e[1] * 5.5, B[1] - e[0] * 5.5]]), 'violet') }
}
export { caps }
