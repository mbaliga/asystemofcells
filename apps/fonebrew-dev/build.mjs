// Builds fonebrew.dev into dist/. Nothing to install: plain pages, plain modules, and the documents as they stand in the app's repository.
import { cpSync, mkdirSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { sampleRun } from './src/samples/make-run.mjs';
import { html as md, id as slugOf } from './src/md.mjs';
import { SHIPPED, OWN } from './src/engine/theme.js';
const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = join(root, 'dist');
const LIVE = process.env.FONEBREW_DEV_LIVE === '1'; // until it goes live, every page asks search engines to stay away
const read = (p) => readFileSync(join(src, p), 'utf8');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const d of ['engine', 'js', 'schemas']) cpSync(join(src, d), join(out, d), { recursive: true });
cpSync(join(src, 'static'), out, { recursive: true }); cpSync(join(src, 'site.css'), join(out, 'site.css')); for (const f of ['shell.css', 'shell.js']) cpSync(join(root, '../../packages/dev-shell', f), join(out, f)); // the look shared with asystemofcells.dev
mkdirSync(join(out, 'samples'), { recursive: true }); cpSync(join(src, 'samples/loops'), join(out, 'samples/loops'), { recursive: true }); cpSync(join(src, 'samples/runs'), join(out, 'samples'), { recursive: true }); writeFileSync(join(out, 'samples/export-limit.run.jsonl'), sampleRun());
const loops = readdirSync(join(src, 'samples/loops')).map((f) => { const d = JSON.parse(read(`samples/loops/${f}`)); return { file: f, name: d.definition.name, about: (d.readme ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && l !== d.definition.name)[0] ?? '' }; });
writeFileSync(join(out, 'samples/loops/index.json'), JSON.stringify(loops));

const DOCS = [['run-record', 'Run record', 'What an agent did, one line at a time, in a file anyone can check.', 'docs/format/run-record.md', 'runs'], ['loop', 'Loop file', 'Steps, choices and tools, with a BPMN copy inside.', null, 'loops'], ['theme', 'Theme file', 'Colors and texture as data, checked before they are shown.', 'docs/format/theme.md', 'themes'], ['network', 'What leaves the phone', 'Every connection the app can make, when, to whom and with what.', 'docs/network.md', null]];
const TOOLS = [['runs', 'runs/check', 'Check a run'], ['loops', 'loops/draw', 'Draw a loop'], ['themes', 'themes/make', 'Make a theme']];
/* the menu is the list of files, and everything in it can also be found from the command line */
const ORDER = [['', 'README'], ...TOOLS.map(([k, n]) => [`${k}/`, n]), ['docs/', 'docs/README'], ...DOCS.map(([k]) => [`docs/${k}/`, `docs/${k}.md`]), ['builds/', 'app/builds.md']];
const tree = (up, path, heads) => { const row = ([u, n], show = n) => `<li><a href="${up}${u}index.html"${u === path ? ' aria-current="page"' : ''}>${show}</a>${u === path && heads?.length ? `<ul class="heads">${heads.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul>` : ''}</li>`, at = (f) => ORDER.filter(([u, n]) => f(n)); return `<nav class="sh-tree" id="sh-files" aria-label="Files"><ul>${row(ORDER[0])}</ul><p>tools</p><ul>${at((n) => /^(runs|loops|themes)\//.test(n)).map((o) => row(o)).join('')}</ul><p>formats</p><ul>${at((n) => n.startsWith('docs/')).map((o) => row(o)).join('')}</ul><p>the app</p><ul><li><a href="https://fonebrew.app/">fonebrew.app</a></li>${row(ORDER.at(-1))}<li><a href="https://github.com/mbaliga/android-ide-core">source</a></li></ul></nav>`; };
/* the app's own themes, as the eight colors this site is drawn with */
const PALETTES = [{ name: 'Tea' }, ...Object.entries(SHIPPED).map(([name, t]) => ({ name, colors: Object.fromEntries(['dark', 'light'].map((m) => { const o = OWN[m.toUpperCase()]; return [m, { primary: t.accent, secondary: t.gradient ?? t.accent, tertiary: t.gradient ?? t.accent, background: o.background, surface: o.surface, surfaceVariant: o.field, onBackground: o.text, onSurface: o.text }]; })) }))];
const page = ({ path, title, about, body, script, cls = '', heads, raw, source }) => {
  const up = '../'.repeat(path.split('/').filter(Boolean).length) || './', at = ORDER.findIndex(([u]) => u === path), parts = ORDER[at][1].split('/'), last = parts.pop();
  const cfg = { index: 'index.json', grep: 'grep.json', raw, source, prev: ORDER[at - 1] && `${ORDER[at - 1][0]}index.html`, next: ORDER[at + 1] && `${ORDER[at + 1][0]}index.html`, themes: PALETTES };
  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${about}">
${LIVE ? `<link rel="canonical" href="https://fonebrew.dev/${path}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="${up}fonebrew.webp">
<link rel="preload" href="${up}jetbrains-mono.woff2" as="font" type="font/woff2" crossorigin>
<script>try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');if(localStorage.getItem('dev-font')==='sans')document.documentElement.dataset.font='sans'}catch(e){}</script>
<link rel="stylesheet" href="${up}shell.css">
<link rel="stylesheet" href="${up}site.css">
</head>
<body class="sh ${cls}">
<a class="skip" href="#main">Skip to the page</a>
<header class="sh-top"><nav class="sh-path" aria-label="Path"><a href="${up}index.html" data-home>fonebrew.dev</a><i>/</i>${parts.map((p) => `<a href="${up}${p === 'app' ? 'builds' : p}/index.html">${p}</a><i>/</i>`).join('')}<b aria-current="page">${last}</b></nav><div class="sh-acts">${raw ? `<a href="${up}${raw}">raw</a>` : ''}<button type="button" data-mode-switch>light/dark</button></div></header>
${tree(up, path, heads)}
<main id="main">${body.replaceAll('{{up}}', up)}</main>
<footer class="sh-foot"><span>Everything here runs in this tab. No file you open is uploaded, and nothing is counted.</span><a href="https://fonebrew.app/">fonebrew.app</a><a href="https://www.asystemofcells.com/">asystemofcells</a><a href="https://github.com/mbaliga/android-ide-core">source</a></footer>
<div class="sh-out" id="sh-out" hidden></div>
<div class="sh-line" role="search"><button class="sh-ls" type="button" aria-expanded="false" aria-controls="sh-files">ls</button><label for="sh-in" aria-hidden="true">&gt;</label><input id="sh-in" type="text" role="combobox" aria-expanded="false" aria-controls="sh-list" aria-autocomplete="list" aria-label="Find a page, a file or a command" placeholder="find a page, a file or a word" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"><span class="sh-where"></span><button class="sh-help" type="button" aria-label="Commands">?</button></div>
<script type="application/json" id="sh-config">${JSON.stringify(cfg)}</script>
<script type="module" src="${up}shell.js"></script>
<script type="module" src="${up}js/${script ?? 'common'}.js"></script>
</body>
</html>
`;
};
/* what the command line can find: every page with its headings, every sample file, and the words on each page */
const INDEX = { pages: [], files: [] }, GREP = {};
const plain = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<\/(p|h\d|li|tr|pre|dt|dd|header|section|button)>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
const note = (p) => { const n = ORDER.find(([u]) => u === p.path)[1]; INDEX.pages.push({ p: n, u: `${p.path}index.html`, t: p.title.split(' / ')[0].replace(/:.*/, ''), h: (p.heads ?? []).map(([id, t]) => [id, plain(t).join(' ')]) }); GREP[n] = p.src ? p.src.split('\n').map((l, i) => { const h = /^#+ (.*)/.exec(l); return l.trim() ? [i + 1, l, ...(h ? [slugOf(h[1])] : [])] : null; }).filter(Boolean) : plain(p.body.replaceAll('{{up}}', '')).filter(Boolean).map((l, i) => [i + 1, l]); };
const put = (p) => { mkdirSync(join(out, p.path), { recursive: true }); writeFileSync(join(out, p.path, 'index.html'), page(p)); note(p); };
const part = (f) => read(`pages/${f}.html`);
put({ path: '', title: 'fonebrew.dev: a bench for agent runs, loops and themes', about: 'Look back over what a coding agent did, draw a loop, make a theme for Fonebrew. All in the browser, nothing uploaded.', body: part('home').replace('{{loops}}', loops.map((l) => `<li><a href="{{up}}loops/index.html#${l.file.replace('.floop.json', '')}"><b>${l.file.replace('.floop.json', '')}</b><span>${l.about}</span></a></li>`).join('')), script: 'home', cls: 'home' });
put({ path: 'runs/', title: 'Check a run / fonebrew.dev', about: 'Open a Fonebrew run record, a Claude Code session or a Codex session and see what the agent did, what it was given and where it went wrong.', body: part('runs'), script: 'runs', cls: 'runs' });
put({ path: 'loops/', title: 'Draw a loop / fonebrew.dev', about: 'Draw an agent loop, try it with answers of your own, and save it as a Fonebrew loop or as BPMN 2.0.', body: part('loops'), script: 'loops', cls: 'loops' });
put({ path: 'themes/', title: 'Make a theme / fonebrew.dev', about: 'Color Fonebrew, see it on a phone, check that every word stays readable, and save the theme file.', body: part('themes'), script: 'themes', cls: 'themes' });
put({ path: 'builds/', title: 'Builds / fonebrew.dev', about: 'Where to get Fonebrew, what works in it today and what comes next.', body: part('builds'), cls: 'plain' });
put({ path: 'docs/', title: 'Docs / fonebrew.dev', about: 'The open formats Fonebrew reads and writes, and what leaves the phone.', body: `<article class="doc"><h1>Docs</h1><p>The formats are open under Apache-2.0. Read them, write them, or build something else on them.</p></article><ul class="list">${DOCS.map(([k, , a]) => `<li><a href="{{up}}docs/${k}/index.html"><b>${k}.md</b><span>${a}</span></a></li>`).join('')}</ul><article class="doc">${part('docs-more')}</article>` });
for (const [k, n, a, , tool] of DOCS) {
  const source = read(`docs/${k}.md`).replace(/<!--[\s\S]*?-->\n?/g, ''), { html, heads } = md(source, { schema: '{{up}}schemas/' }), use = TOOLS.find(([t]) => t === tool); writeFileSync(join(out, `docs/${k}.md`), source);
  put({ path: `docs/${k}/`, title: `${n} / fonebrew.dev`, about: a, heads, raw: `docs/${k}.md`, source: 'https://github.com/mbaliga/android-ide-core', src: source, body: `<article class="doc">${html}${use ? `<p class="do"><a class="act" href="{{up}}${tool}/index.html">${use[1]}</a></p>` : ''}</article>` });
}
const FILES = [['samples/example.run.jsonl', 'Run record, a short one'], ['samples/export-limit.run.jsonl', 'Run record, 22 steps and two bad signs'], ...loops.map((l) => [`samples/loops/${l.file}`, `Loop, ${l.name}`]), ['schemas/run-record.schema.json', 'JSON Schema for one line of a run'], ['schemas/theme.schema.json', 'JSON Schema for a theme file'], ['schemas/example.theme.json', 'Theme file'], ...['record', 'drift', 'sessions', 'loop', 'floop', 'theme', 'sha'].map((e) => [`engine/${e}.js`, 'Reader and checker, GPL-3.0-or-later'])];
INDEX.files = FILES.map(([p, what]) => ({ p, what })); writeFileSync(join(out, 'index.json'), JSON.stringify(INDEX)); writeFileSync(join(out, 'grep.json'), JSON.stringify(GREP));

/* what a static host needs beside the pages */
writeFileSync(join(out, '404.html'), page({ path: '', title: 'Not here / fonebrew.dev', about: 'There is no page at this address.', body: '<h1>No such file</h1><p class="big">Type a word below, or start from the <a href="{{up}}index.html">README</a>.</p>' }).replace('<head>', '<head>\n<base href="/">').replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">'));
writeFileSync(join(out, '_headers'), `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
https://:project.:account.workers.dev/*
  X-Robots-Tag: noindex
/schemas/*
  Access-Control-Allow-Origin: *
/docs/*.md
  Content-Type: text/markdown; charset=utf-8
`);
writeFileSync(join(out, '_redirects'), '/format/run-record-1.0.schema.json /schemas/run-record.schema.json 200\n');
writeFileSync(join(out, 'robots.txt'), LIVE ? 'User-agent: *\nAllow: /\n\nSitemap: https://fonebrew.dev/sitemap.xml\n' : 'User-agent: *\nDisallow: /\n');
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${ORDER.map(([u]) => `<url><loc>https://fonebrew.dev/${u}</loc></url>`).join('')}</urlset>\n`);
console.log('fonebrew.dev built');
