// This app is the `tools` site. Every link goes through L(), which asks @asoc/sites for the address as seen from
// here: a path for a page on asoc.tools, an absolute URL for anything on another site. Never type an address.
import { link, bar, SITES as HOUSE_SITES } from '@asoc/sites'

// asoc.works answers at its own address now (Dec 23), so links from here go there. The shared registry keeps
// `work` folded until the house itself moves its Architecture links, so the house build is unchanged by this.
const SITES = { ...HOUSE_SITES, work: { ...HOUSE_SITES.work, mode: 'split' } }

export const ASOC_SITE = 'tools'
export const L = (id, params = {}, opts = {}) => link(id, params, { from: ASOC_SITE, ...opts }, SITES)
export const BAR = bar(ASOC_SITE, SITES)

export const STUDIO = [
  { label: 'about', href: L('house.about') },
  { label: 'privacy', href: L('house.privacy') },
  { label: 'terms', href: L('house.terms') },
  { label: 'contact', href: L('house.contact') },
]
export const SIBLINGS = [
  { label: 'Apps', href: L('house.home') },
  { label: 'Works', href: L('work.home') },
  { label: 'Tools', href: L('tools.home'), current: true },
  { label: 'Alloy Prints', href: L('prints.home') },
]
