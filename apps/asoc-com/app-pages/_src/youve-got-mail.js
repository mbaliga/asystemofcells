import { $, $$, clamp, through, inView, RM, fitCanvas, chrome } from './lib.js';
import { stage } from './youve-got-mail-rig.js';
import { pile, letter } from './youve-got-mail-post.js';
import { Mail } from './live/youve-got-mail-core.js';
import { build, ACCOUNTS } from './live/youve-got-mail-data.js';
chrome();

/* ---------- the pinned inbox: one envelope in the pile for every new message the app counts ---------- */
const heap = pile($('.pile'), 298), bar = $('.bar'); let n = 298, hits = 0, S = null;
const draw = () => { const s = S && S.scenes[S.now]; heap.set(n, s && s.id === 'find' && S.t > .5 ? hits : 0); };
S = stage({
  rig: $('.rig'), live: 'youve-got-mail', title: 'You’ve got Mail, running over a made-up inbox',
  scenes: [{ id: 'inbox', w: .8 }, { id: 'find', w: 1.5, stop: .7 }, { id: 'short', w: 1.2, stop: .6 }, { id: 'sweep', w: 1.8, stop: .6 }, { id: 'write', w: 1.7, stop: .5 }, { id: 'quiet', w: 1.7, stop: .95 }],
  onTell(d) { if (typeof d.n === 'number') n = d.n; if (typeof d.hits === 'number') hits = d.hits; draw(); },
  onMove: () => { draw(); over(); },
});
/* ---------- a rule: the app's own search, counting ---------- */
const mail = new Mail(build(Date.now(), false).messages, ACCOUNTS), all = mail.search(mail.parse('in:inbox', false), {}), field = $('.field'), dots = fitCanvas(field), sel = $$('.ph select'), was = new Float32Array(all.length);
let hit = new Set(), dr = 0;
const DID = { 'archive it': 'archived', 'star it': 'starred', 'mark it read': 'marked read', 'delete it': 'deleted' };
function rule() { const q = `in:inbox ${sel[0].value} ${sel[1].value}`, r = mail.search(mail.parse(q, false), {}); hit = new Set(r.map((h) => h.id)); $('.tally').innerHTML = `Right now this matches <b>${r.length.toLocaleString('en-US')} ${r.length === 1 ? 'message' : 'messages'}</b> of ${all.length.toLocaleString('en-US')}. ${r.length ? (r.length === 1 ? 'It' : 'They') + ` would be ${DID[sel[2].value]}.` : 'Nothing would happen.'}`; if (!dr) dr = requestAnimationFrame(marks); }
/* old mail on the left, today's on the right; a mark for each */
function marks() {
  const [x, w, h] = dots(), N = all.length, cell = Math.sqrt(w * h / N), rows = Math.max(1, Math.floor(h / cell)), cols = Math.ceil(N / rows), cw = w / cols, ch = h / rows; let go = false; x.clearRect(0, 0, w, h);
  for (let i = 0; i < N; i++) { const on = hit.has(all[N - 1 - i].id) ? 1 : 0; let v = was[i]; if (v !== on) { v = RM.matches ? on : Math.abs(on - v) < .02 ? on : v + (on - v) * .16; was[i] = v; if (v !== on) go = true; } const c = Math.floor(i / rows), r = i % rows, e = Math.min(cw, ch), ew = e * (.34 + .52 * v), eh = ew * .66, X = c * cw + (cw - ew) / 2, Y = r * ch + (ch - eh) / 2; x.fillStyle = v > .5 ? '#1F72E8' : '#A9A9A9'; x.fillRect(X, Y, ew, eh); if (v > .5 && ew > 7) { x.strokeStyle = '#fff'; x.lineWidth = Math.max(1, ew * .07); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + ew / 2, Y + eh * .6); x.lineTo(X + ew, Y); x.stroke(); } }
  dr = go ? requestAnimationFrame(marks) : 0;
}
/* a select is as wide as its longest line unless it is measured */
const ruler = document.createElement('span'); ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit'; $('.rule').append(ruler);
const fit = () => { if (window.CSS && CSS.supports && CSS.supports('field-sizing', 'content')) return; sel.forEach((s) => { ruler.textContent = s.options[s.selectedIndex].text; s.style.width = Math.ceil(ruler.offsetWidth * 1.01) + parseFloat(getComputedStyle(s).fontSize) * .68 + 'px'; }); };
sel.forEach((s) => s.addEventListener('change', () => { fit(); rule(); })); new ResizeObserver(() => { fit(); if (!dr) dr = requestAnimationFrame(marks); }).observe(field); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); rule();

/* ---------- the letter's journey ---------- */
const trip = $('.trip'), env = $('.env'), legs = $$('.leg li'), sig = $('.signal'), AT = [0, .3, .52, .7, .87]; let signal = true, shown = 0, want = 0, tr = 0;
const STUCK = .68;
function travel() { tr = 0; const goal = signal ? want : Math.min(want, STUCK), d = goal - shown; shown = RM.matches || Math.abs(d) < .0015 ? goal : shown + d * .2; letter(env, shown); let k = AT.findLastIndex ? AT.findLastIndex((a) => shown >= a) : AT.reduce((b, a, i) => (shown >= a ? i : b), 0); legs.forEach((l, i) => l.classList.toggle('on', i === k)); sig.classList.toggle('on', shown > .5 && shown < .8 || !signal); if (shown !== goal) tr = requestAnimationFrame(travel); }
const onTrip = () => { if (!inView(trip, 200)) return; want = through(trip); if (!tr) tr = requestAnimationFrame(travel); };
sig.addEventListener('click', () => { signal = !signal; sig.setAttribute('aria-checked', signal); $('span', sig).textContent = signal ? 'Signal is on' : 'Signal is off'; onTrip(); });

/* ---------- stamps: discovery/Providers.kt, and how each one lets you in ---------- */
const APP = 'an app password, which you make on its own site', PLAIN = 'your usual password';
const POST = [['Gmail', 'Sign in with Google, or use ' + APP], ['iCloud', 'Use an app-specific password from your Apple account. Two-factor sign-in has to be on'], ['Outlook.com', 'Sign in with your Microsoft account'], ['Microsoft 365', 'Sign in with your work or school account. Your administrator has to allow mail apps'], ['Yahoo Mail', 'Use ' + APP], ['AOL Mail', 'Use ' + APP], ['Fastmail', 'Use a token from its settings. It speaks JMAP, the newer and quicker way to fetch mail'], ['Proton Mail', 'Works through Proton’s own Bridge, running on a computer on your network'], ['Zoho Mail', 'Switch on IMAP in its settings, then use a password or an app password'], ['GMX', 'Switch on IMAP in its settings first, then use ' + PLAIN], ['WEB.DE', 'Switch on IMAP in its settings first, then use ' + PLAIN], ['mail.com', 'Use ' + PLAIN], ['Yandex Mail', 'Use ' + APP], ['Mail.ru', 'Use ' + APP], ['QQ Mail', 'Switch on IMAP, and use the code it gives you as the password'], ['NetEase Mail', 'Switch on IMAP, and use the code it gives you as the password'], ['Posteo', 'Use ' + PLAIN], ['mailbox.org', 'Use ' + PLAIN], ['Xfinity Connect', 'Switch on access for other mail apps in its settings first'], ['AT&T Mail', 'Make a secure mail key in your profile and use it as the password'], ['T-Online', 'Set a separate email password in its customer center first'], ['Orange', 'Use ' + PLAIN], ['Free', 'Use ' + PLAIN], ['Libero', 'Use ' + PLAIN], ['Seznam', 'Use ' + PLAIN], ['Naver', 'Switch on IMAP in its settings first'], ['Tuta', 0], ['HEY', 0]];
const INK = [['#fff', 0], ['#1F3354', 1], ['#DCE6FF', 0], ['#C23B31', 1], ['#FFF6DD', 0], ['#005475', 1], ['#fff', 0], ['#4A5CBA', 1], ['#C9DDE3', 0]], CUT = [12, 8, 16, 12, 24, 8, 12, 16], sheet = $('.sheet'), how = $('.how');
const tellHow = (i) => { const [a, b] = POST[i]; how.innerHTML = ''; const s = document.createElement('b'); s.textContent = a + '. '; how.append(s, b ? b + '.' : 'It gives no other mail app a way in, so this one cannot open it either. It says so when you type the address.'); $$('button', sheet).forEach((x, j) => x.setAttribute('aria-pressed', i === j)); };
POST.forEach(([a, b], i) => { const e = document.createElement('button'), [c, w] = INK[(i * 5 + (i >> 2)) % INK.length]; e.type = 'button'; e.className = 'st' + (w ? ' w' : '') + (b ? '' : ' no'); e.textContent = a; if (b) e.style.cssText = `--c:${c};--d:${CUT[(i * 3) % CUT.length]}px;--r:${((i * 37) % 9 - 4) * .8}deg`; e.addEventListener('click', () => tellHow(i)); e.addEventListener('pointerenter', (v) => { if (v.pointerType === 'mouse') tellHow(i); }); sheet.append(e); }); tellHow(0);

/* ---------- what leaves the phone: Redactor from mail-ai/Privacy.kt ---------- */
export function redact(text) {
  const F = new Map(), C = {}, tok = (k, o) => { for (const [a, b] of F) if (b === o) return a; C[k] = (C[k] || 0) + 1; const t = `<${k}${C[k]}>`; F.set(t, o); return t; }, dg = (s) => s.replace(/\D/g, '');
  const luhn = (d) => { if (d.length < 13 || d.length > 19) return false; let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let v = +d[i]; if (alt) { v *= 2; if (v > 9) v -= 9; } s += v; alt = !alt; } return s % 10 === 0; };
  let s = text.replace(/https?:\/\/[^\s<>"')]+/g, (u) => { const c = u.search(/[?#]/); return c > 0 ? u.slice(0, c) + '…' : u; });
  s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => tok('email', m)); s = s.replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,4})?\b/g, (m) => tok('iban', m)); s = s.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => (luhn(dg(m)) ? tok('card', m) : m)); s = s.replace(/(?<![\w])\+?\(?\d[\d\s().-]{7,}\d(?![\w])/g, (m) => { const l = dg(m).length; return l >= 9 && l <= 15 ? tok('phone', m) : m; });
  return s.replace(/((?:code|otp|passcode|pin|verification)[^\n\d]{0,24})(\b\d{4,8}\b)/gi, (_, a, b) => a + tok('code', b));
}
const flip = $('.flip'), mine = $('.mine'), theirs = $('.theirs'); let out = false;
const tall = () => { if (window.CSS && CSS.supports && CSS.supports('field-sizing', 'content')) return; mine.style.height = 'auto'; mine.style.height = mine.scrollHeight + 'px'; };
function face() { flip.setAttribute('aria-pressed', out); $('span', flip).textContent = out ? 'What it would be sent' : 'On your phone'; mine.hidden = out; theirs.hidden = !out; if (!out) return; theirs.textContent = ''; let i = 0; redact(mine.value).split(/(<(?:email|iban|card|phone|code)\d+>)/).forEach((p) => { if (!/^<[a-z]+\d+>$/.test(p)) return theirs.append(p); const e = document.createElement('mark'); e.textContent = p; e.style.setProperty('--i', i++); theirs.append(e); }); }
flip.addEventListener('click', () => { out = !out; face(); }); mine.addEventListener('input', tall); addEventListener('resize', tall); tall(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(tall);

/* ---------- the bar takes the color of what is under it, and steps aside for the phone's stage ---------- */
function over() { const u = (e) => { const r = e.getBoundingClientRect(); return r.top < 34 && r.bottom > 34; }, d = $('.trip'), late = S ? S.now > 0 : 0; bar.classList.toggle('dk', u(d) || u($('.veiled'))); bar.classList.toggle('off', innerWidth < 900 && ((u($('.rig')) && late) || (u(d) && through(d) > .01))); }
addEventListener('scroll', () => { onTrip(); over(); }, { passive: true }); addEventListener('resize', () => { onTrip(); over(); }); letter(env, 0); onTrip(); over();
