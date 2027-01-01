// usage: node scenes.mjs <out dir> <name> ...   writes <out>/<name>.json (raw, before packing) and prints a line per variant
import fs from 'node:fs';
import { open, board, add, analyse, ready, done } from './lib.mjs';
import { bare } from './boards.mjs';
import { RECIPES } from './recipes.mjs';
const [out, ...names] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b64 = (a) => a;
for (const n of names) {
  const R = RECIPES[n];
  if (!R) {
    console.log('no recipe', n);
    continue;
  }
  const t0 = Date.now(),
    page = await open({ w: 1200, h: 800 });
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 250);
  });
  await page.evaluate(() => {
    const V = window.__af.view,
      f = V.setOverlays;
    V.setOverlays = (l) => {
      window.__ovs = l;
      return f(l);
    };
  });
  await page.evaluate(
    (p) => {
      window.__af.commit(p);
    },
    bare(R.board || 1),
  );
  await page.waitForTimeout(400);
  await board(page, R.brief || 'compact enclosure for this board, 1.5 W');
  for (const d of [...(R.pkgs || []), n]) await add(page, d);
  const base = await page.evaluate(() => JSON.parse(JSON.stringify(window.__af.S.project)));
  const combos = R.options.reduce((a, o) => a.flatMap((c) => o.choices.map((ch) => [...c, ch])), [[]]);
  const res = {
    name: n,
    options: [...R.options, ...(R.split ? [{ key: 'part', label: R.splitLabel, choices: R.split }] : [])].map((o) => ({
      key: o.key,
      label: o.label,
      choices: o.choices.map((c) => ({ v: String(c.v), label: c.label })),
    })),
    variants: [],
  };
  for (const c of combos) {
    if (R.skip && R.skip(c.map((x) => x.v))) continue;
    const t = Date.now(),
      list = [
        ...(R.ops0 ? R.ops0(base) : []),
        ...(R.ops || []),
        ...(R.always || c.some((x) => x.s)
          ? [{ op: 'ext_set', id: 'xyz.mdhv.' + n, key: 'settings', value: Object.assign({}, R.s, ...c.map((x) => x.s || {})) }]
          : []),
        ...[...c].sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0)).flatMap((x) => (typeof x.ops === 'function' ? x.ops(base) : x.ops || [])),
        ...(R.last ? R.last(c.map((x) => x.v)) : []),
      ];
    const err = await page.evaluate(
      async ({ base, list }) => {
        const A = window.__af;
        try {
          let P = JSON.parse(JSON.stringify(base));
          const r = list.length ? A.applyOps(P, list, { actor: 'user' }) : { project: P, log: [] };
          window.__was = A.S.result;
          A.commit(r.project);
          return { log: r.log };
        } catch (e) {
          return { err: e.message };
        }
      },
      { base, list },
    );
    if (err.err) {
      console.log(n, c.map((x) => x.v).join('|'), 'OPS', err.err);
      continue;
    }
    await page.waitForFunction(() => window.__af.S.result !== window.__was, null, { timeout: 60000, polling: 100 }).catch(() => console.log('  (no rebuild)'));
    await ready(page);
    await page.waitForTimeout(150);
    if (R.before) for (const k of R.before) await analyse(page, k);
    if (R.kind) await analyse(page, R.kind);
    if (R.fullCard) {
      await page.evaluate(() => {
        window.__af.S.card = null;
        window.__af.runCard(true);
      });
      await page.waitForFunction(() => window.__af.S.card && window.__af.S.card.checks, null, { timeout: 60000 }).catch(() => console.log('no card'));
    }
    if (R.item) {
      const [e, it] = R.item,
        on = await page.evaluate((e) => {
          const A = window.__af;
          if ((A.S.project.extensions || []).some((x) => x.id === e && x.enabled)) return false;
          const m = A.ext.registry.get(e).manifest,
            P = JSON.parse(JSON.stringify(A.S.project));
          P.extensions = [...(P.extensions || []).filter((x) => x.id !== e), { id: e, enabled: true, name: m.name, version: m.version }];
          A.commit(P);
          return true;
        }, e);
      if (on) {
        await page.waitForTimeout(1500);
        await ready(page);
      }
      await page.evaluate(
        ([e, i]) => {
          const A = window.__af;
          A.analyze.state.result = null;
          A.analyze.select(e, i);
          A.analyze.run();
        },
        [e, it],
      );
      await page.waitForFunction(
        () => {
          const s = window.__af.analyze.state;
          return !s.running && (s.result || s.error);
        },
        null,
        { timeout: 560000, polling: 250 },
      );
    }
    for (const part of R.split || [null]) {
      const v = await page.evaluate(
        async ({ field, lines }) => {
          const { S, analyze } = window.__af,
            r = analyze.state.result,
            arr = (x) => Array.from(x);
          const bodies = S.result.bodies
            .filter((b) => !b.ghost)
            .map((b) => {
              const m = b.mesh || b.view,
                f = r && field && r.fields.find((x) => x.name === `${field}:${b.name}`);
              return {
                name: b.name,
                color: b.color,
                pos: arr(m.pos),
                idx: arr(m.idx),
                field: f ? arr(f.data) : null,
                per: (f && f.per) || 'vertex',
                unit: f && f.unit,
                flabel: f && (f.label || f.name),
              };
            });
          const st = window.__af.analyze.state;
          let card = null;
          try {
            if (S.card && S.card.checks)
              card = S.card.checks.map((x) => ({
                id: x.id,
                ext: x.ext || /part|plug|port|open/i.test(x.id + x.label),
                label: x.label,
                detail: x.detail,
                pass: x.pass,
              }));
            else
              card = (await window.__af.ext.resolver.checkRows(S.project, { build: S.result })).map((x) => ({
                id: x.id,
                ext: true,
                label: x.label,
                detail: x.detail,
                pass: x.pass,
              }));
          } catch (e) {
            card = String(e);
          }
          return {
            bodies,
            say: (document.querySelector('#an-verdict-text') || {}).textContent || st.error || null,
            level: (document.querySelector('#an-verdict') || { dataset: {} }).dataset.level,
            rows: r ? r.summary : null,
            warnings: r && r.warnings,
            fields: r && r.fields.map((f) => f.name + ' ' + f.kind),
            card,
            status: Object.fromEntries(Object.entries(S.result.status || {}).filter(([, s]) => s && s.ok === false)),
            feats: S.project.features.map((f) => [f.type, f.name]),
            lines: lines
              ? (window.__ovs || [])
                  .filter((o) => o.ov.lines)
                  .map((o) => ({
                    lines: o.ov.lines,
                    values: arr(o.ov.values || []),
                    positions: arr(o.ov.positions || []),
                    range: o.range,
                    unit: o.ov.unit,
                  }))[0] || null
              : null,
            flags: r && r.flags && r.flags.slice(0, 6).map((f) => ({ t: f.title || f.id, s: f.severity, m: f.margin })),
          };
        },
        { field: part ? part.field : typeof R.field === 'function' ? R.field(c.map((x) => x.v)) : R.field, lines: R.lines },
      );
      v.k = [...c.map((x) => String(x.v)), ...(part ? [part.v] : [])].join('|');
      v.log = err.log;
      res.variants.push(v);
      console.log(
        n,
        v.k,
        ((Date.now() - t) / 1000).toFixed(1) + 's',
        v.bodies
          .map(
            (b) =>
              `${b.name} ${b.idx.length / 3}t ${b.color}${b.field ? ` [${Math.min(...b.field).toPrecision(3)}..${Math.max(...b.field).toPrecision(3)} ${b.unit}]` : ''}`,
          )
          .join(', '),
        '|',
        (v.say || '').slice(0, 170),
        '|',
        Array.isArray(v.card)
          ? v.card
              .filter((x) => x.ext || !x.pass)
              .map((x) => (x.pass ? '+' : '-') + x.label + ': ' + x.detail)
              .join(' ; ')
              .slice(0, 420)
          : v.card,
        JSON.stringify(v.status),
        R.verbose ? JSON.stringify([v.fields, v.rows && v.rows.map((x) => [x.metric, +(+x.value).toPrecision(3), x.unit]), v.flags]).slice(0, 1800) : '',
        v.lines ? 'LINES ' + JSON.stringify(v.lines).slice(0, 200) : '',
      );
    }
  }
  fs.writeFileSync(`${out}/${n}.json`, JSON.stringify(res));
  console.log(n, 'done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await page.context().close();
}
await done();
