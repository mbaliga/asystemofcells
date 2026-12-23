// Pictures for the made-up sites. Only plain SVG attributes, so they survive Nakd (which strips every stylesheet), as a page's own images would.
const svg = (w, h, label, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, C = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`, R = (x, y, w, h, f, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${e}/>`;
const L = (d, s, w, e = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`, E = (x, y, a, b, f, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${e}/>`;
const n1 = (v) => Math.round(v * 10) / 10;

export const harbour = () => {
  let s = R(0, 0, 720, 480, '#F2CFA0') + R(0, 70, 720, 70, '#F0BF8C') + R(0, 140, 720, 80, '#EDA97A') + R(0, 220, 720, 90, '#E88E67') + C(430, 292, 104, '#D93F2B');
  s += P('M0 262 L60 240 L128 252 L190 232 L262 262 L330 270 L330 312 L0 312Z', '#8E4A55') + P('M560 296 L620 262 L720 244 L720 312 L560 312Z', '#8E4A55') + R(0, 308, 720, 172, '#23405E');
  for (let i = 0; i < 13; i++) { const w = 104 - i * 5.5 + (i % 3) * 14; s += R(n1(430 - w + (i % 2 ? 9 : -7)), 318 + i * 12, n1(w * 2), 5, i < 5 ? '#D93F2B' : '#B5404A', 'rx="2.5"'); }
  s += P('M202 142 L700 40 L720 40 L720 128 L202 150Z', '#FBEBC9', 'opacity=".55"') + P('M0 340 L42 306 L108 296 L176 300 L236 330 L258 360 L0 372Z', '#14202F');
  s += P('M152 304 L164 166 L196 166 L208 304Z', '#F8F0DF') + P('M157.500 240 L160 210 L200 210 L202.500 240Z', '#D93F2B') + P('M154 281 L156 262 L204 262 L206 281Z', '#D93F2B') + R(158, 156, 44, 10, '#14202F') + R(168, 132, 24, 24, '#FFE9A8') + P('M162 132 L180 112 L198 132Z', '#14202F');
  const boat = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">` + P('M-58 0 L62 0 L46 26 L-44 26Z', '#14202F') + P('M-6 -8 L-6 -108 L44 -8Z', '#F8F0DF') + P('M-14 -8 L-14 -86 L-48 -8Z', '#EAD8B8') + R(-12, -112, 4, 112, '#14202F') + '</g>';
  s += boat(566, 372, 1) + boat(330, 344, .5) + boat(660, 338, .36);
  [[300, 92], [336, 74], [372, 98], [520, 150], [92, 108]].forEach(([x, y]) => { s += L(`M${x - 13} ${y - 5} Q${x - 6} ${y - 10} ${x} ${y} Q${x + 6} ${y - 10} ${x + 13} ${y - 5}`, '#14202F', 3); });
  return svg(720, 480, 'A lighthouse at first light with three boats in the harbour', s);
};
export const bowl = () => {
  const r = rng(11); let s = C(368, 372, 296, '#9C2814') + C(350, 350, 296, '#FBE9C6') + C(350, 350, 270, '#EFD3A2') + C(350, 350, 254, '#B5281A') + C(344, 344, 238, '#C93A20') + C(336, 336, 176, '#D44A28');
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 60 + r() * 160, k = 5 + r() * 13; s += C(n1(350 + Math.cos(a) * d), n1(350 + Math.sin(a) * d), n1(k), '#F0933A', 'opacity=".75"'); }
  [[250, 250, 20], [330, 215, -30], [430, 260, 50], [225, 350, 80], [470, 360, 100], [300, 445, 10], [400, 460, -25], [360, 330, 35], [280, 330, -60], [440, 180, 15], [200, 440, 30], [500, 440, -50]].forEach(([x, y, a]) => { s += `<g transform="translate(${x} ${y}) rotate(${a})">` + E(3, 6, 40, 25, '#94200F') + E(0, 0, 40, 25, '#FFF1D3') + E(-10, -8, 18, 7, '#FFFFFF') + L('M-20 12 Q0 20 20 12', '#E4C48D', 4) + '</g>'; });
  const leaf = (x, y, a, k, c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">` + P('M0 0 C34 -46 92 -48 132 0 C92 46 34 46 0 0Z', c) + L('M6 0 L122 0 M36 0 L56 -20 M36 0 L56 20 M66 0 L86 -18 M66 0 L86 18', '#CFE0A0', 3.5) + '</g>';
  s += leaf(352, 340, -28, 1, '#41702B') + leaf(350, 344, 108, .84, '#5A8C36') + leaf(346, 338, 214, .74, '#2F5A22');
  for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 226; s += C(n1(350 + Math.cos(a) * d), n1(350 + Math.sin(a) * d), n1(1.4 + r() * 2.4), '#2A0F0A'); }
  s += `<g transform="translate(596 516) rotate(-42)">` + E(0, 0, 44, 60, '#F6D58E') + E(0, 4, 32, 46, '#DDB260') + R(-9, 52, 18, 210, '#F6D58E', 'rx="9"') + '</g>';
  return svg(700, 700, 'A bowl of tomato broth with butter beans and basil, from above', s);
};
const dark = (h) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * .68).toString(16).padStart(2, '0')).join('');
export const chair = (c = '#1D3FD8') => svg(620, 640, 'A cobalt lounge chair with ash legs',
  E(330, 588, 236, 20, '#C9C4D4') + L('M238 420 L176 580 M452 420 L512 580', '#B98A56', 17) + L('M292 424 L268 566 M404 424 L432 566', '#8F6638', 14) +
  L('M196 96 C160 220 196 344 246 384 C286 414 420 404 486 396', dark(c), 58) + L('M186 88 C150 214 186 336 236 376 C278 406 414 396 480 388', c, 56) + L('M172 96 C146 204 176 312 222 356', '#FFFFFF66', 9) + L('M344 292 L356 388', '#8F6638', 14) + L('M206 284 L372 280', dark(c), 26) + L('M204 278 L370 274', c, 24));
export const lamp = () => svg(300, 300, '', E(150, 270, 86, 10, '#C9C4D4') + L('M150 262 L150 116', '#2A2730', 8) + R(104, 256, 92, 12, '#2A2730', 'rx="6"') + P('M66 128 C72 60 228 60 234 128Z', '#E8492F') + E(150, 128, 84, 11, '#FFD9A0'));
export const stool = () => svg(300, 300, '', E(150, 270, 92, 10, '#C9C4D4') + L('M104 130 L80 264 M196 130 L220 264 M150 134 L150 268', '#B98A56', 13) + L('M92 206 L208 206', '#8F6638', 9) + E(150, 126, 92, 27, '#0E5B4C') + E(150, 116, 92, 27, '#17846E'));
export const shelf = () => svg(300, 300, '', E(150, 274, 104, 9, '#C9C4D4') + L('M62 40 L62 268 M238 40 L238 268', '#2A2730', 9) + R(54, 92, 192, 11, '#B98A56') + R(54, 168, 192, 11, '#B98A56') + R(54, 240, 192, 11, '#B98A56') + R(84, 48, 14, 44, '#E8492F') + R(102, 40, 18, 52, '#F1B33C') + R(124, 52, 12, 40, '#1D3FD8') + C(202, 70, 22, '#17846E') + R(150, 128, 58, 40, '#F6F3FA') + P('M88 240 C74 206 122 206 110 240Z', '#E8492F'));

export const sky = () => {
  const r = rng(77), c = 380; let s = C(c, c, 372, '#111A44') + C(c, c, 330, '#16225A');
  for (let i = 0; i < 520; i++) { const t = r() * 2 - 1, off = (r() + r() + r() - 1.5) * 74, a = -.7, x = c + t * 318 * Math.cos(a) - off * Math.sin(a), y = c + t * 318 * Math.sin(a) + off * Math.cos(a); if (Math.hypot(x - c, y - c) < 322) s += C(n1(x), n1(y), n1(.7 + r() * 1.1), '#9FB2FF', 'opacity=".7"'); }
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 322, k = r(); s += C(n1(c + Math.cos(a) * d), n1(c + Math.sin(a) * d), n1(1 + k * k * k * 4.2), k > .8 ? '#FFE3AE' : '#F4F1FF'); }
  for (let i = 0; i < 120; i++) { const a = i * Math.PI / 60, q = i % 10 ? 356 : 344; s += `<path d="M${n1(c + Math.cos(a) * q)} ${n1(c + Math.sin(a) * q)}L${n1(c + Math.cos(a) * 366)} ${n1(c + Math.sin(a) * 366)}" stroke="#8FA2F0" stroke-width="${i % 10 ? 1.5 : 3}"/>`; }
  const con = (p, e) => { s += L(e.map(([a, b]) => `M${p[a]} L${p[b]}`).join(' '), '#FFC76B', 2.4); p.forEach((q, i) => { const [x, y] = q.split(' '); s += C(x, y, i % 3 ? 5 : 7.5, '#FFF3D6'); }); };
  con(['300 250', '342 208', '398 196', '452 226', '432 290', '372 318', '330 392', '300 470', '250 440'], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [6, 7], [7, 8]]);
  con(['520 372', '572 410', '560 476', '498 500', '466 442'], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]); con(['170 300', '206 352', '168 404', '214 236'], [[3, 0], [0, 1], [1, 2]]);
  s += C(520, 172, 44, '#FFF3D6') + C(540, 162, 40, '#16225A');
  return svg(760, 760, 'Star chart for tonight with the Heron, the Kettle and the Ladder', s);
};
export const moth = () => {
  const half = P('M0 -20 C-40 -120 -190 -214 -316 -190 C-340 -186 -336 -160 -322 -136 C-292 -86 -262 -20 -190 14 C-120 40 -40 30 0 14Z', '#8A4B23') + P('M0 4 C-70 20 -186 20 -224 74 C-250 112 -214 176 -164 190 C-104 204 -44 140 0 60Z', '#C9772E') +
    P('M-26 -34 C-90 -112 -200 -166 -304 -168 C-282 -118 -246 -62 -196 -28 C-140 0 -76 -4 -26 -34Z', '#A9622D') + L('M-72 -92 C-84 -56 -76 -20 -58 12 M-140 -138 C-160 -92 -150 -34 -122 14 M-228 -176 C-248 -140 -236 -90 -206 -40', '#F0D9A8', 7) + L('M-252 -180 C-268 -148 -256 -110 -232 -70', '#3A1D10', 5) +
    C(-176, -86, 30, '#F0D9A8') + C(-176, -86, 21, '#1D3B3A') + C(-170, -92, 7, '#F7F1DE') + C(-128, 108, 40, '#F0D9A8') + C(-128, 108, 30, '#D94A2B') + C(-128, 108, 17, '#1D3B3A') + C(-121, 101, 6, '#F7F1DE') + L('M-214 104 C-206 150 -168 172 -128 168 C-92 164 -60 132 -34 96', '#6B3416', 7) +
    L('M-10 -58 C-36 -104 -74 -128 -112 -134', '#3A1D10', 5) + L([.2, .35, .5, .65, .8, .93].map((t) => { const x = -10 - 102 * t, y = -58 - 96 * t + 20 * t * t; return `M${n1(x)} ${n1(y)} l-4 -20 M${n1(x)} ${n1(y)} l-17 7`; }).join(' '), '#3A1D10', 3.5);
  const body = E(0, 40, 22, 78, '#3A1D10') + E(0, -26, 27, 34, '#6B3416') + [4, 26, 48, 70, 92].map((y) => L(`M-${20 - Math.abs(y - 40) / 9} ${y} Q0 ${y + 9} ${20 - Math.abs(y - 40) / 9} ${y}`, '#F0D9A8', 4)).join('') + C(-12, -56, 7, '#14100C') + C(12, -56, 7, '#14100C');
  return svg(720, 460, 'A large brown and orange moth with four eye spots', `<g transform="translate(360 238)">${half}<g transform="scale(-1 1)">${half}</g>${body}</g>`);
};
export const viaduct = () => {
  let s = R(0, 0, 760, 620, '#F7B267') + R(0, 0, 760, 120, '#F9C784') + C(560, 190, 92, '#FFF0C9') + P('M0 300 L110 180 L190 250 L300 120 L420 270 L520 214 L640 310 L760 250 L760 460 L0 460Z', '#F08A5D') + P('M300 120 L338 168 L312 176 L296 160 L274 184 L258 170Z', '#FFF0C9') + P('M0 380 L120 300 L260 372 L400 300 L560 384 L700 330 L760 350 L760 520 L0 520Z', '#B83B5E');
  s += P('M0 452 L140 398 L330 452 L520 408 L760 470 L760 620 L0 620Z', '#5B2A5E');
  let v = `M-4 376 L764 376 L764 402 `; for (let i = 7; i >= 0; i--) { const x = i * 100 - 20; v += `L${x + 100} 402 L${x + 100} 620 L${x + 80} 620 L${x + 80} 462 A40 44 0 0 0 ${x} 462 L${x} 620 `; } s += P(v + 'L-20 402 L-4 402Z', '#2B1B3D');
  s += L('M-4 371 L764 371', '#F9C784', 3); const car = (x, w) => R(x, 326, w, 42, '#0C7C74', 'rx="7"') + R(x, 352, w, 6, '#FFF0C9') + Array.from({ length: Math.floor((w - 16) / 22) }, (_, i) => R(x + 11 + i * 22, 334, 14, 13, '#FFE9A8', 'rx="2"')).join('');
  s += car(116, 128) + car(250, 128) + car(384, 128) + P('M518 326 L578 326 C612 326 628 346 632 368 L518 368Z', '#0C7C74') + P('M584 334 L596 334 C606 338 612 344 615 350 L584 350Z', '#FFE9A8') + R(518, 352, 110, 6, '#FFF0C9');
  for (let i = 0; i < 9; i++) s += R(i * 92 - 20 + (i % 2) * 20, 566 + (i % 3) * 14, 74, 5, '#F08A5D', 'rx="2.5" opacity=".7"');
  return svg(760, 620, 'A green train crossing a viaduct under orange hills', s);
};
export const umbrella = () => {
  const c = 360, n = 8; let s = '';
  for (let i = 0; i < n; i++) { const a = i * Math.PI / 4 + .2, b = a + Math.PI / 4, m = (a + b) / 2, p = (t, r) => `${n1(c + Math.cos(t) * r)} ${n1(c + Math.sin(t) * r)}`; s += P(`M${c} ${c} L${p(a, 344)} Q${p(m, 296)} ${p(b, 344)}Z`, i % 2 ? '#FF3D8B' : '#111111'); }
  for (let r = 118; r < 300; r += 13) s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="2"/>`;
  s += C(c, c, 98, '#FFFFFF') + C(c, c, 84, '#00B8A9') + L('M306 350 A54 54 0 0 1 414 350', '#111111', 8) + C(c, c, 11, '#111111');
  for (let i = 0; i < n; i++) { const a = i * Math.PI / 4 + .2; s += C(n1(c + Math.cos(a) * 346), n1(c + Math.sin(a) * 346), 9, '#111111'); }
  return svg(720, 720, 'An umbrella from above that is also a record', s);
};
export const isobars = () => {
  const blob = (x, y, r, k, w, f, st) => { let d = ''; for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.28318, q = r * (1 + .16 * k * Math.sin(2 * a + 1.1) + .09 * k * Math.sin(3 * a + 4)); d += (i ? 'L' : 'M') + n1(x + Math.cos(a) * q * 1.35) + ' ' + n1(y + Math.sin(a) * q); } return P(d + 'Z', f, `stroke="${st}" stroke-width="${w}"`); };
  let s = R(0, 0, 760, 520, '#BFD9DE'); ['#AECDD5', '#9CC0CB', '#88B1C0', '#729FB2', '#5B8BA2', '#457690', '#30607C'].forEach((f, i) => { s += blob(500 - i * 9, 250 + i * 8, 250 - i * 34, 1.3 - i * .1, 2.5, f, '#F4FAFA'); });
  ['#CBE0DF', '#D9E8E2', '#E7EFE4', '#F4F3E2'].forEach((f, i) => { s += blob(120 - i * 5, 130 + i * 4, 128 - i * 30, 1.2, 2.5, f, '#7FA7B4'); });
  s += L('M330 520 C360 420 430 330 560 300 C640 282 700 300 760 270', '#C8402F', 5); [[352, 452, -62], [404, 372, -48], [478, 322, -28], [566, 299, -14], [650, 292, 2]].forEach(([x, y, a]) => { s += P('M-17 0 A17 17 0 0 1 17 0Z', '#C8402F', `transform="translate(${x} ${y}) rotate(${a})"`); });
  return svg(760, 520, 'Pressure chart with a deep low to the east and a warm front', s);
};
export const drops = (n, c = '#F4FAFA') => svg(44, 44, '', P('M10 25 A10 10 0 0 1 12 9 A12 12 0 0 1 34 12 A8 8 0 0 1 34 27 L12 27Z', c) + Array.from({ length: n }, (_, i) => L(`M${13 + i * 9} 33 l-3 7`, c, 3)).join(''));
export const jars = () => svg(320, 240, 'Three jars of pickled lemons', R(0, 0, 320, 240, '#F2B63C') + [40, 130, 220].map((x, i) => R(x, 70, 64, 122, '#FFF3DF', 'rx="12"') + R(x + 6, 104 + i * 8, 52, 82 - i * 8, '#F7D65A', 'rx="8"') + C(x + 22, 134 + i * 6, 12, '#E89A1C') + C(x + 40, 160, 13, '#E89A1C') + R(x + 4, 56, 56, 18, '#5B6B2B', 'rx="5"')).join('') + R(0, 192, 320, 48, '#B2331E'));
export const loaf = () => svg(320, 240, 'A round loaf, scored on top', R(0, 0, 320, 240, '#5B6B2B') + E(164, 176, 124, 26, '#44511E') + P('M40 160 C40 70 280 70 280 160 C280 196 40 196 40 160Z', '#C67A35') + P('M58 150 C66 88 254 88 262 150 C220 122 100 122 58 150Z', '#E2A25A') + L('M112 104 L134 140 M156 96 L168 136 M200 102 L206 140', '#FFF0D2', 8));
export const noodles = () => svg(320, 240, 'A plate of green noodles', R(0, 0, 320, 240, '#F6D9C4') + C(160, 124, 100, '#FFFFFF') + C(160, 124, 82, '#EDE6DA') + [0, 1, 2, 3, 4, 5, 6].map((i) => L(`M${100 + i * 4} ${84 + i * 13} C${130 + i * 6} ${52 + i * 16} ${190 - i * 4} ${128 + i * 8} ${222 - i * 3} ${88 + i * 12}`, i % 2 ? '#7C9A3A' : '#9DB84F', 9)).join('') + C(140, 110, 9, '#D9432A') + C(186, 140, 9, '#D9432A') + C(156, 164, 9, '#D9432A'));
export const goose = () => svg(320, 220, 'A goose standing at a post office counter', R(0, 0, 320, 220, '#C9D6CF') + R(0, 150, 320, 70, '#8E4A55') + R(0, 142, 320, 12, '#14202F') + P('M96 142 C92 96 150 78 196 96 C214 102 232 92 238 82 C240 112 216 142 188 142Z', '#FBF7EC') + L('M122 104 C104 84 120 58 112 42', '#FBF7EC', 18) + C(112, 38, 15, '#FBF7EC') + P('M100 34 L74 42 L100 47Z', '#E88E3A') + C(108, 34, 3, '#14202F') + R(248, 100, 40, 42, '#D93F2B') + R(256, 112, 24, 5, '#14202F'));
export const clock = () => svg(320, 220, 'The town hall clock', R(0, 0, 320, 220, '#23405E') + R(92, 30, 136, 190, '#EAD8B8') + P('M80 34 L160 -14 L240 34Z', '#8E4A55') + C(160, 100, 52, '#14202F') + C(160, 100, 45, '#FBF7EC') + L('M160 100 L160 68 M160 100 L184 112', '#14202F', 6) + R(144, 172, 32, 48, '#14202F'));

const ico = (b) => `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">${b}</svg>`;
export const icons = {
  post: ico(R(0, 0, 20, 20, '#B3261E') + P('M7.500 17 L8.500 7 H11.500 L12.500 17Z', '#fff') + R(8.300, 4, 3.400, 2.400, '#FFE9A8')), bowl: ico(R(0, 0, 20, 20, '#D9432A') + C(10, 10, 7, '#FBE9C6') + C(10, 10, 4.800, '#8E1D10') + E(10, 10, 3, 1.600, '#8FB34A')), chair: ico(R(0, 0, 20, 20, '#E9E6EF') + L('M6 4 C5 9 6 11.500 8 12 H14.500 M8.500 13 L7 17 M13 13 L14 17', '#1D3FD8', 2.200)),
  star: ico(R(0, 0, 20, 20, '#111A44') + P('M10 3 L11.600 8.400 L17 10 L11.600 11.600 L10 17 L8.400 11.600 L3 10 L8.400 8.400Z', '#FFC76B')), moth: ico(R(0, 0, 20, 20, '#DDE5CF') + P('M10 9 C7 3 2 4 2 6 C3 9 6 11 10 11 C14 11 17 9 18 6 C18 4 13 3 10 9Z M10 11 C6 11 4 14 6 16 C8 17 10 14 10 12 C10 14 12 17 14 16 C16 14 14 11 10 11Z', '#8A4B23')), train: ico(R(0, 0, 20, 20, '#F08A5D') + R(4, 5, 12, 9, '#0C7C74', 'rx="2.500"') + R(6, 7, 8, 3, '#FFE9A8') + L('M6 17 H14', '#2B1B3D', 1.800)),
  brolly: ico(R(0, 0, 20, 20, '#F7E71C') + P('M2.500 11 A7.500 7.500 0 0 1 17.500 11Z', '#111') + L('M10 11 V15.500 A1.800 1.800 0 0 1 6.500 15.500', '#FF3D8B', 1.800)), rain: ico(R(0, 0, 20, 20, '#30607C') + P('M10 3 C14 8 15 10 15 12.500 A5 5 0 0 1 5 12.500 C5 10 6 8 10 3Z', '#E7EFE4')),
};
const A = (b) => `<svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">${b}</svg>`;
export const ads = {
  hose: A([48, 36, 24].map((r) => `<circle cx="58" cy="62" r="${r}" fill="none" stroke="#0A8F3C" stroke-width="9"/>`).join('') + L('M58 14 C86 4 104 12 110 26', '#0A8F3C', 9) + R(98, 22, 20, 12, '#C4002B', 'rx="3" transform="rotate(60 108 28)"')),
  hat: A(E(60, 92, 54, 12, '#1B0040') + R(32, 26, 56, 64, '#1B0040', 'rx="4"') + R(32, 70, 56, 13, '#39FF88') + C(48, 46, 6, '#fff') + C(72, 46, 6, '#fff') + C(48, 47, 2.600, '#1B0040') + C(72, 47, 2.600, '#1B0040')),
  boat: A(P(Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, r = i % 2 ? 42 : 58; return (i ? 'L' : 'M') + n1(60 + Math.cos(a) * r) + ' ' + n1(60 + Math.sin(a) * r); }).join('') + 'Z', '#FF7A00') + P('M22 74 H98 L86 92 H34Z', '#fff') + P('M58 68 V26 L90 68Z', '#FFD400') + R(53, 24, 4, 50, '#fff')),
  ham: A(R(8, 66, 104, 30, '#fff', 'rx="13"') + P('M30 66 C24 30 78 20 92 46 C98 58 88 66 78 66Z', '#B5304F') + P('M38 60 C36 38 72 32 82 48 C86 56 80 60 72 60Z', '#FFB3C4') + R(88, 42, 24, 9, '#fff', 'rx="4.500"') + L('M48 50 q5 5 10 0 M64 50 q5 5 10 0', '#2A0016', 3)),
  phone: A(R(34, 8, 52, 104, '#06240F', 'rx="10"') + R(40, 18, 40, 80, '#BFF5D2', 'rx="3"') + L('M47 48 h9 M65 48 h9 M50 76 q10 -11 20 0', '#06240F', 4) + C(76, 62, 4, '#2196F3')),
};
