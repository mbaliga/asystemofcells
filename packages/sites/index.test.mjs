import { test } from 'node:test'
import assert from 'node:assert/strict'
import { link, home, bar, siteOf, redirects, resolve, ROUTES, SITES } from './index.js'

test('same origin gives a path, other origins an absolute URL', () => {
  assert.equal(link('tools.viewer', {}, { from: 'tools' }), '/viewer/')
  assert.equal(link('tools.viewer', {}, { from: 'house' }), 'https://asoc.tools/viewer/')
  assert.equal(link('house.privacy', {}, { from: 'tools' }), 'https://www.asystemofcells.com/privacy/')
  assert.equal(link('house.privacy', {}, { from: 'house' }), '/privacy/')
})

test('a folded site resolves to its legacy path on the house', () => {
  assert.equal(link('work.commission', {}, { from: 'tools' }), 'https://www.asystemofcells.com/architecture/commission/')
  assert.equal(link('work.home', {}, { from: 'house' }), '/architecture/')
  const flipped = { ...SITES, work: { ...SITES.work, mode: 'split' } }
  assert.equal(link('work.commission', {}, { from: 'tools' }, flipped), 'https://asoc.works/commission/')
})

test('bad links throw', () => {
  assert.throws(() => link('tools.nope', {}, { from: 'tools' }))
  assert.throws(() => link('tools.viewer', {}, {}))
  assert.throws(() => link('house.app', {}, { from: 'tools' }))
  assert.throws(() => link('house.app', { slug: '../x' }, { from: 'tools' }))
})

test('params and hashes', () => {
  assert.equal(link('house.app', { slug: 'nooz' }, { from: 'tools' }), 'https://www.asystemofcells.com/nooz/')
  assert.equal(link('house.privacy', {}, { from: 'tools', hash: 'nooz' }), 'https://www.asystemofcells.com/privacy/#nooz')
})

test('the bar: Apps, Work, Tools, with the current one marked', () => {
  const b = bar('tools')
  assert.deepEqual(b.map((x) => x.label), ['Apps', 'Works', 'Tools'])
  assert.deepEqual(b.map((x) => x.current), [false, false, true])
  assert.equal(b[2].href, '/')
  assert.equal(b[0].href, 'https://www.asystemofcells.com/')
  assert.equal(home('house', { from: 'tools' }), 'https://www.asystemofcells.com/')
})

test('Fylz and Fotoz online live only on asoc.tools', () => {
  assert.equal(link('tools.fylz', {}, { from: 'tools' }), '/fylz/')
  assert.equal(link('tools.fotoz', {}, { from: 'house' }), 'https://asoc.tools/fotoz/')
  assert.ok(!redirects().some((l) => /\/(fylz|fotoz)\//.test(l)), 'the app pages on the house stay where they are')
})

test('siteOf', () => {
  assert.equal(siteOf('https://asoc.tools/sun/'), 'tools')
  assert.equal(siteOf('https://asystemofcells.com/x'), 'house')
  assert.equal(siteOf('https://example.com/'), null)
})

test('no route resolves to two addresses, and no redirect points at a redirect source', () => {
  const seen = new Map()
  for (const r of Object.values(ROUTES)) {
    if (r.path.includes('{')) continue
    const { origin, path } = resolve(r.id)
    const key = origin + path
    assert.ok(!seen.has(key), `${r.id} and ${seen.get(key)} both resolve to ${key}`)
    seen.set(key, r.id)
  }
  const lines = redirects()
  const sources = new Set(lines.map((l) => 'https://www.asystemofcells.com' + l.split(' ')[0]))
  for (const l of lines) assert.ok(!sources.has(l.split(' ')[1]), `redirect loop via ${l}`)
  assert.ok(lines.includes('/tools/viewer/ https://asoc.tools/viewer/ 301'))
  assert.ok(!lines.some((l) => l.includes('asoc.works')), 'a folded site emits no redirects')
  const legacies = Object.values(ROUTES).filter((r) => r.legacy).map((r) => r.legacy)
  assert.equal(new Set(legacies).size, legacies.length, 'two routes share a legacy path')
  assert.ok(!lines.some((l) => l.startsWith('/prints/')), 'the print order page never redirects to a tool')
})
