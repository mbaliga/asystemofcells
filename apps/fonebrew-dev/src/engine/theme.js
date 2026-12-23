// SPDX-License-Identifier: GPL-3.0-or-later
// Reads, checks and writes a Fonebrew theme file (docs/format/theme.md), with the app's own rules and wording.
export const NAMES = ['background', 'surface', 'field', 'outline', 'line', 'text', 'quiet'];
export const OWN = {
  DARK: { background: '#0E0F12', surface: '#16181D', field: '#20242B', outline: '#262A31', line: '#2D2E31', text: '#ECEDEF', quiet: '#9CA3AF' },
  LIGHT: { background: '#F9F9F9', surface: '#FFFFFF', field: '#EEF0F4', outline: '#D5D7DB', line: '#E0E1E2', text: '#1A1C1F', quiet: '#5A5E66' }
};
/** What the app says with color. A theme can't change these, so its grounds are checked against them. */
export const SAYS = {
  DARK: { here: ['“on this phone”', '#CCEC75'], cloud: ['“in the cloud”', '#3ED4FF'], warning: ['a warning', '#E0941A'], mistake: ['a mistake', '#F0786E'], done: ['“done”', '#5BBF7A'] },
  LIGHT: { here: ['“on this phone”', '#35600F'], cloud: ['“in the cloud”', '#00786A'], warning: ['a warning', '#7D5200'], mistake: ['a mistake', '#B3261E'], done: ['“done”', '#17652F'] }
};
export const EDGE = { DARK: '#6F737B', LIGHT: '#80848C' };
export const SHIPPED = {
  Fonebrew: { mode: 'DARK', accent: '#8E7BFF', texture: .35 }, Abyss: { mode: 'DARK', accent: '#2DD4BF', texture: .3, gradient: '#4DA3FF' }, Ember: { mode: 'DARK', accent: '#FF7A66', texture: .4, gradient: '#F2B53B' },
  Moss: { mode: 'DARK', accent: '#5BD16A', texture: .15 }, Paper: { mode: 'LIGHT', accent: '#9AA7B8', texture: .1 }
};
const HEX = /^#[0-9A-Fa-f]{6}$/;
export const isHex = (s) => HEX.test(s);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const mix = (ground, tint, t = 0.16) => { const b = rgb(tint); return '#' + rgb(ground).map((g, i) => Math.round(g * (1 - t) + b[i] * t).toString(16).padStart(2, '0')).join('').toUpperCase(); };

/** Every pair that has to be told apart: { what, where, ink, ground, got, least, ok, on }. */
export function pairs(theme) {
  const out = [], modes = theme.mode === 'SYSTEM' ? ['DARK', 'LIGHT'] : [theme.mode];
  for (const mode of modes) {
    const c = theme.colors ?? OWN[mode];
    const need = (what, ink, where, ground, least, on) => { const got = ratio(ink, ground); out.push({ mode, what, where, ink, ground, got, least, ok: got >= least, on }); };
    const grounds = [['the background', c.background, 'background'], ['a raised surface', c.surface, 'surface'], ['a field', c.field, 'field']];
    const tinted = theme.gradient ? [['the background where it takes the accent', mix(c.background, theme.accent), 'accent'], ['the background where it takes the second color', mix(c.background, theme.gradient), 'gradient']] : [];
    for (const [w, g, on] of [...grounds, ...tinted]) { need('Text', c.text, w, g, 4.5, on); need('Quiet text', c.quiet, w, g, 4.5, on); }
    if (theme.colors) for (const [w, g, on] of grounds) {
      for (const [what, ink] of Object.values(SAYS[mode])) need(`The color for ${what}`, ink, w, g, 4.5, on);
      need('The edge of a control', EDGE[mode], w, g, 3, on);
      if (g !== c.field) need('The accent', theme.accent, w, g, 3, on);
    }
    for (const [w, g, on] of tinted) for (const [what, ink] of Object.values(SAYS[mode])) need(`The color for ${what}`, ink, w, g, 3, on);
  }
  return out;
}
export const problems = (theme) => [...new Set(pairs(theme).filter((p) => !p.ok).map((p) => `${p.what} is too faint on ${p.where}: ${Math.floor(p.got * 10) / 10} to 1, and it needs ${p.least}.`))];

const hides = (s) => /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s);
function depth(t) { let now = 0, most = 0, q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '\\') { if (q) i++; } else if (c === '"') q = !q; else if (!q && (c === '{' || c === '[')) most = Math.max(most, ++now); else if (!q && (c === '}' || c === ']')) now--; } return most; }

/** { theme, manifest } for a file the app would take, or { reasons } in plain sentences. */
export function openTheme(bytes) {
  const no = (...reasons) => ({ reasons });
  if (typeof bytes === 'string') bytes = new TextEncoder().encode(bytes);
  if (bytes.length > 64 * 1024) return no('The file is too large for a theme.');
  let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return no('This isn’t a theme file.'); }
  if (!text.trimStart().startsWith('{') || depth(text) > 8) return no('This isn’t a theme file.');
  let o; try { o = JSON.parse(text); } catch { return no('The file is damaged or isn’t a theme.'); }
  const e = [], s = (k) => (typeof o[k] === 'string' ? o[k].trim() : '');
  if (o.format !== 'fonebrew-extension') e.push('format must be "fonebrew-extension"');
  if (o.formatVersion !== 1) e.push('formatVersion must be 1');
  if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9-]*)+$/.test(o.id)) e.push('id must be a lowercase dotted name like org.example.sea');
  if (!s('name')) e.push('name is required'); if (s('name').length > 60) e.push('name is longer than 60 characters');
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$/.test(o.version)) e.push('version must be like 1.0.0');
  if (!s('author')) e.push('author is required'); if (!s('license')) e.push('license is required, such as Apache-2.0');
  if (o.kind !== 'theme') e.push(`kind "${o.kind}" isn’t supported yet, only "theme"`);
  if (JSON.stringify(o.capabilities) !== '["appearance.write"]') e.push('capabilities must be ["appearance.write"], the only thing a theme may do');
  const t = o.theme !== null && typeof o.theme === 'object' && !Array.isArray(o.theme) ? o.theme : null;
  if (!t) e.push('theme is missing');
  let theme = null;
  if (t) {
    if (!['SYSTEM', 'LIGHT', 'DARK'].includes(t.mode)) e.push('theme.mode must be SYSTEM, LIGHT or DARK');
    if (!isHex(t.accent)) e.push('theme.accent must be #RRGGBB');
    if (typeof t.texture !== 'number' || !(t.texture >= 0 && t.texture <= 1)) e.push('theme.texture must be a number from 0 to 1');
    if (t.gradient != null && !isHex(t.gradient)) e.push('theme.gradient must be #RRGGBB, or left out');
    if (t.colors != null) { NAMES.forEach((n) => { if (!isHex(t.colors?.[n])) e.push(`theme.colors.${n} must be #RRGGBB`); }); if (t.mode === 'SYSTEM') e.push('theme.mode must be LIGHT or DARK when theme.colors is given'); }
    const up = (h) => h.toUpperCase();
    if (!e.length) theme = { mode: t.mode, accent: up(t.accent), texture: t.texture, ...(t.gradient ? { gradient: up(t.gradient) } : {}), ...(t.colors ? { colors: Object.fromEntries(NAMES.map((n) => [n, up(t.colors[n])])) } : {}) };
  }
  if (e.length) return no(...e.map((x) => `In the file, ${x}.`));
  const r = [];
  if (o.id.startsWith('dev.fonebrew.')) r.push('Its id starts with dev.fonebrew., which is kept for the themes that come with Fonebrew.');
  if (o.id.length > 120) r.push('Its id is too long.');
  if (s('author').length > 80 || s('license').length > 60 || o.version.length > 40 || s('description').length > 400) r.push('Its author, license, version or description is too long.');
  if ([s('name'), s('author'), s('license'), s('description')].some(hides)) r.push('Its words hold characters that don’t show or that turn text around.');
  r.push(...problems(theme));
  return r.length ? { reasons: r, theme, manifest: o } : { theme, manifest: o, text };
}
export function slug(name) { const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/^-+|-+$/g, ''); return !s ? 'theme' : /^[a-z]/.test(s) ? s : 't-' + s; }
export function writeTheme({ name, author, license, description, theme }) {
  const t = { mode: theme.mode, accent: theme.accent.toUpperCase(), texture: Math.round(theme.texture * 100) / 100 };
  if (theme.gradient) t.gradient = theme.gradient.toUpperCase();
  if (theme.colors) t.colors = Object.fromEntries(NAMES.map((n) => [n, theme.colors[n].toUpperCase()]));
  return JSON.stringify({ format: 'fonebrew-extension', formatVersion: 1, id: `theme.mine.${slug(name)}`, name: name.trim().slice(0, 60) || 'My theme', version: '1.0.0', kind: 'theme', author: author?.trim().slice(0, 80) || 'Not stated', license: license?.trim() || 'NOASSERTION', description: description?.trim().slice(0, 400) || '', capabilities: ['appearance.write'], theme: t }, null, 2) + '\n';
}
