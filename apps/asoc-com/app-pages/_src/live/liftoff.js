// The board's piece: the same phone and the same three acts as the page, with a slider to run them by hand.
import { clamp, lerp, sm } from './liftoff-core.js';
import { mount, blank } from './liftoff-rig.js';
import { acts, seg } from './liftoff-acts.js';
import { A } from './liftoff-data.js';
const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)'), bar = $('.run input'), tabs = [...document.querySelectorAll('.run button')];
/* where each button lands: Radar full, the list with everything in, the wheel open */
const AT = { radar: .3, comms: 1.42, arc: 2.45 }; let pos = calm.matches ? .3 : .06, to = AT.radar, own = false, hold = 0, prev = pos, wheel = 0;
const go = (v, mine = true) => { to = clamp(v, 0, 3); if (mine) own = true; }; let last = 0;
function plan({ w, h, t, rm }) {
  const dt = Math.min(.05, t - last); last = t; const d = to - pos; pos += rm ? d : Math.sign(d) * Math.min(Math.abs(d), Math.max(.12, Math.abs(d) * (hold ? 14 : 2.4)) * dt); const moved = pos - prev; prev = pos;
  const S = blank(), wide = w >= 620, foot = 76, a = clamp(pos), b = clamp(pos - 1), c = clamp(pos - 2), hiW = wide ? 0 : sm(.02, .3, c); S.cs = 1.1; S.rs = wide ? 1.35 : 1.45; S.radar.trav = pos * 160;
  acts(S, { r: a * 2.4, f: seg(.36, 1, a), c: seg(0, .42, b), y: seg(.42, 1, b), a: c });
  const u = wide ? Math.min((h - foot - 24) / 822.6, 1.15) : Math.min(w * .86 / 384, (h - foot - 14) / (822.6 * .66)), lo = 14 + 411.3 * u, hi = h - foot - 6 - 411.3 * u, pose = { x: w / 2, y: wide ? (h - foot) / 2 + 2 : lerp(lo, hi, hiW), u, th: wide ? lerp(-.24, .06, sm(0, 2, pos)) : lerp(-.12, .04, sm(0, 2, pos)) };
  const k = pos < 1 ? 'radar' : pos < 2 ? 'comms' : 'arc'; if (k !== plan.k) { plan.k = k; tabs.forEach((q) => q.setAttribute('aria-pressed', String(q.dataset.a === k))); } if (!hold) bar.value = pos.toFixed(3);
  return { S, pose, moved, sweep: (rm ? 0 : t * Math.PI / 3) + pos * 5, sky: { alt: 0, hy: (h - foot - 6) / h, sun: 0 }, reach: [0, h - foot], fade: wide ? null : [[h - foot - lerp(70, 4, hiW), h - foot + lerp(-4, 4, hiW), 1], [56, 0, hiW]] };
}
const rig = mount($('.stage'), { logos: '../../logos/', plan, calm });
tabs.forEach((q) => q.addEventListener('click', () => go(AT[q.dataset.a])));
bar.addEventListener('input', () => { hold = 1; go(+bar.value); }); for (const e of ['change', 'pointerup', 'blur']) bar.addEventListener(e, () => { hold = 0; });
window.onset = (o) => {
  const k = { radar: 0, comms: 1, arc: 2, apps: 2 }[o.act ?? o.mode]; if (k !== undefined) go(k + (o.p === undefined ? AT[['radar', 'comms', 'arc'][k]] - k : clamp(+o.p || 0, 0, .999))); else if (o.p !== undefined && o.act === undefined) go((+o.p || 0) * 3);
  if (o.q !== undefined) { go(.34); rig.setQ(String(o.q)); } if (o.launch) rig.launch(A[o.launch] || A['Odyssey']);
};
