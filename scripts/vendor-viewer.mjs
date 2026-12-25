// Copies the file viewer's WebAssembly helpers that cannot be bundled into an app's public/vendor/ folder.
// - libarchive.js (MIT, libarchive BSD) runs in a module worker that looks for libarchive.wasm beside itself.
// - occt-import-js (LGPL-2.1, built on Open CASCADE, LGPL-2.1 with an exception) reads STEP, IGES and BREP.
//   It is copied unchanged, with both licence files, and loads only when someone opens one of those files.
// Both are served as plain static files. Usage: node scripts/vendor-viewer.mjs apps/asoc-com
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const app = path.resolve(process.argv[2] || '.')
const require = createRequire(path.join(app, 'package.json'))
const copy = (from, files, to) => {
  const out = path.join(app, 'public', 'vendor', to)
  fs.mkdirSync(out, { recursive: true })
  for (const f of files) fs.copyFileSync(path.join(from, f), path.join(out, f))
  console.log(`vendor-viewer: ${to} copied to ${path.relative(process.cwd(), out)}`)
}
copy(path.dirname(require.resolve('libarchive.js/dist/libarchive.wasm')), ['worker-bundle.js', 'libarchive.wasm'], 'libarchive')
copy(path.dirname(require.resolve('occt-import-js/dist/occt-import-js.wasm')),
  ['occt-import-js.js', 'occt-import-js.wasm', 'occt-import-js-worker.js', 'license.occt-import-js.txt', 'license.occt.txt'], 'occt')
