// Alloy Forge packages: a .alloyext, which is a zip with alloy-extension.json and one main.js.
// Forge's own loader is the authority (packages/core/src/ext in the Alloy repository). Its `integrity` value is worked out here in
// the same way, so a file packed here opens there. Point $ALLOY_REPO at a checkout to run the real loader over every package too.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { buildZip, sortEntries } from '../../sdk/zip-core.mjs';

const MANIFEST = 'alloy-extension.json';
const LIMITS = { files: 256, fileBytes: 12 * 1024 * 1024, totalBytes: 32 * 1024 * 1024, packageBytes: 24 * 1024 * 1024 };
const PERMISSIONS = new Set(['doc.read', 'doc.ops', 'geometry.read', 'checks', 'agent.tools', 'loop', 'storage', 'ui.pane', 'scene.overlay', 'compute.gpu', 'compute.remote']);
const NEEDS = { templates: 'doc.ops', checks: 'checks', analyses: 'doc.read', exporters: 'geometry.read', importers: 'doc.ops', libraries: 'doc.ops', agentTools: 'agent.tools', loopSteps: 'loop', panes: 'ui.pane', overlays: 'scene.overlay' };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);

function read(dir) {
  const files = new Map();
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name);
      if (e.name.startsWith('.')) continue;
      if (e.isSymbolicLink()) throw new Error(`${e.name} is a symbolic link`);
      if (e.isDirectory()) walk(f); else files.set(path.relative(dir, f).split(path.sep).join('/'), fs.readFileSync(f));
    }
  })(dir);
  return files;
}

export function integrity(files, manifest) {
  const { integrity: _, ...rest } = manifest;
  const all = new Map(files).set(MANIFEST, Buffer.from(JSON.stringify(canon(rest))));
  return 'sha256-' + sha([...all.keys()].sort().map((p) => `${p}\0${sha(all.get(p))}\n`).join(''));
}

export default {
  ext: '.alloyext',
  manifest: MANIFEST,
  permissions: 'permissions-alloy-forge.json',
  categories: ['analysis', 'mounts', 'parts', 'appearance', 'import and export', 'developer'],
  check(dir) {
    const out = [];
    let files, m;
    try { files = read(dir); } catch (e) { return [e.message]; }
    try { m = JSON.parse(files.get(MANIFEST)); } catch { return [`${MANIFEST} is missing or not valid JSON`]; }
    for (const k of ['id', 'name', 'version', 'forgeApi', 'licence', 'main', 'description']) if (typeof m[k] !== 'string' || !m[k].trim()) out.push(`${k} is required`);
    if (!/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/.test(m.id || '')) out.push('id must be written like com.example.spacer');
    if (!/^\d+\.\d+\.\d+$/.test(m.version || '')) out.push('version must be three numbers');
    if (m.main && !files.has(m.main)) out.push(`${m.main} is named as main and is not in the folder`);
    if (!Array.isArray(m.permissions)) out.push('permissions must be a list, empty if there are none');
    else {
      for (const p of m.permissions) if (!PERMISSIONS.has(p) && !/^network:[a-z0-9.-]+$/.test(p)) out.push(`unknown permission "${p}"`);
      for (const [k, need] of Object.entries(NEEDS)) if (m.contributes?.[k]?.length && !m.permissions.includes(need)) out.push(`contributes.${k} needs the "${need}" permission`);
    }
    if (!m.contributes || !Object.keys(m.contributes).length) out.push('contributes is empty');
    if (files.size > LIMITS.files) out.push(`more than ${LIMITS.files} files`);
    let total = 0;
    for (const [n, d] of files) { total += d.length; if (d.length > LIMITS.fileBytes) out.push(`${n} is larger than 12 MB`); }
    if (total > LIMITS.totalBytes) out.push('unpacks to more than 32 MB');
    return out;
  },
  pack(dir) {
    const files = read(dir), m = JSON.parse(files.get(MANIFEST));
    const { integrity: _, ...rest } = m;
    files.set(MANIFEST, Buffer.from(JSON.stringify({ ...rest, integrity: integrity(files, m) }, null, 2)));
    return Buffer.from(buildZip(sortEntries([...files].map(([name, data]) => ({ name, data }))), (d) => zlib.deflateRawSync(d, { level: 9 })));
  },
  async checkPacked(buf) {
    if (buf.length > LIMITS.packageBytes) return ['package is larger than 24 MB'];
    if (!process.env.ALLOY_REPO) return [];
    const { loadPackage } = await import(pathToFileURL(path.join(process.env.ALLOY_REPO, 'packages/core/src/ext/loader.js')).href);
    try { await loadPackage(new Uint8Array(buf)); return []; } catch (e) { return [e.message]; }
  },
  facts: (m) => ({
    id: m.id, name: m.name, version: m.version, author: m.author || null, summary: m.description, license: m.licence,
    homepage: m.homepage || null, permissions: m.permissions, icon: null, requires: `Alloy Forge with extension API ${m.forgeApi}`,
  }),
};
