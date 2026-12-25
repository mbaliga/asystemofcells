#!/usr/bin/env node
// Turns each house theme's recipe.json into colours.json, theme.json, one file per app and the Clackpad packs, after checking that
// every pair of colours an app really puts together can be read, and that the three accents differ for every kind of sight.
//   node themes/build.mjs            write them
//   node themes/build.mjs --check    change nothing; exit 1 when a rule fails or a file is out of date
//   node themes/build.mjs --report   also print the tightest number for each theme
// Then run: pnpm store:build
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { fonebrew, typewright } from './lib/waiting.mjs'
import { contrast, luminance, mix, apart, seen, SIGHTS } from './lib/colour.mjs'

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..')
const check = process.argv.includes('--check'), report = process.argv.includes('--report')
const ORDER = ['brine', 'loam', 'orchid', 'lichen', 'kiln', 'plainsight']
const KEYS = ['primary', 'secondary', 'tertiary', 'background', 'surface', 'surfaceVariant', 'onBackground', 'onSurface']
const MODES = ['light', 'dark'], AUTHOR = 'A System of Cells', LICENSE = 'MIT'
// A Clackpad extension holds four themes at most, so two of ours, light and dark, go in each.
const PACKS = { 'brine-and-orchid': ['brine', 'orchid'], 'loam-and-kiln': ['loam', 'kiln'], 'lichen-and-plainsight': ['lichen', 'plainsight'] }
const json = (o) => JSON.stringify(o, null, 2) + '\n'
const problems = [], rows = {}

/** Every pair of colours an app really puts together, with the least contrast it may have. `floor` is higher for Plainsight. */
function audit(t) {
  const floor = t.floor ?? 4.5, seenRows = (rows[t.slug] = [])
  const need = (what, got, min) => { seenRows.push({ what, got, min }); if (got < min) problems.push(`${t.slug}: ${what} is ${got.toFixed(2)}, needs ${min}`) }
  for (const m of MODES) {
    const c = t.colors[m], grounds = [['background', c.background], ['surface', c.surface], ['raised surface', c.surfaceVariant]]
    for (const k of KEYS) if (!/^#[0-9A-F]{6}$/.test(c[k])) problems.push(`${t.slug}: colors.${m}.${k} must be #RRGGBB in capitals`)
    for (const [g, ground] of grounds) {
      for (const k of ['onBackground', 'onSurface', 'primary', 'secondary', 'tertiary']) need(`${m} ${k} on ${g}`, contrast(c[k], ground), k.startsWith('on') ? Math.max(floor, 7) : floor)
      // Runout writes its quiet text as onSurface at 64% (dark) or 68% (light).
      need(`${m} Runout quiet text on ${g}`, contrast(mix(c.onSurface, ground, m === 'dark' ? 0.64 : 0.68), ground), 4.5)
    }
    // Fotoz tints a chosen chip with 30% of the accent and writes on it in the accent (primary) or the text colour (secondary).
    need(`${m} Fotoz chosen chip`, contrast(c.primary, mix(c.primary, c.background, 0.3)), 3)
    need(`${m} Fotoz second chip`, contrast(c.onSurface, mix(c.secondary, c.background, 0.3)), 4.5)
    // Words on a filled button. Fotoz switches ink at luminance 0.179, Runout takes the better of two, Liftoff switches at 0.45.
    need(`${m} words on the accent, Fotoz`, contrast(c.primary, luminance(c.primary) > 0.179 ? '#111114' : '#FFFFFF'), 4.5)
    need(`${m} words on the accent, Runout`, Math.max(contrast(c.primary, '#FFFFFF'), contrast(c.primary, '#111111')), 4.5)
    const l = t.liftoff[m], la = l.accent ?? c.primary
    need(`${m} words on the accent, Liftoff`, contrast(la, luminance(la) > 0.45 ? '#0A0B10' : '#FFFFFF'), 4.5)
    const lg = m === 'light' ? ['#F3F4F8', '#FFFFFF'] : ['#0A0B10', '#161922']
    for (const g of lg) need(`${m} accent on Liftoff's own ${g}`, contrast(la, g), floor)
    for (const w of [l.wallpaper.color, l.wallpaper.from, l.wallpaper.to].filter(Boolean)) need(`${m} Liftoff text on wallpaper ${w}`, contrast(m === 'light' ? '#2A2E3A' : '#C9CDD6', w), Math.max(floor, 4.5))
    // Three accents that do three jobs have to differ for every kind of sight.
    const acc = ['primary', 'secondary', 'tertiary']
    for (const s of SIGHTS) for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) need(`${m} ${acc[i]} from ${acc[j]}, ${s} sight`, apart(seen(c[acc[i]], s), seen(c[acc[j]], s)), 5)
    // Clackpad judges letters on its own key face, pale for chalk and katli.
    const k = clackpad(t, m), face = ['chalk', 'katli'].includes(k.keys.style) ? '#F5F3ED' : '#1A1A1C'
    if (k.palette.ink) {
      need(`${m} Clackpad letters on the board`, contrast(k.palette.ink, k.palette.surface), floor)
      need(`${m} Clackpad letters on a key`, contrast(k.palette.ink, face), floor)
      need(`${m} Clackpad corner symbols on a key`, contrast(k.keys.roles.alt, face), floor)
    }
    need(`${m} Clackpad words on the accent`, contrast(k.palette['accent-ink'], k.palette.accent), 4.5)
    need(`${m} Clackpad accent on the board`, contrast(k.palette.accent, k.palette.surface), 3)
  }
}

function shared(t) {
  return { version: 1, name: t.name, colors: Object.fromEntries(MODES.map((m) => [m, Object.fromEntries(KEYS.map((k) => [k, t.colors[m][k]]))])) }
}
const paleSoft = (k) => ['candy', 'jelly'].includes(k.style) && k.colorway !== 'black'
function clackpad(t, m) {
  const c = t.colors[m], own = t.clackpad[m]
  const { palette = {}, keys = {}, ...rest } = own
  const accent = palette.accent ?? c.primary
  // On a pale candy or jelly board Clackpad prints its own dark letters. Its importer still judges ink against a dark key there and
  // would "correct" ours to white, so these files leave ink and corner symbols out.
  const printed = paleSoft(keys)
  return {
    format: 'clackpad-theme/1', id: `${t.slug}-${m}`, name: `${t.name} ${m}`, author: AUTHOR, version: t.version, description: t.summary,
    palette: { background: c.background, surface: c.surface, ...(!printed && { ink: c.onSurface }), accent, 'accent-ink': contrast('#FFFFFF', accent) > contrast('#0B0B10', accent) ? '#FFFFFF' : '#0B0B10', ...palette },
    keys: { ...keys, ...(!printed && { roles: { alt: c.secondary, ...keys.roles } }) },
    ...rest,
  }
}
function liftoff(t, m) {
  const { accent, themeMode, ...rest } = t.liftoff[m]
  return { format: 'liftoff-theme', formatVersion: 1, name: `${t.name} ${m}`, author: AUTHOR, version: t.version, settings: { themeMode: themeMode ?? m, accent: accent ?? t.colors[m].primary, ...rest } }
}
const recipe = (slug) => ({ slug, ...JSON.parse(fs.readFileSync(path.join(here, slug, 'recipe.json'), 'utf8')) })

const out = new Map()
for (const slug of ORDER) {
  const t = recipe(slug), files = [], put = (p, text) => out.set(p, text)
  audit(t)
  const file = (app, name, mode, text, state = 'released') => { put(`themes/${slug}/files/${name}`, text); files.push({ app, file: name, ...(mode && { mode }), state }) }
  const both = json(shared(t))
  put(`themes/${slug}/colours.json`, both)
  for (const m of MODES) file('clackpad', `${slug}-${m}.clackpad.json`, m, json(clackpad(t, m)))
  for (const m of MODES) file('liftoff', `${slug}-${m}.liftofftheme`, m, json(liftoff(t, m)))
  for (const app of ['fotoz', 'runout']) file(app, `${slug}.json`, null, both)
  for (const app of ['fylz', 'brwzr', 'mail']) file(app, `${slug}.json`, null, both, 'waiting')
  for (const [app, write] of [['fonebrew', fonebrew], ['typewright', typewright]]) for (const m of MODES) {
    const w = write({ name: t.name, author: AUTHOR, license: LICENSE, colors: t.colors }, m)
    if (w.problem) problems.push(`${slug}: ${app} ${m}: ${w.problem}`)
    else file(app, `${slug}-${m}.${app}.json`, m, w.text, 'waiting')
  }
  put(`themes/${slug}/theme.json`, json({ name: t.name, version: t.version, author: AUTHOR, license: LICENSE, summary: t.summary, files }))
}
for (const [pack, slugs] of Object.entries(PACKS)) for (const slug of slugs) for (const m of MODES) out.set(`extensions/clackpad/${pack}/themes/${slug}-${m}.json`, json(clackpad(recipe(slug), m)))
for (const [p, text] of out) {
  const f = path.join(root, p)
  if (check) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) problems.push(`${p} is out of date: run node themes/build.mjs`) }
  else if (!problems.length) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text) }
}
const count = Object.values(rows).flat().length
if (report) for (const [s, r] of Object.entries(rows)) { r.sort((a, b) => a.got / a.min - b.got / b.min); console.log(`${s}: ` + r.slice(0, 4).map((x) => `${x.what} ${x.got.toFixed(2)} of ${x.min}`).join('; ')) }
if (problems.length) { for (const p of problems) console.error(`  - ${p}`); console.error(`${problems.length} problems in ${count} checks`); process.exit(1) }
console.log(`OK  ${count} checks, ${out.size} files${check ? ' up to date' : ' written'}`)
