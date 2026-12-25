// What the command line finds: pages, their headings, and the sample files.
import { PAGES } from '../lib/nav.js'
import { guides } from '../lib/plain.js'
const md = new Map(guides(import.meta.glob('./**/*.md', { eager: true })).map((g) => [g.page.href, g]))
const pages = [{ p: '~', u: '', t: 'Home' }, ...PAGES.map((p) => {
  const g = md.get(p.href), h = g ? g.mod.getHeadings().filter((x) => x.depth === 2).map((x) => [x.slug, x.text]) : []
  return { p: p.path, u: p.href.slice(1), t: g ? g.mod.frontmatter.heading ?? g.mod.frontmatter.title : p.title, ...(h.length ? { h } : {}) }
})]
export const GET = () => new Response(JSON.stringify({ pages, files: __SAMPLES__.map(({ text, ...f }) => f) }), { headers: { 'content-type': 'application/json' } })
