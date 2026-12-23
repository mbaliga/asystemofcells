// The three acts, each a pure function of how far you are through it, so they run backwards as well.
import { clamp, lerp, sm } from './liftoff-core.js';
const seg = (a, b, v) => clamp((v - a) / (b - a)), typed = (t, a, b, c, d, v) => v < a || v > d ? '' : v < c ? t.slice(0, Math.round(seg(a, b, v) * t.length)) : t.slice(0, Math.round((1 - seg(c, d, v)) * t.length));
/** r: rings fill, f: it types and finds, c: rings turn to rows and more arrive, y: noise folds away and one is answered, a: rows turn to the drawer and it spins. Each 0..1, in that order. */
export function acts(S, { r, f, c, y, a }) {
  S.radar.inn = lerp(.26, 1, sm(0, .85, r)); S.radar.q = typed('mar', .1, .34, .86, .96, f); S.m1 = seg(0, .48, c); S.comms.arr = seg(.52, .98, c); S.comms.sort = seg(0, .3, y); S.comms.reply = seg(.33, .76, y); S.comms.swipe = seg(.82, .99, y); S.m2 = seg(0, .36, a); S.arc.open = S.m2 >= 1 ? 1 : sm(.34, .92, S.m2); S.arc.p = seg(.38, 1, a); S.radar.a = S.m1 < 1 ? 1 : 0; S.glance.a = sm(.1, .7, S.m2); S.glance.lvl = 3.2; S.act = c <= .02 ? 'radar' : S.m1 >= 1 && S.m2 <= 0 ? 'comms' : S.m2 >= 1 ? 'arc' : ''; return S;
}
export { seg };
