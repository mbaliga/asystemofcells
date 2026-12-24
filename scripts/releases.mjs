#!/usr/bin/env node
// Writes the "Get it", "What's new", "What's next" and "Known issues" section into each app page from one file per app:
//   packages/roster/releases/<slug>.json  ->  apps/asoc-com/public/<slug>/index.html, between the two releases comments.
//
//   node scripts/releases.mjs              write every page
//   node scripts/releases.mjs --check      fail if a page is out of date or a file is wrong (runs in the build)
//   node scripts/releases.mjs --preview D  write the pages into folder D, with the lines the owner has not confirmed yet
//
// A line with "confirm" is a question for the owner. It never reaches the public page until the key is taken out.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATA = path.join(root, 'packages/roster/releases')
const PUB = path.join(root, 'apps/asoc-com/public')
const args = process.argv.slice(2)
const check = args.includes('--check')
const preview = args.includes('--preview') ? path.resolve(args[args.indexOf('--preview') + 1]) : ''
const site = JSON.parse(fs.readFileSync(path.join(DATA, '_site.json'), 'utf8'))

// The beta page keeps the one list of apps people can join today (public/beta/apps.js). The button follows it.
export function joinable(slug, src) {
  if (!src) return false
  const window = {}
  vm.runInNewContext(src, { window })
  const b = window.ASOC_BETA || {}, app = (b.apps || []).find((a) => a.slug === slug)
  return Boolean(app?.ready && (app.via === 'open' || b.group?.open))
}
const BETA = path.join(PUB, 'beta/apps.js'), betaList = fs.existsSync(BETA) ? fs.readFileSync(BETA, 'utf8') : ''

export const PLATFORMS = {
  android: 'Android', 'wear-os': 'Wear OS', iphone: 'iPhone', ipad: 'iPad', mac: 'Mac', windows: 'Windows', linux: 'Linux', 'ubuntu-touch': 'Ubuntu Touch', web: 'the web',
}
const SHORT = { web: 'Web' }
const STATES = ['released', 'testing', 'building', 'none']
const STORES = {
  play: { name: 'Google Play', host: 'play.google.com' }, fdroid: { name: 'F-Droid', host: 'f-droid.org' }, appstore: { name: 'the App Store', host: 'apps.apple.com' },
  msstore: { name: 'the Microsoft Store', host: 'apps.microsoft.com' }, openstore: { name: 'the OpenStore', host: 'open-store.io' }, flathub: { name: 'Flathub', host: 'flathub.org' }, snap: { name: 'the Snap Store', host: 'snapcraft.io' },
  'github-file': { host: 'github.com' }, web: {}, beta: {},
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const day = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const id = (v) => 'v' + v.replace(/[^0-9a-z]+/gi, '-')

/* ---------- checks ---------- */
export function problems(d) {
  const bad = [], text = (s, w) => { if (/[\u2013\u2014]/.test(s || '')) bad.push(`${w}: no long dashes in copy`) }
  if (!d.slug || !d.name || !/^\d{4}-\d\d-\d\d$/.test(d.checked || '')) bad.push('needs slug, name and checked (a date)')
  if (d.repo && !/^[\w.-]+\/[\w.-]+$/.test(d.repo)) bad.push('repo must be owner/name, and only a public one')
  const seen = new Set()
  for (const p of d.platforms || []) {
    const w = `platform ${p.id}`
    if (!PLATFORMS[p.id] || seen.has(p.id)) bad.push(`${w}: unknown or listed twice`); seen.add(p.id)
    if (!STATES.includes(p.state)) bad.push(`${w}: state must be ${STATES.join(', ')}`)
    if (!p.source) bad.push(`${w}: say where this comes from ("source")`)
    if (['released', 'testing'].includes(p.state) && !(p.links || []).length) bad.push(`${w}: ${p.state} needs at least one link`)
    if (['building', 'none'].includes(p.state) && (p.links || []).length) bad.push(`${w}: ${p.state} must not have a link`)
    for (const l of p.links || []) {
      const s = STORES[l.store]
      if (!s) { bad.push(`${w}: unknown store ${l.store}`); continue }
      if (l.store === 'beta') continue
      if (!/^https:\/\/|^\//.test(l.href || '')) bad.push(`${w}: ${l.store} needs an address`)
      else if (s.host && new URL(l.href).hostname !== s.host) bad.push(`${w}: ${l.store} must point to ${s.host}`)
      if (/\/actions\/runs\//.test(l.href || '')) bad.push(`${w}: a build page expires, publish the file as a release instead`)
    }
    text(p.text, w)
  }
  const vs = new Set()
  for (const r of d.releases || []) {
    const w = `version ${r.version}`
    if (vs.has(r.version)) bad.push(`${w}: listed twice, give every build its own version`); vs.add(r.version)
    if (!(r.notes || []).length) bad.push(`${w}: needs notes`)
    if (r.state === 'next' ? r.date : !/^\d{4}-\d\d-\d\d$/.test(r.date || '')) bad.push(`${w}: ${r.state === 'next' ? 'the next version has no date yet' : 'needs a date'}`)
    if (!r.source) bad.push(`${w}: needs a source`)
    ;(r.notes || []).forEach((n) => text(n, w))
  }
  if ((d.releases || []).filter((r) => r.state === 'current').length > 1) bad.push('only one current version')
  for (const q of [...(d.roadmap || []), ...(d.issues || [])]) { if (!q.title || !q.source) bad.push(`"${q.title}": needs a title and a source`); text(q.title + (q.text || ''), q.title) }
  for (const q of d.roadmap || []) if (!['building', 'planned'].includes(q.state)) bad.push(`"${q.title}": state must be building or planned`)
  for (const q of d.issues || []) if (q.fixed && !vs.has(q.fixed)) bad.push(`"${q.title}": fixed in ${q.fixed}, which is not in the list of versions`)
  return bad
}

/* ---------- the section ---------- */
// The house cell. How far the nucleus has grown says how far along a thing is.
const WALL = 'M39.33 2.49Q53.65 6.91 57.16 21.30T49.99 45.61T28.06 54.46T8.62 43.75T3.46 21.73T15.75 3.72T39.33 2.49ZM37.97 6.52Q50.19 10.22 53.11 22.33T46.95 42.70T28.38 50.02T12.00 41.08T7.62 22.77T17.94 7.64T37.97 6.52Z'
const CORE = 'M38.2 5.2Q51.4 9.2 54.4 22.1T47.8 43.4T28.3 51.2T10.9 41.8T6.4 22.5T17.3 6.5T38.2 5.2Z'
const WORD = { released: 'Out now', testing: 'In testing', building: 'Not out yet', none: 'No version' }
const GROWN = { released: .84, testing: .52, building: .24, planned: 0, none: 0 }
const cell = (s) => `<svg class="cell ${s}" viewBox="0 0 60 56" aria-hidden="true"><path fill-rule="evenodd" d="${WALL}"/>${GROWN[s] ? `<path transform="translate(${(30.4 * (1 - GROWN[s])).toFixed(2)} ${(28.4 * (1 - GROWN[s])).toFixed(2)}) scale(${GROWN[s]})" d="${CORE}"/>` : ''}</svg>`
const GITHUB = '<svg class="gh" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>'

export function render(d, { ask = false, base = '..', betaHref = '', beta = joinable(d.slug, betaList) } = {}) {
  const keep = (x) => ask || !x.confirm
  const q = (x) => (ask && x.confirm ? `<span class="i ask"><button type="button" aria-expanded="false" aria-label="To confirm">?</button><span>${esc(x.confirm)}</span></span>` : '')
  const plats = (d.platforms || []).filter(keep)
  const rel = (d.releases || []).filter(keep)
  const now = rel.find((r) => r.state === 'current')
  const N = esc(d.name), repo = d.repo ? `https://github.com/${d.repo}` : ''
  const ready = plats.find((p) => p.state === 'released') || plats.find((p) => p.state === 'testing')
  const first = ready || plats[0]
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a.at(-1))
  const HEAD = {
    released: (P) => `${N} for ${P} is out.`, testing: (P) => `${N} for ${P} is in testing.`, building: (P) => `${N} for ${P} isn’t out yet.`, none: (P) => `There is no ${N} for ${P}.`,
  }
  const link = (l) => {
    if (l.store === 'beta') return beta || ask ? `<span><a class="go" href="${esc(betaHref || site.beta.path + '#' + d.slug)}">Join the beta</a>${beta ? '' : q(site.beta)}</span>` : ''
    if (l.store === 'github-file') return `<a class="txt" href="${esc(l.href)}">${esc(l.label || 'Download it')}${l.note ? ` <small>${esc(l.note)}</small>` : ''}</a>`
    if (l.store === 'web') return `<a class="go" href="${esc(l.href)}">${esc(l.label || 'Open it')}</a>`
    return `<a class="go" href="${esc(l.href)}">Get it on ${esc(STORES[l.store].name.replace(/^the /, 'the '))}</a>`
  }
  const gh = repo ? `<a class="txt" href="${repo}">${GITHUB}Find it on GitHub</a>` : ''
  const other = (p) => (ready && p !== ready ? `<button class="go" type="button" data-to="${ready.id}">See it for ${PLATFORMS[ready.id]}</button>` : '')
  const qr = (p) => (ready?.id === 'android' && ['mac', 'windows', 'linux', 'else'].includes(p.id) && fs.existsSync(path.join(PUB, 'kit/qr', d.slug + '.svg'))
    ? `<figure class="qr"><img src="${base}/kit/qr/${d.slug}.svg" width="116" height="116" alt="A code that opens this page" loading="lazy"><figcaption>Point your Android phone here to open this page on it.</figcaption></figure>` : '')
  const panel = (p) => {
    const P = PLATFORMS[p.id], live = ['released', 'testing'].includes(p.state)
    const meta = live ? [now && `Version ${esc(now.version)}`, p.needs && `for ${esc(p.needs)}`].filter(Boolean).join(', ') : ''
    return `<div class="pane" data-pane="${p.id}"${p === first ? '' : ' hidden'}>
      <h3>${HEAD[p.state](P)}${q(p)}</h3>
      ${meta ? `<p class="meta">${meta}.</p>` : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}
      <div class="acts">${(p.links || []).map(link).join('')}${live ? '' : other(p)}${gh}</div>${p.absent ? `<p class="fine">Not on ${list(p.absent.map((s) => esc(STORES[s].name)))}.</p>` : ''}${qr(p)}
    </div>`
  }
  const names = plats.filter((p) => p.state !== 'none').map((p) => PLATFORMS[p.id])
  const elsewhere = ready ? `<div class="pane" data-pane="else" hidden>
      <h3>${N} is for ${PLATFORMS[ready.id]}.</h3>
      <div class="acts">${other({})}${gh}</div>${qr({ id: 'else' })}
    </div>` : ''
  const pick = plats.map((p) => `<button type="button" aria-pressed="${p === first}" data-pick="${p.id}">${cell(p.state)}<span>${SHORT[p.id] || PLATFORMS[p.id]}<small>${WORD[p.state]}</small></span></button>`).join('')
  const said = (r) => (r.state === 'next' ? 'Next. Not out yet.' : r.state === 'current' ? `The newest one, built on ${day(r.date)}.` : `${day(r.date)}.`)
  const shown = now || rel[0]
  const news = rel.length ? `<div class="part" id="new">
    <h2>What’s new</h2>
    <div class="row vers" role="group" aria-label="Versions">${rel.map((r) => `<button type="button" aria-pressed="${r === shown}" data-pick="${id(r.version)}">${esc(r.version)}${r.state === 'next' ? ' <small>next</small>' : ''}</button>`).join('')}</div>
    ${rel.map((r) => `<article class="pane ver" data-pane="${id(r.version)}"${r === shown ? '' : ' hidden'}>
      <h3>${esc(r.version)}${q(r)}</h3><p class="meta">${said(r)}</p>
      <ul>${r.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    </article>`).join('')}
  </div>` : ''
  const road = (d.roadmap || []).filter(keep), iss = (d.issues || []).filter(keep).filter((i) => !i.fixed || rel.some((r) => r.version === i.fixed && r.state === 'next') || !now)
  const item = (x, extra = '') => `<li>${x.state ? cell(x.state) : ''}<div><b>${esc(x.title)}</b>${q(x)}${x.text ? `<p>${esc(x.text)}</p>` : ''}${extra}</div></li>`
  const next = road.length ? `<div class="part" id="next"><h2>What’s next</h2><ul class="items">${road.map((x) => item(x, `<p class="fine">${x.state === 'building' ? 'Being built' : 'Planned'}</p>`)).join('')}</ul></div>` : ''
  const known = iss.length || repo ? `<div class="part" id="issues"><h2>Known issues</h2>${iss.length ? `<ul class="items plain">${iss.map((x) => item(x, x.fixed ? `<p class="fine">Fixed in ${rel.some((r) => r.version === x.fixed) ? esc(x.fixed) : 'the next version'}</p>` : '')).join('')}</ul>` : '<p>None on the list right now.</p>'}
      ${repo ? `<a class="txt" href="${repo}/issues/new">Report another one</a>` : `<a class="txt" href="${base}/contact/">Report one</a>`}</div>` : ''
  return `<link rel="stylesheet" href="${base}/kit/releases.css">
<section class="rel pad" id="get" tabindex="-1" aria-label="Get ${N}">
  <noscript><style>.rel .pane[hidden]{display:block!important}.rel .row{display:none!important}</style></noscript>
  ${first ? `<div class="part"><h2>Get ${N}</h2><p class="guess" aria-live="polite"></p>
    ${panelsFirst(plats, first).map(panel).join('\n    ')}
    ${elsewhere}
    <div class="row plats" role="group" aria-label="Devices">${pick}</div>
  </div>` : ''}
  ${news}
  ${next || known ? `<div class="duo">${next}${known}</div>` : ''}
</section>
<script src="${base}/kit/releases.js" defer></script>`
}
const panelsFirst = (a, f) => [f, ...a.filter((p) => p !== f)]

const OPEN = '<!-- releases: written by scripts/releases.mjs from packages/roster/releases, do not edit here -->', CLOSE = '<!-- /releases -->'
export function place(html, block) {
  const a = html.indexOf('<!-- releases'), b = html.indexOf(CLOSE)
  if (a < 0 || b < a) return null
  return html.slice(0, a) + OPEN + '\n' + block + '\n' + html.slice(b)
}

/* ---------- run ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let failed = 0, open = 0
  for (const f of fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort()) {
    const d = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'))
    const bad = problems(d)
    if (f !== d.slug + '.json') bad.push('the file must be named after the slug')
    for (const m of bad) { console.error(`${f}: ${m}`); failed++ }
    open += [...(d.platforms || []), ...(d.releases || []), ...(d.roadmap || []), ...(d.issues || [])].filter((x) => x.confirm).length
    const page = path.join(PUB, d.slug, 'index.html')
    if (!fs.existsSync(page)) continue // products without a page of their own yet still keep their facts here
    const html = fs.readFileSync(page, 'utf8'), out = place(html, render(d, { ask: !!preview, betaHref: preview ? process.env.BETA_PREVIEW || '' : '' }))
    if (out === null) { if (!preview) console.warn(`${d.slug}: the page has no place for the section yet`); continue }
    if (preview) { const to = path.join(preview, d.slug); fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, 'index.html'), out) }
    else if (check) { if (out !== html) { console.error(`${d.slug}: the page is out of date, run node scripts/releases.mjs`); failed++ } }
    else if (out !== html) { fs.writeFileSync(page, out); console.log(`wrote ${d.slug}`) }
  }
  console.log(`releases: ${failed ? failed + ' to fix' : 'ok'}, ${open} lines wait for the owner and are not public`)
  process.exit(failed ? 1 : 0)
}
