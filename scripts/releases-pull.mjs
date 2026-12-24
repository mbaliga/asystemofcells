#!/usr/bin/env node
// Brings an app's versions, devices, plans and known issues over from its own repository, where they live
// (CHANGELOG.md and release/app.json, see release-kit/README.md), and works out what still has to be said by hand.
//
//   node scripts/releases-pull.mjs                every app listed under "pull" in packages/roster/releases/_site.json
//   node scripts/releases-pull.mjs brwzr          one app
//   node scripts/releases-pull.mjs brwzr --from ../brwsr    from a folder, to try it
//
// Public repositories only. A private app's file is written by hand, once its owner says a fact is public.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '../release-kit/tools/release/release.mjs'
import { problems } from './releases.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), DATA = path.join(root, 'packages/roster/releases')
const INSTALLS = { android: /\.apk$/, windows: /\.(msi|exe|msix)$/, mac: /\.dmg$/, linux: /\.(AppImage|deb|flatpak)$/, 'ubuntu-touch': /\.click$/ }
const mb = (n) => (n >= 1e7 ? Math.round(n / 1e6) : Math.max(.1, n / 1e6).toFixed(1).replace('.0', '')) + ' MB'

/* app: app.json, md: CHANGELOG.md, out: the published releases from GitHub, before: what the site has now */
export function build(app, md, out, before, today) {
  const all = parse(md).versions, waiting = all.find((v) => !v.version), live = out.filter((r) => !r.draft)
  // Once an app has a published release, a version written down but not published yet is nobody's to download, so it stays off.
  const first = all.findIndex((v) => v.version && live.some((r) => r.tag_name === 'v' + v.version))
  const rel = first < 0 ? all : all.slice(first), latest = rel.find((v) => v.version), mine = latest && live.find((r) => r.tag_name === 'v' + latest.version)
  const platforms = (app.platforms || []).map((p) => {
    const file = mine?.assets.find((a) => INSTALLS[p.id]?.test(a.name))
    if (!file || !['released', 'testing'].includes(p.state)) return p
    const ext = file.name.split('.').pop(), links = (p.links || []).filter((l) => l.store !== 'github-file')
    return { ...p, links: [...links, { store: 'github-file', href: file.browser_download_url, label: 'Download it', note: `${ext === 'AppImage' ? ext : ext.toUpperCase()}, ${mb(file.size)}` }] }
  })
  const releases = rel.filter((v) => v.version).map((v) => ({ version: v.version, code: v.code, date: v.date, ...(v === latest ? { state: 'current' } : {}), notes: v.notes, source: `${app.repo} CHANGELOG.md` }))
  if (app.next && waiting?.notes.length) releases.unshift({ version: app.next, state: 'next', notes: waiting.notes, source: `${app.repo} CHANGELOG.md, unreleased` })
  const fixedOut = (i) => i.fixed && releases.some((r) => r.version === i.fixed && r.state !== 'next')
  const issues = (app.issues || []).filter((i) => !fixedOut(i)).map((i) => { if (i.fixed !== 'next') return i; const { fixed, ...rest } = i; return app.next && waiting?.notes.length ? { ...rest, fixed: app.next } : rest })
  // A question the owner has not answered stays open: pulling again never answers it for them.
  const asked = (list, key) => (x) => { const old = (before?.[list] || []).find((o) => o[key] === x[key]); return old?.confirm && !x.confirm ? { ...x, confirm: old.confirm } : x }
  return {
    slug: app.slug, name: app.name, repo: app.repo, checked: today,
    platforms: platforms.map(asked('platforms', 'id')), releases: releases.map(asked('releases', 'version')),
    roadmap: (app.roadmap || []).map(asked('roadmap', 'title')), issues: issues.map(asked('issues', 'title')),
  }
}

async function get(url, json) {
  const headers = { 'user-agent': 'asystemofcells-site', accept: json ? 'application/vnd.github+json' : 'text/plain' }
  if (json && process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`${url} answered ${r.status}`)
  return json ? r.json() : r.text()
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), from = args.includes('--from') ? args[args.indexOf('--from') + 1] : '', only = args[0]?.startsWith('--') ? '' : args[0]
  const site = JSON.parse(fs.readFileSync(path.join(DATA, '_site.json'), 'utf8')), list = Object.entries(site.pull || {}).filter(([s]) => !only || s === only)
  if (!list.length) { console.log(only ? `${only} is not listed under "pull" in _site.json` : 'no app is listed under "pull" in _site.json yet'); process.exit(only ? 1 : 0) }
  let failed = 0
  for (const [slug, repo] of list) {
    try {
      const file = (f) => (from ? fs.readFileSync(path.join(from, f), 'utf8') : get(`https://raw.githubusercontent.com/${repo}/HEAD/${f}`))
      const app = JSON.parse(await file('release/app.json')), md = await file('CHANGELOG.md'), out = from ? [] : await get(`https://api.github.com/repos/${repo}/releases?per_page=30`, true)
      if (app.slug !== slug || app.repo.toLowerCase() !== repo.toLowerCase()) throw new Error('release/app.json is for another app')
      const to = path.join(DATA, slug + '.json'), before = fs.existsSync(to) ? JSON.parse(fs.readFileSync(to, 'utf8')) : null
      const next = build(app, md, out, before, new Date().toISOString().slice(0, 10)), bad = problems(next)
      if (bad.length) throw new Error(bad.join('; '))
      const same = before && JSON.stringify({ ...before, checked: '' }) === JSON.stringify({ ...next, checked: '' })
      if (same) { console.log(`${slug}: nothing new`); continue }
      fs.writeFileSync(to, JSON.stringify(next, null, 2) + '\n'); console.log(`${slug}: updated to ${next.releases.find((r) => r.state === 'current')?.version || 'no version'}`)
    } catch (e) { console.error(`${slug}: ${e.message}`); failed++ }
  }
  process.exit(failed ? 1 : 0)
}
