import { $, $$, clamp } from './lib.js';
import { APPS, HUB } from '../plan/data.js';
import { P } from './play3.js';
import { FULL, FRAMES, frame } from './frames.js';
const main = $('main'), list = $('.list');
const DRAWN = 'fylz fotoz brwzr youve-got-mail nooz alloy orrery assay ping asom asystemofmodels'.split(' ');
const only = new URLSearchParams(location.search).get('only'); if (only) document.body.classList.add('one');
APPS.filter((A) => !only || only.split(',').includes(A.s)).forEach((A, i) => {
  const s = document.createElement('section'); s.id = A.s; s.className = 'app' + (A.light ? ' li' : ''); s.style.cssText = `--g:${A.g};--k:${A.k};--a:${A.a}`;
  const touch = matchMedia('(pointer:coarse)').matches, hd = (touch && A.ht) || A.h, tr = (touch && A.tryt) || A.try; if (FULL.includes(A.s)) s.classList.add('full');
  s.innerHTML = `<div class="live ${A.s}"></div><div class="say"><p class="n"><img src="logos/${A.s}.webp" alt="" width="34" height="34" loading="lazy">${A.n}</p><h2>${hd}</h2><p class="try">${tr}</p>${DRAWN.includes(A.s) ? '<p class="dr">Drawn for this board. The real app goes here next.</p>' : ''}${A.done ? '<a class="go" href="#open">Open the finished page</a>' : ''}<div class="more"><p class="best"><b>Best page today: ${A.best[0]}.</b> ${A.best[1]}</p><details><summary>The page, section by section</summary><ol>${A.beats.map(([t, b]) => `<li><b>${t}:</b> ${b}</li>`).join('')}</ol></details>${A.credit ? `<p class="cr">${A.credit}</p>` : ''}</div></div>`;
  main.append(s); const live = $('.live', s); try { if (FRAMES[A.s]) frame(live, A); else P[A.s](live, A); } catch (e) { console.error(A.s, e); }
  const a = document.createElement('a'); a.href = '#' + A.s; a.innerHTML = `<img src="logos/${A.s}.webp" alt="" width="40" height="40">${A.n}`; list.append(a);
});
const hub = $('.hub'); HUB.forEach(([s, n, t]) => { hub.insertAdjacentHTML('beforeend', `<p><img src="logos/${s}.webp" alt="" width="44" height="44"><span><b>${n}</b> ${t}</span></p>`); });
const fr = $('#frame'), back = $('.back'); let keep = 0;
const route = () => { const on = location.hash === '#open'; if (on && !$('iframe', fr)) { keep = scrollY; const f = document.createElement('iframe'); f.src = 'runout/index.html'; f.title = 'Runout'; f.allow = 'autoplay'; fr.append(f); } if (!on) { const f = $('iframe', fr); if (f) { f.remove(); scrollTo(0, keep); } } fr.hidden = !on; back.hidden = !on; document.body.style.overflow = on ? 'hidden' : ''; };
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href'); if (h === '#open') { e.preventDefault(); history.replaceState(null, '', '#open'); route(); } else { const t = $(h); if (t) { e.preventDefault(); t.scrollIntoView({ block: 'start' }); } } });
back.addEventListener('click', () => { history.replaceState(null, '', '#'); route(); }); addEventListener('hashchange', route); route(); { const t = location.hash.length > 1 && location.hash !== '#open' && document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 80); }
