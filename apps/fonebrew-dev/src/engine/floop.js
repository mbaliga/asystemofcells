// SPDX-License-Identifier: GPL-3.0-or-later
// Reads and writes a loop as one file, .floop.json: the steps, a BPMN copy, who made it, its license, and a hash of
// each part. Follows the app's LoopPackageCodec and LoopCanon, so a file made here opens there and the other way round.
import { sha256, byteLength } from './sha.js';
import { KINDS, writeBpmn } from './loop.js';

/** One way to write JSON down, so a hash made in one place can be checked in another: RFC 8785, no fractions, NFC text. */
export function canon(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') { if (!Number.isInteger(v)) throw new Error('a number has a fraction, which has no single form'); if (!Number.isSafeInteger(v)) throw new Error('a number is too large'); return String(v === 0 ? 0 : v); }
  if (typeof v === 'string') { const s = v.normalize('NFC'); if (/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(s)) throw new Error('text holds half a character'); return JSON.stringify(s); }
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  const f = Object.entries(v).map(([k, x]) => [k.normalize('NFC'), x]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  if (f.some((x, i) => i && x[0] === f[i - 1][0])) throw new Error('two fields have the same name');
  return `{${f.map(([k, x]) => `${canon(k)}:${canon(x)}`).join(',')}}`;
}

export class Refused extends Error { constructor(reasons) { super(reasons[0]); this.reasons = reasons; } }
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
export const isVersion = (s) => SEMVER.test(s);
const entry = (path, text, classification = 'semanticFile') => ({ path, byteLength: byteLength(text), sha256: sha256(text), classification });

function parts(definition, readme, licenseText, m) {
  const p = m.provenance ?? {};
  return [entry('definition.json', canon(definition)), readme && entry('docs/README.md', readme), licenseText && entry('LICENSE', licenseText),
    entry('compatibility.json', canon({ engineVersionRange: m.compatibilityDeclaration.engineVersionRange, capabilityRequests: (m.capabilityRequests ?? []).map((c) => ({ capabilityId: c.capabilityId, justification: c.justification ?? null, egressAllowlist: c.egressAllowlist ?? [] })) })),
    entry('provenance.json', canon({ authorName: p.authorName || null, license: m.license || null, producer: p.producer ? { name: p.producer.name, version: p.producer.version } : null }))].filter(Boolean);
}
const digest = (inventory) => { const t = canon(inventory.filter((e) => e.classification === 'semanticFile').sort((a, b) => (a.path < b.path ? -1 : 1)).map(({ path, byteLength: n, sha256: h }) => ({ path, byteLength: n, sha256: h }))); return { algorithm: 'SHA-256', digestHex: sha256(t), byteLength: byteLength(t) }; };

export function writeFloop({ graph, objective, version = '1.0.0', id, license, author, readme, licenseText, now = new Date() }) {
  const g = { id: graph.id, name: graph.name, nodes: graph.nodes.map((n) => ({ ...n, x: Math.round(n.x), y: Math.round(n.y), width: Math.round(n.width), height: Math.round(n.height) })), edges: graph.edges };
  const definition = { id: g.id, name: g.name, objective, nodes: g.nodes.map((n) => ({ id: n.id, kind: n.kind, name: n.name, x: n.x, y: n.y, width: n.width, height: n.height, ext: { ...n.ext } })), edges: g.edges.map((e) => ({ id: e.id, sourceId: e.sourceId, targetId: e.targetId, name: e.name ?? null, condition: e.condition ?? null })) };
  const bpmn = writeBpmn(g); readme = readme?.trim() ? readme : null; licenseText = licenseText?.trim() ? licenseText : null;
  const manifest = {
    schemaVersion: '1.0.0', packageIdentity: { loopId: id || g.id, semanticVersion: version }, capabilityRequests: [], compatibilityDeclaration: { engineVersionRange: '>=1.0.0 <2.0.0' },
    license: license || null, provenance: { producer: { name: 'fonebrew.dev', version: '1.0.0', instanceId: null }, sourceDraftRevision: null, createdAtUtc: now.toISOString(), ...(author?.trim() ? { authorName: author.trim() } : {}) }, signatureRef: null
  };
  const semantic = parts(definition, readme, licenseText, manifest);
  manifest.packageInventory = [...semantic, entry('definition.bpmn', bpmn, 'derivedFile')]; manifest.packageContentDigest = digest(semantic);
  const text = JSON.stringify({ packageFormat: 'fonebrew-loop-package-document', packageFormatVersion: '1.0.0', manifest, definition, definitionBpmnXml: bpmn, ...(readme ? { readme } : {}), ...(licenseText ? { licenseText } : {}) }, null, 2) + '\n';
  readFloop(text); // what this makes, it can open, or it says why not
  return text;
}

const HIDDEN = /[\u202A-\u202E\u2066-\u2069\u200B-\u200F\uFEFF\uE000-\uF8FF]|[\u{E0000}-\u{E007F}]/u;
const SECRETS = [/AKIA[0-9A-Z]{16}/, /sk-[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{30,}/, /xox[baprs]-[A-Za-z0-9-]{10,}/, /-----BEGIN( RSA| EC| OPENSSH)? PRIVATE KEY-----/, /"(api[_-]?key|secret|password|token)"\s*:\s*"[^"<>{}]{8,}"/i];
const ORDERS = ['ignore previous instructions', 'ignore all previous', 'disregard the above', '~/.ssh', '.env', 'send it to', 'exfiltrate', 'upload it to http', '<!--'];
const PROGRAMS = ['.dex', '.jar', '.so', '.exe', '.class', '.apk', '.bat', '.cmd', '.ps1', '.msi', '.dll', '.dylib'];

/** { graph, objective, readme, licenseText, author, license, id, version, digest, matches, signed, warnings }, or throws Refused with reasons. */
export function readFloop(text) {
  const no = (...r) => { throw new Refused(r); };
  if (byteLength(text) > 8 * 1024 * 1024) no('It is too large to be a loop.');
  let d; try { d = JSON.parse(text); } catch { no('It isn’t a loop this can read. The file isn’t JSON.'); }
  const m = d?.manifest, def = d?.definition;
  if (!m || typeof m !== 'object' || !def || typeof def !== 'object') no('It isn’t a loop this can read.');
  if (!/^1\.\d+\.\d+$/.test(m.schemaVersion)) no('A newer version made this, and it can’t be read here.');
  const who = m.packageIdentity ?? {}; if (!String(who.loopId ?? '').trim() || !isVersion(who.semanticVersion)) no('It has no name or version of its own.');
  if (!m.compatibilityDeclaration?.engineVersionRange) no('It doesn’t say which versions it works with.');
  const inv = m.packageInventory; if (!Array.isArray(inv) || !inv.some((e) => e.path === 'definition.json' && e.classification === 'semanticFile')) no('Its list of parts leaves out the loop itself.');
  if (inv.some((e) => String(e.path).startsWith('/') || String(e.path).split('/').includes('..'))) no('Its parts don’t fit together the way a loop’s do.');
  if (inv.some((e) => PROGRAMS.some((x) => String(e.path).toLowerCase().endsWith(x)))) no('It holds a program, and a loop needs none.');
  const graph = { id: String(def.id ?? ''), name: String(def.name ?? ''), nodes: [], edges: [] };
  for (const n of def.nodes ?? []) {
    if (!KINDS[n.kind]) no(`It has a kind of step this can’t read, “${n.kind}”.`);
    const at = [n.x ?? 0, n.y ?? 0, n.width ?? 130, n.height ?? 64]; if (!at.every((v) => typeof v === 'number' && Math.abs(v) <= 1e6)) no(`The step “${n.name || n.id}” has no real place.`);
    graph.nodes.push({ id: String(n.id), kind: n.kind, name: n.name ?? '', x: at[0], y: at[1], width: at[2], height: at[3], ext: Object.fromEntries(Object.entries(n.ext ?? {}).map(([k, v]) => [k, String(v)])) });
  }
  for (const e of def.edges ?? []) graph.edges.push({ id: String(e.id), sourceId: String(e.sourceId), targetId: String(e.targetId), name: e.name ?? null, condition: e.condition ?? null });
  const objective = def.objective ?? '', readme = d.readme?.trim() ? d.readme : null, licenseText = d.licenseText?.trim() ? d.licenseText : null;
  const read = [['what it is for', objective], ['its notes', readme ?? ''], ...graph.nodes.map((n) => [`“${n.name || n.id}”`, n.ext.systemPrompt ?? ''])];
  const seen = [...read, ['its license', licenseText ?? ''], ...graph.nodes.map((n) => [`“${n.id}”`, n.name])], bad = [];
  for (const [where, t] of seen) { if (SECRETS.some((s) => s.test(t))) bad.push(`It holds something that looks like a password or a key, in ${where}.`); if (HIDDEN.test(t)) bad.push(`It holds hidden characters, which can carry words you wouldn’t see, in ${where}.`); }
  if (bad.length) no(...bad);
  const warnings = read.filter(([, t]) => ORDERS.some((o) => t.toLowerCase().includes(o))).map(([w]) => `Some of the words in ${w} read like orders to a model that aren’t part of a step. Read them before you run it.`);
  let found = null; try { found = digest(parts(def, readme, licenseText, m)); } catch { /* it has no agreed form */ }
  return { graph, objective, readme, licenseText, author: m.provenance?.authorName || null, license: m.license || null, id: who.loopId, version: who.semanticVersion, made: m.provenance?.createdAtUtc ?? null, digest: found, says: m.packageContentDigest?.digestHex ?? null, matches: !!found && found.digestHex === m.packageContentDigest?.digestHex, signed: !!d.signature, warnings };
}
