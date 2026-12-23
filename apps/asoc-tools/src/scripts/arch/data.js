// data.js: the one place the architects' tools read their data and the shared site from. The preview build swaps this
// file for one that fetches the same data, because import.meta.glob and JSON imports exist only at build time.
import SOLAR from '../../../../../data/solar.json'
import ZONES from '../../../../../data/vaastu.zones.json'
export { SITES, DEFAULT, getSite, setSite, loadClimate, loadRose, zonedInstant, hhmm } from '../../../../asoc-com/src/scripts/arch/site.js'
export { SOLAR, ZONES }
export const COMMISSION = null
