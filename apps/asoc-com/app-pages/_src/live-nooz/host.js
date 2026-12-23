// The Nooz web reader's own code, on made-up papers. Its fetches are answered here, from the page, as real RSS that its own parser then reads.
import { PAPERS, STORIES } from './stories.js';
import en from 'nooz-root/i18n/en.json';
import idx from 'nooz-root/i18n/index.json';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), t0 = Date.now(), wide = innerWidth >= 1000;
const rss = (id) => `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:media="http://search.yahoo.com/mrss/"><channel>${STORIES.filter((s) => s[0] === id).map((s, i) => `<item><title>${esc(s[4])}</title><link>https://${id}.example/${i}</link><pubDate>${new Date(t0 - s[1] * 36e5).toUTCString()}</pubDate><author>${esc(s[3])}</author><category>${s[2]}</category><description>${esc(s[7][0])}</description><content:encoded><![CDATA[${s[7].map((p) => `<p>${esc(p)}</p>`).join('')}]]></content:encoded>${s[5] ? `<media:content medium="image" url="${new URL(`img/${s[5]}.webp`, location.href).href}"/>` : ''}</item>`).join('')}</channel></rss>`;
const reply = (body, ok = 200) => Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: ok }));
window.fetch = (u) => { u = String(u); if (u.includes('/api/feed')) { const q = decodeURIComponent(u.split('url=')[1] || ''), p = PAPERS.find((p) => p.url === q); return p ? reply(rss(p.id)) : reply({ error: 'This page makes no outside requests' }, 502); } if (u.includes('index.json')) return reply(idx); if (u.includes('en.json')) return reply(en); if (u.includes('/api/article')) return reply({ error: 'none', html: null }); return Promise.reject(new Error('offline')); };
localStorage.setItem('nooz-onboarded-v1', 'yes'); localStorage.setItem('nooz.language', 'en'); localStorage.setItem('nooz-settings-v1', JSON.stringify({ readingMode: 'newspaper' }));
if (wide) history.replaceState(null, '', '#/loom');
window.onset = (o) => { if (o.view) { const b = [...document.querySelectorAll('.nooz-footer-link')].find((q) => q.textContent.trim() === o.view); if (b) b.click(); } };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="http"]'); if (a) e.preventDefault(); }, true);
import('nooz/app.js');
