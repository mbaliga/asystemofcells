// The Loom's geometry, ported from the Nooz web reader (web/js/views/loom.js), itself a port of the Android app's DayLoomLayout and DayLoomCanvas.
// Same 420 by 880 frame, waist, gaps, fan budget and easing. The one addition: the frame can lie on its side, so it can run along the foot of a page.
export const TOPICS = [['politics', 'Politics'], ['conflict', 'Conflict'], ['business', 'Business'], ['tech', 'Technology'], ['science', 'Science'], ['climate', 'Climate'], ['health', 'Health'], ['culture', 'Culture'], ['sport', 'Sport'], ['general', 'General']];
export const PALETTE = { politics: '#4C6EF5', conflict: '#E8590C', business: '#2B8A3E', tech: '#7048E8', science: '#1098AD', climate: '#66A80F', health: '#E64980', culture: '#F08C00', sport: '#0CA678', general: '#868E96' };
const MAP = { politics: 'politics', conflict: 'conflict', business: 'business', technology: 'tech', science: 'science', climate: 'climate', health: 'health', culture: 'culture', sport: 'sport' };
export const classify = (category) => MAP[category.toLowerCase()] || 'general'; // topics.js: a feed's own category wins
export const W = 420, H = 880, WAIST = 520, MARGIN = 24, GAP = 9; const EASE = [[.5, .55], [.55, .5]];

export function layout(flowed, read) {
  const E = TOPICS.map(([key, label]) => { const f = flowed[key] || 0; return f > 0 && { key, label, flowed: f, read: Math.min(read[key] || 0, f) }; }).filter(Boolean);
  const F = E.reduce((a, e) => a + e.flowed, 0), R = E.reduce((a, e) => a + e.read, 0); if (!F) return { bands: [], F: 0, R: 0 };
  const usable = W - MARGIN * 2 - GAP * (E.length - 1), C = E.filter((e) => e.read > 0).sort((a, b) => b.read - a.read), fw = C.map((e) => e.read / R * 262), tot = fw.reduce((a, w) => a + w, 0) + 24 * Math.max(0, C.length - 1);
  let cur = W / 2 - tot / 2; const bot = {}, stem = {}; C.forEach((e, i) => { bot[e.key] = [cur + fw[i] / 2, fw[i]]; cur += fw[i] + 24; const t = C.length === 1 ? .5 : i / (C.length - 1); stem[e.key] = [W / 2 - 3 + t * 6, 1.5 + 2 * (e.read / C[0].read)]; });
  let c = MARGIN; const bands = E.map((e) => { const w = Math.max(e.flowed / F * usable, 3), x = c + w / 2; c += w + GAP; return { ...e, st: [[x, w], e.read ? stem[e.key] : [W / 2 + (x - W / 2) / (W / 2) * 4, .5], e.read ? bot[e.key] : null] }; });
  return { bands: [...bands.filter((b) => !b.read), ...bands.filter((b) => b.read).sort((a, b) => a.read - b.read)], F, R };
}
/** One tube, traced through M(across, along) onto a canvas path. st is three [centre, width] pairs. */
export function tube(x, st, M) {
  const Y = [0, WAIST, H], n = st[2] ? 3 : 2, e = (i, s) => st[i][0] + s * st[i][1] / 2; let p = M(e(0, -1), Y[0]); x.moveTo(p[0], p[1]);
  const run = (i, j, s, k1, k2) => { const d = Y[j] - Y[i], a = M(e(i, s), Y[i] + d * k1), b = M(e(j, s), Y[j] - d * k2), q = M(e(j, s), Y[j]); x.bezierCurveTo(a[0], a[1], b[0], b[1], q[0], q[1]); };
  for (let i = 0; i < n - 1; i++) run(i, i + 1, -1, EASE[i][0], EASE[i][1]); p = M(e(n - 1, 1), Y[n - 1]); x.lineTo(p[0], p[1]);
  for (let i = n - 1; i > 0; i--) run(i, i - 1, 1, EASE[i - 1][1], EASE[i - 1][0]); x.closePath();
}
/** Nothing read yet: the app's dotted ghost of the fan that reading would draw. */
export function ghost() { const o = []; for (let y = WAIST + 14; y < H; y += 14) { const h = 70 * (y - WAIST) / (H - WAIST); for (let x = W / 2 - h; x <= W / 2 + h; x += 10) o.push([x, y]); } return o; }

/* StoryClustering.kt: which headlines from different papers are the same story */
const STOP = new Set('said says amid over after with that this from into live news update updates could would will have has been were was are their they them more than then your you its his her our out off how why what when where who the and for but not new about which while still back day week year years top story stories report reports reveals'.split(' '));
export const keywords = (t) => new Set(t.toLowerCase().split(/[^\p{L}\p{Nd}]+/u).filter((w) => w.length >= 4 && !STOP.has(w)));
export function cluster(docs, min = 2) {
  const kw = docs.map((d) => keywords(d.title)), par = docs.map((_, i) => i), find = (x) => { while (par[x] !== x) x = par[x]; return x; };
  docs.forEach((a, i) => docs.forEach((b, j) => { if (j <= i || a.source === b.source) return; let s = 0; kw[i].forEach((w) => { if (kw[j].has(w)) s++; }); if (s >= min) { const p = find(i), q = find(j); if (p !== q) par[p] = q; } }));
  const G = {}; docs.forEach((_, i) => (G[find(i)] = G[find(i)] || []).push(i));
  return Object.values(G).map((I) => { const n = {}; I.forEach((i) => kw[i].forEach((w) => (n[w] = (n[w] || 0) + 1))); return { keywords: Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1)).slice(0, 4), members: I.map((i) => docs[i]), sources: new Set(I.map((i) => docs[i].source)).size }; }).filter((c) => c.sources > 1).sort((a, b) => b.sources - a.sources || b.members.length - a.members.length);
}
