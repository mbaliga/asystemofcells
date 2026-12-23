// Draws the Forge viewport. Lights, colours, edge lines and grid are the ones in Alloy's src/view.js; the picture is made either by a small
// WebGL2 program or, where a browser has no WebGL, by a depth-buffered triangle painter in plain JavaScript that gives the same picture.
import { mm, persp, look, V } from './gl3.js';

export const THEMES = { // src/view.js THEMES
  dark: { bg: '#0e1215', line: [.62, .72, .78], glow: [.56, .94, .77], edge: [5, 8, 10], amt: 1 },
  light: { bg: '#eef1f3', line: [.32, .4, .46], glow: [.2, .62, .48], edge: [29, 36, 41], amt: 1.25 },
};
const STOPS = [[.05, .1, .35], [.1, .4, .55], [.25, .65, .5], [.6, .85, .4], [.98, .95, .6]]; // src/ext/overlay.js colorAt
const heatAt = (t, o) => { const x = Math.min(1, Math.max(0, t)) * 4, i = Math.min(3, Math.floor(x)), f = x - i, a = STOPS[i], b = STOPS[i + 1]; for (let k = 0; k < 3; k++) o[k] = a[k] + (b[k] - a[k]) * f; return o; };
const lin = (v) => (v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)), srgb = (v) => (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055);
export const hexLin = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
// hemisphere e6eef2 / 30383d at 1.15, key ffffff at 1.25 and fill b7cfdc at 0.45, a matte surface (colour / pi); directions turned with the model, so up is y
const SKY = hexLin('#e6eef2'), GND = hexLin('#30383d'), FILL = hexLin('#b7cfdc'), K = V.norm([60, 140, 80]), F = V.norm([-90, 30, -70]);
function light(nx, ny, nz, o) { const h = ny * .5 + .5, k = Math.max(0, nx * K[0] + ny * K[1] + nz * K[2]) * 1.25 / Math.PI, f = Math.max(0, nx * F[0] + ny * F[1] + nz * F[2]) * .45 / Math.PI; for (let i = 0; i < 3; i++) o[i] = (GND[i] + (SKY[i] - GND[i]) * h) * 1.15 / Math.PI + k + f * FILL[i]; return o; }
const FOV = 35 * Math.PI / 180;

export const eyeOf = (c) => [c.t[0] + c.d * Math.cos(c.p) * Math.sin(c.y), c.t[1] + c.d * Math.sin(c.p), c.t[2] + c.d * Math.cos(c.p) * Math.cos(c.y)];
export function matrixOf(c, w, h) { const n = Math.max(4, c.d - 130), f = c.d + 170, P = persp(FOV, w / h, n, f); c.bias = .16 * 2 * f * n / ((f - n) * c.d * c.d); P[8] = -c.ox; P[9] = -c.oy; return mm(P, look(eyeOf(c), c.t)); }
export const project = (m, p, w, h) => { const W = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / W * .5 + .5) * w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / W * .5) * h, W]; };
/** distance and lens shift that put these points inside the free part of the window */
export function frame(c, pts, r, w, h) {
  const q = { ...c, ox: 0, oy: 0 }; let b;
  for (let i = 0; i < 7; i++) { const m = matrixOf(q, w, h); b = [1e9, 1e9, -1e9, -1e9]; for (const p of pts) { const s = project(m, p, w, h); b[0] = Math.min(b[0], s[0]); b[1] = Math.min(b[1], s[1]); b[2] = Math.max(b[2], s[0]); b[3] = Math.max(b[3], s[1]); } const k = Math.max((b[2] - b[0]) / (r[2] - r[0]), (b[3] - b[1]) / (r[3] - r[1])); if (Math.abs(k - 1) < .004) break; q.d = Math.max(60, q.d * (1 + (k - 1) * .92)); }
  return { d: q.d, ox: ((r[0] + r[2]) - (b[0] + b[2])) / w, oy: -((r[1] + r[3]) - (b[1] + b[3])) / h };
}

/** the floor: lines every 10 mm that bloom under the model and dissolve, the same falloff as the shader in src/view.js makeGrid */
export function drawGrid(g, m, w, h, box, th) {
  const cx = (box.min[0] + box.max[0]) / 2, cz = (box.min[2] + box.max[2]) / 2, y = box.min[1] - .01, R = Math.max(Math.hypot(box.max[0] - box.min[0], box.max[2] - box.min[2]) * .6, 20), st = 10 ** Math.floor(Math.log10(Math.max(R, 10) / 2.5));
  const near = (d) => Math.exp(-((d / (R * .85)) ** 2)), far = (d) => { const t = Math.min(1, Math.max(0, (d - R * .55) / (R * 1.75))); return 1 - t * t * (3 - 2 * t); }, rgb = (n) => th.line.map((v, i) => Math.round(255 * (v + (th.glow[i] - v) * n * .75)));
  const G = th.glow.map((v) => Math.round(v * 255)).join(','); g.fillStyle = `rgba(${G},${(.0048 * th.amt).toFixed(4)})`; // the bloom, as thin rings that add up
  for (let i = 1; i <= 26; i++) { const r = R * .85 * Math.sqrt(-Math.log(i / 27) / 2); g.beginPath(); for (let k = 0; k < 40; k++) { const a = k / 20 * Math.PI, p = project(m, [cx + r * Math.cos(a), y, cz + r * Math.sin(a)], w, h); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.fill(); }
  const seg = R / 7, L = R * 2.25; g.lineWidth = 1;
  for (const ax of [0, 1]) {
    const c0 = ax ? cz : cx, d0 = ax ? cx : cz;
    for (let i = Math.ceil((c0 - L) / st); i <= (c0 + L) / st; i++) {
      const u = i * st, k = i % 10 === 0 ? 1 : .35; let pr = null;
      for (let s = -L; s <= L; s += seg) { const p = project(m, ax ? [d0 + s, y, u] : [u, y, d0 + s], w, h); if (pr) { const d = Math.hypot(u - c0, s - seg / 2), n = near(d), f = far(d), a = k * f * f * (.16 + .6 * n) * th.amt; if (a > .012 && p[2] > 5 && pr[2] > 5) { g.strokeStyle = `rgba(${rgb(n).join(',')},${a.toFixed(3)})`; g.beginPath(); g.moveTo(pr[0], pr[1]); g.lineTo(p[0], p[1]); g.stroke(); } } pr = p; }
    }
  }
}

// ───────── WebGL2
const VS = `#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float t;uniform mat4 vp;uniform vec3 S,T;uniform float bias;out vec3 N;out float H;out float X;
void main(){vec3 q=p*S+T;N=n;H=t;X=p.x;gl_Position=vp*vec4(q,1.);gl_Position.z-=bias*gl_Position.w;}`;
const FS = `#version 300 es
precision highp float;in vec3 N;in float H;in float X;out vec4 o;uniform vec3 base,line,glow;uniform float mode,front,clip,al;
vec3 sg(vec3 v){return mix(v*12.92,1.055*pow(max(v,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),v));}
vec3 heat(float t){float x=clamp(t,0.,1.)*4.;vec3 a=vec3(.05,.1,.35),b=vec3(.1,.4,.55),c=vec3(.25,.65,.5),d=vec3(.6,.85,.4),e=vec3(.98,.95,.6);return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):mix(d,e,x-3.);}
void main(){if(X>clip)discard;if(mode>1.5){o=vec4(line*al,al);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
vec3 l=mix(vec3(${GND}),vec3(${SKY}),n.y*.5+.5)*${1.15 / Math.PI}+vec3(max(0.,dot(n,vec3(${K})))*${1.25 / Math.PI})+max(0.,dot(n,vec3(${F})))*${.45 / Math.PI}*vec3(${FILL});
vec3 c=sg(base*l);if(mode>.5){float k=smoothstep(front-.16,front+.16,H);c=mix(c,heat(H)*(.8+.2*min(1.,dot(l,vec3(.5)))),k);}c=mix(c,glow,smoothstep(1.3,0.,clip-X)*.85);o=vec4(c,1.);}`;
export function glView(cv) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s.replace(/vec3\(([-\d.e]+),([-\d.e]+),([-\d.e]+)\)/g, (_, a, b, c) => `vec3(${[a, b, c].map((v) => (+v).toFixed(5)).join()})`)); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('link');
  const u = {}; ['vp', 'S', 'T', 'bias', 'base', 'line', 'glow', 'mode', 'front', 'clip', 'al'].forEach((k) => { u[k] = gl.getUniformLocation(p, k); });
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  const buf = (l, d, n) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); return b; };
  const own = new Map();
  const load = (q) => { let r = own.get(q); if (!r) { r = {}; r.v = gl.createVertexArray(); gl.bindVertexArray(r.v); r.b = [buf(0, q.pos, 3), buf(1, q.nor, 3)]; r.h = null; r.e = gl.createVertexArray(); gl.bindVertexArray(r.e); r.b.push(buf(0, q.edges, 3)); own.set(q, r); } if (q.heat && r.h !== q.heat) { gl.bindVertexArray(r.v); r.b.push(buf(2, q.heat, 1)); r.h = q.heat; } return r; };
  return {
    kind: 'gl',
    drop(q) { const r = own.get(q); if (r) { r.b.forEach((b) => gl.deleteBuffer(b)); gl.deleteVertexArray(r.v); gl.deleteVertexArray(r.e); own.delete(q); } },
    draw(m, objs, w, h, th, dpr, bias = 3e-4) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p); gl.uniformMatrix4fv(u.vp, false, m); gl.uniform3fv(u.glow, th.glow);
      for (const o of objs) { const r = load(o.mesh); gl.uniform3fv(u.S, o.s || [1, 1, 1]); gl.uniform3fv(u.T, o.t || [0, 0, 0]); gl.uniform1f(u.clip, o.clip ?? 1e6); gl.uniform1f(u.bias, 0); gl.uniform3fv(u.base, o.base); gl.uniform1f(u.mode, o.mesh.heat && o.front < 1.3 ? 1 : 0); gl.uniform1f(u.front, o.front ?? 2); gl.bindVertexArray(r.v); gl.drawArrays(gl.TRIANGLES, 0, o.mesh.pos.length / 3); }
      gl.uniform1f(u.mode, 2); gl.uniform1f(u.bias, bias); gl.uniform3fv(u.line, th.edge.map((v) => v / 255));
      for (const o of objs) { const r = load(o.mesh); gl.uniform3fv(u.S, o.s || [1, 1, 1]); gl.uniform3fv(u.T, o.t || [0, 0, 0]); gl.uniform1f(u.clip, o.clip ?? 1e6); gl.uniform1f(u.al, o.edge ?? .4); gl.bindVertexArray(r.e); gl.drawArrays(gl.LINES, 0, o.mesh.edges.length / 3); }
      gl.bindVertexArray(null);
    },
  };
}

// ───────── no WebGL: the same triangles through a depth buffer
export function softView(cv) {
  const g = cv.getContext('2d'); let img = null, px = null, zb = null, X = new Float32Array(0), Y = X, Z = X, C = X; const lit = new WeakMap(), a = [0, 0, 0], b = [0, 0, 0];
  const shade = (q, base) => { // the light does not depend on the eye, so a colour per corner is worked out once
    let r = lit.get(q); const key = base.join(); if (r && r.key === key) return r; const n = q.pos.length / 3, c = new Float32Array(n * 3), l = new Float32Array(n); for (let i = 0; i < n; i++) { light(q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2], a); l[i] = .8 + .2 * Math.min(1, (a[0] + a[1] + a[2]) / 2); for (let k = 0; k < 3; k++) c[i * 3 + k] = srgb(base[k] * a[k]) * 255; } r = { key, c, l, h: null }; lit.set(q, r); return r;
  };
  return {
    kind: 'soft', drop() {},
    draw(m, objs, w, h, th, dpr, bias = 3e-4) {
      const W = Math.round(w * dpr), H = Math.round(h * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else g.clearRect(0, 0, W, H);
      // the part of the window the model covers
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      for (const o of objs) { const bb = o.mesh.box, s = o.s || [1, 1, 1], t = o.t || [0, 0, 0]; for (let c = 0; c < 8; c++) { const p = project(m, [0, 1, 2].map((k) => (c >> k & 1 ? bb.max[k] : bb.min[k]) * s[k] + t[k]), W, H); bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); } }
      bx0 = Math.max(0, Math.floor(bx0) - 2); by0 = Math.max(0, Math.floor(by0) - 2); bx1 = Math.min(W, Math.ceil(bx1) + 2); by1 = Math.min(H, Math.ceil(by1) + 2); const w0 = bx1 - bx0, h0 = by1 - by0; if (w0 < 2 || h0 < 2) return;
      if (!img || img.width !== w0 || img.height !== h0) { img = g.createImageData(w0, h0); px = new Uint32Array(img.data.buffer); if (!zb || zb.length < w0 * h0) zb = new Float32Array(w0 * h0); } else px.fill(0); zb.fill(1e9, 0, w0 * h0);
      const glow = th.glow.map((v) => v * 255);
      const place = (P, s, t, n) => { if (X.length < n) { X = new Float32Array(n * 1.3 | 0); Y = new Float32Array(X.length); Z = new Float32Array(X.length); C = new Float32Array(X.length * 3); } for (let i = 0; i < n; i++) { const x = P[i * 3] * s[0] + t[0], y = P[i * 3 + 1] * s[1] + t[1], z = P[i * 3 + 2] * s[2] + t[2], q = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]); X[i] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) * q * .5 + .5) * W - bx0; Y[i] = (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * q * .5) * H - by0; Z[i] = (m[2] * x + m[6] * y + m[10] * z + m[14]) * q; } };
      for (const o of objs) {
        const q = o.mesh, n = q.pos.length / 3, L = shade(q, o.base), P = q.pos, clip = o.clip ?? 1e6, open = clip < 1e5, hot = q.heat && o.front < 1.3; place(P, o.s || [1, 1, 1], o.t || [0, 0, 0], n);
        let col = L.c;
        if (hot) { if (L.h !== q.heat) { L.h = q.heat; L.hc = new Float32Array(n * 3); for (let i = 0; i < n; i++) { heatAt(q.heat[i], b); for (let k = 0; k < 3; k++) L.hc[i * 3 + k] = b[k] * 255 * L.l[i]; } } if (o.front <= -.16) col = L.hc; else { col = C; for (let i = 0; i < n; i++) { let f = Math.min(1, Math.max(0, (q.heat[i] - o.front + .16) / .32)); f = f * f * (3 - 2 * f); for (let k = i * 3; k < i * 3 + 3; k++) C[k] = L.c[k] + (L.hc[k] - L.c[k]) * f; } } }
        for (let i = 0; i < n; i += 3) {
          const j = i + 1, k = i + 2, ax = X[i], ay = Y[i], e1x = X[j] - ax, e1y = Y[j] - ay, e2x = X[k] - ax, e2y = Y[k] - ay, D = e1x * e2y - e1y * e2x; if (D >= 0 && !open) continue; if (Math.abs(D) < 1e-9) continue;
          let x0 = Math.min(ax, X[j], X[k]), x1 = Math.max(ax, X[j], X[k]), y0 = Math.min(ay, Y[j], Y[k]), y1 = Math.max(ay, Y[j], Y[k]); x0 = Math.max(0, Math.ceil(x0 - .5)); y0 = Math.max(0, Math.ceil(y0 - .5)); x1 = Math.min(w0 - 1, Math.floor(x1 - .5)); y1 = Math.min(h0 - 1, Math.floor(y1 - .5)); if (x0 > x1 || y0 > y1) continue;
          const I = 1 / D, ux = e2y * I, uy = -e2x * I, vx = -e1y * I, vy = e1x * I, z = Z[i], dz1 = Z[j] - z, dz2 = Z[k] - z, r = col[i * 3], gg = col[i * 3 + 1], bb = col[i * 3 + 2], r1 = col[j * 3] - r, g1 = col[j * 3 + 1] - gg, b1 = col[j * 3 + 2] - bb, r2 = col[k * 3] - r, g2 = col[k * 3 + 1] - gg, b2 = col[k * 3 + 2] - bb, p0 = P[i * 3], p1 = P[j * 3] - p0, p2 = P[k * 3] - p0;
          for (let y = y0; y <= y1; y++) { const dy = y + .5 - ay; let u = (x0 + .5 - ax) * ux + dy * uy, v = (x0 + .5 - ax) * vx + dy * vy, at = y * w0 + x0;
            for (let x = x0; x <= x1; x++, at++, u += ux, v += vx) { if (u < -1e-5 || v < -1e-5 || u + v > 1.00002) continue; const d = z + u * dz1 + v * dz2; if (d >= zb[at]) continue; let R = r + u * r1 + v * r2, G = gg + u * g1 + v * g2, B = bb + u * b1 + v * b2;
              if (open) { const c = clip - (p0 + u * p1 + v * p2); if (c < 0) continue; if (c < 1.3) { const f = (1 - c / 1.3) * .85; R += (glow[0] - R) * f; G += (glow[1] - G) * f; B += (glow[2] - B) * f; } }
              zb[at] = d; px[at] = 0xff000000 | (B << 16) | (G << 8) | R; } }
        }
      }
      const E = th.edge;
      for (const o of objs) {
        const e = o.mesh.edges, n = e.length / 3, clip = o.clip ?? 1e6, al = (o.edge ?? .4) * (dpr > 1.5 ? 1 : .8), in1 = 1 - al; place(e, o.s || [1, 1, 1], o.t || [0, 0, 0], n);
        for (let i = 0; i < n; i += 2) { if (e[i * 3] > clip || e[i * 3 + 3] > clip) continue; const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i], N = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))); if (!N || N > 6000) continue; const sx = dx / N, sy = dy / N, sz = (Z[i + 1] - Z[i]) / N; let x = X[i], y = Y[i], z = Z[i] - bias;
          for (let s = 0; s < N; s++, x += sx, y += sy, z += sz) { const xi = x | 0, yi = y | 0; if (xi < 0 || yi < 0 || xi >= w0 || yi >= h0) continue; const at = yi * w0 + xi, c = px[at]; if (!c || z > zb[at]) continue; px[at] = 0xff000000 | (((c >> 16 & 255) * in1 + E[2] * al) << 16) | (((c >> 8 & 255) * in1 + E[1] * al) << 8) | ((c & 255) * in1 + E[0] * al); } }
      }
      g.putImageData(img, bx0, by0);
    },
    get last() { return img; },
  };
}
