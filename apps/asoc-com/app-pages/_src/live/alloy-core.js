// The heavy half of the Alloy Forge piece, run in a Worker: Forge's own enclosure generators and its two heat packages, unedited.
import { runs, now } from './alloy-core-global.js';
import 'forge/examples/ext/thermal-estimate/main.js';
import 'forge/examples/ext/thermal-3d/main.js';
import { generateEnclosure } from 'forge/templates/pcb-enclosure/generate.js';
import { generateClamshell } from 'forge/templates/pcb-enclosure/clamshell.js';
import { generateSnap } from 'forge/templates/pcb-enclosure/snapfit.js';
import { generateSlide } from 'forge/templates/pcb-enclosure/slide.js';
import { withTypeRoom } from 'forge/src/part-types.js';
import { makeScope } from 'forge/src/expr.js';
import { snapStrainOf } from 'forge/src/analysis/materials.js';
import { prepareInput } from 'forge/src/analysis/setup.js';
import { verdictFor } from 'forge/src/analysis/verdict.js';
import { fieldRange, gridText } from 'forge/src/ext/overlay.js';
import { starterMeshes } from 'forge/src/starter.js';
import { makeOps, slotTools } from './alloy-kernel.js';

const T3D = 'xyz.mdhv.thermal-3d', TWO = { clamshell: generateClamshell, snap: generateSnap, slide: generateSlide }, k = makeOps();

/** encParams and the build loop of src/occt/session.js, for the two kinds of step this document can hold (an enclosure and slot cuts). */
export function build(P) {
  const sc = makeScope(P.params || []), num = (x) => sc.ev(x), bodies = new Map(), notes = [];
  for (const f of P.features) {
    if (f.suppressed) continue;
    if (f.type === 'enclosure') {
      const sp = f.spec || {}, enc = {
        style: f.style, wall: num(f.wall), clearance: num(f.clearance), architecture: TWO[f.architecture] ? f.architecture : 'sleeve', clamshell: sp.clamshell,
        ...(f.architecture === 'snap' ? { snap: sp.snap, snapStrain: snapStrainOf(P, f.body || 'Shell') } : {}), ...(f.architecture === 'slide' ? { slide: sp.slide } : {}),
        yBottom: sp.yBottom ?? 0, xFront: sp.xFront ?? null, xRear: sp.xRear ?? null, stations: sp.stations, fastener: f.fastener, cap: { ...(sp.cap || {}), type: f.cap === 'none' ? 'none' : 'plug-screws' },
        texture: { ...(sp.texture || {}), density: num(f.textureDensity || '1'), depth: num(f.textureDepth || '0.7'), gap: num(f.textureGap || '1.1'), seed: num(f.textureSeed || '11') },
      };
      const g = (TWO[enc.architecture] || generateEnclosure)(k, withTypeRoom(P.pcb), enc, { sources: {}, warn: (m) => notes.push(m) });
      bodies.set(f.body || 'Shell', g.shell); if (g.cap) bodies.set(f.capBody || 'Cap', g.cap);
    } else if (f.type === 'slot' && f.op === 'cut') {
      for (const n of f.body === '*' ? [...bodies.keys()] : [f.body || 'Shell']) { let s = bodies.get(n); if (!s) continue; for (const t of slotTools(k, f, num)) s = s.cut(t); bodies.set(n, s); }
    } else throw new Error(`a ${f.type} step is not built on this page`);
  }
  for (const [n, s] of bodies) if (!s.ps.length || !(s.volume > 0)) throw new Error(`${n}: the numbers leave no solid`);
  return { bodies, notes };
}

/** flat polygons -> triangles no longer than `max` mm on a side, with their normals, so a heat colour can vary across a big face */
export function tessellate(ps, max) {
  const pos = [], nor = [], m2 = max * max;
  const put = (a, b, c) => {
    const d = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, ab = d(a, b), bc = d(b, c), ca = d(c, a), M = Math.max(ab, bc, ca);
    if (M > m2) { const h = (p, q) => p.map((v, i) => (v + q[i]) / 2); if (M === ab) { const m = h(a, b); put(a, m, c); put(m, b, c); } else if (M === bc) { const m = h(b, c); put(a, b, m); put(a, m, c); } else { const m = h(c, a); put(a, b, m); put(m, b, c); } return; }
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); nor.push(p[3], p[4], p[5]); }
  };
  for (const p of ps) {
    let v = p.v; // cut ears from the best corner, so slivers stay few
    while (v.length > 3) { let bi = 0, bs = -1; for (let i = 0; i < v.length; i++) { const a = v[(i + v.length - 1) % v.length], b = v[i], c = v[(i + 1) % v.length], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], x = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]), e = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, q = x / (e * e); if (x > 1e-9 && q > bs) { bs = q; bi = i; } } if (bs < 0) break; put(v[(bi + v.length - 1) % v.length], v[bi], v[(bi + 1) % v.length]); v = v.filter((_, i) => i !== bi); }
    if (v.length === 3) put(v[0], v[1], v[2]);
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor) };
}
/** the lines where two faces meet at more than 32 degrees (three's EdgesGeometry(g, 32), as Forge draws them), found by overlapping collinear polygon sides */
export function creases(ps) {
  const L = new Map(), R = (v, s) => Math.round(v * s);
  for (const p of ps) for (let i = 0; i < p.v.length; i++) {
    const a = p.v[i], b = p.v[(i + 1) % p.v.length]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d); if (l < 1e-4) continue; d = d.map((v) => v / l);
    const s = Math.abs(d[0]) > 1e-3 ? d[0] : Math.abs(d[1]) > 1e-3 ? d[1] : d[2]; if (s < 0) d = d.map((v) => -v); const ta = a[0] * d[0] + a[1] * d[1] + a[2] * d[2], tb = b[0] * d[0] + b[1] * d[1] + b[2] * d[2], o = [a[0] - d[0] * ta, a[1] - d[1] * ta, a[2] - d[2] * ta];
    const key = `${R(d[0], 200)},${R(d[1], 200)},${R(d[2], 200)},${R(o[0], 40)},${R(o[1], 40)},${R(o[2], 40)}`; let e = L.get(key); if (!e) L.set(key, e = { d, o, s: [] }); e.s.push([Math.min(ta, tb), Math.max(ta, tb), p.n]);
  }
  const out = [], cos = Math.cos(32 * Math.PI / 180);
  for (const { d, o, s } of L.values()) {
    const c = [...new Set(s.flatMap((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]))].sort((a, b) => a - b); let st = null, en = null;
    for (let i = 0; i + 1 < c.length; i++) { if (c[i + 1] - c[i] < 2e-3) continue; const m = (c[i] + c[i + 1]) / 2, ns = s.filter((q) => q[0] <= m && q[1] >= m).map((q) => q[2]); let hard = false; for (let x = 0; x < ns.length && !hard; x++) for (let y = x + 1; y < ns.length; y++) if (ns[x][0] * ns[y][0] + ns[x][1] * ns[y][1] + ns[x][2] * ns[y][2] < cos) { hard = true; break; }
      if (hard) { if (st === null) st = c[i]; en = c[i + 1]; } else if (st !== null) { out.push(...[st, en].flatMap((t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t])); st = null; } }
    if (st !== null) out.push(...[st, en].flatMap((t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]));
  }
  return new Float32Array(out);
}
/** the board's parts: Forge's own meshes, turned flat by the orientation the document found */
export function boardParts(P) {
  const a = Object.values(P.assets).find((x) => x && x.kind === 'assembly'), m = a.orient || [1, 0, 0, 0, 1, 0, 0, 0, 1], T = (x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  return starterMeshes().map((g, i) => {
    if (a.parts[i].deleted) return null; const p = g.attributes.position.array, ix = g.index.array, ps = [];
    for (let t = 0; t < ix.length; t += 3) { const v = [0, 1, 2].map((q) => T(p[ix[t + q] * 3], p[ix[t + q] * 3 + 1], p[ix[t + q] * 3 + 2])), u = v[1].map((c, q) => c - v[0][q]), w = v[2].map((c, q) => c - v[0][q]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n); if (l < 1e-9) continue; n = n.map((c) => c / l); ps.push({ v: v.map((c) => [...c, ...n]), n }); }
    const box = { min: [0, 1, 2].map((q) => Math.min(...ps.flatMap((f) => f.v.map((c) => c[q])))), max: [0, 1, 2].map((q) => Math.max(...ps.flatMap((f) => f.v.map((c) => c[q])))) };
    return { i, name: a.parts[i].name, tag: a.parts[i].tag, box, ...tessellate(ps, i ? 4 : 8), edges: creases(ps) };
  }).filter(Boolean);
}
/** the solved voxel field at the skin of a part: the finite voxels around a point just under it, weighted by distance */
function skinTemps(field, g) {
  const { origin: o, h, dims: d } = field.grid, D = field.data, out = new Float32Array(g.pos.length / 3);
  for (let i = 0; i < out.length; i++) {
    const p = [0, 1, 2].map((q) => (g.pos[i * 3 + q] - g.nor[i * 3 + q] * h * .5 - o[q]) / h - .5), b = p.map(Math.floor); let s = 0, w = 0, best = NaN;
    for (let c = 0; c < 8; c++) { const x = b[0] + (c & 1), y = b[1] + (c >> 1 & 1), z = b[2] + (c >> 2); if (x < 0 || y < 0 || z < 0 || x >= d[0] || y >= d[1] || z >= d[2]) continue; const v = D[(z * d[1] + y) * d[0] + x]; if (!Number.isFinite(v)) continue; const q = (1 - Math.abs(p[0] - x)) * (1 - Math.abs(p[1] - y)) * (1 - Math.abs(p[2] - z)) + 1e-4; s += v * q; w += q; best = v; }
    out[i] = w ? s / w : best;
  }
  return out;
}

/** the separate pieces of a body, largest first, in mm3: polygons joined where their corners or sides touch. The row "every body is one solid" of src/occt/session.js strayRow asks this. */
export function pieces(ps) {
  const up = ps.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), key = (q) => `${Math.round(q[0] * 500)},${Math.round(q[1] * 500)},${Math.round(q[2] * 500)}`;
  ps.forEach((p, i) => { for (const q of p.v) { const k = key(q), j = at.get(k); if (j === undefined) at.set(k, i); else up[find(i)] = find(j); } });
  const vol = (i) => { const v = ps[i].v, a = v[0]; let t = 0; for (let k = 1; k + 1 < v.length; k++) { const b = v[k], c = v[k + 1]; t += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } return t / 6; };
  const groups = () => { const m = new Map(); ps.forEach((_, i) => { const r = find(i); let e = m.get(r); if (!e) m.set(r, e = []); e.push(i); }); return [...m.values()].sort((a, b) => b.length - a.length); };
  let gs = groups(); // a corner that lands in the middle of a neighbour's side joins them too
  for (const small of gs.slice(1)) { let hit = -1; for (const i of small) { for (const q of ps[i].v) { for (let j = 0; j < ps.length && hit < 0; j++) { if (find(j) === find(i)) continue; const v = ps[j].v; for (let k = 0; k < v.length; k++) { const a = v[k], b = v[(k + 1) % v.length], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1] + (q[2] - a[2]) * d[2]) / l)); if (Math.hypot(a[0] + d[0] * t - q[0], a[1] + d[1] * t - q[1], a[2] + d[2] * t - q[2]) < 2e-3) { hit = j; break; } } } if (hit >= 0) break; } if (hit >= 0) break; } if (hit >= 0) up[find(small[0])] = find(hit); }
  gs = groups(); return gs.map((l) => l.reduce((t, i) => t + vol(i), 0)).filter((v) => v > 1e-3).sort((a, b) => b - a);
}

let last = null;
export function handleBuild({ P, parts, key }) {
  const { bodies, notes } = build(P), out = {};
  for (const [n, s] of bodies) { const t = tessellate(s.ps, 8); out[n] = { ...t, edges: creases(s.ps), bbox: s.box, volume: s.volume, pieces: pieces(s.ps) }; }
  last = { key, bodies: Object.entries(out).map(([name, b]) => ({ name, mesh: { pos: b.pos, idx: Uint32Array.from({ length: b.pos.length / 3 }, (_, i) => i) }, bbox: b.bbox, volume: b.volume, tris: b.pos.length / 9 })), names: Object.keys(out) };
  return { bodies: out, notes, ...(parts ? { parts: boardParts(P) } : {}) };
}
export async function handleHeat({ P, key }, ctx) {
  if (!last || last.key !== key) handleBuild({ P, key }); // a Worker that was stopped mid-run starts with nothing
  const Q = JSON.parse(JSON.stringify(P)); Q.ext = Q.ext || {}; Q.ext[T3D] = { settings: { backend: 'cpu' } }; now.ext = Q.ext;
  const parts = boardParts(P), t0 = Date.now();
  const e = await runs['thermal-estimate'](prepareInput(Q, last, { analysis: 'thermal-estimate' }), { progress() {}, signal: ctx.signal });
  const input = prepareInput(Q, last, { analysis: 'thermal-3d' }), r = await runs['thermal-3d'](input, ctx), vox = r.fields[0];
  const v = verdictFor({ id: 'thermal-3d', result: r, setup: input.setup, settings: Q.ext[T3D].settings, limits: {}, siblings: { heat: e } });
  const row = (m) => (r.summary.find((s) => s.metric === m) || {}).value, surf = {}; for (const f of r.fields.slice(1)) surf[f.body] = f.data;
  return { seconds: (Date.now() - t0) / 1000, verdict: { level: v.level, headline: v.headline, text: v.text, notes: v.notes }, validity: r.validity, range: fieldRange(vox.data), grid: gridText(vox.grid), brief: { hot: row('max_temp'), out: row('max_outer_surface_temp'), heat: row('total_heat'), vents: row('heat_through_vents') || 0, h: row('voxel_size') },
    estimate: e.summary.map((s) => ({ metric: s.metric, value: s.value })), surf, parts: parts.map((p) => skinTemps(vox, p)) };
}

/** messages: { id, op: 'build' | 'heat', ... } in, { id, ok, ... } or { id, progress } out */
export default function start(self) {
  self.onmessage = async (ev) => {
    const m = ev.data, send = (o) => self.postMessage({ id: m.id, ...o });
    try { send({ ok: true, out: m.op === 'parts' ? boardParts(m.P) : m.op === 'build' ? handleBuild(m) : await handleHeat(m, { progress: (p) => send({ progress: p }), signal: m.signal || { aborted: false } }) }); } catch (e) { send({ ok: false, error: String((e && e.message) || e) }); }
  };
}
