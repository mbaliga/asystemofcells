import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

// Extension and theme pages that have not passed the checklist (extensions/MARKETING.md) are built, but not offered to search engines.
const repo = new URL('../../', import.meta.url), read = (p) => (existsSync(new URL(p, repo)) ? JSON.parse(readFileSync(new URL(p, repo), 'utf8')) : null)
const unready = new Set([
  ...readdirSync(new URL('extensions/', repo)).flatMap((a) => (read(`extensions/${a}/store.json`)?.extensions || []).filter((e) => !e.page?.ready).map((e) => `/extensions/${a}/${e.slug}/`)),
  ...(read('themes/store.json')?.themes || []).filter((t) => !t.page?.ready).map((t) => `/themes/${t.slug}/`),
])

export default defineConfig({
  // The host the site is actually served from: the bare domain 308-redirects
  // here. Every canonical, og:url, sitemap entry and JSON-LD url is derived from
  // this, so if the primary domain is ever flipped in the host's settings this
  // is the one line to change (plus robots.txt).
  site: 'https://www.asystemofcells.com',
  trailingSlash: 'always',
  output: 'static',
  integrations: [sitemap({ filter: (page) => !unready.has(new URL(page).pathname) })],
  vite: {
    resolve: {
      preserveSymlinks: true,
    },
  },
})
