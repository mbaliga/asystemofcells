#!/usr/bin/env node
// Copies the built Typewright web app into public/typewright/studio/, from the commit named in typewright.ref. The app is
// built and walked through in Typewright's own workflow; nothing is compiled here, and nothing of it is kept in this repo.
// A failure stops the build: the page's one button leads there, so the version that is live stays until it is right.
// TYPEWRIGHT_SKIP=1 leaves it out (quick local work on other pages). TYPEWRIGHT_DIR=<folder> takes a build from disk.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const target = join(app, 'public/typewright/studio')
const repo = process.env.TYPEWRIGHT_REPO || 'https://github.com/mbaliga/Typewright.git'
const LARGEST = 25 * 1024 * 1024 // what Workers static assets take for one file
const NEEDED = ['index.html', 'typewright.js', 'engine/compile.wasm', 'engine/check.wasm', 'legal/LICENSE', 'legal/THIRD_PARTY.md']

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else yield path
  }
}

/** Puts the build in [site] in place, once it is whole, small enough to serve and free of analytics. */
function place(site) {
  for (const name of NEEDED) if (!existsSync(join(site, name))) throw new Error(`the build has no ${name}`)
  for (const file of files(site)) {
    if (statSync(file).size > LARGEST) throw new Error(`${file} is over 25 MB, too large to serve`)
    if (/\.(html|m?js)$/.test(file) && /(vercel[^\n]{0,40}(insights|analytics)|cloudflareinsights)/i.test(readFileSync(file, 'utf8'))) {
      throw new Error(`analytics boundary: ${file} references analytics`)
    }
  }
  rmSync(target, { recursive: true, force: true })
  mkdirSync(dirname(target), { recursive: true })
  cpSync(site, target, { recursive: true })
}

if (process.env.TYPEWRIGHT_SKIP === '1') {
  console.log('fetch-typewright: skipped')
} else if (process.env.TYPEWRIGHT_DIR) {
  place(resolve(process.env.TYPEWRIGHT_DIR))
  console.log(`fetch-typewright: copied from ${process.env.TYPEWRIGHT_DIR}`)
} else {
  const pin = readFileSync(resolve(app, '../../typewright.ref'), 'utf8').split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'))
  if (!/^[0-9a-f]{40}$/.test(pin || '')) throw new Error('typewright.ref must hold a full 40-character commit SHA')
  const work = mkdtempSync(join(tmpdir(), 'typewright-'))
  try {
    const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' })
    git('init', '-q')
    git('fetch', '-q', '--depth', '1', repo, pin)
    git('checkout', '-q', 'FETCH_HEAD', '--', 'site')
    place(join(work, 'site'))
    console.log(`fetch-typewright: ${pin.slice(0, 9)} copied to /typewright/studio/`)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
