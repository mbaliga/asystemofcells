// The pinned stage that You've got Mail and Brwzr share: scroll names a scene and says how far through it is; the app in the frame does the rest.
// The frame sits under a clear layer, so a swipe or a wheel always moves the page. The first tap goes through to the app, and then the app is yours until you scroll on.
import { $, $$, clamp, through } from './lib.js';
export function stage({ rig, scenes, live, title, onMove = () => {}, onTell = () => {} }) {
  const hold = $('.hold', rig), box = $('.frame', rig), veil = $('.veil', rig), carry = $('.carry', rig), caps = scenes.map((s) => $(`.c[data-s=${s.id}]`, rig));
  let sum = 0; const total = scenes.reduce((a, s) => a + s.w, 0); scenes.forEach((s) => { s.a = sum / total; sum += s.w; s.b = sum / total; }); rig.style.height = 100 + total * 100 + 'vh'; rig.style.height = `calc(100svh + ${total * 100}vh)`;
  const f = document.createElement('iframe'); f.src = `../live/${live}/index.html?page`; f.title = title; f.allow = 'vibrate'; box.prepend(f);
  let ready = false, now = -1, free = false, at = 0, raf = 0, sent = '';
  const send = (set) => { if (ready) f.contentWindow.postMessage({ set }, '*'); };
  const S = { send, hold, box, get now() { return now; }, get free() { return free; }, t: 0, p: 0, scenes };
  const lock = () => { if (!free) return; free = false; rig.classList.remove('free'); sent = ''; run(true); };
  const open = (pt) => { free = true; at = scrollY; rig.classList.add('free'); send({ hand: pt || 1 }); };
  veil.addEventListener('click', (e) => { const r = f.getBoundingClientRect(), k = f.offsetWidth / r.width || 1; open([(e.clientX - r.left) * k, (e.clientY - r.top) * k]); });
  carry.addEventListener('click', lock); addEventListener('blur', () => setTimeout(() => { if (document.activeElement === f && !free) open(); }));
  function run(fresh) {
    raf = 0; const p = through(rig); let i = scenes.findIndex((s) => p < s.b); if (i < 0) i = scenes.length - 1; const s = scenes[i], t = clamp((p - s.a) / (s.b - s.a)); S.p = p; S.t = t;
    if (free && !fresh) { if (i === now && Math.abs(scrollY - at) < 60) return; free = false; rig.classList.remove('free'); fresh = true; if (document.activeElement === f) f.blur(); }
    if (i !== now) { now = i; caps.forEach((c, j) => { c.classList.toggle('on', j === i); c.inert = j !== i; }); hold.dataset.s = s.id; $$('.i>button[aria-expanded=true]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
    const k = s.id + t.toFixed(3); if (k !== sent || fresh) { sent = k; send({ scene: s.id, t, ...(fresh ? { fresh: 1 } : {}) }); }
    onMove(s, t, p);
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(() => run()); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  addEventListener('message', (e) => { if (e.source !== f.contentWindow || !e.data || e.data.live !== live) return; if (e.data.ready) { ready = true; sent = ''; run(true); box.classList.add('up'); } onTell(e.data); });
  /* page/#sweep opens the story at that scene */
  const jump = () => { const s = scenes.find((q) => '#' + q.id === location.hash); if (s) scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * (s.stop || .5)) * (rig.offsetHeight - innerHeight)); };
  S.take = () => { free = true; at = scrollY; rig.classList.add('free'); };
  addEventListener('hashchange', jump); run(); jump(); S.jump = (id) => { const s = scenes.find((q) => q.id === id); scrollTo(0, rig.offsetTop + (s.a + (s.b - s.a) * (s.stop || .5)) * (rig.offsetHeight - innerHeight)); }; return S;
}
