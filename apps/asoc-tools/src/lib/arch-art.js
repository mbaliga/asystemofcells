// arch-art.js: the picture beside each tool on the architects' page. Drawn at build time from the same shapes the tools
// use, so nothing here is a photograph or a screenshot. Colours come from the page (architects.css, .ha-*).
const rnd = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const f = (n) => +n.toFixed(1)
function round(p, r) { const n = p.length; let d = ''; for (let i = 0; i < n; i++) { const [a, b, c] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, la / 2, lc / 2); d += `${i ? 'L' : 'M'}${f(b[0] + (a[0] - b[0]) * k / la)},${f(b[1] + (a[1] - b[1]) * k / la)}Q${f(b[0])},${f(b[1])} ${f(b[0] + (c[0] - b[0]) * k / lc)},${f(b[1] + (c[1] - b[1]) * k / lc)}` } return d + 'Z' }
const P = (d, c) => `<path class="${c}" d="${d}"/>`
const cell = (r, x, y, w, h, s) => { const a = w * s / 2, b = h * s / 2, m = Math.min(1.6, Math.min(a, b) * 0.2), j = () => (r() - 0.5) * 2 * m; return round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + a * p + j(), y + b * q + j()]), Math.min(a, b) * 0.6) }

function massing() {
  const r = rnd(7), O = [330, 292], u = [0.86, -0.36], v = [-0.86, -0.36], pt = (x, y, z) => [O[0] + (x * u[0] + y * v[0]), O[1] + (x * u[1] + y * v[1]) - z]
  let s = `<ellipse class="ha-g" cx="330" cy="236" rx="322" ry="138"/>`
  s += P(`M${[pt(-20, 0, 0), pt(-20, 130, 0), pt(110, 300, 0), pt(310, 300, 0), pt(150, 130, 0)].map((q) => q.map(f)).join('L')}Z`, 'ha-sh')
  const box = (x, y, w, d, z, h, near) => {
    const A = pt(x, y, z), B = pt(x + w, y, z), C = pt(x + w, y + d, z), D = pt(x, y + d, z), up = (q) => [q[0], q[1] - h], poly = (q, c) => P(`M${q.map((k) => k.map(f)).join('L')}Z`, c); let t = poly([A, B, up(B), up(A)], 'ha-dim') + poly([D, A, up(A), up(D)], 'ha-lit') + poly([up(A), up(B), up(C), up(D)], 'ha-lit'); if (near) return t
    const face = (o, a, b, na, nb, heat) => { const L = { 'ha-h1': '', 'ha-h2': '', 'ha-h3': '' }; for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const k = heat((i + 0.5) / na, (j + 0.5) / nb), sz = 0.24 + 0.68 * Math.sqrt(k), c = [o[0] + a[0] * (i + 0.5) / na + b[0] * (j + 0.5) / nb, o[1] + a[1] * (i + 0.5) / na + b[1] * (j + 0.5) / nb], e = [a[0] / na * sz / 2, a[1] / na * sz / 2], g = [b[0] / nb * sz / 2, b[1] / nb * sz / 2], w1 = () => 1 + (r() - 0.5) * 0.16; L[k > 0.66 ? 'ha-h3' : k > 0.33 ? 'ha-h2' : 'ha-h1'] += round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const m = w1(), n = w1(); return [c[0] + e[0] * p * m + g[0] * q * n, c[1] + e[1] * p * m + g[1] * q * n] }), 4) } return Object.entries(L).map(([c, d]) => (d ? P(d, c) : '')).join('') }
    const up0 = [0, -h], n = (q) => Math.max(2, Math.round(q / 17)); t += face(D, [A[0] - D[0], A[1] - D[1]], up0, n(d), n(h), (a, b) => 0.5 + 0.42 * b + 0.1 * a) + face(A, [B[0] - A[0], B[1] - A[1]], up0, n(w), n(h), (a, b) => 0.08 + 0.2 * b * (1 - a)) + face(up(A), [B[0] - A[0], B[1] - A[1]], [D[0] - A[0], D[1] - A[1]], n(w), n(d), (a, b) => 0.62 + 0.3 * Math.sin((a + b) * 1.6)); return t }
  s += box(-150, 150, 90, 90, 0, 84, true) + `<g class="mv">${box(0, 0, 170, 130, 0, 58)}${box(34, 34, 96, 80, 58, 122)}</g>`
  s += P('M18,214C70,40 250,-34 420,34', 'ha-a') + P(round(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.2; return [126 + Math.cos(a) * 17, 62 + Math.sin(a) * 17] }), 8), 'ha-s')
  return `viewBox="-20 0 690 390">${s}`
}
function sun() {
  let s = '<circle class="ha-g" cx="230" cy="150" r="146"/>'; const arc = (y0, y1, c) => P(`M${f(230 - Math.sqrt(146 ** 2 - (y0 - 150) ** 2))},${y0}Q230,${y1} ${f(230 + Math.sqrt(146 ** 2 - (y0 - 150) ** 2))},${y0}`, c)
  s += P(`M${f(230 - Math.sqrt(146 ** 2 - 60 ** 2))},90Q230,196 ${f(230 + Math.sqrt(146 ** 2 - 60 ** 2))},90A146,146 0 0 1 ${f(230 + Math.sqrt(146 ** 2 - 62 ** 2))},212Q230,204 ${f(230 - Math.sqrt(146 ** 2 - 62 ** 2))},212A146,146 0 0 1 ${f(230 - Math.sqrt(146 ** 2 - 60 ** 2))},90Z`, 'ha-v2')
  s += arc(90, 196, 'ha-t') + arc(120, 190, 'ha-t') + arc(180, 194, 'ha-t') + arc(212, 204, 'ha-t') + arc(150, 190, 'ha-a')
  return `viewBox="0 0 460 300">${s}<g class="mv">${P(round(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3 + 0.25; return [300 + Math.cos(a) * 18, 165 + Math.sin(a) * 18] }), 8), 'ha-s')}</g>`
}
function wind() {
  const r = rnd(11), T = [10, 14, 17, 15, 9, 8, 13, 18, 11, 8, 9, 20, 34, 26, 12, 8], at = (a, q) => [230 + Math.sin(a) * q, 150 - Math.cos(a) * q]; let s = '<circle class="ha-g" cx="230" cy="150" r="146"/>', a1 = '', a2 = ''
  T.forEach((t, i) => { const a = i * Math.PI / 8, h = 0.165, L = t * 2.1, m = 66 + L * 0.55; for (const [p, q, w] of [[66, m, 0], [m + 2, 66 + L, 1]]) { const d = round([at(a - h, p), at(a - h, q), at(a, q + 1.5), at(a + h, q + r()), at(a + h, p), at(a, p)], 6); if (w) a1 += d; else a2 += d } })
  s += P(a2, 'ha-v2') + P(a1, 'ha-v') + `<g class="mv">${P(round([[194, 124], [202, 124], [202, 176], [194, 176]], 3) + round([[258, 124], [266, 124], [266, 176], [258, 176]], 3) + round([[194, 124], [210, 124], [210, 131], [194, 131]], 3) + round([[250, 124], [266, 124], [266, 131], [250, 131]], 3) + round([[194, 169], [210, 169], [210, 176], [194, 176]], 3) + round([[250, 169], [266, 169], [266, 176], [250, 176]], 3), 'ha-k')}${P('M218,204C224,176 212,140 221,100M216,106L221,99L227,105M240,204C246,176 234,140 243,100M238,106L243,99L249,105', 'ha-l')}</g>`
  return `viewBox="0 0 460 300">${s}`
}
function tropical() {
  const r = rnd(5), hi = [30, 33, 36, 39, 40, 35, 32, 31, 31, 32, 30, 29], lo = [16, 18, 21, 24, 26, 24, 23, 22, 22, 21, 18, 15], rain = [1, 1, 3, 4, 5, 16, 25, 29, 23, 13, 2, 1], y = (t) => 214 - (t - 12) * 6.6; let hot = '', mid = '', wet = '', band = ''
  hi.forEach((h, i) => { const x = 40 + i * 48; band += cell(r, x, (y(23) + y(29)) / 2, 44, y(23) - y(29), 1); mid += cell(r, x, (y(h) + y(lo[i])) / 2, 26, y(lo[i]) - y(h), 1); const c = Math.max(4, y(29) - y(h)); hot += cell(r, x, y(h) + c / 2, 26, c, 1); wet += cell(r, x, 292 - rain[i] * 1.1, 26, Math.max(3, rain[i] * 2.2), 1) })
  return `viewBox="0 0 610 300">${P(band, 'ha-v2')}<g class="mv">${P(mid, 'ha-lit')}${P(hot, 'ha-h2')}</g>${P(wet, 'ha-v')}`
}
function vastu() {
  const r = rnd(23), R = [[0, 3, 5, 1], [7, 7, 8, 8], [6, 0, 2, 8], [0, 8, 8, 0], [2, 0, 0, 5]]; let g = '', on = '', C = 31, X = 90
  const in1 = (a, b) => R.some(([r0, c0, c1, r1]) => a >= r0 && a <= r1 && b >= c0 && b <= c1)
  for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) if (!in1(a, b)) g += cell(r, X + b * C + C / 2, 10 + a * C + C / 2, C - 3, C - 3, 1)
  for (const [r0, c0, c1, r1] of R) { const x0 = X + c0 * C + 1.5, x1 = X + (c1 + 1) * C - 1.5, y0 = 10 + r0 * C + 1.5, y1 = 10 + (r1 + 1) * C - 1.5; on += round([[x0, y0 + r()], [x1, y0], [x1 - r(), y1], [x0, y1 - r()]], 9) }
  return `viewBox="0 0 460 300">${P(g, 'ha-dim').replace('class="ha-dim"', 'class="ha-g"')}<g class="mv">${P(on, 'ha-v')}</g>`
}
const art = { 'tools.massing': massing, 'tools.sun': sun, 'tools.wind': wind, 'tools.tropical': tropical, 'tools.vaastu': vastu }
/** The whole <svg> for a tool, or '' for one with no picture. */
export const picture = (id) => (art[id] ? `<svg aria-hidden="true" ${art[id]()}</svg>` : '')
