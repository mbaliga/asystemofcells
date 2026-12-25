#!/usr/bin/env node
// Checks every theme in themes/ and writes themes/store.json, which the theme pages are built from.
//   node extensions/tools/themes.mjs            write
//   node extensions/tools/themes.mjs --check    change nothing; exit 1 if store.json is out of date or a theme is wrong
// themes/<name>/ holds colours.json (the shared color file), theme.json (what it is, and its file for each app), files/, page.json,
// logo.svg, CHANGELOG.md and review.json. A folder whose name starts with "_" is a sample and is never listed.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { contrast, isHex } from './color.mjs';
import { reviewTheme } from './ready.mjs';

export const KEYS = ['primary', 'secondary', 'tertiary', 'background', 'surface', 'surfaceVariant', 'onBackground', 'onSurface'];
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'themes');
const check = process.argv.includes('--check');
const samples = process.argv.includes('--samples'); // lists _sample too, to look at the template. Never commit that store.json
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

/** What makes these colors hard to read, as sentences. Text 4.5 to 1, accents and lines 3 to 1. */
export function colorFaults(t) {
  const out = [];
  if (t.version !== 1) out.push('"version" must be 1');
  for (const mode of ['light', 'dark']) {
    const c = t.colors?.[mode] || {}, bad = KEYS.filter((k) => !isHex(c[k]));
    if (bad.length) { out.push(`${mode}: ${bad.join(', ')} must be colors like #RRGGBB`); continue; }
    const need = (a, b, min) => { const r = contrast(c[a], c[b]); if (r < min) out.push(`${mode}: ${a} on ${b} is ${r.toFixed(2)} to 1 and needs ${min}`); };
    need('onBackground', 'background', 4.5); need('onSurface', 'surface', 4.5); need('onSurface', 'surfaceVariant', 4.5);
    for (const a of ['primary', 'secondary', 'tertiary']) for (const g of ['background', 'surface']) need(a, g, 3);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const base = 'https://raw.githubusercontent.com/mbaliga/asystemofcells/main/themes';
  let live = null;
  try { live = new Map(JSON.parse(execFileSync('git', ['show', 'origin/main:themes/store.json'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).themes.map((t) => [`${t.slug}@${t.version}`, JSON.stringify(t.files.map((f) => [f.file, f.sha256]))])); } catch { /* nothing published yet */ }

  const problems = [], themes = [];
  for (const slug of fs.readdirSync(root).filter((d) => (samples ? !d.startsWith('.') : !/^[_.]/.test(d)) && fs.existsSync(path.join(root, d, 'theme.json'))).sort()) {
    const dir = path.join(root, slug), no = (m) => problems.push(`themes/${slug}: ${m}`);
    const t = json(path.join(dir, 'theme.json')), colors = json(path.join(dir, 'colours.json'));
    if (colors.name !== t.name) no('the name in colours.json and theme.json differ');
    const faults = colorFaults(colors); for (const f of faults) no(f);
    const files = (t.files || []).map((f) => {
      const p = path.join(dir, 'files', f.file); if (!fs.existsSync(p)) { no(`files/${f.file} is missing`); return null; }
      if (!['released', 'waiting'].includes(f.state)) no(`${f.file}: "state" is released or waiting, for the app that reads it`);
      const b = fs.readFileSync(p); return { app: f.app, file: f.file, mode: f.mode || null, state: f.state, url: `${base}/${slug}/files/${f.file}`, size: b.length, sha256: sha(b) };
    }).filter(Boolean);
    const text = fs.existsSync(path.join(dir, 'CHANGELOG.md')) ? fs.readFileSync(path.join(dir, 'CHANGELOG.md'), 'utf8') : '';
    const changelog = text.split(/^## /m).slice(1).map((b) => { const [h, ...r] = b.split('\n'); return { version: h.trim(), notes: r.map((l) => l.replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean) }; });
    const was = live?.get(`${slug}@${t.version}`); if (was && was !== JSON.stringify(files.map((f) => [f.file, f.sha256]))) no(`version ${t.version} is already published with other files. Give this one a new version number`);
    const facts = { slug, name: t.name, version: t.version, author: t.author, summary: t.summary, license: t.license, colors: colors.colors, files, changelog };
    const r = reviewTheme({ dir, facts, faults });
    themes.push({ ...facts, faults, page: r.exists ? { ready: r.ready } : null });
    console.log(`themes/${slug}: ${files.length} files  page ${!r.exists ? 'not started' : r.ready ? 'ready' : `not ready, ${r.open.length} open`}`);
  }
  const out = JSON.stringify({ schema: 'asoc-theme-store/1', themes }, null, 2) + '\n', p = path.join(root, 'store.json');
  if (!problems.length) { if (!check) fs.writeFileSync(p, out); else if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== out) problems.push('themes/store.json is out of date. Run: node extensions/tools/themes.mjs'); }
  if (problems.length) { for (const m of problems) console.error(`  - ${m}`); process.exit(1); }
  console.log(`${check ? 'OK' : 'wrote'}  ${themes.length} themes`);
}
