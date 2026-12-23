// asoc.works, the full site (draft): Architecture, Apps and Product Design in turn, under one building that rises as
// you read. Architecture is the ground floor, the apps are the floors above, product design is the top, and the page
// ends on the finished building with one cell still growing. Plain HTML and SVG, one small script that only adds a
// class when a section comes into view; no analytics, nothing sent anywhere. Reduced motion shows everything at once.
//
// Not live: worker.js still serves landing.js at "/". It switches over only on the owner's yes.
//
// PLACEHOLDERS are marked in the page itself (class "ph") so nothing reads as finished work:
//   - built work for Architecture: titles, photographs and words come from the owner (see content/work in asoc-com)
//   - which Product Design projects to show, and their pictures: the owner picks from mdhv.xyz

import { geometry } from './landing.js'

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

// a rounded polygon path, as in landing.js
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

// a cell wall for a card of w x h, composed like a plant cell rather than a blob: four corners near the card's own,
// each nudged a little, and on some sides a shallow kink where the wall meets a neighbour. Same seed, same cell.
function cellPath(seed, w, h, r = 14) {
  const rand = rng(seed), j = (k) => (rand() - 0.5) * 2 * k
  const dx = Math.min(w, h) * 0.05, dy = Math.min(w, h) * 0.05
  const tl = [2 + Math.abs(j(dx)), 2 + Math.abs(j(dy))], tr = [w - 2 - Math.abs(j(dx)), 2 + Math.abs(j(dy))]
  const br = [w - 2 - Math.abs(j(dx)), h - 2 - Math.abs(j(dy))], bl = [2 + Math.abs(j(dx)), h - 2 - Math.abs(j(dy))]
  const pts = [tl]
  const kink = (a, b, out) => { const t = 0.35 + rand() * 0.3; return [a[0] + (b[0] - a[0]) * t + out[0], a[1] + (b[1] - a[1]) * t + out[1]] }
  if (rand() < 0.5) pts.push(kink(tl, tr, [0, -Math.abs(j(dy * 0.9))]))
  pts.push(tr)
  if (rand() < 0.5) pts.push(kink(tr, br, [Math.abs(j(dx * 0.9)), 0]))
  pts.push(br)
  if (rand() < 0.5) pts.push(kink(br, bl, [0, Math.abs(j(dy * 0.9))]))
  pts.push(bl)
  if (rand() < 0.5) pts.push(kink(bl, tl, [-Math.abs(j(dx * 0.9)), 0]))
  return rounded(pts, r)
}

// the building, drawn up to a storey: cells below are built, the rest are faint scaffolding
const CELLS = geometry()
const TOP = Math.max(...CELLS.map((c) => c.s))
const GROW = CELLS.reduce((b, c, i) => (c.mi === 1 && (b < 0 || c.s > CELLS[b].s || (c.s === CELLS[b].s && c.i === 1)) ? i : b), -1)
function elevation(upTo, { grow = false, label = '' } = {}) {
  const cells = CELLS.map((c, i) => {
    const built = c.s <= upTo
    const cls = built ? (grow && i === GROW ? 'b g' : 'b') : 's'
    return `<path class="${cls}" style="--d:${c.s * 70 + c.mi * 40 + c.i * 25}ms" d="${c.d}"/>`
  }).join('')
  return `<svg class="elev" viewBox="20 60 560 236" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${cells}<line class="gl" x1="24" y1="287.5" x2="576" y2="287.5"/></svg>`
}

const TISSUES = [
  ['daily-cells', 'For every day'],
  ['ambient-cells', 'Always on'],
  ['maker-cells', 'For makers'],
  ['connective-tissue', 'Underneath'],
]
const STATUS = { live: 'Out now', beta: 'In beta', building: 'Being built', soon: 'Planned' }

export function appHref(cell, house) {
  if (cell.isHub && cell.hubUrl) return cell.hubUrl
  if (cell.path) return house + cell.path
  return `${house}/${cell.slug}/`
}

function appCard(cell, house) {
  const w = 220, h = 150
  return `<li><a class="app" href="${esc(appHref(cell, house))}" style="--a:${esc(cell.accent || '#7867E6')}">
<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="${cellPath(hash(cell.slug), w, h)}"/></svg>
<b>${esc(cell.name)}</b><span>${esc(cell.oneLiner)}</span><i>${esc(STATUS[cell.status] || '')}</i></a></li>`
}

// Product Design: the owner picks which mdhv.xyz projects belong here. Until then these slots stay marked.
// A project made with Tulika Pandey carries her credit, linked to her portfolio, and says what Madhav's part was.
const PD_SLOTS = 5

// Credit lines for work made with Tulika Pandey, drafted from what Madhav has said (he can correct them). Her name
// always links to her portfolio in one click. Not shown until he picks the projects.
export const TULIKA = { name: 'Tulika Pandey', url: 'https://www.atomof.me', site: 'atomof.me' }
export const PD_CREDITS = {
  // projects where he managed the work and did a share of the design himself
  led: ['pi', 'izak', 'recruitment'],
  ledLine: 'Designed with <a href="https://www.atomof.me">Tulika Pandey</a>. Madhav led the project and did part of the design himself.',
  // projects named only in passing, as work he managed
  passing: ['Agent Experience Pattern', 'MO TV Super App', 'Advise', 'Organisation View'],
  passingLine: 'Madhav also managed Agent Experience Pattern, the MO TV super app, Advise and Organisation View, all designed with <a href="https://www.atomof.me">Tulika Pandey</a>.',
}

export function site({ house, tools, apps, self = "", fonts = "self", noindex = false }) {
  const shown = apps.filter((c) => !c.hidden)
  const tissues = TISSUES.map(([id, name]) => {
    const list = shown.filter((c) => c.tissue === id)
    if (!list.length) return ''
    return `<div class="tissue"><h3>${esc(name)}</h3><ul class="flow" role="list">${list.map((c) => appCard(c, house)).join('')}</ul></div>`
  }).join('')

  const plans = [0, 1, 2].map((i) => `<li class="plan ph"><svg viewBox="0 0 240 170" aria-hidden="true"><path d="${cellPath(9000 + i, 240, 170, 22)}"/><path class="room" d="${cellPath(9100 + i, 120, 80, 12)}" transform="translate(${30 + i * 18} ${36 + i * 8})"/></svg>
<b>Built work ${i + 1}</b><span>Placeholder. Photographs, plans and a few lines from Madhav go here, opened up to explore.</span></li>`).join('')

  const toolList = [
    ['sun/', 'Sun path and shadows'],
    ['wind/', 'Wind rose and ventilation'],
    ['tropical/', 'Tropical design tables'],
    ['vaastu/', 'Vastu grid'],
  ].map(([p, t]) => `<li><a href="${tools}/${p}">${esc(t)}</a></li>`).join('')

  const pd = Array.from({ length: PD_SLOTS }, (_, i) => `<li class="case ph"><div class="pic"><svg viewBox="0 0 300 200" aria-hidden="true"><path d="${cellPath(7000 + i, 300, 200, 26)}"/></svg></div>
<b>Project ${i + 1}</b><span>Placeholder. Madhav picks this from mdhv.xyz.${i === 1 ? ' Work made with Tulika Pandey shows her credit here, linked to <a href="https://www.atomof.me">atomof.me</a>, with Madhav&rsquo;s part stated.' : ''}</span></li>`).join('')

  const fontCss = fonts === 'tools'
    ? `<style>
@font-face{font-family:'Poppins';font-weight:200;font-display:swap;src:url(/fonts/Poppins-200-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:300;font-display:swap;src:url(/fonts/Poppins-300-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:500;font-display:swap;src:url(/fonts/Poppins-500-latin.woff2) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:400;font-display:swap;src:url(/fonts/JetBrainsMono-400-latin.woff2) format('woff2')}
</style>`
    : fonts === 'google'
    ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono&family=Poppins:wght@200;300;500&display=swap">`
    : `<style>
@font-face{font-family:'Poppins';font-weight:200;font-display:swap;src:url(/fonts/home/Poppins-200-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:300;font-display:swap;src:url(/fonts/home/Poppins-300-latin.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:500;font-display:swap;src:url(/fonts/home/Poppins-500-latin.woff2) format('woff2')}
@font-face{font-family:'JetBrains Mono';font-weight:400;font-display:swap;src:url(/fonts/home/JetBrainsMono-400-latin.woff2) format('woff2')}
</style>`

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>asoc.works · building up to something great</title>
<meta name="claude:search" content="Draft of a studio website in three parts, architecture, apps and product design, under a drawing of a building made of cells that rises storey by storey as you scroll. Light page, thin type, violet and lime accents. Some project slots are marked as placeholders." />
<meta name="description" content="Architecture, apps and product design from A System of Cells, the studio of Madhav Baliga in Hyderabad." />
<link rel="canonical" href="https://asoc.works/" />${noindex ? '\n<meta name="robots" content="noindex, nofollow" />' : ''}
${fontCss}
<style>
:root{--sans:'Poppins',system-ui,-apple-system,'Segoe UI',sans-serif;--mono:'JetBrains Mono',ui-monospace,Menlo,monospace;
  --ground:#fff;--ink:#07070A;--mute:#55555E;--hair:#DADADF;--tile:#F5F4FA;--vio:#7867E6;--radium:#CCEC75;--ease:cubic-bezier(.2,.7,.2,1);color-scheme:light}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:80px}
body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.6 var(--sans);font-weight:300;-webkit-font-smoothing:antialiased;overflow-x:clip}
a{color:inherit}
h1,h2,h3{font-weight:200;letter-spacing:-.025em;line-height:1.05;margin:0}
p{margin:0}
ul{list-style:none;margin:0;padding:0}

/* the shared Apps / Work / Tools bar */
.hb{position:sticky;top:0;z-index:20;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 4% 12px;pointer-events:none}
.hb>*{pointer-events:auto}
.hb-mark{justify-self:start;display:inline-flex;align-items:center;gap:10px;text-decoration:none;min-height:44px}
.hb-mark svg{width:26px;height:24px}.hb-mark .r{fill:currentColor}.hb-mark .n{fill:#8E7BFF}
.hb-name{font-family:var(--mono);font-size:13px;color:var(--mute)}.hb-name b{font-weight:400;color:var(--ink)}
.hb-bar{display:flex;align-items:center;gap:clamp(14px,4vw,26px);height:50px;padding:0 clamp(16px,4vw,26px);border-radius:999px;border:1px solid var(--hair);background:rgb(255 255 255/.72);-webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2);box-shadow:0 10px 28px -14px rgb(7 7 10/.35),0 1px 2px rgb(7 7 10/.06)}
.hb-bar a{position:relative;display:inline-flex;align-items:center;min-height:44px;font-size:15px;color:var(--mute);text-decoration:none}
.hb-bar a:hover{color:var(--ink)}
.hb-bar a[aria-current]{color:var(--ink);font-weight:500}
.hb-bar a[aria-current]::after{content:"";position:absolute;left:0;right:0;bottom:10px;height:1px;background:currentColor}
@media (max-width:620px){.hb{grid-template-columns:auto 1fr}.hb-name{display:none}.hb-bar{justify-self:center}}

/* the building */
.elev{display:block;width:100%;height:auto;overflow:visible}
.elev .gl{stroke:var(--ink);stroke-width:1;opacity:.45}
.elev path{stroke-width:1;transition:fill .6s var(--ease),stroke .6s var(--ease),opacity .6s var(--ease);transition-delay:var(--d)}
.elev .s{fill:none;stroke:#C4C2D0;stroke-dasharray:3 4}
.elev .b{fill:#ECEAF7;stroke:rgb(120 103 230/.55)}
.elev .g{fill:var(--radium);stroke:#8DAA2A}
.js .rise:not(.in) .elev .b{fill:transparent;stroke:var(--hair);opacity:.6}
.in .elev .g{animation:breathe 3.2s ease-in-out 1.2s infinite;transform-box:fill-box;transform-origin:50% 100%}
@keyframes breathe{50%{transform:scale(1.04)}}

/* opening */
.open{display:grid;justify-items:center;text-align:center;gap:clamp(16px,3vh,28px);padding:clamp(10px,4vh,40px) 5% clamp(56px,10vh,110px)}
.open .elev{width:min(620px,100%)}
.open h1{font-size:clamp(2.2rem,7vw,4.6rem);max-width:15ch}
.open p{color:var(--mute);max-width:46ch}
.toc{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 28px;margin-top:6px}
.toc a{display:inline-flex;align-items:center;min-height:44px;font-size:15px;text-decoration:none;color:var(--mute);gap:8px}
.toc a::after{content:"↓";font-family:var(--mono);font-size:12px}
.toc a:hover{color:var(--ink)}

/* a section: the building on one side, a growing storey count beside its title */
.part{padding:clamp(64px,12vh,140px) 5%;max-width:1240px;margin:0 auto}
.part-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:24px 6%;align-items:end;margin-bottom:clamp(36px,6vh,64px)}
.part-head h2{font-size:clamp(2.4rem,7.5vw,5.4rem)}
.part-head p{color:var(--mute);max-width:44ch;margin-top:16px;font-size:17px}
.part-head .elev{opacity:.95}
@media (max-width:760px){.part-head{grid-template-columns:1fr}.part-head .elev{width:62%;justify-self:end;order:-1}}
.ph{position:relative}
.ph::before{content:"Placeholder";position:absolute;top:10px;right:12px;z-index:2;font-family:var(--mono);font-size:11px;color:var(--vio);background:#fff;padding:1px 6px;border-radius:999px;border:1px solid rgb(120 103 230/.4)}

/* Architecture: a drawing sheet, hairline grid, plans and plain links */
#architecture{background-image:linear-gradient(var(--tile) 1px,transparent 1px),linear-gradient(90deg,var(--tile) 1px,transparent 1px);background-size:32px 32px;max-width:none}
#architecture>*{max-width:1240px;margin-left:auto;margin-right:auto}
.plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3vw,36px)}
.plan svg{display:block;width:100%;height:auto}
.plan svg path{fill:#fff;stroke:var(--ink);stroke-width:1;stroke-dasharray:5 5;opacity:.5}
.plan svg .room{fill:none;stroke:var(--vio);opacity:.7}
.plan b,.case b{display:block;font-weight:500;margin-top:12px}
.plan span,.case span{display:block;color:var(--mute);font-size:14px;max-width:38ch}
.arch-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 6%;margin-top:clamp(48px,8vh,88px);align-items:start}
.arch-row h3{font-size:clamp(1.6rem,3.6vw,2.3rem);margin-bottom:14px}
.arch-row p{color:var(--mute);max-width:42ch}
.tools{margin-top:14px;font-size:17px}
.tools a{display:flex;align-items:center;justify-content:space-between;min-height:48px;border-bottom:1px solid var(--hair);text-decoration:none}
.tools a::after{content:"↗";font-family:var(--mono);font-size:13px;color:var(--mute)}
.tools a:hover{border-color:var(--ink)}
.btn{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:var(--ink);color:var(--ground);font-weight:500;text-decoration:none;margin-top:20px}
.btn:hover{background:var(--vio)}
.lnk{display:inline-flex;align-items:center;min-height:44px;font-family:var(--mono);font-size:13px;color:var(--mute);text-decoration:none;border-bottom:1px solid var(--hair);margin-left:18px}
.lnk:hover{color:var(--ink);border-color:var(--ink)}
@media (max-width:760px){.arch-row{grid-template-columns:1fr}.lnk{margin-left:0;display:flex;width:max-content}}

/* Apps: a tissue of cells, one per app, in its own colour */
.tissue+.tissue{margin-top:clamp(36px,6vh,60px)}
.tissue h3{font-size:15px;font-weight:500;letter-spacing:0;margin-bottom:12px;color:var(--mute)}
.flow{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}
.flow,.plans,.cover{scrollbar-width:none}.flow::-webkit-scrollbar,.plans::-webkit-scrollbar,.cover::-webkit-scrollbar{display:none}
.app{position:relative;display:grid;align-content:start;gap:4px;width:100%;aspect-ratio:22/15;padding:22px 24px 18px;text-decoration:none;isolation:isolate}
.app svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;overflow:visible}
.app svg path{fill:color-mix(in srgb,var(--a) 11%,#fff);stroke:color-mix(in srgb,var(--a) 55%,#fff);stroke-width:1;transition:fill .3s var(--ease)}
.app:hover svg path,.app:focus-visible svg path{fill:color-mix(in srgb,var(--a) 22%,#fff)}
.app b{font-weight:500}
.app span{font-size:13px;line-height:1.45;color:var(--mute);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.app i{font-style:normal;font-family:var(--mono);font-size:11px;color:color-mix(in srgb,var(--a) 70%,var(--ink));margin-top:auto}
.apps-more{margin-top:28px}

/* Product Design: big pictures in one row that scrolls sideways, like a coverflow */
.cover{display:flex;gap:clamp(14px,2.4vw,28px);overflow-x:auto;scroll-snap-type:x mandatory;padding:10px max(5vw,calc(50vw - 620px)) 24px;margin:0 calc(50% - 50vw)}
.case{flex:0 0 min(78vw,420px);scroll-snap-align:center}
.pic svg{display:block;width:100%;height:auto}
.pic svg path{fill:var(--tile);stroke:var(--hair);stroke-width:1}
.case span a{color:var(--ink)}
@supports (animation-timeline:view()){
  .case{animation:flow linear both;animation-timeline:view(inline)}
  @keyframes flow{0%{transform:scale(.88);opacity:.55}45%,55%{transform:none;opacity:1}100%{transform:scale(.88);opacity:.55}}
}
.cover-nav{display:flex;gap:10px;margin-top:4px}
.cover-nav button{width:44px;height:44px;border-radius:999px;border:1px solid var(--hair);background:#fff;font:inherit;cursor:pointer}
.cover-nav button:hover{border-color:var(--ink)}
.pd-more{margin-top:18px;color:var(--mute)}
.pd-more a{color:var(--ink)}

/* phone: each tissue of apps becomes a sideways row too */
@media (max-width:620px){
  .flow{display:flex;flex-wrap:nowrap;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -5%;padding:4px 5% 10px}
  .flow li{flex:0 0 72vw;scroll-snap-align:center}
  .app{aspect-ratio:auto;min-height:150px}
  .plans{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -5%;padding:0 5% 8px}
  .plans li{flex:0 0 78vw;scroll-snap-align:center}
}

/* the end: the finished building */
.end{display:grid;justify-items:center;text-align:center;gap:22px;padding:clamp(70px,14vh,160px) 5% clamp(70px,12vh,130px);border-top:1px solid var(--hair)}
.end .elev{width:min(620px,100%)}
.end h2{font-size:clamp(2.6rem,8vw,5.6rem);max-width:14ch}
.end p{color:var(--mute);max-width:40ch}
.end .go{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 0}

footer{padding:20px 4% calc(20px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--hair);display:flex;flex-wrap:wrap;gap:8px 22px;font-family:var(--mono);font-size:12px;color:var(--mute)}
footer a{text-decoration:none;padding:6px 0}footer a:hover{color:var(--ink)}
:focus-visible{outline:2px solid var(--vio);outline-offset:3px;border-radius:6px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.elev path{transition:none}.in .elev .g{animation:none}.case{animation:none!important}}
</style>
</head>
<body>
<header class="hb">
  <a class="hb-mark" href="${house}/" aria-label="asystemofcells, home"><svg viewBox="0 0 60 56" aria-hidden="true"><path class="r" fill-rule="evenodd" d="M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49ZM37.97 6.52Q50.19 10.22 53.11 22.33T46.95 42.70T28.38 50.02T12.00 41.08T7.62 22.77T17.94 7.64T37.97 6.52Z"/><path class="n" d="M30.9 24.0a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0Z"/></svg><span class="hb-name">asoc<b>.works</b></span></a>
  <nav class="hb-bar" aria-label="asystemofcells sites"><a href="${house}/">Apps</a><a href="${self}/" aria-current="true">Works</a><a href="${tools}/">Tools</a></nav>
</header>
<main>
<section class="open rise" aria-labelledby="t">
  ${elevation(-1, { label: 'A building drawn as cells, not yet built' })}
  <h1 id="t">Building up to something great.</h1>
  <p>Architecture, apps and product design from A System of Cells, the studio of Madhav Baliga in Hyderabad.</p>
  <nav class="toc" aria-label="On this page"><a href="#architecture">Architecture</a><a href="#apps">Apps</a><a href="#product-design">Product design</a></nav>
</section>

<section id="architecture" class="part rise" aria-labelledby="a-t">
  <div class="part-head"><div><h2 id="a-t">Architecture</h2><p>Buildings in and around Hyderabad, from the first sketch to the site.</p></div>${elevation(1)}</div>
  <ul class="plans" role="list">${plans}</ul>
  <div class="arch-row">
    <div><h3>Ask for a building</h3><p>Tell Madhav about the site and what it needs to hold. He replies by email.</p><a class="btn" href="${self}/commission/">Commission a building</a></div>
    <div><h3>Tools for architects</h3><p>Free, and they run in your browser.</p><ul class="tools" role="list">${toolList}</ul><a class="lnk" href="${tools}/architects/">All of them on asoc.tools</a></div>
  </div>
</section>

<section id="apps" class="part rise" aria-labelledby="p-t">
  <div class="part-head"><div><h2 id="p-t">Apps</h2><p>Apps for phones, watches and the browser. Each one has its own page with what it does and what it never does.</p></div>${elevation(4)}</div>
  ${tissues}
  <p class="apps-more"><a class="lnk" href="${house}/">All of them on asystemofcells.com</a></p>
</section>

<section id="product-design" class="part rise" aria-labelledby="d-t">
  <div class="part-head"><div><h2 id="d-t">Product design</h2><p>Before the studio: product design for enterprise teams at [24]7.ai, Darwinbox and Mobius by Gaian.</p></div>${elevation(TOP - 1)}</div>
  <ul class="cover" id="cover" role="list" tabindex="0" aria-label="Product design projects">${pd}</ul>
  <div class="cover-nav"><button type="button" data-d="-1" aria-label="Previous project">←</button><button type="button" data-d="1" aria-label="Next project">→</button></div>
  <p class="pd-more">The full portfolio, with the long case studies, is at <a href="https://mdhv.xyz/">mdhv.xyz</a>.</p>
</section>

<section class="end rise" aria-labelledby="e-t">
  ${elevation(TOP, { grow: true, label: 'The building finished, one cell at the top still growing' })}
  <h2 id="e-t">The next storey is yours.</h2>
  <p>A building, an app or a product. Tell Madhav what you have in mind.</p>
  <div class="go"><a class="btn" href="${self}/commission/">Commission a building</a><a class="lnk" href="${house}/contact/">Talk about an app or a product</a></div>
</section>
</main>
<footer><span>© ${new Date().getUTCFullYear()} asystemofcells</span><a href="${house}/about/">About</a><a href="${house}/privacy/">Privacy</a><a href="${house}/contact/">Contact</a></footer>
<script>
{
  const d = document.documentElement
  d.classList.add('js')
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }, { threshold: 0.25 })
  document.querySelectorAll('.rise').forEach((s) => io.observe(s))
  const cover = document.getElementById('cover')
  const step = (dir) => { const c = cover.querySelector('li'); if (c) cover.scrollBy({ left: dir * (c.offsetWidth + 20), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  document.querySelectorAll('.cover-nav button').forEach((b) => b.addEventListener('click', () => step(+b.dataset.d)))
  cover.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) } })
}
</script>
</body>
</html>`
}
