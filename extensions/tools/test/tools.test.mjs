import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import forge from '../formats/alloy-forge.mjs';
import { logoFaults, reviewListing, size } from '../ready.mjs';
import { colorFaults } from '../themes.mjs';
import { themeLogo } from '../theme-logo.mjs';
import { fill } from '../../../apps/asoc-com/src/store/fill.js';
import { readZip } from '../../sdk/validate.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'store-'));
const pack = (m, files = { 'main.js': '// data only' }) => { const d = tmp(); fs.writeFileSync(path.join(d, 'alloy-extension.json'), JSON.stringify(m)); for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(d, k), v); return d; };
const good = { id: 'com.example.a', name: 'A', version: '1.0.0', forgeApi: '^1.0', licence: 'MIT', description: 'x', main: 'main.js', permissions: [], contributes: { stylePacks: [{ id: 'a', label: 'A', words: ['a'], ai: 'a', set: { style: 'cell' } }] } };

test('a Forge package gets the integrity value its loader expects, and packs the same every time', () => {
  const d = pack(good), a = forge.pack(d);
  assert.deepEqual(forge.check(d), []);
  assert.ok(a.equals(forge.pack(d)));
  // The value Forge's own buildPackage gives for these files (packages/core/src/ext/loader.js in the Alloy repository).
  assert.equal(JSON.parse(readZip(a).get('alloy-extension.json')).integrity, FORGE_SAYS);
});
const FORGE_SAYS = 'sha256-c29aa51dd170d73976437ff9aa5d6302aac0aca615ff0ebcada489d9311b4d75';

test('a Forge package is refused for a missing file, an unknown permission and an undeclared one', () => {
  assert.match(forge.check(pack({ ...good, main: 'other.js' })).join(), /other\.js/);
  assert.match(forge.check(pack({ ...good, permissions: ['everything'] })).join(), /unknown permission/);
  assert.match(forge.check(pack({ ...good, contributes: { checks: [{ id: 'c' }] } })).join(), /needs the "checks" permission/);
});

test('logos: the template with its guides is refused, a theme’s drawn logo passes', () => {
  assert.match(logoFaults(path.join(here, '../templates/logo.svg')).join(), /guides/);
  const f = path.join(tmp(), 'logo.svg'), pond = JSON.parse(fs.readFileSync(path.join(root, 'themes/_sample/colours.json')));
  fs.writeFileSync(f, themeLogo(pond.colors)); assert.deepEqual(logoFaults(f), []);
  fs.writeFileSync(f, themeLogo(pond.colors).replace('</svg>', '<image href="https://x.y/a.png"/></svg>')); assert.equal(logoFaults(f).length, 2);
});

test('theme colors: Pond passes, and a faint text color is named', () => {
  const pond = JSON.parse(fs.readFileSync(path.join(root, 'themes/_sample/colours.json')));
  assert.deepEqual(colorFaults(pond), []);
  pond.colors.light.onSurface = '#CCCCCC'; assert.match(colorFaults(pond).join(), /light: onSurface on surface/);
});

test('a page is never ready without someone having looked, at this version', () => {
  const dir = path.join(root, 'extensions/clackpad/listing/send-to-obsidian'), facts = { version: '9.9.9', license: 'MIT', changelog: [], permissions: [] };
  const r = reviewListing({ dir, facts });
  assert.equal(r.ready, false);
  for (const id of ['E1', 'E10', 'A12', 'A6']) assert.ok(r.open.some((i) => i.id === id), id);
});

test('picture sizes are read from the file', () => {
  assert.deepEqual(size(path.join(root, 'extensions/clackpad/send-to-obsidian/icon.png')), [256, 256]);
  assert.equal(size(path.join(here, 'tools.test.mjs')), null);
});

test('the demonstration fills templates as Clackpad does', () => {
  const ctx = { config: { mode: 'new', tags: 'a', name: '{{date}} x' }, vars: { typed: 'hi {{date}}', date: '2026-01-31' } };
  const t = '{{#config.mode=new}}N{{#config.tags}}[{{config.tags}}]{{/config.tags}}{{/config.mode=new}}{{^config.mode=new}}O{{/config.mode=new}} {{typed}} {{config.name}}';
  assert.equal(fill(t, ctx), 'N[a] hi {{date}} 2026-01-31 x');
  assert.equal(fill(t, { ...ctx, config: { ...ctx.config, mode: 'one', tags: '' } }), 'O hi {{date}} 2026-01-31 x');
});
