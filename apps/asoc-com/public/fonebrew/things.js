// The things that stand around the phone. All drawn for this page: no maker's logo, no exact product.
import { Solid, P, rect, round, disc, cell, bar, mix, plain } from './solids.js';

export const C = { tea: '#FD923D', ink: '#24101A', cream: '#FFF3E6', violet: '#8E7BFF', brick: '#C2401F', plum: '#43206B', lilac: '#D9D0FF', here: '=#CCEC75', cloud: '=#3ED4FF' };
const line = (x, c, ...r) => { x.fillStyle = plain(c); for (let i = 0; i < r.length; i += 4) x.fillRect(r[i], r[i + 1], r[i + 2], r[i + 3]); };
const say = (x, t, px, py, size, c, font = 'Jakarta', w = 800) => { x.fillStyle = plain(c); x.font = `${w} ${size}px ${font},system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, px, py); };
const MONO = 'ui-monospace,Menlo,Consolas,monospace';
const BRACE = [[38, -112], [6, -112], [6, -24], [-26, 0], [6, 24], [6, 112], [38, 112]];
const flip = (pts) => pts.map(([x, y]) => [-x, y]);
/** What the rest of the page tells the things. */
export const state = { lamp: false, gadget: { r: 0, g: 0, b: 0, buzz: false }, commits: 4, side: false, hits: 2, first: true, yes: false, drift: 0, plus: true, minus: true, bent: false, cloudOn: false, plane: false, looping: false, tag: '', open: 0, themes: ['#43206B', '#FD923D', '#D9D0FF', '#C2401F', '#FFF3E6'] };

export function things() {
  const S = state, A = {};
  A.bl = new Solid('bl', (s) => [{ shape: bar(BRACE, 28), h: 40, c: S.first ? C.cream : C.tea }]);
  A.br = new Solid('br', () => [{ shape: bar(flip(BRACE), 28), h: 40, c: C.violet }]);
  ['kt', 'py', 'rs', 'c++', 'ts', 'go'].forEach((t, i) => { A['k' + i] = new Solid('k' + i, () => [{ shape: round(-44, -40, 88, 80, 12), h: 26, c: [C.cream, C.tea, C.violet, C.cream, C.brick, C.lilac][i], face: (x) => say(x, t, 0, 2, 40, [C.ink, C.ink, C.ink, C.ink, C.cream, C.ink][i]) }], { reach: 60 }); });
  A.prompt = new Solid('prompt', () => [{ shape: bar([[-96, -78], [-8, 0], [-96, 78]], 38), h: 46, c: C.cream }, { shape: rect(18, 54, 104, 36), h: 46, c: S.blink ? mixhex(C.brick) : C.tea }], { reach: 120 });
  A.prompt.live = function (dt) { if (this.out) return false; this.t = (this.t ?? 0) + dt; const b = Math.floor(this.t / .6) % 2 === 1; if (b !== S.blink) { S.blink = b; this.parts[1].h = b ? 12 : 46; return true; } return this.t % .6 > .55; };
  A.pages = new Solid('pages', () => [0, 1, 2, 3].map((i) => ({ shape: P(-62, -84, 34, -84, 62, -56, 62, 84, -62, 84).map(([x, y]) => [x + i * 26 - 40, y - i * 17 + 26]), z: i * 34, h: 9, c: [C.violet, C.tea, C.lilac, C.cream][i], face: (x) => { const ox = i * 26 - 40, oy = 26 - i * 17; for (let r = 0; r < 8; r++) { const hit = i === 3 && (r === 2 && S.hits > 0 || r === 5 && S.hits > 1); if (hit) line(x, C.tea, ox - 52, oy - 52 + r * 17 - 5, 104, 16); line(x, C.ink, ox - 46 + (r % 3 ? 12 : 0), oy - 52 + r * 17, [70, 52, 66, 40, 60, 74, 34, 58][r], 6); } } })), { reach: 110 });
  A.branch = new Solid('branch', () => {
    const n = Math.min(6, S.commits), gap = 50, y = (i) => 118 - i * gap, dot = (x, i, r, h, c) => out.push({ shape: disc(x, y(i), r), h, c, face: r > 19 ? (g) => { g.fillStyle = plain(C.ink); g.beginPath(); g.arc(x, y(i), 8, 0, 7); g.fill(); } : null }), out = [];
    if (S.side) out.push({ shape: bar([[-44, y(1)], [44, y(2)], [44, y(4)]], 15), h: 12, c: C.tea }); out.push({ shape: rect(-51.5, y(n - 1), 15, y(0) - y(n - 1)), h: 12, c: C.cream });
    for (let i = 0; i < n; i++) dot(-44, i, i === n - 1 ? 25 : 16, i === n - 1 ? 26 : 20, i === n - 1 ? C.tea : C.cream); if (S.side) { dot(44, 3, 16, 20, C.violet); dot(44, 4, 22, 24, C.violet); } return out;
  }, { reach: 120 });
  const holes = (x, x0, y0, n, step, c = C.cream) => { for (let i = 0; i < n; i++) line(x, c, x0 + i * step, y0, 4.5, 4.5); };
  A.pi = new Solid('pi', () => [
    { shape: round(-110, -72, 220, 144, 12), h: 12, c: C.plum, face: (x) => { x.strokeStyle = mix(C.violet, C.plum, .25); x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 6; i++) { x.moveTo(-40 + i * 7, 30); x.lineTo(-40 + i * 7, 44 + i * 4); x.lineTo(20 + i * 5, 44 + i * 4); } for (let i = 0; i < 5; i++) { x.moveTo(8, -18 + i * 9); x.lineTo(44, -18 + i * 9); } x.stroke(); for (const [a, b] of [[-98, -60], [98, -60], [-98, 60], [98, 60]]) { x.fillStyle = plain(C.tea); x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } } },
    { shape: rect(-86, -66, 140, 20), z: 12, h: 24, c: C.ink, face: (x) => { holes(x, -82, -62, 16, 8.6, C.tea); holes(x, -82, -54, 16, 8.6, C.tea); } },
    { shape: rect(-42, -26, 50, 50), z: 12, h: 12, c: C.cream, face: (x) => line(x, C.ink, -32, -14, 30, 5, -32, -4, 22, 5) }, { shape: rect(-88, -20, 30, 38), z: 12, h: 8, c: C.ink },
    { shape: rect(54, -40, 66, 40), z: 12, h: 40, c: C.cream, face: (x) => line(x, C.ink, 62, -26, 50, 5, 62, -14, 50, 5) }, { shape: rect(54, 12, 66, 40), z: 12, h: 44, c: C.tea, face: (x) => line(x, C.ink, 70, 24, 34, 16) },
    { shape: rect(-84, 52, 30, 24), z: 12, h: 14, c: C.cream }, { shape: rect(-36, 54, 24, 22), z: 12, h: 12, c: C.lilac }], { reach: 120 });
  A.uno = new Solid('uno', () => [
    { shape: P(-112, -76, 96, -76, 108, -64, 108, 60, 96, 76, -112, 76), h: 13, c: C.brick, face: (x) => { x.strokeStyle = mix(C.tea, C.brick, .35); x.lineWidth = 2.6; x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo(-60, -12 + i * 8); x.lineTo(-22 - i * 3, -12 + i * 8); x.lineTo(-22 - i * 3, 24); } for (let i = 0; i < 7; i++) { x.moveTo(-8 + i * 13, 22); x.lineTo(-8 + i * 13, -6); x.lineTo(0 + i * 13, -16); x.lineTo(0 + i * 13, -44); } x.stroke(); } },
    { shape: rect(-126, -52, 56, 42), z: 13, h: 38, c: C.cream, face: (x) => line(x, C.ink, -118, -38, 30, 4, -118, -28, 30, 4) }, { shape: rect(-122, 24, 50, 34), z: 13, h: 32, c: C.ink },
    { shape: rect(-30, -72, 132, 15), z: 13, h: 28, c: C.ink, face: (x) => holes(x, -26, -67, 14, 9.2) }, { shape: rect(-4, 57, 106, 15), z: 13, h: 28, c: C.ink, face: (x) => holes(x, 0, 62, 11, 9.2) },
    { shape: rect(-14, 20, 104, 24), z: 13, h: 17, c: C.ink, face: (x) => { x.fillStyle = plain(C.brick); x.beginPath(); x.arc(-14, 32, 5, 0, 7); x.fill(); say(x, 'ATMEGA328P', 40, 33, 13, C.cream, MONO, 700); } },
    { shape: rect(-14, -48, 17, 12), z: 13, h: 9, c: S.lamp ? '=#FFD9A0' : '#5B2A20', grain: 0, noshade: true, after: S.lamp ? (x, s) => flare(x, s.pt(-6, -42, 24), s.k) : null }], { reach: 120 });
  A.gadget = new Solid('gadget', () => { const g = S.gadget, on = g.r + g.g + g.b > 0; return [
    { shape: P(-118, -46, -104, -60, 84, -60, 118, -26, 118, 44, 104, 58, -104, 58, -118, 44), h: 34, c: C.violet, face: (x) => line(x, C.ink, -100, 42, 26, 5, -68, 42, 26, 5) },
    { shape: round(-98, -44, 112, 74, 8), z: 34, h: 4, c: C.cream, grain: .08, noshade: true, face: (x) => { x.fillStyle = plain(C.ink); const px = 5.4, K = ['.....##..........', '......##...##....', '.....##.....#....', '..#########.##...', '.###########.##..', '.###########..##.', '.##.###.####.##..', '.###########.....', '.####...####.....', '..#########......'], w = S.gadget.buzz && Math.floor((S.now ?? 0) * 14) % 2 ? 3 : 0; K.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') x.fillRect(-88 + i * px + w, -34 + j * px, px + .3, px + .3); })); } },
    { shape: P(52, -26, 72, -26, 72, -10, 88, -10, 88, 10, 72, 10, 72, 26, 52, 26, 52, 10, 36, 10, 36, -10, 52, -10), z: 34, h: 14, c: C.ink }, { shape: disc(98, 28, 11), z: 34, h: 12, c: C.brick },
    { shape: rect(26, -50, 20, 9), z: 34, h: 6, c: on ? '=#' + [g.r, g.g, g.b].map((v) => Math.round(50 + v * .8).toString(16).padStart(2, '0')).join('') : C.ink, grain: 0, noshade: true, after: on ? (x, s) => flare(x, s.pt(36, -45, 42), s.k, `rgb(${50 + g.r * .8} ${50 + g.g * .8} ${50 + g.b * .8})`) : null }]; }, { reach: 120 });
  A.gadget.live = function (dt) { if (!S.gadget.buzz || this.out) return false; S.now = (S.now ?? 0) + dt; this.turn[0] = Math.sin(S.now * 90) * 2.4; this.turn[1] = Math.cos(S.now * 77) * 2; return true; };
  A.chip = new Solid('chip', () => [...[0, 1, 2, 3].flatMap((i) => [{ shape: rect(-50 + i * 29, -66, 13, 132), h: 8, c: C.cream }, { shape: rect(-66, -50 + i * 29, 132, 13), h: 8, c: C.cream }]), { shape: round(-52, -52, 104, 104, 6), z: 4, h: 26, c: C.ink, light: true, face: (x) => { x.fillStyle = plain(C.tea); x.beginPath(); x.arc(-34, -34, 6, 0, 7); x.fill(); line(x, C.cream, -30, 0, 60, 6, -30, 14, 40, 6); } }]);
  A.crate = new Solid('crate', () => [{ shape: rect(-78, -62, 156, 124), h: 120, c: C.tea, face: (x) => { line(x, C.cream, -58, -28, 116, 56); say(x, S.tag || 'apk', 0, 1, 25, C.ink, MONO, 700); line(x, C.ink, -78, -52, 156, 5, -78, 47, 156, 5); } }, { shape: rect(-86, -70, 172, 26), z: 0, h: 130, c: C.brick, noshade: true }].concat(S.open ? [{ shape: bar([[0, -150], [0, -104]], 26).concat(), z: 60, h: 18, c: C.violet }, { shape: P(-34, -110, 34, -110, 0, -76), z: 60, h: 18, c: C.violet }] : []), { reach: 110 });
  A.lever = new Solid('lever', () => [{ shape: round(-60, -100, 120, 200, 18), h: 30, c: C.ink, light: true, face: (x) => { line(x, C.cream, -10, -66, 20, 132); } }, { shape: round(-42, S.yes ? -84 : 20, 84, 64, 10), z: 30, h: 44, c: S.yes ? C.tea : C.cream, face: (x) => { const y = S.yes ? -84 : 20; line(x, C.ink, -26, y + 18, 52, 6, -26, y + 30, 52, 6, -26, y + 42, 52, 6); } }]);
  A.dial = new Solid('dial', () => { const a = (-210 + 150 * S.drift) * Math.PI / 180, n = [Math.cos(a), Math.sin(a)]; return [{ shape: disc(0, 0, 100, 48), h: 34, c: C.cream, face: (x) => { x.lineWidth = 20; const arc = (f, t, c) => { x.strokeStyle = plain(c); x.beginPath(); x.arc(0, 0, 76, f * Math.PI / 180, t * Math.PI / 180); x.stroke(); }; arc(-215, -100, C.violet); arc(-94, -52, C.tea); arc(-46, 35, C.brick); line(x, C.ink, -30, 46, 60, 7, -20, 60, 40, 7); } }, { shape: bar([[-n[0] * 20, -n[1] * 20], [n[0] * 66, n[1] * 66]], 13), z: 34, h: 12, c: C.ink }, { shape: disc(0, 0, 17), z: 34, h: 24, c: C.ink }]; }, { reach: 105 });
  A.plus = new Solid('plus', () => [{ shape: P(-24, -84, 24, -84, 24, -24, 84, -24, 84, 24, 24, 24, 24, 84, -24, 84, -24, 24, -84, 24, -84, -24, -24, -24), h: S.plus ? 56 : 8, c: S.plus ? C.violet : C.ink }]); A.minus = new Solid('minus', () => [{ shape: rect(-84, -25, 168, 50), h: S.minus ? 56 : 8, c: S.minus ? C.brick : C.ink }]);
  A.chain = new Solid('chain', () => [0, 1, 2, 3, 4].map((i) => { const flat = i % 2 === 0, cx = -160 + i * 80, off = S.bent && i === 2 ? 46 : 0, ring = flat ? [round(cx - 62, -36, 124, 72, 36, 8), round(cx - 38, -13, 76, 26, 13, 6)] : [round(cx - 58, -12, 116, 24, 11, 5)]; return { shape: ring.map((r) => r.map(([x, y]) => [x, y + off])), z: flat ? 0 : 5, h: flat ? 24 : 40, c: S.bent && i === 2 ? C.brick : flat ? C.cream : C.violet }; }).sort((a, b) => a.z - b.z), { reach: 150 });
  const puffs = [[-58, 18, 44], [-22, -22, 52], [34, -14, 46], [66, 22, 38], [6, 26, 40]], cloudy = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * 6.2832, d = [Math.cos(a), Math.sin(a)]; let far = 0; for (const [x, y, r] of puffs) { const b = d[0] * x + d[1] * y, q = b * b - (x * x + y * y - r * r); if (q > 0) far = Math.max(far, b + Math.sqrt(q)); } const p = [d[0] * far, d[1] * far]; if (p[1] > 44) { const k = 44 / p[1]; return [p[0] * k, 44]; } return p; });
  A.cloud = new Solid('cloud', () => [{ shape: cloudy, h: S.plane ? 6 : S.cloudOn ? 54 : 26, c: S.plane ? C.ink : C.cloud, face: S.cloudOn && !S.plane ? (x) => line(x, C.ink, -44, -4, 88, 9, -44, 14, 60, 9) : null }], { reach: 100 });
  A.here = new Solid('here', () => [{ shape: cell(0, 0, 84, .4), h: S.cloudOn && !S.plane ? 26 : 54, c: C.here }, { shape: round(-24, -42, 48, 84, 8), z: S.cloudOn && !S.plane ? 26 : 54, h: 10, c: C.ink, face: (x) => line(x, C.here, -14, -26, 28, 5, -14, -14, 20, 5) }]);
  const arc = (r, f, t, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = (f + (t - f) * i / n) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const turnA = [...arc(118, -60, 205), ...arc(74, 205, -60)], tip = (a) => { const q = a * Math.PI / 180, c = Math.cos(q), s = Math.sin(q); return [[c * 46, s * 46], [c * 146, s * 146], [c * 88 + s * 98, s * 88 - c * 98]]; };
  A.ring = new Solid('ring', () => [{ shape: turnA, h: 44, c: C.violet }, { shape: tip(-60), h: 44, c: C.tea }], { reach: 140 }); A.ring.live = function (dt) { const want = S.looping ? 150 : 0; this.w = (this.w ?? 0) + (want - (this.w ?? 0)) * Math.min(1, dt * 3); if (this.w < .5) return false; this.turnby = (this.turnby ?? 0) + this.w * dt; this.p.roll = (this.p.roll + this.w * dt) % 360 > 300 ? this.p.roll + this.w * dt - 360 : this.p.roll + this.w * dt; this.v.roll = 0; return true; };
  for (let i = 0; i < 5; i++) A['c' + i] = new Solid('c' + i, () => [{ shape: cell(0, 0, 62, i * 1.3), h: 34, c: S.themes[i] }], { reach: 60 });
  A.bag = new Solid('bag', () => [
    { shape: bar([[34, 20], [74, -152]], 13), z: 8, h: 12, c: C.brick }, { shape: P(-58, -104, 60, -92, 52, 110, -66, 104), h: 16, c: C.cream, grain: .08 },
    { shape: P(-54, -34, -20, -26, 12, -40, 56, -30, 49, 106, -63, 100), z: 16, h: 14, c: C.tea, face: (x) => { x.fillStyle = plain(C.cream); x.globalAlpha = .5; x.fillRect(-46, 0, 7, 78); x.globalAlpha = 1; } },
    ...[[-22, 6, 13], [16, -14, 11], [22, 38, 14], [-20, 60, 10]].map(([x, y, r], i) => ({ shape: P(-r, -r, r, -r, r, r, -r, r).map(([a, b]) => { const c = Math.cos(i + .4), s = Math.sin(i + .4); return [x + a * c - b * s, y + a * s + b * c]; }), z: 30, h: 12, c: C.brick })), { shape: P(-40, -104, 42, -94, 14, -128, 22, -152, -14, -156, -10, -130), h: 14, c: C.cream }, { shape: rect(-16, -134, 32, 12), z: 2, h: 18, c: C.brick }], { reach: 120 });
  return A;
}
const mixhex = (c) => c;
/** A lamp that is on: a flat star of light, as a print would show it. */
function flare(x, [px, py], k, c) { x.save(); x.translate(px, py); x.scale(k, k); x.fillStyle = c ?? '#FFC46B'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, r = i % 2 ? 15 : 40; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.fillStyle = '#FFF8EC'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.restore(); }

/* Where everything stands, scene by scene. x and y are parts of the screen, s is size, yaw, pitch and roll are degrees.
   n is the same thing on a narrow screen, where there is a strip above the phone to stand in. */
const at = (x, y, s, yaw, pitch, roll, more = {}) => ({ x, y, s, yaw, pitch, roll, ...more });
export const PLACES = {
  bl: { 0: at(.53, .235, 1.05, 28, -14, -10, { n: { x: .1, y: .43, s: .4 } }), edit: at(.085, .5, 2.1, 30, -10, -4, { b: { x: 0.24, y: 0.86, s: 1.5 }, n: { x: 0.91, y: .13, s: 0.37 } }) },
  br: { 0: at(.945, .2, 1.15, -30, -16, 10, { n: { x: .93, y: .4, s: .42 } }), edit: at(.505, .5, 2.1, -30, -10, 4, { b: { x: 0.76, y: 0.78, s: 1.5 }, n: false }) },
  k0: { edit: at(.62, .9, 1.05, 24, -24, -10, { n: false }) }, k1: { 0: at(.93, .52, .95, -26, -26, 12, { n: false }), edit: at(.715, .85, 1.15, -20, -26, 8, { n: false }) }, k2: { edit: at(.82, .91, 1, 26, -20, -6, { n: false }) }, k3: { edit: at(.915, .82, 1.1, -26, -22, 9, { n: false }) },
  prompt: { 0: at(.17, .94, 1.15, 26, -20, -7, { n: { x: .33, y: .435, s: .36 } }), term: at(.165, .56, 2, 30, -16, -7, { b: { x: 0.5, y: 0.56, s: 1.6 }, n: { x: 0.91, y: .13, s: 0.33 } }) },
  pages: { find: at(.535, .66, 1.75, 32, -20, -8, { b: { x: 0.52, y: 0.6, s: 1.45 }, n: { x: 0.91, y: .13, s: 0.36 } }) },
  branch: { git: at(.545, .56, 2.1, 28, -14, 4, { b: { x: 0.5, y: 0.56, s: 1.5 }, n: { x: 0.91, y: .13, s: 0.36 } }) },
  pi: { pi: at(.66, .77, 1.75, -26, -34, -7, { b: { x: 0.5, y: 0.6, s: 1.5 }, n: { x: 0.91, y: .13, s: 0.36 } }) },
  uno: { 0: at(.915, .82, 1.25, -30, -34, 8, { front: true, n: { x: .84, y: .925, s: .62 } }), pi: at(.925, .665, .78, 24, -30, 8, { n: false }), usb: at(.41, .77, 1.85, 26, -34, -6, { b: { x: 0.5, y: 0.56, s: 1.5 }, n: { x: 0.91, y: .13, s: 0.40 } }) },
  gadget: { 0: at(.535, .855, 1.2, 26, -30, -10, { front: true, n: { x: .17, y: .945, s: .52 } }), flip: at(.165, .62, 1.6, 26, -30, -10, { b: { x: 0.5, y: 0.56, s: 1.4 }, n: { x: 0.91, y: .13, s: 0.36 } }) },
  chip: { 0: at(.86, .07, .7, 30, -28, 14, { n: { x: .62, y: .42, s: .34 } }), pi: at(.53, .92, .62, 28, -28, 12, { n: false }) },
  crate: { ship: at(.515, .76, 1.45, 30, -26, -4, { b: { x: 0.5, y: 0.68, s: 1.15 }, n: { x: 0.91, y: .13, s: 0.33 } }) },
  lever: { asks: at(.555, .72, 1.75, 30, -20, -5, { b: { x: 0.5, y: 0.62, s: 1.2 }, n: { x: .88, y: .13, s: 0.30 } }) },
  dial: { drift: at(.51, .76, 1.6, 28, -24, -6, { b: { x: 0.5, y: 0.6, s: 1.2 }, n: { x: 0.91, y: .13, s: 0.33 } }) },
  plus: { keep: at(.17, .3, 1.6, 30, -22, -8, { b: { x: 0.28, y: 0.52, s: 1.2 }, n: { x: .8, y: .13, s: 0.26 } }) }, minus: { keep: at(.18, .76, 1.6, 30, -22, -6, { b: { x: 0.72, y: 0.66, s: 1.2 }, n: { x: .92, y: .13, s: 0.24 } }) },
  chain: { file: at(.2, .87, 1.55, 20, -34, -8, { b: { x: 0.5, y: 0.6, s: 1.15 }, n: { x: 0.91, y: .13, s: 0.29 } }) },
  cloud: { who: at(.2, .3, 1.75, 28, -18, -6, { b: { x: 0.3, y: 0.42, s: 1.25 }, n: { x: .68, y: .13, s: 0.29 } }) }, here: { who: at(.2, .76, 1.4, 28, -22, 6, { b: { x: 0.72, y: 0.66, s: 1.15 }, n: { x: .92, y: .13, s: 0.24 } }) },
  ring: { loop: at(.53, .66, 1.7, 26, -22, 0, { b: { x: 0.48, y: 0.62, s: 1 }, n: { x: 0.91, y: .13, s: 0.30 } }) },
  c0: { rooms: at(.6, .8, 1.5, 26, -26, 0, { b: { x: 0.2, y: 0.62, s: 1.1 }, n: { x: .72, y: .13, s: 0.26 } }) }, c1: { rooms: at(.7, .64, 1.05, -20, -24, 20, { b: { x: 0.42, y: 0.35, s: 0.9 }, n: { x: .84, y: .13, s: 0.26 } }) }, c2: { rooms: at(.785, .86, 1.5, 24, -24, 40, { b: { x: 0.6, y: 0.75, s: 1.2 }, n: { x: .94, y: .13, s: 0.26 } }) }, c3: { rooms: at(.885, .66, 1.25, -24, -26, 10, { b: { x: 0.79, y: 0.4, s: 0.95 }, n: false }) }, c4: { rooms: at(.965, .88, 1.4, 22, -20, 70, { b: { x: 0.95, y: 0.75, s: 1 }, n: false }) },
  bag: { rooms: at(.075, .72, 1.5, 26, -14, -10, { n: false }) }
};
