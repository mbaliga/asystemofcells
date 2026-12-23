// Liftoff's screens on one canvas, 360 by 796 dp, so one can turn into the next. Every size below is the app's own, in dp.
// Radar: SearchLayouts.kt (Orbit), SearchOverlay.kt, SearchChrome.kt, SignalBackground.kt. Comms: CommsStyle.kt, LaunchpadRows.kt. Drawer: WheelDrawer.kt, PuckSections.kt.
// Home: LivingWallpapers.kt (Spire), ClockBlock.kt, RadialMath.kt. Settings: SettingsOneUi*.kt, LooksRail.kt, LookPresets.kt. Trackpad: TrackpadPanel.kt.
import { clamp, lerp, sm, TAU, CAP, RADII, assign, evenAngles, stableOrder, find, metrics, layout, focused, toGroup, visible, puckAngle, INSET, QS, dotGrid, breath, SCOPE, at5, SPIRE, hash01 } from './liftoff-core.js';
import { APPS, A, DATA, ROWS, MORE, glyph, icon } from './liftoff-data.js';
export const W = 360, H = 796; const D2R = Math.PI / 180, INS = 20, UI = '"Space Grotesk",system-ui,sans-serif';
const px = (w, s, f) => `${w} ${s}px ${f || UI}`;
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }, mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))).toString(16).padStart(2, '0')).join(''); };
export function txt(x, t, X, Y, f, c, o = {}) { x.font = f; x.fillStyle = c; x.textAlign = o.a || 'left'; if (o.ls !== undefined && 'letterSpacing' in x) x.letterSpacing = o.ls + 'px'; if (o.max && x.measureText(t).width > o.max) { let n = t.length; while (n > 1 && x.measureText(t.slice(0, n) + '…').width > o.max) n--; t = t.slice(0, n).trimEnd() + '…'; } x.fillText(t, X, Y); if (o.ls !== undefined && 'letterSpacing' in x) x.letterSpacing = '0px'; return x.measureText(t).width; }

/* ---- the six Looks, LookPresets.kt ---- */
const T = { Dark: { page: '#0A0B10', surf: '#161922', ink: '#C9CDD6', bright: '#E7E9F0', dim: '#7D8496', hair: 'rgba(255,255,255,.10)', track: '#454A57' }, Amoled: { page: '#000000', surf: '#0B0C10', ink: '#C9CDD6', bright: '#E7E9F0', dim: '#7D8496', hair: 'rgba(255,255,255,.10)', track: '#454A57' }, Light: { page: '#F3F4F8', surf: '#FFFFFF', ink: '#2A2E3A', bright: '#0E1018', dim: '#666C7C', hair: 'rgba(0,0,0,.12)', track: '#C9CCD4' } };
export const LOOKS = [
  { id: 'Dusk', m: 'Dark', a: '#6EC1FF', r: 1, tint: 0, dock: 1, w: ['#1E3350', '#0A0E18'], f: '"Inter Look",system-ui,sans-serif', calm: 'bottom', plate: 0 }, { id: 'Midnight', m: 'Amoled', a: '#8A7BFF', r: .52, tint: 0, dock: 0, w: ['#000000'], f: UI, calm: 'dots', plate: 1 },
  { id: 'Paper', m: 'Light', a: '#4A4F5C', r: .52, tint: 0, dock: 0, w: ['#F1EFE8'], f: 'system-ui,sans-serif', calm: '', plate: 1 }, { id: 'Terminal', m: 'Dark', a: '#3DDC84', r: .08, tint: 1, dock: 0, w: ['#08100B'], f: '"JetBrains Look",ui-monospace,monospace', calm: '', plate: 0 },
  { id: 'Sunrise', m: 'Light', a: '#FF7A3D', r: .76, tint: 0, dock: 0, w: ['#FFE6C8', '#FFB48C'], f: '"Manrope Look",system-ui,sans-serif', calm: 'corner', plate: 1 }, { id: 'Mono', m: 'Dark', a: '#BDBDBD', r: 1, tint: 2, dock: 2, w: ['#111111'], f: '"DM Look",system-ui,sans-serif', calm: 'bars', plate: 0 }];
const RAIL = ['Midnight', 'Paper', 'Terminal', 'Dusk', 'Sunrise', 'Mono'];

/** A line that can be rolled up into a circle: phi is how far it turns in all, X Y its middle, tau which way it faces there. */
function curve(x, X, Y, tau, phi, L, n = 56) {
  const k = phi / L, c = Math.cos(tau), s = Math.sin(tau), at = (u) => { const q = u * L, a = Math.abs(k * q) < 1e-4 ? q : Math.sin(k * q) / k, b = Math.abs(k * q) < 1e-4 ? k * q * q / 2 : (1 - Math.cos(k * q)) / k; return [X + a * c - b * s, Y + a * s + b * c]; };
  if (x) { x.beginPath(); for (let i = 0; i <= n; i++) { const p = at(i / n - .5); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.stroke(); } return at;
}

export function makeScreen() {
  const M = metrics(W, H), GR = []; { const m = new Map(); [...APPS].sort((a, b) => a.n.toLowerCase().localeCompare(b.n.toLowerCase())).forEach((a) => { const l = a.n[0].toUpperCase(); if (!m.has(l)) { m.set(l, []); GR.push({ l, apps: m.get(l) }); } m.get(l).push(a); }); }
  const LAY = layout(GR.map((g) => g.apps.length), M.per, M.deg, M.gap), gi = (l) => GR.findIndex((g) => g.l === l), G0 = gi('M'), N = GR.length, TURN = N + gi('O') - G0;
  const CX = INSET, CY = H - INSET, dots = dotGrid(W, H), tiles = new Map(), me = { GR, LAY, M, N };
  const U = me.user = { rot: 0, vel: 0, spin: 0, spinV: 0, puck: 1, typed: 0, rows: {}, scope: null, wheel: 0 };
  let res = null, resKey = null, order = [];
  const rowOf = (id) => (U.rows[id] = U.rows[id] || { read: 0, gone: 0, open: 0, reply: 0, sent: '', dx: 0, want: {} });
  me.row = rowOf;

  /* ---------- moving parts that take time ---------- */
  me.step = function (dt, S) {
    const fast = S.rm ? 1 : Math.min(1, dt * 8), key = S.radar.q + '|' + U.scope; res = resKey === key ? res : null;
    if (!res) {
      const r = find(DATA, S.radar.q, U.scope), blank = !S.radar.q.trim(); resKey = key; res = r;
      const list = blank ? r.ring : stableOrder(order, r.ring, (v) => v.id), ring = assign(list.length), per = [0, 0, 0, 0], use = [0, 0, 0, 0]; ring.forEach((g) => per[g]++); order = list.map((v) => v.id); r.list = list; r.blank = blank;
      tiles.forEach((t) => { t.on = 0; }); list.forEach((v, i) => { if (i >= ring.length) return; const g = ring[i], a = evenAngles(per[g], g)[use[g]++]; let t = tiles.get(v.id); if (!t) { t = { v, a, r: RADII[g] + 60, o: 0, rank: i }; tiles.set(v.id, t); } t.v = v; const off = (g % 2 ? -1 : 1) * (S.radar.trav + U.spin) / RADII[g]; if (!blank) { if (t.g !== undefined && t.g !== g) { t.a += ((t.g % 2 ? -1 : 1) * (S.radar.trav + U.spin) / RADII[t.g]) - off; } t.ta = a - off; if (!t.o) t.a = t.ta; } else t.ta = a; t.g = g; t.on = 1; t.rank = i; });
    }
    tiles.forEach((t) => { let d = ((t.ta ?? t.a) - t.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; t.a += d * fast; t.r += ((t.on ? RADII[t.g] : t.r + 26) - t.r) * (t.on ? fast : 0); t.o += (t.on - t.o) * Math.min(1, fast * 1.3); });
    U.typed += ((res.blank ? 0 : 1) - U.typed) * fast; S.typed = U.typed; const cats = [null, 'Web', 'Actions', 'Apps', 'Contacts', 'Files']; U.wheel += (cats.indexOf(U.scope) - U.wheel) * fast;
    if (!S.spinHold) { U.spin += U.spinV * dt; U.spinV *= Math.max(0, 1 - 3 * dt); } if (!S.rm) U.spin += 2.5 * dt;
    if (!S.rotHold && Math.abs(U.vel) > 2) { U.rot += U.vel * dt; U.vel *= Math.exp(-4.2 * 1.4 * dt * .55); } else if (!S.rotHold) U.vel = 0;
    U.puck += (Math.round(U.puck) - U.puck) * (S.puckHold ? 0 : fast);
    for (const id in U.rows) { const r = U.rows[id], w = r.want; for (const k in w) r[k] += (w[k] - r[k]) * (S.rm ? 1 : Math.min(1, dt * 9)); }
  };
  me.results = () => res;

  /* ---------- wallpaper: the Spire and the breathing dots ---------- */
  function spire(x, S, lvl, a) {
    if (a <= .003) return; const br = S.rm ? 1 : 1 + .03 * Math.sin(TAU * (S.t % 8) / 8), by = H * .64, hb = Math.min(W * .4, H * .38), h = Math.min(at5(SPIRE.h, lvl) * H * br, by), core = at5(SPIRE.core, lvl), bl = at5(SPIRE.bloom, lvl); x.save();
    let g = x.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(8,26,138,0)'); g.addColorStop(1, 'rgba(8,26,138,.33)'); x.globalAlpha = a * bl; x.fillStyle = g; x.fillRect(0, H * .5, W, H * .5);
    x.save(); x.translate(W / 2, by + H * .12); x.scale(W * .55, H * .2 + H * .2 * .64); g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(34,68,255,.8)'); g.addColorStop(.4, 'rgba(26,48,200,.47)'); g.addColorStop(.75, 'rgba(10,20,112,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    x.save(); x.translate(W / 2, by); x.scale(hb * (.8 + .05 * lvl), Math.max(.01, h)); g = x.createLinearGradient(0, -1, 0, 0); g.addColorStop(0, '#86AEFF'); g.addColorStop(.3, '#6D9BFF'); g.addColorStop(.6, '#2F58F2'); g.addColorStop(.86, 'rgba(18,48,204,.8)'); g.addColorStop(1, 'rgba(8,26,144,0)'); x.globalAlpha = a * (.55 + .45 * core); x.fillStyle = g; x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(.03, -.55, .12, -.12, 1, 0); x.lineTo(-1, 0); x.bezierCurveTo(-.12, -.12, -.03, -.55, 0, -1); x.fill(); x.restore();
    x.save(); x.globalCompositeOperation = 'lighter'; x.translate(W / 2, by - h * .45); x.scale(hb * .22, Math.max(.01, h * .4)); g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(157,187,255,.8)'); g.addColorStop(1, 'rgba(48,92,255,0)'); x.globalAlpha = a * core; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); x.restore();
  }
  function breathing(x, S, a) {
    if (a <= .003) return; const B = [[], [], [], []]; for (const d of dots) { const v = d[2] * (.45 + .55 * (S.rm ? .5 : breath(S.t, d[3], d[4]))), k = Math.min(3, Math.floor(v * 4.2)); if (v > .06) B[k].push(d); }
    x.fillStyle = '#fff'; B.forEach((l, k) => { if (!l.length) return; x.globalAlpha = a * .255 * (k + 1) / 4; const r = 1.1 + k * .28; x.beginPath(); for (const d of l) { x.moveTo(d[0] + r, d[1]); x.arc(d[0], d[1], r, 0, TAU); } x.fill(); }); x.globalAlpha = 1;
  }

  /* ---------- Radar ---------- */
  const cy0 = INS + 64 + (H - INS - 64 - 72) / 2; me.radarCentre = (S) => [W / 2, cy0 - 26 * (S.typed || 0)];
  const angle = (t, S) => t.a + (t.g % 2 ? -1 : 1) * (S.radar.trav + U.spin) / RADII[t.g || 0];
  const live = (t, S) => { const [cx, cy] = me.radarCentre(S), a = angle(t, S); return [cx + t.r * Math.cos(a), cy + t.r * Math.sin(a), a]; };
  function sweep(x, S, a) {
    const [cx, cy] = me.radarCentre(S), R = .5 * Math.hypot(W, H), th = S.sweep; if (a <= .003) return; x.save(); x.translate(cx, cy);
    x.rotate(th); if (x.createConicGradient) { const g = x.createConicGradient(0, 0, 0); g.addColorStop(0, 'rgba(150,200,255,0)'); g.addColorStop(.56, 'rgba(150,200,255,0)'); g.addColorStop(.86, 'rgba(150,200,255,.10)'); g.addColorStop(.985, 'rgba(178,216,255,.36)'); g.addColorStop(1, 'rgba(214,234,255,.46)'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); } else for (let i = 0; i < 40; i++) { x.globalAlpha = a * .02 * (1 - i / 40) * 12 / 6; x.fillStyle = '#B2D8FF'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, -i * .06 - .06, -i * .06); x.fill(); }
    x.globalAlpha = a * .8; x.strokeStyle = '#E6F2FF'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(R, 0); x.stroke(); x.rotate(-th);
    const p = S.rm ? -1 : (S.t % 5) / 2.6; if (p >= 0 && p < 1) { const q = 1 - p; x.globalAlpha = a * .5 * q * q; x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, R * .9 * (1 - q * q), 0, TAU); x.stroke(); } x.restore();
  }
  const RING = [[416, .1], [358, .07], [324, .13], [271, .07], [232, .18], [192, .08], [140, .24], [122, .07], [61, .08]];
  function radar(x, S) {
    const R = S.radar, m = S.m1, a = R.a, [cx, cy] = me.radarCentre(S); if (a <= .003) return; const off = 1 - sm(0, .22, m), th = S.sweep;
    breathing(x, S, a * .8 * (1 - m)); sweep(x, S, a * off);
    /* the soft black behind the words in the middle */
    { x.save(); x.translate(cx, cy); x.scale(1.7, 1); const g = x.createRadialGradient(0, 0, 0, 0, 0, 104); g.addColorStop(0, 'rgba(0,0,0,.86)'); g.addColorStop(.62, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a * off; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 104, 0, TAU); x.fill(); x.restore(); }
    if (m <= 0) { x.strokeStyle = '#CFE6FF'; x.lineWidth = 1; for (const [r, k] of RING) { x.globalAlpha = a * (k + .02); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); } }
    /* tiles: a blip until the sweep has found it */
    const vis = [...tiles.values()].filter((t) => t.o > .02).sort((p, q) => q.rank - p.rank);
    for (const t of vis) {
      let [X, Y, an] = live(t, S); if (X < -60 || X > W + 60 || Y < -60 || Y > H + 60) continue; let z = ((th - an) % TAU + TAU) % TAU; const lit = S.rm ? .6 : Math.exp(-z * 1.3), found = res && res.blank ? sm(0, 1, (R.inn * 1.5 - .12 - t.g * .3 - hash01(t.rank, 7) * .3) / .16) : 1, src = t.v.id in S.fly, k = src ? 1 : 1 - sm(.05, .4, m);
      if (src && m > 0) continue; if (m > 0) { X += (X - cx) * sm(0, .5, m) * .5; Y -= sm(0, .6, m) * 60; }
      const o = a * t.o * k; if (o < .01) continue; const rest = 1 - (S.launchId === t.v.id ? S.launchHide : 0);
      if (found < 1) { x.globalAlpha = o * (1 - found) * (.16 + .84 * lit); x.fillStyle = '#DDEEFF'; x.beginPath(); x.arc(X, Y, 2.4 + 2.6 * lit, 0, TAU); x.fill(); x.globalAlpha = o * (1 - found) * lit * .22; x.beginPath(); x.arc(X, Y, 11, 0, TAU); x.fill(); }
      if (found > .01) { x.globalAlpha = o * found * rest * (.7 + .3 * Math.max(lit, S.typed)); face(x, t.v, X, Y, 54 * lerp(.4, 1, found)); if (!res.blank && t.rank === 0) { x.strokeStyle = '#EAF4FF'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 31, 0, TAU); x.stroke(); }
        txt(x, t.v.n, X, Y + 28 + 10 * S.rs + 2, px(400, 10 * S.rs), 'rgba(255,255,255,.88)', { a: 'center', max: t.g ? 88 : 78 }); }
    }
    x.globalAlpha = a * off;
    /* the wheel of kinds, and the word beside it */
    const cats = [['EVERYTHING', null], ['THE WEB', 'Web'], ['ACTIONS', 'Actions'], ['APPS', 'Apps'], ['CONTACTS', 'Contacts'], ['FILES', 'Files']]; txt(x, 'SEARCH', cx - 10, cy + 5.6, px(400, 16), 'rgba(255,255,255,.9)', { a: 'right', ls: .8 });
    cats.forEach(([n, c], i) => { const d = i - U.wheel, q = Math.abs(d), al = (1 / (1 + .9 * q * q)) * clamp((2.5 - q) * 2); if (al <= .02) return; const cnt = res && res.counts && c ? res.counts[c] : -1; x.globalAlpha = a * off * al * (cnt === 0 ? .55 : 1); const w = txt(x, n, cx, cy + d * 34 + 5.6, px(q < .5 ? 500 : 400, 16), '#fff', { ls: .8 }); if (cnt > 0 && q >= .5) { x.fillStyle = 'rgba(255,255,255,.2)'; const t = String(cnt), tw = 14; x.beginPath(); x.roundRect(cx + w + 7 + n.length * .8, cy + d * 34 - 7, tw, 14, 7); x.fill(); txt(x, t, cx + w + 7 + n.length * .8 + tw / 2, cy + d * 34 + 3.4, px(600, 10), '#fff', { a: 'center' }); } });
    /* field, close, mic */
    const fw = lerp(276, 332, S.typed || 0), y = INS + 8, ga = (X, Y, w, h) => { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(0,0,0,.96)'); g.addColorStop(1, 'rgba(0,0,0,.7)'); x.fillStyle = g; x.beginPath(); x.roundRect(X, Y, w, h, h / 2); x.fill(); x.strokeStyle = 'rgba(214,232,255,.22)'; x.lineWidth = 1; x.stroke(); };
    x.globalAlpha = a * off; ga(16, y, fw, 52); if (!R.own) { if (R.q) { const w = txt(x, R.q, 36, y + 33, px(400, 20), '#fff'); if (S.rm || S.t % 1.1 < .6) { x.fillStyle = '#fff'; x.fillRect(38 + w, y + 15, 1.8, 23); } } else txt(x, 'Search', 36, y + 33, px(400, 20), 'rgba(255,255,255,.8)'); } else if (!R.q) txt(x, 'Search', 36, y + 33, px(400, 20), 'rgba(255,255,255,.8)');
    if (R.q) glyph(x, 'Close', 16 + fw - 26, y + 26, 20, '#fff'); x.globalAlpha = a * off * (1 - (S.typed || 0)); ga(300, y + 2, 48, 48); glyph(x, 'Close', 324, y + 26, 22, '#fff'); x.globalAlpha = a * off; ga(W / 2 - 28, H - 64, 56, 56); glyph(x, 'Mic', W / 2, H - 36, 24, '#fff');
    /* what is no app, person or file sits on the strip */
    if (res && res.strip.length && S.typed > .05) { const l = res.strip, w = Math.min(l.length, 6) * 52, x0 = W / 2 - w / 2 + 26; l.slice(0, 6).forEach((s, i) => { x.globalAlpha = a * off * S.typed; x.fillStyle = 'rgba(120,150,180,.34)'; x.beginPath(); x.arc(x0 + i * 52, H - 98, 20, 0, TAU); x.fill(); glyph(x, s.g, x0 + i * 52, H - 98, 22, '#fff'); }); const h = l.find((s) => s.k === 'a') || l.find((s) => s.k === 's'); if (h) { x.globalAlpha = a * off * S.typed; if (h.k === 'a') { txt(x, h.n, W / 2, cy + 94, px(300, Math.min(36, 520 / h.n.length)), '#fff', { a: 'center', max: 300 }); } else if (!res.list.length) txt(x, h.n, W / 2, H - 128, px(400, 15), '#fff', { a: 'center', max: 280 }); } }
    x.globalAlpha = 1;
  }
  function face(x, v, X, Y, s) {
    if (v.k === 'app') return icon(x, v, X, Y, s, 1);
    if (v.k === 'p') { const g = x.createLinearGradient(X - s / 2, Y - s / 2, X + s / 2, Y + s / 2); g.addColorStop(0, '#C1E4FF'); g.addColorStop(1, '#6EC1FF'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, s / 2, 0, TAU); x.fill(); txt(x, v.n.split(' ').map((w) => w[0]).slice(0, 2).join(''), X, Y + s * .12, px(600, s * .34), '#0A0B10', { a: 'center' }); return; }
    x.fillStyle = '#20232D'; x.beginPath(); x.arc(X, Y, s / 2, 0, TAU); x.fill(); glyph(x, v.g, X, Y, s * .46, '#E7E9F0');
  }

  /* ---------- Comms ---------- */
  const ALL = [...ROWS, ...MORE], C = { bg: '#0E121A', surf: '#161922', ink: '#FFFFFF', ink2: '#D7DAE0', dim: '#8B8F95', line: '#262A33', tab: '#6B7079' }, ACC = '#6EC1FF', FILL = '#2C6C9C';
  /** Where every row stands. arr lets the later ones land on top, sort folds away what is no message. */
  me.rows = function (S) {
    const c = S.comms, k = S.cs, out = [], top = (INS - 6 + 48 + 48 + 3.4 + 35 + 1) * k; let y = top; const seq = [...MORE].reverse().map((r) => [r, MORE.indexOf(r)]).concat(ROWS.map((r) => [r, -1]));
    for (const [r, j] of seq) { const u = rowOf(r.id), arr = j < 0 ? 1 : sm(0, 1, (c.arr - j * .115) / .2), keep = r.c === 'm' ? 1 : 1 - sm(0, 1, (c.sort - .12 - hash01(r.id.length + r.t.charCodeAt(4), 3) * .3) / .5), first = r.id === 'mara', script = first ? c : {}, gone = Math.max(u.gone, r.id === 'theo' ? sm(.55, 1, c.swipe) : 0), pres = arr * keep * (1 - gone), open = Math.max(u.open, first && !U.touched ? sm(0, .12, c.reply) - sm(.8, .92, c.reply) : 0) * pres, rep = Math.max(u.reply, first && !U.touched ? sm(.12, .24, c.reply) - sm(.8, .92, c.reply) : 0) * pres;
      const h = (70 + 42 * open + 46 * rep) * pres * k; out.push({ r, u, y, h, pres, arr, keep, open, rep, read: Math.max(u.read, first ? sm(.82, .9, c.reply) : 0), dx: r.id === 'theo' && !u.dx ? -W * sm(0, .55, c.swipe) : u.dx, script }); y += h; }
    out.top = top; return out;
  };
  function comms(x, S) {
    const c = S.comms, k = S.cs, m = S.m1, q = S.m2; if (m <= 0 || q >= 1 && true) return; const page = sm(.2, .72, m) * (1 - sm(.12, .62, q)), head = sm(.55, .95, m) * (1 - sm(0, .3, q)), rows = me.rows(S), R0 = 24, L = 32 * k, E = W - R0 - 18 * k, Lx = (L + E) / 2, Ll = E - L;
    x.save(); x.globalAlpha = page; x.fillStyle = C.bg; x.fillRect(0, 0, W, H); x.globalAlpha = head;
    { const y0 = (INS - 6) * k, y = y0 + 24 * k; x.fillStyle = C.ink; for (let i = -1; i <= 1; i++) { x.beginPath(); x.roundRect(L, y + i * 5.6 * k - k, 13.3 * k, 2 * k, k); x.fill(); } const s = sm(.05, .2, c.sort); x.globalAlpha = head * (1 - s); txt(x, 'Comms', 57.7 * k, y + 6 * k, px(400, 17 * k), C.ink); x.globalAlpha = head * s; txt(x, 'Messages', 57.7 * k, y + 6 * k, px(400, 17 * k), C.ink); x.globalAlpha = head;
      const cy = y0 + 72 * k; txt(x, S.clock || '17:49', L, cy + 8 * k, px(300, 23 * k), C.ink); status(x, E, cy, k);
      const ty = y0 + (99.4 + 22) * k; const tabs = ['ALL', 'UNREAD', 'FILES', 'TIMELINE']; let ts = 15.4 * k; const tot = () => { x.font = px(400, ts); return tabs.reduce((q, t) => q + x.measureText(t).width, 0); }; if (tot() > Ll - 42) ts *= (Ll - 42) / tot(); const gap = (Ll - tot()) / 3; let tx = L; tabs.forEach((t, i) => { tx += txt(x, t, tx, ty, px(400, ts), i ? '#7F858E' : C.ink) + gap; }); }
    /* hairlines: rings on the way in, the drawer's circles on the way out */
    const ys = [rows.top - .5, ...rows.filter((r) => r.pres > .02).map((r) => r.y + r.h - .5)].filter((v) => v < H + 40), li = S.m1 >= 1 && q <= 0; x.lineWidth = 1;
    if (li) { x.globalAlpha = 1; x.strokeStyle = C.line; x.beginPath(); ys.forEach((v) => { x.moveTo(L, v); x.lineTo(E, v); }); x.stroke(); }
    x.globalAlpha = 1;
    for (const o of rows) {
      if (o.pres < .02 || o.y > H) continue; const { r, u } = o, ry = o.y, full = (70 + 42 * o.open + 46 * o.rep) * k, al = Math.min(1, o.pres * 1.3) * sm(.6, .96, m - rows.indexOf(o) * .004) * (1 - sm(0, .3, q)); x.save(); x.beginPath(); x.rect(0, ry, W - R0, Math.max(.5, o.h)); x.clip(); x.translate(0, ry - (full - o.h) * (o.arr < 1 ? 1 : .5));
      if (o.dx < -1) { x.globalAlpha = al; x.fillStyle = '#B3261E'; x.fillRect(0, 0, W, 70 * k); txt(x, 'Dismiss', W - R0 - 20 * k, 40 * k, px(500, 14 * k), '#fff', { a: 'right' }); x.translate(o.dx, 0); x.fillStyle = C.bg; x.fillRect(0, 0, W - R0, 70 * k); }
      const tc = mix(C.ink, '#9FA2A7', o.read), sc = mix(C.dim, '#7C8087', o.read), X = L + 54 * k; x.globalAlpha = al; if (o.read < 1) { x.globalAlpha = al * (1 - o.read); x.fillStyle = ACC; x.beginPath(); x.arc(14 * k, 35 * k, 4 * k, 0, TAU); x.fill(); x.globalAlpha = al; }
      txt(x, r.head, X, 33.8 * k, px(o.read > .5 ? 400 : 600, 16.4 * k), tc, { max: E - X - 6 * k }); txt(x, u.sent ? 'You: ' + u.sent : (r.id === 'mara' && !U.touched && c.reply > .86 ? 'You: Leaving now, six is good' : r.sub), X, 53.3 * k, px(400, 12.4 * k), sc, { max: E - X - 48 * k }); txt(x, r.t, E, 52.6 * k, px(400, 12.4 * k), o.read > .5 ? sc : ACC, { a: 'right' });
      if (m >= 1 && q <= 0) { x.globalAlpha = al * lerp(1, .6, o.read); icon(x, A[r.app], L + 19 * k, 35 * k, 38 * k, .3); }
      if (o.open > .02) { x.globalAlpha = al * o.open; let bx = X; [[r.msg || r.id === 'theo' ? (r.msg ? 'Reply' : 'Call back') : 'Open', 1], [o.read > .5 ? 'Mark as unread' : 'Mark as read', 0]].forEach(([t, on]) => { x.font = px(500, 13 * k); const w = x.measureText(t).width + 24 * k; x.fillStyle = on ? FILL : C.surf; x.beginPath(); x.roundRect(bx, 68 * k, w, 32 * k, 16 * k); x.fill(); txt(x, t, bx + 12 * k, 88.5 * k, px(500, 13 * k), on ? '#fff' : C.ink2); bx += w + 8 * k; }); }
      if (o.rep > .02) { const yy = 110 * k, full = 'Leaving now, six is good', t = u.reply > .3 ? (S.replyText || '') : full.slice(0, Math.round(clamp((c.reply - .26) / .42) * full.length)); x.globalAlpha = al * o.rep; x.fillStyle = C.surf; x.beginPath(); x.roundRect(L, yy, Ll - 60 * k, 36 * k, 18 * k); x.fill(); if (!(u.reply > .3 && S.replyOwn)) txt(x, t || 'Write a reply', L + 16 * k, yy + 23 * k, px(400, 14 * k), t ? C.ink : C.dim, { max: Ll - 86 * k }); const on = t.trim().length > 0, dn = r.id === 'mara' && !U.touched ? sm(.72, .76, c.reply) - sm(.78, .82, c.reply) : 0; x.fillStyle = on ? mix(FILL, '#9BD4FF', dn) : '#3A3F49'; x.beginPath(); x.roundRect(E - 52 * k, yy, 52 * k, 36 * k, 18 * k); x.fill(); txt(x, 'Send', E - 26 * k, yy + 23 * k, px(500, 13.4 * k), '#fff', { a: 'center' }); }
      x.restore();
    }
    /* the edge of the home, waiting at the right */
    { const s = sm(.7, 1, m) * (1 - sm(0, .5, q)); if (s > .01) { x.globalAlpha = s; x.fillStyle = '#000'; x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 1; x.beginPath(); x.roundRect(W - R0 * s, 28, W, H - 56, 26); x.fill(); x.stroke(); } }
    x.restore();
  }
  function status(x, E, cy, k) {
    x.fillStyle = x.strokeStyle = C.ink; const s = 16.4 * k; x.beginPath(); x.moveTo(E - 20.5 * k, cy - 5 * k); x.quadraticCurveTo(E - 10.2 * k, cy - 13 * k, E, cy - 5 * k); x.lineTo(E - 10.2 * k, cy + 8 * k); x.closePath(); x.fill();
    x.beginPath(); const a = E - 32 * k; x.moveTo(a - s, cy + s / 2); x.lineTo(a, cy + s / 2); x.lineTo(a, cy - s / 2); x.closePath(); x.fill(); const b = a - s - 11.7 * k, bw = 10.5 * k; x.fillRect(b - bw * .7, cy - s / 2, bw * .4, s * .1); x.lineWidth = bw * .1; x.beginPath(); x.roundRect(b - bw, cy - s * .4, bw, s * .9, 1); x.stroke(); for (let i = 0; i < 4; i++) x.fillRect(b - bw * .78, cy + s * .36 - i * s * .15, bw * .56, s * .095);
    const v = b - bw - 11.7 * k - 10 * k; x.beginPath(); x.arc(v, cy, 5.6 * k, 0, TAU); x.fill(); x.lineWidth = 1.5 * k; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 9; i++) { const q = (135 + 270 * i / 8) * D2R, l = (1.2 + 1.9 * i / 8) * k; x.moveTo(v + Math.cos(q) * (10 * k - l), cy + Math.sin(q) * (10 * k - l)); x.lineTo(v + Math.cos(q) * 10 * k, cy + Math.sin(q) * 10 * k); } x.stroke(); x.strokeStyle = C.bg; x.beginPath(); x.moveTo(v, cy); x.lineTo(v + 2.3 * k, cy - 3.3 * k); x.stroke(); x.lineCap = 'butt';
  }
  /* rings to rows */
  function unroll(x, S) {
    const m = S.m1, k = S.cs; if (m <= 0 || m >= 1) return; const [cx, cy] = me.radarCentre(S), rows = me.rows(S), L = 32 * k, E = W - 24 - 18 * k, ys = [rows.top, ...rows.filter((r) => r.pres > .02).map((r) => r.y + r.h)]; x.save(); x.lineWidth = 1.2;
    RING.forEach(([R, al], i) => { const e = sm(.02 + i * .035, .66 + i * .035, m), ty = ys[i], gone = ty === undefined; x.globalAlpha = lerp(al + .05, .85, sm(0, .35, m)) * (gone ? 1 - sm(0, .5, m) : 1); if (x.globalAlpha <= .004) return; x.strokeStyle = mix('#CFE6FF', C.line, sm(.62, 1, m)); curve(x, lerp(cx, (L + E) / 2, e), lerp(cy - R, gone ? cy : ty, e), 0, TAU * (1 - e), lerp(TAU * R, E - L, e), 80); });
    ROWS.forEach((r, i) => { const t = tiles.get(A[r.app].id), o = rows.find((q) => q.r === r), e = sm(.06 + i * .035, .74 + i * .035, m), [X, Y] = t && t.o > .1 ? live(t, S) : [cx, cy], tx = L + 19 * k, ty = o.y + 35 * k, bow = Math.sin(e * Math.PI) * 46; x.globalAlpha = 1; icon(x, A[r.app], lerp(X, tx, e) + bow * .5, lerp(Y, ty, e) - bow * (Y > ty ? .4 : -.3), lerp(54, 38 * k, e), lerp(1, .3, e)); });
    x.restore();
  }
  /* rows to the drawer in the corner */
  function curl(x, S) {
    const q = S.m2, k = S.cs; if (q <= 0 || q >= 1) return; const rows = me.rows(S).filter((r) => r.pres > .02), L = 32 * k, E = W - 24 - 18 * k, ys = [rows[0] ? me.rows(S).top : 150, ...rows.map((r) => r.y + r.h)], rot = me.rot(S); x.save();
    const to = [[M.outer, 1, 1, 'rgba'], [M.bandMid, 26, 0], [(M.ringIn + M.ringOut) / 2, M.ringOut - M.ringIn, 2], [M.ringIn, 1, 1], [M.bandOut, 1, 1]];
    ys.slice(0, 5).forEach((y, i) => { const [R, w, kind] = to[i], e = sm(.04 + i * .05, .74 + i * .05, q), c45 = Math.SQRT1_2, th = sm(.5, 1, q); x.lineWidth = lerp(1.2, w, th); x.strokeStyle = kind === 2 ? mix('#7F97AE', '#FFFFFF', sm(.3, .95, q)) : kind === 0 ? mix('#8FB4D6', '#161922', sm(.55, 1, q)) : mix('#8FB4D6', '#2B3140', sm(.5, 1, q)); x.globalAlpha = lerp(.5, 1, sm(0, .2, q)); curve(x, lerp((L + E) / 2, CX + R * c45, e), lerp(y, CY - R * c45, e), 45 * D2R * e, TAU * e, lerp(E - L, TAU * R, e), 90); });
    rows.forEach((o, i) => { const a = A[o.r.app], s = slots(S, 1).find((z) => z.app === a), e = sm(.08 + i * .04, .8 + i * .04, q), tx = s && !rows.slice(0, i).some((p) => p.r.app === o.r.app) ? s.x : CX, ty = s ? s.y : CY, keep = s && !rows.slice(0, i).some((p) => p.r.app === o.r.app), bow = Math.sin(e * Math.PI) * 40; x.globalAlpha = keep ? 1 : 1 - sm(.35, .85, q); icon(x, a, lerp(L + 19 * k, tx, e) + bow, lerp(o.y + 35 * k, ty, e), lerp(38 * k, keep ? M.icon : 8, e), lerp(.3, .52, e)); });
    x.restore();
  }

  /* ---------- the drawer ---------- */
  const centre = (g) => { const i = Math.floor(g), f = g - i, t = f + (sm(0, 1, f) - f) * .8, c = (j) => LAY.seg[((j % N) + N) % N].c + Math.floor(j / N) * LAY.span; return lerp(c(i), c(i + 1), t); };
  me.rot = (S) => 45 - centre(G0 + S.arc.p * TURN) + U.rot; me.focus = (S) => GR[Math.max(0, focused(LAY, me.rot(S)))];
  me.turnTo = (S, i) => { const r = me.rot(S), t = toGroup(LAY, i, r); U.want = U.rot + (t - r); };
  /** Icons in sight at how open the drawer is, o from 0 to 1. */
  function slots(S, o) { const rot = me.rot(S) - 60 * (1 - o), sc = .35 + .65 * o, out = []; for (const v of visible(LAY, rot)) { const g = GR[v.i], seg = LAY.seg[v.i]; g.apps.forEach((app, j) => { const sp = Math.floor(j / M.per), n = j % M.per, an = seg.sp[sp] + v.turn + rot; if (an < -MGN || an > 90 + MGN) return; const r = (M.first + n * M.step) * sc, q = (QS + an) * D2R; out.push({ app, x: CX + r * Math.cos(q), y: CY + r * Math.sin(q), a: clamp((o - .09 * n) / (1 - .09 * n)), g: v.i }); }); } return out; }
  const MGN = 30; me.slots = slots;
  const arcText = (x, t, R, deg, f, c, ls) => { x.font = f; const w = [...t].map((ch) => x.measureText(ch).width + ls), tot = w.reduce((a, b) => a + b, 0) - ls; let a = deg * D2R - tot / 2 / R; x.fillStyle = c; x.textAlign = 'center'; [...t].forEach((ch, i) => { const m = a + (w[i] - ls) / 2 / R; x.save(); x.translate(CX + R * Math.cos(m), CY + R * Math.sin(m)); x.rotate(m + Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); a += w[i] / R; }); return tot; };
  function wheel(x, S) {
    const o = S.arc.open; if (o <= .003) return; const q = S.m2, solid = q >= 1 || q <= 0 ? 1 : 0, late = q > 0 && q < 1 ? sm(.72, 1, q) : 1, rot = me.rot(S) - 60 * (1 - o), sc = q > 0 && q < 1 ? 1 : .35 + .65 * o, a = o; x.save();
    { const g = x.createRadialGradient(CX, CY, 0, CX, CY, Math.hypot(W, H) * .95); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,.88)'); g.addColorStop(.65, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (solid) { x.globalAlpha = a; x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1; x.beginPath(); x.arc(CX, CY, M.outer * sc, 0, TAU); x.stroke(); const g = x.createRadialGradient(CX, CY, 0, CX, CY, M.hub * sc); g.addColorStop(0, '#161922'); g.addColorStop(1, '#12141C'); x.fillStyle = g; x.beginPath(); x.arc(CX, CY, M.hub * sc, 0, TAU); x.fill(); }
    const f = focused(LAY, me.rot(S)), mid = M.bandMid * sc; x.lineWidth = 26 * sc;
    for (const v of visible(LAY, rot)) { const s = LAY.seg[v.i], A0 = (QS + s.s + v.turn + rot) * D2R, A1 = (QS + s.e + v.turn + rot) * D2R; x.globalAlpha = a * late; x.strokeStyle = v.i === f ? '#37587A' : v.i % 2 ? '#232834' : '#161922'; x.beginPath(); x.arc(CX, CY, mid, A0, A1); x.stroke(); x.save(); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(CX + Math.cos(A0) * (mid - 13 * sc), CY + Math.sin(A0) * (mid - 13 * sc)); x.lineTo(CX + Math.cos(A0) * (mid + 13 * sc), CY + Math.sin(A0) * (mid + 13 * sc)); x.stroke(); x.restore(); arcText(x, GR[v.i].l, mid - 4.6 * sc, QS + s.c + v.turn + rot, px(v.i === f ? 700 : 500, (v.i === f ? 15 : 13) * sc), v.i === f ? '#fff' : '#C9CDD6', 0); }
    x.globalAlpha = a * late; const Rl = (M.hub - 14 + 1.5) * sc; [['A–Z', 13], ['CATEGORY', 45], ['RECENT', 77]].forEach(([t, d], i) => { const w = arcText(x, t, Rl, QS + d, px(i ? 500 : 700, 10 * sc), i ? '#959CAD' : '#fff', 1); if (!i) { x.strokeStyle = ACC; x.lineWidth = 1.6; x.beginPath(); x.arc(CX, CY, Rl - 3.4, (QS + d) * D2R - w / 2 / Rl, (QS + d) * D2R + w / 2 / Rl); x.stroke(); } });
    /* the white ring of shortcuts, and Back */
    const ri = M.ringIn * sc, ro = M.ringOut * sc; if (solid) { x.globalAlpha = a; x.strokeStyle = '#fff'; x.lineWidth = ro - ri; x.beginPath(); x.arc(CX, CY, (ri + ro) / 2, 0, TAU); x.stroke(); } x.globalAlpha = a * late; x.strokeStyle = '#000'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i < 8; i++) { const d = (puckAngle(U.puck, i) + 22.5) * D2R; x.moveTo(CX + Math.cos(d) * ri, CY + Math.sin(d) * ri); x.lineTo(CX + Math.cos(d) * ro, CY + Math.sin(d) * ro); } x.stroke();
    PUCK.forEach((g, i) => { const d = puckAngle(U.puck, i) * D2R, X = CX + Math.cos(d) * (ri + ro) / 2, Y = CY + Math.sin(d) * (ri + ro) / 2; if (X - 12 < 2 || Y + 12 > H - 2) return; glyph(x, g, X, Y, 24 * sc, '#000'); });
    x.globalAlpha = a * (solid || late); x.fillStyle = '#000'; x.beginPath(); x.arc(CX, CY, ri, 0, TAU); x.fill(); glyph(x, 'Back', CX, CY, 28 * sc, '#fff');
    for (const s of slots(S, q > 0 && q < 1 ? sm(.3, 1, q) : o)) { if (s.x < -30 || s.y > H + 30) continue; const fl = q > 0 && q < 1 && me.rows(S).some((r) => r.pres > .02 && A[r.r.app] === s.app); if (fl) continue; x.globalAlpha = s.a * (S.launchId === s.app.id ? 1 - S.launchHide : 1); if (x.globalAlpha > .01) icon(x, s.app, s.x, s.y, M.icon, .52); }
    x.restore();
  }
  const PUCK = ['Flashlight', 'Clock', 'Bell', 'Moon', 'Radar', 'Camera', 'Calculator', 'Gear']; me.PUCK = PUCK;

  /* ---------- home ---------- */
  function glance(x, S) {
    const g = S.glance; if (g.a <= .003) return; x.save(); x.globalAlpha = g.a; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); spire(x, S, g.lvl, g.a); breathing(x, S, g.a); const c = g.a * g.clock; x.globalAlpha = c;
    if (c > .01) { const s = 132, y = INS + (H - INS) * .14, [hh, mm] = (S.clock || '17:49').split(':'); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 10; txt(x, hh, W / 2, y + s * .83, px(300, s), '#E7E9F0', { a: 'center' }); txt(x, mm, W / 2, y + s * .83 + s * .92 + 10, px(300, s), '#E7E9F0', { a: 'center' }); x.shadowBlur = 0; x.fillStyle = ACC; x.fillRect(W / 2 - 24, y + s * .92 + 4, 48, 2); }
    x.globalAlpha = g.a * g.corners; if (x.globalAlpha > .01) [['Camera', 36, INS + 24], ['Music', W - 36, INS + 24], ['Apps', 36, H - 40], ['Radar', W - 36, H - 40]].forEach(([n, X, Y]) => glyph(x, n, X, Y, 30, '#E7E9F0', 1.9)); x.restore();
  }
  /* ---------- pages: a grid, a circle, a coverflow ---------- */
  const PG = ['Orrery', 'Messages', 'Phone', 'Camera', 'Fotoz', 'Maps', 'Calendar', 'You’ve got Mail', 'Clock', 'Weather', 'Runout', 'Nooz', 'Notes', 'Clackpad', 'Odyssey', 'Settings', 'Fylz', 'Music', 'Ping', 'Garden'].map((n) => A[n]);
  const ring = W / 2 / 2.55, circ = (i) => { if (!i) return [W / 2, H / 2]; const r = i < 7 ? 1 : 2, n = r * 6, j = r === 1 ? i - 1 : i - 7, a = -Math.PI / 2 + TAU * (j + (r === 2 ? .5 : 0)) / n; return [W / 2 + ring * r * Math.cos(a), H / 2 + ring * r * Math.sin(a)]; };
  me.page = (S, i) => { const m = S.pages.m, gx = 45 + (i % 4) * 90, gy = 108 + Math.floor(i / 4) * 132, [cx, cy] = circ(i), FS = W * .4, d = i - S.pages.at, ad = Math.abs(d), fx = W / 2 + Math.sign(d) * (FS * .62 * Math.min(ad, 1) + FS * .36 * clamp(ad - 1, 0, 8)), fs = FS * (1 - .16 * Math.min(ad, 1) - .06 * clamp(ad - 1, 0, 4)); const t = sm(0, 1, clamp(m)), u = sm(0, 1, clamp(m - 1)); return { x: lerp(lerp(gx, cx, t), fx, u), y: lerp(lerp(gy, cy, t), H / 2, u), s: lerp(lerp(54, ring * .74, t), fs, u), o: i > 18 ? 1 - Math.min(1, t * 1.4) : ad <= 5.5 ? 1 : 1 - u, ad, t, u }; };
  function pages(x, S) {
    const p = S.pages; if (p.a <= .003) return; x.save(); x.globalAlpha = p.a; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); breathing(x, S, p.a); const l = PG.map((a, i) => [a, me.page(S, i)]), t = l[0][1].t, u = l[0][1].u; if (t * (1 - u) > .01) { x.globalAlpha = p.a * t * (1 - u); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; for (let r = 1; r <= 2; r++) { x.beginPath(); x.arc(W / 2, H / 2, ring * r, 0, TAU); x.stroke(); } }
    l.sort((a, b) => b[1].ad - a[1].ad).forEach(([a, q]) => { x.globalAlpha = p.a * q.o; if (x.globalAlpha < .01) return; icon(x, a, q.x, q.y, q.s, .52); if (t < 1) { x.globalAlpha *= 1 - t; txt(x, a.n, q.x, q.y + 44, px(400, 11.5), '#E7E9F0', { a: 'center', max: 84 }); } if (u > .5 && q.ad < .5) { x.globalAlpha = p.a * (u - .5) * 2 * (1 - q.ad * 2); txt(x, a.n, W / 2, H / 2 + 118, px(500, 20), '#E7E9F0', { a: 'center' }); } }); x.restore();
  }
  /* ---------- settings ---------- */
  function lookArt(x, L, X, Y, w, h) {
    const th = T[L.m], fg = L.m === 'Light' ? '#1B1E29' : '#F2F3F8', ic = (i) => L.tint === 1 ? rgba(L.a, 1 - (i % 3) * .14) : L.tint === 2 ? rgba(fg, .9 - (i % 3) * .16) : ['#FF6B6B', '#3A86FF', '#FFB703', '#06D6A0'][i % 4]; x.save(); x.translate(X, Y); x.beginPath(); x.roundRect(0, 0, w, h, 16); x.clip();
    if (L.w[1]) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, L.w[0]); g.addColorStop(1, L.w[1]); x.fillStyle = g; } else x.fillStyle = L.w[0]; x.fillRect(0, 0, w, h);
    if (L.calm === 'dots') { x.fillStyle = rgba(L.a, .5); for (let k = 0; k < 9; k++) for (const c of [.04, .96]) { x.beginPath(); x.arc(w * c, h * (.1 + k * .1), 1.2, 0, TAU); x.fill(); } } if (L.calm === 'bottom') { const g = x.createLinearGradient(0, h * .55, 0, h); g.addColorStop(0, rgba(L.a, 0)); g.addColorStop(1, rgba(L.a, .35)); x.fillStyle = g; x.fillRect(0, 0, w, h); } if (L.calm === 'corner') for (const [a, b] of [[0, 0], [w, h]]) { const g = x.createRadialGradient(a, b, 0, a, b, w * .5); g.addColorStop(0, rgba(L.a, .35)); g.addColorStop(1, rgba(L.a, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    txt(x, '12:30', 11, 18, px(500, 11, L.f), fg); x.fillStyle = L.a; x.beginPath(); x.roundRect(w * .07, h * .38, w * .2, h * .045, 2); x.fill(); const e = h * .15, gx = (w - 4 * e) / 5, box = (a, b, s) => { x.beginPath(); x.roundRect(a, b, s, s, s / 2 * L.r); x.fill(); };
    for (let i = 0; i < 4; i++) { const a = gx + i * (e + gx); if (L.plate) { x.fillStyle = rgba(fg, .16); box(a - e * .16, h * .5 - e * .16, e * 1.32); } x.fillStyle = ic(i); box(a, h * .5, e); } x.beginPath(); x.roundRect(w * .08, h * .74, w * .84, h * .2, h * .08); if (L.dock === 1) { x.strokeStyle = rgba(fg, .3); x.lineWidth = .8; x.stroke(); } else { x.fillStyle = rgba(fg, L.dock ? .24 : .16); x.fill(); } const de = h * .104, dg = (w * .84 - 4 * de) / 5; for (let i = 0; i < 4; i++) { x.fillStyle = ic(i); box(w * .08 + dg + i * (de + dg), h * .788, de); } x.restore();
  }
  const TABS = ['HOME', 'LOOK', 'APPS', 'RADAR', 'SIDE PANEL', 'SYSTEM'], CARD = [100, 64, 14]; me.lookCard = (i) => [16 + (i % 3) * (CARD[0] + CARD[2]), 388 + Math.floor(i / 3) * 102, CARD[0], CARD[1]];
  function settings(x, S) {
    const s = S.set; if (s.a <= .003) return; const L = LOOKS[S.look], t = T[L.m], f = L.f, tab = s.tab; x.save(); x.globalAlpha = s.a; x.translate(0, (s.y || 0) * (H + 4)); x.fillStyle = t.page; x.fillRect(0, 0, W, H); txt(x, 'SETTINGS', W / 2, INS + 90, px(500, 34, f), t.bright, { a: 'center', ls: .6 });
    x.fillStyle = t.surf; x.beginPath(); x.roundRect(16, INS + 128, W - 32, 48, 24); x.fill(); glyph(x, 'Search', 42, INS + 152, 20, t.dim); txt(x, 'Search settings', 62, INS + 157.6, px(400, 16, f), t.dim);
    /* tabs, with the line that slides under them */
    x.font = px(500, 13, f); const ws = TABS.map((n) => x.measureText(n).width + n.length * .5), pad = Math.max(3, (W - 20 - ws.reduce((a, b) => a + b, 0)) / 12), xs = []; let X = 10; const ty = INS + 212; let over = 1; const tot = ws.reduce((a, b) => a + b, 0) + pad * 12 + 20; if (tot > W) over = W / tot; ws.forEach((w, i) => { xs.push(X + pad * over); const q = clamp(1 - Math.abs(tab - i)); txt(x, TABS[i], X + pad * over, ty, px(500, 13 * over, f), mix(t.dim, t.bright, q), { ls: .5 * over }); X += (w + pad * 2) * over; });
    const i0 = Math.floor(tab), fr = tab - i0, i1 = Math.min(5, i0 + 1); x.fillStyle = L.a; x.fillRect(lerp(xs[i0], xs[i1], fr), ty + 11, lerp(ws[i0], ws[i1], fr) * over, 2);
    x.beginPath(); x.rect(0, ty + 18, W, H); x.clip(); const line = (y) => { x.fillStyle = t.hair; x.fillRect(24, y, W - 48, 1); }, head = (n, note, y) => { txt(x, n, 24, y, px(500, 14, f), t.dim); if (note) txt(x, note, 24, y + 24, px(400, 13, f), t.dim, { max: W - 48 }); }, sw = (y, on) => { x.fillStyle = on ? L.a : t.track; x.beginPath(); x.roundRect(W - 24 - 44, y - 12, 44, 24, 12); x.fill(); x.fillStyle = on && L.m !== 'Light' ? '#0A0B10' : '#fff'; x.beginPath(); x.arc(W - 24 - (on ? 12 : 32), y, 9, 0, TAU); x.fill(); }, row = (n, v, y) => { txt(x, n, 24, y + 34, px(400, 17, f), t.bright, { max: typeof v === 'string' ? 200 : 260 }); if (typeof v === 'string') txt(x, v, W - 24, y + 34, px(400, 15, f), t.dim, { a: 'right' }); else sw(y + 28, v); };
    x.save(); x.translate(-tab * W, 0); head('Glance', 'The calm first screen; your pages follow it.', ty + 52); [['Calm home screen (Glance)', true], ['Clock style', 'Big digital'], ['Clock size', 'Large'], ['Show date under the clock', false], ['Show music', true], ['Surface indicator', true]].forEach(([n, v], i) => { const y = ty + 88 + i * 57; row(n, v, y); if (i < 5) line(y + 57); }); x.restore();
    x.save(); x.translate((1 - tab) * W, 0); head('Theme', 'A look never replaces your own wallpaper picture.', ty + 52); RAIL.forEach((n, i) => { const l = LOOKS.findIndex((q) => q.id === n), [cx, cy, w, h] = me.lookCard(i); lookArt(x, LOOKS[l], cx, cy - 58, w, h); const on = l === S.look; if (on) { x.strokeStyle = L.a; x.lineWidth = 2; x.beginPath(); x.roundRect(cx - 3, cy - 61, w + 6, h + 6, 19); x.stroke(); x.fillStyle = L.a; x.beginPath(); x.arc(cx + w - 13, cy - 45, 9, 0, TAU); x.fill(); glyph(x, 'Check', cx + w - 13, cy - 45, 12, L.m === 'Light' ? '#fff' : '#0A0B10', 3); } txt(x, n, cx + w / 2, cy + 24, px(on ? 600 : 400, 13, f), on ? t.bright : t.ink, { a: 'center' }); });
    { const y = 540; row('Light / dark', L.m === 'Light' ? 'Light' : L.m === 'Amoled' ? 'Black' : 'Dark', y); line(y + 57); txt(x, 'Accent', 24, y + 91, px(400, 17, f), t.bright); x.fillStyle = L.a; x.beginPath(); x.arc(W - 36, y + 85, 12, 0, TAU); x.fill(); line(y + 114); row('Icon shape', ['', 'Circle', 'Rounded', 'Rounded', 'Square', 'Squircle', 'Circle'][S.look + 1], y + 114); line(y + 171); } x.restore(); x.restore();
  }
  /* ---------- the phone as a trackpad ---------- */
  function pad(x, S) {
    const p = S.pad; if (p.a <= .003) return; const t = T.Dark; x.save(); x.globalAlpha = p.a; x.fillStyle = t.page; x.fillRect(0, 0, W, H); txt(x, 'Controlling the desktop surface', 16, INS + 32, px(400, 14), t.ink); x.fillStyle = t.surf; x.beginPath(); x.roundRect(16, INS + 48, W - 32, 480, 20); x.fill(); txt(x, 'Trackpad', W / 2, INS + 292, px(400, 16), t.dim, { a: 'center' });
    if (p.dot) { x.fillStyle = rgba(ACC, .28); x.beginPath(); x.arc(p.dot[0], p.dot[1], 24, 0, TAU); x.fill(); } const kb = [['Esc', 'Tab', '⌫', '↵'], ['←', '↑', '↓', '→']]; kb.forEach((r, j) => r.forEach((l, i) => { x.fillStyle = '#1C202B'; x.beginPath(); x.roundRect(16 + i * 84, INS + 540 + j * 56, 76, 46, 12); x.fill(); txt(x, l, 54 + i * 84, INS + 568 + j * 56, px(400, 16), t.bright, { a: 'center' }); })); txt(x, 'Type here', 16, INS + 672, px(400, 12), t.dim); x.fillStyle = '#1C202B'; x.beginPath(); x.roundRect(16, INS + 682, W - 32, 50, 12); x.fill(); x.restore();
  }

  me.draw = function (x, S) {
    if (U.want !== undefined) { const d = U.want - U.rot; U.rot += d * .16; if (Math.abs(d) < .2) { U.rot = U.want; U.want = undefined; } } S.fly = S.m1 > 0 && S.m1 < 1 ? Object.fromEntries(ROWS.map((r) => [A[r.app].id, 1])) : {};
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (S.m1 < 1 && S.radar.a > 0) radar(x, S); comms(x, S); unroll(x, S); if (S.m1 >= 1 || S.arc.open > 0 || S.glance.a > 0) { if (S.m2 > 0) { const v = S.glance; if (v.a > 0) glance(x, S); } wheel(x, S); curl(x, S); } pages(x, S); settings(x, S); pad(x, S); x.globalAlpha = 1;
  };
  /** Everything that can be pressed now, in dp. */
  me.targets = function (S) {
    const o = []; const add = (id, label, x, y, w, h, tab = 0, more) => { if (x + w > 4 && x < W - 4 && y + h > 4 && y < H - 4) o.push({ id, label, x, y, w, h, tab, ...more }); };
    if (S.act === 'radar') { if (S.radar.q) add('clear', 'Clear', 300, INS + 10, 48, 48); [null, 'Web', 'Actions', 'Apps', 'Contacts', 'Files'].forEach((c, i) => { const d = i - U.wheel, [, cy] = me.radarCentre(S); if (Math.abs(d) < 1.6) add('scope:' + (c || ''), c === 'Web' ? 'The web' : c || 'Everything', W / 2 - 4, cy + d * 34 - 17, 130, 34, -1); }); [...tiles.values()].filter((t) => t.on).forEach((t) => { if (res.blank && S.radar.inn < .9 && t.g > 1) return; const [X, Y] = live(t, S); add('tile:' + t.v.id, t.v.k === 'app' ? 'Launch ' + t.v.n : t.v.n, X - 32, Y - 30, 64, 72, t.rank < 8 ? 0 : -1); }); }
    else if (S.act === 'comms') me.rows(S).forEach((r) => { if (r.pres < .9) return; const k = S.cs; add('row:' + r.r.id, `${r.r.head}, ${r.r.sub}. ${r.u.open > .5 ? 'Close' : 'Actions'}`, 0, r.y, W - 26, 70 * k); if (r.u.open > .8) { add('chip:' + r.r.id, r.r.msg ? 'Reply' : 'Open', 86 * k, r.y + 62 * k, 74 * k, 44 * k); add('mark:' + r.r.id, 'Mark as read or unread', 166 * k, r.y + 62 * k, 120 * k, 44 * k); } if (r.u.reply > .8) { add('send:' + r.r.id, 'Send', W - 24 - 72 * k, r.y + 106 * k, 60 * k, 44 * k); } });
    else if (S.act === 'arc') { slots(S, 1).forEach((s) => { if (s.a > .9) add('app:' + s.app.id, 'Launch ' + s.app.n, s.x - 24, s.y - 24, 48, 48, s.g === focused(LAY, me.rot(S)) ? 0 : -1); }); }
    else if (S.act === 'set' && S.set.tab > .9) RAIL.forEach((n, i) => { const [x, y, w, h] = me.lookCard(i); add('look:' + LOOKS.findIndex((l) => l.id === n), n, x, y - 62, w, h + 30); });
    return o;
  };
  me.find = (id) => { const t = tiles.get(id); return t; }; me.live = live; me.C = [CX, CY];
  return me;
}
export const blank = () => ({ t: 0, sweep: 0, look: 0, cs: 1.1, rs: 1.3, typed: 0, act: 'radar', radar: { a: 1, inn: 1, q: '', trav: 0, own: false }, m1: 0, comms: { arr: 0, sort: 0, reply: 0, swipe: 0 }, m2: 0, arc: { p: 0, open: 0 }, glance: { a: 0, lvl: 4, clock: 0, corners: 0 }, set: { a: 0, tab: 0 }, pages: { a: 0, m: 0, at: 0 }, pad: { a: 0 }, launchId: null, launchHide: 0, fly: {}, clock: '17:49' });
