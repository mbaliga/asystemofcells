// The chart: soft contours around whatever is written on it, and rings that travel outward. Shapes are rounded boxes that flow together when they come close.
const N = 6, FS = `precision highp float;uniform vec2 R;uniform float q1,u1,k1;uniform vec4 b[6];uniform vec4 c[6];uniform vec4 g[6];uniform vec3 C0,C1,C2,C3,C4,LA,RC;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float bx(vec2 p,vec2 s,float r){vec2 d=abs(p)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float smin(float a,float d,float k){float h=max(k-abs(a-d),0.)/k;return min(a,d)-h*h*k*.25;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y*q1-gl_FragCoord.y)/q1;float d=1e4,w=0.,l=0.;
 for(int i=0;i<6;i++){if(c[i].y<=.001)continue;float e=bx(p-b[i].xy,b[i].zw,c[i].x)+(1.-c[i].y)*u1*3.6+c[i].w;d=d>9e3?e:smin(d,e,u1*k1);float k=exp(-max(e,-60.)/(u1*.35));w+=k;l+=k*c[i].z;}
 l=w>0.?l/w:0.;float far=clamp(d/(u1*2.6),0.,1.);d+=(vn(p/u1*.27+4.)-.5)*u1*1.5*far+(vn(p/u1*.72+1.7)-.5)*u1*.34*far;d+=((vn(p/u1*.23+9.)-.5)*1.0+(vn(p/u1*.62+3.)-.5)*.26)*u1*smoothstep(.2,.9,l);
 float a=.75/q1;
 #define B(t) (1.-smoothstep(t-a,t+a,d))
 vec3 o=C0;o=mix(o,C1,B(u1*2.45));o=mix(o,C2,B(u1*1.55));o=mix(o,C3,B(u1*.78));o=mix(o,mix(C4,LA,smoothstep(.35,.65,l)),B(0.));
 for(int i=0;i<6;i++){if(g[i].w<=.002)continue;float m=length(p-g[i].xy)-g[i].z;float t=(1.-smoothstep(1.1,2.1,abs(m)));float wake=exp(-max(-m,0.)/46.)*step(m,0.);o=mix(o,RC,clamp(t*g[i].w+wake*g[i].w*.13,0.,1.));}
 gl_FragColor=vec4(o,1.);}`;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const TINT = { C0: '#A6DADF', C1: '#BAE3E6', C2: '#CFECEC', C3: '#E3F5F3', C4: '#F9FDFB', LA: '#F8E1A0', RC: '#B3126B' };
export class Sea {
  constructor(cv) {
    this.cv = cv; this.sh = new Float32Array(N * 4); this.sc = new Float32Array(N * 4); this.rg = new Float32Array(N * 4); const g = this.g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (g) this.init(); if (!this.u) this.x = cv.getContext('2d');
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = 1; }); cv.addEventListener('webglcontextrestored', () => { this.lost = 0; this.init(); if (this.onback) this.onback(); });
  }
  init() {
    const g = this.g, sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { this.u = null; const n = this.cv.cloneNode(); this.cv.replaceWith(n); this.cv = n; return; }
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); const u = this.u = {}; ['R', 'q1', 'u1', 'k1', 'b[0]', 'c[0]', 'g[0]', ...Object.keys(TINT)].forEach((n) => { u[n] = g.getUniformLocation(p, n); }); Object.entries(TINT).forEach(([k, v]) => g.uniform3f(u[k], ...hex(v)));
  }
  size(W, H) { this.W = W; this.H = H; this.q = Math.min(2, devicePixelRatio || 1, Math.sqrt(3e6 / (W * H))); const w = Math.round(W * this.q), h = Math.round(H * this.q); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  /** shapes: [cx, cy, half width, half height, radius, presence 0..1, land 0..1, lift]; rings: [x, y, r, alpha] */
  draw(shapes, rings, unit, k = 1.5) {
    if (this.lost || !this.W) return; const { sh, sc, rg, u, g } = this; sh.fill(0); sc.fill(0); rg.fill(0); shapes.slice(0, N).forEach((s, i) => { sh.set([s[0], s[1], Math.max(1, s[2]), Math.max(1, s[3])], i * 4); sc.set([Math.min(s[4], s[2], s[3]), s[5], s[6], s[7] || 0], i * 4); }); rings.slice(-N).forEach((r, i) => rg.set(r, i * 4));
    if (u) { g.viewport(0, 0, this.cv.width, this.cv.height); g.uniform2f(u.R, this.W, this.cv.height / this.q); g.uniform1f(u.q1, this.q); g.uniform1f(u.u1, unit); g.uniform1f(u.k1, k); g.uniform4fv(u['b[0]'], sh); g.uniform4fv(u['c[0]'], sc); g.uniform4fv(u['g[0]'], rg); g.drawArrays(g.TRIANGLES, 0, 3); return; }
    const x = this.x; if (!x) return; x.setTransform(this.q, 0, 0, this.q, 0, 0); x.fillStyle = TINT.C0; x.fillRect(0, 0, this.W, this.H); [[2.45, 'C1'], [1.55, 'C2'], [.78, 'C3'], [0, 0]].forEach(([k, c]) => shapes.forEach((s) => { const e = k * unit - (1 - s[5]) * unit * 3.6; if (s[5] <= .001 || s[2] + e <= 0 || s[3] + e <= 0) return; x.fillStyle = c ? TINT[c] : s[6] > .5 ? TINT.LA : TINT.C4; x.beginPath(); const l = s[0] - s[2] - e, t = s[1] - s[3] - e, w = 2 * (s[2] + e), h = 2 * (s[3] + e); if (x.roundRect) x.roundRect(l, t, w, h, Math.max(0, Math.min(s[4] + e, w / 2, h / 2))); else x.rect(l, t, w, h); x.fill(); }));
    rings.forEach((r) => { if (r[3] <= .002 || r[2] <= 0) return; x.globalAlpha = r[3]; x.strokeStyle = TINT.RC; x.lineWidth = 2; x.beginPath(); x.arc(r[0], r[1], r[2], 0, 7); x.stroke(); x.globalAlpha = 1; });
  }
}
