// usage: node pack.mjs <raw dir> <listing dir> <name> ...   packs what scenes.mjs recorded into <listing dir>/<name>/scene.bin
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { SAY } from './say.mjs';
export function pack(raw, how = {}) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const v of raw.variants)
    for (const b of v.bodies)
      for (let i = 0; i < b.pos.length; i++) {
        lo[i % 3] = Math.min(lo[i % 3], b.pos[i]);
        hi[i % 3] = Math.max(hi[i % 3], b.pos[i]);
      }
  const chunks = [];
  let at = 0;
  const put = (a) => {
    const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
      o = at;
    chunks.push(b);
    at += b.length;
    if (at % 4) {
      const z = 4 - (at % 4);
      chunks.push(Buffer.alloc(z));
      at += z;
    }
    return o;
  };
  const meshes = [],
    seen = new Map(),
    q = (p) => Uint16Array.from(p, (v, i) => Math.round(Math.min(1, Math.max(0, (v - lo[i % 3]) / (hi[i % 3] - lo[i % 3]))) * 65535));
  const all = raw.variants.flatMap((v) => v.bodies.flatMap((b) => b.field || [])),
    range = how.range || (all.length ? [all.reduce((a, b) => Math.min(a, b), Infinity), all.reduce((a, b) => Math.max(a, b), -Infinity)] : null);
  const fmap = how.map || ((x) => x),
    [a, b] = (range || [0, 1]).map(fmap);
  const variants = raw.variants.map((v) => {
    const s = how.say ? how.say(v, raw) : {};
    const o = {
      k: v.k,
      say: s.say ?? undefined,
      rows: s.rows,
      bodies: v.bodies.map((bd) => {
        const h = crypto
          .createHash('sha1')
          .update(JSON.stringify([bd.pos, bd.idx]))
          .digest('hex');
        if (!seen.has(h)) {
          const nv = bd.pos.length / 3;
          seen.set(h, meshes.length);
          meshes.push({ nv, nt: bd.idx.length / 3, p: put(q(bd.pos)), i: put(nv > 65535 ? Uint32Array.from(bd.idx) : Uint16Array.from(bd.idx)) });
        }
        const r = { name: bd.name, color: (how.color && how.color(bd, v)) || bd.color, m: seen.get(h) };
        if (bd.field) {
          const f = Uint8Array.from(bd.field, (x) => Math.round(255 * Math.min(1, Math.max(0, (fmap(x) - a) / (b - a)))));
          r.f = { o: put(f), n: f.length, per: bd.per === 'triangle' ? 't' : 'v' };
        }
        return r;
      }),
    };
    if (how.mark) {
      const [text, high] = how.mark,
        all = v.bodies.flatMap((b) => (b.field ? b.field.map((x, i) => [high ? -x : x, b, i]) : [])).reduce((a, c) => (c[0] < a[0] ? c : a));
      o.mark = { text, at: all[1].pos.slice(all[2] * 3, all[2] * 3 + 3).map((x) => +x.toFixed(1)) };
    }
    const L = v.lines;
    if (how.paths && L) {
      const at = Object.values(L.lines),
        pos = [],
        val = [],
        runs = [],
        B = { lo: lo.map((x) => x - how.around), hi: hi.map((x) => x + how.around) };
      for (let i = 0; i < at.length; i++) {
        let start = pos.length / 3;
        const end = () => {
          const n = pos.length / 3 - start;
          if (n > 1) runs.push([start, n]);
          start = pos.length / 3;
        };
        for (let j = at[i]; j < (at[i + 1] ?? L.positions.length / 3); j++) {
          const p = L.positions.slice(j * 3, j * 3 + 3);
          if (p.some((x, k) => x < B.lo[k] || x > B.hi[k])) {
            end();
            continue;
          }
          if (pos.length / 3 > start) {
            const l = pos.slice(-3),
              d = Math.hypot(...p.map((x, k) => x - l[k]));
            if (d < 0.5) continue;
          }
          pos.push(...p);
          val.push(L.values[j]);
        }
        end();
      }
      o.paths = {
        o: put(Uint16Array.from(pos, (x, i) => Math.round((65535 * (x - B.lo[i % 3])) / (B.hi[i % 3] - B.lo[i % 3])))),
        v: put(Uint8Array.from(val, (x) => Math.round(255 * Math.min(1, x / how.fast)))),
        n: val.length,
        box: B,
        runs,
      };
    }
    return o;
  });
  const head = {
    v: 1,
    box: { lo, hi },
    options: how.labels ? raw.options.map((o) => ({ ...o, choices: o.choices.map((c) => ({ ...c, label: how.labels[c.v] || c.label })) })) : raw.options,
    scale: (range || how.paths) && how.scale ? { ...how.scale(range) } : undefined,
    meshes,
    variants,
  };
  let j = Buffer.from(JSON.stringify(head));
  if ((4 + j.length) % 4) j = Buffer.concat([j, Buffer.alloc(4 - ((4 + j.length) % 4), 32)]);
  const n = Buffer.alloc(4);
  n.writeUInt32LE(j.length);
  return zlib.gzipSync(Buffer.concat([n, j, ...chunks]), { level: 9 });
}
if (process.argv[2]) {
  const [, , src, dir, ...names] = process.argv;
  for (const n of names) {
    const raw = JSON.parse(fs.readFileSync(`${src}/${n}.json`)),
      b = pack(raw, SAY[n]);
    fs.mkdirSync(`${dir}/${n}`, { recursive: true });
    fs.writeFileSync(`${dir}/${n}/scene.bin`, b);
    console.log(n, Math.round(b.length / 1024) + ' KB', raw.variants.length, 'variants');
  }
}
