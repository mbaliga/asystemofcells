// The site's one list of pages: the header, the "next" links and the home page all read it.
export const MENU = [
  { href: '/start/', label: 'Start' },
  { href: '/themes/', label: 'Themes' },
  { href: '/extensions/', label: 'Extensions' },
  { href: '/apps/', label: 'Apps' },
  { href: '/formats/', label: 'Formats' },
  { href: '/publish/', label: 'Publish' },
]

// Pages that read as a set. The set shows under the title; "next" walks it in order.
export const SETS = [
  { key: 'themes', pages: [['/themes/', 'Themes'], ['/themes/maker/', 'Theme maker']] },
  { key: 'extensions', pages: [['/extensions/', 'Extensions'], ['/safety/', 'Permissions and safety'], ['/versions/', 'Versions'], ['/publish/', 'Publish'], ['/licences/', 'Licences']] },
  { key: 'clackpad', name: 'Clackpad', pages: [['/clackpad/', 'Overview'], ['/clackpad/extensions/', 'First extension'], ['/clackpad/reference/', 'Extension reference'], ['/clackpad/themes/', 'Themes'], ['/clackpad/layout-designer/', 'Layouts']] },
  { key: 'layouts', name: 'Clackpad layouts', pages: [['/clackpad/layout-designer/', 'Overview'], ['/clackpad/layout-designer/first-layout/', 'First layout'], ['/clackpad/layout-designer/layers/', 'Layers'], ['/clackpad/layout-designer/file-format/', 'The file'], ['/clackpad/layout-designer/on-your-phone/', 'On your phone']] },
  { key: 'alloy', name: 'Alloy Forge', pages: [['/alloy/', 'Overview'], ['/alloy/first-plugin/', 'First plugin'], ['/alloy/style-packs/', 'Style packs'], ['/alloy/reference/', 'Reference']] },
  { key: 'house', name: 'The house', pages: [['/roster/', 'Roster'], ['/hyle/', 'Hyle'], ['/rules/', 'Rules'], ['/colophon/', 'Colophon']] },
]

export function setFor(path) {
  const inSet = (s) => s.pages.some(([href]) => href === path)
  return SETS.find((s) => s.key === 'layouts' && inSet(s) && path !== '/clackpad/layout-designer/') ?? (path === '/clackpad/layout-designer/' ? SETS.find((s) => s.key === 'layouts') : SETS.find(inSet)) ?? null
}

/** The menu entry a page belongs under. */
export function menuFor(path) {
  if (path.startsWith('/themes/')) return '/themes/'
  if (['/extensions/', '/safety/', '/versions/', '/licences/'].includes(path)) return '/extensions/'
  const hit = MENU.find((m) => path === m.href)
  return hit ? hit.href : ['/', '/roster/', '/hyle/', '/rules/', '/colophon/'].some((p) => (p === '/' ? path === '/' : path.startsWith(p))) ? null : '/apps/'
}
