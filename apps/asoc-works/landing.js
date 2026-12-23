// asoc.works's front page for now: "Building up to something great." over a small building that assembles out of
// cells. Rendered once when the Worker loads: plain HTML and SVG, no script, no web fonts beyond the house's own
// Poppins and JetBrains Mono (served through this Worker from the house), no analytics. Reduced motion shows the
// finished building at once.

// the same seam grammar as asoc.tools's segmented buttons (Hyle's HyleSeam): "/" walls at ~0.27, a 3 px strip of
// ground, rounded corners; each wall leans a little differently, from a fixed seed, so it is the same on every visit
const SLOPE = 0.2714, GAP = 3

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

function rounded(pts, r) {
  const n = pts.length, seg = []
  for (let i = 0; i < n; i++) {
    const v = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1])
    const k = Math.min(r, la / 2, lb / 2)
    seg.push([[v[0] + (a[0] - v[0]) * k / la, v[1] + (a[1] - v[1]) * k / la], v, [v[0] + (b[0] - v[0]) * k / lb, v[1] + (b[1] - v[1]) * k / lb]])
  }
  const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)
  let d = 'M' + f(seg[0][2])
  for (let i = 1; i <= n; i++) { const s = seg[i % n]; d += 'L' + f(s[0]) + 'Q' + f(s[1]) + ' ' + f(s[2]) }
  return d + 'Z'
}

// three masses standing on one ground line; each storey is a row of cells packed along leaning walls
const GROUND = 286, STOREY = 30
const MASSES = [
  { x: 36, w: 168, storeys: 4, cells: [2, 3] },
  { x: 214, w: 196, storeys: 7, cells: [3, 2, 3, 4] },
  { x: 420, w: 144, storeys: 3, cells: [2, 3] },
]

// every cell of the building: its outline, which mass and storey it belongs to, and its centre
export function geometry() {
  const rand = rng(23122026)
  const cells = []
  MASSES.forEach((m, mi) => {
    for (let s = 0; s < m.storeys; s++) {
      const top = GROUND - (s + 1) * STOREY + GAP / 2, bot = GROUND - s * STOREY - GAP / 2, h = bot - top
      const k = m.cells[(s + mi) % m.cells.length]
      // cut points along the storey, uneven but never too narrow
      const cuts = [], raw = Array.from({ length: k }, () => 0.7 + rand() * 0.6), sum = raw.reduce((a, b) => a + b, 0)
      let acc = m.x
      for (let i = 0; i < k - 1; i++) { acc += (raw[i] / sum) * m.w; cuts.push(acc) }
      const runs = cuts.map(() => h * SLOPE * (0.85 + rand() * 0.3))
      for (let i = 0; i < k; i++) {
        const l = i ? cuts[i - 1] : m.x, r = i < k - 1 ? cuts[i] : m.x + m.w
        let tl = l, bl = l, tr = r, br = r
        if (i > 0) { const q = runs[i - 1]; tl = l + q / 2 + GAP / 2; bl = l - q / 2 + GAP / 2 }
        if (i < k - 1) { const q = runs[i]; tr = r + q / 2 - GAP / 2; br = r - q / 2 - GAP / 2 }
        cells.push({ d: rounded([[tl, top], [tr, top], [br, bot], [bl, bot]], 5 + rand() * 2), mi, s, i, cx: (tl + tr + bl + br) / 4, cy: (top + bot) / 2 })
      }
    }
  })
  return cells
}

export function building() {
  const cells = geometry()
  // a few nuclei, placed off-centre and unevenly; one cell, high on the tallest mass, is still growing
  const nuclei = new Set([3, 9, 17, 26, 31].filter((i) => i < cells.length))
  const growing = cells.reduce((best, c, i) => (c.mi === 1 && (best < 0 || c.s > cells[best].s || (c.s === cells[best].s && c.i === 1)) ? i : best), -1)
  // build order: storey by storey from the ground, the three masses rising together
  const order = cells.map((c, i) => [c.s * 4 + c.mi + c.i * 0.35, i]).sort((a, b) => a[0] - b[0])
  const delay = new Map(order.map(([, i], n) => [i, Math.round(n * 55)]))
  const svg = cells.map((c, i) => {
    const cls = i === growing ? 'c grow' : 'c'
    const nuc = nuclei.has(i) ? `<circle class="n" cx="${(c.cx + (i % 2 ? 9 : -11)).toFixed(1)}" cy="${(c.cy + (i % 3) - 1).toFixed(1)}" r="2.6"/>` : ''
    return `<g class="${cls}" style="--d:${delay.get(i)}ms"><path d="${c.d}"/>${nuc}</g>`
  }).join('')
  return { svg, last: Math.max(...delay.values()) }
}

export function landing({ house, tools }) {
  const { svg, last } = building()
  const after = last + 520
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>asoc.works · building up to something great</title>
<meta name="description" content="Architecture, apps and product design from A System of Cells. Building up to something great." />
<link rel="canonical" href="https://asoc.works/" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<meta property="og:title" content="asoc.works" />
<meta property="og:description" content="Building up to something great." />
<style>
@font-face{font-family:'Poppins';font-weight:200;font-display:swap;src:url(/fonts/home/Poppins-200-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:300;font-display:swap;src:url(/fonts/home/Poppins-300-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:500;font-display:swap;src:url(/fonts/home/Poppins-500-latin.woff2) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:400;font-display:swap;src:url(/fonts/home/JetBrainsMono-400-latin.woff2) format('woff2')}
:root{--sans:'Poppins',system-ui,-apple-system,'Segoe UI',sans-serif;--mono:'JetBrains Mono',ui-monospace,Menlo,monospace;
  --ground:#fff;--ink:#07070A;--mute:#55555E;--hair:#DADADF;--vio:#7867E6;--radium:#CCEC75;--ease:cubic-bezier(.2,.7,.2,1);color-scheme:light}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;background:var(--ground);color:var(--ink);font:16px/1.6 var(--sans);font-weight:300;-webkit-font-smoothing:antialiased}
a{color:inherit}
/* the shared Apps / Work / Tools bar, as on asystemofcells.com and asoc.tools */
.hb{position:sticky;top:0;z-index:20;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 4% 12px;pointer-events:none}
.hb>*{pointer-events:auto}
.hb-mark{justify-self:start;display:inline-flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink);min-height:44px}
.hb-mark svg{width:26px;height:24px}.hb-mark .r{fill:currentColor}.hb-mark .n{fill:#8E7BFF}
.hb-name{font-family:var(--mono);font-size:13px;letter-spacing:.02em;color:var(--mute)}.hb-name b{font-weight:400;color:var(--ink)}
.hb-bar{display:flex;align-items:center;gap:clamp(14px,4vw,26px);height:50px;padding:0 clamp(16px,4vw,26px);border-radius:999px;border:1px solid var(--hair);background:rgb(255 255 255/.72);-webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2);box-shadow:0 10px 28px -14px rgb(7 7 10/.35),0 1px 2px rgb(7 7 10/.06)}
.hb-bar a{position:relative;display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:300;color:var(--mute);text-decoration:none}
.hb-bar a:hover{color:var(--ink)}
.hb-bar a[aria-current]{color:var(--ink);font-weight:500}
.hb-bar a[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:10px;height:1px;background:currentColor}
@media (max-width:620px){.hb{grid-template-columns:auto 1fr}.hb-name{display:none}.hb-bar{justify-self:center}}

main{display:grid;align-content:center;justify-items:center;gap:clamp(18px,4vh,36px);padding:24px 5% 40px;text-align:center}
.site{width:min(640px,100%);height:auto;overflow:visible}
.site .ground{stroke:var(--ink);stroke-width:1;opacity:.5}
.c path{fill:#F5F4FA;stroke:rgb(120 103 230/.55);stroke-width:1}
.c .n{fill:var(--vio)}
.c{transform-box:fill-box;transform-origin:50% 100%;animation:rise .5s var(--ease) both;animation-delay:var(--d)}
.grow path{fill:var(--radium);stroke:#8DAA2A}
.grow{animation:rise .5s var(--ease) both,breathe 3.2s ease-in-out ${after}ms infinite;animation-delay:var(--d),${after}ms}
@keyframes rise{from{opacity:0;transform:translateY(12px) scale(.94)}to{opacity:1;transform:none}}
@keyframes breathe{50%{transform:scale(1.035)}}
h1{margin:0;font-weight:200;font-size:clamp(2rem,6.4vw,4.2rem);line-height:1.06;letter-spacing:-.025em;max-width:16ch}
.sub{margin:0;color:var(--mute);max-width:44ch}
.fade{animation:fade .7s var(--ease) both;animation-delay:${Math.round(after * 0.55)}ms}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.go{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 22px;margin-top:4px}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:0 22px;border-radius:999px;border:1px solid var(--ink);background:var(--ink);color:var(--ground);font-weight:500;text-decoration:none}
.lnk{display:inline-flex;align-items:center;min-height:44px;font-family:var(--mono);font-size:13px;color:var(--mute);text-decoration:none;border-bottom:1px solid var(--hair)}
.lnk:hover{color:var(--ink);border-color:var(--ink)}
footer{padding:20px 4% calc(20px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--hair);display:flex;flex-wrap:wrap;gap:8px 22px;font-family:var(--mono);font-size:12px;color:var(--mute)}
footer a{text-decoration:none;padding:6px 0}footer a:hover{color:var(--ink)}
:focus-visible{outline:2px solid var(--vio);outline-offset:3px;border-radius:4px}
@media (prefers-reduced-motion:reduce){.c,.grow,.fade{animation:none}}
</style>
</head>
<body>
<header class="hb">
  <a class="hb-mark" href="${house}/" aria-label="asystemofcells, home"><svg viewBox="0 0 60 56" aria-hidden="true"><path class="r" fill-rule="evenodd" d="M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49ZM37.97 6.52Q50.19 10.22 53.11 22.33T46.95 42.70T28.38 50.02T12.00 41.08T7.62 22.77T17.94 7.64T37.97 6.52Z"/><path class="n" d="M30.9 24.0a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0Z"/></svg><span class="hb-name">asoc<b>.works</b></span></a>
  <nav class="hb-bar" aria-label="asystemofcells sites"><a href="${house}/">Apps</a><a href="/" aria-current="true">Works</a><a href="${tools}/">Tools</a></nav>
</header>
<main>
  <svg class="site" viewBox="20 60 560 236" role="img" aria-label="A small building assembling itself out of cells">${svg}<line class="ground" x1="24" y1="287.5" x2="576" y2="287.5"/></svg>
  <h1 class="fade">Building up to something great.</h1>
  <p class="sub fade">Architecture, apps and product design from A System of Cells. The full site is on its way.</p>
  <div class="go fade"><a class="btn" href="/commission/">Commission a building</a><a class="lnk" href="${tools}/architects/">Tools for architects</a><a class="lnk" href="/practice/">The practice so far</a></div>
</main>
<footer><span>© ${new Date().getUTCFullYear()} asystemofcells</span><a href="${house}/about/">About</a><a href="${house}/privacy/">Privacy</a><a href="${house}/contact/">Contact</a></footer>
</body>
</html>`
}
