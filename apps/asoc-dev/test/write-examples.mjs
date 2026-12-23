// Writes the example themes from the theme maker's own code, so the pages, the downloads and the maker cannot disagree.
//   node apps/asoc-dev/test/write-examples.mjs          rewrite them
//   node apps/asoc-dev/test/write-examples.mjs --check  fail if any is out of date
import fs from 'node:fs'
import { PRESETS, house, clackpad, liftoff, fonebrew, typewright } from '../src/lib/theme-maker.js'

const dir = new URL('../public/examples/', import.meta.url)
const pond = { ...PRESETS[0], author: 'Your Name', license: 'CC0-1.0' }
const want = {
  'shared/pond.json': house(pond).text,
  'clackpad/pond.json': clackpad(pond, 'dark').text,
  'clackpad/signoff/themes/pond.json': clackpad(pond, 'dark').text,
  'liftoff/pond.liftofftheme': liftoff(pond, 'dark').text,
  'fonebrew/pond.theme.json': fonebrew(pond, 'dark').text,
  'typewright/pond.typewright.json': typewright(pond, 'dark').text,
}
let stale = 0
for (const [file, text] of Object.entries(want)) {
  const at = new URL(file, dir)
  const have = fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : null
  if (have === text) continue
  if (process.argv.includes('--check')) { console.error('out of date:', file); stale++ } else { fs.mkdirSync(new URL('.', at), { recursive: true }); fs.writeFileSync(at, text); console.log('wrote', file) }
}
process.exit(stale ? 1 : 0)
