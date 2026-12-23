// Bocal's alto in 3D: the camera, the finishes from the app's Look panel, and which keys face the viewer.
import { V, mm, T4, S4, hex, persp, look, at } from './live/gl3.js';
export const DIST = 11.6, FOV = .70, PITCH = .05, ASPECT = .74, N = 36, YAWS = Array.from({ length: N }, (_, i) => -Math.PI + (i / N) * 2 * Math.PI);
const f = (name, body, metal, rough, key, km = .92) => ({ name, body: [hex(body), metal, rough], keywork: [hex(key), km, .2], mouthpiece: [hex(0x0c0a09), .05, .45], ligature: [hex(0xbec4c9), .85, .24] });
/* model-looks.ts: SAX_BODY_FINISHES with SAX_KEYWORK_FINISHES */
export const FINISH = [f('Classic gold', 0xb47d20, .82, .26, 0xc8922f), f('Gold and silver', 0xb47d20, .82, .26, 0xbec4c9), f('Rose and gold', 0x9f145c, .55, .30, 0xc8922f), f('Noir and gold', 0x050506, .55, .26, 0xc8922f), f('Unlacquered', 0xc8a877, .55, .50, 0xc8922f), f('Vintage', 0x6b4a26, .60, .46, 0xc8922f)];
const role = (n) => /Object_2/.test(n) ? 'body' : n === 'Object_5' ? 'mouthpiece' : n === 'Object_6' ? 'ligature' : 'keywork';
export async function horn(R, b64) { const m = await R.model(b64), s = V.sub(m.hi, m.lo), k = 7.1 / Math.max(...s), c = V.mul(V.add(m.hi, m.lo), .5 * k); return { m, M: mm(T4([-c[0], -c[1] + .05, -c[2]]), S4(k)) }; }
export const eye = (yaw) => [Math.sin(yaw) * Math.cos(PITCH) * DIST, .2 + Math.sin(PITCH) * DIST, Math.cos(yaw) * Math.cos(PITCH) * DIST];
export function drawHorn(R, S, yaw, fin) { R.begin(eye(yaw), [0, .05, 0], FOV, .5, 60); S.m.parts.forEach((q) => { const l = fin[role(q.name)]; R.draw(q, S.M, { base: l[0], metal: l[1], rough: l[2] }); }); }
/** the same camera as plain arithmetic, for the marks over the horn */
export function seen(yaw, w, h) { const vp = mm(persp(FOV, w / h, .5, 60), look(eye(yaw), [0, .05, 0])); return (p) => { const c = at(vp, p); return [(c[0] / c[3] * .5 + .5) * w, (.5 - c[1] / c[3] * .5) * h, c[3]]; }; }
export const facing = (key, yaw) => { const n = key.side === 'back' ? [0, 0, -1] : key.side === 'left' ? [-.8, 0, .6] : key.side === 'right' ? [.8, 0, .6] : [0, 0, 1], e = eye(yaw), q = V.norm([e[0], 0, e[2]]); return Math.max(0, Math.min(1, V.dot(n, q) * 1.6 + .15)); };
