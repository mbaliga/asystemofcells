// A guide as plain markdown: what `curl asystemofcells.dev/start.md` returns, and what `grep` searches.
import { PAGES, rawOf } from './nav.js'
const SITE = 'https://asystemofcells.dev'
const files = Object.fromEntries(__SAMPLES__.filter((f) => f.text).map((f) => [f.p, f.text]))
const MARK = { in: '●', next: '◐', plan: '○' }

export function plain(mod) {
  const { title, description, heading, app } = mod.frontmatter
  const body = mod.rawContent().trim()
    .replace(/^(```\w*) file=(\S+)\n(?:```)/gm, (_, open, f) => { const t = files[`examples/${f}`]; if (!t) throw new Error(`no sample ${f}`); return `${SITE}/examples/${f}\n\n${open}\n${t.replace(/\n$/, '')}\n\`\`\`` })
    .replace(/<i class="(in|next|plan)"><\/i>/g, (_, s) => MARK[s] + ' ').replace(/<\/?span[^>]*>/g, '')
    .replace(/\]\(\/(?!\/)/g, `](${SITE}/`)
  return `# ${heading ?? title}\n\n${app ? description + '\n\n' : ''}${body}\n`
}
/** Every guide: { page, raw, text }, in the order of the file list. */
export function guides(mods) {
  const byUrl = new Map(Object.values(mods).map((m) => [m.url.replace(/([^/])$/, '$1/'), m]))
  return PAGES.filter((p) => p.kind === 'md').map((page) => { const m = byUrl.get(page.href); if (!m) throw new Error(`no markdown for ${page.href}`); return { page, raw: rawOf(page), mod: m, text: plain(m) } })
}
