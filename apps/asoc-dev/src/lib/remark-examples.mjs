// Lets a page show a real file instead of a copy of one:
//
//   ```json file=clackpad/pond.json
//   ```
//
// The block is filled from public/examples/, which is also what the reader downloads and what test/examples.test.mjs checks.
// A missing file fails the build.
import fs from 'node:fs'

const ROOT = new URL('../../public/examples/', import.meta.url)
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

export function examples() {
  return (tree) => {
    const walk = (node) => {
      if (!node.children) return
      const out = []
      for (const child of node.children) {
        walk(child)
        const file = child.type === 'code' && /(?:^|\s)file=(\S+)/.exec(child.meta || '')?.[1]
        if (file) {
          if (file.includes('..')) throw new Error(`example outside the folder: ${file}`)
          child.value = fs.readFileSync(new URL(file, ROOT), 'utf8').replace(/\n$/, '')
          const name = file.split('/').pop()
          out.push({ type: 'html', value: `<p class="file"><span>${esc(name)}</span> <a href="/examples/${esc(file)}" download="${esc(name)}">Download</a></p>` })
        }
        out.push(child)
      }
      node.children = out
    }
    walk(tree)
  }
}
