import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { examples } from './src/lib/remark-examples.mjs'

export default defineConfig({
  site: 'https://asystemofcells.dev',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [examples],
    // Code colours come from --astro-code-* in styles/dev.css, so they follow light and dark like everything else.
    shikiConfig: { theme: 'css-variables', wrap: false },
  },
  vite: {
    resolve: {
      // Same as asoc-com: the workspace packages are symlinked by pnpm, and
      // Vite must not resolve through the link or the kit's relative imports
      // break.
      preserveSymlinks: true,
    },
  },
})
