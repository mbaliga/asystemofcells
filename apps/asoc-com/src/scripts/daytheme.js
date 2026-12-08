// Day or night for the landing page. Self-contained on purpose: index.astro
// inlines this file (minus the `export` keywords) so the theme is set before
// first paint, which a deferred module cannot do.
//
// Rule: the page is dark from civil dusk (sun 6 degrees below the horizon,
// once it is properly dark out) until sunrise, and light the rest of the time.
// It is stateless: whether the sun is rising or setting decides which edge applies.
//
// Where: no location is requested or sent anywhere. The place is guessed from
// the browser's time zone (a representative city per zone, else the zone's
// longitude from its UTC offset), so sunrise and sunset can be off by up to
// roughly half an hour. That is close enough for a light/dark switch.

const ZONES = {
  'Asia/Kolkata': [21, 78], 'Asia/Calcutta': [21, 78], 'Asia/Dubai': [25.2, 55.3], 'Asia/Karachi': [24.9, 67], 'Asia/Dhaka': [23.8, 90.4],
  'Asia/Kathmandu': [27.7, 85.3], 'Asia/Colombo': [6.9, 79.9], 'Asia/Bangkok': [13.8, 100.5], 'Asia/Singapore': [1.35, 103.8], 'Asia/Jakarta': [-6.2, 106.8],
  'Asia/Manila': [14.6, 121], 'Asia/Hong_Kong': [22.3, 114.2], 'Asia/Shanghai': [31.2, 121.5], 'Asia/Tokyo': [35.7, 139.7], 'Asia/Seoul': [37.6, 127],
  'Asia/Tehran': [35.7, 51.4], 'Asia/Jerusalem': [31.8, 35.2], 'Asia/Riyadh': [24.7, 46.7],
  'Europe/London': [51.5, -0.1], 'Europe/Dublin': [53.3, -6.3], 'Europe/Paris': [48.9, 2.35], 'Europe/Berlin': [52.5, 13.4], 'Europe/Madrid': [40.4, -3.7],
  'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.4, 4.9], 'Europe/Stockholm': [59.3, 18.1], 'Europe/Helsinki': [60.2, 24.9], 'Europe/Moscow': [55.8, 37.6],
  'Europe/Istanbul': [41, 29], 'Europe/Athens': [38, 23.7], 'Europe/Lisbon': [38.7, -9.1], 'Europe/Zurich': [47.4, 8.5], 'Europe/Vienna': [48.2, 16.4],
  'Europe/Warsaw': [52.2, 21], 'Europe/Kyiv': [50.5, 30.5], 'Europe/Kiev': [50.5, 30.5],
  'Africa/Cairo': [30, 31.2], 'Africa/Lagos': [6.5, 3.4], 'Africa/Nairobi': [-1.3, 36.8], 'Africa/Johannesburg': [-26.2, 28],
  'America/New_York': [40.7, -74], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105], 'America/Los_Angeles': [34, -118.2], 'America/Phoenix': [33.4, -112],
  'America/Anchorage': [61.2, -149.9], 'America/Toronto': [43.7, -79.4], 'America/Vancouver': [49.3, -123.1], 'America/Mexico_City': [19.4, -99.1],
  'America/Sao_Paulo': [-23.5, -46.6], 'America/Argentina/Buenos_Aires': [-34.6, -58.4], 'America/Bogota': [4.7, -74.1], 'America/Lima': [-12, -77], 'America/Santiago': [-33.4, -70.7],
  'Pacific/Honolulu': [21.3, -157.9], 'Pacific/Auckland': [-36.8, 174.8],
  'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145], 'Australia/Perth': [-32, 115.9], 'Australia/Brisbane': [-27.5, 153],
}
const REGION_LAT = { Europe: 50, America: 20, Asia: 25, Africa: 5, Australia: -30, Pacific: -10, Atlantic: 40, Indian: -10, Antarctica: -75, Arctic: 75 }

/** [lat, lon] guessed from a time zone id and the current UTC offset (minutes east of UTC). */
export function guessPlace(zone, offsetMinEast) {
  if (ZONES[zone]) return ZONES[zone]
  const region = String(zone || '').split('/')[0]
  return [REGION_LAT[region] ?? 30, (offsetMinEast / 60) * 15]
}

const rad = (d) => (d * Math.PI) / 180
const deg = (r) => (r * 180) / Math.PI

/** Geometric solar elevation in degrees (NOAA method), no refraction. */
export function sunElevation(lat, lon, ms) {
  const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525
  const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
  const C = Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T) + Math.sin(rad(3 * M)) * 0.000289
  const om = 125.04 - 1934.136 * T
  const lam = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(om))
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(rad(om))
  const decl = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lam)))
  const y = Math.tan(rad(eps / 2)) ** 2
  const eot = 4 * deg(y * Math.sin(2 * rad(L0)) - 2 * e * Math.sin(rad(M)) + 4 * e * y * Math.sin(rad(M)) * Math.cos(2 * rad(L0)) - 0.5 * y * y * Math.sin(4 * rad(L0)) - 1.25 * e * e * Math.sin(2 * rad(M)))
  const d = new Date(ms)
  const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60
  const tst = (((utcMin + eot + 4 * lon) % 1440) + 1440) % 1440
  const ha = tst / 4 - 180
  return deg(Math.asin(Math.sin(rad(lat)) * Math.sin(decl) + Math.cos(rad(lat)) * Math.cos(decl) * Math.cos(rad(ha))))
}

/** True from civil dusk until sunrise. */
export function isDark(ms, lat, lon) {
  const now = sunElevation(lat, lon, ms)
  const rising = sunElevation(lat, lon, ms + 10 * 60000) > now
  return rising ? now < -0.833 : now < -6
}

/** Sets <html data-theme> now and every minute. `?theme=light|dark` forces one (for checking the design). */
export function applyDayTheme() {
  const forced = /[?&]theme=(light|dark)\b/.exec(location.search)
  const set = (t) => { document.documentElement.setAttribute('data-theme', t) }
  if (forced) return set(forced[1])
  let zone = ''
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch { /* old browser */ }
  const tick = () => {
    const now = Date.now()
    const [lat, lon] = guessPlace(zone, -new Date(now).getTimezoneOffset())
    set(isDark(now, lat, lon) ? 'dark' : 'light')
  }
  tick()
  setInterval(tick, 60000)
}
