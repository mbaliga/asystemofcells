// Everything the store pages know, read at build time from extensions/<app>/ and themes/. The facts (version, permissions, size,
// change log) come from store.json, which the build tools write and CI checks, so a page can't drift from the package it describes.
// The words and pictures come from the listing folder beside it.
const pick = (g) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.replace(/^.*?\/(extensions|themes)\//, '$1/'), v]))

const extStores = pick(import.meta.glob('../../../../extensions/*/store.json', { eager: true, import: 'default' }))
const catalogs = pick(import.meta.glob('../../../../extensions/*/catalog.json', { eager: true, import: 'default' }))
const themeStore = pick(import.meta.glob('../../../../themes/store.json', { eager: true, import: 'default' }))
const pages = pick(import.meta.glob(['../../../../extensions/*/listing/*/page.json', '../../../../themes/*/page.json'], { eager: true, import: 'default' }))
const manifests = pick(import.meta.glob('../../../../extensions/*/*/extension.json', { eager: true, import: 'default' }))
const pictures = pick(import.meta.glob(['../../../../extensions/*/listing/*/{logo.svg,card.png}', '../../../../extensions/*/listing/*/shots/*', '../../../../themes/*/{logo.svg,card.png}', '../../../../themes/*/shots/*'], { eager: true, query: '?url', import: 'default' }))
const themeFiles = pick(import.meta.glob('../../../../themes/*/files/*', { eager: true, query: '?raw', import: 'default' }))

const picture = (p) => pictures[p] || null
const shots = (dir, page) => (page.shots || []).map((s) => ({ ...s, src: picture(`${dir}/shots/${s.file}`) })).filter((s) => s.src)
const demos = pick(import.meta.glob('../../../../extensions/*/listing/*/demo.js', { query: '?raw' }))

/** Apps that have a store, with what a visitor needs to install something in each. */
export const APPS = Object.entries(catalogs).map(([k, c]) => ({ slug: k.split('/')[1], ...c.app })).filter((a) => extStores[`extensions/${a.slug}/store.json`])

export const EXTENSIONS = APPS.flatMap((app) => extStores[`extensions/${app.slug}/store.json`].extensions.map((e) => {
  const dir = e.page && `extensions/${app.slug}/listing/${e.page.dir}`, page = dir && pages[`${dir}/page.json`]
  return {
    ...e, app, href: `/extensions/${app.slug}/${e.slug}/`, ready: !!e.page?.ready,
    listing: page ? { ...page, shots: shots(dir, page), card: picture(`${dir}/card.png`), hasDemo: `${dir}/demo.js` in demos, key: `${app.slug}/${e.page.dir}` } : null,
    logo: (dir && picture(`${dir}/logo.svg`)) || e.icon,
    manifest: e.page ? manifests[`extensions/${app.slug}/${e.page.dir}/extension.json`] || null : null,
  }
}))

export const THEMES = (themeStore['themes/store.json']?.themes || []).map((t) => {
  const dir = `themes/${t.slug}`, page = pages[`${dir}/page.json`]
  const parsed = { light: {}, dark: {} }
  for (const f of t.files) { let v; try { v = JSON.parse(themeFiles[`${dir}/files/${f.file}`]) } catch { continue } for (const m of f.mode ? [f.mode] : ['light', 'dark']) parsed[m][f.app] = v }
  return { ...t, href: `/themes/${t.slug}/`, ready: !!t.page?.ready, logo: picture(`${dir}/logo.svg`), parsed, listing: page ? { ...page, shots: shots(dir, page), card: picture(`${dir}/card.png`) } : null }
})

export const kb = (n) => (n < 1024 ? `${n} bytes` : `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`)
