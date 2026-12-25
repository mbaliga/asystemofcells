// One set of colours in, one theme file per app out. The set is the house colour file that Fotoz and Runout read as it is;
// the others keep richer formats of their own, so their files are written here and held to each app's own rules.
// Every writer returns { file, text, notes }, or { problem } when these colours cannot work in that app.
// Checked against the apps' real parsers: see test/README.md.
import { contrast, deltaE, lightnessGap, nudge, mix, at, oklab, isHex } from './color.js'

export const KEYS = ['primary', 'secondary', 'tertiary', 'background', 'surface', 'surfaceVariant', 'onBackground', 'onSurface']
const MARGIN = 0.02 // so a rounding step in an app never turns a pass into a refusal

export const slug = (s) => String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36).replace(/-+$/, '') || 'theme'
const clean = (s, max) => String(s ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max).trim()
const json = (o) => JSON.stringify(o, null, 2) + '\n'
const up = (c) => c.toUpperCase()

/** Reads a house colour file. Returns { theme } or { problem }. Same rules as Fotoz and Runout, #RRGGBB only. */
export function readHouse(text) {
  let o
  try { o = JSON.parse(text) } catch { return { problem: 'This is not valid JSON.' } }
  if (!o || typeof o !== 'object' || o.version !== 1) return { problem: 'This is not a house colour file: "version" must be 1.' }
  const colors = {}
  for (const mode of ['light', 'dark']) {
    const from = o.colors?.[mode]
    if (!from) return { problem: `Missing "colors.${mode}".` }
    colors[mode] = {}
    for (const k of KEYS) {
      let v = from[k]
      if (typeof v === 'string' && /^#ff[0-9a-f]{6}$/i.test(v)) v = '#' + v.slice(3)
      if (!isHex(v)) return { problem: `"colors.${mode}.${k}" must be a colour like #RRGGBB.` }
      colors[mode][k] = up(v)
    }
  }
  return { theme: { name: clean(o.name, 40) || 'Custom theme', colors } }
}

export function house(t) {
  const set = (m) => Object.fromEntries(KEYS.map((k) => [k, up(t.colors[m][k])]))
  return { file: `${slug(t.name)}.json`, text: json({ version: 1, name: clean(t.name, 40) || 'My theme', colors: { light: set('light'), dark: set('dark') } }), notes: readableNotes(t) }
}

/** Words that would be hard to read. The house file is accepted as it is, so this only warns. */
export function readableNotes(t) {
  const out = []
  for (const mode of ['light', 'dark']) {
    const c = t.colors[mode]
    for (const [ink, ground, a, b] of [['onBackground', 'background', 'Text', 'the background'], ['onSurface', 'surface', 'Text', 'a surface'], ['onSurface', 'surfaceVariant', 'Text', 'a raised surface']]) {
      const r = contrast(c[ink], c[ground])
      if (r < 4.5) out.push(`${mode === 'light' ? 'Light' : 'Dark'}: ${a.toLowerCase()} on ${b} is ${r.toFixed(1)} to 1. Aim for 4.5.`)
    }
  }
  return out
}

const moved = (notes, what, from, to) => { if (up(from) !== up(to)) notes.push(`${what} moved from ${up(from)} to ${up(to)} so it can be read.`) }

export function clackpad(t, mode) {
  const c = t.colors[mode], notes = [], dark = mode === 'dark'
  const face = dark ? '#1A1A1C' : '#F5F3ED'
  const ink = nudge(c.onSurface, (x) => contrast(x, c.surface) >= 4.5 + MARGIN && contrast(x, face) >= 3 + MARGIN)
  if (!ink) return { problem: `No text colour reads on both this surface and Clackpad's ${dark ? 'dark' : 'pale'} keys. Try a ${dark ? 'darker' : 'lighter'} surface.` }
  moved(notes, 'Key text', c.onSurface, ink)
  const on = contrast('#FFFFFF', c.primary) >= 3 + MARGIN ? '#FFFFFF' : '#0B0B10'
  const base = slug(t.name), id = `${base}-${mode}`
  return {
    file: `${id}.clackpad.json`, notes,
    text: json({ format: 'clackpad-theme/1', id, name: clean(t.name, 32) + (dark ? ' dark' : ' light'), ...(t.author ? { author: clean(t.author, 60) } : {}), palette: { background: up(c.background), surface: up(c.surface), ink: up(ink), accent: up(c.primary), 'accent-ink': on }, keys: { style: dark ? 'soft' : 'chalk', colorway: dark ? 'black' : 'silver', roles: { alt: up(nudge(c.secondary, (x) => contrast(x, face) >= 3 + MARGIN) ?? ink) } } }),
  }
}

export function liftoff(t, mode) {
  const c = t.colors[mode], notes = []
  const themeMode = mode === 'light' ? 'light' : up(c.background) === '#000000' ? 'amoled' : 'dark'
  return {
    file: `${slug(t.name)}-${mode}.liftofftheme`, notes,
    text: json({ format: 'liftoff-theme', formatVersion: 1, name: clean(t.name, 80) || 'My theme', ...(t.author ? { author: clean(t.author, 80) } : {}), version: '1.0', settings: { themeMode, accent: up(c.primary), wallpaper: { kind: 'gradient', from: up(c.background), to: up(c.surfaceVariant), angle: 90 } } }),
  }
}

// Fonebrew: what the app says with colour. A theme can't change these, so its grounds must carry them (docs/format/theme.md).
const SAYS = { dark: ['#CCEC75', '#3ED4FF', '#E0941A', '#F0786E', '#5BBF7A'], light: ['#35600F', '#00786A', '#7D5200', '#B3261E', '#17652F'] }
const EDGE = { dark: '#6F737B', light: '#80848C' }

export function fonebrew(t, mode) {
  const c = t.colors[mode], notes = [], end = mode === 'dark' ? '#000000' : '#FFFFFF'
  const ground = (g) => {
    for (let k = 0; k <= 1.0001; k += 0.04) { const x = mix(g, end, Math.min(1, k)); if (SAYS[mode].every((s) => contrast(s, x) >= 4.5 + MARGIN) && contrast(EDGE[mode], x) >= 3 + MARGIN) return x }
    return end
  }
  const background = ground(c.background), surface = ground(c.surface), field = ground(c.surfaceVariant)
  for (const [what, a, b] of [['The background', c.background, background], ['The surface', c.surface, surface], ['The field', c.surfaceVariant, field]]) if (up(a) !== up(b)) notes.push(`${what} moved from ${up(a)} to ${up(b)} so warnings and the "on this phone" mark still show.`)
  const all = [background, surface, field], reads = (x) => all.every((g) => contrast(x, g) >= 4.5 + MARGIN)
  const text = nudge(c.onBackground, reads)
  const quiet = text && nudge(mix(text, background, 0.35), reads)
  const accent = nudge(c.primary, (x) => contrast(x, background) >= 3 + MARGIN && contrast(x, surface) >= 3 + MARGIN)
  if (!text || !quiet || !accent) return { problem: 'No text colour reads on all three grounds. Bring the background, surface and raised surface closer together.' }
  moved(notes, 'Text', c.onBackground, text); moved(notes, 'The accent', c.primary, accent)
  const id = `theme.${slug(t.author || 'mine').replace(/^(\d)/, 'a$1')}.${slug(t.name).replace(/^(\d)/, 't$1')}-${mode}`
  return {
    file: `${slug(t.name)}-${mode}.theme.json`, notes,
    text: json({ format: 'fonebrew-extension', formatVersion: 1, id, name: clean(t.name, 50) + (mode === 'dark' ? ' dark' : ' light'), version: '1.0.0', kind: 'theme', author: clean(t.author, 80) || 'Not stated', license: clean(t.license, 60) || 'NOASSERTION', description: '', capabilities: ['appearance.write'], theme: { mode: mode.toUpperCase(), accent: up(accent), texture: 0.15, colors: { background: up(background), surface: up(surface), field: up(field), outline: up(mix(field, text, 0.16)), line: up(mix(background, text, 0.12)), text: up(text), quiet: up(quiet) } } }),
  }
}

// Typewright: ink and muted 4.5 to 1 on the canvas and every line 3 to 1; accent, snap target and nodes plainly different from
// each other; nothing near the close button's red.
const RED = { dark: '#FF5A4E', light: '#D0342C' }
const MEANING = { dark: { snap: '#08FED5', c1: '#FFB300', c2: '#FF5FD2' }, light: { snap: '#0A9D8E', c1: '#B57A00', c2: '#B8248F' } }

export function typewright(t, mode) {
  const c = t.colors[mode], notes = [], red = RED[mode], m = MEANING[mode]
  const clear = (x) => deltaE(x, red) >= 20.5
  const apart = (x, y) => lightnessGap(x, y) >= 25.2 || deltaE(x, y) >= 30.3
  const find = (from, ok) => {
    let best = null, cost = Infinity
    for (const f of from) {
      const L = oklab(f)[0]
      for (const turn of [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2, 2, -2, 3.1]) for (let d = -0.6; d <= 0.6001; d += 0.03) for (const ch of [1, 0.7, 1.3]) {
        if (L + d < 0 || L + d > 1) continue
        const x = d === 0 && turn === 0 && ch === 1 ? up(f) : at(f, L + d, turn, ch)
        const k = deltaE(x, f)
        if (k < cost && ok(x)) { best = x; cost = k }
      }
      if (best) return best
    }
    return null
  }
  const canvas = clear(c.background) ? up(c.background) : find([c.background], clear)
  const line = (x) => clear(x) && contrast(x, canvas) >= 3 + MARGIN
  const text = (x) => clear(x) && contrast(x, canvas) >= 4.5 + MARGIN
  const ink = canvas && nudge(c.onBackground, text)
  // muted: as quiet as the rules allow, so the accent has room to differ from it
  const muted = ink && nudge(mix(ink, canvas, 0.4), text)
  if (!muted) return { problem: 'This background sits in the middle of the scale, where no text reads well. Make it lighter or darker.' }
  const nodes = [ink, muted]
  const accent = find([c.primary, c.secondary, c.tertiary], (x) => line(x) && nodes.every((n) => apart(x, n)))
  const snapTarget = accent && find([c.tertiary, m.snap, c.secondary], (x) => line(x) && apart(x, accent) && nodes.every((n) => apart(x, n)))
  const comparison1 = snapTarget && find([m.c1, c.secondary], line), comparison2 = comparison1 && find([m.c2, c.tertiary], line)
  if (!comparison2) return { problem: 'No accent stands apart from the text on this background. Make the background lighter or darker.' }
  moved(notes, 'The background', c.background, canvas); moved(notes, 'Ink', c.onBackground, ink); moved(notes, 'The accent', c.primary, accent)
  return {
    file: `${slug(t.name)}-${mode}.typewright.json`, notes,
    text: json({ format: 'typewright-theme', version: 1, id: `${slug(t.name)}-${mode}`, name: clean(t.name, 50) || 'My theme', dark: mode === 'dark', grain: 0.1, gridOpacity: 0.09, colors: { canvas, ink, muted, accent, cornerNode: ink, smoothNode: ink, offCurve: muted, handleLine: muted, selectedNode: accent, snapTarget, metricLines: muted, guides: muted, constructionLines: muted, gridLines: muted, comparison1, comparison2, comparison3: ink, comparison4: muted } }),
  }
}

/** The apps a theme can be made for, in the order the maker lists them. `both` means one file holds light and dark. */
export const APPS = [
  { id: 'house', apps: ['Fotoz', 'Runout'], both: true, write: house, where: 'Fotoz: Settings, theme, Custom. Runout: Settings, Custom theme, Import JSON. Fylz, Brwzr and You\'ve got Mail read it too, from their next releases.' },
  { id: 'clackpad', apps: ['Clackpad'], write: clackpad, where: 'Settings, Appearance, Theme, Import theme.' },
  { id: 'liftoff', apps: ['Liftoff'], write: liftoff, where: 'Ground Control, Look, Themes, Import theme.' },
  { id: 'fonebrew', apps: ['Fonebrew'], write: fonebrew, where: 'Settings, Look. In the next release.' },
  { id: 'typewright', apps: ['Typewright'], write: typewright, where: 'Theme editor, Import. In the next release.' },
]

export const PRESETS = [
  { name: 'Pond', colors: { light: { primary: '#2F6B4F', secondary: '#4F7A8C', tertiary: '#8A6D1F', background: '#F5F8F4', surface: '#FFFFFF', surfaceVariant: '#E6EDE6', onBackground: '#16201B', onSurface: '#16201B' }, dark: { primary: '#8FD9B0', secondary: '#8FC1D6', tertiary: '#E3C36B', background: '#0A1210', surface: '#111C18', surfaceVariant: '#1C2A25', onBackground: '#E6F2EB', onSurface: '#E6F2EB' } } },
  { name: 'Radium', colors: { light: { primary: '#5B45D6', secondary: '#4D7A12', tertiary: '#006E8C', background: '#FFFFFF', surface: '#F7F6FB', surfaceVariant: '#ECEAF5', onBackground: '#141318', onSurface: '#141318' }, dark: { primary: '#8E7BFF', secondary: '#CCEC75', tertiary: '#3ED4FF', background: '#07070A', surface: '#111116', surfaceVariant: '#1E1E26', onBackground: '#F1EFF6', onSurface: '#F1EFF6' } } },
  { name: 'Clay', colors: { light: { primary: '#A8472A', secondary: '#7C5B2E', tertiary: '#3F6B66', background: '#FBF6F0', surface: '#FFFFFF', surfaceVariant: '#F0E6DB', onBackground: '#271B14', onSurface: '#271B14' }, dark: { primary: '#FFA27F', secondary: '#E0BE8A', tertiary: '#93CDC5', background: '#15100D', surface: '#1E1713', surfaceVariant: '#2C221C', onBackground: '#F6EAE0', onSurface: '#F6EAE0' } } },
  { name: 'Ink', colors: { light: { primary: '#1F1F24', secondary: '#55555F', tertiary: '#7A5C00', background: '#FFFFFF', surface: '#FAFAFA', surfaceVariant: '#EDEDEF', onBackground: '#0D0D10', onSurface: '#0D0D10' }, dark: { primary: '#FFFFFF', secondary: '#B9B9C4', tertiary: '#F2CC5C', background: '#000000', surface: '#0C0C0E', surfaceVariant: '#1A1A1E', onBackground: '#F2F2F4', onSurface: '#F2F2F4' } } },
]

export function writeAll(theme) {
  const out = []
  for (const app of APPS) for (const mode of app.both ? ['both'] : ['light', 'dark']) out.push({ app: app.id, mode, ...app.write(theme, mode) })
  return out
}

/** The site's own colours, as a theme like any other. Keep in step with the two blocks at the top of packages/dev-shell/shell.css. */
export const HOUSE = { name: 'House', colors: { light: { primary: '#0B6B38', secondary: '#4B36C4', tertiary: '#7D5200', background: '#FBFAF7', surface: '#F3F1EB', surfaceVariant: '#E8E5DC', onBackground: '#17160F', onSurface: '#17160F' }, dark: { primary: '#3DDC84', secondary: '#A394FF', tertiary: '#E8A33D', background: '#0B0B0C', surface: '#141416', surfaceVariant: '#1F1F23', onBackground: '#F0EDE6', onSurface: '#F0EDE6' } } }
