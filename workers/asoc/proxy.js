// The Nooz reader's two helpers on Cloudflare Workers. Neither parses anything: they fetch and stream, which costs
// almost no CPU (the free plan allows 10 ms). Behaviour matches api/feed.js and api/article.js, except that article
// extraction moved into the browser (nooz/read/js/extract.js).
const FEED_TIMEOUT_MS = 15000
const ARTICLE_TIMEOUT_MS = 8000
const MAX_ARTICLE_BYTES = 3_000_000
const UA = 'Mozilla/5.0 (compatible; NoozReader/1.0; +https://asystemofcells.com/nooz/read)'

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } })

export function isBlockedTarget(hostname) {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (lower === 'localhost') return true
  const v4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) {
    const [a, b] = v4.slice(1).map(Number)
    if (a === 127 || a === 10 || a === 0) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 169 && b === 254) return true
    return false
  }
  return lower === '::1' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')
}

/** The ?url= target, or a Response saying why not. */
function target(request) {
  if (request.method !== 'GET') return { err: json(405, { error: 'Method not allowed' }) }
  const t = new URL(request.url).searchParams.get('url')
  if (!t) return { err: json(400, { error: 'Missing url parameter' }) }
  let parsed
  try { parsed = new URL(t) } catch { return { err: json(400, { error: 'Invalid url' }) } }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return { err: json(400, { error: 'Unsupported protocol' }) }
  if (isBlockedTarget(parsed.hostname)) return { err: json(400, { error: 'Refused: internal address' }) }
  return { parsed }
}

export async function handleFeed(request, fetchImpl = fetch) {
  const { parsed, err } = target(request)
  if (err) return err
  let upstream
  try {
    upstream = await fetchImpl(parsed.toString(), { headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*', 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(FEED_TIMEOUT_MS) })
  } catch (e) { return json(502, { error: e && e.name === 'TimeoutError' ? 'Upstream timed out' : 'Upstream unreachable' }) }
  if (!upstream.ok) { upstream.body?.cancel(); return json(502, { error: `Upstream HTTP ${upstream.status}` }) }
  return new Response(upstream.body, { status: 200, headers: {
    'access-control-allow-origin': '*',
    'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    'content-type': upstream.headers.get('content-type') || 'application/xml; charset=utf-8',
  } })
}

/** Stops the stream after `max` bytes (a page longer than that is cut, as api/article.js cut it). */
function capped(max) {
  let n = 0
  return new TransformStream({ transform(chunk, c) { if (n >= max) return c.terminate(); n += chunk.byteLength; c.enqueue(n > max ? chunk.slice(0, chunk.byteLength - (n - max)) : chunk); if (n >= max) c.terminate() } })
}

/**
 * Success: the page's HTML, streamed, as text/html with the final URL in X-Article-Url. Failure: HTTP 200 with
 * { error, html: null }, the shape api/article.js used (Cloudflare replaces origin 5xx pages, so errors must travel as 200).
 */
export async function handleArticle(request, fetchImpl = fetch) {
  const { parsed, err } = target(request)
  if (err) return err
  const fail = (error) => json(200, { error, html: null })
  let upstream
  try {
    upstream = await fetchImpl(parsed.toString(), { headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(ARTICLE_TIMEOUT_MS) })
  } catch (e) { return fail(e && e.name === 'TimeoutError' ? 'Upstream timed out' : 'Upstream unreachable') }
  if (!upstream.ok) { upstream.body?.cancel(); return fail(`Upstream HTTP ${upstream.status}`) }
  const ct = (upstream.headers.get('content-type') || '').toLowerCase()
  if (ct && !ct.includes('html')) { upstream.body?.cancel(); return fail('Not an HTML page') }
  return new Response(upstream.body.pipeThrough(capped(MAX_ARTICLE_BYTES)), { status: 200, headers: {
    'content-type': upstream.headers.get('content-type') || 'text/html; charset=utf-8',
    'x-article-url': upstream.url || parsed.toString(),
    'cache-control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800',
  } })
}

/**
 * Same-origin only for the two proxies: they cost a Worker request each, and the free plan allows 100,000 a day for
 * the whole account. Shared by the house Worker (workers/asoc) and the asoc.tools Worker (apps/asoc-tools/worker).
 */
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
