#!/usr/bin/env node
// Puts asystemofcells.dev into Vercel's preview of a pull request, at /dev-site/, so it can be looked at before it has a host.
// Runs at the end of `pnpm build` and does nothing outside a Vercel preview: production and CI never get these pages.
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The site is written for its own domain, so its links start at "/". Make them relative to the page instead. */
export function relative(html, depth) {
  const up = '../'.repeat(depth) || './'
  return html.replace(/(\s(?:href|src)=")\/(?!\/)/g, `$1${up}`).replace(/url\((["']?)\/(?!\/)/g, `url($1${up}`)
}

export function copy(from, to, depth = 0) {
  fs.mkdirSync(to, { recursive: true })
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name)
    if (e.isDirectory()) copy(a, b, depth + 1)
    else if (/\.(html|css)$/.test(e.name)) fs.writeFileSync(b, relative(fs.readFileSync(a, 'utf8'), depth))
    else fs.copyFileSync(a, b)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.VERCEL_ENV !== 'preview') console.log('dev-site preview: skipped (not a Vercel preview)')
  else {
    execSync('pnpm --filter @asoc/dev build', { cwd: root, stdio: 'inherit' })
    copy(path.join(root, 'apps/asoc-dev/dist'), path.join(root, 'apps/asoc-com/dist/dev-site'))
    console.log('dev-site preview: at /dev-site/')
  }
}
