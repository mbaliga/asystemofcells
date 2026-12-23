// asoc cell segments: draws each segmented choice's cell walls and keeps the chosen state readable by screen
// readers. See cells-seg.css. The walls follow Hyle's seam grammar: "/" seams at slope ~0.27 (Hyle's HyleSeam.SLOPE),
// a 3 px strip of ground, 8 px outer corners. Each seam leans a little differently, from a fixed table, so a row is
// irregular like cell walls but the same on every visit.
(() => {
  const SEL = '.seg,.nooz-seg,.cseg'
  const NS = 'http://www.w3.org/2000/svg'
  const SLOPE = 0.2714, GAP = 3, R = 8, RS = 5
  const LEAN = [0.06, -0.09, 0.12, -0.03, 0.08, -0.12, 0.02, -0.06]
  const isOn = (b) => b.classList.contains('active') || b.classList.contains('is-active') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true'
  const sync = (b) => { const on = b.classList.contains('active') || b.classList.contains('is-active'); if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on)) }

  // a closed polygon with each corner rounded by its own radius (clamped to half of each adjoining edge)
  function rounded(pts, radii) {
    const n = pts.length, seg = []
    for (let i = 0; i < n; i++) {
      const v = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
      const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1])
      const r = Math.min(radii[i], la / 2, lb / 2)
      seg.push([[v[0] + (a[0] - v[0]) * r / la, v[1] + (a[1] - v[1]) * r / la], v, [v[0] + (b[0] - v[0]) * r / lb, v[1] + (b[1] - v[1]) * r / lb]])
    }
    const f = (p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)
    let d = 'M' + f(seg[0][2])
    for (let i = 1; i <= n; i++) { const s = seg[i % n]; d += 'L' + f(s[0]) + 'Q' + f(s[1]) + ' ' + f(s[2]) }
    return d + 'Z'
  }

  function draw(g) {
    const svg = g.querySelector(':scope > svg.cseg-walls')
    const btns = [...g.querySelectorAll(':scope > button')].filter((b) => b.offsetParent !== null)
    if (!svg || !btns.length) return
    const gr = g.getBoundingClientRect()
    const h = gr.height
    if (!h || !gr.width) return
    svg.setAttribute('viewBox', `0 0 ${gr.width} ${h}`)
    // seam k sits on the boundary between button k and k+1; its run (dx over the full height) leans a little
    const seed = (+g.dataset.csegI || 0) * 3
    const run = btns.slice(1).map((_, k) => h * SLOPE * (1 + LEAN[(seed + k) % LEAN.length]))
    const xs = btns.map((b) => { const r = b.getBoundingClientRect(); return [r.left - gr.left, r.right - gr.left] })
    const paths = btns.map((b, i) => {
      const [l, r] = xs[i]
      // top-left / bottom-left x, top-right / bottom-right x
      let tl = l, bl = l, tr = r, br = r
      if (i > 0) { const s = run[i - 1]; tl = l + s / 2 + GAP / 2; bl = l - s / 2 + GAP / 2 }
      if (i < btns.length - 1) { const s = run[i]; tr = r + s / 2 - GAP / 2; br = r - s / 2 - GAP / 2 }
      const radii = [i > 0 ? RS : R, i < btns.length - 1 ? RS : R, i < btns.length - 1 ? RS : R, i > 0 ? RS : R]
      // a touch of unevenness in the outer corners too, from the same fixed table
      if (i === 0) { radii[0] += 1; radii[3] -= 1 }
      if (i === btns.length - 1) { radii[1] -= 1; radii[2] += 1 }
      return { b, d: rounded([[tl, 0.5], [tr, 0.5], [br, h - 0.5], [bl, h - 0.5]], radii) }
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
  const ro = new ResizeObserver((es) => es.forEach((e) => draw(e.target)))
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
