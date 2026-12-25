import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle } from './index.js'

const env = { ASSETS: { fetch: async () => new Response('asset', { status: 200 }) } }

test('the proxies answer same-origin requests only', async () => {
  const r = await handle(new Request('https://asoc.tools/api/feed?url=https://example.com/feed', { headers: { 'sec-fetch-site': 'cross-site' } }), env)
  assert.equal(r.status, 403)
})

test('internal addresses are refused', async () => {
  const r = await handle(new Request('https://asoc.tools/api/feed?url=http://127.0.0.1/', { headers: { 'sec-fetch-site': 'same-origin' } }), env)
  assert.equal(r.status, 400)
})

test('no other API exists, and everything else is a static file', async () => {
  assert.equal((await handle(new Request('https://asoc.tools/api/counter/orders'), env)).status, 404)
  assert.equal(await (await handle(new Request('https://asoc.tools/viewer/'), env)).text(), 'asset')
})
