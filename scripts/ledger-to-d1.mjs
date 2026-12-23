#!/usr/bin/env node
// One-time copy of the Counter ledger from a git clone into D1, for the switch to LEDGER_PROVIDER=d1.
//
//   git clone https://github.com/<owner>/<ledger-repo> /tmp/ledger
//   node scripts/ledger-to-d1.mjs /tmp/ledger > ledger.sql
//   npx wrangler d1 execute <database-name> --remote --file ledger.sql
//
// It only writes SQL to stdout: it reads nothing but the folder you give it and talks to no service. Every file becomes
// one row (path relative to the clone, version 1). Re-running is safe: rows that already exist are left alone.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { D1_SCHEMA } from '../api/counter/_ledger.d1.js'

const root = process.argv[2]
if (!root || !statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
  console.error('usage: node scripts/ledger-to-d1.mjs <path to a clone of the ledger repo> > ledger.sql')
  process.exit(2)
}

const files = []
const walk = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.isFile()) files.push(p)
  }
}
walk(root)

const lit = (s) => `'${s.replace(/'/g, "''")}'`
const now = Date.now()
const out = [D1_SCHEMA + ';']
for (const f of files.sort()) {
  const path = relative(root, f).split(sep).join('/')
  out.push(`INSERT INTO ledger_files (path, text, version, updated_at) VALUES (${lit(path)}, ${lit(readFileSync(f, 'utf8'))}, 1, ${now}) ON CONFLICT(path) DO NOTHING;`)
}
process.stdout.write(out.join('\n') + '\n')
console.error(`${files.length} files`)
