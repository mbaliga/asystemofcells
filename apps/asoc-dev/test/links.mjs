// After a build: every link and anchor inside the site goes somewhere.   node apps/asoc-dev/test/links.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const pages = walk(dist).filter((f) => f.endsWith('.html')), ids = new Map(), bad = []
const html = new Map(pages.map((f) => [f, fs.readFileSync(f, 'utf8')]))
const idsOf = (f) => { if (!ids.has(f)) ids.set(f, new Set([...html.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))); return ids.get(f) }
let n = 0
for (const [f, text] of html) for (const [, raw] of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
  const url = raw.replace(/&amp;/g, '&')
  if (/^(https?:|mailto:|data:)/.test(url)) continue
  n++
  const [p0, hash] = url.split('#'), p = p0.split('?')[0]
  let to = p === '' ? f : path.join(dist, decodeURIComponent(p))
  if (p && p.endsWith('/')) to = path.join(to, 'index.html')
  if (!fs.existsSync(to) || fs.statSync(to).isDirectory()) { bad.push(`${path.relative(dist, f)}: ${url}`); continue }
  if (hash && to.endsWith('.html') && !idsOf(to).has(decodeURIComponent(hash))) bad.push(`${path.relative(dist, f)}: ${url} (no such heading)`)
}
console.log(`${pages.length} pages, ${n} links inside the site, ${bad.length} broken`)
if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1) }
