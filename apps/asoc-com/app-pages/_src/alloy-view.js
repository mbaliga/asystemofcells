// The Alloy page's viewport. Lights, colours and edge lines are Forge's own (forge/src/view.js, through live/alloy-draw.js), with two things added for the story:
// a body can be turned (it stands up to be printed) and it can be cut at a height, with the newest plastic still hot. WebGL2 where there is one, else a depth-buffered painter in plain JavaScript.
import { mm, persp, look, V } from './live/gl3.js';
import { THEMES, hexLin } from './live/alloy-draw.js';
export { THEMES, hexLin, mm, V };
const STOPS = [[.05, .1, .35], [.1, .4, .55], [.25, .65, .5], [.6, .85, .4], [.98, .95, .6]];
const heatAt = (t, o) => { const x = Math.min(1, Math.max(0, t)) * 4, i = Math.min(3, Math.floor(x)), f = x - i, a = STOPS[i], b = STOPS[i + 1]; for (let k = 0; k < 3; k++) o[k] = a[k] + (b[k] - a[k]) * f; return o; };
/** plastic by how long ago it left the nozzle: 0 = now, 1 = cold */
export const HOT = [[255, 244, 214], [255, 190, 92], [246, 116, 40], [176, 62, 34]];
export const hotAt = (t) => { const x = Math.min(.9999, Math.max(0, t)) * 3, i = Math.floor(x), f = x - i; return HOT[i].map((v, k) => v + (HOT[i + 1][k] - v) * f); };
const srgb = (v) => (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055);
const SKY = hexLin('#e6eef2'), GND = hexLin('#30383d'), FILL = hexLin('#b7cfdc'), K = V.norm([60, 140, 80]), F = V.norm([-90, 30, -70]), FOV = 35 * Math.PI / 180;
function light(nx, ny, nz, o) { const h = ny * .5 + .5, k = Math.max(0, nx * K[0] + ny * K[1] + nz * K[2]) * 1.25 / Math.PI, f = Math.max(0, nx * F[0] + ny * F[1] + nz * F[2]) * .45 / Math.PI; for (let i = 0; i < 3; i++) o[i] = (GND[i] + (SKY[i] - GND[i]) * h) * 1.15 / Math.PI + k + f * FILL[i]; return o; }
const layerTone = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };

export const eyeOf = (c) => [c.t[0] + c.d * Math.cos(c.p) * Math.sin(c.y), c.t[1] + c.d * Math.sin(c.p), c.t[2] + c.d * Math.cos(c.p) * Math.cos(c.y)];
export function camera(c, w, h) { const n = Math.max(4, c.d - 150), f = c.d + 220, P = persp(FOV, w / h, n, f); P[8] = -c.ox; P[9] = -c.oy; return mm(P, look(eyeOf(c), c.t)); }
export const project = (m, x, y, z, w, h, o = [0, 0, 0]) => { const W = m[3] * x + m[7] * y + m[11] * z + m[15]; o[0] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / W * .5 + .5) * w; o[1] = (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / W * .5) * h; o[2] = W; return o; };
/** distance and lens shift that put these points inside r = [x0, y0, x1, y1] of the window */
export function fitTo(c, pts, r, w, h) {
  const q = { ...c, ox: 0, oy: 0 }; let b; const s = [0, 0, 0];
  for (let i = 0; i < 9; i++) { const m = camera(q, w, h); b = [1e9, 1e9, -1e9, -1e9]; for (const p of pts) { project(m, p[0], p[1], p[2], w, h, s); b[0] = Math.min(b[0], s[0]); b[1] = Math.min(b[1], s[1]); b[2] = Math.max(b[2], s[0]); b[3] = Math.max(b[3], s[1]); } const k = Math.max((b[2] - b[0]) / (r[2] - r[0]), (b[3] - b[1]) / (r[3] - r[1])); if (Math.abs(k - 1) < .003) break; q.d = Math.max(50, q.d * (1 + (k - 1) * .9)); }
  return { d: q.d, ox: ((r[0] + r[2]) - (b[0] + b[2])) / w, oy: -((r[1] + r[3]) - (b[1] + b[3])) / h };
}
/** turned by a degrees about z and about y, then moved: +x points down at 90 */
export const pose = (a, move = [0, 0, 0]) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, move[0], move[1], move[2], 1]); };
export const put = (M, p) => [0, 1, 2].map((k) => M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k]);
export const corners = (b, M) => Array.from({ length: 8 }, (_, c) => put(M, [0, 1, 2].map((k) => (c >> k & 1 ? b.max[k] : b.min[k]))));

/* An object: { mesh: { pos, nor, edges, box, heat }, base, M, front (heat sweep, over 1.2 = off), lo and hi (kept between these x, in the body), cut: 1 = the hi side is fresh, -1 = the lo side is, band (mm still warm), warm (0..1), tone (mm per visible layer, 0 = none), edge } */
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float t;uniform mat4 vp,M;uniform float bias;out vec3 N;out float H;out float X;
void main(){N=mat3(M)*n;H=t;X=p.x;gl_Position=vp*(M*vec4(p,1.));gl_Position.z-=bias*gl_Position.w;}`;
const v3 = (a) => `vec3(${a.map((v) => (+v).toFixed(5)).join()})`;
const FS = `#version 300 es
precision highp float;in vec3 N;in float H;in float X;out vec4 o;uniform vec3 base,line,mint;uniform float mode,front,lo,hi,cut,band,warm,tone,al;
vec3 sg(vec3 v){return mix(v*12.92,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),v));}
vec3 heat(float t){float x=clamp(t,0.,1.)*4.;vec3 a=${v3(STOPS[0])},b=${v3(STOPS[1])},c=${v3(STOPS[2])},d=${v3(STOPS[3])},e=${v3(STOPS[4])};return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.);}
vec3 hot(float t){float x=clamp(t,0.,.9999)*3.;vec3 a=${v3(HOT[0].map((v) => v / 255))},b=${v3(HOT[1].map((v) => v / 255))},c=${v3(HOT[2].map((v) => v / 255))},d=${v3(HOT[3].map((v) => v / 255))};return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):mix(c,d,x-2.);}
void main(){if(X>hi||X<lo)discard;if(mode>1.5){o=vec4(line*al,al);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
vec3 l=mix(${v3(GND)},${v3(SKY)},n.y*.5+.5)*${(1.15 / Math.PI).toFixed(5)}+vec3(max(0.,dot(n,${v3(K)}))*${(1.25 / Math.PI).toFixed(5)})+max(0.,dot(n,${v3(F)}))*${(.45 / Math.PI).toFixed(5)}*${v3(FILL)};
vec3 c=sg(base*l);if(tone>0.)c*=.965+.07*fract(sin(floor(X/tone)*12.9898)*43758.5453);
if(mode>.5){float k=smoothstep(front-.16,front+.16,H);c=mix(c,heat(H)*(.8+.2*min(1.,dot(l,vec3(.5)))),k);}
if(cut>.5)c=mix(c,mint,smoothstep(1.3,0.,hi-X)*.85);
if(cut<-.5){float a=(X-lo)/max(band,.01);c=mix(c,hot(.12+a*.88)*(.82+.18*min(1.,dot(l,vec3(.5)))),(1.-smoothstep(.25,1.,a))*warm);}
o=vec4(c,1.);}`;
export function glView(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link');
  const u = {}; ['vp', 'M', 'bias', 'base', 'line', 'mint', 'mode', 'front', 'lo', 'hi', 'cut', 'band', 'warm', 'tone', 'al'].forEach((k) => { u[k] = gl.getUniformLocation(p, k); });
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const buf = (l, d, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return b; }, own = new Map();
  const load = (q) => { let r = own.get(q); if (!r) { r = {}; r.v = gl.createVertexArray(); gl.bindVertexArray(r.v); r.b = [buf(0, q.pos, 3), buf(1, q.nor, 3)]; r.h = null; r.e = gl.createVertexArray(); gl.bindVertexArray(r.e); r.b.push(buf(0, q.edges, 3)); own.set(q, r); } if (q.heat && r.h !== q.heat) { gl.bindVertexArray(r.v); r.b.push(buf(2, q.heat, 1)); r.h = q.heat; } return r; };
  return {
    kind: 'gl', drop(q) { const r = own.get(q); if (r) { r.b.forEach((b) => gl.deleteBuffer(b)); gl.deleteVertexArray(r.v); gl.deleteVertexArray(r.e); own.delete(q); } },
    draw(m, objs, w, h, th, dpr, bias) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, m); gl.uniform3fv(u.mint, th.glow); gl.uniform3fv(u.line, th.edge.map((v) => v / 255));
      for (const e of [0, 1]) for (const o of objs) { const r = load(o.mesh); if (e && !(o.edge > 0)) continue; gl.uniformMatrix4fv(u.M, false, o.M); gl.uniform1f(u.lo, o.lo ?? -1e6); gl.uniform1f(u.hi, o.hi ?? 1e6); gl.uniform1f(u.bias, e ? bias : 0);
        if (e) { gl.uniform1f(u.mode, 2); gl.uniform1f(u.al, o.edge); gl.bindVertexArray(r.e); gl.drawArrays(gl.LINES, 0, o.mesh.edges.length / 3); continue; }
        gl.uniform3fv(u.base, o.base); gl.uniform1f(u.mode, o.mesh.heat && o.front < 1.2 ? 1 : 0); gl.uniform1f(u.front, o.front ?? 2); gl.uniform1f(u.cut, o.cut || 0); gl.uniform1f(u.band, o.band || 1); gl.uniform1f(u.warm, o.warm || 0); gl.uniform1f(u.tone, o.tone || 0); gl.bindVertexArray(r.v); gl.drawArrays(gl.TRIANGLES, 0, o.mesh.pos.length / 3); }
      gl.bindVertexArray(null);
    }
  };
}
export function softView(cv) {
  const g = cv.getContext('2d'); let img = null, px = null, zb = null, X = new Float32Array(0), Y = X, Z = X; const lit = new WeakMap(), a = [0, 0, 0], b = [0, 0, 0], s = [0, 0, 0];
  const shade = (q, base, M) => { let r = lit.get(q); const key = base.join() + M[0].toFixed(3) + M[1].toFixed(3) + M[8].toFixed(3); if (r && r.key === key) return r; const N = q.pos.length / 3, c = r ? r.c : new Float32Array(N * 3), l = r ? r.l : new Float32Array(N), n = q.nor;
    for (let i = 0; i < N; i++) { const x = n[i * 3], y = n[i * 3 + 1], z = n[i * 3 + 2]; light(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z, a); l[i] = .8 + .2 * Math.min(1, (a[0] + a[1] + a[2]) / 2); for (let k = 0; k < 3; k++) c[i * 3 + k] = srgb(base[k] * a[k]) * 255; } r = { key, c, l }; lit.set(q, r); return r; };
  return {
    kind: 'soft', drop() {},
    draw(m, objs, w, h, th, dpr, bias) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else g.clearRect(0, 0, W, H); if (!objs.length) return;
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const o of objs) { const bb = o.mesh.box; o.m = mm(m, o.M); for (const p of [0, 1, 2, 3, 4, 5, 6, 7]) { const x = p & 1 ? Math.min(bb.max[0], o.hi ?? 1e6) : Math.max(bb.min[0], o.lo ?? -1e6); project(o.m, x, p & 2 ? bb.max[1] : bb.min[1], p & 4 ? bb.max[2] : bb.min[2], W, H, s); bx0 = Math.min(bx0, s[0]); by0 = Math.min(by0, s[1]); bx1 = Math.max(bx1, s[0]); by1 = Math.max(by1, s[1]); } }
      bx0 = Math.max(0, Math.floor(bx0) - 2); by0 = Math.max(0, Math.floor(by0) - 2); bx1 = Math.min(W, Math.ceil(bx1) + 2); by1 = Math.min(H, Math.ceil(by1) + 2); const w0 = bx1 - bx0, h0 = by1 - by0; if (!(w0 > 1 && h0 > 1)) return;
      if (!img || img.width !== w0 || img.height !== h0) { img = g.createImageData(w0, h0); px = new Uint32Array(img.data.buffer); if (!zb || zb.length < w0 * h0) zb = new Float32Array(w0 * h0); } else px.fill(0); zb.fill(1e9, 0, w0 * h0);
      const mint = th.glow.map((v) => v * 255);
      const place = (P, q, n) => { if (X.length < n) { X = new Float32Array(n * 1.3 | 0); Y = new Float32Array(X.length); Z = new Float32Array(X.length); } for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], v = 1 / (q[3] * x + q[7] * y + q[11] * z + q[15]); X[i] = ((q[0] * x + q[4] * y + q[8] * z + q[12]) * v * .5 + .5) * W - bx0; Y[i] = (.5 - (q[1] * x + q[5] * y + q[9] * z + q[13]) * v * .5) * H - by0; Z[i] = (q[2] * x + q[6] * y + q[10] * z + q[14]) * v; } };
      for (const o of objs) {
        const q = o.mesh, n = q.pos.length / 3, L = shade(q, o.base, o.M), P = q.pos, lo = o.lo ?? -1e6, hi = o.hi ?? 1e6, open = lo > -1e5 || hi < 1e5, warm = o.cut < 0 ? o.warm || 0 : 0, band = o.band || 1, tone = o.tone || 0, extra = open || tone > 0, heat = q.heat && o.front < 1.2 ? q.heat : null, fr = o.front; place(P, o.m, n);
        let col = L.c; if (heat) { if (!L.hc || L.h !== heat) { L.h = heat; L.hc = new Float32Array(n * 3); L.mix = new Float32Array(n * 3); } for (let i = 0; i < n; i++) { let f = Math.min(1, Math.max(0, (heat[i] - fr + .16) / .32)); f = f * f * (3 - 2 * f); heatAt(heat[i], b); for (let k = 0; k < 3; k++) L.mix[i * 3 + k] = L.c[i * 3 + k] * (1 - f) + b[k] * 255 * L.l[i] * f; } col = L.mix; }
        for (let i = 0; i < n; i += 3) {
          const j = i + 1, k = i + 2; if (open) { const p = P[i * 3], r = P[j * 3], t = P[k * 3]; if ((p < lo && r < lo && t < lo) || (p > hi && r > hi && t > hi)) continue; }
          const ax = X[i], ay = Y[i], e1x = X[j] - ax, e1y = Y[j] - ay, e2x = X[k] - ax, e2y = Y[k] - ay, D = e1x * e2y - e1y * e2x; if (D >= 0 && !open) continue; if (Math.abs(D) < 1e-9) continue;
          let x0 = Math.min(ax, X[j], X[k]), x1 = Math.max(ax, X[j], X[k]), y0 = Math.min(ay, Y[j], Y[k]), y1 = Math.max(ay, Y[j], Y[k]); x0 = Math.max(0, Math.ceil(x0 - .5)); y0 = Math.max(0, Math.ceil(y0 - .5)); x1 = Math.min(w0 - 1, Math.floor(x1 - .5)); y1 = Math.min(h0 - 1, Math.floor(y1 - .5)); if (x0 > x1 || y0 > y1) continue;
          const I = 1 / D, ux = e2y * I, uy = -e2x * I, vx = -e1y * I, vy = e1x * I, z = Z[i], dz1 = Z[j] - z, dz2 = Z[k] - z, r = col[i * 3], gg = col[i * 3 + 1], bb = col[i * 3 + 2], r1 = col[j * 3] - r, g1 = col[j * 3 + 1] - gg, b1 = col[j * 3 + 2] - bb, r2 = col[k * 3] - r, g2 = col[k * 3 + 1] - gg, b2 = col[k * 3 + 2] - bb, p0 = P[i * 3], p1 = P[j * 3] - p0, p2 = P[k * 3] - p0, dim = D > 0 ? .55 : 1;
          for (let y = y0; y <= y1; y++) { const dy = y + .5 - ay; let u = (x0 + .5 - ax) * ux + dy * uy, v = (x0 + .5 - ax) * vx + dy * vy, at = y * w0 + x0;
            for (let x = x0; x <= x1; x++, at++, u += ux, v += vx) { if (u < -1e-5 || v < -1e-5 || u + v > 1.00002) continue; const d = z + u * dz1 + v * dz2; if (d >= zb[at]) continue; let R = (r + u * r1 + v * r2) * dim, G = (gg + u * g1 + v * g2) * dim, B = (bb + u * b1 + v * b2) * dim;
              if (extra) { const xx = p0 + u * p1 + v * p2; if (xx > hi || xx < lo) continue; if (tone) { const t = .965 + .07 * layerTone(Math.floor(xx / tone)); R *= t; G *= t; B *= t; }
                if (o.cut > 0) { const c = hi - xx; if (c < 1.3) { const f = (1 - c / 1.3) * .85; R += (mint[0] - R) * f; G += (mint[1] - G) * f; B += (mint[2] - B) * f; } }
                else if (warm) { const c = (xx - lo) / band; if (c < 1) { let f = Math.min(1, Math.max(0, (c - .25) / .75)); f = (1 - f * f * (3 - 2 * f)) * warm; const hc = hotAt(.12 + c * .88); R += (hc[0] - R) * f; G += (hc[1] - G) * f; B += (hc[2] - B) * f; } } }
              zb[at] = d; px[at] = 0xff000000 | (Math.min(255, B) << 16) | (Math.min(255, G) << 8) | Math.min(255, R); } }
        }
      }
      const E = th.edge;
      for (const o of objs) { if (!(o.edge > 0)) continue; const e = o.mesh.edges, n = e.length / 3, al = o.edge * (dpr > 1.5 ? 1 : .8), in1 = 1 - al, lo = o.lo ?? -1e6, hi = o.hi ?? 1e6; place(e, o.m, n);
        for (let i = 0; i < n; i += 2) { { const u = e[i * 3], v = e[i * 3 + 3]; if (Math.max(u, v) < lo || Math.min(u, v) > hi) continue; const cutAt = (t, k) => { X[k] = X[i] + (X[i + 1] - X[i]) * t; Y[k] = Y[i] + (Y[i + 1] - Y[i]) * t; Z[k] = Z[i] + (Z[i + 1] - Z[i]) * t; }; if (v < lo) cutAt((lo - u) / (v - u), i + 1); else if (v > hi) cutAt((hi - u) / (v - u), i + 1); else if (u < lo || u > hi) { const t = ((u < lo ? lo : hi) - u) / (v - u); X[i] += (X[i + 1] - X[i]) * t; Y[i] += (Y[i + 1] - Y[i]) * t; Z[i] += (Z[i + 1] - Z[i]) * t; } } const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i], N = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))); if (!N || N > 6000) continue; const sx = dx / N, sy = dy / N, sz = (Z[i + 1] - Z[i]) / N; let x = X[i], y = Y[i], z = Z[i] - bias;
          for (let t = 0; t < N; t++, x += sx, y += sy, z += sz) { const xi = x | 0, yi = y | 0; if (xi < 0 || yi < 0 || xi >= w0 || yi >= h0) continue; const at = yi * w0 + xi, c = px[at]; if (!c || z > zb[at]) continue; px[at] = 0xff000000 | (((c >> 16 & 255) * in1 + E[2] * al) << 16) | (((c >> 8 & 255) * in1 + E[1] * al) << 8) | ((c & 255) * in1 + E[0] * al); } } }
      g.putImageData(img, bx0, by0);
    }
  };
}
/** an off-page painter that makes one still at a time, for the six cases */
export const still = (canvas, objs, cam, w, h, th, dpr) => softView(canvas).draw(cam, objs, w, h, th, dpr, 3e-4);
