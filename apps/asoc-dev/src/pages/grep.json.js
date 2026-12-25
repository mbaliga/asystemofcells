// Every line of every guide, for `grep`. Headings carry the anchor they lead to. Line numbers are the ones in the plain markdown file.
import { guides } from '../lib/plain.js'
const all = guides(import.meta.glob('./**/*.md', { eager: true }))
const out = Object.fromEntries(all.map(({ page, mod, text }) => {
  const heads = mod.getHeadings(); let code = false
  return [page.path, text.split('\n').map((l, i) => {
    if (/^```/.test(l)) { code = !code; return null }
    if (!l.trim() || /^\|[-| :]+\|$/.test(l)) return null
    const at = !code && /^#{2,3} /.test(l) ? heads.find((h) => l.replace(/^#+ /, '').replace(/[`*]/g, '') === h.text.replace(/’/g, "'"))?.slug : undefined
    return at ? [i + 1, l, at] : [i + 1, l]
  }).filter(Boolean)]
}))
export const GET = () => new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json' } })
