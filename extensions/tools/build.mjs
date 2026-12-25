#!/usr/bin/env node
// Check every extension folder of an app, pack it deterministically into dist/ and write the app's store data.
//   node extensions/tools/build.mjs [app ...]            write dist/, store.json and, for an app that reads one, index.json
//   node extensions/tools/build.mjs [app ...] --check    change nothing; exit 1 if anything is out of date
// Without a name it does every folder here that holds a catalog.json. What differs between apps (the file format, the rules, the
// permissions) is in formats/<app>.mjs. The words and pictures of an extension's page are in <app>/listing/, outside the package.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reviewListing } from './ready.mjs';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const home = path.resolve(toolsDir, '..');
const args = process.argv.slice(2);
const check = args.includes('--check');
const named = args.filter((a) => !a.startsWith('--'));
const apps = named.length ? named : fs.readdirSync(home).filter((d) => fs.existsSync(path.join(home, d, 'catalog.json')));
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };

const changelog = (t) => t.split(/^## /m).slice(1).map((block) => {
  const [head, ...rest] = block.split('\n');
  return { version: head.trim(), notes: rest.map((l) => l.replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean) };
});

/** What is live now, so a published version can never quietly change its bytes. Null where main can't be read. */
function published(app) {
  try {
    const t = execFileSync('git', ['show', `origin/main:extensions/${app}/store.json`], { cwd: home, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64e6 });
    return new Map(JSON.parse(t).extensions.map((e) => [`${e.id}@${e.version}`, e.sha256]));
  } catch { return null; }
}

async function build(app) {
  const root = path.join(home, app);
  if (!fs.existsSync(path.join(root, 'catalog.json'))) return [`no catalog.json in ${root}`];
  const src = json(path.join(root, 'catalog.json'));
  const format = (await import(pathToFileURL(path.join(toolsDir, 'formats', `${src.format || app}.mjs`)).href)).default;
  const table = json(path.join(toolsDir, format.permissions)).permissions;
  const describe = (id) => {
    const wild = id.includes(':') ? id.slice(0, id.indexOf(':') + 1) + '*' : null;
    const hit = table.find((p) => p.match === id), any = wild && table.find((p) => p.match === wild);
    if (hit) return { id, label: hit.label, risk: hit.risk, summary: hit.summary };
    if (any) return { id, label: `Talk to ${id.slice(id.indexOf(':') + 1)}`, risk: any.risk, summary: any.summary };
    return null;
  };
  const problems = [], items = [], slugs = new Set(), wanted = new Set(), live = published(app);

  for (const e of src.extensions) {
    const dir = path.join(root, e.dir), slug = e.slug || e.dir, no = (m) => problems.push(`${app}/${e.dir}: ${m}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) no(`"${slug}" can't be used in an address: lower case, digits and dashes only`);
    if (slugs.has(slug)) no(`"${slug}" is used twice`);
    slugs.add(slug);
    const errs = format.check(dir);
    if (errs.length) { no(errs.join('; ')); continue; }
    const m = json(path.join(dir, format.manifest)), f = format.facts(m);
    const buf = format.pack(dir), sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    for (const p of await format.checkPacked(buf)) no(`the packed file does not pass: ${p}`);
    if (live?.has(`${f.id}@${f.version}`) && live.get(`${f.id}@${f.version}`) !== sha256) no(`version ${f.version} is already published with other contents. Give this one a new version number`);
    if (!format.categories.includes(e.category)) no(`catalog.json needs "category", one of ${format.categories.join(', ')}`);
    const permissions = f.permissions.map((p) => { const d = describe(p); if (!d) no(`permission "${p}" has no plain words in ${format.permissions}`); return d; }).filter(Boolean);
    const log = changelog(text(path.join(dir, 'CHANGELOG.md')) || text(path.join(root, 'listing', e.dir, 'CHANGELOG.md')));

    const file = `${f.id}-${f.version}${format.ext}`, target = path.join(root, 'dist', file);
    wanted.add(file);
    if (!check) { fs.mkdirSync(path.join(root, 'dist'), { recursive: true }); fs.writeFileSync(target, buf); }
    else if (!fs.existsSync(target) || !fs.readFileSync(target).equals(buf)) no(`dist/${file} is out of date`);

    const review = reviewListing({ dir: path.join(root, 'listing', e.dir), facts: { ...f, changelog: log, permissions }, iconFile: f.icon && path.join(dir, f.icon) });
    items.push({ m, e, f, slug, sha256, size: buf.length, log, permissions, review, url: `${src.base}/dist/${file}`, icon: f.icon ? `${src.base}/${e.dir}/${f.icon}` : null, dir });
    console.log(`${app}/${e.dir}: ${file}  ${buf.length} bytes  page ${!review.exists ? 'not started' : review.ready ? 'ready' : `not ready, ${review.open.length} open`}`);
  }
  if (problems.length) return problems;
  items.sort((a, b) => a.f.id.localeCompare(b.f.id));

  const store = {
    schema: 'asoc-extension-store/1', app: src.app, name: src.name,
    extensions: items.map(({ e, f, slug, sha256, size, log, permissions, review, url, icon, dir }) => ({
      id: f.id, slug, name: f.name, version: f.version, author: f.author, summary: e.summary || f.summary,
      category: e.category, tags: e.tags || [], status: e.status, noncommercial: !!e.noncommercial, free: e.free !== false, license: f.license,
      minAppVersionCode: f.minAppVersionCode, requires: f.requires, homepage: f.homepage || src.source || null,
      permissions, icon,
      // The page is built once it is started. The store links to it, and search engines may list it, once it is ready.
      page: review.exists ? { dir: e.dir, ready: review.ready } : null,
      readme: text(path.join(dir, 'README.md')).slice(0, 8000), changelog: log, package: url, size, sha256,
    })),
  };
  const outputs = { 'store.json': store };
  if (format.index) outputs['index.json'] = format.index({ name: src.name, items });
  for (const [name, value] of Object.entries(outputs)) {
    const p = path.join(root, name);
    // keep the old date while nothing in the list changed, so rebuilding is idempotent
    let updated = src.updated;
    try { const old = json(p); if (JSON.stringify(old.extensions) === JSON.stringify(value.extensions)) updated = old.updated; } catch { /* first build */ }
    const { extensions, updated: _, ...head } = value;
    const out = JSON.stringify({ ...head, updated, extensions }, null, 2) + '\n';
    if (!check) fs.writeFileSync(p, out);
    else if (text(p) !== out) problems.push(`${app}/${name} is out of date`);
  }
  if (check && fs.existsSync(path.join(root, 'dist'))) for (const f of fs.readdirSync(path.join(root, 'dist'))) if (!wanted.has(f) && !(live && [...live.keys()].some((k) => f.startsWith(k.replace('@', '-'))))) console.log(`  note: ${app}/dist/${f} is not in the list`);
  return problems;
}

let bad = 0;
for (const app of apps) for (const p of await build(app)) { bad++; console.error(`  - ${p}`); }
if (bad) { if (check) console.error(`Run: node extensions/tools/build.mjs ${named.join(' ')}`); process.exit(1); }
console.log(check ? `OK  ${apps.join(', ')}` : `wrote ${apps.join(', ')}`);
