import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { parseHTML } from 'linkedom'
import { problems, render, place, joinable, PLATFORMS } from './releases.mjs'

const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const clackpad = JSON.parse(read('packages/roster/releases/clackpad.json'))
const script = read('apps/asoc-com/public/kit/releases.js')
const run = (html, nav, coarse = false) => {
  const { document } = parseHTML(`<html><body>${html}</body></html>`)
  const window = {}
  const matchMedia = (q) => ({ matches: q.includes('coarse') ? coarse : !coarse })
  vm.runInNewContext(script, { window, document, navigator: nav, matchMedia })
  return { document, device: window.asocDevice(nav) }
}
const UA = {
  android: { userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', maxTouchPoints: 5 },
  iphone: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 },
  ipad: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/19.0 Safari/605.1.15', maxTouchPoints: 5 },
  mac: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/19.0 Safari/605.1.15', maxTouchPoints: 0 },
  windows: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', maxTouchPoints: 10 },
  linux: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', maxTouchPoints: 0 },
  chromebook: { userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', maxTouchPoints: 10 },
  'ubuntu-touch': { userAgent: 'Mozilla/5.0 (Linux; Ubuntu 24.04 like Android 9) AppleWebKit/537.36 Chrome/122 Mobile Safari/537.36', maxTouchPoints: 5 },
}
const shown = (document) => [...document.querySelector('.part').querySelectorAll('[data-pane]')].filter((p) => !p.hasAttribute('hidden')).map((p) => p.dataset.pane)

test('every device is recognized, an iPad that says it is a Mac included', () => {
  for (const [want, nav] of Object.entries(UA)) assert.equal(run('', nav, want === 'ipad').device, want)
})
test('a phone with desktop site on still counts as Android', () => {
  assert.equal(run('', { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', maxTouchPoints: 5 }, true).device, 'android')
})
test('the visitor sees one device first and every other one stays in reach', () => {
  const html = render(clackpad, { ask: true })
  for (const [want, nav] of Object.entries(UA)) {
    const { document } = run(html, nav, want === 'ipad')
    assert.deepEqual(shown(document), [want === 'chromebook' ? 'android' : want])
    assert.equal(document.querySelectorAll('.plats [data-pick]').length, clackpad.platforms.length)
  }
})
test('a wrong guess is one press away from right', () => {
  const { document } = run(render(clackpad, { ask: true }), UA.mac)
  document.querySelector('.plats [data-pick="android"]').click()
  assert.deepEqual(shown(document), ['android'])
  assert.equal(document.querySelector('.plats [data-pick="android"]').getAttribute('aria-pressed'), 'true')
  assert.equal(document.querySelector('.plats [data-pick="mac"]').getAttribute('aria-pressed'), 'false')
})
test('a device the public page does not list yet gets the version that exists', () => {
  assert.deepEqual(shown(run(render(clackpad), UA.iphone).document), ['else'])
})
test('nothing the owner has not confirmed reaches the public page', () => {
  const html = render(clackpad).replace(/<svg.*?<\/svg>/g, '')
  assert.ok(!html.includes('class="i ask"'))
  for (const x of [...clackpad.platforms, ...clackpad.releases, ...clackpad.roadmap, ...clackpad.issues].filter((x) => x.confirm)) {
    assert.ok(!html.includes(x.confirm))
    if (x.version) assert.ok(!html.includes(x.version), x.version)
    if (x.title) assert.ok(!html.includes(`<b>${x.title}</b>`), x.title)
  }
})
test('every button inside the section leads somewhere', () => {
  for (const ask of [true, false]) {
    const { document } = parseHTML(`<html><body>${render(clackpad, { ask })}</body></html>`)
    for (const b of document.querySelectorAll('[data-pick],[data-to]')) assert.ok(b.closest('.part').querySelector(`[data-pane="${b.dataset.pick || b.dataset.to}"]`))
    for (const a of document.querySelectorAll('a')) assert.match(a.getAttribute('href'), /^(https:\/\/|\/|\.\.\/)/)
  }
})
test('bad facts are refused', () => {
  const d = (over) => ({ slug: 'x', name: 'X', checked: '2026-12-24', platforms: [], ...over })
  const p = (over) => d({ platforms: [{ id: 'android', state: 'released', source: 's', links: [{ store: 'play', href: 'https://play.google.com/store/apps/details?id=x' }], ...over }] })
  assert.deepEqual(problems(p({})), [])
  assert.match(problems(p({ links: [] })).join(), /at least one link/)
  assert.match(problems(p({ state: 'none' })).join(), /must not have a link/)
  assert.match(problems(p({ links: [{ store: 'play', href: 'https://example.com/x' }] })).join(), /must point to/)
  assert.match(problems(p({ links: [{ store: 'github-file', href: 'https://github.com/a/b/actions/runs/1/artifacts/2' }] })).join(), /expires/)
  const r = { version: '1.0.0', date: '2026-01-01', notes: ['a'], source: 's' }
  assert.match(problems(d({ releases: [r, r] })).join(), /own version/)
  assert.match(problems(d({ issues: [{ title: 't', source: 's', fixed: '9.9.9' }] })).join(), /not in the list/)
})
test('a page without the two comments is left alone', () => assert.equal(place('<html></html>', 'x'), null))
test('every platform has a name', () => { for (const p of clackpad.platforms) assert.ok(PLATFORMS[p.id]) })
test('Join the beta follows the beta page\'s own list', () => {
  const list = (open, ready, via = 'group') => `window.ASOC_BETA = { group: { open: ${open} }, apps: [{ slug: 'clackpad', via: '${via}', ready: ${ready} }] }`
  assert.equal(joinable('clackpad', list(true, true)), true)
  assert.equal(joinable('clackpad', list(false, true)), false)
  assert.equal(joinable('clackpad', list(true, false)), false)
  assert.equal(joinable('clackpad', list(false, true, 'open')), true)
  assert.equal(joinable('nooz', list(true, true)), false)
  assert.equal(joinable('clackpad', ''), false)
  assert.ok(render(clackpad, { beta: true }).includes('/beta/#clackpad')); assert.ok(!render(clackpad, { beta: false }).includes('Join the beta'))
})
