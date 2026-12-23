// Search. The app's own operators (search/SearchQuery.kt: names, ext:, type:, size:, content:, "a phrase") come first and work as they do there.
// On top of them, plain sentences: each thing understood becomes one condition with its place in the text, so it can be shown and taken off again.
import * as C from './fylz-core.js';
import { F } from './fylz-formats.js';

const DAY = 864e5, MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], WD = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const cap = (s) => s[0].toUpperCase() + s.slice(1), start = (d) => { d = new Date(d); d.setHours(0, 0, 0, 0); return d; }, add = (d, n) => { d = new Date(d); d.setDate(d.getDate() + n); return d; };
const CODE = new Set('gradle kts kt java py js mjs cjs jsx ts tsx html htm css scss sass less sql sh bash zsh fish bat cmd ps1 c h cc cpp cxx hpp rs go rb php swift dart lua r jl cmake graphql proto smali'.split(' '));
const fam = (n) => (n.dir ? 'DIRECTORY' : C.describe(n.name, n.mime, n.kind)[0]), ex = (n) => C.compoundExt(n.name);
const by = (...f) => (n) => f.includes(fam(n)), has = (s) => { const e = new Set(s.split(' ')); return (n) => !n.dir && e.has(ex(n)); };
/** what people call things, against the app's own families of formats */
export const KINDS = [
  ['photos', 'image', 'Photos and pictures', 'photo picture pic image shot snap', (n) => n.kind === 'IMAGE' || by('IMAGE')(n) || (/^image\//.test(n.mime) && !n.dir)],
  ['videos', 'video', 'Videos', 'video movie clip film', by('VIDEO')],
  ['sounds', 'audio', 'Sounds', 'sound song track recording audio music tune voice', by('AUDIO')],
  ['PDFs', 'pdf', 'PDFs', 'pdf', by('PDF')],
  ['documents', 'description', 'Documents', 'document doc letter paper report', (n) => by('PDF', 'OFFICE', 'EBOOK', 'MARKDOWN')(n) && !has('xlsx xls ods csv tsv pptx ppt odp')(n)],
  ['spreadsheets', 'table', 'Spreadsheets', 'spreadsheet sheet table', has('xlsx xlsm xls ods csv tsv numbers')],
  ['slides', 'slides', 'Slides', 'slide presentation deck', has('pptx pptm ppsx ppt odp key')],
  ['3D models', 'cube', '3D models', '3d model mesh print', (n) => by('MODEL_3D')(n) || has('gcode gco')(n)],
  ['drawings', 'draw', 'Drawings', 'drawing plan blueprint cad', by('CAD_2D')],
  ['archives', 'archive', 'Archives', 'archive zip', by('ARCHIVE')],
  ['databases', 'data', 'Databases', 'database', by('DATABASE')],
  ['code', 'code', 'Code', 'code script program source', (n) => !n.dir && CODE.has(ex(n))],
  ['notes', 'text', 'Notes and text', 'note text', (n) => by('MARKDOWN')(n) || has('txt text log rtf')(n)],
  ['books', 'book', 'Books', 'book ebook', by('EBOOK')],
  ['fonts', 'font', 'Fonts', 'font typeface', by('FONT')],
  ['folders', 'folder', 'Folders', 'folder directory', (n) => n.dir],
].map(([say, icon, label, words, test]) => ({ say, icon, label, words: words.split(' '), test }));
const LOOSE = /^(letter|report|paper|print|shot|snap|plan|source|voice|table|deck|sheet|mesh|track|tune|note|script|program)$/; // on their own these are more likely part of a name
const KW = new Map(KINDS.flatMap((k) => k.words.flatMap((w) => [...(LOOSE.test(w) ? [] : [[w, k]]), [w.endsWith('y') ? w.slice(0, -1) + 'ies' : w + 's', k]])));
export const COLORS = [['red', '#D2452F'], ['orange', '#EE8A2A'], ['yellow', '#F2C641'], ['green', '#5E9A4E'], ['teal', '#2E9C95'], ['blue', '#2F63B8'], ['purple', '#7C5AA8'], ['pink', '#EC93A6'], ['brown', '#80553A'], ['black', '#14161A'], ['gray', '#8D929A'], ['white', '#F6F4EF']];
const CW = { red: 'red', crimson: 'red', scarlet: 'red', orange: 'orange', yellow: 'yellow', gold: 'yellow', golden: 'yellow', green: 'green', teal: 'teal', turquoise: 'teal', cyan: 'teal', blue: 'blue', navy: 'blue', purple: 'purple', violet: 'purple', pink: 'pink', brown: 'brown', black: 'black', dark: 'black', gray: 'gray', grey: 'gray', white: 'white' };
const EXTS = new Set([...new Set(Object.values(F).flat()), 'gcode', 'gco', 'dxf', 'glb', 'tar.gz'].filter((e) => e.length > 1 && !/^(key|one|com|numbers|pages|raw|text|env|log|patch|agent|prompt|instructions|x|dot|orc|exe|a|o|ko|app|gem|snap|war|ear|war|img|cur|pub|sit|cat|ass|sub|lib|bin|class|so|as|ac|cob|dem|obj3d|r|c|h|b)$/.test(e)));
const STOP = new Set('a an the my our your me i we is are was were be of in on at to for from by with and or that which who have has had show find get list give all any every some file files thing things please there here it its them those these did do does where what when taken made saved downloaded got sent ones one kind sort type color colour colored coloured colors colours ordered sorted first just only see look open big-ish'.split(' '));
const MENTION = /^(mention|mentions|mentioning|contain|contains|containing|say|says|saying|about|include|includes|including|talk|talks)$/, MORE = /^(bigger|larger|heavier|more|over|above|greater)$/, LESS = /^(smaller|less|under|below|lighter)$/, U = { b: 1, byte: 1, bytes: 1, k: 1024, kb: 1024, m: 1048576, mb: 1048576, meg: 1048576, megs: 1048576, megabytes: 1048576, g: 1073741824, gb: 1073741824, gigs: 1073741824 };
const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, few: 3 }, val = (s) => NUM[s] || (/^\d+(\.\d+)?$/.test(s || '') ? +s : 0);

/** text -> { parts, sort }.  A part: { key, label, from, to, group, test(node, about) }.  `about` holds what was read from the file: { words, tones }. */
export function understand(text, { now = Date.now(), nodes = [] } = {}) {
  const T = [], re = /"[^"]*"?|\S+/g; let m; while ((m = re.exec(text))) { const raw = m[0], lead = /^[(,]*/.exec(raw)[0].length, body = raw[0] === '"' ? raw : raw.slice(lead).replace(/[,.;:!?)]+$/, (x) => (/^content:$/i.test(raw) ? x : '')); if (body) T.push({ w: body.toLowerCase(), raw: body, a: m.index + lead, b: m.index + lead + body.length }); }
  const parts = [], w = (i) => (T[i] ? T[i].w : ''), put = (i, n, key, label, group, test) => { parts.push({ key, label, group, test, from: T[i].a, to: T[i + n - 1].b }); return i + n; }; let sort = null, inside = false;
  const today = start(now), range = (i, n, label, a, b) => put(i, n, 'date', label, 'date' + parts.length, (x) => x.mtime >= +a && x.mtime < +b), S = nodes.filter((n) => !n.dir).map((n) => n.size).sort((a, b) => a - b), q = (p) => S[Math.min(S.length - 1, Math.floor(S.length * p))] || 0;
  const month = (y, k) => [new Date(y, k, 1), new Date(y, k + 1, 1)], unit = (s) => ({ day: 1, week: 7, month: 30, year: 365 }[(s || '').replace(/s$/, '')]);
  const mName = (s) => (s.length > 2 && s !== 'mar' && s !== 'may' ? MON.findIndex((x) => x.startsWith(s) && (s.length === 3 || s === x || (s === 'sept' && x === 'september'))) : s === 'may' || s === 'mar' ? MON.findIndex((x) => x.startsWith(s)) : -1);
  const said = (i) => { // a moment in time, as [words used, start, end, label]
    const y = today.getFullYear(), k = today.getMonth(), a = w(i), b = w(i + 1), c = w(i + 2);
    if (a === 'today') return [1, today, add(today, 1), 'Today']; if (a === 'yesterday') return [1, add(today, -1), today, 'Yesterday']; if (a === 'recent' || a === 'recently' || a === 'lately') return [1, add(today, -7), add(today, 1), 'The last 7 days'];
    if ((a === 'last' || a === 'past' || a === 'previous') && val(b) && unit(c)) return [3, add(today, -val(b) * unit(c)), add(today, 1), `The last ${val(b)} ${c}`];
    if (/^(this|last|past|previous)$/.test(a)) { const L = a !== 'this', d0 = add(today, -((today.getDay() + 6) % 7)); if (b === 'week') return [2, L ? add(d0, -7) : d0, L ? d0 : add(d0, 7), L ? 'Last week' : 'This week']; if (b === 'weekend') { const s = add(d0, L || today.getDay() === 0 || today.getDay() > 5 ? 5 - (L && (today.getDay() === 0 || today.getDay() === 6) ? 7 : L ? 7 : 0) : 5); return [2, s, add(s, 2), L ? 'Last weekend' : 'This weekend']; } if (b === 'month') { const r = month(y, k - (L ? 1 : 0)); return [2, ...r, (L ? 'Last month, ' : 'This month, ') + cap(MON[r[0].getMonth()])]; } if (b === 'year') { const Y = y - (L ? 1 : 0); return [2, new Date(Y, 0, 1), new Date(Y + 1, 0, 1), L ? 'Last year' : 'This year']; } const j = mName(b); if (j >= 0) { const Y = L ? (j < k ? y : y - 1) : y, r = month(Y, j); return [2, ...r, `${cap(MON[j])} ${Y}`]; } const d = WD.indexOf(b); if (d >= 0) { const s = add(today, -(((today.getDay() - d + 7) % 7) || 7)); return [2, s, add(s, 1), cap(b)]; } }
    const d = WD.indexOf(a); if (d >= 0) { const s = add(today, -((today.getDay() - d + 7) % 7)); return [1, s, add(s, 1), cap(a)]; }
    const j = mName(a); if (j >= 0 && (a !== 'may' && a !== 'mar' || i === 0 || /^(in|from|since|before|after|during)$/.test(w(i - 1)))) { const yy = /^(19|20)\d\d$/.test(b) ? +b : j > k ? y - 1 : y, r = month(yy, j); return [/^(19|20)\d\d$/.test(b) ? 2 : 1, ...r, `${cap(MON[j])} ${yy}`]; }
    if (/^(19|20)\d\d$/.test(a)) return [1, new Date(+a, 0, 1), new Date(+a + 1, 0, 1), a];
    if (val(a) && unit(b) && c === 'ago') { const s = add(today, -val(a) * unit(b)), wide = unit(b) > 1 ? Math.ceil(unit(b) / 2) : 0; return [3, add(s, -wide), add(s, wide + 1), `Around ${s.toLocaleDateString([], { day: 'numeric', month: 'short' })}`]; }
    return null;
  };
  const size = (i) => { const a = w(i), g = /^(\d+(?:\.\d+)?)([a-z]+)$/.exec(a); if (g && U[g[2]]) return [1, +g[1] * U[g[2]], C.bytes(+g[1] * U[g[2]])]; const v = val(a); return v && U[w(i + 1)] ? [2, v * U[w(i + 1)], C.bytes(v * U[w(i + 1)])] : null; };
  for (let i = 0; i < T.length;) {
    const a = w(i), b = w(i + 1), raw = T[i].raw; let r;
    // the app's own operators
    if (a === 'content:') { inside = true; i++; continue; }
    if (/^(ext|type|size):./.test(a)) { const o = C.parseQuery(raw), ok = o.ext.size || o.kinds.size || o.min !== null || o.max !== null; if (ok) { i = put(i, 1, 'app', raw, /^size/.test(a) ? 'size' + i : 'what', (n) => C.matches(o, n)); continue; } }
    if (a[0] === '"') { const p = raw.replace(/"/g, '').trim(); if (p) { i = put(i, 1, 'words', `Says “${p}”`, 'w' + i, (n, k) => says(n, k, p.toLowerCase(), 0)); continue; } i++; continue; }
    // what is in the text
    if (MENTION.test(a) && T[i + 1]) { let j = i + 1; const got = []; if (w(j) === 'about' || w(j) === 'the' || w(j) === 'word') j++; const j0 = j; while (T[j] && got.length < 5 && !(j > j0 && (/^(from|in|bigger|larger|smaller|over|under|since|before|after|and|or|that|this|last)$/.test(w(j)) || (KW.has(w(j)) && w(j).endsWith('s')) || said(j)))) got.push(T[j++].raw.replace(/"/g, '')); if (got.length) { const p = got.join(' '); i = put(i, j - i, 'words', `Mentions “${p}”`, 'w' + i, (n, k) => says(n, k, p.toLowerCase(), 0)); continue; } }
    if ((a === 'called' || a === 'named') && b) { const p = T[i + 1].raw.toLowerCase(); i = put(i, 2, 'name', `Named “${p}”`, 'n' + i, (n) => n.name.toLowerCase().includes(p)); continue; }
    // how old
    if (/^(since|after|before|until)$/.test(a) && (r = said(i + 1))) { const after = a === 'since' || a === 'after', from = a === 'after' ? r[2] : r[1]; i = range(i, r[0] + 1, `${cap(a)} ${r[3]}`, after ? from : new Date(0), after ? add(today, 1) : a === 'until' ? r[2] : r[1]); continue; }
    if ((a === 'older' || a === 'newer') && b === 'than' && val(w(i + 2)) && unit(w(i + 3))) { const s = add(today, -val(w(i + 2)) * unit(w(i + 3))), o = a === 'older'; i = range(i, 4, `${cap(a)} than ${val(w(i + 2))} ${w(i + 3)}`, o ? new Date(0) : s, o ? s : add(today, 1)); continue; }
    if ((r = said(i))) { i = range(i, r[0], r[3], r[1], r[2]); continue; }
    // how big
    if (MORE.test(a) || LESS.test(a)) { const t = b === 'than' ? 2 : 1, z = size(i + t), up = MORE.test(a); if (z) { i = put(i, t + z[0], 'size', `${up ? 'Over' : 'Under'} ${z[2]}`, 'size' + i, (n) => !n.dir && (up ? n.size > z[1] : n.size < z[1])); continue; } }
    if (/^(big|large|huge|heavy)$/.test(a)) { const v = q(.75); i = put(i, 1, 'size', `Big for this folder, over ${C.bytes(v)}`, 'size' + i, (n) => !n.dir && n.size >= v); continue; }
    if (/^(small|tiny|little)$/.test(a)) { const v = q(.25); i = put(i, 1, 'size', `Small for this folder, under ${C.bytes(v)}`, 'size' + i, (n) => !n.dir && n.size <= v); continue; }
    if (/^(newest|latest|oldest|biggest|largest|smallest)$/.test(a)) { sort = { field: /est$/.test(a) && /new|lat|old/.test(a) ? 'MODIFIED' : 'SIZE', desc: !/old|small/.test(a), foldersFirst: false }; i = put(i, 1, 'sort', cap(a) + ' first', 'sort', (n) => !n.dir); continue; }
    // colors and kinds
    if (Object.hasOwn(CW, a)) { const c = CW[a]; i = put(i, 1, 'color', cap(c), 'color', (n, k) => !!(k && k.tones && k.tones[c] >= NEED[c])); parts[parts.length - 1].color = c; continue; }
    if (a === '3d') { const k = KW.get('3d'), n = /^(model|print|file|mesh)(e?s)?$/.test(b) ? 2 : 1; i = put(i, n, 'kind', k.label, 'what', k.test); parts[parts.length - 1].icon = k.icon; continue; }
    const e = a.replace(/^\./, ''), e1 = e.replace(/s$/, ''), isE = (x) => EXTS.has(x) && !(KW.has(a) && x !== 'pdf'); if (a !== 'pdf' && a !== 'pdfs' && (isE(e) || (isE(e1) && e.endsWith('s')))) { const x = isE(e) ? e : e1; i = put(i, 1, 'ext', '.' + x, 'what', (n) => !n.dir && (ex(n) === x || n.ext.toLowerCase() === x)); continue; }
    if (KW.has(a)) { const k = KW.get(a); if (a === 'text' && /^(in|of)$/.test(w(i - 1))) { i++; continue; } i = put(i, 1, 'kind', k.label, 'what', k.test); parts[parts.length - 1].icon = k.icon; continue; }
    if (STOP.has(a)) { i++; continue; }
    const p = a; i = put(i, 1, inside ? 'words' : 'any', inside ? `Says “${raw}”` : raw, 'w' + i, (n, k) => n.name.toLowerCase().includes(p) || says(n, k, p, inside ? 0 : 3));
  }
  // "red paint" is about words, "red photos" is about color: a color next to loose words, with no picture asked for, is one of the words
  if (parts.some((p) => p.key === 'any' || p.key === 'words') && !parts.some((p) => p.key === 'kind' && /Photos|Videos/.test(p.label))) parts.forEach((p, i) => { if (p.key !== 'color') return; const t = text.slice(p.from, p.to), l = t.toLowerCase(); parts[i] = { key: 'any', label: t, group: 'c' + i, from: p.from, to: p.to, test: (n, k) => n.name.toLowerCase().includes(l) || says(n, k, l, 3) }; });
  return { parts, sort, reads: parts.some((p) => p.key === 'words' || p.key === 'any' && (p.to - p.from) >= 3), sees: parts.some((p) => p.key === 'color') };
}
const says = (n, k, p, min) => p.length >= min && n.name.toLowerCase().includes(p) || (p.length >= min && !!(k && k.words && k.words.toLowerCase().includes(p)));
/** conditions of the same group are alternatives (photos or videos); different groups all have to hold */
export function keeps(u, n, about) { const g = new Map(); for (const p of u.parts) g.set(p.group, (g.get(p.group) || false) || !!p.test(n, about)); return [...g.values()].every(Boolean); }
/** the line a word was found on, as SearchHit.snippet has it */
export function snippet(u, n, about) { if (!about || !about.words) return ''; for (const p of u.parts) { const t = /“(.+)”/.exec(p.label), s = (p.key === 'any' ? p.label : p.key === 'words' && t ? t[1] : '').toLowerCase(); if (!s || (p.key === 'any' && n.name.toLowerCase().includes(s))) continue; const l = about.words.split(/\n/).find((x) => x.toLowerCase().includes(s)); if (l) { const i = l.toLowerCase().indexOf(s), a = Math.max(0, i - 30); return (a ? '…' : '') + l.slice(a, a + 110).replace(/\s+/g, ' ').trim(); } } return ''; }

/* ---------- the colors in a picture ---------- */
/** how much of the picture has to be a color before it counts; loud colors need less of it than quiet ones */
export const NEED = { red: .035, orange: .16, yellow: .09, green: .12, teal: .14, blue: .14, purple: .14, pink: .12, brown: .16, black: .38, gray: .4, white: .3 };
export function tones(px) {
  const o = Object.fromEntries(COLORS.map(([c]) => [c, 0])); let n = 0;
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue; n++; const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; let h = 0; if (d) h = 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
    let c; if (hi < .2) c = 'black'; else if (d < .07 || s < .1) c = l > .82 ? 'white' : l < .16 ? 'black' : 'gray'; else if (l > .9) c = 'white'; else if (h < 16 || h >= 346) c = l > .74 ? 'pink' : l < .22 ? 'brown' : s < .5 ? 'brown' : 'red'; else if (h < 42) c = l < .36 || (s < .42 && l < .6) ? 'brown' : 'orange'; else if (h < 66) c = l < .25 ? 'brown' : 'yellow'; else if (h < 158) c = 'green'; else if (h < 194) c = 'teal'; else if (h < 252) c = 'blue'; else if (h < 292) c = 'purple'; else c = 'pink';
    o[c]++;
  }
  for (const k in o) o[k] = n ? o[k] / n : 0; return o;
}
