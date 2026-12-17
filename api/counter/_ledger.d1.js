// Ledger on Cloudflare D1 (LEDGER_PROVIDER=d1). Same interface as the GitHub ledger (see _ledger.js): one row per
// ledger file, keyed by its path, with a version number standing in for the git sha.
//
//   create  = INSERT ... ON CONFLICT DO NOTHING   (0 rows changed -> EXISTS; this is the lock, as GitHub's 422 is)
//   update  = UPDATE ... WHERE version = ?         (0 rows changed -> CONFLICT; buildLedger re-reads and retries)
//   list    = one range query over the paths under a folder
//
// Why it exists: on Workers Free every GitHub call is one of 50 external subrequests, so the owner sweep has to run in
// slices and tops out near 900 orders. D1 calls count against the separate 1,000-per-invocation allowance for
// Cloudflare services, and listing a folder is one query. Free D1: 5 million rows read and 100,000 rows written a day,
// 5 GB. What you give up: the orders are no longer a git repository you can browse and diff on GitHub.
import { buildLedger, LedgerError } from './_ledger.js'

export const D1_SCHEMA = `CREATE TABLE IF NOT EXISTS ledger_files (
  path TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
)`

/** `db` is the D1 binding (env.LEDGER_DB). The table is created on first use, once per isolate. */
export function createD1Ledger({ db, now = () => Date.now() }) {
  if (!db || typeof db.prepare !== 'function') throw new Error('Counter: LEDGER_PROVIDER=d1 needs a D1 binding named LEDGER_DB')
  let ready
  const init = () => (ready ||= db.prepare(D1_SCHEMA).run().catch((e) => { ready = undefined; throw e }))
  const q = async (sql, ...args) => { await init(); return db.prepare(sql).bind(...args) }

  const raw = {
    async get(path) {
      const row = await (await q('SELECT text, version FROM ledger_files WHERE path = ?', path)).first()
      return row ? { text: row.text, sha: String(row.version) } : null
    },
    async put(path, text, sha) {
      if (sha === undefined) {
        const r = await (await q('INSERT INTO ledger_files (path, text, version, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(path) DO NOTHING', path, text, now())).run()
        if (!r.meta || r.meta.changes === 0) throw new LedgerError('EXISTS', path)
        return { sha: '1' }
      }
      const v = Number(sha)
      const r = await (await q('UPDATE ledger_files SET text = ?, version = version + 1, updated_at = ? WHERE path = ? AND version = ?', text, now(), path, v)).run()
      if (!r.meta || r.meta.changes === 0) throw new LedgerError('CONFLICT', path)
      return { sha: String(v + 1) }
    },
    async del(path, sha) {
      const r = await (await q('DELETE FROM ledger_files WHERE path = ? AND version = ?', path, Number(sha))).run()
      if (r.meta && r.meta.changes === 0 && (await raw.get(path))) throw new LedgerError('CONFLICT', path)
    },
    async list(prefix) {
      // Immediate children of the folder, like the GitHub contents listing: files and sub-folders by name, sorted.
      const dir = prefix.endsWith('/') ? prefix : prefix + '/'
      const upper = dir.slice(0, -1) + '0' // '0' sorts right after '/', so [dir, upper) is everything under dir
      const { results = [] } = await (await q('SELECT path FROM ledger_files WHERE path >= ? AND path < ? ORDER BY path', dir, upper)).all()
      const names = new Set()
      for (const { path } of results) names.add(path.slice(dir.length).split('/')[0])
      return [...names].sort().map((name) => ({ name, path: dir + name }))
    },
  }
  return buildLedger(raw)
}
