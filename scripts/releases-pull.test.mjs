import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from './releases-pull.mjs'
import { problems } from './releases.mjs'

const md = '# Changelog\n\n## Unreleased\n\n- Soon.\n\n## 1.1.0 (3) - 2026-02-01\n\n- Two.\n\n## 1.0.0 (2) - 2026-01-01\n\n- One.\n'
const app = { slug: 'x', name: 'X', repo: 'a/x', platforms: [{ id: 'android', state: 'testing', source: 's', links: [{ store: 'github-file', href: 'https://github.com/a/x/releases/download/old/a.apk' }] }, { id: 'mac', state: 'building', source: 's' }], roadmap: [], issues: [{ title: 'Old', source: 's', fixed: '1.1.0' }, { title: 'New', source: 's', fixed: 'next' }] }
const out = [{ tag_name: 'v1.1.0', draft: false, assets: [{ name: 'x-1.1.0-3-for-google-play.aab', size: 9e6 }, { name: 'x-1.1.0-3.apk', size: 12.4e6, browser_download_url: 'https://github.com/a/x/releases/download/v1.1.0/x-1.1.0-3.apk' }] }]

test('the newest published file replaces the old link', () => {
  const d = build(app, md, out, null, '2026-02-02')
  assert.deepEqual(problems(d), [])
  assert.deepEqual(d.platforms[0].links, [{ store: 'github-file', href: out[0].assets[1].browser_download_url, label: 'Download it', note: 'APK, 12 MB' }])
  assert.equal(d.platforms[1].links, undefined)
  assert.deepEqual(d.releases.map((r) => [r.version, r.state]), [['1.1.0', 'current'], ['1.0.0', undefined]])
})
test('a draft release is not public', () => assert.match(build(app, md, [{ ...out[0], draft: true }], null, '2026-02-02').platforms[0].links[0].href, /old/))
test('what is waiting shows only when the next version has a name', () => {
  assert.equal(build(app, md, out, null, '2026-02-02').releases.length, 2)
  const d = build({ ...app, next: '1.2.0' }, md, out, null, '2026-02-02')
  assert.deepEqual([d.releases[0].version, d.releases[0].state, d.releases[0].date], ['1.2.0', 'next', undefined])
  assert.equal(d.issues[0].fixed, '1.2.0'); assert.deepEqual(problems(d), [])
})
test('an issue fixed in a version people have goes off the list', () => assert.deepEqual(build(app, md, out, null, '2026-02-02').issues.map((i) => i.title), ['New']))
test('a question for the owner survives a pull', () => {
  const before = { platforms: [{ id: 'mac', confirm: 'Say this?' }], releases: [{ version: '1.0.0', confirm: 'Did it?' }] }
  const d = build(app, md, out, before, '2026-02-02')
  assert.equal(d.platforms[1].confirm, 'Say this?'); assert.equal(d.releases[1].confirm, 'Did it?')
})
test('a version that is written down but not published yet stays off', () => {
  const d = build(app, md.replace('## 1.1.0', '## 1.2.0 (4) - 2026-03-01\n\n- Three.\n\n## 1.1.0'), out, null, '2026-03-01')
  assert.equal(d.releases[0].version, '1.1.0'); assert.equal(d.releases[0].state, 'current')
})
