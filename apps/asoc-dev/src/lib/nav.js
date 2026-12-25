// The site's one list of pages: the file list, the path, the command line and "next" all read it. The shape follows the addresses.
//   [address, name in the list, title, 'md' | 'astro', children?]
export const FILES = [
  { name: 'guides', files: [
    ['/start/', 'start.md', 'Start here', 'md'],
    ['/themes/', 'themes/', 'Themes', 'md', [['/themes/maker/', 'maker', 'Theme maker', 'astro']]],
    ['/extensions/', 'extensions/', 'Extensions', 'md'],
    ['/safety/', 'safety.md', 'Permissions and safety', 'md'],
    ['/versions/', 'versions.md', 'Versions', 'md'],
    ['/formats/', 'formats.md', 'Formats', 'md'],
    ['/publish/', 'publish.md', 'Publish', 'md'],
    ['/licences/', 'licences.md', 'Licences', 'md'],
  ] },
  { name: 'apps', files: [
    ['/apps/', 'apps', 'What each app takes', 'astro'],
    ['/clackpad/', 'clackpad/', 'Clackpad', 'md', [
      ['/clackpad/extensions/', 'extensions.md', 'Your first Clackpad extension', 'md'],
      ['/clackpad/reference/', 'reference.md', 'Clackpad extension reference', 'md'],
      ['/clackpad/themes/', 'themes.md', 'Clackpad themes', 'md'],
      ['/clackpad/layout-designer/', 'layout-designer/', 'Clackpad layouts', 'astro', [
        ['/clackpad/layout-designer/first-layout/', 'first-layout', 'Your first layout', 'astro'],
        ['/clackpad/layout-designer/layers/', 'layers', 'Layers', 'astro'],
        ['/clackpad/layout-designer/file-format/', 'file-format', 'The keymap file', 'astro'],
        ['/clackpad/layout-designer/on-your-phone/', 'on-your-phone', 'Getting a layout on your phone', 'astro'],
      ]],
    ]],
    ['/alloy/', 'alloy/', 'Alloy Forge', 'md', [
      ['/alloy/first-plugin/', 'first-plugin.md', 'Your first Forge plugin', 'md'],
      ['/alloy/style-packs/', 'style-packs.md', 'Style packs', 'md'],
      ['/alloy/reference/', 'reference', 'Forge reference', 'astro'],
    ]],
    ['/fonebrew/', 'fonebrew.md', 'Fonebrew', 'md'],
    ['/liftoff/', 'liftoff.md', 'Liftoff', 'md'],
    ['/fotoz/', 'fotoz.md', 'Fotoz', 'md'],
    ['/runout/', 'runout.md', 'Runout', 'md'],
    ['/typewright/', 'typewright.md', 'Typewright', 'md'],
    ['/hafx/', 'hafx.md', 'HAfx Studio', 'md'],
    ['/nooz/', 'nooz.md', 'Nooz', 'md'],
    ['/asom/', 'asom.md', 'ASOM', 'md'],
    ['/ebbflow/', 'ebbflow.md', 'Ebbflow', 'md'],
    ['/fylz/', 'fylz.md', 'Fylz', 'md'],
    ['/brwzr/', 'brwzr.md', 'Brwzr', 'md'],
    ['/mail/', 'mail.md', "You've got Mail", 'md'],
  ] },
  { name: 'house', files: [
    ['/roster/', 'roster/', 'Roster', 'astro'],
    ['/hyle/', 'hyle/', 'Hyle, the design system', 'astro', [
      ['/hyle/tokens/', 'tokens', 'Hyle tokens', 'astro'], ['/hyle/type/', 'type', 'Hyle type', 'astro'], ['/hyle/components/', 'components', 'Hyle components', 'astro'],
    ]],
    ['/rules/', 'rules', 'Rules', 'astro'],
    ['/colophon/', 'colophon.md', 'Colophon', 'md'],
  ] },
]

const walk = (list) => list.flatMap((f) => [f, ...walk(f[4] ?? [])])
export const PAGES = FILES.flatMap((g) => walk(g.files)).map(([href, name, title, kind, kids]) => {
  const stem = href.replace(/^\/|\/$/g, ''), dir = name.endsWith('/')
  return { href, name, title, kind, dir, kids: !!kids, stem, path: dir ? `${stem}/` : kind === 'md' ? `${stem}.md` : stem }
})
export const pageAt = (href) => PAGES.find((p) => p.href === href) ?? null
/** Where a guide's plain markdown is served, or null for a page that is a program. A folder's own page is its index.md. */
export const rawOf = (p) => (p?.kind === 'md' ? (p.dir ? `${p.stem}/index.md` : `${p.stem}.md`) : null)
/** The page's source under src/pages. */
export const sourceOf = (p) => `${p.stem}${p.dir && (p.kids || p.stem === 'extensions' || p.stem === 'roster') ? '/index' : ''}.${p.kind}`
export const around = (href) => { const i = PAGES.findIndex((p) => p.href === href); return i < 0 ? {} : { prev: PAGES[i - 1], next: PAGES[i + 1] } }
/** The page to read next: the next one in the same folder, or the first one inside this folder. */
export function nextOf(href) {
  const p = pageAt(href), n = around(href).next
  if (!p || !n) return null
  const folder = (x) => x.stem.split('/').slice(0, x.dir ? undefined : -1).join('/')
  return folder(p) && n.stem.startsWith(folder(p) + '/') ? n : null
}
