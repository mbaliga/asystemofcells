#!/usr/bin/env node
// Copies the Clackpad web tools out of a Clackpad checkout into this site's static
// files, rewriting the few relative paths that only make sense inside that repo.
//   node scripts/sync-clackpad-studio.mjs /path/to/Clackpad
// Result (all under apps/asoc-com/public/clackpad/, so Astro serves them untouched and,
// per the analytics boundary, never injects anything into them):
//   layout-designer/   Studio (index.html), classic list view (classic.html), shared/, keyboard.html (the live preview engine)
//   extension-studio/  Extension Studio (index.html)
//   sdk/               validate-core.mjs, zip-core.mjs, templates/ (what Extension Studio imports)
// The site's look is put on here, from clackpad-studio-look.mjs and public/clackpad/studio-look/ (which a sync leaves alone).
// Re-run after changing web-config/ or clackpad/extensions-sdk/ in the Clackpad repo and commit the result.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { dressStudio, dressClassic, dressLayers, dressExtension } from './clackpad-studio-look.mjs'

const src = path.resolve(process.argv[2] || '')
const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(here, '..', 'apps/asoc-com/public/clackpad')
const need = (p) => { if (!fs.existsSync(p)) { console.error(`missing ${p} (pass the Clackpad checkout path)`); process.exit(2) } return p }
const read = (p) => fs.readFileSync(need(p), 'utf8')
function rewrite(text, pairs, label) {
  for (const [from, to] of pairs) {
    if (!text.includes(from)) { console.error(`${label}: expected ${JSON.stringify(from)} not found; the source changed, update this script`); process.exit(1) }
    text = text.split(from).join(to)
  }
  return text
}
const put = (rel, data) => { const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data) }

const wc = path.join(src, 'web-config')
fs.rmSync(path.join(out, 'layout-designer'), { recursive: true, force: true })
fs.rmSync(path.join(out, 'extension-studio'), { recursive: true, force: true })
fs.rmSync(path.join(out, 'sdk'), { recursive: true, force: true })

put('layout-designer/index.html', dressStudio(rewrite(read(path.join(wc, 'studio.html')), [
  ["'../clackpad/app/src/main/assets/keyboard.html'", "'keyboard.html'"],
  ['href="index.html"', 'href="classic.html"'],
  ['href="extension-studio.html"', 'href="/clackpad/extension-studio/"'],
], 'studio.html')))
put('layout-designer/classic.html', dressClassic(read(path.join(wc, 'index.html'))))
fs.cpSync(need(path.join(wc, 'shared')), path.join(out, 'layout-designer/shared'), { recursive: true })
put('layout-designer/shared/layers-panel.js', dressLayers(read(path.join(wc, 'shared/layers-panel.js'))))
fs.copyFileSync(need(path.join(src, 'clackpad/app/src/main/assets/keyboard.html')), path.join(out, 'layout-designer/keyboard.html'))

put('extension-studio/index.html', dressExtension(rewrite(read(path.join(wc, 'extension-studio.html')), [
  ["const SDK = '../clackpad/extensions-sdk/';", "const SDK = '/clackpad/sdk/';"],
  ['href="studio.html"', 'href="/clackpad/layout-designer/"'],
], 'extension-studio.html')))

const sdk = path.join(src, 'clackpad/extensions-sdk')
for (const f of ['validate-core.mjs', 'zip-core.mjs']) { put(`sdk/${f}`, read(path.join(sdk, f))) }
fs.cpSync(need(path.join(sdk, 'templates')), path.join(out, 'sdk/templates'), { recursive: true })
console.log('synced into', out)
