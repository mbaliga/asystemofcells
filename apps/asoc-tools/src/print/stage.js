// The stage: the print plate, the printer around it, the models on it and the sliced layers. Plain WebGL 1, no library,
// so it starts at once on a phone. Units are millimetres, Z is up, the plate is z = 0.
// Look (owner's rules): a drawing on paper. The machine is in matte, low contrast greys that dissolve into the ground
// with no horizon; the printable volume is an outline; ink lines carry their weight (outline 2.4, edge 1.2, line 0.8,
// hair 0.55 px) and a model casts a solid black shadow, hatched at night. A model is lit while it is inside the volume,
// and grey with diagonal strokes when it is not. Changing plates lifts one away while the next comes down.
import { STRIDE, K } from './gcode.js'

const LOOK = {
  light: { ground: '#ffffff', bed: '#f3f4f5', bedEdge: '#d3d6da', grid: '#c9cdd2', body: '#eceef0', ink: '#07070a', out: '#d4d7db', shadow: '#07070a', grain: '#8b8b92', amb: 0.52, key: 0.46 },
  dark: { ground: '#0e0e14', bed: '#191920', bedEdge: '#2b2b35', grid: '#3a3a46', body: '#24242f', ink: '#f1f1f6', out: '#4a4a56', shadow: '#8f8f9c', grain: '#191920', amb: 0.34, key: 0.58 },
}
const PEN = { cut: 3.4, outline: 2.4, edge: 1.2, line: 0.8, hair: 0.55 }
// Layer view: greys carry the print, by how deep inside the part a line lies. Only what is not the part has a colour.
const TINT = {
  light: ['#e9ebee', '#c9ced4', '#aab2bb', '#a7aeb7', '#bac0c7', '#f7f8f9', '#bac0c7', '#9aa3ad', '#b3a6ff', '#cfd4da', '#c2c8ce', '#b3a6ff', '#c2c8ce'],
  dark: ['#c9ced5', '#828b96', '#6e7782', '#565f6a', '#707985', '#e4e7eb', '#707985', '#8b95a1', '#7867e6', '#4b535d', '#76808b', '#7867e6', '#76808b'],
}
// The familiar colours of desktop slicers, for people who read a print by them.
const CODED = ['#e8893a', '#e6cf4d', '#4a6fe0', '#b3524a', '#a874d8', '#e4574f', '#6f74dd', '#5c93cf', '#4cbf62', '#4f9a8c', '#f2f2f2', '#c8e3c9', '#9aa3ad']
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

// Millimetres squared overflow a phone's half floats, so ask for full precision wherever there is any.
const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
const VS_MESH = `attribute vec3 p;attribute vec3 n;uniform mat4 vp;uniform mat4 m;varying vec3 vw,vn;
void main(){vec4 w=m*vec4(p,1.);vw=w.xyz;vn=mat3(m)*n;gl_Position=vp*w;}`
const LIGHT = `uniform vec3 ground,centre;uniform float reach,amb,key;
vec3 lit(vec3 c,vec3 n,float glow){float k=dot(n,normalize(vec3(-.72,-.2,.72)))*.5+.5;float up=n.z*.5+.5;return c*(amb+key*k*k+.10*up+glow);}
vec3 haze(vec3 c,vec3 w,float a){float d=length((w-centre)*vec3(1.,1.,.8))/reach;return mix(c,ground,clamp(smoothstep(.75,2.3,d)*a,0.,1.));}`
const FS_MESH = `${PREC}varying vec3 vw,vn;uniform vec3 colour,ink;uniform float alpha,glow,hatch,dpx;${LIGHT}
void main(){vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;vec3 c=lit(colour,n,glow);
float s=fract((gl_FragCoord.x+gl_FragCoord.y)/(dpx*8.));c=mix(c,ink,hatch*step(s,.17)*.8);gl_FragColor=vec4(haze(c,vw,1.),alpha);}`
const VS_FLAT = `attribute vec3 p;uniform mat4 vp;uniform mat4 m;uniform vec3 squash;varying vec3 vw;uniform float roof;
void main(){vec4 w=m*vec4(p,1.);if(squash.z>0.){w.xy+=squash.xy*min(w.z,roof);w.z=squash.z;}vw=w.xyz;gl_Position=vp*w;}`
const FS_FLAT = `${PREC}varying vec3 vw;uniform vec3 colour,paper;uniform float alpha,fade,grain,dpx;uniform vec4 edge;${LIGHT}
// a shadow stays on the plate (edge: half width, half depth, or a radius); solid with a fine paper grain, or strokes at night
void main(){vec3 c=colour;if(grain>0.){vec2 q=vw.xy-centre.xy;if(edge.z>0.?length(q)>edge.z:(abs(q.x)>edge.x||abs(q.y)>edge.y))discard;vec2 g=floor(gl_FragCoord.xy/dpx);
if(grain<1.5){float r=fract(sin(dot2(g))*43758.5453);c=mix(c,paper,step(.962,r));}else if(fract((gl_FragCoord.x-gl_FragCoord.y)/(dpx*5.))>.3)discard;}
gl_FragColor=vec4(haze(c,vw,fade),alpha);}`.replace('void main(){vec3 c', 'float dot2(vec2 g){return g.x*12.9898+g.y*78.233;}void main(){vec3 c')
// a pen line: the segment a to b, w px wide whatever the distance, and brought `bias` px nearer the eye, so that it sits on its surface
const VS_PEN = `attribute vec3 a;attribute vec3 b;attribute vec2 c;uniform mat4 vp;uniform mat4 m;uniform vec2 view;uniform float w,bias;varying vec3 vw;
void main(){vec4 p=m*vec4(a,1.),q=m*vec4(b,1.);vec4 A=vp*p,B=vp*q;if(A.w<1.&&B.w>1.){float k=(1.-A.w)/(B.w-A.w);A=mix(A,B,k);p=mix(p,q,k);}else if(B.w<1.&&A.w>1.){float k=(1.-B.w)/(A.w-B.w);B=mix(B,A,k);q=mix(q,p,k);}
vec2 d=(B.xy/B.w-A.xy/A.w)*view;d=length(d)>1e-4?normalize(d):vec2(1.,0.);vec4 P=mix(A,B,c.y);vw=mix(p,q,c.y).xyz;
P.xy+=(vec2(-d.y,d.x)*c.x+d*(c.y*2.-1.)*.5)*w/view*P.w;P.z-=bias/P.w;gl_Position=P;}`
// the outline of a model: the model again, a little larger on the screen and behind itself
const VS_HULL = `attribute vec3 p;attribute vec3 n;uniform mat4 vp;uniform mat4 m;uniform vec2 view;uniform float w,bias;varying vec3 vw;
void main(){vec4 q=m*vec4(p,1.);vw=q.xyz;vec4 P=vp*q;vec4 e=vp*vec4(q.xyz+mat3(m)*n,1.);vec2 d=(e.xy/e.w-P.xy/P.w)*view;d=length(d)>1e-5?normalize(d):vec2(0.);P.xy+=d*w*2./view*P.w;P.z+=bias/P.w;gl_Position=P;}`
const FS_PEN = `${PREC}varying vec3 vw;uniform vec3 colour;uniform float alpha,fade;${LIGHT}
void main(){gl_FragColor=vec4(haze(colour,vw,fade),alpha);}`
const VS_LINE = `attribute vec3 v;attribute vec4 a;attribute vec3 b;attribute vec2 c;uniform mat4 vp;uniform float maxOrder,lift;uniform vec3 tint[13];uniform vec3 hot;uniform float heat;uniform vec3 at,eye;uniform float near;
varying vec3 vw,vn,vc;
void main(){vec2 d=a.zw-a.xy;float l=max(length(d),1e-4);d/=l;vec2 s=vec2(-d.y,d.x);float w=b.y,h=b.z;
vec2 q=mix(a.xy,a.zw,v.x)+d*(v.x*2.-1.)*w*.32+s*v.y*w*.5;vec3 P=vec3(q,b.x-h*.5+v.z*h*.5)+at;
vw=P;vec3 tube=vec3(s*v.y,v.z);
// Seen from afar a layer is thinner than a pixel, and round lines would shimmer. There a wall takes the wall's own
// direction and a flat fill faces up; near by, every line is round.
bool lies=c.x>2.5&&c.x<7.5;vec3 even=lies?vec3(0.,0.,1.):vec3(s*(dot(s,eye.xy-P.xy)<0.?-1.:1.),0.);
float px=h/distance(eye,P)*near;vn=mix(even,tube,smoothstep(1.2,4.,px));vec3 t=tint[int(c.x+.5)];vc=mix(t,hot,heat);
gl_Position=c.y>maxOrder?vec4(2.,2.,2.,1.):vp*vec4(P,1.);}`
const FS_LINE = `${PREC}varying vec3 vw,vn,vc;uniform float glow;${LIGHT}
void main(){gl_FragColor=vec4(haze(lit(vc,normalize(vn),glow),vw,1.),1.);}`

// ---- small matrix helpers (column-major) ----
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
export const move = (x, y, z) => Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1)
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return Float32Array.of(t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0) }
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const look = (eye, at) => { const z = norm(eye.map((c, i) => c - at[i])), x = norm(cross([0, 0, 1], z)), y = cross(z, x); return Float32Array.of(x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1) }
const ease = (t) => 1 - (1 - t) ** 3

/** Normals for a triangle soup: smooth across gentle edges, flat across sharp ones. */
export function normalsOf(pos, crease = 0.82) {
  const n = new Float32Array(pos.length), f = new Float32Array(pos.length / 3), key = new Map()
  for (let i = 0, t = 0; i < pos.length; i += 9, t += 3) {
    const u = [pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]], v = [pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]]
    const c = cross(u, v); f[t] = c[0]; f[t + 1] = c[1]; f[t + 2] = c[2]
  }
  const soft = pos.length / 9 <= 600000
  if (soft) for (let i = 0; i < pos.length; i += 3) { const k = Math.round(pos[i] * 200) + ',' + Math.round(pos[i + 1] * 200) + ',' + Math.round(pos[i + 2] * 200); const l = key.get(k); if (l) l.push((i / 9) | 0); else key.set(k, [(i / 9) | 0]) }
  for (let i = 0; i < pos.length; i += 3) {
    const t = ((i / 9) | 0) * 3, a = norm([f[t], f[t + 1], f[t + 2]]); let s = a
    if (soft) {
      const l = key.get(Math.round(pos[i] * 200) + ',' + Math.round(pos[i + 1] * 200) + ',' + Math.round(pos[i + 2] * 200)); s = [0, 0, 0]
      for (const q of l) { const b = [f[q * 3], f[q * 3 + 1], f[q * 3 + 2]], h = Math.hypot(...b) || 1; if (dot(a, b) / h > crease) { s[0] += b[0]; s[1] += b[1]; s[2] += b[2] } }
      s = norm(s)
    }
    n[i] = s[0]; n[i + 1] = s[1]; n[i + 2] = s[2]
  }
  return n
}

/** The edges to draw: where two faces meet at more than about 35 degrees, and where a face has no neighbour. */
export function edgesOf(pos, crease = 0.82) {
  if (pos.length / 9 > 220000) return new Float32Array(0)
  const ids = new Map(), id = (i) => { const k = Math.round(pos[i] * 200) + ',' + Math.round(pos[i + 1] * 200) + ',' + Math.round(pos[i + 2] * 200); let v = ids.get(k); if (v === undefined) ids.set(k, v = ids.size); return v }
  const seen = new Map(), out = []
  for (let t = 0; t < pos.length; t += 9) {
    const n = norm(cross([pos[t + 3] - pos[t], pos[t + 4] - pos[t + 1], pos[t + 5] - pos[t + 2]], [pos[t + 6] - pos[t], pos[t + 7] - pos[t + 1], pos[t + 8] - pos[t + 2]])), v = [id(t), id(t + 3), id(t + 6)]
    for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; if (a === b) continue; const k = a < b ? a * 4194304 + b : b * 4194304 + a, was = seen.get(k); if (was) { was.k++; if (dot(was.n, n) < crease) was.on = true } else seen.set(k, { n, k: 1, on: false, i: t + e * 3, j: t + (e + 1) % 3 * 3 }) }
  }
  for (const e of seen.values()) if (e.on || e.k === 1) out.push(pos[e.i], pos[e.i + 1], pos[e.i + 2], pos[e.j], pos[e.j + 1], pos[e.j + 2])
  return Float32Array.from(out)
}
/** Segments as pen strokes: two triangles for each, a and b in every corner, and which side and end it is. */
function strokes(seg) {
  const n = seg.length / 6, o = new Float32Array(n * 48), C = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1]
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const q = (i * 6 + k) * 8; for (let j = 0; j < 6; j++) o[q + j] = seg[i * 6 + j]; o[q + 6] = C[k * 2]; o[q + 7] = C[k * 2 + 1] }
  return o
}

export function getGL(canvas) {
  const o = { antialias: true, alpha: false, powerPreference: 'high-performance' }
  try { const gl = canvas.getContext('webgl', o); return gl && gl.getExtension('ANGLE_instanced_arrays') ? gl : null } catch { return null }
}

export class Stage {
  constructor(gl, { dark = false, size = [600, 400], ratio = 1 } = {}) {
    this.gl = gl; this.inst = gl.getExtension('ANGLE_instanced_arrays')
    this.dark = dark; this.size = size; this.ratio = ratio
    this.view = { yaw: -0.62, pitch: 0.5, dist: 500, at: [90, 90, 50] }; this.goal = null
    this.plates = [{ models: [], path: null }]; this.plate = 0; this.swap = null
    this.printer = { bed: [[0, 0], [180, 0], [180, 180], [0, 180]], height: 180, kind: 'i3' }
    this.layer = null; this.order = Infinity; this.coded = false; this.chosen = null; this.colour = '#eceef0'; this.off = new Set()
    this.dirty = true
    const P = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const q = gl.getActiveUniform(p, i); const nm = q.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, q.name) } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const q = gl.getActiveAttrib(p, i); a[q.name] = gl.getAttribLocation(p, q.name) } return { p, u, a } }
    this.mesh = P(VS_MESH, FS_MESH); this.flat = P(VS_FLAT, FS_FLAT); this.line = P(VS_LINE, FS_LINE); this.penP = P(VS_PEN, FS_PEN); this.hull = P(VS_HULL, FS_PEN)
    // one printed line: a soft diamond tube, two rings of four
    const ring = [[-1, 0], [0, 1], [1, 0], [0, -1]], v = [], ix = []
    for (const t of [0, 1]) for (const [s, u] of ring) v.push(t, s, u)
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ix.push(i, j, 4 + j, i, 4 + j, 4 + i) }
    ix.push(0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7)
    this.tube = this.buf(Float32Array.from(v)); this.tubeIx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.tubeIx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(ix), gl.STATIC_DRAW)
    this.setPrinter(this.printer)
  }
  buf(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b }
  get look() { return LOOK[this.dark ? 'dark' : 'light'] }
  setDark(d) { this.dark = d; this.dirty = true }
  resize(w, h, ratio) { this.size = [w, h]; this.ratio = ratio; if (!this.touched) this.frame(true); this.dirty = true }

  // ---- the printer ----
  setPrinter(pr) {
    const gl = this.gl; this.printer = pr
    for (const b of this.printerBufs || []) gl.deleteBuffer(b)
    const B = pr.bed, xs = B.map((p) => p[0]), ys = B.map((p) => p[1])
    const lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)], H = pr.height
    this.lo = lo; this.hi = hi; this.span = Math.max(hi[0] - lo[0], hi[1] - lo[1]); this.centre = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0]
    const c = this.centre, m = Math.max(3, this.span * 0.022)
    // the plate: the printable outline, a margin wider, with a thin edge
    const grow = B.map((p) => { const d = [p[0] - c[0], p[1] - c[1]], k = B.length > 8 ? 1 + m / (Math.hypot(...d) || 1) : 0; return B.length > 8 ? [c[0] + d[0] * k, c[1] + d[1] * k] : [p[0] + Math.sign(d[0]) * m, p[1] + Math.sign(d[1]) * m] })
    const rim = B.length > 8 ? grow : rounded(grow, m * 1.6)
    const top = [], edge = []
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; top.push(c[0], c[1], -0.05, p[0], p[1], -0.05, q[0], q[1], -0.05); edge.push(p[0], p[1], -3, q[0], q[1], -3, q[0], q[1], -0.05, p[0], p[1], -3, q[0], q[1], -0.05, p[0], p[1], -0.05) })
    const grid = [], step = this.span > 600 ? 100 : this.span > 260 ? 50 : 20
    for (let x = Math.ceil(lo[0] / step) * step; x <= hi[0] + 0.01; x += step) { const s = clip(B, 0, x); if (s) grid.push(x, s[0], 0, x, s[1], 0) }
    for (let y = Math.ceil(lo[1] / step) * step; y <= hi[1] + 0.01; y += step) { const s = clip(B, 1, y); if (s) grid.push(s[0], y, 0, s[1], y, 0) }
    const ring = [], cage = [], corners = B.length > 8 ? [] : B
    B.forEach((p, i) => { const q = B[(i + 1) % B.length]; ring.push(p[0], p[1], 0, q[0], q[1], 0); cage.push(p[0], p[1], H, q[0], q[1], H) })
    const lip = []; rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; lip.push(p[0], p[1], -0.05, q[0], q[1], -0.05) })
    this.reachOf = B.length > 8 ? [0, 0, rim.reduce((a, p) => Math.max(a, Math.hypot(p[0] - c[0], p[1] - c[1])), 0), 0] : [(hi[0] - lo[0]) / 2 + m, (hi[1] - lo[1]) / 2 + m, 0, 0]
    for (const p of corners) cage.push(p[0], p[1], 0, p[0], p[1], H)
    if (!corners.length) for (let i = 0; i < 3; i++) { const p = B[Math.round(i * B.length / 3) % B.length]; cage.push(p[0], p[1], 0, p[0], p[1], H) }
    const body = printerBody(pr.kind, lo, hi, H)
    this.g = { top: [this.buf(Float32Array.from(top)), top.length / 3], edge: [this.buf(Float32Array.from(edge)), this.buf(normalsOf(Float32Array.from(edge))), edge.length / 3], grid: this.pens(grid), ring: this.pens(ring), lip: this.pens(lip), cage: this.pens(cage), body: [this.buf(body), this.buf(normalsOf(body, 0.99)), body.length / 3] }
    this.printerBufs = [this.g.top[0], this.g.edge[0], this.g.edge[1], this.g.grid[0], this.g.ring[0], this.g.lip[0], this.g.cage[0], this.g.body[0], this.g.body[1]]
    this.frame(true); this.dirty = true
  }

  pens(seg) { return [this.buf(strokes(seg)), seg.length] } // 6 numbers and 6 corners to a segment

  // ---- plates and models ----
  now() { return this.plates[this.plate] }
  addPlate() { this.plates.push({ models: [], path: null }); return this.plates.length - 1 }
  goPlate(i, t = 0) { if (i === this.plate || !this.plates[i]) return; this.swap = { from: this.plate, to: i, dir: i > this.plate ? 1 : -1, t0: t }; this.plate = i; this.layer = this.now().path ? this.now().path.layers.length - 1 : null; this.order = Infinity; this.dirty = true }
  /** model: { pos: Float32Array soup in mm resting on z = 0, x, y, inside } */
  addModel(model, plate = this.plate) { const M = { x: 0, y: 0, inside: true, lit: 1, ...model }; M.b = this.buf(M.pos); this.dress(M); this.plates[plate].models.push(M); this.dirty = true; return M }
  dress(M) { M.n = this.buf(normalsOf(M.pos)); M.s = this.buf(normalsOf(M.pos, -2)); M.e = this.pens(edgesOf(M.pos)); M.count = M.pos.length / 3 }
  undress(M) { for (const b of [M.b, M.n, M.s, M.e[0]]) this.gl.deleteBuffer(b) }
  reshape(M, pos) { this.undress(M); M.pos = pos; M.b = this.buf(pos); this.dress(M); this.dirty = true }
  removeModel(M) { for (const p of this.plates) { const i = p.models.indexOf(M); if (i >= 0) { p.models.splice(i, 1); this.undress(M) } } this.dirty = true }

  /** The sliced layers of the current plate, or null. Outer lines and inner lines are kept apart: from outside only the
   *  outer ones can be seen, so a whole print costs a fraction of its lines. */
  setPath(path) {
    const gl = this.gl, plate = this.now()
    if (plate.path) for (const s of [plate.path.shell, plate.path.inner]) gl.deleteBuffer(s.b)
    if (!path) { plate.path = null; this.layer = null; this.dirty = true; return }
    const { seg, layers } = path, outer = new Set([K.outer, K.overhang, K.top, K.bottom, K.bridge, K.support, K.brim, K.tower])
    let ns = 0; for (let i = 7; i < seg.length; i += STRIDE) if (outer.has(seg[i])) ns++
    const mk = (n) => ({ d: new Float32Array(n * STRIDE), at: [0], n: 0 }), shell = mk(ns), inner = mk(seg.length / STRIDE - ns)
    for (const l of layers) {
      for (let i = l.start; i < l.start + l.count; i++) { const s = outer.has(seg[i * STRIDE + 7]) ? shell : inner; s.d.set(seg.subarray(i * STRIDE, (i + 1) * STRIDE), s.n++ * STRIDE) }
      shell.at.push(shell.n); inner.at.push(inner.n)
    }
    for (const s of [shell, inner]) { s.b = this.buf(s.d); s.d = null }
    plate.path = { layers, shell, inner }; this.layer = layers.length - 1; this.order = Infinity; this.dirty = true
  }
  setLayer(i, order = Infinity) { this.layer = i; this.order = order; this.dirty = true }

  // ---- camera ----
  eye() { const v = this.view, c = Math.cos(v.pitch); return [v.at[0] + v.dist * c * Math.sin(v.yaw), v.at[1] - v.dist * c * Math.cos(v.yaw), v.at[2] + v.dist * Math.sin(v.pitch)] }
  px() { return 2 * this.view.dist * Math.tan(0.28) / this.size[1] } // mm to a px, about where the camera looks
  near() { return Math.max(1, this.view.dist / 60) }
  matrix() { const [w, h] = this.size, v = this.view; return mul(persp(0.56, w / h, this.near(), v.dist * 8 + 2000), look(this.eye(), v.at)) }
  /** Whole plate and volume in view, centred. pad: free share of the view on each side. */
  frame(now = false, pad = this.pad || [0.06, 0.06, 0.06, 0.06]) {
    const H = this.printer.height, v = { ...this.view, yaw: -0.62, pitch: 0.5, at: [this.centre[0], this.centre[1], H * 0.42] }
    const pts = []; for (const x of [this.lo[0], this.hi[0]]) for (const y of [this.lo[1], this.hi[1]]) for (const z of [0, H]) pts.push([x, y, z, 1])
    const keep = this.view; let lo = 10, hi = this.span * 30
    // pad = [top, right, bottom, left]; shift the target so the volume sits in the free area
    for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2; this.view = { ...v, dist: d }; const m = this.matrix(); let ok = true, X = [9, -9], Y = [9, -9]; for (const p of pts) { const q = tf(m, p); X = [Math.min(X[0], q[0]), Math.max(X[1], q[0])]; Y = [Math.min(Y[0], q[1]), Math.max(Y[1], q[1])] } ok = X[1] - X[0] < 2 * (1 - pad[1] - pad[3]) && Y[1] - Y[0] < 2 * (1 - pad[0] - pad[2]); if (ok) hi = d; else lo = d }
    v.dist = hi; this.view = { ...v }
    for (let k = 0; k < 6; k++) { // centre the box in the free area by moving the target in the view plane
      const m = this.matrix(); let X = [9, -9], Y = [9, -9]; for (const p of pts) { const q = tf(m, p); X = [Math.min(X[0], q[0]), Math.max(X[1], q[0])]; Y = [Math.min(Y[0], q[1]), Math.max(Y[1], q[1])] }
      const dx = (X[0] + X[1]) / 2 - (pad[3] - pad[1]), dy = (Y[0] + Y[1]) / 2 - (pad[2] - pad[0])
      this.pan(dx * this.size[0] / 2, -dy * this.size[1] / 2)
    }
    const goal = this.view; if (now) this.view = { ...goal }; else { this.view = keep; this.goal = { from: { ...keep }, to: goal, t0: null } }
    this.touched = false; this.dirty = true
  }
  /** A point of the plate, in mm, as px on the canvas, or null behind the eye. */
  toScreen() { const m = this.matrix(), [w, h] = this.size; return (p) => { const q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (q <= 0) return null; const t = tf(m, [...p, 1]); return [(t[0] + 1) / 2 * w, (1 - t[1]) / 2 * h] } }
  pan(dx, dy) { const v = this.view, z = norm(this.eye().map((c, i) => c - v.at[i])), x = norm(cross([0, 0, 1], z)), y = cross(z, x), k = 2 * v.dist * Math.tan(0.28) / this.size[1]; v.at = v.at.map((c, i) => c + (x[i] * dx - y[i] * dy) * k); this.dirty = true }
  orbit(dx, dy) { const v = this.view; v.yaw -= dx * 0.008; v.pitch = Math.max(-0.12, Math.min(1.5, v.pitch + dy * 0.007)); this.touched = true; this.goal = null; this.dirty = true }
  zoom(f) { const v = this.view; v.dist = Math.max(15, Math.min(this.span * 12, v.dist * f)); this.touched = true; this.goal = null; this.dirty = true }
  /** Where a point of the canvas (CSS px) meets the horizontal plane z. */
  ground(px, py, z = 0) { const r = this.ray(px, py); if (Math.abs(r.d[2]) < 1e-6) return null; const t = (z - r.o[2]) / r.d[2]; return t > 0 ? [r.o[0] + r.d[0] * t, r.o[1] + r.d[1] * t] : null }
  ray(px, py) { const [w, h] = this.size, v = this.view, e = this.eye(), z = norm(e.map((c, i) => c - v.at[i])), x = norm(cross([0, 0, 1], z)), y = cross(z, x), t = Math.tan(0.28), a = (px / w * 2 - 1) * t * w / h, b = (1 - py / h * 2) * t; return { o: e, d: norm([0, 1, 2].map((i) => x[i] * a + y[i] * b - z[i])) } }
  pick(px, py) { const r = this.ray(px, py); let best = null, bt = Infinity; for (const M of this.now().models) { const B = M.box; let t0 = 0, t1 = Infinity; for (let k = 0; k < 3; k++) { const s = k === 0 ? M.x : k === 1 ? M.y : 0, a = (B.min[k] + s - r.o[k]) / r.d[k], b = (B.max[k] + s - r.o[k]) / r.d[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)) } if (t0 < t1 && t0 < bt) { bt = t0; best = M } } return best }

  // ---- drawing ----
  /** Draws if something changed or moves. t in ms. Returns true while an animation runs. */
  render(t) {
    let live = false
    if (this.goal) { const g = this.goal; g.t0 ??= t; const k = Math.min(1, (t - g.t0) / 520), e = ease(k), a = g.from, b = g.to; let dy = b.yaw - a.yaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; this.view = { yaw: a.yaw + dy * e, pitch: a.pitch + (b.pitch - a.pitch) * e, dist: a.dist + (b.dist - a.dist) * e, at: a.at.map((c, i) => c + (b.at[i] - c) * e) }; if (k === 1) this.goal = null; live = true }
    for (const M of this.now().models) { const to = M.inside ? 1 : 0; if (M.lit !== to) { const s = 0.09; M.lit = Math.abs(to - M.lit) <= s ? to : M.lit + Math.sign(to - M.lit) * s; live = true } }
    if (this.swap) { if (!this.swap.t0) this.swap.t0 = t; if (t - this.swap.t0 > 900) this.swap = null; live = true }
    if (!live && !this.dirty) return false
    this.dirty = false; this.draw(t); return live
  }
  use(P, vp, L) { const gl = this.gl, u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.ground, rgb(L.ground)); gl.uniform3fv(u.centre, [this.centre[0], this.centre[1], this.printer.height * 0.3]); gl.uniform1f(u.reach, Math.max(this.span, this.printer.height) * 0.8); u.amb && gl.uniform1f(u.amb, L.amb); u.key && gl.uniform1f(u.key, L.key); u.dpx && gl.uniform1f(u.dpx, this.ratio); u.hatch && gl.uniform1f(u.hatch, 0); u.grain && gl.uniform1f(u.grain, 0); u.ink && gl.uniform3fv(u.ink, rgb(L.ink)); u.view && gl.uniform2f(u.view, this.size[0], this.size[1]); return P }
  /** Draws pen strokes: [buffer, count], how wide in px, in which colour. */
  ink(pen, vp, L, T, w, { colour = L.ink, alpha = 1, bias = 1, fade = 1 } = {}) {
    if (!pen[1]) return; const gl = this.gl, P = this.use(this.penP, vp, L), thin = Math.min(1, w * this.ratio)
    gl.uniformMatrix4fv(P.u.m, false, T); gl.uniform1f(P.u.w, Math.max(w, 1 / this.ratio)); gl.uniform1f(P.u.bias, bias * 2 * this.near() * this.px()); gl.uniform1f(P.u.fade, fade); gl.uniform1f(P.u.alpha, alpha * thin); gl.uniform3fv(P.u.colour, rgb(colour))
    gl.enable(gl.BLEND); this.attr(P.a.a, pen[0], 3, 32, 0); this.attr(P.a.b, pen[0], 3, 32, 12); this.attr(P.a.c, pen[0], 2, 32, 24); gl.drawArrays(gl.TRIANGLES, 0, pen[1]); gl.disable(gl.BLEND)
  }
  attr(loc, b, n, stride = 0, off = 0, div = 0) { const gl = this.gl; if (loc == null || loc < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, stride, off); this.inst.vertexAttribDivisorANGLE(loc, div) }
  draw(t = 0) {
    const gl = this.gl, L = this.look, [w, h] = this.size, vp = this.matrix()
    gl.viewport(0, 0, Math.round(w * this.ratio), Math.round(h * this.ratio)); gl.clearColor(...rgb(L.ground), 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    // the machine, solid but quiet
    const I = move(0, 0, 0); let P = this.use(this.mesh, vp, L)
    gl.uniform1f(P.u.alpha, 1); gl.uniform1f(P.u.glow, 0); gl.uniformMatrix4fv(P.u.m, false, I); gl.uniform3fv(P.u.colour, rgb(L.body))
    this.attr(P.a.p, this.g.body[0], 3); this.attr(P.a.n, this.g.body[1], 3); gl.drawArrays(gl.TRIANGLES, 0, this.g.body[2])
    const S = this.swap
    if (S) { // conveyor: the old plate lifts, then leaves; the next comes down into its place
      const k = Math.max(0, Math.min(1, (t - S.t0) / 900)), H = this.printer.height, W = this.span
      const up = ease(Math.min(1, k / 0.45)), away = ease(Math.max(0, (k - 0.25) / 0.75)), down = ease(Math.max(0, (k - 0.3) / 0.7))
      this.drawPlate(this.plates[S.from], vp, L, [-S.dir * away * W * 2.6, 0, up * H * 0.35], null)
      this.drawPlate(this.plates[S.to], vp, L, [S.dir * (1 - down) * W * 0.5, 0, (1 - down) * H * 1.6], this.layer)
    } else this.drawPlate(this.now(), vp, L, [0, 0, 0], this.layer)
    // the printable volume, last, so that it reads over everything
    this.ink(this.g.ring, vp, L, I, PEN.edge, { alpha: 0.9, fade: 0.6, bias: 1 }); this.ink(this.g.cage, vp, L, I, PEN.line, { alpha: 0.62, fade: 0.75 })
  }
  drawPlate(plate, vp, L, at, layer) {
    const gl = this.gl, T = move(...at)
    let P = this.use(this.mesh, vp, L); gl.uniformMatrix4fv(P.u.m, false, T); gl.uniform1f(P.u.alpha, 1); gl.uniform1f(P.u.glow, 0); gl.uniform3fv(P.u.colour, rgb(L.bedEdge))
    this.attr(P.a.p, this.g.edge[0], 3); this.attr(P.a.n, this.g.edge[1], 3); gl.drawArrays(gl.TRIANGLES, 0, this.g.edge[2])
    P = this.use(this.flat, vp, L); gl.uniformMatrix4fv(P.u.m, false, T); gl.uniform1f(P.u.fade, 1); gl.uniform1f(P.u.alpha, 1); gl.uniform3f(P.u.squash, 0, 0, 0); gl.uniform3fv(P.u.colour, rgb(L.bed))
    this.attr(P.a.p, this.g.top[0], 3); gl.drawArrays(gl.TRIANGLES, 0, this.g.top[1])
    gl.depthMask(false); this.ink(this.g.grid, vp, L, T, PEN.line, { colour: L.grid }); gl.depthMask(true); this.ink(this.g.lip, vp, L, T, PEN.outline, { alpha: 0.9, fade: 0.8 })
    const sliced = plate.path && (layer != null || this.swap)
    if (!at[2]) { // shadows first, flat on the plate; in the layer view only as tall as what is printed
      const l = sliced && plate.path.layers[Math.min(layer ?? 1e9, plate.path.layers.length - 1)]
      P = this.use(this.flat, vp, L); gl.uniform1f(P.u.fade, 0.5); gl.uniform1f(P.u.alpha, 1); gl.uniform1f(P.u.grain, this.dark ? 2 : 1); gl.uniform4fv(P.u.edge, this.reachOf); gl.uniform1f(P.u.roof, l ? l.z : 1e6)
      gl.uniform3fv(P.u.colour, rgb(L.shadow)); gl.uniform3fv(P.u.paper, rgb(L.grain)); gl.uniform3f(P.u.squash, 0.78, 0.2, 0.2)
      for (const M of plate.models) { gl.uniformMatrix4fv(P.u.m, false, move(M.x + at[0], M.y + at[1], 0)); this.attr(P.a.p, M.b, 3); gl.drawArrays(gl.TRIANGLES, 0, M.count) }
      gl.uniform3f(P.u.squash, 0, 0, 0)
    }
    if (!sliced) {
      const on = rgb(this.colour), out = rgb(L.out)
      for (const M of plate.models) {
        const at3 = move(M.x + at[0], M.y + at[1], at[2])
        P = this.use(this.hull, vp, L); gl.uniformMatrix4fv(P.u.m, false, at3); gl.uniform1f(P.u.w, M === this.chosen ? PEN.outline * 1.25 : PEN.outline * 0.75); gl.uniform1f(P.u.bias, 10 * 2 * this.near() * this.px()); gl.uniform1f(P.u.fade, 0.7); gl.uniform1f(P.u.alpha, 1); gl.uniform3fv(P.u.colour, rgb(L.ink))
        this.attr(P.a.p, M.b, 3); this.attr(P.a.n, M.s, 3); gl.drawArrays(gl.TRIANGLES, 0, M.count)
        P = this.use(this.mesh, vp, L); gl.uniformMatrix4fv(P.u.m, false, at3); gl.uniform3fv(P.u.colour, on.map((c, i) => out[i] + (c - out[i]) * M.lit)); gl.uniform1f(P.u.glow, (this.dark ? 0.10 : 0.04) * M.lit); gl.uniform1f(P.u.hatch, 1 - M.lit); gl.uniform1f(P.u.alpha, 1)
        this.attr(P.a.p, M.b, 3); this.attr(P.a.n, M.n, 3); gl.drawArrays(gl.TRIANGLES, 0, M.count)
        this.ink(M.e, vp, L, at3, PEN.edge, { alpha: this.dark ? 0.55 : 0.85, fade: 0.7 })
      }
      return
    }
    const path = plate.path, cur = Math.min(layer ?? path.layers.length - 1, path.layers.length - 1), whole = cur === path.layers.length - 1 && this.order === Infinity
    P = this.use(this.line, vp, L); gl.uniform3f(P.u.at, ...at); gl.uniform3fv(P.u.eye, this.eye()); gl.uniform1f(P.u.near, this.size[1] * this.ratio / (2 * Math.tan(0.28)))
    const tint = (this.coded ? CODED : TINT[this.dark ? 'dark' : 'light']).flatMap(rgb); gl.uniform3fv(P.u.tint, Float32Array.from(tint)); gl.uniform3fv(P.u.hot, rgb(this.dark ? '#ffffff' : '#7867e6'))
    this.attr(P.a.v, this.tube, 3); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.tubeIx)
    const run = (s, a, b) => { const n = b - a; if (n <= 0) return; const st = STRIDE * 4, o = a * st; this.attr(P.a.a, s.b, 4, st, o, 1); this.attr(P.a.b, s.b, 3, st, o + 16, 1); this.attr(P.a.c, s.b, 2, st, o + 28, 1); this.inst.drawElementsInstancedANGLE(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, n) }
    gl.uniform1f(P.u.maxOrder, 1e9); gl.uniform1f(P.u.heat, 0); gl.uniform1f(P.u.glow, 0)
    const end = whole ? cur + 1 : cur, deep = Math.max(0, end - 45)
    run(path.shell, 0, path.shell.at[end]); run(path.inner, path.inner.at[deep], path.inner.at[end])
    if (!whole) { gl.uniform1f(P.u.maxOrder, Math.min(1e9, this.order)); gl.uniform1f(P.u.heat, this.coded ? 0 : this.dark ? 0.75 : 0.5); gl.uniform1f(P.u.glow, 0.12); run(path.shell, path.shell.at[cur], path.shell.at[cur + 1]); run(path.inner, path.inner.at[cur], path.inner.at[cur + 1]) }
    for (const l of [P.a.a, P.a.b, P.a.c]) this.inst.vertexAttribDivisorANGLE(l, 0)
  }
}

const tf = (m, p) => { const o = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[r] += m[c * 4 + r] * p[c]; return [o[0] / o[3], o[1] / o[3]] }

function rounded(poly, r) { // round the corners of a convex outline
  const out = [], n = poly.length
  for (let i = 0; i < n; i++) {
    const p = poly[i], a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], u = norm([a[0] - p[0], a[1] - p[1], 0]), v = norm([b[0] - p[0], b[1] - p[1], 0])
    for (let k = 0; k <= 5; k++) { const t = k / 5, s = 1 - t; out.push([p[0] + u[0] * r * s * s + v[0] * r * t * t, p[1] + u[1] * r * s * s + v[1] * r * t * t]) }
  }
  return out
}
function clip(poly, axis, at) { // where the line x = at (axis 0) or y = at (axis 1) crosses the outline
  const o = 1 - axis, hit = []
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if ((a[axis] <= at) !== (b[axis] <= at)) hit.push(a[o] + (b[o] - a[o]) * (at - a[axis]) / (b[axis] - a[axis])) }
  return hit.length > 1 ? [Math.min(...hit), Math.max(...hit)] : null
}

/** A quiet body for each kind of machine, sized from its own printable volume. Not a likeness of any one printer. */
function printerBody(kind, lo, hi, H) {
  const o = [], w = hi[0] - lo[0], d = hi[1] - lo[1], s = Math.max(w, d), b = Math.max(8, s * 0.06), cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2
  const box = (x0, y0, z0, x1, y1, z1) => { const p = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0], q = (a, b, c, e) => o.push(...p(a), ...p(b), ...p(c), ...p(a), ...p(c), ...p(e)); q(0, 2, 3, 1); q(4, 5, 7, 6); q(0, 1, 5, 4); q(2, 6, 7, 3); q(0, 4, 6, 2); q(1, 3, 7, 5) }
  const x0 = lo[0] - s * 0.16, x1 = hi[0] + s * 0.16, y0 = lo[1] - s * 0.12, y1 = hi[1] + s * 0.14
  if (kind === 'delta') { const R = Math.max(w, d) * 0.72; for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); box(x - b / 2, y - b / 2, -b * 1.6, x + b / 2, y + b / 2, H * 1.35) } box(cx - s * 0.5, cy - s * 0.5, -b * 1.6, cx + s * 0.5, cy + s * 0.5, -b * 0.8); return Float32Array.from(o) }
  if (kind === 'corexy' || kind === 'hbot') { for (const x of [x0, x1]) box(x - b / 2, y1 - b / 2, -b * 2, x + b / 2, y1 + b / 2, H + b * 2); for (const z of [-b * 2, H + b]) { box(x0, y1 - b / 2, z, x1, y1 + b / 2, z + b); box(x0 - b / 2, z > 0 ? cy : y0, z, x0 + b / 2, y1, z + b); box(x1 - b / 2, z > 0 ? cy : y0, z, x1 + b / 2, y1, z + b) } box(x0, y0 - b / 2, -b * 2, x1, y0 + b / 2, -b); return Float32Array.from(o) }
  // bed slinger; the small cantilever ones have a single column
  box(lo[0] + w * 0.16, lo[1] - d * 0.04, -b * 2.1, hi[0] - w * 0.16, hi[1] + d * 0.04, -b * 1.2)
  if (kind === 'cantilever') { box(x0 - b, cy - b, -b * 2.4, x0 + b * 0.4, cy + b, H * 1.12); box(x0 - b, cy - b * 0.5 + b, H * 0.86, hi[0] + s * 0.08, cy + b * 0.5 + b, H * 0.86 + b); box(x0 - b, cy - b * 1.6, -b * 2.4, hi[0] - w * 0.1, cy + b * 1.6, -b * 1.4) } else { box(x0 - b / 2, cy, -b * 2.1, x0 + b / 2, cy + b, H * 1.14); box(x1 - b / 2, cy, -b * 2.1, x1 + b / 2, cy + b, H * 1.14); box(x0, cy, H * 1.14 - b, x1, cy + b, H * 1.14); box(x0, cy + b * 0.2, H * 0.82, x1, cy + b * 0.8, H * 0.82 + b * 0.6); box(x0 - b / 2, cy - b, -b * 2.4, x1 + b / 2, cy + b * 2, -b * 1.4) }
  return Float32Array.from(o)
}
