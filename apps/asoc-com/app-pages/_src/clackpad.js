import { $, $$, clamp, RM, fitCanvas, chrome } from './lib.js';
import STK from './clackpad-bao.json';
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
const SLANG = 'ngl tmrw is gonna be a vibe iykyk', FIRST = 'jugaad', PAIRS = 'const board = [\n"qwerty",\n"asdfgh"]', PAIRED = 'const board = [\n  "qwerty",\n  "asdfgh"]';
const S = [
  { id: 'hero', w: 1, text: 'Type on it before you install it.', how: 'glide' },
  { id: 'why', w: 1, text: 'Built for want of a better one.' },
  { id: 'glide', w: 2, text: 'Write a word without lifting your finger.', how: 'glide' },
  { id: 'pad', w: 1.4, text: 'Put teh cursor where you want it.', fix: [7, 2, 'he'] },
  { id: 'thumbs', w: 1.6, act: ['comma'], done: 'Right for a comma, left for a period.' },
  { id: 'ctrl', w: 1.3, act: ['ctrls'], done: 'Undo is where you expect it.' },
  { id: 'talk', w: 1.4, act: ['talk', ['slang', SLANG]], done: SLANG, engine: 1 },
  { id: 'learn', w: 1.5, act: ['teach', FIRST], done: [FIRST, FIRST, FIRST].join(' '), engine: 1 },
  { id: 'bao', w: 2, text: 'What a day', g: '#C3D8D0' },
  { id: 'gifs', w: 1.5, act: ['gifs', 'Who is out tonight?'], done: 'Who is out tonight?', panel: 'gif', g: '#E5D3C1' },
  { id: 'layers', w: 1.4, text: 'One key changes all the others.' },
  { id: 'code', w: 1.7, text: PAIRS, done: PAIRED, how: 'code', ms: 62, dark: 1 },
  { id: 'land', w: 1.2, text: 'Turn the phone and it opens out.' },
  { id: 'look', w: 1.7, text: 'Make it yours.' },
  { id: 'clips', w: 1.2, text: 'What you copied is one tap away.', ms: 26 }
];
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; S.forEach((s) => { s.a = a / total; a += s.w; s.b = a / total; }); }
rig.style.height = `${100 + total * 80}vh`;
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
  panel: [[['Clipboard', 'clip'], ['Change case', 'xform'], ['Symbols', 'sym'], ['Password', 'pwgen'], ['Sign', 'sign']], () => 'clip', (v) => send({ panel: v })],
  thumb: [[['Comma, period', 'comma'], ['Word by word', 'jump'], ['Volume', 'volume'], ['Sweep back', 'sweep'], ['Pull down', 'pick']], () => 'comma', (v) => { say('thumbs', TH[v]); send({ act: [v] }); }],
  combo: [[['Select all', 'a'], ['Copy', 'c'], ['Cut', 'x'], ['Paste', 'v'], ['Undo', 'z'], ['Redo', 'y']], () => '', (v) => send({ combo: v })],
  talk: [[['Slang', 'slang'], ['Hindi', 'hi'], ['Spanish', 'es'], ['French', 'fr'], ['German', 'de']], () => 'slang', (v) => send({ act: ['talk', [v, TONGUE[v]]] })],
  learn: [['jugaad', 'timepass', 'wahala', 'dreich'].map((w) => [w, w]), () => FIRST, (v) => { taught(v); send({ act: ['teach', v] }); }],
  mood: [['so tired', 'chai?', 'on it', 'ugh', 'high five', 'happy holi'].map((w) => [w, w]), () => '', (v) => { moods++; press($('.opts p[data-o=stick]'), 'shut'); speak(v); }],
  stick: [[['All of Bao', 'originals'], ['Bugs and birds', 'fauna'], ['Draw on one', 'draw'], ['Keys', 'shut']], () => 'shut', (v) => { moods++; send(v === 'draw' ? { draw: `../../clackpad/bao/${onStage}.webp` } : v === 'shut' ? { shut: 1 } : { sticker: v }); }],
  gif: [[['Signing', 'signing-hands'], ['Arms out', 'arms-out'], ['Cheers', 'cheers-at-the-bar'], ['Thinking', 'scrolling-phone']], () => '', (v) => send({ gif: v + '.gif' })],
  dev: [[['Brackets', 'pairs'], ['Snippets', 'snip'], ['Macros', 'macro'], ['Sums', 'sums']], () => 'pairs', (v) => { say('code', DEV[v]); send({ act: [v, PAIRS] }); }]
};
/* the line above the choices says what the choice does */
const TH = { comma: 'The space bar goes sideways too. Pull it right for a comma, left for a period.', jump: 'Two thumbs sideways and the cursor goes a whole word at a time.', volume: 'Two thumbs up and the phone gets louder. Two thumbs down and it hushes.', sweep: 'Slide left from backspace. The further you go, the more it takes back.', pick: 'Hold an icon and pull it down over the keys. Let go on the one you want.' };
const DEV = { pairs: 'Open a code editor and it closes your brackets, keeps your indent and puts symbols where the words were.', snip: 'Type /log and a space. You write the snippets, and you decide where the cursor lands.', macro: 'Record a few moves once, name them, and play them back anywhere.', sums: 'End a sum with an equals sign and the answer takes its place. Units work as well.' };
const TONGUE = { slang: SLANG, hi: 'kal free ho? chai aur thoda gossip', es: 'hoy no puedo, mañana sure, gracias amigo', fr: 'demain works for me, merci beaucoup', de: 'heute is packed, morgen ist besser' };
const say = (s, t) => { $(`.c[data-s=${s}] .say`).textContent = t; };
const LOOKS = {
  keyStyle: [['Soft', 'soft'], ['Sharp', 'sharp'], ['Angled', 'angled'], ['Candy', 'candy'], ['Jelly', 'jelly'], ['Holo', 'holo'], ['Stone', 'stone']],
  colorway: [['Black', 'black'], ['Silver', 'silver'], ['Violet', 'violet'], ['Forest', 'forest'], ['Red', 'red'], ['Grey', 'grey']],
  keyLightEffect: [['Dark', 'none'], ['Breathing', 'breathing'], ['Splash', 'splash'], ['Gradient', 'gradient'], ['Swirl', 'swirl']],
  sound: [['Thock', 'thock'], ['Clack', 'clack'], ['Tick', 'tick']]
};
Object.keys(LOOKS).forEach((k) => { OPTS[k] = [LOOKS[k], () => look[k], (v) => { picked = true; setLook({ [k]: v }); const T = window.siteTheme; if (k === 'colorway' && T) T.pick({ ...T.presets.find((p) => p.id === WEAR[v]), name: v[0].toUpperCase() + v.slice(1) }, { from: 'Clackpad' }); }]; });
$$('.opts p').forEach((p) => {
  const [list, get, set] = OPTS[p.dataset.o];
  list.forEach(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.v = v; b.setAttribute('aria-pressed', v === get()); b.addEventListener('click', () => { if (!['combo', 'mood', 'gif'].includes(p.dataset.o)) press(p, v); set(v); }); p.append(b); });
});
const press = (p, v) => $$('button', p).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
function setLook(o) { Object.assign(look, o); Object.keys(o).forEach((k) => press($(`.opts p[data-o=${k}]`), o[k])); send({ look: o, try: 1 }); ground(); }
function ground() { const s = S[now] || S[0]; hold.classList.toggle('dark', !!s.dark); if (s.dark) hold.style.removeProperty('--g'); else hold.style.setProperty('--g', s.g && look.colorway === 'black' ? s.g : GROUND[look.colorway]); $('.bar').style.color = s.dark ? '#EDEBFA' : ''; $('.bar').classList.toggle('off', !inRig); }

/* ---------- the two boards, each the app's own keyboard in a frame ---------- */
const frames = { port: null, land: null }, ready = { port: false, land: false };
function open(n) { if (frames[n]) return; const f = document.createElement('iframe'); f.src = `../live/clackpad/index.html?page${n === 'land' ? '&mode=landport' : ''}`; f.title = n === 'land' ? 'Clackpad, sideways' : 'Clackpad, running'; f.allow = 'autoplay; vibrate'; f.setAttribute('scrolling', 'no'); (n === 'land' ? land : port).append(f); frames[n] = f; }
const side = () => S[now] && S[now].id === 'land';
const send = (set, n) => { const f = frames[n || (side() ? 'land' : 'port')]; if (f && f.contentWindow) f.contentWindow.postMessage({ set }, '*'); };
let text = '', mine = false, won = false;
function show(d) {
  text = d.text; const cur = document.createElement('i'); field.textContent = '';
  if (S[now].id === 'learn') return stamp(d);
  if (d.from !== d.to) { const m = document.createElement('mark'); m.textContent = d.text.slice(d.from, d.to); field.append(d.text.slice(0, d.from), m, d.text.slice(d.to)); }
  else field.append(d.text.slice(0, d.cur), cur, d.text.slice(d.cur));
  if (S[now].id === 'bao') { clearTimeout(hear); hear = setTimeout(() => { const s = S[now].id === 'bao' && find(d.text.slice(0, d.cur)); if (s) appear(s[0]); }, 180); }
  if (S[now].id === 'pad' && !won && /\bthe cursor\b/i.test(text)) { won = true; field.classList.add('won'); setTimeout(() => field.classList.remove('won'), 900); $('.ask').hidden = true; $('p.won').hidden = false; }
}
/* a word on its way in: thin the first time, solid by the third */
let word = FIRST, times = 0;
const taught = (w) => { word = w; times = 0; say('learn', LEARN); };
const LEARN = $('.c[data-s=learn] .say').textContent;
function stamp(d) {
  const cur = document.createElement('i'); let seen = 0; field.textContent = '';
  d.text.split(/(\s+)/).forEach((t) => { if (t && t.trim()) { const b = document.createElement('b'); b.textContent = t; if (t.toLowerCase().replace(/[^a-z']/g, '') === word) b.className = `k${Math.min(3, ++seen)}`; else b.className = 'k0'; field.append(b); } else field.append(t); });
  field.append(cur);
}
function learnt(d) {
  if (S[now].id !== 'learn') return;
  if (d.n && d.learnt !== word) { word = d.learnt; } times = d.n;
  if (!d.n) say('learn', `It already knew ${d.learnt}. Try one it couldn’t.`);
  else if (d.n < 3) say('learn', `${d.learnt}? ${d.n === 1 ? 'New to me. Twice more.' : 'Again. Once more and it stays.'}`);
  else say('learn', `${d.learnt} is yours now. Type its first two letters and look at the strip above the keys.`);
}
/* louder is bigger */
let vol = 0; const loud = (n) => { vol = clamp(n, 0, 6); field.style.setProperty('--dw', 300 + vol * 90); field.style.fontSize = vol ? `calc(1em * ${1})` : ''; field.style.scale = 1 + vol * .1; };
const quiet = () => { vol = 0; field.style.removeProperty('--dw'); field.style.fontSize = field.style.scale = ''; };

/* ---------- Bao: whatever was just said, looked up by the stickers' own names and search words ---------- */
const stage = $('.bao'), face = $('.bao img'), BAO = STK.filter((s) => s[0].includes('_bao_')); let onStage = '', moods = 0, turn = 0;
const FIRSTS = { day: 'exhausted', tired: 'exhausted', chai: 'offering chai', ugh: 'eye roll', yes: 'yes', done: 'done', holi: 'holi', thanks: 'grateful', love: 'heart to chest', hi: 'wave', hello: 'wave', lol: 'laughing tears', ok: 'thumbs up' };
function find(t) {
  const w = t.toLowerCase().replace(/[^a-z' ]/g, ' ').trim().split(/\s+/).filter(Boolean); if (!w.length) return null;
  for (let n = Math.min(3, w.length); n > 1; n--) { const p = w.slice(-n).join(' '), s = BAO.find((b) => b[1] === p); if (s) return s; }
  for (const x of w.slice(-3).reverse()) { const f = FIRSTS[x]; let s = f && BAO.find((b) => b[1] === f); if (s) return s; const near = [x, x.replace(/(ing|ed|s|y)$/, '')].filter((q) => q.length > 2 || q === x);
    s = BAO.find((b) => near.includes(b[1])) || BAO.find((b) => b[2].split(' ').includes(x)) || BAO.find((b) => near.some((q) => q.length > 3 && b[2].split(' ').some((k) => k.startsWith(q)))); if (s) return s; }
  return null;
}
let bt = 0, hear = 0;
function appear(n) {
  if (!n || n === onStage) return; const was = onStage; onStage = n; clearTimeout(bt); const im = new Image(); im.src = `bao/${n}.webp`;
  const up = () => { if (onStage !== n) return; face.src = im.src; stage.classList.remove('up'); void stage.offsetWidth; stage.classList.add('up'); };
  if (was) { stage.classList.remove('up'); stage.classList.add('down'); }
  bt = setTimeout(() => (im.decode ? im.decode().then(up, up) : up()), was ? 170 : 0);
}
function speak(t) { send({ act: ['say', t] }); }
/* ---------- GIFs: each one sent lands on the pile ---------- */
const pile = $('.pile'), GIFS = ['signing-hands', 'arms-out', 'cheers-at-the-bar', 'scrolling-phone'], TILT = [[-6, -5, 2], [5, 6, -3], [-2, -2, -5], [8, 4, 4]]; let tossed = 0;
const gifSrc = (n) => `gifs/${n}${RM.matches && !n.includes('phone') ? '-still' : ''}.webp`;
function toss(n) {
  n = n.replace('.gif', ''); if (S[now].id !== 'gifs' || !GIFS.includes(n)) return; const old = $(`img[data-n=${n}]`, pile), im = new Image(), [r, x, y] = TILT[tossed++ % 4]; im.alt = ''; im.dataset.n = n; im.src = gifSrc(n);
  im.style.cssText = `--r:${r}deg;--x:${x}%;--y:${y}%`; const add = () => { if (S[now].id !== 'gifs') return; if (old) old.remove(); pile.append(im); }; im.decode ? im.decode().then(add, add) : add();
}
let warm = 0; const DAY = ['What a day', 'chai?', 'on it', 'Shipped it! high five'];
function nextMood() { if (S[now].id !== 'bao' || moods || mine) return; turn++; if (turn < DAY.length) speak(DAY[turn]); }

addEventListener('message', (e) => {
  const d = e.data, n = ['port', 'land'].find((k) => frames[k] && e.source === frames[k].contentWindow); if (!n || !d || d.live !== 'clackpad') return;
  if (d.h && n === 'port') hold.style.setProperty('--ph', d.h + 'px');
  if (d.ready) { ready[n] = true; if ((n === 'land') === !!side()) play(first); first = false; }
  if ((n === 'land') !== !!side()) return;
  if (d.text !== undefined && ready[n] && (d.text || started)) show(d);
  if (d.hand) { mine = true; if (S[now].id === 'bao') moods++; }
  if (d.learnt) learnt(d);
  if (d.vol && S[now].id === 'thumbs') loud(vol + d.vol);
  if (d.sticker) appear(d.sticker);
  if (d.gif) toss(d.gif);
  if (d.done && S[now].id === 'bao' && (d.done === 'bao' || d.done === 'say')) setTimeout(nextMood, 2300);
  if (d.done === 'macro' && S[now].id === 'code') say('code', 'Played back: three moves, one tap. The cursor even goes back inside the braces.');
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
  if (s.act) { o.act = s.act; } if (s.engine) o.engine = 1; quiet();
  mine = false; started = true; field.classList.toggle('mono', s.how === 'code');
  if (s.id === 'pad') { won = false; $('.ask').hidden = false; $('p.won').hidden = true; }
  if (s.id === 'glide') { strokes.textContent = ''; $('.g-ask').hidden = false; $('.g-won').hidden = true; }
  if (s.id === 'thumbs') { say('thumbs', TH.comma); press($('.opts p[data-o=thumb]'), 'comma'); }
  if (s.id === 'talk') press($('.opts p[data-o=talk]'), 'slang');
  if (s.id === 'learn') { taught(FIRST); press($('.opts p[data-o=learn]'), FIRST); }
  if (s.id === 'code') { say('code', DEV.pairs); press($('.opts p[data-o=dev]'), 'pairs'); }
  if (s.id === 'bao') { o.stk = STK.map((b) => b[0]); moods = turn = 0; press($('.opts p[data-o=mood]'), ''); press($('.opts p[data-o=stick]'), 'shut'); if (still || RM.matches) appear(find(s.text)[0]); }
  if (s.id === 'gifs') { o.gifs = GIFS.map((n) => n + '.gif'); pile.textContent = ''; tossed = 0; if (still || RM.matches) { o.panel = s.panel; toss('scrolling-phone'); toss('cheers-at-the-bar'); } }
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
  if (!warm && i >= 6) { warm = 1; DAY.forEach((t) => { const s = find(t); if (s) new Image().src = `bao/${s[0]}.webp`; }); }
  if (warm === 1 && i >= 8) { warm = 2; GIFS.forEach((n) => { new Image().src = gifSrc(n); }); }
}
function go() {
  if (want === now) return; if (S[now].id === 'look' && !picked) { tour = -1; Object.assign(look, TOUR[0]); Object.keys(TOUR[0]).forEach((k) => press($(`.opts p[data-o=${k}]`), TOUR[0][k])); }
  now = want; caps.forEach((c, j) => c.classList.toggle('on', j === now)); dots.forEach((d, j) => d.classList.toggle('on', j === now)); hold.classList.toggle('side', !!side()); hold.classList.toggle('withbao', ['bao', 'gifs'].includes(S[now].id)); hold.classList.toggle('withgifs', S[now].id === 'gifs'); if (S[now].id !== 'bao') { onStage = ''; stage.classList.remove('up'); }  $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); ground();
  if (side()) { open('land'); field.textContent = ''; if (ready.land) play(); } else if (ready.port) play();
}
dots[0].classList.add('on'); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); open('port'); onScroll();

/* the visitor's own keys go to the board too */
addEventListener('keydown', (e) => {
  if (inRig && S[now].id === 'ctrl' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && 'acxvzy'.includes(e.key.toLowerCase()) && e.key.length === 1) { e.preventDefault(); send({ combo: e.key.toLowerCase() }); return; }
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

/* ---------- the small things: each phrase answers for itself ---------- */
const MORE = { define: 'A dictionary and a thesaurus, both on the phone. No page to open and no connection to wait for.', note: 'Whatever you have typed, in any app, can be kept as a note with one tap. Notes link to each other, and you can see the links as a map.', voice: 'Tap to talk, or hold and let go. The words arrive in the field you were already in.', lost: 'An app closed on your message? Switch this on and Clackpad holds the last few minutes of your own typing, then drops it.', pass: 'Passwords and user names, made on the spot and typed for you.', sign: 'Draw your name on the keyboard and it goes in as a picture.', float: 'Lift the keyboard off the edge, make it small, and put it where the text isn’t.', hand: 'It slides to the side your thumb is on, as narrow as you like.' };
const more = $('.more'), keys = $$('.also .lead button');
const tell = (b) => { keys.forEach((k) => k.setAttribute('aria-pressed', k === b)); more.classList.remove('in'); void more.offsetWidth; more.textContent = MORE[b.dataset.k]; more.classList.add('in'); };
keys.forEach((b) => b.addEventListener('click', () => tell(b))); tell(keys[0]);

/* clackpad/#look opens the story at that scene */
const jump = () => { const s = S.find((q) => '#' + q.id === location.hash); if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * .45) * (rig.offsetHeight - innerHeight)); };
addEventListener('hashchange', jump); jump();
