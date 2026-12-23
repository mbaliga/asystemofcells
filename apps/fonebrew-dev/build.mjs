// Builds fonebrew.dev into dist/. Nothing to install: plain pages, plain modules, and the documents as they stand in the app's repository.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { sampleRun } from './src/samples/make-run.mjs';
import { html as md } from './src/md.mjs';
const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = join(root, 'dist');
const LIVE = process.env.FONEBREW_DEV_LIVE === '1'; // until it goes live, every page asks search engines to stay away
const read = (p) => readFileSync(join(src, p), 'utf8');
mkdirSync(out, { recursive: true });
for (const d of ['engine', 'js', 'schemas']) cpSync(join(src, d), join(out, d), { recursive: true });
cpSync(join(src, 'static'), out, { recursive: true }); cpSync(join(src, 'site.css'), join(out, 'site.css'));
mkdirSync(join(out, 'samples'), { recursive: true }); cpSync(join(src, 'samples/loops'), join(out, 'samples/loops'), { recursive: true }); cpSync(join(src, 'samples/runs'), join(out, 'samples'), { recursive: true }); writeFileSync(join(out, 'samples/export-limit.run.jsonl'), sampleRun());
const loops = readdirSync(join(src, 'samples/loops')).map((f) => { const d = JSON.parse(read(`samples/loops/${f}`)); return { file: f, name: d.definition.name, about: (d.readme ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && l !== d.definition.name)[0] ?? '' }; });
writeFileSync(join(out, 'samples/loops/index.json'), JSON.stringify(loops));

const MENU = [['runs', 'Runs'], ['loops', 'Loops'], ['themes', 'Themes'], ['docs', 'Docs'], ['builds', 'Builds']];
const page = ({ path, title, about, body, script, cls = '' }) => {
  const up = '../'.repeat(path.split('/').filter(Boolean).length) || './', here = path.split('/')[0];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${about}">
${LIVE ? `<link rel="canonical" href="https://fonebrew.dev/${path}">` : '<meta name="robots" content="noindex">'}
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${up}fonebrew.webp">
<link rel="preload" href="${up}jakarta.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}site.css">
</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to the page</a>
<header class="top"><a class="home" href="${up}index.html"><img src="${up}fonebrew.webp" alt="" width="30" height="30"><b>fonebrew.dev</b></a><nav aria-label="Site">${MENU.map(([k, n]) => `<a href="${up}${k}/index.html"${k === here ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>
<main id="main">${body.replaceAll('{{up}}', up)}</main>
<footer class="foot"><p>Everything here runs in this tab. No file you open is uploaded, and nothing is counted.</p><p><a href="https://github.com/mbaliga/android-ide-core">Source</a> <a href="${up}builds/index.html">Get the app</a> <a href="https://www.asystemofcells.com/">asystemofcells</a></p></footer>
<script type="module" src="${up}js/${script ?? 'common'}.js"></script>
</body>
</html>
`;
};
const put = (p) => { mkdirSync(join(out, p.path), { recursive: true }); writeFileSync(join(out, p.path, 'index.html'), page(p)); };
const part = (f) => read(`pages/${f}.html`);
put({ path: '', title: 'fonebrew.dev: a bench for agent runs, loops and themes', about: 'Look back over what a coding agent did, draw a loop, make a theme for Fonebrew. All in the browser, nothing uploaded.', body: part('home').replace('{{loops}}', loops.map((l) => `<li><a href="{{up}}loops/index.html#${l.file.replace('.floop.json', '')}"><b>${l.name}</b><span>${l.about}</span></a></li>`).join('')), script: 'home', cls: 'home' });
put({ path: 'runs/', title: 'Check a run / fonebrew.dev', about: 'Open a Fonebrew run record, a Claude Code session or a Codex session and see what the agent did, what it was given and where it went wrong.', body: part('runs'), script: 'runs', cls: 'runs' });
put({ path: 'loops/', title: 'Draw a loop / fonebrew.dev', about: 'Draw an agent loop, try it with answers of your own, and save it as a Fonebrew loop or as BPMN 2.0.', body: part('loops'), script: 'loops', cls: 'loops' });
put({ path: 'themes/', title: 'Make a theme / fonebrew.dev', about: 'Color Fonebrew, see it on a phone, check that every word stays readable, and save the theme file.', body: part('themes'), script: 'themes', cls: 'themes' });
put({ path: 'builds/', title: 'Builds / fonebrew.dev', about: 'Where to get Fonebrew, what works in it today and what comes next.', body: part('builds') });
const DOCS = [['run-record', 'Run record', 'What an agent did, one line at a time, in a file anyone can check.', 'docs/format/run-record.md', 'runs'], ['loop', 'Loop file', 'Steps, choices and tools, with a BPMN copy inside.', null, 'loops'], ['theme', 'Theme file', 'Colors and texture as data, checked before they are shown.', 'docs/format/theme.md', 'themes'], ['network', 'What leaves the phone', 'Every connection the app can make, when, to whom and with what.', 'docs/network.md', null]];
put({ path: 'docs/', title: 'Docs / fonebrew.dev', about: 'The open formats Fonebrew reads and writes, and what leaves the phone.', cls: 'doc', body: `<header class="lead"><h1>Docs</h1><p>The formats are open under Apache-2.0. Read them, write them, or build something else on them.</p></header><ul class="index">${DOCS.map(([k, n, a]) => `<li><a href="{{up}}docs/${k}/index.html"><b>${n}</b><span>${a}</span></a></li>`).join('')}</ul>${part('docs-more')}` });
for (const [k, n, a, from, tool] of DOCS) {
  const { html, heads } = md(read(`docs/${k}.md`), { schema: '{{up}}schemas/' });
  put({ path: `docs/${k}/`, title: `${n} / fonebrew.dev`, about: a, cls: 'doc', body: `<nav class="other" aria-label="Docs">${DOCS.map(([x, m]) => `<a href="{{up}}docs/${x}/index.html"${x === k ? ' aria-current="page"' : ''}>${m}</a>`).join('')}</nav><article>${html}</article><aside class="on" aria-label="On this page">${heads.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}${tool ? `<a class="tool" href="{{up}}${tool}/index.html">${{ runs: 'Check a run', loops: 'Draw a loop', themes: 'Make a theme' }[tool]}</a>` : ''}${from ? `<a class="tool" href="https://github.com/mbaliga/android-ide-core">Kept in the app’s repository</a>` : ''}</aside>` });
}
console.log('fonebrew.dev built');
