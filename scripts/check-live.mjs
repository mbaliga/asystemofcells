// Checks a served copy of the site against the files that were built: every file answers with the same bytes, every
// redirect goes where _redirects says, unknown paths give the 404 page, and the /api/ helpers answer.
//   node scripts/check-live.mjs https://host [--against https://other-host]
// --against also asks another host for every page and prints where the two differ (used when moving hosts; never fails the run).
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const DIST = new URL('../apps/asoc-com/dist/', import.meta.url).pathname
const [base] = process.argv.slice(2)
const against = process.argv.includes('--against') ? process.argv[process.argv.indexOf('--against') + 1] : ''
if (!base) { console.error('usage: check-live.mjs https://host [--against https://other-host]'); process.exit(2) }

const files = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => relative(DIST, join(e.parentPath, e.name)).split(sep).join('/')).filter((f) => f !== '_headers' && f !== '_redirects' && f !== '404.html')
const urlOf = (f) => '/' + (f === 'index.html' ? '' : f.endsWith('/index.html') ? f.slice(0, -10) : f.endsWith('.html') ? f.slice(0, -5) + '/' : f).split('/').map(encodeURIComponent).join('/')
const isHtml = (f) => f.endsWith('.html')

const get = async (host, path, init = {}) => {
  for (let i = 0; ; i++) {
    try { return await fetch(host + path, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...init }) }
    catch (e) { if (i >= 2) return { status: 0, headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(0), text: async () => String(e.cause?.code || e) } }
  }
}
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()) })) }

const bad = [], notes = []
let exact = 0, changed = 0
await pool(files, 24, async (f) => {
  const r = await get(base, urlOf(f))
  if (r.status !== 200) return bad.push(`${urlOf(f)} answered ${r.status}${r.headers.get('location') ? ' -> ' + r.headers.get('location') : ''}`)
  const body = Buffer.from(await r.arrayBuffer()), want = readFileSync(join(DIST, f))
  if (body.equals(want)) exact++
  else if (isHtml(f)) changed++ // the zone may rewrite pages (email hiding, the page counter)
  else if (f === 'robots.txt' && body.includes(want.toString().trim())) notes.push('robots.txt: Cloudflare adds its own lines about AI crawlers above ours')
  else bad.push(`${urlOf(f)} is not the built file (${body.length} bytes, built ${want.length})`)
})

const redirects = readFileSync(join(DIST, '_redirects'), 'utf8').split('\n').filter((l) => l.startsWith('/')).map((l) => l.trim().split(/\s+/))
const hops = redirects.map(([from, to, code]) => [from.replace(':key', 'inkwell-1962'), to.replace(':key', 'inkwell-1962'), Number(code)])
hops.push(['/privacy', '/privacy/', 0], ['/fylz', '/fylz/', 0], ['/tools/cells-logo.html', '/tools/cells-logo/', 0])
await pool(hops, 8, async ([from, to, code]) => {
  const r = await get(base, from), loc = (r.headers.get('location') || '').replace(base, '')
  if (loc !== to || (code ? r.status !== code : ![301, 302, 307, 308].includes(r.status))) bad.push(`${from} gave ${r.status} ${loc}, expected ${code || '3xx'} ${to}`)
})

const missing = await get(base, '/no-such-page-here/')
if (missing.status !== 404 || !/Nothing grows here/.test(await missing.text())) bad.push(`an unknown path gave ${missing.status}, expected the 404 page`)
const headerOf = async (path, name) => (await get(base, path)).headers.get(name) || ''
const font = files.find((f) => f.startsWith('nooz/read/fonts/'))
if (font && !/immutable/.test(await headerOf(urlOf(font), 'cache-control'))) bad.push('reader fonts lost their long cache')
if (!/noindex/.test(await headerOf('/alloy/forge/', 'x-robots-tag'))) notes.push('/alloy/forge/ has no noindex header')

// Cloudflare Web Analytics can add its script to pages by itself. The privacy page says the reader and the tools never carry it.
const browser = { headers: { accept: 'text/html,application/xhtml+xml', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' } }
const counted = []
for (const p of ['/', '/about/', '/clackpad/', '/nooz/read/', '/tools/viewer/', '/tools/cells-logo/', '/prints/slicer/', '/architecture/commission/']) if (/cloudflareinsights/.test(await (await get(base, p, browser)).text())) counted.push(p)
notes.push(`pages of 8 asked that carry the page counter: ${counted.join(' ') || 'none'}`)

const same = { headers: { referer: base + '/nooz/read/' } }
const api = [['/api/feed?url=' + encodeURIComponent('https://hnrss.org/frontpage'), same, 200], ['/api/article?url=' + encodeURIComponent('https://example.com/'), same, 200],
  ['/api/feed', same, 400], ['/api/feed?url=' + encodeURIComponent('http://127.0.0.1/'), same, 400], ['/api/feed?url=' + encodeURIComponent('https://hnrss.org/frontpage'), {}, 403], ['/api/nothing', same, 404]]
for (const [path, init, want] of api) {
  const r = await get(base, path, init), text = (await r.text()).slice(0, 160).replace(/\s+/g, ' ')
  const line = `${path} -> ${r.status} ${text}`
  if (r.status !== want) (want === 200 ? notes : bad).push(line + ` (expected ${want})`) // a feed that is down is not this site's fault
}
const counter = async (host) => { const r = await get(host, '/api/counter/catalog-state'); return `${r.status} ${(await r.text()).slice(0, 160)}` }
notes.push(`shop backend: ${await counter(base)}`)

if (against) {
  notes.push(`shop backend on ${against}: ${await counter(against)}`)
  const title = (t) => (t.match(/<title>([^<]*)/i) || [])[1]
  await pool(files.filter(isHtml), 10, async (f) => {
    const r = await get(against, urlOf(f)), want = readFileSync(join(DIST, f), 'utf8')
    if (r.status !== 200) notes.push(`${urlOf(f)}: ${r.status} on ${against}`)
    else if (title(await r.text()) !== title(want)) notes.push(`${urlOf(f)}: another title on ${against}`)
  })
  await pool(hops, 6, async ([from, to]) => { const r = await get(against, from), loc = (r.headers.get('location') || '').replace(against, ''); if (loc !== to) notes.push(`${from}: ${r.status} ${loc} on ${against}`) })
  const sm = await (await get(against, '/sitemap-0.xml')).text()
  const theirs = [...sm.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]), ours = new Set(files.map(urlOf))
  notes.push(`sitemap on ${against}: ${theirs.length} pages, ${theirs.filter((p) => !ours.has(p)).length} missing here ${theirs.filter((p) => !ours.has(p)).join(' ')}`)
}

console.log(`check-live ${base}: ${files.length} files, ${files.filter(isHtml).length} pages, ${exact} exact, ${changed} pages rewritten on the way, ${hops.length} redirects`)
for (const n of notes) console.log('note: ' + n)
for (const b of bad) console.log('WRONG: ' + b)
if (bad.length) process.exit(1)
console.log('check-live OK')
