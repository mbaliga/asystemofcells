// Small glTF viewer. Loader and lighting follow Crocodyl's own equipment atelier renderer; this one adds perspective, several models and moving parts.
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => V.mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1)), mix: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t) };
export const mm = (a, b) => { const r = new Float32Array(16); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
export const I4 = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export const T4 = (t) => { const m = I4(); m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; return m; };
export const S4 = (s) => { const m = I4(); m[0] = m[5] = m[10] = s; return m; };
export const Q4 = ([x, y, z, w]) => new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]);
export const RY = (a) => Q4([0, Math.sin(a / 2), 0, Math.cos(a / 2)]), RX = (a) => Q4([Math.sin(a / 2), 0, 0, Math.cos(a / 2)]), RZ = (a) => Q4([0, 0, Math.sin(a / 2), Math.cos(a / 2)]);
export const look = (eye, c, up = [0, 1, 0]) => { const z = V.norm(V.sub(eye, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]); };
export const persp = (fov, as, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
export const at = (m, p) => { const o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) o[i] = m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]; return o; };
export const hex = (h) => [16, 8, 0].map((s) => Math.pow(((h >> s) & 255) / 255, 2.2));
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;
uniform mat4 vp,M;uniform float bend;out vec3 P;out vec3 N;out vec2 UV;
void main(){vec3 p=position;if(bend>0.){float k=max(0.,abs(p.y)-.3)/.54;p.x-=bend*k*k;p.y-=sign(p.y)*bend*.42*k*k;}vec4 w=M*vec4(p,1.);P=w.xyz;N=mat3(M)*normal;UV=uv;gl_Position=vp*w;}`;
const FS = `#version 300 es
precision highp float;in vec3 P;in vec3 N;in vec2 UV;out vec4 frag;uniform vec3 eye,base,glow,fogc;uniform float metal,rough,lit,tex,fog,al;uniform sampler2D map;const float PI=3.14159265;
vec3 fr(float c,vec3 f){return f+(1.-f)*pow(1.-c,5.);}float ggx(float nh,float r){float a=r*r,b=a*a,d=nh*nh*(b-1.)+1.;return b/max(PI*d*d,1e-5);}float gm(float x,float r){float k=(r+1.)*(r+1.)/8.;return x/(x*(1.-k)+k);}
vec3 dl(vec3 n,vec3 v,vec3 l,vec3 e,vec3 a,vec3 f0,float r){vec3 h=normalize(v+l);float nv=max(dot(n,v),.001),nl=max(dot(n,l),0.),nh=max(dot(n,h),0.);vec3 F=fr(max(dot(h,v),0.),f0);return((1.-F)*(1.-metal)*a/PI+ggx(nh,r)*gm(nv,r)*gm(nl,r)*F/max(4.*nv*nl,.001))*e*nl;}
vec3 env(vec3 r,float q){vec3 c=mix(vec3(.02,.022,.028),vec3(.20,.21,.22),smoothstep(-.6,.8,r.y));float e=mix(150.,5.,q);c+=vec3(3.3,2.7,1.95)*pow(max(dot(r,normalize(vec3(-.8,1.,1.5))),0.),e);c+=vec3(1.6,2.1,2.6)*pow(max(dot(r,normalize(vec3(1.2,.5,-1.))),0.),e*.4);c+=vec3(1.5,1.5,1.3)*pow(max(dot(r,normalize(vec3(.2,1.4,.1))),0.),e*.35);c+=vec3(.5,.4,.62)*pow(max(dot(r,normalize(vec3(-1.4,-.1,-.3))),0.),e*.3);return c;}
void main(){vec3 n=normalize(N);vec3 v=normalize(eye-P);if(dot(n,v)<0.)n=-n;vec3 a=base;if(tex>.5)a*=pow(texture(map,UV).rgb,vec3(2.2));float r=max(.14,rough),nv=max(dot(n,v),0.);vec3 f0=mix(vec3(.04),a,metal);
vec3 c=a*(1.-metal)*.34*(.7+.3*n.y);c+=dl(n,v,normalize(vec3(-.8,1.3,1.8)),vec3(3.2,2.85,2.3),a,f0,r);c+=dl(n,v,normalize(vec3(1.2,.5,-1.)),vec3(1.1,1.5,1.9),a,f0,r);c+=env(reflect(-v,n),r)*fr(nv,f0)*(.65+.35*metal);c+=a*lit*.12+glow;
c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(1./2.2));float d=length(eye-P);c=mix(c,fogc,1.-exp(-fog*d*d));frag=vec4(c*al,al);}`;
export function viewer(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!gl) throw Error('no webgl2');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link');
  const u = {}; ['vp', 'M', 'bend', 'eye', 'base', 'glow', 'metal', 'rough', 'lit', 'tex', 'map', 'fog', 'fogc', 'al'].forEach((k) => u[k] = gl.getUniformLocation(p, k));
  const white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const R = {
    gl,
    async model(b64) {
      const s = atob(b64), bin = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bin[i] = s.charCodeAt(i);
      const v = new DataView(bin.buffer), jl = v.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(bin.subarray(20, 20 + jl))), B = bin.subarray(28 + jl), tx = [];
      for (const im of g.images || []) { const b = g.bufferViews[im.bufferView], o = b.byteOffset || 0, bm = await createImageBitmap(new Blob([B.slice(o, o + b.byteLength)], { type: im.mimeType })), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bm); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); tx.push(t); }
      const bufs = new Map(), buf = (i, tg) => { const k = i + ':' + tg; if (!bufs.has(k)) { const b = g.bufferViews[i], o = gl.createBuffer(), s0 = b.byteOffset || 0; gl.bindBuffer(tg, o); gl.bufferData(tg, B.subarray(s0, s0 + b.byteLength), gl.STATIC_DRAW); bufs.set(k, o); } return bufs.get(k); };
      const parts = [], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], NS = { 5120: 127, 5122: 32767, 5126: 1 };
      const walk = (i, M) => {
        const n = g.nodes[i]; if (n.matrix) M = mm(M, n.matrix); else { if (n.translation) M = mm(M, T4(n.translation)); if (n.rotation) M = mm(M, Q4(n.rotation)); if (n.scale) { const s = I4(); s[0] = n.scale[0]; s[5] = n.scale[1]; s[10] = n.scale[2]; M = mm(M, s); } }
        if (n.mesh !== undefined) for (const q of g.meshes[n.mesh].primitives) {
          const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
          [['POSITION', 0, 3], ['NORMAL', 1, 3], ['TEXCOORD_0', 2, 2]].forEach(([k, l, c]) => { if (q.attributes[k] === undefined) return; const a = g.accessors[q.attributes[k]], b = g.bufferViews[a.bufferView]; buf(a.bufferView, gl.ARRAY_BUFFER); gl.bindBuffer(gl.ARRAY_BUFFER, buf(a.bufferView, gl.ARRAY_BUFFER)); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, a.componentType, !!a.normalized, b.byteStride || 0, a.byteOffset || 0); });
          const ia = g.accessors[q.indices]; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf(ia.bufferView, gl.ELEMENT_ARRAY_BUFFER));
          const pa = g.accessors[q.attributes.POSITION], dv = pa.normalized ? NS[pa.componentType] : 1, mt = g.materials[q.material].pbrMetallicRoughness, ti = mt.baseColorTexture && mt.baseColorTexture.index;
          for (let c = 0; c < 8; c++) { const w = at(M, [0, 1, 2].map((d) => ((c >> d & 1) ? pa.max : pa.min)[d] / dv)); for (let d = 0; d < 3; d++) { lo[d] = Math.min(lo[d], w[d]); hi[d] = Math.max(hi[d], w[d]); } }
          parts.push({ vao, n: ia.count, it: ia.componentType, io: ia.byteOffset || 0, M, name: n.name, x: n.extras || {}, base: (mt.baseColorFactor || [1, 1, 1]).slice(0, 3), metal: mt.metallicFactor ?? 1, rough: mt.roughnessFactor ?? 1, tex: ti === undefined ? null : tx[g.textures[ti].source] });
        }
        (n.children || []).forEach((c) => walk(c, M));
      };
      const kids = new Set(g.nodes.flatMap((n) => n.children || [])); g.nodes.forEach((_, i) => { if (!kids.has(i)) walk(i, I4()); }); gl.bindVertexArray(null);
      return { parts, lo, hi };
    },
    /** a ball or rod made here, for finger marks and the bowstring */
    rod(n = 8) { const v = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push(0, c, s, 0, c, s, 1, c, s, 0, c, s); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } return R.mesh(v, ix); },
    ball(n = 18) { const v = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const t = j / n * Math.PI, a = i / n * Math.PI * 2, p = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; v.push(...p, ...p); if (i < n && j < n) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } } return R.mesh(v, ix); },
    mesh(v, ix) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [0, 1].forEach((l) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); }); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length, it: gl.UNSIGNED_SHORT, io: 0, M: I4(), base: [1, 1, 1], metal: 0, rough: .6, tex: null, x: {} }; },
    begin(eye, c, fov, near = .05, far = 80, fog = 0, fogc = [0, 0, 0]) { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.6), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); R.vp = mm(persp(fov, w / Math.max(1, h), near, far), look(eye, c)); gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, R.vp); gl.uniform3fv(u.eye, eye); gl.uniform1i(u.map, 0); gl.uniform1f(u.fog, fog); gl.uniform3fv(u.fogc, fogc); },
    draw(q, M, o = {}) { gl.bindVertexArray(q.vao); gl.uniformMatrix4fv(u.M, false, M ? mm(M, q.M) : q.M); gl.uniform1f(u.bend, o.bend || 0); gl.uniform3fv(u.base, o.base || q.base); gl.uniform3fv(u.glow, o.glow || [0, 0, 0]); gl.uniform1f(u.metal, o.metal ?? q.metal); gl.uniform1f(u.rough, o.rough ?? q.rough); gl.uniform1f(u.lit, o.lit || 0); gl.uniform1f(u.al, o.al ?? 1); const t = q.tex && !o.base; gl.uniform1f(u.tex, t ? 1 : 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t ? q.tex : white); gl.drawElements(gl.TRIANGLES, q.n, q.it, q.io); },
    project(p3) { const c = at(R.vp, p3); return [(c[0] / c[3] * .5 + .5) * cv.clientWidth, (.5 - c[1] / c[3] * .5) * cv.clientHeight, c[3]]; }
  };
  return R;
}
/** runs only while the frame is on screen */
export const loop = (fn) => { let on = true, last = 0; new IntersectionObserver((e) => { on = e[0].isIntersecting; }).observe(document.body); const f = (t) => { requestAnimationFrame(f); const d = Math.min(.05, (t - last) / 1000); last = t; if (on && !document.hidden) fn(d, t / 1000); }; requestAnimationFrame(f); };
export const RM = matchMedia('(prefers-reduced-motion:reduce)');
let ac = null; export const audio = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state !== 'running') ac.resume(); return ac; };
['pointerup', 'touchend', 'click', 'keydown'].forEach((e) => addEventListener(e, () => { if (ac && ac.state !== 'running') ac.resume(); }, true));
