// Reads G-code into layers of extruded lines, for the layer view. Pure: no DOM, runs in a Worker and under node --test.
// Knows the comments that OrcaSlicer (;TYPE:, ;WIDTH:, ;HEIGHT:, ;LAYER_CHANGE), Bambu (; FEATURE:, ; LINE_WIDTH:,
// ; CHANGE_LAYER) and PrusaSlicer write. Without them, a new layer starts at the first extrusion at a new height.
//
// Result: { seg: Float32Array (STRIDE numbers per line), layers: [{ z, h, start, count, tail }], travel, box, used }
//   one line = x0 y0 x1 y1 z width height kind order      order counts lines within the layer, travel moves included
export const STRIDE = 9
export const KINDS = ['Outer wall', 'Inner wall', 'Overhang', 'Infill', 'Solid infill', 'Top surface', 'Bottom surface', 'Bridge', 'Support', 'Brim and skirt', 'Gap fill', 'Prime tower', 'Other']
export const K = { outer: 0, inner: 1, overhang: 2, infill: 3, solid: 4, top: 5, bottom: 6, bridge: 7, support: 8, brim: 9, gap: 10, tower: 11, other: 12 }

const NAMES = {
  'outer wall': K.outer, 'external perimeter': K.outer, 'inner wall': K.inner, perimeter: K.inner, 'overhang wall': K.overhang, 'overhang perimeter': K.overhang,
  'sparse infill': K.infill, 'internal infill': K.infill, 'internal solid infill': K.solid, 'solid infill': K.solid, 'top surface': K.top, 'top solid infill': K.top,
  'bottom surface': K.bottom, ironing: K.top, bridge: K.bridge, 'internal bridge': K.bridge, 'bridge infill': K.bridge, 'gap infill': K.gap, 'gap fill': K.gap, 'thin wall': K.outer,
  support: K.support, 'support interface': K.support, 'support transition': K.support, 'support material': K.support, 'support material interface': K.support,
  skirt: K.brim, brim: K.brim, 'skirt/brim': K.brim, 'prime tower': K.tower, 'wipe tower': K.tower,
}

export function parseGcode(text, { filament = 1.75 } = {}) {
  let cap = 1 << 16, seg = new Float32Array(cap * STRIDE), n = 0
  const travel = [], layers = []
  let x = 0, y = 0, z = 0, e = 0, f = 0, absXYZ = true, absE = true
  let kind = K.other, width = 0.42, height = 0.2, pending = false, marks = false, order = 0, cur = null, custom = true
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }
  let extruded = 0

  const open = (atZ) => { cur = { z: atZ, h: height, start: n, count: 0, moves: 0, travel: travel.length }; layers.push(cur); order = 0 }
  // Slicers cut curves into very short lines. For drawing, a line that carries on almost straight (within 0.03 mm)
  // is joined to the one before it; that keeps long prints light enough for a phone.
  let dir = 0, runLen = 0
  const line = (x0, y0, x1, y1) => {
    const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0)
    if (cur.count) {
      const o = (n - 1) * STRIDE
      if (seg[o + 2] === Math.fround(x0) && seg[o + 3] === Math.fround(y0) && seg[o + 7] === kind && Math.abs(seg[o + 5] - width) < 0.02 && seg[o + 8] === order - 1) {
        let t = Math.abs(a - dir); if (t > Math.PI) t = 2 * Math.PI - t
        if (t < 0.5 && t * (runLen + l) / 8 < 0.03) { seg[o + 2] = x1; seg[o + 3] = y1; runLen += l; return }
      }
    }
    dir = a; runLen = l
    if (n === cap) { cap *= 2; const s = new Float32Array(cap * STRIDE); s.set(seg); seg = s }
    const o = n * STRIDE
    seg[o] = x0; seg[o + 1] = y0; seg[o + 2] = x1; seg[o + 3] = y1; seg[o + 4] = z; seg[o + 5] = width; seg[o + 6] = height; seg[o + 7] = kind; seg[o + 8] = order++
    n++; cur.count++; cur.moves = order
    for (const [px, py] of [[x0, y0], [x1, y1]]) {
      if (px < box.min[0]) box.min[0] = px; if (px > box.max[0]) box.max[0] = px
      if (py < box.min[1]) box.min[1] = py; if (py > box.max[1]) box.max[1] = py
    }
    if (z > box.max[2]) box.max[2] = z
    box.min[2] = 0
  }
  const move = (nx, ny, nz, de, arc) => {
    const planar = nx !== x || ny !== y
    if (de > 0) extruded += de; else if (de < 0) extruded += de
    if (de > 0 && planar && !custom) {
      // A slicer that marks layers opens one at its mark; without marks a new height opens one.
      if (!cur || pending || (!marks && Math.abs(nz - cur.z) > 1e-4)) { open(nz); pending = false }
      cur.z = nz; z = nz
      if (arc) { let px = x, py = y; for (const [ax, ay] of arc) { line(px, py, ax, ay); px = ax; py = ay } } else line(x, y, nx, ny)
    } else if (planar && cur && !custom) { travel.push(x, y, z, nx, ny, nz, layers.length - 1, order++); cur.moves = order }
    x = nx; y = ny; z = nz
  }

  let i = 0
  const len = text.length
  while (i < len) {
    let j = text.indexOf('\n', i); if (j < 0) j = len
    const c0 = text.charCodeAt(i)
    if (c0 === 59) { // ;
      const t = text.slice(i + 1, j).trim()
      let m
      if ((m = /^(?:TYPE|FEATURE):\s*(.+)$/i.exec(t))) { const k = m[1].trim().toLowerCase(); custom = k === 'custom'; kind = NAMES[k] ?? K.other }
      else if ((m = /^(?:LINE_)?WIDTH:\s*([\d.]+)/i.exec(t))) width = +m[1] || width
      else if ((m = /^(?:LAYER_)?HEIGHT:\s*([\d.]+)/i.exec(t))) { height = +m[1] || height; if (cur && !pending) cur.h = Math.max(cur.h, height) }
      else if (/^(LAYER_CHANGE|CHANGE_LAYER)$/i.test(t)) { marks = true; pending = true; custom = false }
    } else if (c0 === 71 || c0 === 77) { // G or M
      const semi = text.indexOf(';', i)
      const s = text.slice(i, semi >= 0 && semi < j ? semi : j)
      const code = /^([GM])(\d+)/.exec(s), g = code && code[1] + code[2]
      if (g === 'G0' || g === 'G1' || g === 'G2' || g === 'G3') {
        let nx = x, ny = y, nz = z, de = 0, ci = 0, cj = 0
        for (const m of s.matchAll(/([XYZEFIJ])\s*(-?\d*\.?\d+)/g)) {
          const v = +m[2]
          switch (m[1]) {
            case 'X': nx = absXYZ ? v : x + v; break
            case 'Y': ny = absXYZ ? v : y + v; break
            case 'Z': nz = absXYZ ? v : z + v; break
            case 'E': if (absE) { de = v - e; e = v } else de = v; break
            case 'F': f = v; break
            case 'I': ci = v; break
            case 'J': cj = v
          }
        }
        move(nx, ny, nz, de, g === 'G2' || g === 'G3' ? arcPoints(x, y, nx, ny, ci, cj, g === 'G2') : null)
      } else if (g === 'G92') { const m = /E\s*(-?\d*\.?\d+)/.exec(s); if (m) e = +m[1] }
      else if (g === 'G90') { absXYZ = true; absE = true } else if (g === 'G91') { absXYZ = false; absE = false }
      else if (g === 'M82') absE = true
      else if (g === 'M83') absE = false
    }
    i = j + 1
  }
  const kept = layers.filter((l) => l.count)
  const area = Math.PI * (filament / 2) ** 2
  return { seg: seg.slice(0, n * STRIDE), layers: kept, travel: Float32Array.from(travel), box, used: { mm: extruded, cm3: extruded * area / 1000 }, kinds: usedKinds(seg, n) }
}

function usedKinds(seg, n) { const s = new Set(); for (let i = 0; i < n; i++) s.add(seg[i * STRIDE + 7]); return [...s].sort((a, b) => a - b) }

function arcPoints(x0, y0, x1, y1, i, j, cw) {
  const cx = x0 + i, cy = y0 + j, r = Math.hypot(i, j)
  if (r < 1e-6) return [[x1, y1]]
  const a0 = Math.atan2(y0 - cy, x0 - cx)
  let da = Math.atan2(y1 - cy, x1 - cx) - a0
  if (cw && da >= -1e-9) da -= 2 * Math.PI; else if (!cw && da <= 1e-9) da += 2 * Math.PI
  const steps = Math.max(1, Math.ceil(Math.abs(da) / Math.max(0.05, 2 * Math.acos(Math.max(-1, 1 - 0.02 / Math.max(r, 0.02))))))
  const out = []
  for (let k = 1; k < steps; k++) { const a = a0 + da * k / steps; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]) }
  out.push([x1, y1])
  return out
}

/** Weight in grams for a volume in cm³. */
export const grams = (cm3, density = 1.24) => cm3 * density

/** The time a slicer wrote in its own G-code, in seconds, or null. */
export function statedTime(text) {
  const head = text.slice(0, 40000) + '\n' + text.slice(-60000)
  const m = /(?:estimated printing time \(normal mode\)|total estimated time|model printing time)\s*[=:]\s*([^\n;]+)/i.exec(head)
  if (!m) return null
  let s = 0; for (const p of m[1].matchAll(/(\d+)\s*([dhms])/g)) s += +p[1] * { d: 86400, h: 3600, m: 60, s: 1 }[p[2]]
  return s || null
}
