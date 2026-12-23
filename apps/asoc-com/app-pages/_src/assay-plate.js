// The steel plate: text cut into metal, lit by one lamp, heated along a line. Everything on it is drawn once into a texture; the shader does the metal.
const FS = `precision highp float;
uniform vec2 R;uniform sampler2D tA,tB;uniform vec4 pA,pB;uniform float cam,ex,hr,ember,q1;uniform vec3 L;uniform vec4 hot[5];uniform vec2 calm;uniform vec4 pun,mk;
vec3 S(vec2 q){vec4 p=q.y<pB.x?pA:pB;vec2 u=vec2(q.x/R.x,(q.y-p.x)/p.y);if(u.y<0.||u.y>1.||u.x<0.||u.x>1.)return vec3(0.);
 vec3 t=q.y<pB.x?texture2D(tA,u).rgb:texture2D(tB,u).rgb;t.rg*=smoothstep(t.b-.004,t.b+.03,p.w);
 if(mk.z>0.&&distance(q,mk.xy)<mk.z)t.rg*=mk.w;return t;}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 temper(float t){vec3 c=vec3(1.);
 c=mix(c,vec3(1.,.88,.60),smoothstep(.10,.24,t));c=mix(c,vec3(.80,.52,.34),smoothstep(.24,.36,t));c=mix(c,vec3(.50,.33,.52),smoothstep(.36,.47,t));
 c=mix(c,vec3(.24,.36,.60),smoothstep(.47,.60,t));c=mix(c,vec3(.10,.10,.12),smoothstep(.60,.80,t));return c;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,R.y*q1-gl_FragCoord.y)/q1,q=vec2(p.x,p.y+cam);
 float cl=smoothstep(calm.x-34.,calm.x-4.,p.y)*calm.y,keep=(1.-cl)*smoothstep(50.,66.,p.y);
 vec3 t=S(q)*vec3(keep,keep,1.);
 vec2 g=vec2(S(q+vec2(.9,0)).g-S(q-vec2(.9,0)).g,S(q+vec2(0,.9)).g-S(q-vec2(0,.9)).g)*.62+vec2(S(q+vec2(2.4,0)).g-S(q-vec2(2.4,0)).g,S(q+vec2(0,2.4)).g-S(q-vec2(0,2.4)).g)*.38;g*=keep;
 float a=vn(vec2(q.x*.011,q.y*1.15)),b=vn(vec2(q.x*.035+7.,q.y*2.3)),c=vn(vec2(q.x*.0021+3.,q.y*.012));float br=(a*.6+b*.4)-.5;
 vec3 l=normalize(vec3(L.xy-p,L.z)),H=normalize(l+vec3(0,0,1.));
 float sx=H.x+br*.055,sp=exp(-sx*sx/.030)*exp(-H.y*H.y/.9);
 float v=.655+.235*sp+br*.055*(1.-.6*cl)+(c-.5)*.05;v=mix(v,.79+br*.03,smoothstep(calm.x-190.,calm.x+40.,p.y)*calm.y*.74);
 v+=clamp(dot(g,l.xy)*.62,-.34,.34);
 vec3 col=v*vec3(.985,1.,1.015);
 float T=0.;for(int i=0;i<5;i++){vec4 z=hot[i];float dx=max(max(z.x-q.x,q.x-z.y),0.),dy=q.y-z.z,d2=dx*dx+dy*dy;T=max(T,z.w*exp(-d2/(hr*hr)));}
 T*=keep;float T2=clamp(T+br*.05*step(.02,T),0.,1.);
 vec3 tint=temper(T2);col*=tint;
 col*=1.-.80*t.r*(1.-smoothstep(.55,.8,T));
 float gl=smoothstep(.55,.92,T);
 vec3 fire=mix(vec3(.95,.24,.03),vec3(1.,.80,.40),smoothstep(.35,1.,t.r)*smoothstep(.75,1.,T));
 col=mix(col,fire,gl*smoothstep(.12,.6,t.r));col+=vec3(.55,.13,.02)*gl*.16;
 if(ex<.999){float e=ember;vec3 d=col*vec3(.075,.072,.078)*(1.-e*0.);
  float n=0.;n+=S(q+vec2(5,0)).g+S(q-vec2(5,0)).g+S(q+vec2(0,5)).g+S(q-vec2(0,5)).g+S(q+vec2(8,8)).g+S(q+vec2(-8,8)).g+S(q+vec2(8,-8)).g+S(q-vec2(8,8)).g;n*=.125*keep;
  float lv=t.g;vec3 em=mix(vec3(.86,.25,.09),vec3(1.,.83,.50),smoothstep(.45,1.,lv));
  d+=vec3(.62,.13,.02)*n*n*1.5*e;d=mix(d,em,clamp(t.r*1.05,0.,1.)*e);col=mix(d,col,ex);}
 if(pun.w>0.){float r=pun.w*(1.+.16*pun.z);vec2 s=p-pun.xy-vec2(10.,16.)*pun.z*1.6-vec2(1.,3.);float bl=5.+30.*pun.z;
  float sh=1.-smoothstep(r-bl,r+bl,length(s)+bl*.35);col*=1.-.62*sh*(1.-.35*pun.z);
  vec2 k=p-pun.xy;float m=length(k),aa=1.-smoothstep(r-1.,r+.4,m);
  if(aa>0.){float an=atan(k.y,k.x),la=atan(l.y,l.x);float ring=vn(vec2(m*2.1,3.))-.5;float cs=cos(an-la);
   float w=.60+.34*pow(abs(cs),7.)+ring*.10+.05*cs;float ed=smoothstep(r-7.,r-2.,m);w+=ed*dot(k/max(m,1.),l.xy)*.42;w=mix(w,.84+ring*.05,(1.-smoothstep(r*.50,r*.62,m))*.8);
   col=mix(col,w*vec3(1.,.985,.965),aa);}}
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/** Paints a display list. Red is how dark the cut is, green how deep, blue when it appears. */
export function paint(x, list, s) {
  for (const o of list) {
    const [r, g, b] = o.v || [1, .55, 0]; x.fillStyle = x.strokeStyle = `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
    if (o.t !== undefined) { x.font = `${o.w || 500} ${o.k || 'condensed'} ${o.s * s}px Archivo`; x.textAlign = o.a || 'left'; x.textBaseline = 'alphabetic'; x.fillText(o.t, o.x * s, o.y * s); }
    else if (o.p) { x.beginPath(); o.p.forEach((pl) => { pl.forEach((q, i) => (i ? x.lineTo(q[0] * s, q[1] * s) : x.moveTo(q[0] * s, q[1] * s))); if (!o.open) x.closePath(); }); if (o.lw) { x.lineWidth = o.lw * s; x.lineCap = x.lineJoin = 'round'; x.stroke(); } else x.fill('evenodd'); }
  }
}
let mc = null; export function width(t, size, w = 500, k = 'condensed') { mc = mc || document.createElement('canvas').getContext('2d'); mc.font = `${w} ${k} 100px Archivo`; return mc.measureText(t).width * size / 100; }

export class Plate {
  constructor(cv) {
    this.cv = cv; this.W = this.H = 1; this.q = 1; this.tex = new Map(); const g = this.g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }) || null; if (g) this.init(); else this.x = cv.getContext('2d'); if (this.dead) { const n = cv.cloneNode(); cv.replaceWith(n); cv = this.cv = n; this.g = null; this.x = n.getContext('2d'); }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.tex.clear(); this.init(); if (this.onback) this.onback(); });
  }
  init() {
    const g = this.g, sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { this.dead = true; return; } g.useProgram(p); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    this.u = {}; ['R', 'tA', 'tB', 'pA', 'pB', 'cam', 'ex', 'hr', 'ember', 'q1', 'L', 'hot[0]', 'calm', 'pun', 'mk'].forEach((n) => { this.u[n] = g.getUniformLocation(p, n); }); this.max = Math.min(4096, g.getParameter(g.MAX_TEXTURE_SIZE) || 2048);
  }
  size(W, H) {
    this.W = W; this.H = H; const d = Math.min(2, devicePixelRatio || 1); this.q = Math.min(d, Math.sqrt(2.6e6 / (W * H)), 4096 / W); const w = Math.round(W * this.q), h = Math.round(H * this.q); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
  }
  /** One panel of the plate: { key, h, list }. Redrawn only when its list changes. */
  panel(o) {
    let e = this.tex.get(o.key); if (e && e.list === o.list && e.W === this.W) return e; const s = Math.min(this.q, 4096 / this.W, (this.max || 4096) / o.h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(this.W * s)); c.height = Math.max(1, Math.round(o.h * s)); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); paint(x, o.list, s);
    const g = this.g; if (g) { const t = (e && e.t) || g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, c); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v)); e = { t, list: o.list, W: this.W }; c.width = c.height = 0; } else e = { list: o.list, W: this.W, s };
    this.tex.set(o.key, e); if (this.tex.size > 5) for (const k of this.tex.keys()) if (k !== o.key && !(this.keep || []).includes(k)) { const z = this.tex.get(k); if (g && z.t) g.deleteTexture(z.t); this.tex.delete(k); break; } return e;
  }
  draw(o) {
    if (this.lost) return; if (!this.g) return this.flat(o); const g = this.g, u = this.u; this.keep = [o.A.key, o.B.key]; const a = this.panel(o.A), b = this.panel(o.B); g.viewport(0, 0, this.cv.width, this.cv.height);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, a.t); g.uniform1i(u.tA, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, b.t); g.uniform1i(u.tB, 1); g.activeTexture(g.TEXTURE0);
    g.uniform2f(u.R, this.W, this.cv.height / this.q); g.uniform1f(u.q1, this.q); g.uniform4f(u.pA, o.A.top, o.A.h, 0, o.A.front ?? 1.1); g.uniform4f(u.pB, o.B === o.A ? 1e7 : o.B.top, o.B.h, 0, o.B.front ?? 1.1); g.uniform1f(u.cam, o.cam); g.uniform1f(u.ex, o.ex ?? 1); g.uniform1f(u.ember, 1); g.uniform1f(u.hr, o.hr || 40); g.uniform3f(u.L, ...o.L);
    const z = new Float32Array(20); (o.hot || []).slice(0, 5).forEach((q, i) => z.set(q, i * 4)); g.uniform4fv(u['hot[0]'], z); g.uniform2f(u.calm, ...(o.calm || [1e5, 0])); g.uniform4f(u.pun, ...(o.pun || [0, 0, 0, 0])); g.uniform4f(u.mk, ...(o.mk || [0, 0, 0, 0])); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  /** No WebGL: the same text, printed on a flat plate. */
  flat(o) {
    const x = this.x; if (!x) return; const s = this.q, dark = (o.ex ?? 1) < .5; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = dark ? '#121214' : '#C9CDD0'; x.fillRect(0, 0, this.cv.width, this.cv.height); x.save(); if (o.calm) { x.beginPath(); x.rect(0, 58 * s, this.cv.width, (o.calm[0] - 64) * s); x.clip(); }
    for (const P of o.A === o.B ? [o.A] : [o.A, o.B]) { x.save(); x.translate(0, (P.top - o.cam) * s); paint(x, P.list.map((q) => ({ ...q, v: dark ? [1, .5, .2] : (q.v || [1])[0] > .5 ? [.08, .09, .1] : [.55, .57, .58] })), s); x.restore(); }
    (o.hot || []).forEach((h) => { x.fillStyle = `rgba(190,50,5,${.35 * h[3]})`; x.fillRect((h[0] - 6) * s, (h[2] - o.cam - 14) * s, (h[1] - h[0] + 12) * s, 28 * s); }); x.restore();
    if (o.pun && o.pun[3]) { x.fillStyle = '#E3E5E6'; x.beginPath(); x.arc(o.pun[0] * s, o.pun[1] * s, o.pun[3] * s, 0, 7); x.fill(); }
  }
}
