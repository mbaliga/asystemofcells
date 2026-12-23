#!/usr/bin/env node
// After `astro build`: keeps the live version's /_astro/ files for one more version, so a page that was opened (or
// cached) just before a deploy still finds its styles and scripts. Workers static assets serve only the files of the
// version that is live, and Astro names these files by their content, so without this a new deploy removes the old
// names at once.
// How: every build writes dist/asset-list.json (the /_astro/ files of that build). The next build reads the live
// list from the site, downloads the files it no longer makes, and adds them to dist/_astro/. Only one version back is
// kept, so nothing piles up. Any network failure is ignored: the build never fails because of this.
import { readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ORIGIN = 'https://asoc.tools'
const dist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const dir = join(dist, '_astro')
const ours = existsSync(dir) ? readdirSync(dir) : []
let kept = 0
try {
  const live = await fetch(`${ORIGIN}/asset-list.json`, { signal: AbortSignal.timeout(10000) })
  if (live.ok) {
    const names = (await live.json()).files || []
    mkdirSync(dir, { recursive: true })
    for (const name of names) {
      if (!/^[\w.-]+$/.test(name) || ours.includes(name)) continue
      try {
        const r = await fetch(`${ORIGIN}/_astro/${name}`, { signal: AbortSignal.timeout(15000) })
        if (!r.ok) continue
        writeFileSync(join(dir, name), Buffer.from(await r.arrayBuffer()))
        kept++
      } catch {}
    }
  }
} catch {}
writeFileSync(join(dist, 'asset-list.json'), JSON.stringify({ files: ours }) + '\n')
console.log(`asoc-tools: ${ours.length} assets listed; kept ${kept} from the live version`)
