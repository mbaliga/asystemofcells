// Writes the draft of the full asoc.works to dist/draft.html for review, with absolute links and Google-hosted
// fonts so it opens anywhere. Not used by the Worker.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { site } from './site.js'
const apps = JSON.parse(readFileSync(new URL('../../packages/roster/roster.public.json', import.meta.url))).cells
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true })
writeFileSync(new URL('./dist/draft.html', import.meta.url), site({ house: 'https://www.asystemofcells.com', tools: 'https://asoc.tools', self: 'https://asoc.works', apps, fonts: 'google' }))
console.log('dist/draft.html written')
