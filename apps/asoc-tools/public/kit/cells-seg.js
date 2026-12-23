// asoc cell segments: draws each segmented choice as cells with walls between them, and keeps the chosen state
// readable by screen readers. See cells-seg.css.
(() => {
  const SEL = '.seg,.nooz-seg,.cseg'
  const NS = 'http://www.w3.org/2000/svg'
  const isOn = (b) => b.classList.contains('active') || b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true'
  const sync = (b) => { const on = b.classList.contains('active') || b.classList.contains('is-active'); if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on)) }

  // a closed polygon with each corner rounded by its own radius (clamped to half of each adjoining edge)
  function rounded(pts, radii) {
    const n = pts.length, seg = []
    for (let i = 0; i < n; i++) {
      const v = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
      const la = Math.hypot(a[0] - v[0], a[1] - v[1]) || 1, lb = Math.hypot(b[0] - v[0], b[1] - v[1]) || 1
      const r = Math.min(radii[i], la / 2, lb / 2)
      seg.push([[v[0] + (a[0] - v[0]) * r / la, v[1] + (a[1] - v[1]) * r / la], v, [v[0] + (b[0] - v[0]) * r / lb, v[1] + (b[1] - v[1]) * r / lb]])
    }
    const f = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)
    let d = 'M' + f(seg[0][2])
    for (let i = 1; i <= n; i++) { const s = seg[i % n]; d += 'L' + f(s[0]) + 'Q' + f(s[1]) + ' ' + f(s[2]) }
    return d + 'Z'
  }
  const seedOf = (s) => { let x = 2166136261; for (const c of String(s)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0 }
  const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

  // A row of buttons is drawn as a strip of tissue: neighbours share a wall that leans by its own amount, either way,
  // and sometimes bends once, so a cell has four to six rounded corners; a thin even strip of ground runs between
  // them. Rows of one choice (a .seg followed straight by another) share a gently uneven horizontal wall, so they fit
  // into each other instead of stacking as two strips. Everything comes from a fixed seed per control, so the shapes
  // are the same on every visit.
  const GAPX = 3
  function curve(rand, x0, x1, amp) {
    const knots = [], n = Math.max(2, Math.round((x1 - x0) / 70) + 1)
    for (let i = 0; i < n; i++) knots.push([x0 + (x1 - x0) * i / (n - 1), (rand() * 2 - 1) * amp])
    const at = (x) => { for (let i = 1; i < knots.length; i++) if (x <= knots[i][0]) { const [a, fa] = knots[i - 1], [b, fb] = knots[i]; return fa + (fb - fa) * (x - a) / (b - a || 1) } return knots[knots.length - 1][1] }
    return { knots, at }
  }
  // the points of an edge from x=l to x=r along y = base + f(x), including the curve's knots in between
  function edge(l, r, base, f, rev) {
    const pts = [[l, base + f.at(l)]]
    for (const [x] of f.knots) if (x > l + 4 && x < r - 4) pts.push([x, base + f.at(x)])
    pts.push([r, base + f.at(r)])
    return rev ? pts.reverse() : pts
  }

  function draw(g) {
    const svg = g.querySelector(':scope > svg.cseg-walls')
    const btns = [...g.querySelectorAll(':scope > button')].filter((b) => b.offsetParent !== null)
    if (!svg || !btns.length) return
    const gr = g.getBoundingClientRect(), W = gr.width, h = gr.height
    if (!h || !W) return
    svg.setAttribute('viewBox', `0 0 ${W} ${h}`)
    const rand = rng(seedOf(location.pathname + '|' + (g.dataset.csegI || 0)))
    // the horizontal walls: shared with the row above and the row below when the choice runs over several rows
    const prev = g.previousElementSibling && g.previousElementSibling.matches(SEL) ? g.previousElementSibling : null
    const next = g.nextElementSibling && g.nextElementSibling.matches(SEL) ? g.nextElementSibling : null
    const flat = { knots: [], at: () => 0 }
    const wallBetween = (a, b) => { const r2 = rng(seedOf(location.pathname + '|w|' + (a.dataset.csegI || 0))); return curve(r2, -10, Math.max(a.getBoundingClientRect().width, b.getBoundingClientRect().width) + 10, 2.2) }
    let topF = flat, topBase = 0.5, botF = flat, botBase = h - 0.5
    if (prev) { const pr = prev.getBoundingClientRect(), mid = (pr.bottom + gr.top) / 2 - gr.top; topF = wallBetween(prev, g); topBase = mid + GAPX / 2 }
    if (next) { const nr = next.getBoundingClientRect(), mid = (gr.bottom + nr.top) / 2 - gr.top; botF = wallBetween(g, next); botBase = mid - GAPX / 2 }
    // a slight unevenness on the outer top and bottom too
    if (!prev) topF = curve(rand, -10, W + 10, 0.6)
    if (!next) botF = curve(rand, -10, W + 10, 0.6)
    // the vertical walls
    const xs = btns.map((b) => { const r = b.getBoundingClientRect(); return [r.left - gr.left, r.right - gr.left] })
    const walls = btns.slice(1).map((_, k) => {
      const x = (xs[k][1] + xs[k + 1][0]) / 2, span = Math.min(xs[k][1] - xs[k][0], xs[k + 1][1] - xs[k + 1][0])
      const lean = (rand() * 2 - 1) * Math.min(h * 0.3, span * 0.18)
      const bend = rand() < 0.45 ? { y: h * (0.35 + rand() * 0.3), dx: (rand() * 2 - 1) * Math.min(h * 0.14, span * 0.08) } : null
      return { x, lean, bend }
    })
    // a wall as points from top to bottom, moved sideways by `off`
    const wallPts = (w, off) => {
      const top = [w.x + w.lean / 2 + off, topBase + topF.at(w.x)], bot = [w.x - w.lean / 2 + off, botBase + botF.at(w.x)]
      if (!w.bend) return [top, bot]
      return [top, [w.x + (w.lean / 2) * (1 - 2 * w.bend.y / h) + w.bend.dx + off, w.bend.y], bot]
    }
    const paths = btns.map((b, i) => {
      const left = i > 0 ? wallPts(walls[i - 1], GAPX / 2) : null, right = i < btns.length - 1 ? wallPts(walls[i], -GAPX / 2) : null
      const l = left ? left[0][0] : 0.5, r = right ? right[0][0] : W - 0.5
      const lb = left ? left[left.length - 1][0] : 0.5, rb = right ? right[right.length - 1][0] : W - 0.5
      const pts = [], radii = []
      const push = (p, rad) => { pts.push(p); radii.push(rad) }
      // top edge, left to right
      const top = edge(l, r, topBase, topF, false)
      top.forEach((p, j) => push(p, j === 0 || j === top.length - 1 ? (j === 0 ? (left ? 5 : 8) : (right ? 5 : 8)) : 40))
      // right wall, top to bottom (its middle bend, if any)
      if (right && right.length === 3) push(right[1], 9)
      // bottom edge, right to left
      const bot = edge(lb, rb, botBase, botF, true)
      bot.forEach((p, j) => push(p, j === 0 || j === bot.length - 1 ? (j === 0 ? (right ? 5 : 8) : (left ? 5 : 8)) : 40))
      // left wall, bottom to top
      if (left && left.length === 3) push(left[1], 9)
      if (!left) { pts[0] = [0.5, pts[0][1]]; pts[pts.length - 1] = [0.5, pts[pts.length - 1][1]] }
      return { b, d: rounded(pts, radii) }
    })
    svg.replaceChildren(...paths.map(({ b, d }) => {
      const p = document.createElementNS(NS, 'path')
      p.setAttribute('d', d)
      if (isOn(b)) p.classList.add('is-on')
      if (b.disabled) p.classList.add('is-off')
      if (b.matches(':hover')) p.classList.add('is-hover')
      return p
    }))
  }

  let n = 0
  const ro = new ResizeObserver((es) => es.forEach((e) => { draw(e.target); for (const s of [e.target.previousElementSibling, e.target.nextElementSibling]) if (s && s.matches && s.matches(SEL)) draw(s) }))
  function prep(g) {
    if (g.dataset.cseg) return
    g.dataset.cseg = '1'
    g.dataset.csegI = String(n++)
    if (!g.hasAttribute('role')) g.setAttribute('role', 'group')
    const label = g.previousElementSibling
    if (!g.hasAttribute('aria-label') && !g.hasAttribute('aria-labelledby') && label && /group-label|label/.test(label.className)) g.setAttribute('aria-label', label.textContent.trim())
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('class', 'cseg-walls')
    svg.setAttribute('aria-hidden', 'true')
    g.prepend(svg)
    for (const b of g.querySelectorAll(':scope > button')) {
      if (!b.hasAttribute('type')) b.type = 'button'
      sync(b)
      b.addEventListener('pointerenter', () => draw(g))
      b.addEventListener('pointerleave', () => requestAnimationFrame(() => draw(g)))
    }
    ro.observe(g)
    draw(g)
  }
  const scan = (root) => { if (root.matches && root.matches(SEL)) prep(root); root.querySelectorAll && root.querySelectorAll(SEL).forEach(prep) }
  const start = () => {
    scan(document)
    new MutationObserver((ms) => {
      const touched = new Set()
      for (const m of ms) {
        if (m.type === 'attributes') {
          const b = m.target
          if (b.tagName === 'BUTTON' && b.parentElement && b.parentElement.matches(SEL)) { sync(b); touched.add(b.parentElement) }
        } else m.addedNodes.forEach((x) => x.nodeType === 1 && x.tagName !== 'svg' && x.tagName !== 'path' && scan(x))
      }
      touched.forEach(draw)
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'disabled', 'aria-pressed'] })
    if (document.fonts) document.fonts.ready.then(() => document.querySelectorAll(SEL).forEach(draw))
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start()
})()
