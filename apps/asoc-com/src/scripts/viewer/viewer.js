// The in-browser file viewer. Everything happens on this device: a dropped file
// is read into memory and never sent anywhere. See formats.js for what opens.
import { FORMATS, extOf, kindForExt } from './formats.js'
import { sniff, looksLikeText } from './sniff.js'
import { listZip, readEntry } from './zip.js'
import { parseCsv, toCsv, formatJson, minifyJson, officeText, hexDump, humanSize } from './textkit.js'
import { extractStrings, findJpegs, decodeTiff, tiffDetails, decodePsd, parseDxf, dxfToSvg, dwgInfo, stepHeader, listTar, gunzip, isTar, listRar } from './binkit.js'
import { xlsxStrings, xlsxSheet, xlsxSheets, slideText, odfText } from './office.js'

const $ = (id) => document.getElementById(id)
const stage = $('v-stage'), meta = $('v-meta'), bar = $('v-bar'), drop = $('v-drop'), crumbs = $('v-crumbs')
const WARN_BYTES = 300 * 1024 * 1024
let urls = []
let cleanups = [] // things to stop when the next file opens (a 3D view's render loop)
const stack = [] // archive breadcrumb: [{name, bytes}]

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v)
  }
  for (const c of kids.flat()) if (c != null) n.append(c.nodeType ? c : document.createTextNode(c))
  return n
}
const objUrl = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u }
function reset() { cleanups.forEach((f) => { try { f() } catch {} }); cleanups = []; urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; stage.replaceChildren(); bar.replaceChildren(); meta.textContent = '' }
function save(name, data, type) {
  const a = el('a', { href: objUrl(new Blob([data], { type })), download: name })
  document.body.append(a); a.click(); a.remove()
}
const btn = (label, onclick, cls = '') => el('button', { type: 'button', class: `v-btn ${cls}`, onclick }, label)
const note = (t) => el('p', { class: 'v-note' }, t)

export async function openFile(name, bytes, origin = 'dropped') {
  reset()
  const head = bytes.subarray(0, 4096)
  const sn = sniff(head)
  const byName = extOf(name)
  // The name decides when the contents agree with it or are a container it is built on (an .xlsx is a zip, a
  // .nef is a TIFF, an .mkv is Matroska); otherwise the contents decide.
  const CONTAINERS = { zip: 1, tif: 1, mp4: 1, webm: 1, gz: 1, ole: 1 }
  const keepName = byName && FORMATS[byName] && (!sn || sn.ext === byName || kindForExt(sn.ext) === kindForExt(byName) || CONTAINERS[sn.ext])
  const ext = keepName ? byName : (sn && sn.ext) || byName || ''
  let kind = kindForExt(ext)
  if (kind === 'hex' && looksLikeText(head)) kind = 'text'
  const lines = [humanSize(bytes.length)]
  if (sn) lines.push(keepName && sn.ext !== byName && CONTAINERS[sn.ext] ? `${byName.toUpperCase()} file (stored as a ${sn.label.replace(/ \(.*\)$/, '')})` : sn.label)
  if (sn && byName && !keepName && sn.ext !== byName && kindForExt(byName) !== kindForExt(sn.ext)) lines.push(`The name says .${byName}; the contents say ${sn.label}. Opened as the contents say.`)
  meta.textContent = lines.join(' · ')
  drop.hidden = true
  crumbs.replaceChildren(...stack.map((s, i) => btn(s.name, () => back(i), 'v-crumb')), el('span', { class: 'v-here' }, name))
  crumbs.hidden = false
  if (bytes.length > WARN_BYTES) stage.append(note(`This file is ${humanSize(bytes.length)}. Large files can be slow or fail in a browser tab.`))
  const base = { name, bytes, ext }
  try {
    const fn = { image, svg, video: media, audio: media, pdf, text, json: text, csv, zip, font, tar, gz, archive, sqlite, model, dxf, dwg, step, tiff, psd, raw, heic, hdr, strings: details }[kind] || details
    await fn(base, kind)
  } catch (e) {
    reset(); meta.textContent = lines.join(' · ')
    stage.append(note(`Could not show this as ${KIND_WORD[kind] || kind}: ${e.message || e} Here is what the file holds instead.`))
    details(base, 'fallback')
  }
  bar.append(btn('Open another file', () => { stack.length = 0; reset(); crumbs.hidden = true; drop.hidden = false }, 'v-ghost'))
}
function back(i) { const t = stack[i]; stack.length = i; openFile(t.name, t.bytes) }

const KIND_WORD = { model: 'a 3D model', image: 'a picture', tiff: 'a TIFF picture', psd: 'a Photoshop picture', raw: 'a camera raw picture', hdr: 'a light-value picture', heic: 'a HEIC picture', dxf: 'a drawing', dwg: 'a drawing', archive: 'an archive', sqlite: 'a database', zip: 'an archive', tar: 'an archive', gz: 'a compressed file', video: 'a video', audio: 'audio', font: 'a font', csv: 'a table' }
const MIME = { mkv: 'video/x-matroska', avi: 'video/x-msvideo', wmv: 'video/x-ms-wmv', asf: 'video/x-ms-asf', flv: 'video/x-flv', f4v: 'video/mp4', '3gp': 'video/3gpp', '3g2': 'video/3gpp2', mts: 'video/mp2t', m2ts: 'video/mp2t', mpg: 'video/mpeg', mpeg: 'video/mpeg', vob: 'video/mpeg', ogm: 'video/ogg', aif: 'audio/aiff', aiff: 'audio/aiff', aifc: 'audio/aiff', wma: 'audio/x-ms-wma', amr: 'audio/amr', caf: 'audio/x-caf', mka: 'audio/x-matroska', jxl: 'image/jxl', jfif: 'image/jpeg', cur: 'image/x-icon', jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon', apng: 'image/apng', svg: 'image/svg+xml', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', weba: 'audio/webm', pdf: 'application/pdf' }
const mime = (ext) => MIME[ext] || 'application/octet-stream'
const stem = (n) => n.replace(/\.[^.]+$/, '')

// ---- images: decode, then a small editor on a working canvas -------------
async function image({ name, bytes, ext }) {
  const bmp = await createImageBitmap(new Blob([bytes], { type: mime(ext) })).catch(() => null)
  if (!bmp) throw new Error('Your browser cannot decode this image format.')
  editor(name, bmp)
}

/** RGBA pixels decoded here (TIFF, PSD, HDR) into the same editor as any picture. */
function rgbaEditor(name, { width, height, rgba }, extra) {
  const c = document.createElement('canvas'); c.width = width; c.height = height
  c.getContext('2d').putImageData(new ImageData(rgba, width, height), 0, 0)
  editor(name, c)
  if (extra) stage.append(note(extra))
}

function editor(name, bmp) {
  let work = document.createElement('canvas')
  work.width = bmp.width; work.height = bmp.height
  work.getContext('2d').drawImage(bmp, 0, 0)
  const view = el('canvas', { class: 'v-canvas' })
  const sel = el('div', { class: 'v-sel', hidden: true })
  const wrap = el('div', { class: 'v-canvaswrap' }, view, sel)
  const info = el('p', { class: 'v-note' })
  const draw = () => {
    view.width = work.width; view.height = work.height
    view.getContext('2d').drawImage(work, 0, 0)
    info.textContent = `${work.width} × ${work.height} px`
    sel.hidden = true; rect = null
  }
  const redraw = (fn) => { const c = document.createElement('canvas'); const r = fn(c); work = c; draw(); return r }
  const rot = (dir) => redraw((c) => { c.width = work.height; c.height = work.width; const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(dir * Math.PI / 2); x.drawImage(work, -work.width / 2, -work.height / 2) })
  const flip = (h) => redraw((c) => { c.width = work.width; c.height = work.height; const x = c.getContext('2d'); x.translate(h ? c.width : 0, h ? 0 : c.height); x.scale(h ? -1 : 1, h ? 1 : -1); x.drawImage(work, 0, 0) })
  let rect = null
  const px = (e) => { const r = view.getBoundingClientRect(); return [Math.max(0, Math.min(work.width, (e.clientX - r.left) * work.width / r.width)), Math.max(0, Math.min(work.height, (e.clientY - r.top) * work.height / r.height))] }
  let start = null
  view.addEventListener('pointerdown', (e) => { start = px(e); view.setPointerCapture(e.pointerId) })
  view.addEventListener('pointermove', (e) => {
    if (!start) return
    const [x, y] = px(e)
    rect = { x: Math.min(start[0], x), y: Math.min(start[1], y), w: Math.abs(x - start[0]), h: Math.abs(y - start[1]) }
    const r = view.getBoundingClientRect(), k = r.width / work.width
    Object.assign(sel.style, { left: `${rect.x * k}px`, top: `${rect.y * k}px`, width: `${rect.w * k}px`, height: `${rect.h * k}px` })
    sel.hidden = false
  })
  view.addEventListener('pointerup', () => { start = null; if (rect && (rect.w < 4 || rect.h < 4)) { rect = null; sel.hidden = true } })
  const crop = () => { if (!rect) { info.textContent = 'Drag on the image to choose what to keep, then press Crop.'; return } const r = rect; redraw((c) => { c.width = Math.round(r.w); c.height = Math.round(r.h); c.getContext('2d').drawImage(work, -Math.round(r.x), -Math.round(r.y)) }) }
  const widthIn = el('input', { type: 'number', min: 1, max: 16000, 'aria-label': 'Width in pixels' })
  const resize = () => { const w = Math.round(+widthIn.value); if (!(w > 0 && w <= 16000)) return; const h = Math.max(1, Math.round(work.height * w / work.width)); redraw((c) => { c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(work, 0, 0, w, h) }) }
  const tone = (fn) => redraw((c) => { c.width = work.width; c.height = work.height; const x = c.getContext('2d'); x.drawImage(work, 0, 0); const id = x.getImageData(0, 0, c.width, c.height); fn(id.data); x.putImageData(id, 0, 0) })
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v)
  const bright = el('input', { type: 'range', min: -100, max: 100, value: 0, 'aria-label': 'Brightness' })
  const contrast = el('input', { type: 'range', min: -100, max: 100, value: 0, 'aria-label': 'Contrast' })
  const applyTone = () => { const b = +bright.value * 2.55, f = (259 * (+contrast.value + 255)) / (255 * (259 - +contrast.value)); tone((d) => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = clamp(f * (d[i + k] - 128) + 128 + b) }); bright.value = contrast.value = 0 }
  const grey = () => tone((d) => { for (let i = 0; i < d.length; i += 4) { const g = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = g } })
  const fmt = el('select', { 'aria-label': 'Save as' }, ...['png', 'jpeg', 'webp'].map((f) => el('option', { value: f }, f.toUpperCase())))
  const q = el('input', { type: 'range', min: 40, max: 100, value: 90, 'aria-label': 'Quality' })
  const exportIt = () => work.toBlob((b) => { if (b) save(`${stem(name)}-edited.${fmt.value === 'jpeg' ? 'jpg' : fmt.value}`, b, b.type) }, `image/${fmt.value}`, +q.value / 100)
  draw()
  widthIn.value = work.width
  stage.append(wrap, info, note('Saving re-encodes the picture, which drops its metadata, including any GPS location and camera details. Animated images keep only their first frame.'))
  bar.append(
    btn('Rotate left', () => rot(-1)), btn('Rotate right', () => rot(1)), btn('Flip ↔', () => flip(true)), btn('Flip ↕', () => flip(false)), btn('Crop to selection', crop),
    el('label', { class: 'v-field' }, 'Width ', widthIn, btn('Resize', resize)),
    el('label', { class: 'v-field' }, 'Brightness ', bright), el('label', { class: 'v-field' }, 'Contrast ', contrast), btn('Apply tone', applyTone), btn('Black and white', grey),
    el('label', { class: 'v-field' }, 'Save as ', fmt), el('label', { class: 'v-field' }, 'Quality ', q), btn('Save edited copy', exportIt, 'v-primary'),
  )
}

// ---- svg: drawn as an image (scripts never run), source is editable -------
function svg({ name, bytes }) {
  const ta = el('textarea', { class: 'v-text', spellcheck: false, 'aria-label': 'SVG source' }, new TextDecoder().decode(bytes))
  const img = el('img', { class: 'v-img', alt: `Preview of ${name}` })
  let cur = ''
  const upd = () => { if (cur) URL.revokeObjectURL(cur); cur = URL.createObjectURL(new Blob([ta.value], { type: 'image/svg+xml' })); img.src = cur }
  ta.addEventListener('input', upd); upd()
  stage.append(el('div', { class: 'v-split' }, img, ta), note('The preview is drawn as a picture, so scripts inside an SVG do not run.'))
  bar.append(btn('Save SVG', () => save(name, ta.value, 'image/svg+xml'), 'v-primary'))
}

function media({ name, bytes, ext }, kind) {
  const p = el(kind === 'video' ? 'video' : 'audio', { controls: true, playsinline: true, preload: 'metadata', class: 'v-media', src: objUrl(new Blob([bytes], { type: mime(ext) })) })
  const info = el('p', { class: 'v-note', role: 'status' })
  p.addEventListener('loadedmetadata', () => {
    const d = isFinite(p.duration) ? `${Math.floor(p.duration / 60)}:${String(Math.round(p.duration % 60)).padStart(2, '0')}` : 'length unknown'
    info.textContent = kind === 'video' && p.videoWidth ? `${p.videoWidth} × ${p.videoHeight} · ${d}` : d
  }, { once: true })
  const playNote = note('Played by your browser, on this device. Which codecs play depends on the browser.')
  const frameBtn = kind === 'video' ? btn('Save this frame as PNG', () => { if (!p.videoWidth) return; const c = document.createElement('canvas'); c.width = p.videoWidth; c.height = p.videoHeight; c.getContext('2d').drawImage(p, 0, 0); c.toBlob((b) => b && save(`${stem(name)}-${Math.round(p.currentTime * 1000)}ms.png`, b, 'image/png'), 'image/png') }) : null
  p.addEventListener('error', () => {
    p.remove(); info.remove(); playNote.remove(); if (frameBtn) frameBtn.remove()
    stage.prepend(note(`Your browser cannot play this ${ext.toUpperCase()} file: it has no decoder for what is inside. Browsers differ (Chrome and Firefox play most MKV, Safari plays MOV and HEVC; few play AVI, WMV or FLV). Here is what the file holds.`))
    details({ name, bytes }, 'media')
  }, { once: true })
  stage.append(p, info, playNote)
  if (frameBtn) bar.append(frameBtn)
}

function pdf({ name, bytes }) {
  if (navigator.pdfViewerEnabled === false) { stage.append(note('This browser has no built-in PDF viewer (many phone browsers do not). The file is not damaged; open it in a PDF app instead.')) }
  else stage.append(el('object', { class: 'v-pdf', type: 'application/pdf', data: objUrl(new Blob([bytes], { type: 'application/pdf' })), 'aria-label': name }, note('Could not show the PDF here.')), note('Viewing only. Editing PDFs is not something this tool does.'))
  bar.append(btn('Save a copy', () => save(name, bytes, 'application/pdf')))
}

// ---- text, json -----------------------------------------------------------
function text({ name, bytes, ext }, kind) {
  const ta = el('textarea', { class: 'v-text', spellcheck: false, 'aria-label': `Contents of ${name}` }, new TextDecoder().decode(bytes))
  const msg = el('p', { class: 'v-note', role: 'status' })
  stage.append(ta, msg)
  if (kind === 'json') {
    const run = (fn) => { const r = fn(ta.value); if (r.ok) { ta.value = r.text; msg.textContent = 'Valid JSON.' } else msg.textContent = `Not valid JSON: ${r.error}` }
    bar.append(btn('Format', () => run(formatJson)), btn('Minify', () => run(minifyJson)))
  }
  bar.append(btn('Save', () => save(name, ta.value, 'text/plain'), 'v-primary'))
}

function csv({ name, bytes, ext }) {
  const delim = ext === 'tsv' ? '\t' : ','
  const rows = parseCsv(new TextDecoder().decode(bytes), delim)
  const tbody = el('tbody')
  const cols = Math.max(1, ...rows.map((r) => r.length))
  const cell = (v) => el('td', {}, el('input', { value: v, 'aria-label': 'Cell' }))
  const addRow = (r) => tbody.append(el('tr', {}, ...Array.from({ length: cols }, (_, i) => cell(r[i] ?? ''))))
  rows.forEach(addRow)
  const read = () => [...tbody.rows].map((tr) => [...tr.cells].map((td) => td.firstChild.value))
  stage.append(el('div', { class: 'v-tablewrap' }, el('table', { class: 'v-grid' }, tbody)), note(`${rows.length} rows, ${cols} columns. Edit any cell.`))
  bar.append(btn('Add row', () => addRow([])), btn('Delete last row', () => tbody.lastChild && tbody.lastChild.remove()), btn('Save CSV', () => save(name, toCsv(read(), delim), 'text/csv'), 'v-primary'))
}

// ---- zip and the formats built on it -------------------------------------
async function zip({ name, bytes, ext }) {
  const entries = listZip(bytes)
  const tbody = el('tbody')
  for (const e of entries) {
    tbody.append(el('tr', {},
      el('td', {}, e.name), el('td', { class: 'v-num' }, e.dir ? '' : humanSize(e.usize)),
      el('td', {}, e.dir ? '' : e.encrypted ? 'password-protected' : el('span', {}, btn('Open', async () => { try { stack.push({ name, bytes }); await openFile(e.name.split('/').pop(), await readEntry(bytes, e)) } catch (err) { stack.pop(); alert(err.message) } }), ' ', btn('Save', async () => { try { save(e.name.split('/').pop(), await readEntry(bytes, e), 'application/octet-stream') } catch (err) { alert(err.message) } }))),
    ))
  }
  const part = (n) => entries.find((e) => e.name === n)
  const read = async (e) => new TextDecoder().decode(await readEntry(bytes, e))
  const kind = /^doc[xm]$/.test(ext) ? 'docx' : ext === 'odt' ? 'odt' : null
  if (kind && part(kind === 'docx' ? 'word/document.xml' : 'content.xml')) {
    const t = officeText(await read(part(kind === 'docx' ? 'word/document.xml' : 'content.xml')), kind)
    stage.append(el('h3', { class: 'v-h' }, 'Text'), el('pre', { class: 'v-pre' }, t || '(no text found)'), note('Text only. Layout, images and formatting are not shown, and this file cannot be edited here.'))
  } else if (/^xls[xm]$/.test(ext) && part('xl/workbook.xml')) {
    const sheets = xlsxSheets(await read(part('xl/workbook.xml')), part('xl/_rels/workbook.xml.rels') ? await read(part('xl/_rels/workbook.xml.rels')) : '')
    const shared = part('xl/sharedStrings.xml') ? xlsxStrings(await read(part('xl/sharedStrings.xml'))) : []
    const pick = el('select', { 'aria-label': 'Sheet' }, ...sheets.map((sh, i) => el('option', { value: i }, sh.name)))
    const holder = el('div', { class: 'v-tablewrap' })
    const show = async () => {
      const sh = sheets[+pick.value]; const e = sh && part(sh.path)
      const rows = e ? xlsxSheet(await read(e), shared) : []
      holder.replaceChildren(el('table', { class: 'v-grid v-list' }, el('tbody', {}, ...rows.map((r) => el('tr', {}, ...r.map((v) => el('td', {}, v)))))))
    }
    pick.addEventListener('change', show)
    stage.append(el('h3', { class: 'v-h' }, 'Sheet'), el('label', { class: 'v-field' }, 'Sheet ', pick), holder, note('Values only, first 500 rows. Formulas show their last saved result; formatting and charts are not shown.'))
    await show()
  } else if (/^pp[st]x$/.test(ext)) {
    const slides = entries.filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a, b) => +a.name.match(/\d+/)[0] - +b.name.match(/\d+/)[0])
    const texts = await Promise.all(slides.map(async (e) => slideText(await read(e))))
    stage.append(el('h3', { class: 'v-h' }, `${slides.length} slides`), ...texts.map((t, i) => el('div', { class: 'v-slide' }, el('b', {}, `Slide ${i + 1}`), el('pre', { class: 'v-pre' }, t || '(no text)'))), note('The words on each slide. Pictures, layout and animation are not shown.'))
  } else if (/^od[spg]$/.test(ext) && part('content.xml')) {
    stage.append(el('h3', { class: 'v-h' }, 'Text'), el('pre', { class: 'v-pre' }, odfText(await read(part('content.xml'))) || '(no text found)'), note('Text only.'))
  }
  stage.append(el('h3', { class: 'v-h' }, `${entries.length} ${entries.length === 1 ? 'item' : 'items'} inside`), el('div', { class: 'v-tablewrap' }, el('table', { class: 'v-grid v-list' }, tbody)))
  if (ext === 'apk' || ext === 'aab' || ext === 'jar') stage.append(note('Opening an archive never runs anything inside it.'))
}

async function font({ name, bytes }) {
  const face = new FontFace('ViewerFont', bytes)
  await face.load(); document.fonts.add(face)
  const sample = el('div', { class: 'v-fontsample', contenteditable: 'true', spellcheck: 'false', 'aria-label': 'Type to try the font' }, 'The quick brown fox jumps over the lazy dog 0123456789')
  stage.append(sample, el('p', { class: 'v-fontsample v-fontsmall' }, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz'), note('Click the first line to type your own text.'))
}

// ---- archives beyond zip -----------------------------------------------------
function listing(name, bytes, entries, opener, extra) {
  const tbody = el('tbody')
  for (const e of entries.slice(0, 5000)) {
    tbody.append(el('tr', {}, el('td', {}, e.name), el('td', { class: 'v-num' }, e.dir ? '' : humanSize(e.size)),
      el('td', {}, e.dir || !opener ? '' : el('span', {}, btn('Open', async () => { stack.push({ name, bytes }); await openFile(e.name.split('/').pop(), opener(e)) }), ' ', btn('Save', () => save(e.name.split('/').pop(), opener(e), 'application/octet-stream'))))))
  }
  stage.append(el('h3', { class: 'v-h' }, `${entries.length} ${entries.length === 1 ? 'item' : 'items'} inside`), el('div', { class: 'v-tablewrap' }, el('table', { class: 'v-grid v-list' }, tbody)))
  if (extra) stage.append(note(extra))
}
function tar({ name, bytes }) { listing(name, bytes, listTar(bytes), (e) => bytes.slice(e.offset, e.offset + e.size), 'Opening an archive never runs anything inside it.') }
async function gz({ name, bytes }) {
  const inner = await gunzip(bytes)
  if (isTar(inner)) { stage.append(note(`Unpacked ${humanSize(inner.length)} of tar from the gzip.`)); listing(name, inner, listTar(inner), (e) => inner.slice(e.offset, e.offset + e.size)); return }
  const innerName = /\.t?gz$/i.test(name) ? name.replace(/\.gz$/i, '').replace(/\.tgz$/i, '.tar') : `${name}.out`
  stack.push({ name, bytes }); await openFile(innerName, inner)
}
// 7z, RAR, ISO, CAB, tar.xz and the rest: libarchive in WebAssembly, fetched only when one of these is opened.
// Its worker and .wasm are copied to /vendor/libarchive/ at build time (scripts/vendor-viewer.mjs).
async function archive({ name, bytes, ext }) {
  stage.append(note('Opening the archive…'))
  let list = null, arc = null
  try {
    const { Archive } = await import('libarchive.js')
    Archive.init({ workerUrl: '/vendor/libarchive/worker-bundle.js' })
    arc = await Archive.open(new File([bytes], name))
    list = (await arc.getFilesArray()).map((e) => ({ name: `${e.path}${e.file.name}`, size: e.file.size, file: e.file }))
  } catch (e) { list = null }
  stage.replaceChildren()
  if (!list || !list.length) {
    if (ext === 'rar') { try { listing(name, bytes, listRar(bytes), null, 'This RAR could not be unpacked here, so only its list of names is shown.'); return } catch {} }
    if (ext === 'xz' || ext === 'bz2' || ext === 'lzma') throw new Error(`A single file squeezed with ${ext.toUpperCase()} cannot be unpacked here yet; a .tar.${ext} opens.`)
    throw new Error('This archive could not be opened. It may be damaged, split into parts, or use a method this page does not have.')
  }
  const locked = await arc.hasEncryptedData().catch(() => null)
  const take = async (e) => new Uint8Array(await (await e.file.extract()).arrayBuffer())
  const tbody = el('tbody')
  for (const e of list.slice(0, 5000)) {
    const leaf = e.name.split('/').pop()
    tbody.append(el('tr', {}, el('td', {}, e.name), el('td', { class: 'v-num' }, humanSize(e.size)),
      el('td', {}, locked ? 'password-protected' : el('span', {},
        btn('Open', async () => { try { const b = await take(e); stack.push({ name, bytes }); await openFile(leaf, b) } catch (err) { alert(err.message) } }), ' ',
        btn('Save', async () => { try { save(leaf, await take(e), 'application/octet-stream') } catch (err) { alert(err.message) } })))))
  }
  stage.append(el('h3', { class: 'v-h' }, `${list.length} ${list.length === 1 ? 'item' : 'items'} inside`), el('div', { class: 'v-tablewrap' }, el('table', { class: 'v-grid v-list' }, tbody)),
    note(locked ? 'This archive is password-protected. The names show, but its contents cannot be opened here.' : 'Unpacked in this tab with libarchive. Opening an archive never runs anything inside it.'))
}

// ---- SQLite: sql.js in WebAssembly, fetched only when a database is opened --------------
async function sqlite({ name, bytes }) {
  if (new TextDecoder().decode(bytes.subarray(0, 15)) !== 'SQLite format 3') throw new Error('This is not a SQLite database.')
  stage.append(note('Opening the database…'))
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([import('sql.js/dist/sql-wasm.js'), import('sql.js/dist/sql-wasm.wasm?url')])
  const SQL = await initSqlJs({ locateFile: () => wasmUrl })
  const db = new SQL.Database(bytes)
  cleanups.push(() => db.close())
  stage.replaceChildren()
  const q = (sql) => db.exec(sql)
  const things = (q("select name, type from sqlite_master where type in ('table','view') and name not like 'sqlite_%' order by type, name")[0]?.values || [])
  const quote = (n) => `"${String(n).replace(/"/g, '""')}"`
  const pick = el('select', { 'aria-label': 'Table' }, ...things.map(([n, t]) => el('option', { value: n }, `${n}${t === 'view' ? ' (view)' : ''}`)))
  const sqlBox = el('textarea', { class: 'v-text v-sql', spellcheck: false, 'aria-label': 'SQL query' })
  const msg = el('p', { class: 'v-note', role: 'status' })
  const holder = el('div', { class: 'v-tablewrap' })
  let last = null
  const show = (res) => {
    last = res
    if (!res) { holder.replaceChildren(); return }
    holder.replaceChildren(el('table', { class: 'v-grid v-list' },
      el('thead', {}, el('tr', {}, ...res.columns.map((c) => el('th', {}, c)))),
      el('tbody', {}, ...res.values.map((r) => el('tr', {}, ...r.map((v) => el('td', {}, v instanceof Uint8Array ? `(${humanSize(v.length)} of bytes)` : v == null ? '' : String(v))))))))
  }
  const run = () => {
    try {
      const t0 = performance.now()
      const res = q(sqlBox.value)
      const r = res[res.length - 1]
      show(r)
      msg.textContent = r ? `${r.values.length} row${r.values.length === 1 ? '' : 's'} in ${Math.round(performance.now() - t0)} ms.` : 'Done. The query returned no rows.'
    } catch (e) { msg.textContent = `The query did not run: ${e.message}` }
  }
  const openTable = () => {
    if (!pick.value) return
    sqlBox.value = `select * from ${quote(pick.value)} limit 500`
    run()
    try { const n = q(`select count(*) from ${quote(pick.value)}`)[0].values[0][0]; msg.textContent = `${Number(n).toLocaleString()} rows in ${pick.value}${n > 500 ? ', first 500 shown' : ''}.` } catch {}
  }
  pick.addEventListener('change', openTable)
  stage.append(el('h3', { class: 'v-h' }, `${things.length} tables and views`), el('label', { class: 'v-field' }, 'Show ', pick), holder, msg,
    el('h3', { class: 'v-h' }, 'Your own query'), sqlBox,
    note('Queries run on a copy in this tab. The file on your device is not changed; save a copy to keep any change.'))
  bar.append(btn('Run query', run, 'v-primary'),
    btn('Save result as CSV', () => { if (last) save(`${stem(name)}-result.csv`, toCsv([last.columns, ...last.values.map((r) => r.map((v) => (v == null ? '' : String(v))))], ','), 'text/csv') }),
    btn('Save database copy', () => save(name, db.export(), 'application/vnd.sqlite3')))
  if (things.length) openTable(); else msg.textContent = 'This database has no tables.'
}

// ---- 3D -------------------------------------------------------------------
async function model({ name, bytes, ext }) {
  const host = el('div', { class: 'v-3d' })
  stage.append(host)
  host.append(note('Loading the 3D view…'))
  const { showModel } = await import('./model3d.js')
  let shown
  try { shown = await showModel(host, { name, bytes, ext }) } catch (e) {
    if (ext !== 'usdz') throw e
    // most USDZ files hold binary USD, which three.js cannot read yet; a USDZ is a zip, so list it instead
    stage.replaceChildren(note(`This USDZ could not be drawn: ${e.message} Most USDZ files from Apple apps hold binary USD, which this page cannot read yet. Here is what is inside.`))
    await zip({ name, bytes, ext: 'zip' })
    return
  }
  const { facts, tools, simple } = shown
  if (simple) stage.append(note(facts.triangles > 30000 ? `Your browser has no 3D graphics (WebGL) available here, so this is drawn in a simpler way. With ${facts.triangles.toLocaleString()} triangles it can be slow to turn.` : 'Your browser has no 3D graphics (WebGL) available here, so this is drawn in a simpler, flat-shaded way.'))
  cleanups.push(() => tools.dispose())
  stage.append(note(`${facts.triangles.toLocaleString()} triangles · ${facts.vertices.toLocaleString()} points · ${facts.meshes} part${facts.meshes === 1 ? '' : 's'} · ${facts.size} ${facts.unit || '(file units)'}`), note('Drag to turn, pinch or scroll to zoom. Drawn on this device; the file is not uploaded.'))
  bar.append(btn('Wireframe', () => tools.wireframe()), btn('Reset view', () => tools.reset()),
    btn('Save as STL', async () => save(`${stem(name)}.stl`, await tools.stl(), 'model/stl')),
    btn('Save as GLB', async () => save(`${stem(name)}.glb`, await tools.glb(), 'model/gltf-binary')),
    btn('Save a picture', async () => { const b = await tools.png(); if (b) save(`${stem(name)}.png`, b, 'image/png') }, 'v-primary'))
}

// ---- 2D CAD ------------------------------------------------------------------
function dxf({ name, bytes }) {
  const text = new TextDecoder().decode(bytes)
  if (/^AutoCAD Binary DXF/.test(text)) throw new Error('Binary DXF is not read here; ASCII DXF is.')
  const parsed = parseDxf(text)
  const { svg: markup, count, width, height } = dxfToSvg(parsed)
  if (!count) throw new Error('No lines, arcs or text were found to draw.')
  const img = el('img', { class: 'v-dxf', alt: `Drawing of ${name}`, src: objUrl(new Blob([markup.replace('currentColor', '#e6e2dc')], { type: 'image/svg+xml' })) })
  const layers = [...new Set(parsed.entities.map((e) => e.layer).filter(Boolean))]
  stage.append(img, note(`${count.toLocaleString()} pieces drawn · ${+width.toFixed(2)} × ${+height.toFixed(2)} drawing units${layers.length ? ` · layers: ${layers.slice(0, 12).join(', ')}${layers.length > 12 ? '…' : ''}` : ''}`), note('Lines, polylines, circles, arcs, splines (as their control points), text and blocks are drawn. Hatches, dimensions and line weights are not.'))
  bar.append(btn('Save as SVG', () => save(`${stem(name)}.svg`, markup.replace('currentColor', '#000'), 'image/svg+xml'), 'v-primary'))
}
function dwg({ name, bytes }) {
  const info = dwgInfo(bytes)
  stage.append(el('h3', { class: 'v-h' }, `${info.version} drawing`))
  if (info.preview) stage.append(el('img', { class: 'v-img', alt: `The preview saved inside ${name}`, src: objUrl(new Blob([info.preview.bytes], { type: `image/${info.preview.type}` })) }), note('This is the preview picture AutoCAD saved inside the file, not a fresh drawing of it.'))
  else stage.append(note('This DWG carries no preview picture.'))
  stage.append(note('DWG is a closed format and no open reader for it can be used here, so the drawing itself is not drawn. Saved as DXF from your CAD program, it opens fully on this page.'))
  details({ name, bytes }, 'quiet')
}
async function step({ name, bytes, ext }) {
  // drawn by Open CASCADE (occt-import-js), fetched only now; if it cannot draw the file, show its header and text
  try {
    stage.append(note('Loading the CAD reader (about 3 MB, only the first time)…'))
    await model({ name, bytes, ext })
    stage.firstChild?.remove()
    return
  } catch (e) {
    for (const c of cleanups.splice(0)) { try { c() } catch {} }
    bar.replaceChildren()
    stage.replaceChildren(note(`This ${ext.toUpperCase()} could not be drawn: ${e.message} Here is what the file says.`))
  }
  const text = new TextDecoder().decode(bytes)
  if (ext === 'step' || ext === 'stp') {
    const h = stepHeader(text)
    stage.append(el('dl', { class: 'v-dl' }, ...[['Name', h.name], ['Description', h.description], ['Schema', h.schema], ['Entities', h.entities?.toLocaleString()]].filter(([, v]) => v).flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, String(v))])))
  }
  if (ext !== 'brep') stage.append(el('pre', { class: 'v-pre' }, text.slice(0, 60000)))
  bar.append(btn('Save a copy', () => save(name, bytes, 'application/octet-stream')))
}

// ---- pictures the browser cannot decode itself -----------------------------------
async function tiff({ name, bytes }) { const img = await decodeTiff(bytes); rgbaEditor(name, img, img.pages > 1 ? `This TIFF holds ${img.pages} pictures; the largest is shown.` : null) }
function psd({ name, bytes }) { rgbaEditor(name, decodePsd(bytes), 'The flattened picture Photoshop saves inside every PSD. Layers are not shown separately.') }
async function raw({ name, bytes }) {
  const jpgs = findJpegs(bytes)
  const d = tiffDetails(bytes)
  const who = [d.Make, d.Model].filter(Boolean).join(' ')
  if (!jpgs.length) throw new Error('This raw file carries no preview this page can read, and raw sensor data is not developed here.')
  const j = jpgs[0]
  const bmp = await createImageBitmap(new Blob([bytes.subarray(j.start, j.end)], { type: 'image/jpeg' }))
  editor(name, bmp)
  stage.append(note(`The camera's own full-size preview${who ? ` from a ${who}` : ''}${d.Date ? `, taken ${d.Date}` : ''}. Raw sensor data is not developed here; the preview is the camera's JPEG rendering of it.`))
}
async function heic({ name, bytes }) {
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/heic' })).catch(() => null)
  if (bmp) { editor(name, bmp); return }
  const jpgs = findJpegs(bytes)
  if (jpgs.length) { const j = jpgs[0]; editor(name, await createImageBitmap(new Blob([bytes.subarray(j.start, j.end)], { type: 'image/jpeg' }))); stage.append(note('Your browser cannot decode HEIC, so this is a preview picture stored inside the file.')); return }
  throw new Error('Your browser cannot decode HEIC (Safari can; Chrome and Firefox cannot yet), and this file has no other preview inside.')
}
async function hdr({ name, bytes, ext }) {
  const { decodeTextureImage } = await import('./model3d.js')
  const img = await decodeTextureImage(bytes, ext)
  rgbaEditor(name, img, img.hdr ? 'High dynamic range: shown tone-mapped to fit a normal screen. Saving makes an ordinary 8-bit picture.' : null)
}

// ---- anything else: what it is, the readable text inside, then the bytes --------
let hexAt = 0
function details({ name, bytes }, mode) {
  const words = extractStrings(bytes.subarray(0, 32 * 1024 * 1024), { min: 5, limit: 600 })
  if (mode !== 'quiet' && mode !== 'media' && mode !== 'fallback') stage.append(note('This format is not one the viewer can draw. Here is what it holds: the readable text inside it, then the bytes. Nothing in it is run.'))
  if (words.length) stage.append(el('details', { class: 'v-ext', open: mode !== 'media' }, el('summary', {}, `Readable text inside (${words.length}${words.length >= 600 ? '+' : ''} pieces)`), el('pre', { class: 'v-pre' }, words.join('\n'))))
  const pre = el('pre', { class: 'v-pre v-hex' })
  const more = btn('Show more', () => { hexAt += 4096; render() })
  const render = () => { pre.textContent = hexDump(bytes, 0, hexAt + 4096); more.hidden = hexAt + 4096 >= bytes.length }
  hexAt = 0; render()
  stage.append(el('details', { class: 'v-ext' }, el('summary', {}, 'Bytes'), pre, more))
  if (mode !== 'quiet') bar.append(btn('Save a copy', () => save(name, bytes, 'application/octet-stream')))
}

// ---- intake ---------------------------------------------------------------
// A file that can't be read is said so in words, above the drop area, and never fails silently.
let errBox = null
function fail(msg) {
  if (!errBox) { errBox = el('p', { class: 'v-err', role: 'alert' }); drop.before(errBox) }
  errBox.textContent = msg; errBox.hidden = false
  stage.replaceChildren(); drop.hidden = false; crumbs.hidden = true
}
function readBytes(file) {
  // Older iPadOS Safari has no Blob.arrayBuffer(); FileReader works everywhere.
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer()
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(file) })
}
async function take(file) {
  if (errBox) errBox.hidden = true
  if (!file) { fail('No file came through. Choose the file again, or drop it on the box.'); return }
  stack.length = 0
  stage.replaceChildren(note('Reading…'))
  let buf
  try { buf = await readBytes(file) } catch (e) {
    fail(`Could not read ${file.name || 'this file'}${e && e.message ? ` (${e.message})` : ''}. If it is in iCloud or another cloud folder, download it to the device first, then choose it again.`)
    return
  }
  try { await openFile(file.name || 'file', new Uint8Array(buf)) } catch (e) {
    fail(`Could not open ${file.name || 'this file'}: ${(e && e.message) || e}`)
  }
}
const input = $('v-input')
input.addEventListener('change', () => { const f = input.files && input.files[0]; take(f); input.value = '' })
for (const t of ['dragenter', 'dragover']) window.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over') })
for (const t of ['dragleave', 'drop']) window.addEventListener(t, (e) => { if (t === 'drop' || e.target === document.documentElement) drop.classList.remove('is-over') })
window.addEventListener('drop', (e) => {
  e.preventDefault()
  const dt = e.dataTransfer
  let f = dt && dt.files && dt.files[0]
  if (!f && dt && dt.items) for (const it of dt.items) { if (it.kind === 'file') { f = it.getAsFile(); if (f) break } }
  take(f)
})
