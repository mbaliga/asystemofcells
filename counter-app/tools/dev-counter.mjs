#!/usr/bin/env node
// A counter to try the app against: the real server code in api/counter/ with its own in-memory ledger and fakes.
// Nothing here reaches Razorpay, ntfy, mail or the live shop, and everything is gone when it stops.
//   node counter-app/tools/dev-counter.mjs        -> http://localhost:8789, owner token "dev-token"
// From the Android emulator the address is http://10.0.2.2:8789 (debug builds only).
// Extra routes that play the customer:  POST /dev/reset   POST /dev/order?kind=print|cabinet   POST /dev/pay?id=   POST /dev/cancel?id=
import http from 'node:http'

const PORT = Number(process.env.PORT || 8789)
process.env.LEDGER_PROVIDER = 'memory'
process.env.COUNTER_OWNER_TOKEN = 'dev-token'
process.env.SITE_URL = `http://localhost:${PORT}`
process.env.CATALOG_URL = `http://localhost:${PORT}/cabinet/catalog.json`
for (const k of ['RAZORPAY_KEY_ID', 'NTFY_URL', 'RESEND_API_KEY', 'STORAGE_ACCOUNT_ID', 'DEPLOY_HOOK_URL', 'CRON_SECRET', 'VERCEL_ENV', 'NODE_ENV']) delete process.env[k]

const { dispatch } = await import('../../api/counter/_router.js')
const { ctx } = await import('../../api/counter/_ctx.js')
const S = await import('../../api/counter/_service.js')

const CATALOG = {
  'hyle-cell-brass': { title: 'Hyle cell, brass', kind: 'made', status: 'available', priceInr: 2400, weightGrams: 120, fragile: false, editionSize: 12, editionSold: 3, shipsTo: ['IN', 'INTL'] },
  'inkwell-1962': { title: 'Glass inkwell, 1962', kind: 'curiosity', status: 'available', priceInr: 1800, weightGrams: 400, fragile: true, shipsTo: ['IN'] },
  'pocket-compass': { title: 'Pocket compass, brass', kind: 'curiosity', status: 'available', priceInr: 3200, weightGrams: 250, fragile: false, shipsTo: ['IN'] },
}
const PEOPLE = [['Asha Rao', 'Hyderabad', 'Telangana', '500001'], ['Farid Khan', 'Pune', 'Maharashtra', '411001'], ['Meera Iyer', 'Chennai', 'Tamil Nadu', '600004'], ['Joseph Lobo', 'Mangaluru', 'Karnataka', '575001']]
let n = 0
async function order(kind, item) {
  const c = await ctx(); const [name, city, state, postcode] = PEOPLE[n % PEOPLE.length]; n++
  const base = { idempotencyKey: `dev-${Date.now()}-${n}-aaaa`, startedAt: Date.now() - 10000, customer: { name, email: `customer${n}@example.com`, phone: '+919999999999' }, shipTo: { line1: `${n} Example Road`, city, state, postcode, country: 'IN' } }
  const items = kind === 'print'
    ? [{ model: { name: 'planter-ring.stl', ext: 'stl', bytes: 684, sha256: 'a'.repeat(64) }, settings: { layerHeight: 0.2 }, estimate: { massG: 42, printMin: 260, supports: true, manifold: true }, tier: 'supports-removed', qty: 2, colour: 'Black', filament: 'PLA' }]
    : [{ item: item || 'hyle-cell-brass', qty: 1 }]
  const { body } = await S.createOrder(c, { ...base, kind, items })
  if (kind === 'print') { const o = (await c.ledger.readJson(S.orderPath(body.id))).json; await c.storage.put(o.items[0].model.storageKey, 684); await S.attachModel(c, body.id, body.token) }
  return body
}
const tokens = new Map()
async function reset() {
  const c = await ctx(); c.ledger._files.clear(); tokens.clear(); n = 0
  const out = {}
  for (const [k, kind, item] of [['print', 'print'], ['cabinet', 'cabinet', 'inkwell-1962'], ['second', 'cabinet', 'hyle-cell-brass']]) { const b = await order(kind, item); tokens.set(b.id, b.token); out[k] = b.id }
  await S.ownerRebuild(c, { skipHook: true })
  return out
}
async function dev(path, q) {
  const c = await ctx()
  if (path === '/dev/reset') return reset()
  if (path === '/dev/order') { const b = await order(q.get('kind') || 'cabinet', q.get('item')); tokens.set(b.id, b.token); return { id: b.id } }
  if (path === '/dev/cancel') { await S.cancelOrder(c, q.get('id'), tokens.get(q.get('id'))); return { ok: true } }
  if (path === '/dev/pay') {
    const o = (await c.ledger.readJson(S.orderPath(q.get('id')))).json
    return S.handleRazorpayEvent(c, { event: 'payment_link.paid', payload: { payment_link: { entity: { id: o.payment.linkId, reference_id: o.id } }, payment: { entity: { id: 'pay_dev_' + ++n } } } }, 'evt_dev_' + n)
  }
  return null
}
const json = (res, status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  try {
    if (url.pathname === '/cabinet/catalog.json') return json(res, 200, CATALOG)
    if (url.pathname.startsWith('/api/counter')) return await dispatch(req, res)
    if (url.pathname.startsWith('/dev/') && req.method === 'POST') { const out = await dev(url.pathname, url.searchParams); return json(res, out ? 200 : 404, out || {}) }
    json(res, 404, {})
  } catch (e) { json(res, 500, { error: { code: 'dev', message: String(e && e.message) } }) }
}).listen(PORT, async () => { await reset(); console.log(`counter dev: http://localhost:${PORT}  token dev-token`) })
