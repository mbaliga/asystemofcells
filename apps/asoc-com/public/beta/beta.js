{
const B = window.ASOC_BETA, $ = (s) => document.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const PEOPLE = 12, DAYS = 14, KEY = 'asoc-beta';

/* ---------- what this browser remembers: steps tapped, per app. Nothing leaves it ---------- */
let mem = { group: 0, apps: {} };
try { const m = JSON.parse(localStorage.getItem(KEY)); if (m && m.apps) mem = m; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const dayOf = (slug) => { const g = mem.apps[slug]?.get; return g ? Math.min(DAYS, Math.max(1, today() - g + 1)) : 0; };

/* ---------- the steps ---------- */
const apps = B.apps.filter((a) => a.ready);
const from = () => apps.find((a) => '#' + a.slug === location.hash);
let app = from() || apps.find((a) => dayOf(a.slug)) || apps[0];
const links = (a) => ({ group: B.group.open && B.group.url, test: `https://play.google.com/apps/testing/${a.id}`, get: `https://play.google.com/store/apps/details?id=${a.id}` });
const done = (k) => !!app && (k === 'group' ? !!mem.group : !!mem.apps[app.slug]?.[k]);
const mark = (k, on) => { if (k === 'group') mem.group = on ? 1 : 0; else (mem.apps[app.slug] ??= {})[k] = on ? (k === 'get' ? today() : 1) : 0; keep(); draw(); };
const NAME = { group: 'Join the testers', test: 'Say yes to the test', get: 'Install it' };

$('#names').innerHTML = apps.map((a) => `<button type="button" data-app="${a.slug}"><img src="${document.documentElement.dataset.up ?? '../'}logos/${a.slug}.webp" alt=""><span>${a.name}</span></button>`).join('');
$('#days').innerHTML = '<i></i>'.repeat(DAYS);

function draw() {
  if (!app) { $('#which').textContent = 'The first tests open here soon'; $('#steps').hidden = $('.same').hidden = true; return; }
  document.querySelectorAll('[data-app]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.app === app.slug));
  $('#about').innerHTML = `${app.line} <span>${app.needs}.</span>`;
  const to = links(app), closed = app.via === 'group';
  let now = true;
  document.querySelectorAll('.steps li').forEach((li) => {
    const k = li.dataset.k, skip = !closed && (k === 'group' || k === 'keep');
    li.classList.toggle('skip', skip); if (skip) return;
    const ok = k === 'keep' ? false : done(k), n = li.querySelector('.n'), a = li.querySelector('.go');
    n.setAttribute('aria-pressed', ok); n.setAttribute('aria-label', `${NAME[k] || 'Keep it'}: ${ok ? 'done, tap to undo' : 'mark as done'}`);
    li.classList.toggle('now', !ok && now); if (!ok) now = false;
    if (a) { if (to[k]) { a.href = to[k]; } else { a.removeAttribute('href'); a.textContent = 'Opens soon'; } }
  });
  const d = dayOf(app.slug);
  [...$('#days').children].forEach((c, i) => c.classList.toggle('on', i < d));
  $('#days').setAttribute('aria-label', d ? `Day ${d} of ${DAYS}, counted from when you marked Install as done` : `${DAYS} days, none counted yet`);
  $('#mail').href = 'mailto:nooz@asystemofcells.com?subject=' + encodeURIComponent(app.name + ' beta') + '&body=' + ['What I did:', '', 'What happened:', '', 'What I expected:', '', 'My phone and its Android version: ' + phone].map(encodeURIComponent).join('%0D%0A');
  sheet.mine(d);
}
$('#names').addEventListener('click', (e) => { const b = e.target.closest('[data-app]'); if (b) { app = apps.find((a) => a.slug === b.dataset.app); draw(); } });
$('#steps').addEventListener('click', (e) => {
  const li = e.target.closest('li'); if (!li) return;
  if (e.target.closest('.go[href]')) mark(li.dataset.k, true);
  else if (e.target.closest('.n')) mark(li.dataset.k, !done(li.dataset.k));
});
addEventListener('hashchange', () => { const a = from(); if (a) { app = a; draw(); $('#join').scrollIntoView(); } });

/* ---------- who is looking: one line of help, worked out here and sent nowhere ---------- */
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), droid = /Android/.test(ua);
let phone = '';
if (!droid) { const w = $('#where'); w.hidden = false; w.textContent = ios ? 'You’re on an Apple device, and these are Android apps. Open this page on an Android phone to install one.' : 'You’re on a computer. Do the first two steps here if you like, then open this page on your Android phone to install.'; }
else navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).then((v) => { if (v.model) { phone = `${v.model}, Android ${parseInt(v.platformVersion)}`; draw(); } }).catch(() => {});

/* ---------- the tissue: a Voronoi sheet stretched like onion skin, walls set back, corners rounded ---------- */
const sheet = (() => {
  const svg = $('#tissue');
  const rnd = ((s) => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0) >>> 0) / 4294967296)(41);
  const sites = [...Array(PEOPLE)].map((_, r) => [...Array(DAYS)].map((_, c) => [c + .5 + (r % 2 ? .17 : -.17) + (rnd() - .5) * .34, r + .5 + (rnd() - .5) * .3]));
  const T = [...Array(PEOPLE)].map((_, i) => 't' + i);
  let you = 7, shown = calm ? DAYS : 0, day = 0, W = 0, H = 0, w0 = 0, h0 = 0;
  const cut = (P, nx, ny, d) => { const o = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = p[0] * nx + p[1] * ny - d, b = q[0] * nx + q[1] * ny - d; if (a <= 0) o.push(p); if (a * b < 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
  function shape(r, c, cw, ch, gap) {
    const x = sites[r][c][0] * cw, y = sites[r][c][1] * ch; let P = [[gap, gap], [W - gap, gap], [W - gap, H - gap], [gap, H - gap]];
    for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const s = (i || j) && sites[r + j]?.[c + i]; if (!s) continue;
      let nx = (s[0] - sites[r][c][0]) / cw, ny = (s[1] - sites[r][c][1]) / ch; const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      P = cut(P, nx, ny, (x + s[0] * cw) / 2 * nx + (y + s[1] * ch) / 2 * ny - gap); }
    P = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1; });
    const R = Math.min(cw, ch) * .34, f = (v) => v.toFixed(1); let d = '';
    P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ta = Math.min(R, la * .46) / la, tb = Math.min(R, lb * .46) / lb;
      d += `${i ? 'L' : 'M'}${f(p[0] + (a[0] - p[0]) * ta)} ${f(p[1] + (a[1] - p[1]) * ta)}Q${f(p[0])} ${f(p[1])} ${f(p[0] + (b[0] - p[0]) * tb)} ${f(p[1] + (b[1] - p[1]) * tb)}`; });
    return [d + 'Z', x, y];
  }
  // one texture for each of the others, so a row reads as a person
  const pat = (i, s, body, a = 0) => `<pattern id="t${i}" width="${s}" height="${s}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})">${body}</pattern>`;
  const dot = (x, y, r) => `<circle class="ink" cx="${x}" cy="${y}" r="${r}"/>`, pen = (d) => `<path class="pen" d="${d}"/>`;
  const DEFS = '<defs>' + [
    [5, dot(1.2, 1.2, .8) + dot(3.7, 3.7, .8)], [4, pen('M0 2H4'), 45], [9, dot(2, 3, 1.5) + dot(6.5, 7, .9)], [7, pen('M0 3.5H4'), 20], [3.4, dot(1.2, 1.2, .75)], [6, pen('M3 0V6M0 3H6'), 30],
    [8, `<circle class="pen" cx="4" cy="4" r="2.2"/>`], [6, pen('M0 3H6'), -60], [11, dot(3, 3, 2.2) + dot(8.5, 8.5, 2.2)], [6, pen('M3 0V6')], [7, dot(1, 1, .8) + dot(4, 5, .8) + dot(6, 2, .5)], [5, pen('M0 2.500H3'), -35]
  ].map((p, i) => pat(i, ...p)).join('') + '</defs>';
  function build() {
    W = svg.clientWidth; H = svg.clientHeight; if (!W || !H || (W === w0 && Math.abs(H - h0) < 90 && w0)) return; w0 = W; h0 = H;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
    const cw = W / DAYS, ch = H / PEOPLE, gap = W < 700 ? 1.3 : 2; let s = DEFS;
    for (let r = 0; r < PEOPLE; r++) for (let c = 0; c < DAYS; c++) { const [d, x, y] = shape(r, c, cw, ch, gap); s += `<path class="o" d="${d}"/><path class="f" data-r="${r}" data-c="${c}" d="${d}"/><circle class="nuc" data-r="${r}" data-c="${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(Math.min(cw, ch) * .2).toFixed(1)}"/>`; }
    svg.innerHTML = s; paint();
  }
  function paint() {
    svg.querySelectorAll('.f').forEach((p) => { const r = +p.dataset.r, me = r === you; p.classList.toggle('you', me); p.style.fill = me ? '' : `url(#${T[r]})`; p.classList.toggle('on', +p.dataset.c < (me && day ? Math.min(day, shown) : shown)); });
    const last = Math.min(day || shown, shown) - 1; svg.querySelectorAll('.nuc').forEach((n) => n.classList.toggle('on', +n.dataset.r === you && +n.dataset.c === last));
    $('#mine').textContent = day ? `you, on day ${day}` : 'one row is you';
  }
  const pick = (e) => { const b = svg.getBoundingClientRect(), r = Math.min(PEOPLE - 1, Math.max(0, Math.floor((e.clientY - b.top) / b.height * PEOPLE))); if (r !== you) { you = r; paint(); } };
  svg.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && pick(e)); svg.addEventListener('click', pick);
  const sized = new ResizeObserver(build); sized.observe(svg); build();
  if (!calm) { const t = setInterval(() => { shown++; paint(); if (shown >= DAYS) clearInterval(t); }, 170); }
  return { mine(d) { if (d !== day) { day = d; paint(); } } };
})();
draw();
if (from()) $('#join').scrollIntoView();
}
