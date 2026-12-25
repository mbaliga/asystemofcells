#!/usr/bin/env node
// Logos: checks a master and exports what is needed from it. Run "pnpm install" first (it uses the site's own copy of sharp).
//   node extensions/tools/logo.mjs clackpad/raised-frets          writes logo@2x.png beside the master
//   node extensions/tools/logo.mjs clackpad/raised-frets --icon   also writes the 256 pixel icon.png into the package
//   node extensions/tools/logo.mjs themes/brine                   draws a theme's logo from its colors, then as above
//   node extensions/tools/logo.mjs --sheet out.png                every logo at 96, 64 and 32 pixels, on light and on dark
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { logoFaults } from './ready.mjs';
import { themeLogo } from './theme-logo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const astro = createRequire(path.join(root, 'apps/asoc-com/package.json')).resolve('astro/package.json');
const sharp = createRequire(fs.realpathSync(astro))('sharp');
const args = process.argv.slice(2);

const listings = () => {
  const out = [];
  for (const app of fs.readdirSync(path.join(root, 'extensions'))) {
    const d = path.join(root, 'extensions', app, 'listing');
    if (fs.existsSync(d)) for (const n of fs.readdirSync(d)) if (fs.existsSync(path.join(d, n, 'logo.svg'))) out.push(path.join(d, n, 'logo.svg'));
  }
  const t = path.join(root, 'themes');
  if (fs.existsSync(t)) for (const n of fs.readdirSync(t)) if (fs.existsSync(path.join(t, n, 'logo.svg'))) out.push(path.join(t, n, 'logo.svg'));
  return out;
};

if (args[0] === '--sheet') {
  const files = listings(), sizes = [96, 64, 32], cw = 120, w = Math.max(1, files.length) * cw, band = 270, layers = [];
  for (const [row, bg] of ['#FFFFFF', '#101014'].entries()) {
    layers.push({ input: { create: { width: w, height: band, channels: 3, background: bg } }, left: 0, top: row * band });
    for (const [i, f] of files.entries()) { let y = row * band + 18; for (const s of sizes) { layers.push({ input: await sharp(f, { density: 300 }).resize(s, s).png().toBuffer(), left: i * cw + Math.round((cw - s) / 2), top: y }); y += s + 20; } }
  }
  await sharp({ create: { width: w, height: band * 2, channels: 3, background: '#FFFFFF' } }).composite(layers).png().toFile(args[1] || 'logos.png');
  console.log(`${files.length} logos, left to right:\n${files.map((f) => path.relative(root, path.dirname(f))).join('\n')}`);
  process.exit(0);
}

const name = args.find((a) => !a.startsWith('--'));
if (!name) { console.error('usage: logo.mjs <app/extension | themes/name> [--icon]   or   logo.mjs --sheet out.png'); process.exit(2); }
const [app, item] = name.split('/');
const theme = app === 'themes', dir = theme ? path.join(root, 'themes', item) : path.join(root, 'extensions', app, 'listing', item), svg = path.join(dir, 'logo.svg');
if (theme) fs.writeFileSync(svg, themeLogo(JSON.parse(fs.readFileSync(path.join(dir, 'colours.json'), 'utf8')).colors));
const faults = logoFaults(svg);
if (faults.length) { for (const f of faults) console.error(`  - ${name}: ${f}`); process.exit(1); }
await sharp(svg, { density: 300 }).resize(1100, 1100).png({ compressionLevel: 9 }).toFile(path.join(dir, 'logo@2x.png'));
if (args.includes('--icon') && !theme) {
  const to = path.join(root, 'extensions', app, item, 'icon.png');
  await sharp(svg, { density: 300 }).resize(256, 256).png({ palette: true, compressionLevel: 9 }).toFile(to);
  const n = fs.statSync(to).size; if (n > 64 * 1024) { console.error(`icon.png is ${n} bytes. Clackpad takes at most 65536`); process.exit(1); }
  console.log(`${path.relative(root, to)}  ${n} bytes. The package has changed, so give it a new version number`);
}
console.log(`${name}: ok`);
