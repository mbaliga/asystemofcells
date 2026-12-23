// From the site's file viewer (apps/asoc-com/src/scripts/viewer/model3d.js, asoc.tools branch). The loaders are the same. showModel is changed:
// it follows the app's light and dark ground, draws only when something moves, leaves page scrolling alone and keeps each part's color without WebGL.
// The 3D part of the file viewer. Loaded only when a 3D file is opened, so three.js and the format loaders
// never weigh on the page otherwise. Everything is parsed and drawn on this device; nothing is uploaded.
// three.js and its loaders are MIT licensed.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// a model may name pictures or parts at an address: only what travels inside the file itself is ever read
THREE.DefaultLoadingManager.setURLModifier((u) => (/^(blob|data):/i.test(u) ? u : 'data:,'))

const buf = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
const txt = (b) => new TextDecoder().decode(b)
const solid = () => new THREE.MeshStandardMaterial({ color: 0xc9c6cf, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide })
const asMesh = (geo) => {
  if (geo.attributes.normal == null && geo.index != null) geo.computeVertexNormals()
  const isPoints = !geo.index && !geo.attributes.normal && geo.attributes.position && geo.userData.points
  return isPoints ? new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.01, sizeAttenuation: true, vertexColors: !!geo.attributes.color })) : new THREE.Mesh(geo, geo.attributes.color ? new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }) : solid())
}
const gltf = async (b) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  return new Promise((res, rej) => new GLTFLoader().parse(buf(b), '', (g) => res(g.scene), (e) => rej(new Error(e && e.message ? e.message : 'This glTF could not be read. A .gltf that points to separate .bin or texture files needs those files too; a .glb carries everything.'))))
}

/** Each loader turns the file's bytes into a three.js object. */
const LOAD = {
  stl: async (b) => { const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js'); const g = new STLLoader().parse(buf(b)); g.computeVertexNormals(); return asMesh(g) },
  obj: async (b) => { const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js'); return new OBJLoader().parse(txt(b)) },
  ply: async (b) => { const { PLYLoader } = await import('three/examples/jsm/loaders/PLYLoader.js'); const g = new PLYLoader().parse(buf(b)); if (g.index) g.computeVertexNormals(); else g.userData.points = true; return asMesh(g) },
  glb: gltf,
  gltf,
  '3mf': async (b) => { const { ThreeMFLoader } = await import('three/examples/jsm/loaders/3MFLoader.js'); return new ThreeMFLoader().parse(buf(b)) },
  fbx: async (b) => { const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js'); return new FBXLoader().parse(buf(b), '') },
  dae: async (b) => { const { ColladaLoader } = await import('three/examples/jsm/loaders/ColladaLoader.js'); const r = new ColladaLoader().parse(txt(b), ''); if (!r) throw new Error('This COLLADA file could not be read.'); return r.scene },
  '3ds': async (b) => { const { TDSLoader } = await import('three/examples/jsm/loaders/TDSLoader.js'); return new TDSLoader().parse(buf(b), '') },
  amf: async (b) => { const { AMFLoader } = await import('three/examples/jsm/loaders/AMFLoader.js'); return new AMFLoader().parse(buf(b)) },
  wrl: async (b) => { const { VRMLLoader } = await import('three/examples/jsm/loaders/VRMLLoader.js'); return new VRMLLoader().parse(txt(b), '') },
  vtk: async (b) => {
    const { VTKLoader } = await import('three/examples/jsm/loaders/VTKLoader.js')
    // the loader reads a 250-byte header, so a tiny file is padded with blank lines
    if (b.length < 250) { const p = new Uint8Array(250).fill(10); p.set(b); b = p }
    const g = new VTKLoader().parse(buf(b), ''); g.computeVertexNormals(); return asMesh(g) },
  usdz: async (b) => { const { USDZLoader } = await import('three/examples/jsm/loaders/USDZLoader.js'); return new USDZLoader().parse(buf(b)) },
  pcd: async (b) => { const { PCDLoader } = await import('three/examples/jsm/loaders/PCDLoader.js'); return new PCDLoader().parse(buf(b)) },
  xyz: async (b) => { const { XYZLoader } = await import('three/examples/jsm/loaders/XYZLoader.js'); const g = new XYZLoader().parse(txt(b)); g.userData.points = true; return asMesh(g) },
  gcode: async (b) => { const { GCodeLoader } = await import('three/examples/jsm/loaders/GCodeLoader.js'); const l = new GCodeLoader(); l.splitLayer = false; return l.parse(txt(b)) },
  lwo: async (b) => { const { LWOLoader } = await import('three/examples/jsm/loaders/LWOLoader.js'); const r = new LWOLoader().parse(buf(b), '', 'model'); const g = new THREE.Group(); r.meshes.forEach((m) => g.add(m)); return g },
  kmz: async (b) => { const { KMZLoader } = await import('three/examples/jsm/loaders/KMZLoader.js'); return new KMZLoader().parse(buf(b)).scene },
}
LOAD.vrml = LOAD.wrl
LOAD.vtp = LOAD.vtk
LOAD.gco = LOAD.gcode

export const MODEL_EXTS = Object.keys(LOAD)

/** Parse a 3D file into a three.js object (no drawing, so it also runs in tests). */
export async function loadModel(bytes, ext) {
  const load = LOAD[ext]
  if (!load) throw new Error(`.${ext} is not a 3D format this page reads.`)
  const object = await load(bytes)
  if (!object) throw new Error('This file could not be read as 3D.')
  object.updateMatrixWorld(true)
  return object
}

/** Counts and size of a parsed model. Fills in a plain material where a loader left none. */
export function describeModel(object) {
  let tris = 0, verts = 0, meshes = 0
  object.traverse((o) => {
    if (!o.geometry || !o.geometry.attributes.position) return
    meshes++
    const n = o.geometry.attributes.position.count
    verts += n
    if (o.isMesh) tris += o.geometry.index ? o.geometry.index.count / 3 : n / 3
    if (o.isMesh && !o.material) o.material = solid()
  })
  const box = new THREE.Box3().setFromObject(object)
  if (box.isEmpty()) throw new Error('This file opened, but there is nothing in it to draw.')
  const size = box.getSize(new THREE.Vector3()), centre = box.getCenter(new THREE.Vector3())
  return { meshes, triangles: Math.round(tris), vertices: verts, size, centre }
}

/** Draw a 3D file into `host`. Returns facts about it and the tools the preview offers. */
export async function showModel(host, { name, bytes, ext, dark, spin }) {
  const object = await loadModel(bytes, ext)
  const { meshes, triangles, vertices, size, centre } = describeModel(object)
  object.position.sub(centre)
  const radius = size.length() / 2 || 1, tall = size.y > Math.max(size.x, size.z) * 1.05
  const dir = new THREE.Vector3(1.5, tall ? 0.5 : 1.1, 2.3).normalize(), side = new THREE.Vector3(0, 1, 0).cross(dir).normalize(), over = dir.clone().cross(side), home = new THREE.Vector3()
  // stand just far enough back for the whole box to fit, whatever the shape of the pane
  const stand = (aspect) => { const t = Math.tan(THREE.MathUtils.degToRad(20)) * 0.9; let d = radius; for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) { const p = new THREE.Vector3(x * size.x, y * size.y, z * size.z); d = Math.max(d, Math.abs(p.dot(over)) / t + p.dot(dir), Math.abs(p.dot(side)) / (t * aspect) * 0.9 + p.dot(dir)) } home.copy(dir).multiplyScalar(d * 0.86) }
  let touched = false
  let renderer, simple = false
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    renderer.outputColorSpace = THREE.SRGBColorSpace
  } catch {
    // no graphics chip to be had: three's SVG renderer, with each part in its own color
    const { SVGRenderer } = await import('three/examples/jsm/renderers/SVGRenderer.js')
    renderer = new SVGRenderer()
    renderer.setQuality('low')
    simple = true
    object.traverse((o) => { if (o.isMesh) { const one = (x) => new THREE.MeshLambertMaterial({ color: x && x.color ? x.color : 0xc9c6cf, emissive: x && x.emissive ? x.emissive : 0, transparent: !!(x && x.transparent), opacity: x && x.transparent ? x.opacity : 1, side: ext === 'glb' || ext === 'gltf' ? (x ? x.side : THREE.DoubleSide) : THREE.DoubleSide }); o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material) } })
  }
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight(0xfff4e4, simple ? 0.85 : 2.1); sun.position.set(1.2, 1.7, 1.5); scene.add(sun)
  if (!simple) { scene.add(new THREE.HemisphereLight(0xf2f6ff, dark ? 0x3a3f4c : 0x9b9384, 1.5)) }
  else { scene.add(new THREE.AmbientLight(0x8b8d95)); const fill = new THREE.DirectionalLight(0xffffff, 0.25); fill.position.set(-1, -0.4, -1); scene.add(fill) }
  const turn = new THREE.Group(); turn.add(object); scene.add(turn)
  const camera = new THREE.PerspectiveCamera(40, 1, radius / 100, radius * 100)
  // plain scrolling belongs to the page; only a pinch (a wheel with ctrl held) reaches the model
  const pass = (e) => { if (!e.ctrlKey) e.stopPropagation() }
  host.addEventListener('wheel', pass, { capture: true })
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = !simple; controls.enablePan = false
  controls.minDistance = radius * 0.6; controls.maxDistance = radius * 9
  const view = renderer.domElement
  host.replaceChildren(view)
  view.setAttribute('role', 'img'); view.setAttribute('tabindex', '0')
  view.setAttribute('aria-label', `3D view of ${name}. Drag to turn it, or use the arrow keys.`)
  view.style.touchAction = 'pan-y'
  let raf = 0, alive = true, dirty = true, spun = 0
  const draw = () => renderer.render(scene, camera)
  const tick = (t) => {
    raf = 0; if (!alive) return
    if (spin) { if (!spun) spun = t; const u = Math.min(1, (t - spun) / 1700); turn.rotation.y = -1.9 * (1 - u) ** 3; dirty = true; if (u >= 1) spin = false }
    const moved = controls.update(); if (moved || dirty) { dirty = false; draw() }
    if (spin || (moved && !simple)) ask()
  }
  const ask = () => { if (!raf && alive) raf = requestAnimationFrame(tick) }
  const fit = () => { const w = host.clientWidth || 640, h = host.clientHeight || 420; renderer.setSize(w, h, false); view.style.width = '100%'; view.style.height = '100%'; camera.aspect = w / h; camera.updateProjectionMatrix(); stand(w / h); if (!touched) camera.position.copy(home); dirty = true; ask() }
  const ro = new ResizeObserver(fit); ro.observe(host); fit()
  controls.addEventListener('change', () => { dirty = true; ask() }); controls.addEventListener('start', () => { spin = false; touched = true; ask() })
  const by = (a) => { spin = false; turn.rotation.y += a; dirty = true; ask() }
  view.addEventListener('keydown', (e) => { const a = { ArrowLeft: -0.2, ArrowRight: 0.2 }[e.key]; if (a) { e.preventDefault(); by(a) } })
  let wire = false
  const tools = {
    turn: by,
    wireframe() { wire = !wire; object.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { if ('wireframe' in m) m.wireframe = wire }) }); dirty = true; ask(); return wire },
    reset() { touched = false; camera.position.copy(home); turn.rotation.y = 0; controls.target.set(0, 0, 0); dirty = true; ask() },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('wheel', pass, { capture: true }); controls.dispose(); object.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()) }); if (renderer.dispose) renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss() },
  }
  const fmt = (v) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toPrecision(2))
  return { simple, facts: { meshes, triangles, vertices, size: `${fmt(size.x)} × ${fmt(size.y)} × ${fmt(size.z)}` }, tools }
}

/** A three.js data texture (HDR, EXR, TGA) as 8-bit RGBA, tone-mapped where it holds light values. */
export async function decodeTextureImage(bytes, ext) {
  let r
  if (ext === 'tga') { const { TGALoader } = await import('three/examples/jsm/loaders/TGALoader.js'); r = new TGALoader().parse(buf(bytes)) }
  else if (ext === 'hdr') { const { RGBELoader } = await import('three/examples/jsm/loaders/RGBELoader.js'); const l = new RGBELoader(); l.setDataType(THREE.FloatType); r = l.parse(buf(bytes)) }
  else { const { EXRLoader } = await import('three/examples/jsm/loaders/EXRLoader.js'); const l = new EXRLoader(); l.setDataType(THREE.FloatType); r = l.parse(buf(bytes)) }
  const { width, height, data } = r
  const ch = data.length / (width * height)
  const rgba = new Uint8ClampedArray(width * height * 4)
  const float = data instanceof Float32Array
  // HDR and EXR hold linear light. Expose so that the brightest 0.5% may clip, then encode for the screen (sRGB).
  let scale = 1
  if (float) {
    const lum = new Float32Array(Math.min(width * height, 65536))
    const step = Math.max(1, Math.floor((width * height) / lum.length))
    for (let i = 0, j = 0; j < lum.length && i < width * height; i += step, j++) { const s = i * ch; lum[j] = Math.max(data[s], data[s + Math.min(1, ch - 1)], data[s + Math.min(2, ch - 1)]) }
    lum.sort()
    const hi = lum[Math.floor(lum.length * 0.995)] || 1
    if (hi > 1) scale = 1 / hi
  }
  const enc = (v) => { v = Math.max(0, Math.min(1, v * scale)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) }
  // three's EXR loader hands rows bottom-up (ready for a texture); its TGA and RGBE (HDR) loaders give them top-down.
  const flip = ext === 'exr'
  for (let y = 0; y < height; y++) {
    const sy = flip ? height - 1 - y : y
    for (let x = 0; x < width; x++) {
      const s = (sy * width + x) * ch, d = (y * width + x) * 4
      for (let k = 0; k < 3; k++) { const v = data[s + Math.min(k, ch - 1)]; rgba[d + k] = float ? enc(v) : v }
      rgba[d + 3] = ch > 3 ? (float ? 255 * Math.min(1, data[s + 3]) : data[s + 3]) : 255
    }
  }
  return { width, height, rgba, hdr: float }
}
