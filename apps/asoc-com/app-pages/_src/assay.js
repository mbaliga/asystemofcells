import { $, $$, clamp, lerp, sm, RM, chrome } from './lib.js';
import { Plate } from './assay-plate.js';
import * as D from './assay-panels.js';
import { FILES } from './assay-files.js';
import { MODELS, model, MEANING } from './live/assay-core.js';
import { audit, zipDirectory, unpack, parseAxml, parseArsc, rules } from './live/assay-apk.js';
chrome();
const rig = $('.rig'), hold = $('.hold'), caps = $('.caps'), bar = $('.bar'), press = $('.press'), arc = $('.press .arc'), plate = new Plate($('.hold canvas'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SEV = { HIGH: ['High', '<path d="M7 1L13 7L7 13L1 7Z"/>'], MEDIUM: ['Medium', '<path d="M7 1.4L13 12L1 12Z"/>'], LOW: ['Low', '<circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/>'], INFO: ['For information', '<circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/>'] };

/* ---------- the file on the plate ---------- */
const bytes = (n) => { const s = atob(FILES[n]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new File([u], n, { type: 'application/vnd.android.package-archive' }); };
let F = null; // { own, r, lines, steps, final }
async function read(f) {
  const r = await audit(f), zip = await zipDirectory(f), raw = await unpack(f, zip.entries.find((e) => e.name === 'AndroidManifest.xml'), 32 * 1048576); let look = () => null; const ar = zip.entries.find((e) => e.name === 'resources.arsc');
  if (ar) try { const b = await unpack(f, ar, 96 * 1048576); if (b) look = parseArsc(b); } catch (e) { /* names fall back */ }
  const lines = D.manifest(parseAxml(raw), look, r); return { r, lines, steps: D.steps(lines, r) };
}
async function put(f, own) { const x = await read(f), final = own ? x.r : await audit(bytes('sample-mended.apk')); F = { ...x, own, final }; words(); build(); }

/* ---------- words that depend on the file ---------- */
const plural = (n, a, b) => (n === 1 ? a : b), NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
function words() {
  const { r, steps, own } = F, n = steps.length; $$('.c[data-s=lines]').forEach((e) => e.remove()); const at = $('.c[data-s=key]');
  (n ? steps : [{ f: { severity: 'INFO', title: 'Nothing glows', message: 'The quick check found nothing to report. That does not mean the app is clean: it checks the package, not the source.' } }]).forEach(({ f }, i) => {
    const s = document.createElement('section'); s.className = 'c'; s.dataset.s = 'lines'; s.dataset.i = i; s.innerHTML = `<p class="sev"><svg viewBox="0 0 14 14" aria-hidden="true">${SEV[f.severity][1]}</svg>${n ? `${SEV[f.severity][0]}, ${i + 1} of ${n}` : 'Nine checks'}</p><h2>${esc(f.title)}</h2><p>${esc(f.message)}</p>`; caps.insertBefore(s, at);
  });
  $$('[data-name]').forEach((e) => { e.textContent = own ? r.displayName : 'our practice app'; }); hold.classList.toggle('own', own); $('.pick span').textContent = own ? 'Choose another APK' : 'Choose an APK';
}

/* ---------- the story: how long each scene lasts, in screens ---------- */
const K = ['top', 'file', 'lines', 'key', 'old', 'proof', 'again', 'report'], TRAVEL = .72; let sc = {}, m = null, total = 1, spots = [];
const zoneOf = {}; const zone = (s) => zoneOf[s] ?? 400;
const dwell = (k) => ({ top: .12, file: .75, lines: Math.max(1, F.steps.length) * .62, key: 1.25, old: .95, proof: 1.15, again: 1.25, report: .35 })[k];
function build() {
  if (!F) return; const W = hold.clientWidth, H = hold.clientHeight; if (!W || !H) return; const P = clamp(W * .05, 20, 84), N = W < 700; const foot = parseFloat(getComputedStyle(caps).bottom) || 28;
  K.forEach((s) => { zoneOf[s] = H - foot - Math.max(0, ...$$(`.c[data-s=${s}]`).map((e) => e.offsetHeight)) - (N ? 26 : 36); }); m = { W, H, P, N, zone }; plate.size(W, H);
  const L = D.lines(m, F.lines), hitL = (zone('lines') + 70) * .5, camL = F.steps.map((s) => Math.max(0, L.pos[s.at].y - hitL)); if (!camL.length) camL.push(0); L.cams = camL; L.h = camL[camL.length - 1] + H;
  const key = D.key(m); key.shift = Math.max(0, key.pos[key.at[2]].y - (zone('key') - key.s * 1.9)); key.h = H + key.shift; const old = D.old(m); spots = old.spots; const pr = D.proof(m);
  const P0 = { top: D.hero(m), file: D.file(m, F.r), lines: L, key, old, proof: pr, again: { h: H }, report: D.report(m, F.final) }; let y = 0, s0 = 0; sc = {};
  K.forEach((k) => { sc[k] = { fs: P0[k].s, ...P0[k], key: k, top: y, s: s0, d: dwell(k) }; y += P0[k].h; s0 += sc[k].d + TRAVEL; }); total = s0 - TRAVEL; rig.style.height = `${(total + 1) * 100}svh`; done = null; setAgain([]);
  const [px, py, pr0] = pr.at[2], b = Math.max(48, pr0 * .98); press.style.cssText = `left:${px}px;top:${py}px;width:${b * 2}px;height:${b * 2}px`; sc.proof.pun = [px, py, b]; dirty();
}
let done = null; function setAgain(l) { const j = l.join(); if (done === j) return; done = j; Object.assign(sc.again, D.again(m, F.steps, F.lines, l)); }

/* ---------- one frame ---------- */
let raf = 0, want = [0, 0], light = null, free = false, prog = 0, sweep = 0, shake = 0, on = null, dark = null, approved = 0, hz = 1, held = 0, off = 0, last = 0;
const dirty = () => { if (!raf) raf = requestAnimationFrame(frame); };
const where = () => { const s = clamp(-rig.getBoundingClientRect().top / hold.clientHeight, 0, total); for (let i = 0; i < K.length; i++) { const k = sc[K[i]]; if (s <= k.s + k.d || i === K.length - 1) return { i, k: K[i], u: clamp((s - k.s) / k.d), v: 0 }; if (s < k.s + k.d + TRAVEL) return { i, k: K[i], u: 1, v: (s - k.s - k.d) / TRAVEL }; } };
const ends = (k, u) => { const o = sc[k]; if (k === 'lines') { const n = o.cams.length, q = Math.min(n - 1, Math.floor(u * n)), w = u * n - q; return o.cams[q] + (q < n - 1 ? (o.cams[q + 1] - o.cams[q]) * sm(.74, 1, w) : 0); } if (k === 'key') return o.shift * sm(.46, .62, u); return 0; };
function frame(t) {
  raf = 0; if (!m || !sc.top) return; const r = rig.getBoundingClientRect(); if (r.bottom < -40 || document.hidden) return; const { i, k, u, v } = where(), { W, H, N } = m, o = sc[k], nx = sc[K[i + 1]], dt = Math.min(50, t - (last || t)); last = t; let more = false;
  const e = v * v * (3 - 2 * v), cam = nx ? lerp(o.top + ends(k, u), nx.top, lerp(v, e, .5)) : o.top; const hot = [], add = (p, a) => a > .01 && hot.push([p.x0, p.x1, p.y, a]);
  // heat
  let sub = 0; if (k === 'lines' && F.steps.length) { const n = o.cams.length, q = Math.min(n - 1, Math.floor(u * n)), w = u * n - q, key = F.steps[q].k; sub = q; const a = sm(q ? .02 : -.4, q ? .22 : .1, w) * (1 - sm(.74, .96, w) * (q < n - 1 ? 1 : 0)) * (1 - sm(0, .5, v)); let c = 0; F.lines.forEach((l, j) => { if (l.k === key && c < 5) { add({ ...o.pos[j], y: o.pos[j].y + o.top }, a); c++; } }); }
  if (k === 'key') { const at = (j) => ({ ...o.pos[j], y: o.pos[j].y + o.top }); sub = u > .54 ? 1 : 0; add(at(o.at[0]), sm(0, .12, u) * (1 - sm(.44, .56, u))); const b = sm(.56, .7, u) * (1 - sm(0, .5, v)); add(at(o.at[1]), b); add(at(o.at[2]), b); }
  if (k === 'again' || (v > .5 && K[i + 1] === 'again')) { const z = sc.again, uu = k === 'again' ? u : 0, n = z.keys.length, f = z.keys.filter(D.fixable), fin = []; z.keys.forEach((q, j) => { let a = 1; if (D.fixable(q)) { const x = f.indexOf(q), c0 = .22 + .5 * x / f.length; a = 1 - sm(c0, c0 + .5 / f.length, uu); if (uu > c0 + .22 / f.length) fin.push(q); } add({ ...z.pos[j], y: z.pos[j].y + z.top }, a * (k === 'again' ? 1 - sm(.1, .7, v) : sm(.6, 1, v))); }); setAgain(fin); tally(fin, n); sub = fin.length === f.length && uu > .74 ? 1 : 0; }
  if (k === 'proof') sub = approved ? 2 : u > .3 ? 1 : 0;
  // captions
  const shown = v > .74 ? [K[i + 1], 0] : v > .14 ? [null, 0] : [k, sub], id = shown.join(); if (id !== on) { on = id; $$('.c', caps).forEach((c) => c.classList.toggle('on', c.dataset.s === shown[0] && +(c.dataset.i || 0) === shown[1])); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
  // light and dark
  const ex = k === 'key' ? 1 - sm(.3, .8, v) : k === 'old' ? sm(.3, .8, v) : 1, dk = ex < .5 && r.bottom > 40; if (dk !== dark) { dark = dk; hold.classList.toggle('dark', dk); bar.classList.toggle('dark', dk); }
  const past = r.bottom < 62; if (bar.classList.contains('off') !== past) bar.classList.toggle('off', past);
  // the lamp
  const s = -r.top / H, auto = [W * (.5 - .32 * Math.cos(s * 1.15 + .9)), H * .24], g = free ? want : auto; if (!light) light = [-W * .35, H * .2]; const kk = 1 - Math.exp(-dt / (free ? 120 : 260)); if (RM.matches) light = [...g]; else { light[0] += (g[0] - light[0]) * kk; light[1] += (g[1] - light[1]) * kk; if (Math.hypot(g[0] - light[0], g[1] - light[1]) > .7) more = true; }
  // the punch
  const show = k === 'proof' && u > .3 && v < .06 && !approved; press.classList.toggle('on', show); press.tabIndex = show ? 0 : -1; const goal = show ? .62 : 1.6; if (held) { hz = lerp(.62, 0, ring); more = true; } else { hz += (goal - hz) * (RM.matches ? 1 : 1 - Math.exp(-dt / 110)); if (Math.abs(goal - hz) > .01) more = true; } if (approved && off < 1) { off = Math.min(1, off + dt / 420); more = true; } if (!approved) off = 0;
  const pz = sc.proof.pun, vis = (k === 'proof' && u > .22) && (show || held || hz < 1.5 || (approved && off < 1)); const pun = vis && !(approved && off >= 1) ? [pz[0] + off * off * W * .7, pz[1] - v * TRAVEL * H - Math.max(0, hz - .62) * H * .9 - off * 60, hz + off, pz[2]] : [0, 0, 0, 0];
  if (shake > 0) { shake = Math.max(0, shake - dt / 200); more = true; } const jolt = RM.matches ? 0 : Math.sin(shake * 26) * shake * 3;
  const calmA = zone(k), calmB = nx ? zone(K[i + 1]) : calmA, frontF = k === 'top' ? 0 : k === 'file' ? (RM.matches ? 1.1 : sm(-.1, .74, u) * 1.06) : 1.1, frontO = k === 'old' ? .12 + u * 2.4 : k === 'key' ? sm(.7, 1, v) * .12 : 1.1, fr = { file: frontF, old: RM.matches ? 1.1 : frontO }, pan = (q) => ({ key: q.key, top: q.top, h: q.h, list: q.list, front: fr[q.key] });
  const A = pan(o), B = nx && v > 0 ? pan(nx) : A; if (k === 'top' && v > 0) B.front = sm(.6, 1, v) * .12;
  plate.draw({ A, B, cam: cam + jolt, L: [light[0], light[1], Math.max(230, W * .36)], hot, hr: Math.max(N ? 30 : 44, (k === 'again' ? sc.again.fs : k === 'key' ? sc.key.fs : k === 'lines' ? sc.lines.fs : 0) * 1.12), ex, calm: [(v > .5 ? calmB : calmA) + 34, v > .5 ? sm(.5, .78, v) : 1 - sm(.14, .4, v)], pun, mk: [pz[0], pz[1] + sc.proof.top, sc.proof.r * 1.04, approved] });
  if (more) dirty();
}
function tally(fin, n) { const e = $('[data-left]'), left = n - fin.length, t = `${left} of ${n}`; if (e.textContent !== t) { e.textContent = t; $('[data-after]').innerHTML = !n ? 'There was nothing on this file to correct.' : !left ? 'Every line is cold. The corrections are only on this page, so the change in your code is still yours to make.' : F.own ? `${NUM[left] || left} ${plural(left, 'line stays', 'lines stay')} warm. Changing a flag will not settle ${plural(left, 'it', 'them')}. A check can point at a line, and only you know whether it is meant.` : 'One line stays warm. The home screen has to be able to open the app, so that door is open on purpose. A check can point at it, and only you know it is meant.'; } }

/* ---------- the visitor's hands ---------- */
hold.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = hold.getBoundingClientRect(); free = true; want = [e.clientX - b.left, e.clientY - b.top]; dirty(); });
hold.addEventListener('pointerleave', () => { free = false; dirty(); });
addEventListener('scroll', dirty, { passive: true }); document.addEventListener('visibilitychange', dirty); new ResizeObserver(() => build()).observe(hold); plate.onback = build;

// an ember tells its name
const say = $('.which'); hold.addEventListener('click', (e) => { if (!m || on !== 'old,0' || e.target.closest('button,a')) return; const b = hold.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, s = spots.find((q) => x >= q[0] && x < q[0] + q[2] && y >= q[1] && y < q[1] + q[3]); if (s) say.textContent = `${s[4].id}, in ${s[4].lib}. ${{ SEV1: 'The worst kind, severity 1 of 4.', SEV2: 'Severity 2 of 4.', SEV3: 'Severity 3 of 4.' }[s[4].sev]}`; });

// hold to approve: 600 ms, as in the app. Let go early and the ring runs back.
let ring = 0, dir = 0, rt = 0, ac = null; const drawRing = () => arc.setAttribute('stroke-dasharray', `${ring.toFixed(4)} 2`), buzz = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* fine */ } };
function tick(t) { const d = rt ? Math.min(60, t - rt) : 0; rt = t; ring = clamp(ring + (dir > 0 ? d / 600 : -d / 150)); drawRing(); dirty(); if (dir > 0 && ring >= 1) return strike(); if (dir > 0 || ring > 0) requestAnimationFrame(tick); else { rt = 0; held = 0; } }
const down = () => { if (approved || dir > 0) return; dir = 1; held = 1; if (!rt) requestAnimationFrame(tick); buzz(8); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { /* silent */ } }, up = () => { if (dir > 0) dir = -1; };
function strike() { dir = 0; rt = 0; ring = 0; held = 0; hz = 0; approved = 1; shake = 1; press.classList.remove('on'); buzz([14, 40, 30]); clang(); dirty(); setTimeout(() => { drawRing(); }, 300); }
function clang() { if (!ac) return; const t = ac.currentTime + .01, out = ac.createGain(); out.gain.value = .16; out.connect(ac.destination); [[196, .5, .16], [523, .22, .3], [1187, .12, .42], [2210, .07, .3], [3480, .04, .18]].forEach(([f, g, d]) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .003); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + .02); }); }
press.addEventListener('pointerdown', (e) => { if (e.button) return; down(); try { press.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => press.addEventListener(n, up)); press.addEventListener('contextmenu', (e) => e.preventDefault());
press.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } }); press.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });

/* ---------- an APK of the visitor's own ---------- */
const inp = $('#apk'), err = $('.err'); let turn = 0; const goto = (k, u = .3, smooth) => { const s = sc[k]; scrollTo({ left: 0, top: rig.offsetTop + (s.s + s.d * u) * hold.clientHeight, behavior: smooth ? 'smooth' : 'auto' }); };
async function take(f) { if (!f) return; const my = ++turn; hold.classList.add('busy'); err.textContent = ''; $('.pick span').textContent = 'Working on this device'; try { await put(f, true); if (my !== turn) return; approved = 0; goto('file', RM.matches ? .8 : 0); if (!RM.matches) setTimeout(() => goto('file', .9, 1), 60); dirty(); } catch (e) { if (my === turn) { err.textContent = (e && e.message ? e.message.slice(0, 200) : 'This file could not be parsed as an Android APK.'); if (F) words(); goto('top', 0); } } hold.classList.remove('busy'); }
$$('[data-pick]').forEach((b) => b.addEventListener('click', () => inp.click())); inp.addEventListener('change', () => { take(inp.files[0]); inp.value = ''; });
let dn = 0; addEventListener('dragenter', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dn++; hold.classList.add('over'); } }); addEventListener('dragleave', () => { dn = Math.max(0, dn - 1); if (!dn) hold.classList.remove('over'); }); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); dn = 0; hold.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); });

// keep the plate: the last scene as a picture
$('.keep').addEventListener('click', () => {
  if (!F) return; const c = document.createElement('canvas'), p = new Plate(c), W = 540, H = 675, z = { W, H, P: 40, N: true, zone: () => H - 62 }, d = D.report(z, F.final); d.list.push({ t: 'Local quick check by Assay. Nine checks, one file.', x: 40, y: H - 34, s: 17, w: 500, v: [.8, .5, 0] }); const dp = Math.max(2, devicePixelRatio || 1); p.size(W, H); p.q = 2; c.width = W * 2; c.height = H * 2; const A = { key: 'k' + dp, top: 0, h: H, list: d.list }; p.draw({ A, B: A, cam: 0, L: [W * .62, H * .2, 230], pun: [0, 0, 0, 0] });
  c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `assay-${F.final.packageName}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); const g = p.g && p.g.getExtension('WEBGL_lose_context'); if (g) g.loseContext(); }, 'image/png');
});

/* ---------- below the plate ---------- */
const room = $('.live'), veil = $('.veil'); new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !$('iframe', room)) { const f = document.createElement('iframe'); f.src = '../live/assay/index.html'; f.title = 'Assay, running'; f.allow = 'vibrate'; room.prepend(f); } if (!e.isIntersecting) veil.hidden = false; }), { rootMargin: '500px 0px' }).observe(room); veil.addEventListener('click', () => { veil.hidden = true; const f = $('iframe', room); if (f) f.focus(); });
const who = $('.who'), to = $('.to'); MODELS.filter((x) => x !== 'fake').forEach((id, i) => { const o = model(id), b = document.createElement('button'); b.type = 'button'; b.textContent = o.title; b.setAttribute('aria-pressed', !i); b.addEventListener('click', () => { $$('button', who).forEach((q) => q.setAttribute('aria-pressed', q === b)); goes(o); }); who.append(b); if (!i) goes(o); });
function goes(o) { to.innerHTML = o.kind === 'LOCAL' ? `<b>${o.host}</b> Your own machine. Nothing leaves it.` : `<b>${o.host}</b> An outside service, and the only address the key is sent to.`; }

/* assay/#key opens the story at that scene */
const jump = () => { const k = location.hash.slice(1); if (sc[k]) goto(k, { file: .8, lines: .1, key: .3, proof: .6, again: .95 }[k] ?? .5); };
$('[data-approved]').textContent = MEANING.approved;
Promise.all([put(bytes('sample-release-unsigned.apk'), false), document.fonts ? Promise.all(['500 condensed 20px Archivo', '640 condensed 20px Archivo'].map((f) => document.fonts.load(f))).catch(() => 0) : 0]).then(() => { build(); jump(); }); addEventListener('hashchange', jump);
