// This app is the `tools` site. Every link goes through L(), which asks @asoc/sites for the address as seen from
// here: a path for a page on asoc.tools, an absolute URL for anything on another site. Never type an address.
import { link, bar } from '@asoc/sites'

export const ASOC_SITE = 'tools'
export const L = (id, params = {}, opts = {}) => link(id, params, { from: ASOC_SITE, ...opts })
export const BAR = bar(ASOC_SITE)

export const STUDIO = [
  { label: 'about', href: L('house.about') },
  { label: 'privacy', href: L('house.privacy') },
  { label: 'terms', href: L('house.terms') },
  { label: 'contact', href: L('house.contact') },
]
export const SIBLINGS = [
  { label: 'Apps', href: L('house.home') },
  { label: 'Work', href: L('work.home') },
  { label: 'Tools', href: L('tools.home'), current: true },
  { label: 'Alloy Prints', href: L('prints.home') },
]
