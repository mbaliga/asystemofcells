import { GL } from './typewright-data.js';
/** contours of a letter as segments [p, q] or [p, c, c, q] */
export const unpack = (ch) => GL[ch][2].map((c) => c.map((s, i) => { const n = c[(i + 1) % c.length]; return s[0] === 2 ? [[s[1], s[2]], [n[1], n[2]]] : [[s[1], s[2]], [s[3], s[4]], [s[5], s[6]], [n[1], n[2]]]; }));
export const NOTICE = 'Copyright 2026 The Hyle Deco Project Authors (https://github.com/mbaliga/HyleDeco-gf)', LICENSE = 'This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org', URL_ = 'https://openfontlicense.org';
/* Hyle Deco's own pairs, plus the three the app sets in its Space room */
export const KERN = [['T', '.', -28], ['V', '.', -24], ['Y', '.', -24], ['L', 'T', -20], ['S', 'T', -20], ['L', 'V', -16], ['L', 'Y', -16], ['A', 'T', -12], ['P', 'A', -12], ['T', 'A', -12], ['T', 'S', -12], ['F', 'A', -10], ['V', 'A', -10], ['A', 'W', -8], ['W', 'A', -8], ['T', 'o', -60], ['T', 'y', -80], ['A', 'V', -90]];
const cache = {}; export const base = () => Object.keys(GL).map((ch) => cache[ch] || (cache[ch] = { ch, w: GL[ch][0], cs: unpack(ch) }));
