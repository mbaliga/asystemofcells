// The formats Android opens by itself and a browser does not, with the readers of the site's own file viewer (fylz-vk/). Heavy ones come as chunks, on demand.
import * as C from './fylz-core.js';
import * as V from './fylz-viewer.js';
import { FORMATS, extOf, kindForExt } from './fylz-vk/formats.js';
import { sniff, looksLikeText } from './fylz-vk/sniff.js';
import { extractStrings, findJpegs, decodeTiff, tiffDetails, decodePsd, parseDxf, dxfToSvg, dwgInfo, stepHeader, listTar, gunzip, isTar, listRar } from './fylz-vk/binkit.js';
import { xlsxStrings, xlsxSheet, xlsxSheets, slideText } from './fylz-vk/office.js';
import { openAny, pdfText } from './fylz-pdfany.js';
import { tones } from './fylz-search.js';
import { ic } from './fylz-icons.js';

const el = V.el, frag = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; }, say = (t) => el('p', { class: 'hint', text: t }), facts = (...t) => el('p', { class: 'st' }, ...t.filter(Boolean).map((x) => el('span', { text: x })));
const bar = (...b) => el('div', { class: 'tools' }, ...b), tool = (label, f, on) => { const b = frag('<button type="button"></button>'); b.textContent = label; if (on !== undefined) b.setAttribute('aria-pressed', on); b.onclick = () => f(b); return b; };
const MIME = { mkv: 'video/x-matroska', avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', flv: 'video/x-flv', f4v: 'video/mp4', '3gp': 'video/3gpp', mts: 'video/mp2t', m2ts: 'video/mp2t', mpg: 'video/mpeg', mpeg: 'video/mpeg', ogv: 'video/ogg', mov: 'video/quicktime', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', aif: 'audio/aiff', aiff: 'audio/aiff', amr: 'audio/amr', caf: 'audio/x-caf', mka: 'audio/x-matroska', weba: 'audio/webm', m4a: 'audio/mp4', aac: 'audio/aac', wma: 'audio/x-ms-wma' };

/** the viewer's rule: the name decides while the contents agree with it, or are the container it is built on; otherwise the contents decide */
export function kindOfFile(name, head) {
  const sn = sniff(head.subarray(0, 4096)), byName = extOf(name), BOX = { zip: 1, tif: 1, mp4: 1, webm: 1, gz: 1, ole: 1 }, keep = byName && FORMATS[byName] && (!sn || sn.ext === byName || kindForExt(sn.ext) === kindForExt(byName) || BOX[sn.ext]), ext = keep ? byName : (sn && sn.ext) || byName || '';
  let kind = kindForExt(ext); if (kind === 'hex' && looksLikeText(head)) kind = 'text'; return { kind, ext, label: sn ? sn.label : '' };
}

/* heavy code arrives as a plain script beside this one, so it also works where a page may not fetch */
const got = {}; const here = (() => { const s = document.currentScript; return s && s.src ? s.src.replace(/[^/]*$/, '') : ''; })();
export const script = (path) => got[path] || (got[path] = new Promise((yes, no) => { const s = document.createElement('script'); s.src = here + path; s.onload = () => yes(); s.onerror = () => { delete got[path]; no(Error('That part could not be loaded here.')); }; document.head.append(s); }));
const G = window; const need = async (path, name, what, p) => { if (!G[name]) { const w = say(`Getting the ${what} reader`); p && p.append(w); try { await script(path); } finally { w.remove(); } } return G[name]; };

const all = async (src) => new Uint8Array(await (await src.blob()).arrayBuffer()), dec = (b) => new TextDecoder().decode(b);
/** true when it showed something; throws when the file cannot be read, and the inspector takes over with the reason */
export async function moreView(k, p, cur, info, X, own) {
  const { src } = cur, name = cur.name, kind = k.kind, ext = k.ext;
  if (kind === 'model') return model(p, name, await all(src), ext, X, own);
  if (kind === 'dxf') return dxf(p, name, await all(src), X); if (kind === 'dwg') return dwg(p, await all(src), X); if (kind === 'step') return step(p, await all(src), ext);
  if (kind === 'tiff') { const im = await decodeTiff(await all(src)); return pixels(p, name, im, im.pages > 1 ? `${im.pages} pictures inside, the largest is shown` : ''); }
  if (kind === 'psd') return pixels(p, name, decodePsd(await all(src)), 'The flattened picture saved inside');
  if (kind === 'raw' || kind === 'heic') return raw(p, name, await all(src), kind, X); if (kind === 'hdr') { const M = await need('chunks/model.js', 'FylzModel', 'high range', p); return pixels(p, name, await M.decodeTextureImage(await all(src), ext), ext === 'tga' ? '' : 'High range light, fitted to this screen'); }
  if (kind === 'sqlite') return sqlite(p, await all(src), X); if (/^xls[xm]$/.test(ext)) return sheet(p, src, X); if (/^pp[ts]x$/.test(ext)) return slides(p, src);
  if (kind === 'archive') return packed(p, name, await all(src), ext, X);
  if ((kind === 'video' || kind === 'audio') && MIME[ext]) { info.detected = /^(video|audio)\//.test(info.detected || '') ? info.detected : MIME[ext]; return own.media(p, src, info, cur, X), true; }
  return false;
}

async function model(p, name, bytes, ext, X, own) {
  const wire = /^(obj|stl|ply|off)$/.test(ext); if (wire && !own.solid) { own.mesh(p, name, V.bytesSource(bytes, name), X, tool('Solid', () => { own.solid = true; p.replaceChildren(); model(p, name, bytes, ext, X, own).catch(() => { own.solid = false; p.replaceChildren(); own.mesh(p, name, V.bytesSource(bytes, name), X); }); })); return true; }
  const M = await need('chunks/model.js', 'FylzModel', '3D', p); if (!X.alive()) return true; const head = el('div'), box = el('div', { class: 'cv' }), foot = el('div'); p.append(head, box, foot);
  const m = await M.showModel(box, { name, bytes, ext, dark: document.documentElement.dataset.theme === 'dark', spin: X.spin }); X.keep(() => m.tools.dispose()); const f = m.facts; head.append(facts(f.triangles ? `${f.triangles.toLocaleString()} triangles` : `${f.vertices.toLocaleString()} points`, `${f.meshes} part${f.meshes === 1 ? '' : 's'}`, f.size));
  foot.append(bar(tool('Wireframe', (b) => b.setAttribute('aria-pressed', m.tools.wireframe()), false), tool('Reset view', () => m.tools.reset()), ...(wire ? [tool('App view', () => { own.solid = false; p.replaceChildren(); m.tools.dispose(); model(p, name, bytes, ext, X, own); })] : []))); p.turn = (a) => m.tools.turn(a); return true;
}

/* DXF: the layers can be switched off one by one */
function dxf(p, name, bytes, X) {
  const text = dec(bytes); if (/^AutoCAD Binary DXF/.test(text)) throw Error('Binary DXF is not read here. Saved as ASCII DXF, it opens.'); const d = parseDxf(text), layers = [...new Set(d.entities.map((e) => e.layer).filter(Boolean))], off = new Set(), st = facts(), box = el('div', { class: 'dx', role: 'img', 'aria-label': `Drawing of ${name}` }); let zoom = 1, x = 0, y = 0, full = null;
  const paint = () => { const on = d.entities.filter((e) => !off.has(e.layer)), r = dxfToSvg({ entities: on, blocks: d.blocks }); if (!full) { full = /viewBox="([^"]+)"/.exec(r.svg || ''); if (!r.count || !full) throw Error('No lines, arcs or text were found to draw.'); } box.innerHTML = (r.svg || '').replace(/viewBox="[^"]+"/, `viewBox="${full[1]}"`).replace(/<g [^>]*>/, '<g fill="none" stroke="currentColor" stroke-width="1.1">'); const g = box.firstElementChild; if (g) { g.setAttribute('preserveAspectRatio', 'xMidYMid meet'); g.querySelectorAll('line,polyline,polygon,circle').forEach((q) => q.setAttribute('vector-effect', 'non-scaling-stroke')); }
    st.replaceChildren(el('span', { text: `${r.count.toLocaleString()} pieces` }), el('span', { text: `${Math.round(+full[1].split(' ')[2] / 1.06).toLocaleString()} units wide` }), el('span', { text: `${layers.length} layers` })); place(); };
  const place = () => { const g = box.firstElementChild; if (g) g.style.transform = `translate(${x}px,${y}px) scale(${zoom})`; };
  p.append(st, box); paint(); const by = (k) => { zoom = Math.max(1, Math.min(12, zoom * k)); if (zoom === 1) x = y = 0; place(); };
  let last = null; box.addEventListener('pointerdown', (e) => { last = [e.clientX, e.clientY]; try { box.setPointerCapture(e.pointerId); } catch (q) {} }); box.addEventListener('pointermove', (e) => { if (!last || zoom === 1) return; x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; place(); }); for (const q of ['pointerup', 'pointercancel']) box.addEventListener(q, () => { last = null; });
  box.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); by(Math.exp(-e.deltaY * .01)); }, { passive: false }); p.zoom = by;
  p.append(bar(tool('Closer', () => by(1.6)), tool('Farther', () => by(1 / 1.6)), ...layers.slice(0, 24).map((l) => tool(l[0] + l.slice(1).toLowerCase(), (b) => { off.has(l) ? off.delete(l) : off.add(l); b.setAttribute('aria-pressed', !off.has(l)); paint(); }, true)))); return true;
}
function dwg(p, b, X) { const d = dwgInfo(b); if (!d.preview) throw Error(`${d.version} drawing. DWG is a closed format and this one carries no preview picture.`); const u = URL.createObjectURL(new Blob([d.preview.bytes], { type: 'image/' + d.preview.type })); X.keep(() => URL.revokeObjectURL(u)); p.append(facts(d.version, 'the preview picture saved inside'), el('div', { class: 'im' }, el('img', { src: u, alt: 'The preview saved inside the drawing' }))); return true; }
function step(p, b, ext) { const t = dec(b), h = /^st/.test(ext) ? stepHeader(t) : {}, clean = (s) => (s || '').replace(/['()]/g, '').replace(/,+/g, ', ').replace(/^, |, $/g, ''); p.append(facts(h.entities && `${h.entities.toLocaleString()} entities`, clean(h.schema).split(' ')[0], clean(h.description).slice(0, 60)), say('The Fylz viewer draws STEP. This page reads its text.'), el('div', { class: 'sc mono', text: t.slice(0, 60000) })); return true; }
function canvasOf({ width, height, rgba }) { const c = document.createElement('canvas'); c.width = width; c.height = height; c.getContext('2d').putImageData(new ImageData(rgba, width, height), 0, 0); return c; }
function pixels(p, name, im, extra) { const c = canvasOf(im); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Preview of ' + name); p.append(facts(`${im.width} × ${im.height}`, extra), el('div', { class: 'im' }, c)); return true; }
async function raw(p, name, b, kind, X) {
  let blob = null, note = ''; if (kind === 'heic') { try { await createImageBitmap(new Blob([b], { type: 'image/heic' })); blob = new Blob([b], { type: 'image/heic' }); } catch (e) {} }
  if (!blob) { const j = findJpegs(b)[0]; if (!j) throw Error(kind === 'heic' ? 'This browser cannot decode HEIC. An Android phone can, and so can Safari.' : 'This raw file carries no preview picture to show.'); const d = tiffDetails(b); blob = new Blob([b.subarray(j.start, j.end)], { type: 'image/jpeg' }); note = ['the camera’s own preview', d.Make, d.Model, d.Date].filter(Boolean).join(', '); }
  const u = URL.createObjectURL(blob); X.keep(() => URL.revokeObjectURL(u)); if (note) p.append(facts(note)); p.append(el('div', { class: 'im' }, el('img', { src: u, alt: 'Preview of ' + name }))); return true;
}
/* tables */
const grid = (p, rows, X) => { const g = new V.DataGrid({ parent: p, rows, editable: false, hasHeader: true }); X.keep(() => g.destroy()); return g; };
async function sqlite(p, bytes, X) {
  const init = await need('chunks/sqlite.js', 'FylzSqlite', 'database', p), SQL = await init(); if (!X.alive()) return true; const db = new SQL.Database(bytes); X.keep(() => db.close());
  const things = (db.exec("select name,type from sqlite_master where type in ('table','view') and name not like 'sqlite_%' order by type,name")[0] || { values: [] }).values; if (!things.length) throw Error('This database has no tables.');
  const holder = el('div', { class: 'fv-csv' }), st = facts(), id = (n) => `"${String(n).replace(/"/g, '""')}"`, show = (sql) => { const r = db.exec(sql).pop(); holder.replaceChildren(); if (!r) { st.textContent = 'Done. Nothing came back.'; return; } grid(holder, [r.columns, ...r.values.map((v) => v.map((x) => (x instanceof Uint8Array ? C.bytes(x.length) + ' of bytes' : x == null ? '' : String(x))))], X); st.textContent = `${r.values.length.toLocaleString()} rows × ${r.columns.length} cols`; };
  const tabs = bar(...things.map(([n, t], i) => tool(n.replace(/_/g, ' '), (b) => { [...tabs.children].forEach((c) => c.setAttribute('aria-pressed', c === b)); inp.value = `select * from ${/^\w+$/.test(n) ? n : id(n)} limit 500`; show(inp.value); }, i === 0))), inp = el('input', { type: 'text', 'aria-label': 'Your own query', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'go' }), form = el('form', { class: 'sql' }, inp, frag('<button type="submit" class="tb">Run</button>')); form.onsubmit = (e) => { e.preventDefault(); try { show(inp.value); } catch (x) { st.textContent = x.message; } };
  p.append(tabs, holder, st, form); inp.value = `select * from ${/^\w+$/.test(things[0][0]) ? things[0][0] : id(things[0][0])} limit 500`; show(inp.value); return true;
}
async function sheet(p, src, X) {
  const z = await V.openZip(src); if (!z) throw Error('The document container could not be read safely.'); const e = (n) => z.entries.find((x) => x.path === n), rd = async (n) => (e(n) ? dec(await z.extract(e(n))) : ''); const list = xlsxSheets(await rd('xl/workbook.xml'), await rd('xl/_rels/workbook.xml.rels')), shared = xlsxStrings(await rd('xl/sharedStrings.xml')); if (!list.length) throw Error('No sheets were found in this workbook.');
  const holder = el('div', { class: 'fv-csv' }), st = facts(), show = async (i) => { const rows = xlsxSheet(await rd(list[i].path), shared); holder.replaceChildren(); if (rows.length) grid(holder, rows, X); st.textContent = rows.length ? `${rows.length} rows × ${Math.max(...rows.map((r) => r.length))} cols` : 'This sheet is empty.'; };
  const tabs = bar(...list.map((s, i) => tool(s.name, (b) => { [...tabs.children].forEach((c) => c.setAttribute('aria-pressed', c === b)); show(i); }, i === 0))); p.append(tabs, holder, st); await show(0); return true;
}
async function slides(p, src) {
  const z = await V.openZip(src); if (!z) throw Error('The document container could not be read safely.'); const S = z.entries.filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.path)).sort((a, b) => +a.path.match(/\d+/)[0] - +b.path.match(/\d+/)[0]); if (!S.length) throw Error('No slides were found.');
  const d = el('div', { class: 'sc' }); for (let i = 0; i < S.length; i++) { const t = slideText(dec(await z.extract(S[i]))).split('\n'); d.append(el('div', { class: 'sl' }, el('span', { class: 'v sm', text: String(i + 1) }), el('div', {}, el('h3', { text: t[0] || 'No words on this one' }), el('p', { text: t.slice(1).join('\n') })))); } p.append(d); return true;
}
/* archives */
export function listing(p, title, entries, take, X) {
  const d = el('div', { class: 'sc' }), files = entries.filter((e) => !e.dir), msg = el('p', { class: 'note', hidden: true }); d.append(el('h3', { text: title }), el('p', { class: 'v sm', style: 'margin-bottom:10px', text: `${files.length} file${files.length === 1 ? '' : 's'} · ${C.kib(files.reduce((s, e) => s + (e.size || 0), 0))} expanded` }));
  for (const e of files.slice(0, 500)) { const r = frag(take ? `<button type="button" class="ar">${ic('file', 20)}</button>` : `<div class="ar">${ic('file', 20)}</div>`); r.append(el('span', { text: e.path }), el('span', { class: 'v sm', text: C.kib(e.size || 0) })); if (take) r.onclick = async () => { try { const n = e.path.split('/').pop(); X.nest(V.bytesSource(await take(e), n, C.mimeOf(n))); } catch (x) { msg.hidden = false; msg.textContent = x.message; } }; d.append(r); } if (files.length > 500) d.append(say(`and ${files.length - 500} more`)); d.append(msg); p.append(d); return true;
}
async function packed(p, name, bytes, ext, X) {
  let a; try { const R = await need('chunks/archive.js', 'FylzArchive', 'archive', p); a = await R.open(bytes, name); } catch (e) { if (ext === 'rar') return listing(p, 'RAR archive', listRar(bytes).map((x) => ({ path: x.name, ...x })), null, X); throw Error(typeof e === 'string' || !e.message ? 'This archive could not be unpacked here.' : e.message); }
  if (!X.alive()) { a.close(); return true; } X.keep(() => a.close()); if (!a.list.length) throw Error('Nothing was found inside this archive.'); listing(p, `${ext.toUpperCase()} archive`, a.list, a.locked ? null : (e) => a.extract(e), X); if (a.locked) p.append(say('Locked with a password. The names show, the contents stay shut.')); return true;
}
/* PDFs with their own fonts inside */
export async function anyPdf(p, src, X, view) { const d = openAny(await all(src)); if (!X.alive()) return; view(p, { count: d.count, size: d.size, prepare: d.prepare, draw: d.draw, stand: true }, X); }

/* ---------- small pictures for the grid ---------- */
const S = 220, fitTo = (src, w, h) => { const c = document.createElement('canvas'), k = Math.min(1, S / Math.min(w, h)); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); if (g) g.drawImage(src, 0, 0, c.width, c.height); return c; };
const frame = (blob) => new Promise((yes, no) => { const v = document.createElement('video'), u = URL.createObjectURL(blob), end = (f) => { clearTimeout(t); try { f(); } catch (e) { no(e); } v.removeAttribute('src'); URL.revokeObjectURL(u); }, t = setTimeout(() => end(() => no(Error('slow'))), 6000); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) * .3); }; v.onseeked = () => end(() => yes(fitTo(v, v.videoWidth, v.videoHeight))); v.onerror = () => end(() => no(Error('codec'))); v.src = u; });
const TH = new WeakMap();
/** a canvas showing the file, or null: DXF, video, PSD, TIFF, camera raw and meshes */
export function moreThumb(n) {
  const had = TH.get(n); if (had && had.blob === n.blob) return had.p; const e = C.compoundExt(n.name), k = FORMATS[e], size = n.size;
  const p = (async () => { if (n.wait || !k || size > 40 * 1048576) return null; try {
    if (k === 'video') { try { return await frame(new Blob([n.blob], { type: MIME[e] || n.mime })); } catch (x) { if (n.alt) return await frame(n.alt); return null; } }
    if (!/^(psd|tiff|raw|dxf|model)$/.test(k) || size > 24 * 1048576) return null; const b = new Uint8Array(await n.blob.arrayBuffer());
    if (k === 'psd' || k === 'tiff') { const im = k === 'psd' ? decodePsd(b) : await decodeTiff(b); return fitTo(canvasOf(im), im.width, im.height); }
    if (k === 'raw') { const j = findJpegs(b)[0]; if (!j) return null; const m = await createImageBitmap(new Blob([b.subarray(j.start, j.end)], { type: 'image/jpeg' })); return fitTo(m, m.width, m.height); }
    if (k === 'dxf') return lines(b); if (/^(obj|stl|ply|off)$/.test(e) && size < 3e6) return wires(n.name, b);
  } catch (x) {} return null; })(); TH.set(n, { blob: n.blob, p }); return p;
}
const sheet2 = () => { const c = document.createElement('canvas'); c.width = 176; c.height = 216; const g = c.getContext('2d'); if (g) { g.fillStyle = '#F8FAFC'; g.fillRect(0, 0, 176, 216); g.lineWidth = 1; g.lineJoin = 'round'; } return [c, g]; };
function lines(b) { const r = dxfToSvg(parseDxf(dec(b))), [c, g] = sheet2(); if (!r.count || !g) return null; const v = /viewBox="([^"]+)"/.exec(r.svg)[1].split(' ').map(Number), k = Math.min(168 / v[2], 208 / v[3]), k2 = Math.max(k, Math.min(1.5 * k, 208 / v[3])), X = (x) => 88 + (x - v[0] - v[2] / 2) * k2, Y = (y) => 108 + (y - v[1] - v[3] / 2) * k2; g.strokeStyle = '#1D3156'; g.beginPath(); for (const m of r.svg.matchAll(/<(line|polyline|polygon)[^>]*?(?:x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"|points="([^"]+)")/g)) { if (m[6]) { m[6].split(' ').forEach((q, i) => { const [x, y] = q.split(',').map(Number); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); }); if (m[1] === 'polygon') g.closePath(); } else { g.moveTo(X(+m[2]), Y(+m[3])); g.lineTo(X(+m[4]), Y(+m[5])); } } g.stroke(); return c; }
function wires(name, b) { const m = C.parseMesh(name, b), N = C.normalize(m.v), [c, g] = sheet2(); if (!g) return null; g.strokeStyle = '#1D3156'; g.globalAlpha = m.e.length > 4000 ? .35 : .7; g.lineWidth = .7; g.beginPath(); const P = N.map((q) => C.project(q, -.45, .65)); for (const [i, j] of m.e) { g.moveTo(88 + P[i][0] * 250, 108 - P[i][1] * 250); g.lineTo(88 + P[j][0] * 250, 108 - P[j][1] * 250); } g.stroke(); return c; }

/* ---------- what the search may know about a file, beyond its name ---------- */
const AB = new WeakMap(), TEXTY = /^(txt|md|markdown|mdx|csv|tsv|json|jsonl|xml|ya?ml|toml|ini|log|html?|css|js|ts|tsx|jsx|py|kt|kts|java|c|h|cpp|rs|go|rb|php|sh|sql|srt|vtt|ics|vcf|gpx|kml|geojson|eml|ipynb|step|stp|gcode|tex|svg|conf|cfg|properties|diff|patch|)$/i;
export const known = (n) => { const a = AB.get(n); return a && a.blob === n.blob ? a : (() => { const x = { blob: n.blob, words: null, tones: null }; AB.set(n, x); return x; })(); };
export async function readWords(n) {
  const a = known(n); if (a.words !== null || n.dir) return a; a.words = ''; if (n.size > 24 * 1048576) return a; const e = C.compoundExt(n.name);
  try { const b = new Uint8Array(await n.blob.slice(0, 24 * 1048576).arrayBuffer()), t = (x) => new TextDecoder().decode(x.subarray(0, 1048576)), xml = (s) => s.replace(/<\/(a:p|w:p|text:p|text:h|p|h\d|si|row)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ');
    if (e === 'pdf') a.words = pdfText(b); else if (e === 'dxf') a.words = [...parseDxf(t(b)).entities].filter((x) => x.text).map((x) => x.text).join('\n');
    else if (b[0] === 0x50 && b[1] === 0x4b) { const z = await V.openZip(V.bytesSource(b, n.name)), o = []; if (z) { const doc = /^(docx|xlsx|pptx|odt|ods|odp|epub)$/.test(e); for (const x of z.entries) { if (!doc) o.push(x.path); if (!x.dir && x.size < 1048576 && (doc ? /(document|sharedStrings|slide\d+|content|chapter[^/]*)\.x?html?$|(document|sharedStrings|sheet\d+|slide\d+|content)\.xml$|\.xhtml$/.test(x.path) : /\.(md|txt|csv|json)$/.test(x.path))) o.push(xml(t(await z.extract(x)))); } } a.words = o.join('\n'); }
    else if (e === 'tar') a.words = listTar(b).map((x) => x.name).join('\n'); else if (e === 'tar.gz' || e === 'tgz') { const u = await gunzip(b); if (isTar(u)) a.words = listTar(u).map((x) => x.name).join('\n'); }
    else if (TEXTY.test(e === n.name.toLowerCase() ? '' : e) && looksLikeText(b)) a.words = t(b); else if (FORMATS[e] === 'sqlite' || !FORMATS[e]) a.words = extractStrings(b.subarray(0, 262144), { min: 4, limit: 400 }).join('\n');
  } catch (x) {} return a;
}
export async function readTones(n) {
  const a = known(n); if (a.tones || n.dir) return a; a.tones = {}; try { let s = null; if (n.kind === 'IMAGE' || n.sees) { const b = n.blob; if (/svg/.test(n.mime)) { s = await new Promise((y, no) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => { URL.revokeObjectURL(u); y(i); }; i.onerror = no; i.src = u; }); } else s = await createImageBitmap(b); } else s = await moreThumb(n); if (s && !/^(dxf|model)$/.test(FORMATS[C.compoundExt(n.name)])) { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(s, 0, 0, 48, 48); a.tones = tones(g.getImageData(0, 0, 48, 48).data); } } catch (x) {} return a;
}
