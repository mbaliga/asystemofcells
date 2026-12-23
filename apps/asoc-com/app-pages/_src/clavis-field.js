/* The Cosmos of Clavis, drawn straight on this page.
   Positions, colours, sizes, heights, light wave and projection are the app's own
   (reference-prototype/template.html: buildCosmos, renderFieldView, renderExploreView);
   what is new here is a camera that can go anywhere and words that can leave their places. */
import { clamp, lerp, sm } from './lib.js';

export const LO = 'es fr it de nl ja ko zh ar'.split(' ');
export const NAME = { es: 'Spanish', fr: 'French', it: 'Italian', de: 'German', nl: 'Dutch', ja: 'Japanese', ko: 'Korean', zh: 'Chinese', ar: 'Arabic', en: 'English', la: 'Latin' };
export const COL = { es: '#FF7043', fr: '#B388FF', it: '#5FD97F', de: '#64B0FF', nl: '#FFC642', ja: '#FF5F9E', ko: '#2FDFCE', zh: '#CE7BFF', ar: '#4FC3F7', en: '#EDEEF2', la: '#B6B8BF' };
const FAM_OF = [0, 0, 0, 1, 1, 2, 2, 2, 3], FAM_A = [Math.PI * .25, Math.PI * .75, Math.PI * 1.25, Math.PI * 1.75];
export const FAM_LABEL = ['Romance', 'Germanic', 'China, Japan, Korea', 'Semitic'], FAM_COL = ['#FF8A5C', '#7FB6FF', '#FF6FB0', '#4FC3F7'];
const OFF = [-.24, 0, .24, -.14, .14, -.24, 0, .24, 0];
/* where this learner stands: the level from which each language's words count as known */
const THR = [4.1, 4.3, 4.4, 4.5, 4.7, 4.9, 5, 5, 5.2];
const DUST = ['#4A4B52', '#4A4B52', '#FF7043', '#B388FF', '#5FD97F', '#64B0FF', '#FFC642', '#FF5F9E', '#2FDFCE', '#CE7BFF', '#4FC3F7', '#E8D45A'];
export const PAPER = '#15161A', GROUND = '#1B1C21', INK = '#EDEEF2', SOFT = '#B6B8BF', RING = '#C9CBD2', BOR = '#C9A96A', KIN = '#98A3C6';
const GREY = [52, 53, 60], CREST = [237, 238, 242];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
export const terrain = (x, z) => .07 * Math.sin(1.5 * x + .85 * z) + .05 * Math.sin(2.3 * z - 1.1 * x) + .028 * Math.sin(3.7 * x + 2.9 * z);
export const HOLD = .5;                                              // the app's H: how high a word you hold fully stands

const CJK = { ja: '"CV JP","Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif', ko: '"CV KR","Apple SD Gothic Neo","Noto Sans CJK KR","Noto Sans KR",sans-serif', zh: '"CV SC","PingFang SC","Noto Sans CJK SC","Noto Sans SC",sans-serif', ar: '"CV AR","Geeza Pro","Noto Naskh Arabic","Noto Sans Arabic",sans-serif' };
export const fontOf = (l, big) => CJK[l] ? '400 100px ' + CJK[l] : big ? '400 100px "Rozha One",Georgia,serif' : '500 100px Hind,system-ui,sans-serif';

/* ---------- the words ---------- */
export function readWords(raw) {
  const O = raw.o.split('|'), EN = raw.e.split('|'), W = [], base = [], by = new Map();
  LO.forEach((l, li) => {
    base.push(W.length);
    for (const row of raw.w[l].split('\n')) {
      const f = row.split('|'), up = f[0][0] === '^' && f[0].length > 1, lm = up ? f[0].slice(1) : f[0], z = parseInt(f[1] || '0', 36) / 100, t = f[2] || '';
      let a = FAM_A[FAM_OF[li]] + OFF[li] + (hash(l + lm) - .5) * .58, r = .62 + (hash(lm + l) - .5) * .55;
      if (t === 'i') r -= .16;
      if (t.length === 2) {
        const m = +t[1];
        if (m !== FAM_OF[li]) { let d = FAM_A[m] - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a += d * .42; r = .85 + (hash(lm) - .5) * .12; } else r += .1;
      }
      const x = r * Math.cos(a), zz = r * Math.sin(a), u = z - THR[li], h = u >= 0 ? clamp(.36 + .26 * u + (hash(lm + l + 'h') - .5) * .62, .08, 1) : u > -.7 && hash(l + 'h' + lm) > .55 ? .22 * hash(lm) : 0;
      const w = { i: W.length, l, li, lm, name: lm === 'caffé' ? 'caffè' : up ? lm[0].toUpperCase() + lm.slice(1) : lm, z, t, o: f[3] ? O[parseInt(f[3], 36)] : '', k: f[4] || '', x, zz, h, d: r,
        y0: terrain(x, zz) * .6 + (hash(lm + 'y') - .5) * .05 + .035 * Math.sin(hash(lm + l + 's') * 6.28), sz: clamp(.85 + (z - 2) * .5, .7, 3.2), ell: .55 + hash(lm) * .45, rot: hash(l + lm + 'r') * Math.PI };
      W.push(w); by.set(l + ':' + lm, w);
    }
  });
  const kin = (w) => w.kin || (w.kin = w.k ? w.k.split('.').map((s) => { const b = s.endsWith('B'); if (b) s = s.slice(0, -1); return s[0] === 'e' ? { en: EN[parseInt(s.slice(1), 36)], b } : { w: W[base[+s[0]] + parseInt(s.slice(1), 36)], b }; }) : []);
  /* the app's Explore set: the 1,250 words nearest your path */
  const map = W.map((w) => [w.z + (w.k || w.o || w.t ? 3 : 0) + (w.h > 0 ? 2 : 0), w]).sort((a, b) => b[0] - a[0]).slice(0, 1250).map((q) => q[1]);
  map.forEach((w) => { w.map = clamp(5 + (w.z - 1.5) * 1.6 + w.h * 9, 5, 19) / 2 / 300; });
  /* the crowd in the flight: words with some body to them, in no order */
  const amb = map.filter((w) => w.z < 5.75 && w.h > .2 && (w.li > 4 ? w.name.length > 1 : w.name.length > 3)).sort((a, b) => hash(a.lm + a.l) - hash(b.lm + b.l));
  const seen = new Set(amb); return { W, by, kin, map, amb, names: [...amb, ...map.filter((w) => !seen.has(w))], get: (s) => by.get(s) };
}

/* ---------- a soft contour round each family's lit words ---------- */
const area = (L) => Math.abs(L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export function contours(map) {
  return [0, 1, 2, 3].map((f) => {
    const m = map.filter((w) => FAM_OF[w.li] === f && w.h > .03).slice(0, 60), n = 72, s = 2.4 / n, g = new Float32Array((n + 1) * (n + 1)), q = .1;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { let v = 0; const x = -1.2 + i * s, z = -1.2 + j * s; for (const w of m) { const d = ((w.x - x) ** 2 + (w.zz - z) ** 2) / (q * q); if (d < 9) v += Math.exp(-d); } g[j * (n + 1) + i] = v; }
    const iso = .34, E = new Map(), key = (a, b) => a * 1e5 + b, P = (i, j, a, b) => { const v0 = g[j * (n + 1) + i], v1 = g[b * (n + 1) + a], t = (iso - v0) / (v1 - v0 || 1e-9); return [-1.2 + (i + (a - i) * t) * s, -1.2 + (j + (b - j) * t) * s]; };
    const seg = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], on = c.map(([a, b]) => g[b * (n + 1) + a] > iso), cr = [];
      for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (on[k] !== on[(k + 1) % 4]) { const [u, v] = a[0] + a[1] * (n + 1) < b[0] + b[1] * (n + 1) ? [a, b] : [b, a]; cr.push({ id: key(u[0] + u[1] * (n + 1), v[0] + v[1] * (n + 1)), p: P(u[0], u[1], v[0], v[1]) }); } }
      for (let k = 0; k + 1 < cr.length; k += 2) seg.push([cr[k], cr[k + 1]]);
    }
    seg.forEach((sg) => sg.forEach((e, k) => { (E.get(e.id) || E.set(e.id, []).get(e.id)).push([sg, k]); }));
    const used = new Set(), loops = [];
    for (const s0 of seg) { if (used.has(s0)) continue; const L = []; let cur = s0, end = 1; for (;;) { used.add(cur); L.push(cur[end].p); const nx = (E.get(cur[end].id) || []).find(([o]) => !used.has(o)); if (!nx) break; cur = nx[0]; end = 1 - nx[1]; }
      if (area(L) > .06) { let Q = L; for (let r = 0; r < 2; r++) Q = Q.flatMap((p, i) => { const b = Q[(i + 1) % Q.length]; return [[p[0] * .75 + b[0] * .25, p[1] * .75 + b[1] * .25], [p[0] * .25 + b[0] * .75, p[1] * .25 + b[1] * .75]]; }); loops.push(Q); } }
    let cx = 0, cz = 0; m.forEach((w) => { cx += w.x / m.length; cz += w.zz / m.length; });
    const g0 = Math.hypot(cx, cz) || 1, ux = cx / g0, uz = cz / g0, far = Math.max(.6, ...loops.flat().filter((p) => (p[0] * ux + p[1] * uz) / Math.hypot(...p) > .97).map((p) => Math.hypot(...p))); return { loops, cx: ux * (far + .09), cz: uz * (far + .09) };
  });
}

/* ---------- the drawing ---------- */
export function makeField(canvas, D, opt = {}) {
  const x = canvas.getContext('2d', { alpha: false }), { W, map } = D, N = W.length;
  let CW = 0, CH = 0, dpr = 1;
  /* dust: the field runs past the horizon */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const M = opt.dust || 7200, du = { x: new Float32Array(M), z: new Float32Array(M), y: new Float32Array(M), d: new Float32Array(M), al: new Float32Array(M), s: new Float32Array(M), c: new Uint8Array(M) };
  for (let i = 0; i < M; i++) { const a = rnd() * Math.PI * 2, r = 3.8 * Math.sqrt(rnd()); du.x[i] = r * Math.cos(a); du.z[i] = r * Math.sin(a); du.d[i] = r; du.y[i] = terrain(du.x[i], du.z[i]); du.c[i] = 9 + Math.floor(rnd() * 12); du.al[i] = .22 + rnd() * .4; du.s[i] = .5 + Math.pow(rnd(), 2.2) * 1.7; }
  /* colours: 21 hues x (6 steps out of the grey + the crest of the wave) */
  const HUE = [...LO.map((l) => COL[l]), ...DUST].map(rgb), LUT = [];
  HUE.forEach((c) => { for (let e = 0; e < 7; e++) { const q = e === 6 ? CREST : c, k = e === 6 ? .8 : e / 5; LUT.push(`rgb(${GREY.map((g, j) => Math.round(g + (q[j] - g) * k)).join(',')})`); } });
  const AL = 14, NB = LUT.length * AL, cnt = new Int32Array(NB + 1), T = N + M;
  const px = new Float32Array(T), py = new Float32Array(T), ps = new Float32Array(T), pr = new Float32Array(T), pb = new Int32Array(T), ord = new Int32Array(T);
  const sx = new Float32Array(N), sy = new Float32Array(N), sc = new Float32Array(N), la = new Float32Array(N);
  /* where words step aside for other words */
  const GW = 96; let GH = 96, cell = 4, gr = new Float32Array(1);
  const wide = new Map();
  const width = (font, s) => { const k = font + s; let v = wide.get(k); if (v === undefined) { x.font = font; v = x.measureText(s).width / 100; wide.set(k, v); } return v; };
  const F = {
    W, x, sx, sy, sc, width, forget() { wide.clear(); },
    size() { const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(F.q ? 1.5 : opt.dpr || 2, devicePixelRatio || 1); if (w === CW && h === CH && d === dpr) return false; CW = w; CH = h; dpr = d; canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d)); cell = CW / GW; GH = Math.ceil(CH / cell) + 1; gr = new Float32Array(GW * GH); F.w = w; F.h = h; return true; },
    w: 0, h: 0, q: 0, moving: false
  };
  let c = {};
  F.camera = (v) => {
    const cp = Math.cos(v.ph), sp = Math.sin(v.ph), ct = Math.cos(v.th), st = Math.sin(v.th);
    c = { ex: v.tx + v.r * cp * ct, ey: v.ty + v.r * sp, ez: v.tz + v.r * cp * st, fx: -cp * ct, fy: -sp, fz: -cp * st, rx: st, rz: -ct, ux: -sp * ct, uy: cp, uz: -sp * st, F: v.S, cx: v.cx, cy: v.cy };
    return c;
  };
  F.proj = (X, Y, Z) => { const dx = X - c.ex, dy = Y - c.ey, dz = Z - c.ez, zc = dx * c.fx + dy * c.fy + dz * c.fz; if (zc < .05) return null; return { x: c.cx + (dx * c.rx + dz * c.rz) / zc * c.F, y: c.cy - (dx * c.ux + dy * c.uy + dz * c.uz) / zc * c.F, zc, k: c.F / zc }; };
  /** the point under a screen position on the floor of the field */
  F.floor = (X, Y) => { const a = (X - c.cx) / c.F, b = (c.cy - Y) / c.F, dx = c.fx + a * c.rx + b * c.ux, dy = c.fy + b * c.uy, dz = c.fz + a * c.rz + b * c.uz; const t = -c.ey / (dy || -1e-6); return [c.ex + dx * t, c.ez + dz * t]; };

  F.draw = (v, o) => {
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; F.moving = false;
    const lit = v.lit || null, w = CW, h = CH;
    x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
    const bg = x.createRadialGradient(v.cx, v.cy, Math.min(w, h) * .12, v.cx, v.cy, Math.max(w, h) * .72); bg.addColorStop(0, GROUND); bg.addColorStop(1, PAPER); x.fillStyle = bg; x.fillRect(0, 0, w, h);
    F.camera(v);
    if (o.fam) { gr.fill(1); }
    /* room for the words that matter */
    gr.fill(1); for (const q of o.clear || []) hush(q);
    if (o.fam) families(v, o);
    /* everything to screen */
    const front = Math.pow(v.wave, 2.6) * 4.6 * 1.12, still = v.wave >= 1, mul = c.F * .0017, flat = v.flat, up = 1 - flat; let n = 0;
    cnt.fill(0);
    const put = (X, Y, s, al, hue, d, rot) => {
      let e = 5; if (!still) { const q = (front - d) / .34, cr = Math.exp(-q * q), f = clamp((front - d) / .7), li = 1 - Math.pow(1 - f, 3); e = cr > .4 ? 6 : Math.round(li * 5); al = al * (.45 + .55 * li) + cr * .4; s *= .45 + .55 * li; }
      const gx = (X / cell) | 0, gy = (Y / cell) | 0; if (X >= 0 && Y >= 0 && gx < GW && gy < GH) al *= gr[gy * GW + gx];
      const q = Math.round(al * v.dim * AL); if (q < 1) return; const b = (hue * 7 + e) * AL + Math.min(q, AL) - 1; px[n] = X; py[n] = Y; ps[n] = s; pr[n] = rot; pb[n++] = b; cnt[b + 1]++;
    };
    const { ex, ey, ez, fx, fy, fz, rx, rz, ux, uy, uz } = c, cx = c.cx, cy = c.cy, FF = c.F, da = v.dust * (1 - flat * .9);
    if (da > .02) for (let i = 0; i < M; i += 1 + F.q) {
      const dx = du.x[i] - ex, dy = du.y[i] * up - ey, dz = du.z[i] - ez, zc = dx * fx + dy * fy + dz * fz; if (zc < .16) continue;
      const X = cx + (dx * rx + dz * rz) / zc * FF; if (X < -4 || X > w + 4) continue; const Y = cy - (dx * ux + dy * uy + dz * uz) / zc * FF; if (Y < -4 || Y > h + 4) continue;
      put(X, Y, clamp(du.s[i] * mul / zc * 2.4, .5, 2.4), (.3 + (du.al[i] - .3)) * (1 - clamp((zc - .5) / 4.6, 0, .72)) * da * clamp((zc - .16) / .2), du.c[i], du.d[i], 0);
    }
    const lift = HOLD * v.rise * up;
    for (let i = 0; i < N; i++) {
      const p = W[i]; if (F.q > 1 && p.h === 0 && i & 1 && !p.map) { sx[i] = -9e3; sc[i] = 0; continue; } const yy = p.y0 * up + p.h * lift, dx = p.x - ex, dy = yy - ey, dz = p.zz - ez, zc = dx * fx + dy * fy + dz * fz; if (zc < .1) { sx[i] = -9e3; continue; }
      let X = cx + (dx * rx + dz * rz) / zc * FF, Y = cy - (dx * ux + dy * uy + dz * uz) / zc * FF, m = 1;
      if (o.lens) { const ax = X - o.lens.x, ay = Y - o.lens.y, r = Math.hypot(ax, ay), R = o.lens.r; if (r < R) { const k = o.lens.d, q = (k + 1) / (k * r / R + 1); if (o.lens.fish) { X = o.lens.x + ax * q; Y = o.lens.y + ay * q; m = 1.15 + .25 * (1 - r / R); } } }
      sx[i] = X; sy[i] = Y; if (X < -8 || X > w + 8 || Y < -8 || Y > h + 8) { sc[i] = 0; continue; }
      let s = clamp(p.sz * mul / zc * 2.3 * (.8 + .5 * p.h), .6, 3.7), al = (.38 + .62 * Math.pow(Math.min(1, p.h * v.rise), 1.15)) * (1 - clamp((zc - .5) / 4.6, 0, .72)) * clamp((zc - .1) / .22);
      if (flat > .001) { if (p.map) { s = lerp(s, clamp(p.map * FF / zc * m * .42, 1.2, 9), flat); al = lerp(al, .3 + .5 * Math.max(p.h, .24), flat); } else { al *= 1 - flat * .9; s = lerp(s, 1, flat); } }
      if (lit) al *= lit[p.li]; if (p.glow) al = Math.max(al, p.glow);
      sc[i] = s; if (al > .03) put(X, Y, s, Math.max(al, lit ? 0 : .12 * (1 - flat)), p.li, p.d, p.rot);
    }
    /* one brush per colour and strength */
    for (let b = 0; b < NB; b++) cnt[b + 1] += cnt[b];
    const at = cnt.slice(); for (let i = 0; i < n; i++) ord[at[pb[i]]++] = i;
    for (let b = 0; b < NB; b++) {
      const a = cnt[b], z = cnt[b + 1]; if (a === z) continue; x.fillStyle = LUT[(b / AL) | 0]; x.globalAlpha = (b % AL + 1) / AL; let path = false;
      for (let j = a; j < z; j++) { const i = ord[j], s = ps[i], X = px[i], Y = py[i]; if (s < 1.3 || (F.q > 1 && s < 2.6 && flat < .5)) { const q = Math.max(s < 1.3 ? s : s * 1.7, .9); x.fillRect(X - q / 2, Y - q / 2, q, q); } else { if (!path) { x.beginPath(); path = true; } if (s < 2.1 || flat > .5) { x.moveTo(X + s, Y); x.arc(X, Y, s, 0, 6.2832); } else { const p = pr[i]; x.moveTo(X + s * Math.cos(p), Y + s * Math.sin(p)); x.ellipse(X, Y, s, s * .74, p, 0, 6.2832); } } }
      if (path) x.fill();
    }
    x.globalAlpha = 1;
    if (o.under) o.under(x);
    if (v.lab > .02) labels(v, o); else if (F.any) { la.fill(0); F.any = false; }
    if (o.over) o.over(x);
    x.globalAlpha = 1;
  };
  function hush(q) {
    const hx = Math.max(8, q.w / 2), hy = Math.max(8, q.h / 2), X = q.x + q.w / 2, Y = q.y + q.h / 2, a = clamp(((X - hx * 1.5) / cell) | 0, 0, GW - 1), b = clamp(((X + hx * 1.5) / cell) | 0, 0, GW - 1), e = clamp(((Y - hy * 1.5) / cell) | 0, 0, GH - 1), f = clamp(((Y + hy * 1.5) / cell) | 0, 0, GH - 1), s = q.s;
    for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const u = ((i + .5) * cell - X) / hx, t = ((j + .5) * cell - Y) / hy, d = u * u * u * u + t * t * t * t, m = 1 - s * (1 - sm(.75, 3.2, d)), k = j * GW + i; if (m < gr[k]) gr[k] = m; }
  }
  const quiet = (X, Y) => { const i = (X / cell) | 0, j = (Y / cell) | 0; return i < 0 || j < 0 || i >= GW || j >= GH ? 1 : gr[j * GW + i]; };
  /* names, biggest first, each only where there is room for it */
  function labels(v, o) {
    const got = [], max = v.ln || 80, tgt = labels.t || (labels.t = new Uint8Array(N)), hold = o.keep || []; tgt.fill(0); F.any = true; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const R = v.r, flat = v.flat, inL = (i) => { if (!o.lens) return true; return Math.hypot(sx[i] - o.lens.x, sy[i] - o.lens.y) < o.lens.r * .98; };
    const tryIt = (p) => {
      const i = p.i, X = sx[i], Y = sy[i]; if (sc[i] <= 0 || X < 4 || Y < 58 || X > CW - 4 || Y > CH - 6 || !inL(i)) return; if (v.lit && v.lit[p.li] < .6) return;
      const pr = F.proj(p.x, p.y0 * (1 - flat) + p.h * HOLD * v.rise * (1 - flat), p.zz); if (!pr) return; const q = o.only ? (CW < 700 ? 15 : 18) : clamp((v.lp || (flat > .5 ? 14 : 15)) * R / pr.zc, 11, 26) * (o.lens && o.lens.fish ? 1.15 : 1); if (flat < .5 && !o.keep && pr.zc > R * 1.4) return;
      const wd = width(fontOf(p.l), p.name) * q, hh = q * 1.12, y = Y + lerp(sc[i] + q * .95, q * .3, flat), a = X - wd / 2 - 3, b = X + wd / 2 + 3, t = y - q * .85, u = t + hh; if (a < 6 || b > CW - 6 || quiet(X, y - q * .3) < .7 || quiet(a, y) < .7 || quiet(b, y) < .7) return;
      for (const g of got) if (a < g[1] && b > g[0] && t < g[3] && u > g[2]) return; got.push([a, b, t, u, i, q, y]); tgt[i] = 1; F.lq[i] = q;
    };
    for (const p of hold) if (!tgt[p.i]) tryIt(p); const src = o.only ? [] : flat > .5 || o.keep ? D.names : D.amb; for (const p of src) if (la[p.i] > .3 && got.length < max && !tgt[p.i]) tryIt(p); for (const p of src) { if (got.length >= max) break; if (!tgt[p.i]) tryIt(p); }
    const list = hold.length ? [...new Set([...hold, ...map])] : map;
    for (const p of list) {
      const i = p.i, t = tgt[i]; if (la[i] < .01 && !t) continue; const was = la[i]; la[i] += (t - was) * (o.snap ? 1 : .2); if (Math.abs(t - la[i]) > .02) F.moving = true; else la[i] = t; if (la[i] < .02 || sx[i] < -8e3) continue;
      const q = F.lq[i], y = sy[i] + lerp(sc[i] + q * .95, q * .3, flat); x.font = fontOf(p.l); x.globalAlpha = la[i] * v.lab * (p.h > 0 ? .95 : .72) * quiet(sx[i], y); x.fillStyle = o.only ? COL[p.l] : p.h > 0 ? '#EDEEF2' : SOFT; const k = dpr * q / 100; x.setTransform(k, 0, 0, k, dpr * sx[i], dpr * y); if (flat > .3 || o.only) { x.strokeStyle = PAPER; x.lineWidth = 34; x.lineJoin = 'round'; x.strokeText(p.name, 0, 0); } x.fillText(p.name, 0, 0);
    }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); F.boxes = got;
  }
  F.lq = new Float32Array(N).fill(13);
  function families(v, o) {
    x.lineJoin = 'round'; const spots = [];
    o.hull.forEach((H, f) => {
      const a = o.fam[f]; if (a < .01) return; x.beginPath();
      for (const L of H.loops) { L.forEach((p, i) => { const q = F.proj(p[0], 0, p[1]); if (!q) return; if (i) x.lineTo(q.x, q.y); else x.moveTo(q.x, q.y); }); x.closePath(); }
      x.fillStyle = FAM_COL[f]; x.globalAlpha = .07 * a * v.dim; x.fill(); x.strokeStyle = FAM_COL[f]; x.globalAlpha = .6 * a * v.dim; x.lineWidth = 1.3; x.stroke();
      if (o.famNames) { const q = F.proj(H.cx, 0, H.cz); if (q) spots.push([f, q, a]); }
    });
    for (const [f, q, a] of spots) { x.font = '600 100px Hind,system-ui,sans-serif'; const s = o.famNames, wd = width(x.font, FAM_LABEL[f]) * s; const X = clamp(q.x, wd / 2 + 10, CW - wd / 2 - 10); if (a > .3) hush({ x: X - wd / 2 - 6, y: clamp(q.y, 74, CH - 14) - s, w: wd + 12, h: s * 1.4, s: .9 }); x.globalAlpha = a; x.fillStyle = FAM_COL[f]; x.textAlign = 'center'; const k = dpr * s / 100; x.setTransform(k, 0, 0, k, dpr * X, dpr * clamp(q.y, 74, CH - 14)); x.fillText(FAM_LABEL[f], 0, 0); x.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
  /** nearest speck to a finger: the app's own rule */
  F.nearest = (X, Y, rad, only) => { let best = null, bs = 1e9; for (const p of only || W) { const i = p.i; if (sx[i] < -8e3 || sc[i] <= 0) continue; const d = Math.hypot(sx[i] - X, sy[i] - Y); if (d > rad) continue; const s = d - p.h * 9 - Math.min(p.z, 6) * 1.2 - (la[i] > .5 ? 10 : 0); if (s < bs) { bs = s; best = p; } } return best; };
  F.named = (p) => la[p.i] > .5;
  F.hitLabel = (X, Y) => { for (const b of F.boxes || []) if (X > b[0] - 6 && X < b[1] + 6 && Y > b[2] - 8 && Y < b[3] + 8 && la[b[4]] > .4) return W[b[4]]; return null; };
  F.dpr = () => dpr;
  return F;
}
