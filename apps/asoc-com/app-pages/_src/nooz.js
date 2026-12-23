import { $, $$, clamp, lerp, sm, RM, chrome } from './lib.js';
import { STORIES, PAPERS } from './live-nooz/stories.js';
import { EXTRA } from './nooz-frames.js';
import { TONGUES } from './nooz-tongues.js';
import { annotate } from './nooz-lens.js';
import { renderNewspaperClipping } from './nooz-share.js';
import { TOPICS, PALETTE, classify, layout, tube, ghost, cluster, W, H, WAIST } from './nooz-loom.js';
chrome();
const root = document.documentElement, plural = (n, w) => `${n} ${n === 1 ? w : w === 'story' ? 'stories' : w + 's'}`, LABEL = Object.fromEntries(TOPICS), paper = (id) => PAPERS.find((p) => p.id === id);
$('#date').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

/* ---------- every story on the page, and what became of it ---------- */
const items = [...STORIES, ...EXTRA].map((s, i) => ({ i, source: s[0], cat: s[2], topic: classify(s[2]), author: s[3], title: s[4], flowed: false, read: false, t: 0, need: clamp((s[7] || [s[4]]).join(' ').split(' ').length * .085, 2.2, 5.5), els: [] }));
$$('[data-i]').forEach((el) => { const it = items[+el.dataset.i]; it.els.push(el); el.style.setProperty('--t', PALETTE[it.topic]); });
const flow = (it) => { if (it.flowed) return; it.flowed = true; weave(); };
const read = (it) => { if (it.read) return; flow(it); it.read = true; it.els.forEach((e) => { e.style.setProperty('--p', 1); e.classList.add('read'); }); shuttle.push([it.topic, performance.now()]); weave(); };
const dwell = (it, dt) => { if (it.read) return; it.t += dt; it.els.forEach((e) => e.style.setProperty('--p', clamp(it.t / it.need).toFixed(3))); if (it.t >= it.need) read(it); };

/* ---------- the loom ---------- */
const cv = $('.weave'), cx = cv.getContext('2d'), band = $('.band'), loomSec = $('#loom'), cur = {}, shuttle = []; let L = { bands: [], F: 0, R: 0 }, sel = null, vw = 0, vh = 0, dpr = 1, busy = 0, nums = [0, 0];
function weave() {
  const f = {}, r = {}; items.forEach((i) => { if (i.flowed) f[i.topic] = (f[i.topic] || 0) + 1; if (i.read) r[i.topic] = (r[i.topic] || 0) + 1; }); L = layout(f, r); const on = new Set(L.bands.map((b) => b.key));
  L.bands.forEach((b) => { if (!cur[b.key]) cur[b.key] = [[b.st[0][0], 0], [W / 2, 0], [W / 2, 0]]; }); Object.keys(cur).forEach((k) => { if (!on.has(k)) delete cur[k]; });
  $('.b0 b').textContent = $('.src b').textContent = L.F; $('.b1 b').textContent = $('.con b').textContent = L.R; band.setAttribute('aria-label', `${plural(L.F, 'story')} came past, ${L.R} read. Go to the Loom.`); words(); busy = performance.now() + 1500; kick();
}
const wide = () => innerWidth >= 900;
let bandH = 64, top = 0, bottom = 0, grow = 0;
function place() { const r = loomSec.getBoundingClientRect(), h = innerHeight; bandH = wide() ? 76 : 64; const raw = clamp(h - r.top, 0, h); top = h - Math.max(bandH, raw); bottom = Math.min(h, r.bottom); grow = clamp((h - top - bandH) / (h - bandH)); }
function paint(now, dt) {
  place(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, vw, vh); if (bottom <= 0) return;
  const cs = getComputedStyle(root), g = cs.getPropertyValue('--paper-field').trim(), k = cs.getPropertyValue('--paper-ink').trim(), up = bottom - innerHeight, y0 = top + up, h = innerHeight - top, wd = wide(), big = sm(.12, .8, grow);
  cx.fillStyle = g; cx.fillRect(0, y0, vw, h); if (grow < 1) { cx.fillStyle = k; cx.fillRect(0, y0, vw, 1); cx.fillRect(0, y0 + 3, vw, 1); }
  const pl = clamp(vw * .05, 20, 84), x0 = wd ? lerp(104, pl + 104, big) : 72, x1 = wd ? lerp(vw - 100, vw, big) : vw - 66, t = wd ? 0 : big, pad = lerp(9, wd ? 66 : 0, big), hh = h - pad - lerp(5, wd ? 10 : 0, big);
  const M = (c, a) => { const X = lerp(x0, x1, a / H), Y = y0 + pad + c / W * hh; if (!t) return [X, Y]; return [lerp(X, vw - c / W * vw, t), lerp(Y, y0 + 58 + a / H * (h - 58), t)]; };
  const e = RM.matches ? 1 : 1 - Math.exp(-dt * 5); L.bands.forEach((b) => { const c = cur[b.key]; for (let i = 0; i < 3; i++) { const q = b.st[i] || [W / 2 + (b.st[0][0] - W / 2) / (W / 2) * 4, 0]; c[i][0] = lerp(c[i][0], q[0], e); c[i][1] = lerp(c[i][1], q[1], e); } });
  if (!L.R && L.F) { cx.fillStyle = k; cx.globalAlpha = .35; ghost().forEach(([c, a]) => { const p = M(c, a); cx.fillRect(p[0] - .8, p[1] - .8, 1.6, 1.6); }); }
  L.bands.forEach((b) => { cx.globalAlpha = sel && sel !== b.key && grow > .9 ? .22 : 1; cx.fillStyle = PALETTE[b.key]; cx.beginPath(); tube(cx, cur[b.key], M); cx.fill(); });
  cx.globalAlpha = 1;
  /* a story just read runs down its own thread */
  for (let i = shuttle.length - 1; i >= 0; i--) { const [key, t0] = shuttle[i], u = (now - t0) / 1100; if (u >= 1 || !cur[key] || RM.matches) { shuttle.splice(i, 1); continue; } const a = u * u * (3 - 2 * u) * H, c = cur[key], s = a < WAIST ? 0 : 1, v = s ? (a - WAIST) / (H - WAIST) : a / WAIST, q = v * v * (3 - 2 * v), p = M(lerp(c[s][0], c[s + 1][0], q), a); cx.fillStyle = k; cx.beginPath(); cx.arc(p[0], p[1], lerp(5, 9, big), 0, 7); cx.fill(); }
  if (wd && big > .6) { cx.globalAlpha = sm(.6, 1, big); cx.fillStyle = k; cx.font = "500 16px 'Hyle Grotesk',sans-serif"; cx.textBaseline = 'middle'; L.bands.forEach((b) => { cx.globalAlpha = sm(.6, 1, big) * (sel && sel !== b.key ? .35 : 1); cx.fillText(b.label, pl, M(cur[b.key][0][0], 0)[1]); }); cx.globalAlpha = 1; }
  M0 = M;
}
let M0 = null;

/* ---------- the loom, up close ---------- */
const loomHold = $('#loom .hold');
function words() {
  const n = L.R, F = L.F; $('.m1').textContent = `${plural(F, 'story')} came past you. ${n ? `You stopped for ${n === F ? 'every one' : n}.` : 'You have not stopped for one yet.'}`;
  const gap = L.bands.map((b) => ({ ...b, g: Math.abs(b.flowed / F - (n ? b.read / n : 0)), a: b.flowed / F, r: n ? b.read / n : 0 })).filter((b) => b.a > b.r).sort((a, b) => b.g - a.g)[0];
  $('.m2').textContent = n && gap && gap.g > .02 ? `Your widest gap is ${gap.label}: ${Math.round(gap.a * 100)}% of what came, ${Math.round(gap.r * 100)}% of what you read. ` : 'What came in is on one side and what you read is on the other. '; { const q = document.createElement('span'); q.textContent = 'Nooz weaves one of these for every day.'; $('.m2').append(q); }
  const keys = $('.tkeys'); if (keys.children.length !== L.bands.length) { keys.textContent = ''; L.bands.forEach((b) => { const q = document.createElement('button'); q.type = 'button'; q.dataset.k = b.key; q.addEventListener('click', () => choose(b.key)); keys.append(q); }); }
  L.bands.forEach((b, i) => { keys.children[i].dataset.k = b.key; keys.children[i].textContent = `${b.label}: ${b.flowed} flowed, ${b.read || 'none'} read`; });
  const miss = items.filter((i) => i.flowed && !i.read), all = !miss.length && F; $('.past h2').textContent = all ? 'Nothing got past you' : n ? 'And this is what you walked past' : 'All of this went by';
  const box = $('.miss'); box.textContent = ''; TOPICS.forEach(([k, lab]) => { const m = miss.filter((i) => i.topic === k); if (!m.length) return; const d = document.createElement('div'); d.style.setProperty('--t', PALETTE[k]); const hd = document.createElement('h3'); hd.innerHTML = `<i aria-hidden="true"></i>${lab}`; d.append(hd); m.forEach((it) => { const a = document.createElement('a'); a.href = '#s' + it.i; a.textContent = it.title; const sp = document.createElement('span'); sp.textContent = paper(it.source).title; a.append(sp); a.addEventListener('click', (e) => { e.preventDefault(); goTo(it); }); d.append(a); }); box.append(d); });
}
function goTo(it) { const el = document.getElementById('s' + it.i), pin = !el && it.els[0]; if (el) { el.scrollIntoView({ block: 'center', behavior: RM.matches ? 'auto' : 'smooth' }); el.tabIndex = -1; el.focus({ preventScroll: true }); } else if (pin) jump(pin.closest('.pin').id, it.i > 21 ? (it.i - 20.5) / 3 : .1); }
function choose(k) { sel = sel === k ? null : k; const p = $('.pick'), b = L.bands.find((q) => q.key === sel); p.textContent = ''; if (b) { const h = document.createElement('b'); h.textContent = b.label; p.append(h, `, ${b.flowed} flowed, ${b.read ? b.read + ' read' : 'none read'}. `, items.filter((i) => i.flowed && i.topic === k).map((i) => i.title + (i.read ? ' (read)' : '')).slice(0, wide() ? 5 : 2).join('. ')); } busy = performance.now() + 300; kick(); }
loomHold.addEventListener('click', (e) => { if (e.target.closest('button') || grow < .95 || !M0) return; let hit = null; const path = [...L.bands].reverse(); for (const b of path) { cx.beginPath(); tube(cx, cur[b.key].map((c) => [c[0], Math.max(c[1], 12)]), M0); if (cx.isPointInPath(e.clientX * dpr, e.clientY * dpr)) { hit = b.key; break; } } if (hit) choose(hit); else if (sel) choose(sel); });
band.addEventListener('click', () => jump('loom', .3));

$('#save').addEventListener('click', async () => {
  try { await document.fonts.ready; } catch {}
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1620; x.fillStyle = '#F7F6F3'; x.fillRect(0, 0, 1080, 1620); x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'top'; x.font = "400 128px 'PT Serif',Georgia,serif"; x.fillText('Nooz', 540, 70); x.fillRect(84, 262, 912, 3); x.fillRect(84, 276, 912, 1.5);
  L.bands.forEach((b) => { x.fillStyle = PALETTE[b.key]; x.beginPath(); tube(x, b.st[2] ? b.st : [b.st[0], b.st[1], null], (q, a) => [84 + q / W * 912, 300 + a / H * 1130]); x.fill(); });
  x.fillStyle = '#141414'; x.textAlign = 'left'; x.font = "400 96px 'PT Serif',Georgia,serif"; x.fillText(L.F, 84, 830); x.textAlign = 'right'; x.fillText(L.R, 996, 830); x.font = "400 30px 'Hyle Grotesk',sans-serif"; x.fillStyle = '#63635F'; x.textAlign = 'left'; x.fillText('came past', 84, 930); x.textAlign = 'right'; x.fillText('read', 996, 930);
  x.textAlign = 'center'; x.font = "500 28px 'Hyle Grotesk',sans-serif"; x.fillText(new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) + ', woven with Nooz', 540, 1506); c.toBlob((b) => save(b, 'my-loom.png'), 'image/png');
});
const save = (blob, name) => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

/* ---------- pinned scenes ---------- */
const caps = (sec, i) => { const c = $$('.say .c', sec); if (sec._i === i) return; sec._i = i; c.forEach((q, j) => q.classList.toggle('on', j === Math.min(i, c.length - 1))); $$('.i>button[aria-expanded=true]', sec).forEach((b) => b.setAttribute('aria-expanded', 'false')); };
const prog = (el) => { const r = el.getBoundingClientRect(); return [clamp(-r.top / Math.max(1, r.height - innerHeight)), r.top < innerHeight && r.bottom > 0, r.top <= innerHeight * .35 && r.bottom >= innerHeight * .65]; };

/* the lens: the app's own word list, run on the story */
const lens = $('#lens'), lt = $('.txtb'); annotate(lt); const marks = $$('mark', lt); marks.forEach((m) => { m.removeAttribute('title'); m.tabIndex = 0; m.setAttribute('role', 'button'); m.setAttribute('aria-label', `${m.textContent}, ${m.dataset.cat}`); const tell = () => { $('.kind').textContent = `“${m.textContent.toLowerCase()}” is ${/^[aeiou]/.test(m.dataset.cat) ? 'an' : 'a'} ${m.dataset.cat}.`; }; m.addEventListener('click', tell); m.addEventListener('focus', tell); m.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') tell(); }); });
function doLens(p) { const st = p < .14 ? 0 : p < .46 ? 1 : p < .72 ? 2 : 3; caps(lens, st); marks.forEach((m, i) => m.style.setProperty('--u', (sm(.14 + i * .034, .19 + i * .034, p) * (1 - sm(.72, .8, p))).toFixed(3))); const a = sm(.46, .54, p) * (1 - sm(.7, .78, p)); lt.style.setProperty('--rest', lerp(1, .07, a).toFixed(3)); lt.style.setProperty('--cat', a.toFixed(3)); lt.style.setProperty('--mk', lerp(1, .05, sm(.72, .8, p)).toFixed(3)); }

/* framings: the shared words stay, the rest changes */
const fram = $('#framings'), hs = $$('.h', fram), FR = [0, 22, 23], CL = cluster([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 23].map((i) => items[i])).find((c) => c.members.includes(items[22])), KW = CL.keywords, norm = (w) => w.toLowerCase().replace(/[^a-z]/g, '');
$('.key').textContent = `${CL.sources} papers, one story. What they share: ${KW.join(', ')}.`;
hs.forEach((h) => { const ws = h.textContent.split(' '); h.setAttribute('aria-label', h.textContent); h.textContent = ''; ws.forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; s.setAttribute('aria-hidden', 'true'); h.append(s, i < ws.length - 1 ? ' ' : ''); }); });
const who = $('.who'); FR.forEach((i, j) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.style.setProperty('--t', PALETTE.politics); b.innerHTML = `<i class="ring" aria-hidden="true"></i>${paper(items[i].source).title}`; items[i].els.push(b); b.addEventListener('click', () => jump('framings', (j + .4) / 3)); who.append(b); });
let F = []; function measure() { hs.forEach((h) => $$('span', h).forEach((s) => (s.style.transform = ''))); F = hs.map((h) => $$('span', h).map((s) => ({ s, k: norm(s.textContent), x: s.offsetLeft, y: s.offsetTop, w: s.offsetWidth }))); }
let fi = 0;
function doFram(p) {
  const u = clamp(p * 3 - .42, 0, 2), a = Math.min(1, Math.floor(u)), t = sm(.3, .82, u - a); fi = Math.round(a + t); caps(fram, p < .3 ? 0 : p < .8 ? 1 : 2); $$('button', who).forEach((b, j) => { b.classList.toggle('on', j === fi); b.setAttribute('aria-pressed', j === fi); });
  F.forEach((ws, i) => { if (i !== a && i !== a + 1) { ws.forEach((o) => (o.s.style.opacity = 0)); return; } const other = F[i === a ? a + 1 : a], from = i === a; ws.forEach((o) => { const m = KW.includes(o.k) && other.find((q) => q.k === o.k); if (m) { const q = from ? t : 1 - t; o.s.style.transform = `translate(${lerp(0, m.x - o.x, q).toFixed(1)}px,${lerp(0, m.y - o.y, q).toFixed(1)}px)`; o.s.style.opacity = from ? (t < .5 ? 1 : 0) : (t < .5 ? 0 : 1); } else { o.s.style.transform = ''; o.s.style.opacity = from ? clamp(1 - t * 2.2) : clamp(t * 2.2 - 1.2); } }); });
  const best = FR.map((i) => items[i]).sort((x, y) => (y.t + y.read * 99) - (x.t + x.read * 99)); if (p > .8) $('.verdict').textContent = best[0].t < .4 ? 'You saw all three and stopped for none, which happens too.' : best.every((i) => i.read) ? 'You read all three sides. Most days one of these rings stays empty, and you can see whose.' : `You stayed longest with ${paper(best[0].source).title}. The rings show whose side went past.`;
}

/* thirty languages */
const ton = $('#tongues'), line = $('.line'), names = $('.names'); let ti = -1; const ORDER = ['en', 'hi', 'fr', 'ta', 'ja', 'ar', 'sw', 'bn', 'es', 'ko', 'te', 'ru', 'ur', 'pt', 'zh-Hans', 'mr', 'de', 'ml', 'vi', 'gu', 'it', 'kn', 'fa', 'id', 'pa', 'tr', 'or', 'as', 'mai'], TG = ORDER.map((k) => TONGUES.find((t) => t[0] === k)).filter(Boolean);
TG.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.lang = t[0]; b.textContent = t[1]; b.setAttribute('aria-label', t[2]); b.addEventListener('click', () => jump('tongues', (i + .5) / TG.length)); names.append(b); });
function doTon(p) { const i = Math.min(TG.length - 1, Math.floor(p * TG.length)); if (i === ti) return; ti = i; const t = TG[i]; line.textContent = t[4].replace(/'/g, '’'); line.lang = t[0]; line.dir = t[3] ? 'rtl' : 'ltr'; const bs = $$('button', names); bs.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (names.scrollWidth > names.clientWidth) names.scrollLeft = bs[i].offsetLeft - names.clientWidth / 2 + bs[i].offsetWidth / 2; }

const jump = (id, p) => { const el = document.getElementById(id); scrollTo({ top: el.getBoundingClientRect().top + scrollY + p * (el.offsetHeight - innerHeight), behavior: 'auto' }); };

/* ---------- the reader's own settings, set on the page ---------- */
const refont = () => { requestAnimationFrame(() => { measure(); tick(); }); };
$$('.opt').forEach((o) => { const k = o.dataset.k, sync = () => $$('button', o).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === root.dataset[k])); o.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; root.dataset[k] = b.dataset.v; sync(); if (k === 'font') { document.fonts && document.fonts.ready ? document.fonts.ready.then(refont) : refont(); } $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--paper-field').trim(); busy = performance.now() + 500; kick(); }); sync(); });

/* ---------- clippings: the app's torn card ---------- */
const clips = [], pile = $('.pile');
const rand = (s) => () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
function torn(seed, w = 300, h = 230) { const r = rand(seed), n = clamp(h * .015, 2, 10), st = w / 16; const T = ['0% 0%'], B = []; for (let i = 1; i <= 16; i++) T.push(`${(i * st / w * 100).toFixed(1)}% ${((r() - .5) * 2 * n + n).toFixed(1)}px`); for (let i = 16; i >= 0; i--) B.push(`${(i * st / w * 100).toFixed(1)}% calc(100% - ${((r() - .5) * 2 * n + n).toFixed(1)}px)`); return `polygon(${[...T, ...B].join(',')})`; }
function drawClips() {
  pile.textContent = ''; const show = clips.length ? clips : [...items].filter((i) => i.els.length && i.i < 22 && i.i !== 8).sort((a, b) => b.t - a.t).slice(0, 1);
  show.forEach((it) => { const o = document.createElement('div'); o.className = 'shade'; const c = document.createElement('div'); c.className = 'scrap'; c.style.clipPath = torn(it.i * 7919 + 13); c.style.setProperty('--r', ((it.i % 5) - 2) * .9 + 'deg'); c.style.setProperty('--t', PALETTE[it.topic]); c.innerHTML = '<p class="p"><span></span><i></i></p><b></b><p></p>'; $('.p span', c).textContent = paper(it.source).title; $('.p i', c).textContent = LABEL[it.topic]; $('b', c).textContent = it.title; c.lastChild.style.cssText = 'font-size:15px;color:#63635F'; c.lastChild.textContent = `${it.author}, ${clips.length ? 'clipped just now' : 'not clipped yet'}`;
    const a = document.createElement('button'); a.type = 'button'; a.textContent = clips.length ? 'Save picture' : 'Clip this one'; a.addEventListener('click', async () => { if (!clips.length) { clip(it); return; } save(await renderNewspaperClipping({ title: it.title, sourceTitle: paper(it.source).title, author: it.author }), 'nooz-clipping.png'); }); c.append(a);
    if (clips.length) { const x = document.createElement('button'); x.type = 'button'; x.textContent = 'Let it go'; x.addEventListener('click', () => clip(it)); c.append(x); } o.append(c); pile.append(o); });
}
function clip(it) { const k = clips.indexOf(it); if (k < 0) clips.unshift(it); else clips.splice(k, 1); it.els.forEach((e) => { const b = $('.clip', e); if (b) { b.setAttribute('aria-pressed', k < 0); b.textContent = k < 0 ? 'Clipped' : 'Clip'; } }); if (k < 0) read(it); drawClips(); }
$$('.st .clip').forEach((b) => b.addEventListener('click', () => clip(items[+b.closest('.st').dataset.i])));

/* ---------- the web reader in a frame ---------- */
const lift = $('.lift'), frame = $('.frame iframe'); lift.addEventListener('click', () => { lift.hidden = true; frame.focus(); });

/* ---------- how much this page has asked of anyone else ---------- */
function others() { let n = 0; try { performance.getEntriesByType('resource').forEach((e) => { const u = new URL(e.name, location.href); if (/^http/.test(u.protocol) && u.host !== location.host) n++; }); } catch {} $('.z').textContent = n; $('.z').nextElementSibling.firstChild.textContent = `${n === 1 ? 'request' : 'requests'} this page has made to anyone else since you opened it. The record of your reading is only in this tab.`; }
$('#forget').addEventListener('click', (e) => { items.forEach((i) => { i.flowed = i.read = false; i.t = 0; i.els.forEach((q) => { q.classList.remove('read'); q.style.setProperty('--p', 0); }); }); clips.length = 0; $$('.clip').forEach((b) => { b.setAttribute('aria-pressed', false); b.textContent = 'Clip'; }); sel = null; $('.pick').textContent = ''; drawClips(); weave(); e.target.textContent = 'Forgotten'; setTimeout(() => (e.target.textContent = 'Forget it now'), 2400); });

/* ---------- one loop: layout on scroll, dwell five times a second ---------- */
let step = -1, raf = 0, last = 0, lastY = scrollY, hover = null, hoverAt = 0, lastD = 0;
const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
function loop(now) { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden) return; tick(); paint(now, dt); if (now < busy || shuttle.length) kick(); }
function tick() {
  let p, on; [p, on] = prog(lens); if (on) doLens(p); [p, on] = prog(fram); if (on) doFram(p); [p, on] = prog(ton); if (on) doTon(p);
  const r = loomSec.getBoundingClientRect(), h = innerHeight; band.hidden = r.top < h - bandH - 1; loomHold.style.opacity = sm(.35, .06, clamp(r.top / h));
  if (r.top <= 0 && r.bottom > h) { const q = clamp(-r.top / (r.height - h)), B = L.bands, ord = TOPICS.map(([k]) => k).filter((k) => B.some((b) => b.key === k)), st = q < .2 || q > .92 ? -1 : Math.min(ord.length - 1, Math.floor((q - .2) / .72 * ord.length)); if (st !== step) { step = st; const k = st < 0 ? null : ord[st]; if (k !== sel) choose(k || sel); } } else if (sel && r.top > 0) { step = -1; choose(sel); }
  const f = $('.frame').getBoundingClientRect(); $('.bar').classList.toggle('down', scrollY > 24); $('.bar').classList.toggle('off', lift.hidden && f.top < 60 && f.bottom > 60);
}
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const s = e.target.closest && e.target.closest('.st'); hover = s ? items[+s.dataset.i] : null; hoverAt = performance.now(); } }, { passive: true });
function clock() {
  if (document.hidden) return; const now = performance.now(), dt = Math.min(.4, (now - lastD) / 1000); lastD = now; const dy = Math.abs(scrollY - lastY); lastY = scrollY; const h = innerHeight, lo = h - bandH;
  let best = null, bs = 1e9; $$('.st').forEach((el) => { const r = el.getBoundingClientRect(), it = items[+el.dataset.i]; if (r.top < lo - 60 && r.bottom > 80) flow(it); const seen = Math.min(lo, r.bottom) - Math.max(64, r.top); if (seen < Math.min(r.height * .6, h * .42)) return; const d = Math.abs((Math.max(64, r.top) + Math.min(lo, r.bottom)) / 2 - h * .45) + r.left * .02 + (it.read ? 500 : 0) - r.width * .06; if (d < bs) { bs = d; best = it; } });
  const [pl, , inL] = prog(lens), [pf, , inF] = prog(fram); if (inL && pl > 0) best = items[8]; if (inL) flow(items[8]); if (inF) { flow(items[FR[fi]]); if (pf > 0) best = items[FR[fi]]; }
  if (hover && hover.els[0].isConnected && !inL && !inF) { const r = (document.getElementById('s' + hover.i) || hover.els[0]).getBoundingClientRect(); if (r.bottom > 80 && r.top < lo - 60 && !hover.read) best = hover; }
  if (best && dy < h * .12) dwell(best, dt);
  const rd = $('#reader').getBoundingClientRect(); if (rd.top < h * 2 && !frame.src) frame.src = '../live/nooz/index.html'; if ((rd.top > h || rd.bottom < 0) && lift.hidden) lift.hidden = false;
  if ($('#after').getBoundingClientRect().top < h * 1.3) others(); if (!clips.length && Math.abs($('#clips').getBoundingClientRect().top - h) < h * .5) drawClips();
}
function size() { vw = innerWidth; vh = cv.clientHeight || innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); measure(); kick(); }
addEventListener('scroll', kick, { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', () => { lastD = performance.now(); kick(); });
size(); drawClips(); weave(); clock(); setInterval(clock, 200); if (document.fonts && document.fonts.ready) document.fonts.ready.then(refont);
const deep = () => { const k = location.hash.slice(1); if (!k) return; const el = document.getElementById(k); if (el && el.classList.contains('pin')) jump(k, .4); }; addEventListener('hashchange', deep); requestAnimationFrame(deep);
