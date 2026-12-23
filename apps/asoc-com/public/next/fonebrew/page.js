import { Brew, adds } from './brew.js';
import { Phone, esc } from './phone.js';
import { SHIPPED } from './engine/theme.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v) => Math.max(0, Math.min(1, v)), lerp = (a, b, t) => a + (b - a) * t;

/* the loop on the phone is the one that ships with the app */
const N = (id, kind, name, ext = {}) => ({ id, kind, name, ext });
const loop = {
  graph: { id: 'answer-a-message', name: 'Answer a message', nodes: [
    N('start', 'START_EVENT', 'Start'),
    N('read', 'TASK', 'What they ask', { role: 'listener', systemPrompt: 'Read the message. List every question and request in it, any date or amount it names, and in a few words how the writer seems to feel. Quote, do not guess.' }),
    N('draft', 'TASK', 'Draft', { role: 'writer', systemPrompt: 'Write an answer that says what the person wants to say and deals with every point on the list. Match the length and tone of the message. Promise nothing the person did not say.' }),
    N('check', 'TASK', 'Check', { role: 'checker', systemPrompt: 'Check the latest draft against the list and against what the person wants to say. Nothing may be left out, promised or made up. If it does, start your reply with APPROVE and then give the finished text in full. If it does not, start with REFINE and list exactly what to put right.' }),
    N('holds', 'EXCLUSIVE_GATEWAY', 'Does it hold up?'), N('end', 'END_EVENT', 'Done')],
  edges: [['e0', 'start', 'read'], ['e1', 'read', 'draft'], ['e2', 'draft', 'check'], ['e3', 'check', 'holds'], ['yes', 'holds', 'end', 'yes', 'approved'], ['no', 'holds', 'draft', 'no', '!approved']].map(([id, sourceId, targetId, name = null, condition = null]) => ({ id, sourceId, targetId, name, condition })) },
  objective: 'Answer this message:\n${message}\n\nWhat I want to say: ${say}', values: { message: 'Can the awning come on Friday? And is it still blue?', say: 'Friday is fine, and yes it is blue.' },
  answers: { read: ['Two questions: “Can the awning come on Friday?” and “is it still blue?” They sound in a hurry.'], draft: ['Friday works. See you then!', 'Friday works, and yes, it is still blue. See you then.'], check: ['REFINE\nThe color was asked about and isn’t answered.', 'APPROVE\nFriday works, and yes, it is still blue. See you then.'] }
};

const brew = new Brew(), scr = $('.scr'), phone = new Phone(scr, brew, loop), says = $$('.c'), rig = $('.rig'), tape = $('.tape'), list = $('.tape ol');
phone.still = RM.matches; phone.view = ''; 
let at = -1;

/* ---- which part of the story ---- */
function scene(i) {
  if (i === at) return; at = i; const s = says[i]; says.forEach((c) => { c.classList.toggle('on', c === s); c.inert = c !== s; });
  $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (s.dataset.at && s.dataset.at !== 'idle') brew.reach(s.dataset.at);
  phone.show(s.dataset.v); if (s.dataset.map) phone.go('map'); else phone.go('chat');
  if (s.dataset.v === 'who') phone.drawWho(); if (s.dataset.v === 'weigh') { phone.drawWeigh(); weighed(); } if (s.dataset.v === 'loop') phone.drawLoop();
  tape.classList.toggle('on', i <= 4 && !!brew.writer); if (i !== 4) unbend();
}
let lastY = scrollY, push = 0;
function place() { const r = rig.getBoundingClientRect(), run = r.height - innerHeight; const t = clamp(-r.top / run); level = t; scene(Math.min(says.length - 1, Math.floor(t * says.length * .9999))); push += (scrollY - lastY) * .02; push = Math.max(-26, Math.min(26, push)); lastY = scrollY; $('.bar').classList.toggle('past', r.bottom < innerHeight * .9); }
let level = 0;

/* ---- what the code pays, and the file as it is written ---- */
function figures() {
  const k = brew.stage === 'done' || brew.stage === 'committed' ? brew.kept : { code: brew.code, test: brew.test }, sum = adds(k.code), ok = sum === 1000;
  $$('.pays').forEach((p) => { p.dataset.ok = ok; p.innerHTML = `<span>A bill of</span><b>1000</b><span>${ok ? 'is paid as' : 'comes to'}</span><b>${sum}</b>`; });
}
let drawn = 0, bent = null;
/* each line as it stands in the file, from its type on: the number and the time before it are the same on every line */
function hashed(l) { const i = l.lastIndexOf('"prev":'), t = l.indexOf('"type":'), k = l.indexOf('"', t + 8) + 1; return `<b>${esc(l.slice(t, k))}</b>${esc(l.slice(k, i))}<span class="hash">${esc(l.slice(i))}</span>`; }
function write() {
  const ls = (bent ?? brew.record).split('\n').filter(Boolean); if (ls.length < drawn || bent !== null || write.bent) { list.textContent = ''; drawn = 0; } write.bent = bent !== null;
  const from = Math.max(drawn, ls.length - 24);
  for (let i = from; i < ls.length; i++) { const li = document.createElement('li'); li.innerHTML = hashed(ls[i]); if (bentAt !== null && (i === bentAt)) li.className = 'hit'; list.append(li); }
  while (list.children.length > 24) list.firstChild.remove(); drawn = ls.length; if (at <= 4) tape.classList.toggle('on', !!ls.length);
}
let bentAt = null;
const bend = $('[data-act=bend]');
function unbend() { if (bent === null) return; bent = null; bentAt = null; phone.shown = null; bend.textContent = 'Change a figure in it'; write(); phone.drawRun(); }
bend.addEventListener('click', () => {
  if (bent !== null) return unbend(); const ls = brew.record.split('\n'); bentAt = ls.findIndex((l) => l.includes('"type":"model"')); if (bentAt < 0) return;
  ls[bentAt] = ls[bentAt].replace(/("gen_ai\.usage\.output_tokens":)(\d+)/, (_, a, n) => a + (Number(n) - 20)); bent = ls.join('\n'); phone.shown = bent; bend.textContent = 'Put it back'; write(); phone.drawRun(); $('.v.run').scrollTop = 0;
});
$('[data-act=save]').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bent ?? brew.record], { type: 'application/x-ndjson' })); a.download = 'fonebrew-shares.run.jsonl'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
/* the run goes along in the part of the address that is never sent to a server */
$('[data-act=open]').addEventListener('click', async (e) => { const a = e.currentTarget, src = bent ?? brew.record; try { a.hash = 'run=' + await pack(src); } catch { a.hash = ''; } });
async function pack(t) { const s = new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw')), b = new Uint8Array(await new Response(s).arrayBuffer()); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const open = $('[data-act=open]'), link = async () => { if (brew.stage === 'committed') try { open.hash = 'run=' + await pack(brew.record); } catch { /* an older browser */ } };
brew.addEventListener('change', () => { figures(); write(); link(); });
const air = $('[data-act=air]'); air.addEventListener('click', () => { const on = air.getAttribute('aria-pressed') !== 'true'; air.setAttribute('aria-pressed', on); phone.air(on); });
const weighed = () => { const [a, b] = phone.words; $('.count').innerHTML = `<b>${a}</b><span>words, or</span><b>${b}</b><span>when it has to fit</span>`; };
scr.addEventListener('weighed', weighed);

/* ---- one theme for the whole site: a theme tapped on the phone goes to the site, and the site's theme comes to the phone and the tea ---- */
const T = window.siteTheme;
if (T) {
  scr.addEventListener('themed', (e) => { if (e.detail === 'Fonebrew') T.clear(); else T.pick(T.derive(SHIPPED[e.detail].accent, e.detail), { from: 'Fonebrew' }); });
  document.addEventListener('sitetheme', (e) => { phone.wear(e.detail); size(); }); if (T.current) phone.wear(T.current);
}

/* ---- the tea ---- */
const cv = $('.tea'), x = cv.getContext('2d'); let W = 0, H = 0, tea = null, y = 0, tick = 0, seen = true;
const ICE = [[.09, 78, 0], [.3, 104, 1.1], [.415, 70, 2.1], [.79, 118, .5], [.93, 88, 2.8], [.62, 62, 4]].map(([u, s, p], i) => ({ u, s, p, i, r: [.46, .54, .48, .52].map((v, k) => .3 + ((i * 7 + k * 5) % 5) * .035), y: 0, a: 0, v: 0 }));
function size() { const d = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); tea = x.createLinearGradient(0, H * .2, 0, H); ['#FD9A48', '#F8812C', '#EC6C16'].forEach((c, i) => tea.addColorStop([0, .55, 1][i], T ? T.tint(c) : c)); if (RM.matches) paint(0); }
const surface = (u, t) => Math.sin(u * 5 + t * .9) * 5 + Math.sin(u * 11 - t * 1.4) * 2.4 + Math.sin(u * 3.1 + t * 2.2) * push;
function paint(t) {
  x.clearRect(0, 0, W, H); const top = lerp(H * .3, H * 1.12, level); y = y ? lerp(y, top, .12) : top; if (RM.matches) y = top;
  const cubes = (front) => { for (const c of ICE) { if ((c.i % 2 === 0) !== front) continue; const s = c.s * (W < 900 ? .62 : 1), want = Math.min(H - s * .52, y + surface(c.u, t) + s * .1 + Math.sin(t * .8 + c.p) * 3); c.v += (want - (c.y || want)) * .05; c.v *= .82; c.y = (c.y || want) + c.v; c.a = lerp(c.a, Math.sin(t * .5 + c.p) * .12 + c.v * .02 + push * .008, .1); x.save(); x.translate(c.u * W, c.y); x.rotate(c.a + c.p * .22); x.beginPath(); x.roundRect(-s / 2, -s / 2, s, s, c.r.map((v) => v * s)); x.fillStyle = front ? 'rgb(255 248 240/.42)' : 'rgb(255 244 232/.3)'; x.fill(); x.beginPath(); x.roundRect(-s * .34, -s * .36, s * .5, s * .22, s * .11); x.fillStyle = 'rgb(255 255 255/.4)'; x.fill(); x.restore(); } };
  cubes(false);
  x.beginPath(); x.moveTo(0, H + 5); for (let i = 0; i <= 60; i++) x.lineTo(W * i / 60, y + surface(i / 60, t)); x.lineTo(W, H + 5); x.closePath(); x.fillStyle = tea; x.globalAlpha = .93; x.fill(); x.globalAlpha = 1;
  cubes(true); push *= .955;
}
function loopTea(ms) { if (seen && !document.hidden) paint(ms / 1000); if (!RM.matches) tick = requestAnimationFrame(loopTea); }
new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(rig); new ResizeObserver(size).observe(cv); size(); if (!RM.matches) requestAnimationFrame(loopTea);
addEventListener('scroll', () => { place(); if (RM.matches) paint(0); }, { passive: true }); addEventListener('resize', place); figures(); place();

/* ---- the frame every page shares ---- */
if (self !== top) $$('a[href^=http]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
document.addEventListener('click', (e) => {
  const b = e.target.closest('.i>button'); $$('.i>button[aria-expanded=true]').forEach((o) => { if (o !== b) o.setAttribute('aria-expanded', 'false'); });
  if (b) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); if (on) { const s = b.nextElementSibling; s.style.marginLeft = '0px'; const r = s.getBoundingClientRect(), p = 12; s.style.marginLeft = (r.left < p ? p - r.left : r.right > innerWidth - p ? innerWidth - p - r.right : 0) + 'px'; } }
  if (e.target.closest('[data-get]')) $('dialog.get').showModal(); if (e.target.matches('dialog.get') || e.target.closest('[data-close]')) $('dialog.get').close();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.i>button[aria-expanded=true]').forEach((o) => o.setAttribute('aria-expanded', 'false')); });
