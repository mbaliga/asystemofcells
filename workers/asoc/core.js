// asystemofcells.com on Cloudflare Workers: everything that is not a static file (workers/asoc/index.js is the thin entry).
// Plain ES modules with no cloudflare: imports, so node --test can run all of it.
//
//  /api/counter/*   Counter, the shop backend. api/counter/ is reused unchanged (same router, service, ledger, tests);
//                   _req/_res below make a Request look like the Node req/res those handlers were written for.
//  /api/feed        CORS proxy for RSS/Atom: streams the upstream body through, no parsing.
//  /api/article     fetches the page and streams the raw HTML back; the reader extracts in the browser (js/extract.js).
//  cron             daily owner/rebuild, as vercel.json's cron did.
//
// WORKERS FREE LIMITS this file is built around: 10 ms CPU and 50 subrequests per invocation. Nothing here parses HTML or
// loops over the ledger. The two Counter routes that touch every order (owner/orders, owner/rebuild) run as slices:
// the outer request only calls `slice()` (a loopback into this same Worker, so each slice is its own invocation with its
// own subrequest allowance) until the work is done, then answers exactly what the Vercel function answered.
import { dispatch } from '../../api/counter/_router.js'
import { send, sendError, HttpError } from '../../api/counter/_util.js'
import { ctx as counterCtx, requireOwner } from '../../api/counter/_ctx.js'
import { ownerListOrdersStep, ownerRebuildStep, sortOrderSummaries, STEP_BUDGET } from '../../api/counter/_service.js'
import { setLedgerD1 } from '../../api/counter/_ledger.js'
import { handleFeed, handleArticle } from './proxy.js'

export const MAX_SLICES = 30 // one request may cause at most 32 Worker invocations (itself included)

// With LEDGER_PROVIDER=d1 each ledger call is a D1 query, which counts against the 1,000 Cloudflare-service calls an
// invocation may make, not the 50 external subrequests. So a slice can read ten times as many orders: about 9,000 per
// sweep. The rebuild also stops a slice after D1_MAX_ACTIONS expiries, because those call Razorpay, R2 and ntfy.
export const D1_STEP_BUDGET = 300
export const D1_MAX_ACTIONS = 5
const isD1 = () => process.env.LEDGER_PROVIDER === 'd1'
const stepBudget = () => (isD1() ? D1_STEP_BUDGET : STEP_BUDGET)

/** Worker env bindings are what process.env was on Vercel. Strings only; NODE_ENV=production makes the counter refuse to run unconfigured.
 *  The one non-string binding used is LEDGER_DB, the D1 database for LEDGER_PROVIDER=d1. */
export function applyEnv(env) {
  for (const [k, v] of Object.entries(env || {})) if (typeof v === 'string') process.env[k] = v
  if (env && env.LEDGER_DB) setLedgerD1(env.LEDGER_DB)
  if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production'
}

async function* bodyChunks(request) {
  if (!request.body) return
  const reader = request.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    yield value
  }
}

/** A Request as the Node-style req the Counter handlers expect. */
export function nodeReq(request) {
  const u = new URL(request.url)
  const headers = {}
  request.headers.forEach((v, k) => { headers[k] = v })
  // The client IP for the rate limiter: Cloudflare's own header, never a client-supplied x-forwarded-for.
  headers['x-forwarded-for'] = headers['cf-connecting-ip'] || 'local'
  return { method: request.method, url: u.pathname + u.search, headers, [Symbol.asyncIterator]: () => bodyChunks(request) }
}

/** A Node-style res that collects into a Response. */
export function nodeRes() {
  const r = { statusCode: 200, headers: new Headers(), body: undefined, setHeader(k, v) { r.headers.set(k, v) }, end(b) { r.body = b }, toResponse() { return new Response(r.body ?? null, { status: r.statusCode, headers: r.headers }) } }
  return r
}

/** 'owner/orders' from /api/counter/?__p=owner/orders or /api/counter/owner/orders (the same two spellings the router takes). */
export function routeOf(url) {
  const u = new URL(url)
  const p = u.searchParams.get('__p')
  return (p !== null ? p : u.pathname.replace(/^\/api\/counter\/?/, '')).replace(/^\/+|\/+$/g, '')
}

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

/** Run one owner slice. Owner token required (the loopback forwards the caller's Authorization header). */
async function runSlice(request) {
  const req = nodeReq(request)
  const res = nodeRes()
  try {
    requireOwner(req)
    let body
    try { body = JSON.parse(await new Response(request.body).text() || '{}') } catch { throw new HttpError(400, 'bad_json', 'Bad slice.') }
    const c = await counterCtx()
    const out = body.op === 'list' ? await ownerListOrdersStep(c, { open: body.open !== false, state: body.state, budget: stepBudget() })
      : body.op === 'rebuild' ? await ownerRebuildStep(c, { skipHook: !!body.skipHook, state: body.state, budget: stepBudget(), maxActions: isD1() ? D1_MAX_ACTIONS : Infinity })
        : (() => { throw new HttpError(400, 'invalid', 'Unknown slice.') })()
    send(res, 200, out)
  } catch (e) { sendError(res, e) }
  return res.toResponse()
}

/** Call slices until done. `slice(request)` is the loopback; it returns the slice's Response. */
export async function runSliced(op, params, auth, slice) {
  let state = null
  const orders = []
  for (let n = 0; n < MAX_SLICES; n++) {
    const res = await slice(new Request('https://internal.invalid/api/counter/?__p=owner/_slice', { method: 'POST', headers: { authorization: auth || '', 'content-type': 'application/json' }, body: JSON.stringify({ op, ...params, state }) }))
    const out = await res.json()
    if (!res.ok) return json(res.status, out)
    if (out.orders) orders.push(...out.orders)
    if (out.done) return op === 'list' ? json(200, { orders: sortOrderSummaries(orders) }) : json(200, out.result)
    state = out.state
  }
  return json(503, { error: { code: 'too_large', message: 'There are more orders than the free plan can sweep in one go. Run it again, or move to Workers Paid.' } })
}

export async function handleCounter(request, env, slice) {
  applyEnv(env)
  const route = routeOf(request.url)
  const auth = request.headers.get('authorization') || ''
  const loop = slice || ((r) => { throw new Error('no loopback') })
  if (route === 'owner/_slice' && request.method === 'POST') return runSlice(request)
  if (route === 'owner/orders' && request.method === 'GET') {
    const req = nodeReq(request), res = nodeRes()
    try { requireOwner(req) } catch (e) { sendError(res, e); return res.toResponse() }
    return runSliced('list', { open: new URL(request.url).searchParams.get('all') !== '1' }, auth, loop)
  }
  if (route === 'owner/rebuild' && (request.method === 'POST' || request.method === 'GET')) {
    const req = nodeReq(request), res = nodeRes()
    try { requireOwner(req) } catch (e) { sendError(res, e); return res.toResponse() }
    return runSliced('rebuild', {}, auth, loop)
  }
  if (route === 'owner/catalog/sold') {
    // ownerMarkSoldOffline asks for a rebuild: here that runs as slices too. (Set before the handler builds its ctx; it is the same cached object.)
    try {
      const c = await counterCtx()
      c.rebuild = async () => {
        const out = await runSliced('rebuild', { skipHook: true }, `Bearer ${process.env.COUNTER_OWNER_TOKEN || process.env.CRON_SECRET || ''}`, loop)
        if (!out.ok) throw new Error('rebuild failed')
      }
    } catch { /* the handler reports a misconfigured counter itself */ }
  }
  const res = nodeRes()
  await dispatch(nodeReq(request), res)
  return res.toResponse()
}

/** Same-origin only for the two proxies: they cost a Worker request each, and the free plan allows 100,000 a day for the whole account. */
export function sameSite(request) {
  const site = request.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin' || site === 'same-site'
  const host = new URL(request.url).host
  for (const h of ['origin', 'referer']) {
    const v = request.headers.get(h)
    if (v) { try { return new URL(v).host === host } catch { return false } }
  }
  return false
}

export async function handleRequest(request, env, slice) {
  const { pathname } = new URL(request.url)
  if (pathname === '/api/counter' || pathname.startsWith('/api/counter/')) return handleCounter(request, env, slice)
  if (pathname === '/api/feed' || pathname === '/api/article') {
    if (!sameSite(request)) return json(403, { error: 'Requests must come from asystemofcells.com' })
    return pathname === '/api/feed' ? handleFeed(request) : handleArticle(request)
  }
  return json(404, { error: 'Not found' })
}

/** Daily cron: the owner/rebuild the Vercel cron hit, authenticated with the owner token. */
export async function scheduledRebuild(env, slice) {
  applyEnv(env)
  const token = env.COUNTER_OWNER_TOKEN || env.CRON_SECRET
  // Counter is not switched on until its secrets are set: nothing to rebuild, and no daily error for it.
  if (!token) { console.log('scheduled rebuild skipped: Counter is not set up (no COUNTER_OWNER_TOKEN)'); return false }
  const res = await runSliced('rebuild', {}, `Bearer ${token}`, slice)
  if (!res.ok) throw new Error('scheduled rebuild failed: ' + res.status + ' ' + (await res.text()).slice(0, 200))
  console.log('scheduled rebuild ok', JSON.stringify((await res.json()).counters?.open || {}))
  return true
}
