// The athletes as smoke. Each frame their outline on the wall feeds a small picture of density, laid over the stretch of wall in view, in metres.
// The picture drifts upward, curls and thins by itself: a still body keeps being fed and only smolders, a fast limb leaves what it was behind.
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
`;
/** shared by the drift and by the wall that shows it: soft tiling noise, four kinds in one picture */
export const NOISE = `uniform sampler2D noi;vec4 nz(vec2 p){return texture(noi,p);}`;
const DRIFT = `${HEAD}in vec2 q;out vec4 o;uniform sampler2D was,src;uniform vec4 win,old;uniform float tm,dt;${NOISE}
vec2 curl(vec2 p,float s){const float e=.012;p*=s;vec4 a=vec4(nz(p+vec2(e,0.)).r,nz(p-vec2(e,0.)).r,nz(p+vec2(0.,e)).r,nz(p-vec2(0.,e)).r);return vec2(a.z-a.w,a.y-a.x)/(2.*e)*.1;}
void main(){vec2 u=q*.5+.5,P=win.xy+u*win.zw;vec2 v=vec2(.03,.15)+.62*curl(P+vec2(0.,-tm*.10),.42)+.34*curl(P+vec2(3.1,-tm*.17),1.15);
vec2 r=(P-v*dt-old.xy)/old.zw,s=texture(src,u).rg;float in_=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.);vec2 d=texture(was,r).rg*in_;
float thin=1.0+2.3*nz(P*.8+vec2(.2,-tm*.12)).g;thin+=2.3*smoothstep(.35,.90,d.x);d=max(d*exp(-dt*thin)-.06*dt,0.);d+=max(s-d,0.)*(1.-exp(-dt*17.));
o=vec4(d.x+(nz(q*7.3+tm).b-.5)*.003,d.y,0.,1.);}`;
/** what the wall shows at P: x how dark, y how much of it is a fencer's target */
export const SMOKE = `uniform sampler2D smk;uniform vec4 win;uniform float puff;
vec2 smoke(vec2 P,float tm){if(puff<.5)return vec2(0.);vec2 u=(P-win.xy)/win.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec2(0.);
vec2 a=nz(P*.50+vec2(.0,-tm*.045)).rg-.5,b=nz(P*1.5+vec2(.37,-tm*.110)).ba-.5;float d0=texture(smk,u).r,k=mix(.90,.24,smoothstep(.08,.80,d0));
vec2 m=texture(smk,(P+(a*.15+b*.055)*k-win.xy)/win.zw).rg;float n=nz(P*1.05+a*.30+vec2(.1,-tm*.070)).b*.74+nz(P*3.4+b*.25+vec2(.6,-tm*.15)).r*.26;
float x=smoothstep(n*.60,n*.60+.58,m.r)*(.40+.98*n)*(1.+.42*smoothstep(4.5,7.,win.z));
/* what has already left the body: thinner, pulled out into strands as it climbs */
vec2 w=texture(smk,(P+a*.30+b*.09-vec2(.01,.080)-win.xy)/win.zw).rg;float st=nz(vec2(P.x*2.3+a.x*.9,P.y*.62-tm*.085)).g;x=max(x,w.r*smoothstep(.34,.86,st)*.50);
vec2 g=m.r>w.r?m:w;return vec2(clamp(x,0.,1.),smoothstep(.2,.7,g.g/max(g.r,.06)));}`;
/* noise that tiles: four octaves of a wrapped lattice, stretched to use the whole range */
export function noise(n) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) { const v = new Float32Array(n * n); let lo = 9, hi = -9;
    [[4, .5], [8, .27], [16, .15], [32, .08]].forEach(([k, w]) => { const g = Array.from({ length: k * k }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * k, Y = y / n * k, i = Math.floor(X), j = Math.floor(Y), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), a = f(X - i), b = f(Y - j), q = (p, r) => g[(r % k) * k + p % k]; v[y * n + x] += w * ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b); } });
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
