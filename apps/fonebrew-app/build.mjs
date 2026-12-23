// Builds fonebrew.app into dist/. Nothing to install: the front page as it stands, and two text pages in the same clothes.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = join(root, 'dist'), com = join(root, '../asoc-com/public');
const read = (p) => readFileSync(join(src, p), 'utf8'), put = (p, t) => writeFileSync(join(out, p), t);
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'logos'), { recursive: true }); mkdirSync(join(out, 'kit'));
cpSync(join(src, 'home'), out, { recursive: true }); cpSync(join(src, 'text.css'), join(out, 'text.css')); cpSync(join(com, 'og-image.png'), join(out, 'og-image.png'));

/* the frame and the color picker come from the kit asystemofcells.com uses, so the two never drift apart */
for (const f of ['story.css', 'Archivo.woff2']) cpSync(join(com, 'kit', f), join(out, 'kit', f));
for (const f of ['fonebrew', 'clackpad', 'assay', 'orrery']) cpSync(join(com, 'logos', `${f}.webp`), join(out, 'logos', `${f}.webp`));
let theme = readFileSync(join(com, 'kit/theme.js'), 'utf8');
for (const [a, b] of [['Every app that can take a theme takes this one.', 'The page and the phone on it both take it.'], ['Back to each app\\u2019s own', 'Back to Fonebrew\\u2019s own']]) { if (!theme.includes(a)) throw new Error(`the shared color picker no longer says "${a}"`); theme = theme.replaceAll(a, b); }
put('kit/theme.js', theme);

const front = read('home/index.html'), mark = /<a class="home" href="https:\/\/www\.asystemofcells\.com\/".*?<\/a>/s.exec(front)[0], foot = /<footer[\s\S]*?<\/footer>/.exec(front)[0].replace('href="privacy"', 'href="/privacy"').replace('href="terms"', 'href="/terms"');
const text = (name, title, about, body, index = true) => put(`${name}.html`, `<!DOCTYPE html>
<html lang="en" data-theme-bits="all">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${about}">
${index ? `<link rel="canonical" href="https://fonebrew.app/${name}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#FFEBD6">
<link rel="icon" href="/logos/fonebrew.webp">
<link rel="preload" href="/jakarta.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/kit/story.css">
<link rel="stylesheet" href="/fonebrew.css">
<link rel="stylesheet" href="/text.css">
<script src="/kit/theme.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the text</a>
<header class="bar pad">${mark}<a class="home" href="/"><img src="/logos/fonebrew.webp" alt=""><span>Fonebrew</span></a><span class="sp"></span></header>
<main class="text pad" id="main">
${body}</main>
${foot}
</body>
</html>
`);
text('privacy', 'Privacy policy: Fonebrew', 'Fonebrew has no backend and no analytics of its own. Your data stays on your device, and this page lists everything that can leave it.', read('privacy.html'));
text('terms', 'Terms of service: Fonebrew', 'Plain terms for using Fonebrew: what you may do, what AI agents may do on your behalf, what stays yours, and the limits of what is promised.', read('terms.html'));
text('404', 'Not here: Fonebrew', 'There is no page at this address.', '<h1>Nothing at this address</h1>\n<p class="lead">Go to <a href="/">Fonebrew</a>, or to its <a href="https://fonebrew.dev/">developer site</a>.</p>\n', false);

/* the loop editor and its gallery live on the developer site now */
put('_redirects', '/loops https://fonebrew.dev/loops/ 301\n/loops/* https://fonebrew.dev/loops/ 301\n');
/* the pages promise no one else's scripts, so the browser is told to refuse them; the phone runs your edits in a worker made on the page */
put('_headers', `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
https://:project.:account.workers.dev/*
  X-Robots-Tag: noindex
`);
put('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://fonebrew.app/sitemap.xml\n');
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'privacy', 'terms'].map((p) => `<url><loc>https://fonebrew.app/${p}</loc></url>`).join('')}</urlset>\n`);
console.log('fonebrew.app built');
