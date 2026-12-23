// SPDX-License-Identifier: GPL-3.0-or-later
// Finds a file by a few letters of its name, or a line by the words in it, and leaves build output out. Follows ProjectFinder.
const SKIP = /(^|\/)(node_modules|build|dist|\.git)\/|\.hex$/;
/** How well the letters fit the name, in order: together and at the start of a part counts for more. */
export function fits(typed, path) {
  const q = typed.toLowerCase().replace(/\s+/g, ''), p = path.toLowerCase(); if (!q) return { score: 0, at: [] }; const at = []; let score = 0, i = p.lastIndexOf('/') + 1; if (!inOrder(q, p, i)) i = 0;
  for (const c of q) { const j = p.indexOf(c, i); if (j < 0) return null; score += j === (at.at(-1) ?? -2) + 1 ? 6 : 1; if (j === 0 || /[/._-]/.test(p[j - 1])) score += 5; at.push(j); i = j + 1; } return { score: score - path.length * .05, at };
}
const inOrder = (q, p, i) => [...q].every((c) => { const j = p.indexOf(c, i); i = j + 1; return j >= 0; });
export function find(files, typed) {
  const paths = Object.keys(files).filter((p) => !SKIP.test(p)).sort(), names = typed.trim() ? paths.map((path) => ({ path, ...fits(typed, path) })).filter((x) => x.at?.length).sort((a, b) => b.score - a.score).slice(0, 8) : [], words = typed.trim().toLowerCase(), lines = [];
  if (words.length >= 2) for (const path of paths) { const hits = []; files[path].split('\n').forEach((text, n) => { const at = text.toLowerCase().indexOf(words); if (at >= 0 && hits.length < 20) hits.push({ line: n + 1, text, at, len: words.length }); }); if (hits.length) lines.push({ path, hits }); }
  return { names, lines, count: lines.reduce((n, f) => n + f.hits.length, 0) };
}
