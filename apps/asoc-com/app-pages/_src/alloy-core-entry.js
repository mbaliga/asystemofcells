// The heavy half of the Alloy page, run in a Worker: the live piece's core (Forge's generators and heat packages, unedited) and the Slicer's offline slicer.
import { build, tessellate, creases, boardParts, handleBuild, handleHeat } from './live/alloy-core.js';
import { slice, pack } from './alloy-slice.js';
const self = __host; let keep = null;
self.onmessage = async (ev) => {
  const m = ev.data, send = (o) => self.postMessage({ id: m.id, ...o });
  try {
    let out; if (m.op === 'parts') out = boardParts(m.P);
    else if (m.op === 'build') out = handleBuild(m);
    else if (m.op === 'heat') out = await handleHeat(m, { progress: (p) => send({ progress: p }), signal: { aborted: false } });
    else if (m.op === 'slice') { if (!keep || keep.key !== m.key) keep = { key: m.key, ps: build(m.P).bodies.get('Shell').ps }; out = pack(slice(keep.ps, m.cfg, m.only)); if (m.volume) { let v = 0; for (const p of keep.ps) { const a = p.v[0]; for (let i = 1; i + 1 < p.v.length; i++) { const b = p.v[i], c = p.v[i + 1]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } } out.volume = v / 6; } }
    send({ ok: true, out });
  } catch (e) { send({ ok: false, error: String((e && e.message) || e) }); }
};
