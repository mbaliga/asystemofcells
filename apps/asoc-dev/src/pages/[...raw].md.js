// Each guide again as plain markdown, at the address the path shows: /start.md, /clackpad/extensions.md, /clackpad/index.md.
import { guides } from '../lib/plain.js'
const all = guides(import.meta.glob('./**/*.md', { eager: true }))
export const getStaticPaths = () => all.map((g) => ({ params: { raw: g.raw.replace(/\.md$/, '') }, props: { text: g.text } }))
export const GET = ({ props }) => new Response(props.text, { headers: { 'content-type': 'text/markdown; charset=utf-8' } })
