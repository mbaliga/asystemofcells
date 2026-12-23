import { $, $$, clamp, lerp, sm, RM, through, chrome } from './lib.js';
import { ITEMS, GROUPS, byExt, wall } from './fylz-wall.js';
import { CODE } from './fylz-code.js';
chrome();
const REPO = 'https://github.com/mbaliga/Fyl-Manager/blob/main/', rig = $('.rig'), hold = $('.rig .hold'), hero = $('.hero'), plate = $('.plate'), room = $('.room'), shield = $('.shield'), H = document.documentElement;
const NAR = () => innerWidth < 700, TOUCH = matchMedia('(hover:none) and (pointer:coarse)').matches;

/* ---------- the app, in its frame ---------- */
const frame = document.createElement('iframe'); frame.src = '../live/fylz/index.html?page&theme=light'; frame.title = 'Fylz, running'; frame.allow = 'autoplay'; $('.view').append(frame);
const send = (set) => { if (frame.contentWindow) frame.contentWindow.postMessage({ set }, '*'); }; let ready = false, queue = [];
const tellApp = (o) => { if (ready) send(o); else queue.push(o); };

/* ---------- the story: each scene is something a finger could do in the app ---------- */
const S = [
  { id: 'hero', tab: '', w: .9, go: () => ({ open: 'lighthouse.glb', spin: first }) },
  { id: 'glb', tab: '3D', w: .8, go: () => (at === 'lighthouse.glb' ? null : { open: 'lighthouse.glb', spin: 1 }) },
  { id: 'dxf', tab: 'Drawing', w: .8, go: () => ({ open: 'cottage.dxf' }) },
  { id: 'mp4', tab: 'Video', w: .8, go: () => ({ open: 'beam at dusk.mp4', play: 1 }) },
  { id: 'sqlite', tab: 'Database', w: .8, go: () => ({ open: 'lights.sqlite' }) },
  { id: '7z', tab: 'Archive', w: .8, go: () => ({ open: 'north head charts.7z' }) },
  { id: 'lie', tab: 'Disguise', w: .9, go: () => ({ open: 'holiday.txt' }) },
  { id: 'find', tab: 'Search', w: 2, go: () => { asked = -1; return null; } },
  { id: 'rename', tab: 'Rename', w: 1.7, go: () => { typed = null; return null; } },
  { id: 'log', tab: 'Journal', w: .9, go: () => ({ journal: 1 }) },
  { id: 'bin', tab: 'Bin', w: 1.1, go: () => [{ recycle: ['beam.gif', 'buoy-17.bin', 'foghorn.mp3'] }, { place: 2 }] },
];
const total = S.reduce((a, s) => a + s.w, 0); { let a = 0; for (const s of S) { s.a = a / total; a += s.w; s.b = a / total; } }
rig.style.height = `calc(${100 + total * 78}vh)`;
let now = 0, want = 0, prog = 0, timer = 0, first = true, at = '', asked = -1, typed = null, guest = null, inRig = true, turned = 0, handFind = false;
const tabs = $('.tabs'); S.forEach((s, i) => { if (!s.tab) return; const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = s.tab; b.onclick = () => { guest = null; jump(i); }; li.append(b); tabs.append(li); s.btn = b; });
const cap = (id) => $(`.c[data-s="${id}"]`), jump = (i, how = 'auto') => { const s = S[i]; scrollTo({ top: rig.offsetTop + (s.a + (s.b - s.a) * (i ? .3 : 0)) * (rig.offsetHeight - innerHeight), behavior: how }); };
$$('.c h2').forEach((h) => h.classList.toggle('long', h.textContent.length > 8));

let drop = 0; // how far the plate waits below its place while the big words are up
const measure = () => { const p = plate.offsetTop, h = hero.offsetTop + hero.offsetHeight + (NAR() ? 18 : 26); drop = clamp(h - p, 60, innerHeight * .66); };
function lay() { // the plate comes up as the words leave
  const s = S[0], e = sm(0, 1, clamp((prog - s.a) / (s.b - s.a) * 1.12)); if (!H.classList.contains('full')) plate.style.transform = `translateY(${(1 - e) * drop}px)`; hero.style.transform = `translateY(${-e * innerHeight * .34}px)`; hero.style.opacity = clamp(1 - e * 1.9); hero.style.visibility = e > .6 ? 'hidden' : '';
}
function onScroll() {
  const r = rig.getBoundingClientRect(); prog = clamp(-r.top / Math.max(1, r.height - innerHeight)); inRig = r.bottom > 40; lay();
  let i = S.findIndex((s) => prog < s.b); if (i < 0) i = S.length - 1; if (i !== want) { want = i; clearTimeout(timer); timer = setTimeout(go, 120); }
  const s = S[now], q = clamp((prog - s.a) / (s.b - s.a)); if (now === want) during(s, q); tone(); wallScroll(); whyScroll();
}
/* inside a scene, scroll goes on driving the app */
const NAME = 'Harbour-', ASK = ['the red photos', 'big videos from last month', 'pdfs that mention invoice', 'drawings and 3d models'];
function during(s, q) {
  if (!ready || guest) return;
  if (s.id === 'glb' && at === 'lighthouse.glb') { const a = q * 2.6, d = a - turned; if (Math.abs(d) > .02) { turned = a; send({ turn: d }); } }
  if (s.id === 'find' && !handFind) { const k = Math.min(ASK.length - 1, Math.floor(clamp(q, 0, .999) * ASK.length)); if (k !== asked) { asked = k; find(ASK[k]); } }
  if (s.id === 'rename') { const n = clamp(Math.round((q - .08) / .5 * NAME.length), 1, NAME.length), done = q > .82, v = done ? '!' : NAME.slice(0, n); if (v !== typed) { const was = typed; typed = v; if (done) send({ rename: NAME, applyRename: 1 }); else send(was === '!' ? { close: 1, rename: v } : { rename: v }); } }
}
const find = (q) => { send({ find: q, shelf: 1 }); $$('.opts button', cap('find')).forEach((b) => b.setAttribute('aria-pressed', b.textContent === q)); };
$$('.opts button', cap('find')).forEach((b) => { b.setAttribute('aria-pressed', false); b.onclick = () => { handFind = true; find(b.textContent); }; });
$('[data-shred]').onclick = () => send({ shred: 1 }); $('[data-back]').onclick = () => send({ restoreAll: 1 });
function face() { const id = guest ? 'own' : S[now].id; $$('.c').forEach((c) => c.classList.toggle('on', c.dataset.s === id)); S.forEach((s, i) => { if (!s.btn) return; if (!guest && i === now) { s.btn.setAttribute('aria-current', 'step'); const L = s.btn.parentNode; if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: L.offsetLeft - (tabs.clientWidth - L.offsetWidth) / 2, behavior: RM.matches ? 'auto' : 'smooth' }); } else s.btn.removeAttribute('aria-current'); }); $$('.i>button[aria-expanded=true]', hold).forEach((b) => b.setAttribute('aria-expanded', 'false')); }
function go() {
  if (want === now) return; if (guest && Math.abs(want - guest.at) < 1) { now = want; face(); return; }
  if (S[now].id === 'bin') tellApp({ restoreAll: 1 }); if (S[now].id === 'rename' && typed && typed !== '!') tellApp({ close: 1 }); guest = null; now = want; handFind = false; face(); play();
}
function play() { if (!ready) return; const o = S[now].go(); turned = 0; [].concat(o || []).forEach(send); first = false; const s = S[now]; during(s, clamp((prog - s.a) / (s.b - s.a))); }

addEventListener('message', (e) => {
  const d = e.data; if (!frame.contentWindow || e.source !== frame.contentWindow || !d || d.live !== 'fylz') return;
  if (d.ready && !ready) { ready = true; const q = queue; queue = []; if (q.length) q.forEach(send); else if (now) play(); else { at = 'lighthouse.glb'; first = false; } }
  if (d.opened) { at = d.opened.name; if (d.opened.mine) mine(d.opened); else if (guest && guest.sample) guest.label = d.opened.label; }
  if (d.over) dropping(true); if (d.wants && !H.classList.contains('full')) full(true);
});

/* ---------- a file of the visitor's own ---------- */
const human = (n) => (n < 1024 ? n + ' bytes' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB');
const HOST = 1; // guests are shown at the first scene after the big words
function visit(g) { guest = { at: HOST, ...g }; want = now = HOST; const c = cap('own'), h = $('h2', c); h.textContent = (g.ext && g.ext.length < 10 ? '.' + g.ext : g.ext ? '.' + g.ext.slice(0, 9) : 'No name tag'); h.classList.toggle('long', h.textContent.length > 8); $('p', c).textContent = g.text; face(); const y = rig.getBoundingClientRect(), s = S[HOST], p = clamp(-y.top / Math.max(1, y.height - innerHeight)); if (p < s.a + .004 || p > s.b || y.bottom < innerHeight) jump(HOST, RM.matches || Math.abs(p - s.a) > .15 ? 'auto' : 'smooth'); }
function mine(o) { const said = o.real && o.ext && o.real !== o.ext && !/^(jpe?g|tiff?|htm|gz)$/.test(o.real) ? ` The name says .${o.ext}, the bytes say ${o.real.toUpperCase()}.` : ''; visit({ ext: o.ext || o.real, text: `${o.name.length > 42 ? o.name.slice(0, 40) + '…' : o.name}, ${human(o.size)}. ${o.label}.${said} It was read here and went nowhere.` }); }
function take(files) { files = [...files].filter(Boolean); if (!files.length) return; const f = files[0]; const m = /\.([^.]{1,12})$/.exec(f.name); visit({ ext: m ? m[1].toLowerCase() : '', text: `${f.name}, ${human(f.size)}.` }); tellApp({ files }); }
$('.pick input').onchange = (e) => { take(e.target.files); e.target.value = ''; };
const dz = $('.drop'), has = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files'); let dropT = 0;
const dropping = (on) => { clearTimeout(dropT); dz.hidden = !on; dz.classList.toggle('on', on); if (on) dropT = setTimeout(() => dropping(false), 4000); };
addEventListener('dragenter', (e) => { if (has(e)) { e.preventDefault(); dropping(true); } }); addEventListener('dragover', (e) => { if (has(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; dropping(true); } }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) dropping(false); });
const inside = async (dt) => { const it = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean); if (!it.some((e) => e.isDirectory)) return [...dt.files]; const out = [], walk = async (e) => { if (out.length >= 400) return; if (e.isFile) out.push(await new Promise((y, n) => e.file(y, n))); else { const rd = e.createReader(); for (;;) { const b = await new Promise((y, n) => rd.readEntries(y, n)); if (!b.length) break; for (const x of b) await walk(x); } } }; for (const e of it) try { await walk(e); } catch (x) {} return out; };
addEventListener('drop', async (e) => { if (!has(e)) return; e.preventDefault(); dropping(false); take(await inside(e.dataTransfer)); });
addEventListener('paste', (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'file') return; const d = e.clipboardData; if (!d) return; const t = d.getData('text/plain'); if (d.files.length) { e.preventDefault(); take(d.files); } else if (t && t.trim()) { e.preventDefault(); take([new File([t], 'pasted.txt', { type: 'text/plain' })]); } });

/* ---------- fingers: the page keeps its scroll, the app gets the taps and the sideways drags ---------- */
const big = $('.big'); let p0 = null, side = false; if (TOUCH) { shield.hidden = false; big.hidden = false; }
const xy = (e) => { const r = room.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
shield.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY, performance.now()]; side = false; });
shield.addEventListener('pointermove', (e) => { if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; if (!side && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { side = true; const r = room.getBoundingClientRect(); send({ drag: ['down', p0[0] - r.left, p0[1] - r.top] }); } if (side) send({ drag: ['move', ...xy(e)] }); });
shield.addEventListener('pointerup', (e) => { if (!p0) return; if (side) send({ drag: ['up', ...xy(e)] }); else if (Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) < 9 && performance.now() - p0[2] < 500) send({ tap: xy(e) }); p0 = null; side = false; });
shield.addEventListener('pointercancel', () => { if (side) send({ drag: ['up', 0, 0] }); p0 = null; side = false; });
function full(on) { H.classList.toggle('full', on); shield.hidden = on || !TOUCH; big.setAttribute('aria-label', on ? 'Back to the page' : 'Use the app full screen'); if (!on) lay(); } big.onclick = () => full(!H.classList.contains('full')); addEventListener('keydown', (e) => { if (e.key === 'Escape' && H.classList.contains('full')) full(false); });

/* ---------- the folder: geometry from the app (ui/places/FolderIconSpec.kt) ---------- */
const FRONT = 'M0.819788 10.7597C0.377473 4.9543 4.96868 0 10.7909 0H52.5597C55.9518 0 59.1127 1.71958 60.9554 4.5675L66.0446 12.4325C67.8873 15.2804 71.0482 17 74.4403 17H128.295C134.086 17 138.666 21.903 138.272 27.6802L133.635 95.68C133.278 100.927 128.917 105 123.659 105H17.2671C12.0389 105 7.69316 100.973 7.29598 95.76L0.819788 10.7597Z', MASK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 139 105' preserveAspectRatio='none'><path d='${FRONT}'/></svg>`)}") 0 0/100% 100% no-repeat`;
const REST = [[28, 19.34, -15], [37, 21.34, -3], [74, 23.34, 10]], KIND = { doc: ['#5B8DEF', '#3659B8'], pic: ['#F0657A', '#B03A5B'], vid: ['#5463C9', '#1F2A5C'], snd: ['#3FBF7F', '#1F7F55'], app: ['#E8A93C', '#B8741F'], cad: ['#E8583C', '#A8321C'], dat: ['#8C6FD0', '#5A3FA0'] };
const plateOf = (box, cls) => { const i = document.createElement('i'); i.className = cls; if (cls === 'fr') { i.style.mask = MASK; i.style.webkitMask = MASK; } box.append(i); return i; };
function pageOf(ext, word, kind) { const d = document.createElement('div'); d.className = 'pg'; d.style.background = `linear-gradient(135deg,${KIND[kind]})`; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = ext; s.textContent = word; d.append(b, s); return d; }
const PAGES = [['ZIP', 'archives', 'app'], ['STL', 'models', 'cad'], ['PDF', 'reading', 'doc'], ['DXF', 'drawings', 'cad'], ['MP4', 'video', 'vid'], ['DB', 'databases', 'dat'], ['MP3', 'music', 'snd'], ['PSD', 'pictures', 'pic'], ['MD', 'notes', 'doc'], ['7Z', 'more archives', 'app'], ['TTF', 'fonts', 'dat'], ['A to B', 'renaming', 'doc']];
const why = $('.why'), desk = $('.desk'), fl = document.createElement('div'), pgs = PAGES.map((p) => pageOf(...p)); fl.className = 'fl'; const bk = plateOf(fl, 'bk'); const layer = document.createElement('div'); const fr = document.createElement('div'); fr.className = 'fl'; const frI = plateOf(fr, 'fr'); desk.append(fl, layer, fr); layer.append(...pgs);
let D = null; function whyLay() {
  const w = why.clientWidth, h = $('.hold', why).clientHeight, sayB = $('.say', why).offsetTop + $('.say', why).offsetHeight, pad = clamp(w * .05, 20, 84), per = w < 700 ? 6 : 12, rows = PAGES.length / per, free = h - sayB, pw = Math.min((w - pad * 2) / (per * 1.16 - .16), 104, free * (w < 700 ? .145 : .21)), ph = pw * 1.111, y0 = sayB + clamp(free * .07, 14, 40), rowsH = rows * ph + (rows - 1) * 10, room2 = h - (y0 + rowsH) - 26, fw = Math.min(room2 * .92 * 139 / 124, w * .62, 560), u = fw / 139, fx = (w - fw) / 2, fy = h - 124 * u - clamp(h * .035, 14, 40), gap = per > 1 ? (w - pad * 2 - per * pw) / (per - 1) : 0;
  D = { w, h, u, fx, fy, pw }; for (const f of [fl, fr]) { f.style.width = 139 * u + 'px'; f.style.height = 124 * u + 'px'; f.style.transform = `translate(${fx}px,${fy}px)`; }
  bk.style.cssText = `left:${9 * u}px;top:${11 * u}px;width:${122 * u}px;height:${113 * u}px`; frI.style.left = '0'; frI.style.top = 19 * u + 'px'; frI.style.width = 139 * u + 'px'; frI.style.height = 105 * u + 'px';
  pgs.forEach((p, i) => { const cw = 74.7 * u, ch = 83 * u, c = i % per, r = Math.floor(i / per); p.style.width = cw + 'px'; p.style.height = ch + 'px'; p.firstChild.style.fontSize = cw * (PAGES[i][0].length > 4 ? .2 : .29) + 'px'; p.lastChild.style.fontSize = Math.max(cw * .145, 12.5 * cw / pw) + 'px'; const s = REST[i % 3]; p.from = [pad + c * (pw + gap), y0 + r * (ph + 10), 0, pw / cw]; p.to = [fx + (s[0] + (i * 7 % 5 - 2) * .8) * u, fy + (s[1] + (i * 5 % 4) * .7) * u, s[2] + (i * 3 % 5 - 2) * 1.1, 1]; });
  whyScroll();
}
function whyScroll() { if (!D) return; const r = why.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; const p = RM.matches ? 1 : clamp((through(why) - .06) / .84); pgs.forEach((g, i) => { const t = clamp((p * (PAGES.length + 2.4) - i) / 3.2), e1 = sm(0, .7, t), e2 = sm(.42, 1, t), a = g.from, b = g.to, hi = Math.min(b[1] - 62 * D.u, a[1]); const x = lerp(a[0], b[0], e1), y = lerp(lerp(a[1], hi, e1), b[1], e2), k = lerp(a[3], b[3], sm(0, .85, t)); g.style.transform = `translate(${x}px,${y}px) rotate(${lerp(0, b[2], sm(.3, 1, t))}deg) scale(${k})`; }); }
{ const f = $('.fold'), pg = [['STL', '', 'cad'], ['PDF', '', 'doc'], ['MP4', '', 'vid']].map((p) => pageOf(...p)); const b = plateOf(f, 'bk'); f.append(...pg); const q = plateOf(f, 'fr'); f.classList.add('fl2'); b.style.cssText += ';position:absolute;left:6.5%;top:8.9%;width:87.8%;height:91.1%;border-radius:7%/8%;background:#3f6fd0'; q.style.cssText += ';position:absolute;left:0;top:15.3%;width:100%;height:84.7%;background:#f8efe2e6'; pg.forEach((p, i) => { const s = REST[i]; p.style.cssText += `;position:absolute;width:53.7%;height:67%;left:${(s[0] + [-6, 2, 8][i]) / 1.39}%;top:${(s[1] - 14) / 1.24}%;transform:rotate(${s[2]}deg)`; p.firstChild.style.fontSize = '30px'; }); }

/* ---------- the wall ---------- */
const cv = $('.turn canvas'), turn = $('.turn'), h3 = $('.now h3'), say = $('.now p'), look = $('.look input'); let group = GROUPS[0];
const n = [0, 0, 0, 0, 0]; ITEMS.forEach((x) => { n[x.how]++; }); $('[data-n]').textContent = ITEMS.length.toLocaleString('en-US'); $('[data-how]').textContent = `On this page ${n[4]} open in full, ${n[2].toLocaleString('en-US')} as text, and ${n[3]} partly or as a list of what is inside. The other ${n[1].toLocaleString('en-US')} show their type, words and bytes.`;
const D1 = 'Downloads/', ND = 'Downloads/North Head/', FX = 'Documents/Viewer test files/', DO = 'Documents/';
const SAMPLE = { glb: D1 + 'lighthouse.glb', stl: D1 + 'hull.stl', obj: D1 + 'nautilus.obj', ply: FX + 'tri.ply', gcode: ND + 'bell.gcode', step: FX + 'assembly.step', dxf: D1 + 'cottage.dxf', mp4: D1 + 'beam at dusk.mp4', webm: 'Downloads/Harbour trip/swell.webm', gif: D1 + 'beam.gif', jpg: D1 + 'IMG_4021.jpg', webp: FX + 'photo.webp', svg: 'Downloads/Harbour trip/compass.svg', psd: D1 + 'poster.psd', tif: ND + 'poster proof.tif', dng: FX + 'shot.dng', mp3: D1 + 'foghorn.mp3', wav: 'Downloads/Harbour trip/bell-buoy.wav', opus: FX + 'tone.opus', pdf: D1 + 'ferry-timetable.pdf', docx: ND + 'survey.docx', xlsx: ND + 'stores.xlsx', pptx: ND + 'school talk.pptx', ods: FX + 'book.ods', epub: DO + 'The Tide Book.epub', md: D1 + 'Field notes.md', csv: D1 + 'tide-tables.csv', json: D1 + 'lights.json', yaml: FX + 'config.yaml', toml: FX + 'config.toml', txt: 'Downloads/Harbour trip/packing.txt', srt: ND + 'beam at dusk.srt', ics: ND + 'low water walk.ics', gpx: ND + 'coast path.gpx', kml: FX + 'places.kml', geojson: FX + 'shapes.geojson', vcf: FX + 'people.vcf', eml: FX + 'message.eml', ipynb: FX + 'analysis.ipynb', py: ND + 'flash.py', kt: DO + 'Fylz source/FormatSniffer.kt', xml: DO + 'Fylz source/AndroidManifest.xml', html: FX + 'page.html', sqlite: D1 + 'lights.sqlite', '7z': D1 + 'north head charts.7z', zip: D1 + 'logbook.zip', tar: DO + 'old-phone.tar', gz: FX + 'sample.txt.gz', 'tar.gz': ND + 'lamp software.tar.gz', 'tar.xz': FX + 'sample.tar.xz', 'tar.bz2': FX + 'sample.tar.bz2', jar: FX + 'lib.jar', woff2: ND + 'Archivo.woff2', otf: FX + 'test.otf', bin: D1 + 'buoy-17.bin' };
const HOW3 = (x) => (/^(docx?|docm|xls[xm]|pp[ts]x|od[tspg])$/.test(x.ext) ? 'Opens as its words, sheets or slides.' : /^(step|stp|iges|igs)$/.test(x.ext) ? 'Opens as its text here.' : x.ext === 'dwg' ? 'Shows the preview picture saved inside it.' : /^(hei[cf])$/.test(x.ext) ? 'Opens where the browser or phone can decode it.' : x.g === 1 ? 'Opens as the camera’s own preview.' : 'Opens as a list of what is inside, and each of those opens too.');
const bytesOf = (s) => { if (!s) return ''; const [, o, hx] = /^(?:(\d+)@)?(.*)$/.exec(s), b = hx.match(/../g), t = b.map((v) => (v === '..' ? '' : String.fromCharCode(parseInt(v, 16)))).join(''), read = /^[\x21-\x7e]{3,}/.exec(t); return `${o ? `At byte ${o} it says` : 'Starts with'} ${b.slice(0, 8).join(' ').replace(/\.\./g, '··').toUpperCase()}${read ? `, which reads “${read[0].slice(0, 12)}”` : ''}. `; };
function tellWall(x) { say.replaceChildren(); if (!x) { h3.textContent = group.name; say.textContent = `${(group.to - group.from).toLocaleString('en-US')} extensions. Tap any page to pull it out.`; return; } h3.textContent = '.' + x.ext; say.append(`${x.label}. ${bytesOf(x.sig)}${x.how === 4 ? 'Opens in full.' : x.how === 3 ? HOW3(x) : x.how === 2 ? 'Opens as text.' : 'Shows its type, the words inside and the bytes.'}`); if (SAMPLE[x.ext]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Open one'; b.onclick = () => { visit({ sample: 1, ext: x.ext, text: `${SAMPLE[x.ext].split('/').pop()}, a sample. ${x.label}.` }); tellApp({ open: SAMPLE[x.ext], play: 1, spin: 1 }); }; say.append(b); } }
let held = 0; const W = wall(cv, { onpick: (x) => { held = W ? through(turn) : 0; tellWall(x); }, ongroup: (g) => { group = g; if (!W.picked) tellWall(null); } });
function wallScroll() { const r = turn.getBoundingClientRect(), on = r.top < innerHeight && r.bottom > 0; W.show(on && !document.hidden); if (!on) return; const p = through(turn); W.turn(p); if (W.picked && Math.abs(p - held) * W.rows > 3.2 && performance.now() > quiet) W.pick(null); }
let quiet = 0; const reach = (x) => { quiet = performance.now() + 700; const p = W.where(x); scrollTo({ top: turn.offsetTop + $('.wall').offsetTop + p * (turn.offsetHeight - innerHeight), behavior: 'auto' }); held = p; W.pick(x); };
const best = (v) => { let q = v.toLowerCase().trim(); if (!q) return null; for (let r = q; r.includes('.');) { r = r.slice(r.indexOf('.') + 1); if (byExt.has(r)) return byExt.get(r); } q = q.replace(/^\./, ''); return byExt.get(q) || ITEMS.find((x) => x.ext.startsWith(q)) || ITEMS.find((x) => x.label.toLowerCase().includes(q)) || null; };
look.oninput = () => { const q = look.value.trim(), x = best(q); if (x) reach(x); else if (q) { W.pick(null); h3.textContent = '.' + q.replace(/^\./, ''); say.textContent = 'Not on the list. Drop one on this page anyway, and you will still see its words and its bytes.'; } else { W.pick(null); } }; $('.look').onsubmit = (e) => { e.preventDefault(); look.blur(); };
cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -W.cols, ArrowDown: W.cols }[e.key]; if (!d) return; e.preventDefault(); const c = W.picked ? W.picked.i : Math.round(through(turn) * (W.rows - 1)) * W.cols; reach(ITEMS[clamp(c + d, 0, ITEMS.length - 1)]); });
tellWall(null);

/* ---------- the source ---------- */
const SAID = { sniff: ['holiday.txt was a photograph', 'These lines hold a file’s first bytes against a list of signatures. When one matches, the name gets no say.'], search: ['You asked for the big ones', 'Type size:>10mb in the app and this is where it turns into a limit.'], rename: ['Six names changed together', 'It takes two passes, so files can even swap names. If one fails, Fylz sets about putting the old names back, and says so if any will not go.'], bin: ['Something went in the bin', 'The journal hears about it here, a few lines before the file moves.'], allow: ['What it may touch', 'All five permissions. The internet is for network drives and an AI service, if you connect your own. No analytics library is in the build.'] };
const LOOK = { sniff: ['#1D3156', '#F8EFE2', '#F3C969'], search: ['#2F5FBC', '#F8EFE2', '#FFE09A'], rename: ['#F8EFE2', '#1D3156', '#2455B8'], bin: ['#16233F', '#F8EFE2', '#F3C969'], allow: ['#2F5FBC', '#F8EFE2', '#FFE09A'] }, KEYW = /\b(export|function|const|for|of|if|return|let|null|true|false|val|var|else|check|require|in)\b/g, esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const ink = (l) => { if (/^\s*(\/\*|\*|\/\/|<!--)|-->\s*$/.test(l)) return `<i>${esc(l)}</i>`; return esc(l).replace(/"(?:\\.|[^"\\])*"/g, (m) => `<b>${m}</b>`).split(/(<b>.*?<\/b>)/).map((p) => (p.startsWith('<b>') ? p : p.replace(KEYW, '<em>$1</em>'))).join(''); };
const files = $('.files'); CODE.forEach((c, i) => { const [bg, fg, str] = LOOK[c.k], [t, p] = SAID[c.k], a = document.createElement('article'), name = c.path.split('/').pop(), real = c.lines.filter((l) => l[0]), href = REPO + c.path + '#L' + real[real.length > 3 ? 2 : 0][0]; a.className = 'sheet'; a.style.cssText = `--pl:${bg};--ink:${fg};--str:${str};--n:${i}`; a.innerHTML = `<a class="path" href="${href}">${name}</a><div class="in"><div><h4>${t}</h4><p>${p}</p><a class="txt" href="${href}">See it on GitHub</a></div><pre class="code" tabindex="0" aria-label="${name}">${c.lines.map(([n, l]) => (n ? `<span data-n="${n}">${ink(l) || ' '}</span>` : '<span class="gap"></span>')).join('')}</pre></div>`; files.append(a); });
if (self !== top) $$('a[href^=http]').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
function sheets() { let x = clamp(innerWidth * .05, 26, 96); const A = $$('.sheet'), P = A.map((s) => $('.path', s)), wide = P.reduce((q, p) => q + p.offsetWidth + 36, x) < innerWidth - 20; A.forEach((s, i) => { P[i].style.left = x + 'px'; if (wide) x += P[i].offsetWidth + 36; s.style.top = Math.min(NAR() ? 62 : 64, innerHeight - s.offsetHeight) + 'px'; }); }
$('[data-lines]').textContent = '47,797 lines';
$('[data-copy]').onclick = async (e) => { const b = e.currentTarget, c = $('.cmd code'); try { await navigator.clipboard.writeText(c.textContent); b.textContent = 'Copied'; } catch (x) { const r = document.createRange(); r.selectNodeContents(c); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected'; } setTimeout(() => { b.textContent = 'Copy'; }, 1600); };

/* ---------- the bar takes the color of what is under it ---------- */
const bar = $('.bar'), TONE = [[$('.next'), '#1D3156', '#F8EFE2'], [$('.ask'), '#1D3156', '#F8EFE2'], [$('.foss'), '#1D3156', '#F3C969', 1], [$('.wall'), '#F8EFE2', '#16233F'], [why, '#1D3156', '#F8EFE2'], [rig, '#F8EFE2', '#2F5FBC']]; let tn = null;
function tone() { let t = TONE.find(([e]) => e.getBoundingClientRect().top <= 34) || TONE[5], id = t[1] + t[2]; if (id === tn) return; tn = id; bar.style.setProperty('--bk', t[1]); bar.style.setProperty('--bg', t[2]); bar.style.setProperty('--a', t[3] ? '#1D3156' : ''); bar.style.setProperty('--on-a', t[3] ? '#F8EFE2' : ''); if (!t[3]) { bar.style.removeProperty('--a'); bar.style.removeProperty('--on-a'); } }

/* fylz/#find opens the story at that scene */
const hash = () => { const i = S.findIndex((q) => '#' + q.id === location.hash); if (i > 0) jump(i); };
const relay = () => { measure(); lay(); whyLay(); sheets(); onScroll(); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', relay); document.addEventListener('visibilitychange', wallScroll); addEventListener('hashchange', hash);
relay(); face(); hash(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(relay); addEventListener('load', relay);
