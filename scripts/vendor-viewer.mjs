// Copies the file viewer's WebAssembly helpers that cannot be bundled into an app's public/vendor/ folder.
// libarchive.js (MIT, libarchive BSD) runs in a module worker that looks for libarchive.wasm beside itself,
// so both files are served as plain static files. Usage: node scripts/vendor-viewer.mjs apps/asoc-com
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const app = path.resolve(process.argv[2] || '.')
const require = createRequire(path.join(app, 'package.json'))
const dist = path.dirname(require.resolve('libarchive.js/dist/libarchive.wasm'))
const out = path.join(app, 'public', 'vendor', 'libarchive')
fs.mkdirSync(out, { recursive: true })
for (const f of ['worker-bundle.js', 'libarchive.wasm']) fs.copyFileSync(path.join(dist, f), path.join(out, f))
console.log(`vendor-viewer: libarchive worker copied to ${path.relative(process.cwd(), out)}`)
