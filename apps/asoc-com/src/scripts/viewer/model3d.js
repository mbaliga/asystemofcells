// The 3D part of the file viewer. Loaded only when a 3D file is opened, so three.js and the format loaders
// never weigh on the page otherwise. Everything is parsed and drawn on this device; nothing is uploaded.
// three.js and its loaders are MIT licensed.
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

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

// STEP, IGES and BREP hold exact CAD shapes, not triangles. Open CASCADE (occt-import-js, LGPL-2.1) turns them
// into triangles inside a worker, so the page stays responsive. Its 3 MB reader is fetched only for these files.
let cadReader = null
/** Swap how CAD files are read (tests use occt-import-js in node; the page uses a worker). */
export function setCadReader(fn) { cadReader = fn }
function workerCadReader(bytes, format) {
  return new Promise((resolve, reject) => {
    const w = new Worker('/vendor/occt/occt-import-js-worker.js')
    w.onmessage = (e) => { w.terminate(); resolve(e.data) }
    w.onerror = (e) => { w.terminate(); reject(new Error(`The CAD reader could not start${e && e.message ? ` (${e.message})` : ''}.`)) }
    const copy = bytes.slice()
    w.postMessage({ format, buffer: copy, params: null }, [copy.buffer])
  })
}
// a colour so dark it would vanish against the dark stage (some CAD programs save every part black) counts as none
const cadColour = (c) => (c && Math.max(c[0], c[1], c[2]) > 0.12 ? new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace) : null)
/** occt-import-js's result (a node tree over a list of meshes) as a three.js group, in millimetres. */
export function cadToObject(r) {
  if (!r || !r.success) throw new Error('This file could not be read as a CAD model.')
  const meshes = (r.meshes || []).map((m) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.attributes.position.array, 3))
    if (m.attributes.normal) g.setAttribute('normal', new THREE.Float32BufferAttribute(m.attributes.normal.array, 3))
    g.setIndex(m.index.array)
    if (!m.attributes.normal) g.computeVertexNormals()
    const own = cadColour(m.color)
    const base = own ? new THREE.MeshStandardMaterial({ color: own, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }) : solid()
    const faces = m.brep_faces || []
    let material = base
    // faces that carry their own colour become groups with their own material
    if (faces.some((f) => cadColour(f.color))) {
      const mats = [base], byKey = new Map()
      for (const f of faces) {
        let mi = 0
        const fc = cadColour(f.color)
        if (fc) {
          const key = fc.getHexString()
          if (!byKey.has(key)) { byKey.set(key, mats.length); mats.push(new THREE.MeshStandardMaterial({ color: fc, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide })) }
          mi = byKey.get(key)
        }
        g.addGroup(f.first * 3, (f.last - f.first + 1) * 3, mi)
      }
      material = mats
    }
    const mesh = new THREE.Mesh(g, material)
    mesh.name = m.name || ''
    return mesh
  })
  const used = new Set()
  const build = (node) => {
    const group = new THREE.Group()
    group.name = node.name || ''
    for (const i of node.meshes || []) { const m = meshes[i]; if (!m) continue; group.add(used.has(i) ? m.clone() : m); used.add(i) }
    for (const c of node.children || []) group.add(build(c))
    return group
  }
  const root = r.root ? build(r.root) : new THREE.Group()
  meshes.forEach((m, i) => { if (!used.has(i)) root.add(m) })
  // CAD files are Z-up; three.js is Y-up
  root.rotation.x = -Math.PI / 2
  return root
}
const cad = (format) => async (b) => {
  const o = cadToObject(await (cadReader || workerCadReader)(b, format))
  if (format !== 'brep') o.userData.unit = 'mm' // STEP and IGES come out in millimetres; BREP keeps its own units
  return o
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
  step: cad('step'),
  iges: cad('iges'),
  brep: cad('brep'),
  kmz: async (b) => { const { KMZLoader } = await import('three/examples/jsm/loaders/KMZLoader.js'); return new KMZLoader().parse(buf(b)).scene },
}
LOAD.vrml = LOAD.wrl
LOAD.vtp = LOAD.vtk
LOAD.gco = LOAD.gcode
LOAD.stp = LOAD.step
LOAD.igs = LOAD.iges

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

/** Draw a 3D file into `host`. Returns facts about it and the tools the viewer's bar offers. */
export async function showModel(host, { name, bytes, ext }) {
  const object = await loadModel(bytes, ext)
  const { meshes, triangles, vertices, size, centre } = describeModel(object)
  object.position.sub(centre)
  // fit the whole model: the camera stands far enough back for its bounding sphere to fill the view
  const radius = size.length() / 2 || 1
  const home = new THREE.Vector3(1.6, 1.2, 2.2).normalize().multiplyScalar((radius / Math.sin(THREE.MathUtils.degToRad(20))) * 1.08)

  // scene: WebGL where the browser has it; otherwise three's SVG renderer, which needs no graphics chip
  // (some phones, locked-down or privacy browsers, and machines with graphics acceleration turned off)
  let renderer, simple = false
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    renderer.outputColorSpace = THREE.SRGBColorSpace
  } catch {
    const { SVGRenderer } = await import('three/examples/jsm/renderers/SVGRenderer.js')
    renderer = new SVGRenderer()
    renderer.setQuality('low')
    renderer.setClearColor(new THREE.Color(0x282828))
    simple = true
    // the SVG renderer shades Lambert materials only, and slows down past some tens of thousands of faces
    const flat = (m) => new THREE.MeshLambertMaterial({ color: m && m.color && !m.vertexColors ? m.color : 0xc9c6cf, side: THREE.DoubleSide })
    object.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(flat) : flat(o.material) })
  }
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x282828)
  const sun = new THREE.DirectionalLight(0xffffff, simple ? 0.75 : 1.8); sun.position.set(1, 2, 1.5); scene.add(sun)
  if (!simple) scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a40, 1.6))
  if (!simple) { const grid = new THREE.GridHelper(radius * 4, 20, 0x555555, 0x3a3a3a); grid.position.y = -size.y / 2; scene.add(grid) }
  else {
    // the SVG renderer ignores hemisphere lights and takes an ambient light's colour at full strength
    scene.add(new THREE.AmbientLight(0x4a4a4a))
    const fill = new THREE.DirectionalLight(0xffffff, 0.25); fill.position.set(-1, -0.5, -1); scene.add(fill)
  }
  scene.add(object)
  const camera = new THREE.PerspectiveCamera(40, 1, radius / 100, radius * 100)
  camera.position.copy(home)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = !simple
  host.replaceChildren(renderer.domElement)
  renderer.domElement.setAttribute('aria-label', `3D view of ${name}. Drag to turn, pinch or scroll to zoom.`)
  renderer.domElement.style.touchAction = 'none'
  const draw = () => renderer.render(scene, camera)
  const fit = () => { const w = host.clientWidth || 640, h = host.clientHeight || 420; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = w / h; camera.updateProjectionMatrix(); if (simple) draw() }
  const ro = new ResizeObserver(fit); ro.observe(host); fit()
  let raf = 0, alive = true
  // WebGL redraws every frame; the SVG fallback redraws only when the view moves
  const tick = () => { if (!alive) return; controls.update(); draw(); raf = requestAnimationFrame(tick) }
  let pending = false
  const later = () => { if (pending || !alive) return; pending = true; raf = requestAnimationFrame(() => { pending = false; draw() }) }
  if (simple) { controls.addEventListener('change', later); draw() } else tick()

  let wire = false
  const tools = {
    wireframe() { wire = !wire; object.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { if ('wireframe' in m) m.wireframe = wire }) }); if (simple) draw() },
    reset() { camera.position.copy(home); controls.target.set(0, 0, 0); controls.update(); if (simple) draw() },
    async stl() { const { STLExporter } = await import('three/examples/jsm/exporters/STLExporter.js'); return new STLExporter().parse(object, { binary: true }) },
    async glb() { const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js'); return new GLTFExporter().parseAsync(object, { binary: true }) },
    png() {
      draw()
      if (!simple) return new Promise((r) => renderer.domElement.toBlob(r, 'image/png'))
      // the SVG view, painted onto a canvas
      const svg = renderer.domElement, w = svg.clientWidth || 640, h = svg.clientHeight || 420
      const xml = new XMLSerializer().serializeToString(svg)
      return new Promise((resolve) => {
        const img = new Image()
        img.onload = () => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.fillStyle = '#282828'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(resolve, 'image/png') }
        img.onerror = () => resolve(null)
        img.src = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }))
      })
    },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); object.traverse((o) => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()) }); if (renderer.dispose) renderer.dispose() },
  }
  const fmt = (v) => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toPrecision(2))
  return { simple, facts: { meshes, triangles, vertices, size: `${fmt(size.x)} × ${fmt(size.y)} × ${fmt(size.z)}`, unit: object.userData.unit || '' }, tools }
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
