// arch-art.js: the picture beside each tool on the architects' page. Drawn at build time in the same pen as the tools:
// the same line weights and textures (hub-ui.js puts the textures on the page). Nothing here is a screenshot.
const f = (n) => +n.toFixed(1), D = Math.PI / 180
const poly = (q, c, x = '') => `<path class="${c}" ${x} d="M${q.map((k) => k.map(f)).join('L')}Z"/>`, line = (d, c, x = '') => `<path class="${c}" ${x} d="${d}"/>`, tex = (id) => `fill="url(#${id})"`

function massing() {
  // the same axonometric as the tool, looking from the south-east, larger than the page
  const O = [600, 560], u = [0.97, -0.25], v = [-0.5, -0.62], k = 7.2, P = (x, y, z = 0) => [O[0] + (x * u[0] + y * v[0]) * k, O[1] + (x * u[1] + y * v[1]) * k - z * k], cast = [1.15, 0.42]
  const shade = (x, y, w, d, h) => { const s = [cast[0] * h, cast[1] * h]; return poly([P(x, y), P(x + w, y), P(x + w + s[0], y + s[1]), P(x + w + s[0], y + d + s[1]), P(x + s[0], y + d + s[1]), P(x, y + d)], 'ground') }
  const box = (x, y, w, d, z, h, floors, hot) => {
    const [A, B, C, E] = [P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], t = z + h, [a, b, c, e] = [P(x, y, t), P(x + w, y, t), P(x + w, y + d, t), P(x, y + d, t)]; let s = poly([A, B, C, c, e, E], 'room') + (hot ? poly([E, A, a, e], '', tex('h-glass')) + poly([A, B, b, a], '', `fill="url(#h-roof)" transform="translate(0 0)"`) + poly([a, b, c, e], 'room') + poly([a, b, c, e], '', tex('h-roof')) : poly([A, B, b, a], '', tex('k-hatch')))
    let g = ''; for (let i = 1; i < floors; i++) { const q = z + h * i / floors; g += `M${P(x, y + d, q).map(f)}L${P(x, y, q).map(f)}L${P(x + w, y, q).map(f)}` }
    s += line(g, 'edge') + line(`M${E.map(f)}L${A.map(f)}L${B.map(f)}M${A.map(f)}L${a.map(f)}M${e.map(f)}L${a.map(f)}L${b.map(f)}`, 'edge') + poly([E, A, B, b, c, e], 'cutl'); return s
  }
  let s = shade(-44, 6, 15, 20, 26) + shade(0, 0, 42, 26, 8) + shade(20, 4, 15, 17, 44)
  s += box(-44, 6, 15, 20, 0, 26, 1, false) + `<g class="mv">${box(0, 0, 42, 26, 0, 8, 2, true)}${box(20, 4, 15, 17, 8, 36, 9, true)}</g>`
  s += line('M40,520C80,170 330,20 690,64', 'edge') + '<circle class="sun" cx="118" cy="286" r="27"/>'
  return `viewBox="0 0 1240 632">${s}`
}
function sun() {
  const C = [300, 262], R = 246; let s = `<circle class="room" cx="${C[0]}" cy="${C[1]}" r="${R}"/>`, tick = ''
  const arc = (y, dip) => { const w = Math.sqrt(R * R - (y - C[1]) ** 2); return `M${f(C[0] - w)},${y}Q${C[0]},${f(y + dip)} ${f(C[0] + w)},${y}` }
  s += `<clipPath id="ha-sky"><path d="${arc(150, 130)}L620,420L-20,420Z"/></clipPath><g clip-path="url(#ha-sky)"><path ${tex('k-plaster')} d="${arc(394, -84)}L620,100L-20,100Z"/></g>`
  for (let a = 0; a < 360; a += 10) { const q = [Math.sin(a * D), -Math.cos(a * D)], L = a % 30 ? 8 : 16; tick += `M${f(C[0] + q[0] * R)},${f(C[1] + q[1] * R)}l${f(q[0] * L)},${f(q[1] * L)}` }
  for (const [y, d] of [[150, 130], [196, 92], [244, 44], [296, -6], [346, -48], [394, -84]]) s += line(arc(y, d), 'edge')
  for (const x of [-3, -2, -1, 0, 1, 2, 3]) s += line(`M${300 + x * 62},${222 - Math.abs(x) * 9}Q${300 + x * 50},290 ${300 + x * 44},${354 + Math.abs(x) * 8}`, 'hair')
  s += line(tick, 'edge') + line(arc(320, -30), 'today', 'style="stroke-width:7"') + `<circle class="cutl" cx="${C[0]}" cy="${C[1]}" r="${R}"/>`
  return `viewBox="0 0 600 420">${s}<g class="mv"><circle class="sun" cx="404" cy="306" r="25"/></g>`
}
function wind() {
  const T = [10, 14, 17, 15, 9, 8, 13, 18, 11, 8, 9, 20, 34, 26, 12, 8], C = [300, 214], at = (a, q) => `${f(C[0] + Math.sin(a) * q)},${f(C[1] - Math.cos(a) * q)}`; let s = ''
  T.forEach((t, i) => { const a = i * Math.PI / 8, h = 0.15; let from = 96; for (const [id, w] of [['w-1', 0.3], ['w-2', 0.34], ['w-3', 0.24], ['k-solid', 0.12]]) { const to = from + t * 6.4 * w; s += `<path class="bit" ${tex(id)} d="M${at(a - h, from)}L${at(a - h, to)}A${f(to)},${f(to)} 0 0 1 ${at(a + h, to)}L${at(a + h, from)}A${f(from)},${f(from)} 0 0 0 ${at(a - h, from)}Z"/>`; from = to } })
  const wall = 'M-66,-42H66V42H-66ZM-54,-30V30H54V-30Z', gap = 'M-68,-15H-52V15H-68ZM52,-15H68V15H52Z'
  s += `<circle class="edge" cx="300" cy="214" r="96"/><g transform="translate(300 214)"><g class="mv"><g transform="rotate(-8)"><path class="ground" fill-rule="evenodd" d="${wall}"/><path class="room" d="${gap}"/><path class="edge" d="M-62,-15V15M-58,-15V15M62,-15V15M58,-15V15M-88,0C-50,14 -20,-12 14,0S60,8 76,0"/><path class="ink" d="M90,0l-15,-6v12Z"/></g></g></g>`
  return `viewBox="0 0 600 420">${s}`
}
function tropical() {
  const hi = [30, 33, 36, 39, 40, 35, 32, 31, 31, 32, 30, 29], lo = [16, 18, 21, 24, 26, 24, 23, 22, 22, 21, 18, 15], rain = [1, 1, 3, 4, 5, 16, 25, 29, 23, 13, 2, 1], y = (t) => 296 - (t - 12) * 9.6, base = 402; let band = '', mid = '', wet = ''
  band += `<path class="ease" d="M0,${f(y(29))}H600V${f(y(23))}H0Z"/>`
  hi.forEach((h, i) => { const x = 8 + i * 50, w = 34, r = (a, b, c, t = '') => `<path class="${c}" ${t} d="M${x},${f(a)}h${w}V${f(b)}h${-w}Z"/>`; mid += r(y(h), y(lo[i]), 'room') + r(y(h), y(29), '', tex('h-glass')) + r(y(h), y(lo[i]), 'outl'); wet += r(base - rain[i] * 2.7, base, 'flow air') })
  return `viewBox="0 0 600 420">${band}<g class="mv">${mid}</g>${wet}${line(`M0,${base}H600`, 'cutl')}`
}
function vastu() {
  // one corner of the plan, near enough to see how it is drawn
  const X = 84, Y = 64, C = 78, T = 22; let s = '', d = ''
  s += `<path ${tex('w-1')} d="M${X + 4 * C},${Y}H700V${Y + 2 * C}H${X + 4 * C}Z"/><path ${tex('k-hatch')} opacity=".6" d="M${X + 3 * C},${Y + 3 * C}h${3 * C}v${2 * C}h${-3 * C}Z"/>`
  for (let i = 1; i < 8; i++) d += `M${X + i * C},${Y}V420M${X},${Y + i * C}H700`; s += line(d, 'dm')
  s += line(`M${X + 3 * C},420V${Y + 3 * C}H700`, 'outl', 'stroke-dasharray="14 6"')
  s += `<path class="ground" d="M${X - T},${Y - T}H${X + 1 * C}V${Y}H${X}V420H${X - T}ZM${X + 2 * C},${Y - T}H700V${Y}H${X + 2 * C}Z"/>`
  s += `<g class="mv"><path d="M${X},${Y + 2 * C}H${X + 2 * C}V420M${X + 3 * C},${Y}V${Y + 2 * C}H${X + 6 * C}V${Y}" fill="none" stroke="var(--ink)" stroke-width="9"/><path class="edge" d="M${X + C},${Y}V${Y + C}A${C},${C} 0 0 0 ${X + 2 * C},${Y}"/><path class="violet3" d="M${X + C},${Y}V${Y + C}"/><path class="violet" d="M${X + 1.5 * C},${Y - T - 4}l-9,-15h18Z"/></g>`
  return `viewBox="0 0 600 420">${s}`
}
const art = { 'tools.massing': massing, 'tools.sun': sun, 'tools.wind': wind, 'tools.tropical': tropical, 'tools.vaastu': vastu }
/** The whole <svg> for a tool, or '' for one with no picture. */
export const picture = (id) => (art[id] ? `<svg aria-hidden="true" ${art[id]()}</svg>` : '')
