// asoc.tools on Cloudflare Workers. Static files are served by Workers static assets and never reach this code;
// wrangler.jsonc sends only /api/* here. The only API is the Nooz reader's two fetch-and-stream helpers, the same
// ones the house runs (workers/asoc/proxy.js). There is no Counter on this site and nothing is stored.
import { handleFeed, handleArticle, sameSite } from '../../../workers/asoc/proxy.js'

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } })

export async function handle(request, env) {
  const { pathname } = new URL(request.url)
  if (pathname === '/api/feed' || pathname === '/api/article') {
    if (!sameSite(request)) return json(403, { error: 'Requests must come from asoc.tools' })
    return pathname === '/api/feed' ? handleFeed(request) : handleArticle(request)
  }
  if (pathname.startsWith('/api/')) return json(404, { error: 'Not found' })
  // A path with no static file lands here too: hand it back so html_handling and the 404 page apply.
  return env.ASSETS.fetch(request)
}

export default { fetch: (request, env) => handle(request, env) }
