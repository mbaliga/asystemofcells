// The Cloudflare Worker (workers/asoc/core.js): Counter through the Request/Response shim, the sliced owner routes against
// the 50-subrequest cap, the cron, and the two Nooz proxies. Runs under node --test; no Cloudflare runtime needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createMemoryLedger } from '../../../api/counter/_ledger.js'
import { setLedgerForTests } from '../../../api/counter/_ledger.js'
import { createOrder, ownerRebuild, ownerListOrders, ownerAccept } from '../../../api/counter/_service.js'
import { createMemoryStorage } from '../../../api/counter/_storage.js'
import { createRecorder } from '../../../api/counter/_notify.js'
import { createFakeRazorpay } from '../../../api/counter/_razorpay.js'
import { handleRequest, scheduledRebuild, routeOf, sameSite, runSliced } from '../core.js'
import { handleFeed, handleArticle, isBlockedTarget } from '../proxy.js'
import { CATALOG, printBody, cabinetBody, customer } from '../../../api/counter/__tests__/helpers.js'

process.env.NODE_ENV = 'test'
const ENV = { COUNTER_OWNER_TOKEN: 'owner-secret-token', RAZORPAY_WEBHOOK_SECRET: 'whsec', SITE_URL: 'https://example.test' }
const AUTH = { authorization: 'Bearer owner-secret-token' }
const ledger = createMemoryLedger()
setLedgerForTests(ledger)

const realFetch = globalThis.fetch
globalThis.fetch = async (url, init) => { // the catalog the counter fetches from the site
  if (String(url).endsWith('/cabinet/catalog.json')) return new Response(JSON.stringify(CATALOG), { headers: { 'content-type': 'application/json' } })
  return realFetch(url, init)
}

// Each slice is its own invocation on Cloudflare; here it is a fresh call into handleRequest, and we record what it cost.
const slices = []
const slice = async (r) => { const res = await handleRequest(r, ENV, null); const copy = res.clone(); try { const j = await copy.json(); if (typeof j.used === 'number') slices.push(j.used) } catch {} return res }
const call = (path, init = {}) => handleRequest(new Request('https://example.test' + path, { ...init, headers: { 'sec-fetch-site': 'same-origin', ...(init.headers || {}) } }), ENV, slice)

let clock = { now: Date.now() }
const seedCtx = () => ({ ledger, storage: createMemoryStorage(), ntfy: createRecorder(), mail: createRecorder(), razorpay: createFakeRazorpay(), catalog: async () => CATALOG, siteUrl: 'https://example.test', now: () => clock.now })

test('routes: both spellings of the route resolve, and the ledger is the in-memory one in tests', () => {
  assert.equal(routeOf('https://x/api/counter/?__p=owner/orders&all=1'), 'owner/orders')
  assert.equal(routeOf('https://x/api/counter/owner/orders/'), 'owner/orders')
  assert.equal(routeOf('https://x/api/counter/'), '')
})

test('a customer places a print order through the Worker (Request in, Response out, same JSON as Vercel)', async () => {
  const body = printBody({ now: () => Date.now() })
  const res = await call('/api/counter/?__p=orders', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' } })
  assert.equal(res.status, 201, await res.clone().text())
  const j = await res.json()
  assert.match(j.id, /^[0-9A-Z]{26}$/); assert.ok(j.token); assert.ok(j.upload.url)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  const status = await call(`/api/counter/?__p=orders/${j.id}&t=${j.token}`)
  assert.equal(status.status, 200)
  assert.equal((await call('/api/counter/?__p=nope')).status, 404)
  assert.equal((await call('/api/counter/?__p=orders')).status, 405)
})

test('the Razorpay webhook verifies the exact raw bytes through the shim', async () => {
  const raw = JSON.stringify({ event: 'payment_link.paid', payload: {} })
  const sig = createHmac('sha256', ENV.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex')
  assert.equal((await call('/api/counter/?__p=webhooks/razorpay', { method: 'POST', body: raw, headers: { 'x-razorpay-signature': sig } })).status, 200)
  assert.equal((await call('/api/counter/?__p=webhooks/razorpay', { method: 'POST', body: raw + ' ', headers: { 'x-razorpay-signature': sig } })).status, 400)
  assert.equal((await call('/api/counter/?__p=webhooks/razorpay', { method: 'POST', body: raw })).status, 400)
})

test('owner routes need the owner token, and the slice route is not public', async () => {
  assert.equal((await call('/api/counter/?__p=owner/orders')).status, 401)
  assert.equal((await call('/api/counter/?__p=owner/rebuild', { method: 'POST' })).status, 401)
  assert.equal((await call('/api/counter/?__p=owner/_slice', { method: 'POST', body: '{"op":"list"}' })).status, 401)
  assert.equal((await call('/api/counter/?__p=owner/orders', { headers: { authorization: 'Bearer wrong' } })).status, 401)
})

test('sliced owner/orders and owner/rebuild: same answer as the unsliced functions, and no slice goes near 50 subrequests', async () => {
  // 90 orders over 3 months, a mix that exercises expiry: unverified placed orders older than 24 h expire during the rebuild.
  const real = Date.now()
  for (let i = 0; i < 90; i++) {
    clock.now = real - (i % 3) * 31 * 86400e3 - 30 * 3600e3 - i * 1000
    const c = seedCtx()
    const body = i % 2 ? printBody(c, { customer: customer(`p${i}@example.com`) }) : cabinetBody(c, [{ item: 'hyle-cell-brass', qty: 1 }], { customer: customer(`c${i}@example.com`) })
    await createOrder(c, body)
  }
  clock.now = real
  // reference: the unsliced functions on a copy of the ledger
  const copy = createMemoryLedger(); for (const [k, v] of ledger._files) copy._files.set(k, { ...v })
  const refCtx = { ...seedCtx(), ledger: copy }
  const refList = await ownerListOrders(refCtx, { open: false })
  slices.length = 0
  const listRes = await call('/api/counter/?__p=owner/orders&all=1', { headers: AUTH })
  assert.equal(listRes.status, 200)
  const listed = (await listRes.json()).orders
  assert.ok(listed.length >= 90); assert.equal(listed.length, refList.length); assert.deepEqual(listed.map((o) => o.id), refList.map((o) => o.id))
  assert.ok(slices.length >= 3, 'ninety orders need several slices, got ' + slices.length)
  console.log('list slice costs', JSON.stringify(slices)); assert.ok(Math.max(...slices) <= 45, 'slice cost ' + Math.max(...slices))

  slices.length = 0
  const refRebuild = await ownerRebuild(refCtx, { skipHook: true })
  const rb = await call('/api/counter/?__p=owner/rebuild', { method: 'POST', headers: AUTH })
  assert.equal(rb.status, 200, await rb.clone().text())
  const out = await rb.json()
  assert.equal(out.orders, refRebuild.orders)
  assert.deepEqual({ ...out.counters, updatedAt: 0 }, { ...refRebuild.counters, updatedAt: 0 })
  console.log('rebuild slice costs', JSON.stringify(slices)); assert.ok(slices.length >= 3 && Math.max(...slices) <= 45, 'rebuild slices ' + JSON.stringify(slices))
  // and the derived files the owner app reads were written, identically
  for (const f of ['catalog-state.json', 'counters.json']) assert.deepEqual(JSON.parse(ledger._files.get(f).text).items ?? JSON.parse(ledger._files.get(f).text).open, JSON.parse(copy._files.get(f).text).items ?? JSON.parse(copy._files.get(f).text).open)
  // the expiries really happened: unverified placed orders are 'expired' in both ledgers
  const statuses = (l) => [...l._files].filter(([k]) => /^orders\/.*\.json$/.test(k) && !k.includes('events')).map(([, v]) => JSON.parse(v.text).status).sort().join()
  assert.equal(statuses(ledger), statuses(copy)); assert.ok(statuses(ledger).includes('expired'))
})

test('the daily cron runs the same sliced rebuild', async () => {
  slices.length = 0
  await scheduledRebuild(ENV, slice)
  assert.ok(slices.length >= 1)
  assert.equal(await scheduledRebuild({}, () => { throw new Error('must not run') }), false) // Counter not set up: skipped, not failed
})

test('a ledger too large for the slice allowance fails loudly, never half-writes', async () => {
  const res = await runSliced('rebuild', {}, AUTH.authorization, async () => new Response(JSON.stringify({ done: false, state: { phase: 'orders' }, orders: [] }), { status: 200 }))
  assert.equal(res.status, 503); assert.equal((await res.json()).error.code, 'too_large')
})

test('the per-request customer paths stay far under 50 subrequests (counted at the ledger and the network)', async () => {
  const l = createMemoryLedger(); let n = 0
  const counting = { ...l }; for (const [name, cost] of Object.entries({ read: 1, readJson: 1, create: 1, update: 2, updateText: 2, remove: 2, list: 1 })) counting[name] = (...a) => { n += cost; return l[name](...a) }
  let net = 0; const rec = createRecorder(); const wrap = (o) => ({ publish: async (m) => { net++; return o.publish(m) }, send: async (m) => { net++; return o.send(m) } })
  const c = { ...seedCtx(), ledger: counting, ntfy: wrap(rec), mail: wrap(rec), catalog: async () => { net++; return CATALOG } }
  clock.now = Date.now()
  await createOrder(c, cabinetBody(c, [{ item: 'inkwell-1962', qty: 1 }, { item: 'hyle-cell-brass', qty: 1 }]))
  assert.ok(n + net < 30, `cabinet order cost ${n + net}`)
  n = 0; net = 0
  await createOrder(c, printBody(c, { customer: customer('another@example.com') }))
  assert.ok(n + net < 30, `print order cost ${n + net}`)
})

test('proxies: same-origin only, no parsing, private addresses refused', async () => {
  assert.equal((await handleRequest(new Request('https://example.test/api/feed?url=https://a.test/f'), ENV, null)).status, 403)
  assert.equal((await handleRequest(new Request('https://example.test/api/feed?url=https://a.test/f', { headers: { origin: 'https://evil.test' } }), ENV, null)).status, 403)
  assert.ok(sameSite(new Request('https://example.test/api/feed', { headers: { referer: 'https://example.test/nooz/read/' } })))
  assert.ok(!sameSite(new Request('https://example.test/api/feed', { headers: { 'sec-fetch-site': 'cross-site' } })))
  for (const h of ['localhost', '127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '[::1]', 'fd00::1']) assert.ok(isBlockedTarget(h), h)
  assert.ok(!isBlockedTarget('example.com'))
  const feedUp = async () => new Response('<rss/>', { headers: { 'content-type': 'application/rss+xml' } })
  const f = await handleFeed(new Request('https://example.test/api/feed?url=https%3A%2F%2Fa.test%2Ffeed'), feedUp)
  assert.equal(f.status, 200); assert.equal(await f.text(), '<rss/>'); assert.equal(f.headers.get('access-control-allow-origin'), '*')
  assert.equal((await handleFeed(new Request('https://example.test/api/feed?url=http%3A%2F%2F127.0.0.1%2F'), feedUp)).status, 400)
  assert.equal((await handleFeed(new Request('https://example.test/api/feed?url=https%3A%2F%2Fa.test%2Ff'), async () => new Response('x', { status: 404 }))).status, 502)
  const page = '<html><body>' + 'a'.repeat(3_500_000) + '</body></html>'
  const a = await handleArticle(new Request('https://example.test/api/article?url=https%3A%2F%2Fa.test%2Fp'), async () => Object.assign(new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } }), {}))
  assert.equal(a.status, 200); assert.match(a.headers.get('content-type'), /text\/html/)
  assert.equal((await a.text()).length, 3_000_000, 'cut at 3 MB like api/article.js')
  const bad = await handleArticle(new Request('https://example.test/api/article?url=https%3A%2F%2Fa.test%2Fp'), async () => new Response('{}', { headers: { 'content-type': 'application/json' } }))
  assert.deepEqual(await bad.json(), { error: 'Not an HTML page', html: null })
  const down = await handleArticle(new Request('https://example.test/api/article?url=https%3A%2F%2Fa.test%2Fp'), async () => new Response('nope', { status: 503 }))
  assert.equal(down.status, 200); assert.deepEqual(await down.json(), { error: 'Upstream HTTP 503', html: null })
})

test('build: a production build is Vercel production or a Workers Builds build of main; previews show placeholders', async () => {
  const { isProductionBuild, placeholdersHidden } = await import('../../../packages/roster/sections.js')
  assert.ok(isProductionBuild({ VERCEL_ENV: 'production' }))
  assert.ok(isProductionBuild({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main' }))
  assert.ok(!isProductionBuild({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'cloudflare-migration' }))
  assert.ok(!isProductionBuild({ VERCEL_ENV: 'preview' })); assert.ok(!isProductionBuild({}))
  assert.ok(isProductionBuild({ ASOC_PRODUCTION: '1' })); assert.ok(!isProductionBuild({ ASOC_PRODUCTION: '0', VERCEL_ENV: 'production' }))
  assert.ok(placeholdersHidden({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main' }))
  assert.ok(!placeholdersHidden({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main', ASOC_SHOW_PLACEHOLDERS: '1' }))
})
