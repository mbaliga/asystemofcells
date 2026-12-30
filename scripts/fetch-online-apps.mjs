// Builds Fylz online and Fotoz online from the commits pinned in online-apps.ref and copies each to
// apps/asoc-tools/public/<name>/, so they are served at asoc.tools/<name>/ as plain static files. Like
// scripts/fetch-forge.mjs, only the pins are committed. Astro copies public/ verbatim and injects nothing.
//
// Unlike Forge, a failure stops the build: the home page links to both, so the site that is live stays up instead of
// being replaced by one with dead links. ONLINE_APPS_SKIP=1 skips the step for local work on the other tools.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'apps/asoc-tools/public')

const sh = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit', env: { ...process.env, NODE_ENV: undefined, npm_config_loglevel: 'error' } })
function twice(what, run) {
  try { run() } catch (e) { console.warn(`fetch-online-apps: ${what} failed (${e.message}); trying once more`); run() }
}
function* walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) yield* walk(p)
    else yield p
  }
}

const apps = readFileSync(join(root, 'online-apps.ref'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
  const [name, repo, folder, pin] = l.split(/\s+/)
  if (!/^[a-z]+$/.test(name) || !/^https:\/\/github\.com\/mbaliga\/[\w-]+\.git$/.test(repo) || !/^[a-z]+$/.test(folder || '') || !/^[0-9a-f]{40}$/.test(pin || '')) throw new Error(`online-apps.ref: bad line "${l}"`)
  return { name, repo, folder, pin }
})

if (process.env.ONLINE_APPS_SKIP === '1') console.log('fetch-online-apps: skipped (ONLINE_APPS_SKIP=1)')
else for (const { name, repo, folder, pin } of apps) {
  const work = mkdtempSync(join(tmpdir(), `${name}-`))
  try {
    console.log(`fetch-online-apps: ${name} @ ${pin}`)
    sh('git', ['init', '-q', work])
    sh('git', ['remote', 'add', 'origin', repo], work)
    sh('git', ['sparse-checkout', 'set', folder], work)
    twice('fetching', () => sh('git', ['fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', pin], work))
    twice('checking out', () => sh('git', ['checkout', '-q', 'FETCH_HEAD'], work))
    const src = join(work, folder)
    twice('npm ci', () => sh('npm', ['ci', '--include=dev', '--ignore-scripts', '--no-audit', '--no-fund'], src))
    sh('npm', ['run', 'build'], src)
    const dist = join(src, 'dist')
    for (const f of ['index.html', 'sw.js']) if (!existsSync(join(dist, f))) throw new Error(`${name}: the build made no ${f}`)
    for (const f of walk(dist)) {
      if (statSync(f).size > 25 * 1024 * 1024) throw new Error(`${name}: ${f} is over Cloudflare's 25 MB limit for one file`)
      // The same boundary as everywhere on asoc.tools: no analytics, on any page.
      if (/\.(html|js|mjs)$/.test(f) && /(@vercel\/analytics|vercel[^\n]{0,40}(insights|analytics)|cloudflareinsights|cdn-cgi\/rum)/i.test(readFileSync(f, 'utf8'))) throw new Error(`analytics boundary: ${f}`)
    }
    const to = join(pub, name)
    rmSync(to, { recursive: true, force: true })
    mkdirSync(pub, { recursive: true })
    cpSync(dist, to, { recursive: true, filter: (p) => !/[\\/]_(headers|redirects)$/.test(p) }) // Cloudflare reads those two only at the site root
    console.log(`fetch-online-apps: ${name} copied to apps/asoc-tools/public/${name}`)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
