import { $$ } from './lib.js';
/* The app's own code runs in a frame of its own. It loads as you come near and is let go when you are far away. */
export const FULL = ['runout', 'liftoff', 'odyssey', 'argonautica', 'picture-this', 'clackpad', 'clavis', 'bocal', 'crocodyl', 'fylz', 'fotoz', 'brwzr', 'youve-got-mail', 'nooz', 'alloy', 'orrery', 'assay', 'ping', 'asom'];
const HOUR = [['Dawn', 'dawn'], ['Noon', 'noon'], ['Golden', 'golden'], ['Dusk', 'dusk'], ['Night', 'night']];
const SKY = ['Weather', 'wxRow', [['Clear', 'clear'], ['Rain', 'rain'], ['Storm', 'storm'], ['Fog', 'fog']], 0];
const SOUND = ['Sound', 'sndRow', [['Off', '0'], ['On', '1']], 0];
export const FRAMES = {
  runout: {}, liftoff: {}, crocodyl: {}, bocal: {},
  'fylz': {}, 'fotoz': {}, 'brwzr': {}, 'youve-got-mail': {}, 'nooz': {}, 'alloy': {}, 'orrery': {}, 'assay': {}, 'ping': {}, 'asom': {},
  odyssey: { row: [['Place', 'modeRow', [['Open sea', 'sea'], ['Islands', 'islands'], ['The fleet', 'fleet'], ['Aiaia', 'aiaia'], ['The strait', 'strait']], 1], ['Hour', 'tmRow', HOUR, 2], SKY, SOUND] },
  argonautica: { row: [['Place', 'modeRow', [['Open sea', 'sea'], ['Islands', 'islands'], ['Clashing Rocks', 'symplegades']], 2], ['Hour', 'tmRow', HOUR, 3], SKY, SOUND] },
  clackpad: { text: 1, row: [
    ['Keys', 'keyStyle', [['Soft', 'soft'], ['Sharp', 'sharp'], ['Jelly', 'jelly'], ['Stone', 'stone']], 0],
    ['Color', 'colorway', [['Black', 'black'], ['Silver', 'silver'], ['Violet', 'violet'], ['Forest', 'forest'], ['Red', 'red']], 0],
    ['Sound', 'sound', [['Thock', 'thock'], ['Clack', 'clack'], ['Click', 'click'], ['Soft', 'soft']], 0],
    ['Columns', 'layoutGeometry', [['Straight', 'ortho'], ['Staggered', 'staggered']], 0]] },
  clavis: { row: [['', '_', [['Cosmos', { view: 'cosmos', mode: 'depth' }], ['Read a comic', { read: 1 }], ['Letters', { view: 'letters' }], ['Paths', { view: 'paths' }]], 0]] }
};
const make = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
export function frame(el, A) {
  const o = FRAMES[A.s], box = make('div', 'fr'), st = {}; let f = null, out = null; el.append(box);
  const send = (set) => { if (f) f.contentWindow.postMessage({ set }, '*'); };
  if (o.text) { out = make('p', 'cp-out'); el.prepend(out); }
  if (o.row) {
    const r = make('div', 'opts');
    o.row.forEach(([n, k, l, on]) => {
      const g = make('p'); g.setAttribute('role', 'group');
      if (n) { const s = make('span'); s.textContent = n; g.setAttribute('aria-label', n); g.append(s); }
      l.forEach(([t, v], i) => {
        const b = make('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', i === on);
        b.addEventListener('click', () => { $$('button', g).forEach((q) => q.setAttribute('aria-pressed', q === b)); const set = typeof v === 'object' ? v : { [k]: v }; Object.assign(st, set); send(set); });
        g.append(b);
      });
      r.append(g);
    });
    el.append(r);
  }
  const open = () => { if (f) return; f = make('iframe'); f.src = `live/${A.s}/index.html` + (A.s === 'clackpad' && box.clientWidth > 700 ? '?mode=landport' : ''); f.title = `${A.n}, running`; f.allow = 'autoplay; vibrate'; box.append(f); };
  const shut = () => { if (!f) return; f.remove(); f = null; box.classList.remove('on'); };
  addEventListener('message', (e) => {
    if (!f || e.source !== f.contentWindow || !e.data || e.data.live !== A.s) return; const d = e.data;
    if (d.ready) { box.classList.add('on'); if (Object.keys(st).length) send(st); }
    if (d.h && o.text) box.style.height = d.h + 'px';
    if (out && d.text !== undefined) {
      out.textContent = '';
      if (d.from !== d.to) { const m = make('mark'); m.textContent = d.text.slice(d.from, d.to); out.append(d.text.slice(0, d.from), m, d.text.slice(d.to)); }
      else out.append(d.text.slice(0, d.cur), make('i'), d.text.slice(d.cur));
    }
  });
  new IntersectionObserver((es) => { if (es[es.length - 1].isIntersecting) open(); }, { rootMargin: '500px 0px' }).observe(el);
  new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) shut(); }, { rootMargin: '1800px 0px' }).observe(el);
}
