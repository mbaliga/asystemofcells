// Writes the draft of the full asoc.works for review. Not used by the Worker.
//   dist/draft.html   absolute links and Google-hosted fonts, so it opens anywhere
//   dist/check.html   the same with asoc.tools's own fonts and noindex, for an unlinked check page there
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { site } from './site.js'
const apps = JSON.parse(readFileSync(new URL('../../packages/roster/roster.public.json', import.meta.url))).cells
const base = { house: 'https://www.asystemofcells.com', tools: 'https://asoc.tools', self: 'https://asoc.works', apps }
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true })
writeFileSync(new URL('./dist/draft.html', import.meta.url), site({ ...base, fonts: 'google' }))
writeFileSync(new URL('./dist/check.html', import.meta.url), site({ ...base, fonts: 'tools', noindex: true }))
console.log('dist/draft.html and dist/check.html written')
