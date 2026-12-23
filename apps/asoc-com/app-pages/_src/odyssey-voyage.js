/* The pinned voyage: one live frame behind the words, posters under it, scroll drives the state. Used by the Odyssey and Argonautica pages. */
import { $, $$, clamp, lerp, sm, RM, chrome } from './lib.js';
export function voyage({ S, state, slug, poster, X = {}, onScene = () => {}, onTell = () => {}, send0 = {}, extra = () => ({}), stills = false }) {
  chrome();
  const root = $('.voy'), hold = $('.hold', root), world = $('.world', root), box = $('.frame', root), caps = $$('.c', root), shade = $('.shade', root), touch = $('.touch', root), helm = $('.helm', root), body = $('.body', root), ui = $('.ui', root), marks = $$('.marks a', root), html = document.documentElement;
  const sum = S.reduce((a, s) => a + s.len, 0); let acc = 0; S.forEach((s) => { s.a = acc / sum; acc += s.len; s.b = acc / sum; }); root.style.height = `calc(${sum * 100}svh + 100svh)`;
  let fr = null, live = false, gone = stills || html.classList.contains('posters'), wide = innerWidth > 860 || innerWidth / innerHeight > 1.15, now = -1, u = 0, inside = true, free = false, tau = 0, last = '', off = { az: 0, pitch: 0 }, pe = 0, raf = 0;
  const send = (o) => { if (live) fr.contentWindow.postMessage({ set: o }, '*'); };

  /* ---------- posters: two sheets that change places ---------- */
  const sheets = $$('.still', world), pic = $('.pstill', root); let top = 0, shown = '', pshown = '';
  const src = (n, ph) => `img/${n}${ph ? '' : wide ? '-w' : '-p'}.webp`;
  function still() {
    if (live) return; const s = S[now], n = poster(s, u, X), ph = !!s.phone;
    if (ph) { if (n !== pshown) { pshown = n; pic.src = src(n, 1); } return; } if (n === shown) return; shown = n; top ^= 1; const im = sheets[top], was = sheets[top ^ 1]; const so = im.parentNode.querySelector('source'); if (so) so.remove();
    im.style.transition = 'none'; im.classList.remove('on'); im.style.zIndex = 1; was.style.zIndex = 0; void im.offsetWidth; im.style.transition = ''; /* the new sheet fades in over the old one, so the sea never blinks */
    im.onload = () => { if (shown === n) im.classList.add('on'); }; im.src = src(n); if (im.complete && im.naturalWidth) im.onload();
    const nx = S[now + 1]; if (nx) new Image().src = src(poster(nx, 0, X), nx.phone);
  }

  /* ---------- the live frame ---------- */
  function start() {
    if (fr || gone || !inside) return; fr = document.createElement('iframe'); fr.title = `${slug === 'odyssey' ? 'Odyssey' : 'Argonautica'} wallpaper, running`; fr.tabIndex = -1; fr.setAttribute('allow', 'autoplay'); fr.src = `../live/${slug}/index.html`; box.append(fr);
    setTimeout(() => { if (!live) drop(); }, 12000);
  }
  function drop() { gone = true; live = false; if (fr) { fr.remove(); fr = null; } html.classList.remove('live'); html.classList.add('posters'); if (helm) helm.hidden = true; shown = pshown = ''; still(); }
  addEventListener('message', (e) => {
    if (!fr || e.source !== fr.contentWindow || !e.data || e.data.live !== slug) return; const d = e.data;
    if (d.shown) { if (!d.gl) { drop(); return; } if (live) return; live = true; last = ''; if (RM.matches) send({ still: 1 }); if (Object.keys(send0).length) send(send0); go(true); setTimeout(() => { html.classList.add('live'); if (helm) helm.hidden = false; }, 250); }
    onTell(d, send);
  });

  /* ---------- scroll ---------- */
  function go(hard) {
    if (now < 0) return; const s = S[now], st = state(s, u, wide, X), c = st.cam; c.az += off.az; c.pitch = clamp(c.pitch + off.pitch, 24, 80); const o = { ...st, ...extra(s, u) }, k = JSON.stringify(o); if (k === last && !hard) { still(); return; } last = k; o.tau = tau || .42; if (hard) o.hard = 1; send(o); still();
  }
  function shape() {
    if (!ui) return; /* the world closes to the size of a phone and opens again */
    const W = hold.clientWidth, H = hold.clientHeight, h = wide ? H * .84 : Math.min(H * (H < 680 ? .5 : .56), (W - 90) * 2.05), w = h * .485, x = W * (wide ? .7 : .5) - w / 2, y = wide ? H * .5 - h / 2 + 12 : 68, e = pe;
    if (e <= .001) { world.style.clipPath = ''; body.style.opacity = 0; ui.style.opacity = 0; pic.style.opacity = 0; }
    else { const t = y * e, l = x * e, r = (W - x - w) * e, b = (world.clientHeight - y - h) * e, R = w * .13; world.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round ${R * e}px)`; body.style.opacity = sm(.86, 1, e); ui.style.opacity = sm(.8, 1, e); pic.style.opacity = live ? 0 : sm(.7, 1, e); }
    for (const el of [ui, pic]) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.setProperty('--pw', w + 'px'); }
    const b = Math.max(6, w * .035); Object.assign(body.style, { left: x - b + 'px', top: y - b + 'px', width: w + 2 * b + 'px', height: h + 2 * b + 'px', borderRadius: w * .13 + b + 'px' });
    if (shade) shade.style.opacity = 1 - e;
  }
  function onScroll() {
    const r = root.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, .99999), was = inside; inside = r.bottom > 40 && r.top < innerHeight; let i = S.findIndex((s) => p < s.b); if (i < 0) i = S.length - 1; const s = S[i]; u = (p - s.a) / (s.b - s.a);
    const first = S.findIndex((q) => q.phone); if (first >= 0) { const a = S[first].a, ln = .3 / sum; pe = sm(a - ln * .4, a + ln * .8, p); }
    if (i !== now) { const d = i - now; now = i; if (free) setFree(false); off.az = off.pitch = 0; tau = 0; caps.forEach((c) => c.classList.toggle('on', c.dataset.s === s.id)); const cur = marks.filter((m) => S.findIndex((q) => '#' + q.id === m.hash) <= i).pop(); marks.forEach((m) => m.classList.toggle('on', m === cur)); $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); html.dataset.scene = s.id; onScene(s, d, send); }
    if (was !== inside) { send({ run: inside ? 1 : 0 }); html.classList.toggle('past', !inside); if (inside) start(); }
    root.style.setProperty('--p', p.toFixed(4)); shape(); go();
  }
  const tick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); }); };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => { const w = innerWidth > 860 || innerWidth / innerHeight > 1.15; if (w !== wide) { wide = w; shown = ''; } last = ''; tick(); });

  /* ---------- take the camera: a sideways drag turns the ship at any time and never stops the page; a tap gives you both axes ---------- */
  let d0 = null; const setFree = (v) => { free = v; touch.classList.toggle('free', v); if (helm) { helm.setAttribute('aria-pressed', v); helm.textContent = v ? 'Let go' : 'Take the helm'; } if (!v) { off.az = off.pitch = 0; tau = .5; } };
  touch.addEventListener('pointerdown', (e) => { if (!live || e.button) return; d0 = { x: e.clientX, y: e.clientY, az: off.az, pi: off.pitch, t: performance.now(), m: 0 }; });
  addEventListener('pointermove', (e) => { if (!d0) return; const dx = e.clientX - d0.x, dy = e.clientY - d0.y; if (Math.hypot(dx, dy) > 7) d0.m = 1; if (!d0.m) return; tau = .1; off.az = d0.az - dx * .32; if (free) off.pitch = d0.pi + dy * .16; last = ''; go(); });
  const up = () => { if (!d0) return; if (!d0.m && performance.now() - d0.t < 350) { setFree(!free); last = ''; go(); } d0 = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', () => { d0 = null; });
  if (helm) { helm.addEventListener('click', () => { setFree(!free); last = ''; go(); }); helm.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-9, 0], ArrowRight: [9, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key]; if (!k) return; e.preventDefault(); if (!free) setFree(true); tau = .25; off.az += k[0]; off.pitch = clamp(off.pitch + k[1], -30, 45); last = ''; go(); }); }

  if (gone) html.classList.add('posters');
  const jump = (id, smooth, f = .4) => { const s = S.find((q) => '#' + q.id === id); if (!s) return false; scrollTo({ top: root.offsetTop + (s.a + (s.b - s.a) * (s.id === S[0].id ? 0 : f)) * (root.offsetHeight - innerHeight), behavior: smooth && !RM.matches ? 'smooth' : 'auto' }); return true; };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && jump(a.hash, a.dataset.smooth !== undefined)) { e.preventDefault(); history.replaceState(null, '', a.hash); } });
  addEventListener('hashchange', () => jump(location.hash));
  jump(location.hash); onScroll();
  if (document.readyState === 'complete') setTimeout(start, 60); else addEventListener('load', () => setTimeout(start, 60));
  return { go: () => { last = ''; go(); }, send, get live() { return live; }, get u() { return u; }, get scene() { return S[now]; }, jump };
}
