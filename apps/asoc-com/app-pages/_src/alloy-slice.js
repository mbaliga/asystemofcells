// Alloy Slicer's own offline slicer (android/app/src/main/java/com/mbaliga/alloy/Slicer.java, AGPL-3.0), line for line for a solid without supports:
// the planes, the contour, the scanline infill, the bead and the filament sum. Config defaults are the app's (0.20 mm, 0.40 mm nozzle, 15 %, 5 top and 3 bottom layers).
// Two things are ours: the segments of a contour are joined end to end so that a nozzle can follow them, and every other infill line is walked backwards.
export const CONFIG = { layerHeight: .2, firstLayerHeight: .2, nozzle: .4, filamentDiameter: 1.75, infill: .15, extrusionMultiplier: .98, topLayers: 5, bottomLayers: 3 };
const EPS = 1e-4;
/** ps: convex polygons of the solid. The print stands on the face at +x (Forge's own print orientation for a case, src/export-3mf.js): bed (X, Y, Z) = (z, y, -x). */
export function slice(ps, cfg, only) {
  const c = { ...CONFIG, ...cfg }; let lo = 1e9, hi = -1e9, y0 = 1e9, y1 = -1e9;
  const T = []; for (const p of ps) { const v = p.v.map((q) => [q[2], q[1], -q[0]]); let a = 1e9, b = -1e9; for (const q of v) { if (q[2] < a) a = q[2]; if (q[2] > b) b = q[2]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } lo = Math.min(lo, a); hi = Math.max(hi, b); T.push({ v, a, b }); }
  const height = hi - lo, n = height <= c.firstLayerHeight ? 1 : 1 + Math.ceil((height - c.firstLayerHeight) / c.layerHeight - 1e-6);
  const area = Math.PI * (c.filamentDiameter / 2) ** 2, ext = (l) => l * c.layerHeight * c.nozzle / area * c.extrusionMultiplier;
  const planes = Array.from({ length: n }, (_, i) => lo + Math.min(height - EPS, i === 0 ? c.firstLayerHeight * .5 : c.firstLayerHeight + (i - .5) * c.layerHeight)), hit = planes.map(() => []);
  for (const t of T) for (let i = Math.max(0, Math.floor((t.a - lo - c.firstLayerHeight) / c.layerHeight - .6)); i < n && planes[i] <= t.b; i++) if (planes[i] >= t.a) hit[i].push(t);
  const layers = []; let filament = 0;
  for (let i = 0; i < n; i++) {
    if (only !== undefined && i !== only) continue; const z = planes[i], seg = [];
    for (const { v } of hit[i]) { // a convex polygon crosses a plane in one straight piece
      const pt = []; for (let k = 0; k < v.length; k++) { const p = v[k], q = v[(k + 1) % v.length], a = p[2] < z, b = q[2] < z; if (a !== b) { const t = (z - p[2]) / (q[2] - p[2]); pt.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }
      if (pt.length >= 2 && Math.hypot(pt[0][0] - pt[1][0], pt[0][1] - pt[1][1]) > .001) seg.push([pt[0], pt[1]]);
    }
    const runs = join(seg).map((r) => ({ t: 0, p: r })), solid = i < c.bottomLayers || i >= Math.max(0, n - c.topLayers), fill = solid ? 1 : c.infill;
    if (fill > .001 && seg.length) { const step = Math.max(1, c.nozzle / fill); let flip = false;
      for (let y = y0 + c.nozzle; y <= y1 - c.nozzle; y += step) { const xs = []; for (const [a, b] of seg) if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); xs.sort((a, b) => a - b); const row = []; for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] >= .3) row.push([[xs[k], y], [xs[k + 1], y]]); if (flip) { row.reverse(); row.forEach((r) => r.reverse()); } if (row.length) flip = !flip; for (const r of row) runs.push({ t: 1, p: r }); } }
    let len = 0; for (const r of runs) for (let k = 1; k < r.p.length; k++) len += Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1]); filament += ext(len);
    layers.push({ x: -(lo + (i === 0 ? c.firstLayerHeight : c.firstLayerHeight + i * c.layerHeight)), runs, len });
  }
  return { layers, filament, n, height };
}
function join(seg) {
  const key = (p) => `${Math.round(p[0] * 200)},${Math.round(p[1] * 200)}`, at = new Map(), used = new Uint8Array(seg.length), out = [];
  seg.forEach((s, i) => { for (const e of [0, 1]) { const k = key(s[e]); let l = at.get(k); if (!l) at.set(k, l = []); l.push(i * 2 + e); } });
  const next = (p) => { const l = at.get(key(p)); if (l) for (const q of l) if (!used[q >> 1]) return q; return -1; };
  for (let i = 0; i < seg.length; i++) { if (used[i]) continue; used[i] = 1; const r = [seg[i][0], seg[i][1]]; for (let q; (q = next(r[r.length - 1])) >= 0;) { used[q >> 1] = 1; r.push(seg[q >> 1][1 - (q & 1)]); } for (let q; (q = next(r[0])) >= 0;) { used[q >> 1] = 1; r.unshift(seg[q >> 1][1 - (q & 1)]); }
    const o = [r[0]]; for (let k = 1; k < r.length; k++) { while (o.length > 1) { const a = o[o.length - 2], b = o[o.length - 1], d = r[k], u = [b[0] - a[0], b[1] - a[1]], w = [d[0] - b[0], d[1] - b[1]]; if (Math.abs(u[0] * w[1] - u[1] * w[0]) < 1e-4 * Math.hypot(...u) * 2 && u[0] * w[0] + u[1] * w[1] > 0) o.pop(); else break; } o.push(r[k]); } out.push(o); }
  return out.sort((a, b) => b.length - a.length);
}
/** flat arrays for the page: P = z, y pairs; R = start, count, kind per run; L = first run and length per layer; X = where the top of each layer is */
export function pack(s) { const P = [], R = [], L = [], X = []; let a = 0; for (const l of s.layers) { L.push(R.length / 3, l.len); X.push(l.x); for (const r of l.runs) { R.push(a, r.p.length, r.t); a += r.p.length; for (const p of r.p) P.push(p[0], p[1]); } } L.push(R.length / 3, 0); return { P: Float32Array.from(P), R: Uint32Array.from(R), L: Float32Array.from(L), X: Float32Array.from(X), n: s.n, filament: s.filament, height: s.height }; }
