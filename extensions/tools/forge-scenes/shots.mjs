// usage: node shots.mjs <out dir> <name> ...   two pictures of the real app per package: <out dir>/<name>/desktop.png and phone.png
import fs from 'node:fs';
import { open, board, add, analyse, ready, done } from './lib.mjs';
import { bare } from './boards.mjs';
import { RECIPES } from './recipes.mjs';
const X = {
  // a, b: which choice of each option; da, db: how far the model is turned by dragging, in pixels
  'print-cost': { a: ['sleeve', 'standard'], b: ['clamshell', 'standard'] },
  'desk-stand': { chk: 'stand|feet|desk', a: ['tilt'], b: ['feet'], sel: /stand|feet/i, da: [-60, 0], db: [-60, -10] },
  'wall-mount': { chk: 'wall mount|screw head|keyhole|ear', a: ['keyhole'], b: ['round'], sel: /wall|ear/i, da: [0, 0], db: [0, 0] },
  'din-rail': { chk: 'rail', a: ['snap'], b: ['slide'], sel: /din|rail/i, da: [-150, 20], db: [-60, 0] },
  'strain-relief': { chk: 'cable|strain', a: ['5'], b: ['3'], sel: /strain|cable/i, da: [0, 0], db: [0, 0] },
  'battery-bay': { chk: 'cell|batter', a: ['aa2'], b: ['18650'], sel: /batter/i, da: [-150, 20], db: [-60, 0] },
  'thermal-estimate': { a: ['2', 'open'], b: ['4', 'shut'] },
  'thermal-3d': { a: ['2', 'open'], b: ['4', 'shut'] },
  structural: { a: ['-z', '2'], b: ['-y', '1'] },
  airflow: { a: ['+x'], b: ['+x'] },
  fatigue: { a: ['pla', '5000'], b: ['pla', '3500'] },
  'joint-creep': { a: ['asa', '25'], b: ['pla', '55'], db: null },
  modal: { a: [], b: [], da: [450, 0], db: [420, 0] },
  shock: { a: ['2', 'concrete'], same: true },
  'component-library': { a: ['usb-c'], b: ['none'], part: 'USB_C', chk: 'plug', da: [-110, 10], db: [-60, 0] },
  'style-lichen': { a: ['on', 'clamshell'], b: ['on', 'sleeve'] },
  'style-kiln': { a: ['on', 'clamshell'], b: ['on', 'sleeve'] },
  'style-workshop': { a: ['on', 'clamshell'], b: ['on', 'sleeve'] },
};
const [dir, ...names] = process.argv.slice(2);
for (const n of names) {
  const R = RECIPES[n],
    x = X[n],
    t0 = Date.now(),
    out = `${dir}/${n}`;
  fs.mkdirSync(out, { recursive: true });
  const page = await open({ w: 1440, h: 900, dpr: 1.5 });
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 250);
  });
  await page.evaluate(
    (p) => {
      window.__af.commit(p);
    },
    bare(R.board || 1),
  );
  await page.waitForTimeout(400);
  await board(page, R.brief || 'compact enclosure for this board, 1.5 W');
  await add(page, n);
  const base = await page.evaluate(() => JSON.parse(JSON.stringify(window.__af.S.project)));
  const put = async (pick) => {
    const c = R.options.map((o, i) => o.choices.find((ch) => String(ch.v) === pick[i]));
    const list = [
      ...(R.ops0 ? R.ops0(base) : []),
      ...(R.ops || []),
      ...(R.always || c.some((q) => q.s)
        ? [{ op: 'ext_set', id: 'xyz.mdhv.' + n, key: 'settings', value: Object.assign({}, R.s, ...c.map((q) => q.s || {})) }]
        : []),
      ...[...c].sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0)).flatMap((q) => (typeof q.ops === 'function' ? q.ops(base) : q.ops || [])),
      ...(R.last ? R.last(c.map((q) => q.v)) : []),
    ];
    await page.evaluate(
      ({ base, list }) => {
        const A = window.__af;
        const r = A.applyOps(JSON.parse(JSON.stringify(base)), list, { actor: 'user' });
        window.__was = A.S.result;
        A.commit(r.project);
      },
      { base, list },
    );
    await page.waitForFunction(() => window.__af.S.result !== window.__was, null, { timeout: 60000, polling: 100 }).catch(() => {});
    await ready(page);
    for (const k of R.before || []) await analyse(page, k);
    if (R.kind) await analyse(page, R.kind);
    if (R.item) {
      const [e, it] = R.item,
        on = await page.evaluate((e) => {
          const A = window.__af;
          if ((A.S.project.extensions || []).some((q) => q.id === e && q.enabled)) return false;
          const m = A.ext.registry.get(e).manifest,
            P = JSON.parse(JSON.stringify(A.S.project));
          P.extensions = [...(P.extensions || []).filter((q) => q.id !== e), { id: e, enabled: true, name: m.name, version: m.version }];
          A.commit(P);
          return true;
        }, e);
      if (on) {
        await page.waitForTimeout(1500);
        await ready(page);
      }
      await page.click('#t-an').catch(() => {});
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
    if (!R.kind && !R.item)
      await page.evaluate((re) => {
        const A = window.__af,
          f = re && A.S.project.features.find((q) => new RegExp(re, 'i').test(q.name + ' ' + (q.template || '')));
        if (f) {
          A.S.sel = f.id;
        }
        A.refreshSel();
      }, x.sel && x.sel.source);
    if (x.part)
      await page.evaluate((p) => {
        const el = [...document.querySelectorAll('*')].find((q) => !q.children.length && q.textContent.trim() === p);
        el && el.click();
      }, x.part);
    await page
      .waitForFunction(
        () => /ready/.test((document.querySelector('#kchip').parentElement || document.body).textContent) && !/building/.test(document.body.innerText),
        null,
        { timeout: 60000, polling: 300 },
      )
      .catch(() => console.log('  (still building)'));
    await page.waitForTimeout(500);
  };
  const tidy = () =>
    page.evaluate(() => {
      for (const b of document.querySelectorAll('button')) {
        const t = b.textContent.trim(),
          inOff = b.closest('#offbar,[id*=off]');
        if (b.offsetParent && t === 'OK') b.click();
        if (b.offsetParent && innerWidth > 900 && (b.getAttribute('aria-label') || b.title) === 'Check') b.click();
      }
      document.querySelectorAll('.rc-x').forEach((b) => b.click());
      window.__af.view.detachGizmo();
      document.querySelectorAll('body *').forEach((e) => {
        if (!e.children.length && /^Moves body/.test(e.textContent)) e.style.display = 'none';
      });
      [...document.querySelectorAll('button')]
        .filter((b) => b.offsetParent && b.textContent.trim() === '×' && /No AI key/.test(b.parentElement.textContent))
        .forEach((b) => b.click());
    });
  const turn = async (d) => {
    await page.evaluate(
      (k) => {
        window.__af.view.setView('iso');
        if (k) window.__af.view.zoomBy(k);
      },
      R.kind || R.item || page.viewportSize().width < 900 ? 0 : 1.25,
    );
    if (!d) return;
    await page.evaluate(() => 0);
    await page.waitForTimeout(400);
    if (d[0] || d[1]) {
      const v = page.viewportSize(),
        cx = v.width * (v.width > 900 ? 0.5 : 0.4),
        cy = v.height * 0.72;
      await page.mouse.move(cx, cy);
      await page.mouse.down({ button: 'left' });
      await page.mouse.move(cx + d[0] / 2, cy + d[1] / 2, { steps: 3 });
      await page.mouse.move(cx + d[0], cy + d[1], { steps: 3 });
      await page.mouse.up();
      await page.waitForTimeout(900);
    }
  };
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((q) => q.offsetParent && (q.getAttribute('aria-label') || q.title || '').startsWith('Select'));
    b && b.click();
  });
  await put(x.a);
  await tidy();
  await turn(x.da);
  await tidy();
  if (!R.kind && !R.item)
    await page.waitForFunction(() => !/checking/i.test(document.querySelector('#left').innerText), null, { timeout: 90000, polling: 300 }).catch(() => {});
  if (x.chk)
    await page.evaluate((re) => {
      const q = [...document.querySelectorAll('#left *')].filter((e) => !e.children.length && new RegExp(re, 'i').test(e.textContent)).pop();
      if (q) q.scrollIntoView({ block: 'center' });
      else console.log('no check');
    }, x.chk);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/desktop.png` });
  if (!x.same && String(x.a) !== String(x.b)) await put(x.b);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await tidy();
  await turn(x.db || [0, 0]);
  await tidy();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/phone.png` });
  console.log(n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await page.context().close();
}
await done();
