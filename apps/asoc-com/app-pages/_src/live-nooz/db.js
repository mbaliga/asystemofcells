// Stands in for the reader's db.js (IndexedDB) with the same functions, kept in memory, so the page leaves nothing on your device.
import { fetchFeed } from 'nooz/feeds.js';
import { PAPERS, STORIES } from './stories.js';
const sources = new Map(PAPERS.map((p) => [p.id, p])), items = new Map(), reads = new Set(), clips = new Map(), articles = new Map(); let ready;
export const dbInit = () => ready = ready || Promise.all(PAPERS.map(fetchFeed)).then((rs) => { rs.forEach((r) => r.ok && r.items.forEach((i) => { items.set(i.id, i); const s = STORIES.find((s) => s[4] === i.title); if (s && s[6]) reads.add(i.id); })); });
export const dbGetSources = async () => [...sources.values()];
export const dbAddSource = async (s) => { sources.set(s.id, s); };
export const dbUpdateSource = async (id, p) => { if (sources.has(id)) sources.set(id, { ...sources.get(id), ...p, id }); };
export const dbRemoveSource = async (id) => { sources.delete(id); };
export const dbGetItems = async () => [...items.values()].sort((a, b) => b.publishedAt - a.publishedAt);
export const dbPutItems = async (l) => { (l || []).forEach((i) => items.set(i.id, i)); };
export const dbGetReadIds = async () => new Set(reads);
export const dbMarkRead = async (id) => { reads.add(id); };
export const dbGetClippedIds = async () => new Set(clips.keys());
export const dbToggleClip = async (item) => { if (clips.has(item.id)) { clips.delete(item.id); return; } clips.set(item.id, { ...item, clippedAt: Date.now() }); };
export const dbGetClippings = async () => [...clips.values()].sort((a, b) => b.clippedAt - a.clippedAt);
export const dbGetArticle = async (id) => articles.get(id) || (items.has(id) ? { id, html: items.get(id).contentHtml, byline: null, leadImage: null, textLen: 900, fetchedAt: 0 } : null);
export const dbPutArticle = async (a) => { articles.set(a.id, a); };
