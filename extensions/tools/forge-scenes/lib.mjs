// Opens the built Alloy Forge in a browser, puts a board in, adds a package and runs an analysis.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire((process.env.PLAYWRIGHT || execSync('npm root -g', { encoding: 'utf8' }).trim()) + '/')('playwright');
export const ALLOY = process.env.ALLOY_REPO || path.resolve(import.meta.dirname, '../../../../alloy');
const dist = path.join(ALLOY, 'forge/dist');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.alloyext': 'application/zip',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.css': 'text/css',
};
export const srv = http
  .createServer((q, s) => {
    const f = path.join(dist, q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(dist) || !fs.existsSync(f)) {
      s.writeHead(404);
      return s.end();
    }
    s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(s);
  })
  .listen(0);
export const url = `http://localhost:${srv.address().port}/`;
export const browser = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
export async function open({ w = 1440, h = 900, dpr = 1, touch = false, start = 'box' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, colorScheme: 'dark' });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('alloy.an.settings', '1');
    } catch (_) {}
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(url + 'index.html?start=' + start);
  await page.waitForFunction(() => window.__af && window.__af.S.result && !window.__af.S.busy, null, { timeout: 60000 });
  return page;
}
export const ready = (page) => page.waitForFunction(() => window.__af.S.result && !window.__af.S.busy, null, { timeout: 120000, polling: 200 });
export async function board(page, text = 'compact enclosure for this board, 1.5 W') {
  await page.fill('#ask', text);
  await page.evaluate(() => document.querySelector('#ask').dispatchEvent(new Event('input', { bubbles: true })));
  await page.click('#send');
  await page.waitForFunction(() => window.__af.S.result?.bodies?.length >= 2 && window.__af.S.project.features.some((f) => f.type === 'enclosure'), null, {
    timeout: 120000,
  });
  await page.waitForTimeout(800);
  await ready(page);
}
export const add = (page, dir) =>
  page.evaluate(async (n) => {
    const r = await fetch(`ext-samples/${n}.alloyext`);
    const x = await window.__af.ext.registry.install(new Uint8Array(await r.arrayBuffer()));
    return x && x.id;
  }, dir);
export async function analyse(page, kind) {
  await page.evaluate((k) => window.__af.openAnalysis(k, { run: true }), kind);
  await page.waitForFunction(() => !!document.querySelector('#an-result #an-verdict') || !!document.querySelector('#an-error'), null, {
    timeout: 560000,
    polling: 250,
  });
}
export const done = async () => {
  await browser.close();
  srv.close();
};
export async function load(page, P) {
  await page.evaluate((p) => {
    window.__af.commit(p);
  }, P);
  await page.waitForTimeout(600);
  await ready(page);
  await page.waitForTimeout(300);
}
export const ops = async (page, list) => {
  await page.evaluate((o) => {
    const A = window.__af;
    const r = A.applyOps(A.S.project, o, { actor: 'user' });
    A.commit(r.project);
  }, list);
  await page.waitForTimeout(500);
  await ready(page);
  await page.waitForTimeout(300);
};
