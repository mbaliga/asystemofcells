// solar.js: the sun-path diagram's arithmetic, both ways: a day and an hour to a point on the sky, and back. No DOM.
import { sunPosition, solarParams, sunriseSunset } from '../../../../asoc-com/src/scripts/arch/sunpath.js'
const D = Math.PI / 180, clip = (v, a = -1, b = 1) => Math.min(b, Math.max(a, v))
export const TILT = 23.4365
export const iso = (year, doy) => new Date(Date.UTC(year, 0, doy)).toISOString().slice(0, 10)
export const doyOf = (year, month, day) => Math.round((Date.UTC(year, month, day) - Date.UTC(year, 0, 1)) / 864e5) + 1
/** A point on the unit disc, north up, for a direction in the sky (stereographic: the centre is overhead). */
export const plot = (az, el) => { const r = Math.tan((90 - el) * D / 2); return [r * Math.sin(az * D), -r * Math.cos(az * D)] }
/** The direction in the sky under a point on the disc. Points outside it land on the horizon. */
export const unplot = (x, y) => { const r = Math.min(1, Math.hypot(x, y)); return { az: (Math.atan2(x, -y) / D + 360) % 360, el: 90 - 2 * Math.atan(r) / D } }
/** Declination and hour angle of a sun seen at az, el from latitude lat. */
export function backwards(lat, az, el) {
  const dec = clip(Math.asin(clip(Math.sin(lat * D) * Math.sin(el * D) + Math.cos(lat * D) * Math.cos(el * D) * Math.cos(az * D))) / D, -TILT, TILT)
  const c = clip((Math.sin(el * D) - Math.sin(lat * D) * Math.sin(dec * D)) / (Math.cos(lat * D) * Math.cos(dec * D)))
  return { dec, ha: (az > 180 ? 1 : -1) * Math.acos(c) / D }
}
/** The day whose sun has this declination, in the same half of the year as `now` (spring or autumn side). */
export function dayFor(year, dec, now) {
  const late = now >= 172 && now < 355, days = late ? Array.from({ length: 184 }, (_, i) => 172 + i) : Array.from({ length: 183 }, (_, i) => ((354 + i) % 365) + 1); let best = null
  for (const d of days) { const e = Math.abs(solarParams(new Date(Date.UTC(year, 0, d, 12))).declination - dec); if (!best || e < best.e) best = { e, d } }
  return best.d
}
/** Clock minutes at which the sun has this hour angle. at(min) gives the instant of a clock time on the day. */
export function minuteFor(lat, lon, at, ha) { const s = sunPosition({ lat, lon, date: at(720) }); let m = 720 + 4 * (ha - s.hourAngle); if (m < 0) m += 1440; if (m >= 1440) m -= 1440; return m }
/** Length of a day in minutes. */
export function dayLength(lat, lon, date) { const s = sunriseSunset({ lat, lon, date }); return s.midnightSun ? 1440 : s.polarNight ? 0 : (s.sunset - s.sunrise) / 6e4 }
export { sunPosition, sunriseSunset, solarParams }
