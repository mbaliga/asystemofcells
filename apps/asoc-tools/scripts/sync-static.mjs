#!/usr/bin/env node
// Copies the static tools into public/ before each build, from their one source in this repo, so nothing is kept
// twice in git. The generators and the Nooz reader are plain files on purpose: Astro copies public/ verbatim and
// never injects anything into it (README, "The analytics boundary").
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROUTES, SITES, bar } from '../../../packages/sites/index.js'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const repo = resolve(app, '../..')
const pub = join(app, 'public')
const com = join(repo, 'apps/asoc-com/public')

const copies = [
  [join(com, 'fonts/home'), join(pub, 'fonts')],
  [join(com, 'favicon.svg'), join(pub, 'favicon.svg')],
  [join(repo, 'nooz/read'), join(pub, 'nooz')],
]
for (const [from, to] of copies) {
  rmSync(to, { recursive: true, force: true })
  mkdirSync(dirname(to), { recursive: true })
  cpSync(from, to, { recursive: true })
}
// The reader's own package.json, vercel.json and api/ belong to the old standalone deploy; they are not served here.
for (const f of ['package.json', 'vercel.json', 'api']) rmSync(join(pub, 'nooz', f), { recursive: true, force: true })

// The two generators become /texture/ and /cells/, with the site's bar and title added (see head() below).
// The generators and Nooz in the site's look: the cell-wall segmented buttons (public/kit/cells-seg.*), and for the
// generators also public/kit/generator.css and the shared Apps / Work / Tools bar with a title, drawn here because
// they are plain pages. Added to the copies, so the house's own files stay as they are.
const LINKS = { ...SITES, work: { ...SITES.work, mode: 'split' } } // as in src/lib/site.js
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const MARK = '<svg viewBox="0 0 60 56" aria-hidden="true"><path class="r" fill-rule="evenodd" d="M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49ZM37.97 6.52Q50.19 10.22 53.11 22.33T46.95 42.70T28.38 50.02T12.00 41.08T7.62 22.77T17.94 7.64T37.97 6.52Z"/><path class="n" d="M30.9 24.0a4.1 4.1 0 1 0 8.2 0a4.1 4.1 0 1 0 -8.2 0Z"/></svg>'
function hb(cls = 'hb') {
  const items = bar('tools', LINKS).map((b) => `<a href="${esc(b.href)}"${b.current ? ' aria-current="true"' : ''}>${esc(b.label)}</a>`).join('')
  return `<header class="${cls}"><a class="hb-mark" href="${esc(LINKS.house.origin)}/" aria-label="asystemofcells, home">${MARK}<span class="hb-name">asoc<b>.tools</b></span></a><nav class="hb-bar" aria-label="asystemofcells sites">${items}</nav></header>\n`
}
function head({ title, lede, crumb }) {
  return hb() + `<div class="gen-head"><p class="gen-crumb"><a href="/">asoc.tools</a><i>&gt;</i>${esc(crumb)}</p><h1>${esc(title)}</h1><p>${esc(lede)}</p></div>\n`
}
function cellSegs(html, gen) {
  const tags = '<link rel="stylesheet" href="/kit/bar.css" />\n' + (gen ? '<link rel="stylesheet" href="/kit/generator.css" />\n' : '') + '<link rel="stylesheet" href="/kit/cells-seg.css" />\n<script src="/kit/cells-seg.js" defer></script>\n' +
    (gen ? '<link rel="stylesheet" href="/kit/cells-field.css" />\n<script src="/kit/cells-field.js" defer></script>\n<script src="/kit/scrub-all.js" defer></script>\n<script src="/kit/cells-adapt.js" defer></script>\n' : '')
  const h = html.indexOf('</head>')
  if (h < 0) throw new Error('cell segments: no </head>')
  html = html.slice(0, h) + tags + html.slice(h)
  {
    const b = html.search(/<body[^>]*>/)
    if (b < 0) throw new Error('site bar: no <body>')
    const end = html.indexOf('>', b) + 1
    html = html.slice(0, end) + '\n' + (gen ? head(gen) : hb('hb hb-static')) + html.slice(end)
    if (gen) html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(gen.crumb)} · asoc.tools</title>`)
  }
  return html
}
const GEN = {
  texture: { crumb: 'Texture', title: 'Texture backgrounds.', lede: 'Grainy gradient backdrops, made and exported in your browser.' },
  cells: { crumb: 'Cells', title: 'Cell patterns.', lede: 'Cells over a grainy gradient, made and exported in your browser.' },
}
// Cells' preview closed almost every gap between cells: its roundness step blurred the gap mask far wider than the
// gaps (about 22 px against 9 at the defaults) and cut at half, so only the joins stayed open and the picture read as
// one big cell, in every browser. Here the cells are rounded by an opening instead (shrink, then grow back by the same
// amount), which rounds their corners and keeps every gap. The house's own copy still has the old step.
const CELLS_ROUND_OLD = `  const blurred = document.createElement('canvas');
  blurred.width = gridW; blurred.height = gridH;
  const bctx = blurred.getContext('2d');
  bctx.filter = \`blur(\${roundBlurPx}px)\`;
  bctx.drawImage(cleaned, 0, 0);
  bctx.filter = 'none';

  const data = bctx.getImageData(0, 0, gridW, gridH).data;`
const CELLS_ROUND_NEW = `  // asoc.tools: round the cells by an opening (shrink, then grow back), which keeps every gap open
  const roundPx = 0.5 + (roundVal_ / 100) * ref * 0.025;
  const rounded = blurThreshold(blurThreshold(cleaned, gridW, gridH, roundPx, 250), gridW, gridH, roundPx, 5);
  const data = rounded.getContext('2d').getImageData(0, 0, gridW, gridH).data;`
// a generator's "label + read-out" row and the range under it become one cell slider: the row's own attributes (an
// id the generator dims, say) move to the new label, and the read-out stays, hidden, for cells-adapt.js to read
function cellSliders(html) {
  return html.replace(/<div class="row"([^>]*)>\s*<label>([^<]+)<\/label>\s*<span class="val" id="(\w+)">([^<]*)<\/span>\s*<\/div>\s*<input type="range" ([^>]*)>/g,
    (_, attrs, name, id, shown, rest) => `<label class="cf"${attrs}><span class="cf-l">${name}</span><span class="val" id="${id}" hidden>${shown}</span><input type="range" data-cells ${rest}></label>`)
}

function fixCells(html) {
  if (!html.includes(CELLS_ROUND_OLD)) { console.warn('asoc-tools: the Cells roundness fix no longer matches the source; left as it is'); return html }
  return html.replace(CELLS_ROUND_OLD, CELLS_ROUND_NEW)
}
for (const [src, dir, name] of [['tools/texture-background.html', 'texture', 'texture'], ['tools/cells-logo.html', 'cells', 'cells']]) {
  let html = readFileSync(join(com, src), 'utf8')
  if (dir === 'cells') html = fixCells(html)
  mkdirSync(join(pub, dir), { recursive: true })
  writeFileSync(join(pub, dir, 'index.html'), cellSegs(GEN[dir] ? cellSliders(html) : html, GEN[dir]))
}
// Nooz's grouping control gets the same cells.
{
  const f = join(pub, 'nooz', 'index.html')
  writeFileSync(f, cellSegs(readFileSync(f, 'utf8'), null))
}
// _redirects: the house's old tool addresses, arriving here (the short domain forwarded /tools/... while it was a
// redirect rule), land on the tool's own address. From the registry, so no address is typed twice.
const lines = ['# Generated by scripts/sync-static.mjs from @asoc/sites. Do not edit.']
for (const r of Object.values(ROUTES)) {
  if (r.site !== 'tools' || !r.legacy || r.legacy === r.path) continue
  lines.push(`${r.legacy} ${r.path} 301`)
  if (r.legacy.endsWith('/')) lines.push(`${r.legacy.slice(0, -1)} ${r.path} 301`)
}
lines.push('/nooz/read/* /nooz/:splat 301', '/texture-background.html /texture/ 301', '/cells-logo.html /cells/ 301', '/architecture/tools/* /:splat 301')
writeFileSync(join(pub, '_redirects'), lines.join('\n') + '\n')
console.log('asoc-tools: static tools synced into public/')
