// The house's sites and routes, and the one function that turns a route id into an address.
// Plan: docs/DOMAIN_SPLIT_PLAN.md and docs/DOMAIN_SPLIT_HANDOFF.md (section 3).
//
// Rule: a link from one site to another is a route id, never a string. A site is `folded` while its pages
// still live on the house under their `legacy` paths, and `split` once it serves them from its own domain.
// Flipping a mode rewrites every link to that site, on every site, at the next build.

export const SITES = Object.freeze({
  house: { key: 'house', label: 'Apps', origin: 'https://www.asystemofcells.com', mode: 'split' },
  work: { key: 'work', label: 'Works', origin: 'https://asoc.works', mode: 'folded' },
  tools: { key: 'tools', label: 'Tools', origin: 'https://asoc.tools', mode: 'split' },
  prints: { key: 'prints', label: 'Alloy Prints', origin: 'https://prints.asoc.works', mode: 'folded' },
  // Alloy Forge runs at its own address (built from mbaliga/Alloy). It has no legacy path of its own.
  forge: { key: 'forge', label: 'Alloy Forge', origin: 'https://forge.asystemofcells.com', mode: 'split' },
})

// The shared bar, in order. Prints is not in it (plan, 1).
export const BAR = Object.freeze(['house', 'work', 'tools'])

// id -> [site, path on the site's own domain, path on the house today]. {param} fills from params.
const R = {
  // the house: these never move
  'house.home': ['house', '/', '/'],
  'house.about': ['house', '/about/', '/about/'],
  'house.privacy': ['house', '/privacy/', '/privacy/'],
  'house.terms': ['house', '/terms/', '/terms/'],
  'house.contact': ['house', '/contact/', '/contact/'],
  'house.fonts': ['house', '/hyle-fonts/', '/hyle-fonts/'],
  'house.app': ['house', '/{slug}/', '/{slug}/'],
  'house.app.privacy': ['house', '/{slug}/privacy/', '/{slug}/privacy/'],
  'house.alloy': ['house', '/alloy/', '/alloy/'],
  'house.alloy.tool': ['house', '/alloy/{tool}/', '/alloy/{tool}/'],
  'house.nooz.privacy': ['house', '/nooz/privacy/', '/nooz/privacy/'],

  // asoc.tools
  'tools.home': ['tools', '/', '/tools/'],
  'tools.viewer': ['tools', '/viewer/', '/tools/viewer/'],
  'tools.fylz': ['tools', '/fylz/', null], // the whole app, built from its own repo (online-apps.ref)
  'tools.fotoz': ['tools', '/fotoz/', null], // the same
  'tools.candlepunch': ['tools', '/candlepunch/', '/tools/typewright/'],
  'tools.texture': ['tools', '/texture/', '/tools/texture-background.html'],
  'tools.cells': ['tools', '/cells/', '/tools/cells-logo.html'],
  'tools.nooz': ['tools', '/nooz/', '/nooz/read/'],
  'tools.plate': ['tools', '/plate/', null], // new: the free half of the print slicer, which stays with Alloy Prints
  'tools.architects': ['tools', '/architects/', '/architecture/tools/'],
  'tools.sun': ['tools', '/sun/', '/architecture/tools/sun/'],
  'tools.wind': ['tools', '/wind/', '/architecture/tools/wind/'],
  'tools.tropical': ['tools', '/tropical/', '/architecture/tools/tropical/'],
  'tools.vaastu': ['tools', '/vaastu/', '/architecture/tools/vaastu/'],

  // asoc.works
  'work.home': ['work', '/', '/architecture/'],
  'work.project': ['work', '/work/{slug}/', '/architecture/work/{slug}/'],
  'work.page': ['work', '/{key}/', '/architecture/{key}/'],
  'work.commission': ['work', '/commission/', '/architecture/commission/'],

  // Alloy Prints
  'prints.home': ['prints', '/', '/prints/'],
  'prints.slicer': ['prints', '/slicer/', '/prints/slicer/'],

  // Alloy Forge, the web app itself
  'forge.home': ['forge', '/', null],
}

export const ROUTES = Object.freeze(Object.fromEntries(Object.entries(R).map(([id, [site, path, legacy]]) => [id, Object.freeze({ id, site, path, legacy })])))

function fill(pattern, params, id) {
  return pattern.replace(/\{(\w+)\}/g, (_, k) => {
    const v = params[k]
    if (v === undefined || v === null || v === '') throw new Error(`link(${id}): missing param "${k}"`)
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(String(v))) throw new Error(`link(${id}): bad param "${k}"=${JSON.stringify(v)}`)
    return String(v)
  })
}

/** Where a route lives right now: { origin, path }, as an absolute address would be built. */
export function resolve(id, params = {}, sites = SITES) {
  const r = ROUTES[id]
  if (!r) throw new Error(`link: unknown route "${id}"`)
  const target = sites[r.site]
  if (target.mode === 'split' || !r.legacy) return { origin: target.origin, path: fill(r.path, params, id) }
  return { origin: sites.house.origin, path: fill(r.legacy, params, id) }
}

/**
 * The address of route `id` as seen from site `from`: a path when it is on the same origin, else an absolute URL.
 * Throws on an unknown id, a missing param or a missing `from`, so a bad link fails the build.
 */
export function link(id, params = {}, { from, hash } = {}, sites = SITES) {
  if (!from || !sites[from]) throw new Error(`link(${id}): "from" must be one of ${Object.keys(sites).join(', ')}`)
  const { origin, path } = resolve(id, params, sites)
  const here = sites[from].mode === 'split' ? sites[from].origin : sites.house.origin
  const tail = hash ? `#${hash}` : ''
  return (origin === here ? path : origin + path) + tail
}

/** A site's home, as seen from `from`. */
export function home(siteKey, opts) {
  return link(`${siteKey === 'house' ? 'house' : siteKey}.home`, {}, opts)
}

/** The bar's three items as seen from `from`, with the current one marked. */
export function bar(from, sites = SITES) {
  return BAR.map((key) => ({ key, label: sites[key].label, href: link(`${key}.home`, {}, { from }, sites), current: key === from }))
}

/** Which site an absolute URL belongs to, or null. */
export function siteOf(url, sites = SITES) {
  const u = new URL(url)
  for (const s of Object.values(sites)) if (new URL(s.origin).host === u.host) return s.key
  if (u.host === 'asystemofcells.com') return 'house'
  return null
}

/**
 * Permanent redirects from the house's old paths to every route of a `split` site other than the house itself.
 * Cloudflare `_redirects` lines. A folded site emits none, which is what keeps a half-finished move safe.
 */
export function redirects(sites = SITES) {
  const out = []
  for (const r of Object.values(ROUTES)) {
    if (r.site === 'house' || !r.legacy || sites[r.site].mode !== 'split' || r.path.includes('{')) continue
    const to = sites[r.site].origin + r.path
    out.push(`${r.legacy} ${to} 301`)
    if (r.legacy.endsWith('/') && r.legacy !== '/') out.push(`${r.legacy.slice(0, -1)} ${to} 301`)
  }
  return out
}
