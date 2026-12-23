// mass.js: blocks on a site, the sun and sky each patch of their skin sees, and the heat that follows. No DOM.
// Plan: x east, y north, z up, metres. A block: { id, kind: 'mass' | 'near', x, y (centre), w, d, h, rot }, rot in degrees
// clockwise from north. Blocks later in the list rest on top of earlier ones they overlap, so a tower sits on a podium.
import * as H from './heat.js'
import { sunPosition, sunriseSunset, solarParams } from '../../../../asoc-com/src/scripts/arch/sunpath.js'

const D2R = Math.PI / 180
export const uid = (() => { let n = 0; return () => `b${Date.now().toString(36)}${(n++).toString(36)}` })()
/** Block axes on plan: u along its width, v along its depth. At rot 0, u is east and v is north. */
export const axes = (b) => { const a = b.rot * D2R; return { u: [Math.cos(a), -Math.sin(a)], v: [Math.sin(a), Math.cos(a)] } }
export function corners(b, grow = 0) {
  const { u, v } = axes(b), w = b.w / 2 + grow, d = b.d / 2 + grow
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [b.x + u[0] * p + v[0] * q, b.y + u[1] * p + v[1] * q])
}
/** Do two blocks cover any of the same ground? Touching edges do not count. */
export function overlap(a, b, slack = 0.05) {
  const A = corners(a), B = corners(b)
  for (const { u, v } of [axes(a), axes(b)]) for (const n of [u, v]) {
    const pa = A.map((p) => p[0] * n[0] + p[1] * n[1]), pb = B.map((p) => p[0] * n[0] + p[1] * n[1])
    if (Math.max(...pa) <= Math.min(...pb) + slack || Math.max(...pb) <= Math.min(...pa) + slack) return false
  }
  return true
}
/** Sets each block's z: the top of whatever it rests on. */
export function settle(blocks) {
  blocks.forEach((b, i) => { b.z = 0; for (let j = 0; j < i; j++) if (overlap(blocks[j], b)) b.z = Math.max(b.z, blocks[j].z + blocks[j].h) })
  return blocks
}
export const POINTS8 = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west']
export const point8 = (az) => POINTS8[Math.round((((az % 360) + 360) % 360) / 45) % 8]

/** The five outer faces of a block: normal, compass direction, origin corner and its two edges. */
export function faces(b) {
  const { u, v } = axes(b), c = [b.x, b.y], z = b.z || 0, w = b.w, d = b.d, h = b.h, U = [u[0], u[1], 0], V = [v[0], v[1], 0], Zp = [0, 0, 1]
  const P = (p, q, r) => [c[0] + u[0] * p + v[0] * q, c[1] + u[1] * p + v[1] * q, z + r], neg = (a) => [-a[0], -a[1], -a[2]]
  return [
    { side: 'back', n: V, o: P(w / 2, d / 2, 0), a: neg(U), la: w, b: Zp, lb: h, az: b.rot },
    { side: 'right', n: U, o: P(w / 2, -d / 2, 0), a: V, la: d, b: Zp, lb: h, az: b.rot + 90 },
    { side: 'front', n: neg(V), o: P(-w / 2, -d / 2, 0), a: U, la: w, b: Zp, lb: h, az: b.rot + 180 },
    { side: 'left', n: neg(U), o: P(-w / 2, d / 2, 0), a: neg(V), la: d, b: Zp, lb: h, az: b.rot + 270 },
    { side: 'top', n: Zp, o: P(-w / 2, -d / 2, h), a: U, la: w, b: V, lb: d, az: null },
  ].map((f) => ({ ...f, az: f.az == null ? null : ((f.az % 360) + 360) % 360, block: b, area: f.la * f.lb }))
}

const boxes = (blocks) => blocks.map((b) => { const { u, v } = axes(b); return { id: b.id, x: b.x, y: b.y, z0: b.z, z1: b.z + b.h, u, v, w: b.w / 2, d: b.d / 2 } })
/** Does a ray from p along s meet any box? */
function blocked(p, s, bx) {
  for (const b of bx) {
    const dx = p[0] - b.x, dy = p[1] - b.y
    let t0 = 1e-6, t1 = Infinity, hit = true
    for (let k = 0; k < 3; k++) {
      const o = k === 0 ? dx * b.u[0] + dy * b.u[1] : k === 1 ? dx * b.v[0] + dy * b.v[1] : p[2]
      const r = k === 0 ? s[0] * b.u[0] + s[1] * b.u[1] : k === 1 ? s[0] * b.v[0] + s[1] * b.v[1] : s[2]
      const lo = k === 0 ? -b.w : k === 1 ? -b.d : b.z0, hi = k === 0 ? b.w : k === 1 ? b.d : b.z1
      if (Math.abs(r) < 1e-9) { if (o < lo || o > hi) { hit = false; break } continue }
      let a = (lo - o) / r, c = (hi - o) / r; if (a > c) { const q = a; a = c; c = q }
      if (a > t0) t0 = a; if (c < t1) t1 = c; if (t1 <= t0) { hit = false; break }
    }
    if (hit) return true
  }
  return false
}
const inside = (p, b) => { const dx = p[0] - b.x, dy = p[1] - b.y; return p[2] > b.z0 && p[2] < b.z1 && Math.abs(dx * b.u[0] + dy * b.u[1]) < b.w && Math.abs(dx * b.v[0] + dy * b.v[1]) < b.d }

// directions over the sky, evenly by solid angle, for how much of it a patch sees
const SKY = (() => { const out = []; for (let i = 0; i < 5; i++) { const s = (i + 0.5) / 5, c = Math.sqrt(1 - s * s); for (let j = 0; j < 14; j++) { const a = (j + (i % 2) / 2) / 14 * 2 * Math.PI; out.push([Math.sin(a) * c, Math.cos(a) * c, s]) } } return out })()

/** Cuts the skin of every 'mass' block into patches, each with the share of open sky it sees. */
export function skin(blocks, { most = 2400, finest = 1 } = {}) {
  settle(blocks)
  const mass = blocks.filter((b) => b.kind === 'mass'), all = boxes(blocks), F = mass.flatMap(faces), total = F.reduce((s, f) => s + f.area, 0)
  const size = Math.max(finest, Math.sqrt(total / most))
  for (const f of F) {
    f.nu = Math.max(1, Math.round(f.la / size)); f.nv = Math.max(1, Math.round(f.lb / size)); f.pa = f.area / (f.nu * f.nv); f.patches = []
    const near = all.filter((b) => b.id !== f.block.id), dirs = SKY.filter((s) => s[0] * f.n[0] + s[1] * f.n[1] + s[2] * f.n[2] > 0.02), sum = dirs.reduce((t, s) => t + s[0] * f.n[0] + s[1] * f.n[1] + s[2] * f.n[2], 0)
    for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) {
      const s = (i + 0.5) / f.nu * f.la, t = (j + 0.5) / f.nv * f.lb, p = [0, 1, 2].map((k) => f.o[k] + f.a[k] * s + f.b[k] * t + f.n[k] * 0.02)
      if (near.some((b) => inside(p, b))) continue // covered by a block standing against it
      let open = 1
      if (near.length) { let q = 0; for (const e of dirs) if (!blocked(p, e, near)) q += e[0] * f.n[0] + e[1] * f.n[1] + e[2] * f.n[2]; open = q / sum }
      f.patches.push({ i, j, p, open })
    }
    f.near = near; f.open = f.patches.length * f.pa
  }
  return { faces: F, blocks, mass, size }
}

/** The sun through a day at a place: position and strength each half hour. sky(hourAngle, elevation) gives { beam, diffuse }. */
export function sunDay({ lat, lon, at, sky }) {
  return Array.from({ length: H.N }, (_, i) => {
    const s = sunPosition({ lat, lon, date: at(i * 1440 / H.N), refract: false }), e = s.elevation * D2R, a = s.azimuth * D2R, k = s.elevation > 0 ? sky(s.hourAngle, s.elevation) : { beam: 0, diffuse: 0 }
    return { az: s.azimuth, el: s.elevation, dir: [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)], ...k }
  })
}
/** The sky function for a month: 'mean' from measured radiation, or 'clear'. */
export function skyFor({ kind, month, lat, date, solar }) {
  if (kind === 'clear' || !solar) return (ha, el) => H.clearSky(month, el)
  const { declination } = solarParams(date), ws = Math.acos(Math.max(-1, Math.min(1, -Math.tan(lat * D2R) * Math.tan(declination * D2R)))) / D2R
  const G = solar.global[month], D = solar.diffuse ? solar.diffuse[month] : H.erbs(G, H.extraterrestrial(lat, declination, month * 30.4 + 21), ws)
  return H.meanSky(G, D, ws)
}

/** Sun on every patch through the day. Each patch gets beam share lit[N] (0 or 1); each face gets its totals. */
export function shine(sk, sun, every = 1) {
  const lit = sun.map((s, i) => (i % every === 0 && s.beam > 0 ? s : null))
  for (const f of sk.faces) {
    const cos = sun.map((s) => s.dir[0] * f.n[0] + s.dir[1] * f.n[1] + s.dir[2] * f.n[2])
    f.cos = cos; f.sky = sun.map((s, i) => (f.az == null ? s.diffuse : s.diffuse * H.skyRatio(cos[i])))
    f.ground = sun.map((s) => (f.az == null ? 0 : (s.beam * Math.max(0, s.dir[2]) + s.diffuse) * H.GROUND / 2))
    f.beam = new Float64Array(H.N); f.openMean = 0
    for (const p of f.patches) {
      p.lit = new Uint8Array(H.N); f.openMean += p.open
      for (let i = 0; i < H.N; i += every) if (lit[i] && cos[i] > 0.005 && !(f.near.length && blocked(p.p, sun[i].dir, f.near))) for (let k = 0; k < every; k++) p.lit[i + k] = 1
      for (let i = 0; i < H.N; i++) if (p.lit[i]) f.beam[i] += 1
    }
    const n = f.patches.length || 1
    f.openMean /= n; for (let i = 0; i < H.N; i++) f.beam[i] = f.beam[i] / n * sun[i].beam * Math.max(0, cos[i]) // mean over the face, W/m2
  }
  sk.sun = sun
  return sk
}
/** W/m2 on one patch at step i. */
export const onPatch = (sk, f, p, i) => (p.lit[i] ? sk.sun[i].beam * Math.max(0, f.cos[i]) : 0) + p.open * f.sky[i] + f.ground[i]

/** A solid mass has overlaps only where one block rests on another, so floor area is a plain sum. */
export function measures(blocks, storey) {
  const m = blocks.filter((b) => b.kind === 'mass'), floors = (b) => Math.max(1, Math.round(b.h / storey))
  return { floor: m.reduce((s, b) => s + b.w * b.d * floors(b), 0), volume: m.reduce((s, b) => s + b.w * b.d * b.h, 0), height: Math.max(0, ...m.map((b) => b.z + b.h)), floors: m.reduce((s, b) => Math.max(s, floors(b)), 0), slabs: m.reduce((s, b) => s + b.w * b.d * floors(b), 0) }
}

/**
 * Heat for one day. set: { wall, roof, glass, wwr (share of each wall that is glass) or wwrBy { North: .. }, shade (m),
 * wallTone, roofTone (share of sunlight taken in), storey, use, air, setpoint, openAir }
 */
export function heatDay(sk, set, wx) {
  const use = H.USES[set.use], wall = H.WALLS[set.wall], roof = H.ROOFS[set.roof], glass = H.GLASS[set.glass], M = measures(sk.blocks, set.storey)
  const To = wx.To, walls = [], sunIn = new Float64Array(H.N), groups = new Map(); let glassArea = 0
  const group = (key, kind, name) => { if (!groups.has(key)) groups.set(key, { key, kind, name, area: 0, heat: new Float64Array(H.N) }); return groups.get(key) }
  for (const f of sk.faces) {
    if (!f.open) continue
    const isRoof = f.az == null, side = isRoof ? 'Roof' : point8(f.az), wwr = isRoof ? 0 : (set.wwrBy && set.wwrBy[side] != null ? set.wwrBy[side] : set.wwr), tone = isRoof ? set.roofTone : set.wallTone
    const I = f.beam.map((b, i) => b + f.sky[i] * f.openMean + f.ground[i])
    f.Tsa = Float64Array.from(I, (v, i) => H.solAir(To[i], v, tone, 0.04, isRoof ? 4 * f.openMean : 0))
    const opaque = f.open * (1 - wwr), con = isRoof ? roof : wall, key = isRoof ? `roof:${set.roof}` : `wall:${set.wall}`
    walls.push({ key, layers: con.layers, films: isRoof ? H.ROOF_FILMS : undefined, area: opaque, Tsa: f.Tsa, g: group(isRoof ? 'roof' : `${side} walls`, isRoof ? 'roof' : 'wall', isRoof ? 'Roof' : `${side} walls`) })
    f.wwr = wwr; f.kern = H.kernels(key, con.layers, isRoof ? H.ROOF_FILMS : undefined); f.tone = tone
    if (wwr > 0) {
      const A = f.open * wwr, hw = Math.max(0.3, wwr * set.storey), g = group(`${side} glass`, 'glass', `${side} glass`), sp = H.skyPart(set.shade, hw)
      g.area += A; glassArea += A; f.glassGain = new Float64Array(H.N); f.glassK = new Float64Array(H.N)
      for (let i = 0; i < H.N; i++) {
        const s = sk.sun[i], c = f.cos[i]; let beam = 0, k = 0
        if (c > 0.005 && s.el > 0) { const hsa = Math.atan2(Math.sin((s.az - f.az) * D2R), Math.cos((s.az - f.az) * D2R)), vsa = Math.atan(Math.tan(s.el * D2R) / Math.max(0.01, Math.cos(hsa))) / D2R; k = H.sunnyPart(set.shade, hw, vsa) * H.angleFactor(c) * glass.g; beam = f.beam[i] * k }
        const d = (f.sky[i] * f.openMean * sp + f.ground[i]) * H.DIFFUSE_FACTOR * glass.g
        f.glassK[i] = k; f.glassGain[i] = beam + d; sunIn[i] += A * (beam + d); g.heat[i] += A * (beam + d)
      }
    }
  }
  const common = { To, w: wx.w, walls, glassUA: glass.U * glassArea, sunIn, floorArea: M.floor, slabArea: M.slabs, volume: M.volume, use, setpoint: set.setpoint }
  const cool = H.building({ ...common, ach: set.air })
  const free = H.freeRunning({ ...common, ach: set.openAir }, cool.F)
  // sun through glass is delayed by the floors it lands on, each side on its own clock
  for (const g of groups.values()) if (g.kind === 'glass') { const late = H.convolve(cool.gF, g.heat), part = g.area / (glassArea || 1); g.heat = late.map((v, i) => v + cool.parts.glassAir[i] * part) }
  walls.forEach((w, i) => { w.g.area += w.area; for (let t = 0; t < H.N; t++) w.g.heat[t] += cool.surfaces[i][t] })
  const freshAir = cool.parts.air.map((v, i) => v + cool.latent[i] - cool.on[i] * cool.people * use.lat), insideHeat = cool.parts.inside.map((v, i) => v + cool.on[i] * cool.people * use.lat)
  const list = [...groups.values(), { key: 'air', kind: 'air', name: 'Fresh air', heat: freshAir }, { key: 'inside', kind: 'inside', name: 'People and equipment', heat: insideHeat }]
  return { cool, free, list, measures: M, glassArea, wallArea: walls.reduce((s, w) => s + (w.g.kind === 'wall' ? w.area : 0), 0) + glassArea, roofArea: walls.reduce((s, w) => s + (w.g.kind === 'roof' ? w.area : 0), 0), set, To }
}

/** What to colour a patch by. Returns a value for each patch of a face. what: 'sun' | 'heat' | 'skin'; i: step, or null for the day. */
export function paint(sk, f, what, i, set, To) {
  const out = new Float64Array(f.patches.length), glass = H.GLASS[set.glass], roof = f.az == null
  if (!f.kern) return out
  const tsa = new Float64Array(H.N), sky = roof ? 4 : 0
  f.patches.forEach((p, q) => {
    if (what === 'sun') { if (i != null) out[q] = onPatch(sk, f, p, i); else { let s = 0; for (let t = 0; t < H.N; t++) s += onPatch(sk, f, p, t); out[q] = s * 24 / H.N / 1000 } return }
    let mean = 0
    for (let t = 0; t < H.N; t++) { tsa[t] = To[t] + set0(f, set) * onPatch(sk, f, p, t) * 0.04 - sky * p.open; mean += tsa[t] / H.N }
    if (what === 'skin') { out[q] = H.skinTemperature(f.kern, tsa, set.setpoint, i ?? 28); return }
    const wall = i == null ? f.kern.U * (mean - set.setpoint) : H.at(f.kern.X, tsa, i) - f.kern.U * set.setpoint
    let g = 0
    if (f.wwr) { const one = (t) => (p.lit[t] ? sk.sun[t].beam * Math.max(0, f.cos[t]) * f.glassK[t] : 0) + (f.sky[t] * p.open * H.skyPart(set.shade, Math.max(0.3, f.wwr * set.storey)) + f.ground[t]) * H.DIFFUSE_FACTOR * glass.g + glass.U * (To[t] - set.setpoint); if (i != null) g = one(i); else { for (let t = 0; t < H.N; t++) g += one(t) / H.N } }
    out[q] = wall * (1 - f.wwr) + g * f.wwr
  })
  return out
}
const set0 = (f, set) => (f.az == null ? set.roofTone : set.wallTone)
export { sunriseSunset, sunPosition }
