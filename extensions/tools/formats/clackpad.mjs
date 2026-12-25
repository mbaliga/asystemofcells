// Clackpad packages: a .cpx, which is a zip with extension.json at its root. The rules are the SDK's, vendored in ../../sdk.
// The SDK is found in $CLACKPAD_SDK, ./sdk, or ../clackpad/extensions-sdk (inside the Clackpad repo).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sdk = [process.env.CLACKPAD_SDK, path.join(root, 'sdk'), path.join(root, '..', 'clackpad', 'extensions-sdk')]
  .filter(Boolean).find((d) => fs.existsSync(path.join(d, 'validate.mjs')) && fs.existsSync(path.join(d, 'pack.mjs')));
if (!sdk) throw new Error('Clackpad SDK not found: set CLACKPAD_SDK or vendor it into extensions/sdk');
const { validatePath } = await import(pathToFileURL(path.join(sdk, 'validate.mjs')).href);
const { zipFolder } = await import(pathToFileURL(path.join(sdk, 'pack.mjs')).href);

export default {
  ext: '.cpx',
  manifest: 'extension.json',
  permissions: 'permissions.json',
  categories: ['typing', 'writing', 'productivity', 'appearance', 'accessibility', 'developer'],
  check: (dir) => validatePath(dir),
  pack: (dir) => zipFolder(dir),
  checkPacked(buf) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cpx-build-'));
    try { fs.writeFileSync(path.join(d, 'x.cpx'), buf); return validatePath(path.join(d, 'x.cpx')); } finally { fs.rmSync(d, { recursive: true }); }
  },
  facts: (m) => ({
    id: m.id, name: m.name, version: m.version, author: m.author, summary: m.description, license: m.license || null,
    homepage: m.homepage || null, permissions: m.permissions || [], icon: m.icon || null, minAppVersionCode: m.minClackpad,
    requires: `Clackpad build ${m.minClackpad} or newer`,
  }),
  // What the app itself downloads. Its shape belongs to the app: change it only with the reader in the Clackpad repository.
  index: ({ name, updated, items }) => ({
    schema: 'clackpad-catalog/1', name, updated,
    extensions: items.map(({ m, e, f, url, icon, size, sha256 }) => ({
      id: m.id, name: m.name, version: m.version, author: m.author, description: m.description,
      permissions: m.permissions || [], package: url, sha256,
      homepage: m.homepage, status: e.status, noncommercial: e.noncommercial, minClackpad: m.minClackpad,
      // Optional listing fields (the app ignores any it does not know): category, up to 5 short tags, package size, icon URL.
      category: e.category, tags: (e.tags || []).slice(0, 5), size, icon: f.icon ? icon : undefined,
    })),
  }),
};
