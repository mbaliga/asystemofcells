// The athletes as smoke. Each frame their outline on the wall feeds a small picture of density, laid over the stretch of wall in view, in metres.
// The picture drifts upward, curls and thins by itself: a still body keeps being fed and only smolders, a fast limb leaves what it was behind.
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
`;
/** shared by the drift and by the wall that shows it: soft tiling noise, four kinds in one picture */
export const NOISE = `uniform sampler2D noi;vec4 nz(vec2 p){return texture(noi,p);}`;
const DRIFT = `${HEAD}in vec2 q;out vec4 o;uniform sampler2D was,src;uniform vec4 win,old;uniform float tm,dt;${NOISE}
vec2 curl(vec2 p,float s){const float e=.012;p*=s;vec4 a=vec4(nz(p+vec2(e,0.)).r,nz(p-vec2(e,0.)).r,nz(p+vec2(0.,e)).r,nz(p-vec2(0.,e)).r);return vec2(a.z-a.w,a.y-a.x)/(2.*e)*.1;}
void main(){vec2 u=q*.5+.5,P=win.xy+u*win.zw;vec2 v=vec2(.03,.19)+.62*curl(P+vec2(0.,-tm*.10),.42)+.34*curl(P+vec2(3.1,-tm*.17),1.15);
vec2 r=(P-v*dt-old.xy)/old.zw,s=texture(src,u).rg;float in_=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.);vec2 d=texture(was,r).rg*in_;
/* the same picture a few centimetres out of focus: how much body there is around a point, so the wall can shade it as one mass */
float w=texture(was,r).r*.16;for(int i=0;i<6;i++){float g=float(i)*1.0472;vec2 e=vec2(cos(g),sin(g)),f=vec2(cos(g+.5236),sin(g+.5236));w+=texture(was,r+e*.026/old.zw).r*.085+texture(was,r+f*.054/old.zw).r*.055;}
float thin=.40+1.9*nz(P*.8+vec2(.2,-tm*.12)).g;thin+=3.4*smoothstep(.22,.80,d.x)+5.*max(d.x-1.25*w,0.);d=max(d*exp(-dt*thin)-.045*dt,0.);d+=max(s-d,0.)*(1.-exp(-dt*17.));
o=vec4(d.x+(nz(q*7.3+tm).b-.5)*.003,d.y,w*in_,1.);}`;
/** what the wall shows at P: x how dark, y how much of it is a fencer's target */
export const SMOKE = `uniform sampler2D smk;uniform vec4 win;uniform float puff;
vec2 smoke(vec2 P,float tm){if(puff<.5)return vec2(0.);vec2 u=(P-win.xy)/win.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec2(0.);
/* the noise only bends and frays the edge, and only slowly along it: anything finer reads as lumps. Inside, the tone comes from how much body there is, not from noise */
vec2 a=nz(P*.42+vec2(.0,-tm*.040)).rg-.5,b=nz(P*.95+vec2(.37,-tm*.080)).gr-.5;float k=1.-.72*smoothstep(.15,.85,texture(smk,u).b);
vec3 m=texture(smk,(P+(a*.10+b*.035)*k-win.xy)/win.zw).rgb;float st=nz(vec2(P.x*2.1+a.x*.8+b.x*.25,P.y*.50-tm*.080)).g,s=mix(m.r,m.b,.62);
float up=clamp(m.b-texture(smk,(P+vec2(a.x*.20,.11)-win.xy)/win.zw).b,0.,1.);s-=(.36*(st-.36)+.80*up)*s*(1.12-s);
float deep=smoothstep(.35,.95,m.b),veil=nz(vec2(P.x*.46+a.x*.4+b.y*.12,P.y*.42-tm*.060+a.y*.2)).r;float x=smoothstep(.08,.80,s)*(.44+.24*deep+(.22+.12*deep)*veil)*(1.-.45*up)*(1.+.34*smoothstep(4.5,7.,win.z));
/* what has already left the body: thinner, pulled out into strands as it climbs */
vec3 w=texture(smk,(P+a*.13+b*.05-vec2(.01,.045)-win.xy)/win.zw).rgb;x+=(w.r*.5+w.b*.5)*smoothstep(.22,.86,st)*.70*(1.-smoothstep(.02,.70,s))*(1.-x);
vec2 g=m.r>w.r?m.rg:w.rg;return vec2(clamp(x,0.,1.),smoothstep(.2,.7,g.g/max(g.r,.06)));}`;
/* noise that tiles: waves in every direction laid over each other, so it has no grid to show. The first two kinds are slow and smooth, the other two rougher */
export function noise(n) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = new Uint8Array(n * n * 4), wave = Float32Array.from({ length: n }, (_, i) => Math.sin(i / n * Math.PI * 2));
  for (let c = 0; c < 4; c++) { const v = new Float32Array(n * n), top = c < 2 ? 4.3 : 11; let lo = 9, hi = -9;
    for (let k = 0; k < (c < 2 ? 22 : 44);) { const a = Math.round((rnd() * 2 - 1) * top), b = Math.round((rnd() * 2 - 1) * top), r = Math.hypot(a, b); if (r < 1 || r > top) continue; k++; const w = Math.pow(r, -1.15), ph = Math.floor(rnd() * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) v[y * n + x] += w * wave[(((a * x + b * y + ph) % n) + n) % n]; }
    for (const x of v) { lo = Math.min(lo, x); hi = Math.max(hi, x); } for (let i = 0; i < n * n; i++) out[i * 4 + c] = 255 * (v[i] - lo) / (hi - lo); }
  return out;
}
export function smoker(gl, comp, VB, quad) {
  const P = comp(VB, DRIFT), tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); return t; }, soft = (wrap) => { [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], ...(wrap ? [] : [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); };
  gl.activeTexture(gl.TEXTURE3); const noi = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise(128)); soft(true);
  gl.activeTexture(gl.TEXTURE2); const pic = () => ({ t: tex(), fb: gl.createFramebuffer() }), src = pic(); let a = pic(), b = pic(); const depth = gl.createRenderbuffer(); gl.activeTexture(gl.TEXTURE0);
  const K = { w: 0, h: 0, win: null, old: null, last: 0, long: 640, on: false };
  const alloc = (w, h) => { K.w = w; K.h = h; gl.activeTexture(gl.TEXTURE2); [src, a, b].forEach((q) => { gl.bindTexture(gl.TEXTURE_2D, q.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); soft(); gl.bindFramebuffer(gl.FRAMEBUFFER, q.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.t, 0); }); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, src.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); gl.activeTexture(gl.TEXTURE0); K.clear(); };
  K.clear = () => { if (!K.w) return; gl.clearColor(0, 0, 0, 0); [a, b].forEach((q) => { gl.bindFramebuffer(gl.FRAMEBUFFER, q.fb); gl.clear(gl.COLOR_BUFFER_BIT); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); K.old = null; };
  /** one step. win: x, y, width and height in metres of the wall to cover; feed(vp) draws who is there through a flat view of that window */
  K.step = (win, ratio, tm, dt, feed) => {
    const w = Math.round(ratio >= 1 ? K.long : K.long * ratio), h = Math.round(ratio >= 1 ? K.long / ratio : K.long); if (w !== K.w || h !== K.h) alloc(w, h);
    K.win = win; gl.bindFramebuffer(gl.FRAMEBUFFER, src.fb); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    feed(new Float32Array([2 / win[2], 0, 0, 0, 0, 2 / win[3], 0, 0, 0, 0, 0, 0, -1 - 2 * win[0] / win[2], -1 - 2 * win[1] / win[3], 0, 1]));
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(P.u('src'), 0); gl.uniform1i(P.u('was'), 2); gl.uniform1i(P.u('noi'), 3);
    gl.uniform4fv(P.u('win'), win); gl.uniform4fv(P.u('old'), K.old || win); gl.uniform1f(P.u('tm'), tm % 512); gl.uniform1f(P.u('dt'), dt); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); [a, b] = [b, a]; K.old = win; K.on = true; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.activeTexture(gl.TEXTURE0);
  };
  return K;
}
