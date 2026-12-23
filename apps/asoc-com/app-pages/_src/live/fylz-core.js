// Fylz's rules, ported from its Kotlin. Each block names the file it follows. No screen code here, so node can test it.
import { F } from './fylz-formats.js';
import { EXT } from './fylz-mime.js';

const S = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, new Set(v)]));
const afterLast = (n, miss = '') => { const i = n.lastIndexOf('.'); return i < 0 ? miss : n.slice(i + 1); };
let clock = 0; export const now = () => (clock = Math.max(clock + 1, Date.now()));
let ids = 0; export const uuid = () => { const h = () => Math.floor(Math.random() * 65536).toString(16).padStart(4, '0'); return `${h()}${h()}-${h()}-${h()}-${h()}-${(++ids).toString(16).padStart(4, '0')}${h()}${h()}`; };
class Req extends Error { get code() { return 'INVALID_REQUEST'; } } class State extends Error { get code() { return 'OPERATION_FAILED'; } }
const require = (ok, m) => { if (!ok) throw new Req(m); }, check = (ok, m) => { if (!ok) throw new State(m); };
export const enc = (s) => new TextEncoder().encode(s), dec = (b) => new TextDecoder().decode(b);

/* ---------- util/FileType.kt */
const TEXT_KIND = new Set('txt text log csv tsv json jsonl xml yaml yml toml ini conf properties gradle kts kt java py js jsx ts tsx html htm css scss sql sh zsh fish bat ps1 c h cpp hpp rs go rb php swift dart diff patch prompt instructions agent mmd mermaid env gitignore gitattributes dockerfile makefile'.split(' '));
const ARCH_KIND = new Set('zip 7z rar tar gz bz2 xz tgz'.split(' '));
export const mimeOf = (name) => EXT[afterLast(name).toLowerCase()] || 'application/octet-stream';
export function classify(name, mime) {
  const e = afterLast(name).toLowerCase();
  if (S.markdown.has(e)) return 'MARKDOWN'; if (mime === 'application/pdf' || e === 'pdf') return 'PDF';
  if (mime.startsWith('image/')) return 'IMAGE'; if (mime.startsWith('audio/')) return 'AUDIO'; if (mime.startsWith('video/')) return 'VIDEO';
  if (ARCH_KIND.has(e) || ['application/zip', 'application/x-7z-compressed', 'application/x-rar-compressed', 'application/x-tar', 'application/gzip'].includes(mime)) return 'ARCHIVE';
  if (mime.startsWith('text/') || TEXT_KIND.has(e) || ['application/json', 'application/ld+json', 'application/xml', 'application/yaml', 'application/toml', 'application/javascript'].includes(mime)) return 'TEXT';
  return 'OTHER';
}

/* ---------- a folder tree held in memory; an item's address is its path, as in Android's own storage */
export class Node {
  constructor(name, o = {}) { this.name = name; this.dir = !!o.dir; this.kids = o.dir ? [] : null; this.blob = o.blob || null; this.mtime = o.mtime || now(); this.parent = null; this.rev = 0; this.key = ++ids; }
  get size() { return this.dir ? null : this.wait ?? this.blob.size; }
  get mime() { return this.dir ? 'vnd.android.document/directory' : this.given || mimeOf(this.name); }
  get kind() { return this.dir ? 'DIRECTORY' : classify(this.name, this.mime); }
  get ext() { const e = afterLast(this.name); return e.length >= 1 && e.length <= 12 ? e : ''; }
  get uri() { return this.parent ? this.parent.uri + '/' + this.name : this.name; }
  get live() { let n = this; while (n.parent) n = n.parent; return !!n.root; }
  add(k) { k.parent = this; this.kids.push(k); return k; }
  find(n) { return this.kids.find((k) => k.name === n) || null; }
  drop() { if (this.parent) this.parent.kids = this.parent.kids.filter((k) => k !== this); this.parent = null; }
  *walk(base = '') { for (const k of this.kids) { yield [k, base]; if (k.dir) yield* k.walk(base ? base + '/' + k.name : k.name); } }
  copy(name = this.name) { const c = new Node(name, { dir: this.dir, blob: this.blob, mtime: this.mtime }); c.given = this.given; c.alt = this.alt; c.poster = this.poster; if (this.dir) for (const k of this.kids) c.add(k.copy()); return c; }
}
export const at = (root, uri) => { let n = root; for (const p of uri.split('/').slice(1)) { n = n && n.dir ? n.find(p) : null; } return n; };

/* ---------- browse/SortSpec.kt, browse/DetailLadder.kt, browse/TapPolicy.kt */
export const FIELDS = { NAME: 'Name', SIZE: 'Size', MODIFIED: 'Date modified', TYPE: 'Type' };
export const withField = (s, f) => (f === s.field ? { ...s, desc: !s.desc } : { ...s, field: f });
export function sortEntries(list, s) {
  const byName = (a, b) => { const x = a.name.toLowerCase(), y = b.name.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; };
  const num = (f) => (a, b) => f(a) - f(b), e = (n) => n.ext.toLowerCase();
  const p = { NAME: byName, SIZE: num((n) => n.size ?? -1), MODIFIED: num((n) => n.mtime ?? -Infinity), TYPE: (a, b) => (e(a) < e(b) ? -1 : e(a) > e(b) ? 1 : byName(a, b)) }[s.field];
  const total = (a, b) => (s.desc ? -1 : 1) * p(a, b) || byName(a, b);
  return [...list].sort((a, b) => (s.foldersFirst ? (b.dir ? 1 : 0) - (a.dir ? 1 : 0) : 0) || total(a, b));
}
export const RUNGS = ['DETAILS', 'LIST', 'GRID', 'SMALL_GRID'], RUNG_LABEL = { DETAILS: 'Details', LIST: 'List', GRID: 'Large icons', SMALL_GRID: 'Small icons' };
export const stepped = (m, d) => RUNGS[Math.min(3, Math.max(0, Math.max(0, RUNGS.indexOf(m)) + d))];
export function stepPinch(residual, scale, th = .22) { let a = residual + Math.log(scale), steps = 0; while (a >= th) { steps++; a -= th; } while (a <= -th) { steps--; a += th; } return { steps, residual: a }; }
export const tapAction = (g, selecting, dir) => selecting ? (g === 'TAP' || dir ? 'TOGGLE_SELECT' : 'QUICK_PREVIEW') : dir ? (g === 'TAP' ? 'OPEN' : 'BEGIN_SELECTION') : g === 'TAP' ? 'QUICK_PREVIEW' : 'PREVIEW_AND_SELECT';

/* ---------- search/SearchQuery.kt */
const KW = { folder: 'DIRECTORY', dir: 'DIRECTORY', directory: 'DIRECTORY', image: 'IMAGE', photo: 'IMAGE', picture: 'IMAGE', video: 'VIDEO', movie: 'VIDEO', audio: 'AUDIO', music: 'AUDIO', sound: 'AUDIO', pdf: 'PDF', archive: 'ARCHIVE', zip: 'ARCHIVE', text: 'TEXT', txt: 'TEXT', markdown: 'MARKDOWN', md: 'MARKDOWN' };
const tokenize = (raw) => { const t = []; let c = '', q = false; const push = () => { if (c) t.push(c); c = ''; }; for (const ch of raw) { if (ch === '"') { q = !q; if (!q) push(); } else if (/\s/.test(ch) && !q) push(); else c += ch; } push(); return t; };
export function parseQuery(raw) {
  const q = { terms: [], ext: new Set(), kinds: new Set(), min: null, max: null, content: false };
  for (const t of tokenize(raw)) {
    const l = t.toLowerCase();
    if (l === 'content:') q.content = true;
    else if (l.startsWith('ext:')) t.slice(4).split(',').map((x) => x.trim().replace(/^\./, '').toLowerCase()).filter(Boolean).forEach((x) => q.ext.add(x));
    else if (l.startsWith('type:')) { const k = KW[l.slice(5).trim()]; if (k) q.kinds.add(k); }
    else if (l.startsWith('size:')) { const m = /^([<>])\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/i.exec(t.slice(5).trim()); if (m) { const b = Math.trunc(+m[2] * { b: 1, kb: 1024, mb: 1048576, gb: 1073741824 }[(m[3] || 'b').toLowerCase()]); if (m[1] === '>') q.min = b; else q.max = b; } }
    else if (t.trim()) { q.terms.push(t); if (t.includes(' ')) q.content = true; }
  }
  q.content = q.content && q.terms.length > 0; q.empty = !q.terms.length && !q.ext.size && !q.kinds.size && q.min === null && q.max === null; return q;
}
export const matches = (q, n) => !(q.ext.size && !q.ext.has(afterLast(n.name).toLowerCase())) && !(q.kinds.size && !q.kinds.has(n.kind)) && !(q.min !== null && (n.size === null || n.size < q.min)) && !(q.max !== null && (n.size === null || n.size > q.max)) && q.terms.every((t) => n.name.toLowerCase().includes(t.toLowerCase()));

/* ---------- ui/StorageHomeScreen.kt (KB) and the KiB form the tools use */
export const bytes = (b, u = ['KB', 'MB', 'GB', 'TB']) => { if (b < 1024) return b + ' B'; let v = b, i = -1; do { v /= 1024; i++; } while (v >= 1024 && i < 3); return v.toFixed(1) + ' ' + u[i]; };
export const kib = (b) => bytes(b, ['KiB', 'MiB', 'GiB', 'TiB']);

/* ---------- preview/FileFormatRegistry.kt */
export const compoundExt = (n) => { const l = n.toLowerCase(), c = ['nii.gz', 'tar.gz', 'tar.bz2', 'tar.xz', 'tar.zst', 'user.js'].find((x) => l.endsWith('.' + x)); return c || afterLast(l); };
export function describe(name, mime, kind) {
  if (kind === 'DIRECTORY') return ['DIRECTORY', 'Folder']; const e = compoundExt(name), m = mime.toLowerCase(), has = (k) => S[k].has(e);
  if (has('markdown') || kind === 'MARKDOWN') return ['MARKDOWN', 'Markdown']; if (e === 'pdf' || m === 'application/pdf' || kind === 'PDF') return ['PDF', 'PDF document'];
  if (has('cad2d')) return ['CAD_2D', { dxf: 'DXF CAD drawing', dwg: 'DWG-family CAD drawing', dws: 'DWG-family CAD drawing', dwt: 'DWG-family CAD drawing', kicad_sch: 'Electronic schematic', sch: 'Electronic schematic', schdoc: 'Electronic schematic', kicad_pcb: 'PCB layout', brd: 'PCB layout', pcbdoc: 'PCB layout' }[e] || (/^(gbr|ger|gt[lso]|gb[lso])$/.test(e) ? 'Gerber PCB artwork' : 'CAD or technical drawing')];
  if (has('models3d') || m.startsWith('model/')) return ['MODEL_3D', { obj: 'Wavefront OBJ model', stl: 'STL mesh', ply: 'PLY polygon model', off: 'OFF polygon model', gltf: 'glTF scene', glb: 'glTF scene', ifc: 'IFC building model', step: 'STEP CAD model', stp: 'STEP CAD model', iges: 'IGES CAD model', igs: 'IGES CAD model' }[e] || '3D model or scene'];
  if (has('images') || m.startsWith('image/')) return ['IMAGE', 'Image']; if (has('audio') || m.startsWith('audio/')) return ['AUDIO', 'Audio']; if (has('video') || m.startsWith('video/')) return ['VIDEO', 'Video'];
  if (has('archives') || kind === 'ARCHIVE') return ['ARCHIVE', 'Archive or disk image']; if (has('fonts') || m.startsWith('font/')) return ['FONT', 'Font']; if (has('office') || /^application\/(vnd\.openxmlformats-officedocument|vnd\.oasis\.opendocument|vnd\.ms-|msword|rtf)/.test(m)) return ['OFFICE', 'Office document'];
  if (has('ebooks')) return ['EBOOK', 'E-book or comic']; if (has('geospatial')) return ['GEOSPATIAL', 'Geospatial data']; if (has('scientific')) return ['SCIENTIFIC', 'Scientific or medical data']; if (has('databases') || m.includes('sqlite')) return ['DATABASE', 'Database or columnar data'];
  if (has('packages')) return ['PACKAGE', 'Software package']; if (has('executables')) return ['EXECUTABLE', 'Executable or binary library'];
  if (has('text') || m.startsWith('text/') || kind === 'TEXT') return ['TEXT', 'Text or source']; return ['BINARY', 'Binary or unrecognized format'];
}
/* ui/places/LandingFacts.kt, StorageClassifier */
export const category = (n) => { const m = n.mime.toLowerCase(), e = afterLast(n.name).toLowerCase(); return /^(apk|xapk|apks|apkm)$/.test(e) ? 'APKS' : m.startsWith('image/') ? 'PHOTOS' : m.startsWith('video/') ? 'VIDEOS' : m.startsWith('audio/') ? 'AUDIO' : /pdf|msword|officedocument|ms-excel|ms-powerpoint|opendocument|rtf|epub/.test(m) || /^(pdf|docx?|xlsx?|pptx?|od[tsp]|txt|rtf|csv|md|epub)$/.test(e) ? 'DOCUMENTS' : null; };

/* ---------- operations/OperationModels.kt, OperationJournal.kt, ui/components/OperationHistoryDialog.kt */
export class Journal {
  constructor() { this.rows = []; this.seen = null; }
  list() { return [...this.rows].sort((a, b) => b.updated - a.updated); }
  put(o) { this.rows = [...this.list().filter((x) => x.id !== o.id), o].sort((a, b) => b.updated - a.updated).slice(0, 200); if (this.seen) this.seen(o); }
  remove(id) { this.rows = this.rows.filter((x) => x.id !== id); }
  clearFinished() { this.rows = this.rows.filter((x) => !['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(x.state)); }
}
export const operation = (type, items, state = 'PREFLIGHT', conflict = 'ASK') => { const t = now(); return { id: uuid(), type, items: items.map((i) => ({ id: uuid(), done: 0, bytes: null, state, error: null, ...i })), conflict, state, created: t, updated: t }; };
const to = (o, state, f = (i) => i) => ({ ...o, state, items: o.items.map((i, k) => ({ ...f(i, k), state })), updated: now() });
export const progress = (o) => { if (o.items.some((i) => i.bytes === null)) return null; const t = o.items.reduce((a, i) => a + i.bytes, 0); return t > 0 ? Math.min(1, o.items.reduce((a, i) => a + i.done, 0) / t) : null; };
export const typeLabel = (t) => t.toLowerCase().split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
export const STATE_LABEL = { QUEUED: 'Queued', PREFLIGHT: 'Checking', RUNNING: 'Running', PAUSED: 'Paused', SUCCEEDED: 'Completed', FAILED: 'Failed', CANCELLED: 'Cancelled', NEEDS_ATTENTION: 'Needs attention' };

/* ---------- operations/FileTools.kt: batch rename */
export const isValidName = (n) => { const t = n.trim(); return t !== '' && t !== '.' && t !== '..' && !t.includes('/') && !t.includes('\0'); };
export function validate(plans) {
  if (!plans.length) return 'Choose at least one item.';
  if (new Set(plans.map((p) => p.source)).size !== plans.length) return 'The rename plan contains the same item more than once.';
  const bad = plans.find((p) => !isValidName(p.newName)); if (bad) return 'Invalid target name: ' + bad.newName;
  const g = new Map(); for (const p of plans) { const k = p.newName.toLowerCase(); g.set(k, (g.get(k) || []).concat(p)); }
  const d = [...g.values()].find((v) => v.length > 1); return d ? `Multiple items would be named ${d[0].newName}.` : null;
}
/** the plan before it is checked, so a name that cannot be used can still be shown */
export const draftPlan = (nodes, prefix, startAt = 1, padding = 2) => nodes.map((node, i) => {
  const o = node.name, e = o.includes('.') && !o.startsWith('.') ? afterLast(o) : null, base = prefix + String(startAt + i).padStart(padding, '0');
  return { node, source: node.uri, oldName: o, newName: e === null ? base : base + '.' + e };
});
export function planBatchRename(nodes, prefix, startAt = 1, padding = 2) { require(nodes.length); require(prefix.trim() !== '', 'Failed requirement.'); require(startAt >= 0); require(padding >= 1 && padding <= 8); const p = draftPlan(nodes, prefix, startAt, padding), m = validate(p); require(!m, m); return p; }
/** an item outside the selection that already has one of the new names */
export const collision = (plans) => { const parent = plans[0].node.parent, sel = new Set(plans.map((p) => p.node)), t = new Set(plans.map((p) => p.newName.toLowerCase())); return parent.kids.find((k) => !sel.has(k) && t.has(k.name.toLowerCase())) || null; };
export function executeBatchRename(plans, journal, rename = (n, name) => { n.name = name; return true; }) {
  const bad = validate(plans); require(!bad, bad);
  let op = operation('RENAME', plans.map((p) => ({ source: p.source, name: p.oldName }))); journal.put(op);
  const steps = []; const rollback = () => { let ok = true; for (const s of [...steps].reverse()) if (s.staged) { let r = false; try { r = rename(s.plan.node, s.plan.oldName); } catch (e) { r = false; } if (!r) ok = false; } return ok; };
  try {
    for (const p of plans) require(p.node.live, `${p.oldName} no longer exists.`);
    require(new Set(plans.map((p) => p.node.parent)).size === 1, 'Batch rename currently requires all items to share one folder.');
    const x = collision(plans); require(!x, `A different item named ${x && x.name} already exists.`);
    const parent = plans[0].node.parent; for (const plan of plans) { let t; do t = '.fylz-rename-' + uuid(); while (parent.find(t)); steps.push({ plan, t, staged: false }); }
    op = to(op, 'RUNNING'); journal.put(op);
    for (const s of steps) { check(rename(s.plan.node, s.t), `Unable to stage ${s.plan.oldName} for batch rename.`); s.staged = true; }
    for (const s of steps) check(rename(s.plan.node, s.plan.newName), `Unable to rename ${s.plan.oldName} to ${s.plan.newName}.`);
    journal.put(to(op, 'SUCCEEDED', (i, k) => ({ ...i, destination: steps[k].plan.node.uri, name: steps[k].plan.newName })));
  } catch (e) { const ok = rollback(); journal.put(to(op, ok ? 'FAILED' : 'NEEDS_ATTENTION', (i) => ({ ...i, error: ok ? e.code || 'UNEXPECTED_ERROR' : 'ROLLBACK_INCOMPLETE' }))); throw e; }
}
/* data/DocumentRepository.kt: one rename */
export function renameOne(node, name) { require(name.trim() !== '', 'A new name is required.'); const n = name.trim(); check(!node.parent.kids.some((k) => k !== node && k.name === n) && !n.includes('/'), 'The provider could not rename the item.'); node.name = n; }

/* ---------- KEEP_BOTH, as in RecycleBinService.kt and FileOperationService.kt */
export function uniqueName(dir, name) { const dot = name.lastIndexOf('.'), b = dot > 0 ? name.slice(0, dot) : name, e = dot > 0 ? name.slice(dot) : ''; for (let i = 2; ; i++) { const c = `${b} (${i})${e}`; if (!dir.find(c)) return c; } }
const keepBoth = (dir, name) => (dir.find(name) ? uniqueName(dir, name) : name);

/* ---------- operations/RecycleBinService.kt */
export class Bin {
  constructor(journal) { this.j = journal; this.rows = []; this.box = new Node('.fylz-trash', { dir: true }); this.box.root = false; }
  records() { return [...this.rows].sort((a, b) => b.at - a.at); }
  recycle(node) {
    const size = node.dir ? 0 : node.size, parent = node.parent, name = node.name; let op = operation('RECYCLE', [{ source: node.uri, name, bytes: size }]); this.j.put(op); op = to(op, 'RUNNING'); this.j.put(op);
    node.drop(); const id = uuid(), box = this.box.add(new Node(id, { dir: true })); box.add(node);
    this.rows.push({ id, node, box, parent, name, size, at: now() }); this.j.put(to(op, 'SUCCEEDED', (i) => ({ ...i, destination: node.uri, done: size })));
  }
  restore(id) {
    const r = this.rows.find((x) => x.id === id); if (!r) throw new State('Recycle record not found.'); let op = operation('RESTORE', [{ source: r.node.uri, name: r.name, bytes: r.size }], 'PREFLIGHT', 'KEEP_BOTH'); this.j.put(op);
    try { require(r.parent && r.parent.live, 'The restore destination is not writable.'); op = to(op, 'RUNNING'); this.j.put(op); const n = keepBoth(r.parent, r.name); r.node.drop(); r.box.drop(); r.node.name = n; r.parent.add(r.node); this.rows = this.rows.filter((x) => x !== r); this.j.put(to(op, 'SUCCEEDED', (i) => ({ ...i, done: r.size }))); return r.node; } catch (e) { this.j.put(to(op, 'FAILED', (i) => ({ ...i, error: e.code }))); throw e; }
  }
  remove(id) { const r = this.rows.find((x) => x.id === id); if (!r) return; const op = operation('PERMANENT_DELETE', [{ source: r.node.uri, name: r.name, bytes: r.size }], 'RUNNING'); this.j.put(op); r.box.drop(); this.rows = this.rows.filter((x) => x !== r); this.j.put(to(op, 'SUCCEEDED')); }
}

/* ---------- operations/FileClipboard.kt and the copy and move it starts */
export const clipLabel = (c) => (c.items.length === 1 ? c.items[0].name : c.items.length + ' items');
const inside = (n, dir) => { for (let p = n; p; p = p.parent) if (p === dir) return true; return false; };
export function paste(clip, dir, journal) {
  const go = [], here = [], blocked = []; for (const i of clip.items) if (i.dir && inside(dir, i)) blocked.push(i); else if (clip.cut && i.parent === dir) here.push(i); else if (i.live) go.push(i);
  if (!go.length) return { message: blocked.length ? `“${blocked[0].name}” cannot be pasted into itself.` : 'Already in this folder', landed: false };
  let op = operation(clip.cut ? 'MOVE' : 'COPY', go.map((n) => ({ source: n.uri, name: n.name, bytes: n.dir ? null : n.size })), 'RUNNING', 'KEEP_BOTH'); journal.put(op);
  for (const n of go) { if (clip.cut) { const k = keepBoth(dir, n.name); n.drop(); n.name = k; dir.add(n); } else dir.add(n.copy(keepBoth(dir, n.name))); }
  journal.put(to(op, 'SUCCEEDED', (i) => ({ ...i, done: i.bytes || 0 }))); const noun = go.length === 1 ? '1 item' : go.length + ' items';
  return { landed: true, message: (clip.cut ? 'Moved ' : 'Pasted ') + noun + (here.length ? ` (${here.length} already here)` : '') + (blocked.length ? `; ${blocked.length} folder(s) cannot go into themselves` : '') };
}

/* ---------- history/FileHistoryStore.kt */
export class History {
  constructor(on) { this.set = { enabled: on, versions: 3, file: 2 * 1048576, storage: 1073741824 }; this.rows = []; }
  all() { return [...this.rows].sort((a, b) => b.at - a.at); }
  usage() { return { total: this.rows.reduce((a, v) => a + v.size, 0), count: this.rows.length, files: new Set(this.rows.map((v) => v.uri)).size, max: this.set.storage }; }
  async capture(node, reason) {
    if (!this.set.enabled) return { status: 'DISABLED' }; if (node.size > this.set.file) return { status: 'TOO_LARGE' };
    const b = new Uint8Array(await node.blob.arrayBuffer()), hash = sha256(b), uri = node.uri, dup = this.rows.find((v) => v.uri === uri && v.hash === hash); if (dup) return { status: 'DUPLICATE', version: dup };
    const v = { id: uuid(), uri, name: node.name, at: now(), size: b.length, hash, blob: node.blob, reason }; this.rows.push(v); this.prune(); return { status: 'CAPTURED', version: v };
  }
  prune() { const g = new Map(); for (const v of this.all()) g.set(v.uri, (g.get(v.uri) || []).concat(v)); let keep = [...g.values()].flatMap((l) => l.slice(0, this.set.versions)).sort((a, b) => a.at - b.at), t = keep.reduce((a, v) => a + v.size, 0); while (t > this.set.storage && keep.length) t -= keep.shift().size; this.rows = keep; }
  async restore(id, root) {
    const v = this.rows.find((x) => x.id === id); if (!v) return 'That saved version no longer exists.'; const n = at(root, v.uri); if (!n) return 'The original file is no longer accessible.';
    const safe = await this.capture(n, 'BEFORE_RESTORE'); if (!safe.version) return 'The current file could not be preserved, so restore was not attempted.';
    n.blob = v.blob; n.rev++; n.mtime = now(); return sha256(new Uint8Array(await n.blob.arrayBuffer())) === v.hash ? 'Version restored.' : 'The restored bytes did not verify. The previous file was restored.';
  }
  remove(id) { this.rows = this.rows.filter((v) => v.id !== id); }
  clear() { const n = this.rows.length; this.rows = []; return n; }
}
const K = (() => { const o = [], p = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }; for (let n = 2; o.length < 64; n++) if (p(n)) o.push((Math.pow(n, 1 / 3) % 1) * 4294967296 | 0); return o; })();
export function sha256(b) {
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19].map((x) => x | 0), n = b.length, m = new Uint8Array((n + 72) >> 6 << 6), W = new Int32Array(64); m.set(b); m[n] = 128; const dv = new DataView(m.buffer); dv.setUint32(m.length - 8, Math.floor(n / 536870912)); dv.setUint32(m.length - 4, n << 3 >>> 0);
  for (let o = 0; o < m.length; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getInt32(o + i * 4); const r = (x, k) => (x >>> k) | (x << (32 - k)); for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = (W[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + W[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0; }
    let [A, B, C, D, E, F2, G, h] = H; for (let i = 0; i < 64; i++) { const t1 = (h + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + ((E & F2) ^ (~E & G)) + K[i] + W[i]) | 0, t2 = ((r(A, 2) ^ r(A, 13) ^ r(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0; h = G; G = F2; F2 = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0; } [A, B, C, D, E, F2, G, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

/* ---------- ui/components/MarkdownPreview.kt */
export function parseMarkdown(src) {
  const out = []; let para = [], code = [], lang = null, inCode = false; const flush = () => { if (para.length) out.push({ t: 'p', v: para.join(' ').trim() }); para = []; }, end = () => { out.push({ t: 'code', lang, v: code.join('\n') }); code = []; lang = null; };
  for (const raw of src.split(/\r\n|\n|\r/)) {
    const line = raw.trimEnd(); if (line.trimStart().startsWith('```')) { if (inCode) end(); else { flush(); lang = line.trim().slice(3).trim() || null; } inCode = !inCode; continue; } if (inCode) { code.push(raw); continue; }
    const s = line.trim(); let m;
    if (!s) flush(); else if (/^(-{3,}|_{3,}|\*{3,})$/.test(s)) { flush(); out.push({ t: 'hr' }); }
    else if (s.startsWith('#') && s.includes(' ')) { const k = /^#+/.exec(s)[0].length; if (k <= 6) { flush(); out.push({ t: 'h', n: k, v: s.slice(k).trim() }); } else para.push(s); }
    else if (/^[-*+] \[[ xX]\] .+/.test(s)) { flush(); out.push({ t: 'task', on: s[s.indexOf('[') + 1].toLowerCase() === 'x', v: s.slice(s.indexOf('] ') + 2) }); }
    else if (/^[-*+] .+/.test(s)) { flush(); out.push({ t: 'li', v: s.slice(2) }); } else if (/^\d+[.)] .+/.test(s)) { flush(); out.push({ t: 'li', n: 1, v: s.slice(s.indexOf(' ') + 1) }); }
    else if (s.startsWith('>')) { flush(); out.push({ t: 'q', v: s.slice(1).trim() }); } else para.push(s);
  }
  flush(); if (inCode || code.length) end(); return out;
}

/* ---------- preview/MeshPreviewParser.kt, and normalize() from preview/MeshWireframePreview.kt */
export function parseMesh(name, b) {
  const MAXV = 200000, MAXE = 600000, V = [], E = new Set(), D = new Map(); let faces = 0, cut = false;
  const edge = (a, c) => { if (a < 0 || c < 0 || a === c || E.size >= MAXE) return; E.add(Math.min(a, c) * 2097152 + Math.max(a, c)); }, fin = (p) => p.every(Number.isFinite);
  const vi = (p) => { const k = p.map(Math.fround).join(); if (D.has(k)) return D.get(k); if (V.length >= MAXV) return -1; V.push(p); D.set(k, V.length - 1); return V.length - 1; };
  const ring = (ix, close) => { for (let i = 1; i < ix.length; i++) edge(ix[i - 1], ix[i]); if (close) edge(ix[ix.length - 1], ix[0]); };
  const ok = (format) => { check(V.length && E.size, 'The model has no drawable geometry.'); return { v: V, e: [...E].map((x) => [Math.floor(x / 2097152), x % 2097152]), faces, cut: cut || V.length >= MAXV || E.size >= MAXE, format }; };
  require(b.length <= 32 * 1048576, '3D preview input exceeds 32 MiB.'); const ext = compoundExt(name), sp = (l) => l.trim().split(/\s+/);
  if (ext === 'obj') {
    for (const raw of dec(b).split('\n')) { const l = raw.trim(); if (l.startsWith('v ')) { if (V.length < MAXV) { const p = sp(l).slice(1, 4).map(parseFloat); if (p.length === 3 && fin(p)) V.push(p); } else cut = true; } else if (/^[fl] /.test(l)) { if (E.size >= MAXE) { cut = true; continue; } const ix = sp(l).slice(1, 10001).map((t) => { const i = parseInt(t, 10); return i > 0 ? i - 1 : i < 0 ? V.length + i : -1; }).filter((i) => i >= 0 && i < V.length); if (ix.length >= 2) { const f = l[0] === 'f' && ix.length > 2; ring(ix, f); if (f) faces++; } } } return ok('Wavefront OBJ');
  }
  if (ext === 'stl') {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), n = b.length >= 84 ? dv.getUint32(80, true) : 0;
    if (n > 0 && 84 + n * 50 <= b.length) { const c = Math.min(n, MAXE / 3); for (let i = 0; i < c; i++) { const o = 84 + i * 50 + 12, f = [0, 1, 2].map((k) => { const p = [0, 4, 8].map((d) => dv.getFloat32(o + k * 12 + d, true)); return fin(p) ? vi(p) : 0; }); if (f.every((x) => x >= 0)) { ring(f, true); faces++; } } cut = n > c; return ok('Binary STL'); }
    let f = []; for (const raw of dec(b).split('\n')) { const l = raw.trim(); if (l.startsWith('vertex ')) { const p = sp(l).slice(1, 4).map(parseFloat); if (p.length < 3 || p.some(Number.isNaN)) continue; if (V.length >= MAXV || E.size >= MAXE) cut = true; else if (fin(p)) f.push(vi(p)); } else if (l === 'endloop' && f.length >= 3) { ring(f, true); faces++; f = []; } } return ok('ASCII STL');
  }
  const poly = (L, i, vc, fc, format) => { for (let k = 0; k < vc && i < L.length; k++, i++) { const p = sp(L[i]).slice(0, 3).map((x) => parseFloat(x) || 0); if (k < MAXV && p.length === 3) V.push(p); } for (let k = 0; k < fc && i < L.length && E.size < MAXE; k++, i++) { const v = sp(L[i]).map((x) => parseInt(x, 10)), ix = v.slice(1, 1 + Math.min(10000, Math.max(0, v[0] || 0))).filter((x) => x >= 0 && x < V.length); if (ix.length >= 2) { ring(ix, ix.length > 2); faces++; } } cut = vc > MAXV || fc > faces; return ok(format); };
  if (ext === 'ply') { const L = dec(b).split('\n'); require(L[0].trim() === 'ply', 'Invalid PLY header.'); let i = 1, a = false, v = 0, f = 0, end = false; for (; i < L.length; i++) { const l = L[i].trim(); if (l === 'format ascii 1.0') a = true; else if (l.startsWith('element vertex ')) v = parseInt(afterLast(l.replace(/ /g, '.')), 10) || 0; else if (l.startsWith('element face ')) f = parseInt(afterLast(l.replace(/ /g, '.')), 10) || 0; else if (l === 'end_header') { end = true; i++; break; } } require(a && end, 'Only ASCII PLY preview is currently supported.'); return poly(L, i, v, f, 'ASCII PLY'); }
  if (ext === 'off') { const L = dec(b).split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#'); require(/^(C|N)?OFF$/i.test(L[0] || ''), 'Invalid OFF header.'); const c = sp(L[1] || '').map(Number); return poly(L, 2, c[0] || 0, c[1] || 0, 'Object File Format'); }
  throw new State('No built-in mesh parser for this format.');
}
export const normalize = (V) => { const lo = [1 / 0, 1 / 0, 1 / 0], hi = [-1 / 0, -1 / 0, -1 / 0]; for (const p of V) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } const x = Math.max(...hi.map((h, k) => h - lo[k])) || 1; return V.map((p) => p.map((c, k) => (c - (lo[k] + hi[k]) / 2) / x)); };
export const project = (p, rx, ry) => { const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cx - z * sx, z2 = p[1] * sx + z * cx, w = 1 / Math.max(.25, 1.8 + z2 * .65); return [x * w, y * w]; };

/* ---------- preview/UniversalFileInspector.kt */
export function inspect(b, whole) {
  const st = (...v) => v.every((x, i) => b[i] === x), strings = []; let s = '';
  for (const c of b) { if ((c >= 32 && c <= 126) || c === 9) s += String.fromCharCode(c); else { if (s.length >= 5) strings.push(s); s = ''; } if (strings.length >= 200) break; } if (s.length >= 5 && strings.length < 200) strings.push(s);
  const n = new Uint32Array(256); for (const c of b) n[c]++; let e = 0; for (const c of n) if (c) e -= c / b.length * Math.log2(c / b.length); let pr = 0; for (const c of b) if (c === 9 || c === 10 || c === 13 || (c >= 32 && c <= 126) || c >= 0xc2) pr++;
  const h = (x) => x.toString(16).padStart(2, '0'), hex = []; for (let o = 0; o < b.length && hex.length < 256; o += 16) { const r = [...b.subarray(o, o + 16)]; hex.push(`${o.toString(16).padStart(8, '0')}  ${r.map(h).join(' ').padEnd(47)}  |${r.map((c) => (c >= 32 && c <= 126 ? String.fromCharCode(c) : '.')).join('')}|`); }
  return { sampled: b.length, truncated: b.length < whole, sha: sha256(b), sig: [...b.subarray(0, 32)].map(h).join(' '), strings, hex, entropy: e, text: !b.length || (!n[0] && pr / b.length >= .85),
    detected: st(0x50, 0x4b, 3, 4) ? 'ZIP-compatible container' : st(0x25, 0x50, 0x44, 0x46) ? 'PDF document' : st(0x89, 0x50, 0x4e, 0x47) ? 'PNG image' : st(0xff, 0xd8, 0xff) ? 'JPEG image' : st(0x47, 0x49, 0x46, 0x38) ? 'GIF image' : st(0x7f, 0x45, 0x4c, 0x46) ? 'ELF executable' : st(0x4d, 0x5a) ? 'DOS/Windows executable' : st(0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66) ? 'SQLite database' : st(0x67, 0x6c, 0x54, 0x46) ? 'Binary glTF scene' : st(0x52, 0x49, 0x46, 0x46) ? 'RIFF container' : st(0x1f, 0x8b) ? 'GZIP stream' : st(0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c) ? '7-Zip archive' : st(0x52, 0x61, 0x72, 0x21) ? 'RAR archive' : dec(b.subarray(0, 6)) === 'solid ' ? 'ASCII STL mesh' : null };
}

/* ---------- preview/ZipDocumentInspector.kt */
export const ZIP_DOCS = new Set('docx docm dotx pptx pptm ppsx xlsx xlsm odt ods odp odg epub'.split(' '));
export const zipDocLabel = (e) => ({ docx: 'Word document', docm: 'Word document', dotx: 'Word document', pptx: 'PowerPoint presentation', pptm: 'PowerPoint presentation', ppsx: 'PowerPoint presentation', xlsx: 'Excel workbook', xlsm: 'Excel workbook', odt: 'OpenDocument text', ods: 'OpenDocument spreadsheet', odp: 'OpenDocument presentation', epub: 'EPUB book' })[e] || 'ZIP-based document';
const shouldRead = (e, l) => /^(docx|docm|dotx)$/.test(e) ? l === 'word/document.xml' || /^word\/(header|footer)/.test(l) || l === 'docprops/core.xml' : /^(pptx|pptm|ppsx)$/.test(e) ? /^ppt\/slides\/slide.*\.xml$/.test(l) || l === 'docprops/core.xml' : /^xls[xm]$/.test(e) ? l === 'xl/sharedstrings.xml' || l === 'xl/workbook.xml' || /^xl\/worksheets\/sheet.*\.xml$/.test(l) || l === 'docprops/core.xml' : /^od[tspg]$/.test(e) ? ['content.xml', 'styles.xml', 'meta.xml'].includes(l) : e === 'epub' && /\.(xhtml|html?|ncx|opf)$/.test(l);
const between = (p, a) => { const i = p.indexOf(a), s = i < 0 ? p : p.slice(i + a.length), j = s.indexOf('.'); return j < 0 ? s : s.slice(0, j); };
export function zipDocSection(ext, path, data, parseXml) {
  const l = path.toLowerCase(); if (path.endsWith('/') || !shouldRead(ext, l)) return null; let t; const strip = () => dec(data).replace(/<[^>]+>/g, ' ');
  if (/\.x?html?$/.test(l)) t = strip(); else { try { const doc = parseXml(dec(data)), o = []; for (const n of doc.getElementsByTagName('*')) if (/^(t|p|text|title|creator|subject|description)$/.test(n.localName || n.nodeName.split(':').pop())) { const v = (n.textContent || '').trim(); if (v) o.push(v); } t = o.length ? o.join('\n') : doc.documentElement.textContent || ''; } catch (e) { t = strip(); } }
  t = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n'); if (!t) return null;
  const name = /slides\/slide/.test(l) ? 'Slide ' + between(path.slice(path.lastIndexOf('/')), 'slide') : /worksheets\/sheet/.test(l) ? 'Sheet ' + between(path.slice(path.lastIndexOf('/')), 'sheet') : l.includes('header') ? 'Header' : l.includes('footer') ? 'Footer' : /(meta|core)\.xml$/.test(l) ? 'Metadata' : ext === 'epub' ? path.split('/').pop() : 'Document content';
  return { name, text: t.slice(0, 200000) };
}
