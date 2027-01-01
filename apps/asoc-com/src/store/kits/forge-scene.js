// The shared demonstration for Alloy Forge packages: the case Forge built, or the colors an analysis drew on it, with the choices that
// change it. Every shape, number and sentence comes from a run of the real app. `extensions/tools/forge-scenes/` records them into
// `listing/<name>/scene.bin`, so nothing is worked out here and nothing leaves the page.
//
// In page.json: "demo": { "kit": "forge-scene", "view": [turn, tilt] in degrees, "zoom": 1, "start": ["choice", …], "said": "the line under it" }
import './forge-scene.css'

const files = import.meta.glob('../../../../../extensions/*/listing/*/scene.bin', { query: '?url', import: 'default' })
// a number stays on the same line as its unit
const keep = (t) => String(t).replace(/(\d) (?=(?:°C|%|mm|MPa|[NghmgWV]|L\/s|EUR|years|min|ml)(?![\w/]))/g, '$1\u00a0')
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
// the colors Forge uses for a result, low to high
const STOPS = [[0.05, 0.1, 0.35], [0.1, 0.4, 0.55], [0.25, 0.65, 0.5], [0.6, 0.85, 0.4], [0.98, 0.95, 0.6]]
const colorAt = (t) => { const x = Math.min(1, Math.max(0, t)) * 4, i = Math.min(3, Math.floor(x)), f = x - i; return STOPS[i].map((c, k) => c + (STOPS[i + 1][k] - c) * f) }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

async function read(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`the model did not load (${r.status})`)
  const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n
  const part = (T, o, len) => new T(buf.slice(at + o, at + o + len * T.BYTES_PER_ELEMENT))
  return { head, part }
}

/** Corners, flat normals and the lines along sharp edges, for one recorded body. */
function shape({ head, part }, m) {
  const q = part(Uint16Array, m.p, m.nv * 3), idx = part(m.nv > 65535 ? Uint32Array : Uint16Array, m.i, m.nt * 3), { lo, hi } = head.box
  const at = new Float32Array(m.nv * 3); for (let i = 0; i < at.length; i++) at[i] = lo[i % 3] + (q[i] / 65535) * (hi[i % 3] - lo[i % 3])
  // Forge splits its corners where a surface turns, so the same place can have several numbers: `id` gives each place one
  const place = new Map(), id = new Uint32Array(m.nv); for (let i = 0; i < m.nv; i++) { const k = `${q[i * 3]},${q[i * 3 + 1]},${q[i * 3 + 2]}`; if (!place.has(k)) place.set(k, i); id[i] = place.get(k) }
  const pos = new Float32Array(idx.length * 3), nor = new Float32Array(idx.length * 3), face = [], edges = new Map(), lines = []
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]
    const u = [0, 1, 2].map((k) => at[b + k] - at[a + k]), v = [0, 1, 2].map((k) => at[c + k] - at[a + k])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1
    face.push(n.map((x) => x / l))
    ;[a, b, c].forEach((p, k) => { for (let j = 0; j < 3; j++) { pos[(t + k) * 3 + j] = at[p + j]; nor[(t + k) * 3 + j] = n[j] / l } })
    for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const p = id[idx[t + x]], r = id[idx[t + y]], key = p < r ? p * 1048576 + r : r * 1048576 + p, was = edges.get(key); if (was === undefined) edges.set(key, t / 3); else { const f = face[was], g = face[t / 3]; if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < 0.8) lines.push(p, r) } }
  }
  const line = new Float32Array(lines.length * 3); lines.forEach((p, i) => line.set(at.subarray(p * 3, p * 3 + 3), i * 3))
  return { pos, nor, idx, line }
}

const VS = 'attribute vec3 p,n,c;uniform mat4 m;uniform mat3 r;uniform vec3 o;varying vec3 N,C;void main(){N=r*n;C=c;gl_Position=m*vec4(p+o,1.);}'
const FS = 'precision mediump float;varying vec3 N,C;uniform float flat_;uniform vec4 ink;void main(){if(ink.a<0.){gl_FragColor=vec4(C,1.);return;}if(ink.a>0.){gl_FragColor=vec4(ink.rgb*ink.a,ink.a);return;}vec3 n=normalize(N);float d=.5+.46*max(dot(n,normalize(vec3(.3,.8,.5))),0.)+.2*max(dot(n,normalize(vec3(-.75,.1,.6))),0.);gl_FragColor=vec4(C*mix(d,.82+.2*d,flat_),1.);}'

function stage(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false }); if (!gl) return null
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'n', 'c'].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); gl.useProgram(pr)
  const u = Object.fromEntries(['m', 'r', 'o', 'flat_', 'ink'].map((k) => [k, gl.getUniformLocation(pr, k)]))
  const load = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b }
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return {
    load, drop: (b) => gl.deleteBuffer(b),
    draw(parts, { turn, tilt, center, radius, zoom }) {
      const w = canvas.width, h = canvas.height, cy = Math.cos(turn), sy = Math.sin(turn), cx = Math.cos(tilt), sx = Math.sin(tilt)
      // turn about the upright axis, then tilt; a long lens keeps the case square
      const R = [[cy, 0, -sy], [-sx * sy, cx, -sx * cy], [cx * sy, sx, cx * cy]], d = radius * 6.2, f = (5.6 * zoom) / Math.min(1, w / h / 1.02) ** -1, near = d - radius * 1.6, far = d + radius * 1.6
      const t = R.map((r) => -(r[0] * center[0] + r[1] * center[1] + r[2] * center[2])); t[2] -= d
      const X = f / (w / h), a = (far + near) / (near - far), b = (2 * far * near) / (near - far)
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      // `px` and `py` move the picture by whole pixels: lines are drawn a few times, a pixel apart, to make them thicker
      const place = (px = 0, py = 0) => { const dx = (px * 2) / w, dy = (py * 2) / h; gl.uniformMatrix4fv(u.m, false, [0, 1, 2].flatMap((k) => [X * R[0][k] - dx * R[2][k], f * R[1][k] - dy * R[2][k], a * R[2][k], -R[2][k]]).concat([X * t[0] - dx * t[2], f * t[1] - dy * t[2], a * t[2] + b, -t[2]])) }
      place()
      gl.uniformMatrix3fv(u.r, false, [0, 1, 2].flatMap((k) => [R[0][k], R[1][k], R[2][k]]))
      const use = (i, buf) => { if (!buf) { gl.disableVertexAttribArray(i); gl.vertexAttrib3f(i, 0, 1, 0); return } gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0) }
      for (const s of parts) {
        gl.uniform3fv(u.o, s.shift)
        if (s.glass) { use(0, s.pos); use(1, null); use(2, null); gl.depthMask(false); gl.uniform4f(u.ink, 0.5, 0.56, 0.6, 0.09); gl.drawArrays(gl.TRIANGLES, 0, s.count); gl.depthMask(true) } else if (s.pos) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); use(0, s.pos); use(1, s.nor); use(2, s.col); gl.uniform1f(u.flat_, s.map ? 1 : 0); gl.uniform4f(u.ink, 0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, s.count); gl.disable(gl.POLYGON_OFFSET_FILL) }
        if (s.line) { use(0, s.line); use(1, null); use(2, null); gl.uniform4f(u.ink, ...(s.map ? [1, 1, 1, 0.24] : [0, 0, 0, 0.42])); gl.drawArrays(gl.LINES, 0, s.lines) }
        if (s.path) { use(0, s.path); use(1, null); use(2, s.col); gl.uniform4f(u.ink, 0, 0, 0, -1); for (const [x, y] of w > 700 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) { place(x, y); gl.drawArrays(gl.LINES, 0, s.points) } place() }
      }
      // where a place on the case is in the picture, as a share of its width and height
      return (p) => { const q = R.map((r, k) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + t[k]); return [0.5 - (X * q[0]) / q[2] / 2, 0.5 + (f * q[1]) / q[2] / 2] }
    },
  }
}

export default async function mount(root, { key, name, demo }) {
  const [app, dir] = key.split('/'), find = files[Object.keys(files).find((k) => k.endsWith(`/extensions/${app}/listing/${dir}/scene.bin`))]
  const box = make('div', 'fs'), wrap = make('div', 'fs-stage'), canvas = make('canvas'), out = make('div', 'fs-out'), turns = make('p', 'fs-turn'), pin = make('span', 'fs-pin')
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); out.setAttribute('aria-live', 'polite')
  pin.hidden = true; pin.setAttribute('aria-hidden', 'true'); wrap.append(canvas, pin, turns); box.append(wrap); root.append(box)
  const src = await read(await find()), { head } = src
  const gl = stage(canvas), rad = Math.PI / 180
  const eye = { turn: (demo.view?.[0] ?? 35) * rad, tilt: (demo.view?.[1] ?? 24) * rad, zoom: demo.zoom || 1.3 }
  const pick = head.options.map((o, i) => (o.choices.find((c) => c.v === String(demo.start?.[i])) || o.choices[0]).v)
  const made = new Map()
  let parts = [], frame = 0, mark = null

  const paint = () => { if (frame || !gl) return; frame = requestAnimationFrame(() => { frame = 0; const at = gl.draw(parts, eye); if (mark) { const [x, y] = at(mark.at); pin.style.left = `${x * 100}%`; pin.style.top = `${y * 100}%`; pin.classList.toggle('end', x > 0.6) } }) }
  const fit = () => { const r = wrap.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(r.width * k); canvas.height = Math.round(r.height * k); paint() }
  const { lo, hi } = head.box
  Object.assign(eye, { center: lo.map((v, k) => (v + hi[k]) / 2), radius: Math.hypot(...lo.map((v, k) => hi[k] - v)) / 2 })

  function show() {
    const v = head.variants.find((x) => x.k === pick.join('|')); if (!v) return
    for (const s of parts) { gl.drop(s.col); if (s.path) gl.drop(s.path) }
    parts = !gl ? [] : v.bodies.map((b) => {
      let g = made.get(b.m); if (!g) { const s = shape(src, head.meshes[b.m]); g = { pos: gl.load(s.pos), nor: gl.load(s.nor), line: gl.load(s.line), lines: s.line.length / 3, count: s.idx.length, idx: s.idx }; made.set(b.m, g) }
      const c = new Float32Array(g.count * 3), base = hex(b.color)
      const f = b.f && src.part(Uint8Array, b.f.o, b.f.n); for (let i = 0; i < g.count; i++) c.set(f ? colorAt(f[b.f.per === 't' ? (i / 3) | 0 : g.idx[i]] / 255) : base, i * 3)
      return { ...g, map: !!f, glass: !!v.paths, col: gl.load(c), shift: [0, 0, 0] }
    })
    if (gl && v.paths) { const { box: B, runs } = v.paths, p = src.part(Uint16Array, v.paths.o, v.paths.n * 3), speed = src.part(Uint8Array, v.paths.v, v.paths.n), at = [], tint = []
      for (const [from, n] of runs) for (let i = from; i < from + n - 1; i++) for (const j of [i, i + 1]) { for (let k = 0; k < 3; k++) at.push(B.lo[k] + (p[j * 3 + k] / 65535) * (B.hi[k] - B.lo[k])); tint.push(...colorAt(speed[j] / 255)) }
      parts.push({ path: gl.load(new Float32Array(at)), col: gl.load(new Float32Array(tint)), points: at.length / 3, shift: [0, 0, 0] }) }
    mark = gl && v.mark || null; pin.hidden = !mark; if (mark) pin.textContent = mark.text
    out.textContent = ''
    if (v.say) out.append(make('p', 'fs-say', keep(v.say)))
    if (v.rows?.length) { const dl = make('dl'); for (const [k, val, ok] of v.rows) { const dt = make('dt', '', k), dd = make('dd', ok === false ? 'no' : '', keep(val)); if (ok !== undefined && ok !== null) dt.prepend(make('span', 'fs-mark', ok ? '✓ ' : '✕ ')); dl.append(dt, dd) } out.append(dl) }
    canvas.setAttribute('aria-label', `3D model of the case, ${head.options.map((o, i) => `${o.label.toLowerCase()} ${o.choices.find((c) => c.v === pick[i]).label}`).join(', ')}. Drag it, or use the arrow keys, to turn it.`)
    paint()
  }

  head.options.forEach((o, i) => {
    if (o.choices.length < 2) return
    const g = make('p', 'fs-opts'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', o.label); g.append(make('span', '', o.label))
    for (const c of o.choices) { const b = make('button', '', c.label); b.type = 'button'; b.setAttribute('aria-pressed', String(pick[i] === c.v)); b.onclick = () => { pick[i] = c.v; g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); show() }; g.append(b) }
    box.append(g)
  })
  if (head.scale) { const s = make('div', 'fs-scale'), bar = make('i'); bar.style.background = `linear-gradient(90deg,${STOPS.map((c) => `rgb(${c.map((v) => Math.round(v * 255))})`)})`; s.append(make('span', '', head.scale.lo), bar, make('span', '', head.scale.hi), make('b', '', head.scale.label)); box.append(s) }
  box.append(out)

  if (gl) {
    const by = (dx, dy) => { eye.turn += dx; eye.tilt = Math.max(-1.45, Math.min(1.45, eye.tilt + dy)); paint() }
    for (const [t, l, dx, dy] of [['←', 'Turn left', -0.4, 0], ['→', 'Turn right', 0.4, 0], ['↑', 'Look from below', 0, -0.4], ['↓', 'Look from above', 0, 0.4]]) { const b = make('button', '', t); b.type = 'button'; b.setAttribute('aria-label', l); b.onclick = () => by(dx, dy); turns.append(b) }
    canvas.onkeydown = (e) => { const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (k) { by(...k); e.preventDefault() } }
    let last = null
    canvas.onpointerdown = (e) => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId) }
    canvas.onpointermove = (e) => { if (!last) return; by((e.clientX - last[0]) * 0.009, e.pointerType === 'touch' ? 0 : (e.clientY - last[1]) * 0.009); last = [e.clientX, e.clientY] }
    canvas.onpointerup = canvas.onpointercancel = () => { last = null }
    new ResizeObserver(fit).observe(wrap); fit()
  } else wrap.replaceChildren(make('p', 'fs-none', `This browser can’t draw 3D, so ${name} is described in words here.`))
  show()
}
