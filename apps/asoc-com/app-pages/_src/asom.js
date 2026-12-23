import { $, $$, clamp, lerp, sm, RM, chrome, fitCanvas } from './lib.js';
import { Grain, C, rings, key } from './asom-grain.js';
import { look, send, APPS, NAME, LOCAL, COSTS } from './asom-run.js';
chrome();
const world = $('.world'), cv = $('.stage canvas'), get = fitCanvas(cv), box = $('.box'), NAR = () => innerWidth < 760, set = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };

/* ---------- what the visitor holds ---------- */
const ALLKEYS = ['groq', 'openrouter', 'anthropic'], ST = { app: 0, word: 'auto', keys: new Set([...ALLKEYS, 'trainy-ai']), net: true, busy: true };
let O, LK, A, L2, stops = [];
function solve() {
  O = { word: ST.word, keys: ST.keys, net: ST.net, busy: new Set() }; LK = look(O); if (ST.busy && LK.order[0] && !LK.order[0].local) O.busy.add(LK.order[0].id);
  A = send(O, { app: ST.app }); L2 = send({ ...O, word: 'local-only' }, { app: ST.app });
  stops = []; A.tries.forEach((t) => { const p = stops[stops.length - 1]; if (p && p.id === t.id) p.again = 1; else stops.push({ ...t }); });
}
const n = (v) => v.toLocaleString('en-US'), bytes = () => (A.rows.find((r) => r.bytesOut) || { bytesOut: 0 }).bytesOut;
const WHY = { auto: 'The cheapest of the quick ones goes first.', cheapest: 'The lowest price goes first.', fastest: 'The quickest to answer goes first.', 'best-reasoning': 'The best thinker goes first.', 'local-only': 'This phone, or nobody.' };

/* ---------- the words follow the levers ---------- */
function words() {
  const a = APPS[ST.app], f = stops[0], s = stops[1], srv = A.head.headers['X-Asom-Served-By'], net = ST.net;
  $('.ask-q').textContent = a.ask; $$('.apps button').forEach((b, i) => b.setAttribute('aria-pressed', i === ST.app)); $$('.words button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === ST.word)); $('.law').textContent = WHY[ST.word];
  $$('.box [data-key]').forEach((b) => { const h = ST.keys.has(b.dataset.key); b.setAttribute('aria-pressed', h); b.setAttribute('aria-label', `${NAME[b.dataset.key]} key, ${h ? 'in' : 'pulled'}`); }); const nb = $('.box [data-net]'); nb.setAttribute('aria-pressed', net); nb.setAttribute('aria-label', `Network, ${net ? 'on' : 'cut'}`);
  /* the points */
  const lanes = [...LK.order, ...LK.out]; set($('.signs'), lanes.map((q, i) => `<div class="sign${i < LK.order.length ? '' : ' shut'}"><b>${q.name}</b>${q.why ? `<span>${q.why}</span>` : q.local ? '<span>no network</span>' : ST.word === 'best-reasoning' ? `<span>rank ${q.rank}</span>` : `<span>${q.ms} ms</span><span class="cost" role="img" aria-label="price ${q.cost} of ${COSTS}">${Array.from({ length: COSTS }, (_, k) => `<i class="${k < q.cost ? 'f' : ''}"></i>`).join('')}</span>`}</div>`).join('')); G = null;
  /* leaving */
  const E = $('#edge'), T = $('h2', E), P = $('p.x', E);
  if (A.local) { T.textContent = 'This one stays in'; P.textContent = 'The app asked for this phone only, so no door opens and no key is used.'; }
  else if (!f) { T.textContent = 'No key, no way out'; P.textContent = 'ASOM has nobody it may ask. It says so at once, and nothing leaves the phone.'; }
  else if (!net) { T.textContent = 'Nothing gets out'; P.textContent = `The network is cut. It tries ${stops.map((q) => q.name).join(', then ')}, and finds every door closed.`; }
  else { T.textContent = 'This is all that leaves'; P.textContent = `Your question, the name of a model, and the one key that ${f.name} knows you by. ${n(bytes())} bytes.`; }
  $('.stays', E).hidden = A.local || !f;
  const lab = (el, q) => { el.hidden = !q; el.classList.toggle('dk', !ST.net); if (q) set(el, `<b>${q.name}</b><span>${q.status === 200 ? 'answers' : q.status === 599 ? 'cannot be reached' : 'busy, 503'}</span>`); }; lab($('.g1 .lab'), f); lab($('.g2 .lab'), s);
  const V = $('#over'), vt = $('h2', V), vp = $('p.x', V), tg = $('.busy'); tg.hidden = !f || !net; if (f) tg.textContent = ST.busy ? `Let ${f.name} answer` : `Make ${f.name} busy`;
  if (A.local) { vt.textContent = 'Nobody to fail over to'; vp.textContent = 'With local-only there is one answer or none. ASOM never sends it out behind your back.'; }
  else if (!f) { vt.textContent = 'Nobody else to try'; vp.textContent = 'Put a key back and the road opens again.'; }
  else if (!net) { vt.textContent = 'It keeps trying, then stops'; vp.textContent = 'Each one that fails is rested for a while, so the next question does not waste time on it.'; }
  else if (f.ok) { vt.textContent = 'First time lucky'; vp.textContent = `${f.name} answered, so nobody else ever sees the question.`; }
  else if (s) { vt.textContent = `${f.name} is busy, so it tries ${s.name}`; vp.textContent = `The app does not have to do anything. ${f.name} is rested for 30 seconds, and longer each time it fails.`; }
  else { vt.textContent = `${f.name} was the only one`; vp.textContent = 'You pulled the other keys, so there is nobody to turn to.'; }
  /* the receipt */
  const ok = A.status === 200; $('#back h2').textContent = ok ? 'The answer brings a receipt' : 'You are told what went wrong'; $('#back .x').textContent = ok ? 'Who answered, and whether it left the phone. The same record goes into a ledger you can read.' : 'The app gets a reason it can show you, and the ledger gets every attempt.';
  set($('.slip'), `<p>HTTP ${A.status}</p>${srv ? `<p><span>X-Asom-Served-By:</span> ${srv}</p>` : ''}<p><span>X-Asom-Egress:</span> <em class="${A.head.headers['X-Asom-Egress']}">${A.head.headers['X-Asom-Egress']}</em></p>${A.error ? `<p class="er">${A.error.code}</p>` : ''}`);
  $('#stay .x').textContent = `The app writes local-only, and a model on the phone answers. ${net ? 'Cut the network and it makes no difference.' : 'The network is cut, and it makes no difference.'} Bytes sent: 0.`;
  ledger();
}
const row = (r) => { const c = r.egress === 'cloud'; return `<li><span class="eg ${c ? 'cloud' : 'local'}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${c ? 'M8 1.5l7 13H1z' : 'M2 2h12v12H2z'}"/></svg>${r.egress}</span><b>${r.servedProvider ? `${r.servedProvider}/${r.servedModel}` : 'nobody'}</b><span>${r.requestedModel}</span><span>HTTP ${r.status}</span><span>${n(r.bytesOut)} B ${r.status === 599 ? 'tried' : 'out'}</span><span>${n(r.latencyMs)} ms</span></li>`; };
const ledger = () => { set($('.rows'), [...A.rows, ...L2.rows].map(row).join('')); };

/* ---------- the road, laid through the page as it stands ---------- */
let G = null, S = {}, top0 = 0, raf = 0, hush = 0;
function build() {
  const W = world.clientWidth, w0 = world.getBoundingClientRect().top, R = (s) => { const r = (typeof s === 'string' ? $(s) : s).getBoundingClientRect(); return { x: r.left, y: r.top - w0, w: r.width, h: r.height, b: r.bottom - w0 }; }, nar = NAR(), pad = nar ? 9 : 40;
  const knots = $$('[data-knot]').filter((e) => !e.hidden).map((e) => { const r = R(e); return { a: Math.max(10, r.x - pad), b: Math.min(W - (nar ? 30 : 60), r.x + r.w + pad), y0: r.y - 8, y1: r.b + 8 }; });
  const la = R('.lanes'), order = LK.order, all = [...order, ...LK.out], k = all.length, slot = all.map((_, i) => k - 1 - i), lx = all.map((_, i) => W * (slot[i] + .5) / k), sg = $$('.sign'); sg.forEach((e, i) => { const h = e.offsetWidth / 2 + 6; e.style.left = clamp(lx[i], h, W - h) + 'px'; e.style.top = (nar ? 8 + (slot[i] % 3) * 27 : 26) + '%'; });
  const g1 = R('.g1'), g2 = R('.g2'), inn = R('.knot'), rgs = [], gaps = [], Eo = nar ? W * .46 : W * .56, px = nar ? W - 92 : W * .775, Rp = nar ? 72 : Math.min(170, W * .115), near = W * (nar ? .7 : .62), first = LK.order.length ? lx[0] : W * .5, rt = [[R('.hero .t').b + 34, W * .78], [la.y - 60, W * .78], [la.y + la.h * .3, first], [la.y + la.h * .8, first]]; S = { prov: [], home: [] };
  const go = (g, s, i) => { const mid = g.y + g.h * .5; if (s && ST.net) { gaps.push({ y0: g.y, y1: g.b, to: Eo, open: 1 }); const far = s.ok ? px + Rp * .1 : px - Rp * 1.02; rt.push([g.y, near], [mid - (s.ok ? Rp * .07 : 0), far], [g.b, near]); S.prov.push({ ...s, x: px, y: mid, R: Rp }); } else if (s) { gaps.push({ y0: g.y, y1: g.b, to: W * .93, open: 1 }); rt.push([g.y, near], [mid, W * .93 - 26], [g.b, near]); } else if (i === 0 && A.local) { rgs.push({ x: W * .5, y: mid, R: Rp * 1.05 }); S.home.push({ x: W * .5, y: mid, R: Rp }); rt.push([g.y, W * .5], [mid, W * .5 + Rp * .1], [g.b, W * .5]); } else rt.push([g.y, W * .5], [g.b, W * .5]); };
  go(g1, stops[0], 0); go(g2, stops[1], 1);
  $$('.gap .lab').forEach((e) => { e.style.left = (ST.net ? px : W * (nar ? .42 : .5)) + 'px'; e.style.top = ST.net ? `calc(50% + ${Rp + 16}px)` : 'calc(50% - 30px)'; });
  const Rk = nar ? 96 : Math.min(210, inn.h * .36), ky = inn.y + inn.h * .5; rgs.push({ x: W * .5, y: ky, R: Rk * 1.05 }); S.home.push({ x: W * .5, y: ky, R: Rk }); rt.push([R('#stay').y, W * .5], [ky, W * .5 + Rk * .1], [inn.b + 80, W * .5], [world.offsetHeight, W * .5]);
  rt.sort((a, b) => a[0] - b[0]); const lanes = { y0: la.y, y1: la.b, x: lx, on: all.map((_, i) => i < order.length) }; G = Grain({ W, knots, rings: rgs, gaps, lanes, route: rt }); S.route = rt; S.la = la; S.g1 = g1; S.g2 = g2; S.back = R('#back'); S.stay = R('#stay'); S.ky = ky; S.inn = inn;
}
/* ---------- drawing ---------- */
const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
let from = null, seen = 0;
function frame(t) {
  raf = 0; if (document.hidden) return; const r = world.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight) return; if (!G) build();
  const [c, W, H] = get(); c.clearRect(0, 0, W, H); const top = cv.getBoundingClientRect().top - r.top, hh = H - (box.offsetHeight || 80), by = clamp(top + hh * .52, S.route[0][0], S.inn.b + 40); G.draw(c, top, H, by, 0, t);
  const p = G.at(by), q = G.at(by + 6); S.prov.forEach((s) => { if (Math.abs(s.y - top - H / 2) < H) rings(c, s.x, s.y - top, s.R, s.ms, C.violet, by > s.y - s.R * .3 && s.ok, !s.ok); }); S.home.forEach((s) => { if (Math.abs(s.y - top - H / 2) < H) rings(c, s.x, s.y - top, s.R, 340, C.cyan, by > s.y - s.R, false); });
  /* the question itself. Outside it carries the key. */
  const X = p.x, Y = by - top; if (p.out) key(c, X, Y, Math.atan2(6, q.x - p.x), C.violet); else { c.fillStyle = C.body; c.beginPath(); c.arc(X, Y, 15, 0, 7); c.fill(); c.fillStyle = C.cyan; c.beginPath(); c.arc(X, Y, 8.5, 0, 7); c.fill(); }
  if (Math.abs(seen - by) > 1) { seen = by; tell(by, p); }
}
function tell(y, p) {
  const f = stops[0], s = stops[1], m1 = S.g1.y + S.g1.h * .5, m2 = S.g2.y + S.g2.h * .5, a = APPS[ST.app].label; let h;
  if (y < S.la.y) h = `${a} asks for <b>${ST.word}</b>`; else if (y < S.la.b) h = LK.order.length ? `Set for <b>${LK.order[0].local ? 'this phone' : LK.order[0].name}</b>` : 'Every road is shut'; else if (y < m1) h = A.local ? 'Staying on the phone' : f ? (p.out ? `Outside, with the ${f.name} key` : `Heading for ${f.name}`) : 'Turned round, no key'; else if (y < S.g1.b) h = A.local ? `<b>${LOCAL}</b> answers` : f ? `${f.name}: <b>${f.status === 599 ? 'no network' : f.status}</b>` : 'Turned round, no key';
  else if (y < S.g2.y) h = s ? `Trying ${s.name} next` : A.status === 200 ? 'On its way back' : 'Nobody left to ask'; else if (y < m2) h = s ? (p.out ? `Outside, with the ${s.name} key` : `Heading for ${s.name}`) : A.status === 200 ? 'On its way back' : 'Nobody left to ask'; else if (y < S.stay.y) h = A.status === 200 ? `Back with ${a}: <b>${A.status}</b>` : `Back with ${a}: <b>${A.status}</b>, no answer`; else if (y < S.ky) h = `${a} asks for <b>local-only</b>`; else h = `<b>${LOCAL}</b> answers, 0 bytes out`;
  set($('.now', box), h);
}
/* ---------- fingers ---------- */
const change = () => { solve(); words(); seen = -1; G = null; wake(); requestAnimationFrame(() => { G = null; wake(); }); };
$$('.apps button').forEach((b, i) => b.addEventListener('click', () => { ST.app = i; change(); })); $$('.words button').forEach((b) => b.addEventListener('click', () => { ST.word = b.dataset.w; change(); }));
$$('[data-key]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.key; ST.keys.has(k) ? ST.keys.delete(k) : ST.keys.add(k); if (navigator.vibrate) try { navigator.vibrate(12); } catch {} change(); })); $('[data-net]').addEventListener('click', () => { ST.net = !ST.net; if (navigator.vibrate) try { navigator.vibrate(18); } catch {} change(); }); $('.busy').addEventListener('click', () => { ST.busy = !ST.busy; change(); });

/* who may ask at all: the same handler, with the pairing taken away */
const PAIR = APPS.map((_, i) => i < 2 ? 'paired' : 'none');
function pairs() { $$('.pr').forEach((el, i) => { const p = PAIR[i]; el.dataset.p = p; $('.st', el).textContent = p === 'paired' ? 'let in' : p === 'revoked' ? 'shut out' : 'not let in yet'; $('.do', el).textContent = p === 'paired' ? 'Shut it out' : 'Let it in'; }); }
$$('.pr').forEach((el, i) => { $('.do', el).addEventListener('click', () => { PAIR[i] = PAIR[i] === 'paired' ? 'revoked' : 'paired'; pairs(); $('.re', el).textContent = ''; });
  $('.try', el).addEventListener('click', () => { const r = send(O, { app: i, revoked: PAIR[i] === 'revoked', paired: PAIR[i] === 'paired' }); $('.re', el).innerHTML = r.error ? `<b>${r.status}</b> ${r.error.code === 'TOKEN_REVOKED' ? 'this pairing was revoked' : r.error.code === 'NOT_PAIRED' ? 'pair with asom first' : r.error.message}` : `<b>200</b> answered by ${r.head.headers['X-Asom-Served-By']}`; }); });
$('.cp').addEventListener('click', async (e) => { const b = e.currentTarget; let ok = false; try { await navigator.clipboard.writeText($('.url').textContent); ok = true; } catch { const r = document.createRange(); r.selectNodeContents($('.url')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch {} } b.textContent = ok ? 'Copied' : 'Selected, now copy'; setTimeout(() => { b.textContent = 'Copy the address'; }, 1600); });

/* the bar and the box know what they are standing on */
const PALE = $$('.pale'); let last = '';
function onScroll() {
  let v = '0'; for (const p of PALE) { const r = p.getBoundingClientRect(); if (r.top < 34 && r.bottom > 34) v = '1'; } if (v !== last) { last = v; const s = document.documentElement.style; s.setProperty('--bg', v === '1' ? C.air : C.body); s.setProperty('--bk', v === '1' ? '#1B1438' : C.ink); }
  const r = world.getBoundingClientRect(); box.classList.toggle('on', r.top < innerHeight * .9 && r.bottom > innerHeight * .8); wake();
}
solve(); words(); pairs(); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { G = null; onScroll(); }); new ResizeObserver(() => { G = null; wake(); }).observe(world); document.addEventListener('visibilitychange', wake); document.fonts && document.fonts.ready && document.fonts.ready.then(() => { G = null; wake(); }); onScroll();
