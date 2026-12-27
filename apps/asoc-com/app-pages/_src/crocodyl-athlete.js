// One athlete for all four sports: a skeleton that reaches where it is told, and the clothes it wears. The mesh is the left half of a body (sculpted by figure/body.py) drawn twice.
import { V, mm, T4, S4 } from './live/gl3.js';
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
/** eases between poses given as [second, pose]; numbers and lists of numbers are mixed, the rest is taken from the first */
export function play(keys, t) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const [a, A, how] = keys[i], [b, B] = keys[Math.min(i + 1, keys.length - 1)], u = b > a ? cl((t - a) / (b - a)) : 0, k = how === 'snap' ? 1 - Math.pow(1 - u, 3) : u * u * (3 - 2 * u);
  const go = (p, q) => p === undefined ? q : q === undefined ? p : Array.isArray(p) ? p.map((v, n) => v + (q[n] - v) * k) : typeof p === 'object' ? Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((n) => [n, go(p[n], q[n])])) : p + (q - p) * k; return go(A, B);
}

/* ---------- clothes, painted on by where a point sits on the body at rest ---------- */
export const ARCHER = 0, FENCER = 1, FIGHTER = 2, CLIMBER = 3;
const REST = `const vec3 S=vec3(.150,1.425,-.010),A=vec3(.70711,-.70711,0.);
float arm(vec3 r,out float u){u=dot(r-S,A);return step(.158,r.x)*step(length(r-S-A*u),.088)*step(-.03,u);}
float hairline(vec3 r){return r.y-(1.612+max(0.,r.z+.022)*1.05+smoothstep(.02,.085,r.z)*.028);}`;
export const VK = `layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 bone;layout(location=3) in float weight;uniform mat4 vp,B[11];uniform float side,shad;uniform int fit;uniform vec3 sun;out vec3 P,N,Q;
${REST}
void main(){vec3 r=position*2.;r.y+=0.;vec3 n=normal;float u,a=arm(r,u),puff=0.;
if(r.y>1.56&&a<.5&&fit!=1)puff+=(fit==0?.007*smoothstep(-.004,.006,r.y-1.716+.10*r.z):.013*smoothstep(-.006,.012,hairline(r)));
if(fit==0){if(a>.5)puff+=(.010+.008*smoothstep(.05,.165,u))*smoothstep(.190,.172,u);else if(r.y>.93&&r.y<1.49)puff+=.009;else if(r.y<=.93)puff+=(.010+.014*smoothstep(.55,.12,r.y))*smoothstep(.082,.098,r.y)+.007*smoothstep(.092,.080,r.y);}
if(fit==1){if(a>.5)puff+=u<.50?.010:.006;else if(r.y>.90&&r.y<1.52)puff+=.012;else if(r.y<=.90&&r.y>.44)puff+=.012+.008*smoothstep(.45,.52,r.y)*smoothstep(.90,.80,r.y)-.008*smoothstep(.47,.44,r.y);else if(r.y<.085)puff+=.007;}
if(fit==2){if(a>.5)puff+=.030*smoothstep(.485,.53,u)+.012*smoothstep(.420,.445,u);else if(r.y<1.06&&r.y>.57)puff+=(.010*smoothstep(1.055,1.035,r.y)+.036*smoothstep(.92,.62,r.y)*(1.+.22*sin(atan(n.z,n.x)*5.)))*smoothstep(.572,.590,r.y);else if(r.y<.21)puff+=.005*smoothstep(.215,.195,r.y)*smoothstep(.07,.085,r.y);}
if(fit==3){if(a<.5&&r.y>1.0&&r.y<1.5)puff+=.006;else if(r.y<=1.02&&a<.5)puff+=(.011+.007*smoothstep(.5,.2,r.y))*smoothstep(.145,.165,r.y)+.006*smoothstep(.10,.08,r.y);}
vec3 p=r+n*puff;p.x*=side;n.x*=side;int i=int(bone.x+.5),j=int(bone.y+.5);mat4 M=B[i]*(1.-weight)+B[j]*weight;vec4 w=M*vec4(p,1.);N=mat3(M)*n;Q=r;if(shad>.5){w.xyz-=sun*(w.y/sun.y);w.y=0.;}P=w.xyz;gl_Position=vp*w;}`;
/** cloth color, roughness in .a */
export const CLOTH = `uniform int fit;uniform float zone,arms;uniform vec3 mark;${REST}
vec3 h3(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
vec4 cloth(vec3 r){float u,a=arm(r,u);vec3 skin=fit==2?h3(150.,98.,66.):fit==3?h3(196.,142.,104.):fit==1?h3(178.,124.,88.):h3(168.,113.,78.);vec4 c=vec4(skin,.62);float e;
if(a<.5&&r.y>1.55){if(fit==0){if(r.y>1.716-.10*r.z)c=vec4(h3(236.,232.,214.),.9);else if(hairline(r)>0.)c=vec4(h3(44.,32.,26.),.7);}else if(hairline(r)>0.)c=vec4(fit==3?h3(74.,44.,28.):fit==1?h3(58.,38.,26.):h3(30.,24.,22.),.7);return c;}
if(fit==0){if(a>.5){if(u<.165)c=vec4(h3(47.,92.,74.),.95);if(u<.165&&u>.150)c.rgb*=1.5;}else if(r.y>.965&&r.y<1.488-.25*max(0.,r.z)){c=vec4(h3(47.,92.,74.),.95);if(r.z>0.&&r.x<.006&&r.y>1.36)c.rgb*=.55;}else if(r.y<=.965&&r.y>.075){c=vec4(h3(58.,58.,54.),.95);if(r.y>.935)c=vec4(h3(30.,26.,22.),.5);}else if(r.y<=.075)c=vec4(r.y<.026?h3(60.,56.,50.):h3(222.,218.,204.),.85);}
if(fit==1){if(a>.5)c=vec4(u<.500?h3(238.,236.,226.):arms>.5&&u<.8?h3(196.,190.,172.):skin,.9);else if(r.y>.90&&r.y<1.535){c=vec4(h3(238.,236.,226.),.9);if(r.x<.004&&r.z>0.&&r.y<1.46)c.rgb*=.72;}else if(r.y<=.90&&r.y>.45)c=vec4(h3(228.,226.,214.),.9);else if(r.y<=.45&&r.y>.075)c=vec4(h3(240.,239.,232.),.95);else if(r.y<=.075)c=vec4(r.y<.02?h3(60.,60.,58.):h3(224.,222.,214.),.8);
float z=zone<.5?0.:zone<1.5?1.:zone<2.5?(a<.5||u<.045?smoothstep(.868+.42*r.x,.874+.42*r.x,r.y)*step(r.y,1.50):0.):(a>.5?step(u,.500):step(.965,r.y));if(z>.5)c.rgb=mix(c.rgb,mark,.78);}
if(fit==2){if(a>.5){if(u>.440)c=vec4(h3(172.,40.,30.),.42);if(u>.440&&u<.485)c=vec4(h3(235.,230.,216.),.8);}else if(r.y<1.036&&r.y>.57){c=vec4(h3(184.,46.,30.),.55);if(r.y>.982)c=vec4(h3(238.,232.,214.),.8);if(r.y<.640)c=vec4(h3(238.,190.,80.),.6);if(r.y<.606)c=vec4(h3(58.,14.,10.),.9);if(r.y<.985&&r.x>.150&&abs(r.z)<.022)c=vec4(h3(238.,190.,80.),.6);}else if(r.y<.205&&r.y>.075)c=vec4(h3(235.,230.,216.),.9);}
if(fit==3){if(a<.5||u<.0){if(r.y>1.01&&r.y<1.462&&r.y<1.30+1.9*max(0.,.148-r.x))c=vec4(h3(222.,160.,52.),.95);else if(r.y<=1.01&&r.y>.165)c=vec4(h3(62.,78.,92.),.95);else if(r.y<=.085)c=vec4(r.y<.02?h3(30.,30.,30.):h3(206.,74.,44.),.5);if(r.y<=1.01&&r.y>.985)c.rgb*=.6;}}
return c;}`;
