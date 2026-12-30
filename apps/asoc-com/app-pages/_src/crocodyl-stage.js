// The Crocodyl page's field: ground, sky and mist by ray, a sunlit wall with the athletes' shadows on it, and the app's own recurve and arrow models. No page code in here, so stills can be made from it too.
import { NOISE, SMOKE, smoker } from './crocodyl-smoke.js'; import { V, mm, T4, Q4, I4, S4, RY, RZ, look, at as mul } from './live/gl3.js';
import { at, joints, T } from './crocodyl-shot.js';
import { WZ, VK, ZONE, ARCHER, FENCER, FIGHTER, CLIMBER } from './crocodyl-athlete.js';
import { HOLDS } from './crocodyl-moves.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const lin = (h) => [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2));
export const D = 18, SUN = V.norm([-.70, .54, .34]);
/* The athletes are never drawn. A low sun behind the phone throws their shadows on this wall. */
export { WZ }; export const LX = .16, LY = 0;
/** where the shadow of a point falls */
export const onWall = (p) => [p[0] + LX * (p[2] - WZ), p[1] + LY * (p[2] - WZ), WZ];
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const FOG = `uniform vec3 sun,hor,zen,sunc;uniform float mode;
vec3 sky(vec3 d){float e=max(d.y,0.);vec3 c=mix(hor,zen,smoothstep(0.,.55,e));float s=max(dot(d,sun),0.);return c+sunc*(.10*pow(s,3.)+.22*pow(s,24.));}`;
const VO = `${HEAD}layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;uniform mat4 vp,M;uniform float bend,shad;uniform vec3 sun,nk,ray;out vec3 P,N;out vec2 UV;
void main(){vec3 p=position;if(bend>0.){float k=max(0.,abs(p.y)-.3)/.54;p.x-=bend*k*k;p.y-=sign(p.y)*bend*.42*k*k;}vec4 w=M*vec4(p,1.);N=mat3(M)*(normal*nk);UV=uv;float z=w.z;if(shad>.5)w.xyz+=vec3(ray.xy,-1.)*(w.z-(${WZ.toFixed(2)}));P=w.xyz;gl_Position=vp*w;if(shad>.5)gl_Position.z=(shad>1.5?-z*.3:ray.z)*gl_Position.w;}`;
const FO = `${HEAD}in vec3 P,N;in vec2 UV;out vec4 o;uniform vec3 eye,base,glow,gnd,ray;uniform float metal,rough,tex,fog,shad,al;uniform sampler2D map,mk;${FOG}
vec3 face(vec2 p){float d=length(p),z=floor(d*5.);vec3 c=z<1.?vec3(.90,.52,.05):z<2.?vec3(.68,.075,.045):z<3.?vec3(.075,.31,.47):z<4.?vec3(.035,.035,.035):vec3(.80,.76,.60);float w=fwidth(d)*.8+.0012,l=abs(fract(d*10.+.5)-.5)/10.;c=mix(z>2.5&&z<3.5?vec3(.5):vec3(.06),c,smoothstep(0.,w,l+.0004));c=mix(vec3(.06),c,smoothstep(0.,w,abs(d-.05)));return c;}
void main(){gl_FragDepth=shad>.5&&shad<1.5?ray.z*.5+.5:gl_FragCoord.z;vec3 rd=P-eye;float d=length(rd);rd/=d;
if(shad>.5){o=shad>1.5?vec4(0.,glow.g,0.,1.):vec4(al,0.,al,1.);return;}
vec3 n=normalize(N);if(dot(n,-rd)<0.)n=-n;vec3 a=base;if(tex>1.5)a=face(UV);else if(tex>.5)a*=pow(texture(map,UV).rgb,vec3(2.2));float r=max(.16,rough),nl=max(dot(n,sun),0.)*(1.-.85*texelFetch(mk,ivec2(gl_FragCoord.xy),0).r),nv=max(dot(n,-rd),0.);vec3 h=normalize(sun-rd);
vec3 amb=mix(gnd,zen*.9+hor*.25,n.y*.5+.5);vec3 c=a*(1.-metal*.75)*(amb*.62+sunc*nl*.85);float g=pow(max(dot(n,h),0.),mix(220.,10.,r))*mix(1.6,.10,r);vec3 f0=mix(vec3(.04),a,metal);vec3 F=f0+(1.-f0)*pow(1.-nv,5.);vec3 R=reflect(rd,n);vec3 ev=mix(gnd*.7,sky(R),smoothstep(-.25,.35,R.y));c+=sunc*g*F*step(0.,nl)*3.+ev*F*mix(.95,.12,r);
float rim=pow(1.-nv,3.)*max(dot(rd,sun)*.5+.5,0.);c+=sunc*rim*.16;c+=glow;c=mix(c,sky(vec3(rd.x,max(rd.y,.0),rd.z)),1.-exp(-fog*d));o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*al,al);}`;
/* an athlete only ever casts: this says how much, and which part is a fencer's target */
const FK = `${HEAD}in vec3 Q;out vec4 o;uniform float shad,al;uniform vec3 ray;${ZONE}
void main(){gl_FragDepth=shad>.5&&shad<1.5?ray.z*.5+.5:gl_FragCoord.z;/* the same depth for every surface of one ray, to the bit, so none counts twice */o=shad>1.5?vec4(0.,target(Q),0.,1.):vec4(al,0.,al,1.);}`;
const VB = `${HEAD}layout(location=0) in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,1.,1.);}`;
const FB = `${HEAD}in vec2 q;out vec4 o;uniform vec3 eye,ax,ay,az,g1,g2;uniform vec4 lens;uniform float pen;uniform float fog,wall,tm;uniform vec3 paint[4];uniform mat4 vp;uniform sampler2D mk;${NOISE}${SMOKE}${FOG}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
vec3 coat(float x){if(eye.x<19.)return paint[0];float w=.012;return mix(mix(mix(paint[0],paint[1],smoothstep(23.-w,23.+w,x)),paint[2],smoothstep(37.-w,37.+w,x)),paint[3],smoothstep(49.5-w,49.5+w,x));}
const float WZ=${WZ.toFixed(2)};
float ridge(float a,float k,float s,float b){return b+s*(fb(vec2(a*k,k))-.5)+s*.22*n(vec2(a*k*9.,3.));}
void main(){vec3 d=normalize(az+ax*(q.x-lens.z)*lens.x+ay*(q.y-lens.w)*lens.y);vec3 c;
if(mode>.5){float v=smoothstep(1.6,.1,length(vec2(q.x*.8,q.y)));c=mix(zen,hor,v);o=vec4(pow(c,vec3(1./2.2)),1.);return;}
float tg=d.y<0.?eye.y/max(-d.y,1e-4):1e4,tw=d.z<0.?(WZ-eye.z)/d.z:1e4;
if(wall>.5&&tw>0.&&tw<tg){vec3 P=eye+d*tw;float near=smoothstep(14.,2.,tw),big=fb(P.xy*.55+3.),mid=fb(P.xy*vec2(2.3,1.8)+9.),fine=n(P.xy*vec2(95.,88.))*.6+n(P.xy*240.)*.4;
vec2 mp=vec2(textureSize(mk,0)),mu=gl_FragCoord.xy/mp,mr=pen/max(fwidth(P.x),1e-5)/mp;vec4 m=texture(mk,mu)*.16;for(int i=0;i<12;i++){float ti=float(i),tr=sqrt((ti+.8)/12.);m+=texture(mk,mu+mr*tr*vec2(cos(ti*2.39996),sin(ti*2.39996)))*.07;}vec2 sk=smoke(P.xy,tm);vec3 b=coat(P.x)*(1.+(big-.5)*.09+(mid-.5)*.08+(fine-.5)*.13*near);
float lit=mix(.90,1.,smoothstep(.25,.65,fb(P.xy*vec2(.22,.30)+vec2(tm*.004,7.))))*(1.-.80*m.r)*(1.-.90*sk.x)*(1.-.75*m.b*(1.-m.r)*(1.-sk.x)),ao=1.-.42*exp(-P.y*8.)-.10*exp(-P.y*1.2);
c=b*ao*(vec3(.070,.082,.086)+sunc*vec3(.98,1.03,1.18)*lit*.95);c=mix(c,vec3(.50,.76,.20)*(.8+.2*b/coat(P.x)),sk.y*sk.x*.86);
c=mix(c,sky(vec3(d.x,max(d.y,0.),d.z)),1.-exp(-fog*tw*.55));c+=(h(gl_FragCoord.xy)-.5)*.008;o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);return;}
float a=atan(d.x,-d.z);c=sky(d);
if(d.y<.0){float t=eye.y/max(-d.y,1e-4);vec2 P=eye.xz+d.xz*t;float w=t*.0016;float big=fb(P*.22+2.),mid=fb(P*vec2(1.3,2.2)),fine=n(P*vec2(26.,60.)),fade=smoothstep(26.,3.,t);float mow=.5+.5*sin(P.y*1.9+sin(P.x*.35)*.12);vec3 g=mix(g1,g2,big*.75+mid*.30);g*=1.+.10*(smoothstep(.30,.70,mow)-.5)*smoothstep(60.,6.,t);g*=1.+(fine-.5)*.34*fade+(mid-.5)*.30;g+=sunc*.045*pow(max(dot(normalize(vec3(d.x,.0,d.z)),normalize(vec3(sun.x,0.,sun.z))),0.),4.);
float ln=smoothstep(.030+w*4.,.022,abs(P.x))*smoothstep(7.,5.5,abs(P.y))*(.55+.45*fine);g=mix(g,vec3(.80,.80,.72),ln*.72);
if(wall>.5){float room=step(19.,eye.x)*step(23.,P.x);g=mix(g,coat(P.x)*.66*(1.+(big-.5)*.2+(fine-.5)*.12*fade),room);
vec4 q=vp*vec4(P.x+${LX.toFixed(2)}*(P.y-WZ),.035,WZ,1.);vec2 u=q.xy/q.w*.5+.5;float ms=max(texture(mk,u).r*step(0.,u.x)*step(u.x,1.),smoke(vec2(P.x+${LX.toFixed(2)}*(P.y-WZ),.05),tm).x)*smoothstep(-.02,-.40,P.y)*step(WZ,P.y);g*=1.-.72*ms;g*=1.-.40*exp(-(P.y-WZ)*7.)*step(WZ,P.y);}
c=mix(g,sky(vec3(d.x,0.,d.z)),1.-exp(-fog*t));}
else{float e=d.y;vec3 m=hor*vec3(.62,.70,.56);float r1=ridge(a,2.2,.050,.050),r2=ridge(a+4.,3.6,.042,.026);c=mix(c,mix(m,c,.62),smoothstep(r1+.004,r1-.004,e)*smoothstep(-.02,.045,e));c=mix(c,mix(m*.86,hor,.42+.5*smoothstep(.03,.0,e)),smoothstep(r2+.003,r2-.003,e));}
c+=(h(gl_FragCoord.xy)-.5)*.006;o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
export const PAINT = [lin(0xE9E7D2), lin(0xD3DEDC), lin(0xE08A62), lin(0xE3C48C)];
export const LIGHT = { field: { hor: lin(0xE6E5CF), zen: lin(0xB9C6B4), sunc: [1.0, .86, .62], g1: lin(0x69753F), g2: lin(0x8E9A5C), gnd: lin(0x5D6A38), fog: .034, mode: 0 }, room: { hor: lin(0xDCD9C4), zen: lin(0xCFCBB2), sunc: [1.0, .9, .74], g1: [0, 0, 0], g2: [0, 0, 0], gnd: lin(0x8A8763), fog: 0, mode: 1 } };
/** cam: eye, to, fov (vertical), sx sy lens shift in half screens. Works without any 3D, so marks can be drawn over stills too. */
export function lens(cam, w, h) {
  const as = w / Math.max(1, h), t = Math.tan(cam.fov / 2), n = .05, f = 90, z = V.norm(V.sub(cam.eye, cam.to)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x), P = new Float32Array([1 / t / as, 0, 0, 0, 0, 1 / t, 0, 0, -(cam.sx || 0), -(cam.sy || 0), (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), vp = mm(P, look(cam.eye, cam.to));
  return { vp, w, h, eye: cam.eye, lens: [t * as, t, cam.sx || 0, cam.sy || 0], ax: [x, y, V.mul(z, -1)], project: (p) => { const c = mul(vp, p); return [(c[0] / c[3] * .5 + .5) * w, (.5 - c[1] / c[3] * .5) * h, c[3]]; } };
}
export const TY = 1.33;
export const flight = (k, hit) => { const a = [.46, 1.552, -.012], b = [D - .30, hit[0], hit[1]], x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k + .5 * k * (1 - k), dy = (b[1] - a[1] + .5 * (1 - 2 * k)) / (b[0] - a[0]); return { p: [x, y, a[2] + (b[2] - a[2]) * k], pit: Math.atan(dy) }; };
export async function stage(gl, GLB, FIG, bitmap) {
  const comp = (vs, fs) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link'); const u = {}; return { p, u: (k) => k in u ? u[k] : (u[k] = gl.getUniformLocation(p, k)) }; };
  const O = comp(VO, FO), K = comp(`${HEAD}${VK}`, FK), B = comp(VB, FB), b64 = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
  const white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const mask = { fb: gl.createFramebuffer(), t: gl.createTexture(), d: gl.createRenderbuffer(), w: 0, h: 0 }; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.activeTexture(gl.TEXTURE0);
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
  /* the athlete: 14 bytes a point. Position over two, two bones, normal, weight */
  const half = (() => { const [n, m, s] = FIG, b = b64(s), vao = gl.createVertexArray(), a = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * 12), gl.STATIC_DRAW); [[0, 3, gl.SHORT, true, 0], [1, 3, gl.BYTE, true, 8], [2, 2, gl.UNSIGNED_BYTE, false, 6], [3, 1, gl.UNSIGNED_BYTE, true, 11]].forEach(([l, c, t, nm, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, t, nm, 12, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.slice(n * 12, n * 12 + m * 2), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: m }; })();
  const made = (v, ix) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 32, o); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length, it: gl.UNSIGNED_SHORT, io: 0, M: I4(), base: [1, 1, 1], metal: 0, rough: .7, tex: null, x: {} }; };
  const ball = (() => { const v = [], ix = [], n = 20, w = n + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const t = j / n * Math.PI, a = i / n * Math.PI * 2, p = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; v.push(...p, ...p, i / n, j / n); if (i < n && j < n) { const k = j * w + i; ix.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } } return made(v, ix); })();
  const box = (() => { const v = [], ix = []; [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(([a, b, c]) => [1, -1].forEach((s) => { const k = v.length / 8; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q]) => { const o = [0, 0, 0], n = [0, 0, 0]; o[a] = s; o[b] = p; o[c] = q; n[a] = s; v.push(...o, ...n, a === 2 ? o[0] : p, a === 2 ? o[1] : q); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); })); return made(v, ix); })();
  const disc = (() => { const v = [0, 0, 0, 1, 0, 0, 0, 0], ix = [], n = 72; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push(0, c, s, 1, 0, 0, c, s); if (i < n) ix.push(0, i + 1, i + 2); } return made(v, ix); })();
  const tube = (() => { const v = [], ix = [], n = 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push(0, c, s, 0, c, s, 1, c, s, 0, c, s); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [0, 1].forEach((l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length, it: gl.UNSIGNED_SHORT, io: 0, M: I4(), base: [1, 1, 1], metal: 0, rough: .7, tex: null, x: {} }; })();
  /** scale without upsetting the light: M already scaled by s */
  const blob = (q, M, s, o) => draw(q, mm(M, new Float32Array([s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1])), { ...o, nk: s.map((v) => 1 / (v * v)) });
  const line = (a, b, r) => { const d = V.sub(b, a), l = Math.hypot(...d), x = V.mul(d, 1 / l), y = V.norm(V.cross(Math.abs(x[2]) > .9 ? [0, 1, 0] : [0, 0, 1], x)), z = V.cross(x, y); return new Float32Array([d[0], d[1], d[2], 0, y[0] * r, y[1] * r, y[2] * r, 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0], a[1], a[2], 1]); };
  const FLIP = I4(); FLIP[10] = -1; // the model is a left-hander's bow; mirrored here for a right-hander
  const [bow, arrow] = await Promise.all([model(GLB.recurve), model(GLB.arrow)]);
  const S = { bow, arrow, vp: null, al: 1, part: 1, only: 0 };
  const lit = (P, L, fog) => { const f = (k, v) => gl.uniform3fv(P.u(k), v); f('sun', L.sun || SUN); f('hor', L.hor); f('zen', L.zen); f('sunc', L.sunc); gl.uniform1f(P.u('mode'), L.mode); gl.uniform1f(P.u('fog'), fog); };
  const air = smoker(gl, comp, VB, quad); let last = 0;
  let shad = 0;
  const draw = (q, M, o = {}) => { if ((shad && o.ns) || S.only === 2) return; gl.bindVertexArray(q.vao); gl.uniformMatrix4fv(O.u('M'), false, M ? mm(M, q.M) : q.M); gl.uniform3fv(O.u('nk'), o.nk || [1, 1, 1]); gl.uniform1f(O.u('bend'), o.bend || 0); if (shad) { gl.uniform1f(O.u('al'), S.part * S.al); gl.uniform3fv(O.u('glow'), [0, o.zone ? 1 : 0, 0]); } else { gl.uniform3fv(O.u('base'), o.base || q.base); gl.uniform3fv(O.u('glow'), o.glow || [0, 0, 0]); gl.uniform1f(O.u('metal'), o.metal ?? q.metal); gl.uniform1f(O.u('rough'), o.rough ?? q.rough); gl.uniform1f(O.u('al'), (o.al ?? 1) * S.al); const t = q.tex && !o.base; gl.uniform1f(O.u('tex'), o.face || (t ? 1 : 0)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t ? q.tex : white); } gl.drawElements(gl.TRIANGLES, q.n, q.it, q.io); };
  S.view = (cam, w, h, L = LIGHT.field, fog) => { Object.assign(S, lens(cam, w, h)); S.L = L; S.fog = fog ?? L.fog; return S.vp; };
  S.back = (wall = 0, tm = 0) => { if (!wall && mask.w) { gl.bindFramebuffer(gl.FRAMEBUFFER, mask.fb); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } gl.viewport(0, 0, S.w, S.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.useProgram(B.p); gl.uniform3fv(B.u('eye'), S.eye); ['ax', 'ay', 'az'].forEach((k, i) => gl.uniform3fv(B.u(k), S.ax[i])); gl.uniform4fv(B.u('lens'), S.lens); gl.uniform3fv(B.u('g1'), S.L.g1); gl.uniform3fv(B.u('g2'), S.L.g2); gl.uniform1f(B.u('wall'), wall); gl.uniform1f(B.u('pen'), S.soft * .95 / Math.sqrt(S.rays)); gl.uniform1f(B.u('tm'), tm); gl.uniform3fv(B.u('paint[0]'), PAINT.flat()); gl.uniformMatrix4fv(B.u('vp'), false, S.vp); gl.uniform1i(B.u('mk'), 1); gl.uniform1i(B.u('smk'), 2); gl.uniform1i(B.u('noi'), 3); gl.uniform1f(B.u('puff'), wall && air.on ? 1 : 0); if (air.win) gl.uniform4fv(B.u('win'), air.win); lit(B, S.L, S.fog); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.useProgram(O.p); gl.uniform3fv(O.u('eye'), S.eye); gl.uniform3fv(O.u('gnd'), S.L.gnd); lit(O, S.L, S.fog); ready(); gl.uniform1f(O.u('shad'), 0); shad = 0; };
  const ready = () => [K, O].forEach((q) => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('vp'), false, S.vp); gl.uniform1i(q.u('mk'), 1); if (q === O) gl.uniform1i(q.u('map'), 0); });
  /* The shadow picture: the scene thrown on the wall from a dozen points of a small round sun, each adding its share once, so edges soften with distance as they do outside.
     Only what is thin and hard goes in here, bow, blade and arrow, since they would be lost as smoke. Red: how much sun is blocked. Blue: the climbing holds' own small shadows. */
  const RAYS = Array.from({ length: 24 }, (_, i) => { const r = Math.sqrt((i + .5) / 24), a = i * 2.39996; return [r * Math.cos(a), r * Math.sin(a)]; });
  S.rays = 10; S.soft = .017;
  const pass = (fn, n, soft, k) => { shad = k; for (let i = 0; i < n; i++) { const q = RAYS[Math.floor((i + .5) / n * 24)], c = [LX + q[0] * soft, LY + q[1] * soft, 1 - (i + 1) / (n + 1) * 2]; [K, O].forEach((p) => { gl.useProgram(p.p); gl.uniform3fv(p.u('ray'), c); gl.uniform1f(p.u('shad'), k); }); S.part = 1 / n; fn(); } S.part = 1; shad = 0; };
  /* only: 1 while the bodies are fed to the smoke, 2 while everything but the hard gear is to be left out */
  const hard = (fn) => { if (S.only === 1) return; const k = S.only; S.only = 0; fn(); S.only = k; };
  /** the stretch of wall in view, a little over, as x, y, width, height. Seen too much from the side it is none, and the smoke stays where it was */
  const sight = () => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const a of [-1.12, 1.12]) for (const b of [-1.12, 1.12]) { const d = V.add(S.ax[2], V.add(V.mul(S.ax[0], (a - S.lens[2]) * S.lens[0]), V.mul(S.ax[1], (b - S.lens[3]) * S.lens[1]))); if (d[2] > -.2) return null; const t = (WZ - S.eye[2]) / d[2], x = S.eye[0] + d[0] * t, y = S.eye[1] + d[1] * t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return x1 - x0 > 16 || y1 - y0 > 16 ? null : [x0, y0, x1 - x0, y1 - y0]; };
  /** feeds the smoke one moment. people draws them, zones the part of them that counts */
  const smolder = (people, zones, tm, dt) => { const win = sight() || air.win; if (!win) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, white); air.long = [640, 512, 400][S.easy || 0];
    air.step(win, S.w / S.h, tm, dt, (vp) => { const keep = S.vp; S.vp = vp; ready(); gl.blendFunc(gl.ONE, gl.ONE); S.only = 1; gl.colorMask(true, false, false, false); pass(people, 5, .05, 1); if (zones) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, true, false, false); gl.blendFunc(gl.ONE, gl.ZERO); pass(zones, 1, 0, 2); } gl.colorMask(true, true, true, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); S.only = 0; S.vp = keep; }); };
  const shadows = (scene, small) => {
    const w = S.w, h = S.h; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask.t);
    if (mask.w !== w || mask.h !== h) { mask.w = w; mask.h = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.bindRenderbuffer(gl.RENDERBUFFER, mask.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, mask.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mask.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mask.d); }
    gl.bindTexture(gl.TEXTURE_2D, white); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, mask.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); ready(); gl.blendFunc(gl.ONE, gl.ONE);
    S.only = 2; gl.colorMask(true, false, false, false); pass(scene, S.rays, S.soft, 1); S.only = 0;
    if (small) { gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, true, false); pass(small, 6, .09, 1); }
    gl.colorMask(true, true, true, true); shad = 0; S.part = 1; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask.t); gl.activeTexture(gl.TEXTURE0);
  };
  const RIG = [bow.parts.map((q) => q)][0];
  S.bowAt = (M, o = {}) => hard(() => { const bend = (o.pull || 0) * .1; for (const q of RIG) { if (q.x.id === 'string' && (o.pull || 0) > .02) continue; const e = o.apart ? o.apart(q.x) : null; if (e === false || (e && e.al < .02)) continue; draw(q, e ? mm(M, T4(e.off)) : M, { bend: q.x.id === 'limbs' ? bend : 0, al: e ? e.al : 1 }); } if (o.apart) { const { off: e, al } = o.apart({ id: 'string' }); if (al > .02) draw(tube, mm(M, line(V.add([-.2325, -.835, 0], e), V.add([-.2325, .835, 0], e), .0023)), { base: lin(0xD9D4B4), rough: .8, al }); } if ((o.pull || 0) > .02) [1, -1].forEach((s) => draw(tube, mm(M, line([-.232 - bend, s * (.838 - bend * .42), 0], o.nock, .0042)), { base: lin(0x2A3120), rough: .7 })); });
  S.arrowAt = (M, o) => hard(() => arrow.parts.forEach((q) => { const e = o && o.apart ? o.apart(q.x) : null; draw(q, e ? mm(M, T4(e)) : M, o); }));
  const WOOD = { base: lin(0x8A6A44), rough: .85 }, STRAW = { base: lin(0xC7AC74), rough: .95 };
  /** a 122 cm face on a straw boss, on three legs */
  S.targetAt = () => { const x = D - .11; draw(tube, line([x + .004, TY, 0], [x + .15, TY, 0], .665), STRAW); draw(disc, mm(T4([x + .15, TY, 0]), new Float32Array([1, 0, 0, 0, 0, .665, 0, 0, 0, 0, .665, 0, 0, 0, 0, 1])), STRAW); draw(disc, mm(T4([x + .003, TY, 0]), new Float32Array([-1, 0, 0, 0, 0, .665, 0, 0, 0, 0, .665, 0, 0, 0, 0, 1])), STRAW); if (!shad) draw(disc, mm(T4([x, TY, 0]), new Float32Array([-1, 0, 0, 0, 0, .61, 0, 0, 0, 0, .61, 0, 0, 0, 0, 1])), { face: 2, rough: .9 }); [[[x + .34, 1.9, 0], [x + .06, 0, .52]], [[x + .34, 1.9, 0], [x + .06, 0, -.52]], [[x + .36, 1.9, 0], [x + 1.15, 0, 0]]].forEach(([a, b]) => draw(tube, line(a, b, .026), WOOD)); draw(tube, line([x + .075, TY - .69, -.43], [x + .075, TY - .69, .43], .028), WOOD); };
  const SILVER = { base: lin(0xDADDD6), metal: .85, rough: .28 };
  const RX = (a) => Q4([Math.sin(a / 2), 0, 0, Math.cos(a / 2)]);
  const QUIV = (() => { const k = 1 / Math.hypot(.157, .52, .025), m = RZ(Math.PI); m[0] *= -1; m[1] *= -1; const s = I4(); s[0] = k; return mm(s, mm(T4([.24, 0, 0]), RY(0))); })();
  /** the athlete in one set of clothes. zone 1 to 3 lights up what counts as target in epee, foil and sabre; arms says which side wears the glove */
  S.athlete = (g, fit, o = {}) => { if (S.only === 2) return; gl.useProgram(K.p); gl.uniform1i(K.u('fit'), fit); gl.uniform1f(K.u('al'), S.part * S.al); gl.uniform1f(K.u('zone'), o.zone || 0); gl.bindVertexArray(half.vao); [['L', 1], ['R', -1]].forEach(([k, d]) => { const B = new Float32Array(176); g.side[k].forEach((m, i) => B.set(m, i * 16)); gl.uniformMatrix4fv(K.u('B'), false, B); gl.uniform1f(K.u('side'), d); gl.uniform1f(K.u('arms'), d > 0 ? 1 : 0); gl.drawElements(gl.TRIANGLES, half.n, gl.UNSIGNED_SHORT, 0); }); gl.useProgram(O.p); };
  /* a shadow is all outline, so a face needs its brow, nose, lips and chin */
  /* a face in profile, brow to chin: the ridge of it, and how wide it is behind */
  const RIDGE = [[1.700, .092, .05], [1.686, .099, .05], [1.672, .1045, .046], [1.660, .1015, .038], [1.652, .1035, .034], [1.640, .1120, .030], [1.628, .1205, .027], [1.6215, .1235, .024], [1.6160, .1205, .024], [1.6125, .1110, .030], [1.6060, .1075, .034], [1.6000, .1115, .034], [1.5960, .1110, .034], [1.5925, .1060, .034], [1.5890, .1090, .034], [1.5840, .1085, .034], [1.5780, .1010, .034], [1.5700, .1010, .034], [1.5620, .1030, .034], [1.5540, .0995, .034], [1.5470, .0890, .036], [1.5440, .0700, .044], [1.5440, .0450, .050]];
  const face = made(RIDGE.flatMap(([y, z, w]) => [[-w, y, Math.min(z - .012, .055)], [0, y, z], [w, y, Math.min(z - .012, .055)]].flatMap((q) => [...q, 0, 0, 1, 0, 0])), RIDGE.slice(1).flatMap((_, i) => [0, 1].flatMap((c) => { const a = i * 3 + c; return [a, a + 1, a + 3, a + 1, a + 4, a + 3]; }))), profile = (g) => { draw(face, g.head); blob(ball, mm(g.head, T4([0, 1.60, .056])), [.048, .050, .036]); };
  S.archer = (g) => { S.athlete(g, ARCHER); const h = g.pel, q = (p) => mul(h, p).slice(0, 3); blob(ball, mm(g.head, mm(T4([0, 1.712, .105]), RX(.12))), [.066, .011, .074]); profile(g); draw(tube, line(q([-.125, 1.02, .105]), q([-.270, .47, .135]), .044), { base: lin(0x2B2620), rough: .6 }); [[0, 0], [.018, .012], [-.016, .016]].forEach(([a, b], i) => S.arrowAt(mm(line(q([-.125 + a, 1.02, .105 + b]), q([-.252 + a, .53, .133 + b]), 1), mm(T4([-.02 - i * .06, 0, 0]), QUIV)))); };
  const TOOL = { epee: [.0675, .036, .0030], foil: [.056, .024, .0024], sabre: [.062, .034, .0026] };
  S.fencer = (g, w = 'epee', zone = 0) => {
    S.athlete(g, FENCER, { zone }); const J = g.J, d = V.norm(J.dirL), up = V.norm(V.sub([0, 1, 0], V.mul(d, d[1]))), c = V.add(J.handL, V.mul(d, .070)), [r, th] = TOOL[w], z = zone === 1, tip = V.add(c, V.mul(d, .90));
    [[mm(g.head, T4([0, 1.648, .026])), [.098, .132, .112], z || zone === 3], [mm(g.head, mm(T4([0, 1.655, .012]), RX(-.12))), [.108, .143, .017], z || zone === 3], [mm(g.head, mm(T4([0, 1.520, .058]), RX(-.45))), [.074, .085, .046], !!zone]].forEach(([M, k, on]) => blob(ball, M, k, { zone: on }));
    const e = (a, b) => V.add(c, V.add(V.mul(d, a), V.mul(up, b))); hard(() => { blob(ball, line(c, V.add(c, V.mul(d, 1)), 1), [th, r, r]); draw(tube, line(e(-.17, -.004), c, .013)); draw(tube, line(c, V.add(c, V.mul(d, .45)), .0072)); draw(tube, line(V.add(c, V.mul(d, .45)), tip, .0052)); blob(ball, T4(tip), [.009, .009, .009]);
    if (w === 'sabre') { let a = e(.012, -.058); [[-.03, -.078], [-.08, -.080], [-.13, -.060], [-.165, -.012]].forEach(([p, q]) => { const b = e(p, q); draw(tube, line(a, b, .0075)); a = b; }); } });
  };
  S.fighter = (g) => { S.athlete(g, FIGHTER); profile(g); };
  S.climber = (g) => { S.athlete(g, CLIMBER); blob(ball, mm(g.pel, T4([.03, .985, -.135])), [.050, .066, .045]); const t = [[0, 1.70, -.105], [0, 1.655, -.150], [.012, 1.58, -.168], [.02, 1.50, -.160]].map((p) => mul(g.head, p).slice(0, 3)); t.forEach((p, i) => i && draw(tube, line(t[i - 1], p, .021 - i * .004))); };
  const HUES = [0xD9573B, 0x5D7F96, 0xE3B34A, 0x7A6A9C], EXTRA = [[-.95, 2.6, .07, 1], [.92, 2.75, .08, 2], [-1.0, 1.2, .06, 2], [.98, 1.25, .07, 1], [-.72, 3.3, .08, 3], [.78, 3.35, .06, 3], [-.82, .5, .05, 3], [.86, .45, .06, 2], [-.75, 1.95, .055, 1], [.95, 2.0, .05, 3], [-.30, 3.35, .05, 1], [.50, 2.75, .05, 1], [-.62, 1.0, .045, 2], [.62, 1.55, .045, 3]];
  /** real holds, bolted to the wall; the climber's own share one color */
  S.holds = (at) => { const al = at.al ?? 1, top = at.top ?? 9, h = (x, u, r, c) => u < top && blob(ball, T4([at[0] + x, at[1] + u, WZ + r * .30]), [r * 1.2, r * .78, r * .72], { base: lin(c), rough: .75 }); S.al = al; HOLDS.forEach(([x, u, r]) => h(x, u, r, HUES[0])); EXTRA.forEach(([x, u, r, c]) => h(x, u, r, HUES[c])); S.al = 1; };
  S.bowM = (s, at = [0, 0, 0]) => mm(T4(V.add(s.bow, at)), mm(RZ(s.bowA), FLIP));
  S.nockIn = (s) => [-.24 - s.pull * .48, .048, 0];
  S.flight = flight;
  /** the wall at one moment. a: archer with a shot; fly 0..1 along the flight once the arrow has gone, real how much of the real arrow shows; hits: height and side of arrows in the face; others: more athletes {who, g, x, y, al}; holds: where a set of holds is bolted on; dry: only feed the smoke, show nothing yet */
  S.field = (a, o = {}) => {
    const all = o.others || [], fence = all.filter((q) => q.who === 'fencer' && q.y), tm = o.tm || 0, dt = o.dt ?? Math.min(.05, Math.max(0, tm - last)); last = tm;
    const flying = () => { const f = S.flight(o.fly, o.hit); S.arrowAt(mm(T4(f.p), mm(RZ(f.pit), RX(o.spin || 0))), { al: o.real ?? 1 }); }, away = o.fly !== undefined && o.fly !== null && o.fly < 1;
    const people = () => {
      if (o.archer !== false) { const s = a.s, M = S.bowM(s, o.at), nk = S.nockIn(s); S.archer(a); S.bowAt(M, { pull: s.pull, nock: nk }); if (s.fly < 0) S.arrowAt(mm(M, T4([nk[0] + .391, .055, .012]))); }
      if (away) flying(); all.forEach((q) => { S.al = q.al ?? 1; if (S.al > .02) S[q.who](q.g, q.x, q.y); S.al = 1; });
    };
    if (dt > 0) smolder(people, fence.length ? () => fence.forEach((q) => S.fencer(q.g, q.x, q.y)) : null, tm, dt); if (o.dry) return;
    shadows(people, o.holds ? () => o.holds.forEach(S.holds) : null);
    S.back(1, tm); (o.holds || []).forEach(S.holds); if (away && (o.real ?? 1) > .02) flying();
    if (o.target !== false) { S.targetAt(); (o.hits || []).forEach(([y, z]) => S.arrowAt(mm(T4([D - .30, y, z]), mm(RY(-z * .06), RZ(-.035 + (y - TY) * .05))))); }
  };
  S.clear = () => { air.clear(); last = 0; };
  S.draw = draw; S.tube = tube; S.line = line; return S;
}
export { joints, at, T, sm, cl, lin };
