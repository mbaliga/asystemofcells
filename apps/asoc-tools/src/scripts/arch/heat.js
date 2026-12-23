// heat.js: heat through a building on one repeating day. Pure functions, no DOM. SI units: W, m, K, seconds.
//
// Walls and roofs: the exact answer for one-dimensional conduction through layers when each day repeats the last
// (transfer matrices for the daily mean and every harmonic up to half the time step). This is the calculation of ISO 13786,
// which stops at the first harmonic, carried on to all of them. It gives the time lag and the damping of a real wall.
// Sky: monthly mean days from India Meteorological Department measurements, spread over the hours with the
// Collares-Pereira and Rabl / Liu and Jordan ratios; or a clear day from the ASHRAE A-B-C constants.
// Checks against published worked examples are in heat.test.mjs.

export const N = 48 // half-hour steps in a day
export const DT = 86400 / N
const D2R = Math.PI / 180

// ---- complex numbers, as [re, im] ---------------------------------------------------------------------------------
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
const div = (a, b) => { const m = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m] }
const neg = (a) => [-a[0], -a[1]]
const cosh = (z) => [Math.cosh(z[0]) * Math.cos(z[1]), Math.sinh(z[0]) * Math.sin(z[1])]
const sinh = (z) => [Math.sinh(z[0]) * Math.cos(z[1]), Math.cosh(z[0]) * Math.sin(z[1])]
export const cabs = (z) => Math.hypot(z[0], z[1])
export const carg = (z) => Math.atan2(z[1], z[0])

const mm = (A, B) => [add(mul(A[0], B[0]), mul(A[1], B[2])), add(mul(A[0], B[1]), mul(A[1], B[3])), add(mul(A[2], B[0]), mul(A[3], B[2])), add(mul(A[2], B[1]), mul(A[3], B[3]))]
const res = (R) => [[1, 0], [-R, 0], [0, 0], [1, 0]]
/** Transfer matrix of one layer at angular frequency w: (T, q) on its inner side from (T, q) on its outer side. */
function layerM(l, w) {
  if (l.R != null) return res(l.R)
  if (w === 0) return res(l.d / l.k)
  const a = Math.sqrt((w * l.rho * l.c) / (2 * l.k)), p = [a, a], pd = [a * l.d, a * l.d], kp = [l.k * a, l.k * a]
  const C = cosh(pd), S = sinh(pd)
  return [C, neg(div(S, kp)), neg(mul(S, kp)), C]
}
/**
 * One layered wall at harmonic n of the day. layers run from outside to inside: { d, k, rho, c } or { R }.
 * q into the room = X * To - Y * Ti;  q into the outer face = Z * To - X * Ti.
 */
export function response(layers, n, { Rsi = 0.13, Rse = 0.04 } = {}) {
  const w = (2 * Math.PI * n) / 86400
  let M = res(Rse)
  for (const l of layers) M = mm(layerM(l, w), M)
  M = mm(res(Rsi), M)
  const X = neg(div([1, 0], M[1]))
  return { X, Y: neg(div(M[3], M[1])), Z: neg(div(M[0], M[1])) }
}
/** A slab with the same room on both faces (an intermediate floor), per m2 of one face. */
export function slabAdmittance(l, n, Rsi = 0.13) {
  if (n === 0) return [0, 0]
  const w = (2 * Math.PI * n) / 86400, a = Math.sqrt((w * l.rho * l.c) / (2 * l.k)), h = [a * l.d / 2, a * l.d / 2]
  const Ys = mul([l.k * a, l.k * a], div(sinh(h), cosh(h)))
  return div([1, 0], add([Rsi, 0], div([1, 0], Ys)))
}
export const Uvalue = (layers, { Rsi = 0.13, Rse = 0.04 } = {}) => 1 / (Rsi + Rse + layers.reduce((s, l) => s + (l.R != null ? l.R : l.d / l.k), 0))
/** Time lag (h) and decrement factor of the daily swing. */
export function lag(layers, films) {
  const { X } = response(layers, 1, films), U = Uvalue(layers, films)
  let h = -carg(X) * 24 / (2 * Math.PI); while (h < 0) h += 24
  return { hours: h, decrement: cabs(X) / U }
}

// ---- a day as a sum of harmonics, and the matching kernels in time --------------------------------------------------
/** Turns a function of the harmonic into N weights g so that (g * x)(t) is the response to any daily signal x. */
export function kernel(H) {
  const g = new Float64Array(N), h = Array.from({ length: N / 2 + 1 }, (_, n) => H(n))
  for (let t = 0; t < N; t++) {
    let s = h[0][0]
    for (let n = 1; n < N / 2; n++) { const a = (2 * Math.PI * n * t) / N; s += 2 * (h[n][0] * Math.cos(a) - h[n][1] * Math.sin(a)) }
    s += h[N / 2][0] * (t % 2 ? -1 : 1)
    g[t] = s / N
  }
  return g
}
export function convolve(g, x) {
  const y = new Float64Array(N)
  for (let t = 0; t < N; t++) { let s = 0; for (let k = 0; k < N; k++) s += g[k] * x[(t - k + N) % N]; y[t] = s }
  return y
}
export const at = (g, x, t) => { let s = 0; for (let k = 0; k < N; k++) s += g[k] * x[(t - k + N) % N]; return s }

// ---- materials ----------------------------------------------------------------------------------------------------
// Brick, fly-ash brick, AAC, earth block: means of samples measured by CEPT / GKSPL for BMTPC (2022).
// Plaster, concrete, mud phuska, brick tile: SP 41 (Bureau of Indian Standards) handbook values. Insulation: XPS.
const M = {
  brick: { k: 0.60, rho: 1741, c: 931 }, flyash: { k: 0.58, rho: 1729, c: 939 }, aac: { k: 0.18, rho: 616, c: 853 }, earth: { k: 0.67, rho: 1702, c: 922 },
  rcc: { k: 1.58, rho: 2288, c: 880 }, plaster: { k: 0.72, rho: 1762, c: 840 }, xps: { k: 0.034, rho: 35, c: 1400 }, phuska: { k: 0.52, rho: 1622, c: 880 }, tile: { k: 0.80, rho: 1892, c: 880 }, screed: { k: 0.72, rho: 1762, c: 840 },
}
const L = (m, mmThick) => ({ ...M[m], d: mmThick / 1000, name: m })
export const WALLS = {
  brick: { name: 'Brick, 230 mm', layers: [L('plaster', 15), L('brick', 230), L('plaster', 12)] },
  aac: { name: 'AAC block, 200 mm', layers: [L('plaster', 15), L('aac', 200), L('plaster', 12)] },
  flyash: { name: 'Fly-ash brick, 230 mm', layers: [L('plaster', 15), L('flyash', 230), L('plaster', 12)] },
  earth: { name: 'Earth block, 230 mm', layers: [L('earth', 230), L('plaster', 12)] },
  concrete: { name: 'Concrete, 150 mm', layers: [L('rcc', 150), L('plaster', 12)] },
  insulated: { name: 'Brick with 50 mm insulation', layers: [L('plaster', 15), L('xps', 50), L('brick', 230), L('plaster', 12)] },
}
export const ROOFS = {
  slab: { name: 'Bare concrete slab', layers: [L('screed', 40), L('rcc', 150), L('plaster', 12)] },
  phuska: { name: 'Slab, mud phuska, tiles', layers: [L('tile', 40), L('phuska', 75), L('rcc', 120), L('plaster', 12)] },
  insulated: { name: 'Slab with 50 mm insulation', layers: [L('screed', 40), L('xps', 50), L('rcc', 150), L('plaster', 12)] },
  thick: { name: 'Slab with 100 mm insulation', layers: [L('screed', 40), L('xps', 100), L('rcc', 150), L('plaster', 12)] },
}
export const GLASS = {
  single: { name: 'Single, clear', U: 5.8, g: 0.82 },
  tint: { name: 'Single, tinted', U: 5.8, g: 0.60 },
  double: { name: 'Double, clear', U: 2.8, g: 0.70 },
  lowe: { name: 'Double, low-e', U: 1.8, g: 0.30 },
}
const SLAB = { ...M.rcc, d: 0.15 }
export const ROOF_FILMS = { Rsi: 0.17, Rse: 0.04 }

// How a building is used. people: m2 per person, sensible and latent W each; gear: lights and equipment, W/m2; hours in
// use as [from, to] pairs, with the share left on outside them; air: air changes an hour. Planning values, all editable.
export const USES = {
  home: { name: 'Home', people: 25, sens: 70, lat: 45, gear: 6, hours: [[0, 9], [18, 24]], off: 0.35, air: 1, storey: 3 },
  office: { name: 'Office', people: 10, sens: 75, lat: 55, gear: 18, hours: [[9, 18]], off: 0.1, air: 1.2, storey: 3.6 },
  school: { name: 'School', people: 2.5, sens: 65, lat: 45, gear: 10, hours: [[8, 16]], off: 0.05, air: 3, storey: 3.6 },
  shop: { name: 'Shop', people: 6, sens: 75, lat: 65, gear: 25, hours: [[10, 21]], off: 0.1, air: 1.5, storey: 4.2 },
}
export const inUse = (use, h) => (use.hours.some(([a, b]) => h >= a && h < b) ? 1 : use.off)

// ---- weather for one day ----------------------------------------------------------------------------------------------
/** Outside air each half hour: coolest at 06:00, warmest at 15:00, two half-cosines between. */
export function airDay(lo, hi) {
  return Float64Array.from({ length: N }, (_, i) => {
    const h = i * 24 / N, u = h >= 6 && h < 15 ? (1 - Math.cos(Math.PI * (h - 6) / 9)) / 2 : (1 + Math.cos(Math.PI * ((h < 6 ? h + 24 : h) - 15) / 15)) / 2
    return lo + (hi - lo) * u
  })
}
// ASHRAE clear-sky constants for the 21st of each month: A (W/m2), B, C. As listed in Energies 2017, 10(1), 134, Table 1.
export const ABC = [[1230, 0.142, 0.058], [1215, 0.144, 0.060], [1186, 0.156, 0.071], [1136, 0.180, 0.097], [1104, 0.196, 0.121], [1088, 0.205, 0.134], [1085, 0.207, 0.136], [1107, 0.201, 0.122], [1152, 0.177, 0.092], [1193, 0.160, 0.073], [1221, 0.149, 0.063], [1234, 0.142, 0.057]]
/** Clear sky at one sun height: { beam: on a surface facing the sun, diffuse: on level ground }. */
export function clearSky(month, elevation) {
  if (elevation <= 0.5) return { beam: 0, diffuse: 0 }
  const [A, B, C] = ABC[month], beam = A * Math.exp(-B / Math.sin(elevation * D2R))
  return { beam, diffuse: C * beam }
}
/**
 * A monthly mean day from its measured 24-hour mean global and diffuse, W/m2. Returns f(hourAngle, elevation).
 * r_t: Collares-Pereira and Rabl (1979); r_d: Liu and Jordan (1960). ws: sunset hour angle, degrees.
 */
export function meanSky(global, diffuse, ws) {
  const s = ws * D2R, a = 0.409 + 0.5016 * Math.sin(s - 60 * D2R), b = 0.6609 - 0.4767 * Math.sin(s - 60 * D2R), den = Math.sin(s) - s * Math.cos(s)
  return (ha, elevation) => {
    if (Math.abs(ha) >= ws || elevation <= 0) return { beam: 0, diffuse: 0 }
    const w = ha * D2R, rd = (Math.PI / 24) * (Math.cos(w) - Math.cos(s)) / den, rt = (a + b * Math.cos(w)) * rd
    const G = rt * global * 24, Dh = Math.min(G, rd * diffuse * 24)
    return { beam: Math.min((G - Dh) / Math.max(Math.sin(elevation * D2R), 0.087), 1100), diffuse: Dh }
  }
}
/** Diffuse for a month from its global alone, where no diffuse was measured (Erbs, Klein and Duffie, 1982). */
export function erbs(global, extra, ws) {
  const K = global / extra, r = ws <= 81.4 ? 1.391 - 3.560 * K + 4.189 * K ** 2 - 2.137 * K ** 3 : 1.311 - 3.022 * K + 3.427 * K ** 2 - 1.821 * K ** 3
  return global * Math.min(1, Math.max(0, r))
}
/** Mean radiation outside the atmosphere on level ground, W/m2 over 24 h. */
export function extraterrestrial(lat, decl, day) {
  const cw = -Math.tan(lat * D2R) * Math.tan(decl * D2R), w = Math.acos(Math.max(-1, Math.min(1, cw))), E = 1 + 0.033 * Math.cos((2 * Math.PI * day) / 365)
  return (1361 * E / Math.PI) * (Math.cos(lat * D2R) * Math.cos(decl * D2R) * Math.sin(w) + w * Math.sin(lat * D2R) * Math.sin(decl * D2R))
}

export const GROUND = 0.2 // share of light the ground throws back
/** Sky light on a wall as a share of that on level ground, brighter toward the sun (ASHRAE's Y ratio). */
export const skyRatio = (cosInc) => Math.max(0.45, 0.55 + 0.437 * cosInc + 0.313 * cosInc * cosInc)

// ---- windows ------------------------------------------------------------------------------------------------------
const IAM = [[0, 1], [40, 0.96], [50, 0.91], [60, 0.82], [70, 0.64], [80, 0.33], [90, 0]]
/** How much of the head-on solar gain is left at an angle, for common glass; 0.86 for light from all around. */
export function angleFactor(cosInc) {
  if (cosInc <= 0) return 0
  const a = Math.acos(Math.min(1, cosInc)) / D2R
  for (let i = 1; i < IAM.length; i++) if (a <= IAM[i][0]) { const [x0, y0] = IAM[i - 1], [x1, y1] = IAM[i]; return y0 + (y1 - y0) * (a - x0) / (x1 - x0) }
  return 0
}
export const DIFFUSE_FACTOR = 0.86
/** Share of a window H high left in the sun under a shade D deep at its head, for a vertical shadow angle in degrees. */
export const sunnyPart = (D, H, vsa) => (D <= 0 ? 1 : Math.max(0, 1 - (D * Math.tan(vsa * D2R)) / H))
/** Share of the sky such a window still sees (long shade, crossed strings). */
export const skyPart = (D, H) => (D <= 0 ? 1 : (Math.hypot(H, D) - D) / H)

// ---- moisture ------------------------------------------------------------------------------------------------------
/** Grams of water per kg of dry air at sea-level pressure (Magnus). */
export function humidity(T, rh) { const e = (rh / 100) * 6.112 * Math.exp((17.62 * T) / (243.12 + T)); return (622 * e) / (1013.25 - e) }

// ---- the building ----------------------------------------------------------------------------------------------------
export const kernels = (() => {
  const memo = new Map()
  return (key, layers, films) => {
    if (!memo.has(key)) {
      const r = Array.from({ length: N / 2 + 1 }, (_, n) => response(layers, n, films)), Rsi = films?.Rsi ?? 0.13
      memo.set(key, { X: kernel((n) => r[n].X), Y: kernel((n) => r[n].Y), Z: kernel((n) => r[n].Z), U: r[0].X[0], y: r.map((v) => v.Y), x: r.map((v) => v.X), F: r.map((v) => [1 - Rsi * v.Y[0], -Rsi * v.Y[1]]), Rse: films?.Rse ?? 0.04 })
    }
    return memo.get(key)
  }
})()

const dft = (x) => Array.from({ length: N / 2 + 1 }, (_, n) => { let a = 0, b = 0; for (let t = 0; t < N; t++) { const w = (2 * Math.PI * n * t) / N; a += x[t] * Math.cos(w); b -= x[t] * Math.sin(w) } return [a / N, b / N] })
const idft = (H) => Float64Array.from({ length: N }, (_, t) => { let s = H[0][0]; for (let n = 1; n < N / 2; n++) { const w = (2 * Math.PI * n * t) / N; s += 2 * (H[n][0] * Math.cos(w) - H[n][1] * Math.sin(w)) } return s + H[N / 2][0] * (t % 2 ? -1 : 1) })

const RHO_CP = 1200 // J per m3 K, air
/**
 * The whole building as one space, over one repeating day.
 * outside: { To[N], w[N] g/kg } · walls: [{ key, area, layers, films, Tsa[N] }] · glassUA (W/K), sunIn[N] W through glass
 * floorArea, slabArea (one face, m2), volume · use, ach, setpoint, rhIn
 * Cooling keeps the setpoint all day. All heat from a part arrives as that part's own share of the load.
 */
export function building({ To, w, walls, glassUA, sunIn, floorArea, slabArea, volume, use, ach, setpoint, rhIn = 55 }) {
  const Cv = (RHO_CP * volume * ach) / 3600, Ti = setpoint
  // what falls on the inner surfaces warms them first and reaches the air later: 60 % on floors, the rest on everything
  const slabY = Array.from({ length: N / 2 + 1 }, (_, n) => slabAdmittance(SLAB, n)), wallA = walls.reduce((s, x) => s + x.area, 0), ceil = slabArea
  const F = Array.from({ length: N / 2 + 1 }, (_, n) => {
    const fs = [1 - 0.13 * slabY[n][0], -0.13 * slabY[n][1]]; let a = [fs[0] * ceil, fs[1] * ceil]
    for (const x of walls) { const f = kernels(x.key, x.layers, x.films).F[n]; a = add(a, [f[0] * x.area, f[1] * x.area]) }
    const rest = [a[0] / (ceil + wallA), a[1] / (ceil + wallA)]
    return [0.6 * fs[0] + 0.4 * rest[0], 0.6 * fs[1] + 0.4 * rest[1]]
  }), gF = kernel((n) => F[n])
  const on = Float64Array.from({ length: N }, (_, i) => inUse(use, i * 24 / N)), people = floorArea / use.people
  const inside = on.map((o) => o * (people * use.sens + floorArea * use.gear)), insideRad = inside.map((v) => 0.5 * v)
  const parts = {
    glassSun: convolve(gF, sunIn),
    glassAir: To.map((t) => glassUA * (t - Ti)),
    air: To.map((t) => Cv * (t - Ti)),
    inside: convolve(gF, insideRad).map((v, i) => v + 0.5 * inside[i]),
  }
  const steady = new Float64Array(N).fill(Ti)
  const surfaces = walls.map((x) => { const k = kernels(x.key, x.layers, x.films), a = convolve(k.X, x.Tsa), b = at(k.Y, steady, 0); return a.map((v) => (v - b) * x.area) })
  const sensible = Float64Array.from({ length: N }, (_, t) => parts.glassSun[t] + parts.glassAir[t] + parts.air[t] + parts.inside[t] + surfaces.reduce((s, x) => s + x[t], 0))
  const wIn = humidity(Ti, rhIn), q = (volume * ach) / 3.6 // L/s
  const latent = Float64Array.from({ length: N }, (_, t) => Math.max(0, 3.0 * q * (w[t] - wIn)) + on[t] * people * use.lat)
  const total = sensible.map((v, t) => Math.max(0, v) + latent[t]), i = total.indexOf(Math.max(...total))
  return { parts, surfaces, sensible, latent, total, peak: total[i], peakAt: i * 24 / N, kWh: total.reduce((s, v) => s + v, 0) * 24 / N / 1000, F, gF, on, people }
}
/** Inside air temperature with no cooling, windows open to `ach` air changes an hour all day. Same building, same day. */
export function freeRunning({ To, walls, glassUA, sunIn, floorArea, slabArea, volume, use, ach }, F) {
  const Cv = (RHO_CP * volume * ach) / 3600, T = dft(To), S = dft(sunIn), on = Float64Array.from({ length: N }, (_, i) => inUse(use, i * 24 / N)), G = dft(on.map((o) => o * floorArea * (use.sens / use.people + use.gear)))
  const Tw = walls.map((x) => dft(x.Tsa)), H = []
  for (let n = 0; n <= N / 2; n++) {
    const w0 = (2 * Math.PI * n) / 86400
    let den = [glassUA + Cv, w0 * RHO_CP * volume], num = [(glassUA + Cv) * T[n][0], (glassUA + Cv) * T[n][1]]
    const sy = slabAdmittance(SLAB, n); den = add(den, [2 * sy[0] * slabArea, 2 * sy[1] * slabArea])
    walls.forEach((x, i) => { const k = kernels(x.key, x.layers, x.films), y = k.y[n], xx = k.x[n]; den = add(den, [y[0] * x.area, y[1] * x.area]); num = add(num, mul([xx[0] * x.area, xx[1] * x.area], Tw[i][n])) })
    num = add(num, add(mul(F[n], S[n]), add(mul(F[n], [G[n][0] / 2, G[n][1] / 2]), [G[n][0] / 2, G[n][1] / 2])))
    H.push(div(num, den))
  }
  return idft(H)
}
/** Outer face temperature: what the sun and air push in, less what the wall takes. */
export function skinTemperature(k, Tsa, Ti, t) { return Tsa[t] - k.Rse * (at(k.Z, Tsa, t) - k.U * Ti) }
/** Sol-air temperature. alpha: share of sunlight taken in; sky: extra loss to the sky (4 K for roofs, 0 for walls). */
export const solAir = (To, I, alpha, Rse = 0.04, sky = 0) => To + alpha * I * Rse - sky
/** The adaptive comfort band for people used to warm homes without cooling (IMAC, naturally ventilated, 90 % acceptable: Manu et al. 2016). */
export function comfort(meanOut) { const t = 0.54 * Math.min(31, Math.max(12.5, meanOut)) + 12.83; return [t - 2.4, t + 2.4] }
