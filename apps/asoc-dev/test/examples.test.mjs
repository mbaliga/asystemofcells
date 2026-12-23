// The examples on the pages are the files people download. This keeps them true.
//   node --test apps/asoc-dev/test/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PRESETS, KEYS, writeAll, readHouse, readableNotes } from '../src/lib/theme-maker.js'
import { contrast } from '../src/lib/color.js'
import { APPS } from '../src/data/apps.js'

const at = (p) => fileURLToPath(new URL(p, import.meta.url))
const EX = at('../public/examples/'), SDK = at('../../../extensions/sdk/')
const node = (...a) => execFileSync(process.execPath, a, { encoding: 'utf8', stdio: 'pipe' })

test('the example themes are what the theme maker writes', () => { node(at('./write-examples.mjs'), '--check') })

test('Clackpad: the example extension passes the SDK, as a folder and packed', () => {
  node(SDK + 'validate.mjs', EX + 'clackpad/signoff'); node(SDK + 'validate.mjs', EX + 'clackpad/signoff.cpx')
  const out = `${fs.mkdtempSync(`${process.env.RUNNER_TEMP ?? '/tmp'}/asoc-dev-`)}/s.cpx`
  node(SDK + 'pack.mjs', EX + 'clackpad/signoff', out)
  assert.deepEqual(fs.readFileSync(out), fs.readFileSync(EX + 'clackpad/signoff.cpx'), 'signoff.cpx is older than its folder: pack it again')
})

test('Clackpad: every whole manifest shown on a page passes the SDK', () => {
  const md = fs.readFileSync(at('../src/pages/extensions/index.md'), 'utf8')
  const blocks = [...md.matchAll(/```json\n(\{[\s\S]*?\n\})\n```/g)].map((m) => JSON.parse(m[1])).filter((j) => j.schema === 'clackpad-extension/1')
  assert.equal(blocks.length, 1)
  for (const b of blocks) { const d = fs.mkdtempSync('/tmp/asoc-dev-'); fs.writeFileSync(`${d}/extension.json`, JSON.stringify(b)); node(SDK + 'validate.mjs', d) }
})

test('every JSON file in public parses', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
  const files = walk(at('../public')).filter((f) => /\.(json|liftofftheme|ahap)$/.test(f))
  assert.ok(files.length > 10)
  for (const f of files) assert.doesNotThrow(() => JSON.parse(fs.readFileSync(f, 'utf8')), f)
})

test('presets work in every app and read well', () => {
  for (const p of PRESETS) { assert.deepEqual(readableNotes(p), [], p.name); for (const o of writeAll(p)) assert.ok(!o.problem, `${p.name} ${o.app} ${o.mode}: ${o.problem}`) }
})

test('the shared file round-trips, and bad ones are named', () => {
  const file = writeAll(PRESETS[0])[0].text
  assert.deepEqual(readHouse(file).theme, PRESETS[0])
  assert.match(readHouse('{').problem, /JSON/); assert.match(readHouse('{"version":2}').problem, /version/)
  const o = JSON.parse(file); delete o.colors.dark.primary; assert.match(readHouse(JSON.stringify(o)).problem, /dark\.primary/)
})

test('odd names and hostile text make safe files', () => {
  const t = { ...structuredClone(PRESETS[0]), name: '  ../../Ünï\u0000 "cödé"\u202e 🎨 9 ', author: '\n<b>x</b>' }
  for (const o of writeAll(t)) { assert.match(o.file, /^[a-z0-9][a-z0-9.-]+$/); const j = JSON.parse(o.text); assert.ok(!/[\u0000-\u001f\u202a-\u202e]/.test(j.name + (j.author ?? ''))) }
  for (const name of ['', '***', '日本']) for (const o of writeAll({ ...t, name })) assert.match(o.file, /^[a-z]/)
})

test('text in every written file can be read', () => {
  for (const p of PRESETS) for (const mode of ['light', 'dark']) {
    const by = Object.fromEntries(writeAll(p).filter((o) => o.mode === mode).map((o) => [o.app, JSON.parse(o.text)]))
    assert.ok(contrast(by.clackpad.palette.ink, by.clackpad.palette.surface) >= 4.5)
    const f = by.fonebrew.theme.colors; for (const g of ['background', 'surface', 'field']) for (const t of ['text', 'quiet']) assert.ok(contrast(f[t], f[g]) >= 4.5)
    const c = by.typewright.colors; assert.ok(contrast(c.ink, c.canvas) >= 4.5 && contrast(c.muted, c.canvas) >= 4.5)
  }
  assert.equal(KEYS.length, 8)
})

test('the app list matches the roster', () => {
  const roster = JSON.parse(fs.readFileSync(at('../../../packages/roster/roster.public.json'), 'utf8')).cells.map((c) => c.slug)
  for (const a of APPS) assert.ok(roster.includes(a.slug), a.slug)
})

test('every page in the file list has a source, and every source is in the list', async () => {
  const { PAGES, sourceOf } = await import('../src/lib/nav.js')
  const pages = at('../src/pages'), walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
  for (const p of PAGES) assert.ok(fs.existsSync(`${pages}/${sourceOf(p)}`), `${p.path}: ${sourceOf(p)}`)
  const listed = new Set(PAGES.map(sourceOf)), other = new Set(['index.astro', '404.astro', 'roster/[slug].astro'])
  for (const f of walk(pages).map((f) => f.slice(pages.length).replace(/^\//, '')).filter((f) => /\.(md|astro)$/.test(f))) assert.ok(listed.has(f) || other.has(f), `${f} is not in src/lib/nav.js`)
})

test("the site's own theme is the one its stylesheet starts from, and reads well", async () => {
  const { HOUSE } = await import('../src/lib/theme-maker.js')
  const css = fs.readFileSync(at('../../../packages/dev-shell/shell.css'), 'utf8')
  const [, dark] = /^:root \{([\s\S]*?)\n\}/m.exec(css), [, light] = /^:root\[data-theme='light'\] \{([\s\S]*?)\n\}/m.exec(css)
  for (const [mode, block] of [['dark', dark], ['light', light]]) for (const k of KEYS) assert.equal(new RegExp(`--${k}: (#\\w{6})`).exec(block)?.[1].toUpperCase(), HOUSE.colors[mode][k], `${mode} ${k}`)
  assert.deepEqual(readableNotes(HOUSE), [])
})
