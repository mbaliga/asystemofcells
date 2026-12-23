// The Crocodyl page's field: ground, sky and mist by ray, the archer, and the app's own recurve, arrow and target models. No page code in here, so stills can be made from it too.
import { V, mm, T4, Q4, I4, S4, RY, RZ, look, at as mul } from './live/gl3.js';
import { at, joints, BSH, T } from './crocodyl-shot.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const lin = (h) => [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2));
export const D = 18, SUN = V.norm([-.74, .46, -.30]);
const HEAD = `#version 300 es
precision highp float;`;
const FOG = `uniform vec3 sun,hor,zen,sunc;uniform float mode;
vec3 sky(vec3 d){float e=max(d.y,0.);vec3 c=mix(hor,zen,smoothstep(0.,.55,e));float s=max(dot(d,sun),0.);return c+sunc*(.10*pow(s,3.)+.22*pow(s,24.));}`;
const VO = `${HEAD}layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;uniform mat4 vp,M;uniform float bend,shad;uniform vec3 sun;out vec3 P,N;out vec2 UV;
void main(){vec3 p=position;if(bend>0.){float k=max(0.,abs(p.y)-.3)/.54;p.x-=bend*k*k;p.y-=sign(p.y)*bend*.42*k*k;}vec4 w=M*vec4(p,1.);N=mat3(M)*normal;UV=uv;if(shad>.5){w.xyz-=sun*(w.y/sun.y);w.y=0.;}P=w.xyz;gl_Position=vp*w;}`;
const FO = `${HEAD}in vec3 P,N;in vec2 UV;out vec4 o;uniform vec3 eye,base,glow,gnd;uniform float metal,rough,tex,fog,shad,al;uniform sampler2D map;${FOG}
void main(){vec3 rd=P-eye;float d=length(rd);rd/=d;
if(shad>.5){float k=exp(-fog*d)*smoothstep(5.5,.6,min(length(P.xz),length(P.xz-vec2(18.,0.))));o=vec4(vec3(.19,.185,.13)*k,1.);return;}
vec3 n=normalize(N);if(dot(n,-rd)<0.)n=-n;vec3 a=base;if(tex>.5)a*=pow(texture(map,UV).rgb,vec3(2.2));float r=max(.16,rough),nl=max(dot(n,sun),0.),nv=max(dot(n,-rd),0.);vec3 h=normalize(sun-rd);
vec3 amb=mix(gnd,zen*.9+hor*.25,n.y*.5+.5);vec3 c=a*(1.-metal*.75)*(amb*.62+sunc*nl*.85);float g=pow(max(dot(n,h),0.),mix(220.,10.,r))*mix(1.6,.10,r);vec3 f0=mix(vec3(.04),a,metal);vec3 F=f0+(1.-f0)*pow(1.-nv,5.);vec3 R=reflect(rd,n);vec3 ev=mix(gnd*.7,sky(R),smoothstep(-.25,.35,R.y));c+=sunc*g*F*step(0.,nl)*3.+ev*F*mix(.95,.12,r);
float rim=pow(1.-nv,3.)*max(dot(rd,sun)*.5+.5,0.);c+=sunc*rim*.16;c+=glow;c=mix(c,sky(vec3(rd.x,max(rd.y,.0),rd.z)),1.-exp(-fog*d));o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*al,al);}`;
const VB = `${HEAD}layout(location=0) in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,1.,1.);}`;
const FB = `${HEAD}in vec2 q;out vec4 o;uniform vec3 eye,ax,ay,az,g1,g2;uniform vec4 lens;uniform float fog;uniform vec4 ft[2];${FOG}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
float ridge(float a,float k,float s,float b){return b+s*(fb(vec2(a*k,k))-.5)+s*.22*n(vec2(a*k*9.,3.));}
void main(){vec3 d=normalize(az+ax*(q.x-lens.z)*lens.x+ay*(q.y-lens.w)*lens.y);vec3 c;
if(mode>.5){float v=smoothstep(1.6,.1,length(vec2(q.x*.8,q.y)));c=mix(zen,hor,v);o=vec4(pow(c,vec3(1./2.2)),1.);return;}
float a=atan(d.x,-d.z);c=sky(d);
if(d.y<.0){float t=eye.y/max(-d.y,1e-4);vec2 P=eye.xz+d.xz*t;float w=t*.0016;float big=fb(P*.22+2.),mid=fb(P*vec2(1.3,2.2)),fine=n(P*vec2(26.,60.)),fade=smoothstep(26.,3.,t);float mow=.5+.5*sin(P.y*1.9+sin(P.x*.35)*.12);vec3 g=mix(g1,g2,big*.75+mid*.30);g*=1.+.10*(smoothstep(.30,.70,mow)-.5)*smoothstep(60.,6.,t);g*=1.+(fine-.5)*.34*fade+(mid-.5)*.30;g+=sunc*.045*pow(max(dot(normalize(vec3(d.x,.0,d.z)),normalize(vec3(sun.x,0.,sun.z))),0.),4.);
float ln=smoothstep(.030+w*4.,.022,abs(P.x))*smoothstep(7.,5.5,abs(P.y))*(.55+.45*fine);g=mix(g,vec3(.80,.80,.72),ln*.72);
for(int i=0;i<2;i++){vec2 e=(P-ft[i].xy)/ft[i].zw;g*=1.-.50*exp(-dot(e,e)*1.4);}
c=mix(g,sky(vec3(d.x,0.,d.z)),1.-exp(-fog*t));}
else{float e=d.y;vec3 m=hor*vec3(.62,.70,.56);float r1=ridge(a,2.2,.050,.050),r2=ridge(a+4.,3.6,.042,.026);c=mix(c,mix(m,c,.62),smoothstep(r1+.004,r1-.004,e)*smoothstep(-.02,.045,e));c=mix(c,mix(m*.86,hor,.42+.5*smoothstep(.03,.0,e)),smoothstep(r2+.003,r2-.003,e));}
c+=(h(gl_FragCoord.xy)-.5)*.006;o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
export const LIGHT = { field: { hor: lin(0xE6E5CF), zen: lin(0xB9C6B4), sunc: [1.0, .86, .62], g1: lin(0x69753F), g2: lin(0x8E9A5C), gnd: lin(0x5D6A38), fog: .034, mode: 0 }, room: { hor: lin(0xDCD9C4), zen: lin(0xCFCBB2), sunc: [1.0, .9, .74], g1: [0, 0, 0], g2: [0, 0, 0], gnd: lin(0x8A8763), fog: 0, mode: 1 } };
/** cam: eye, to, fov (vertical), sx sy lens shift in half screens. Works without any 3D, so marks can be drawn over stills too. */
export function lens(cam, w, h) {
  const as = w / Math.max(1, h), t = Math.tan(cam.fov / 2), n = .05, f = 90, z = V.norm(V.sub(cam.eye, cam.to)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x), P = new Float32Array([1 / t / as, 0, 0, 0, 0, 1 / t, 0, 0, -(cam.sx || 0), -(cam.sy || 0), (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), vp = mm(P, look(cam.eye, cam.to));
  return { vp, w, h, eye: cam.eye, lens: [t * as, t, cam.sx || 0, cam.sy || 0], ax: [x, y, V.mul(z, -1)], project: (p) => { const c = mul(vp, p); return [(c[0] / c[3] * .5 + .5) * w, (.5 - c[1] / c[3] * .5) * h, c[3]]; } };
}
export const TY = 1.33;
export const flight = (k, hit) => { const a = [.46, 1.552, -.012], b = [D - .30, hit[0], hit[1]], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k + .5 * k * (1 - k), dy = (b[1] - a[1] + .5 * (1 - 2 * k)) / (b[0] - a[0]); return { p: [x, y, a[2] + (b[2] - a[2]) * k], pit: Math.atan(dy) }; };
const CLAY = { base: lin(0x49572F), rough: .9, metal: 0 };
export async function stage(gl, GLB, BODY, bitmap) {
  const comp = (vs, fs) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link'); const u = {}; return { p, u: (k) => k in u ? u[k] : (u[k] = gl.getUniformLocation(p, k)) }; };
  const O = comp(VO, FO), B = comp(VB, FB), b64 = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
  const white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const model = async (b) => {
    const bin = b64(b), v = new DataView(bin.buffer), jl = v.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(bin.subarray(20, 20 + jl))), X = bin.subarray(28 + jl), tx = [];
    for (const im of g.images || []) { const q = g.bufferViews[im.bufferView], o = q.byteOffset || 0, bm = await bitmap(X.slice(o, o + q.byteLength), im.mimeType), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); tx.push(t); }
    const bufs = new Map(), buf = (i, tg) => { const k = i + ':' + tg; if (!bufs.has(k)) { const q = g.bufferViews[i], o = gl.createBuffer(), s = q.byteOffset || 0; gl.bindBuffer(tg, o); gl.bufferData(tg, X.subarray(s, s + q.byteLength), gl.STATIC_DRAW); bufs.set(k, o); } return bufs.get(k); }, parts = [], lo = [9, 9, 9], hi = [-9, -9, -9], NS = { 5120: 127, 5122: 32767, 5126: 1 };
    const walk = (i, M) => { const n = g.nodes[i]; if (n.matrix) M = mm(M, n.matrix); else { if (n.translation) M = mm(M, T4(n.translation)); if (n.rotation) M = mm(M, Q4(n.rotation)); if (n.scale) { const s = I4(); s[0] = n.scale[0]; s[5] = n.scale[1]; s[10] = n.scale[2]; M = mm(M, s); } }
      if (n.mesh !== undefined) for (const q of g.meshes[n.mesh].primitives) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); [['POSITION', 0, 3], ['NORMAL', 1, 3], ['TEXCOORD_0', 2, 2]].forEach(([k, l, c]) => { if (q.attributes[k] === undefined) return; const a = g.accessors[q.attributes[k]], w = g.bufferViews[a.bufferView]; gl.bindBuffer(gl.ARRAY_BUFFER, buf(a.bufferView, gl.ARRAY_BUFFER)); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, a.componentType, !!a.normalized, w.byteStride || 0, a.byteOffset || 0); });
        const ia = g.accessors[q.indices], pa = g.accessors[q.attributes.POSITION], dv = pa.normalized ? NS[pa.componentType] : 1, mt = g.materials[q.material].pbrMetallicRoughness, ti = mt.baseColorTexture && mt.baseColorTexture.index; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf(ia.bufferView, gl.ELEMENT_ARRAY_BUFFER));
        for (let c = 0; c < 8; c++) { const w = mul(M, [0, 1, 2].map((d) => ((c >> d & 1) ? pa.max : pa.min)[d] / dv)); for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], w[d]); hi[d] = Math.max(hi[d], w[d]); } }
        parts.push({ vao, n: ia.count, it: ia.componentType, io: ia.byteOffset || 0, M, x: n.extras || {}, base: (mt.baseColorFactor || [1, 1, 1]).slice(0, 3), metal: mt.metallicFactor ?? 1, rough: mt.roughnessFactor ?? 1, tex: ti === undefined ? null : tx[g.textures[ti].source] }); }
      (n.children || []).forEach((c) => walk(c, M)); };
    const kids = new Set(g.nodes.flatMap((n) => n.children || [])); g.nodes.forEach((_, i) => { if (!kids.has(i)) walk(i, I4()); }); gl.bindVertexArray(null); return { parts, lo, hi };
  };
  const skin = ([n, m, s]) => { const b = b64(s), vao = gl.createVertexArray(); gl.bindVertexArray(vao); const a = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * 12), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.slice(n * 12, n * 12 + m * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: m, it: gl.UNSIGNED_SHORT, io: 0, M: S4(2), ...CLAY, tex: null, x: {} }; };
  const tube = (() => { const v = [], ix = [], n = 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push(0, c, s, 0, c, s, 1, c, s, 0, c, s); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [0, 1].forEach((l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length, it: gl.UNSIGNED_SHORT, io: 0, M: I4(), base: [1, 1, 1], metal: 0, rough: .7, tex: null, x: {} }; })();
  const line = (a, b, r) => { const d = V.sub(b, a), l = Math.hypot(...d), x = V.mul(d, 1 / l), y = V.norm(V.cross(Math.abs(x[2]) > .9 ? [0, 1, 0] : [0, 0, 1], x)), z = V.cross(x, y); return new Float32Array([d[0], d[1], d[2], 0, y[0] * r, y[1] * r, y[2] * r, 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0], a[1], a[2], 1]); };
  const FLIP = I4(); FLIP[10] = -1; // the model is a left-hander's bow; mirrored here for a right-hander
  const [bow, arrow, target] = await Promise.all([model(GLB.recurve), model(GLB.arrow), model(GLB.target)]), limb = {}; for (const k in BODY) limb[k] = skin(BODY[k]);
  const S = { bow, arrow, target, vp: null };
  const lit = (P, L, fog) => { const f = (k, v) => gl.uniform3fv(P.u(k), v); f('sun', L.sun || SUN); f('hor', L.hor); f('zen', L.zen); f('sunc', L.sunc); gl.uniform1f(P.u('mode'), L.mode); gl.uniform1f(P.u('fog'), fog); };
  let shad = 0;
  const draw = (q, M, o = {}) => { if (shad && o.ns) return; gl.bindVertexArray(q.vao); gl.uniformMatrix4fv(O.u('M'), false, M ? mm(M, q.M) : q.M); gl.uniform1f(O.u('bend'), o.bend || 0); if (!shad) { gl.uniform3fv(O.u('base'), o.base || q.base); gl.uniform3fv(O.u('glow'), o.glow || [0, 0, 0]); gl.uniform1f(O.u('metal'), o.metal ?? q.metal); gl.uniform1f(O.u('rough'), o.rough ?? q.rough); gl.uniform1f(O.u('al'), o.al ?? 1); const t = q.tex && !o.base; gl.uniform1f(O.u('tex'), t ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t ? q.tex : white); } gl.drawElements(gl.TRIANGLES, q.n, q.it, q.io); };
  S.view = (cam, w, h, L = LIGHT.field, fog) => { Object.assign(S, lens(cam, w, h)); S.L = L; S.fog = fog ?? L.fog; return S.vp; };
  S.back = (feet, bare) => { gl.viewport(0, 0, S.w, S.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(B.p); gl.uniform3fv(B.u('eye'), S.eye); ['ax', 'ay', 'az'].forEach((k, i) => gl.uniform3fv(B.u(k), S.ax[i])); gl.uniform4fv(B.u('lens'), S.lens); gl.uniform3fv(B.u('g1'), S.L.g1); gl.uniform3fv(B.u('g2'), S.L.g2); gl.uniform4fv(B.u('ft'), feet || [90, 90, 1, 1, 90, 90, 1, 1]); lit(B, S.L, S.fog); gl.bindVertexArray(quad); if (!bare) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.useProgram(O.p); gl.uniformMatrix4fv(O.u('vp'), false, S.vp); gl.uniform3fv(O.u('eye'), S.eye); gl.uniform3fv(O.u('gnd'), S.L.gnd); gl.uniform1i(O.u('map'), 0); lit(O, S.L, S.fog); gl.uniform1f(O.u('shad'), 0); shad = 0; };
  const RIG = [bow.parts.map((q) => q)][0];
  S.bowAt = (M, o = {}) => { const bend = (o.pull || 0) * .1; for (const q of RIG) { if (q.x.id === 'string' && (o.pull || 0) > .02) continue; const e = o.apart ? o.apart(q.x) : null; if (e === false) continue; draw(q, e ? mm(M, T4(e.off)) : M, { bend: q.x.id === 'limbs' ? bend : 0, al: e ? e.al : 1 }); } if (o.apart) { const e = o.apart({ id: 'string' }).off; draw(tube, mm(M, line(V.add([-.2325, -.835, 0], e), V.add([-.2325, .835, 0], e), .0023)), { base: lin(0xD9D4B4), rough: .8 }); } if ((o.pull || 0) > .02) [1, -1].forEach((s) => draw(tube, mm(M, line([-.232 - bend, s * (.838 - bend * .42), 0], o.nock, .0017)), { base: lin(0x2A3120), rough: .7 })); };
  S.arrowAt = (M, o) => arrow.parts.forEach((q) => { const e = o && o.apart ? o.apart(q.x) : null; draw(q, e ? mm(M, T4(e)) : M, o); });
  S.targetAt = (M) => target.parts.forEach((q) => draw(q, M));
  /** the ground under the target model is its lowest point */
  S.TM = mm(T4([D, -target.lo[1], 0]), RY(-Math.PI / 2)); S.TY = .70 - target.lo[1];
  const rodTo = (a, b) => { const d = V.norm(V.sub(b, a)), yaw = Math.atan2(-d[2], d[0]), pit = Math.asin(d[1]); return mm(T4(a), mm(RY(yaw), RZ(pit))); };
  S.archer = (s) => { draw(limb.body); draw(limb.bow, mm(T4(BSH), RZ(s.arm))); draw(limb.upper, rodTo(s.sh, s.el)); draw(limb.fore, rodTo(s.el, s.wr)); draw(tube, line([-.105, 1.02, .125], [-.280, .44, .152], .046), { base: lin(0x232A18), rough: .6 }); [[0, 0], [.018, .012], [-.016, .016]].forEach(([a, b], i) => S.arrowAt(mm(line([-.105 + a, 1.02, .125 + b], [-.262 + a, .50, .150 + b], 1), mm(T4([-.02 - i * .06, 0, 0]), QUIV)))); };
  const QUIV = (() => { const k = 1 / Math.hypot(.157, .52, .025), m = RZ(Math.PI); m[0] *= -1; m[1] *= -1; const s = I4(); s[0] = k; return mm(s, mm(T4([.24, 0, 0]), RY(0))); })();
  S.bowM = (s) => mm(T4(s.bow), mm(RZ(s.bowA), FLIP));
  S.nockIn = (s) => [-.24 - s.pull * .48, .048, 0];
  S.flight = flight;
  /* each patch of ground is darkened once: the first shadow to land there clears the picture's alpha, the next finds none */
  const shadow = (scene) => { shad = 1; gl.uniform1f(O.u('shad'), 1); gl.disable(gl.DEPTH_TEST); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ZERO); scene(); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.colorMask(false, false, false, true); gl.useProgram(B.p); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(O.p); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST); gl.uniform1f(O.u('shad'), 0); shad = 0; };
  /** the whole field at one moment. fly 0..1 along the flight, once the arrow has gone; hits: height and side of arrows in the face */
  S.field = (s, o = {}) => {
    S.back([.20, .04, .20, .13, -.20, .04, .20, .13]);
    const scene = () => {
      if (o.archer !== false) { S.archer(s); const M = S.bowM(s), nk = S.nockIn(s); S.bowAt(M, { pull: s.pull, nock: nk }); if (s.fly < 0) S.arrowAt(mm(M, T4([nk[0] + .391, .055, .012]))); }
      if (o.fly !== undefined && o.fly !== null && o.fly < 1) { const f = S.flight(o.fly, o.hit); S.arrowAt(mm(T4(f.p), mm(RZ(f.pit), RX(o.spin || 0)))); }
      if (o.target !== false) S.targetAt(S.TM); (o.hits || []).forEach(([y, z]) => S.arrowAt(mm(T4([D - .30, y, z]), mm(RY(-z * .06), RZ(-.035 + (y - S.TY) * .05)))));
    };
    shadow(scene); scene();
  };
  const RX = (a) => Q4([Math.sin(a / 2), 0, 0, Math.cos(a / 2)]);
  S.draw = draw; S.tube = tube; S.line = line; return S;
}
export { joints, at, T, sm, cl, lin };
