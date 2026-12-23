// The D1 ledger (LEDGER_PROVIDER=d1) against a stand-in for the D1 binding built on node:sqlite, which is the same SQLite
// D1 runs. Same contract as the memory and GitHub ledgers: exclusive create, optimistic update, folder listing, and the
// whole order flow on top.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { createD1Ledger } from '../_ledger.d1.js'
import { LedgerError, getLedger, setLedgerD1, setLedgerForTests } from '../_ledger.js'
import * as S from '../_service.js'
import { makeCtx, cabinetBody } from './helpers.js'

/** The slice of the D1 binding API the ledger uses: prepare(sql).bind(...).first() / run() / all(). */
export function fakeD1() {
  const sql = new DatabaseSync(':memory:')
  const calls = []
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    async first() { calls.push(q); return sql.prepare(q).get(...args) ?? null },
    async all() { calls.push(q); return { results: sql.prepare(q).all(...args), success: true } },
    async run() { calls.push(q); const r = sql.prepare(q).run(...args); return { success: true, meta: { changes: Number(r.changes) } } },
  })
  return { prepare: (q) => stmt(q), calls, sql }
}

test('d1 ledger: create is exclusive, update is optimistic, remove and list work', async () => {
  const db = fakeD1()
  const l = createD1Ledger({ db })
  await l.create('a/b.json', { v: 1 })
  await assert.rejects(l.create('a/b.json', { v: 2 }), (e) => e instanceof LedgerError && e.code === 'EXISTS')
  assert.deepEqual(await l.update('a/b.json', (c) => ({ v: c.v + 1 })), { v: 2 })
  assert.equal((await l.read('a/b.json')).sha, '2')
  await l.create('a/c/d.json', {})
  await l.create('ab/x.json', {}) // a sibling folder whose name starts the same: not under a/
  assert.deepEqual(await l.list('a'), [{ name: 'b.json', path: 'a/b.json' }, { name: 'c', path: 'a/c' }])
  assert.deepEqual(await l.list('a/'), await l.list('a'))
  assert.deepEqual(await l.list('nothing'), [])
  assert.equal(await l.read('missing.json'), null)
  await l.remove('a/b.json'); assert.equal(await l.read('a/b.json'), null)
  await l.remove('a/b.json') // removing what is gone is a no-op, as on GitHub
  await l.updateText('log.jsonl', (t) => (t || '') + '{"n":1}\n', { create: true })
  assert.equal((await l.read('log.jsonl')).text, '{"n":1}\n')
})

test('d1 ledger: a write that lost the race is a CONFLICT, and update retries on fresh data', async () => {
  const db = fakeD1()
  const l = createD1Ledger({ db })
  await l.create('x.json', { n: 0 })
  let raced = 0
  const out = await l.update('x.json', async (c) => {
    if (raced++ === 0) db.sql.prepare("UPDATE ledger_files SET text = '{\"n\":99}', version = version + 1 WHERE path = 'x.json'").run() // another writer lands first
    return { n: c.n + 1 }
  })
  assert.equal(out.n, 100) // first attempt CONFLICT, the retry saw 99
  assert.equal(raced, 2)
})

test('d1 ledger: the table is made once per isolate, and a missing binding says what is wrong', async () => {
  const db = fakeD1()
  const l = createD1Ledger({ db })
  await l.read('a'); await l.read('b')
  assert.equal(db.calls.filter((q) => q.startsWith('CREATE TABLE')).length, 1)
  assert.throws(() => createD1Ledger({ db: undefined }), /LEDGER_DB/)
})

test('LEDGER_PROVIDER=d1 picks the D1 ledger from the binding the Worker hands over', async () => {
  const saved = process.env.LEDGER_PROVIDER
  try {
    process.env.LEDGER_PROVIDER = 'd1'
    setLedgerForTests(undefined)
    const db = fakeD1()
    setLedgerD1(db)
    const l = await getLedger()
    await l.create('p.json', { ok: true })
    assert.deepEqual(db.sql.prepare('SELECT path FROM ledger_files').all().map((r) => r.path), ['p.json'])
  } finally {
    if (saved === undefined) delete process.env.LEDGER_PROVIDER; else process.env.LEDGER_PROVIDER = saved
    setLedgerForTests(undefined); setLedgerD1(undefined)
  }
})

test('whole order flow runs over the D1 ledger: one-off reserved once, accepted, listed for the owner', async () => {
  const ctx = makeCtx({ ledger: createD1Ledger({ db: fakeD1() }) })
  const out = await S.createOrder(ctx, cabinetBody(ctx, [{ item: 'inkwell-1962', qty: 1 }]))
  assert.equal(out.status, 201)
  const second = await S.createOrder(ctx, { ...cabinetBody(ctx, [{ item: 'inkwell-1962', qty: 1 }]), customer: { name: 'B', email: 'b@example.com' } }).catch((e) => e)
  assert.equal(second.status, 409)
  await S.ownerAccept(ctx, out.body.id, {})
  const orders = await S.ownerListOrders(ctx)
  assert.deepEqual(orders.map((o) => o.id), [out.body.id])
  assert.equal(orders[0].status, 'accepted')
})

test('sliced rebuild over D1: a slice stops after maxActions expiries, and the slices add up to the one-shot rebuild', async () => {
  const ctx = makeCtx({ ledger: createD1Ledger({ db: fakeD1() }) })
  const ids = []
  for (let i = 0; i < 4; i++) ids.push((await S.createOrder(ctx, { ...cabinetBody(ctx, [{ item: 'hyle-cell-brass', qty: 1 }]), customer: { name: 'C', email: `c${i}@example.com` } })).body.id)
  ctx.clock.now += 80 * 3600e3 // all four unverified past 24 h
  let state = null; let slices = 0; let out
  do { out = await S.ownerRebuildStep(ctx, { state, budget: 300, maxActions: 1 }); state = out.state; slices++ } while (!out.done)
  assert.ok(slices >= 4, `one expiry per slice, got ${slices} slices`)
  for (const id of ids) assert.equal((await ctx.ledger.readJson(S.orderPath(id))).json.status, 'expired')
  assert.equal(out.result.counters.open.cabinet ?? 0, 0)
})
