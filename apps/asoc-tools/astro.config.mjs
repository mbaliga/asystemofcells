import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'

// asoc.tools: the free online tools, on their own short domain (docs/DOMAIN_SPLIT_PLAN.md).
// No analytics of any kind is imported in this app: every page here is one where someone makes, reads or runs
// something (README, "The analytics boundary"). A visitor count, if wanted, comes from Cloudflare's edge logs.
export default defineConfig({
  site: 'https://asoc.tools',
  trailingSlash: 'always',
  output: 'static',
  integrations: [sitemap()],
  vite: {
    // The tools' code still lives in apps/asoc-com/src/scripts while the house serves its own copy of each page
    // (until cutover). Imported from there, never copied.
    server: { fs: { allow: ['../..'] } },
    resolve: { preserveSymlinks: true },
  },
})
