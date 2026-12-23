import { $, $$, clamp, RM, fitCanvas, chrome } from './lib.js';
chrome();
const rig = $('.rig'), hold = $('.hold'), field = $('.field'), port = $('.port'), land = $('.land'), NAR = () => innerWidth < 700;

/* ---------- the layers, in the app's own keymap format ---------- */
const row = (s) => [...s];
const ROWS = {
  Numbers: [row('1234567890'), row('-/:;()₹&@'), row(`.,?!'"+`)],
  Code: [row('1234567890'), row('{}[]()<>='), row('/\\|&_`$')],
  'हिन्दी': [row('ौैाीूबहगदज'), row('ोे्िुपरकत'), row('ॆंमनवलस')],
  Faces: [row('😀😂🥲😍😎🤔😴😡🥳👀'), row('👍👎👏🙏💪👋🤝✌🤞'), row('❤🔥✨🎉☕🌙🌧')]
};
const TOUCH = matchMedia('(hover:none) and (pointer:coarse)').matches;
const lay = { rows: 'Numbers', kind: TOUCH ? 'mo' : 'tg' };

/* ---------- the story: what is typed, and how the board is set while it is ---------- */
const PLAIN = { colorway: 'black', keyStyle: 'soft', layoutGeometry: 'staggered', keyLightEffect: 'none', codeMode: false };
const CLIPS = [
  { id: 1, text: 'Platform 4, 6:15 AM, coach B2', at: 5 }, { id: 2, text: 'https://www.asystemofcells.com', at: 4 }, { id: 3, text: '482 913', at: 3, sensitive: true },
  { id: 4, text: 'npm run build', at: 2 }, { id: 5, text: 'Two coconuts, curry leaves, a lemon', at: 1, pinned: true }];
const S = [
  { id: 'hero', w: 1, text: 'Type on it before you install it.', how: 'glide' },
  { id: 'why', w: 1, text: 'Built for want of a better one.' },
  { id: 'glide', w: 2, text: 'Write a word without lifting your finger.', how: 'glide' },
  { id: 'pad', w: 1.4, text: 'Put teh cursor where you want it.', fix: [7, 2, 'he'] },
  { id: 'layers', w: 1.4, text: 'One key changes all the others.' },
  { id: 'land', w: 1.2, text: 'Turn the phone and it opens out.' },
  { id: 'look', w: 1.7, text: 'Make it yours.' },
  { id: 'code', w: 1.2, text: 'const board = [\n"qwerty",\n"asdfgh"]', done: 'const board = [\n  "qwerty",\n  "asdfgh"]', how: 'code', ms: 62, dark: 1 },
  { id: 'clips', w: 1.2, text: 'What you copied is one tap away.', ms: 26 }
];
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; S.forEach((s) => { s.a = a / total; a += s.w; s.b = a / total; }); }
rig.style.height = `${100 + total * 88}vh`;
$('.dots').innerHTML = S.map(() => '<li></li>').join('');
const dots = $$('.dots li'), caps = S.map((s) => $(`.c[data-s=${s.id}]`));

/* ---------- a key color picked here colors the site, and the site's theme picks the keys ---------- */
const WEAR = { violet: 'radium', forest: 'pond', red: 'clay', black: 'ink', silver: 'ink', grey: 'ink' };
const keysFor = (t) => { if (!t) return 'black'; const n = String(t.name).toLowerCase(); if (WEAR[n]) return n; const w = { radium: 'violet', pond: 'forest', clay: 'red', ink: 'black' }[t.id]; if (w) return w;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(t.colors.light.primary.slice(i, i + 2), 16)), M = Math.max(r, g, b), m = Math.min(r, g, b); if (M - m < 24) return 'grey'; return M === g ? 'forest' : M === b ? 'violet' : b > g + 20 ? 'violet' : 'red'; };
/* ---------- what the visitor picks stays picked ---------- */
const GROUND = { black: '#CDD1D5', silver: '#B4BAC0', violet: '#C9C1F0', forest: '#BBD0BD', red: '#EAC0B7', grey: '#DAD9D5' };
const look = { keyStyle: 'soft', colorway: 'black', keyLightEffect: 'none', sound: 'thock' }; let picked = false;
const OPTS = {
  rows: [Object.keys(ROWS).map((k) => [k, k]), () => lay.rows, (v) => { lay.rows = v; send({ layer: { rows: ROWS[v], show: 1 } }); }],
  kind: [[['While held', 'mo'], ['On and off', 'tg'], ['Next key only', 'osl']], () => lay.kind, (v) => { lay.kind = v; send({ layer: { kind: v } }); }],
  panel: [[['Clipboard', 'clip'], ['Change case', 'xform'], ['Macros', 'macro'], ['Symbols', 'sym'], ['Password', 'pwgen']], () => 'clip', (v) => send({ panel: v })]
};
const LOOKS = {
  keyStyle: [['Soft', 'soft'], ['Sharp', 'sharp'], ['Angled', 'angled'], ['Candy', 'candy'], ['Jelly', 'jelly'], ['Holo', 'holo'], ['Stone', 'stone']],
  colorway: [['Black', 'black'], ['Silver', 'silver'], ['Violet', 'violet'], ['Forest', 'forest'], ['Red', 'red'], ['Grey', 'grey']],
  keyLightEffect: [['Dark', 'none'], ['Breathing', 'breathing'], ['Splash', 'splash'], ['Gradient', 'gradient'], ['Swirl', 'swirl']],
  sound: [['Thock', 'thock'], ['Clack', 'clack'], ['Tick', 'tick']]
};
Object.keys(LOOKS).forEach((k) => { OPTS[k] = [LOOKS[k], () => look[k], (v) => { picked = true; setLook({ [k]: v }); const T = window.siteTheme; if (k === 'colorway' && T) T.pick({ ...T.presets.find((p) => p.id === WEAR[v]), name: v[0].toUpperCase() + v.slice(1) }, { from: 'Clackpad' }); }]; });
$$('.opts p').forEach((p) => {
  const [list, get, set] = OPTS[p.dataset.o];
  list.forEach(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v; b.setAttribute('aria-pressed', v === get()); b.addEventListener('click', () => { press(p, v); set(v); }); p.append(b); });
});
const press = (p, v) => $$('button', p).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
function setLook(o) { Object.assign(look, o); Object.keys(o).forEach((k) => press($(`.opts p[data-o=${k}]`), o[k])); send({ look: o, try: 1 }); ground(); }
function ground() { const s = S[now] || S[0]; hold.classList.toggle('dark', !!s.dark); hold.style.setProperty('--g', s.dark ? '' : GROUND[look.colorway]); if (!s.dark) hold.style.setProperty('--g', GROUND[look.colorway]); else hold.style.removeProperty('--g'); $('.bar').style.color = s.dark ? '#EDEBFA' : ''; $('.bar').classList.toggle('off', !inRig); }

/* ---------- the two boards, each the app's own keyboard in a frame ---------- */
const frames = { port: null, land: null }, ready = { port: false, land: false };
function open(n) { if (frames[n]) return; const f = document.createElement('iframe'); f.src = `../live/clackpad/index.html?page${n === 'land' ? '&mode=landport' : ''}`; f.title = n === 'land' ? 'Clackpad, sideways' : 'Clackpad, running'; f.allow = 'autoplay; vibrate'; f.setAttribute('scrolling', 'no'); (n === 'land' ? land : port).append(f); frames[n] = f; }
const side = () => S[now] && S[now].id === 'land';
const send = (set, n) => { const f = frames[n || (side() ? 'land' : 'port')]; if (f && f.contentWindow) f.contentWindow.postMessage({ set }, '*'); };
let text = '', mine = false, won = false;
function show(d) {
  text = d.text; const cur = document.createElement('i'); field.textContent = '';
  if (d.from !== d.to) { const m = document.createElement('mark'); m.textContent = d.text.slice(d.from, d.to); field.append(d.text.slice(0, d.from), m, d.text.slice(d.to)); }
  else field.append(d.text.slice(0, d.cur), cur, d.text.slice(d.cur));
  if (S[now].id === 'pad' && !won && /\bthe cursor\b/i.test(text)) { won = true; field.classList.add('won'); setTimeout(() => field.classList.remove('won'), 900); $('.ask').hidden = true; $('p.won').hidden = false; }
}
addEventListener('message', (e) => {
  const d = e.data, n = ['port', 'land'].find((k) => frames[k] && e.source === frames[k].contentWindow); if (!n || !d || d.live !== 'clackpad') return;
  if (d.h && n === 'port' && !NAR()) port.style.setProperty('--ph', d.h + 'px'); if (d.h && n === 'port' && NAR()) port.style.setProperty('--ph', d.h + 'px');
  if (d.ready) { ready[n] = true; if ((n === 'land') === !!side()) play(first); first = false; }
  if ((n === 'land') !== !!side()) return;
  if (d.text !== undefined && ready[n] && (d.text || started)) show(d);
  if (d.hand) mine = true;
  if (d.ring) ring(d.ring, n, d.mine);
  if (d.stroke) stroke(d);
});
/* every glided word leaves its shape: the stroke the finger made, kept in a row above the board */
const strokes = $('.strokes'), seen = [];
function stroke(d) {
  if (S[now].id !== 'glide') return; const xs = d.path.map((p) => p[0]), ys = d.path.map((p) => p[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(60, Math.max(...xs) - a), h = Math.max(30, Math.max(...ys) - b);
  const li = document.createElement('li'), P = d.path.filter((_, i) => i % 2 === 0 || i === d.path.length - 1), q = P.map((p, i) => i ? `L${p[0] - a} ${p[1] - b}` : `M${p[0] - a} ${p[1] - b}`).join('');
  li.innerHTML = `<svg viewBox="-26 -26 ${w + 52} ${h + 52}" aria-hidden="true"><path pathLength="1" d="${q}"/><circle cx="${P[0][0] - a}" cy="${P[0][1] - b}" r="17"/></svg><span></span>`; li.lastChild.textContent = d.stroke; li.classList.toggle('own', !d.mine);
  strokes.append(li); while (strokes.children.length > 7) strokes.firstChild.remove(); strokes.scrollLeft = 9999;
  if (!d.mine) { $('.g-ask').hidden = true; const g = $('.g-won'); g.hidden = false; g.textContent = ''; const w2 = document.createElement('b'); w2.textContent = d.stroke; g.append(w2, seen.length ? '. Same trick, another word.' : '. One stroke, one word, and nothing left the phone to work it out.'); seen.push(d.stroke); }
}
let first = true, started = false;
function play(still) {
  const s = S[now], o = { id: s.id, text: s.text, done: s.done, how: s.how, ms: s.ms, fix: s.fix, still: still ? 1 : 0, cfg: { ...PLAIN, ...look, codeMode: s.id === 'code' } };
  mine = false; started = true; field.classList.toggle('mono', s.how === 'code');
  if (s.id === 'pad') { won = false; $('.ask').hidden = false; $('p.won').hidden = true; }
  if (s.id === 'glide') { strokes.textContent = ''; $('.g-ask').hidden = false; $('.g-won').hidden = true; }
  if (s.id === 'layers') { o.layer = { rows: ROWS[lay.rows], kind: lay.kind }; o.hold = lay.rows === 'Numbers' ? row('123') : null; }
  if (s.id === 'clips') { o.clips = CLIPS; o.panel = 'clip'; press($('.opts p[data-o=panel]'), 'clip'); }
  send({ scene: o });
}

/* ---------- scroll ---------- */
let now = 0, want = 0, timer = 0, inRig = true, prog = 0, tour = -1;
const TOUR = [{ keyStyle: 'soft', colorway: 'black' }, { keyStyle: 'candy', colorway: 'red' }, { keyStyle: 'jelly', colorway: 'violet' }, { keyStyle: 'sharp', colorway: 'forest' }, { keyStyle: 'stone', colorway: 'grey' }];
function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); const was = inRig; inRig = r.bottom > 50;
  let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1;
  if (i !== want) { want = i; clearTimeout(timer); timer = setTimeout(go, 130); }
  if (S[now].id === 'look' && !picked) { const s = S[now], t = Math.floor(clamp((prog - s.a) / (s.b - s.a), 0, .999) * TOUR.length); if (t !== tour) { tour = t; setLook(TOUR[t]); } }
  if (was !== inRig) ground();
  if (prog > S[2].a) open('land');
}
function go() {
  if (want === now) return; if (S[now].id === 'look' && !picked) { tour = -1; Object.assign(look, TOUR[0]); Object.keys(TOUR[0]).forEach((k) => press($(`.opts p[data-o=${k}]`), TOUR[0][k])); }
  now = want; caps.forEach((c, j) => c.classList.toggle('on', j === now)); dots.forEach((d, j) => d.classList.toggle('on', j === now)); hold.classList.toggle('side', !!side()); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); ground();
  if (side()) { open('land'); field.textContent = ''; if (ready.land) play(); } else if (ready.port) play();
}
dots[0].classList.add('on'); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); open('port'); onScroll();

/* the visitor's own keys go to the board too */
addEventListener('keydown', (e) => {
  if (!inRig || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,textarea,dialog')) return; const k = e.key, onB = e.target.closest('button,a,summary');
  if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); send({ arrow: k === 'ArrowRight' ? 1 : -1 }); return; }
  if ((k === ' ' || k === 'Enter') && (onB || !mine)) return; if (k.length !== 1 && k !== 'Backspace' && k !== 'Enter') return;
  e.preventDefault(); send({ key: k });
});

/* ---------- each press leaves the board as an outline of its key ---------- */
const cv = $('.rings'), get = fitCanvas(cv, 2), R = []; let raf = 0;
function ring(q, n, own) {
  if (RM.matches) return; const b = (n === 'land' ? land : port).getBoundingClientRect(), h = hold.getBoundingClientRect(); let [x, y, w, k] = q; if (w > 260) { x += w / 2 - 60; w = 120; }
  const t = n === 'land' && NAR(); if (t) [x, y, w, k] = [b.width - y - k, x, k, w];
  R.push({ x: b.left - h.left + x + w / 2, y: b.top - h.top + y + k / 2, w, k, t: performance.now(), a: own ? .55 : 1 }); if (R.length > 14) R.shift(); if (!raf) raf = requestAnimationFrame(draw);
}
function draw(t) {
  const [x, W, H] = get(); x.clearRect(0, 0, W, H); const ink = getComputedStyle(hold).color;
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i], u = (t - r.t) / 1100; if (u >= 1) { R.splice(i, 1); continue; } if (u < 0) continue; const e = 1 - (1 - u) ** 2.4, g = e * Math.min(W * .16, 190);
    x.strokeStyle = ink; x.globalAlpha = .34 * r.a * (1 - u) ** 1.6; x.lineWidth = 1.6 + 5 * (1 - u) ** 3; x.beginPath(); x.roundRect(r.x - r.w / 2 - g, r.y - r.k / 2 - g, r.w + 2 * g, r.k + 2 * g, 8 + g * .72); x.stroke();
  }
  x.globalAlpha = 1; raf = R.length ? requestAnimationFrame(draw) : 0;
}

if (window.siteTheme) { const worn = (t) => { const c = keysFor(t); if (t) picked = true; if (look.colorway !== c) setLook({ colorway: c }); else ground(); }; document.addEventListener('sitetheme', (e) => worn(e.detail)); if (siteTheme.current) worn(siteTheme.current); }

/* clackpad/#look opens the story at that scene */
const jump = () => { const s = S.find((q) => '#' + q.id === location.hash); if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .45) * (rig.offsetHeight - innerHeight)); };
addEventListener('hashchange', jump); jump();
