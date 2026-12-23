// extract.js -- full-article extraction, in the browser.
//
// On hosts where /api/article cannot afford to parse HTML (Cloudflare's free plan allows 10 ms of CPU per request)
// the server only fetches the page and hands back the raw HTML (Content-Type text/html). This module does what the
// server used to do with linkedom: run Mozilla's Readability over it, and pick the lead image. The HTML is parsed
// by DOMParser, which builds an inert document (no script runs, no image or stylesheet loads); the result still goes
// through sanitize.js before it is shown, exactly as the server-extracted body always did.
import { Readability } from './vendor/readability.js';

const MIN_CHARS = 200; // same charThreshold the server used

function absolute(src, base) {
  if (!src) return null;
  try {
    const u = new URL(src, base);
    return u.protocol === 'https:' ? u.href : null;
  } catch (_err) {
    return null;
  }
}

function metaContent(doc, prop) {
  const el = doc.querySelector(`meta[property="${prop}"]`) || doc.querySelector(`meta[name="${prop}"]`);
  return el ? el.getAttribute('content') : null;
}

function firstImage(contentHtml, base) {
  const m = contentHtml.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
  return m ? absolute(m[1], base) : null;
}

/** @returns {{title, byline, html, leadImage} | null} null when nothing readable was found */
export function extractArticle(html, pageUrl, parser = new DOMParser()) {
  const doc = parser.parseFromString(html, 'text/html');
  // A <base> lets Readability resolve relative image and link URLs against the real page.
  const base = doc.createElement('base');
  base.setAttribute('href', pageUrl);
  (doc.head || doc.documentElement).prepend(base);
  const ogImage = metaContent(doc, 'og:image') || metaContent(doc, 'twitter:image');
  const article = new Readability(doc, { charThreshold: MIN_CHARS }).parse();
  if (!article || !article.content) return null;
  return {
    title: article.title || null,
    byline: article.byline || null,
    html: article.content,
    leadImage: absolute(ogImage, pageUrl) || firstImage(article.content, pageUrl) || null,
  };
}
