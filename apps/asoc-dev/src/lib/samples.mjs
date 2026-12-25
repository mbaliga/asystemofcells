// The files a reader can open from the command line. Read once, by astro.config.mjs, and handed to the pages that list them.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const pub = fileURLToPath(new URL('../../public/', import.meta.url))
const WHAT = [[/^examples\/shared/, 'the shared colour file'], [/signoff\/extension/, 'Clackpad extension manifest'], [/signoff\/themes/, 'theme inside the extension'], [/\.cpx$/, 'Clackpad extension, packed'], [/cpkeymap/, 'Clackpad layout'], [/^examples\/clackpad\/pond/, 'Clackpad theme'], [/^examples\/clackpad/, 'Clackpad sample'], [/\.alloyext$/, 'Alloy Forge package, packed'], [/alloy-extension/, 'Alloy Forge manifest'], [/alloy\/.*\.js$/, 'Alloy Forge plugin code'], [/liftoff/, 'Liftoff theme'], [/fonebrew/, 'Fonebrew theme'], [/typewright/, 'Typewright theme'], [/ahap/, 'haptic effect'], [/opml/, 'feed list'], [/colours/, 'schema for the shared colour file']]
const walk = (dir) => fs.readdirSync(pub + dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
export function samples() {
  const files = [...walk('examples'), ...walk('schemas')].filter((p) => !p.endsWith('.png')).map((p) => {
    const bin = /\.(cpx|alloyext)$/.test(p)
    return { p, what: (p.startsWith('schemas/') && 'JSON schema') || WHAT.find(([re]) => re.test(p))?.[1] || 'sample', ...(bin ? { bin: true } : { text: fs.readFileSync(pub + p, 'utf8') }) }
  })
  return [...files, { p: 'clackpad/schemas/extension.schema.json', what: 'JSON schema' }, { p: 'clackpad/schemas/catalog.schema.json', what: 'JSON schema' }]
}
