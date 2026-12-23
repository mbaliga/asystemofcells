// shade.js: how much sun an overhang and side fins let onto a window, month by month and hour by hour. No DOM.
import { shadowAngles } from '../../../../asoc-com/src/scripts/arch/tropical.js'
import { sunPosition } from '../../../../asoc-com/src/scripts/arch/sunpath.js'
import { airDay } from './heat.js'
const D = Math.PI / 180
export const HOURS = Array.from({ length: 14 }, (_, i) => 5 + i) // each hour from 05:00 to 19:00, read at its middle
/** The sunlit share of a window `w` wide and `h` high under an overhang `out` deep level with its head and as long as
 *  the wall, and fins `fin` deep at both sides, tall as the wall. a: { hsa, vsa } in degrees. */
export const litShare = ({ w, h, out, fin }, a) => Math.max(0, 1 - (out * Math.tan(a.vsa * D)) / h) * Math.max(0, 1 - (fin * Math.abs(Math.tan(a.hsa * D))) / w)
/** Twelve months of hours for a wall. at(month, minutes) gives the instant; climate: months of { tMax, tMin };
 *  limit[month] is the warmest comfortable day temperature. */
export function yearOf({ lat, lon, at, wall, win, climate, limit }) {
  return climate.map((c, m) => { const T = airDay(Math.min(c.tMin, c.tMax), c.tMax); return HOURS.map((h) => {
    const s = sunPosition({ lat, lon, date: at(m, h * 60 + 30) }), a = shadowAngles(wall, s)
    return { month: m, hour: h, el: s.elevation, ...a, share: a.lit ? litShare(win, a) : 0, hot: T[(h * 2 + 1) % 48] > limit[m], temp: T[(h * 2 + 1) % 48] }
  }) })
}
/** Hours of sun on the wall when it is hot, and how much of that reaches the glass. */
export function tally(year) { const hot = year.flat().filter((c) => c.lit && c.hot); return { hot: hot.length, let: hot.reduce((s, c) => s + c.share, 0), cool: year.flat().filter((c) => c.lit && !c.hot).reduce((s, c) => s + c.share, 0) } }
/** The overhang that alone keeps the window in shade from 9 to 15 on the 21st of every hot month, or null if the sun
 *  is never on the wall then. */
export function neededDepth({ lat, lon, at, wall, h, months }) {
  let low = null; for (const m of months) for (let t = 9; t <= 15; t += 1 / 6) { const a = shadowAngles(wall, sunPosition({ lat, lon, date: at(m, Math.round(t * 60)) })); if (a.lit && (!low || a.vsa < low.vsa)) low = { vsa: a.vsa, month: m, hour: t } }
  return low && { ...low, depth: h / Math.tan(low.vsa * D) }
}
