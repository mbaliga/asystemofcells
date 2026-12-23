/* Clavis: the page is the app's field of words, and the scroll flies through it. */
import { $, $$, clamp, lerp, sm, RM, inView, chrome } from './lib.js';
import { readWords, makeField, contours, LO, NAME, COL, INK, SOFT, RING, BOR, KIN, HOLD, fontOf } from './clavis-field.js';
import { PAGES, GUESS } from './clavis-comic.gen.js';

chrome();
const D = readWords(window.CLAVIS), cv = $('#field'), body = document.body, flight = $('.flight'), hands = $('.hands'), caps = $$('.flight .c'), panel = $('.panel'), card = $('.card');
const small = Math.min(screen.width || 999, innerWidth) < 700;
const F = makeField(cv, D, { dust: small ? 3600 : 7200, dpr: 2 }), HULL = contours(D.map);
const TAU = Math.PI * 2, home = (s) => { const w = D.get(s); return w; };

/* ---------- the flight: each scene, and how many screens of scroll it gets ---------- */
const STOPS = [['top', .9], ['night', 1.6], ['shift', 1.9], ['north', 1.6], ['magic', 1.4], ['coffee', 1.7], ['friends', 1.5], ['day', 1.8], ['map', 1.3], ['comic', 2], ['path', 1.2]];
const AFTER = ['hands', 'read', 'guess', 'key', 'low'], ix = (id) => STOPS.findIndex((s) => s[0] === id), LEN = STOPS.reduce((a, s) => a + s[1], 0);
const css = CSS.supports && CSS.supports('height', '1svh') ? 'svh' : 'vh'; flight.style.height = (LEN + 1) * 100 + css;

/* how the app would space one word you keep remembering: its own FSRS-5, retention 0.9 */
const Q = [.40255, 1.18385, 3.173, 15.69105, 7.1949, .5345, 1.4604, .0046, 1.54575, .1192, 1.01925], FA = 19 / 81;
export const retr = (d, S) => Math.pow(1 + FA * d / S, -.5), ivl = (S, r = .9) => Math.max(1, Math.round(S / FA * (Math.pow(r, -2) - 1)));
const RET = (() => { const init = (g) => clamp(Q[4] - Math.exp(Q[5] * (g - 1)) + 1, 1, 10); let S = Q[2], d = init(3), t = 0; const out = [{ t: 0, S }]; for (let i = 0; i < 4; i++) { const n = ivl(S), r = retr(n, S); t += n; S = S * (Math.exp(Q[8]) * (11 - d) * Math.pow(S, -Q[9]) * (Math.exp(Q[10] * (1 - r)) - 1) + 1); d = clamp(Q[7] * init(4) + (1 - Q[7]) * d, 1, 10); out.push({ t, S, n }); } return out; })();
$('[data-ivl]').textContent = `${RET[1].n} days, then ${RET[2].n}, then ${RET[3].n}`;
const DAYS = 60, held = (day) => { let q = RET[0]; for (const r of RET) if (r.t <= day) q = r; return retr(day - q.t, q.S); }, alone = (day) => retr(day, RET[0].S);

/* ---------- layout: where each scene's picture may stand ---------- */
let W = 0, H = 0, VH = 0, wide = true, boxes = [], rects = [];
function layout() {
  F.size(); W = F.w; VH = innerHeight; H = $('.hold').offsetHeight; wide = W >= 900 && W > H;
  rects = caps.map((c) => { const h = $('.hold').getBoundingClientRect(), r = c.getBoundingClientRect(); return { x: r.left, y: r.top - h.top, w: r.width, h: r.height }; });
  boxes = caps.map((c, i) => {
    const r = rects[i], k = c.classList; let x0 = 8, x1 = W - 8, y0 = 62, y1 = H - 10;
    if (k.contains('bl')) { if (wide) { x0 = W * .22; x1 = W * 1.06; y0 = 10; y1 = H * .82; } else y1 = r.y - 4; }
    else if (k.contains('mid')) y1 = r.y - 8;
    else if (wide && k.contains('tl')) y0 = r.y + r.h - 20;
    else if (wide && k.contains('low')) { x0 = W * .2; y0 = 30; y1 = H + 10; }
    else if (!wide) { if (k.contains('hi')) y0 = r.y + r.h + 8; else y1 = r.y - 10; }
    else if (k.contains('l')) { x0 = r.x + r.w + W * .03; x1 = W - W * .03; } else { x0 = W * .03; x1 = r.x - W * .03; }
    const q = fit(x0, x1, y0, y1); if (k.contains('mid')) q.S = Math.min(W, (y1 - y0) * 1.45); return q;
  });
  const t = wide ? 0 : ($('.say').offsetHeight + 72), b = wide ? 0 : $('.tools').offsetHeight + 14;
  boxes.full = fit(0, W, 40, H); boxes.hands = wide ? fit(W * .18, W, 60, H - 56) : fit(0, W, t, H - b);
  boxes.deep = { cx: W * .5, cy: H * .78, S: Math.min(W, H) };
  const p = boxes[ix('comic')], pw = Math.min((p.x1 - p.x0) - (wide ? 20 : 24), (p.y1 - p.y0) * 588 / 518, 640); panel.style.width = pw + 'px'; panel.style.height = pw * 518 / 588 + 'px'; panel.style.left = p.cx - pw / 2 + 'px'; panel.style.top = p.cy - pw * 518 / 588 / 2 + 'px'; panel._w = pw;
  anchors(); keys(); F.forget(); kick();
}
const fit = (x0, x1, y0, y1) => ({ x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, S: Math.max(200, Math.min(x1 - x0, (y1 - y0) * 1.12)) });

/* ---------- the camera's road: smooth curves through a few chosen views ---------- */
const CH = ['th', 'ph', 'lr', 'tx', 'ty', 'tz', 'flat', 'lab', 'ln', 'dust', 'rise', 'dim', 'cx', 'cy', 'lS'];
let road = null;
const pc = (xs, ys) => { const n = xs.length, d = [], m = [ (0) ]; for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i])); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])); m.push(0); return m; };
function keys() {
  const no = home('es:noche'), K = [], at = (w) => [w.x, w.y0 + w.h * HOLD + .02, w.zz], cen = (a, r, y = .3) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const add = (g, th, ph, r, T, box, o = {}) => K.push({ g, th, ph, lr: Math.log(r), tx: T[0], ty: T[1], tz: T[2], flat: 0, lab: 0, ln: 22, dust: 1, rise: 1, dim: 1, cx: box.cx, cy: box.cy, lS: Math.log(box.S), ...o });
  const b = (id) => boxes[ix(id)], i = ix, O = [0, .1, 0], N = at(no), near = { lab: .9, ln: wide ? 20 : 11, dim: .84 };
  const z = wide ? 1 : 1.1; add(-.2, -1.2, .25, 1.72 * z, O, b('top')); add(.7, -.86, .3, 1.58 * z, O, b('top'));
  add(i('night') + .22, -.42, .40, .62, N, b('night'), near); add(i('night') + .45, -.2, .36, .5, N, b('night'), near); add(i('night') + .78, .72, .33, .5, N, b('night'), near); add(i('night') + .92, .84, .33, .5, N, b('night'), near);
  add(i('shift') + .2, .92, .32, .48, N, b('shift'), { lab: .5, ln: 8, dim: .8 }); add(i('shift') + .86, 1.12, .34, .45, N, b('shift'), { lab: .5, ln: 8, dim: .8 });
  const G = cen(2.28, .46, .36); add(i('north') + .22, 2.12, .36, .52, G, b('north'), near); add(i('north') + .86, 2.46, .36, .49, G, b('north'), near);
  const J = cen(3.93, .42, .34); add(i('magic') + .22, 3.8, .36, .52, J, b('magic'), near); add(i('magic') + .86, 4.06, .38, .48, J, b('magic'), near);
  add(i('coffee') + .24, 5.1, .66, 2.02, O, b('coffee'), { dim: .72 }); add(i('coffee') + .86, 5.4, .72, 1.94, O, b('coffee'), { dim: .72 });
  const L = cen(.72, .46, .34); add(i('friends') + .22, 6.86, .36, .52, L, b('friends'), near); add(i('friends') + .86, 7.1, .38, .48, L, b('friends'), near);
  const Y = cen(.78, .2, .5); add(i('day') + .2, 7.62, .13, 1.3, Y, b('day'), { rise: 1.35, dim: .8 }); add(i('day') + .88, 7.95, .14, 1.3, Y, b('day'), { rise: 1.35, dim: .8 });
  const up = TAU + Math.PI / 2, M = { flat: 1, lab: 1, ln: wide ? 90 : 44, dust: .3 }; add(i('map') + .3, up, 1.54, wide ? 2.12 : 2, [0, 0, 0], b('map'), M); add(i('map') + .86, up + .1, 1.54, wide ? 1.98 : 1.9, [0, 0, 0], b('map'), M);
  add(i('comic') + .16, 8.3, .42, .62, N, b('comic'), { dim: .9 }); add(i('comic') + .34, 8.42, .42, .56, N, b('comic'), { dim: .42 }); add(i('comic') + .9, 8.7, .44, .54, N, b('comic'), { dim: .42 });
  const U = [Math.cos(9.25) * .16, .1, Math.sin(9.25) * .16]; add(i('path') + .3, 9.2, .84, 1.96, U, b('path'), { lab: 1, ln: 60, dim: .6 }); add(i('path') + .92, 9.36, .84, 1.9, U, b('path'), { lab: 1, ln: 60, dim: .6 });
  add(11.2, up, 1.54, 1.86, [0, 0, 0], boxes.hands, { ...M, ln: wide ? 120 : 60 }); add(11.9, up, 1.54, 1.86, [0, 0, 0], boxes.hands, { ...M, ln: wide ? 120 : 60 });
  add(12.2, 8.5, .5, 1.9, O, boxes.full, { dim: .34 }); add(12.85, 8.9, .5, 1.8, O, boxes.full, { dim: .34 });
  add(13.3, 9.3, .8, 2, O, boxes.full, { dim: .5 }); add(13.8, 9.5, .8, 1.95, O, boxes.full, { dim: .5 });
  add(14.4, 10.1, .3, 1.5, O, boxes.deep, { dim: .5 }); add(15.2, 10.4, .24, 2, O, boxes.deep, { dim: .16 }); add(16, 10.6, .24, 2, O, boxes.deep, { dim: .16 });
  const xs = K.map((k) => k.g); road = { xs, c: CH.map((n) => { const ys = K.map((k) => k[n]); return [ys, pc(xs, ys)]; }) };
}
function view(g) {
  const { xs, c } = road, n = xs.length; let i = 0; while (i < n - 2 && g > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], t = clamp((g - xs[i]) / h), v = {}, a = (1 + 2 * t) * (1 - t) ** 2, b = t * (1 - t) ** 2, d = t * t * (3 - 2 * t), e = t * t * (t - 1);
  CH.forEach((k, j) => { const [y, m] = c[j]; v[k] = a * y[i] + b * h * m[i] + d * y[i + 1] + e * h * m[i + 1]; });
  v.r = Math.exp(v.lr); v.S = Math.exp(v.lS); v.lit = null; return v;
}

/* ---------- words that step out of the field ----------
   a, b, c: right, up and away from the middle of the picture; s: letter size; all as shares of the picture */
const A = [], act = (id, l, forms, k, o = {}) => { const ref = o.home ? home(o.home) : null; A.push({ id, l, ref, forms, k: k.map(([g, q]) => [g, q]), cap: o.cap, dyn: o.dyn, met: o.met || [], big: true, col: o.col || COL[l], group: o.group, capx: o.capx || 0 }); };
const G = {};                                                         // frames of reference, one for each group of words
const near = (n) => ({ k: 0, a: 0, b: 0, c: 0, s: .1, o: 0, al: 0, cl: 0, f: 0, ...n });
(() => {
  const n = ix('night'), s = ix('shift'), no = ix('north'), m = ix('magic'), c = ix('coffee'), f = ix('friends'), d = ix('day'), co = ix('comic');
  const N = home('es:noche'), T = [N.x, N.y0 + N.h * HOLD + .02, N.zz];
  G.night = { th: .9, ph: .33, r: .5, T };
  const col = (b, f = 0) => near({ k: 1, o: 1, a: .07, b: b * .95, s: .158, al: 1, cl: 1, f });
  const row = (id, l, w, cap, b, start, seat, h) => act(id, l, w, [...start, [n + .8, seat], [n + .95, seat], [s + .2, col(b)], [s + .38, col(b)], [s + .46, col(b, 1)], [s + .62, col(b, 1)], [s + .7, col(b, 2)], [s + .88, col(b, 2)], [s + 1.02, near({ b, s: .1, al: 1, cl: 1, f: 2 })]], { home: h, cap, group: 'night' });
  row('la', 'la', [['no', 'ct', 'em'], ['la', 'ct', 'em'], ['o', 'ct', 'o']], ['Latin, night', 'Latin, milk', 'Latin, eight'], .345, [[n + .5, near({ a: 0, b: .24, s: .09 })], [n + .68, near({ o: 1, k: 1, a: .02, b: .3, c: .12, s: .11 })]], near({ o: 1, k: 1, a: .02, b: .3, c: .12, s: .11 }));
  const one = near({ k: 1, o: 1, s: .27 }); row('noche', 'es', [['no', 'ch', 'e'], ['le', 'ch', 'e'], ['o', 'ch', 'o']], ['Spanish'], .115, [[n + .02, near()], [n + .24, one], [n + .44, one], [n + .62, near({ k: 1, o: 1, a: -.26, b: .07, c: -.1, s: .13 })]], near({ k: 1, o: 1, a: -.26, b: .07, c: -.1, s: .13 }), 'es:noche');
  row('nuit', 'fr', [['nu', 'it', ''], ['la', 'it', ''], ['hu', 'it', '']], ['French'], -.115, [[n + .58, near()], [n + .77, near({ k: 1, o: 1, a: .28, b: -.04, c: .12, s: .15 })]], near({ k: 1, o: 1, a: .28, b: -.04, c: .12, s: .15 }), 'fr:nuit');
  row('notte', 'it', [['no', 'tt', 'e'], ['la', 'tt', 'e'], ['o', 'tt', 'o']], ['Italian'], -.345, [[n + .6, near()], [n + .79, near({ k: 1, o: 1, a: .05, b: -.27, c: -.06, s: .135 })]], near({ k: 1, o: 1, a: .05, b: -.27, c: -.06, s: .135 }), 'it:notte');

  G.north = { th: 2.3, ph: .36, r: .5, T: [Math.cos(2.28) * .46, .36, Math.sin(2.28) * .46] };
  const st = (id, l, w, cap, q, t0, h) => act(id, l, w, [[no + t0, near({ b: q.b })], [no + t0 + .22, near({ k: 1, o: 1, ...q })], [no + .42, near({ k: 1, o: 1, ...q })], [no + .5, near({ k: 1, o: 1, ...q, f: 1 })], [no + .64, near({ k: 1, o: 1, ...q, f: 1 })], [no + .72, near({ k: 1, o: 1, ...q, f: 2 })], [no + .88, near({ k: 1, o: 1, ...q, f: 2 })], [no + 1.02, near({ b: q.b, f: 2 })]], { home: h, cap, group: 'north' });
  st('en', 'en', [['wa', 't', 'er'], ['ea', 't', ''], ['forge', 't', '']], ['English'], { a: .05, b: .02, c: -.12, s: .16 }, .02, null);
  st('de', 'de', [['Wa', 'ss', 'er'], ['e', 'ss', 'en'], ['verge', 'ss', 'en']], ['German'], { a: -.05, b: .3, c: .16, s: .15 }, .06, 'de:wasser');
  st('nl', 'nl', [['wa', 't', 'er'], ['e', 't', 'en'], ['verge', 't', 'en']], ['Dutch'], { a: -.03, b: -.27, c: .1, s: .15 }, .1, 'nl:water');

  G.magic = { th: 3.93, ph: .37, r: .5, T: [Math.cos(3.93) * .42, .34, Math.sin(3.93) * .42] };
  const mg = (id, l, w, cap, a, h, capx) => act(id, l, w, [[m + .03, near()], [m + .24, near({ k: 1, o: 1, a, b: .15, c: a, s: .17 })], [m + .32, near({ k: 1, o: 1, a, b: .15, c: a, s: .17 })], [m + .48, near({ k: 1, o: 1, b: .17, s: .29, f: 0 })], [m + .88, near({ k: 1, o: 1, b: .17, s: .29 })], [m + 1.02, near({ b: .1 })]], { home: h, cap, group: 'magic', capx });
  mg('zh', 'zh', [['', '魔法', '']], ['Chinese, mófǎ'], -.24, 'zh:魔法', -1); mg('ja', 'ja', [['', '魔法', '']], ['Japanese, mahō'], .24, 'ja:魔法', 1);
  act('ko', 'ko', [['', '마법', '']], [[m + .3, near()], [m + .52, near({ k: 1, o: 1, b: -.25, s: .2 })], [m + .88, near({ k: 1, o: 1, b: -.25, s: .2 })], [m + 1.02, near()]], { home: 'ko:마법', cap: ['Korean, mabeop'], group: 'magic' });

  G.coffee = { th: 5.25, ph: .69, r: 1.98, T: [0, .1, 0] };
  const cf = (id, l, w, t, a, b, s, h) => act(id, l, [['', w, '']], [[c + t - .1, near({ a, b, s: s * .3 })], [c + t + .03, near({ k: 1, o: 1, a, b, s })], [c + .88, near({ k: 1, o: 1, a, b, s })], [c + 1, near({ a, b, s: s * .3 })]], { home: h, cap: [id === 'qahwa' ? 'Arabic, qahwa' : NAME[l]], group: 'coffee' });
  cf('qahwa', 'ar', 'قهوة', .2, 0, -.33, .15, 'ar:قهوة'); cf('caffe', 'it', 'caffè', .38, -.33, -.2, .088, 'it:caffé'); cf('cafefr', 'fr', 'café', .48, -.38, .02, .088, 'fr:café'); cf('cafees', 'es', 'café', .57, -.27, .24, .088, 'es:café'); cf('kaffee', 'de', 'Kaffee', .6, .03, .33, .088, 'de:kaffee'); cf('koffie', 'nl', 'koffie', .5, .31, .22, .085, null); cf('koohii', 'ja', 'コーヒー', .69, .34, .02, .06, 'ja:コーヒー'); cf('kafei', 'zh', '咖啡', .64, .31, -.18, .085, 'zh:咖啡');

  G.friends = { th: 6.98, ph: .37, r: .5, T: [Math.cos(.72) * .46, .34, Math.sin(.72) * .46] };
  const fr = (id, l, w, cap, b, t0, h) => act(id, l, w, [[f + t0, near()], [f + .24, near({ k: 1, o: 1, s: .27, b: id === 'large' ? -.2 : .04, ...(id === 'large' ? { o: 0 } : {}) })], [f + .36, near({ k: 1, o: 1, s: .27, b: id === 'large' ? -.2 : .04, ...(id === 'large' ? { o: 0 } : {}) })], [f + .56, near({ k: 1, o: 1, b, s: .2, f: 1 })], [f + .88, near({ k: 1, o: 1, b, s: .2, f: 1 })], [f + 1.02, near({ b, f: 1 })]], { home: h, cap, group: 'friends' });
  fr('largoes', 'es', [['', 'largo', ''], ['', 'largo', '']], ['', 'Spanish, long'], .3, .02, 'es:largo'); fr('largoit', 'it', [['', 'largo', ''], ['', 'largo', '']], ['', 'Italian, wide'], .01, .05, 'it:largo'); fr('large', 'fr', [['', 'large', ''], ['', 'large', '']], ['', 'French, wide'], -.28, .1, 'fr:large');

  const Y = [Math.cos(.78) * .2, .5, Math.sin(.78) * .2]; G.day = { th: 7.78, ph: .14, r: 1.3, T: Y };
  act('sink', 'es', [['', 'noche', '']], [[d + .04, near()], [d + .2, near({ k: 1, o: 1, s: .1 })], [d + .9, near({ k: 1, o: 1, s: .1 })], [d + 1.02, near({ s: .1 })]], { home: 'es:noche', cap: [''], group: 'day', dyn: (g) => { const q = dayAt(g); return { a: spot(q)[0], b: spot(q)[1] + .075 }; } });
  G.comic = { th: 8.36, ph: .42, r: .58, T };
  act('door', 'es', [['', 'noche', '']], [[co - .02, near()], [co + .13, near({ k: 1, o: 1, s: .22 })], [co + .17, near({ k: 1, o: 1, s: .23 })], [co + .22, near({ k: 1, s: .25 })]], { home: 'es:noche', cap: [''], group: 'comic' });
})();
const dayAt = (g) => sm(.24, .84, g - ix('day')) * DAYS, spot = (day, f = held) => [lerp(-.38, .36, day / DAYS) * (wide ? 1.45 : 1), lerp(-.2, .3, (f(day) - .4) / .6)];
/* every word of the lexicon this page has introduced */
const STORY = 'es:noche fr:nuit it:notte es:leche fr:lait it:latte es:ocho fr:huit it:otto de:wasser nl:water de:essen nl:eten de:vergessen nl:vergeten zh:魔法 ja:魔法 ko:마법 ar:قهوة it:caffé fr:café es:café de:kaffee zh:咖啡 ja:コーヒー es:largo it:largo fr:large'.split(' ').map(home), met = new Set(STORY), first = $('[data-n]');
const count = () => { first.textContent = met.size; };
count();
const LINES = [['la', 'noche'], ['la', 'nuit'], ['la', 'notte']];
const HOPS = [['qahwa', 'caffe', .26, .38], ['qahwa', 'koffie', .3, .48], ['caffe', 'cafefr', .4, .48], ['cafefr', 'cafees', .49, .57], ['cafefr', 'kaffee', .5, .6], ['cafefr', 'kafei', .52, .64], ['koffie', 'koohii', .6, .69]];

function pose(a, g) {
  const k = a.k; if (g <= k[0][0]) return k[0][1]; const n = k.length; if (g >= k[n - 1][0]) return k[n - 1][1]; let i = 0; while (g > k[i + 1][0]) i++; const t = sm(k[i][0], k[i + 1][0], g), p = k[i][1], q = k[i + 1][1], o = {}; for (const c in p) o[c] = lerp(p[c], q[c], t); return o;
}
const seat = (fr, p) => { const R = fr.r, cp = Math.cos(fr.ph), sp = Math.sin(fr.ph), ct = Math.cos(fr.th), st = Math.sin(fr.th), a = p.a * R * (1 + p.c), b = p.b * R * (1 + p.c), c = p.c * R; return [fr.T[0] + a * st - b * sp * ct - c * cp * ct, fr.T[1] + b * cp - c * sp, fr.T[2] - a * ct - b * sp * st - c * cp * st]; };
const spotOf = (w, v) => [w.x, (w.y0 + w.h * HOLD * v.rise) * (1 - v.flat), w.zz];
/** put an actor on screen: position, letter size, box */
function place(a, p, fr, v) {
  const s = seat(fr, p); let q = s, em = fr.r * p.s * (1 + p.c);
  if (a.ref && p.k < 1) { const h = spotOf(a.ref, v), u = p.k; q = [0, 1, 2].map((i) => lerp(h[i], s[i], u)); q[1] += Math.sin(Math.PI * u) * .1 * fr.r; em = lerp(.012, em, u); }
  const o = F.proj(q[0], q[1], q[2]); if (!o) return null; const px = em * o.k, al = clamp(p.o * 2);
  return { a, p, x: o.x, y: o.y, zc: o.zc, px, al };
}
const seg = (a, i) => a.forms[Math.min(i, a.forms.length - 1)], capOf = (a, i) => a.cap ? a.cap[Math.min(i, a.cap.length - 1)] : '';
function measure(m) {
  const f = fontOf(m.a.l, 1), w = (s) => (s ? F.width(f, s) : 0) * m.px, i = Math.floor(m.p.f + 1e-6), u = m.p.f - i, A0 = seg(m.a, i), A1 = seg(m.a, i + 1), hl = w(A0[1]);
  const pre = lerp(w(A0[0]), w(A1[0]), u), post = lerp(w(A0[2]), w(A1[2]), u), mid = lerp((pre - post) / 2, 0, m.p.al); // where the marked letters stand
  Object.assign(m, { f, i, u, A0, A1, hl, pre, post, hx: m.x + mid }); m.x0 = m.hx - hl / 2 - pre; m.x1 = m.hx + hl / 2 + post; return m;
}
const CAP = () => wide ? (W > 1600 ? 20 : 17) : 15;
function drawWord(x, m) {
  const { a, px, al, hx, hl, A0, A1, u, y } = m; if (al < .01 || px < 3) return; const d = F.dpr(), k = px / 100 * d, solo = !A0[0] && !A0[2], base = y + px * (CJKL[a.l] ? .36 : .25);
  x.font = m.f; x.textBaseline = 'alphabetic'; const T = (s, X, dy, alpha, col, side) => { if (!s || alpha < .01) return; x.globalAlpha = alpha * al; x.fillStyle = col; x.textAlign = side; x.setTransform(k, 0, 0, k, d * X, d * (base + dy)); x.fillText(s, 0, 0); if (CJKL[a.l]) { x.strokeStyle = col; x.lineWidth = 2.4; x.lineJoin = 'round'; x.strokeText(s, 0, 0); } };
  const L = hx - hl / 2, R = hx + hl / 2, up = px * .34;
  if (solo) T(A0[1], hx, 0, 1, a.col, 'center');
  else {
    if (A0[0] === A1[0]) T(A0[0], L, 0, 1, a.col, 'right'); else { T(A0[0], L, -u * up, 1 - u * 1.6 > 0 ? 1 - u * 1.6 : 0, a.col, 'right'); T(A1[0], L, (1 - u) * up, clamp(u * 1.6 - .6), a.col, 'right'); }
    if (A0[2] === A1[2]) T(A0[2], R, 0, 1, a.col, 'left'); else { T(A0[2], R, -u * up, clamp(1 - u * 1.6), a.col, 'left'); T(A1[2], R, (1 - u) * up, clamp(u * 1.6 - .6), a.col, 'left'); }
    const mk = m.mark; T(A0[1], hx, 0, 1, a.col, 'center'); if (mk > .01) { T(A0[1], hx, 0, mk, '#FFFFFF', 'center'); x.globalAlpha = mk * al; x.fillStyle = a.col; x.setTransform(d, 0, 0, d, 0, 0); x.fillRect(hx - hl / 2 * mk, base + px * .1, hl * mk, Math.max(2, px * .035)); }
  }
  x.setTransform(d, 0, 0, d, 0, 0);
  const c0 = capOf(a, m.i), c1 = capOf(a, m.i + 1), cs = CAP() * clamp(px / 20, .5, 1);
  const cap = (s, alpha) => { if (!s || alpha < .02) return; x.globalAlpha = alpha * al; x.fillStyle = '#C9CBD2'; x.font = '500 100px Hind,system-ui,sans-serif'; const w = F.width(x.font, s) * cs; let X = hx, Y = base + px * (/[gjpqy]/.test(A0[0] + A0[1] + A0[2]) ? .3 : .2) + cs * 1.15; if (a.capx) { X = m.x + a.capx * (w / 2 + 12) * m.apart; } else { const lx = m.x0 - 16 - w / 2; X = lerp((m.x0 + m.x1) / 2, lx, m.p.cl); Y = lerp(Y, base, m.p.cl); } const q = cs / 100 * d; x.textAlign = 'center'; x.setTransform(q, 0, 0, q, d * X, d * Y); x.fillText(s, 0, 0); x.setTransform(d, 0, 0, d, 0, 0); m.cb = [X - w / 2, Y - cs, X + w / 2, Y + cs * .3]; };
  if (c0 === c1) cap(c0, 1); else { cap(c0, clamp(1 - u * 2)); cap(c1, clamp(u * 2 - 1)); }
}
const CJKL = { ja: 1, ko: 1, zh: 1, ar: 1 };
let v0 = { cx: 0, S: 1 };
/** a line between two words that stops short of both */
function tie(x, p, q, o = {}) {
  const cut = (m, dx, dy) => { const hw = (m.x1 - m.x0) / 2 + 8, hh = m.px * .42 + 6 + (dy > 0 && m.a.cap && m.a.cap[0] && m.p.cl < .5 ? CAP() * 1.5 : 0), cx = (m.x0 + m.x1) / 2, t = Math.min(Math.abs(dx) > 1e-3 ? hw / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-3 ? hh / Math.abs(dy) : 1e9); return [cx + dx * t, m.y + dy * t]; };
  const ax = (p.x0 + p.x1) / 2, bx = (q.x0 + q.x1) / 2, bend = o.bend || 0, mx = (ax + bx) / 2 - (q.y - p.y) * bend, my = (p.y + q.y) / 2 + (bx - ax) * bend, l1 = Math.hypot(mx - ax, my - p.y) || 1, l2 = Math.hypot(mx - bx, my - q.y) || 1, s = cut(p, (mx - ax) / l1, (my - p.y) / l1), e = cut(q, (mx - bx) / l2, (my - q.y) / l2), n = 26, t = o.t === undefined ? 1 : o.t;
  if (t <= 0 || Math.hypot(e[0] - s[0], e[1] - s[1]) < 10) return; x.globalAlpha = o.al; x.strokeStyle = o.col; x.lineWidth = o.w || 1.5; x.setLineDash(o.dash ? [5, 5] : []); x.beginPath();
  for (let i = 0; i <= n * t; i++) { const u = i / n, X = (1 - u) ** 2 * s[0] + 2 * u * (1 - u) * mx + u * u * e[0], Y = (1 - u) ** 2 * s[1] + 2 * u * (1 - u) * my + u * u * e[1]; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); x.setLineDash([]);
}

/* ---------- following a word ---------- */
let fol = null, folA = 0, ghosts = [];
const seats = (n) => { const up = Math.floor(n / 2), row = (m, b) => Array.from({ length: m }, (_, i) => [m === 1 ? (n === 2 ? (b < 0 ? -.16 : .16) : 0) : lerp(-.33, .33, i / (m - 1)) * (m === 2 ? .78 : 1), b]); return [...row(up, -.3), ...row(n - up, .29)]; };
function follow(w, quiet) {
  if (!w) return; const map = inHands() && hand.mode === 'explore'; met.add(w); count();
  const ks = D.kin(w).filter((k) => k.w).slice(0, 6), en = D.kin(w).find((k) => k.en && !k.b), all = map ? [] : [...ks, ...(en && ks.length < 6 ? [en] : [])], ps = seats(all.length);
  const T = [w.x, w.y0 + w.h * HOLD + .02, w.zz], th = fol ? fol.fr.th : vNow.th;
  fol = { w, map, kin: ks, y: scrollY, t: 0, fr: { th, ph: .36, r: .5, T }, web: map ? [] : [{ a: { l: w.l, ref: w, forms: [['', w.name, '']], cap: [''], col: COL[w.l] }, a0: 0, b0: 0, s: Math.min(.17, .6 / wid(w.l, w.name)) }, ...all.map((k, i) => ({ k, a: k.w ? { l: k.w.l, ref: k.w, forms: [['', k.w.name, '']], cap: [NAME[k.w.l]], col: COL[k.w.l] } : { l: 'en', ref: null, forms: [['', k.en, '']], cap: ['English'], col: COL.en }, a0: ps[i][0], b0: ps[i][1], s: Math.min(.1, (all.length > 4 ? .27 : .36) / wid(k.w ? k.w.l : 'en', k.w ? k.w.name : k.en)) }))] };
    show(w, ks, en); if (map) { const R = Math.min(hand.r, .95); hand.to = { x: w.x, z: w.zz + (wide ? 0 : Math.max(0, vNow.cy + card.offsetHeight / 2 + 20 - (H - 60) / 2) * .5 * R / vNow.S), r: R }; } body.classList.add('following'); kick();
}
const wid = (l, s) => F.width(fontOf(l, 1), s);
function show(w, ks, en) {
  const E = (t, o = {}, ...k) => { const e = document.createElement(t); Object.assign(e, o); k.forEach((q) => e.append(q)); return e; };
  card.replaceChildren(); const nm = E('span', { className: 'w ' + w.l, textContent: w.name }); nm.lang = w.l; if (w.l === 'ar') nm.style.textAlign = 'left';
  const x = E('button', { type: 'button', className: 'x' }); x.setAttribute('aria-label', 'Close'); x.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14"/></svg>'; x.onclick = () => { unfollow(); cv.focus({ preventScroll: true }); };
  card.append(x, nm, E('p', { className: 'o', textContent: NAME[w.l] + (w.o ? `. ${w.t[0] === 'b' ? 'Borrowed from' : 'Grew from'} ${w.o}.` : '.') }));
  const r = E('p', { className: 'kinrow' }); ks.forEach((k) => { const b = E('button', { type: 'button' }), s = E('span', { textContent: k.w.name, className: k.w.l }); s.lang = k.w.l; s.style.minHeight = 0; b.append(s, E('small', { textContent: ' ' + NAME[k.w.l] })); b.onclick = () => follow(k.w); r.append(b); }); if (en) r.append(E('span', {}, en.en, E('small', { textContent: ' English' })));
  if (r.childNodes.length) card.append(r); card.hidden = false;
}
function unfollow() { if (!fol) return; ghosts = fol.web; ghosts.fr = fol.fr; ghosts.t = 1; fol = null; card.hidden = true; body.classList.remove('following'); kick(); }
addEventListener('keydown', (e) => { if (e.key === 'Escape') unfollow(); });

/* ---------- the visitor's own hands ---------- */
const hand = { mode: 'explore', m: 1, x: 0, z: 0, r: 1.86, th: 0, ph: 0, to: null, lens: '', lx: 0, ly: 0, fam: false, fa: 0 }, turn = { th: 0, ph: 0, vt: 0 };
let vNow = { th: 0 }, g = 0, gs = -1, hoverW = null, drag = null, pinch = null;
const P = new Map(), inHands = () => gs > 10.96 && gs < 12.04, clampH = () => { hand.x = clamp(hand.x, -1.1, 1.1); hand.z = clamp(hand.z, -1.1, 1.1); hand.r = clamp(hand.r, .34, 2.6); };
const zoomAt = (k, X, Y) => { const a = F.floor(X, Y), r = clamp(hand.r * k, .34, 2.6), q = r / hand.r; hand.x = a[0] + (hand.x - a[0]) * q; hand.z = a[1] + (hand.z - a[1]) * q; hand.r = r; hand.to = null; clampH(); };
cv.addEventListener('pointerdown', (e) => { if (e.button) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; return; } drag = { x: e.clientX, y: e.clientY, n: 0 }; turn.vt = 0; hand.to = null; });
addEventListener('pointermove', (e) => {
  if (P.has(e.pointerId)) P.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && P.size === 2 && inHands()) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomAt(pinch / Math.max(20, d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; kick(); return; }
  if (!drag) { if (e.pointerType === 'mouse' && e.target === cv) { const q = vNow.dim > .3 ? F.hitLabel(e.clientX, e.clientY) || F.nearest(e.clientX, e.clientY, 18) : null; if (q !== hoverW) { hoverW = q; cv.classList.toggle('on', !!q); kick(); } } else if (hoverW) { hoverW = null; kick(); } return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.n += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.n < 5) return; cv.classList.add('held'); if (cv.setPointerCapture && !drag.c) { drag.c = 1; try { cv.setPointerCapture(e.pointerId); } catch (_) {} }
  if (inHands()) {
    if (hand.lens && hand.mode === 'explore') { hand.lx = clamp(hand.lx + dx, 0, W); hand.ly = clamp(hand.ly + dy, 60, H); }
    else if (hand.mode === 'explore') { const k = hand.r / vNow.S; hand.x -= dx * k; hand.z -= dy * k; clampH(); }
    else { hand.th += dx * .005; hand.ph = clamp(hand.ph + dy * .004, -.3, .9); }
  } else if (fol) fol.fr.spin = (fol.fr.spin || 0) + dx * .005; else { turn.th += dx * .005; turn.ph = clamp(turn.ph + dy * .003, -.3, .7); turn.vt = dx * .005; }
  kick();
});
const lift = (e) => { P.delete(e.pointerId); if (P.size < 2) pinch = null; const d = drag; drag = null; cv.classList.remove('held'); return d; };
addEventListener('pointercancel', lift);
addEventListener('pointerup', (e) => {
  const d = lift(e); if (!d || d.n >= 6 || e.target !== cv) { kick(); return; } const X = e.clientX, Y = e.clientY, R = e.pointerType === 'mouse' ? 22 : 34;
  if (fol && !fol.map) { const h = shown.find((m) => m.k && m.k.w && X > m.x0 - 12 && X < m.x1 + 12 && Math.abs(Y - m.y) < Math.max(24, m.px * .7)); if (h) return follow(h.k.w); return unfollow(); }
  if (inHands() && hand.lens) { hand.lx = X; hand.ly = Y; kick(); return; }
  if (vNow.dim < .3) return; const s = shown.find((m) => m.a.ref && m.al > .5 && X > m.x0 - 8 && X < m.x1 + 8 && Math.abs(Y - m.y) < Math.max(22, m.px * .6)); const w = s ? s.a.words ? s.a.words[Math.round(s.p.f)] : wordOf(s) : F.hitLabel(X, Y) || F.nearest(X, Y, R); if (w) follow(w); else unfollow();
});
const wordOf = (m) => { const s = seg(m.a, Math.round(m.p.f)).join(''); return D.get(m.a.l + ':' + s) || D.get(m.a.l + ':' + s.toLowerCase()) || m.a.ref; };
cv.addEventListener('wheel', (e) => { if (!e.ctrlKey || !inHands()) return; e.preventDefault(); zoomAt(e.deltaY > 0 ? 1.07 : .93, e.clientX, e.clientY); kick(); }, { passive: false });
cv.addEventListener('pointerleave', () => { if (hoverW) { hoverW = null; cv.classList.remove('on'); kick(); } });
cv.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!k) { if (inHands() && (e.key === '+' || e.key === '=' || e.key === '-')) { zoomAt(e.key === '-' ? 1.25 : .8, W / 2, H / 2); kick(); } return; } e.preventDefault(); if (inHands() && hand.mode === 'explore') { hand.x += k[0] * hand.r * .08; clampH(); } else if (inHands()) hand.th -= k[0] * .12; else turn.th -= k[0] * .12; kick(); });

/* tools */
const press = (el, on) => el.setAttribute('aria-pressed', on), tell = $('.tell');
$$('[data-mode]').forEach((b) => b.onclick = () => { hand.mode = b.dataset.mode; hand.to = null; if (hand.mode === 'field') { hand.r = 1.9; hand.x = hand.z = 0; } else { hand.r = 1.86; hand.th = hand.ph = 0; } unfollow(); $$('[data-mode]').forEach((q) => press(q, q === b)); $$('.lens button').forEach((q) => { q.disabled = hand.mode === 'field'; }); kick(); });
$$('[data-lens]').forEach((b) => b.onclick = () => { const v = b.dataset.lens; hand.lens = hand.lens === v ? '' : v; if (hand.lens && !hand.lx) { const p = F.proj(Math.cos(.8) * .5, 0, Math.sin(.8) * .5); hand.lx = p ? p.x : W / 2; hand.ly = p ? p.y : H / 2; } unfollow(); $$('[data-lens]').forEach((q) => press(q, q.dataset.lens === hand.lens)); tell.textContent = hand.lens ? 'Drag to move the lens.' : ''; kick(); });
$('[data-fam]').onclick = (e) => { hand.fam = !hand.fam; press(e.currentTarget, hand.fam); kick(); };
$$('[data-z]').forEach((b) => b.onclick = () => { const z = +b.dataset.z; if (!z) { hand.to = { x: 0, z: 0, r: hand.mode === 'field' ? 1.9 : 1.86 }; hand.th = hand.ph = 0; } else { hand.to = { x: hand.x, z: hand.z, r: clamp((hand.to ? hand.to.r : hand.r) * (z > 0 ? .68 : 1.47), .34, 2.6) }; } kick(); });
$('.find').onsubmit = (e) => { e.preventDefault(); const q = $('#q').value.trim().toLowerCase(); if (!q) return; const bare = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), hit = (l) => l.find((w) => w.lm.toLowerCase() === q) || l.find((w) => bare(w.name) === bare(q)) || l.find((w) => bare(w.name).startsWith(bare(q))); const w = hit(D.map) || hit(D.W); if (w) { tell.textContent = ''; if (hand.lens) $(`[data-lens=${hand.lens}]`).click(); $('#q').blur(); follow(w); } else tell.textContent = 'Not among the words the app knows yet.'; };

/* ---------- scroll ---------- */
let AN = [];
function anchors() {
  const y = scrollY, top = (el) => el.getBoundingClientRect().top + y; const f0 = top(flight), fl = flight.offsetHeight - H, un = fl / LEN; AN = [[f0, 0]]; let s = 0; STOPS.forEach((q, i) => { s += q[1]; AN.push([f0 + s * un, i + 1 - (i === STOPS.length - 1 ? .02 : 0)]); });
  const h = top(hands); AN.push([h, 11.2], [h + hands.offsetHeight - H, 11.9]); AFTER.slice(1).forEach((c, i) => { const e = $('.' + c), t = top(e), n = 12 + i; AN.push([t - H * .1, n + .22], [Math.max(t + 1, t + e.offsetHeight - H * .7), n + .82]); }); for (let i = 1; i < AN.length; i++) if (AN[i][0] <= AN[i - 1][0]) AN[i][0] = AN[i - 1][0] + 1;
}
const gAt = (y) => { let i = 0; while (i < AN.length - 2 && y > AN[i + 1][0]) i++; return AN[i][1] + clamp((y - AN[i][0]) / (AN[i + 1][0] - AN[i][0])) * (AN[i + 1][1] - AN[i][1]); };
const yAt = (q) => { let i = 0; while (i < AN.length - 2 && q > AN[i + 1][1]) i++; return AN[i][0] + (q - AN[i][1]) / (AN[i + 1][1] - AN[i][1]) * (AN[i + 1][0] - AN[i][0]); };
let ly = scrollY;
function onScroll() { const y = scrollY, d = Math.abs(y - ly); ly = y; g = gAt(y); if (d) { const k = Math.exp(-d / (VH * .22)); turn.th *= k; turn.ph *= k; turn.vt = 0; if (fol && Math.abs(y - fol.y) > (fol.map ? 200 : 70)) unfollow(); } kick(); }

/* ---------- comic ---------- */
const LINE = PAGES.night[0], NIGHT = { es: 'Noche', it: 'notte', de: 'Nacht', nl: 'nacht', ja: '夜', ko: '밤', zh: '夜', ar: 'ليلةُ' }, ORDER = ['es', 'it', 'fr', 'de', 'nl', 'ja', 'ko', 'zh', 'ar'], cjk = /([\u3040-\u30FF\u3400-\u9FFF])\s+(?=[\u3040-\u30FF\u3400-\u9FFF])/g;
const lineOf = (l, s) => (l === 'ja' || l === 'zh') ? s.replace(cjk, '$1') : s, bt = $('.bt'), plate = $('.plate'), big = $('.c .line'), page = $('.page');
const marked = (el, l, s, cls) => { const n = NIGHT[l], i = n ? s.indexOf(n) : -1; el.replaceChildren(); const sp = document.createElement('span'); if (i < 0) sp.textContent = s; else { const b = document.createElement('b'); b.textContent = n; if (cls) b.className = l; sp.append(s.slice(0, i), b, s.slice(i + n.length)); } el.append(sp); el.lang = l; el.dir = l === 'ar' ? 'rtl' : 'ltr'; };
/* the app's own rule for the size of the letters in a balloon */
export const letterSize = (w, h, len) => clamp(Math.sqrt(Math.max(50, w * h) / Math.max(6, len)) * 1.06, 4.5, 26);
const shrink = (el, fs, min) => { el.style.fontSize = fs + 'px'; let n = 30; while (n-- && fs > min && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) { fs -= Math.max(.4, fs * .08); el.style.fontSize = fs + 'px'; } };
let lang = '';
function letter(l) { if (l === lang) return; lang = l; const s = lineOf(l, LINE.x[l]), r = LINE.q[l]; marked(bt, l, s); marked(big, l, s, 1); const [x, y, w, h] = r; Object.assign(bt.style, { left: x * 640 + 'px', top: y * 904 + 'px', width: w * 640 + 'px', height: h * 904 + 'px' }); Object.assign(plate.style, { left: (x - w * .09) * 640 + 'px', top: (y - h * .16) * 904 + 'px', width: w * 1.18 * 640 + 'px', height: h * 1.32 * 904 + 'px' }); shrink(bt, letterSize(w * 640, h * 904, s.length), 4.5); }
function comic(g) {
  const t = g - ix('comic'), open = sm(.17, .36, t) * (1 - sm(.92, 1.02, t)); if (open <= 0) { if (panel._on) { panel._on = false; panel.style.visibility = 'hidden'; panel.style.opacity = 0; } return; }
  panel._on = true; letter(ORDER[clamp(Math.floor((t - .3) / .62 * ORDER.length), 0, ORDER.length - 1)]);
  const z = sm(.34, .6, t) * (wide ? 1 : .55), cw = lerp(330, 588, z), k = panel._w / cw, r = LINE.q[lang], rtl = r[0] > .4 ? 1 : 0, rr = (panel._r = RM.matches || panel._r === undefined ? rtl : Math.abs(rtl - panel._r) < .01 ? rtl : panel._r + (rtl - panel._r) * .16), x0 = 26 + (588 - cw) * rr; if (rr !== rtl) kick(); page.style.transform = `translate(${(-x0 * k).toFixed(2)}px,${(-26 * k).toFixed(2)}px) scale(${k.toFixed(4)})`;
  panel.style.visibility = 'visible'; panel.style.opacity = clamp(open * 2.2).toFixed(3); panel.style.transform = `scale(${lerp(.12, 1, open).toFixed(4)})`;
}

/* ---------- drawing one frame ---------- */
let slow = 0, seenF = 0, shown = [], raf = 0, last = 0, wave = RM.matches ? 1 : 0, began = 0, litA = null;
const DEM = [1, 1, 1, 1, 1, 1, 1, 1, 1], ONE = (l) => l && l !== 'en' ? LO.map((q) => (q === l ? 1 : .16)) : DEM; let litR = DEM, litG = DEM; litA = DEM.slice();
function frame(now) {
  raf = 0; { const ms = now - last; if (ms > 4 && ms < 90) { slow += (ms - slow) * .08; if (++seenF > 45 && slow > 25 && F.q < 2) { F.q++; seenF = 0; slow = 16; F.size(); } } }   // a slower phone gets fewer specks, not fewer frames
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let go = false;
  if (gs < 0) gs = g; const e = RM.matches ? 1 : 1 - Math.exp(-dt * 10); if (Math.abs(g - gs) > 2.5) gs = g; gs += (g - gs) * e; if (Math.abs(g - gs) > .0004) go = true; else gs = g;
  const G0 = RM.matches && gs < 11 ? Math.floor(gs) + (Math.floor(gs) === ix('comic') ? clamp(gs % 1, .62, .9) : .8) : gs;
  if (wave < 1) { began = began || now; wave = clamp((now - began) / 2700); go = true; if (scrollY > VH) wave = 1; }
  let v = view(G0); v.wave = wave; const b = clamp(Math.floor(G0), 0, STOPS.length - 1), t = G0 - b;
  /* day: everything nobody asks for goes down */
  const dy = G0 - ix('day'); if (dy > .1 && dy < 1.05) { const s = alone(dayAt(G0)); v.rise = lerp(v.rise, v.rise * s, 1 - sm(.92, 1.05, dy)); }
  if (G0 < 8 && v.flat < .5) v.lab *= sm(.1, .24, t) * (1 - sm(.84, .94, t));
  /* a hand on it */
  if (!drag && Math.abs(turn.vt) > .0004) { turn.th += turn.vt; turn.vt *= Math.exp(-dt * 4); go = true; }
  if (G0 < 10.98) { v.th += turn.th; v.ph = clamp(v.ph + turn.ph, .05, 1.54); }
  const hw = sm(10.98, 11.18, G0) * (1 - sm(11.92, 12.12, G0)); let fam = [0, 0, 0, 0], names = 0;
  if (hand.to) { const k = 1 - Math.exp(-dt * 7); ['x', 'z'].forEach((c) => { hand[c] += (hand.to[c] - hand[c]) * k; }); hand.r *= Math.pow(hand.to.r / hand.r, k); if (Math.abs(hand.to.x - hand.x) + Math.abs(hand.to.z - hand.z) + Math.abs(hand.to.r - hand.r) < .002) hand.to = null; else go = true; }
  { const m = hand.mode === 'explore' ? 1 : 0, k = RM.matches ? 1 : 1 - Math.exp(-dt * 6); hand.m += (m - hand.m) * k; if (Math.abs(m - hand.m) > .002) go = true; else hand.m = m; const f = hand.fam ? 1 : 0; hand.fa += (f - hand.fa) * k; if (Math.abs(f - hand.fa) > .01) go = true; else hand.fa = f; }
  if (hw > 0) { const m = hand.m; v.r = lerp(v.r, hand.r, hw); v.tx = lerp(v.tx, hand.x, hw); v.tz = lerp(v.tz, hand.z, hw); v.ph = lerp(v.ph, lerp(clamp(.5 + hand.ph, .08, 1.5), 1.54, m), hw); v.th += hand.th * hw; v.flat = lerp(v.flat, m, hw); v.dust = lerp(v.dust, lerp(1, .3, m), hw); v.lab = lerp(v.lab, lerp(.0, 1, m), hw); fam = [1, 1, 1, 1].map(() => hand.fa * hw * m); names = wide ? 24 : 18; }
  const mp = G0 - ix('map'); if (mp > .3 && mp < 1.02) { fam = [0, 1, 2, 3].map((i) => sm(.36 + i * .1, .46 + i * .1, mp) * (1 - sm(.92, 1.02, mp))); names = wide ? 24 : 18; }
  /* following */
  const fT = fol && !fol.map ? 1 : 0; folA += (fT - folA) * (RM.matches ? 1 : 1 - Math.exp(-dt * 5)); if (Math.abs(fT - folA) > .003) go = true; else folA = fT;
  if (fol && !fol.map) { fol.last = fol.fr; const tw = view.fr || (view.fr = { ...fol.fr, T: [...fol.fr.T] }), k = RM.matches ? 1 : 1 - Math.exp(-dt * 5); [0, 1, 2].forEach((i) => { tw.T[i] += (fol.fr.T[i] - tw.T[i]) * k; }); tw.th = fol.fr.th; tw.spin = fol.fr.spin || 0; if (Math.abs(tw.T[0] - fol.fr.T[0]) + Math.abs(tw.T[2] - fol.fr.T[2]) > .0008) go = true; if (folA < .02) tw.T = [...fol.fr.T]; }
  if (folA > 0 && view.fr) { const fr = view.fr, a = folA, B = wide ? fit(W * .36, W * .97, 66, H - 20) : fit(8, W - 8, 66, H - (card.hidden ? 200 : card.offsetHeight) - 24), L = (p, q) => lerp(p, q, a); v.tx = L(v.tx, fr.T[0]); v.ty = L(v.ty, fr.T[1]); v.tz = L(v.tz, fr.T[2]); v.r = Math.exp(L(Math.log(v.r), Math.log(fr.r))); v.th = L(v.th, fr.th + (fr.spin || 0)); v.ph = L(v.ph, fr.ph); v.cx = L(v.cx, B.cx); v.cy = L(v.cy, B.cy); v.S = L(v.S, B.S); v.flat = L(v.flat, 0); v.lab = L(v.lab, .35); v.ln = 12; v.dim = L(v.dim, .8); v.rise = L(v.rise, 1); fam = fam.map((q) => q * (1 - a)); }
  /* light on one language */
  if (litA) { const on = folA > .5 ? DEM : G0 > 12.05 && G0 < 13 ? litR : G0 >= 13 && G0 < 13.98 ? litG : DEM; let d = 0; litA.forEach((q, i) => { litA[i] += (on[i] - q) * .14; d = Math.max(d, Math.abs(on[i] - litA[i])); }); if (d > .004) go = true; if (on !== DEM || d > .004) v.lit = litA; if (v.lit && G0 > 12.02) v.dim = Math.max(v.dim, lerp(v.dim, .62, clamp(1 - Math.min(...litA)))); }
  vNow = v0 = v; F.camera(v); const near1 = inHands(); if (near1 !== body._h) { body._h = near1; cv.classList.toggle('hand', near1); }

  /* the copy */
  const cl = [], ho = 1 - folA; caps.forEach((c, i) => { const q = G0 - i, first = i === 0, lastC = i === caps.length - 1; let o = RM.matches ? (i === b && gs < 11.3 ? 1 : 0) : (first ? 1 : sm(.1, .22, q)) * (lastC ? 1 : 1 - sm(.88, .98, q)); o *= clamp(1 - folA * 1.4); if (Math.abs((c._o || 0) - o) > .001) { c._o = o; c.style.opacity = o.toFixed(3); c.style.visibility = o > .01 ? 'visible' : 'hidden'; } if (o > .02 && G0 < 11.05) { const r = rects[i], sh = Math.min(0, flight.getBoundingClientRect().bottom - H); cl.push({ x: r.x - 14, y: r.y - 10 + sh, w: r.w + 28, h: r.h + 20, s: .95 * o }); } });
  comic(G0);

  /* words on stage */
  shown = []; const put = (a, p, fr, al, k) => { const m = place(a, p, fr, v); if (!m || m.px < 3) return; m.al *= al; if (m.al < .02) return; m.k = k; measure(m); m.mark = 0; m.apart = 1; shown.push(m); };
  if (G0 < 11) for (const a of A) { if (G0 < a.k[0][0] || G0 > a.k[a.k.length - 1][0]) continue; let p = pose(a, G0); if (a.dyn) p = { ...p, ...a.dyn(G0) }; put(a, p, G[a.group], ho); }
  const S = ix('shift'), Nn = ix('north'); shown.forEach((m) => { const c = m.a.group; m.apart = c === 'magic' ? sm(ix('magic') + .36, ix('magic') + .47, G0) : 1; m.mark = c === 'night' ? sm(S + .1, S + .24, G0) : c === 'north' ? sm(Nn + .26, Nn + .36, G0) : 0; });
  if (folA > .01 && view.fr && fol && !fol.map) { fol.t = Math.min(1, fol.t + dt * 1.7); if (fol.t < 1) go = true; fol.web.forEach((q, i) => { const k = RM.matches ? 1 : sm(i ? .1 + i * .06 : 0, i ? .7 + i * .05 : .5, fol.t); put(q.a, near({ k, o: 1, a: q.a0, b: -q.b0, s: q.s, c: i ? (i % 2 ? .12 : -.08) : 0 }), { ...view.fr, th: fol.fr.th }, clamp(folA * 1.6), q.k || {}); }); }
  shown.forEach((m) => { const cap = m.a.cap && m.a.cap[m.a.cap.length - 1], side = cap ? m.p.cl * 84 : 0, w = Math.max(m.x1 - m.x0, cap && !side ? 92 : 0), X = (m.x0 + m.x1) / 2, dn = m.px * (/[gjpqy]/.test(m.A0.join('')) ? .56 : .48) + (cap && !side ? CAP() * 1.7 : 4); cl.push({ x: X - w / 2 - 10 - side, y: m.y - m.px * .5, w: w + 20 + side, h: m.px * .5 + dn, s: .93 * m.al * clamp(m.px / 30) }); });
  if (dy > .12 && dy < 1) { const a = F.proj(...seat(G.day, { a: -.4, b: .34, c: 0 })), z = F.proj(...seat(G.day, { a: .4, b: -.08, c: 0 })); if (a && z) cl.push({ x: a.x - 20, y: a.y, w: z.x - a.x + 60, h: z.y - a.y + 30, s: .6 * sm(.14, .24, dy) * (1 - sm(.9, .99, dy)) * ho }); }
  shown.sort((p, q) => q.zc - p.zc); const by = {}; shown.forEach((m) => { if (m.a.id) by[m.a.id] = m; });
  const pa = G0 - ix('path'), glow = sm(.05, .4, pa) * (1 - sm(.96, 1.16, pa)); STORY.forEach((w) => { w.glow = 0; }); if (glow > 0) met.forEach((w) => { w.glow = glow; });
  const sel = fol && fol.map ? fol : null, lens = hw > .5 && hand.lens && hand.mode === 'explore' ? { x: hand.lx, y: hand.ly, r: Math.min(W, H) * (wide ? .25 : .3), d: 3.4, fish: hand.lens === 'fish' } : null;
  F.draw(v, { clear: cl, fam: fam.some((f) => f > .01) ? fam : null, hull: HULL, famNames: names, lens, snap: RM.matches, only: glow > .02 && !sel, keep: glow > .02 ? [...met] : sel ? [sel.w, ...sel.kin.map((k) => k.w)] : null,
    under(x) {
      if (glow > 0) { x.lineWidth = 1.2; met.forEach((w) => D.kin(w).forEach((k) => { if (!k.w || !met.has(k.w) || k.w.i < w.i) return; const a = F.sx[w.i], c = F.sx[k.w.i]; if (a < -8e3 || c < -8e3) return; x.globalAlpha = glow * .55; x.strokeStyle = k.b ? BOR : KIN; x.setLineDash(k.b ? [4, 4] : []); x.beginPath(); x.moveTo(a, F.sy[w.i]); x.lineTo(c, F.sy[k.w.i]); x.stroke(); })); x.setLineDash([]); met.forEach((w) => { if (F.sx[w.i] < -8e3) return; x.globalAlpha = glow; x.fillStyle = COL[w.l]; x.beginPath(); x.arc(F.sx[w.i], F.sy[w.i], 4.2, 0, TAU); x.fill(); x.globalAlpha = glow * .22; x.beginPath(); x.arc(F.sx[w.i], F.sy[w.i], 9, 0, TAU); x.fill(); }); }
      if (sel) { const a = [F.sx[sel.w.i], F.sy[sel.w.i]]; x.lineWidth = 1.6; sel.kin.forEach((k) => { x.globalAlpha = .9; x.strokeStyle = k.b ? BOR : KIN; x.setLineDash(k.b ? [4, 4] : []); x.beginPath(); x.moveTo(...a); x.lineTo(F.sx[k.w.i], F.sy[k.w.i]); x.stroke(); }); x.setLineDash([]); x.globalAlpha = 1; x.strokeStyle = RING; x.beginPath(); x.arc(a[0], a[1], 11, 0, TAU); x.stroke(); }
      if (lens) { x.globalAlpha = 1; if (!lens.fish) { x.lineWidth = 1.2; x.globalAlpha = .7; for (const w of D.map) { if (!F.named(w) || Math.hypot(F.sx[w.i] - lens.x, F.sy[w.i] - lens.y) > lens.r) continue; for (const k of D.kin(w)) { if (!k.w || !k.w.map || (k.w.i < w.i && F.named(k.w))) continue; if (Math.hypot(F.sx[k.w.i] - lens.x, F.sy[k.w.i] - lens.y) > lens.r) continue; x.strokeStyle = k.b ? BOR : KIN; x.setLineDash(k.b ? [4, 4] : []); x.beginPath(); x.moveTo(F.sx[w.i], F.sy[w.i]); x.lineTo(F.sx[k.w.i], F.sy[k.w.i]); x.stroke(); } } x.setLineDash([]); } x.globalAlpha = .55; x.strokeStyle = RING; x.lineWidth = 1.2; x.beginPath(); x.arc(lens.x, lens.y, lens.r, 0, TAU); x.stroke(); }
    },
    over(x) {
      const q = G0 - ix('night'), li = sm(.66, .82, q) * (1 - sm(1.02, 1.16, q)); if (li > 0) LINES.forEach(([a, c]) => { if (by[a] && by[c]) tie(x, by[a], by[c], { al: li * .8 * ho, col: KIN }); });
      const cq = G0 - ix('coffee'); if (cq > .2 && cq < 1) HOPS.forEach(([a, c, t0, t1], i) => { if (by[a] && by[c]) tie(x, by[a], by[c], { al: .9 * (1 - sm(.88, .98, cq)) * ho, col: BOR, dash: 1, t: sm(t0, t1, cq), bend: [.2, -.12, .16, .16, .1, .06, .12][i] }); });
      const mq = G0 - ix('magic'); if (by.zh && by.ko && mq > .4) tie(x, { ...by.zh, y: by.zh.y + CAP() * 2 }, by.ko, { al: sm(.5, .62, mq) * (1 - sm(.88, .98, mq)) * ho * .9, col: BOR, dash: 1 });
      if (fol && !fol.map) shown.forEach((m) => { const r = shown.find((o) => o.k && !o.k.w && !o.k.en); if (r && m !== r && m.k && (m.k.w || m.k.en)) tie(x, r, m, { al: m.al * .75 * clamp(m.p.k * 2 - 1), col: m.k.b ? BOR : KIN, dash: m.k.b }); });
      if (dy > .12 && dy < 1) trail(x, v, dy, G0, ho);
            shown.forEach((m) => drawWord(x, m));
      if (hoverW && F.sx[hoverW.i] > -8e3 && folA < .5) { const X = F.sx[hoverW.i], Y = F.sy[hoverW.i]; x.globalAlpha = .8; x.strokeStyle = RING; x.lineWidth = 1.2; x.beginPath(); x.arc(X, Y, 8, 0, TAU); x.stroke(); if (!(F.boxes || []).some((b) => b[4] === hoverW.i)) { x.globalAlpha = 1; const d = F.dpr(), s = 19, wd = F.width(fontOf(hoverW.l), hoverW.name) * s, tx = clamp(X, wd / 2 + 8, W - wd / 2 - 8); x.font = fontOf(hoverW.l); x.textAlign = 'center'; x.setTransform(d * s / 100, 0, 0, d * s / 100, d * tx, d * (Y - 15)); x.lineJoin = 'round'; x.strokeStyle = '#15161A'; x.lineWidth = 34; x.strokeText(hoverW.name, 0, 0); x.fillStyle = COL[hoverW.l]; x.fillText(hoverW.name, 0, 0); x.setTransform(d, 0, 0, d, 0, 0); } }
    } });
  if (go || F.moving || drag) kick();
}
/** one word through sixty days, by the app's own arithmetic */
function trail(x, v, q, g, ho) {
  const al = sm(.14, .24, q) * (1 - sm(.9, .99, q)) * ho, now = dayAt(g), pt = (d, f) => { const [a, b] = spot(d, f), s = seat(G.day, { a, b, c: 0 }), o = F.proj(...s); return o ? [o.x, o.y] : [0, 0]; };
  const run = (f, col, dash) => { x.beginPath(); for (let d = 0; d <= now + 1e-6; d += .25) { const p = pt(d, f); d ? x.lineTo(...p) : x.moveTo(...p); } x.strokeStyle = col; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); };
  x.lineJoin = 'round'; x.globalAlpha = al * .8; x.lineWidth = 1.6; run(alone, SOFT, [4, 5]); x.globalAlpha = al; x.lineWidth = 2.4; run(held, COL.es);
  const say = (s, p, dx, dy, a, side = 'center') => { const d = F.dpr(), k = CAP() / 100 * d; x.globalAlpha = a; x.fillStyle = '#C9CBD2'; x.font = '500 100px Hind,system-ui,sans-serif'; x.textAlign = side; x.setTransform(k, 0, 0, k, d * (p[0] + dx), d * (p[1] + dy)); x.fillText(s, 0, 0); x.setTransform(d, 0, 0, d, 0, 0); };
  RET.slice(1, 4).forEach((r, i) => { const o = sm(r.t, r.t + 2.5, now) * al; if (o < .01) return; const p = pt(r.t, held); x.globalAlpha = o; x.fillStyle = COL.es; x.beginPath(); x.arc(p[0], p[1], 4.5, 0, TAU); x.fill(); say('day ' + r.t, [p[0], pt(0, () => .9)[1]], 0, 24, o); });
  if (now > 12) { const p = pt(now, alone); say('left alone', p, -4, 26, al * sm(12, 20, now), 'right'); }
}
const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };

/* ---------- the reader ---------- */
const BED = PAGES.bed, SELF = { es: 'Español', fr: 'Français', it: 'Italiano', de: 'Deutsch', nl: 'Nederlands', ja: '日本語', ko: '한국어', zh: '中文', ar: 'العربية', en: 'English' };
const HAVE = { es: 1442, fr: 1444, it: 1358, de: 1433, nl: 1411, ja: 1423, ko: 470, zh: 1403, ar: 177, en: 1460 }, num = (n) => n.toLocaleString('en-US'), sheet = $('.sheet'), langs = $('.langs');
let rl = '', rb = 5;
function read(l) {
  if (l === rl) return; rl = l; $$('button', langs).forEach((b) => press(b, b.lang === l)); $$('.plate,button', sheet).forEach((e) => e.remove());
  BED.forEach((s, i) => { const [x, y, w, h] = s.q[l], pl = document.createElement('div'), b = document.createElement('button'), pc = (n) => n * 100 + '%'; if (h < .05) return; pl.className = 'plate'; Object.assign(pl.style, { left: pc(x - w * .09), top: pc(y - h * .16), width: pc(w * 1.18), height: pc(h * 1.32) }); b.type = 'button'; b.lang = l; b.dir = l === 'ar' ? 'rtl' : 'ltr'; b.textContent = lineOf(l, s.x[l]); Object.assign(b.style, { left: pc(x), top: pc(y), width: pc(w), height: pc(h) }); b._r = [w, h]; b._i = i; b.onclick = () => hear(i); press(b, i === rb); sheet.append(pl, b); });
  const n = l === 'en' ? 0 : D.W.filter((w) => w.l === l).length; $('.read .have').textContent = l === 'en' ? 'English is the bridge. Every line has it, one tap away.' : `${num(n)} ${NAME[l]} words in the field, and ${num(HAVE[l])} of the comic’s ${num(HAVE.en)} lines.` + (l === 'ar' ? ' It has the least to read so far.' : '');
  size(); hear(rb); litR = ONE(l); kick();
}
const size = () => { const w = sheet.clientWidth, h = w * 904 / 640; $$('button', sheet).forEach((b) => shrink(b, letterSize(b._r[0] * w, b._r[1] * h, b.textContent.length), 4.5)); };
function hear(i) { rb = i; const s = BED[i], a = $('.heard .ln'); a.textContent = lineOf(rl, s.x[rl]); a.lang = rl; a.dir = rl === 'ar' ? 'rtl' : 'ltr'; $('.heard .en').textContent = rl === 'en' ? '' : s.x.en; $$('button', sheet).forEach((b) => press(b, b._i === i)); }
Object.keys(SELF).forEach((l) => { const b = document.createElement('button'); b.type = 'button'; b.lang = l; b.textContent = SELF[l]; b.style.setProperty('--c', COL[l]); b.setAttribute('aria-label', NAME[l]); b.onclick = () => read(l); langs.append(b); });
read('es');

/* ---------- which language is this? The app's own rule for the choices: same script first ---------- */
let gi = -1; const TY = { es: 'l', fr: 'l', it: 'l', de: 'l', nl: 'l', ja: 'c', ko: 'c', zh: 'c', ar: 'r' };
const mix = (a) => a.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
function ask() {
  gi = (gi + 1) % GUESS.length; const [l, s] = GUESS[gi], q = $('.guess .q'), box = $('.guess .opts'), an = $('.guess .ans'); q.lang = l; q.dir = l === 'ar' ? 'rtl' : 'ltr'; q.textContent = s; an.textContent = ''; box.replaceChildren(); litG = DEM; kick();
  const o = [l, ...mix(LO.filter((k) => k !== l && TY[k] === TY[l])), ...mix(LO.filter((k) => TY[k] !== TY[l]))].slice(0, 4);
  mix(o).forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = NAME[k]; b._l = k; b.onclick = () => answer(k); box.append(b); });
}
function answer(k) {
  const [l, , en] = GUESS[gi]; $$('.guess .opts button').forEach((b) => { b.disabled = true; if (b._l === l) b.className = 'right ' + l; else if (b._l === k) b.className = 'miss'; }); const an = $('.guess .ans'), nx = document.createElement('button'); nx.type = 'button'; nx.textContent = 'Another'; nx.onclick = () => { ask(); $('.guess .opts button').focus({ preventScroll: true }); }; litG = ONE(l); kick(); an.replaceChildren(`${k === l ? 'Yes, ' + NAME[l] : 'It is ' + NAME[l]}. It says “${en.replace(/\.$/, '')}”. `, nx);
}
ask();

/* ---------- go ---------- */
const jump = () => { const id = location.hash.slice(1), i = ix(id); if (i > 0) scrollTo(0, yAt(i + (id === 'comic' ? .5 : .8))); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { const w = W, k = W && F.w === innerWidth; layout(); if (w !== W) size(); onScroll(); }); document.addEventListener('visibilitychange', kick);
new ResizeObserver(() => { anchors(); onScroll(); }).observe($('main'));
RM.addEventListener && RM.addEventListener('change', kick);
const fresh = () => { layout(); size(); lang = ''; onScroll(); };
layout(); onScroll(); if (document.fonts) { Promise.all(['400 40px "Rozha One"', '500 20px Hind', '400 40px "CV JP"', '400 40px "CV KR"', '400 40px "CV SC"', '400 40px "CV AR"'].map((f, i) => document.fonts.load(f, ['a', 'a', '魔法', '마법', '魔法', 'قهوة'][i]).catch(() => 0))).then(() => { fresh(); jump(); }); }
addEventListener('hashchange', jump); addEventListener('load', () => { fresh(); jump(); });
if (typeof window !== 'undefined') window.__clavis = { A, F, D, view, state: () => ({ g, gs, v: vNow, shown, fol, hand, boxes, rects }), frame, yAt, follow };
