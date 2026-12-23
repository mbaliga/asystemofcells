// Copied from the site's file viewer (apps/asoc-com/src/scripts/viewer/formats.js, asoc.tools branch). Change it there first.
// What the file viewer can do, per extension. One registry: the viewer reads
// it to decide how to open a file, and the landing-page "wall" reads it to
// brighten the extensions that really open (the rest are shown dimmed, never
// promised). Pure data, no DOM.
//
// kind -> how it opens:
//   image   decoded by the browser; edit: rotate, flip, crop, resize, tone, re-save
//   svg     drawn as an image (scripts never run); source is editable
//   video / audio   the browser's own player (what plays depends on the browser)
//   pdf     the browser's own PDF viewer when it has one. No editing.
//   text    editable text. json and csv get small extra tools.
//   zip     archive listing; entries open in the viewer. Word, Excel, PowerPoint and OpenDocument files also
//           show their text or first sheet.
//   tar / gz   archive listing; entries open
//   archive 7z, RAR, ISO, CAB, tar.xz, tar.bz2 and more, unpacked by libarchive (MIT/BSD, WebAssembly, loaded only when needed)
//   sqlite  SQLite databases, read by sql.js (MIT, WebAssembly, loaded only when needed): tables, rows, your own queries
//   font    drawn with the font itself
//   model   3D, drawn with three.js (loaded only when a 3D file is opened): turn, zoom, save as STL or GLB
//   dxf     2D drawing, drawn as lines; dwg shows the preview picture AutoCAD saved inside
//   step    STEP and IGES: the header and the text; not drawn
//   tiff / psd / raw / heic / hdr   decoded here when the browser cannot (raw: its built-in preview)
//   strings old Office files and other binaries: the readable text inside, then the bytes
//   hex     anything else: identified, readable text, then a hex dump. Never executed.

const row = (kind, exts) => exts.split(' ').map((e) => [e, kind])

export const FORMATS = Object.fromEntries([
  ...row('image', 'jpg jpeg jpe jfif png gif webp avif bmp ico cur apng jxl'),
  ...row('svg', 'svg'),
  ...row('video', 'mp4 m4v webm mov ogv mkv avi wmv asf flv f4v 3gp 3g2 mts m2ts mpg mpeg vob ogm'),
  ...row('audio', 'mp3 m4a aac wav ogg oga opus flac weba aif aiff aifc wma amr caf mka'),
  ...row('pdf', 'pdf'),
  ...row('text', 'txt md markdown log ini cfg conf toml yaml yml xml html htm xhtml css scss sass less js mjs cjs ts tsx jsx vue svelte astro kt kts java scala groovy py rb go rs c h cpp cc hpp cs vb swift dart lua php pl r m mm sh bash zsh fish bat cmd ps1 sql gradle properties srt vtt ass ssa sub tex bib rtf env gitignore gitattributes editorconfig dockerfile makefile cmake proto graphql gql glsl vert frag wgsl hlsl eml ics vcf nfo diff patch rst adoc org cue m3u m3u8 pls kml gpx plist reg lock'),
  ...row('json', 'json geojson jsonl ndjson webmanifest ipynb'),
  ...row('csv', 'csv tsv'),
  ...row('zip', 'zip jar apk aab apks xpi crx epub docx docm xlsx xlsm pptx ppsx odt ods odp odg sketch xd'),
  ...row('tar', 'tar'),
  ...row('gz', 'gz tgz'),
  ...row('archive', '7z rar iso cab xar pkg lzh lha cpio deb rpm tbz tbz2 txz cbr cb7 xz bz2 lzma'),
  ...row('sqlite', 'sqlite sqlite3 db db3 s3db sl3 gpkg mbtiles'),
  ...row('font', 'ttf otf woff woff2'),
  ...row('model', 'stl obj ply glb gltf 3mf fbx dae 3ds amf wrl vrml vtk vtp usdz pcd xyz gcode gco lwo kmz'),
  ...row('dxf', 'dxf'),
  ...row('dwg', 'dwg'),
  ...row('step', 'step stp iges igs'),
  ...row('tiff', 'tif tiff'),
  ...row('psd', 'psd psb'),
  ...row('raw', 'dng cr2 cr3 crw nef nrw arw srf sr2 raf orf rw2 pef srw x3f erf kdc dcr mrw 3fr iiq rwl'),
  ...row('heic', 'heic heif'),
  ...row('hdr', 'hdr exr tga'),
  ...row('strings', 'doc xls ppt msg pub vsd mpp ole'),
])

/** Extensions people meet that open only as their details, readable text and bytes. */
export const IDENTIFIED_ONLY = 'ai eps indd zst dmg exe dll so bin dat skp blend max c4d'.split(' ')

/** How fully each kind opens, for the page's own list and for honest notes. */
export const PARTIAL = new Set(['dwg', 'step', 'raw', 'strings', 'heic'])

export function extOf(name) {
  const m = /\.([A-Za-z0-9]+)$/.exec(String(name))
  return m ? m[1].toLowerCase() : ''
}

export function kindForExt(ext) {
  return FORMATS[ext] || 'hex'
}

export function opens(ext) {
  return Object.prototype.hasOwnProperty.call(FORMATS, ext)
}

/** Can the viewer change this file and hand back a changed copy? */
export function editable(kind) {
  return kind === 'image' || kind === 'svg' || kind === 'text' || kind === 'json' || kind === 'csv' || kind === 'tiff' || kind === 'psd' || kind === 'raw' || kind === 'hdr'
}

// The walls behind the Fotoz and Fylz landings. Order is only the drift order.
export const WALLS = {
  photo: 'jpg png heic gif webp avif raw dng cr2 nef arw tiff bmp svg ico mp4 mov mkv webm 3gp m4v avi mp3 wav flac m4a ogg psd xmp json csv zip'.split(' '),
  files: 'pdf docx xlsx pptx odt txt md csv json xml html css js py kt zip 7z rar tar gz apk aab epub iso jpg png heic mp4 mkv mp3 flac wav ttf otf db sqlite log yaml toml srt stl exe dmg'.split(' '),
}
