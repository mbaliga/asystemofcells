// One athlete for all four sports: a skeleton that reaches where it is told, and the clothes it wears. The mesh is the left half of a body (sculpted by figure/body.py) drawn twice.
import { V, mm, T4, S4 } from './live/gl3.js';
export const WZ = -.70;
const { sub, add, mul, dot, cross, norm, mix } = V, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, r2 = Math.SQRT1_2;
/* rest skeleton, own left at +x, facing +z */
export const SH = [.150, 1.425, -.010], HIP = [.088, .945, 0], U = .275, F = .262, TH = .435, SN = .430, AD = [r2, -r2, 0];
const EL = add(SH, mul(AD, U)), WR = add(EL, mul(AD, F)), KN = add(HIP, [.012, -TH, .006]), AN = add(KN, [.004, -SN, -.014]), PIV = { 1: [0, 1.03, 0], 2: [0, 1.17, -.01], 3: [0, 1.475, -.012], 4: [0, 1.565, 0] };
/* rotations are three columns */
const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ap = (R, p) => [0, 1, 2].map((i) => R[0][i] * p[0] + R[1][i] * p[1] + R[2][i] * p[2]), X = (A, B) => B.map((c) => ap(A, c)), tr = (R) => [0, 1, 2].map((i) => [R[0][i], R[1][i], R[2][i]]);
export const turn = (ax, a) => { const c = Math.cos(a), s = Math.sin(a), [x, y, z] = ax, t = 1 - c; return [[t * x * x + c, t * x * y + s * z, t * x * z - s * y], [t * x * y - s * z, t * y * y + c, t * y * z + s * x], [t * x * z + s * y, t * y * z - s * x, t * z * z + c]]; };
export const euler = ([y = 0, p = 0, r = 0]) => X(turn([0, 1, 0], y), X(turn([1, 0, 0], p), turn([0, 0, 1], r)));
const least = (a, b) => { const c = cross(a, b), s = Math.hypot(...c), d = dot(a, b); return s < 1e-6 ? I : turn(mul(c, 1 / s), Math.atan2(s, d)); };
const frame = (d, f) => { const y = mul(d, -1), z = norm(sub(f, mul(d, dot(f, d)))), x = cross(y, z); return [x, y, z]; };
const put = (R, rest, w) => { const o = sub(w, ap(R, rest)); return new Float32Array([...R[0], 0, ...R[1], 0, ...R[2], 0, ...o, 1]); }, on = (m, p) => [0, 1, 2].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
/** two bones from a to b, bending towards pole */
const reach = (a, b, l1, l2, pole) => { let d = sub(b, a), n = Math.hypot(...d); const mx = (l1 + l2) * .9995; if (n > mx) { b = add(a, mul(d, mx / n)); d = sub(b, a); n = mx; } const x = mul(d, 1 / n), k = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), p = norm(sub(pole, mul(x, dot(pole, x)))); return [add(add(a, mul(x, k)), mul(p, h)), b]; };
const halfway = (A, B) => { const m = [0, 1, 2].map((i) => norm(add(A[i], B[i]))), z = norm(cross(m[0], m[1])); return [m[0], cross(z, m[0]), z]; };
/**
 * pose: pel (where the hips are), hip/chest/head turns as [yaw, pitch, roll], L and R each with hand (wrist) and elbow (the way it points) or el/wr given outright,
 * foot (ankle), toe [yaw, pitch], knee (the way it points), twist of the hand, sh a shift of the shoulder.
 */
export function rig(o) {
  const RP = euler(o.hip || [0, 0, 0]), RC = euler(o.chest || o.hip || [0, 0, 0]), RH = euler(o.head || o.chest || [0, 0, 0]), at = o.at || [0, 0, 0], W = (p) => add(p, at), m0 = put(RP, [0, .945, 0], W(o.pel)), RW = halfway(RP, RC), m1 = put(RW, PIV[1], on(m0, PIV[1])), m2 = put(RC, PIV[2], on(m1, PIV[2])), RN = halfway(RC, RH), m3 = put(RN, PIV[3], on(m2, PIV[3])), m4 = put(RH, PIV[4], on(m3, PIV[4]));
  const J = { nose: on(m4, [0, 1.640, .108]), earL: on(m4, [.082, 1.645, -.004]), earR: on(m4, [-.082, 1.645, -.004]), crown: on(m4, [0, 1.70, -.01]) }, side = {};
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const q = o[k] || {}, mir = ([x, y, z]) => [x * s, y, z], sh = q.sh0 ? W(q.sh0) : add(on(m2, mir(SH)), q.sh || [0, 0, 0]); let el, wr; if (q.el) { el = W(q.el); wr = W(q.wr); } else [el, wr] = reach(sh, W(q.hand), U, F, q.elbow || [s * .6, -1, -.4]);
    const ad = mir(AD), d1 = norm(sub(el, sh)), d2 = norm(sub(wr, el)), r1 = X(least(ap(RC, ad), d1), RC), r2_ = X(least(ap(r1, ad), d2), r1), d3 = q.dir ? norm(q.dir) : d2, r3 = X(turn(d3, q.twist || 0), X(least(ap(r2_, ad), d3), r2_));
    const hp = on(m0, mir(HIP)), pole = q.knee || [0, 0, 1], [kn, an] = reach(hp, W(q.foot), TH, SN, pole), rT = X(frame(norm(sub(kn, hp)), pole), tr(frame(norm(sub(mir(KN), mir(HIP))), [0, 0, 1]))), rS = X(frame(norm(sub(an, kn)), pole), tr(frame(norm(sub(mir(AN), mir(KN))), [0, 0, 1]))), sd = norm(sub(an, kn)), rE = euler(q.toe || [0, 0, 0]), pt = q.point || 0, fw = norm(add(sd, mul(pole, .25))), rF = pt ? (() => { const z = norm(mix(rE[2], fw, pt)), up0 = norm(sub(mix(rE[1], norm(pole), pt), mul(z, dot(mix(rE[1], norm(pole), pt), z)))); return [cross(up0, z), up0, z]; })() : rE;
    side[k] = [m0, m1, m2, m3, m4, put(r1, mir(SH), sh), put(r2_, mir(EL), el), put(r3, mir(WR), wr), put(rT, mir(HIP), hp), put(rS, mir(KN), kn), put(rF, mir(AN), an)];
    Object.assign(J, { ['sh' + k]: sh, ['el' + k]: el, ['wr' + k]: wr, ['hip' + k]: hp, ['kn' + k]: kn, ['an' + k]: an, ['hand' + k]: add(wr, mul(d3, .075)), ['dir' + k]: d3 });
  }
  return { side, J, head: m4, chest: m2, pel: m0 };
}
/** the same athlete turned on the spot by a, about where they stand */
export function spin(g, a, at = [0, 0, 0]) {
  const c = Math.cos(a), s = Math.sin(a), M = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, at[0] - c * at[0] - s * at[2], 0, at[2] + s * at[0] - c * at[2], 1]), q = (m) => mm(M, m), J = {}; for (const k in g.J) { const p = g.J[k]; J[k] = /^dir/.test(k) ? [c * p[0] + s * p[2], p[1], c * p[2] - s * p[0]] : on(M, p); }
  return { side: { L: g.side.L.map(q), R: g.side.R.map(q) }, J, head: q(g.head), chest: q(g.chest), pel: q(g.pel) };
}
/**
 * Runs through poses given as [second, pose] without ever stopping dead at one. Every number in a pose becomes a curve through its values whose slope carries over from
 * one stretch to the next (monotone cubics), so a hand only rests where it is meant to: at the end of a reach, or where two poses hold the same place.
 */
export function track(keys) {
  const T = keys.map((k) => k[0]), leaf = []; const walk = (p, path) => { const v = keys.map(([, q]) => path.reduce((o, k) => o === undefined ? undefined : o[k], q)), e = v.find((x) => x !== undefined); if (typeof e === 'number') { let l = e; leaf.push([path, v.map((x) => x === undefined ? l : (l = x))]); } else (Array.isArray(e) ? e.map((_, i) => i) : [...new Set(v.flatMap((x) => x ? Object.keys(x) : []))]).forEach((k) => walk(p, [...path, k])); }; walk(null, []);
  const n = T.length, curves = leaf.map(([path, v]) => { const h = [], s = [], m = new Array(n).fill(0); for (let i = 0; i < n - 1; i++) { h[i] = T[i + 1] - T[i] || 1e-6; s[i] = (v[i + 1] - v[i]) / h[i]; } for (let i = 1; i < n - 1; i++) if (s[i - 1] * s[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / s[i - 1] + b / s[i]); } return [path, v, m, h]; });
  return (t) => { let i = 0; while (i < n - 2 && t >= T[i + 1]) i++; const o = {}; for (const [path, v, m, h] of curves) { const u = cl((t - T[i]) / h[i]), q = u * u, c = q * u, x = (2 * c - 3 * q + 1) * v[i] + (c - 2 * q + u) * h[i] * m[i] + (3 * q - 2 * c) * v[i + 1] + (c - q) * h[i] * m[i + 1]; let p = o; for (let k = 0; k < path.length - 1; k++) p = p[path[k]] = p[path[k]] || (typeof path[k + 1] === 'number' ? [] : {}); p[path[path.length - 1]] = x; } return o; };
}

/* ---------- clothes: how far they stand off the body, by where a point sits at rest. Only their outline is ever seen ---------- */
export const ARCHER = 0, FENCER = 1, FIGHTER = 2, CLIMBER = 3;
const REST = `const vec3 S=vec3(.150,1.425,-.010),A=vec3(.70711,-.70711,0.);
float arm(vec3 r,out float u){u=dot(r-S,A);return step(.158,r.x)*step(length(r-S-A*u),.088)*step(-.03,u);}
float hairline(vec3 r){return r.y-(1.612+max(0.,r.z+.022)*1.05+smoothstep(.02,.085,r.z)*.028);}`;
export const VK = `layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 bone;layout(location=3) in float weight;uniform mat4 vp,B[11];uniform float side,shad;uniform int fit;uniform vec3 ray;out vec3 Q;
${REST}
void main(){vec3 r=position*2.;r.y+=0.;vec3 n=normal;float u,a=arm(r,u),puff=0.;
if(r.y>1.56&&a<.5&&fit!=1)puff+=(fit==0?.007*smoothstep(-.004,.006,r.y-1.716+.10*r.z):.013*smoothstep(-.006,.012,hairline(r)));
if(fit==0){if(a>.5)puff+=(.010+.008*smoothstep(.05,.165,u))*smoothstep(.190,.172,u);else if(r.y>.93&&r.y<1.49)puff+=.009;else if(r.y<=.93)puff+=(.010+.014*smoothstep(.55,.12,r.y))*smoothstep(.082,.098,r.y)+.007*smoothstep(.092,.080,r.y);}
if(fit==1){if(a>.5)puff+=u<.50?.010:.006;else if(r.y>.90&&r.y<1.52)puff+=.012;else if(r.y<=.90&&r.y>.44)puff+=.012+.008*smoothstep(.45,.52,r.y)*smoothstep(.90,.80,r.y)-.008*smoothstep(.47,.44,r.y);else if(r.y<.085)puff+=.007;}
if(fit==2){if(a>.5)puff+=.030*smoothstep(.485,.53,u)+.012*smoothstep(.420,.445,u);else if(r.y<1.06&&r.y>.57)puff+=(.010*smoothstep(1.055,1.035,r.y)+.036*smoothstep(.92,.62,r.y)*(1.+.22*sin(atan(n.z,n.x)*5.)))*smoothstep(.572,.590,r.y);else if(r.y<.21)puff+=.005*smoothstep(.215,.195,r.y)*smoothstep(.07,.085,r.y);}
if(fit==3){if(a<.5&&r.y>1.0&&r.y<1.5)puff+=.006;else if(r.y<=1.02&&a<.5)puff+=(.011+.007*smoothstep(.5,.2,r.y))*smoothstep(.145,.165,r.y)+.006*smoothstep(.10,.08,r.y);}
vec3 p=r+n*puff;p.x*=side;n.x*=side;int i=int(bone.x+.5),j=int(bone.y+.5);mat4 M=B[i]*(1.-weight)+B[j]*weight;vec4 w=M*vec4(p,1.);Q=r;float z=w.z;w.xyz+=vec3(ray.xy,-1.)*(w.z-(${WZ.toFixed(2)}));gl_Position=vp*w;gl_Position.z=(shad>1.5?-z*.3:ray.z)*gl_Position.w;}`;
/** 1 where a touch counts: epee the whole body, foil the torso, sabre everything above the hips but the hands */
export const ZONE = `uniform float zone,arms;${REST}
float target(vec3 r){float u,a=arm(r,u);return zone<.5?0.:zone<1.5?1.:zone<2.5?(a<.5||u<.045?smoothstep(.868+.42*r.x,.874+.42*r.x,r.y)*step(r.y,1.50):0.):(a>.5?step(u,.500):step(.965,r.y));}`;
