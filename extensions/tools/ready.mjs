#!/usr/bin/env node
// Is an extension or a theme ready to be shown to people? This holds the marketing checklist (extensions/MARKETING.md) in code.
//   node extensions/tools/ready.mjs                      every page that has been started
//   node extensions/tools/ready.mjs clackpad/raised-frets  one of them, with everything that is still open
// The checks named A are worked out here. The ones named E need a person or a review thread to look, and are kept in review.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrast, isHex } from './color.mjs';
import { CELL } from './theme-logo.mjs';

export const LOOK = {
  E1: 'Installed from the store file on a clean copy of the app, and it does what the headline says',
  E2: 'Switched off and removed, everything is back as it was',
  E3: 'In the app: light, dark, the largest text size and a screen reader',
  E4: 'In the app: nothing set up yet, permission refused, no connection. Each says what to do next',
  E5: 'The demonstration does what the app does, and the page says where it differs',
  E6: 'Someone who has never seen it can say what it is for after five seconds of the page',
  E7: 'The logo is told apart from its neighbours and its app at 32 pixels, and resembles nobody else’s mark',
  E8: 'The page at 360, 768 and 1440 wide, by keyboard alone, with motion reduced and in a site theme',
  E9: 'Every claim on the page was checked against the app or its code',
  E10: 'Screenshots are of this version, with nothing private in them',
};
const TIRED = /\b(seamless(ly)?|effortless(ly)?|powerful|unleash|elevate|revolutionary|game.?chang\w+|supercharge|cutting.edge|next.level|blazing(ly)?|delightful|robust|leverage|unlock)\b/i;
const HOLDER = /\b(todo|tbd|lorem|ipsum|xxx|placeholder)\b/i;
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** [width, height] of a PNG or WebP, or null. */
export function size(file) {
  let b; try { b = fs.readFileSync(file); } catch { return null; }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const k = b.toString('latin1', 12, 16);
    if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >>> 14) & 0x3fff)]; }
  }
  return null;
}

/** Faults in a logo master, as a list of sentences. The rules are in extensions/LOGOS.md. */
export function logoFaults(file) {
  let s; try { s = fs.readFileSync(file, 'utf8'); } catch { return ['there is no logo.svg']; }
  const out = [];
  if (!/<svg[^>]*viewBox="0 0 550 550"/.test(s)) out.push('its viewBox is not 0 0 550 550');
  if (!s.includes(CELL)) out.push('it is not cut to the cell in tools/templates/logo.svg');
  if (/<image\b|data:image/.test(s)) out.push('it holds a bitmap. Draw it as shapes');
  if (/<text\b/.test(s)) out.push('it holds live text. Turn letters into outlines');
  if (/<script\b|\bon\w+=|<foreignObject|(href|src)="(?!#)|url\((?!['"]?#)/i.test(s)) out.push('it points outside itself or holds script');
  if (/data-guide/.test(s)) out.push('the template’s guides are still in it');
  if (Buffer.byteLength(s) > 24 * 1024) out.push('it is larger than 24 KB. Simplify the shapes');
  return out;
}

const visible = (p) => { const out = []; (function walk(v, k) { if (typeof v === 'string') { if (!/^(file|ground|ink|accent|onAccent|href)$/.test(k)) out.push(v); } else if (v && typeof v === 'object') for (const [q, w] of Object.entries(v)) walk(w, q); })(p, ''); return out; };

/** Everything both kinds share. `add(id, what, faults)` collects. */
function common({ dir, page, facts, add }) {
  const words = [];
  const len = (k, min, max) => { const v = page[k]; if (typeof v !== 'string' || v.length < min || v.length > max) words.push(`"${k}" should be ${min} to ${max} characters${typeof v === 'string' ? `, and is ${v.length}` : ''}`); };
  len('headline', 8, 60); len('lead', 40, 220); len('social', 50, 155);
  add('A1', 'Headline, lead and search description are there and the right length', words);

  const style = [];
  for (const v of visible(page)) {
    if (HOLDER.test(v)) style.push(`placeholder left in: "${v.slice(0, 50)}"`);
    if (/[—–]/.test(v)) style.push(`long dash in: "${v.slice(0, 50)}"`);
    const t = TIRED.exec(v); if (t) style.push(`"${t[0]}" says nothing. Say what it does`);
  }
  add('A2', 'Plain words, nothing left to fill in', style);
  add('A3', 'Logo master follows the template', logoFaults(path.join(dir, 'logo.svg')));

  const shots = [];
  if ((page.shots || []).length < 2) shots.push('there should be at least two screenshots of the real app');
  for (const s of page.shots || []) {
    const f = path.join(dir, 'shots', s.file || ''), wh = size(f);
    if (!wh) { shots.push(`${s.file} is missing, or is not a PNG or WebP`); continue; }
    if (Math.max(...wh) < 1200) shots.push(`${s.file} is ${wh.join(' by ')}. The long side should be at least 1200`);
    if (fs.statSync(f).size > 600 * 1024) shots.push(`${s.file} is over 600 KB`);
    if (!s.alt || s.alt.length < 15) shots.push(`${s.file} needs alt text that says what is in it`);
  }
  add('A4', 'Two or more screenshots, sharp, light and described', shots);
  const card = size(path.join(dir, 'card.png'));
  add('A5', 'Sharing picture, 1200 by 630', card?.join() === '1200,630' ? [] : [card ? `card.png is ${card.join(' by ')}` : 'there is no card.png. Run extensions/tools/cards.mjs']);
  add('A6', 'The change log has this version', facts.changelog.some((c) => c.version === facts.version && c.notes.length) ? [] : [`CHANGELOG.md has no notes for ${facts.version}`]);
  add('A7', 'A license is named', facts.license ? [] : ['no license']);
  const q = page.questions || [];
  add('A8', 'Three to six questions people really ask, answered', q.length >= 3 && q.length <= 6 && q.every((x) => x.q && x.a) ? [] : [`${q.length} answered`]);
}

function verdict(dir, items, facts) {
  const review = json(path.join(dir, 'review.json')) || {};
  for (const [id, what] of Object.entries(LOOK)) {
    const r = review.version === facts.version && review.look?.[id];
    items.push({ id, what, faults: r && r.ok === true && r.how ? [] : [r ? r.how || 'say how it was checked, in "how"' : 'not looked at for this version'] });
  }
  const last = review.version === facts.version ? (review.rounds || []).slice(-2) : [];
  const quiet = last.length === 2 && last.every((r) => Array.isArray(r.found) && !r.found.length);
  items.push({ id: 'A12', what: 'Two review rounds in a row found nothing to fix', faults: quiet ? [] : [`${(review.rounds || []).length} rounds so far`] });
  const open = items.filter((i) => i.faults.length);
  return { exists: true, ready: !open.length, open, items };
}

export function reviewListing({ dir, facts, iconFile }) {
  const page = json(path.join(dir, 'page.json'));
  if (!page) { if (fs.existsSync(path.join(dir, 'page.json'))) throw new Error(`${path.join(dir, 'page.json')} is not valid JSON`); return { exists: false, ready: false, open: [], items: [] }; }
  const items = [], add = (id, what, faults) => items.push({ id, what, faults });
  common({ dir, page, facts, add });
  const c = page.colors || {}, colors = [];
  const pair = (a, b, min, name) => { if (!isHex(c[a]) || !isHex(c[b])) return colors.push(`"${a}" and "${b}" must be colors like #RRGGBB`); const r = contrast(c[a], c[b]); if (r < min) colors.push(`${name} is ${r.toFixed(1)} to 1. It needs ${min}`); };
  pair('ink', 'ground', 7, 'text on the ground'); pair('onAccent', 'accent', 4.5, 'button text'); pair('accent', 'ground', 3, 'the accent on the ground');
  add('A9', 'Page colors can be read', colors);
  add('A10', 'A working demonstration, and a reason for every permission', [
    ...(page.demo && (page.demo.kit || fs.existsSync(path.join(dir, 'demo.js'))) ? [] : ['no demonstration: add demo.js, or name a kit in "demo"']),
    ...facts.permissions.filter((p) => !page.why?.[p.id]).map((p) => `say why it needs ${p.id}, in "why"`),
    ...((page.does || []).length >= 2 && page.does.length <= 5 ? [] : ['"does" should hold two to five things it does']),
  ]);
  if (iconFile) { const wh = size(iconFile); add('A11', 'The icon inside the package comes from the logo', wh?.join() === '256,256' ? [] : [`it is ${wh ? wh.join(' by ') : 'missing'}. Export the logo at 256 with extensions/tools/logo.mjs --icon`]); }
  return verdict(dir, items, facts);
}

export function reviewTheme({ dir, facts, faults }) {
  const page = json(path.join(dir, 'page.json'));
  if (!page) return { exists: false, ready: false, open: [], items: [] };
  const items = [], add = (id, what, f) => items.push({ id, what, faults: f });
  common({ dir, page, facts, add });
  add('A9', 'The theme can be read in light and dark', faults);
  add('A10', 'A file for every app that takes themes now', ['clackpad', 'liftoff', 'fotoz', 'runout'].filter((a) => !facts.files.some((f) => f.app === a)).map((a) => `no file for ${a}`));
  return verdict(dir, items, facts);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const only = process.argv[2], rows = [];
  for (const app of fs.readdirSync(path.join(root, 'extensions'))) {
    const store = json(path.join(root, 'extensions', app, 'store.json')); if (!store) continue;
    for (const e of store.extensions) { const icon = e.icon && e.icon.split(`/extensions/${app}/`)[1]; rows.push([`${app}/${e.slug}`, reviewListing({ dir: path.join(root, 'extensions', app, 'listing', e.page?.dir || e.slug), facts: e, iconFile: icon && path.join(root, 'extensions', app, icon) })]); }
  }
  for (const t of json(path.join(root, 'themes', 'store.json'))?.themes || []) rows.push([`themes/${t.slug}`, reviewTheme({ dir: path.join(root, 'themes', t.slug), facts: t, faults: t.faults })]);
  const shown = only ? rows.filter(([n]) => n === only) : rows;
  if (!shown.length) { console.error(`nothing called ${only}. Build the store first`); process.exit(2); }
  for (const [n, r] of shown) {
    console.log(`${n}: ${!r.exists ? 'page not started' : r.ready ? 'ready' : `${r.open.length} of ${r.items.length} open`}`);
    if (only || (!r.ready && r.exists)) for (const i of only ? r.items : r.open) console.log(`  ${i.faults.length ? 'open' : 'ok  '} ${i.id.padEnd(3)} ${i.what}${i.faults.length ? `\n            ${i.faults.join('\n            ')}` : ''}`);
  }
}
