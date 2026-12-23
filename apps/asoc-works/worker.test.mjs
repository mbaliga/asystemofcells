import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapLink } from './worker.js'

test('house links on the Architecture pages point to the right site', () => {
  assert.equal(mapLink('/architecture/'), '/')
  assert.equal(mapLink('/architecture/commission/'), '/commission/')
  assert.equal(mapLink('/architecture/commission/?plan=x'), '/commission/?plan=x')
  assert.equal(mapLink('/architecture/work/house-a/'), '/work/house-a/')
  assert.equal(mapLink('/architecture/tools/'), 'https://asoc.tools/architects/')
  assert.equal(mapLink('/architecture/tools/sun/'), 'https://asoc.tools/sun/')
  assert.equal(mapLink('/about'), 'https://www.asystemofcells.com/about')
  assert.equal(mapLink('/'), 'https://www.asystemofcells.com/')
  assert.equal(mapLink('/_astro/x.js'), '/_astro/x.js')
  assert.equal(mapLink('/api/counter/?__p=inquiries'), '/api/counter/?__p=inquiries')
  assert.equal(mapLink('https://example.com/'), 'https://example.com/')
  assert.equal(mapLink('#top'), '#top')
  assert.equal(mapLink('//cdn.example/x'), '//cdn.example/x')
})

test('the front page says it, and keeps the way to Commission', async () => {
  const { landing } = await import('./landing.js')
  const h = landing({ house: 'https://www.asystemofcells.com', tools: 'https://asoc.tools' })
  assert.ok(h.includes('Building up to something great.'))
  assert.ok(h.includes('href="/commission/"'))
  assert.ok(h.includes('prefers-reduced-motion'))
  assert.ok(!/<script/i.test(h), 'no script on the front page')
})
