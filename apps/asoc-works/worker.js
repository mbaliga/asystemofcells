// asoc.works, for now: the Architecture section of asystemofcells.com, served at asoc.works's own addresses.
// The pages themselves still live on the house (one source); this Worker fetches them and rewrites their links,
// so asoc.works/ is the practice page, /commission/ the commission form and /work/{slug}/ a project.
// The architect tools live on asoc.tools; everything else links back to the house.
// It stores nothing and adds no analytics. It is replaced when asoc.works gets its own site.
export const HOUSE = 'https://www.asystemofcells.com'
export const TOOLS = 'https://asoc.tools'
const SECTION = '/architecture'
// files the house serves at its root that the architecture pages load, and the Counter API the Commission form posts to
const PASS = /^\/(_astro\/|fonts\/|api\/|favicon\.svg$|og-image\.png$|robots\.txt$)/

/** Where a root-relative link on a house page should point when the page is shown on asoc.works. */
export function mapLink(u) {
  if (typeof u !== 'string' || !u.startsWith('/') || u.startsWith('//')) return u
  if (u === SECTION + '/tools' || u.startsWith(SECTION + '/tools/') || u.startsWith(SECTION + '/tools?')) {
    const rest = u.slice((SECTION + '/tools').length)
    return TOOLS + (rest === '' || rest === '/' ? '/architects/' : rest.startsWith('?') || rest.startsWith('#') ? '/architects/' + rest : rest)
  }
  if (u === SECTION || u.startsWith(SECTION + '/') || u.startsWith(SECTION + '?') || u.startsWith(SECTION + '#')) return u.slice(SECTION.length) || '/'
  if (PASS.test(u)) return u
  return HOUSE + u
}

class Links {
  constructor(attr) { this.attr = attr }
  element(el) { const v = el.getAttribute(this.attr); const m = mapLink(v); if (m !== v) el.setAttribute(this.attr, m) }
}

function rewrite(res) {
  const type = res.headers.get('content-type') || ''
  const out = new Response(res.body, res)
  out.headers.delete('content-length')
  const loc = out.headers.get('location')
  if (loc) {
    let l = loc
    if (l.startsWith(HOUSE)) l = l.slice(HOUSE.length) || '/'
    out.headers.set('location', mapLink(l))
  }
  if (!type.includes('text/html')) return out
  return new HTMLRewriter().on('a[href]', new Links('href')).on('form[action]', new Links('action')).transform(out)
}

export async function handle(request) {
  const url = new URL(request.url)
  const p = url.pathname
  // old house paths typed on this domain go to their place here
  if (p === SECTION || p.startsWith(SECTION + '/')) return Response.redirect(new URL(mapLink(p + url.search), url).href, 301)
  if (PASS.test(p)) {
    const init = { method: request.method, headers: request.headers, redirect: 'manual' }
    if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body
    return rewrite(await fetch(HOUSE + p + url.search, init))
  }
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
  const res = await fetch(HOUSE + SECTION + p + url.search, { method: request.method, headers: { accept: request.headers.get('accept') || '*/*' }, redirect: 'manual' })
  // not an architecture page: it is a house page, so send the visitor there
  if (res.status === 404) return Response.redirect(HOUSE + p + url.search, 302)
  return rewrite(res)
}

export default { fetch: (request) => handle(request) }
