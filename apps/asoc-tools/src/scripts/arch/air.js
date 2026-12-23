// air.js: how much of the wind can cross a plan. It reads the rose against the walls you open. Not a flow simulation. No DOM.
import { SECTOR_NAMES, sectorBands, faceReadings } from '../../../../asoc-com/src/scripts/arch/wind.js'
export { SECTOR_NAMES }
export const FACES = ['front', 'right', 'back', 'left']
export const SEASONS = { year: ['Whole year', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]], summer: ['Summer', [2, 3, 4]], monsoon: ['Monsoon', [5, 6, 7, 8]], after: ['After monsoon', [9, 10]], winter: ['Winter', [11, 0, 1]] }
export const read = (rose, months) => sectorBands(rose, months)
/** For a plan whose front looks towards `rot`: the share of all hours when air can cross from an open wall facing the
 *  wind to an open one facing away, and the share when each wall faces the wind. In per cent. */
export function crossing(totals, rot, open) {
  const out = { through: 0, corner: 0, faces: Object.fromEntries(FACES.map((f) => [f, 0])) }
  totals.forEach((p, s) => { const r = faceReadings(s * 22.5, rot, open), into = r.faces.some((f) => f.side === 'windward' && f.open), round = r.faces.some((f) => f.side === 'side' && f.open)
    if (r.through) out.through += p; else if (into && round) out.corner += p
    for (const f of r.faces) if (f.side === 'windward') out.faces[f.name] += p })
  return out
}
/** The share for every way the plan could be turned, in steps of 5 degrees. */
export const turning = (totals, open) => Array.from({ length: 72 }, (_, i) => crossing(totals, i * 5, open).through)
/** The turn closest to `rot` that gives (nearly) the best share. */
export function best(curve, rot) { const top = Math.max(...curve), gap = (i) => Math.abs((((i * 5 - rot) % 360) + 540) % 360 - 180); let k = 0; curve.forEach((v, i) => { if (v >= top - 0.2 && (curve[k] < top - 0.2 || gap(i) < gap(k))) k = i }); return { rot: k * 5, share: curve[k] } }
