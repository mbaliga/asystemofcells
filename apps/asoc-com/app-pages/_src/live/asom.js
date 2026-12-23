import { loop, RM } from './gl3.js';
import { POLICIES, CHEAPEST_ORDER, CooldownRegistry, LatencyTracker, Router, handleChat } from './asom-core.js';
import { CATALOGUE as CAT, LLAMA } from './asom-catalogue.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), PI = Math.PI;
const VI = '#8E7BFF', CY = '#35E0FF', INK = (a) => `rgba(236,232,228,${a})`;
const cv = $('canvas'), x = cv.getContext('2d'), scene = $('.scene'), echo = $('.echo'), foot = $('.foot'), pane = $('.pane'), nav = $('nav'), B = document.body;

/* ---- glyphs: AsomTokens.StateGlyph, drawn so that no phone swaps in its own pictures ---- */
const SH = { on: '<circle cx="8" cy="8" r="7"/>', off: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/>', half: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 1a7 7 0 0 0 0 14z"/>', fail: '<path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>', warn: '<path d="M8 1l7 13H1zM8 6v4M8 12v.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>', rec: '<circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="8" r="3"/>', cloud: '<path d="M8 1.5l7 13H1z"/>', local: '<path d="M2 2h12v12H2z"/>' };
const G = (k) => `<svg class="g" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${SH[k]}</svg>`;
const KEY = '<svg viewBox="0 0 28 28" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="14" r="5.4" stroke="#35E0FF" stroke-width="2.8"/><path d="M15 14h9.5M20.5 14v4.4M24.5 14v3" stroke="#35E0FF" stroke-width="2.8"/></svg>', HOLE = '<svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="6" stroke="#A79AFF" stroke-width="2" stroke-dasharray="3 3.3"/></svg>';

/* ---- sample phone: which apps are paired, which keys are stored, how fast each upstream has been ---- */
const APPS = [
  { pkg: 'com.asoc.ping', label: 'Ping', cert: '5c1e90b7a24d3f68', ask: 'Draft a short reply. The export button does nothing after the update.', out: 58, noTrain: false },
  { pkg: 'xyz.mdhv.fonebru', label: 'Fonebrew', cert: 'b30f7741ce82d95a', ask: 'Why does this Gradle task fail? Explain it in two lines.', out: 92 },
  { pkg: 'xyz.mdhv.asom.sample', label: 'asom sample client', cert: '09ad6be3f1572c4e', ask: 'Say hello from the AI hotspot!', out: 21 },
].map((a, i) => ({ ...a, status: 'paired', token: 't' + i, live: 'on' }));
const MS = { openrouter: 280, groq: 180, 'trainy-ai': 700, anthropic: 900 };       // sample upstream speed, ms to the first byte
const LOCAL_MODEL = 'qwen3-1.7b';                                                   // the catalogue's starterFor "phone"
const S = { policy: 'auto', noTrain: false, net: true, running: true, engine: false, loaded: false, boot: false, verbose: false, keys: new Set(['openrouter', 'groq', 'trainy-ai', 'anthropic']), down: new Set(), rows: [], tab: 'Ledger', open: false, act: 'idle', consent: null, echo: null, busy: 0, id: 0 };
const P = CAT.providers.map((p) => { const [, n, note] = p.displayName.match(/^(.*?)(?: \((.*)\))?$/); return { ...p, name: n, note }; }), provOf = (id) => P.findIndex((p) => p.id === id);
let skew = 0; const clock = () => Date.now() + skew;
const cooldowns = CooldownRegistry({ clock }), latency = LatencyTracker(); latency.preload(MS);
const hasKey = (id) => S.keys.has(id);
const router = Router({ catalogue: CAT, hasKey, latency, cooldowns, hasLocalEngine: () => S.engine, localModels: () => S.engine ? [LOCAL_MODEL] : [] });
const validate = (t) => { const a = APPS.find((a) => a.token === t); return !a ? {} : a.status === 'revoked' ? { revoked: true } : a.status === 'paired' ? { pkg: a.pkg } : {}; };
const deps = { router, latency, cooldowns, hasKey, clock, validate };

/* cost is shown as a place in the catalogue's own price order, never as money */
const PRICES = P.flatMap((p) => p.models.map((m) => ({ provider: p, modelId: m }))).sort(CHEAPEST_ORDER);
const costPlace = (pid, m) => PRICES.findIndex((c) => c.provider.id === pid && c.modelId === m) + 1;
const bars = (n) => `<span class="bars" role="img" aria-label="cost ${n} of ${PRICES.length}">${PRICES.map((_, i) => `<u class="${i < n ? 'f' : ''}"></u>`).join('')}</span>`;
/* Router's own laws, from its KDoc */
const LAW = { auto: 'cheapest within the fastest latency band', cheapest: 'lowest blended price first', fastest: 'lowest latency first', 'best-reasoning': 'best catalogue rank first', 'local-only': 'on this device or not at all' };

/* ---- why each provider stands where it does, asked of the real router ---- */
function look() {
  let plan = [], err = null; try { plan = router.plan({ model: S.policy, noTrain: S.noTrain }); } catch (e) { err = e; }
  const seen = []; plan.forEach((c) => { if (!c.isLocal && !seen.some((s) => s.provider.id === c.provider.id)) seen.push(c); });
  return { plan, err, local: !!plan[0]?.isLocal, prov: P.map((p) => {
    const i = seen.findIndex((c) => c.provider.id === p.id); if (i >= 0) return { n: i + 1, model: seen[i].modelId };
    const until = cooldowns.coolingUntil(p.id), cool = until ? Math.max(1, Math.ceil((until - clock()) / 1000)) : 0;
    if (S.policy === 'local-only') return { why: 'idle', cool };
    return !p.programmaticAllowed ? { why: 'prog' } : !hasKey(p.id) ? { why: 'key', cool } : S.noTrain && p.trainsOnData ? { why: 'train', cool } : { why: 'cool', cool };
  }) };
}

/* ---- the picture's measurements ---- */
let W = 0, H = 0, D = 1, L = {}, now = look(), T = {}, F = [], calm = 0;
const N = 144, mem = { d: new Float32Array(N), v: new Float32Array(N) };
function measure() {
  W = innerWidth; H = innerHeight; const wide = W >= 900, dock = W >= 1240, nar = !wide;
  B.classList.toggle('wide', wide); B.classList.toggle('nar', nar); B.classList.toggle('float', !dock);
  const pw = dock ? clamp(W * .285, 350, 430) : W; pane.style.width = dock ? pw + 'px' : ''; pane.style.bottom = dock ? '64px' : ''; nav.style.cssText = dock ? `position:absolute;right:0;bottom:0;width:${pw}px` : '';
  const l = clamp(W * .05, 20, 84), sw = dock ? W - pw - 28 : W - (wide ? 20 : 0); foot.style.maxWidth = wide ? sw - l + 'px' : ''; B.classList.toggle('slim', sw - l < 812);
  const fh = foot.offsetHeight || (nar && W < 640 ? 88 : 44), hs = H - fh - (dock ? 10 : wide ? 62 : 56) - (nar ? 62 : 0);
  if (wide) {
    const px = sw - 172, cr = px - 84, cx = l + 22 + (cr - l - 22) * .56, R = Math.min(118, hs * .205, (cr - l) * .2), cy = hs * .44;
    L = { wide, dock, l, sw, hs, C: { x: cx, y: cy }, R, cell: { cx: cr * .36, cy: hs * .475, rx: cr * .64, ry: hs * .47 }, eng: { x: cx - 8, y: hs * .775 }, app: APPS.map((_, i) => ({ x: l + 22, y: hs * (.1 + i * .19) })), prov: P.map((_, i) => ({ x: px, y: hs * (.1 + i * .185) })), ka: P.map((_, i) => (i - 2) * 29 * PI / 180), echoB: H - hs * .915 };
  } else {
    const sy = hs / 396, k = W / 390, R = 74 * clamp(Math.min(sy, k), .88, 1.35);
    L = { wide, dock, l, sw, hs, C: { x: 214 * k, y: 182 * sy }, R, cell: { cx: W / 2, cy: 130 * sy, rx: W * .585, ry: 158 * sy }, eng: { x: 52 * k, y: 142 * sy }, app: [51, 156, 289].map((v) => ({ x: v * k, y: 46 * sy })), prov: [52, 133, 194, 268, 346].map((v) => ({ x: v * k, y: 318 * sy })), ka: P.map((_, i) => (158 - 34 * i) * PI / 180), echoT: hs };
  }
  L.key = L.ka.map((a) => ({ x: L.C.x + Math.cos(a) * L.R, y: L.C.y + Math.sin(a) * L.R }));
  D = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(sw * D); cv.height = Math.round((nar ? hs + 10 : H) * D); cv.style.width = sw + 'px'; cv.style.height = (nar ? hs + 10 : H) + 'px';
  threads(); place(); calm = 0;
}
const rad = (a) => { const { rx, ry } = L.cell, n = 2.6; return Math.pow(Math.pow(Math.abs(Math.cos(a) / rx), n) + Math.pow(Math.abs(Math.sin(a) / ry), n), -1 / n) * (1 + .012 * Math.sin(3 * a + 1.1) + .009 * Math.sin(5 * a + .4)); };
const memAt = (a) => { const f = ((a / (2 * PI) + 1) % 1) * N, i = Math.floor(f) % N, j = (i + 1) % N; return mix(mem.d[i], mem.d[j], f - Math.floor(f)); };
const inside = (p) => { const dx = p.x - L.cell.cx, dy = p.y - L.cell.cy, a = Math.atan2(dy, dx); return Math.hypot(dx, dy) < rad(a); };
const poke = (p, f) => { if (RM.matches) return; const a = Math.atan2(p.y - L.cell.cy, p.x - L.cell.cx), c = ((a / (2 * PI) + 1) % 1) * N; for (let k = -7; k <= 7; k++) mem.v[(Math.round(c) + k + N) % N] += f * Math.exp(-k * k / 9); calm = 0; };

/* ---- threads: a soft line between two places that can be pulled in, cut, or plucked ---- */
function threads() {
  const C = L.C, R = L.R, old = T, t = {}, mk = (id, a, b, c, d) => { const o = old[id]; t[id] = { a, b, c, d, s: o?.s || 0, v: o?.v || 0, e: o ? o.e : 1, cut: o?.cut || 0 }; };
  L.app.forEach((p, i) => { const q = Math.atan2(p.y - C.y, p.x - C.x), e = { x: C.x + Math.cos(q) * R, y: C.y + Math.sin(q) * R }, r = 19;
    if (L.wide) mk('a' + i, { x: p.x + r, y: p.y }, e, { x: mix(p.x, C.x - R, .5), y: p.y }, { x: e.x + Math.cos(q) * 46, y: e.y + Math.sin(q) * 46 });
    else mk('a' + i, { x: p.x, y: p.y + r }, e, { x: p.x, y: p.y + r + 14 }, { x: e.x + Math.cos(q) * 16, y: e.y + Math.sin(q) * 16 }); });
  L.prov.forEach((p, i) => { const k = L.key[i], a = L.ka[i], o = { x: k.x + Math.cos(a) * 17, y: k.y + Math.sin(a) * 17 };
    if (L.wide) mk('p' + i, o, { x: p.x - 19, y: p.y }, { x: o.x + Math.cos(a) * 34, y: o.y + Math.sin(a) * 26 }, { x: mix(o.x, p.x, .58), y: p.y });
    else mk('p' + i, o, { x: p.x, y: p.y - 19 }, { x: o.x + Math.cos(a) * 16, y: o.y + Math.sin(a) * 20 }, { x: p.x, y: mix(o.y, p.y, .45) }); });
  const q = Math.atan2(L.eng.y - C.y, L.eng.x - C.x), a = { x: C.x + Math.cos(q) * R, y: C.y + Math.sin(q) * R }, b = { x: L.eng.x - Math.cos(q) * 19, y: L.eng.y - Math.sin(q) * 19 }; mk('e', a, b, { x: mix(a.x, b.x, .3), y: mix(a.y, b.y, .3) }, { x: mix(a.x, b.x, .7), y: mix(a.y, b.y, .7) });
  T = t; Object.values(T).forEach((h) => { h.tc = 1; for (let u = 0; u <= 1; u += .02) if (!inside(base(h, u))) { h.tc = u; break; } });
}
const base = (h, u) => { const w = 1 - u, A = w * w * w, B1 = 3 * w * w * u, C1 = 3 * w * u * u, D1 = u * u * u; return { x: A * h.a.x + B1 * h.c.x + C1 * h.d.x + D1 * h.b.x, y: A * h.a.y + B1 * h.c.y + C1 * h.d.y + D1 * h.b.y }; };
const on = (h, u) => { const p = base(h, u); if (!h.s && !h.cut) return p; const dx = h.b.x - h.a.x, dy = h.b.y - h.a.y, l = Math.hypot(dx, dy) || 1, k = h.s * Math.sin(PI * u); return { x: p.x - dy / l * k, y: p.y + dx / l * k + (h.cut && u > h.tc ? h.cut * 46 * Math.pow((u - h.tc) / (1 - h.tc + .001), 2) : 0) }; };
const stroke = (h, u0, u1, col, w) => { if (u1 <= u0) return; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); const n = Math.max(3, Math.ceil((u1 - u0) * 30)); for (let i = 0; i <= n; i++) { const p = on(h, mix(u0, u1, i / n)); i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); } x.stroke(); };
const leave = (h) => Math.atan2(h.b.y - L.C.y, h.b.x - L.C.x);
/* along the inside of the daemon's rim, past the keys, to the right one */
const rim = (a0, a1) => { let d = a1 - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return (u) => { const a = a0 + d * u, r = L.R - 20 * Math.sin(PI * u); return { x: L.C.x + Math.cos(a) * r, y: L.C.y + Math.sin(a) * r }; }; };
const chain = (...ps) => { const len = ps.map((f) => { let l = 0, p = f(0); for (let i = 1; i <= 10; i++) { const q = f(i / 10); l += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return l; }), sum = len.reduce((a, b) => a + b, 0) || 1; return (u) => { let d = clamp(u) * sum; for (let i = 0; i < ps.length; i++) { if (d <= len[i] || i === ps.length - 1) return ps[i](clamp(d / (len[i] || 1))); d -= len[i]; } }; };
const fwd = (id) => (u) => on(T[id], u), rev = (id) => (u) => on(T[id], 1 - u);

/* ---- one request, walked beside the real handler ---- */
const still = () => RM.matches;
const fly = (path, dur, o = {}) => new Promise((ok) => { calm = 0; if (still()) { o.at?.forEach(([, f]) => f()); return ok({}); } F.push({ path, dur, t: 0, n: 1, gap: 0, r: 5, col: (p) => inside(p) ? CY : VI, ...o, ok }); });
const pause = (s) => new Promise((ok) => { if (still()) return ok(); F.push({ dur: s, t: 0, ok }); });
const act = (t) => { S.act = t; core(); };
async function send(i) {
  const a = APPS[i]; if (S.busy >= 4) return;
  if (a.status === 'none' || a.status === 'pending') { a.status = 'pending'; S.consent = i; if (!L.dock) { S.open = true; S.tab = S.tab || 'Hotspot'; } sceneText(); paint(); return; }
  S.busy++; const wasNoTrain = S.noTrain, model = S.policy, appA = leave(T['a' + i]);
  try {
    if (!S.running) { await fly(fwd('a' + i), .34); await fly(rev('a' + i), .34, { bad: 1 }); S.echo = { stop: 1 }; say(); return; }
    act('serving a request…'); await fly(fwd('a' + i), .42); T['a' + i].v += 60;
    const g = handleChat(deps, { token: a.token, noTrain: wasNoTrain, body: { model, messages: [{ role: 'user', content: a.ask }], stream: true } });
    let r = g.next(), at = appA;
    while (!r.done) {
      const e = r.value; let back;
      if (e.at === 'row') { ledger(e.record); fresh(); }
      else if (e.at === 'commit') { if (e.error) await fly(chain(rim(at, appA), rev('a' + i)), .55, { bad: 1 }); S.echo = { ...e, app: a.label }; say(); }
      else if (e.at === 'plan') await pause(.12);
      else if (e.at === 'attempt') { back = await attempt(e.candidate, at, e.heuristicIn, a); at = L.ka[provOf(e.candidate.provider.id)]; }
      else if (e.at === 'local') { const q = Math.atan2(L.eng.y - L.C.y, L.eng.x - L.C.x); await fly(chain(rim(at, q), fwd('e')), .5); await pause(S.loaded ? .25 : .7); back = { ms: S.loaded ? 340 : 2350 }; S.loaded = true; }
      else if (e.at === 'stream') back = await reply(e.candidate, i, appA, a, e.candidate.isLocal);
      r = g.next(back);
    }
  } finally { S.busy--; if (!S.busy) act('idle'); fresh(); paint(); }
}
async function attempt(c, from, hin, a) {
  const id = c.provider.id, i = provOf(id), h = T['p' + i], ms = Math.round((MS[id] || 400) * (.93 + Math.random() * .14)), key = $(`.key[data-i="${i}"]`);
  await fly(rim(from, L.ka[i]), .3); key?.classList.add('use'); setTimeout(() => key?.classList.remove('use'), 320);
  const go = .3 + ms / 1500;
  if (!S.net) { await fly((u) => on(h, h.tc * .97 * (u < .6 ? ease(u / .6) : 1 - (u - .6) / .4 * .9)), .42, { ring: 1, at: [[.6, () => poke(on(h, h.tc), 90)]] }); return { error: 599, retryable: true, ms: 9 + Math.round(Math.random() * 14) }; }
  await fly((u) => on(h, u * (S.down.has(id) ? .97 : 1)), go, { ring: 1, at: [[h.tc, () => poke(on(h, h.tc), 150)]] });
  if (S.down.has(id)) { await fly((u) => on(h, 1 - u), .34, { bad: 1, at: [[1 - h.tc, () => poke(on(h, h.tc), -90)]] }); return { error: 503, retryable: true, ms }; }
  return { ms, usage: 0, hin };
}
async function reply(c, i, appA, a, local) {
  const out = Math.round(a.out * (.85 + Math.random() * .3)), pi = local ? -1 : provOf(c.provider.id), id = local ? 'e' : 'p' + pi, h = T[id], n = clamp(Math.round(out / 7), 3, 13), q = local ? Math.atan2(L.eng.y - L.C.y, L.eng.x - L.C.x) : L.ka[pi];
  if (!local) act(`streaming via ${c.provider.id}…`); const dur = .9 + n * .085; let last = 0;
  const r = await fly(chain(rev(id), rim(q, appA), rev('a' + i)), dur, { n, gap: .055, r: 2.9, tick: (f) => { if (!local && !S.net && f.t < .55) return { cut: 1 }; const k = Math.floor(f.t * 9); if (k !== last) { last = k; T['a' + i].v += 16; if (!local) poke(on(h, h.tc), 26); } }, at: [] });
  if (r.cut) { poke(on(h, h.tc), 120); return { cut: 1, outChars: Math.round(out * 1.4), ms: 300 }; }
  APPS[i].glow = 1; return { usage: { promptTokens: estimate(a) + 9, completionTokens: out }, outChars: out * 4, ms: Math.round(out * (local ? 62 : 11)) };
}
const estimate = (a) => Math.max(1, Math.trunc(a.ask.length / 4));
const ledger = (r) => { S.rows.unshift({ ...r, id: ++S.id }); S.rows.length = Math.min(S.rows.length, 60); if (!S.quiet) { S.new = S.id; if (S.tab === 'Ledger' && S.consent == null) paint(); } };
function fresh() { now = look(); if (!S.quiet) sceneText(); calm = 0; }

/* ---- words on the picture ---- */
function build() {
  scene.innerHTML = `<p class="at where w1">this device</p><p class="at where w2">cloud</p>` + APPS.map((a, i) => `<button class="at app" data-send="${i}"></button>`).join('') + '<div class="at core"></div>' + P.map((p, i) => `<button class="at key" data-key="${p.id}" data-i="${i}"></button>`).join('') + '<button class="at eng" data-eng="1"></button>' + P.map((p, i) => `<button class="at prov" data-prov="${p.id}" data-i="${i}"></button>`).join('');
  foot.innerHTML = `<div role="group" aria-label="model">${['auto', 'cheapest', 'fastest', 'local-only', 'best-reasoning'].map((p) => `<button data-policy="${p}"></button>`).join('')}</div><div><button data-train="1"></button><button data-net="1"></button></div>`;
  footText(); sceneText(); core();
}
const set = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
function footText() {
  $$('[data-policy]').forEach((b) => { const o = b.dataset.policy === S.policy; b.setAttribute('aria-pressed', o); set(b, G(o ? 'on' : 'off') + b.dataset.policy); });
  const t = $('[data-train]'), n = $('[data-net]'); t.setAttribute('aria-pressed', S.noTrain); set(t, G(S.noTrain ? 'on' : 'off') + '<span class="x">X-Asom-</span>No-Train'); n.setAttribute('aria-pressed', S.net); n.classList.toggle('no', !S.net); set(n, G(S.net ? 'on' : 'fail') + 'Network');
}
function sceneText() {
  APPS.forEach((a, i) => set($(`[data-send="${i}"]`), `<i></i><span>${a.label}${a.status === 'paired' ? '' : `<small class="vi">${a.status === 'revoked' ? G('fail') + 'revoked' : a.status === 'pending' ? G('half') + 'pending' : G('off') + 'not paired'}</small>`}</span>`));
  P.forEach((p, i) => {
    const s = now.prov[i], dn = S.down.has(p.id), b = $(`[data-prov="${p.id}"]`), k = $(`[data-key="${p.id}"]`), has = S.keys.has(p.id), e = latency.ewma(p.id), nar = !L.wide; let l1 = '', l2 = '';
    if (s.n) { l1 = `<span class="mod dim">${s.model}</span>`; const ms = e === undefined ? '' : `<span class="dim">${Math.round(e)}<span class="u"> ms</span></span>`, c = bars(costPlace(p.id, s.model)); l2 = S.policy === 'fastest' ? ms : S.policy === 'best-reasoning' ? `<span class="dim">rank ${router.rank(s.model)}</span>` : S.policy === 'auto' && !nar ? c + ms : c; }
    else l1 = `<span class="vi">${{ prog: nar ? 'never routes' : p.note, key: 'no key', train: p.note, cool: 'cooling', idle: s.cool ? 'cooling' : '' }[s.why] || ''}</span>`;
    if (dn) l2 = '<span class="vi">not answering</span>';
    b.classList.toggle('one', s.n === 1 && !dn); set(b, `<i>${s.n || s.cool || ''}</i><span><b>${p.name}</b>${l1}${l2 ? `<span class="m">${l2}</span>` : ''}</span>`); b.setAttribute('aria-pressed', dn); b.setAttribute('aria-label', `${p.name}${s.n ? `, choice ${s.n}` : s.cool ? `, cooling ${s.cool} s` : ''}. ${dn ? 'Let it answer' : 'Stop it answering'}`);
    k.classList.toggle('has', has); set(k, has ? KEY : HOLE); k.setAttribute('aria-label', has ? `${p.name}: key stored. Delete` : `${p.name}: no key. Save`);
  });
  set($('.eng'), `<i></i><span>${S.engine ? LOCAL_MODEL : 'No local engine in this build'}</span>`); $('.eng').setAttribute('aria-pressed', S.engine); $('.eng').setAttribute('aria-label', S.engine ? `llama.cpp engine ready, ${LOCAL_MODEL}` : 'No local engine in this build. Use the build that has one');
}
function core() {
  B.classList.toggle('off', !S.running);
  set($('.core'), S.running ? `<p class="cy">${G('on')}daemon running</p><p class="dim">${S.act}</p><p class="law">${LAW[S.policy]}</p>` : `<p class="vi">${G('off')}daemon stopped</p><button class="b f" data-run="1">Start</button>`);
}
function say() {
  const e = S.echo; let h = '';
  if (!e) h = L.wide ? '' : `<p class="dim">${LAW[S.policy]}</p>`;
  else if (e.stop) h = '<p class="vi in">The daemon is stopped; start it to answer on 127.0.0.1:11435.</p>';
  else { const x1 = `<span>HTTP ${e.status}</span><span>X-Asom-Egress: <span class="${e.headers['X-Asom-Egress'] === 'cloud' ? 'vi' : 'cy'}">${e.headers['X-Asom-Egress']}</span></span>`, by = e.headers['X-Asom-Served-By']; h = `<p class="h in">${x1}</p>` + (by ? `<p class="in">X-Asom-Served-By: ${by}</p>` : '') + (e.error ? `${L.wide ? `<p class="vi in">${G('fail')}${e.error.code}</p>` : ''}<p class="in ${L.wide ? 'dim' : 'vi'}">${L.wide ? '' : G('fail')}${e.error.message}</p>` : ''); }
  if (!S.quiet) echo.innerHTML = h;
}
function place() {
  const put = (s, p, dx = 0, dy = 0) => { const el = typeof s === 'string' ? $(s) : s; el.style.left = Math.round(p.x + dx) + 'px'; el.style.top = Math.round(p.y + dy) + 'px'; };
  L.app.forEach((p, i) => { const el = $(`[data-send="${i}"]`); if (L.wide) put(el, p, -22, -22); else { el.style.left = Math.round(p.x) + 'px'; el.style.top = 'auto'; el.style.bottom = Math.round(H - p.y - 22) + 'px'; } if (L.wide) el.style.bottom = ''; });
  L.key.forEach((p, i) => { const el = $(`.key[data-i="${i}"]`); put(el, p); el.style.setProperty('--a', Math.round(L.ka[i] * 180 / PI) + 'deg'); });
  L.prov.forEach((p, i) => { const el = $(`.prov[data-i="${i}"]`); put(el, p, 0, 0); el.style.width = L.wide ? '' : Math.round(clamp(W * .21, 62, 150)) + 'px'; });
  put('.eng', L.eng); put('.core', L.C); $('.core').style.width = 2 * (L.R - (L.wide ? 30 : 21)) + 'px';
  const w1 = $('.w1'), w2 = $('.w2'); w2.hidden = !L.wide; if (L.wide) { put(w1, { x: L.C.x, y: 16 }); w1.style.translate = '-50% 0'; put(w2, L.prov[0], -9, -L.prov[0].y + 8); } else { put(w1, { x: W - 20, y: 112 * L.hs / 396 }); w1.style.translate = '-100% 0'; }
  echo.style.top = L.wide ? '' : Math.round(L.echoT) + 'px'; echo.style.bottom = L.wide ? Math.round(L.echoB) + 'px' : ''; echo.style.width = L.wide ? Math.round(Math.min(312, L.eng.x - 30 - L.l)) + 'px' : '';
}

/* ---- the app's own screens: StatusScreen, LedgerScreen, HotspotScreen, KeysScreen, PairingActivity ---- */
const two = (n) => String(n).padStart(2, '0'), time = (ts) => { const d = new Date(ts); return `${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
const row = (r) => { const c = r.egress === 'cloud', by = r.servedProvider ? `${r.servedProvider}/${r.servedModel}` : '—'; return `<article class="card${r.id === S.new ? ' new' : ''}"><div class="t"><span class="${c ? 'vi' : 'cy'}">${G(c ? 'cloud' : 'local')}${r.egress}</span><time>${time(r.ts)}</time></div><p class="w">${r.callerPkg} → ${r.requestedModel}</p><p>served by ${by} · HTTP ${r.status} · ${r.latencyMs}ms</p><p class="dim">tokens ${r.tokensIn ?? '?'}→${r.tokensOut ?? '?'} · cost ${r.costEst == null ? 'n/a' : `${bars(costPlace(r.servedProvider, r.servedModel))} (${r.costBasis})`} · ${r.bytesOut}B out</p></article>`; };
const info = (a, b) => `<div class="info"><span class="dim">${a}</span><span>${b}</span></div>`, sw = (k, on, t, sub) => `<button class="sw" role="switch" aria-checked="${on}" data-sw="${k}"><span>${t}<em>${sub}</em></span><s></s></button>`;
const VIEW = {
  Ledger: () => `<p class="count">${S.rows.length} recent routes</p>` + S.rows.map(row).join(''),
  Status: () => `<div class="gap"><p class="st ${S.running ? 'cy' : 'vi'}">${S.running ? G('on') + 'daemon running' : G('off') + 'daemon stopped'}</p>${S.running ? `<p class="dim">${S.act}</p>` : ''}<div class="bs"><button class="b f" data-run="1" ${S.running ? 'disabled' : ''}>Start</button><button class="b o" data-run="0" ${S.running ? '' : 'disabled'}>Stop</button></div>${info('Use my devices', G('off') + 'off')}${info('Endpoint', 'http://127.0.0.1:11435')}${info('Version', '0.1.0')}${info('Catalogue version', CAT.version)}${S.engine ? info('Local engine', `llama.cpp ${LLAMA} · backend CPU`) + info('Installed models', LOCAL_MODEL) + info('Loaded model', S.loaded ? LOCAL_MODEL : 'none') : info('Local engine', 'No local engine in this build (local-only returns 501)')}${sw('boot', S.boot, 'Start on boot', 'Default OFF — nothing runs unless you start it')}${sw('verbose', S.verbose, S.verbose ? G('rec') + 'Verbose ledger mode — recording' : 'Verbose ledger mode', 'Default OFF. Stores request bodies and non-streamed response bodies on this device only, capped at 16 KB each and purged after 24h. Streamed responses record metadata only — they are never buffered. Never exported, never uploaded.')}</div>`,
  Hotspot: () => { const l = APPS.map((a, i) => [a, i]).filter(([a]) => a.status !== 'none'); return l.length ? l.map(([a, i]) => `<article class="card"><div class="t"><h2>${a.label}</h2><span class="${a.status === 'paired' ? 'cy' : 'vi'}">${G(a.status === 'paired' ? 'on' : a.status === 'revoked' ? 'fail' : 'half')}${a.status}</span></div><p>${a.pkg}</p><p class="dim">cert ${a.cert}…</p><div class="bs">${a.status === 'paired' ? `<button class="b o" data-revoke="${i}">Revoke</button>` : ''}<button class="b o" data-remove="${i}">Remove</button></div></article>`).join('') : '<p class="dim">No paired apps yet. Apps join via the AI-hotspot pairing flow.</p>'; },
  Keys: () => P.map((p) => { const k = S.keys.has(p.id); return `<article class="card"><div class="t"><h2>${p.displayName}</h2><span class="${k ? 'cy' : 'vi'}" style="white-space:nowrap">${G(k ? 'on' : 'off')}${k ? 'key stored' : 'no key'}</span></div>${p.trainsOnData ? `<p class="vi">${G('warn')}trains on your data</p>` : ''}${k ? '' : '<div class="field" aria-hidden="true">••••••••••••••••</div>'}<div class="bs">${k ? `<button class="b o" data-key="${p.id}">Delete</button>` : `<button class="b f" data-key="${p.id}">Save</button>`}</div></article>`; }).join(''),
};
const consent = (i) => { const a = APPS[i], c = (a.cert + a.cert).slice(0, 20).match(/../g).join(':').toUpperCase(); return `<div class="gap"><p class="dim">An app is asking to use this device's asom daemon. Its identity below was verified from the system binder — not self-reported.</p><article class="card"><h2>${a.label}</h2><p>${a.pkg}</p><p class="dim">cert ${c}…</p><div class="bs"><button class="b f" data-pair="${i}" data-ok="1">Approve</button><button class="b o" data-pair="${i}" data-ok="0">Deny</button></div></article><div><button class="b o" data-later="1">Decide later</button></div></div>`; };
function paint() {
  if (S.quiet) return; const f = document.activeElement, k = f && pane.contains(f) && f.closest('.body') ? [...f.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${a.value}"]`).join('') : '', old = $('.body', pane), y = old && pane._t === S.tab ? old.scrollTop : 0, c = S.consent != null; pane._t = S.tab;
  pane.innerHTML = `<h1>${c ? 'AI hotspot — pairing request' : S.tab}<button class="b o x" data-close="1">Close</button></h1><div class="body" tabindex="-1">${c ? consent(S.consent) : VIEW[S.tab]()}</div>`; S.new = 0;
  if (y) $('.body', pane).scrollTop = y; if (k) $('.body ' + k, pane)?.focus({ preventScroll: true });
  B.classList.toggle('open', S.open); scene.inert = foot.inert = S.open && !L.dock; set(nav, ['Status', 'Ledger', 'Hotspot', 'Keys'].map((t) => { const o = t === S.tab && !c && (L.dock || S.open); return `<button data-tab="${t}" ${o ? 'aria-current="page"' : ''}>${G(o ? 'on' : 'off')}<span>${t}</span></button>`; }).join(''));
}

/* ---- fingers ---- */
const change = () => { now = look(); footText(); sceneText(); core(); calm = 0; };
B.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.send) { S.touched = 1; send(+d.send); }
  else if (d.policy) { S.policy = d.policy; if (!S.busy) { S.echo = L.wide ? S.echo : null; say(); } change(); }
  else if (d.train) { S.noTrain = !S.noTrain; change(); }
  else if (d.net) { S.net = !S.net; for (let k = 0; k < N; k++) mem.v[k] += RM.matches ? 0 : S.net ? 40 : -40; change(); }
  else if (d.key) { S.keys.has(d.key) ? S.keys.delete(d.key) : S.keys.add(d.key); change(); paint(); }
  else if (d.prov) { S.down.has(d.prov) ? S.down.delete(d.prov) : S.down.add(d.prov); T['p' + d.i].v += 120; change(); }
  else if (d.eng) { S.engine = !S.engine; S.loaded = false; change(); paint(); }
  else if (d.run) { S.running = d.run === '1'; if (!S.running) S.act = 'idle'; change(); paint(); }
  else if (d.sw) { S[d.sw] = !S[d.sw]; paint(); }
  else if (d.revoke) { APPS[d.revoke].status = 'revoked'; change(); paint(); }
  else if (d.remove) { APPS[d.remove].status = 'none'; APPS[d.remove].token = 'x'; if (S.consent === +d.remove) S.consent = null; change(); paint(); }
  else if (d.pair) { const a = APPS[d.pair]; a.status = d.ok === '1' ? 'paired' : 'none'; if (d.ok === '1') a.token = 't' + d.pair + '.' + ++S.id; S.consent = null; S.tab = 'Hotspot'; change(); paint(); }
  else if (d.later) { S.consent = null; S.tab = 'Hotspot'; paint(); }
  else if (d.tab) { S.consent = null; if (!L.dock) S.open = !(S.open && S.tab === d.tab); S.tab = d.tab; paint(); }
  else if (d.close) { S.open = false; S.consent = null; paint(); }
});
/* a thread answers a finger drawn across it, and the edge of the phone gives a little */
let pp = null; B.addEventListener('pointermove', (e) => {
  const p = { x: e.clientX, y: e.clientY }, q = pp; pp = p; if (!q || RM.matches || !L.C || p.x > L.sw || p.y > L.hs || (S.open && !L.dock)) return; const mx = clamp(p.x - q.x, -40, 40), my = clamp(p.y - q.y, -40, 40);
  Object.values(T).forEach((h) => { let m = 99; for (let u = .1; u < h.e; u += .07) { const o = on(h, u); m = Math.min(m, Math.hypot(o.x - p.x, o.y - p.y)); } if (m < 15) { const dx = h.b.x - h.a.x, dy = h.b.y - h.a.y, l = Math.hypot(dx, dy) || 1; h.v += (-dy * mx + dx * my) / l * 7; calm = 0; } });
  const a = Math.atan2(p.y - L.cell.cy, p.x - L.cell.cx), r = Math.hypot(p.x - L.cell.cx, p.y - L.cell.cy) - rad(a); if (Math.abs(r) < 26) poke(p, clamp(mx * Math.cos(a) + my * Math.sin(a), -14, 14) * 2.4);
}, { passive: true });
B.addEventListener('pointerleave', () => { pp = null; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.open && !L.dock) { S.open = false; S.consent = null; paint(); } });

/* ---- drawing ---- */
const disc = (p, r, fill, line, w = 2, dash) => { x.beginPath(); x.arc(p.x, p.y, r, 0, 2 * PI); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = w; if (dash) x.setLineDash(dash); x.stroke(); if (dash) x.setLineDash([]); } };
function edge() { x.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, r = rad(a) + mem.d[i % N]; const px = L.cell.cx + Math.cos(a) * r, py = L.cell.cy + Math.sin(a) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); }
const want = (i) => { const p = P[i], s = now.prov[i], h = T['p' + i]; return !S.running || !S.keys.has(p.id) ? 0 : s.cool ? h.tc * .72 : 1; };
let sec = 0; const peak = {};
function step(dt) {
  let live = F.length;
  for (let k = 0; k < 2; k++) { const h = dt / 2; for (let i = 0; i < N; i++) { const a = mem.d[(i + N - 1) % N], b = mem.d[(i + 1) % N]; mem.v[i] += ((a + b - 2 * mem.d[i]) * 900 - mem.d[i] * 90 - mem.v[i] * 5.5) * h; } for (let i = 0; i < N; i++) { mem.d[i] = clamp(mem.d[i] + mem.v[i] * h, -26, 26); live += Math.abs(mem.v[i]) > .6 || Math.abs(mem.d[i]) > .08 ? 1 : 0; } }
  Object.entries(T).forEach(([id, h]) => { h.v += (-h.s * 260 - h.v * 7) * dt; h.s = clamp(h.s + h.v * dt, -26, 26); const i = id[0] === 'p' ? +id.slice(1) : -1, e = i >= 0 ? want(i) : id === 'e' ? (S.engine && S.running ? 1 : 0) : S.running ? 1 : .55, c = i >= 0 && S.down.has(P[i].id) ? 1 : 0, q = RM.matches ? 1 : 1 - Math.exp(-dt * 9); if (Math.abs(h.e - e) > .002 || Math.abs(h.cut - c) > .002 || Math.abs(h.v) > .6 || Math.abs(h.s) > .08) live++; else { h.s = h.v = 0; } h.e += (e - h.e) * q; h.cut += (c - h.cut) * q; });
  APPS.forEach((a) => { if (a.glow > .01) { a.glow *= Math.exp(-dt * 3.4); live++; } });
  F.slice().forEach((f) => { const t0 = f.t; f.t += dt / f.dur; f.at?.forEach(([u, fn]) => { if (t0 < u && f.t >= u) fn(); }); const stop = f.tick?.(f); if (stop || f.t >= 1 + (f.n || 1) * (f.gap || 0) - (f.gap || 0)) { F.splice(F.indexOf(f), 1); f.ok(stop || {}); } });
  return live;
}
function draw() {
  x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'round'; x.lineJoin = 'round';
  edge(); x.fillStyle = '#141315'; x.fill(); x.strokeStyle = S.net ? INK(.3) : VI; x.lineWidth = S.net ? 1.6 : 2.6; x.stroke();
  const C = L.C, R = L.R, lead = now.prov.findIndex((s) => s.n === 1);
  APPS.forEach((a, i) => { const h = T['a' + i], ok = a.status === 'paired'; stroke(h, 0, ok ? h.e : .3, ok ? 'rgba(53,224,255,.42)' : INK(.3), 1.6); });
  P.forEach((p, i) => { const h = T['p' + i], s = now.prov[i], n = s.n, al = !n ? .16 : n === 1 ? 1 : .46 - n * .05, w = n === 1 ? 2.6 : 1.5, u = Math.min(h.e, 1 - h.cut * (1 - h.tc) * .42); stroke(h, 0, Math.min(u, h.tc), n ? `rgba(53,224,255,${n === 1 ? .85 : al})` : INK(.24), w); if (u > h.tc) stroke(h, h.tc, u, n ? `rgba(142,123,255,${S.net ? (n === 1 ? 1 : al + .16) : .22})` : INK(S.net ? .24 : .12), w); });
  { const h = T.e, l = now.local; stroke(h, 0, h.e, l ? CY : INK(.3), l ? 2.6 : 1.6); }
  /* the daemon, and the vault in its rim */
  x.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * PI, r = R * (1 + .011 * Math.sin(3 * a + .6) + .007 * Math.sin(4 * a)) + clamp(memAt(a) * .16, -3, 3); i ? x.lineTo(C.x + Math.cos(a) * r, C.y + Math.sin(a) * r) : x.moveTo(C.x + Math.cos(a) * r, C.y + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#212128'; x.fill();
  if (S.busy && S.running) { x.strokeStyle = 'rgba(53,224,255,.5)'; x.lineWidth = 1.6; x.stroke(); }
  L.key.forEach((k) => disc(k, 18, '#0A0809'));
  L.app.forEach((p, i) => { const a = APPS[i], ok = a.status === 'paired'; disc(p, 18, ok ? '#212128' : null, ok ? CY : VI, 2, ok ? null : [4, 5]); if (ok) disc(p, 6 + (a.glow || 0) * 6, CY); if (a.glow > .02) disc(p, 18 + (1 - a.glow) * 22, null, `rgba(53,224,255,${a.glow * .7})`, 2); });
  if (S.engine) { disc(L.eng, 18, now.local ? CY : '#212128', CY, 2); disc(L.eng, 5, now.local ? '#0A0809' : CY); } else disc(L.eng, 18, null, INK(.5), 1.8, [4, 5]);
  L.prov.forEach((p, i) => { const s = now.prov[i], id = P[i].id, dn = S.down.has(id), q = { x: p.x, y: p.y }; if (dn) disc(q, 18, null, '#A79AFF', 2, [4, 5]); else if (s.n === 1) disc(q, 18, S.net ? VI : '#6F62C4'); else if (s.n) disc(q, 18, null, S.net ? VI : 'rgba(142,123,255,.55)', 2); else if (!s.cool) disc(q, 10, null, INK(.4), 1.8);
    if (s.cool) { const u = cooldowns.coolingUntil(id) || 0; if (peak[id]?.u !== u) peak[id] = { u, len: u - clock() }; const left = clamp((u - clock()) / (peak[id].len || 1)); x.beginPath(); x.arc(q.x, q.y, 18, -PI / 2, -PI / 2 + left * 2 * PI); x.strokeStyle = '#A79AFF'; x.lineWidth = 3; x.stroke(); } });
  F.forEach((f) => { if (!f.path) return; for (let k = 0; k < f.n; k++) { const u = f.t - k * f.gap; if (u < 0 || u > 1) continue; const p = f.path(u), c = f.bad ? '#A79AFF' : f.col(p); if (f.n === 1) for (let j = 6; j > 0; j--) { const v = u - j * .022; if (v > 0) { const o = f.path(v); x.globalAlpha = .34 * (1 - j / 7); disc(o, f.r * (1 - j * .09), c); } } x.globalAlpha = 1; if (f.bad) { x.strokeStyle = c; x.lineWidth = 2.8; x.beginPath(); x.moveTo(p.x - 5, p.y - 5); x.lineTo(p.x + 5, p.y + 5); x.moveTo(p.x + 5, p.y - 5); x.lineTo(p.x - 5, p.y + 5); x.stroke(); } else { disc(p, f.r, c); if (f.ring) disc(p, f.r + 5, null, c, 1.8); } } });
}
function frame(dt) {
  if (!L.C) return; sec += dt; const cooling = now.prov.some((s) => s.cool); if (cooling && sec > .25) { sec = 0; now = look(); sceneText(); calm = 0; }
  const live = step(Math.min(dt, .034)); if (live) calm = 0; if (calm++ < 3) draw();
}

/* ---- a phone that has been in use: three earlier requests, run through the same handler ---- */
function past() {
  S.quiet = 1; const go = (min, i, model, noTrain) => { skew = -min * 60000 - 7300 * i; const a = APPS[i], g = handleChat(deps, { token: a.token, noTrain, body: { model, messages: [{ role: 'user', content: a.ask }], stream: true } }); let r = g.next(); while (!r.done) { const e = r.value; let b; if (e.at === 'row') ledger(e.record); else if (e.at === 'attempt') b = { ms: MS[e.candidate.provider.id] }; else if (e.at === 'stream') b = { usage: { promptTokens: estimate(a) + 9, completionTokens: a.out }, outChars: a.out * 4, ms: a.out * 11 }; r = g.next(b); } };
  go(41, 2, 'local-only'); go(17, 1, 'best-reasoning'); go(6, 0, 'cheapest', true); skew = 0; S.quiet = 0;
}
past(); now = look(); build(); measure(); fresh(); say(); paint();
addEventListener('resize', () => { measure(); sceneText(); say(); paint(); });
document.fonts?.ready.then(() => { measure(); });
loop(frame); setTimeout(() => { if (!S.touched) send(0); }, 650);
if (window.ASOM_TEST) window.ASOM_TEST({ S, APPS, P, send, frame, get L() { return L; }, get T() { return T; }, get F() { return F; }, on, cooldowns, clockBy: (n) => { skew += n; }, measure });
