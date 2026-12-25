#!/usr/bin/env node
// Draws card.png, the 1200 by 630 picture a link shows when someone shares it: the ground, the logo, the headline and the app.
//   node extensions/tools/cards.mjs clackpad/raised-frets     or     node extensions/tools/cards.mjs themes/brine
// Needs Playwright with Chromium. Set PLAYWRIGHT to the folder that holds node_modules/playwright if it is not installed globally.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { chromium } = createRequire((process.env.PLAYWRIGHT || execSync('npm root -g', { encoding: 'utf8' }).trim()) + '/')('playwright');
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const names = process.argv.slice(2);
if (!names.length) { console.error('usage: cards.mjs <app/extension | themes/name> ...'); process.exit(2); }

const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 1200, height: 630 } });
const font = fs.readFileSync(path.join(root, 'apps/asoc-com/public/kit/Archivo.woff2')).toString('base64');
for (const n of names) {
  const [app, item] = n.split('/'), theme = app === 'themes', dir = theme ? path.join(root, 'themes', item) : path.join(root, 'extensions', app, 'listing', item);
  const p = json(path.join(dir, 'page.json')); let c = p.colors, under;
  if (theme) { const t = json(path.join(dir, 'colours.json')), m = t.colors[p.opens === 'light' ? 'light' : 'dark']; c = { ground: p.opens === 'light' ? m.surfaceVariant : m.background, ink: m.onBackground }; under = `${t.name}, a theme for every app`; }
  else { const s = json(path.join(root, 'extensions', app, 'store.json')); under = `${s.extensions.find((e) => e.page?.dir === item)?.name || item} for ${s.app.name}`; }
  const logo = fs.readFileSync(path.join(dir, 'logo.svg')).toString('base64');
  await page.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:300 900;font-stretch:62% 125%}
    body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:72px;background:${c.ground};color:${c.ink};font-family:Archivo;display:grid;grid-template-columns:1fr 300px;gap:60px;align-items:center}
    h1{font-size:84px;line-height:1;font-weight:600;font-stretch:108%;margin:0;text-wrap:balance}p{font-size:32px;font-weight:500;margin:36px 0 0}img{width:300px}</style>
    <div><h1>${esc(p.headline)}</h1><p>${esc(under)}</p></div><img src="data:image/svg+xml;base64,${logo}">`);
  await page.evaluate(() => document.fonts.ready);
  if (await page.evaluate(() => document.documentElement.scrollHeight > 630)) { console.error(`${n}: the headline is too long for the card`); process.exitCode = 1; }
  await page.screenshot({ path: path.join(dir, 'card.png') });
  console.log(`${n}: card.png`);
}
await b.close();
