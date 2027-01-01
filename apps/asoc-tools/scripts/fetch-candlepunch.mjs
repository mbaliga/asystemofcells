#!/usr/bin/env node
// Copies the built Candlepunch web app into public/candlepunch/studio/, from the commit named in candlepunch.ref. The app is
// built and walked through in Candlepunch's own workflow; nothing is compiled here, and nothing of it is kept in this repo.
// A failure stops the build: the page's one button leads there, so the version that is live stays until it is right.
// CANDLEPUNCH_SKIP=1 leaves it out (quick local work on other pages). CANDLEPUNCH_DIR=<folder> takes a build from disk.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const target = join(app, 'public/candlepunch/studio')
const repo = process.env.CANDLEPUNCH_REPO || 'https://github.com/mbaliga/Typewright.git'
const LARGEST = 25 * 1024 * 1024 // what Workers static assets take for one file
const NEEDED = ['index.html', 'candlepunch.js', 'engine/compile.wasm', 'engine/check.wasm', 'legal/LICENSE', 'legal/THIRD_PARTY.md']

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else yield path
  }
}

/** Puts the build in [site] in place, once it is whole and small enough to serve, and then reads it for analytics as the rest of asoc.tools is read. */
function place(site) {
  for (const name of NEEDED) if (!existsSync(join(site, name))) throw new Error(`the build has no ${name}`)
  for (const file of files(site)) {
    if (statSync(file).size > LARGEST) throw new Error(`${file} is over 25 MB, too large to serve`)
  }
  rmSync(target, { recursive: true, force: true })
  mkdirSync(dirname(target), { recursive: true })
  cpSync(site, target, { recursive: true })
  execFileSync('bash', ['docs/handoff/tools/check-analytics-boundary.sh'], { cwd: resolve(app, '../..'), stdio: 'inherit' })
}

if (process.env.CANDLEPUNCH_SKIP === '1') {
  console.log('fetch-candlepunch: skipped')
} else if (process.env.CANDLEPUNCH_DIR) {
  place(resolve(process.env.CANDLEPUNCH_DIR))
  console.log(`fetch-candlepunch: copied from ${process.env.CANDLEPUNCH_DIR}`)
} else {
  const pin = readFileSync(resolve(app, '../../candlepunch.ref'), 'utf8').split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'))
  if (!/^[0-9a-f]{40}$/.test(pin || '')) throw new Error('candlepunch.ref must hold a full 40-character commit SHA')
  const work = mkdtempSync(join(tmpdir(), 'candlepunch-'))
  try {
    const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' })
    git('init', '-q')
    git('fetch', '-q', '--depth', '1', repo, pin)
    git('checkout', '-q', 'FETCH_HEAD', '--', 'site')
    place(join(work, 'site'))
    console.log(`fetch-candlepunch: ${pin.slice(0, 9)} copied to /candlepunch/studio/`)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
