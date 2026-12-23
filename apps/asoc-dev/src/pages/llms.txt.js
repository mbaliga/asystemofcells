// The same guides, listed for tools that read text.
import { guides } from '../lib/plain.js'
const all = guides(import.meta.glob('./**/*.md', { eager: true }))
const text = `# asystemofcells.dev\n\n> How to make themes and extensions for the asystemofcells apps. Every guide is also plain markdown.\n\n${all.map((g) => `- [${g.mod.frontmatter.title}](https://asystemofcells.dev/${g.raw}): ${g.mod.frontmatter.description}`).join('\n')}\n`
export const GET = () => new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
